import { normalize } from './data.js'
import { money } from './ledger.js'
const drinks =
  /^(tra |cafe |ca phe|coffee|sua |sinh to|nuoc |cacao|nuoc ep|soda|matcha|latte|bia |chanh |ca cao|espresso|bac xiu|cappuccino|coca|pepsi|da me)/
const sides =
  /^(them |goi them|rau them|topping|da vien|khan |phi |phu phi|vat |thue |khuyen mai|tong |thanh tien|tam tinh|giam gia|ship |combo |set |size )/
const terms = {
  'Hải sản': ['hải sản', 'cá', 'tôm', 'mực', 'ốc', 'cua', 'ghẹ', 'hàu', 'nghêu', 'sò', 'bạch tuộc'],
  Cá: ['cá', 'chả cá', 'nước mắm'],
  'Thịt heo': ['heo', 'lợn', 'sườn', 'ba chỉ', 'xá xíu'],
  'Thịt bò': ['bò', 'bít tết'],
  'Thịt gà': ['gà'],
  'Đậu phộng': ['lạc', 'đậu phộng'],
  'Đậu nành': ['đậu nành', 'đậu hũ', 'đậu phụ', 'xì dầu'],
  'Lúa mì': ['bánh mì', 'mì', 'mỳ', 'bột mì'],
  'Đồ cay': ['ớt', 'cay', 'sa tế'],
  Mè: ['mè', 'vừng'],
  Mắm: ['mắm'],
  Sữa: ['sữa', 'phô mai', 'latte'],
}
export function flags(name, avoid) {
  const lower = name
    .normalize('NFC')
    .toLowerCase()
    .replace(/[^\p{L}]+/gu, ' ')
    .trim()
  const plain = ' ' + normalize(lower).replace(/\bca (?:phe|chua|rot|tim|phao|ri)\b/g, ' ') + ' '
  return avoid.filter((t) =>
    (terms[t] || [t.toLowerCase()]).some(
      (w) =>
        (' ' + lower + ' ').includes(' ' + w + ' ') || plain.includes(' ' + normalize(w) + ' '),
    ),
  )
}

// Require a price at the end of each line. Do not guess what an unlabeled
// two-digit number means, and do not merge different sizes into a single item.
function priceOf(line) {
  const match = line.match(
    /(?:\s|[:…–—-]|\.{2,})(\d{1,4}(?:[,.]\d{1,2})?\s*(?:k|nghìn|ngàn|nghin|ngan)|\d{1,3}(?:[., ]\d{3}){1,2}|\d{4,7})\s*(?:đồng|dong|đ|₫|vnđ|vnd|d)?\s*$/iu,
  )
  if (!match) return null
  const raw = match[1]
  const amount = /[a-z]/i.test(raw)
    ? Math.round(parseFloat(raw.replace(',', '.')) * 1000)
    : Number(raw.replace(/[., ]/g, ''))
  if (amount < 1000 || amount > 9999999 || !Number.isSafeInteger(amount)) return null
  const name = line
    .slice(0, match.index)
    .replace(/^\s*(?:[•*-]|\d+[.)])\s*/, '')
    .replace(/[\s:…–—.-]+$/g, '')
    .trim()
  if (
    !name ||
    name.length > 90 ||
    !/[\p{L}]/u.test(name) ||
    /[\d/]$/.test(name) ||
    /\d\s*(k\b|đ|₫|vnd|nghìn|ngàn)|\d[., ]\d{3}\b/iu.test(name)
  )
    return null
  return { name, amount }
}
export function parseMenu(input, prefs = {}) {
  const rows = [],
    skipped = []
  const seen = new Set()
  const lines = input
    .split(/\r?\n/)
    .map((x) => x.trim())
    .filter(Boolean)
  for (const line of lines) {
    const item = priceOf(line)
    const key = item?.name.toLowerCase() + '|' + item?.amount
    if (!item || seen.has(key) || rows.length >= 60) {
      skipped.push(line)
      continue
    }
    seen.add(key)
    const words = normalize(item.name) + ' '
    const type = sides.test(words) ? 'other' : drinks.test(words) ? 'drink' : 'dish'
    rows.push({
      ...item,
      type,
      flags: flags(item.name, prefs.avoid || []),
      veg: /\bchay\b/.test(words),
      count: 0,
    })
  }
  return { rows, skipped }
}

export function orderTotal(rows) {
  return rows.reduce((n, r) => n + r.amount * r.count, 0)
}
export function splitAmount(total, people) {
  const each = Math.floor(total / people)
  const extra = total % people
  return extra
    ? people - extra + ' người × ' + money(each) + ' · ' + extra + ' người × ' + money(each + 1)
    : money(each) + '/người'
}
export function suggestOrder(rows, { people, budget, includeDrink, variety, veg }) {
  const next = rows.map((r) => ({ ...r, count: 0 }))
  const valid = next
    .filter((r) => !r.flags.length && (!veg || r.veg))
    .sort((a, b) => a.amount - b.amount)
  const food = valid.filter((r) => r.type === 'dish')
  const drinks = valid.filter((r) => r.type === 'drink')
  if (!food.length || (includeDrink && !drinks.length))
    return {
      error:
        'Thiếu ' +
        (!food.length ? 'món ăn' : 'đồ uống') +
        ' phù hợp. Kiểm tra phân loại, khẩu vị hoặc chọn tay.',
    }
  const sets = includeDrink ? [food, drinks] : [food]
  const minimum = sets.reduce((s, items) => s + items[0].amount * people, 0)
  if (minimum > budget)
    return {
      error: 'Cần ít nhất ' + money(minimum) + ' để đủ phần. Hãy đổi quỹ hoặc số phần.',
      minimum,
    }
  // Reserve the cheapest base for every portion first. Spend only remaining
  // money on swaps that add variety, with stable tie-breaking by menu order.
  let left = budget - minimum
  for (let i = 0; i < people; i++) {
    for (const items of sets) {
      const picks = items.filter((x) => x.amount - items[0].amount <= left)
      if (variety) picks.sort((a, b) => a.count - b.count || a.amount - b.amount)
      const choice = picks[0]
      choice.count++
      left -= choice.amount - items[0].amount
    }
  }
  return { rows: next }
}

export function orderText(rows, people) {
  const total = orderTotal(rows)
  return [
    'ĂnĐâu · Phiếu gọi món · ' + people + ' người',
    ...rows
      .filter((r) => r.count)
      .map((r) => r.count + ' × ' + r.name + ' · ' + money(r.amount * r.count)),
    'Tạm tính ' + money(total),
    splitAmount(total, people),
    'Chưa gồm phí phát sinh. Kiểm tra lại giá và thành phần với quán.',
  ].join('\n')
}
