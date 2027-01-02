import { checkKitchen } from './test-kitchen-ui.mjs'
import { checkFishConversation } from './test-chat-flow.mjs'
import { createServer } from 'node:http'
import { chromium } from 'playwright'
import { once } from 'node:events'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'

const vercel = process.argv.includes('--vercel')
const pages = vercel || process.argv.includes('--pages')
const base = pages && !vercel ? '/Andau/' : '/'
const cachePrefix = base === '/' ? 'andau-shell-' : 'andau-site:' + base + ':'
const staticDir = vercel
  ? JSON.parse(fs.readFileSync(new URL('./vercel.json', import.meta.url), 'utf8')).outputDirectory
  : 'pages-dist'
const app = pages ? null : (await import('./worker-build/server/index.js')).default
const missed = new Set()
const types = {
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.html': 'text/html',
  '.webmanifest': 'application/manifest+json',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
  '.png': 'image/png',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain',
}

const server = createServer(async (req, res) => {
  if (pages) {
    const url = new URL(req.url, 'http://localhost').pathname
    const file = url === base ? 'index.html' : url.slice(base.length)
    const full = path.join(staticDir, file)
    if (
      !url.startsWith(base) ||
      file.includes('..') ||
      !types[path.extname(file)] ||
      !fs.existsSync(full)
    ) {
      missed.add(url)
      return res.writeHead(404).end()
    }
    res.writeHead(200, { 'Content-Type': types[path.extname(file)] })
    return fs.createReadStream(full).pipe(res)
  }
  if (req.url.startsWith('/api/')) return res.writeHead(503).end()
  const response = await app.fetch(new Request('http://127.0.0.1' + req.url))
  res.writeHead(response.status, Object.fromEntries(response.headers))
  res.end(Buffer.from(await response.arrayBuffer()))
})
server.listen(0, '127.0.0.1')
await once(server, 'listening')
const host = 'http://127.0.0.1:' + server.address().port
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH || '/usr/bin/chromium',
  args: ['--no-sandbox'],
})
try {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 855 } })
  const p = await ctx.newPage()
  p.setDefaultTimeout(16000)
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  const action = (name) => p.getByRole('button', { name, exact: true }).click()
  const profile = async () => {
    await p.click('.avatar')
    await p.click('.offlineCard summary')
  }
  await p.goto(host + base)
  await p.waitForSelector('article')
  if (pages) {
    await p.evaluate(async () => {
      await Promise.all(
        [...document.images].map((i) => {
          i.loading = 'eager'
          return i.decode()
        }),
      )
      await document.fonts.ready
      await caches.open('andau-site:/other/:sentinel')
    })
    await p.click('.ask-ai')
    await p.click('.talk-area button')
    await p
      .locator('dialog.location button')
      .filter({ hasText: 'Vincom Plaza Hà Tĩnh' })
      .first()
      .click()
    const question = p.getByLabel('Câu hỏi của bạn')
    await question.fill('tôi muốn ăn món gì đó hải sản')
    await question.press('Enter')
    await p.waitForSelector('.idea-list a')
    assert.match(await p.locator('.bot-text').innerText(), /mực hấp gừng/i)
    assert.equal(await p.locator('.idea-list a').count(), 3)
    assert.equal(await p.locator('.inquiry').count(), 0)
    await action('Trò chuyện mới')
    await action('Đọc thực đơn')
    await p.keyboard.press('Escape')
    await p.waitForSelector('.talk')
    await p.keyboard.press('Escape')
  }
  assert.equal(
    await p.evaluate(() => navigator.serviceWorker.getRegistrations().then((x) => x.length)),
    0,
  )
  await profile()
  await action('Tải để dùng ngoại tuyến')
  await p.waitForFunction(() =>
    document.querySelector('.offlineCard small')?.textContent.includes('Đã lưu.'),
  )
  await p.waitForFunction(() => !!navigator.serviceWorker.controller)
  const paths = await p.evaluate(async (prefix) => {
    const key = (await caches.keys()).find((k) => k.startsWith(prefix))
    return (await (await caches.open(key)).keys()).map((r) => new URL(r.url).pathname)
  }, cachePrefix)
  assert(paths.includes(base + 'index.html') && paths.includes(base + 'map0.svg'))
  assert(paths.every((p) => p.startsWith(base) && !p.includes('/api/') && !p.includes('.zip')))
  await ctx.setOffline(true)
  await p.reload()
  if (pages) await checkKitchen(p)
  await checkFishConversation(p)
  await p.click('.meetEntry')
  await p.click('.showMeetMap')
  await p.waitForSelector('.meetMap .leaflet-overlay-pane path')
  await p.keyboard.press('Escape')
  await p.click('.ask-ai')
  await action('Đọc thực đơn')
  await action('Thử thực đơn mẫu')
  await action('Đọc giá')
  await action('Rẻ nhất')
  assert.match(await p.locator('.orderTotal').textContent(), /80.000đ/)
  await p.keyboard.press('Escape')
  await p.waitForSelector('.talk')
  await p.keyboard.press('Escape')
  await ctx.setOffline(false)
  await profile()
  await action('Gỡ')
  await action('Gỡ bản ngoại tuyến')
  await p.waitForFunction(() =>
    document.querySelector('.offlineCard small')?.textContent.includes('Đã gỡ'),
  )
  assert.equal(
    await p.evaluate(
      async (prefix) => (await caches.keys()).filter((k) => k.startsWith(prefix)).length,
      cachePrefix,
    ),
    0,
  )
  if (pages) {
    assert(await p.evaluate(() => caches.has('andau-site:/other/:sentinel')))
    assert.deepEqual([...missed], [])
  }
  assert.deepEqual(errors, [])
  console.log(
    base +
      ' opt-in offline install, ' +
      paths.length +
      ' files, offline reload, maps, menu and uninstall OK',
  )
} finally {
  await browser.close()
  server.close()
}
