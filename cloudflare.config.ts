import type { CloudflareConfig } from "cf/config";

export default {
  worker: {
    "name": "ikrehabilitation",
    "compatibilityDate": "2026-12-16",
    "workersDev": true,
    "previewUrls": false,
    "observability": {
      "enabled": true
    },
    "assets": {
      "notFoundHandling": "single-page-application"
    }
  }
} satisfies CloudflareConfig;
