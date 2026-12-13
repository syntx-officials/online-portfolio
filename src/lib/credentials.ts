// Credentials on the public page: CV (one PDF), Government ID (photos), Biography (text written in /admin).
// Files live in the private `credentials` bucket; visitors get short-lived signed links, and only while the
// credential is "published" (enforced by RLS in supabase/schema.sql, not here).
import { supabase, type CredentialKind, type CredentialFileRow, type CredentialRow } from './supabase';

export const KIND_BY_LABEL: Record<string, CredentialKind> = { CV: 'cv', 'Government ID': 'id', Biography: 'bio' };

export type LoadedFile = { name: string; mime: string; url: string; downloadUrl: string };
export type LoadedCredential = { kind: CredentialKind; label: string; available: boolean; files: LoadedFile[]; bio: string };

const LINK_TTL = 60 * 60; // signed links last 1 hour

export async function loadCredential(kind: CredentialKind, label: string): Promise<LoadedCredential> {
  const none: LoadedCredential = { kind, label, available: false, files: [], bio: '' };
  if (!supabase) return none;

  const { data: cred } = await supabase.from('credentials').select('*').eq('kind', kind).maybeSingle<CredentialRow>();
  if (!cred || !cred.published) return none;

  if (kind === 'bio') {
    const bio = cred.bio.trim();
    return { ...none, label: cred.label, available: bio.length > 0, bio };
  }

  const { data: rows } = await supabase
    .from('credential_files').select('*').eq('kind', kind).order('sort').order('created_at')
    .returns<CredentialFileRow[]>();
  const files: LoadedFile[] = [];
  for (const f of rows ?? []) {
    const bucket = supabase.storage.from('credentials');
    const [view, dl] = await Promise.all([
      bucket.createSignedUrl(f.path, LINK_TTL),
      bucket.createSignedUrl(f.path, LINK_TTL, { download: f.name }),
    ]);
    if (view.data && dl.data) files.push({ name: f.name, mime: f.mime, url: view.data.signedUrl, downloadUrl: dl.data.signedUrl });
  }
  return { ...none, label: cred.label, available: files.length > 0, files };
}

// one load per credential while its signed links are still fresh (preview + download share it)
const cache = new Map<CredentialKind, { at: number; p: Promise<LoadedCredential> }>();
export function getCredential(kind: CredentialKind, label: string) {
  const hit = cache.get(kind);
  if (hit && Date.now() - hit.at < (LINK_TTL - 300) * 1000) return hit.p;
  const p = loadCredential(kind, label).catch(() => ({ kind, label, available: false, files: [], bio: '' }) as LoadedCredential);
  cache.set(kind, { at: Date.now(), p });
  return p;
}

/** Starts the download(s): CV → the PDF, ID → every photo, Biography → a .txt of the text. */
export function downloadCredential(c: LoadedCredential, ownerName: string) {
  const click = (href: string, name = '') => {
    const a = document.createElement('a');
    a.href = href;
    a.download = name;
    document.body.append(a);
    a.click();
    a.remove();
  };
  if (c.kind === 'bio') {
    const url = URL.createObjectURL(new Blob([`${ownerName} — Biography\n\n${c.bio}\n`], { type: 'text/plain;charset=utf-8' }));
    click(url, `${ownerName.replace(/[^\w.-]+/g, '-')}-Biography.txt`);
    setTimeout(() => URL.revokeObjectURL(url), 5000);
    return;
  }
  // several photos: stagger so the browser doesn't drop any
  c.files.forEach((f, i) => setTimeout(() => click(f.downloadUrl), i * 350));
}
