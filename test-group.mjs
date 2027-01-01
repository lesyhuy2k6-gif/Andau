import assert from 'node:assert/strict'
import { cities, locations, listings, distance } from './src/data.js'
import { along, matchesTaste } from './src/along.js'
import { initialSettings, planTrip } from './src/travel.js'
import { label, route } from './src/maps.js'
import { tally, calendar, newBook } from './src/ledger.js'
import { shareUrl, readTrip, clockError } from './src/invite.js'
const prefs = { avoid: [], hidden: [] }
const settings = { ...initialSettings, date: '2026-12-31', days: 3, times: { '0-0': '08:05' } }
const options = { kind: 'all', term: '', extra: 3, budget: 0 }
let count = 0
for (let i = 0; i < cities.length; i++) {
  const [first] = locations[i]
  const last = locations[i].find((x) => distance(first.point, x.point) > 0.035)
  const days = planTrip(first, 3, prefs, settings)
  const url = shareUrl(first, days, settings.mode, 'https://andau.test/')
  const link = readTrip(new URL(url).hash)
  assert(!link.invalid && link.place === first)
  assert(url.length < 1700)
  assert.equal(link.days[1].date, '2027-01-01')
  assert.equal(link.days[0].rows[0].at, '08:05')
  const keys = (ds) => ds.map((d) => d.rows.filter((r) => r.stop).map((r) => r.stop.key))
  assert.deepEqual(keys(link.days), keys(days))
  const stamp = new Date()
  const text = calendar(days, true, stamp)
  assert(text.includes('DTSTART:20261231T010500Z'))
  assert.equal(text, calendar(link.days, true, stamp))
  assert(text.split('\r\n').every((x) => Buffer.byteLength(x) <= 75))
  const privateUrl = shareUrl(
    {
      city: i,
      type: 'gps',
      point: [18.343135, 105.910234],
      name: 'Vị trí của tôi',
      book: { bills: [{ title: 'Secret' }] },
    },
    days,
    'walking',
    'https://andau.test/',
  )
  const hidden = readTrip(new URL(privateUrl).hash)
  assert(!hidden.invalid && !hidden.place)
  const body = Buffer.from(new URL(privateUrl).hash.slice(6), 'base64url').toString()
  assert(!body.includes('18.343135') && !body.includes('Secret') && !body.includes('105.910234'))
  for (const end of locations[i].slice(1)) {
    const candidates = along(first, end, prefs, options, [])
    assert(
      candidates.every(
        (x, j) =>
          x.extra >= 0 &&
          x.extra <= options.extra &&
          (!j || x.extra >= candidates[j - 1].extra) &&
          Math.abs(x.first + x.last - x.extra - distance(first.point, end.point)) < 1e-6,
      ),
    )
    const strict = { checked: true, avoid: ['Tôm'], hidden: [11] }
    const limited = along(first, end, strict, { ...options, budget: 50 }, [])
    assert(
      limited.every(
        (x) => x.max <= 50 && x.corroborated && x.id !== 11 && !x.ingredients.includes('Tôm'),
      ),
    )
    for (const stop of candidates) {
      const params = new URL(route([first, stop, end], 'walking')).searchParams
      assert.equal(params.get('waypoints'), label(stop))
      assert.equal(params.get('origin'), label(first))
      assert.equal(params.get('destination'), label(end))
      count++
    }
  }
  const favorite = listings[i][0]
  const selected = along(first, last, prefs, { ...options, extra: 100, kind: 'saved' }, [
    favorite.key,
  ])
  assert.equal(selected.length, 1)
  assert(matchesTaste(favorite, prefs))
  assert.equal(selected[0].shop, favorite.shop)
  assert.equal(along(first, first, prefs, options, []).length, 0)
}
for (let n = 1; n <= 12; n++) {
  const book = newBook(n)
  for (let i = 0; i < 70; i++) {
    const split = Array.from({ length: n }, (_, j) => j).filter((j) => (i + j) % 3)
    if (!split.length) split.push(0)
    book.bills.push({ payer: (i * 7) % n, amount: 100000 + i * 33, category: i % 5, split })
    const { total, sums, persons, moves } = tally(book)
    assert.equal(
      total,
      sums.reduce((a, b) => a + b, 0),
    )
    assert.equal(
      total,
      persons.reduce((a, b) => a + b.share, 0),
    )
    assert.equal(
      total,
      persons.reduce((a, b) => a + b.paid, 0),
    )
    const net = persons.map((p) => p.net)
    for (const t of moves) {
      net[t.from] += t.amount
      net[t.to] -= t.amount
    }
    assert(net.every((x) => !x))
  }
}
assert(readTrip('#lich=oops').invalid)
assert(readTrip('#lich=' + btoa('[1,0,0,"2026-02-29","walking",[[[0,"0-0","08:00"]]]]')).invalid)
assert(readTrip('#lich=' + btoa('[1,0,0,"2026-02-28","walking",[[[0,"0-30","08:00"]]]]')).invalid)
assert(clockError([{ at: '23:45', kind: 'food' }]))
const mock = {
  names: ['A', 'B', 'C'],
  bills: [{ amount: 100001, payer: 2, split: [0, 1], category: 0 }],
}
assert.deepEqual(
  tally(mock).persons.map((p) => p.net),
  [-50001, -50000, 100001],
)
console.log(
  count,
  'routes,',
  cities.length,
  'shared itineraries, calendar dates, private fields and 840 group calculations OK',
)
