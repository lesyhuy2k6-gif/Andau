import assert from 'node:assert/strict'
import { interpret, accepts, findPlace } from './src/assistant.js'
import { listings, locations } from './src/data.js'
import { parseFeed } from './discover.mjs'
const q = interpret('Ăn sáng dưới 50k, không cay')
assert.equal(q.max, 50)
assert.deepEqual(q.avoid, ['Đồ cay'])
assert.equal(q.intent, 'breakfast')
assert.equal(findPlace('bánh bèo gần sân vận động', 0).name, 'Sân vận động Hà Tĩnh')
assert(listings[0].some((f) => accepts(f, q)))
assert(!listings[0].filter((f) => accepts(f, q)).some((f) => f.ingredients.includes('Đồ cay')))
assert.ok(listings[0].filter((f) => accepts(f, interpret('quán có SĐT'))).length >= 1)
assert.equal(listings[0].filter((f) => accepts(f, interpret('ram bánh mướt'))).length, 1)
assert.equal(parseFeed('<rss>not an item</rss>', 0, 'Facebook', '').length, 0)
assert.equal(locations.flat().length, 310)
assert.equal(listings.flat().length, 953)
const server = (await import(process.argv[2] || './worker-build/server/index.js')).default
const call = async (path) => server.fetch(new Request('https://test.invalid/' + path))
const home = await (await call('')).text()
for (const file of [...home.matchAll(/(?:src|href)="\/([^"]+)"/g)])
  assert.equal((await call(file[1])).status, 200)
assert.equal((await call('.openai/hosting.json')).status, 404)
assert.equal((await call('api/discover?city=90')).status, 400)
console.log('Worker assets and filters OK')
if (process.env.LIVE) {
  const [posts, near] = await Promise.all([
    call('api/discover?city=0').then((r) => r.json()),
    call('api/nearby?lat=18.35&lng=105.90').then((r) => r.json()),
  ])
  console.log(
    posts.answered,
    posts.rows.length,
    [...new Set(posts.rows.map((p) => p.site))],
    near.length,
  )
}

const { suggest } = await import('./src/dialogue.js')
const { cities, distance } = await import('./src/data.js')
const prefs = { avoid: [], hidden: [], veg: false }
const homeArea = locations[0][0]
const ask = (q, last = {}, p = prefs) =>
  suggest(q, last.context || {}, last.center || homeArea, last.range || 3, p)
for (const [city, name] of cities.entries()) {
  const food = ask('Ăn gì ở ' + name)
  const coffee = ask('Cà phê chill ở ' + name)
  assert.equal(food.center.city, city, name)
  assert.equal(coffee.center.city, city, name)
  assert.ok(food.items.length && coffee.items.length, name)
  assert.ok(coffee.items.every((f) => f.id === 11 && f.d <= 3))
  assert.ok(food.items.every((f) => f.city === city && f.d <= 3))
  assert.equal((await call('map' + city + '.svg')).status, 200)
  for (const f of listings[city]) {
    assert.ok(locations[city].some((p) => distance(f.point, p.point) < 12))
    if (f.fb) assert.ok(f.fb.startsWith('https://www.facebook.com/'))
    if (f.source) assert.ok(f.source.startsWith('https://www.openstreetmap.org/'))
  }
}
const meal = ask('Ăn trưa gần sân vận động Hà Tĩnh dưới 50k')
assert.equal(meal.center.name, 'Sân vận động Hà Tĩnh')
const restricted = ask('Không ăn tôm', meal)
assert.ok(restricted.items.length >= 2)
assert.ok(restricted.items.every((f) => !f.ingredients.includes('Tôm') && f.max <= 50))
const second = ask('Món thứ 2 có gì?', restricted)
assert.equal(second.items[0].key, restricted.items[1].key)
const coffee = ask('Cà phê gần quán', second)
assert.deepEqual(coffee.center.point, second.items[0].point)
assert.ok(coffee.items.length > 0)
const laptop = ask('Cafe có WiFi ở Đà Lạt')
assert.ok(laptop.items.length)
const more = ask('quán khác', laptop)
assert.ok(more.items.length)
assert.ok(
  more.items.every(
    (f) => f.features.includes('Wi-Fi') && !laptop.items.some((g) => g.key === f.key),
  ),
)
assert.ok(ask('Cafe có wifi', {}, { ...prefs, avoid: ['Sữa'] }).empty)
assert.ok(ask('món ăn dưới 5k').empty)
assert.equal(ask('Ăn gì gần Hồ Gươm?').center.name, 'Hồ Hoàn Kiếm')
assert.ok(ask('Món chay trong 500m').items.every((f) => f.veg && f.d <= 0.5))
assert.ok(ask('ăn trưa không ăn ốc').blocked)
assert.ok(ask('đi đâu ở hội an').spots.length)
assert.equal(ask('Cà phê ở Sài Gòn').center.city, 4)
assert.ok(ask('gần nhất', restricted).items.length === 1)
assert.ok(
  ask('rẻ hơn', restricted).items.every((f) => f.max <= 50 && !f.ingredients.includes('Tôm')),
)
const sendChat = (key, body, origin = 'https://test.invalid') =>
  server.fetch(
    new Request('https://test.invalid/api/chat', {
      method: 'POST',
      headers: { origin, 'content-type': 'application/json' },
      body: JSON.stringify(body),
    }),
    { OPENAI_API_KEY: key },
  )
assert.deepEqual(await (await call('api/chat')).json(), { enabled: false })
assert.equal((await sendChat('', {})).status, 503)
assert.equal((await sendChat('test', {}, 'https://elsewhere.invalid')).status, 403)
assert.equal((await sendChat('test', { question: 'xin chào' })).status, 400)
assert.equal((await sendChat('test', { question: 'x'.repeat(20000) })).status, 413)
const real = globalThis.fetch
try {
  globalThis.fetch = async (url, opts) => {
    assert.equal(url, 'https://api.openai.com/v1/responses')
    assert.equal(JSON.parse(opts.body).store, false)
    return Response.json({ output: [{ content: [{ type: 'output_text', text: 'Chào bạn!' }] }] })
  }
  assert.deepEqual(await (await sendChat('test', { question: 'Chào', cards: [] })).json(), {
    reply: 'Chào bạn!',
  })
  globalThis.fetch = async () => new Response('error', { status: 429 })
  assert.equal((await sendChat('test', { question: 'Chào', cards: [] })).status, 502)
} finally {
  globalThis.fetch = real
}
console.log('36 regions, multi-turn dialogue, cafe itinerary, exclusions and mock OpenAI API OK')

// Production Places route, without sending any real requests or secrets.
const api = '/api/places?shop=' + listings[0][0].key
const placesRequest = (url, origin = 'https://test.invalid') =>
  server.fetch(
    new Request('https://test.invalid' + url, {
      method: 'POST',
      headers: { origin, 'x-andau': 'check' },
    }),
    { GOOGLE_PLACES_API_KEY: 'test' },
  )
assert.deepEqual(await (await call('api/places')).json(), { enabled: false })
assert.equal((await placesRequest(api, 'https://elsewhere.invalid')).status, 403)
assert.equal((await placesRequest('/api/places?shop=0-7')).status, 404)
try {
  const f = listings[0][0]
  globalThis.fetch = async (url, opts) => {
    assert.equal(url, 'https://places.googleapis.com/v1/places:searchText')
    assert.ok(JSON.parse(opts.body).textQuery.includes(f.address))
    return Response.json({
      places: [
        {
          id: 'test',
          displayName: { text: f.shop },
          location: { latitude: f.point[0], longitude: f.point[1] },
          formattedAddress: f.address + ', Hà Tĩnh',
          businessStatus: 'CLOSED_PERMANENTLY',
        },
      ],
    })
  }
  assert.deepEqual((await (await placesRequest(api)).json()).place, {
    closed: true,
    temporary: false,
  })
} finally {
  globalThis.fetch = real
}
console.log('Places route on Worker, removed key, wrong origin, closed branch OK')
