import { normalize } from './data.js'
import { recent } from './recent.js'
const weekday = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa']
const cache = new Map()
const mins = (time) => Number(time.split(':')[0]) * 60 + Number(time.split(':')[1])
const fmt = (t) =>
  String(Math.floor(t / 60) % 24).padStart(2, '0') + ':' + String(t % 60).padStart(2, '0')
export function parseHours(spec) {
  if (!spec) return null
  if (cache.has(spec)) return cache.get(spec)
  const weekly = Array.from({ length: 7 }, () => [])
  const range = '(?:[01]?\\d|2[0-3]):[0-5]\\d'
  const regex = new RegExp('^(' + range + ')-(' + range + '|24:00)$')
  for (const part of (spec === '24/7' ? '00:00-24:00' : spec).split(';')) {
    const m = part.trim().match(/^(?:(Su|Mo|Tu|We|Th|Fr|Sa)(?:-(Su|Mo|Tu|We|Th|Fr|Sa))?\s+)?(.+)$/)
    if (!m) return null
    const first = m[1] ? weekday.indexOf(m[1]) : 0
    const n = m[2] ? ((weekday.indexOf(m[2]) - first + 7) % 7) + 1 : m[1] ? 1 : 7
    for (const seg of m[3].split(',')) {
      const pair = seg.trim().match(regex)
      if (!pair) return null
      const a = mins(pair[1]),
        b = mins(pair[2])
      if (a === b) return null
      for (let i = 0; i < n; i++) weekly[(first + i) % 7].push([a, b < a ? b + 1440 : b])
    }
  }
  cache.set(spec, weekly)
  return weekly
}
export const vietNow = (now = Date.now()) => new Date(now + 7 * 3600000)
export function schedule(f, now = Date.now(), time) {
  const w = parseHours(f.hours)
  if (!w) return null
  const d = vietNow(now),
    day = d.getUTCDay()
  const minute = time ?? d.getUTCHours() * 60 + d.getUTCMinutes()
  const spans = [...w[(day + 6) % 7].map(([a, b]) => [a - 1440, b - 1440]), ...w[day]]
  const pair = spans.find(([a, b]) => a <= minute && minute < b)
  const text = w[day].map(([a, b]) => fmt(a) + '–' + fmt(b)).join(', ')
  return {
    open: !!pair,
    today: text || 'Nghỉ hôm nay',
    label:
      f.hours === '24/7'
        ? 'Theo lịch · 24 giờ'
        : pair
          ? 'Theo lịch · Đóng ' + fmt(pair[1])
          : 'Ngoài giờ mở cửa',
  }
}
export function live(f, now = Date.now()) {
  return f.google && f.google.expires > now ? f.google : null
}
export const checked = (f) => !!(f.corroborated || live(f))
export const parking = (f) => !!live(f)?.parking
export const openNow = (f, now) => live(f, now)?.open ?? schedule(f, now)?.open
export const travelMinutes = (d, mode = 'two-wheeler') =>
  Math.max(1, Math.ceil((d * 60) / ({ walking: 4, driving: 25, 'two-wheeler': 22 }[mode] || 22)))
export const quickNames = ['Đang mở cửa', 'Dưới 50k', 'Gần tôi', 'Ăn sáng', 'Ăn đêm', 'Hẹn hò']
export function matchesQuick(f, ids, now = Date.now()) {
  return ids.every(
    (i) =>
      [
        openNow(f, now) === true,
        f.max < 50,
        f.d <= 1,
        [1, 2, 3, 4, 6, 7, 8, 9, 13, 14, 16, 17].includes(f.id) &&
          schedule(f, now, 480)?.open !== false,
        !!schedule(f, now, 22 * 60)?.open,
        f.id === 11 || f.features?.includes('Ngoài trời') || [18, 19].includes(f.id),
      ][i],
  )
}
export const uniqDishes = (items) =>
  Array.from(new Set(items.map((x) => x.id))).map((id) => items.find((f) => f.id === id))
const phrase = (text) => ' ' + normalize(text).replace(/[^a-z0-9]+/g, ' ') + ' '
export function collections(items, stories, saved, visits) {
  const posts = stories.filter((r) => recent(r)).map((r) => phrase(r.title))
  const counts = new Map()
  for (const f of items) {
    const term = phrase(f.name.replace(/ (Hà Tĩnh|Huế)$/i, ''))
    const aliases = f.id === 1 ? [' banh muot '] : f.id === 11 ? [' ca phe ', ' cafe '] : [term]
    counts.set(f.key, posts.filter((t) => aliases.some((a) => t.includes(a))).length)
  }
  const sorted = [...items].sort(
    (a, b) =>
      counts.get(b.key) - counts.get(a.key) || Number(checked(b)) - Number(checked(a)) || a.d - b.d,
  )
  const hot = uniqDishes(sorted.filter((f) => counts.get(f.key))).slice(0, 4)
  const regional = uniqDishes(items.filter((x) => x.special)).slice(0, 4)
  const used = new Set([...hot, ...regional].map((f) => f.key))
  const gems = uniqDishes(
    sorted.filter(
      (f) =>
        !used.has(f.key) &&
        !visits.includes(f.key) &&
        !saved.includes(f.key) &&
        !counts.get(f.key) &&
        f.address,
    ),
  ).slice(0, 4)
  const taste = items.filter((f) => saved.includes(f.key) || visits.includes(f.key))
  const affinity = (f) =>
    taste.reduce(
      (n, s) => n + (f.id === s.id ? 3 : f.cats.some((c) => s.cats.includes(c)) ? 1 : 0),
      0,
    )
  const personal = uniqDishes(
    items
      .filter((x) => !visits.includes(x.key))
      .sort((a, b) => affinity(b) - affinity(a) || a.d - b.d),
  ).slice(0, 4)
  return { hot, regional, gems, personal, counts }
}
export function pickOptions(
  pool,
  { mood, company, budget },
  saved,
  visits,
  now = Date.now(),
  random = Math.random,
) {
  const score = (f) => {
    const drink = [11, 15].includes(f.id),
      meal = ![10, 11, 15].includes(f.id)
    let points =
      Number(checked(f)) * 2 +
      Number(!!f.address) +
      Number(openNow(f, now) === true) * 3 +
      Number(saved.includes(f.key)) * 1.5 -
      Number(visits.includes(f.key)) * 1.5 -
      Math.min(3, f.d / 2)
    if (company === 0)
      points += (f.max <= 50 ? 2 : 0) + ([9, 4, 14, 13, 8].includes(f.id) ? 1.4 : 0)
    if (company === 1)
      points +=
        (drink || [10, 18].includes(f.id) ? 4 : 0) +
        (f.features?.includes('Ngoài trời') ? 3 : 0) +
        (f.special ? 1.5 : 0)
    if (company === 2) points += [1, 3, 5, 9, 10, 15, 18, 19].includes(f.id) ? 4 : 0
    if (company === 3)
      points +=
        (meal && !f.ingredients.includes('Đồ cay') ? 4 : 0) +
        (f.id === 10 || f.id === 15 ? 1.4 : 0) +
        Number(parking(f)) * 3
    return points + random() * (mood === 3 ? 15 : 2)
  }
  const valid = pool.filter(
    (f) =>
      openNow(f, now) !== false &&
      (!budget || f.max <= budget) &&
      (mood === 3 ||
        (mood === 0 && ![3, 10, 11, 15].includes(f.id)) ||
        (mood === 1 && [3, 9, 10, 15].includes(f.id)) ||
        (mood === 2 && [11, 15].includes(f.id))),
  )
  const ordered = valid
    .map((f) => [f, score(f)])
    .sort((a, b) => b[1] - a[1])
    .map(([f]) => f)
  const distinct = uniqDishes(ordered)
  return [...distinct, ...ordered.filter((f) => !distinct.includes(f))]
}
