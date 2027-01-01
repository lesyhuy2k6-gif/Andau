import assert from 'node:assert/strict'
import { locations, listings, inquiries, distance } from './src/data.js'
import { mapSearch, label, route } from './src/maps.js'
import { suggest } from './src/dialogue.js'
import { contact } from './src/assistant.js'
import { planTrip, initialSettings } from './src/travel.js'
import { along } from './src/along.js'
import { matchPlace, placeFacts } from './places.mjs'
import { reasons } from './src/requests.js'
const all = listings.flat()
const prefs = { avoid: [], hidden: [] }
const ask = (question, last = {}, settings = prefs) =>
  suggest(question, last.context || {}, last.center || locations[0][0], last.range || 3, settings)
const exact = 'tìm món ăn có mực gần chợ hà tĩnh'
for (const f of [...all, ...inquiries]) {
  assert.ok(f.address?.length > 3)
  assert.ok(f.source || f.overture)
  assert.ok(f.osmDate || f.sourceDate)
  assert.ok(f.roadOffset == null || f.roadOffset <= 95)
  assert.ok(!f.conflict && f.key !== '0-7' && f.shop !== 'Alo')
  assert.ok(!f.source || f.overture || f.osmDate >= '2024-01-01')
  assert.ok(f.city !== 0 || f.address !== '138 Nguyễn Du')
  assert.equal(new URL(mapSearch(f)).searchParams.get('query'), label(f))
  assert.ok(!f.id || f.id !== 5)
}
for (const city of locations) {
  const result = suggest('Tìm món có mực', {}, city[0], 3, prefs)
  assert.equal(result.items.length, 0)
  assert.ok(result.leads.every((f) => f.city === city[0].city && f.d <= 3 && f.phone))
}
const budget = ask('Ăn tối gần chợ Hà Tĩnh mức giá 50k')
assert.ok(budget.items.length && budget.items.every((f) => f.max <= 50))
assert.notEqual(budget.context.key, 'muc')
assert.equal(ask('mực giá dưới 50k').context.key, 'muc')
assert.equal(ask('tìm quán dê').context.key, 'de')
assert.ok(ask('tìm nơi để ăn trưa').items.length)
assert.equal(ask('tìm quán cà phê để ngồi làm việc').context.key, 'ca phe')
assert.notEqual(ask('ăn ở thành phố Hà Tĩnh').context.key, 'pho')
assert.equal(ask('ăn phở ở thành phố Hà Tĩnh').context.key, 'pho')
assert.equal(ask('địa chỉ của quán số 2').items.length, 0)
const market = ask(exact)
const phone = ask('xin số của quán', market)
assert.ok(phone.reply.includes('0983862215') && phone.reply.includes('140 Hàm Nghi'))
assert.ok(!phone.items.length && phone.leads.length === 1)
assert.ok(!ask('quán này còn mở không', market).leads?.length)

assert.equal(market.center.name, 'Chợ Hà Tĩnh')
assert.equal(market.items.length, 0)
assert.equal(market.search, 'mực')
assert.ok(!market.reply.includes('Bồng Lam Hải'))
assert.equal(market.leads[0].address, '140 Hàm Nghi')
assert.equal(market.leads[0].phone, '0983862215')
assert.ok(market.leads[0].d < 2)
for (const question of [
  'Tìm mực nướng gần chợ Hà Tĩnh dưới 50k',
  'Tìm món mực gần chợ Hà Tĩnh có chỗ để xe',
  'Mực gần chợ Hà Tĩnh đang mở cửa',
  'Mực quanh Chợ Hà Tĩnh trong 500m',
  'Tìm món mực dị ứng tôm',
  'tìm quán mực có wifi',
  'tìm mực gần Chợ Hà Tĩnh lúc 20h',
  'bún đậu mắm tôm',
  'Bánh Mướt Bà Huệ',
  'Quán Bồng Lam Hải',
  'Quán cơm gà gần chợ không có thật',
]) {
  const y = ask(question)
  assert.ok(!y.items.length && !y.leads?.length, question)
}
assert.equal(ask('Mở rộng 5 km', market).context.key, 'muc')
assert.equal(ask('Quán khác', ask('quán này đóng cửa rồi', market)).leads.length, 0)
assert.equal(ask('Bánh Mướt Bà Huệ').center.city, 0)
assert.equal(ask('Bánh Mướt Bà Huệ').blocked, true)
assert.equal(ask('Món có mực gần chợ Hà Tĩnh lúc 18:30').context.hour, 1110)
assert.equal(ask('Không ăn tôm và mực').context.key, '')
assert.equal(ask('cho tôi 2 món gần đây').items.length, 2)
let soup = ask('Tìm phở gà gần chợ Hà Tĩnh')
assert.ok(soup.items.length && soup.items.every((f) => f.name === 'Phở gà'))
let group = ask('Cho mình bún chả gần chợ Hà Tĩnh')
assert.equal(group.items.length, 3)
assert.ok(ask('địa chỉ quán thứ 2', group).reply.includes(group.items[1].address))
assert.equal(ask('quán này có mực không', group).items.length, 0)
assert.equal(ask('quán này còn hoạt động không', group).items.length, 0)
let report = ask('quán thứ 2 đóng cửa rồi', group)
assert.equal(report.reports[0].key, group.items[1].key)
assert.ok(ask('tìm bún chả', report).items.every((f) => f.key !== group.items[1].key))
const blocked = { ...prefs, issues: { [group.items[0].key]: reasons[0] } }
assert.ok(
  ask('bún chả gần chợ Hà Tĩnh', {}, blocked).items.every((f) => f.key !== group.items[0].key),
)
const plan = planTrip(market.center, 3, blocked, { ...initialSettings, date: '2027-01-05' })
assert.ok(plan[0].rows.every((r) => !r.options.some((f) => blocked.issues[f.key])))
assert.ok(
  along(market.center, locations[0][0], blocked, { extra: 3, kind: 'all', term: '' }, []).every(
    (f) => !blocked.issues[f.key],
  ),
)
assert.ok(ask('Tìm quán có số điện thoại').items.every((f) => contact(f).phone))
assert.ok(ask('Ăn chay gần chợ Hà Tĩnh').items.every((x) => x.id === 8))
assert.ok(ask('Ăn phở không ăn bò').items.every((x) => !x.ingredients.includes('Thịt bò')))
assert.ok(ask('cà phê đang mở cửa ở Hà Tĩnh').items.every((x) => x.hours))
assert.ok(ask('tìm món gần tôi').choosePlace)
let f = market.leads[0]
const google = {
  displayName: { text: f.shop },
  formattedAddress: f.address + ', Hà Tĩnh',
  location: { latitude: f.point[0], longitude: f.point[1] },
  businessStatus: 'OPERATIONAL',
  id: 'sample',
}
assert.equal(matchPlace(f, [google]), google)
for (const addr of [
  '140A Hàm Nghi',
  '14 Hàm Nghi, số 140',
  '140 Hàm Nghi kéo dài',
  '140 Nguyễn Du',
  '140/2 Hàm Nghi',
])
  assert.equal(matchPlace(f, [{ ...google, formattedAddress: addr }]), null)
let closed = { ...google, businessStatus: 'CLOSED_PERMANENTLY' }
assert.equal(matchPlace(f, [closed, google]), null)
assert.ok((await placeFacts('test', f, async () => Response.json({ places: [closed] }))).closed)
const checked = { ...f, google: { id: 'sample', expires: Date.now() + 20000 } }
assert.equal(
  new URL(route([market.center, checked])).searchParams.get('destination_place_id'),
  'sample',
)
console.log(
  'Validated sources, address and route rules, rejected stale venues and dish mismatches across all 36 areas, including Hà Tĩnh market',
)
