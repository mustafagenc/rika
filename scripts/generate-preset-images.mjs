/**
 * Rik'a Hat Atölyesi — Hazır Örnek Levha Görseli Üreticisi & Vercel Blob Yükleyicisi
 *
 * Kullanım:
 *   pnpm generate:preset-images
 *   node scripts/generate-preset-images.mjs --skip-upload      # Sadece yerel doğrulama için
 *   node scripts/generate-preset-images.mjs --pinterest-only   # Yalnızca 2:3 Pinterest Pin (-pin.webp) üret/yükle
 */
import { spawn } from 'node:child_process'
import fs from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { put } from '@vercel/blob'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const ROOT_DIR = path.resolve(__dirname, '..')
const CHROME_BIN = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
const VITE_PORT = 4174
const BASE_URL = `http://127.0.0.1:${VITE_PORT}/`
const SKIP_UPLOAD = process.argv.includes('--skip-upload')
const SQUARE_ONLY = process.argv.includes('--square-only')
const PINTEREST_ONLY = process.argv.includes('--pinterest-only')
const OUT_DEBUG_DIR = path.join(ROOT_DIR, '.cache', 'preset-webp')

// .env ve .env.local dosyalarını yükle
for (const envFile of ['.env', '.env.local']) {
  const full = path.join(ROOT_DIR, envFile)
  try {
    process.loadEnvFile(full)
  } catch {
    // Opsiyonel
  }
}

const BLOB_TOKEN = process.env.BLOB_READ_WRITE_TOKEN
if (!SKIP_UPLOAD && !BLOB_TOKEN) {
  console.error('HATA: BLOB_READ_WRITE_TOKEN bulunamadı (.env veya .env.local).')
  process.exit(1)
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

class CDPClient {
  constructor(url) {
    this.ws = new WebSocket(url)
    this.nextId = 1
    this.pending = new Map()
  }
  async connect() {
    await new Promise((resolve, reject) => {
      this.ws.addEventListener('open', resolve, { once: true })
      this.ws.addEventListener('error', reject, { once: true })
    })
    this.ws.addEventListener('message', (event) => {
      const msg = JSON.parse(event.data)
      if (msg.id && this.pending.has(msg.id)) {
        const { resolve, reject } = this.pending.get(msg.id)
        this.pending.delete(msg.id)
        if (msg.error) reject(new Error(msg.error.message))
        else resolve(msg.result)
      }
    })
  }
  send(method, params = {}, sessionId) {
    const id = this.nextId++
    const payload = sessionId ? { id, method, params, sessionId } : { id, method, params }
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject })
      this.ws.send(JSON.stringify(payload))
    })
  }
  close() {
    this.ws.close()
  }
}

async function startViteDev() {
  const proc = spawn('pnpm', ['exec', 'vite', '--port', String(VITE_PORT), '--host', '127.0.0.1'], {
    cwd: ROOT_DIR,
    stdio: ['ignore', 'pipe', 'pipe'],
  })

  await new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('Vite dev server timeout')), 20000)
    let logs = ''
    const onData = (chunk) => {
      logs += chunk.toString()
      if (logs.includes(`127.0.0.1:${VITE_PORT}`)) {
        clearTimeout(timer)
        resolve()
      }
    }
    proc.stdout.on('data', onData)
    proc.stderr.on('data', onData)
    proc.on('exit', (code) => {
      clearTimeout(timer)
      reject(new Error(`Vite exited early (${code}): ${logs}`))
    })
  })

  return proc
}

async function startHeadlessChrome(profileDir) {
  await fs.mkdir(profileDir, { recursive: true })
  const chrome = spawn(
    CHROME_BIN,
    [
      '--headless=new',
      '--disable-gpu',
      '--remote-debugging-port=0',
      `--user-data-dir=${profileDir}`,
      '--window-size=1280,800',
      'about:blank',
    ],
    { stdio: ['ignore', 'ignore', 'pipe'] }
  )

  const wsUrl = await new Promise((resolve, reject) => {
    const timeout = setTimeout(() => reject(new Error('Chrome startup timeout')), 15000)
    let buf = ''
    chrome.stderr.on('data', (chunk) => {
      buf += chunk.toString()
      const match = buf.match(/DevTools listening on (ws:\/\/[^\s]+)/)
      if (match) {
        clearTimeout(timeout)
        resolve(match[1])
      }
    })
    chrome.on('exit', (code) => {
      clearTimeout(timeout)
      reject(new Error(`Chrome exited early (${code}): ${buf}`))
    })
  })

  return { chrome, wsUrl }
}

async function mapWithConcurrency(items, limit, fn) {
  const results = new Array(items.length)
  let nextIdx = 0
  const workers = Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (nextIdx < items.length) {
      const idx = nextIdx++
      results[idx] = await fn(items[idx], idx)
    }
  })
  await Promise.all(workers)
  return results
}

const chromeProfileDir = path.join(ROOT_DIR, '.cache', 'chrome-preset-profile')
let viteProc
let chrome
let cdp

try {
  console.log('1/4 Vite geliştirme sunucusu başlatılıyor...')
  viteProc = await startViteDev()

  console.log('2/4 Headless Chrome ve HarfBuzz motoru hazırlanıyor...')
  const started = await startHeadlessChrome(chromeProfileDir)
  chrome = started.chrome
  cdp = new CDPClient(started.wsUrl)
  await cdp.connect()

  const { targetInfos } = await cdp.send('Target.getTargets')
  const pageTarget = targetInfos.find((t) => t.type === 'page')
  if (!pageTarget) throw new Error('Page target bulunamadı')

  const { sessionId } = await cdp.send('Target.attachToTarget', {
    targetId: pageTarget.targetId,
    flatten: true,
  })
  await cdp.send('Page.enable', {}, sessionId)
  await cdp.send('Runtime.enable', {}, sessionId)
  await cdp.send('Page.navigate', { url: BASE_URL }, sessionId)

  // Uygulama ve fontların hazır olmasını bekle
  for (let i = 0; i < 60; i++) {
    const readyRes = await cdp.send(
      'Runtime.evaluate',
      {
        expression: `document.querySelectorAll('svg[shape-rendering="geometricPrecision"] path').length > 3`,
        returnByValue: true,
      },
      sessionId
    )
    if (readyRes?.result?.value === true) break
    await sleep(250)
  }

  // Tarayıcı içinde renderer modüllerini hazırla
  const countRes = await cdp.send(
    'Runtime.evaluate',
    {
      expression: `(async () => {
        const [{ SAMPLE_PRESETS }, { convertToRikaScript }, { initRikaShaper, shapeRikaText }, { ensurePaperTextureLoaded, getTurkishSubtitleSpec }, { renderCompleteCanvas }, { buildLevhaMetadata, injectWebpMetadata }, { DEFAULT_ATELIER_STATE }, { sanitizeLevhaSnapshot }] = await Promise.all([
          import('/src/lib/presets.ts'),
          import('/src/lib/ottomanEngine.ts'),
          import('/src/lib/rikaShaper.ts'),
          import('/src/lib/paperTextures.ts'),
          import('/src/lib/exporter.ts'),
          import('/src/lib/levhaMetadata.ts'),
          import('/src/lib/atelierState.ts'),
          import('/src/lib/shareLink.ts'),
        ]);
        await Promise.all([initRikaShaper(), ensurePaperTextureLoaded('aharli'), document.fonts.ready]);
        if (document.fonts && document.fonts.load) {
          await Promise.all([
            document.fonts.load('italic 500 24px "Cormorant Garamond"'),
            document.fonts.load('600 18px "Cormorant Garamond"'),
          ]);
        }
        const renderCanvasWebp = (p, spec) => {
          const rikaText = convertToRikaScript(p.input, { mode: p.mode, removeHarakat: false });
          const subtitle = (p.reading || p.note || '').trim();
          const subSpec = getTurkishSubtitleSpec(
            spec.width,
            spec.height,
            subtitle,
            true,
            spec.subtitleSize,
            false
          );
          const doc = shapeRikaText({
            text: rikaText,
            fontSize: spec.fontSize,
            lineHeight: 1.72,
            wordSpacing: 0.15,
            fontId: 'aref-regular',
            align: 'center',
            autoWrap: true,
            maxLineWidth: spec.maxLineWidth,
            paddingX: spec.paddingX,
            paddingY: spec.paddingY,
            bottomReserve: subSpec.totalReservePx,
            minWidth: spec.width,
            minHeight: spec.height,
            fixedWidth: spec.width,
            fixedHeight: spec.height,
          });
          const canvas = renderCompleteCanvas({
            doc,
            paperStyle: 'aharli',
            textureIntensity: 1,
            showFrame: true,
            frameStyle: 'klasik',
            frameColor: '#9a7432',
            inkColor: '#181310',
            subtitleText: subtitle,
            subtitleColor: '#4a3a28',
            subtitleSize: spec.subtitleSize,
            subtitleSingleLine: false,
          }, 1);
          const rawBase64 = canvas.toDataURL('image/webp', 0.90).split(',')[1];
          const binary = atob(rawBase64);
          const rawBytes = new Uint8Array(binary.length);
          for (let i = 0; i < binary.length; i++) rawBytes[i] = binary.charCodeAt(i);
          const snapshot = sanitizeLevhaSnapshot({
            sourceText: p.input,
            langMode: p.mode,
            showTurkishSubtitle: Boolean(subtitle),
            turkishSubtitleColor: '#4a3a28',
            turkishSubtitleSize: spec.subtitleSize,
            canvasPreset: spec.canvasPreset,
            paperStyle: 'aharli',
            showFrame: true,
            frameStyle: 'klasik',
            frameColor: '#9a7432',
            inkColor: '#181310',
          }, DEFAULT_ATELIER_STATE);
          const meta = buildLevhaMetadata({
            sourceText: p.input,
            rikaText,
            subtitleText: subtitle,
            langMode: p.mode,
            paperStyle: 'aharli',
            showFrame: true,
            frameStyle: 'klasik',
            frameColor: '#9a7432',
            inkColor: '#181310',
            widthPx: spec.width,
            heightPx: spec.height,
            snapshot,
            preset: p,
          });
          const enriched = injectWebpMetadata(rawBytes, meta);
          let outBin = '';
          for (let i = 0; i < enriched.length; i++) outBin += String.fromCharCode(enriched[i]);
          return btoa(outBin);
        };

        window.__RIKA_GEN__ = {
          presets: SAMPLE_PRESETS,
          renderOne(idx, squareOnly, pinterestOnly) {
            const p = SAMPLE_PRESETS[idx];
            if (!p) return null;
            const squareBase64 = pinterestOnly
              ? null
              : renderCanvasWebp(p, {
                  width: 900,
                  height: 900,
                  fontSize: 72,
                  maxLineWidth: 660,
                  paddingX: 112,
                  paddingY: 94,
                  subtitleSize: 'small',
                  canvasPreset: 'square-1x1',
                });
            const wideBase64 =
              squareOnly || pinterestOnly
                ? null
                : renderCanvasWebp(p, {
                    width: 1200,
                    height: 630,
                    fontSize: 78,
                    maxLineWidth: 940,
                    paddingX: 112,
                    paddingY: 64,
                    subtitleSize: 'medium',
                    canvasPreset: 'facebook-post',
                  });
            const pinBase64 = squareOnly
              ? null
              : renderCanvasWebp(p, {
                  width: 1000,
                  height: 1500,
                  fontSize: 92,
                  maxLineWidth: 740,
                  paddingX: 130,
                  paddingY: 170,
                  subtitleSize: 'medium',
                  canvasPreset: 'pinterest-2x3',
                });
            return {
              id: p.id,
              title: p.title,
              wideBase64,
              squareBase64,
              pinBase64,
            };
          }
        };
        return SAMPLE_PRESETS.length;
      })()`,
      awaitPromise: true,
      returnByValue: true,
    },
    sessionId
  )

  const total = countRes?.result?.value
  if (!total || typeof total !== 'number') {
    throw new Error('Preset listesi başlatılamadı: ' + JSON.stringify(countRes))
  }

  console.log(`3/4 Toplam ${total} örnek için WebP levhalar üretiliyor...`)
  await fs.mkdir(OUT_DEBUG_DIR, { recursive: true })

  const uploadJobs = []
  for (let i = 0; i < total; i++) {
    const res = await cdp.send(
      'Runtime.evaluate',
      {
        expression: `window.__RIKA_GEN__.renderOne(${i}, ${JSON.stringify(SQUARE_ONLY)}, ${JSON.stringify(PINTEREST_ONLY)})`,
        returnByValue: true,
      },
      sessionId
    )
    const item = res?.result?.value
    if (!item?.id || (!item?.squareBase64 && !item?.pinBase64)) {
      throw new Error(`Görsel üretilemedi (index=${i})`)
    }
    if (item.squareBase64) {
      const squareBuf = Buffer.from(item.squareBase64, 'base64')
      await fs.writeFile(path.join(OUT_DEBUG_DIR, `${item.id}-kare.webp`), squareBuf)
      uploadJobs.push({ fileName: `${item.id}-kare.webp`, buffer: squareBuf })
    }

    if (item.wideBase64) {
      const wideBuf = Buffer.from(item.wideBase64, 'base64')
      await fs.writeFile(path.join(OUT_DEBUG_DIR, `${item.id}.webp`), wideBuf)
      uploadJobs.push({ fileName: `${item.id}.webp`, buffer: wideBuf })
    }

    if (item.pinBase64) {
      const pinBuf = Buffer.from(item.pinBase64, 'base64')
      await fs.writeFile(path.join(OUT_DEBUG_DIR, `${item.id}-pin.webp`), pinBuf)
      uploadJobs.push({ fileName: `${item.id}-pin.webp`, buffer: pinBuf })
    }

    if ((i + 1) % 25 === 0 || i + 1 === total) {
      console.log(`   Üretildi: ${i + 1}/${total}`)
    }
  }

  if (SKIP_UPLOAD) {
    console.log(`4/4 --skip-upload seçili; ${uploadJobs.length} WebP ${OUT_DEBUG_DIR} içine yazıldı.`)
  } else {
    console.log(`4/4 ${uploadJobs.length} WebP görsel Vercel Blob'a yükleniyor...`)
    let uploaded = 0
    const blobResults = await mapWithConcurrency(uploadJobs, 8, async (job) => {
      const result = await put(`ornekler/${job.fileName}`, job.buffer, {
        access: 'public',
        addRandomSuffix: false,
        allowOverwrite: true,
        contentType: 'image/webp',
        token: BLOB_TOKEN,
      })
      uploaded++
      if (uploaded % 20 === 0 || uploaded === uploadJobs.length) {
        console.log(`   Yüklendi: ${uploaded}/${uploadJobs.length}`)
      }
      return { fileName: job.fileName, url: result.url }
    })

    const blobOrigin = blobResults[0]?.url ? new URL(blobResults[0].url).origin : null
    console.log('Tamamlandı! Blob Origin:', blobOrigin)

    if (blobOrigin) {
      const vercelPath = path.join(ROOT_DIR, 'vercel.json')
      const vercelCfg = JSON.parse(await fs.readFile(vercelPath, 'utf8'))
      const rewrites = Array.isArray(vercelCfg.rewrites) ? vercelCfg.rewrites : []
      const filtered = rewrites.filter((r) => r.source !== '/ornek-gorsel/:file*')
      filtered.unshift({
        source: '/ornek-gorsel/:file*',
        destination: `${blobOrigin}/ornekler/:file*`,
      })
      vercelCfg.rewrites = filtered
      await fs.writeFile(vercelPath, JSON.stringify(vercelCfg, null, 2) + '\n', 'utf8')
      console.log(`vercel.json rewrite güncellendi: /ornek-gorsel/:file* -> ${blobOrigin}/ornekler/:file*`)
    }
  }
} finally {
  if (cdp) {
    try {
      cdp.close()
    } catch {}
  }
  if (chrome) chrome.kill('SIGKILL')
  if (viteProc) viteProc.kill('SIGKILL')
}
process.exit(0)
