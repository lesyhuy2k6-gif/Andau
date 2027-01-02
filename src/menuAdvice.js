import { normalize } from './data.js'
import { interpret } from './assistant.js'
import { chatWords, budget as readBudget } from './vietnamese.js'
import { flags, orderTotal, suggestOrder } from './menu.js'
import { money } from './ledger.js'
import { explicitFood } from './requests.js'
import { topicLabels } from './dishCatalog.js'
import { ingredientList } from './mealMatch.js'

const portions = ['', 'mot', 'hai', 'ba', 'bon', 'nam', 'sau', 'bay', 'tam', 'chin', 'muoi']

// Menu mode is intentionally scoped to reviewed rows. No location lookup,
// invented prices or API calls. Counts only move to the receipt on confirmation.
export function readOrderRequest(text, prior, rows = []) {
  const raw = chatWords(text)
  const terms = normalize(text).match(/\d+(?:[.,]\d+)?\s*(?:k(?!m)|trieu|tr\b|ngan|nghin|000)\b/g)
  if ((terms?.length || 0) > 1 || /-\s*\d/.test(text))
    return { error: 'Hãy nhập một mức quỹ dương cho mỗi lần hỏi.' }
  const peopleMatch = raw
    .replace(/\b(?:moi|tren) (?:mot|1) nguoi\b/g, 'moi nguoi')
    .match(/\b(\d+|mot|hai|ba|bon|nam|sau|bay|tam|chin|muoi) (?:nguoi|dua|khach|suat|phan|ban)\b/)
  const people = peopleMatch
    ? Number(peopleMatch[1]) || portions.indexOf(peopleMatch[1])
    : prior.people
  if (!Number.isInteger(people) || people < 1 || people > 50)
    return { error: 'Mình tính cho nhóm từ 1 đến 50 người.' }
  const amount = readBudget(text)
  const perPerson =
    /\b(moi (?:mot |1 )?nguoi|tren nguoi|moi phan|moi suat)\b/.test(raw) ||
    /\/\s*(nguoi|suat|phan)/.test(normalize(text))
  const budget = amount
    ? amount * 1000 * (perPerson ? people : 1)
    : prior.perPerson
      ? prior.perPerson * people
      : prior.budget
  if (
    !Number.isInteger(budget) ||
    budget < 1000 ||
    budget > 100000000 ||
    (!amount && /\b\d+\s*(k|nghin|ngan|trieu|tr)\b/.test(raw))
  )
    return { error: 'Hãy ghi rõ quỹ nhóm, ví dụ 120k hoặc 60k/người.' }
  const without =
    /\b(?:bo|bo qua|tranh|khong(?: can| uong| kem| lay| muon| them)?|thoi) (?:ca |phan )?(?:nuoc|do uong|nuoc uong)\b|\bchi (?:an|mon an)\b/.test(
      raw,
    )
  const withDrink =
    /\b(?:kem|co|them|lay|ca|tinh|va|muon|gom) (?:ca )?(?:nuoc|do uong|nuoc uong)\b/.test(raw)
  const cheap = /\b(?:re nhat|it tien|tiet kiem|re hon|gia thap nhat)\b/.test(raw)
  const variety = /\b(?:da dang|doi mon|nhieu mon|khac nhau)\b/.test(raw)
  const food = raw
    .replace(
      /\b(?:bo|bo qua|tranh|khong(?: can| uong| kem| lay| muon| them)?|thoi|kem|co|them|lay|ca|tinh|va|muon|gom) (?:ca )?(?:nuoc uong|nuoc|do uong)\b/g,
      ' ',
    )
    .replace(
      /\b(?:moi|mot|1|hai|ba|bon|nam|sau|bay|tam|chin|muoi|\d+) (?:nguoi|dua|khach|ban|suat|phan)\b/g,
      ' ',
    )
  const parsed = interpret(food)
  if (
    /\b(?:tranh|bo qua|kieng|di ung|khong an|khong co|khong dung|khong lay|khong)\b/.test(
      parsed.remaining,
    )
  )
    return {
      error: 'Mình chưa hiểu hết điều cần tránh. Hãy kiểm tra tên món và hỏi quán về thành phần.',
    }
  if (parsed.avoid.some((t) => ['Thịt', 'Gluten'].includes(t)))
    return {
      error:
        'Tên món không đủ để xác định yêu cầu này. Hãy xác nhận thành phần với quán trước khi chọn.',
    }
  const wanted = ingredientList(parsed.remaining)
  const matchName = (type) =>
    rows
      .filter((r) => r.type === type)
      .map((r) => chatWords(r.name))
      .filter(
        (name) => name.length > 2 && (' ' + parsed.remaining + ' ').includes(' ' + name + ' '),
      )
      .sort((a, b) => b.length - a.length)[0]
  const dish = matchName('dish')
  const drink = matchName('drink')
  const explicit = explicitFood(parsed.remaining)
  if (
    explicit &&
    !Object.hasOwn(topicLabels, explicit) &&
    !dish &&
    !drink &&
    !rows.some((r) => (' ' + chatWords(r.name) + ' ').includes(' ' + explicit + ' '))
  )
    return {
      error: 'Mình chưa thấy tên món đó trong thực đơn đã đọc. Bạn hãy kiểm tra lại tên và giá.',
    }

  if (
    /\b(?:thay|tru|loai bo|doi thanh|khong phai|cua hang|o dau|giao hang)\b/.test(raw) ||
    !(
      dish ||
      drink ||
      amount ||
      peopleMatch ||
      cheap ||
      variety ||
      withDrink ||
      without ||
      parsed.avoid.length ||
      parsed.veg ||
      wanted.length ||
      /\b(?:goi y|chon giup|bao nhieu|tinh thu|du tien)\b/.test(raw)
    )
  )
    return {
      error:
        'Mình có thể tính một phần ăn cho mỗi người theo menu này. Thử “2 người 120k kèm nước” hoặc “rẻ nhất, không ăn tôm”.',
    }
  const settings = {
    people,
    budget,
    perPerson: amount ? (perPerson ? amount * 1000 : 0) : prior.perPerson,
    includeDrink: without ? false : drink || withDrink ? true : prior.includeDrink,
    dish: dish || (wanted.length ? undefined : prior.dish),
    drink: without ? undefined : drink || prior.drink,
    variety: cheap ? false : variety ? true : prior.variety,
    veg: prior.veg || parsed.veg,
    avoid: [...new Set([...(prior.avoid || []), ...parsed.avoid])],
    wanted: wanted.length ? wanted : prior.wanted || [],
    either: wanted.length ? /\b(?:hoac|hay)\b/.test(raw) : prior.either,
  }
  return { settings }
}

export function priceAdvice(rows, settings) {
  const candidates = rows.map((r) => {
    const rowFlags = [...r.flags, ...flags(r.name, settings.avoid)]
    const name = chatWords(r.name)
    const available = ingredientList(name)
    if (
      (r.type === 'dish' && settings.dish && name !== settings.dish) ||
      (r.type === 'drink' && settings.drink && name !== settings.drink)
    )
      rowFlags.push('Khác tên món')
    if (settings.wanted.length && r.type === 'dish') {
      const match = (k) =>
        available.includes(k) ||
        (k === 'ca' && available.some((t) => t.startsWith('ca ') && t !== 'ca chua'))
      if (!(settings.either ? settings.wanted.some(match) : settings.wanted.every(match)))
        rowFlags.push('Khác nguyên liệu')
    }
    return { ...r, flags: rowFlags }
  })
  const offer = suggestOrder(candidates, settings)
  if (offer.error)
    return {
      error: offer.minimum
        ? 'Quỹ còn thiếu ' + money(offer.minimum - settings.budget) + '. ' + offer.error
        : offer.error,
    }
  const selected = rows.map((row, i) => ({ ...row, count: offer.rows[i].count }))
  const total = orderTotal(selected)
  return { rows: selected, total, left: settings.budget - total }
}
