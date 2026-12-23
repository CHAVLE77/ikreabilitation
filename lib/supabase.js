import { createClient } from "@supabase/supabase-js";

const url = import.meta.env.VITE_SUPABASE_URL;
const key = import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!url || !key) {
  console.error(
    "Supabase env vars missing: set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY (Netlify → Environment variables) and redeploy."
  );
}

let supabaseInstance = null;

// ერთადერთი კლიენტი; იქმნება პირველი გამოძახებისას.
export function getSupabase() {
  if (!supabaseInstance) {
    if (!url || !key) throw new Error("Supabase is not configured");
    // სესია მხოლოდ მეხსიერებაში ინახება: ფანჯრის დახურვის ან განახლების შემდეგ
    // ადმინში თავიდან უნდა შევიდე. ადრე შენახულ სესიას ვშლით.
    try {
      localStorage.removeItem(`sb-${new URL(url).hostname.split(".")[0]}-auth-token`);
    } catch {
      /* localStorage მიუწვდომელია */
    }
    supabaseInstance = createClient(url, key, { auth: { persistSession: false } });
  }
  return supabaseInstance;
}
