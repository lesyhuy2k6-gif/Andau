import assert from 'node:assert/strict'
import { parseMenu, orderTotal, flags } from './src/menu.js'
import { readOrderRequest, priceAdvice } from './src/menuAdvice.js'
const initial = { people: 2, includeDrink: true, budget: 150000, variety: true }
const { rows, skipped } = parseMenu('Bún bò 45k\nTrà tắc 12k\nSườn nướng\nTrà 10-20k')
assert.equal(rows.length, 2)
assert.equal(skipped.length, 2)
function ask(text, prior = initial, menu = rows) {
  const r = readOrderRequest(text, prior, menu)
  assert(!r.error, text + ' ' + r.error)
  const result = priceAdvice(menu, r.settings)
  if (!result.error) {
    assert.equal(result.total, orderTotal(result.rows))
    assert(result.total <= r.settings.budget)
    assert.equal(
      result.rows.reduce((n, r) => n + r.count, 0),
      r.settings.people * (1 + Number(r.settings.includeDrink)),
    )
  }
  return { ...result, ...r.settings }
}
const two = ask('2 người 120k kèm nước')
assert.equal(two.total, 114000)
assert.equal(two.left, 6000)
assert.equal(orderTotal(rows), 0)
const skip = ask('bỏ nước', two)
assert.equal(skip.total, 90000)
assert.equal(ask('thêm nước', skip).total, 114000)
assert.match(ask('chỉ còn 100k', two).error, /14.000đ/)
const each = ask('hai người mỗi người 60k')
assert.equal(each.budget, 120000)
assert.equal(ask('3 người', each).budget, 180000)
assert.equal(ask('3 người 60k/người').total, 171000)
for (const q of [
  '0 người',
  '51 người',
  '0k',
  '50k hay 60k',
  '-40k',
  'mua pizza 120k',
  'tôi dị ứng hạt dẻ',
  'quán ở đâu',
]) {
  assert(readOrderRequest(q, initial, rows).error, q)
}
const more = parseMenu(
  'Cơm gà 30k\nBún bò 45k\nTrà tắc 12k\nCà phê 20k\nBún bò giò heo 60k\nBún tôm 35k\nBánh mì chay 25k',
).rows
assert.equal(ask('2 người ăn bún bò kèm trà tắc', initial, more).total, 114000)
assert.equal(ask('2 người ăn bún bò giò heo không cần nước', initial, more).total, 120000)
assert.equal(ask('cả thịt heo và thịt bò, bỏ nước', initial, more).total, 120000)
assert.equal(ask('không ăn tôm, rẻ nhất', initial, more).total, 74000)
assert.equal(ask('ăn chay không cần nước', initial, more).total, 50000)
assert(
  ask('không ăn bò', initial, more)
    .rows.filter((d) => d.count)
    .every((d) => !d.name.includes('bò')),
)
assert.deepEqual(flags('Cà chua xào trứng', ['Cá', 'Trứng']), ['Trứng'])
assert.deepEqual(flags('Bún cá', ['Hải sản', 'Cá']), ['Hải sản', 'Cá'])
let checks = 0
for (const n of [1, 2, 3, 4, 6, 10, 13, 25, 50])
  for (const k of [20, 35, 45, 57, 60, 70, 100])
    for (const d of ['bỏ nước', 'kèm nước'])
      for (const type of ['rẻ nhất', 'đa dạng']) {
        const r = ask(n + ' người ' + k + 'k/người ' + d + ' ' + type, initial, more)
        assert.equal(r.people, n)
        assert.equal(r.budget, n * k * 1000)
        assert.equal(!!r.error, k < (d === 'bỏ nước' ? 25 : 37))
        checks++
      }
console.log('Menu advice, exact dish prices and ' + checks + ' group budgets passed')
