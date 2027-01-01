import { normalize } from './data.js'
import { interpret } from './assistant.js'
import { mapSearch, route } from './maps.js'

// Only apply fields we can recognize. Make the applied conditions visible for review.
export function parsePairRequest(text) {
  const s = normalize(text)
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/\b\d{1,3}(?:[., ]\d{3})+(?!\d)/g, (value) => value.replace(/\D/g, ''))
  const group = s
    .replace(/\b(moi|tren) 1 nguoi\b/g, 'moi nguoi')
    .match(/\b(\d+|mot|hai|ba|bon|nam|sau|bay|tam|chin|muoi)\s*(?:nguoi|dua|khach|ban)\b/)
  const people =
    group &&
    (Number(group[1]) ||
      ['', 'mot', 'hai', 'ba', 'bon', 'nam', 'sau', 'bay', 'tam', 'chin', 'muoi'].indexOf(group[1]))
  if (!(people >= 1 && people <= 50))
    return { error: 'Nhập từ 1 đến 50 người, ví dụ “4 người, 400k”.' }
  const amounts = [
    ...s.matchAll(/\b(\d+(?:[.,]\d+)?)\s*(trieu|tr|nghin|ngan|k|000)(?:\s*(?:d|dong))?\b/g),
  ]
  if (amounts.length !== 1) return { error: 'Ghi một mức tiền, ví dụ “400k” hoặc “100k/người”.' }
  const [, value, unit] = amounts[0]
  const amount = Number(value.replace(',', '.')) * (unit.startsWith('tr') ? 1000 : 1)
  const perHead =
    /\b(moi (?:1 )?nguoi|tren (?:1 )?nguoi|tren dau nguoi)\b|\/\s*(?:nguoi|ban|suat)\b/.test(s)
  const total = amount * (perHead ? people : 1)
  if (total < 1 || total > 100000 || !Number.isInteger(total))
    return { error: 'Kiểm tra lại quỹ nhóm. Hãy dùng số nguyên nghìn đồng.' }
  const { veg, avoid, features } = interpret(s.replace(/\bca phe\b/g, 'cafe'))
  const coffee =
    !/\b(khong(?: can| uong| them)?|bo(?: qua)?) (ca phe|cafe|coffee)\b|\bchi (an|tim mon an)\b/.test(
      s,
    )
  const mode = /\b(tiet kiem|re|binh dan)\b/.test(s)
    ? 'cheap'
    : /\b(gan|di bo|it di)\b/.test(s)
      ? 'near'
      : 'taste'
  return {
    people,
    total,
    coffee,
    mode,
    fresh: /\b(chua ghe|chua thu|quan moi)\b/.test(s),
    filters: { veg, avoid, features: coffee ? features : [] },
  }
}

export function filterPair(pool, { veg, avoid, features }) {
  return pool.filter(
    (f) =>
      (!veg || f.veg) &&
      !avoid.some((x) => f.ingredients.includes(x)) &&
      (f.id !== 11 || features.every((x) => f.features?.includes(x))),
  )
}

// Only public venue names and addresses go into the invitation, never a user's origin.
export function pairInvitation(plan, party) {
  const { stops, min, max } = plan
  return [
    `ĂnĐâu · Hẹn nhóm ${party} người`,
    `Dự trù ${min}–${max}k/người · ${min * party}–${max * party}k cả nhóm (chưa gồm phụ phí)`,
    ...stops.flatMap((f, i) => [
      '',
      `${i + 1}. ${f.name} · ${f.shop} · ${f.address}`,
      mapSearch(f),
    ]),
    ...(stops.length > 1 ? ['', 'Tuyến giữa hai quán', route(stops)] : []),
  ].join('\n')
}
