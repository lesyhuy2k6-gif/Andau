// Only the built web app needs a manifest. AnDau.html remains a standalone file.
import fs from 'node:fs'
import { createHash } from 'node:crypto'
const pages = process.argv.includes('--pages')
const root = new URL(pages ? './pages-dist/' : './dist/', import.meta.url)
const path = (name) => new URL(name, root)
if (pages) {
  const manifest = JSON.parse(fs.readFileSync(path('manifest.webmanifest'), 'utf8'))
  // Default the app ID to the resolved start URL, including the project path.
  delete manifest.id
  manifest.start_url = manifest.scope = './'
  for (const icon of manifest.icons) icon.src = '.' + icon.src
  fs.writeFileSync(path('manifest.webmanifest'), JSON.stringify(manifest, null, 2))
  fs.writeFileSync(path('.nojekyll'), '')
}
const html = fs.readFileSync(path('index.html'), 'utf8')
const shell = html.replace(
  '</head>',
  '  <link rel="manifest" href="/manifest.webmanifest" />\n    <link rel="apple-touch-icon" href="/app-192.png" />\n  </head>',
)
fs.writeFileSync(path('index.html'), pages ? shell.replaceAll('href="/', 'href="./') : shell)
const assets = fs
  .readdirSync(root, { recursive: true })
  .map((name) => name.replaceAll('\\', '/'))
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
  'const version=' +
    JSON.stringify(hash.digest('hex').slice(0, 16)) +
    '\nconst assets=' +
    JSON.stringify(assets) +
    '\n' +
    worker,
)
console.log('Offline build:', assets.length, 'static assets')
