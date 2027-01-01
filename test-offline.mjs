import { createServer } from 'node:http'
import { chromium } from 'playwright'
import { once } from 'node:events'
import assert from 'node:assert/strict'
import app from './worker-build/server/index.js'

const server = createServer(async (req, res) => {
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
  await p.goto(host)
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
  const paths = await p.evaluate(async () => {
    const key = (await caches.keys()).find((k) => k.startsWith('andau-shell-'))
    return (await (await caches.open(key)).keys()).map((r) => new URL(r.url).pathname)
  })
  assert(paths.includes('/index.html') && paths.includes('/map0.svg'))
  assert(!paths.some((p) => p.startsWith('/api/') || p.includes('.zip')))
  await ctx.setOffline(true)
  await p.reload()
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
      async () => (await caches.keys()).filter((k) => k.startsWith('andau-shell-')).length,
    ),
    0,
  )
  assert.deepEqual(errors, [])
  console.log(
    'Opt-in offline install, ' +
      paths.length +
      ' files, offline reload, maps, menu and uninstall OK',
  )
} finally {
  await browser.close()
  server.close()
}
