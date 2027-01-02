import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { readFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import { locations, listings, distance } from './src/data.js'

// Public market, far enough from the two vegetarian leads to test a radius change.
const origin = locations[0].find((p) => p.name === 'Chợ Hà Tĩnh')
export async function checkSoup(p, base, shot) {
  await p.addInitScript(([latitude, longitude]) => {
    Object.defineProperty(navigator, 'geolocation', {
      value: {
        getCurrentPosition: (callback) => callback({ coords: { latitude, longitude } }),
      },
    })
  }, origin.point)
  await p.goto(base + '#hoi-ai')
  const button = (name) => p.getByRole('button', { name, exact: true })
  const last = p.locator('.exchange').last()
  const area = p.locator('.area-start')
  const setRadius = async (name) => {
    await area.getByRole('button', { name, exact: true }).click()
    await area.locator('.step-action').click()
    await p.getByLabel('Câu hỏi của bạn').waitFor()
  }
  const gps = async () => {
    await area.locator('.start-gps').click()
    await area.locator('.start-gps[aria-pressed=true]').waitFor()
    await setRadius('10 km')
  }
  async function send(q) {
    const field = p.getByLabel('Câu hỏi của bạn')
    await field.fill(q)
    await field.press('Enter')
    await last.locator('.user-text').filter({ hasText: q }).waitFor()
  }
  const noDirections = async () => {
    assert.equal(await last.locator('a:not([href^="tel:"]),.chat-choice').count(), 0)
    assert.doesNotMatch(await last.innerText(), /Cần Thơ|Tìm món trên Google Maps/)
  }
  const fits = async () => {
    const overflow = await last.evaluate((section) =>
      [section, ...section.querySelectorAll('.inquiry,.idea-pick,.idea-list,.chat-choice')]
        .filter((element) => element.scrollWidth > element.clientWidth + 1)
        .map((element) => element.className),
    )
    assert.deepEqual(overflow, [])
  }
  await gps()
  const q = 'tôi muốn ăn món nào có nước nhưng không phải hải sản'
  await send(q)
  await last.locator('.inquiry-question').waitFor()
  assert.doesNotMatch(await last.innerText(), /bún cá|cháo hàu|bún hải sản/i)
  await noDirections()
  assert.match(await last.innerText(), /chưa xác nhận.+món nước không hải sản.+10 km.+Hà Tĩnh/i)
  assert.match(await last.locator('.talk-tags').innerText(), /tránh hải sản/)
  const lead = last.locator('.inquiry b')
  const first = await lead.textContent()
  const venue = listings[0].find((f) => f.shop === first)
  assert(venue.veg && distance(venue.point, origin.point) <= 10)
  assert.equal(await last.locator('a').getAttribute('href'), 'tel:' + venue.phone)
  await fits()
  if (shot) await shot('broth')
  await button('Quán khác').click()
  await last.getByText('Quán khác', { exact: true }).waitFor()
  await noDirections()
  assert.notEqual(await lead.textContent(), first)
  await p.locator('.talk-area button').nth(1).click()
  await setRadius('500 m')
  await button('Tìm quanh đây').click()
  await last.getByText('Tìm quanh đây', { exact: true }).waitFor()
  await noDirections()
  assert.match(await last.innerText(), /món nước không hải sản.+500 m/)
  assert.equal(await last.locator('.inquiry').count(), 0)
  if (shot) await shot('empty')
  await button('Trò chuyện mới').click()
  await gps()
  await send('món gì có cá á')
  await noDirections()
  await fits()
  if (shot) await shot('ideas')
  await last.getByRole('button', { name: 'Tìm quán gần đây cho món Cá kho tộ' }).click()
  await last.locator('.user-text').filter({ hasText: 'Tìm quán bán cá kho tộ' }).waitFor()
  assert.match(await last.innerText(), /chưa xác nhận.+cá kho tộ.+10 km/i)
  await noDirections()
  await send('quán bán món nước gần đây')
  const choices = last.locator('.chat-choice')
  await choices.first().waitFor()
  for (const row of await choices.all()) {
    const pin = new URL(await row.locator('a[href*="maps"]').getAttribute('href')).searchParams.get(
      'query',
    )
    const data = listings[0].find((f) => f.point.join(',') === pin)
    assert(
      data &&
        distance(origin.point, data.point) <= 10 &&
        (await row.innerText()).includes(data.shop),
    )
    assert.match(data.name, /Phở|Bún bò|Súp lươn|Cháo canh/)
  }
  await fits()
  if (shot) await shot('local')
  await send('nhưng không phải hải sản')
  await noDirections()
  assert.match(await last.innerText(), /món nước không hải sản/i)
  const changeMind = async () => {
    await button('Trò chuyện mới').click()
    await gps()
    await send('tôi muốn ăn món nào có nước nhưng không phải hải sản dưới 50k')
    await send('thế món nào đó có cua')
    await button('Chỉ ăn cua').waitFor()
    await button('Vẫn tránh hải sản').waitFor()
    await noDirections()
    assert.match(await last.innerText(), /vẫn tránh các loại hải sản khác/)
  }
  const crabOnly = async () => {
    await last.locator('.idea-pick').first().waitFor()
    await noDirections()
    assert.deepEqual(await last.locator('.idea-pick b').allTextContents(), [
      'Cháo cua bí đỏ',
      'Canh cua rau đay',
    ])
    assert.match(await last.locator('.talk-tags').innerText(), /Món nước.*50k.*cua/)
    assert.match(await p.locator('.talk-area').innerText(), /10 km/)
    await fits()
  }
  await changeMind()
  if (shot) await shot('confirm')
  await send('có thể là hải sản nhưng mà là cua')
  await crabOnly()
  if (shot) await shot('crab')
  await last.getByRole('button', { name: 'Tìm quán gần đây cho món Cháo cua bí đỏ' }).click()
  await last.locator('.user-text').filter({ hasText: 'Tìm quán bán cháo cua bí đỏ' }).waitFor()
  assert.match(await last.innerText(), /chưa xác nhận.+cháo cua bí đỏ.+10 km/i)
  await noDirections()
  await changeMind()
  await button('Chỉ ăn cua').click()
  await crabOnly()
  await last.getByRole('button', { name: 'Cách nấu Cháo cua bí đỏ' }).click()
  await last.locator('.cook-card').waitFor()
  assert.match(await last.locator('.cook-card').innerText(), /35 phút/)
  await changeMind()
  await button('Vẫn tránh hải sản').click()
  await last.getByText('Vẫn tránh hải sản', { exact: true }).waitFor()
  assert.match(await last.innerText(), /tránh hải sản.*|món nước không hải sản/i)
  assert.equal(await last.locator('.idea-pick').count(), 0)
  await noDirections()
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const b = await chromium.launch({
    executablePath: process.env.CHROME_PATH || '/usr/bin/chromium',
    args: ['--no-sandbox'],
  })
  try {
    for (const width of [390, 1366, 320]) {
      const p = await b.newPage({
        viewport: { width, height: width === 320 ? 660 : 850 },
        hasTouch: width < 768,
      })
      const errors = []
      p.on('pageerror', (e) => errors.push(e.message))
      p.setDefaultTimeout(9000)
      const url = 'https://andau.test/'
      await p.route('**/*', (r) =>
        r.request().url() === url
          ? r.fulfill({ contentType: 'text/html; charset=utf-8', body: readFileSync('AnDau.html') })
          : r.abort(),
      )
      await checkSoup(
        p,
        url,
        process.env.SHOTS
          ? (stage) =>
              p.screenshot({
                path: process.env.SHOTS + stage + width + '.png',
                animations: 'disabled',
              })
          : undefined,
      )
      assert.deepEqual(errors, [])
      await p.close()
      console.log('GPS, radius change, food exclusions, in-app dish search and shop pins OK', width)
    }
  } finally {
    await b.close()
  }
}
