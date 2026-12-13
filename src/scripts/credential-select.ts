// Credentials listbox (click, Enter/Space, arrows, Escape, outside click). Floating list, starts closed.
// Choosing an item fires "credential-change", which opens the preview (credential-preview.ts).
import { KIND_BY_LABEL, getCredential, downloadCredential } from '@/lib/credentials';

export function initCredentialSelect(root: HTMLElement) {
  const trigger = root.querySelector<HTMLButtonElement>('[data-cred-trigger]')!;
  const value = root.querySelector<HTMLElement>('[data-cred-value]')!;
  const options = Array.from(root.querySelectorAll<HTMLElement>('[role="option"]'));

  const setOpen = (open: boolean) => {
    root.dataset.open = String(open);
    trigger.setAttribute('aria-expanded', String(open));
  };

  const choose = (opt: HTMLElement) => {
    options.forEach((o) => o.setAttribute('aria-selected', String(o === opt)));
    value.textContent = opt.dataset.value ?? '';
    setOpen(false);
    trigger.focus();
    root.dispatchEvent(new CustomEvent('credential-change', { detail: { name: opt.dataset.value ?? '' } })); // opens the preview
  };

  trigger.addEventListener('click', () => {
    const open = root.dataset.open !== 'true';
    setOpen(open);
    if (open) (options.find((o) => o.getAttribute('aria-selected') === 'true') ?? options[0]).focus();
  });

  options.forEach((opt, i) => {
    opt.addEventListener('click', () => choose(opt));
    opt.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); choose(opt); }
      if (e.key === 'ArrowDown') { e.preventDefault(); options[Math.min(i + 1, options.length - 1)].focus(); }
      if (e.key === 'ArrowUp') { e.preventDefault(); options[Math.max(i - 1, 0)].focus(); }
      if (e.key === 'Escape') { setOpen(false); trigger.focus(); }
    });
  });

  document.addEventListener('click', (e) => {
    if (root.dataset.open === 'true' && !root.contains(e.target as Node) && !(e.target as Element).closest?.('[data-cred-download-btn]')) setOpen(false);
  });

  // "Download" button: CV → PDF, Government ID → photos, Biography → .txt — all from Supabase (src/lib/credentials.ts).
  const wrap = document.querySelector<HTMLElement>('[data-cred-download]');
  const btn = wrap?.querySelector<HTMLElement>('[data-cred-download-btn]');
  const msg = wrap?.querySelector<HTMLElement>('[data-cred-download-msg]');
  if (!wrap || !btn || !msg) return;
  let timer = 0;
  const say = (text: string) => {
    msg.textContent = text;
    clearTimeout(timer);
    timer = window.setTimeout(() => (msg.textContent = ''), 3000);
  };

  btn.addEventListener('click', async () => {
    const chosen = options.find((o) => o.getAttribute('aria-selected') === 'true')?.dataset.value;
    if (!chosen) {
      say(wrap.dataset.needChoice ?? '');
      setOpen(true);
      options[0].focus();
      return;
    }
    const kind = KIND_BY_LABEL[chosen];
    const cred = kind ? await getCredential(kind, chosen) : null;
    if (!cred?.available) return say((wrap.dataset.notReady ?? '').replace('{name}', chosen));
    downloadCredential(cred, wrap.dataset.owner ?? 'Ian Asser C.');
  });
}
