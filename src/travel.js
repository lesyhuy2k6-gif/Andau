import { schedule } from './facts.js'
import { matchesTaste } from './along.js'
import { locations, listings, distance, cities, km } from './data.js'

// Search terms for regional specialties. They are not claims about a restaurant menu.
export const specialties = [
  ['Ram bánh mướt', 'Bánh bèo Hà Tĩnh', 'Cháo canh'],
  ['Bún bò Huế', 'Cơm hến', 'Bánh khoái'],
  ['Mì Quảng', 'Bún chả cá', 'Bánh tráng cuốn thịt heo'],
  ['Bún chả', 'Phở bò', 'Cà phê trứng'],
  ['Cơm tấm', 'Hủ tiếu Nam Vang', 'Bánh mì'],
  ['Bánh căn', 'Bánh tráng nướng', 'Lẩu gà lá é'],
  ['Cao lầu', 'Cơm gà', 'Mì Quảng'],
  ['Bún sứa', 'Nem nướng', 'Bánh căn'],
  ['Bánh cống', 'Bánh xèo', 'Lẩu mắm'],
  ['Bánh đa cua', 'Bánh mì cay', 'Nem cua bể'],
  ['Súp lươn', 'Cháo lươn', 'Bánh mướt'],
  ['Bánh hỏi cháo lòng', 'Bún chả cá', 'Bánh xèo tôm nhảy'],
  ['Bánh khọt', 'Lẩu cá đuối', 'Bánh bông lan trứng muối'],
  ['Chả mực', 'Bún bề bề', 'Bánh cuốn chả mực'],
  ['Cá hồi', 'Lợn bản', 'Cơm lam'],
  ['Bún quậy', 'Gỏi cá trích', 'Bánh canh ghẹ'],
  ['Cơm cháy', 'Dê núi', 'Miến lươn'],
  ['Cháo canh', 'Bánh bột lọc', 'Khoai deo'],
  ['Bún đỏ', 'Bánh ướt thịt nướng', 'Cà phê'],
  ['Bánh cuốn trứng', 'Cháo ấu tẩu', 'Phở chua'],
  ['Bánh cuốn canh', 'Phở chua', 'Bánh áp chao'],
  ['Vịt quay', 'Khâu nhục', 'Phở chua'],
  ['Xôi tím', 'Cá bống vùi tro', 'Thịt trâu gác bếp'],
  ['Xôi nếp nương', 'Pa pỉnh tộp', 'Gà nướng mắc khén'],
  ['Nộm da trâu', 'Cơm lam', 'Pa pỉnh tộp'],
  ['Bánh chưng Bờ Đậu', 'Chè Tân Cương', 'Bánh ngải'],
  ['Bánh tai', 'Bánh chưng', 'Thịt chua'],
  ['Bánh phu thê', 'Bánh khúc', 'Cháo thái'],
  ['Bún thang lươn', 'Chè long nhãn', 'Gà Đông Tảo'],
  ['Bánh cuốn', 'Bánh khoái tép', 'Nem chua'],
  ['Gỏi lá', 'Cơm lam', 'Phở khô'],
  ['Gỏi cá Biên Hòa', 'Lẩu lá khổ qua', 'Bánh bèo'],
  ['Bánh canh Trảng Bàng', 'Bánh tráng phơi sương', 'Bò tơ'],
  ['Hủ tiếu Mỹ Tho', 'Bánh giá', 'Cháo cá lóc'],
  ['Cá tai tượng chiên xù', 'Bánh xèo', 'Khoai lang Bình Tân'],
  ['Cua Cà Mau', 'Bánh tằm cay', 'Lẩu mắm'],
]
export const duration = (row) => (row.kind === 'sight' ? 90 : 45)
export const timeSlots = [
  { at: '07:30', label: 'Ăn sáng', kind: 'food', ids: [1, 2, 3, 4, 6, 7, 8, 9, 13, 14, 16, 17] },
  { at: '09:00', label: 'Tham quan', kind: 'sight' },
  { at: '11:45', label: 'Ăn trưa', kind: 'food' },
  { at: '14:00', label: 'Cà phê', kind: 'drink' },
  { at: '15:30', label: 'Khám phá', kind: 'sight' },
  { at: '18:30', label: 'Ăn tối', kind: 'food' },
]
export const blocks = { day: [0, 1, 2, 3, 4, 5], am: [0, 1, 2], pm: [3, 4, 5] }
export const modes = { walking: ['Đi bộ', 4], driving: ['Ô tô', 25], 'two-wheeler': ['Xe máy', 22] }
export const initialSettings = {
  days: 1,
  people: 1,
  period: 'day',
  mode: 'walking',
  budget: 300,
  coffee: true,
}
export const nameOf = (x) => x.shop || x.name
export const cost = (v) => (v * 1000).toLocaleString('vi-VN') + 'đ'
export const dayOf = (date, index) => {
  const d = new Date(date + 'T00:00:00Z')
  d.setUTCDate(d.getUTCDate() + index)
  return d.toISOString().slice(0, 10)
}
export const dateLabel = (iso) => iso.split('-').reverse().join('/')
import { route as directions } from './maps.js'
export { directions }
export function dayRoutes(origin, rows, mode) {
  const points = [origin, ...rows.filter((row) => row.stop).map((row) => row.stop)]
  const result = []
  // Mobile Google Maps supports three intermediate waypoints per link.
  for (let i = 0; i < points.length - 1; i += 4) {
    const segment = points.slice(i, i + 5)
    result.push({ url: directions(segment, mode), start: i, end: i + segment.length - 1 })
  }
  return result
}
export function getCandidates(place, radius, prefs) {
  const around = (item) => ({ ...item, d: distance(item.point, place.point) })
  const food = listings[place.city]
    .filter((f) => matchesTaste(f, prefs))
    .map(around)
    .filter((f) => f.d <= radius)
  const sights = locations[place.city]
    .map((p, i) => ({ ...around(p), key: 'spot-' + p.city + '-' + i }))
    .filter((p) => p.d <= radius && p.d > 0.035)
  return {
    food: food.filter((f) => ![11, 15, 10].includes(f.id)),
    drink: food.filter((f) => [11, 15].includes(f.id)),
    sight: sights,
  }
}
const minuteOf = (s) => Number(s.slice(0, 2)) * 60 + Number(s.slice(3))
const atTime = (n) =>
  String(Math.floor(n / 60)).padStart(2, '0') + ':' + String(n % 60).padStart(2, '0')
export function planTrip(place, radius, prefs, settings, saved = [], overrides = {}) {
  const pool = getCandidates(place, radius, prefs)
  const span = settings.window
  const begin = span ? minuteOf(span.start) : 0
  const end = span ? minuteOf(span.end) : 1440
  let times = blocks[settings.period].filter((i) => i !== 3 || settings.coffee)
  if (span) {
    times = times.filter((i) => {
      const t = minuteOf(timeSlots[i].at)
      return t >= begin - 60 && Math.max(begin + 1, t) + duration(timeSlots[i]) <= end
    })
    // A short window between the usual meal slots still allows a meal.
    if (!times.length && end - begin > 45) times = [begin < 600 ? 0 : begin < 900 ? 2 : 5]
  }
  const history = new Set()
  const result = []
  for (let day = 0; day < settings.days; day++) {
    let prior = place,
      elapsed = 0,
      low = 0,
      high = 0,
      total = 0,
      number = 0
    const picked = new Set(),
      dishes = new Set(),
      rows = []
    let ready = begin
    const dateNoon = Date.parse(dayOf(settings.date, day) + 'T12:00:00+07:00')
    const selection = times.map((i) => {
      const id = day + '-' + i
      const slot = timeSlots[i]
      const options = pool[slot.kind].filter((x) => !slot.ids || slot.ids.includes(x.id))
      return {
        ...slot,
        at: span
          ? atTime(Math.max(begin, Math.min(minuteOf(slot.at), end - duration(slot))))
          : settings.times?.[id] || slot.at,
        slot: i,
        id,
        options,
        choice: overrides[id],
      }
    })
    // Reserve a conservative amount for later meals, then rank by the previous stop.
    for (const [index, row] of selection.entries()) {
      const pending = selection.slice(index + 1).filter((x) => x.choice !== null)
      const locked = pending.map((x) => x.options.find((a) => a.key === x.choice)).filter(Boolean)
      const reserve = pending.reduce((sum, x) => {
        if (!x.options.length || x.kind === 'sight') return sum
        const pin = x.options.find((a) => a.key === x.choice)
        return sum + (pin?.max || Math.min(...x.options.map((a) => a.max)))
      }, 0)
      const arrival = (x) =>
        Math.max(
          minuteOf(row.at),
          ready +
            Math.max(1, Math.ceil((distance(prior.point, x.point) * 60) / modes[settings.mode][1])),
        )
      const fits = (x) => {
        const t = span ? arrival(x) : minuteOf(row.at)
        return (
          (!span || t + duration(row) <= end) &&
          schedule(x, dateNoon, t)?.open !== false &&
          schedule(x, dateNoon, t + duration(row) - 1)?.open !== false
        )
      }
      const available = row.options.filter(
        (x) =>
          !picked.has(x.key) &&
          !locked.some((a) => a.key === x.key) &&
          (x.max || 0) + high <= settings.budget &&
          fits(x),
      )
      // Include the shortest possible next leg when ranking each option.
      const next = pending[0]
      const ahead = next
        ? next.options.filter((y) => !picked.has(y.key) && (!next.choice || next.choice === y.key))
        : []
      const ranks = new Map(
        available.map((x) => [
          x,
          ahead.length
            ? Math.min(...ahead.map((y) => (x.key === y.key ? 1000 : distance(x.point, y.point))))
            : 0,
        ]),
      )
      const rank = (x) =>
        0.55 * ranks.get(x) +
        distance(prior.point, x.point) * (settings.mode === 'walking' ? 1.8 : 1) +
        (x.id && dishes.has(x.id) ? 1.65 : 0) +
        (history.has(x.key) ? 2 : 0) -
        (x.special ? 0.95 : 0) -
        (x.corroborated ? 0.7 : x.address ? 0.22 : 0) -
        (saved.includes(x.key) ? 1.2 : 0) +
        (row.kind === 'drink' && x.id !== 11 ? 1 : 0)
      available.sort((a, b) => rank(a) - rank(b))
      const funds = settings.budget - high - reserve
      let stop =
        row.choice === null
          ? null
          : available.find((x) => x.key === row.choice) ||
            available.find((x) => (x.max || 0) <= funds) ||
            available[0]
      if (!stop) {
        rows.push({
          ...row,
          prev: prior,
          stop: null,
          skipped: row.choice === null,
          alternatives: available,
        })
        continue
      }
      const leg = distance(prior.point, stop.point)
      const minutes = Math.max(1, Math.ceil((leg * 60) / modes[settings.mode][1]))
      if (span) {
        const t = arrival(stop)
        row.at = atTime(t)
        ready = t + duration(row)
      }
      total += leg
      elapsed += minutes
      low += stop.min || 0
      high += stop.max || 0
      picked.add(stop.key)
      history.add(stop.key)
      if (stop.id) dishes.add(stop.id)
      rows.push({
        ...row,
        order: ++number,
        stop,
        leg,
        minutes,
        prev: prior,
        alternatives: available,
      })
      prior = stop
    }
    for (const r of rows) {
      r.alternatives = r.alternatives.filter(
        (x) =>
          x.key !== r.stop?.key &&
          !picked.has(x.key) &&
          high - (r.stop?.max || 0) + (x.max || 0) <= settings.budget,
      )
    }
    result.push({
      rows,
      total,
      minutes: elapsed,
      low,
      high,
      number,
      date: dayOf(settings.date, day),
    })
  }
  return result
}
export const tripText = (place, settings, days) =>
  [
    'ĂnĐâu · ' +
      cities[place.city] +
      ' · ' +
      settings.people +
      ' người · ' +
      modes[settings.mode][0],
    'Điểm bắt đầu · ' + place.name,
    ...days.flatMap((day, i) => [
      '',
      'Ngày ' + (i + 1) + ' · ' + dateLabel(day.date),
      'Ăn uống dự kiến cho nhóm · ' +
        [day.low, day.high].map((x) => cost(x * settings.people)).join(' – '),
      ...day.rows
        .filter((r) => !r.skipped)
        .flatMap((r) =>
          r.stop
            ? [
                r.at +
                  ' ' +
                  r.label +
                  ' · ' +
                  nameOf(r.stop) +
                  (r.stop.shop ? ' · ' + r.stop.name : '') +
                  ' · ' +
                  km(r.leg),
                directions([r.prev, r.stop], settings.mode),
              ]
            : [r.at + ' ' + r.label + ' · Chưa chọn địa điểm'],
        ),
    ]),
    'Giá và giờ chỉ mang tính gợi ý. Khoảng cách tính theo đường thẳng. Kiểm tra thực đơn, giờ mở cửa và dị ứng với quán.',
    'Dữ liệu © OpenStreetMap contributors và Overture Maps.',
  ].join('\n')
