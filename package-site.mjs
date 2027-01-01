import { listings, normalize, distance } from './src/data.js'
import { label } from './src/maps.js'
// Build a single Worker ESM module for the private site. Public assets only.
import fs from 'node:fs'
import path from 'node:path'
const dest = path.resolve(process.argv[2] || 'worker-build')
const data = {}
const types = {
  '.png': 'image/png',
  '.webmanifest': 'application/manifest+json',
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain',
}
for (const file of fs.readdirSync('./dist', { recursive: true })) {
  const p = path.join('dist', file)
  if (!fs.statSync(p).isFile() || !types[path.extname(file)]) continue
  data['/' + file.split(path.sep).join('/')] = [types[path.extname(file)], fs.readFileSync(p).toString('base64')]
}
if (!data['/index.html']) throw Error('Build the web app first')
fs.mkdirSync(path.join(dest, 'server'), { recursive: true })
// Compile a minimal allowlist. Keys and live API responses are never bundled.
const branches = listings
  .flat()
  .map((f) => [f.key, { point: f.point, address: f.address, shop: f.shop, query: label(f) }])
const googleModule =
  fs.readFileSync('place-check.mjs', 'utf8') +
  '\nconst searchIndex=new Map(' +
  JSON.stringify(branches) +
  ');\n' +
  'const placeResolver=createPlaceResolver({label:x=>x.query,normalize:' +
  normalize.toString() +
  ',distance:' +
  distance.toString() +
  '});\n'
fs.writeFileSync(
  path.join(dest, 'server/index.js'),
  fs.readFileSync('discover.mjs', 'utf8') +
    '\n' +
    fs.readFileSync('chat-server.mjs', 'utf8') +
    '\n' +
    googleModule +
    '\nconst files=' +
    JSON.stringify(data) +
    '\n' +
    fs.readFileSync('worker.js', 'utf8'),
)
