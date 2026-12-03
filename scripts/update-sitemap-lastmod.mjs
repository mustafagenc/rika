/**
 * Rik'a Hat Atölyesi — sitemap.xml lastmod tarihlerini günceller
 *
 * Kullanım:
 *   pnpm sitemap:lastmod
 *
 * Her sayfanın içeriğinin parmak izini src/lib/sitemap-lastmod.json içindeki kayıtla karşılaştırır.
 * İçeriği değişmeyen sayfa eski tarihini korur; yeni ya da değişen sayfa bugünün tarihini alır.
 * Dosyayı içerik değişikliğiyle birlikte commit edin; aksi halde test başarısız olur ve derlemede
 * değişen sayfalar her seferinde derleme gününün tarihini alır.
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { createServer } from 'vite'

const ROOT_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const MANIFEST_PATH = path.join(ROOT_DIR, 'src/lib/sitemap-lastmod.json')

const server = await createServer({
  root: ROOT_DIR,
  configFile: false,
  logLevel: 'error',
  appType: 'custom',
  server: { middlewareMode: true, hmr: false, watch: null },
})

try {
  const { buildSitemapLastmodManifest } = await server.ssrLoadModule('/src/lib/seoGenerator.ts')
  const previous = JSON.parse(fs.readFileSync(MANIFEST_PATH, 'utf8'))
  const today = new Date().toISOString().slice(0, 10)
  const next = buildSitemapLastmodManifest(previous, today)

  const changed = Object.keys(next).filter((k) => previous[k]?.hash !== next[k].hash)
  const removed = Object.keys(previous).filter((k) => !(k in next))
  fs.writeFileSync(MANIFEST_PATH, `${JSON.stringify(next, null, 2)}\n`, 'utf8')
  console.log(`sitemap lastmod: ${changed.length} sayfa güncellendi, ${removed.length} sayfa çıkarıldı.`)
  for (const k of changed) console.log(`  ~ ${k}`)
  for (const k of removed) console.log(`  - ${k}`)
} finally {
  await server.close()
}
