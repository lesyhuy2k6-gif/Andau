import { chooseArea } from './test-area-flow.mjs'
import { checkFishConversation } from './test-chat-flow.mjs'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH || '/usr/bin/chromium',
  args: ['--no-sandbox'],
})
try {
  for (const width of [390, 1366, 350]) {
    const page = await browser.newPage({
      viewport: { width, height: width === 350 ? 650 : 820 },
      offline: true,
    })
    const err = []
    page.on('pageerror', (e) => err.push(e.message))
    await page.setContent(fs.readFileSync('AnDau.html', 'utf8'))
    page.setDefaultTimeout(5000)
    const click = (sel) => page.locator(sel).first().click()
    const shot = async (name) => {
      if (process.env.SHOTS)
        await page.screenshot({ path: process.env.SHOTS + name + width + '.jpg', quality: 85 })
    }
    const send = async (value) => {
      await page.locator('.talk input').fill(value)
      await page.locator('.talk input').press('Enter')
      await page.waitForFunction(
        (text) => Array.from(document.querySelectorAll('.user-text')).at(-1)?.innerText === text,
        value,
      )
      await page.waitForTimeout(65)
    }
    await checkFishConversation(page, shot)
    await click('.ask-ai')
    await chooseArea(page,'10 km')
    await shot('welcome')
    await send('Ăn trưa gần sân vận động Hà Tĩnh dưới 50k')
    await send('Không ăn tôm')
    await shot('lunch')
    assert.match(await page.locator('.exchange').last().innerText(), /tránh tôm/)
    await send('Món thứ 2 có gì?')
    await click('.exchange:last-child .chat-choice button')
    await page.waitForSelector('dialog.detail')
    await page.keyboard.press('Escape')
    await page.waitForSelector('.talk')
    await page.getByRole('button', { name: 'Cà phê gần quán', exact: true }).click()
    await page.waitForSelector('.two-stop')
    assert.match(await page.locator('.two-stop').first().getAttribute('href'), /origin=/)
    await send('Cà phê có wifi gần chợ Đà Lạt')
    await shot('chat')
    assert.match(await page.locator('.exchange').last().innerText(), /Chợ Đà Lạt/)
    assert.ok(await page.locator('.exchange:last-child .chat-choice a[href*="maps"]').count())
    await click('.talk-head button:last-child')
    await page.getByRole('button', { name: 'Cà phê chill', exact: true }).click()
    await page.getByRole('button', { name: 'Wi-Fi', exact: true }).click()
    assert.ok(await page.locator('.coffee-row').count())
    await page
      .locator('.coffee-list')
      .evaluate((n) => window.scrollBy(0, n.getBoundingClientRect().top - 180))
    await shot('cafes')
    await click('.coffee-row .cafe-info')
    await page.waitForSelector('.cafe-detail')
    await page.keyboard.press('Escape')
    await click('.coffee-filters button:last-child')
    await page.waitForSelector('.map')
    await page
      .locator('.leaflet-image-layer')
      .first()
      .evaluate((img) => img.decode())
    await click('.place')
    await page.keyboard.press('Escape')
    await click('.ask-ai')
    assert.equal(await page.locator('.exchange').count(), 5)
    await click('.talk-head button')
    assert.equal(await page.locator('.exchange').count(), 0)
    await page.keyboard.press('Escape')
    await click('.city')
    await page.locator('input[aria-label="Tìm thành phố"]').fill('ha noi')
    await click('.choices button')
    assert.match(await page.locator('.city').innerText(), /Hà Nội/)
    assert.deepEqual(err, [])
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
    console.log(width, 'chat, food, city, cafe, map and offline OK')
    await page.close()
  }
} finally {
  await browser.close()
}
