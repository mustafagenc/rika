import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'

/**
 * Üretim derlemesinde (dist/) tüm statik varlıkları, WASM motorunu ve Rik'a fontlarını
 * önbelleğe alan sıfır bağımlılıklı çevrimdışı PWA Service Worker üreticisi.
 */
function rikaPwaPlugin(): Plugin {
  let outDir = 'dist'

  return {
    name: 'rika-pwa-sw',
    configResolved(config) {
      outDir = path.resolve(config.root, config.build.outDir)
    },
    closeBundle() {
      if (!fs.existsSync(outDir)) return

      const precacheUrls: string[] = ['/']
      const hash = crypto.createHash('sha256')

      const walk = (dir: string) => {
        for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
          const fullPath = path.join(dir, entry.name)
          if (entry.isDirectory()) {
            walk(fullPath)
          } else if (entry.isFile() && entry.name !== 'sw.js') {
            const rel = '/' + path.relative(outDir, fullPath).split(path.sep).join('/')
            precacheUrls.push(rel)
            hash.update(rel)
            hash.update(fs.readFileSync(fullPath))
          }
        }
      }

      walk(outDir)
      const cacheVersion = `rika-pwa-${hash.digest('hex').slice(0, 12)}`

      const swSource = `const CACHE_NAME = ${JSON.stringify(cacheVersion)};
const RUNTIME_FONT_CACHE = 'rika-google-fonts-v1';
const PRECACHE_URLS = ${JSON.stringify(precacheUrls, null, 2)};

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(PRECACHE_URLS)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((key) => key !== CACHE_NAME && key !== RUNTIME_FONT_CACHE)
          .map((key) => caches.delete(key))
      )
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);

  // Google Fonts için çevrimdışı çalışma önbelleği
  if (url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com') {
    event.respondWith(
      caches.open(RUNTIME_FONT_CACHE).then(async (cache) => {
        const cached = await cache.match(request);
        const networkPromise = fetch(request)
          .then((response) => {
            if (response && response.ok) cache.put(request, response.clone());
            return response;
          })
          .catch(() => cached);
        return cached || networkPromise;
      })
    );
    return;
  }

  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith('/_vercel/')) return;

  // Sayfa gezinmelerinde önce ağ, çevrimdışıysa önbellekteki index.html
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request).catch(async () => {
        const cache = await caches.open(CACHE_NAME);
        return (await cache.match('/index.html')) || (await cache.match('/'));
      })
    );
    return;
  }

  // Statik dosyalar, WASM ve TTF fontlar için önce önbellek (anında çevrimdışı açılış)
  event.respondWith(
    caches.match(request).then((cached) => {
      if (cached) return cached;
      return fetch(request).then(async (response) => {
        if (response && response.ok) {
          const cache = await caches.open(CACHE_NAME);
          cache.put(request, response.clone());
        }
        return response;
      });
    })
  );
});
`
      fs.writeFileSync(path.join(outDir, 'sw.js'), swSource, 'utf8')
    },
  }
}

export default defineConfig({
  plugins: [react(), tailwindcss(), rikaPwaPlugin()],
  assetsInclude: ['**/*.wasm'],
})
