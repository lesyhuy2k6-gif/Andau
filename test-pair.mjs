import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const b = await chromium.launch({
  executablePath: process.env.CHROME_PATH || '/usr/bin/chromium',
  args: ['--no-sandbox'],
})
try {
  for (const width of [360, 1366]) {
    const p = await b.newPage({
      viewport: { width, height: 800 },
      offline: true,
    })
    p.setDefaultTimeout(3500)
    const errors = []
    p.on('pageerror', (e) => errors.push(e.message))
    await p.setContent(fs.readFileSync('AnDau.html', 'utf8'))
    await p.click('.pairEntry')
    const box = p.locator('.pairBox')
    await box.locator('input').last().fill('1')
    await box.getByText('Tăng quỹ', { exact: false }).waitFor()
    await box.locator('input').last().fill('250')
    await box.getByText('Giữ', { exact: true }).first().click()
    const shop = await box.locator('.pairStop small').first().textContent()
    await box.getByText('Đổi gợi ý').click()
    assert.equal(
      await box.locator('.pairStop small').first().textContent(),
      shop,
    )
    assert(await box.evaluate((e) => e.scrollWidth <= e.clientWidth))
    await p.keyboard.press('Escape')
    await p.locator('.ask-ai').first().click()
    for (const text of [
      'Đặc sản gần đây',
      'So sánh giá',
      'Soạn lời hỏi quán',
    ]) {
      await p.fill('.talk input', text)
      await p.press('.talk input', 'Enter')
      await p.waitForTimeout(180)
      const reply = await p.locator('.bot-text').last().innerText()
      console.log(width, reply.slice(0, 90))
      if (text.startsWith('So s')) assert.match(reply, /dự trù/)
      if (text.startsWith('Soạ')) assert.match(reply, /Chào quán/)
    }
    assert.deepEqual(errors, [])
  }
} finally {
  await b.close()
}
