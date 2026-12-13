// Fills the public page with the live data from Supabase (edited in /admin).
// The page ships with the built-in text from src/data/site.ts, so it still works if Supabase is unreachable;
// once the data arrives it replaces what changed. Mapping:
//   [data-content="key"]          ← content.value   (multi-line: data-line-class / data-line-tag / data-line-break)
//   [data-photo="hero-lookbook"]  ← content 'hero.photo' (path in the `media` bucket)
//   [data-info-select]            ← info_items
//   [data-edu="0..2"]             ← education
//   [data-carousel]               ← experiences_view (published only — enforced by RLS)
import { supabase, mediaUrl, type ContentRow, type InfoRow, type EducationRow, type ExperienceRow } from '@/lib/supabase';

function applyText(el: HTMLElement, value: string) {
  const lines = value.split('\n').map((l) => l.trim()).filter(Boolean);
  const { lineClass, lineTag } = el.dataset;
  if (lineClass !== undefined || lineTag !== undefined) {
    el.replaceChildren(
      ...lines.map((l) => {
        const s = document.createElement(lineTag ?? 'span');
        if (lineClass) s.className = lineClass;
        s.textContent = l;
        return s;
      }),
    );
  } else if (el.hasAttribute('data-line-break')) {
    el.replaceChildren(...lines.flatMap((l, i) => (i ? [document.createElement('br'), l] : [l])));
  } else {
    el.textContent = value;
  }
}

function applyContent(rows: ContentRow[]) {
  const map = new Map(rows.map((r) => [r.key, r.value]));
  document.querySelectorAll<HTMLElement>('[data-content]').forEach((el) => {
    const v = map.get(el.dataset.content!);
    if (v !== undefined && v.trim() !== '') applyText(el, v);
  });
  const photo = map.get('hero.photo');
  const img = document.querySelector<HTMLImageElement>('[data-photo="hero-lookbook"] img');
  if (img && photo) {
    img.removeAttribute('srcset');
    img.src = mediaUrl(photo);
    img.style.objectPosition = 'center';
  }
  const alt = map.get('hero.photo_alt');
  if (img && alt) img.alt = alt;
}

function applyEducation(rows: EducationRow[]) {
  rows.forEach((r, i) => {
    const cell = document.querySelector<HTMLElement>(`[data-edu="${i}"]`);
    if (!cell) return;
    cell.querySelector<HTMLElement>('[data-edu-level]')!.textContent = r.level;
    const school = cell.querySelector<HTMLElement>('[data-edu-school]')!;
    if (r.href) {
      const a = document.createElement('a');
      a.href = r.href;
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      a.className = 'transition-colors duration-200 hover:text-orange';
      a.textContent = r.school;
      a.insertAdjacentHTML('beforeend', '<span class="sr-only"> (opens in a new tab)</span>');
      school.replaceChildren(a);
    } else {
      school.textContent = r.school;
    }
  });
}

function applyExperiences(rows: ExperienceRow[]) {
  const stage = document.querySelector<HTMLElement>('[data-carousel]');
  const tpl = document.querySelector<HTMLTemplateElement>('[data-exp-template]');
  if (!stage || !tpl || !rows.length) return; // none yet → keep the "No experience yet…" cards

  const cards = rows.map((r, i) => {
    const card = (tpl.content.firstElementChild as HTMLElement).cloneNode(true) as HTMLElement;
    const f = (name: string) => card.querySelector<HTMLElement>(`[data-f="${name}"]`)!;
    card.setAttribute('aria-label', `Experience ${i + 1} of ${rows.length}: ${r.title}`);
    f('index').textContent = String(i + 1).padStart(2, '0');
    f('period').textContent = r.period_label ?? '';
    f('title').textContent = r.title;
    f('where').textContent = [r.company, r.location].filter(Boolean).join(' · ');
    f('duration').textContent = r.duration_label ?? '';
    f('description').textContent = r.description;
    if (r.photo_path) {
      const img = f('photo') as HTMLImageElement;
      img.src = mediaUrl(r.photo_path);
      img.alt = r.title;
      img.classList.remove('hidden');
      f('frame').classList.remove('exp-skeleton'); // no shimmer over a real photo
    } else {
      f('frame').setAttribute('role', 'img');
      f('frame').setAttribute('aria-label', 'No photo yet');
    }
    return card;
  });
  stage.replaceChildren(...cards);
  stage.dataset.active = '0';
  stage.dispatchEvent(new Event('carousel-reload'));
}

export async function initLiveContent() {
  if (!supabase) return;
  const [content, info, edu, exp] = await Promise.all([
    supabase.from('content').select('key,value').returns<ContentRow[]>(),
    supabase.from('info_items').select('*').order('sort').returns<InfoRow[]>(),
    supabase.from('education').select('*').order('sort').returns<EducationRow[]>(),
    supabase.from('experiences_view').select('*').eq('published', true).order('sort').order('start_date', { ascending: false }).returns<ExperienceRow[]>(),
  ]);
  if (content.data) applyContent(content.data);
  if (info.data) document.querySelectorAll('[data-info-select]').forEach((el) => el.dispatchEvent(new CustomEvent('info-items', { detail: info.data })));
  if (edu.data) applyEducation(edu.data);
  if (exp.data) applyExperiences(exp.data);
  [content, info, edu, exp].forEach((r) => r.error && console.warn('[supabase]', r.error.message));
}
