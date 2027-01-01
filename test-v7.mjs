import assert from 'node:assert/strict'
import { locations, listings, distance } from './src/data.js'
import { contact } from './src/assistant.js'
import { suggest } from './src/dialogue.js'
import { matchesQuick, pickOptions, schedule, parseHours, parking } from './src/facts.js'
import { directions } from './src/maps.js'
import { initialSettings, planTrip, duration } from './src/travel.js'
import { placeFacts, matchPlace } from './places.mjs'

const when = Date.parse('2026-09-15T00:30:00+07:00')
assert.equal(schedule({ hours: 'Mo 17:00-01:00' }, when).open, true)
assert.equal(schedule({ hours: 'Tu 17:00-01:00' }, when).open, false)
assert.equal(schedule({ hours: 'Mo-Su 07:00-10:00,14:00-16:30' }, when, 600).open, false)
assert.equal(schedule({ hours: '24/7' }, when, 1080).open, true)
assert.equal(schedule({ hours: 'By appointment' }, when), null)
assert.equal(parseHours('08:00-34:00'), null)
const all = listings.flat()
assert.equal(all.filter((f) => contact(f).phone).length, 865)
assert.equal(all.filter((f) => parseHours(f.hours)).length, 102)
assert.ok(!all.some((f) => f.conflict && contact(f).phone))
const origin = locations[0][0]
const prefs = { avoid: [], hidden: [], veg: false }
const pool = listings[0]
  .map((f) => ({ ...f, d: distance(origin.point, f.point) }))
  .filter((x) => x.d <= 3)
assert.ok(!matchesQuick({ max: 50 }, [1]))
assert.ok(!matchesQuick({}, [0]))
assert.ok(matchesQuick({ d: 1, hours: '24/7', max: 30 }, [0, 1, 2, 4]))
let combos = 0
for (let mood = 0; mood < 4; mood++)
  for (let company = 0; company < 4; company++)
    for (const budget of [30, 50, 100, 200, 0]) {
      const ordered = pickOptions(pool, { mood, company, budget }, [], [], when, () => 0)
      assert.equal(new Set(ordered.map((x) => x.key)).size, ordered.length)
      for (const f of ordered) {
        assert.ok(!budget || f.max <= budget)
        assert.ok(mood !== 0 || ![3, 10, 11, 15].includes(f.id))
        assert.ok(mood !== 1 || [3, 9, 10, 15].includes(f.id))
        assert.ok(mood !== 2 || [11, 15].includes(f.id))
        assert.ok(schedule(f, when)?.open !== false)
      }
      if (mood === 1 || mood === 3 || budget !== 30) assert.ok(ordered.length)
      combos++
    }
const a = suggest(
  'Có 100k, đi 2 người, muốn ăn tối gần Vincom Hà Tĩnh, không ăn cay, có chỗ để xe.',
  {},
  origin,
  3,
  prefs,
)
assert.equal(a.center.name, 'Vincom Plaza Hà Tĩnh')
assert.equal(a.context.people, 2)
assert.equal(a.context.park, true)
assert.equal(a.items.length, 0)
const b = suggest('Không cần chỗ để xe', a.context, a.center, 3, prefs)
assert.equal(b.items.length, 2)
assert.ok(b.items.every((x) => !x.address.includes('138 Nguyễn Du')))
assert.ok(
  b.items.every(
    (f) =>
      f.why &&
      f.party === 2 &&
      f.max * f.party <= 100 &&
      !f.ingredients.includes('Đồ cay') &&
      f.estimate > 0,
  ),
)
const toMin = (t) => +t.slice(0, 2) * 60 + Number(t.slice(3))
for (const mode of ['two-wheeler', 'walking', 'driving'])
  for (const [start, end] of [
    ['08:00', '16:00'],
    ['10:15', '11:30'],
    ['15:00', '21:00'],
    ['18:45', '21:15'],
  ]) {
    const days = planTrip(origin, 3, prefs, {
      ...initialSettings,
      days: 2,
      date: '2026-09-15',
      window: { start, end },
      mode,
      budget: 150,
    })
    for (const day of days) {
      let ready = toMin(start)
      assert.ok(day.number > 0)
      for (const r of day.rows.filter((r) => r.stop)) {
        assert.ok(toMin(r.at) >= ready + r.minutes)
        ready = toMin(r.at) + duration(r)
        assert.ok(ready <= toMin(end))
      }
      assert.ok(day.high <= 150)
    }
  }
const f = { ...pool[0], address: '10 Đường Hoa', shop: 'Quán thử nghiệm' }
const candidate = {
  id: 'mock',
  businessStatus: 'OPERATIONAL',
  displayName: { text: f.shop },
  location: { latitude: f.point[0], longitude: f.point[1] },
  formattedAddress: f.address + ', Hà Tĩnh',
  parkingOptions: { freeParkingLot: true },
  photos: [{ name: 'places/mock/photos/one' }],
}
assert.equal(matchPlace(f, [candidate]), candidate)
assert.equal(matchPlace(f, [candidate, candidate]), null)
assert.equal(matchPlace(f, [{ ...candidate, formattedAddress: '110 Đường Hoa' }]), null)
assert.equal(matchPlace(f, [{ ...candidate, location: { latitude: 20, longitude: 105 } }]), null)
assert.equal(matchPlace(f, [{ ...candidate, businessStatus: 'CLOSED_TEMPORARILY' }]), null)
const google = await placeFacts('test', f, async (u) =>
  Response.json(
    u.includes('searchText') ? { places: [candidate] } : { photoUri: 'https://example.org/photo' },
  ),
)
assert.equal(google.photo, 'https://example.org/photo')
const enriched = { ...f, google: { ...google, expires: Date.now() + 60000 } }
assert.ok(parking(enriched))
assert.equal(new URL(directions(enriched)).searchParams.get('destination_place_id'), 'mock')
assert.equal(parking(f), false)
console.log(
  combos,
  'combinations, group budget, hours, availability, contact checks, simulated Places results OK',
)
