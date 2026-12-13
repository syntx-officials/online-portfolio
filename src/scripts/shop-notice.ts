// Small "coming soon" popover under a header item (used by SHOP).
// Opens on click, closes on second click, outside click, Escape, or after a few seconds.
// The message is written into a role="status" region on open so screen readers announce it.
const AUTO_CLOSE_MS = 3500;

export function initNotice(root: HTMLElement) {
  const trigger = root.querySelector<HTMLButtonElement>('[data-notice-trigger]')!;
  const text = root.querySelector<HTMLElement>('[data-notice-text]')!;
  const message = root.dataset.noticeMessage ?? '';
  let timer: number | undefined;

  const setOpen = (open: boolean) => {
    root.dataset.open = String(open);
    trigger.setAttribute('aria-expanded', String(open));
    text.textContent = open ? message : '';
    window.clearTimeout(timer);
    if (open) timer = window.setTimeout(() => setOpen(false), AUTO_CLOSE_MS);
  };

  trigger.addEventListener('click', () => setOpen(root.dataset.open !== 'true'));
  document.addEventListener('click', (e) => {
    if (root.dataset.open === 'true' && !root.contains(e.target as Node)) setOpen(false);
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && root.dataset.open === 'true') { setOpen(false); trigger.focus(); }
  });
  // keep it open while the pointer is on it
  root.addEventListener('pointerenter', () => window.clearTimeout(timer));
  root.addEventListener('pointerleave', () => {
    if (root.dataset.open === 'true') timer = window.setTimeout(() => setOpen(false), AUTO_CLOSE_MS);
  });
}
