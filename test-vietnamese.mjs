import assert from 'node:assert/strict'
import { locations, listings, normalize, restrictions } from './src/data.js'
import { interpret, excludes } from './src/assistant.js'
import { suggest } from './src/dialogue.js'
import { explicitFood, directMatch } from './src/requests.js'
import { catalog, byName, topicLabels } from './src/dishCatalog.js'
import { budget, chatWords, selection, chatBudget } from './src/vietnamese.js'

const museum = locations[0][0]
assert.equal(museum.name, 'Bảo tàng Hà Tĩnh')
const example = 'món gì có cá á'
let turns = 0
function ask(q, last = {}, prefs = {}) {
  turns++
  const r = suggest(q, last.context || {}, last.center || museum, last.range || 10, {
    hidden: [],
    avoid: [],
    veg: false,
    ...prefs,
  })
  assert(!/undefined|NaN|\[object Object\]/.test(r.reply), q)
  assert(r.reply && r.context && r.center && Array.isArray(r.items), q)
  for (const f of r.items) {
    assert(f.d <= r.range && f.city === r.center.city, q)
    assert(!excludes(f.ingredients, [...(prefs.avoid || []), ...(r.context.avoid || [])]), q)
  }
  if (r.ideas) {
    assert.equal(r.items.length, 0, q)
    assert(!r.leads?.length && !r.empty && r.localOnly, q)
    assert(r.ideas.length <= 3 && r.ideas.length > 0, q)
    assert.equal(new Set(r.ideas.map((d) => d.key)).size, r.ideas.length, q)
    for (const d of r.ideas) {
      assert(!excludes(d.ingredients, [...(prefs.avoid || []), ...(r.context.avoid || [])]), q)
      if (prefs.veg || r.context.veg) assert(d.topics.includes('chay'), q)
    }
  }
  return r
}
function hasTopic(r, topic, q) {
  assert(r.ideas?.length && r.ideas.every((d) => d.topics.includes(topic)), q + ' → ' + r.reply)
  return r
}
const dish = (q, topic, last, prefs) => hasTopic(ask(q, last, prefs), topic, q)
assert.equal(catalog.length, byName.size)
for (const d of catalog) {
  assert.equal(d.key, normalize(d.name))
  const shops = ask('Tìm quán bán ' + d.name)
  assert.equal(shops.context.key, d.key === 'bun bo hue' ? 'bun bo' : d.key, d.name)
  assert(!shops.ideas)
  assert(shops.items.every((f) => directMatch(f, shops.context.key)))
  for (const key of d.topics) assert(Object.hasOwn(topicLabels, key), key)
  for (const key of d.ingredients)
    assert(
      restrictions.includes(key) ||
        ['Thịt vịt', 'Cua', 'Hàu', 'Nghêu', 'Ghẹ', 'Ốc', 'Rau', 'Cà chua'].includes(key),
      key,
    )
}
for (const [key, name] of Object.entries(topicLabels)) dish('Món gì có ' + name + ' á', key)
assert.notEqual(interpret(example).intent, 'drinks')
assert.equal(explicitFood('mon gi co ca a'), 'ca')
for (const f of listings.flat()) {
  if (directMatch(f, 'ca')) assert.equal(f.name, 'Bún cá')
  if (f.id === 11) assert(!directMatch(f, 'ca'))
}
const fish = dish(example, 'ca')
for (const q of ['chọn món cho tôi', 'chọn giúp mình một món', 'chọn món giúp mình'])
  assert.equal(ask(q).items.length, 1, q)
assert.match(ask('so sánh giá', fish).reply, /chưa có giá.*cá kho tộ/)
assert.equal(ask('ăn xong đi uống trà sữa', ask('ăn gì')).context.key, 'tra sua')
assert.equal(ask('ăn xong muốn ăn phở', ask('cà phê')).context.key, 'pho')
assert(ask('ăn xong đi đâu', fish).spots.length)
for (const q of ['bây giờ có quán nào mở cửa không', 'quán nào mở cửa'])
  assert(ask(q).context.requireOpen, q)
for (const [q, a, b] of [
  ['món gì có tôm, mực', 'tom', 'muc'],
  ['có cá, trứng nấu món gì', 'ca', 'trung'],
  ['nấu gì với cà chua và cá', 'ca', 'ca chua'],
  ['nấu gì ngon với cá và cà chua', 'ca', 'ca chua'],
])
  assert(
    dish(q, a).ideas.every((d) => d.topics.includes(b)),
    q,
  )
assert(dish('cà chua làm món gì', 'ca chua').ideas.every((d) => !d.topics.includes('ca')))
assert(
  dish('cà chua nhưng không ăn cá', 'ca chua').ideas.every((d) => !d.ingredients.includes('Cá')),
)
assert(ask('dị ứng cà chua').blocked)
dish('đề xuất cho mình vài món làm từ cá biển', 'ca')
dish('de xuat mon ga', 'ga')
assert.match(ask('cá kho tộ có gì').reply, /Cá kho tộ.*Cá kho/)
assert(dish('món nào ăn kèm với cơm', 'ca', fish).ideas.every((d) => d.facets.includes('com')))
assert(dish('món cá ăn với cơm', 'ca').ideas.every((d) => d.facets.includes('com')))
assert(dish('cá và rau', 'ca').ideas.every((d) => d.topics.includes('rau')))
assert(dish('mình không ăn cá chiên', 'ca', fish).ideas.every((d) => !d.facets.includes('chien')))
for (const q of ['món nào ít xương', 'cho mình cá không có xương', 'mình thích cá phi lê']) {
  const r = dish(q, 'ca', fish)
  assert(r.ideas.every((d) => d.facets.includes('phi-le')))
  assert.match(r.reply, /chưa thể xác nhận.+xương/)
}
assert.match(ask('món thứ hai có xương không', fish).reply, /Cá kho tộ.*lọc hết xương/)
assert.deepEqual(
  fish.ideas.map((d) => d.name),
  ['Bún cá', 'Cá kho tộ', 'Cháo cá lóc'],
)
assert(fish.follow.includes('Tìm quán bán bún cá'))
assert.equal(fish.center, museum)
assert.equal(fish.range, 10)
for (const city of locations) {
  const start = { center: city[0] }
  const drink = ask('tìm cà phê', start)
  assert(drink.items.length && drink.items.every((d) => d.id === 11))
  for (const last of [start, drink, ask('hải sản', start)]) {
    for (const q of [
      example,
      'mon gi co ca a?',
      'tôi muốn ăn cá',
      'GỢI Ý MÓN CÓ CÁ Ạ!'.normalize('NFD'),
      'món nào làm từ cá vậy',
      'có món gì có cá ko',
    ]) {
      const r = dish(q, 'ca', last)
      assert(!r.reply.includes('cà phê') && !r.context.features.length)
      assert.equal(r.center.city, city[0].city)
    }
  }
  for (const q of ['tìm quán bán cá gần đây', 'quán có món cá', 'cho mình quán cá trong 3km']) {
    const r = ask(q, drink)
    assert(
      !r.ideas &&
        r.items.every((f) => f.name === 'Bún cá') &&
        (r.items.length || r.search === 'cá'),
      q,
    )
  }
}
for (const q of [
  'cá',
  'tui mún ăn cá á',
  'mình hỏi món có cá cơ mà',
  'thích món ăn từ cá nè',
  'ý mình là cá chứ không phải cà phê',
  'không phải cà phê, mình muốn ăn cá',
  'tôi không muốn uống cà phê nữa, tôi muốn ăn cá',
  'món gì có cá ko, không thích cà phê',
  'cá chứ có phải cà phê đâu',
  'ý mình là cá, chứ cà phê gì',
  'ca chu ko phai cafe',
  'cá chứ không phải cafe',
  'tìm món có cá',
  'có cá thì nấu món gì',
])
  dish(q, 'ca', ask('cà phê wifi'))
for (const [q, topic] of Object.entries({
  'món nào có cá hồi': 'ca hoi',
  'ăn cá lóc': 'ca loc',
  'cá diêu hồng': 'ca dieu hong',
  'món gì có thịt bò': 'bo',
  'thèm bò quá': 'bo',
  'thịt gà ăn món nào': 'ga',
  'mon gi co trung': 'trung',
  'đổi sang món gà': 'ga',
  'mình muốn ăn tôm': 'tom',
  'có món nào làm từ mực không': 'muc',
  'đậu phụ làm món gì': 'dau hu',
  'món nào có rau': 'rau',
  'ăn thịt lợn': 'heo',
  'nấm làm món gì': 'nam',
  'món gì có thịt vịt': 'vit',
  'hôm nay ăn gì với trứng': 'trung',
  'gợi ý món chay': 'chay',
  'mình muốn ăn lươn': 'luon',
  'mình thèm hải sản': 'hai san',
}))
  dish(q, topic, fish)
for (const q of [
  'cà phê',
  'cafe',
  'cf',
  'uống coffee',
  'ca phe',
  'tìm quán cà phê',
  'cà phê ở cà mau',
  'cà phê sau khi ăn',
]) {
  const r = ask(q, fish)
  assert(r.items.length && r.items.every((f) => f.id === 11), q)
}
for (const q of [
  'đi bộ ăn gì',
  'ăn gì ở Cà Mau',
  'tất cả các món',
  'cả nhóm ăn gì',
  'ăn luôn đi',
  'mức giá 50k',
  'tìm món cho 2 đứa',
  '5 người ăn gì',
  'trưa nay ăn gì nhỉ',
  'ăn gì cũng được',
  'đói quá',
  'hôm nay nên ăn gì ta',
  'mình không biết ăn gì',
  'có món gì ngon không',
  'gợi ý món ngon cho bữa tối',
  'có gì ngon ở đây',
  'cho mình 3 món gần đây',
]) {
  const r = ask(q)
  assert(r.items.length && !r.ideas && r.items.every((f) => f.id !== 11), q + ' ' + r.reply)
}
for (const q of [
  'món gì có cá không cay',
  'muốn ăn cá nhưng không ăn được tôm',
  'món cá k ăn cay',
  'cá nhưng không thích hành',
]) {
  const r = dish(q, 'ca')
  assert(r.context.avoid.length, q)
}
for (const prefs of [{ avoid: ['Cá'] }, { avoid: ['Hải sản'] }, { veg: true }]) {
  const r = ask(example, {}, prefs)
  assert(r.blocked && !r.ideas && !r.items.length && !r.leads.length)
}
for (const q of ['dị ứng cá', 'không ăn hải sản', 'ko an duoc ca', 'kiêng cá', 'bỏ cá đi']) {
  const r = ask(q, fish)
  assert(r.context.avoid.length, q)
  assert(!r.ideas?.some((d) => d.topics.includes('ca')))
  assert(ask('món cá', r).blocked, q)
}
for (const q of ['không ăn tôm, cua, cá', 'dị ứng cua và tôm', 'mình dị ứng với gluten']) {
  const r = ask(q, fish)
  assert(r.blocked && !r.ideas && !r.items.length, q)
  assert(ask('món gì có cá', r).blocked)
  assert(!ask('Bắt đầu lại', r).context.avoid)
}
const allergies = dish('hải sản nhưng không ăn mực hay tôm', 'hai san')
assert.deepEqual(allergies.context.avoid, ['Mực', 'Tôm'])
assert.deepEqual(ask('không ăn tôm và cá').context.avoid, ['Tôm', 'Cá'])
assert.equal(ask('không ăn tôm và mực').context.key, '')
assert(ask('món chay', fish).items.every((f) => f.id === 8))
assert(ask('không uống cà phê, muốn ăn phở').items.every((f) => f.id === 13))

const second = ask('món thứ hai có gì', fish)
assert.equal(second.ideas[0].key, fish.ideas[1].key)
assert.equal(ask('món 3', second).ideas[0].key, fish.ideas[2].key)
assert.match(ask('giá bao nhiêu', second).reply, /chưa có giá.*cá kho tộ/)
assert.match(ask('có tôm không', second).reply, /cá kho tộ.*tôm/i)
assert.equal(ask('quán nào bán món này', second).search, 'cá kho tộ')
assert.equal(ask('món thứ hai ăn ở đâu?', fish).search, 'cá kho tộ')
assert.equal(ask('tìm quán bán bún cá', fish).search, 'bún cá')
assert(ask('món thứ 4 có gì', fish).blocked)
for (const q of [
  'món khác',
  'còn món nào khác ko',
  'đổi món đi',
  'gợi ý món khác',
  'thêm món nữa',
]) {
  const r = dish(q, 'ca', fish)
  assert(
    r.ideas.every((d) => !fish.ideas.includes(d)),
    q,
  )
}
const nearby = ask('quán bán cá gần Hồ Gươm')
assert.equal(nearby.center.name, 'Hồ Hoàn Kiếm')
assert(nearby.items.length && nearby.items.every((f) => f.name === 'Bún cá'))
const noListing = ask('tìm quán bán bún cá', fish)
assert.equal(noListing.alternative, 'Gợi ý món khác')
dish(noListing.alternative, 'ca', noListing)
for (const [q, tag] of Object.entries({
  'cá hấp': 'hap',
  'cá kho': 'kho',
  'cá chiên': 'chien',
  'món nước': 'nuoc',
  'thích cay': 'cay',
  'nướng đi': 'nuong',
  'ít dầu mỡ': 'it-dau',
}))
  assert(
    dish(q, 'ca', fish).ideas.every((d) => d.facets.includes(tag)),
    q,
  )
const eat = ask('ăn gì ngon gần đây')
assert.equal(eat.items.length, 3)
const two = ask('địa chỉ quán thứ 2', eat)
assert.equal(two.items[0].key, eat.items[1].key)
assert.equal(ask('quán thứ ba', two).items[0].key, eat.items[2].key)
assert.equal(ask('địa chỉ quán này', two).items[0].key, eat.items[1].key)
const pho = ask('tìm phở gà')
assert.match(ask('món này có cá không', pho).reply, /Phở gà.*cá/i)
assert(ask('sai rồi', fish).clarify)
assert(ask('ca').clarify)
assert(ask('chào buổi sáng').reply.includes('Chào bạn'))
assert(ask('cho mình đồ uống nhưng không cà phê').items.every((f) => f.id !== 11))
assert(ask('đừng cho cá vào').context.avoid.includes('Cá'))
assert(dish('món cá không chiên', 'ca').ideas.every((d) => !d.facets.includes('chien')))
assert(dish('món cá đừng chiên', 'ca').ideas.every((d) => !d.facets.includes('chien')))
assert(dish('có món gì vừa có cá vừa có tôm', 'ca').ideas.every((d) => d.topics.includes('tom')))
assert(dish('có món gì từ trứng và cá', 'trung').ideas.every((d) => d.topics.includes('ca')))
assert(dish('cá hấp không chiên', 'ca').ideas.every((d) => d.facets.includes('hap')))
assert(ask('không phải đồ uống, mình muốn ăn phở').items.every((f) => f.id === 13))
assert.equal(selection(chatWords('món hải sản')), 0)
assert.equal(selection(chatWords('món thứ hai')), 2)
assert.equal(budget('50.000đ'), 50)
assert.equal(budget('1,5 triệu'), 1500)
assert.equal(budget('10 km'), 0)
for (const [q, people, total] of [
  ['3 người, 150k', 3, 150],
  ['ba người, 60k/người', 3, 180],
  ['12 người, 1,5 triệu', 12, 1500],
  ['đi 2 người, 50k mỗi người', 2, 100],
  ['2 người, đi bộ 500 m', 2, 0],
  ['4 đứa, 50.000đ', 4, 50],
]) {
  const parsed = chatBudget(q)
  assert.equal(parsed.people, people, q)
  assert.equal(parsed.total, total, q)
}
assert.equal(chatBudget('rẻ hơn', { people: 3, perHead: true }).perHead, true)
const group = ask('ăn trưa cho 3 người giá 50k/người')
assert.equal(group.context.people, 3)
assert.equal(group.context.perHead, true)
assert(group.items.length && group.items.every((f) => f.max <= 50))
assert(ask('gợi ý món cá cho 3 người dưới 100k').tags.some((t) => t.includes('Chưa xác minh giá')))
console.log(
  turns,
  'Vietnamese chat turns passed across',
  locations.length,
  'regions,',
  catalog.length,
  'dish ideas',
)
