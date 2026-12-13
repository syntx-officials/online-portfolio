// Experience carousel.
// Desktop (≥1024px): cards rotate through the five reference slots (-2..2) with transform + clip-path.
// Phone/tablet (<1024px): the same cards sit in a horizontal swipe row (CSS scroll-snap, global.css);
// the card nearest the middle is "current" (full brightness), arrows scroll one card, counter shows "02 / 05".
// Cards can be swapped for live ones from Supabase: dispatch "carousel-reload" on the root after replacing them.
const mq = window.matchMedia('(max-width: 1023px)');

export function initCarousel(root: HTMLElement) {
  const section = root.closest('section');
  const prev = section?.querySelector<HTMLButtonElement>('[data-carousel-prev]');
  const next = section?.querySelector<HTMLButtonElement>('[data-carousel-next]');
  const count = section?.querySelector<HTMLElement>('[data-carousel-count]');
  let cards: HTMLElement[] = [];
  let active = Number(root.dataset.active ?? 0);
  const swipe = () => mq.matches;
  const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const updateCount = () => {
    if (count) count.textContent = `${String(active + 1).padStart(2, '0')} / ${String(cards.length).padStart(2, '0')}`;
  };

  // desktop slots (kept up to date in swipe mode too, so switching width is seamless)
  const render = () => {
    const n = cards.length;
    cards.forEach((card, i) => {
      let pos = (i - active + n) % n; // shortest signed distance on a ring
      if (pos > n / 2) pos -= n;
      const prevPos = Number(card.dataset.pos);
      if (!swipe() && Math.abs(pos - prevPos) > 2) {
        // wrapping end-to-end: jump without transition, then fade back in
        card.classList.add('is-wrapping');
        card.dataset.pos = String(pos);
        void card.offsetWidth;
        requestAnimationFrame(() => card.classList.remove('is-wrapping'));
      }
      card.dataset.pos = String(pos);
      card.toggleAttribute('data-current', i === active);
      // desktop hides side cards from assistive tech; in the swipe row every card is really visible
      const hidden = !swipe() && pos !== 0;
      card.setAttribute('aria-hidden', String(hidden));
      card.querySelectorAll<HTMLElement>('a, button').forEach((el) => (el.tabIndex = hidden ? -1 : 0));
    });
    root.dataset.active = String(active);
    [prev, next].forEach((b) => b && (b.hidden = n < 2));
    updateCount();
  };

  // swipe row: centre a card
  const scrollToCard = (i: number, smooth = true) => {
    const c = cards[i];
    if (!c) return;
    root.scrollTo({ left: c.offsetLeft - (root.clientWidth - c.offsetWidth) / 2, behavior: smooth && !reduced() ? 'smooth' : 'auto' });
  };

  const setActive = (i: number) => {
    if (!cards.length) return;
    active = (i + cards.length) % cards.length;
    render();
    if (swipe()) scrollToCard(active);
  };
  const go = (delta: number) => setActive(active + delta);

  // swipe row: whichever card is nearest the middle becomes current
  let raf = 0;
  root.addEventListener('scroll', () => {
    if (!swipe()) return;
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(() => {
      const mid = root.scrollLeft + root.clientWidth / 2;
      let best = 0;
      cards.forEach((c, i) => {
        if (Math.abs(c.offsetLeft + c.offsetWidth / 2 - mid) < Math.abs(cards[best].offsetLeft + cards[best].offsetWidth / 2 - mid)) best = i;
      });
      if (best !== active) { active = best; render(); }
    });
  }, { passive: true });

  const load = () => {
    cards = Array.from(root.querySelectorAll<HTMLElement>('[data-card]'));
    active = Math.min(Math.max(Number(root.dataset.active ?? 0), 0), Math.max(cards.length - 1, 0));
    render();
    if (swipe()) requestAnimationFrame(() => scrollToCard(active, false));
  };

  prev?.addEventListener('click', () => go(-1));
  next?.addEventListener('click', () => go(1));
  root.addEventListener('click', (e) => {
    const card = (e.target as HTMLElement).closest<HTMLElement>('[data-card]');
    if (!card || card.hasAttribute('data-current')) return;
    if ((e.target as HTMLElement).closest('a')) e.preventDefault(); // first tap on a side card only brings it in
    setActive(cards.indexOf(card));
  });
  root.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft') { e.preventDefault(); go(-1); }
    if (e.key === 'ArrowRight') { e.preventDefault(); go(1); }
  });
  root.addEventListener('carousel-reload', load);
  mq.addEventListener('change', () => { render(); if (swipe()) scrollToCard(active, false); });

  load();
}
