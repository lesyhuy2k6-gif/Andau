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
  const cards = last.locator('.idea-list a')
  await page.click('.ask-ai')
  await page.locator('.talk-area button').nth(1).click()
  await page
    .locator('.choices button')
    .filter({ hasText: /^10 km$/ })
    .click()
  await page.waitForSelector('dialog.talk')
  assert.match(await page.locator('.talk-area').innerText(), /Bảo tàng Hà Tĩnh[\s\S]*10 km/)
  await send('món gì có cá á')
  assert.deepEqual(await cards.locator('b').allTextContents(), [
    'Bún cá',
    'Cá kho tộ',
    'Cháo cá lóc',
  ])
  assert.equal(await last.locator('.chat-choice, .inquiry, a[href^="tel:"]').count(), 0)
  assert.match(await last.locator('.bot-text').innerText(), /bún cá/i)
  assert.match(
    new URL(await cards.nth(1).getAttribute('href')).searchParams.get('query'),
    /^Cá kho tộ gần Bảo tàng Hà Tĩnh/,
  )
  assert(
    await page.evaluate(() =>
      [...document.querySelectorAll('.talk,.idea-list,.talk-next,.exchange')].every(
        (x) => x.scrollWidth <= x.clientWidth + 1,
      ),
    ),
  )
  if (shot) await shot('fish')
  await click('Tìm quán bán bún cá')
  await last.locator('.chat-map').waitFor()
  assert.match(await last.locator('.chat-map').innerText(), /bún cá/)
  await click('Gợi ý món khác')
  await last.getByText('Cá diêu hồng hấp gừng', { exact: true }).waitFor()
  await click('Trò chuyện mới')
  await send('cà phê')
  await last.locator('.chat-choice').first().waitFor()
  assert(await last.locator('.coffee-icon').count())
  await send('ý mình là món có cá chứ không phải cà phê')
  assert.equal(await cards.count(), 3)
  assert.equal(await last.locator('.coffee-icon').count(), 0)
  await send('món thứ 2 có gì?')
  assert.match(await last.locator('.bot-text').innerText(), /Cá kho tộ/)
  await send('ăn ở đâu?')
  assert.match(await last.locator('.chat-map').innerText(), /cá kho tộ/)
  await click('Trò chuyện mới')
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
