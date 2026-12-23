import { bindings } from "cf/config";
import type { CloudflareConfig } from "cf/config";

export default {
  worker: {
    "name": "ikrehabilitation",
    "compatibilityDate": "2026-12-16",
    "entrypoint": "./worker/index.js",
    "workersDev": true,
    "previewUrls": false,
    // Supabase-ის გაჩერების თავიდან ასაცილებლად, ყოველ 6 საათში (UTC)
    "triggers": [{ type: "scheduled", schedule: "17 */6 * * *" }],
    "observability": {
      "enabled": true,
      "traces": { "enabled": true, "headSamplingRate": 0.05 }
    },
    "assets": {
      "notFoundHandling": "404-page",
      // გვერდები პირდაპირ assets-იდან მიდის, სერვერი მხოლოდ ჩატს სჭირდება
      "runWorkerFirst": ["/api/*"]
    },
    "env": {
      "ASSETS": bindings.assets(),
      "ANTHROPIC_API_KEY": bindings.secret(),
      // ხარჯის დაცვა: ერთ ვიზიტორზე და მთლიანად საიტზე, წუთში
      "CHAT_VISITOR_LIMIT": bindings.rateLimit({ namespace: "7301", simple: { limit: 8, period: 60 } }),
      "CHAT_TOTAL_LIMIT": bindings.rateLimit({ namespace: "7302", simple: { limit: 40, period: 60 } })
    }
  }
} satisfies CloudflareConfig;
