import assert from 'node:assert/strict'
import fs from 'node:fs'
import { chromium } from 'playwright'

export async function checkStart(page, shot) {
  const click = (name) => page.getByRole('button', { name, exact: true }).click()
  const dialog = page.locator('dialog.talk')
  const area = dialog.locator('.area-start')
  const proceed = area.locator('.step-action')
  const radius = (name) => area.getByRole('button', { name, exact: true }).click()
  const field = page.getByLabel('Câu hỏi của bạn')
  const capture = async (stage) => {
    await page.evaluate(() => document.fonts.ready)
    const overflowing = await page.evaluate(() =>
      [
        document.documentElement,
        ...document.querySelectorAll(
          '.first-visit,.hero .intro,.guide-modal .dialog-content,.talk-log,.area-start,.start-locations,.meal-start,.meal-options,.talk-bottom',
        ),
      ]
        .filter((n) => n.scrollWidth > n.clientWidth + 2)
        .map((n) => n.className || n.tagName),
    )
    assert.deepEqual(overflowing, [], stage)
    if (shot) await shot(stage)
  }
  await page.waitForSelector('.first-visit')
  await capture('first')
  assert.equal(await page.locator('.ask-ai').count(), 1)
  assert.equal(
    await page.locator('.ask-ai').evaluate((el) => getComputedStyle(el).position),
    'static',
  )
  await page.evaluate(() => window.scrollTo(0, 900))
  await page.waitForSelector('.ask-ai:not(.guide-cta)')
  await page.evaluate(() => window.scrollTo(0, 0))
  await page.waitForSelector('.ask-ai.guide-cta')
  await click('Xem hướng dẫn')
  await page.waitForSelector('.guide-modal')
  assert.equal(await page.locator('.guide-paths button').count(), 5)
  await capture('guide')
  await page.keyboard.press('Escape')
  await click('Hỏi AI chọn món')
  await area.waitFor()
  assert.equal(await field.count(), 0)
  assert.equal(await area.locator('[aria-pressed=true]').count(), 0)
  assert(await proceed.isDisabled())
  await capture('start')
  await radius('1 km')
  assert(await proceed.isDisabled())
  await area.locator('.start-picker').click()
  await page.locator('dialog.location input').fill('vincom plaza ha tinh')
  await page
    .locator('dialog.location .row')
    .filter({ hasText: 'Vincom Plaza Hà Tĩnh' })
    .first()
    .click()
  await proceed.waitFor()
  assert.match(await area.locator('.start-picker').innerText(), /Vincom Plaza Hà Tĩnh/)
  assert.match(await page.locator('.searchbar').innerText(), /Bảo tàng Hà Tĩnh[\s\S]*3 km/)
  await capture('chosen')
  await proceed.click()
  await field.waitFor()
  assert.match(await page.locator('.talk-area').innerText(), /Vincom Plaza Hà Tĩnh[\s\S]*1 km/)
  const select = (q) =>
    dialog.locator('.meal-options').getByRole('button', { name: q, exact: true }).click()
  await select('Ăn trưa')
  await select('Dưới 50k')
  await select('Không cay')
  await select('Gần nhất')
  await select('Gần nhất')
  const question = 'Ăn trưa, Dưới 50k, Không cay'
  assert.equal(await field.inputValue(), question)
  await capture('ask')
  await dialog.locator('.talk-area button').nth(1).click()
  await radius('5 km')
  await click('Giữ khu vực cũ')
  assert.match(await dialog.locator('.talk-area').innerText(), /1 km/)
  assert.equal(await field.inputValue(), question)
  await dialog.locator('.talk-area button').first().click()
  await radius('3 km')
  await proceed.click()
  assert.equal(await field.inputValue(), question)
  await dialog.locator('.step-action').click()
  await page.waitForSelector('.exchange')
  assert.equal(await dialog.locator('.user-text').innerText(), question)
  assert.match(await dialog.locator('.bot-text').innerText(), /Vincom Plaza Hà Tĩnh/)
  assert.match(await dialog.locator('.talk-tags').innerText(), /50k.*tránh đồ cay/)
  await capture('suggest')
  await dialog.locator('.talk-area button').nth(1).click()
  await radius('5 km')
  await proceed.click()
  await click('Tìm quanh đây')
  await dialog.locator('.exchange').nth(1).waitFor()
  assert.match(
    await dialog.locator('.talk-tags').last().innerText(),
    /Bữa chính.*50k.*tránh đồ cay/,
  )
  assert.match(await dialog.locator('.talk-area').innerText(), /5 km/)
  await page.keyboard.press('Escape')
  await click('Hỏi AI')
  await field.waitFor()
  assert.equal(await page.locator('.exchange').count(), 2)
  await click('Trò chuyện mới')
  await area.waitFor()
  assert.equal(await area.locator('[aria-pressed=true]').count(), 0)
  await page.keyboard.press('Escape')
  await page.waitForSelector('.guide-link')
}

async function checkPosition(page) {
  const area = page.locator('.area-start')
  const gps = area.locator('.start-gps')
  const press = (sel) => page.locator(sel).first().click()
  const proceed = area.locator('.step-action')
  await press('.ask-ai')
  await area.waitFor()
  assert.equal(await page.evaluate(() => window.calls), 0)
  await gps.click()
  await area.getByRole('alert').waitFor()
  assert.match(await area.innerText(), /Chưa được phép/)
  await area.getByText('500 m', { exact: true }).click()
  assert(await proceed.isDisabled())
  await gps.click()
  await press('.start-current')
  await page.evaluate(() => window.fix())
  assert.equal(await gps.getAttribute('aria-pressed'), 'false')
  assert.equal(await area.locator('.start-current').getAttribute('aria-pressed'), 'true')
  await gps.click()
  await page.evaluate(() => window.fix())
  await area.locator('.start-gps[aria-pressed="true"]').waitFor()
  await proceed.click()
  assert.match(await page.locator('.talk-area').innerText(), /Vị trí của tôi[\s\S]*500 m/)
  await page.keyboard.press('Escape')
  await press('.ask-ai')
  await press('.talk-area button')
  await press('.start-picker')
  await page.getByRole('button', { name: 'Ghim trên bản đồ' }).click()
  await page.waitForSelector('dialog .leaflet-container')
  await page.getByRole('button', { name: 'Chọn điểm này' }).click()
  await area.waitFor()
  assert.match(await area.innerText(), /Điểm đã ghim/)
  await proceed.click()
  assert.match(await page.locator('.talk-area').innerText(), /Điểm đã ghim/)
  await page.keyboard.press('Escape')
  await page.reload()
  await page.waitForSelector('.guide-link')
  assert.equal(await page.locator('.first-visit').count(), 0)
  await press('.guide-link')
  await page.getByText('Mỗi người ở một nơi', { exact: true }).click()
  await page.waitForSelector('dialog.meetSheet')
  await page.keyboard.press('Escape')
  await press('.ask-ai')
  await area.waitFor()
  assert.equal(await area.locator('[aria-pressed=true]').count(), 0)
  assert.equal(await page.evaluate(() => window.calls), 0)
}

export async function checkShortcuts(page, base, shot) {
  await page.goto(base + '#huong-dan')
  await page.waitForSelector('dialog.guide-modal')
  // Do not include the user's search, location, or draft in a shared link.
  await page.evaluate(() => {
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: {
        writeText: async (text) => {
          window.copiedGuide = text
        },
      },
    })
  })
  await page.locator('.share-guide button').click()
  await page.waitForFunction(() => window.copiedGuide)
  assert.equal(await page.evaluate(() => window.copiedGuide), base + '#huong-dan')
  await page.keyboard.press('Escape')
  await page.goto(base + '#hoi-ai')
  await page.waitForSelector('.area-start')
  assert.equal(await page.locator('.area-start [aria-pressed=true]').count(), 0)
  await page.click('.start-current')
  await page.locator('.start-radii').getByText('3 km', { exact: true }).click()
  await page.click('.step-action')
  const field = page.getByLabel('Câu hỏi của bạn')
  await field.fill('ăn trưa, ba người, 60k/người')
  assert.match(await page.locator('.meal-budget').innerText(), /180k cho 3 người/)
  await field.fill('')
  const click = (name) => page.locator('.talk').getByRole('button', { name, exact: true }).click()
  for (const q of ['Ăn trưa', 'Dưới 50k', '2 người']) await click(q)
  const budget = page.locator('.meal-budget')
  assert.match(await budget.innerText(), /50k cho 2 người/)
  await click('Đổi sang 50k mỗi người')
  assert.match(await field.inputValue(), /50k\/người/)
  assert.match(await budget.innerText(), /100k cho 2 người/)
  if (shot) await shot('budget')
  await click('Đổi sang 50k cả nhóm')
  assert.match(await budget.innerText(), /50k cho 2 người/)
  await click('Đổi sang 50k mỗi người')
  await click('Xem gợi ý')
  await page.waitForSelector('.talk-tags')
  assert.match(await page.locator('.talk-tags').last().innerText(), /2 người.*50k mỗi người/)
  await page.keyboard.press('Escape')
}

if (process.argv[1]?.endsWith('test-start-ui.mjs')) {
  const b = await chromium.launch({
    executablePath: process.env.CHROME_PATH || '/usr/bin/chromium',
    args: ['--no-sandbox'],
  })
  try {
    for (const width of [390, 320, 1366, 768]) {
      const page = await b.newPage({
        viewport: { width, height: width === 320 ? 630 : 855 },
        hasTouch: width < 768,
      })
      page.setDefaultTimeout(10000)
      const errors = []
      page.on('pageerror', (e) => errors.push(e.message))
      await page.addInitScript(() => {
        window.calls = 0
        Object.defineProperty(navigator, 'geolocation', {
          value: {
            getCurrentPosition: (resolve, reject) => {
              if (++window.calls === 1) reject({ code: 1 })
              else window.fix = () => resolve({ coords: { latitude: 18.338, longitude: 105.905 } })
            },
          },
        })
      })
      await page.route('**/*', (r) =>
        r.request().url() === 'https://andau.test/'
          ? r.fulfill({
              contentType: 'text/html; charset=utf-8',
              body: fs.readFileSync('AnDau.html'),
            })
          : r.abort(),
      )
      await page.goto('https://andau.test/')
      await checkStart(page, async (name) => {
        if (process.env.SHOTS)
          await page.screenshot({
            path: process.env.SHOTS + name + width + '.png',
            animations: 'disabled',
          })
      })
      await checkPosition(page)
      await page.keyboard.press('Escape')
      await checkShortcuts(page, 'https://andau.test/', async (name) => {
        if (process.env.SHOTS)
          await page.screenshot({
            path: process.env.SHOTS + name + width + '.png',
            animations: 'disabled',
          })
      })
      assert.equal(await page.evaluate(() => window.calls), 0)
      assert.deepEqual(errors, [])
      console.log(
        width,
        'guide, consent, landmark, radius, meal constraints, GPS denied/late/success, pin, new chat, shared links and group budget OK',
      )
      await page.close()
    }
  } finally {
    await b.close()
  }
}
