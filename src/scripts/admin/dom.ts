// Tiny DOM helpers for the admin page. Text always goes in as text (never HTML),
// because some of it (messages) is typed by the public.
type Attrs = Record<string, string | number | boolean | null | undefined | ((e: Event) => void)>;
type Child = Node | string | null | undefined | false;

export function h<K extends keyof HTMLElementTagNameMap>(tag: K, attrs: Attrs = {}, ...children: Child[]): HTMLElementTagNameMap[K] {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v === null || v === undefined || v === false) continue;
    if (typeof v === 'function') el.addEventListener(k.replace(/^on/, ''), v);
    else if (k === 'class') el.className = String(v);
    else if (k in el && typeof (el as any)[k] !== 'function' && !k.startsWith('data-') && !k.startsWith('aria-')) (el as any)[k] = v;
    else el.setAttribute(k, v === true ? '' : String(v));
  }
  for (const c of children) if (c !== null && c !== undefined && c !== false) el.append(c);
  return el;
}

// shared class strings (match the ones in src/pages/admin.astro)
export const cls = {
  input: 'w-full border border-ink/25 bg-white/70 px-3 py-2.5 text-[13px] leading-[1.5] transition-colors duration-150 focus:border-ink focus:outline-none',
  label: 'label mb-2 block text-[10px] text-ink/70',
  row: 'border border-line bg-white/40 p-4',
  icon: 'label grid h-[34px] min-w-[34px] place-items-center border border-ink/20 px-2 text-[10px] text-ink/70 transition-colors duration-150 hover:border-ink hover:text-ink disabled:opacity-30',
  danger: 'label grid h-[34px] place-items-center border border-ink/20 px-3 text-[10px] text-ink/70 transition-colors duration-150 hover:border-orange hover:text-orange',
};

export const fmtSize = (b: number) => (b < 1024 * 1024 ? `${Math.max(1, Math.round(b / 1024))} KB` : `${(b / 1024 / 1024).toFixed(1)} MB`);
export const fmtDate = (iso: string) =>
  new Date(iso).toLocaleString(undefined, { year: 'numeric', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });

const EXT_MIME: Record<string, string> = {
  pdf: 'application/pdf', jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp', gif: 'image/gif',
  avif: 'image/avif', heic: 'image/heic', heif: 'image/heif', bmp: 'image/bmp', tif: 'image/tiff', tiff: 'image/tiff',
};
export const extOf = (name: string) => (name.split('.').pop() ?? '').toLowerCase();
/** Browsers sometimes give no type (e.g. HEIC on Windows) — fall back to the extension. */
export const mimeOf = (f: File) => f.type || EXT_MIME[extOf(f.name)] || '';
export const newPath = (folder: string, f: File) => `${folder}/${crypto.randomUUID()}.${extOf(f.name) || 'bin'}`;
