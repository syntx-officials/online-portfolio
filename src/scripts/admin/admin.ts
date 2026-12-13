// /admin — sign in, then edit everything on the site. All reads/writes go straight to Supabase;
// the database (RLS + triggers in supabase/schema.sql) enforces who may write and what is valid.
import {
  supabase, mediaUrl,
  type ContentRow, type InfoRow, type CredentialRow, type CredentialFileRow, type CredentialKind,
  type ExperienceRow, type EducationRow, type MessageRow,
} from '@/lib/supabase';
import { h, cls, fmtSize, fmtDate, mimeOf, newPath } from './dom';

const BUILT_IN_HERO = '/images/hero-portrait-barstool.jpg';

export async function initAdmin(root: HTMLElement) {
  const $ = <T extends HTMLElement = HTMLElement>(sel: string, scope: ParentNode = root) => scope.querySelector<T>(sel)!;
  const setState = (s: 'loading' | 'offline' | 'login' | 'forgot' | 'reset' | 'app') => (root.dataset.state = s);

  if (!supabase) return setState('offline');
  const db = supabase;

  // ---------- notices ----------
  const toastEl = $('[data-toast]');
  let toastTimer = 0;
  const toast = (msg: string, tone: 'ok' | 'error' = 'ok') => {
    toastEl.textContent = msg;
    toastEl.dataset.tone = tone;
    toastEl.dataset.show = 'true';
    clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => (toastEl.dataset.show = 'false'), tone === 'error' ? 5000 : 2200);
  };
  /** runs a save action with the button disabled; shows the error (database messages are written for people) */
  const run = async (btn: HTMLElement | null, fn: () => Promise<unknown>, ok?: string) => {
    if (btn) (btn as HTMLButtonElement).disabled = true;
    try {
      await fn();
      if (ok) toast(ok);
      void loadStats();
    } catch (e) {
      toast(e instanceof Error ? e.message : String(e), 'error');
    } finally {
      if (btn) (btn as HTMLButtonElement).disabled = false;
    }
  };
  const check = <T>(r: { data: T; error: { message: string } | null }) => {
    if (r.error) throw new Error(r.error.message);
    return r.data;
  };

  // ---------- sign in / out ----------
  const login = $<HTMLFormElement>('[data-login]');
  const loginError = $('[data-login-error]');

  const enter = async () => {
    const { data: isAdmin } = await db.rpc('is_admin');
    if (!isAdmin) {
      await db.auth.signOut();
      loginError.textContent = 'This account isn’t allowed to edit this site.';
      return setState('login');
    }
    const { data } = await db.auth.getUser();
    root.querySelectorAll('[data-admin-email]').forEach((el) => (el.textContent = data.user?.email ?? ''));
    setState('app');
    openTab(location.hash.slice(1) || 'overview');
    await Promise.all([loadStats(), loadTexts(), loadInfo(), loadCredentials(), loadExperiences(), loadEducation(), loadMessages()]);
  };

  // the username (ian.officials@syntax.com) is only a sign-in name; the database maps it to the
  // account's real email (casipitianasser29@gmail.com) via admin_login_email()
  const accountEmail = async (username: string) => {
    const { data } = await db.rpc('admin_login_email', { login: username });
    return (data as string | null) ?? null;
  };

  login.addEventListener('submit', async (e) => {
    e.preventDefault();
    const fd = new FormData(login);
    const username = String(fd.get('email') ?? '').trim().toLowerCase();
    const password = String(fd.get('password') ?? '');
    if (!username || !password) return (loginError.textContent = 'Enter your username and password.');
    loginError.textContent = '';
    const btn = login.querySelector('button')!;
    btn.disabled = true;
    const email = (await accountEmail(username)) ?? username;
    const { error } = await db.auth.signInWithPassword({ email, password });
    btn.disabled = false;
    if (error) return (loginError.textContent = error.message === 'Invalid login credentials' ? 'Wrong username or password.' : error.message);
    login.reset();
    await enter();
  });

  // ---------- forgot password → emailed link → set a new password ----------
  const forgot = $<HTMLFormElement>('[data-forgot-form]');
  const forgotMsg = $('[data-forgot-msg]');
  const showForgot = (msg = '', tone: 'ok' | 'error' = 'ok') => {
    (forgot.elements.namedItem('email') as HTMLInputElement).value = (login.elements.namedItem('email') as HTMLInputElement).value;
    forgotMsg.textContent = msg;
    forgotMsg.className = `min-h-[1.5em] text-[12px] leading-[1.5] ${tone === 'error' ? 'text-orange' : 'text-ink/75'}`;
    setState('forgot');
  };
  $('[data-forgot]').addEventListener('click', () => showForgot());
  $('[data-back-login]').addEventListener('click', () => { loginError.textContent = ''; setState('login'); });
  const mask = (email: string) => email.replace(/^(.{3}).*(@.*)$/, (_, a, b) => `${a}•••${b}`);

  forgot.addEventListener('submit', async (e) => {
    e.preventDefault();
    const username = String(new FormData(forgot).get('email') ?? '').trim().toLowerCase();
    if (!username) return showForgot('Enter your username.', 'error');
    const btn = forgot.querySelector<HTMLButtonElement>('[type=submit]')!;
    btn.disabled = true;
    const email = await accountEmail(username);
    // only admin accounts get a link; same answer either way so the form doesn't reveal who is an admin
    const error = email
      ? (await db.auth.resetPasswordForEmail(email, { redirectTo: `${location.origin}/admin` })).error
      : null;
    btn.disabled = false;
    if (error) return showForgot(/rate|seconds/i.test(error.message) ? 'Too many requests. Wait a minute and try again.' : error.message, 'error');
    showForgot(email
      ? `Done. Check ${mask(email)} for the link (and the spam folder). It works once and expires in 1 hour.`
      : 'If that username belongs to the admin, a reset link has been emailed.');
  });

  const reset = $<HTMLFormElement>('[data-reset-form]');
  const resetError = $('[data-reset-error]');
  reset.addEventListener('submit', async (e) => {
    e.preventDefault();
    const fd = new FormData(reset);
    const password = String(fd.get('password') ?? '');
    if (password.length < 8) return (resetError.textContent = 'Use at least 8 characters.');
    if (password !== fd.get('confirm')) return (resetError.textContent = 'The two passwords don’t match.');
    resetError.textContent = '';
    const btn = reset.querySelector('button')!;
    btn.disabled = true;
    const { error } = await db.auth.updateUser({ password });
    btn.disabled = false;
    if (error) return (resetError.textContent = /different/i.test(error.message) ? 'Choose a password different from the old one.' : error.message);
    reset.reset();
    toast('Password changed');
    await enter();
  });

  root.querySelectorAll('[data-signout]').forEach((b) =>
    b.addEventListener('click', async () => { await db.auth.signOut(); location.hash = ''; setState('login'); }),
  );

  // ---------- tabs ----------
  const openTab = (id: string) => {
    if (!root.querySelector(`[data-panel="${id}"]`)) id = 'overview';
    root.querySelectorAll<HTMLElement>('[data-tab]').forEach((t) => (t.dataset.tab === id ? t.setAttribute('aria-current', 'page') : t.removeAttribute('aria-current')));
    root.querySelectorAll<HTMLElement>('[data-panel]').forEach((p) => (p.hidden = p.dataset.panel !== id));
    history.replaceState(null, '', `#${id}`);
  };
  root.querySelectorAll<HTMLElement>('[data-tab]').forEach((t) => t.addEventListener('click', () => { openTab(t.dataset.tab!); window.scrollTo({ top: 0 }); }));

  // ---------- overview (numbers calculated by admin_stats() in the database) ----------
  async function loadStats() {
    const { data, error } = await db.rpc('admin_stats');
    if (error || !data) return;
    const s = data as Record<string, number | string>;
    root.querySelectorAll<HTMLElement>('[data-stat]').forEach((el) => {
      const v = s[el.dataset.stat!];
      el.textContent = el.dataset.stat === 'published_experiences' ? `${s.published_experiences} / ${s.experiences}` : String(v || (el.dataset.stat === 'total_label' ? '—' : 0));
    });
    const badge = $('[data-unread]');
    badge.textContent = String(s.unread_messages);
    badge.classList.toggle('hidden', !Number(s.unread_messages));
  }

  // ---------- texts & hero photo ----------
  const textsForm = $<HTMLFormElement>('[data-texts-form]');
  const heroPreview = $<HTMLImageElement>('[data-hero-preview]');
  let heroPath = '';

  async function loadTexts() {
    const rows = check(await db.from('content').select('key,value').returns<ContentRow[]>());
    for (const r of rows) {
      const field = textsForm.elements.namedItem(r.key) as HTMLInputElement | HTMLTextAreaElement | null;
      if (field) field.value = r.value;
    }
    heroPath = rows.find((r) => r.key === 'hero.photo')?.value ?? '';
    heroPreview.src = heroPath ? mediaUrl(heroPath) : BUILT_IN_HERO;
  }

  textsForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const rows = Array.from(textsForm.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>('[name]')).map((f) => ({
      key: f.name,
      value: f.value.split('\n').map((l) => l.trim()).join('\n').trim(),
    }));
    void run(textsForm.querySelector('[type=submit]'), async () => check(await db.from('content').upsert(rows)), 'Texts saved');
  });

  const setHero = async (path: string) => {
    const old = heroPath;
    check(await db.from('content').upsert({ key: 'hero.photo', value: path }));
    heroPath = path;
    heroPreview.src = path ? mediaUrl(path) : BUILT_IN_HERO;
    if (old) await db.storage.from('media').remove([old]);
  };
  $<HTMLInputElement>('[data-hero-upload]').addEventListener('change', (e) => {
    const input = e.currentTarget as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;
    void run(input.closest('label'), async () => {
      if (!mimeOf(file).startsWith('image/')) throw new Error('Please choose an image file.');
      if (file.size > 10 * 1024 * 1024) throw new Error('That photo is over 10 MB.');
      const path = newPath('hero', file);
      check(await db.storage.from('media').upload(path, file, { contentType: mimeOf(file) }));
      await setHero(path);
    }, 'Photo updated');
  });
  $('[data-hero-reset]').addEventListener('click', (e) => {
    if (!heroPath) return toast('The original photo is already in use');
    void run(e.currentTarget as HTMLElement, () => setHero(''), 'Original photo restored');
  });

  // ---------- personal info ----------
  const infoRows = $('[data-info-rows]');
  let info: InfoRow[] = [];
  let infoLoadedIds: string[] = [];

  const guessHref = (value: string) => {
    const v = value.trim();
    if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) return `mailto:${v}`;
    if (/^\+?[\d\s()-]{7,}$/.test(v)) return `tel:${v.replace(/[^\d+]/g, '')}`;
    if (/^(https?:\/\/)?[\w-]+(\.[\w-]+)+(\/\S*)?$/.test(v)) return v.startsWith('http') ? v : `https://${v}`;
    return '';
  };

  const renderInfo = () => {
    infoRows.replaceChildren(
      ...info.map((r, i) => {
        const bind = (k: 'label' | 'value' | 'href') => (e: Event) => { (r as any)[k] = (e.target as HTMLInputElement).value; };
        return h('div', { class: `${cls.row} grid gap-3 md:grid-cols-[1fr_1.4fr_1.4fr_auto] md:items-end` },
          h('label', {}, h('span', { class: cls.label }, 'Name in picker'), h('input', { class: cls.input, value: r.label, maxlength: 40, oninput: bind('label') })),
          h('label', {}, h('span', { class: cls.label }, 'Shown text'), h('input', { class: cls.input, value: r.value ?? '', placeholder: 'Coming soon', oninput: bind('value') })),
          h('label', {}, h('span', { class: cls.label }, 'Link (optional)'), h('input', { class: cls.input, value: r.href ?? '', placeholder: 'Filled in for you if empty', oninput: bind('href') })),
          h('div', { class: 'flex flex-wrap items-center gap-2' },
            h('label', { class: 'label mr-2 flex cursor-pointer items-center gap-2 text-[10px]', title: 'Open the link in a new tab' },
              h('input', { type: 'checkbox', class: 'accent-orange', checked: r.external, onchange: (e) => (r.external = (e.target as HTMLInputElement).checked) }), 'New tab'),
            h('button', { type: 'button', class: cls.icon, 'aria-label': 'Move up', disabled: i === 0, onclick: () => { [info[i - 1], info[i]] = [info[i], info[i - 1]]; renderInfo(); } }, '↑'),
            h('button', { type: 'button', class: cls.icon, 'aria-label': 'Move down', disabled: i === info.length - 1, onclick: () => { [info[i + 1], info[i]] = [info[i], info[i + 1]]; renderInfo(); } }, '↓'),
            h('button', { type: 'button', class: cls.danger, onclick: () => { info.splice(i, 1); renderInfo(); } }, 'Remove'),
          ),
        );
      }),
    );
  };

  async function loadInfo() {
    info = check(await db.from('info_items').select('*').order('sort').returns<InfoRow[]>());
    infoLoadedIds = info.map((r) => r.id);
    renderInfo();
  }
  $('[data-info-add]').addEventListener('click', () => {
    info.push({ id: '', label: '', value: '', href: '', external: false, sort: info.length + 1 });
    renderInfo();
    (infoRows.lastElementChild?.querySelector('input') as HTMLInputElement | null)?.focus();
  });
  $('[data-info-save]').addEventListener('click', (e) =>
    void run(e.currentTarget as HTMLElement, async () => {
      if (info.some((r) => !r.label.trim())) throw new Error('Every item needs a name.');
      const rows = info.map((r, i) => {
        const value = (r.value ?? '').trim();
        const href = (r.href ?? '').trim() || (value ? guessHref(value) : '');
        const id = r.id || `${r.label.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'item'}-${crypto.randomUUID().slice(0, 4)}`;
        return { id, label: r.label.trim(), value: value || null, href: href || null, external: r.external, sort: i + 1 };
      });
      check(await db.from('info_items').upsert(rows));
      const removed = infoLoadedIds.filter((id) => !rows.some((r) => r.id === id));
      if (removed.length) check(await db.from('info_items').delete().in('id', removed));
      await loadInfo();
    }, 'Personal info saved'),
  );

  // ---------- credentials ----------
  const credBox = (k: CredentialKind) => $(`[data-cred="${k}"]`);
  let credFiles: CredentialFileRow[] = [];

  async function loadCredentials() {
    const [creds, files] = await Promise.all([
      db.from('credentials').select('*').returns<CredentialRow[]>(),
      db.from('credential_files').select('*').order('sort').order('created_at').returns<CredentialFileRow[]>(),
    ]);
    for (const c of check(creds)) {
      const box = credBox(c.kind);
      $<HTMLInputElement>('[data-cred-published]', box).checked = c.published;
      if (c.kind === 'bio') { $<HTMLTextAreaElement>('[data-bio]').value = c.bio; updateBioCount(); }
    }
    credFiles = check(files);
    await renderCredFiles();
  }

  const signed = async (path: string) => (await db.storage.from('credentials').createSignedUrl(path, 600)).data?.signedUrl ?? '';

  const removeFile = async (f: CredentialFileRow) => {
    check(await db.from('credential_files').delete().eq('id', f.id));
    await db.storage.from('credentials').remove([f.path]);
  };

  async function renderCredFiles() {
    // CV: one PDF
    const cv = credFiles.find((f) => f.kind === 'cv');
    $('[data-cred-upload-label]', credBox('cv')).textContent = cv ? 'Replace PDF' : 'Upload PDF';
    $('[data-cred-files]', credBox('cv')).replaceChildren(
      cv
        ? h('div', { class: `${cls.row} flex flex-wrap items-center justify-between gap-3` },
            h('p', { class: 'min-w-0 text-[13px]' }, h('span', { class: 'font-medium' }, cv.name), h('span', { class: 'ml-3 text-ink/50' }, fmtSize(cv.size))),
            h('div', { class: 'flex gap-2' },
              h('a', { class: cls.danger, href: await signed(cv.path), target: '_blank', rel: 'noopener' }, 'Open'),
              h('button', { type: 'button', class: cls.danger, onclick: (e) => confirm('Remove the CV?') && void run(e.currentTarget as HTMLElement, async () => { await removeFile(cv); await loadCredentials(); }, 'CV removed') }, 'Remove'),
            ),
          )
        : h('p', { class: 'text-[13px] text-ink/50' }, 'No CV uploaded yet.'),
    );

    // Government ID: photos
    const ids = credFiles.filter((f) => f.kind === 'id');
    const urls = await Promise.all(ids.map((f) => signed(f.path)));
    $('[data-cred-files]', credBox('id')).replaceChildren(
      ...(ids.length
        ? ids.map((f, i) =>
            h('figure', { class: 'relative border border-line bg-white/60' },
              h('img', { src: urls[i], alt: f.name, class: 'aspect-[4/3] w-full object-contain', loading: 'lazy' }),
              h('figcaption', { class: 'flex items-center justify-between gap-2 border-t border-line px-2 py-1.5' },
                h('span', { class: 'truncate text-[11px] text-ink/60', title: f.name }, f.name),
                h('button', { type: 'button', class: 'label shrink-0 text-[9px] text-ink/60 hover:text-orange', onclick: (e) => confirm(`Remove ${f.name}?`) && void run(e.currentTarget as HTMLElement, async () => { await removeFile(f); await loadCredentials(); }, 'Photo removed') }, 'Remove'),
              ),
            ),
          )
        : [h('p', { class: 'col-span-full text-[13px] text-ink/50' }, 'No ID photos uploaded yet.')]),
    );
  }

  // visible-to-visitors switches save straight away
  root.querySelectorAll<HTMLElement>('[data-cred]').forEach((box) => {
    const kind = box.dataset.cred as CredentialKind;
    $<HTMLInputElement>('[data-cred-published]', box).addEventListener('change', (e) => {
      const on = (e.target as HTMLInputElement).checked;
      void run(null, async () => check(await db.from('credentials').update({ published: on }).eq('kind', kind)), on ? 'Now visible to visitors' : 'Hidden from visitors');
    });
  });

  // uploads: CV must be a PDF (replaces the old one); ID takes any image format, several at once
  root.querySelectorAll<HTMLInputElement>('[data-cred-upload]').forEach((input) => {
    const kind = input.closest<HTMLElement>('[data-cred]')!.dataset.cred as 'cv' | 'id';
    input.addEventListener('change', () => {
      const files = Array.from(input.files ?? []);
      input.value = '';
      if (!files.length) return;
      void run(input.closest('label'), async () => {
        for (const f of files) {
          const mime = mimeOf(f);
          if (kind === 'cv' && mime !== 'application/pdf') throw new Error('The CV must be a PDF file.');
          if (kind === 'id' && !mime.startsWith('image/')) throw new Error(`${f.name} isn’t a photo. The ID only takes image files.`);
          if (f.size > 15 * 1024 * 1024) throw new Error(`${f.name} is over 15 MB.`);
        }
        const old = kind === 'cv' ? credFiles.find((f) => f.kind === 'cv') : undefined;
        if (old) await removeFile(old); // one CV only
        const start = credFiles.filter((f) => f.kind === kind).length;
        for (const [i, f] of files.entries()) {
          const path = newPath(kind, f);
          const mime = mimeOf(f);
          check(await db.storage.from('credentials').upload(path, f, { contentType: mime }));
          const ins = await db.from('credential_files').insert({ kind, path, name: f.name, mime, size: f.size, sort: start + i + 1 });
          if (ins.error) { await db.storage.from('credentials').remove([path]); throw new Error(ins.error.message); }
        }
        await loadCredentials();
      }, kind === 'cv' ? 'CV uploaded' : files.length > 1 ? `${files.length} photos added` : 'Photo added');
    });
  });

  // biography
  const bio = $<HTMLTextAreaElement>('[data-bio]');
  const bioCount = $('[data-bio-count]');
  function updateBioCount() {
    const words = bio.value.trim() ? bio.value.trim().split(/\s+/).length : 0;
    bioCount.textContent = `${words} words · ${bio.value.length.toLocaleString()} / 20,000 characters`;
  }
  bio.addEventListener('input', updateBioCount);
  $('[data-bio-save]').addEventListener('click', (e) =>
    void run(e.currentTarget as HTMLElement, async () => check(await db.from('credentials').update({ bio: bio.value.trim() }).eq('kind', 'bio')), 'Biography saved'),
  );

  // ---------- experience ----------
  const expList = $('[data-exp-list]');
  const expForm = $<HTMLFormElement>('[data-exp-form]');
  const expError = $('[data-exp-error]');
  const expCount = $('[data-exp-count]');
  const photoPreview = $<HTMLImageElement>('[data-exp-photo-preview]');
  let exps: ExperienceRow[] = [];
  let editing: ExperienceRow | null = null;
  let pendingPhoto: File | null = null;
  let removePhoto = false;
  const field = <T extends HTMLInputElement | HTMLTextAreaElement = HTMLInputElement>(n: string) => expForm.elements.namedItem(n) as T;

  async function loadExperiences() {
    exps = check(await db.from('experiences_view').select('*').order('sort').order('created_at').returns<ExperienceRow[]>());
    expList.replaceChildren(
      ...(exps.length
        ? exps.map((x, i) =>
            h('li', { class: `${cls.row} flex flex-wrap items-center gap-4` },
              h('span', { class: 'text-[15px] font-medium tabular-nums text-ink/50' }, String(i + 1).padStart(2, '0')),
              h('div', { class: 'grid size-[46px] shrink-0 place-items-center overflow-hidden bg-card' },
                x.photo_path ? h('img', { src: mediaUrl(x.photo_path), alt: '', class: 'size-full object-cover' }) : null),
              h('div', { class: 'min-w-0 flex-1' },
                h('p', { class: 'truncate text-[14px] font-medium' }, x.title, !x.published && h('span', { class: 'label ml-3 bg-ink/10 px-1.5 py-0.5 text-[9px] text-ink/60' }, 'Hidden')),
                h('p', { class: 'mt-1 truncate text-[12px] text-ink/60' }, [x.company, x.period_label, x.duration_label].filter(Boolean).join(' · ') || 'No dates yet'),
              ),
              h('div', { class: 'flex gap-2' },
                h('button', { type: 'button', class: cls.icon, 'aria-label': 'Move up', disabled: i === 0, onclick: (e) => moveExp(i, -1, e.currentTarget as HTMLElement) }, '↑'),
                h('button', { type: 'button', class: cls.icon, 'aria-label': 'Move down', disabled: i === exps.length - 1, onclick: (e) => moveExp(i, 1, e.currentTarget as HTMLElement) }, '↓'),
                h('button', { type: 'button', class: cls.danger, onclick: () => openExp(x) }, 'Edit'),
                h('button', { type: 'button', class: cls.danger, onclick: (e) => confirm(`Delete “${x.title}”?`) && void run(e.currentTarget as HTMLElement, async () => {
                  check(await db.from('experiences').delete().eq('id', x.id));
                  if (x.photo_path) await db.storage.from('media').remove([x.photo_path]);
                  if (editing?.id === x.id) closeExp();
                  await loadExperiences();
                }, 'Experience deleted') }, 'Delete'),
              ),
            ),
          )
        : [h('li', { class: 'text-[13px] text-ink/50' }, 'No experience added yet. The site shows the “No experience yet…” cards.')]),
    );
  }

  const moveExp = (i: number, d: number, btn: HTMLElement) => {
    const ids = exps.map((x) => x.id);
    [ids[i], ids[i + d]] = [ids[i + d], ids[i]];
    void run(btn, async () => { check(await db.rpc('reorder_experiences', { ids })); await loadExperiences(); });
  };

  const updateExpCount = () => (expCount.textContent = `${field<HTMLTextAreaElement>('description').value.length} / 4,000`);
  const showPhoto = (src: string) => { photoPreview.src = src; photoPreview.classList.toggle('hidden', !src); };

  function openExp(x: ExperienceRow | null) {
    editing = x;
    pendingPhoto = null;
    removePhoto = false;
    expForm.reset();
    expError.textContent = '';
    $('[data-exp-form-title]').textContent = x ? `Edit: ${x.title}` : 'New experience';
    field('title').value = x?.title ?? '';
    field('company').value = x?.company ?? '';
    field('location').value = x?.location ?? '';
    field('start').value = x?.start_date?.slice(0, 7) ?? '';
    field('end').value = x?.end_date?.slice(0, 7) ?? '';
    field('current').checked = !!x?.start_date && !x.end_date;
    field('end').disabled = field('current').checked;
    field<HTMLTextAreaElement>('description').value = x?.description ?? '';
    field('published').checked = x?.published ?? true;
    showPhoto(x?.photo_path ? mediaUrl(x.photo_path) : '');
    updateExpCount();
    expForm.classList.add('is-open');
    expForm.scrollIntoView({ behavior: 'smooth', block: 'start' });
    field('title').focus({ preventScroll: true });
  }
  function closeExp() { expForm.classList.remove('is-open'); editing = null; }

  $('[data-exp-new]').addEventListener('click', () => openExp(null));
  $('[data-exp-cancel]').addEventListener('click', closeExp);
  field<HTMLTextAreaElement>('description').addEventListener('input', updateExpCount);
  field('current').addEventListener('change', () => { field('end').disabled = field('current').checked; if (field('current').checked) field('end').value = ''; });
  field('photo').addEventListener('change', () => {
    const f = field('photo').files?.[0];
    if (!f) return;
    if (!mimeOf(f).startsWith('image/')) { field('photo').value = ''; return void toast('Please choose an image file.', 'error'); }
    if (f.size > 10 * 1024 * 1024) { field('photo').value = ''; return void toast('That photo is over 10 MB.', 'error'); }
    pendingPhoto = f;
    removePhoto = false;
    showPhoto(URL.createObjectURL(f));
  });
  $('[data-exp-photo-remove]').addEventListener('click', () => { pendingPhoto = null; removePhoto = true; field('photo').value = ''; showPhoto(''); });

  expForm.addEventListener('submit', (e) => {
    e.preventDefault();
    expError.textContent = '';
    const title = field('title').value.trim();
    const start = field('start').value;
    const end = field('current').checked ? '' : field('end').value;
    if (!title) { expError.textContent = 'Add a job title.'; return field('title').focus(); }
    if (end && !start) { expError.textContent = 'Add when you started.'; return field('start').focus(); }
    if (start && end && end < start) { expError.textContent = 'The end date is before the start date.'; return field('end').focus(); }

    void run(expForm.querySelector('[type=submit]'), async () => {
      const old = editing?.photo_path ?? null;
      let photo_path = removePhoto ? null : old;
      if (pendingPhoto) {
        photo_path = newPath('experience', pendingPhoto);
        check(await db.storage.from('media').upload(photo_path, pendingPhoto, { contentType: mimeOf(pendingPhoto) }));
      }
      const row = {
        title,
        company: field('company').value.trim(),
        location: field('location').value.trim(),
        start_date: start ? `${start}-01` : null,
        end_date: end ? `${end}-01` : null,
        description: field<HTMLTextAreaElement>('description').value.trim(),
        published: field('published').checked,
        photo_path,
      };
      if (editing) check(await db.from('experiences').update(row).eq('id', editing.id));
      else check(await db.from('experiences').insert({ ...row, sort: (exps.at(-1)?.sort ?? 0) + 1 }));
      if (old && old !== photo_path) await db.storage.from('media').remove([old]);
      closeExp();
      await loadExperiences();
    }, 'Experience saved');
  });

  // ---------- education ----------
  const eduRows = $('[data-edu-rows]');
  let edu: EducationRow[] = [];
  async function loadEducation() {
    edu = check(await db.from('education').select('*').order('sort').returns<EducationRow[]>());
    eduRows.replaceChildren(
      ...edu.map((r) =>
        h('div', { class: `${cls.row} grid gap-3 md:grid-cols-[1fr_1.6fr_1.6fr]` },
          h('label', {}, h('span', { class: cls.label }, 'Level'), h('input', { class: cls.input, value: r.level, maxlength: 40, oninput: (e) => (r.level = (e.target as HTMLInputElement).value) })),
          h('label', {}, h('span', { class: cls.label }, 'School'), h('input', { class: cls.input, value: r.school, maxlength: 120, oninput: (e) => (r.school = (e.target as HTMLInputElement).value) })),
          h('label', {}, h('span', { class: cls.label }, 'Link (optional)'), h('input', { class: cls.input, value: r.href ?? '', placeholder: 'https://…', oninput: (e) => (r.href = (e.target as HTMLInputElement).value) })),
        ),
      ),
    );
  }
  $('[data-edu-save]').addEventListener('click', (e) =>
    void run(e.currentTarget as HTMLElement, async () => {
      if (edu.some((r) => !r.level.trim() || !r.school.trim())) throw new Error('Every school needs a level and a name.');
      const rows = edu.map((r) => {
        const href = (r.href ?? '').trim();
        return { ...r, level: r.level.trim(), school: r.school.trim(), href: href ? (href.startsWith('http') ? href : `https://${href}`) : null };
      });
      check(await db.from('education').upsert(rows));
      await loadEducation();
    }, 'Education saved'),
  );

  // ---------- messages ----------
  const msgList = $('[data-msg-list]');
  async function loadMessages() {
    const msgs = check(await db.from('messages').select('*').order('created_at', { ascending: false }).returns<MessageRow[]>());
    msgList.replaceChildren(
      ...(msgs.length
        ? msgs.map((m) =>
            h('li', { class: `${cls.row} ${m.is_read ? '' : 'border-l-2 border-l-orange'}` },
              h('div', { class: 'flex flex-wrap items-baseline justify-between gap-3' },
                h('p', { class: `text-[14px] ${m.is_read ? '' : 'font-semibold'}` },
                  `${m.first_name} ${m.last_name}`,
                  m.company && h('span', { class: 'ml-2 font-normal text-ink/55' }, `· ${m.company}`)),
                h('time', { class: 'text-[12px] text-ink/50', datetime: m.created_at }, fmtDate(m.created_at)),
              ),
              h('a', { class: 'mt-1 inline-block text-[12px] text-ink/70 underline decoration-ink/25 underline-offset-4 hover:text-orange', href: `mailto:${m.email}` }, m.email),
              h('p', { class: 'mt-3 whitespace-pre-line text-[13px] leading-[1.6] text-ink/85' }, m.message),
              h('div', { class: 'mt-4 flex flex-wrap gap-2' },
                h('a', { class: cls.danger, href: `mailto:${m.email}?subject=${encodeURIComponent('Re: Build with me')}` }, 'Reply by email'),
                h('button', { type: 'button', class: cls.danger, onclick: (e) => void run(e.currentTarget as HTMLElement, async () => { check(await db.from('messages').update({ is_read: !m.is_read }).eq('id', m.id)); await loadMessages(); }) }, m.is_read ? 'Mark unread' : 'Mark read'),
                h('button', { type: 'button', class: cls.danger, onclick: (e) => confirm('Delete this message?') && void run(e.currentTarget as HTMLElement, async () => { check(await db.from('messages').delete().eq('id', m.id)); await loadMessages(); }, 'Message deleted') }, 'Delete'),
              ),
            ),
          )
        : [h('li', { class: 'text-[13px] text-ink/50' }, 'No messages yet.')]),
    );
  }

  // ---------- start ----------
  const recovery = (window as any).__adminRecovery as string;
  const { data } = await db.auth.getSession(); // also signs in from the emailed reset link
  if (recovery === 'recovery' && data.session) return setState('reset');
  if (recovery && recovery !== 'recovery') return showForgot(`That reset link didn’t work (${recovery}). Request a new one.`, 'error');
  if (data.session) await enter();
  else setState('login');
}
