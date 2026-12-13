// Rotates experience cards through the five reference slots (-2..2).
// Cards can be swapped for live ones from Supabase: dispatch "carousel-reload" on the root after replacing them.
export function initCarousel(root: HTMLElement) {
  const section = root.closest('section');
  const prev = section?.querySelector<HTMLButtonElement>('[data-carousel-prev]');
  const next = section?.querySelector<HTMLButtonElement>('[data-carousel-next]');
  let cards: HTMLElement[] = [];
  let active = Number(root.dataset.active ?? 0);

  const render = () => {
    const n = cards.length;
    cards.forEach((card, i) => {
      // shortest signed distance on a ring
      let pos = (i - active + n) % n;
      if (pos > n / 2) pos -= n;
      const prevPos = Number(card.dataset.pos);
      if (Math.abs(pos - prevPos) > 2) {
        // wrapping end-to-end: jump without transition, then fade back in
        card.classList.add('is-wrapping');
        card.dataset.pos = String(pos);
        void card.offsetWidth; // commit the jump before re-enabling transitions
        requestAnimationFrame(() => card.classList.remove('is-wrapping'));
      }
      card.dataset.pos = String(pos);
      card.setAttribute('aria-hidden', pos === 0 ? 'false' : 'true');
      card.querySelectorAll<HTMLElement>('a, button').forEach((el) => (el.tabIndex = pos === 0 ? 0 : -1));
    });
    root.dataset.active = String(active);
    // nothing to rotate with a single card
    [prev, next].forEach((b) => b && (b.hidden = n < 2));
  };

  const load = () => {
    cards = Array.from(root.querySelectorAll<HTMLElement>('[data-card]'));
    active = Math.min(Math.max(Number(root.dataset.active ?? 0), 0), Math.max(cards.length - 1, 0));
    render();
  };

  const go = (delta: number) => { if (cards.length) { active = (active + delta + cards.length) % cards.length; render(); } };

  prev?.addEventListener('click', () => go(-1));
  next?.addEventListener('click', () => go(1));
  root.addEventListener('click', (e) => {
    const card = (e.target as HTMLElement).closest<HTMLElement>('[data-card]');
    if (card && card.dataset.pos !== '0') { active = cards.indexOf(card); render(); }
  });
  root.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft') { e.preventDefault(); go(-1); }
    if (e.key === 'ArrowRight') { e.preventDefault(); go(1); }
  });
  root.addEventListener('carousel-reload', load);

  load();
}
