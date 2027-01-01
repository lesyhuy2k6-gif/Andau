import assert from 'node:assert/strict'
import { parsePairRequest as parse, filterPair, pairInvitation } from './src/pairRequest.js'
import { listings } from './src/data.js'
import { publicBase } from './src/invite.js'
import { label } from './src/maps.js'
import { combinations } from './src/pair.js'

for (const url of [
  'file:///app.html',
  'http://localhost:5173',
  'https://abc--3000--preview.chatgpt.site/',
  'https://192.168.0.5:5173/',
  'https://[::1]/',
]) {
  assert.equal(publicBase(new URL(url)), '')
}
assert.equal(publicBase(new URL('https://andau.test/app/?a=1#b')), 'https://andau.test/app/')
assert.equal(parse('5 người 1.000.000đ').total, 1000)
assert.equal(parse('3 người 1,5 triệu').total, 1500)
assert.equal(parse('ba người 100.000đ/người').total, 300)
assert.equal(parse('4 nguoi 120k moi nguoi').total, 480)
assert(parse('51 người, 400k').error)
assert(parse('2 người 90k hoặc 120k').error)
const noCoffee = parse('4 người, 200k, không cà phê, chưa ghé, tiết kiệm')
assert(!noCoffee.coffee && noCoffee.fresh && noCoffee.mode === 'cheap')
assert.deepEqual(noCoffee.filters.avoid, [])
const user = parse('4 người, 100k/người, gần nhất, không cay, cà phê có wifi')
assert.equal(user.mode, 'near')
assert.equal(user.total, 400)
assert.deepEqual(user.filters.features, ['Wi-Fi'])
assert.deepEqual(user.filters.avoid, ['Đồ cay'])
const catalog = listings.flat()
const filtered = filterPair(catalog, user.filters)
assert(filtered.length && filtered.length < catalog.length)
assert(
  filtered.every(
    (f) => !f.ingredients.includes('Đồ cay') && (f.id !== 11 || f.features?.includes('Wi-Fi')),
  ),
)
for (const region of listings) {
  const pair = combinations(
    region.map((f) => ({ ...f, d: 1 })),
    { coffee: true },
  )[0]
  if (!pair) continue
  const text = pairInvitation(pair, 4)
  const links = text
    .split('\n')
    .filter((x) => x.startsWith('https://'))
    .map((x) => new URL(x))
  assert.equal(links.length, 3)
  assert(links.every((url) => url.origin === 'https://www.google.com' && url.href.length <= 2048))
  const [first, second] = pair.stops.map(label)
  assert.equal(links[0].searchParams.get('query'), first)
  assert.equal(links[1].searchParams.get('query'), second)
  assert.equal(links[2].searchParams.get('origin'), first)
  assert.equal(links[2].searchParams.get('destination'), second)
}
console.log('Vietnamese budgets, dietary constraints, private URLs and Maps OK')
