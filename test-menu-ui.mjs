import fs from 'node:fs'
import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import app from './worker-build/server/index.js'
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH || '/usr/bin/chromium',
  args: ['--no-sandbox'],
})
try {
  for (const width of [320, 390, 1366]) {
    const page = await browser.newPage({ viewport: { width, height: 800 } })
    const photoMode = width === 390
    const errors = []
    let sends = 0
    page.on('pageerror', (e) => {
      errors.push(e.message)
      console.log(e.message)
    })
    page.setDefaultTimeout(12000)
    page.setDefaultNavigationTimeout(45000)
    await page.route('**/*', async (route) => {
      const req = route.request(),
        u = new URL(req.url())
      if (u.origin !== 'https://andau.test') return route.abort()
      if (!photoMode)
        return u.pathname === '/'
          ? route.fulfill({
              body: fs.readFileSync('AnDau.html'),
              contentType: 'text/html; charset=utf-8',
            })
          : route.abort()
      if (u.pathname === '/api/chat') {
        if (req.method() === 'GET') return route.fulfill({ json: { enabled: true } })
        assert(req.postDataBuffer().length <= 1500000)
        assert.equal(req.headers()['content-type'], 'image/jpeg')
        sends++
        return route.fulfill({ json: { lines: ['Bún chả 45000đ', 'Cà phê 25000đ'] } })
      }
      if (u.pathname.startsWith('/api/')) return route.fulfill({ json: {} })
      const res = await app.fetch(new Request(u))
      await route.fulfill({
        body: Buffer.from(await res.arrayBuffer()),
        status: res.status,
        headers: Object.fromEntries(res.headers),
      })
    })
    const snap = async (n) => {
      if (process.env.SHOTS)
        await page.screenshot({ path: process.env.SHOTS + n + width + '.jpg', quality: 88 })
      assert(
        await page.evaluate(() =>
          [
            document.documentElement,
            ...document.querySelectorAll('.orderPane,.orderSheet .dialog-content,.talk-log'),
          ].every((e) => e.clientWidth + 2 >= e.scrollWidth),
        ),
        n + ' overflow',
      )
    }
    const click = (name) => page.getByRole('button', { name, exact: true }).click()
    await page.goto('https://andau.test/')
    await page.click('.ask-ai')
    await snap('ai')
    await click('Đọc thực đơn')
    if (photoMode) {
      await page.locator('.menuPhoto input').setInputFiles('public/images/2.webp')
      await page.locator('.menuPhoto img').waitFor()
      await snap('photo')
      assert.equal(sends, 0)
      await click('Gửi ảnh cho OpenAI để đọc')
      await page.locator('.menuPhoto [role=status]').waitFor()
      assert.equal(sends, 1)
      assert((await page.getByLabel('Nội dung thực đơn').inputValue()).includes('45000đ'))
      await click('Bỏ ảnh')
      await click('Xóa nội dung')
    }
    await click('Thử thực đơn mẫu')
    await snap('menu')
    await click('Đọc giá')
    assert.equal(await page.locator('.orderLine').count(), 6)
    await click('Đa dạng')
    await snap('order')
    assert((await page.locator('.orderTotal').textContent()).includes('4 phần'))
    await click('Rẻ nhất')
    assert((await page.locator('.orderTotal').textContent()).includes('80.000đ'))
    await click('Thêm Ram bánh mướt')
    await page.locator('.orderFields input').last().fill('100')
    await snap('over')
    assert((await page.locator('.orderTotal').textContent()).includes('Vượt 15.000đ'))
    await click('Xem phiếu')
    const receipt = await page.getByLabel('Phiếu gọi món').inputValue()
    assert(receipt.includes('115.000đ') && receipt.includes('2 × Trà tắc'))
    const download = page.waitForEvent('download')
    await click('Tải phiếu')
    assert.equal(fs.readFileSync(await (await download).path(), 'utf8').trim(), receipt)
    await click('Sửa thực đơn')
    await page.getByLabel('Nội dung thực đơn').fill('Bún bò 35.000 VNĐ\nSữa 20k - 40k')
    await click('Đọc giá')
    assert.equal(await page.locator('.orderLine').count(), 1)
    await click('Rẻ nhất')
    assert((await page.locator('.orderPane [role=status]').innerText()).includes('Thiếu đồ uống'))
    await page.keyboard.press('Escape')
    await page.waitForSelector('.talk')
    assert.deepEqual(errors, [])
    await page.close()
    console.log(width, 'menu, split, budget, receipt, chat return OK')
  }
} finally {
  await browser.close()
}
