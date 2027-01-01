import { locations, listings } from './data.js'
import { dayOf, modes, timeSlots, duration } from './travel.js'

export function publicBase({ protocol, hostname, origin, pathname }) {
  if (
    protocol !== 'https:' ||
    /(^|\.)(localhost|local)$|^127\.|^10\.|^192\.168\.|^172\.(1[6-9]|2\d|3[01])\.|^\[|--preview\.chatgpt\.site$/.test(
      hostname,
    )
  )
    return ''
  return origin + pathname
}
export function shareUrl(place, days, mode, base) {
  if (!base) throw new Error('Thiếu địa chỉ trang chia sẻ.')
  const city = place.city
  const start = locations[city].findIndex(
    (p) => p.name === place.name && p.point.join() === place.point.join(),
  )
  // Only public catalogue IDs and schedule fields go into the URL fragment.
  const code = [
    1,
    city,
    start,
    days[0].date,
    mode,
    days.map((d) => d.rows.filter((r) => r.stop).map((r) => [r.slot, r.stop.key, r.at])),
  ]
  return (
    base +
    '#lich=' +
    btoa(JSON.stringify(code)).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '')
  )
}
export function clockError(rows) {
  let end = 0
  for (const r of rows) {
    if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(r.at)) return 'Hãy nhập đủ giờ và phút.'
    const [hour, minute] = r.at.split(':').map(Number)
    const t = hour * 60 + minute
    if (t < end)
      return (
        'Giờ ' + r.label.toLocaleLowerCase('vi') + ' trùng với điểm trước. Hãy chọn giờ muộn hơn.'
      )
    end = t + duration(r)
    if (end > 1440) return 'Hãy chọn giờ kết thúc trong ngày.'
  }
  return ''
}
export function readTrip(hash) {
  if (!hash.startsWith('#lich=')) return null
  try {
    if (hash.length > 1700) throw Error()
    const [version, city, start, date, mode, stops] = JSON.parse(
      atob(hash.slice(6).replaceAll('-', '+').replaceAll('_', '/')),
    )
    if (
      version !== 1 ||
      !Number.isInteger(city) ||
      !locations[city] ||
      !Number.isInteger(start) ||
      (start !== -1 && !locations[city][start]) ||
      !Object.hasOwn(modes, mode) ||
      typeof mode !== 'string' ||
      typeof date !== 'string' ||
      !/^20[2-9]\d-\d\d-\d\d$|^2100-\d\d-\d\d$/.test(date) ||
      dayOf(date, 0) !== date ||
      !Array.isArray(stops) ||
      stops.length > 3 ||
      !stops.flat().length
    )
      throw Error()
    const lookup = new Map(
      [
        ...listings[city],
        ...locations[city].map((p, i) => ({ ...p, key: 'spot-' + city + '-' + i })),
      ].map((p) => [p.key, p]),
    )
    const days = stops.map((list, i) => {
      if (!Array.isArray(list) || list.length > 6) throw Error()
      const rows = list.map(([slot, key, at], j) => {
        const stop = lookup.get(key)
        if (
          !stop ||
          !Number.isInteger(slot) ||
          !timeSlots[slot] ||
          (j > 0 && slot <= list[j - 1][0]) ||
          typeof at !== 'string' ||
          (timeSlots[slot].kind === 'sight') === !!stop.shop
        )
          throw Error()
        return { ...timeSlots[slot], slot, at, stop }
      })
      if (clockError(rows)) throw Error()
      return { date: dayOf(date, i), rows }
    })
    return { city, place: locations[city][start], days, mode }
  } catch {
    return { invalid: true }
  }
}
