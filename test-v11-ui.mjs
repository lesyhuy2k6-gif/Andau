import assert from 'node:assert/strict'
import fs from 'node:fs'
import { chromium } from 'playwright'
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH || '/usr/bin/chromium',
  args: ['--no-sandbox'],
})
try {
  for (const width of [390, 320, 1366, 768]) {
    const p = await browser.newPage({ viewport: { width, height: 844 } })
    p.setDefaultTimeout(9000)
    p.setDefaultNavigationTimeout(45000)
    const errors = []
    p.on('pageerror', (e) => {
      console.log(e.message)
      errors.push(e.message)
    })
    await p.route('**/*', (r) =>
      r.request().url() === 'https://andau.test/'
        ? r.fulfill({
            contentType: 'text/html; charset=utf-8',
            body: fs.readFileSync('AnDau.html'),
          })
        : r.abort(),
    )
    const click = (s) => p.locator(s).first().click()
    const close = () => p.keyboard.press('Escape')
    const snap = async (name) => {
      await p.evaluate(() => document.fonts.ready)
      if (process.env.SHOTS)
        await p.screenshot({
          path: process.env.SHOTS + name + width + '.jpg',
          quality: 86,
          animations: 'disabled',
        })
      assert.deepEqual(
        await p.evaluate(() =>
          [
            document.documentElement,
            ...document.querySelectorAll(
              'dialog[open] .dialog-content,.meetBody,.tasteBody,.journal,.noteTools',
            ),
          ]
            .filter((e) => e.scrollWidth > e.clientWidth + 2)
            .map((e) => [e.className, e.clientWidth, e.scrollWidth]),
        ),
        [],
        name + ' overflow ' + width,
      )
    }
    await p.goto('https://andau.test/')
    await click('.hide-guide')
    await p.waitForSelector('.meetEntry')
    await snap('home')
    await click('.meetEntry')
    await snap('meet')
    await click('.addPerson')
    await p.getByLabel('Phương tiện 2').selectOption('walking')
    assert.equal(await p.locator('.meetLeg').count(), 3)
    const second = new URL(await p.locator('.meetLeg a').nth(1).getAttribute('href'))
    assert.equal(second.searchParams.get('travelmode'), 'walking')
    await click('.meetPoll summary')
    const chosen = await p
      .getByLabel('Phiếu người 1')
      .locator('option')
      .nth(2)
      .getAttribute('value')
    await p.getByLabel('Phiếu người 1').selectOption(chosen)
    await p.getByLabel('Phiếu người 2').selectOption(chosen)
    await click('.pollResult button')
    assert.equal(await p.locator('.meetPicks button').nth(1).getAttribute('aria-pressed'), 'true')
    await snap('poll')
    await click('.meetName button')
    await p.waitForSelector('.venue-detail')
    await close()
    assert.equal(await p.getByLabel('Phiếu người 2').inputValue(), chosen)
    await click('.showMeetMap')
    await p.waitForSelector('.meetMap .leaflet-overlay-pane path')
    assert.equal(await p.locator('.meetMap .leaflet-overlay-pane path').count(), 3)
    await p.locator('.meetMap').scrollIntoViewIfNeeded()
    await snap('map')
    await p.getByText('Xem lời rủ', { exact: true }).click()
    const content = await p.getByLabel('Lời rủ nhóm').inputValue()
    assert(!content.includes('origin=') && !content.includes('Bảo tàng Hà Tĩnh'))
    assert(content.includes('3 người') && content.includes('maps/search/'))
    await close()
    await click('.feed-block .card')
    await click('.noteEditor summary')
    await p.getByRole('button', { name: '5 sao', exact: true }).click()
    await p.getByLabel('Ghi chú riêng').fill('Thêm rau, bớt đường')
    await snap('note')
    await click('.similarAction')
    await p.waitForSelector('.tasteSheet')
    await snap('similar')
    await close()
    await click('.tasteEntry')
    await snap('taste')
    await click('.tasteItem button')
    await close()
    await p.waitForSelector('.tasteSheet')
    await close()
    await p.reload()
    await p.locator('nav').getByRole('button', { name: 'Đã lưu' }).click()
    await p.locator('.journalTabs button').nth(2).click()
    assert.equal(await p.locator('.myReview span').first().textContent(), 'Thêm rau, bớt đường')
    await p.getByLabel('Tìm trong sổ tay').fill('bot duong')
    await snap('shelf')
    await click('.journalBackup summary')
    const downloading = p.waitForEvent('download')
    await p.getByText('Tải bản sao', { exact: true }).click()
    const contentFile = fs.readFileSync(await (await downloading).path())
    const obj = JSON.parse(contentFile)
    assert.equal(Object.values(obj.notes)[0].stars, 5)
    assert(!obj.recent && !obj.views)
    await p
      .locator('.journalBackup input')
      .setInputFiles({
        name: 'invalid.json',
        mimeType: 'application/json',
        buffer: Buffer.from('{}'),
      })
    await p.getByText('Không đọc được tệp.', { exact: false }).waitFor()
    await p
      .locator('.journalBackup input')
      .setInputFiles({ name: 'backup.json', mimeType: 'application/json', buffer: contentFile })
    await p.getByText('Gộp vào sổ tay').click()
    await p.locator('.journalTabs button').nth(1).click()
    assert(await p.locator('.journal .venue').count())
    await p.getByText('Xóa lịch sử', { exact: true }).click()
    await p.getByText('Xóa tất cả lượt xem').click()
    await p.locator('.journalHistory input').uncheck()
    await click('nav button')
    await click('.feed-block .card')
    await close()
    await p.locator('nav').getByRole('button', { name: 'Đã lưu' }).click()
    await p.locator('.journalTabs button').nth(1).click()
    assert.equal(await p.locator('.journal .venue').count(), 0)
    assert.deepEqual(errors, [])
    console.log(width, 'meet, voting, map, notes, AI ranking, backup, history OK')
    await p.close()
  }
} finally {
  await browser.close()
}
