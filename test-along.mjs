import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH || '/usr/bin/chromium',
  args: ['--no-sandbox'],
})
try {
  for (const width of [390, 1366, 768, 320]) {
    const p = await browser.newPage({ viewport: { width, height: 860 }, offline: true })
    const errors = []
    p.on('pageerror', (e) => errors.push(e.message))
    p.setDefaultTimeout(6000)
    const click = (s) => p.locator(s).first().click()
    const snap = async (n) => {
      assert(
        await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1),
        n + ' overflow',
      )
      if (process.env.SHOTS)
        await p.screenshot({ path: process.env.SHOTS + n + width + '.jpg', quality: 88 })
    }
    await p.setContent(fs.readFileSync('AnDau.html', 'utf8'))
    await p.evaluate(() => document.fonts.ready)
    await snap('explore')
    await click('.along-teaser')
    await p.waitForSelector('.road-panel .leaflet-marker-icon')
    await snap('along')
    const url = async () => new URL(await p.locator('.road-go').getAttribute('href')).searchParams
    const original = await url()
    assert(original.get('origin').includes('Bảo tàng Hà Tĩnh'))
    assert(original.get('destination').includes('Sân vận động Hà Tĩnh'))
    await click('.reverse')
    assert.equal((await url()).get('origin'), original.get('destination'))
    await click('.road-end:last-child')
    await p
      .getByRole('button', { name: /Vincom Plaza Hà Tĩnh/ })
      .first()
      .click()
    await click('.road-kinds button:nth-child(3)')
    await p.locator('.road-filters select').first().selectOption('two-wheeler')
    await p.locator('.road-filters select').nth(2).selectOption('50')
    await click('.road-heart')
    await click('.road-kinds button:last-child')
    assert.equal(await p.locator('.road-card').count(), 1)
    const params = await url()
    assert.equal(params.get('travelmode'), 'two-wheeler')
    assert(params.get('destination').includes('Vincom Plaza Hà Tĩnh'))
    assert(params.get('waypoints').includes(await p.locator('.road-choice h3').innerText()))
    await click('.road-actions button:last-child')
    await p.locator('.road-panel').scrollIntoViewIfNeeded()
    await p.waitForTimeout(450)
    await snap('routed')
    await p.getByLabel('Tìm quán dọc đường').fill('không khớp')
    await p.waitForSelector('.road-empty')
    assert(!(await url()).has('waypoints'))
    await click('.road-empty button')
    await click('.road-taste')
    await p.getByRole('button', { name: /Chỉ quán khớp hai nguồn/ }).click()
    await p.getByRole('button', { name: /Áp dụng/ }).click()
    assert((await p.locator('.road-card').count()) > 0)
    assert.equal(
      await p.locator('.road-card').count(),
      await p.locator('.road-choice .source-badge').count(),
    )
    assert.deepEqual(errors, [])
    console.log('Along OK', width)
    await p.close()
  }
} finally {
  await browser.close()
}
