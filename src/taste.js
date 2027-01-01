import { listings, normalize, distance, km } from './data.js'
import { matchesTaste } from './along.js'
import { openNow } from './facts.js'

const catalog = listings.flat()
export const byKey = new Map(catalog.map((f) => [f.key, f]))
export const drink = (f) => [11, 15].includes(f.id)
export const lowRating = (notes, key) => (notes[key]?.stars || 3) < 3
const tokens = (f) => [
  'dish:' + normalize(f.name),
  'family:' + f.id,
  ...f.cats.map((x) => 'cat:' + x),
  ...f.ingredients.map((x) => 'food:' + x),
  ...(f.features || []).map((x) => 'extra:' + x),
  'price:' + Math.floor(f.max / 25),
  ...(f.special ? ['local'] : []),
  ...(f.veg ? ['veg'] : []),
]
// TF-IDF reduces the influence of very common features. Coordinates, addresses,
// notes and personal identifiers are deliberately absent from the vectors.
const counts = new Map()
for (const f of catalog)
  for (const word of new Set(tokens(f))) counts.set(word, (counts.get(word) || 0) + 1)
const weights = new Map(
  [...counts].map(([word, n]) => [word, 1 + Math.log((catalog.length + 1) / (1 + n))]),
)
function vector(f) {
  const values = new Map()
  for (const word of tokens(f)) {
    const w = weights.get(word) || 1
    values.set(word, w * (word.startsWith('food:') ? 0.55 : word.startsWith('extra:') ? 1.5 : 1))
  }
  const norm = Math.hypot(...values.values())
  for (const [key, v] of values) values.set(key, v / norm)
  return values
}
const vectors = new Map(catalog.map((f) => [f.key, vector(f)]))
export function similarity(a, b) {
  if (drink(a) !== drink(b)) return 0
  if (a.key === b.key) return 1
  const v = vectors.get(b.key) || vector(b)
  let dot = 0
  for (const [key, value] of vectors.get(a.key) || vector(a)) dot += value * (v.get(key) || 0)
  return Math.min(1, dot)
}

export function buildProfile({ saved = [], visits = [], notes = {}, prefs } = {}) {
  const samples = []
  const hearts = new Set(saved)
  for (const key of new Set([...saved, ...visits, ...Object.keys(notes)])) {
    const f = byKey.get(key)
    if (!f || (prefs && !matchesTaste(f, prefs))) continue
    const stars = notes[key]?.stars
    const weight = stars
      ? [-1, -0.6, 0, 0.85, 1][stars - 1]
      : hearts.has(key)
        ? 0.78
        : visits.includes(key)
          ? 0.25
          : 0
    if (weight) samples.push({ f, weight })
  }
  return samples
}

export function affinity(f, samples) {
  const neighbors = samples.map(({ f: h, weight }) => ({ h, value: similarity(f, h) * weight }))
  const positive = neighbors
    .filter((x) => x.value > 0)
    .sort((a, b) => b.value - a.value)
    .slice(0, 3)
  const penalty = Math.min(0, ...neighbors.map((x) => x.value))
  const score = positive.reduce((sum, x, i) => sum + x.value * [1, 0.2, 0.1][i], 0) + penalty
  const match = positive[0]?.value >= 0.23 ? positive[0].h : null
  return { score, match }
}

function explain(f, match) {
  if (!match) return f.special ? 'Món đặc sản trong khu vực' : 'Cách mốc đã chọn ' + km(f.d)
  const shared = f.features?.filter((x) => match.features?.includes(x))
  const reason = shared?.length
    ? 'Cùng có ' + shared.join(', ')
    : f.name === match.name
      ? 'Cùng món ' + f.name
      : f.id === match.id
        ? 'Cùng nhóm món'
        : f.cats.some((c) => match.cats.includes(c))
          ? 'Cùng loại bữa'
          : 'Khẩu vị tương tự'
  return reason + ' · ' + match.shop
}

export function rankTaste(
  pool,
  {
    saved = [],
    visits = [],
    notes = {},
    prefs,
    seed,
    kind = 'all',
    budget = 0,
    fresh = true,
    now = Date.now(),
  } = {},
) {
  const history = seed ? [{ f: seed, weight: 1 }] : buildProfile({ saved, visits, notes, prefs })
  const seen = new Set([...visits, ...Object.keys(notes).filter((k) => notes[k].stars)])
  const ordered = pool
    .filter(
      (f) =>
        f.key !== seed?.key &&
        (!prefs || matchesTaste(f, prefs)) &&
        !lowRating(notes, f.key) &&
        (!fresh || !seen.has(f.key)) &&
        (!seed || drink(f) === drink(seed)) &&
        (!budget || f.max <= budget) &&
        openNow(f, now) !== false &&
        (kind === 'all' || (kind === 'food' ? !drink(f) : drink(f))),
    )
    .map((f) => {
      const { score, match } = affinity(f, history)
      const rank =
        score * 5 +
        (f.corroborated ? 0.12 : 0) +
        (openNow(f, now) === true ? 0.15 : 0) -
        Math.log1p(f.d) * 0.5
      return { ...f, rank, why: explain(f, match) }
    })
    .sort((a, b) => b.rank - a.rank || a.d - b.d || a.max - b.max)
  // Spread closely matching dishes over the list, without discarding alternatives.
  if (seed || kind === 'drink') return ordered
  const times = new Map()
  return ordered
    .map((f) => {
      const count = times.get(f.name) || 0
      times.set(f.name, count + 1)
      return { ...f, rank: f.rank - count * 1.5 }
    })
    .sort((a, b) => b.rank - a.rank)
}

export function nearPool(place, radius, prefs) {
  return listings[place.city]
    .filter((f) => matchesTaste(f, prefs))
    .map((f) => ({ ...f, d: distance(f.point, place.point) }))
    .filter((f) => f.d <= radius)
}
