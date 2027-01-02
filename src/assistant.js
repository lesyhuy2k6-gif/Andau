import { normalize, restrictions, locations, foods, cities, provinces } from './data.js'
import { usable, searchWeb } from './recent.js'
import contacts from './contacts.json' with { type: 'json' }
import { live } from './facts.js'
export function contact(f) {
  const c = contacts[f.point.join(',')] || {}
  const g = live(f)
  const conflict = f.conflict || (c.phone && f.phone && c.phone !== f.phone)
  return {
    ...c,
    fb: f.fb || c.fb,
    source: f.source || c.source,
    phone: g?.phone || (conflict ? '' : f.phone || c.phone),
    telSource: g?.phone ? 'Google Maps' : f.telSource || 'OpenStreetMap',
  }
}
const words = (s) =>
  normalize(s)
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
const contains = (s, w) => (' ' + s + ' ').includes(' ' + w + ' ')
// Multinomial Naive Bayes over Vietnamese word and phrase counts. Explicit
// ingredient exclusions, budgets and radius always outrank the intent model.
const examples = {
  breakfast: ['ăn sáng bữa sáng điểm tâm', 'ăn sáng món nóng buổi sáng', 'sáng sớm lót dạ bún phở'],
  snack: ['ăn vặt ăn chơi nhâm nhi', 'ăn nhẹ buổi xế quà chiều', 'ăn vặt món ăn nhẹ xế chiều'],
  sweet: ['tráng miệng đồ ngọt món ngọt', 'chè ngọt mát lạnh thích đồ ngọt'],
  drinks: [
    'đồ uống nước uống giải khát',
    'đi uống cafe cà phê trà sữa',
    'khát nước uống gì nghỉ chân',
  ],
  local: [
    'đặc sản địa phương món ngon bản địa',
    'đặc sản nổi tiếng nhất định phải thử',
    'đặc trưng vùng miền',
  ],
  meal: ['bữa trưa ăn no ăn tối', 'ăn trưa cơm trưa bữa chính', 'ăn tối bữa tối no bụng gia đình'],
  places: [
    'đi đâu chơi điểm đến nổi tiếng',
    'địa điểm du lịch tham quan chụp ảnh',
    'đi dạo ngắm cảnh check in sống ảo',
    'bảo tàng di tích công viên',
  ],
}
const tokens = (s) => {
  const w = words(s).split(' ')
  return w.concat(w.slice(1).map((v, i) => w[i] + ' ' + v))
}
const vocab = new Set()
const model = Object.entries(examples).map(([k, docs]) => {
  const bag = docs.flatMap(tokens)
  const n = new Map()
  for (const word of bag) {
    vocab.add(word)
    n.set(word, (n.get(word) || 0) + 1)
  }
  return { k, n, total: bag.length }
})
function classify(s) {
  const evidence = tokens(s).filter((w) => vocab.has(w))
  if (!evidence.length) return ''
  const scored = model
    .map(({ k, n, total }) => [
      k,
      evidence.reduce((sum, w) => sum + Math.log(((n.get(w) || 0) + 1) / (total + vocab.size)), 0),
    ])
    .sort((a, b) => b[1] - a[1])
  // Short folded words (notably cá / cà) are not evidence of a beverage.
  if (
    scored[0][0] === 'drinks' &&
    !/\b(uong|giai khat|khat|ca phe|cafe|tra|sinh to|nuoc ep)\b/.test(s)
  )
    return ''
  return scored[0][1] - scored[1][1] > 0.53 ? scored[0][0] : ''
}
export const intentText = {
  breakfast: 'Bữa sáng',
  meal: 'Bữa chính',
  sweet: 'Món ngọt',
  drinks: 'Đồ uống',
  snack: 'Ăn vặt',
  local: 'Đặc sản',
  places: 'Điểm tham quan',
}
const choices = {
  breakfast: [1, 2, 4, 6, 7, 8, 9, 13, 14, 16, 17],
  meal: [2, 4, 5, 6, 8, 12, 13, 16, 17, 18, 19],
  sweet: [10, 15],
  snack: [3, 9, 10, 15],
  drinks: [11, 15],
}
export function interpret(query) {
  let s = words(query).replace(/(\d+) 000\b/g, '$1k')
  const number = s.match(/\b(\d{1,3})\s*(?:k|ngan|nghin)\b|\b(\d{2,3})000\b/)
  const max = number ? Number(number[1] || number[2]) : 0
  const phone = /\b(sdt|so dien thoai|hotline|goi dien)\b/.test(s)
  const cheap = /\b(gia re|binh dan|tiet kiem)\b/.test(s)
  const veg = contains(s, 'chay') && !contains(s, 'khong chay')
  const ignore = restrictions
    .map((t) => [words(t), t])
    .concat([
      ['bo', 'Thịt bò'],
      ['heo', 'Thịt heo'],
      ['lon', 'Thịt heo'],
      ['ga', 'Thịt gà'],
      ['cay', 'Đồ cay'],
      ['lac', 'Đậu phộng'],
      ['thit lon', 'Thịt heo'],
      ['nuoc mam', 'Mắm'],
      ['ot', 'Đồ cay'],
      ['thit', 'Thịt'],
      ['vit', 'Thịt vịt'],
      ['ca chua', 'Cà chua'],
      ['ca hoi', 'Cá'],
      ['ca loc', 'Cá'],
      ['ca thu', 'Cá'],
      ['dau hu', 'Đậu nành'],
      ['dau phu', 'Đậu nành'],
      ['oc', 'Ốc'],
      ['cua', 'Cua'],
      ['gluten', 'Gluten'],
      ['hau', 'Hàu'],
      ['so', 'Sò'],
      ['ngheu', 'Nghêu'],
      ['ghe', 'Ghẹ'],
      ['hanh tay', 'Hành tây'],
      ['toi', 'Tỏi'],
      ['rau mui', 'Rau mùi'],
      ['bach tuoc', 'Bạch tuộc'],
    ])
  let avoid = []
  const pattern = ignore
    .map(([w]) => w)
    .sort((a, b) => b.length - a.length)
    .join('|')
  s = s.replace(
    new RegExp(
      '\\b(?:khong(?: an| dung| co)?|kieng|di ung(?: voi)?|tranh|bo qua) ((?:' +
        pattern +
        ')(?: (?:va |hay |hoac |lan |voi |cung )?(?:' +
        pattern +
        '))*)\\b',
      'g',
    ),
    (_, phrase) => {
      for (const w of phrase.match(new RegExp('\\b(?:' + pattern + ')\\b', 'g')) || [])
        avoid.push(ignore.find((a) => a[0] === w)[1])
      return ' '
    },
  )
  const intent = phone ? '' : classify(s)
  let key = s
    .replace(
      /\b(duoi|khong qua|toi da|tam|khoang|gia tu|tu)?\s*\d+\s*(k|ngan|nghin|dong|d)?\b/g,
      ' ',
    )
    .replace(
      /\b(toi muon|toi thich|toi can|minh muon|minh thich|cho minh|goi y|tim kiem|tim|quan an|moi nguoi|nhat|quanh day|gan day|gan toi|gan nhat|o dau|an gi|mon ngon|an chay|chay|khong chay|co sdt|sdt|hotline|so dien thoai|goi dien|gia re|binh dan|tiet kiem|dac san|dia phuong|noi tieng|bua sang|an sang|an toi|an trua|do uong|an vat|an nhe|mon ngot|di dau|an|mon|ngon|quan|nao|gi|co|gia|voi|nhe|di|o|facebook|tiktok|youtube)\b/g,
      ' ',
    )
    .replace(/\s+/g, ' ')
    .trim()
  key = key.replace(/^(ha tinh|da nang)$| (ha tinh|da nang)$/, '').trim()
  if (
    intent &&
    !['ca phe', 'tra sua', 'bun', 'pho', 'che', 'cafe', 'coffee', 'mi', 'com'].includes(key) &&
    (!key || tokens(key).every((t) => vocab.has(t)))
  )
    key = ''
  if (/\b(cafe|coffee|ca phe|chill)\b/.test(key)) key = 'ca phe'
  const features = cafeFeatures(s)
  return { remaining: s, max, avoid: [...new Set(avoid)], phone, cheap, veg, intent, key, features }
}
export function cafeFeatures(s) {
  return [
    /\b(wifi|wi fi|lam viec|hoc bai)\b/.test(s) && 'Wi-Fi',
    /\b(ngoai troi|san vuon)\b/.test(s) && 'Ngoài trời',
    /\b(may lanh|dieu hoa)\b/.test(s) && 'Có máy lạnh',
  ].filter(Boolean)
}
export function excludes(ingredients, avoid) {
  return avoid.some((t) =>
    t === 'Thịt' ? ingredients.some((i) => i.startsWith('Thịt ')) : ingredients.includes(t),
  )
}
export function accepts(f, plan) {
  if (
    plan.features?.some((v) => !f.features?.includes(v)) ||
    (plan.max && f.min > plan.max) ||
    (plan.veg && !f.veg) ||
    excludes(f.ingredients, plan.avoid) ||
    (plan.phone && !contact(f).phone)
  )
    return false
  if (['com', 'bun', 'mi', 'pho', 'banh'].includes(plan.key))
    return contains(words(f.name), plan.key)
  if (plan.key) return contains(words(f.name + ' ' + f.shop), plan.key)
  return plan.intent === 'local'
    ? f.special
    : !choices[plan.intent] || choices[plan.intent].includes(f.id)
}
export const cityText = (q) =>
  words(q)
    .replace(/\b(sai gon|tphcm|tp hcm|hcm|ho chi minh)\b/g, 'tp ho chi minh')
    .replace(/\bsapa\b/g, 'sa pa')
    .replace(/\bho guom\b/g, 'ho hoan kiem')
export function cityFor(q, fallback) {
  const text = cityText(q)
    .replace(/\b(bun bo hue|ba hue|che hue|banh muot ba hue)\b/g, '')
    .replace(/\b(chu tich|quang truong|bao tang) (tp )?ho chi minh\b/g, '')
  const idx = cities.reduce(
    (best, c, i) =>
      contains(text, words(c)) && (best < 0 || c.length > cities[best].length) ? i : best,
    -1,
  )
  const area = provinces.findIndex((p) => contains(text, words(p)))
  return idx >= 0 ? idx : area >= 0 ? area : fallback
}
export function findPlace(q, city) {
  const text = words(q).replace(/\bho guom\b/g, 'ho hoan kiem')
  const area = cityFor(q, city)
  const sorted = (arr) => arr.slice().sort((a, b) => b.name.length - a.name.length)
  const places = [
    ...sorted(locations[area]),
    ...sorted(locations.flat().filter((p) => p.city !== area)),
  ]
  const local = places.find((p) => p.city === area && contains(text, words(p.name)))
  if (local) return local
  if (contains(text, 'vincom')) {
    const malls = locations[area].filter((p) => contains(words(p.name), 'vincom'))
    if (malls.length === 1) return malls[0]
  }
  if (
    area === city &&
    /\b(bun bo hue|banh beo ha tinh|chao canh ha tinh)\b/.test(text) &&
    !text.includes(' gan ')
  )
    return undefined
  if (/\b(bao tang|museum|san van dong|stadium)\b/.test(text)) {
    const type = /bao tang|museum/.test(text) ? 'museum' : 'stadium'
    const match =
      places.find((p) => contains(text, words(p.name))) ||
      locations[area].find((p) => p.type === type)
    if (match) return match
  }
  if (area !== city && !places.some((p) => contains(text, words(p.name)))) return locations[area][0]
  return (
    places.find((p) => contains(text, words(p.name))) ||
    locations[area].find((p) => {
      const short = words(p.name).replace(/ (ha tinh|da nang|hue)$/, '')
      return short.length > 4 && contains(text, short)
    })
  )
}
export const popular = [
  [2, 8, 9, 10, 11, 1, 7, 4],
  [5, 0, 4, 8, 9, 1, 6],
  [0, 6, 1, 4, 7, 8, 5],
]
export function getHighlights(city, rows) {
  return (popular[city] || locations[city].map((_, i) => i))
    .map((i) => locations[city][i])
    .map((p) => {
      const key = words(p.name)
        .replace(/^(bien |bai bien |khu luu niem )/, '')
        .replace(/ (ha tinh|da nang|hue)$/, '')
      const posts = rows.filter(
        (r) =>
          contains(words(r.title), key) &&
          Date.now() - Date.parse(r.date) < 90 * 86400000 &&
          Date.parse(r.date) <= Date.now(),
      )
      return { ...p, mentions: posts.length, news: posts[0] }
    })
    .sort((a, b) => b.mentions - a.mentions)
}
export const platforms = ['Facebook', 'TikTok', 'YouTube', 'Báo chí']
export function links(q, days = 120) {
  const term = encodeURIComponent(q)
  return [
    { site: 'Facebook', url: searchWeb(q, 'Facebook', days) },
    { site: 'TikTok', url: searchWeb(q, 'TikTok', days) },
    { site: 'YouTube', url: searchWeb(q, 'YouTube', days) },
    { site: 'Google', url: searchWeb(q, '', days) },
    { site: 'Maps', url: 'https://www.google.com/maps/search/?api=1&query=' + term },
  ]
}
export function rankStories(rows, plan, focus, city) {
  const seen = new Set()
  const wanted = words(plan.key).replace(/ (ha tinh|da nang)$/, '')
  const marker = words(focus.name)
    .replace(/^(bien |bai bien |khu luu niem )/, '')
    .replace(/ (ha tinh|da nang|hue)$/, '')
  return usable(rows, cities)
    .filter((r) => {
      const text = words(r.title + ' ' + (r.address || ''))
      if (
        r.city !== city ||
        seen.has(r.url) ||
        seen.has(text.slice(0, 40)) ||
        (plan.phone && !r.phone)
      )
        return false
      if (plan.veg && !contains(text, 'chay')) return false
      if (plan.avoid.some((ingredient) => contains(text, words(ingredient)))) return false
      if (wanted && !contains(text, wanted) && !wanted.startsWith('ram banh muot')) return false
      if (wanted.startsWith('ram banh muot') && !contains(text, 'banh muot')) return false
      seen.add(r.url)
      seen.add(text.slice(0, 40))
      return true
    })
    .map((r) => ({ ...r, match: contains(words(r.title + ' ' + r.address), marker) }))
    .sort((a, b) => Number(b.match) - Number(a.match) || b.date.localeCompare(a.date))
}
