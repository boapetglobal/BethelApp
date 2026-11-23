/**
 * Public environment access.
 *
 * NEXT_PUBLIC_* values are inlined at build time, so they must be referenced
 * statically — never destructured from `process.env` dynamically.
 *
 * The app is designed to run without Supabase credentials: navigation, the
 * design system and the public shell all work, and anything that genuinely
 * needs the database says so instead of showing invented content.
 */

export const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
export const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";
export const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

export function isSupabaseConfigured(): boolean {
  return supabaseUrl.length > 0 && supabaseAnonKey.length > 0;
}

export const CHURCH = {
  appName: "BETHEL",
  ministry: "Christ Mission at Bethel International Ministry",
  ministryShort: "Christ Mission at Bethel",
  identity: "Jesu Oloruko Aperire",
  motto: "Our God Answers Prayers",
} as const;
