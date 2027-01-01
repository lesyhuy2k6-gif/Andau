// Only the built web app needs a manifest. AnDau.html remains a standalone file.
import fs from 'node:fs'
import { createHash } from 'node:crypto'
const root = new URL('./dist/', import.meta.url)
const path = (name) => new URL(name, root)
const html = fs.readFileSync(path('index.html'), 'utf8')
const shell = html.replace(
  '</head>',
  '  <link rel="manifest" href="/manifest.webmanifest" />\n    <link rel="apple-touch-icon" href="/app-192.png" />\n  </head>',
)
fs.writeFileSync(path('index.html'), shell)
const assets = fs
  .readdirSync(root, { recursive: true })
  .filter(
    (name) =>
      name !== 'offline.js' &&
      /\.(js|css|webmanifest|webp|woff2|png|svg|html|txt)$/.test(name) &&
      fs.statSync(path(name)).isFile(),
  )
  .sort()
const worker = fs.readFileSync(new URL('./offline-worker.js', import.meta.url), 'utf8')
const hash = createHash('sha256').update(worker)
for (const file of assets) hash.update(file).update(fs.readFileSync(path(file)))
fs.writeFileSync(
  path('offline.js'),
  'const cacheName="andau-shell-' +
    hash.digest('hex').slice(0, 16) +
    '"\nconst paths=' +
    JSON.stringify(assets.map((f) => '/' + f)) +
    '\n' +
    worker,
)
console.log('Offline build:', assets.length, 'static assets')
