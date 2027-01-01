import { distance, listings, locations } from './data.js'
import { openNow, travelMinutes } from './facts.js'
import { matchesTaste } from './along.js'
import { drink } from './taste.js'

// Public destinations only, plus the current origin for this session.
export function meetingPoints(place) {
  return [place, ...locations[place.city].filter((p) => distance(p.point, place.point) > 0.035)]
}

export function meetingOptions(
  members,
  prefs,
  { kind = 'food', budget = 0, minutes = 0, sort = 'fair', now = Date.now(), known = false } = {},
) {
  if (members.length < 2 || members.length > 4) return []
  const city = members[0].origin.city
  const choices = []
  for (const f of listings[city]) {
    if (!matchesTaste(f, prefs) || (budget && f.max > budget)) continue
    if (kind === 'food' && (drink(f) || f.id === 10)) continue
    if (kind === 'drink' && !drink(f)) continue
    const open = openNow(f, now)
    if (open === false || (known && open !== true)) continue
    const legs = members.map(({ origin, mode }) => {
      const d = distance(origin.point, f.point)
      return { origin, mode, d, time: travelMinutes(d, mode) }
    })
    const max = Math.max(...legs.map((l) => l.time))
    if (minutes && max > minutes) continue
    const total = legs.reduce((s, l) => s + l.time, 0)
    choices.push({ food: { ...f, d: legs[0].d }, legs, max, total, open })
  }
  // Minimax keeps the longest individual journey as short as possible.
  return choices.sort(
    (a, b) =>
      (sort === 'cheap' ? a.food.max - b.food.max : sort === 'sum' ? a.total - b.total : 0) ||
      a.max - b.max ||
      a.total - b.total ||
      a.food.max - b.food.max ||
      a.food.key.localeCompare(b.food.key),
  )
}

export function pollResult(candidates, votes) {
  const counts = candidates.map((f) => votes.filter((key) => key === f.key).length)
  const high = Math.max(0, ...counts)
  return {
    counts,
    cast: counts.reduce((s, c) => s + c, 0),
    leaders: high ? candidates.filter((_, i) => counts[i] === high) : [],
  }
}
