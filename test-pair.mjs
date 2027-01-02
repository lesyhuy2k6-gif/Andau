import { chooseArea } from './test-area-flow.mjs'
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
    p.setDefaultTimeout(10000)
    p.setDefaultNavigationTimeout(45000)
    const errors = []
    p.on('pageerror', (e) => errors.push(e.message))
    await p.setContent(fs.readFileSync('AnDau.html', 'utf8'))
    await p.click('.hide-guide')
    await p.click('.pairEntry')
    const box = p.locator('.pairBox')
    await box.locator('input').last().fill('1')
    await box.getByText('Tăng quỹ', { exact: false }).waitFor()
    await box.locator('input').last().fill('250')
    await box.getByText('Giữ', { exact: true }).first().click()
    const shop = await box.locator('.pairStop small').first().textContent()
    await box.getByText('Đổi gợi ý').click()
    assert.equal(await box.locator('.pairStop small').first().textContent(), shop)
    assert(await box.evaluate((e) => e.scrollWidth <= e.clientWidth))
    await box.locator('summary').click()
    await box.getByLabel('Yêu cầu ghép bữa').fill('4 người, 100k/người, gần nhất')
    await box.getByRole('button', { name: 'Áp dụng' }).click()
    assert.equal(await box.locator('input').first().inputValue(), '4')
    assert.equal(await box.locator('input').last().inputValue(), '400')
    assert.equal(
      await box.getByText('Gần nhất', { exact: true }).getAttribute('aria-pressed'),
      'true',
    )
    await box.getByText('Chép lời rủ').click()
    const invite = await box.getByLabel('Lời rủ nhóm').inputValue()
    assert(!invite.includes('Bảo tàng') && invite.includes('4 người'))
    assert.equal(invite.match(/https:\/\/www.google.com\/maps\//g).length, 3)
    const download = p.waitForEvent('download')
    await box.getByText('Tải lời rủ').click()
    const actual = fs.readFileSync(await (await download).path(), 'utf8').trim()
    assert.equal(actual, invite)
    assert(await box.evaluate((e) => e.scrollWidth <= e.clientWidth))
    await p.keyboard.press('Escape')
    await p.locator('.ask-ai').first().click()
    await chooseArea(p)
    for (const text of ['Đặc sản gần đây', 'So sánh giá', 'Soạn lời hỏi quán']) {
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
