import { chooseArea } from './test-area-flow.mjs'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { chromium } from 'playwright'

export async function checkKitchen(p, shot) {
  const last = p.locator('.exchange').last()
  const click = async (name) => p.getByRole('button', { name, exact: true }).click()
  const send = async (text) => {
    const field = p.getByLabel('Câu hỏi của bạn')
    await field.fill(text)
    await field.press('Enter')
    await last.getByText(text, { exact: true }).waitFor()
  }
  const size = async () => {
    const over = await p.evaluate(() =>
      [
        ...document.querySelectorAll(
          '.talk,.talk-log,.cook-card,.idea-list,.idea-tools,.idea-actions,.exchange,.cook-serving',
        ),
      ]
        .filter((x) => x.scrollWidth > x.clientWidth + 1)
        .map((x) => x.className),
    )
    assert.deepEqual(over, [])
  }
  await p.click('.ask-ai')
  await chooseArea(p)
  assert.match(await p.locator('.talk-area').innerText(), /Bảo tàng Hà Tĩnh[\s\S]*3 km/)
  await send('món gì có cá á')
  const q = 'có cả thịt lợn và thịt bò thì sao'
  await send(q)
  const all = last.locator('.idea-pick b')
  assert.deepEqual(await all.allTextContents(), [
    'Bún bò giò heo',
    'Thịt viên bò heo sốt cà chua',
    'Lẩu bò và ba chỉ heo',
  ])
  assert.match(await last.locator('.bot-text').innerText(), /thịt heo và thịt bò/)
  await size()
  if (shot) await shot('mix')
  const like = 'Thích Thịt viên bò heo sốt cà chua'
  const dislike = 'Không hợp Bún bò giò heo'
  await click(like)
  assert.equal(
    await p.getByRole('button', { name: like, exact: true }).getAttribute('aria-pressed'),
    'true',
  )
  await click(like)
  assert.equal(await p.locator('.chat-learn').count(), 0)
  await click(like)
  await click(dislike)
  await click('Gợi ý theo gu vừa chọn')
  await last.locator('.idea-list').waitFor()
  const personalized = await all.allTextContents()
  assert(
    personalized.length &&
      !personalized.includes('Bún bò giò heo') &&
      !personalized.includes('Thịt viên bò heo sốt cà chua'),
  )
  await click('Trò chuyện mới')
  await chooseArea(p)
  await send(q)
  assert.equal(await p.locator('.chat-learn').count(), 0)
  assert.equal(await all.first().textContent(), 'Bún bò giò heo')
  await click('Tách thành hai món')
  assert.equal(await all.count(), 2)
  assert.match(await last.locator('.bot-text').innerText(), /món riêng/)
  await click('Gộp chung')
  assert.equal(await all.first().textContent(), 'Bún bò giò heo')
  await send('món thứ hai nấu thế nào cho 4 người?')
  const card = last.locator('.cook-card')
  assert.match(await card.innerText(), /4 người/)
  assert.match(await card.innerText(), /300 g thịt bò xay/)
  await size()
  if (shot) await shot('cook')
  await last.getByRole('checkbox').first().check()
  assert.equal(await card.locator('input:checked').count(), 1)
  await click('Thêm một người')
  assert.match(await card.innerText(), /375 g thịt bò xay/)
  assert.equal(await card.locator('input:checked').count(), 0)
  await click('Bớt một người')
  await last.getByRole('checkbox').first().check()
  await card.locator('.cook-copy').click()
  const copied = await p.evaluate(() => window.copiedGroceries)
  if (copied) assert(copied.includes('300 g thịt heo xay') && !copied.includes('thịt bò xay'))
  await send('món thứ nhất làm thế nào')
  assert.match(await card.innerText(), /Bún bò giò heo/)
  await send('ăn ở đâu?')
  assert.match(await last.locator('.bot-text').innerText(), /bún bò giò heo/)
  assert.equal(await last.locator('a[href*="maps"]').count(), 0)
  await click('Trò chuyện mới')
  await chooseArea(p)
  await send('nhà có trứng và cà chua nấu món gì trong 15 phút')
  await click('Cách nấu Trứng xào cà chua')
  await card.waitFor()
  assert.match(await card.innerText(), /12 phút/)
  await click('Trò chuyện mới')
  await chooseArea(p)
  await send('tôi dị ứng thịt bò')
  await send(q)
  assert.equal(await all.count(), 0)
  assert.match(await last.locator('.bot-text').innerText(), /tránh thịt bò/)
  await click('Trò chuyện mới')
  await click('Đọc thực đơn')
  await p.getByLabel('Nội dung thực đơn').fill('Bún bò 45k\nTrà tắc 12k\nBánh mì')
  await click('Đọc giá')
  await p.locator('.menu-advice summary').click()
  const advice = p.locator('.menu-advice')
  const initial = await p.locator('.orderTotal').innerText()
  await click('2 người 120k kèm nước')
  assert.match(await advice.innerText(), /114.000đ/)
  assert.equal(initial, await p.locator('.orderTotal').innerText())
  assert(await advice.evaluate((x) => x.scrollWidth <= x.clientWidth + 1))
  if (shot) await shot('menu')
  await click('Bỏ nước')
  assert.match(await advice.innerText(), /90.000đ/)
  const field = p.getByLabel('Hỏi về thực đơn')
  await field.fill('3 người 100k')
  await field.press('Enter')
  assert.match(await advice.innerText(), /thiếu 35.000đ/)
  assert.equal(await advice.locator('.apply-menu').count(), 0)
  await field.fill('mỗi người 60k thêm nước')
  await field.press('Enter')
  assert.match(await advice.innerText(), /171.000đ/)
  await click('Áp dụng vào phiếu')
  assert.match(await p.locator('.orderTotal').innerText(), /171.000đ/)
  await p.keyboard.press('Escape')
  await p.waitForSelector('.talk')
  await p.keyboard.press('Escape')
}

if (process.argv[1]?.endsWith('test-kitchen-ui.mjs')) {
  const browser = await chromium.launch({
    executablePath: process.env.CHROME_PATH || '/usr/bin/chromium',
    args: ['--no-sandbox'],
  })
  try {
    for (const width of [390, 1366, 320, 768]) {
      const page = await browser.newPage({
        viewport: { width, height: width === 320 ? 645 : 900 },
        offline: true,
      })
      const errors = []
      page.on('pageerror', (e) => errors.push(e.message))
      await page.setContent(fs.readFileSync('AnDau.html', 'utf8'))
      page.setDefaultTimeout(9000)
      await page.evaluate(() =>
        Object.defineProperty(navigator, 'clipboard', {
          value: {
            writeText: async (text) => {
              window.copiedGroceries = text
            },
          },
        }),
      )
      await checkKitchen(page, async (name) => {
        if (process.env.SHOTS)
          await page.screenshot({
            path: process.env.SHOTS + name + width + '.png',
            animations: 'disabled',
          })
      })
      assert(await page.evaluate(() => !!window.copiedGroceries))
      assert.deepEqual(errors, [])
      await page.close()
      console.log(
        'Combination, taste votes, reset, split, recipes, servings, shopping list and shop lookup OK',
        width,
      )
    }
  } finally {
    await browser.close()
  }
}
