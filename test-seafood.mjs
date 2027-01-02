import assert from 'node:assert/strict'
import { locations } from './src/data.js'
import { suggest } from './src/dialogue.js'
import { fitsSeafood } from './src/seafood.js'
import { byName } from './src/dishCatalog.js'
import { pointLocation } from './src/useLocation.js'

const start = 'tôi muốn ăn món nào có nước nhưng không phải hải sản dưới 50k'
const askCrab = 'thế món nào đó có cua'
const allowCrab = 'có thể là hải sản nhưng mà là cua'
const here = pointLocation(locations[0][0].point, 'gps')
let n = 0
function ask(text, prev, prefs = {}, point = prev?.center || here) {
  n++
  const a = suggest(text, prev?.context || {}, point, prev?.range || 10, {
    avoid: [],
    hidden: [],
    veg: false,
    ...prefs,
  })
  assert.equal(a.center, point, text)
  assert.equal(a.range, 10, text)
  assert.doesNotMatch(a.reply, /undefined|NaN/)
  return a
}
function onlyCrab(a) {
  assert.equal(a.context.seafoodOnly, 'cua', a.reply)
  assert(!a.context.avoid.includes('Hải sản'))
  assert.equal(a.context.max, 50)
  assert(a.ideas?.length, a.reply)
  assert(a.localOnly && !a.items.length && !a.leads.length)
  assert.match(a.tags.join(' '), /50k/)
  assert.doesNotMatch(a.reply, /đang tránh hải sản/i)
  for (const d of a.ideas) {
    assert(d.facets.includes('nuoc'), d.name)
    assert(d.ingredients.includes('Cua'), d.name)
    assert(
      !d.ingredients.some((i) =>
        ['Cá', 'Mắm', 'Tôm', 'Mực', 'Ghẹ', 'Hàu', 'Ốc', 'Nghêu'].includes(i),
      ),
      d.name,
    )
  }
}
function noSea(a) {
  for (const f of [...a.items, ...(a.ideas || []), ...(a.leads || [])])
    assert(!f.ingredients?.includes('Hải sản'), f.name)
  assert(!a.recipe)
  assert(!a.context.seafoodOnly)
}
const first = ask(start)
const pending = ask(askCrab, first)
assert(pending.clarify && pending.context.soup)
assert.deepEqual(pending.follow, ['Chỉ ăn cua', 'Vẫn tránh hải sản'])
noSea(pending)
const allowed = ask(allowCrab, pending)
onlyCrab(allowed)
assert.deepEqual(
  allowed.ideas.map((d) => d.name),
  ['Cháo cua bí đỏ', 'Canh cua rau đay'],
)
assert.equal(first.context.avoid[0], 'Hải sản')
assert.equal(pending.context.pendingSeafood, 'cua')
for (const q of [
  'Chỉ ăn cua',
  'ăn cua được',
  'cua thì được',
  'mình chọn cua',
  'mình chỉ muốn ăn cua',
  'ok',
  'ừ',
  'được',
  'có',
  'đúng rồi',
  'co the la hai san nhung ma la cua',
  'có thể ăn cua nhưng không ăn tôm',
  'mình ăn được hải sản nhưng chỉ ăn cua thôi',
  'hải sản cũng được nhưng phải là cua',
  'mình đổi ý, cho mình ăn cua',
  'tôi ăn được cua',
  'chỉ lấy cua',
])
  onlyCrab(ask(q, pending))
for (const q of [
  'không',
  'không phải cua',
  'thôi',
  'Vẫn tránh hải sản',
  'giữ nguyên',
  'có thể là hải sản nhưng không phải cua',
  'không ăn được cua',
  'cua thì được không?',
  'mình dị ứng cua',
]) {
  const r = ask(q, pending)
  noSea(r)
  assert(r.context.avoid.includes('Hải sản'), q)
}
onlyCrab(ask(allowCrab, first))
onlyCrab(ask(allowCrab, ask('50k', ask('món nước, trừ hải sản'))))
onlyCrab(ask('gợi ý món khác', allowed))
onlyCrab(ask('cách nấu cháo cua bí đỏ', allowed))
assert.equal(ask('cách nấu cháo cua bí đỏ', allowed).recipe.minutes, 35)
assert(!fitsSeafood(byName.get('banh canh cua'), 'cua'))
assert(!fitsSeafood(byName.get('cua rang me'), 'cua'))
assert(fitsSeafood(byName.get('chao cua bi do'), 'cua'))
const withAllergy = ask(allowCrab, ask('dị ứng tôm và hành', first))
onlyCrab(withAllergy)
assert.deepEqual(withAllergy.context.avoid, ['Tôm', 'Hành'])
assert.equal(withAllergy.ideas[0].name, 'Canh cua rau đay')
const shop = ask('Tìm quán bán cháo cua bí đỏ', allowed)
assert(!shop.items.length && !shop.leads?.length && !shop.ideas)
assert.match(shop.reply, /chưa xác nhận.+cháo cua bí đỏ.+10 km/i)
assert.equal(shop.context.max, 50)
assert(!ask('tìm quán có cua', ask('bỏ giới hạn giá', allowed)).leads?.length)
const changed = ask('thế món có mực', allowed)
assert.equal(changed.context.pendingSeafood, 'muc')
assert.equal(ask('chỉ ăn mực', changed).context.seafoodOnly, 'muc')
noSea(ask('Vẫn tránh hải sản', changed))
const other = ask('mình ăn được hải sản rồi', allowed)
assert(!other.context.avoid.includes('Hải sản') && !other.context.seafoodOnly)
assert(other.ideas.some((d) => d.topics.includes('tom')))
assert(!ask('Bắt đầu lại', allowed).context.seafoodOnly)
for (const q of [
  'tôi dị ứng với hải sản',
  'tôi cần kiêng hải sản',
  'mình không ăn được hải sản',
  'tôi không thể ăn đồ biển',
]) {
  let r = ask(q)
  assert(r.context.seafoodLocked, q)
  for (const t of [askCrab, allowCrab, 'chỉ ăn cua', 'bỏ lọc hải sản', 'tôi ăn được hải sản rồi']) {
    r = ask(t, r)
    noSea(r)
    assert(r.context.seafoodLocked && r.context.avoid.includes('Hải sản'))
    assert(!r.follow?.includes('Chỉ ăn cua'))
  }
}
for (const prefs of [{ avoid: ['Hải sản'] }, { veg: true }, { hidden: [5] }]) {
  const r = ask(allowCrab, pending, prefs)
  noSea(r)
  assert(!r.follow?.includes('Chỉ ăn cua'))
}
for (const [point] of locations) {
  const result = ask(allowCrab, ask(askCrab, ask(start, null, {}, point)))
  onlyCrab(result)
}
console.log(
  n,
  'turns checked for consent, crab-only soup, budget, allergy locks and saved preferences',
)
