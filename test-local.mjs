import { chromium } from 'playwright'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const b = await chromium.launch({
  executablePath: process.env.CHROME_PATH || '/usr/bin/chromium',
  args: ['--no-sandbox'],
})
try {
  for (const width of [1366, 390, 768]) {
    const p = await b.newPage({ viewport: { width, height: 860 }, offline: true })
    p.on('pageerror', (err) => {
      console.log(err.stack)
      process.exitCode = 1
    })
    p.setDefaultTimeout(5500)
    const click = async (sel) => p.locator(sel).first().click()
    const shot = async (name) => {
      if (process.env.SHOTS)
        await p.screenshot({ path: process.env.SHOTS + name + width + '.jpg', quality: 88 })
    }
    await p.setContent(fs.readFileSync('AnDau.html', 'utf8'))
    await p.waitForSelector('article')
    assert.ok(await p.locator('.feed-block .venue').count())
    await p.evaluate(async () => {
      for (const i of document.images) i.loading = 'eager'
      await Promise.all([...document.images].map((i) => i.decode()))
      await document.fonts.ready
    })
    await shot('start')
    await click('.field:nth-child(2)')
    await p.locator('dialog button').filter({ hasText: 'Sân vận động Hà Tĩnh' }).click()
    await click('.prefs')
    await p.locator('dialog button').filter({ hasText: 'Thịt heo' }).click()
    await p.locator('dialog button').filter({ hasText: 'Áp dụng' }).click()
    assert.ok(await p.locator('.applied-list button').count())
    assert.equal(
      await p.locator('.venue .dish-label').filter({ hasText: 'Ram bánh mướt' }).count(),
      0,
    )
    await click('.applied-list button')
    await p.locator('.food-input input').fill('ăn sáng dưới 50k không cay')
    await click('.find')
    await p.waitForSelector('.map')
    await p.waitForTimeout(700)
    await shot('map')
    await p.waitForSelector('.leaflet-overlay-pane path')
    await p.waitForSelector('.leaflet-image-layer')
    await p
      .locator('.leaflet-image-layer')
      .first()
      .evaluate((e) => e.decode())
    await click('.switching button:last-child')
    await click('.spotRow button')
    await p.waitForTimeout(600)
    assert.equal(await p.locator('.field b').first().textContent(), 'Chợ Hà Tĩnh')
    await click('.avatar')
    await click('.pass-menu button:nth-child(3)')
    await p.locator('.food-input input').fill('bánh mướt')
    await click('.find')
    await p.waitForTimeout(600)
    await shot('feed')
    assert.equal(await p.locator('a[href*="news.google.com"]').count(), 0)
    assert.equal(await p.locator('.age-choice select').inputValue(), '120')
    assert.ok((await p.locator('.deepLinks a').count()) >= 3)
    console.log(width, 'offline OK', await p.evaluate(() => document.documentElement.scrollWidth))
  }
} finally {
  await b.close()
}
