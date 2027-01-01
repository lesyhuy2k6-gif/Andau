import { distance, listings } from './data.js'
import { openNow } from './facts.js'
const index = new Map(listings.flat().map((f) => [f.key, f]))
// Cosine similarity over categorical meal and venue features.
function features(f) {
  return new Set([
    'dish:' + f.name,
    ...f.cats.map((x) => 'cat:' + x),
    ...f.ingredients.map((x) => 'food:' + x),
    ...(f.features || []).map((x) => 'extra:' + x),
    'price:' + Math.floor(f.max / 25),
  ])
}
function affinity(f, history) {
  const a = features(f)
  const nearest = history
    .filter((h) => (h.id === 11) === (f.id === 11))
    .map((h) => {
      const b = features(h)
      return {
        h,
        sim:
          h.key === f.key
            ? 1
            : [...a].filter((x) => b.has(x)).length /
              Math.sqrt(a.size * b.size),
      }
    })
    .sort((a, b) => b.sim - a.sim)
    .slice(0, 3)
  return {
    score: nearest.reduce((s, n) => s + n.sim, 0) / (nearest.length || 1),
    match: nearest[0]?.sim >= 0.55 ? nearest[0].h : null,
  }
}
export function combinations(
  pool,
  {
    saved = [],
    visits = [],
    fresh = false,
    coffee = true,
    mode = 'taste',
    now = Date.now(),
  } = {},
) {
  const history = saved.map((k) => index.get(k)).filter(Boolean)
  const candidates = pool.filter(
    (f) => !(fresh && visits.includes(f.key)) && openNow(f, now) !== false,
  )
  const rank = new Map(candidates.map((f) => [f.key, affinity(f, history)]))
  const drinks = coffee ? candidates.filter((f) => f.id === 11) : [null]
  const plans = []
  for (const meal of candidates.filter((f) => ![10, 11, 15].includes(f.id))) {
    for (const drink of drinks) {
      if (drink && meal.shop === drink.shop) continue
      const stops = drink ? [meal, drink] : [meal]
      const path = meal.d + (drink ? distance(meal.point, drink.point) : 0)
      const sum = (k) => stops.reduce((s, f) => s + f[k], 0)
      const max = sum('max')
      const taste = stops.reduce((s, f) => s + rank.get(f.key).score, 0)
      const score = path + max / 100 - 2 * taste
      plans.push({
        stops,
        path,
        max,
        min: sum('min'),
        score,
        match: rank.get(meal.key).match,
      })
    }
  }
  const field = { taste: 'score', near: 'path', cheap: 'max' }[mode]
  return plans.sort((a, b) => a[field] - b[field] || a.score - b.score)
}
