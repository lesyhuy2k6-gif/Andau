import { chooseArea } from './test-area-flow.mjs'
import assert from 'node:assert/strict'

// Shared between the Windows file, static deployment and smoke checks.
export async function checkFishConversation(page, shot) {
  const click = (name) => page.getByRole('button', { name, exact: true }).click()
  const last = page.locator('.exchange').last()
  const send = async (text) => {
    const input = page.getByLabel('Câu hỏi của bạn')
    await input.fill(text)
    await input.press('Enter')
    await last.getByText(text, { exact: true }).waitFor()
  }
  const cards = last.locator('.idea-pick')
  await page.click('.ask-ai')
  await chooseArea(page, '10 km')
  assert.match(await page.locator('.talk-area').innerText(), /Bảo tàng Hà Tĩnh[\s\S]*10 km/)
  await send('món gì có cá á')
  assert.deepEqual(await cards.locator('b').allTextContents(), [
    'Bún cá',
    'Cá kho tộ',
    'Cháo cá lóc',
  ])
  assert.equal(await last.locator('.chat-choice, .inquiry, a[href^="tel:"]').count(), 0)
  assert.match(await last.locator('.bot-text').innerText(), /bún cá/i)
  assert.equal(await last.locator('a').count(), 0)
  assert.match(await cards.nth(1).getAttribute('aria-label'), /Tìm quán gần đây cho món Cá kho tộ/)
  assert(
    await page.evaluate(() =>
      [...document.querySelectorAll('.talk,.idea-list,.talk-next,.exchange')].every(
        (x) => x.scrollWidth <= x.clientWidth + 1,
      ),
    ),
  )
  if (shot) await shot('fish')
  await click('Tìm quán bán bún cá')
  assert.match(await last.locator('.bot-text').innerText(), /bún cá.+Bảo tàng Hà Tĩnh/)
  assert.equal(await last.locator('a[href*="maps"]').count(), 0)
  await click('Gợi ý món khác')
  await last.getByText('Cá diêu hồng hấp gừng', { exact: true }).waitFor()
  await click('Trò chuyện mới')
  await chooseArea(page, '10 km')
  await send('cà phê')
  await last.locator('.chat-choice').first().waitFor()
  assert(await last.locator('.coffee-icon').count())
  await send('ý mình là món có cá chứ không phải cà phê')
  assert.equal(await cards.count(), 3)
  assert.equal(await last.locator('.coffee-icon').count(), 0)
  await send('món thứ 2 có gì?')
  assert.match(await last.locator('.bot-text').innerText(), /Cá kho tộ/)
  await send('ăn ở đâu?')
  assert.match(await last.locator('.bot-text').innerText(), /cá kho tộ/)
  assert.equal(await last.locator('a[href*="maps"]').count(), 0)
  await click('Trò chuyện mới')
  await chooseArea(page, '10 km')
  await send('mon gi co ca a')
  await send('món hấp thôi')
  assert((await cards.locator('b').allTextContents()).every((x) => x.includes('hấp')))
  assert(await cards.count())
  await send('mình dị ứng cá')
  assert.equal(await cards.count(), 0)
  assert.equal(await last.locator('.coffee-icon').count(), 0)
  await click('Trò chuyện mới')
  await page.keyboard.press('Escape')
}
