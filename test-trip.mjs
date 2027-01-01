import { chromium } from 'playwright'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH || '/usr/bin/chromium',
  args: ['--no-sandbox'],
})
try {
  for (const width of [390, 1366, 768, 350]) {
    const online = !!process.env.BASE_URL
    const p = await browser.newPage({ viewport: { width, height: 880 }, offline: !online })
    const errors = []
    p.on('pageerror', (err) => errors.push(err.message))
    p.setDefaultTimeout(9000)
    if (online) await p.goto(process.env.BASE_URL)
    else await p.setContent(fs.readFileSync('AnDau.html', 'utf8'))
    const click = (selector) => p.locator(selector).first().click()
    const shot = async (name) => {
      if (process.env.SHOTS)
        await p.screenshot({ path: process.env.SHOTS + name + width + '.jpg', quality: 87 })
    }
    await p.waitForSelector('.trip-teaser')
    await p.evaluate(() => document.fonts.ready)
    await shot('home')
    await click('.trip-teaser')
    await p.waitForSelector('.trip .map')
    await shot('plan')
    assert.equal(await p.locator('.trip-card').count(), 6)
    assert.equal(await p.locator('.route-links a').count(), 2)
    assert.ok(
      await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
      'overflow ' + width,
    )
    const options = p.locator('.trip-options select')
    await options.nth(0).selectOption('3-day')
    await options.nth(1).selectOption('200')
    await options.nth(2).selectOption('2')
    await options.nth(3).selectOption('driving')
    await click('.trip-daytabs button:nth-child(2)')
    await click('.trip-card .trip-buttons button')
    await click('.swap-option')
    await click('.trip-tick')
    await click('.trip-card .trip-buttons button:last-child')
    await click('.trip-missing button')
    let download = p.waitForEvent('download')
    await click('.plan-actions button:last-child')
    assert.ok((await download).suggestedFilename().endsWith('.txt'))
    if (online) {
      await click('.plan-actions button:first-child')
      await p.waitForFunction(
        () => JSON.parse(localStorage.getItem('andau.trips') || '[]').length === 1,
      )
      await p.reload()
      await click('.trip-teaser')
      await click('.trip-tools button:last-child')
      await click('.plan-entry button')
      assert.equal(await options.nth(0).inputValue(), '3-day')
    }
    await click('.trip-city')
    await p.locator('[aria-label="Tìm thành phố"]').fill('Vinh Long')
    await click('.choices button')
    await p.waitForSelector('.trip-city:has-text("Vĩnh Long")')
    await click('.city')
    await p.locator('[aria-label="Tìm thành phố"]').fill('Hà Tĩnh')
    await click('.choices button')
    await click('.trip-origin')
    await p.locator('dialog button').filter({ hasText: 'Vincom Plaza Hà Tĩnh' }).first().click()
    await click('nav button')
    await p.locator('.cats button').filter({ hasText: 'Cà phê chill' }).click()
    assert.equal(await p.getByText('Alo', { exact: true }).count(), 0)
    await click('.cafe-info')
    const url = new URL(await p.locator('.shopRow a').first().getAttribute('href'))
    assert.equal(url.pathname, '/maps/search/')
    assert.ok(url.searchParams.get('query').includes('Hà Tĩnh'))
    await shot('cafe')
    await p.keyboard.press('Escape')
    await click('.avatar')
    await click('.pass-menu button:nth-child(3)')
    await p.locator('.age-choice select').selectOption('90')
    assert.equal(await p.locator('a[href*="news.google.com"]').count(), 0)
    await shot('stories')
    assert.deepEqual(errors, [])
    console.log('Planner, maps, price, dates, city, stories, exports OK', width)
    await p.close()
  }
} finally {
  await browser.close()
}
