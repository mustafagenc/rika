import { defineConfig, loadEnv, type Connect, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'
import type { ServerResponse } from 'node:http'
import { SAMPLE_PRESETS } from './src/lib/presets'
import {
  CATEGORY_LIST,
  generateSeoDistAssets,
  renderArdManifestJson,
  renderGalleryPageHtml,
  renderLlmsFullTxt,
  renderLlmsTxt,
  renderNotFoundPageHtml,
  renderPinterestFeedXml,
  renderPresetDetailHtml,
  renderRobotsTxt,
  renderSitemapXml,
} from './src/lib/seoGenerator'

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
            if (
              rel.startsWith('/ornek/') ||
              rel.startsWith('/ornekler/') ||
              rel === '/ornekler.html' ||
              rel === '/404.html' ||
              rel === '/pinterest-feed.xml' ||
              rel === '/sitemap.xml' ||
              rel === '/robots.txt' ||
              rel === '/llms.txt' ||
              rel === '/llms-full.txt' ||
              rel === '/.well-known/ard.json'
            ) {
              continue
            }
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

function getBlobBaseFromVercelConfig(rootDir: string): string | null {
  try {
    const raw = fs.readFileSync(path.join(rootDir, 'vercel.json'), 'utf8')
    const cfg = JSON.parse(raw) as { rewrites?: { source?: string; destination?: string }[] }
    const rw = cfg.rewrites?.find((r) => r.source === '/ornek-gorsel/:file*')
    if (!rw?.destination) return null
    return rw.destination.replace(/\/:file\*$/, '')
  } catch {
    return null
  }
}

async function servePresetImage(
  fileName: string,
  rootDir: string,
  res: ServerResponse
): Promise<boolean> {
  if (!/^[a-z0-9-]+\.webp$/.test(fileName)) return false
  const localCacheFile = path.join(rootDir, '.cache', 'preset-webp', fileName)
  if (fs.existsSync(localCacheFile)) {
    res.statusCode = 200
    res.setHeader('Content-Type', 'image/webp')
    res.setHeader('Cache-Control', 'public, max-age=3600')
    fs.createReadStream(localCacheFile).pipe(res)
    return true
  }

  const blobBase = getBlobBaseFromVercelConfig(rootDir)
  if (!blobBase) return false

  try {
    const upstream = await fetch(`${blobBase}/${fileName}`)
    if (!upstream.ok) return false
    const buf = Buffer.from(await upstream.arrayBuffer())
    res.statusCode = 200
    res.setHeader('Content-Type', upstream.headers.get('content-type') || 'image/webp')
    res.setHeader('Cache-Control', 'public, max-age=3600')
    res.end(buf)
    return true
  } catch {
    return false
  }
}

function createSeoMiddleware(rootDir: string, includeHtmlRoutes: boolean): Connect.NextHandleFunction {
  return async (req, res, next) => {
    const rawUrl = req.url || '/'
    const pathname = rawUrl.split('?')[0].replace(/\/+$/, '') || '/'

    if (pathname.startsWith('/ornek-gorsel/')) {
      const fileName = pathname.slice('/ornek-gorsel/'.length)
      if (await servePresetImage(fileName, rootDir, res)) return
    }

    if (!includeHtmlRoutes) {
      next()
      return
    }

    if (pathname === '/ornekler') {
      res.statusCode = 200
      res.setHeader('Content-Type', 'text/html; charset=utf-8')
      res.end(renderGalleryPageHtml(null, 1))
      return
    }

    const allPageMatch = pathname.match(/^\/ornekler\/sayfa\/(\d+)$/)
    if (allPageMatch) {
      res.statusCode = 200
      res.setHeader('Content-Type', 'text/html; charset=utf-8')
      res.end(renderGalleryPageHtml(null, Number(allPageMatch[1])))
      return
    }

    const catPageMatch = pathname.match(/^\/ornekler\/kategori\/([a-z0-9-]+)(?:\/sayfa\/(\d+))?$/)
    if (catPageMatch) {
      const cat = CATEGORY_LIST.find((c) => c.slug === catPageMatch[1])
      if (cat) {
        res.statusCode = 200
        res.setHeader('Content-Type', 'text/html; charset=utf-8')
        res.end(renderGalleryPageHtml(cat, Number(catPageMatch[2] || 1)))
        return
      }
    }

    if (pathname.startsWith('/ornek/')) {
      const slug = pathname.slice('/ornek/'.length)
      const idx = SAMPLE_PRESETS.findIndex((p) => p.id === slug)
      if (idx !== -1) {
        res.statusCode = 200
        res.setHeader('Content-Type', 'text/html; charset=utf-8')
        res.end(renderPresetDetailHtml(SAMPLE_PRESETS[idx], idx))
        return
      }
    }

    if (pathname === '/sitemap.xml') {
      res.statusCode = 200
      res.setHeader('Content-Type', 'application/xml; charset=utf-8')
      res.end(renderSitemapXml())
      return
    }

    if (pathname === '/pinterest-feed.xml') {
      res.statusCode = 200
      res.setHeader('Content-Type', 'application/rss+xml; charset=utf-8')
      res.end(renderPinterestFeedXml())
      return
    }

    if (pathname === '/robots.txt') {
      res.statusCode = 200
      res.setHeader('Content-Type', 'text/plain; charset=utf-8')
      res.end(renderRobotsTxt())
      return
    }

    if (pathname === '/llms.txt') {
      res.statusCode = 200
      res.setHeader('Content-Type', 'text/plain; charset=utf-8')
      res.end(renderLlmsTxt())
      return
    }

    if (pathname === '/llms-full.txt') {
      res.statusCode = 200
      res.setHeader('Content-Type', 'text/plain; charset=utf-8')
      res.end(renderLlmsFullTxt())
      return
    }

    if (pathname === '/.well-known/ard.json') {
      res.statusCode = 200
      res.setHeader('Content-Type', 'application/json; charset=utf-8')
      res.end(renderArdManifestJson())
      return
    }

    if (pathname === '/404' || pathname === '/404.html') {
      res.statusCode = 404
      res.setHeader('Content-Type', 'text/html; charset=utf-8')
      res.end(renderNotFoundPageHtml())
      return
    }

    next()
  }
}

function rikaSeoPlugin(): Plugin {
  let rootDir = process.cwd()
  let outDir = 'dist'
  let gaMeasurementId: string | undefined
  return {
    name: 'rika-seo-assets',
    configResolved(config) {
      rootDir = config.root
      outDir = path.resolve(config.root, config.build.outDir)
      if (config.isProduction) {
        const env = loadEnv(config.mode, config.root, 'VITE_')
        gaMeasurementId =
          (env.VITE_GA_MEASUREMENT_ID || process.env.VITE_GA_MEASUREMENT_ID || '').trim() ||
          undefined
      }
    },
    configureServer(server) {
      server.middlewares.use(createSeoMiddleware(rootDir, true))
    },
    configurePreviewServer(server) {
      server.middlewares.use(createSeoMiddleware(rootDir, true))
    },
    closeBundle() {
      if (!fs.existsSync(outDir)) return
      generateSeoDistAssets(outDir, { gaMeasurementId })
    },
  }
}

export default defineConfig({
  plugins: [react(), tailwindcss(), rikaPwaPlugin(), rikaSeoPlugin()],
  assetsInclude: ['**/*.wasm'],
})
