import { listings, distance, normalize, km } from './data.js'

export const matchesTaste = (f, prefs) =>
  !prefs.issues?.[f.key] &&
  (!prefs.checked || f.corroborated) &&
  (!prefs.veg || f.veg) &&
  !prefs.hidden.includes(f.id) &&
  !f.ingredients.some((t) => prefs.avoid.includes(t))

export function via(start, stop, end) {
  const first = distance(start.point, stop.point)
  const last = end ? distance(stop.point, end.point) : 0
  const total = first + last
  const extra = Math.max(0, total - (end ? distance(start.point, end.point) : 0))
  return { first, last, total, extra }
}
export const extraLabel = (extra) => (extra < 0.01 ? 'Dưới 10 m' : km(extra))
export function along(start, end, prefs, { extra, budget, kind, term, sort }, saved) {
  if (distance(start.point, end.point) < 0.035) return []
  const text = normalize(term)
  const shops =
    start.city === end.city
      ? listings[start.city]
      : [...listings[start.city], ...listings[end.city]]
  return shops
    .filter(
      (s) =>
        s.key !== start.key &&
        s.key !== end.key &&
        matchesTaste(s, prefs) &&
        (!budget || s.max <= budget) &&
        (kind === 'all' ||
          (kind === 'food' && ![11, 15].includes(s.id)) ||
          (kind === 'coffee' && s.id === 11) ||
          (kind === 'drink' && [11, 15].includes(s.id)) ||
          (kind === 'saved' && saved.includes(s.key)) ||
          (kind === 'special' && s.special)) &&
        (!text || normalize([s.shop, s.name, s.address].join(' ')).includes(text)),
    )
    .map((s) => {
      const path = via(start, s, end)
      return { ...s, ...path, d: path.first }
    })
    .filter((s) => s.extra <= extra)
    .sort(
      (a, b) =>
        (sort === 'price' ? a.max - b.max : sort === 'near' ? a.first - b.first : 0) ||
        a.extra - b.extra ||
        Number(!!b.corroborated) - Number(!!a.corroborated) ||
        a.first - b.first,
    )
}
