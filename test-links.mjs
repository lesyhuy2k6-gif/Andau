import assert from 'node:assert/strict'
import { cities, provinces, listings, locations, normalize, distance } from './src/data.js'
import { recent, usable } from './src/recent.js'
import { mapSearch, route, label, directions } from './src/maps.js'
import { planTrip, initialSettings, dayRoutes, specialties } from './src/travel.js'
import { parseFeed, mentionsArea } from './discover.mjs'
import stories from './src/stories.json' with { type: 'json' }
import { suggest } from './src/dialogue.js'
const check = (url) => {
  const u = new URL(url)
  assert.equal(u.origin, 'https://www.google.com')
  assert.equal(u.searchParams.get('api'), '1')
  assert.ok(url.length < 2048)
  assert.ok(!/undefined|NaN|null/.test(url))
  return u.searchParams
}
const prefs = { avoid: [], hidden: [], veg: false }
const data = listings.flat()
assert.equal(new Set(provinces).size, 34)
assert.equal(cities.length, 36)
assert.equal(specialties.length, cities.length)
assert(!data.some((x) => x.shop === 'Alo' || x.key === '0-30'))
assert.equal(new Set(data.map((x) => x.key)).size, data.length)
assert.equal(new Set(data.map((x) => normalize(label(x)))).size, data.length)
const ids = data.map((x) => x.overture).filter(Boolean)
assert.equal(new Set(ids).size, ids.length)
assert(!mentionsArea('Quán ngon ở Trà Vinh', 10))
assert(!mentionsArea('Cà phê Vĩnh Long', 10))
assert(mentionsArea('Ăn sáng tại TP Vinh, Nghệ An', 10))
assert(!mentionsArea('Quán ăn 195 Điện Biên Phủ Bình Thạnh', 23))
assert(mentionsArea('Tham quan thành phố Điện Biên Phủ', 23))
for (const f of data) {
  const q = check(directions(f)).get('query')
  assert(q.includes(f.shop) && q.includes(cities[f.city]))
  if (f.address) assert(normalize(q).includes(normalize(f.address)))
  assert.equal(q, label(f))
  const p = check(route([locations[f.city][0], f], 'walking'))
  assert.equal(p.get('destination'), q)
  assert(!p.get('destination').includes(f.point.join(',')))
}
for (const p of locations.flat()) {
  assert(check(directions(p)).get('destination').includes(p.name))
  assert(check(mapSearch(p)).get('query').includes(cities[p.city]))
}
const start = locations[0][4]
assert.equal(start.name, 'Vincom Plaza Hà Tĩnh')
const nearby = suggest('Cà phê gần nhất', {}, start, 3, prefs)
assert(nearby.items.length && nearby.items[0].shop !== 'Alo')
assert.ok(nearby.items[0].address)
assert.equal(check(directions(nearby.items[0])).get('query'), label(nearby.items[0]))
assert.equal(
  nearby.items[0].d,
  Math.min(...listings[0].filter((f) => f.id === 11).map((f) => distance(f.point, start.point))),
)
const when = Date.parse('2026-12-26T12:00:00Z')
for (const [days, valid] of [
  [-1, false],
  [0, true],
  [89, true],
  [119, true],
  [120, false],
  [121, false],
]) {
  const date = new Date(when - days * 86400000).toISOString().slice(0, 10)
  assert.equal(recent({ date }, when), valid)
}
assert(!recent({ date: '' }))
const old =
  '<rss><item><title>Quán ăn ngon tại Hà Tĩnh</title><link>https://news.google.com/rss/articles/abc</link><pubDate>Tue, 10 Dec 2024 11:20:00 GMT</pubDate><source url="https://tiktok.com">TikTok</source></item></rss>'
assert.equal(parseFeed(old, 0, 'TikTok', '').length, 0)
for (const r of usable(stories, cities)) {
  assert.equal(new URL(r.url).hostname, 'www.google.com')
  assert(!r.url.includes('news.google.com'))
  if (['Facebook', 'TikTok'].includes(r.site))
    assert.ok(
      new URL(r.url).searchParams.get('q').includes('site:' + r.site.toLowerCase() + '.com'),
    )
  assert.ok(new URL(r.url).searchParams.get('q').includes('after:'))
}
assert.equal(new Set(stories.map((r) => r.city)).size, 36)
let routes = 0
for (const [i, places] of locations.entries()) {
  for (const place of places) {
    for (const budget of [100, 300]) {
      const settings = { ...initialSettings, days: 2, budget, date: '2026-12-31' }
      const days = planTrip(place, 3, prefs, settings)
      if (budget === 300 && place === places[0]) assert.equal(days[0].number, 6, cities[i])
      assert.equal(days[1].date, '2027-01-01')
      for (const day of days) {
        const selected = day.rows.filter((x) => x.stop)
        assert(day.high <= budget)
        assert.equal(new Set(selected.map((x) => x.stop.key)).size, selected.length)
        for (const stop of selected) assert(stop.stop.d <= 3)
        for (const link of dayRoutes(place, day.rows, settings.mode)) {
          const p = check(link.url)
          const stops = [place, ...selected.map((x) => x.stop)].slice(link.start, link.end + 1)
          assert.equal(p.get('origin'), label(stops[0]))
          assert.equal(p.get('destination'), label(stops.at(-1)))
          assert.equal(p.get('waypoints') || '', stops.slice(1, -1).map(label).join('|'))
          assert(stops.length <= 5)
          routes++
        }
      }
    }
  }
  const restricted = planTrip(
    places[0],
    5,
    { ...prefs, checked: true, avoid: ['Tôm'], hidden: [6] },
    { ...initialSettings, date: '2027-01-01' },
  )
  for (const row of restricted[0].rows.filter((x) => x.stop?.shop)) {
    assert(row.stop.corroborated && !row.stop.ingredients.includes('Tôm') && row.stop.id !== 6)
  }
}
console.log(
  'URL and local data checks',
  data.length,
  'shops',
  locations.flat().length,
  'sights',
  routes,
  'route segments',
  usable(stories, cities).length,
  'current references',
)
