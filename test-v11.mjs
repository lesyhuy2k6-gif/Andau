import assert from 'node:assert/strict'
import { listings, locations } from './src/data.js'
import { rankTaste, nearPool, similarity, buildProfile, byKey } from './src/taste.js'
import { meetingOptions, meetingPoints, pollResult } from './src/meeting.js'
import { recentKeys, notebookData, readNotebook, mergeNotebook } from './src/notebook.js'
import { parseMenu, orderTotal, suggestOrder, splitAmount, flags } from './src/menu.js'
import { openNow } from './src/facts.js'
import { matchesTaste } from './src/along.js'
import { chatRequest } from './chat-server.mjs'
import worker from './worker-build/server/index.js'

const prefs = { avoid: [], hidden: [], issues: {} },
  now = Date.parse('2026-12-26T04:00:00Z')
let examined = 0
for (const region of locations) {
  const points = meetingPoints(region[0])
  assert(points.length >= 2)
  const members = points
    .slice(0, 4)
    .map((origin, i) => ({ origin, mode: ['walking', 'two-wheeler', 'driving', 'walking'][i] }))
  const fair = meetingOptions(members, prefs, { now, kind: 'all' })
  assert(fair.length)
  assert.equal(fair[0].max, Math.min(...fair.map((x) => x.max)))
  const fast = meetingOptions(members, prefs, { now, kind: 'all', sort: 'sum' })
  const cheap = meetingOptions(members, prefs, { now, kind: 'all', sort: 'cheap' })
  assert.equal(fast[0].total, Math.min(...fair.map((x) => x.total)))
  assert.equal(cheap[0].food.max, Math.min(...fair.map((x) => x.food.max)))
  assert.deepEqual(
    meetingOptions(members, prefs, { now, kind: 'all', minutes: 20, budget: 70 }),
    fair.filter((o) => o.max <= 20 && o.food.max <= 70),
  )
  assert.deepEqual(
    meetingOptions(members, prefs, { now, kind: 'all', known: true }),
    fair.filter((o) => o.open === true),
  )
  const blocked = { ...prefs, avoid: ['Tôm'], issues: { [fair[0].food.key]: 'Ẩn' } }
  const filtered = meetingOptions(members, blocked, { now, kind: 'all' })
  assert(filtered.every((o) => matchesTaste(o.food, blocked)))
  for (const { legs, food, max, total } of fair) {
    assert.equal(max, Math.max(...legs.map((l) => l.time)))
    assert.equal(
      total,
      legs.reduce((s, l) => s + l.time, 0),
    )
    assert.notEqual(openNow(food, now), false)
    examined++
  }
  const pool = nearPool(region[0], 10, prefs)
  if (!pool.length) continue
  const bad = pool[0]
  const notes = { [bad.key]: { stars: 1, text: 'private' } }
  const ranked = rankTaste(pool, { notes, prefs, now, fresh: false })
  assert(!ranked.some((f) => f.key === bad.key))
  assert.equal(similarity(bad, bad), 1)
  for (const item of ranked) {
    assert(similarity(item, bad) >= 0 && similarity(item, bad) <= 1)
    assert(Math.abs(similarity(item, bad) - similarity(bad, item)) < 1e-12)
    assert(!item.why.includes('private'))
  }
  assert(!rankTaste(pool, { seed: bad, prefs, now }).some((f) => f.key === bad.key))
}
const [a, b] = listings[0]
const votes = pollResult([a, b], [a.key, b.key, a.key, 'unknown'])
assert.equal(votes.cast, 3)
assert.deepEqual(votes.leaders, [a])
assert.equal(pollResult([a, b], [a.key, b.key]).leaders.length, 2)
assert.equal(buildProfile({ saved: [a.key], notes: { [a.key]: { stars: 3, text: '' } } }).length, 0)
let recent = []
for (const f of listings[0]) recent = recentKeys(recent, f.key)
assert.equal(recent.length, 20)
recent = recentKeys(recent, recent[10])
assert.equal(new Set(recent).size, 20)
const base = {
  saved: [a.key],
  visits: [a.key],
  stamps: [0],
  notes: { [a.key]: { stars: 4, text: 'Giữ lại' } },
}
const added = {
  saved: [b.key],
  visits: [],
  notes: { [a.key]: { stars: 1, text: 'Khác' } },
  stamps: [2],
  recent: [b.key],
  gps: [1, 2],
}
const file = notebookData(added)
assert(!file.gps && !file.recent)
const imported = readNotebook(JSON.stringify(file))
const merged = mergeNotebook(base, imported)
assert.equal(merged.notes[a.key].stars, 4)
assert.equal(merged.saved.length, 2)
assert.deepEqual(merged.stamps, [0, 2])
for (const value of [
  {},
  null,
  { ...file, stamps: [-1] },
  { ...file, notes: { x: { stars: 6, text: 'bad' } } },
  { ...file, visits: [null] },
]) {
  assert.throws(() => readNotebook(JSON.stringify(value)))
}
assert.equal(readNotebook(JSON.stringify({ ...file, saved: ['old-entry'] })).missing, 1)
assert.equal(byKey.size, 953)
const menu = parseMenu(
  'Bún bò 35.000đ\nBánh mì: 20k\nBánh mì: 20k\nGiá mới 20-30k\nTrà đá 5.000 VNĐ\nCà phê 15k\nSữa 18.5k\nTrà tắc 12 000đ\nPhở 40',
  { avoid: ['Sữa', 'Cá'] },
)
assert.deepEqual(
  menu.rows.map((r) => r.amount),
  [35000, 20000, 5000, 15000, 18500, 12000],
)
assert.equal(menu.skipped.length, 3)
assert.deepEqual(flags('Cà phê sữa', ['Cá', 'Sữa']), ['Sữa'])
assert.deepEqual(flags('Bún tôm', ['Tôm', 'Hải sản']), ['Tôm', 'Hải sản'])
for (let people = 1; people <= 50; people++) {
  for (const includeDrink of [true, false])
    for (const variety of [true, false]) {
      const minimum = people * (includeDrink ? 25000 : 20000)
      for (const budget of [minimum - 1, minimum, minimum + 123456]) {
        const output = suggestOrder(menu.rows, { people, budget, includeDrink, variety })
        if (budget < minimum) {
          assert.equal(output.minimum, minimum)
          continue
        }
        assert(orderTotal(output.rows) <= budget)
        if (!variety) assert.equal(orderTotal(output.rows), minimum)
        assert(output.rows.every((x) => x.count >= 0 && (!x.flags.length || !x.count)))
        for (const type of ['dish', 'drink'])
          assert.equal(
            output.rows.filter((x) => x.type === type).reduce((s, r) => s + r.count, 0),
            type === 'dish' || includeDrink ? people : 0,
          )
      }
    }
}
assert.equal(splitAmount(100000, 3), '2 người × 33.333đ · 1 người × 33.334đ')
assert(suggestOrder(menu.rows, { people: 2, budget: 90000, includeDrink: false, veg: true }).error)
console.log(
  'Personalization, backup, group fairness (' +
    examined +
    ' options), voting & 600 menu budgets OK',
)

const origin = 'https://andau.test'
const jpeg = new Uint8Array([255, 216, 255, 0, 0, 255, 217])
const make = (body = jpeg, site = origin) =>
  new Request(origin + '/api/chat', {
    method: 'POST',
    headers: { origin: site, 'content-type': 'image/jpeg', 'x-andau': 'read-menu' },
    body,
  })
const real = globalThis.fetch
try {
  let calls = 0
  globalThis.fetch = async (url, opts) => {
    calls++
    assert.equal(url, 'https://api.openai.com/v1/responses')
    const sent = JSON.parse(opts.body)
    assert.equal(sent.store, false)
    assert.equal(
      sent.input[0].content[0].image_url,
      'data:image/jpeg;base64,' + Buffer.from(jpeg).toString('base64'),
    )
    return Response.json({
      output: [
        {
          content: [
            {
              type: 'output_text',
              text: JSON.stringify({
                lines: ['Phở 35000đ', 'Tổng 25', 'https://example.test 90000đ', {}, 'x\ny 10000đ'],
              }),
            },
          ],
        },
      ],
    })
  }
  for (const api of [
    (r, k) => chatRequest(r, k),
    (r, k) => worker.fetch(r, { OPENAI_API_KEY: k }),
  ]) {
    assert.equal((await api(make(), '')).status, 503)
    assert.equal((await api(make(jpeg, 'https://other.test'), 'mock')).status, 403)
    assert.equal((await api(make(new Uint8Array(1500001)), 'mock')).status, 413)
    assert.equal((await api(make('not an image'), 'mock')).status, 400)
    assert.deepEqual(await (await api(make(), 'mock')).json(), { lines: ['Phở 35000đ'] })
  }
  assert.equal(calls, 2)
  globalThis.fetch = async () => new Response(null, { status: 429 })
  assert.equal((await chatRequest(make(), 'mock')).status, 502)
} finally {
  globalThis.fetch = real
}
console.log('Optional photo endpoint and Worker with mocked model OK')
