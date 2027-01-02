import { chooseArea } from './test-area-flow.mjs'
import { listings } from './src/data.js'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH || '/usr/bin/chromium',
  args: ['--no-sandbox'],
})
try {
  for (const width of [390, 1366, 320]) {
    const p = await browser.newPage({ viewport: { width, height: width === 320 ? 720 : 855 } })
    const err = []
    p.on('pageerror', (e) => {
      console.log(e.message.slice(0, 120))
      err.push(e.message)
    })
    p.setDefaultTimeout(12000)
    p.setDefaultNavigationTimeout(60000)
    await p.route('**/*', (r) =>
      r.request().url() === 'https://andau.test/'
        ? r.fulfill({
            contentType: 'text/html; charset=utf-8',
            body: fs.readFileSync('AnDau.html'),
          })
        : r.abort(),
    )
    const click = (s) => p.locator(s).first().click()
    const send = async (value) => {
      const input = p.locator('.talk input')
      await input.fill(value)
      await input.press('Enter')
      await p.waitForFunction(
        (v) => document.querySelector('.exchange:last-child .user-text')?.innerText === v,
        value,
      )
      await p.waitForTimeout(160)
    }
    const last = p.locator('.exchange').last()
    async function shot(n) {
      if (process.env.SHOTS)
        await p.screenshot({
          animations: 'disabled',
          path: process.env.SHOTS + n + width + '.jpg',
          quality: 91,
        })
      assert.ok(
        await p.evaluate(() =>
          [
            ...document.querySelectorAll('.talk,.exchange,.inquiry,.dialog-content,.scrollable'),
          ].every((x) => x.scrollWidth <= x.clientWidth + 2),
        ),
        n + ' overflow ' + width,
      )
    }
    await p.goto('https://andau.test/')
    await click('.ask-ai')
    await chooseArea(p, '3 km', 'Vincom Plaza Hà Tĩnh')
    await send('tôi muốn ăn món gì đó hải sản')
    assert.match(await last.locator('.bot-text').innerText(), /mực hấp gừng/i)
    assert.equal(await last.locator('.inquiry, a[href^="tel:"]').count(), 0)
    const ideas = last.locator('.idea-pick')
    assert.equal(await ideas.count(), 3)
    assert.equal(await last.locator('a').count(), 0)
    assert.match(
      await ideas.nth(1).getAttribute('aria-label'),
      /Tìm quán gần đây cho món Bún hải sản/,
    )
    await shot('seafood')
    await send('món thứ hai ăn ở đâu')
    assert.match(await last.locator('.bot-text').innerText(), /bún hải sản.+Vincom Plaza Hà Tĩnh/i)
    assert.equal(await last.locator('a[href*="maps"]').count(), 0)
    await click('.talk-head button')
    await chooseArea(p)
    await send('goi y mon hai san')
    await p.getByRole('button', { name: 'Gợi ý món khác', exact: true }).click()
    await last.getByText('Lẩu hải sản', { exact: true }).waitFor()
    await p.getByRole('button', { name: 'Tìm quán hải sản', exact: true }).click()
    await last.locator('.inquiry').waitFor()
    await click('.talk-head button')
    await chooseArea(p)
    const q = 'tìm món ăn có mực gần chợ hà tĩnh'
    await send(q)
    assert.ok((await last.innerText()).includes('140 Hàm Nghi'))
    assert.ok(!(await last.innerText()).includes('Bồng Lam Hải'))
    assert.equal(await last.locator('.chat-choice').count(), 0)
    assert.equal(await last.locator('.inquiry a').first().getAttribute('href'), 'tel:0983862215')
    assert.equal(await last.locator('.inquiry a[href*="maps"]').count(), 0)
    await shot('squid')
    await send('quán này đã đóng cửa rồi')
    await click('.report-chat')
    await send(q)
    assert.equal(await last.locator('.inquiry').count(), 0)
    await send('Tìm phở gà gần chợ Hà Tĩnh')
    assert.equal(await last.locator('.chat-choice').count(), 1)
    const pin = listings[0].find((f) => f.name === 'Phở gà').point.join(',')
    const checkPin = async (anchor) => {
      const url = new URL(await anchor.getAttribute('href'))
      assert.equal(url.origin, 'https://www.google.com')
      assert.equal(url.searchParams.get('query'), pin)
    }
    await checkPin(last.locator('.chat-choice a[href*="maps"]'))
    await shot('soup')
    await click('.exchange:last-child .chat-choice button')
    await checkPin(p.locator('.venue-detail .venue-actions a[href*="maps"]'))
    await shot('address')
    await click('.issue-box summary')
    await click('.issue-box button:nth-of-type(2)')
    await p.waitForSelector('.talk')
    await p.reload()
    await click('.ask-ai')
    await chooseArea(p)
    await send(q)
    assert.equal(await last.locator('.inquiry').count(), 0)
    await send('Tìm phở gà gần chợ Hà Tĩnh')
    assert.equal(await last.locator('.chat-choice').count(), 0)
    await p.keyboard.press('Escape')
    await click('.prefs')
    assert.equal(await p.locator('.issue-list button').count(), 2)
    await click('.issue-list button')
    await click('.issue-list button')
    await click('dialog .actions .primary')
    await click('.ask-ai')
    await send(q)
    assert.equal(await last.locator('.inquiry').count(), 1)
    await send('Tìm bún chả gần Chợ Hà Tĩnh')
    assert.ok((await last.locator('.chat-address').count()) > 1)
    await shot('results')
    await send('địa chỉ quán thứ 2')
    await shot('where')
    assert.deepEqual(err, [])
    console.log(width, 'market, call, address, reporting, reload, undo, chat OK')
    await p.close()
  }
} finally {
  await browser.close()
}
