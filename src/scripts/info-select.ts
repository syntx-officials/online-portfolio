// Personal-info picker: choosing an option replaces the value line above the button.
// Options with an href render the value as a link (tel:, mailto:, or an external URL in a new tab).
// Options with no value yet show the "pending" text.
// The list can be rebuilt from Supabase (`info_items`) with setInfoItems(); listeners are delegated so that just works.
import type { InfoRow } from '@/lib/supabase';

const OPTION_CLASS =
  'label flex h-[35px] cursor-pointer items-center px-4 text-[11px] transition-colors duration-150 hover:bg-ink hover:text-white focus:bg-ink focus:text-white focus:outline-none aria-selected:bg-ink aria-selected:text-white';

export function initInfoSelect(root: HTMLElement) {
  const trigger = root.querySelector<HTMLButtonElement>('[data-info-trigger]')!;
  const label = root.querySelector<HTMLElement>('[data-info-label]')!;
  const valueEl = root.querySelector<HTMLElement>('[data-info-value]')!;
  const list = root.querySelector<HTMLElement>('[data-info-list]')!;
  const pending = root.dataset.pending ?? '';
  const options = () => Array.from(list.querySelectorAll<HTMLElement>('[role="option"]'));
  const selected = () => options().find((o) => o.getAttribute('aria-selected') === 'true') ?? options()[0];

  const setOpen = (open: boolean, focusSelected = false) => {
    root.dataset.open = String(open);
    trigger.setAttribute('aria-expanded', String(open));
    if (open && focusSelected) selected()?.focus();
  };

  const renderValue = (opt: HTMLElement) => {
    const { value, href, external } = opt.dataset;
    valueEl.replaceChildren();
    if (!value) {
      valueEl.textContent = pending;
      valueEl.classList.add('text-ink/50');
      return;
    }
    valueEl.classList.remove('text-ink/50');
    if (!href) { valueEl.textContent = value; return; }

    const a = document.createElement('a');
    a.href = href;
    a.className = 'group inline-flex items-center gap-2 underline decoration-ink/30 underline-offset-4 transition-colors duration-200 hover:text-orange hover:decoration-orange';
    a.textContent = value;
    if (external === 'true') {
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      a.setAttribute('aria-label', `${value} (opens in a new tab)`);
      // small ↗ arrow, matches the site's line icons
      a.insertAdjacentHTML('beforeend', '<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="square" aria-hidden="true" class="shrink-0 transition-transform duration-200 group-hover:-translate-y-px group-hover:translate-x-px"><path d="M7 17L17 7M8 7h9v9"/></svg>');
    }
    valueEl.append(a);
  };

  const choose = (opt: HTMLElement, focus = true) => {
    options().forEach((o) => o.setAttribute('aria-selected', String(o === opt)));
    label.textContent = opt.dataset.label ?? '';
    renderValue(opt);
    setOpen(false);
    if (focus) trigger.focus();
  };

  trigger.addEventListener('click', () => setOpen(root.dataset.open !== 'true', true));
  trigger.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); setOpen(true, true); }
  });

  list.addEventListener('click', (e) => {
    const opt = (e.target as HTMLElement).closest<HTMLElement>('[role="option"]');
    if (opt) choose(opt);
  });
  list.addEventListener('keydown', (e) => {
    const opts = options();
    const i = opts.indexOf(e.target as HTMLElement);
    if (i < 0) return;
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); choose(opts[i]); }
    else if (e.key === 'ArrowDown') { e.preventDefault(); opts[Math.min(i + 1, opts.length - 1)].focus(); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); opts[Math.max(i - 1, 0)].focus(); }
    else if (e.key === 'Escape' || e.key === 'Tab') { setOpen(false); if (e.key === 'Escape') trigger.focus(); }
  });

  document.addEventListener('click', (e) => {
    if (root.dataset.open === 'true' && !root.contains(e.target as Node)) setOpen(false);
  });

  // live data from Supabase: rebuild the options, keep the same item selected if it still exists
  root.addEventListener('info-items', ((e: CustomEvent<InfoRow[]>) => {
    const rows = e.detail;
    if (!rows.length) return;
    const keep = selected()?.dataset.id;
    list.replaceChildren(
      ...rows.map((r) => {
        const li = document.createElement('li');
        li.setAttribute('role', 'option');
        li.setAttribute('aria-selected', 'false');
        li.tabIndex = -1;
        li.className = OPTION_CLASS;
        li.dataset.id = r.id;
        li.dataset.label = r.label;
        li.dataset.value = r.value ?? '';
        li.dataset.href = r.href ?? '';
        li.dataset.external = String(r.external);
        li.textContent = r.label;
        return li;
      }),
    );
    choose(options().find((o) => o.dataset.id === keep) ?? options()[0], false);
  }) as EventListener);
}
