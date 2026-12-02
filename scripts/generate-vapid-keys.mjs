/**
 * Rik'a Hat Atölyesi — Web Push VAPID Anahtar Çifti ve CRON_SECRET Üreticisi
 *
 * Kullanım:
 *   pnpm generate:vapid
 */
import crypto from 'node:crypto'
import { generateVAPIDKeys } from 'web-push'

const { publicKey, privateKey } = generateVAPIDKeys()
const cronSecret = crypto.randomBytes(24).toString('base64url')

console.log('\n# Web Push (VAPID) & Vercel Cron Ortam Değişkenleri (.env.local / Vercel Panel):')
console.log(`VITE_VAPID_PUBLIC_KEY=${publicKey}`)
console.log(`VAPID_PUBLIC_KEY=${publicKey}`)
console.log(`VAPID_PRIVATE_KEY=${privateKey}`)
console.log("VAPID_SUBJECT=mailto:merhaba@rikapp.tr");
console.log(`CRON_SECRET=${cronSecret}`)
console.log('\n# Upstash Redis Bağlantısı (Upstash konsolundan kopyalayın):')
console.log('UPSTASH_REDIS_REST_URL=https://xxxx.upstash.io')
console.log('UPSTASH_REDIS_REST_TOKEN=xxxx\n')
