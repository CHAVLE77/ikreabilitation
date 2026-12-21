import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import path from 'path'

import { cloudflare } from "@cloudflare/vite-plugin";

function deferCss() {
  return {
    name: 'defer-css',
    enforce: 'post',
    transformIndexHtml(html) {
      return html.replace(
        /<link rel="stylesheet"([^>]*?)href="([^"]+\.css)"([^>]*?)>/g,
        (_match, before, href, after) =>
          `<link rel="preload" as="style"${before}href="${href}"${after} onload="this.onload=null;this.rel='stylesheet'">` +
          `<noscript><link rel="stylesheet" href="${href}"></noscript>`
      );
    },
  };
}

export default defineConfig({
  plugins: [react(), tailwindcss(), deferCss(), cloudflare()],

  server: {
    allowedHosts: ['.trycloudflare.com'],
  },

  preview: {
    allowedHosts: ['.trycloudflare.com'],
  },

  resolve: {
    alias: {
      react: path.resolve('./node_modules/react'),
      'react-dom': path.resolve('./node_modules/react-dom'),
    },
  },

  build: {
    chunkSizeWarningLimit: 600,
    rollupOptions: {
      output: {
        manualChunks: (id) => {
          if (/node_modules[\\/](react|react-dom|scheduler|react-router|react-router-dom)[\\/]/.test(id)) {
            return 'vendor'
          }
          // supabase-ს ცალკე chunk-ად არ ვაჯგუფებთ: ის მხოლოდ dynamic import-ით
          // (ფორმის გაგზავნისას / ადმინ გვერდზე) უნდა ჩაიტვირთოს.
        },
      },
    },
  },
})
