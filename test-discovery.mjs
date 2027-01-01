import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH || '/usr/bin/chromium',
  args: ['--no-sandbox'],
})
try {
  for (const width of [390, 1366, 320, 768, 1024]) {
    const p = await browser.newPage({ viewport: { width, height: 840 } })
    const errors = []
    p.on('pageerror', (e) => {
      console.log(e.message.slice(0, 220))
      errors.push(e.message)
    })
    p.setDefaultNavigationTimeout(45000)
    p.setDefaultTimeout(12000)
    const click = (s) => p.locator(s).first().click()
    const role = (n) =>
      p.locator('dialog').getByRole('button', { name: n, exact: true }).first().click()
    const snap = async (n) => {
      if (process.env.SHOTS)
        await p.screenshot({
          animations: 'disabled',
          path: process.env.SHOTS + n + width + '.jpg',
          quality: 90,
        })
      const overflow = await p.evaluate(() => [
        document.documentElement.scrollWidth - innerWidth,
        ...Array.from(
          document.querySelectorAll('.dialog-content,.picker-scroll,.passport-scroll'),
          (x) => x.scrollWidth - x.clientWidth,
        ),
      ])
      assert.ok(
        overflow.every((x) => x <= 1),
        [n, width, overflow].join(' '),
      )
    }
    await p.route('**/*', (r) =>
      r.request().url() === 'https://andau.test/'
        ? r.fulfill({
            contentType: 'text/html; charset=utf-8',
            body: fs.readFileSync('AnDau.html'),
          })
        : r.abort(),
    )
    await p.goto('https://andau.test/')
    await p.waitForTimeout(250)
    await snap('home')
    await click(width <= 760 ? 'nav .nav-dice' : '.dice')
    await role('Ăn vặt')
    await role('Bạn bè')
    await role('30k')
    await p.waitForSelector('.pick-budget button:first-child[aria-pressed=true]')
    await snap('picker')
    await click('.roll')
    await snap('results')

    assert.equal(await p.locator('.pick-open').count(), 2)
    assert.equal(await p.locator('.pick-open strong').first().innerText(), '45–90k / 3 người')
    await click('.pick-actions button')
    await click('.pick-open')
    await click('dialog .checkin')
    await snap('detail')
    await click('dialog .dialog-head button')
    await click('.change-pick')
    await role('Gia đình')
    assert.equal(await p.locator('.pick-size select').inputValue(), '4')
    await p.locator('.pick-size select').selectOption('6')
    await role('Ăn no')
    await click('.roll')
    await p.waitForSelector('.no-pick')
    await click('.no-pick .roll')
    await role('Thư giãn')
    await role('50k')
    await click('.roll')
    await p.waitForSelector('.pick-open')
    assert.ok((await p.locator('.pick-open strong').first().innerText()).includes('6 người'))
    await p.keyboard.press('Escape')
    await p.reload()
    await click(width <= 760 ? 'nav button:last-child' : '.avatar')
    await p.waitForSelector('.pass-tabs')
    assert.equal(await p.locator('.challenge button').count(), 30)
    assert.equal(await p.locator('progress').getAttribute('value'), '0')
    await click('.challenge button:enabled')
    await click('.challenge>div:nth-child(2) button')
    await p.waitForSelector('progress[value="2"]')
    await snap('passport')
    await click('.passport-top button')
    assert.ok((await p.locator('.share-achievement textarea').inputValue()).includes('2/30'))
    await click('.pass-tabs button:last-child')
    await p.waitForSelector('.passport .leaflet-marker-icon')
    assert.equal(await p.locator('.pass-visit').count(), 1)
    await snap('visited')
    await p.keyboard.press('Escape')
    await click('.quick-scroll button:nth-child(2)')
    await p.waitForSelector('.filter-note')
    await click('.quick-scroll button:nth-child(2)')
    await click('.trip-teaser')
    await click('.availability')
    await p.locator('.free-time input').first().fill('17:00')
    await p.locator('.free-time input').last().fill('16:00')
    assert.equal(await p.locator('.free-time .roll').isDisabled(), true)
    await p.locator('.free-time input').last().fill('20:00')
    await click('.free-time .roll')
    await p.waitForSelector('.window-hint')
    assert.equal(await p.locator('.trip-card').count(), 1)
    assert.deepEqual(errors, [])
    console.log(width, 'picker, group total, passport, reload, map, quick filters, time window OK')
    await p.close()
  }
} finally {
  await browser.close()
}
