import { distance } from './data.js'
import { openNow } from './facts.js'
import { buildProfile, affinity, lowRating } from './taste.js'
export function combinations(
  pool,
  {
    saved = [],
    visits = [],
    notes = {},
    prefs,
    fresh = false,
    coffee = true,
    mode = 'taste',
    now = Date.now(),
  } = {},
) {
  const history = buildProfile({ saved, visits, notes, prefs })
  const candidates = pool.filter(
    (f) =>
      !lowRating(notes, f.key) && !(fresh && visits.includes(f.key)) && openNow(f, now) !== false,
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
