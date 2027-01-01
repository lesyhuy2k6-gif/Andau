import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH || '/usr/bin/chromium',
  args: ['--no-sandbox'],
})
try {
  for (const width of [390, 1366, 320, 768]) {
    const p = await browser.newPage({ viewport: { width, height: 840 }, offline: true })
    const errors = []
    p.on('pageerror', (err) => errors.push(err.message))
    p.setDefaultNavigationTimeout(45000)
    p.setDefaultTimeout(7200)
    const click = (s) => p.locator(s).first().click()
    const role = (n) => p.getByRole('button', { name: n, exact: true }).first().click()
    const snap = async (n) => {
      assert(
        await p.evaluate(
          () =>
            document.documentElement.scrollWidth <= innerWidth + 1 &&
            Array.from(document.querySelectorAll('.wallet-body,.dialog-content')).every(
              (x) => x.scrollWidth <= x.clientWidth + 1,
            ),
        ),
        n + ' overflow at ' + width,
      )
      if (process.env.SHOTS)
        await p.screenshot({ path: process.env.SHOTS + n + width + '.jpg', quality: 87 })
    }
    // A stable local origin lets the offline HTML test use real browser storage.
    await p.route('https://andau.test/', (route) =>
      route.fulfill({
        contentType: 'text/html; charset=utf-8',
        body: fs.readFileSync('AnDau.html'),
      }),
    )
    await p.goto('https://andau.test/')
    await click('.trip-teaser')
    await p.locator('.trip-options select').nth(2).selectOption('3')
    await snap('trip')
    const titles = await p.locator('.trip-title b').allInnerTexts()
    await click('.trip-buttons button')
    const opt = p.locator('.swap-option b').first()
    const name = await opt.innerText()
    await p.getByLabel('Tìm điểm thay thế').fill(name)
    await click('.swap-option')
    assert.deepEqual((await p.locator('.trip-title b').allInnerTexts()).slice(1), titles.slice(1))
    await click('.open-book')
    await role('Lưu lịch và mở sổ')
    await click('.book-summary button')
    await p.getByLabel('Tên người 2').fill('An')
    await p.getByLabel('Tên người 3').fill('Linh')
    await role('Lưu thành viên')
    await click('.new-bill')
    await p.getByLabel('Số tiền (đồng)').fill('150000')
    await p.getByLabel('Nội dung').fill('Bữa trưa')
    await p.getByLabel('Người trả').selectOption('1')
    await click('.bill-split button:last-child')
    await snap('invoice')
    await role('Lưu khoản chi')
    await click('.new-bill')
    await p.getByLabel('Số tiền (đồng)').fill('90000')
    await p.getByLabel('Nhóm chi').selectOption('1')
    await p.getByLabel('Nội dung').fill('Taxi')
    await role('Lưu khoản chi')
    await snap('wallet')
    await role('Chia tiền')
    assert.equal(await p.locator('.wallet-line').count(), 2)
    assert.match(await p.locator('.wallet-body').innerText(), /Linh trả An/)
    await snap('settle')
    let evt = p.waitForEvent('download')
    await role('Tải bảng chia tiền')
    const file = fs.readFileSync(await (await evt).path(), 'utf8')
    assert(
      file.includes('Tổng chi 240.000đ') &&
        file.includes('Linh trả An 30.000đ') &&
        file.includes('Tôi trả An 15.000đ'),
    )
    await p.keyboard.press('Escape')
    await click('.plan-actions button')
    await p.reload()
    await click('.trip-teaser')
    await click('.trip-tools button:last-child')
    await click('.plan-entry button')
    await click('.open-book')
    assert.equal(await p.locator('.bill-row').count(), 2)
    await click('.bill-row button')
    await p.getByLabel('Số tiền (đồng)').fill('45000')
    await role('Lưu khoản chi')
    assert.equal(await p.locator('.book-summary strong').innerText(), '195.000đ')
    p.once('dialog', (d) => d.accept())
    await click('.bill-row button:last-child')
    assert.equal(await p.locator('.book-summary strong').innerText(), '150.000đ')
    await p.keyboard.press('Escape')
    await click('.travel-files button')
    await p.getByLabel('Nhắc trước 15 phút').check()
    evt = p.waitForEvent('download')
    await role('Tải tệp .ics')
    const ics = fs.readFileSync(await (await evt).path(), 'utf8')
    assert.equal(ics.match(/BEGIN:VEVENT/g).length, 6)
    assert.equal(ics.match(/BEGIN:VALARM/g).length, 6)
    assert(ics.includes('T003000Z') && !ics.includes('Bữa trưa'))
    await role('Chỉnh giờ')
    const slot = p.getByLabel('Giờ Ăn sáng')
    await slot.fill('09:15')
    assert(await p.getByRole('button', { name: 'Áp dụng giờ mới' }).isDisabled())
    await slot.fill('08:00')
    await role('Áp dụng giờ mới')
    await role('Chia sẻ lịch')
    const url = await p.getByLabel('Liên kết lịch trình').inputValue()
    assert(url.startsWith('https://andau.test/#lich='))
    await p.goto(url)
    await p.waitForSelector('.invite-stop')
    await snap('shared')
    assert.equal(await p.locator('.invite-stop time').first().innerText(), '08:00')
    assert.equal(await p.locator('.invite-stop').count(), 6)
    assert.equal(await p.locator('.invite-page .travel-files a').count(), 2)
    assert(!(await p.locator('.invite-page').innerText()).includes('Linh'))
    await role('Tạo lịch trình của bạn')
    await p.waitForSelector('.trip')
    await p.goto('https://andau.test/#lich=wrong')
    await p.waitForSelector('.invite-page h2')
    await role('Mở ĂnĐâu')
    await p.waitForSelector('.trip-teaser')
    assert.deepEqual(errors, [])
    console.log('Budget, saved plan, settlement, calendar and swaps OK', width)
    await p.close()
  }
} finally {
  await browser.close()
}
