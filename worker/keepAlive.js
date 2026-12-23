// Supabase-ის უფასო პროექტი ჩერდება, თუ ბაზას დიდხანს არავინ მიმართავს.
// Cloudflare ამ ფუნქციას განრიგით უშვებს (იხ. cloudflare.config.ts).
// გასაღები საჯაროა (anon) და მონაცემებს ვერ კითხულობს: ბაზა მოთხოვნას იღებს
// და უფლების არქონის გამო უარს პასუხობს (42501), ეს მოსალოდნელია.
const URL_ = import.meta.env.VITE_SUPABASE_URL;
const KEY = import.meta.env.VITE_SUPABASE_ANON_KEY;

export async function keepAlive() {
  if (!URL_ || !KEY) throw new Error("keep-alive: Supabase settings are missing in this build");
  const response = await fetch(`${URL_}/rest/v1/deleted_count?select=count&limit=1`, {
    headers: { apikey: KEY, Authorization: `Bearer ${KEY}` },
    signal: AbortSignal.timeout(20_000),
  });
  const code = response.ok ? null : (await response.json().catch(() => null))?.code;
  const reached = response.ok || code === "42501";
  console.log(JSON.stringify({ message: "supabase keep-alive", reached, status: response.status }));
  // შეცდომა Cloudflare-ის ლოგში ჩავარდნილ გაშვებად გამოჩნდება
  if (!reached) throw new Error(`keep-alive failed with status ${response.status}`);
}
