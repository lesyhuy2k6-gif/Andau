import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH || '/usr/bin/chromium',
  args: ['--no-sandbox'],
})
try {
  const p = await browser.newPage({ viewport: { width: 390, height: 850 }, offline: true })
  p.setDefaultTimeout(7500)
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  await p.setContent(fs.readFileSync('AnDau.html', 'utf8'))
  await p.locator('.trip-teaser').first().click()
  await p.getByRole('button', { name: 'Chia sẻ lịch' }).click()
  const text = await p.getByLabel('Nội dung lịch trình').inputValue()
  assert(text.includes('Hà Tĩnh') && text.includes('07:30'))
  assert(text.includes('https://www.google.com/maps/dir/?') && !text.includes('chatgpt.site'))
  await p.getByLabel('Kèm đường dẫn Google Maps').uncheck()
  assert(!(await p.getByLabel('Nội dung lịch trình').inputValue()).includes('https://'))
  const file = p.waitForEvent('download')
  await p.getByRole('button', { name: 'Tải lịch gửi nhóm (.txt)' }).click()
  const body = fs.readFileSync(await (await file).path(), 'utf8')
  assert(body.includes('https://www.google.com/maps/dir/?') && !body.includes('chatgpt.site'))
  assert.equal(body.match(/Chặng /g).length, 2)
  await p.keyboard.press('Escape')
  await p.locator('.open-book').click()
  assert(await p.getByText('Lưu lịch và mở sổ').isVisible())
  await p.keyboard.press('Escape')
  await p.locator('nav button').first().click()
  await p.locator('.along-teaser').click()
  await p.waitForSelector('.road-card')
  assert.deepEqual(errors, [])
  console.log('Portable route, trip sharing, Maps file and book launch OK')
} finally {
  await browser.close()
}
