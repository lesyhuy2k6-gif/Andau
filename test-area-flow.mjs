import assert from 'node:assert/strict'

// Start a real conversation as a user would, including explicit area consent.
export async function chooseArea(page, range = '3 km', landmark) {
  const panel = page.locator('.area-start')
  await panel.waitFor()
  assert.equal(await panel.locator('[aria-pressed=true]').count(), 0)
  const proceed = panel.locator('.step-action')
  assert(await proceed.isDisabled())
  if (landmark) {
    await panel.locator('.start-picker').click()
    await page.locator('dialog.location button').filter({ hasText: landmark }).first().click()
    await panel.locator('[aria-pressed=true]').first().waitFor()
  } else {
    await panel.locator('.start-current').click()
  }
  assert(await proceed.isDisabled())
  await panel.getByRole('button', { name: range, exact: true }).click()
  await proceed.click()
  await page.getByLabel('Câu hỏi của bạn').waitFor()
  assert((await page.locator('.talk-area').innerText()).includes(range))
}
