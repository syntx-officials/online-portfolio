// Opens the portrait credential preview when a credential is picked ("credential-change" from credential-select.ts).
// The page behind is blurred; the Download block is lifted above the blur so it stays sharp and clickable.
// The panel is centred on screen; only if that would cover the Download button (small screens) does it move
// to the biggest free area left of / above / below the button.
import { KIND_BY_LABEL, getCredential } from '@/lib/credentials';

const RATIO = 1.414; // A4 portrait
const GAP = 24;
const MAX_H = 760;

export function initCredentialPreview(root: HTMLElement) {
  const panel = root.querySelector<HTMLElement>('[data-cred-preview-panel]')!;
  const nameEl = root.querySelector<HTMLElement>('[data-cred-preview-name]')!;
  const lift = document.querySelector<HTMLElement>('[data-cred-download]');
  const dlBtn = lift?.querySelector<HTMLElement>('[data-cred-download-btn]');
  const select = document.querySelector<HTMLElement>('[data-cred-select]');
  if (!lift || !dlBtn || !select) return;
  const isOpen = () => root.dataset.open === 'true';

  const place = () => {
    const b = dlBtn.getBoundingClientRect();
    const vw = window.innerWidth, vh = window.innerHeight;
    // 1) Screen-centred, if that leaves the Download button uncovered (normal on desktop).
    //    If the button sits beside the centre, shrink the panel (still centred) until it clears it.
    let cw = Math.min(vh - 2 * GAP, (vw - 2 * GAP) * RATIO, MAX_H) / RATIO;
    if (b.left > vw / 2) cw = Math.min(cw, 2 * (b.left - GAP - vw / 2));
    else if (b.right < vw / 2) cw = Math.min(cw, 2 * (vw / 2 - b.right - GAP));
    const ch = cw * RATIO;
    const c = { x: (vw - cw) / 2, y: (vh - ch) / 2, w: cw, h: ch };
    const hits = c.x < b.right + GAP && c.x + c.w > b.left - GAP && c.y < b.bottom + GAP && c.y + c.h > b.top - GAP;
    if (!hits && cw >= 260) {
      Object.assign(panel.style, { left: `${c.x}px`, top: `${c.y}px`, width: `${c.w}px`, height: `${c.h}px` });
      return;
    }
    // 2) Otherwise (small screens) use the biggest free area beside / above / below the button.
    const regions = [
      { x: GAP, y: GAP, w: b.left - 2 * GAP, h: vh - 2 * GAP },          // left of button
      { x: GAP, y: GAP, w: vw - 2 * GAP, h: b.top - 2 * GAP },           // above
      { x: GAP, y: b.bottom + GAP, w: vw - 2 * GAP, h: vh - b.bottom - 2 * GAP }, // below
    ];
    let best = { x: 0, y: 0, w: 0, h: 0 };
    for (const r of regions) {
      const h = Math.min(r.h, r.w * RATIO, MAX_H);
      if (h > best.h) best = { x: r.x + (r.w - h / RATIO) / 2, y: r.y + (r.h - h) / 2, w: h / RATIO, h };
    }
    Object.assign(panel.style, { left: `${best.x}px`, top: `${best.y}px`, width: `${best.w}px`, height: `${best.h}px` });
  };

  let raf = 0;
  const onMove = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(place); };

  const body = root.querySelector<HTMLElement>('[data-cred-preview-body]')!;
  const note = (text: string) => {
    const p = document.createElement('p');
    p.className = 'label grid h-full place-items-center px-6 text-center text-[10px] text-ink/35';
    p.textContent = text;
    body.replaceChildren(p);
  };
  let token = 0;
  const fill = async (name: string) => {
    const mine = ++token;
    const kind = KIND_BY_LABEL[name];
    note('Loading…');
    const c = kind ? await getCredential(kind, name) : null;
    if (mine !== token) return; // a different credential was picked meanwhile
    if (!c?.available) return note(body.dataset.empty ?? '');
    if (c.kind === 'cv') {
      const frame = document.createElement('iframe');
      frame.src = `${c.files[0].url}#view=FitH&toolbar=0`;
      frame.title = `${name} (PDF)`;
      frame.className = 'absolute inset-0 size-full bg-white';
      body.replaceChildren(frame);
    } else if (c.kind === 'id') {
      const wrap = document.createElement('div');
      wrap.className = 'flex flex-col gap-4 p-4';
      c.files.forEach((f, i) => {
        const img = document.createElement('img');
        img.src = f.url;
        img.alt = `${name}, photo ${i + 1} of ${c.files.length}`;
        img.className = 'w-full border border-line bg-white object-contain';
        wrap.append(img);
      });
      body.replaceChildren(wrap);
    } else {
      const text = document.createElement('div');
      text.className = 'whitespace-pre-line px-7 py-6 text-[13px] leading-[1.7] text-ink/85';
      text.textContent = c.bio;
      body.replaceChildren(text);
    }
  };

  const open = (name: string) => {
    nameEl.textContent = name;
    void fill(name);
    dlBtn.scrollIntoView({ block: 'nearest' });
    place();
    lift.classList.add('z-[70]');
    lift.dataset.pulse = 'true'; // shockwave pulse (global.css "Download pulse")
    root.dataset.open = 'true';
    window.addEventListener('resize', onMove);
    window.addEventListener('scroll', onMove, { passive: true });
    dlBtn.focus();
  };

  const close = () => {
    if (!isOpen()) return;
    root.dataset.open = 'false';
    lift.dataset.pulse = 'false';
    window.removeEventListener('resize', onMove);
    window.removeEventListener('scroll', onMove);
    // drop the lift after the fade so the button doesn't pop under the fading blur
    window.setTimeout(() => { if (!isOpen()) lift.classList.remove('z-[70]'); }, 200);
    select.querySelector<HTMLElement>('[data-cred-trigger]')?.focus();
  };

  select.addEventListener('credential-change', (e) => open((e as CustomEvent<{ name: string }>).detail.name));
  root.querySelector('[data-cred-preview-backdrop]')!.addEventListener('click', close);
  root.querySelector('[data-cred-preview-close]')!.addEventListener('click', close);
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && isOpen()) close(); });
}
