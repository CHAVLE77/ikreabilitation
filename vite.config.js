import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import path from 'path'
import { PAGES, NOT_FOUND, SITE_URL } from './src/seo.js'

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

const esc = (s) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

function pageHtml(html, page, route) {
  const swap = (re, value) => {
    if (!re.test(html)) throw new Error(`seo-pages: index.html-ში ვერ მოიძებნა ${re}`);
    html = html.replace(re, (_m, before, after) => before + value + after);
  };
  const metaContent = (attr) => new RegExp(`(<meta\\s+${attr}\\s+content=")[^"]*(")`);

  swap(/(<title>)[^<]*(<\/title>)/, esc(page.title));
  swap(metaContent('name="description"'), esc(page.description));
  swap(metaContent('name="robots"'), page.noindex ? 'noindex' : 'index, follow');
  for (const attr of ['property="og:title"', 'name="twitter:title"']) swap(metaContent(attr), esc(page.title));
  for (const attr of ['property="og:description"', 'name="twitter:description"']) swap(metaContent(attr), esc(page.description));

  if (page.noindex) {
    html = html.replace(/\s*<link rel="canonical"[^>]*>/, '').replace(/\s*<meta property="og:url"[^>]*>/, '');
  } else {
    swap(/(<link rel="canonical" href=")[^"]*(")/, SITE_URL + route);
    swap(metaContent('property="og:url"'), SITE_URL + route);
  }
  // hero-ს სურათები მხოლოდ მთავარ გვერდს სჭირდება
  if (route !== '/') html = html.replace(/\s*<link rel="preload" as="image"[^>]*>/g, '');
  return html;
}

// build-ზე თითო გვერდს თავისი HTML ეწერება (about.html, team.html, ... და 404.html)
function seoPages() {
  return {
    name: 'seo-pages',
    enforce: 'post',
    apply: 'build',
    generateBundle: {
      order: 'post',
      handler(_options, bundle) {
        const index = bundle['index.html'];
        if (!index) return;
        const base = String(index.source);
        for (const [route, page] of Object.entries(PAGES)) {
          if (route === '/') index.source = pageHtml(base, page, route);
          else this.emitFile({ type: 'asset', fileName: `${route.slice(1)}.html`, source: pageHtml(base, page, route) });
        }
        this.emitFile({ type: 'asset', fileName: '404.html', source: pageHtml(base, NOT_FOUND, null) });
      },
    },
  };
}

export default defineConfig({
  plugins: [react(), tailwindcss(), deferCss(), seoPages(), cloudflare()],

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
