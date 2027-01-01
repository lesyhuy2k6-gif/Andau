import { cities } from './data.js'
import { label, mapSearch } from './maps.js'
import { nameOf, dateLabel, duration } from './travel.js'
export const categories = ['Ăn uống', 'Đi lại', 'Vé tham quan', 'Lưu trú', 'Khác']
export const money = (v) => v.toLocaleString('vi-VN') + 'đ'
export const newBook = (people) => ({
  names: Array.from({ length: people }, (_, i) => (i ? 'Bạn ' + (i + 1) : 'Tôi')),
  bills: [],
})
export function tally(book) {
  const persons = book.names.map((name, i) => ({ i, name, paid: 0, share: 0, net: 0 }))
  const sums = categories.map(() => 0)
  let total = 0
  for (const b of book.bills) {
    const { amount, payer, split, category } = b
    sums[category] += amount
    persons[payer].paid += amount
    total += amount
    // Use whole đồng. Each of the first few shares receives one leftover đồng.
    split.forEach(
      (id, j) =>
        (persons[id].share +=
          Math.floor(amount / split.length) + Number(j < amount % split.length)),
    )
  }
  for (const p of persons) p.net = p.paid - p.share
  const sides = (sign) =>
    persons
      .filter((p) => p.net * sign > 0)
      .map((p) => ({ id: p.i, amount: Math.abs(p.net) }))
      .sort((x, y) => y.amount - x.amount)
  const debts = sides(-1),
    credits = sides(1)
  const moves = []
  while (debts.length && credits.length) {
    const d = debts[0],
      c = credits[0],
      amount = Math.min(d.amount, c.amount)
    moves.push({ from: d.id, to: c.id, amount })
    d.amount -= amount
    c.amount -= amount
    if (!d.amount) debts.shift()
    if (!c.amount) credits.shift()
  }
  return { persons, sums, total, moves }
}
export function statement(book, city) {
  const { persons, sums, total, moves } = tally(book)
  const names = book.names
  return [
    'ĂnĐâu · ' + cities[city] + ' · Sổ chi tiêu',
    'Tổng chi ' + money(total),
    ...categories.flatMap((name, i) => (sums[i] ? [name + ' · ' + money(sums[i])] : [])),
    '',
    'Các khoản đã chi',
    ...book.bills.map((b) =>
      [
        dateLabel(b.date),
        b.title,
        categories[b.category],
        money(b.amount),
        names[b.payer] + ' trả',
        'Chia cho ' + b.split.map((i) => names[i]).join(', '),
      ].join(' · '),
    ),
    '',
    'Chi phí mỗi người',
    ...persons.map(
      (p) => p.name + ' · Đã trả ' + money(p.paid) + ' · Phần của mình ' + money(p.share),
    ),
    '',
    'Gợi ý hoàn tiền',
    ...moves.map((m) => names[m.from] + ' trả ' + names[m.to] + ' ' + money(m.amount)),
    ...(!moves.length ? ['Không cần hoàn tiền.'] : []),
  ].join('\n')
}
export function downloadFile(name, type, data) {
  const url = URL.createObjectURL(new Blob([data], { type: type + ';charset=utf-8' }))
  const a = document.createElement('a')
  a.href = url
  a.download = 'AnDau-' + name
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 10000)
}
const escapeText = (value) =>
  value
    .replace(/\\/g, '\\\\')
    .replace(/\r?\n|\r/g, '\\n')
    .replace(/[,;]/g, '\\$&')
const utc = (dt) =>
  dt
    .toISOString()
    .replace(/[-:]/g, '')
    .replace(/\.\d+Z/, 'Z')
// RFC 5545 limits the physical lines to 75 octets, including the continuation space.
function fold(s) {
  const encoder = new TextEncoder()
  let n = 0,
    out = ''
  for (const c of s) {
    const size = encoder.encode(c).byteLength
    if (n + size > 75) {
      out += '\r\n '
      n = 1
    }
    out += c
    n += size
  }
  return out
}
export function calendar(days, alarm = false, now = new Date()) {
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//AnDau//Du lich Viet Nam//VI',
    'CALSCALE:GREGORIAN',
  ]
  for (const day of days)
    for (const r of day.rows) {
      const p = r.stop
      if (!p || r.skipped) continue
      const start = new Date(day.date + 'T' + r.at + ':00+07:00')
      const end = new Date(start.getTime() + duration(r) * 60000)
      lines.push(
        'BEGIN:VEVENT',
        'UID:' + day.date + '-' + r.slot + '-' + p.key + '@andau.local',
        'DTSTAMP:' + utc(now),
        'DTSTART:' + utc(start),
        'DTEND:' + utc(end),
        'SUMMARY:' + escapeText(r.label + ' · ' + nameOf(p)),
        'LOCATION:' + escapeText(label(p)),
        'DESCRIPTION:' +
          escapeText(
            (p.shop ? p.name + ' · ' + p.min + '–' + p.max + 'k/người. ' : '') +
              'Xác nhận địa chỉ và giờ mở cửa trước khi đi.\n' +
              mapSearch(p),
          ),
        'URL:' + mapSearch(p),
      )
      if (alarm)
        lines.push(
          'BEGIN:VALARM',
          'TRIGGER:-PT15M',
          'ACTION:DISPLAY',
          'DESCRIPTION:' + escapeText(r.label + ' · ' + nameOf(p)),
          'END:VALARM',
        )
      lines.push('END:VEVENT')
    }
  return [...lines, 'END:VCALENDAR', ''].map(fold).join('\r\n')
}
