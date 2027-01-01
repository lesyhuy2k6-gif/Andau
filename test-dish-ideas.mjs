import assert from 'node:assert/strict'
import { locations } from './src/data.js'
import { suggest } from './src/dialogue.js'

const vincom = locations[0].find((p) => p.name === 'Vincom Plaza Hà Tĩnh')
const example = 'tôi muốn ăn món gì đó hải sản'
const ask = (text, last = {}, prefs = {}) =>
  suggest(text, last.context || {}, last.center || vincom, last.range || 3, {
    hidden: [],
    avoid: [],
    veg: false,
    ...prefs,
  })
const ideas = ask(example)
assert.match(ideas.reply, /mực hấp gừng/i)
assert.equal(ideas.center, vincom)
assert.equal(ideas.range, 3)
assert.deepEqual(
  ideas.ideas.map((d) => d.key),
  ['muc hap gung', 'bun hai san', 'tom nuong muoi ot'],
)
assert.equal(ideas.items.length + ideas.leads.length, 0)
assert(!ideas.empty && ideas.localOnly && !ideas.search)
for (const q of [
  'tôi muốn ăn món gì đó hải sản',
  'món hải sản',
  'hải sản',
  'goi y mon hai san',
  'ăn đồ biển',
  'seafood',
  'hải sản nên ăn gì',
  'tôi thèm hải sản',
]) {
  const r = ask(q, ask('Ăn sáng'))
  assert(r.ideas?.length, q)
  assert(!r.leads.length && !r.items.length, q)
}
for (const places of locations) {
  const r = ask(example, { center: places[0] })
  assert.equal(r.center, places[0])
  assert.equal(r.ideas.length, 3)
}
assert.equal(ask('Chọn giúp một món hải sản').ideas.length, 1)
assert.match(ask('Ăn hải sản 4 người').reply, /lẩu hải sản/i)
assert.match(ask('Muốn ăn no', ideas).reply, /bún hải sản/i)
assert(ask('Món hải sản nướng').ideas.every((d) => d.name.includes('nướng')))
const next = ask('Gợi ý món khác', ideas)
assert(next.ideas.every((d) => !ideas.ideas.some((i) => i.key === d.key)))
assert.equal(ask('Món thứ 2 có gì?', ideas).ideas[0].name, ideas.ideas[1].name)
assert.match(ask('Món này giá bao nhiêu?', ideas).reply, /chưa có giá/i)
for (const q of ['món thứ hai ăn ở đâu?', 'tìm quán bán món thứ 2']) {
  const r = ask(q, ideas)
  assert.equal(r.search, 'bún hải sản')
  assert(!r.ideas && !r.items.length)
}
const venue = ask('Tìm quán hải sản', ideas)
assert.equal(venue.search, 'hải sản')
assert(!venue.ideas)
assert.equal(venue.leads[0].address, '140 Hàm Nghi')
assert.match(ask('xin số của quán', venue).reply, /0983862215/)
assert(ask('Tất cả các món', ideas).items.length)
assert(ask('Mình muốn uống cà phê', ideas).items.every((f) => f.id === 11))
for (const prefs of [{ avoid: ['Hải sản'] }, { veg: true }, { hidden: [5] }]) {
  const r = ask(example, {}, prefs)
  assert(r.blocked && !r.ideas && !r.leads.length && !r.items.length)
}
for (const r of [
  ask('hải sản nhưng không ăn tôm'),
  ask('dị ứng tôm', ideas),
  ask(example, {}, { avoid: ['Tôm'] }),
]) {
  assert(r.ideas.length && r.ideas.every((d) => !d.ingredients.includes('Tôm')))
  assert.match(r.tags.join(' '), /tôm/)
}
assert(ask('tôi muốn ăn tôm không cay').ideas.every((d) => !d.ingredients.includes('Đồ cay')))
assert.equal(ask('ăn mực', ideas).context.key, 'muc')
assert(ask('muốn ăn món gì đó cay', ideas).ideas.every((d) => d.ingredients.includes('Đồ cay')))
assert(ask('có gợi ý gì khác không', ideas).ideas.every((d) => !ideas.ideas.includes(d)))
assert(ask('ăn gì gần đây', ideas).items.length)
assert(
  ask('tôi muốn ăn món gì đó hải sản nhưng không muốn ăn tôm').ideas.every(
    (d) => !d.ingredients.includes('Tôm'),
  ),
)
assert(!ask('tôi muốn ăn đặc sản của Hà Tĩnh', ideas).ideas)
assert(ask('Gợi ý món có mực nướng').ideas[0].key.startsWith('muc nuong'))
assert(ask('tôi muốn ăn bún bò').reply.includes('Bún bò'))
assert(ask('gợi ý món hải sản nhưng dị ứng cua').blocked)
assert(ask('hải sản dưới 80k').tags.some((tag) => tag.includes('80k')))
assert.equal(ask('tìm quán hải sản gần đây').leads.length, 1)
assert(!ask('không ăn hải sản').ideas)
assert(!ask('bún đậu mắm tôm').ideas)
assert(!ask('Ăn gì gần Vincom dưới 50k').ideas)
console.log('Dish suggestions, constraints, places and follow-up queries OK in 36 regions')
