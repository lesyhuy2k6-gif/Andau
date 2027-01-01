// Dish ideas are separate from venue data. They never assert that a restaurant
// serves a particular dish, has it in stock, or charges a particular price.
import { normalize } from './data.js'

const seafood = [
  ['Mực hấp gừng', 'Mực giòn ngọt, thơm gừng, hợp khi bạn muốn ăn nhẹ.', ['Mực'], 'nhẹ'],
  [
    'Bún hải sản',
    'Bún ăn với tôm, mực và nước dùng nóng, hợp cho một bữa no.',
    ['Tôm', 'Mực', 'Cá', 'Mắm', 'Hành'],
    'no',
  ],
  ['Tôm nướng muối ớt', 'Vị mặn cay, vỏ tôm thơm xém cạnh.', ['Tôm', 'Đồ cay'], 'nướng'],
  [
    'Lẩu hải sản',
    'Nước lẩu chua cay, nhúng tôm, mực và rau, tiện ăn chung.',
    ['Tôm', 'Mực', 'Cá', 'Đồ cay', 'Mắm', 'Nấm'],
    'nhóm',
  ],
  [
    'Cháo hàu',
    'Cháo nóng, hàu béo mềm, dễ ăn khi muốn đổi vị.',
    ['Hàu', 'Hành', 'Mắm', 'Cá'],
    'no',
  ],
  ['Nghêu hấp sả', 'Nghêu ngọt và thơm sả, có chút nước hấp để húp nóng.', ['Nghêu'], 'nhẹ'],
  [
    'Mực nướng sa tế',
    'Mực nướng xém cạnh, thơm và cay đậm.',
    ['Mực', 'Tôm', 'Đồ cay', 'Đậu phộng', 'Mắm', 'Cá'],
    'nướng',
  ],
  ['Tôm hấp sả', 'Tôm giữ vị ngọt tự nhiên, thoảng mùi sả.', ['Tôm'], 'nhẹ'],
  [
    'Cơm rang hải sản',
    'Cơm rang cùng trứng, tôm và mực, chắc bụng và dễ chia.',
    ['Trứng', 'Tôm', 'Mực', 'Hành', 'Đậu nành'],
    'no',
  ],
  [
    'Hàu nướng mỡ hành',
    'Hàu béo, thơm hành, thường rắc thêm đậu phộng.',
    ['Hàu', 'Hành', 'Đậu phộng'],
    'nướng',
  ],
  ['Ghẹ hấp sả', 'Thịt ghẹ ngọt, hợp để cả nhóm nhâm nhi.', ['Ghẹ'], 'nhóm'],
  ['Ốc hương rang muối', 'Ốc giòn, đậm vị muối ớt, hợp ăn vặt.', ['Ốc', 'Đồ cay'], 'nhẹ'],
  ['Cua rang me', 'Thịt cua ngọt, áo sốt me chua dịu.', ['Cua', 'Mắm', 'Cá'], 'nhóm'],
].map(([name, detail, ingredients, style]) => ({
  name,
  key: normalize(name),
  detail,
  ingredients,
  style,
}))

export const ideaNames = seafood.map((dish) => dish.name.toLowerCase())
const topics = new Set(['hai san', 'tom', 'muc', 'hau', 'ngheu', 'ghe', 'cua', 'oc'])

export function dishIdeas({
  text,
  explicit,
  context,
  plan,
  next,
  prefs,
  index,
  ordinal,
  named,
  group,
  hasExclusions,
}) {
  if (named) return
  const previous = context.ideas || []
  const more =
    /\b(mon (?:gi |nao )?khac|doi mon|khac nua|con gi|con mon|goi y (?:gi )?khac|them mon|xem them)\b/.test(
      text,
    )
  const one = /\b(chon (giup|ho)|chot|(?:mot|1) mon)\b/.test(text)
  const price =
    /\b(gia bao nhieu|gia the nao|may tien|bao nhieu tien|bao nhieu mot phan|gia mon|gia cua mon)\b/.test(
      text,
    )
  const refer =
    previous.length &&
    !explicit &&
    !more &&
    (ordinal || price || /\b(mon nay|mon do|mon ay|mon vua goi y|o dau)\b/.test(text))
  const venue =
    next.park ||
    next.requireOpen ||
    next.activeOnly ||
    next.hour != null ||
    /\b(quan|nha hang|dia chi|duong di|chi duong|o dau|cho nao|noi nao|gan nhat|sdt|so dien thoai|hotline|goi dien|mo cua|con ban|cho ban|co ban|tim noi|tim cho|wifi)\b/.test(
      text,
    )
  if (refer && !previous[index])
    return { reply: 'Bạn chọn lại một món trong danh sách vừa rồi nhé.', blocked: true, context }
  if (venue) return refer ? { searchKey: previous[index].key } : undefined

  const refine =
    previous.length &&
    (more ||
      refer ||
      one ||
      group ||
      hasExclusions ||
      /^(?:(?:toi|minh) )?(?:muon |thich )?(?:an )?(?:mon )?(?:gi do )?(?:vi )?(?:no|nhe|nuong|hap|cay|khong cay|nuoc)$/.test(
        text,
      ))
  if (refine && !explicit && !refer && (plan.veg || plan.avoid.includes('Hải sản'))) return
  const requested = ['muc hap', 'muc nuong'].includes(explicit) ? 'muc' : explicit
  const topic = requested || (refine && context.key)
  const fixed = seafood.find((d) => d.key === topic)
  if (!fixed && !topics.has(topic)) return

  // Explicit requests for venues still use the verified listing and contact logic.
  const wantsIdea =
    /\b(goi y|mon gi|mon nao|an gi|nen an|muon an|them an|thich an|che bien|lam mon|an mon|chon giup)\b/.test(
      text,
    )
  if (
    !refine &&
    !wantsIdea &&
    (topic !== 'hai san' || /\b(tim|gan|quanh|trong|km|cach)\b/.test(text))
  )
    return

  const state = {
    ...next,
    key: fixed ? 'hai san' : topic,
    items: [],
    leads: [],
    venue: '',
    features: [],
    ingredient: '',
    intent: '',
    phone: false,
    sort: '',
    shown: [],
  }
  const stop = (reply) => ({ reply, blocked: true, context: { ...state, key: '' } })
  if (plan.veg || prefs.hidden.includes(5) || plan.avoid.includes('Hải sản'))
    return stop(
      'Bạn đang lọc món chay hoặc tránh hải sản. Mình sẽ giữ lựa chọn đó. Bạn muốn thử món khác không?',
    )

  const selected = refer ? previous[index] : fixed
  const style =
    /\b(an no|mon nuoc|bua chinh|an sang|an trua|an toi|chac bung|no|gia re|tiet kiem)\b/.test(text)
      ? 'no'
      : /\b(an nhe|an vat|nham nhi)\b/.test(text)
        ? 'nhẹ'
        : next.people > 1
          ? 'nhóm'
          : next.max
            ? 'no'
            : ''
  const preparation = text.match(/\b(nuong|hap)\b/)?.[1]
  const spicy = /\bcay\b/.test(text) && !plan.avoid.includes('Đồ cay')
  const eligible = seafood.filter(
    (dish) =>
      (!selected || dish.key === selected.key) &&
      (selected || topic === 'hai san' || dish.key.split(' ').includes(topic)) &&
      (!preparation || dish.key.split(' ').includes(preparation)) &&
      (!spicy || dish.ingredients.includes('Đồ cay')) &&
      !dish.ingredients.some((ingredient) => plan.avoid.includes(ingredient)),
  )
  if (!eligible.length)
    return stop(
      'Mình chưa có món hải sản nào khớp đủ các điều kiện này. Bạn muốn thử cách chế biến khác không?',
    )
  const seen = more ? context.seenIdeas || [] : []
  const fresh = eligible.filter((d) => !seen.includes(d.key))
  const pool = fresh.length ? fresh : eligible
  const ideas = pool
    .sort((a, b) => Number(b.style === style) - Number(a.style === style))
    .slice(0, one ? 1 : /\b(hai|2) mon\b/.test(text) ? 2 : 3)
  const top = ideas[0]
  const tags = []
  if (next.max)
    tags.push(
      'Chưa xác minh giá trong mức ' +
        next.max +
        'k' +
        (next.people > 1 ? (next.perHead ? '/người' : ' cả nhóm') : ''),
    )
  if (plan.avoid.length)
    tags.push(
      'Tránh ' + plan.avoid.join(', ').toLowerCase() + '. Hỏi quán về thành phần và tiếp xúc chéo.',
    )
  const reply = price
    ? 'Mình chưa có giá thực đơn cho ' +
      top.name.toLowerCase() +
      '. Bạn hỏi giá theo phần hoặc theo cân trước khi gọi nhé.'
    : refer
      ? top.name + ' · ' + top.detail
      : (more && !fresh.length ? 'Mình đã gợi ý hết các món phù hợp. ' : '') +
        'Mình chọn ' +
        top.name.toLowerCase() +
        ' nhé. ' +
        top.detail
  return {
    reply,
    tags,
    ideas,
    context: {
      ...state,
      ideas,
      seenIdeas: [...(fresh.length ? seen : []), ...ideas.map((d) => d.key)],
    },
  }
}
