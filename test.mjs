import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH || '/usr/bin/chromium',
  args: ['--no-sandbox'],
})
const url = process.env.BASE_URL || 'http://127.0.0.1:5173'
const errors = []
try {
  for (const width of [1366, 390]) {
    const ctx = await browser.newContext({
      viewport: { width, height: 844 },
      geolocation: { latitude: 18.3333, longitude: 105.9077 },
      permissions: ['geolocation'],
    })
    const p = await ctx.newPage()
    p.setDefaultTimeout(11000)
    if (!process.env.BASE_URL) {
      const { default: worker } = await import('./worker-build/server/index.js')
      await p.route('**/*', async (r) => {
        const u = new URL(r.request().url())
        if (u.origin !== url) return r.fulfill({ status: 404, body: '' })
        if (['/api/discover', '/api/nearby'].includes(u.pathname))
          return r.fulfill({ status: 503, json: {} })
        const response = await worker.fetch(new Request(u))
        await r.fulfill({
          status: response.status,
          headers: Object.fromEntries(response.headers),
          body: Buffer.from(await response.arrayBuffer()),
        })
      })
    }
    p.on('pageerror', (e) => errors.push(e.message))
    p.on(
      'requestfailed',
      (r) =>
        !r.url().includes('tile.openstreetmap.org') &&
        console.log('Failed:', r.url(), r.failure().errorText),
    )
    const click = async (sel) => p.locator(sel).first().click()
    const row = async (s) => p.locator('dialog button').filter({ hasText: s }).first().click()
    const first = () => p.locator('article .dish-label').first().textContent()
    const count = () => p.locator('article').count()
    const screenshot = async (name) => {
      if (process.env.SHOTS)
        await p.screenshot({ path: process.env.SHOTS + name + width + '.jpg', quality: 88 })
    }
    await p.goto(url)
    await p.waitForSelector('article')
    assert.ok(await count())
    const favorite = await first()
    await click('.heart')
    await p.reload()
    await p.locator('nav').getByRole('button', { name: 'Đã lưu' }).click()
    assert.equal(await first(), favorite)
    await click('nav button')
    await click('.field:nth-child(2)')
    await p.locator('.input input').fill('stadium')
    await row('Sân vận động Hà Tĩnh')
    await click('.find')
    await p.waitForSelector('.leaflet-overlay-pane path')
    await p.waitForSelector('.place')
    await click('nav button')
    console.log(width, 'stadium nearest', await first())
    await click('.field:nth-child(3)')
    await row('500 m')
    assert.ok((await count()) < 12)
    await click('.field:nth-child(3)')
    await row('3 km')
    await click('.prefs')
    await row('Thịt heo')
    await screenshot('prefs')
    await row('Áp dụng')
    assert.equal(await p.locator('.dish-label').filter({ hasText: 'Ram bánh' }).count(), 0)
    await click('.prefs')
    await row('Ăn chay')
    await row('Áp dụng')
    assert.ok(await count())
    await click('.prefs')
    await row('Đặt lại')
    await row('Áp dụng')
    await click('.filter:not(.prefs)')
    await p.locator('.input input').fill('banh muot')
    await row('Áp dụng')
    assert.equal(await count(), 1)
    await click('.card')
    assert.match(
      await p.locator('.shopRow a').first().getAttribute('href'),
      /maps\/search\/\?api=1&query=/,
    )
    await screenshot('detail')
    await click('.hide')
    await p.waitForSelector('.empty')
    await click('.applied-list button')
    await click('.applied-list button')
    await click('.city')
    await row('Huế')
    await p.locator('nav').getByRole('button', { name: 'Đã lưu' }).click()
    assert.equal(await first(), favorite)
    await click('nav button')
    await click('.field:nth-child(2)')
    await row('Vị trí của tôi')
    await p.waitForFunction(
      () => document.querySelector('.field b').textContent === 'Vị trí của tôi',
    )
    assert.ok(await first())
    await click('nav button:nth-child(2)')
    await p.waitForSelector('.leaflet-container')
    await p.waitForTimeout(2200)
    await p.locator('.mapbox').scrollIntoViewIfNeeded()
    await screenshot('map')
    assert.ok(
      await p
        .locator('.leaflet-image-layer')
        .first()
        .evaluate((e) => e.naturalWidth > 0),
    )
    console.log(
      'map tiles',
      await p.locator('.leaflet-tile-loaded').count(),
      'markers',
      await p.locator('.pin').count(),
    )
    await click('.place')
    await click('dialog .round')
    await click('.field:nth-child(2)')
    await row('Ghim trên bản đồ')
    await p.locator('dialog .map').click({ position: { x: 180, y: 123 } })
    await row('Chọn điểm này')
    assert.equal(await p.locator('.field b').first().textContent(), 'Điểm đã ghim')
    await ctx.clearPermissions()
    await click('.field:nth-child(2)')
    await row('Vị trí của tôi')
    await p.waitForSelector('.warning')
    await p.keyboard.press('Escape')
    await ctx.close()
    console.log(width, 'OK')
  }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
