// Supabase client shared by the public site and /admin.
// Keys come from .env (see .env.example + docs/SUPABASE_SETUP.md). The anon key is safe in the browser:
// what it can do is limited by the Row Level Security rules in supabase/schema.sql.
// If the keys are missing the site still works, showing the content built into src/data/site.ts.
import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const url = import.meta.env.PUBLIC_SUPABASE_URL as string | undefined;
const anon = import.meta.env.PUBLIC_SUPABASE_ANON_KEY as string | undefined;

export const supabase: SupabaseClient | null = url && anon ? createClient(url, anon) : null;
export const isConfigured = supabase !== null;

export const mediaUrl = (path: string) =>
  supabase ? supabase.storage.from('media').getPublicUrl(path).data.publicUrl : path;

// ---- row types (mirror supabase/schema.sql) ----
export type ContentRow = { key: string; value: string };
export type InfoRow = { id: string; label: string; value: string | null; href: string | null; external: boolean; sort: number };
export type CredentialKind = 'cv' | 'id' | 'bio';
export type CredentialRow = { kind: CredentialKind; label: string; published: boolean; bio: string; sort: number };
export type CredentialFileRow = { id: string; kind: CredentialKind; path: string; name: string; mime: string; size: number; sort: number };
export type ExperienceRow = {
  id: string; title: string; company: string; location: string;
  start_date: string | null; end_date: string | null; description: string;
  photo_path: string | null; published: boolean; sort: number;
  // calculated in the database (experiences_view)
  months?: number | null; period_label?: string; duration_label?: string;
};
export type EducationRow = { id: string; level: string; school: string; href: string | null; sort: number };
export type MessageRow = {
  id: string; first_name: string; last_name: string; email: string; company: string;
  message: string; is_read: boolean; created_at: string;
};
