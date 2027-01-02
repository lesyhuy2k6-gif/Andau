import assert from 'node:assert/strict'
import { cities, distance, listings, locations } from './src/data.js'
import { excludes } from './src/assistant.js'
import { catalog } from './src/dishCatalog.js'
import { suggest } from './src/dialogue.js'
import { venueMap } from './src/maps.js'
import { pointLocation } from './src/useLocation.js'
import { chatWords } from './src/vietnamese.js'

// Simulate GPS at a public landmark. Never put a user's coordinates into fixtures.
const center = pointLocation(locations[0][0].point, 'gps')
const question = 'tôi muốn ăn món nào có nước nhưng không phải hải sản'
let checks = 0
function ask(text, last, radius = 10, place = center, settings = {}) {
  const prefs = { avoid: [], hidden: [], veg: false, ...settings }
  const result = suggest(text, last?.context || {}, place, radius, prefs)
  checks++
  assert.equal(result.center, place, text)
  for (const f of [...result.items, ...(result.leads || [])]) {
    assert.equal(f.city, place.city, text)
    const d = distance(f.point, place.point)
    assert(d <= result.range && Math.abs(d - f.d) < 1e-8, text)
    assert(!prefs.issues?.[f.key] && !prefs.hidden.includes(f.id), text)
    assert(!excludes(f.ingredients || [], [...prefs.avoid, ...(result.context.avoid || [])]), text)
  }
  return result
}
function noSea(res) {
  assert.equal(res.context.soup, true, res.reply)
  assert.equal(res.items.length, 0, res.reply)
  assert(!res.ideas?.length && !res.search, res.reply)
  assert(res.leads.length <= 1)
  for (const f of res.leads) {
    assert(f.inquiryOnly && f.veg && f.address && f.phone)
    assert.match(f.shop, /chay/i)
  }
  assert.match(res.reply, /chưa xác nhận.+món nước không hải sản/i)
}
for (const q of [
  question,
  'mon nao co nuoc nhung ko phai hai san',
  'món nước nhưng không phải là món hải sản',
  'quán bán món nước không hải sản gần đây',
  'gợi ý 3 quán ăn có nước không hải sản',
  'tìm món nước không hải sản ở Hà Tĩnh',
  'món có nước nhưng không phải đồ biển',
  'tôi muốn ăn món gì đó có nước nhưng không có hải sản',
  'ăn gì có nước nhưng không ăn hải sản',
  'món nước trừ hải sản',
  'tôi dị ứng với hải sản, tìm món nước',
  'Món có nước dùng, không có tôm và hải sản',
  'món nước không hải sản dưới 50k',
  'món nước không hải sản trong 3 km',
]) {
  const res = ask(q)
  noSea(res)
  assert(res.context.avoid.includes('Hải sản'), q)
  assert.match(res.reply, /Hà Tĩnh/)
  assert.doesNotMatch(res.reply, /Cần Thơ|bún cá|bún hải sản|cháo hàu/i)
  if (q.includes('50k')) assert(!res.leads.length)
  if (q.includes('3 km')) assert.equal(res.range, 3)
}
const first = ask(question)
assert.equal(first.leads.length, 1)
assert.match(first.reply, /10 km/)
assert.equal(
  first.leads[0].key,
  listings[0]
    .filter((f) => f.veg && f.phone && /chay/i.test(f.shop))
    .sort((a, b) => distance(a.point, center.point) - distance(b.point, center.point))[0].key,
)
for (const text of ['gần nhất', 'Tìm quanh đây', 'mở rộng 20 km', 'rẻ hơn', 'quán khác'])
  noSea(ask(text, first))
const second = ask('quán khác', first)
assert.notEqual(second.leads[0].key, first.leads[0].key)
assert.equal(ask('quán khác', second).leads.length, 0)
for (const q of ['chỉ đường', 'địa chỉ', 'số điện thoại', 'ở đâu']) {
  const res = ask(q, first)
  assert(!res.items.length && res.leads[0].inquiryOnly, q)
  assert.match(res.reply, /chưa xác nhận/i)
}
noSea(ask('không phải hải sản', ask('món nước')))
noSea(ask('không ăn hải sản', ask('tìm quán có món nước')))
const nearby = ask('tìm quán bán món nước')
for (const extra of [
  'so sánh giá',
  'địa chỉ quán thứ 2',
  'chỉ đường',
  'món thứ hai có gì',
  'ăn trưa',
]) {
  noSea(ask('nhưng không phải hải sản', ask(extra, nearby)))
}
const confirmed = {
  ...nearby.items[0],
  google: { id: 'test-venue-id', expires: Date.now() + 60000 },
}
const link = new URL(venueMap(confirmed))
assert.equal(link.searchParams.get('destination_place_id'), confirmed.google.id)
assert.equal(link.searchParams.get('destination'), confirmed.point.join(','))
noSea(ask('món nước', null, 10, center, { avoid: ['Hải sản'] }))
assert.equal(ask('Cà phê', first).context.soup, false)
assert.equal(ask('tất cả các món', first).context.soup, false)
assert.equal(ask('Tìm quanh đây', first, 0.1).leads.length, 0)
assert.equal(ask(question, null, 10, center, { hidden: [8] }).leads.length, 0)
assert.equal(ask(question, null, 10, center, { checked: true }).leads.length, 0)
assert.equal(ask('không ăn nấm', first).leads.length, 0)
assert.equal(
  ask(question, null, 10, center, {
    issues: Object.fromEntries([first, second].map((x) => [x.leads[0].key, true])),
  }).leads.length,
  0,
)
assert(!chatWords('ăn món gì có nước mắm').includes('mon nuoc'))
for (const area of locations) {
  const here = pointLocation(area[0].point, 'gps')
  for (const r of [0.5, 3, 10, 20]) {
    const result = ask(question, null, r, here)
    noSea(result)
    assert.match(result.reply, new RegExp(cities[here.city]))
    const plain = ask('quán bán món nước gần đây', null, r, here)
    assert(plain.context.soup)
    for (const f of plain.items) {
      assert.match(f.name, /^(Phở|Bún bò|Bún cá|Súp lươn|Cháo canh|Bánh canh)/)
      assert.equal(new URL(venueMap(f)).searchParams.get('query'), f.point.join(','))
    }
  }
}
for (const d of catalog) {
  const result = ask('Tìm quán bán ' + d.name.toLowerCase(), {
    context: { ideas: [d], ideaList: [d] },
  })
  assert(!result.ideas?.length, d.name)
  assert.equal(result.range, 10)
  for (const f of result.items) assert.equal(f.name, d.name)
}
console.log(
  checks,
  'chat turns checked with dietary exclusions, distance and map pins in',
  locations.length,
  'areas',
)
