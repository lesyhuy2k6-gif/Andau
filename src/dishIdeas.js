// Resolve meal ideas independently of shop availability. A local suggestion is
// never proof of a menu, opening time, price, or an allergy-safe preparation.
import { catalog, byName, topicLabels } from './dishCatalog.js'
import { excludes } from './assistant.js'

const contains = (s, t) => (' ' + s + ' ').includes(' ' + t + ' ')
const topicKeys = Object.keys(topicLabels).sort((a, b) => b.length - a.length)
const methods = [
  ['nuong', /\bnuong\b/],
  ['hap', /\bhap\b/],
  ['kho', /\bkho(?: to)?\b/],
  ['chien', /\b(chien|ran)\b/],
  ['xao', /\bxao\b/],
  ['lau', /\blau\b/],
  ['rang', /\brang\b/],
  ['luoc', /\bluoc\b/],
  ['ap-chao', /\bap chao\b/],
]
const specificCuts = {
  'muc hap': 'muc',
  'muc nuong': 'muc',
  'muc xao': 'muc',
  'muc chien': 'muc',
  'ca kho': 'ca',
  'ca chien': 'ca',
  'ca hap': 'ca',
  'ca nuong': 'ca',
  'ga nuong': 'ga',
  'ga luoc': 'ga',
  'canh chua ca': 'ca',
  'com rang trung': 'trung',
}
const exactAliases = {
  'com rang trung': 'com chien trung',
  'canh chua ca': 'canh chua ca loc',
}
const otherFood =
  /\b(ca phe|tra sua|nuoc ep|uong|cafe|chill|sinh to|dac san|dia phuong|mon ngot|trang mieng|pho|bun|banh|com|sushi|che|kem|pizza|mi|xoi|nem|banh mi|tat ca cac mon|bo loc mon|gi cung duoc|di choi|di dau)\b/
const placeWords =
  /\b(quan|nha hang|dia chi|duong di|chi duong|o dau|cho nao|noi nao|gan nhat|sdt|so dien thoai|hotline|goi dien|mo cua|con ban|cho ban|noi ban|co ban|ban o|tim noi|tim cho|wifi|gan day|quanh day|gan toi|gan nha|gan cho|gan vincom|gan bao tang|an dau|dau ban|dau ngon)\b/
const moreWords =
  /\b(mon (?:gi |nao )?khac|doi mon|khac nua|con gi|con mon|goi y (?:gi )?khac|them mon|xem them|doi cai khac|them nua|doi khac|khac khong|khac di|tiep di|goi y them)\b/
const questionWords =
  /\b(mon gi|mon nao|an gi|nen an|muon an|them an|thich an|che bien|lam mon|an mon|chon giup|goi y|tu van|nau gi|nau mon|lam gi|mon an|goi mon|mon co|an cai gi|mon tu)\b/
const detailWords =
  /\b(mon nay|mon do|mon ay|mon vua goi y|cai nay|cai do|thanh phan|nguyen lieu|tai sao|vi sao|co gi trong|mon tren|vi the nao|nhu the nao|gom gi|co gi$|lam tu gi)\b/
const priceWords =
  /\b(gia bao nhieu|gia the nao|may tien|bao nhieu tien|bao nhieu mot phan|gia mon|gia cua mon|gia sao|bao nhieu tien|gia nhieu|re nhat|re hon|mac khong|dat khong|bao tien)\b|^(?:gia|bao nhieu)$/
const tagsFor = (next, plan) =>
  [
    next.people > 1 && next.people + ' người',
    next.max &&
      'Chưa xác minh giá trong mức ' +
        next.max +
        'k' +
        (next.people > 1 ? (next.perHead ? '/người' : ' cả nhóm') : ''),
    plan.veg && 'Món chay',
    plan.avoid.length &&
      'Tránh ' + plan.avoid.join(', ').toLowerCase() + '. Hỏi quán về thành phần và tiếp xúc chéo.',
  ].filter(Boolean)

function focusOf(explicit, positive, raw, previous) {
  if (explicit === 'thit nuong') return 'thit'
  if (explicit === 'do nuong') return 'style'
  if (Object.hasOwn(specificCuts, explicit)) return specificCuts[explicit]
  if (Object.hasOwn(topicLabels, explicit)) return explicit
  if (explicit) return ''
  if (/\b(chay)\b/.test(positive) && !/\bkhong chay\b/.test(raw) && questionWords.test(raw))
    return 'chay'
  if (
    !previous &&
    /\b(mon nuoc|mon nong|cay|mon nuong|do nuong|mon chien|do chien|mon xao|mon hap|thanh dam|it dau mo|healthy|mon mat|mat mat|thanh mat|an mat|nao mat|do mat|mon canh|do chua|vi chua|mon chua|mon nao chua|it dau|giam can)\b/.test(
      raw,
    )
  )
    return 'style'
  return ''
}

export function dishIdeas({
  text,
  positive,
  raw,
  explicit,
  context,
  plan,
  next,
  prefs,
  index,
  ordinal,
  named,
  group,
  avoidMethods,
  hasExclusions,
  hasLocation,
  hasBudget,
}) {
  if (named) return
  const prior = context.ideas || []
  const list = context.ideaList || prior
  const more = moreWords.test(raw)
  const one = /\b(chon (giup|ho)|chot|(?:mot|1) mon)\b/.test(raw)
  const price = priceWords.test(raw)
  const detail = detailWords.test(raw)
  const venue =
    placeWords.test(raw) ||
    hasLocation ||
    /\b(dang mo|con mo|dang hoat dong|do xe|de xe|gui xe|quanh|gan do|trong vong)\b/.test(raw) ||
    (next.hour != null && /\d+(?:h| gio)\b/.test(raw))
  const withRice = /\b(?:(?:an|dung) (?:kem |chung )?(?:voi |cung )?|voi |kem |cung )com\b/.test(
    raw,
  )
  const fillet = /\b(it xuong|phi le|file ca|ca file)\b/.test(raw)
  const bones = /\b(?:co|nhieu) xuong(?: khong)?\b/.test(raw)
  const fixed = byName.get(exactAliases[explicit] || explicit)
  const known = fixed && list.find((d) => d.key === fixed.key)
  const previous = ordinal ? list[index] : prior[0]
  const checksIngredient =
    /^(?:trong )?(?:(?:mon|cai) (?:nay|do|ay) )?(?:co|chua|co chua) (?:thit )?(?:tom|ca|muc|cua|bo|ga|heo|trung|dau phong|lac|sua|hanh|ot|nam|hai san)(?: trong do)? khong$/.test(
      raw,
    )
  const pointed =
    ordinal ||
    detail ||
    price ||
    /\b(cay khong|co xuong khong|gom gi)\b/.test(raw) ||
    /\b(cho nay|o dau|co (?:cay|ngon|gi|xuong) khong)\b/.test(raw)
  const newRequest =
    /\b(an gi|mon gi|mon nao|quan gi|gi cung duoc|tat ca cac mon|di dau|di choi|bo loc mon)\b/.test(
      raw,
    ) || otherFood.test(raw)
  const refer =
    prior.length &&
    !more &&
    !known &&
    (checksIngredient ||
      (!explicit && (pointed || (venue && !newRequest))) ||
      ((ordinal || detail) && /\bco .+ khong\b/.test(raw)))
  if (refer && !previous)
    return {
      reply: 'Danh sách vừa rồi có ' + list.length + ' món. Bạn chọn lại số thứ tự nhé.',
      blocked: true,
      context,
    }
  if (venue) {
    if (refer && !explicit) return { searchKey: previous.key }
    return
  }
  const selected = known || (refer ? previous : null)
  const question = questionWords.test(raw)
  const direct = focusOf(explicit, positive, raw, prior.length)
  const method = methods.find(([, pattern]) => pattern.test(positive))?.[0]
  const light = /\b(an nhe|nhe bung|mon nhe|nhe nhang|an vat|nham nhi)\b/.test(positive)
  const filling = /\b(an no|bua chinh|an sang|an trua|an toi|chac bung|no|gia re|tiet kiem)\b/.test(
    positive,
  )
  const wantsSoup = /\b(mon nuoc|mon nong|do nong|nhieu nuoc|nuoc dung)\b/.test(positive)
  const fresh = /\b(mat mat|mon mat|thanh mat|an mat|nao mat|do mat)\b/.test(positive)
  const lean = /\b(it dau|it mo|thanh dam|healthy|giam can)\b/.test(positive)
  const sour = /\b(do chua|vi chua|mon chua|nao chua|nau chua|canh chua)\b/.test(positive)
  const spicy = /\b(cay|sa te)\b/.test(positive)
  const refine =
    !!prior.length &&
    !explicit &&
    (!otherFood.test(raw) || withRice) &&
    (more ||
      refer ||
      one ||
      group ||
      withRice ||
      fillet ||
      hasExclusions ||
      avoidMethods.length ||
      method ||
      light ||
      filling ||
      spicy ||
      wantsSoup ||
      fresh ||
      lean ||
      sour ||
      hasBudget ||
      /\bbo gioi han gia\b/.test(text))
  if (!selected && !refine && !direct && !fixed) return
  if (
    !selected &&
    !refine &&
    /\b(mon nay|quan nay|mon do|quan do|thanh phan|nguyen lieu)\b/.test(raw) &&
    context.items?.length
  )
    return
  // Preserve explicit venue searches and existing named-dish matches.
  if (!selected && !refine) {
    if (
      /\b(tim|co ban|dia diem|sdt|quan|gan|km|quanh)\b/.test(raw) &&
      !/\b(goi y|mon gi|an gi|mon nao|tim mon (?:an )?(?:co|tu))\b/.test(raw)
    )
      return
    if (fixed && !question && !/\b(them|thich|gioi thieu|an thu)\b/.test(raw) && !price && !detail)
      return
    if (direct === 'muc' && !question && /\b(gia|duoi|tim|tren|trong)\b/.test(raw)) return
    if (direct === 'luon' && !question && !/\b(thu|an|them) luon\b/.test(raw)) return
    if (direct === 'chay' && !question) return
    if (
      !fixed &&
      direct &&
      !['style', 'chay'].includes(direct) &&
      /\b(bun|pho|banh|com|mi|xoi|tra sua|ca phe|nuoc ep|sushi)\b/.test(raw) &&
      !question &&
      !withRice
    )
      return
  }
  // An explicit change of diet supersedes the previous subject. Do not
  // blindly keep searching for the food that was just excluded.
  if (
    refine &&
    !selected &&
    hasExclusions &&
    catalog
      .filter((d) => d.topics.includes(context.key))
      .every((d) => excludes(d.ingredients, plan.avoid))
  )
    return
  const target = selected || fixed
  const topic = selected ? context.key : direct || fixed?.topics[0] || context.key
  if (!topic) return
  const state = {
    ...next,
    key: topic,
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
  const stop = (reply) => ({
    reply,
    blocked: true,
    context: { ...state, key: '' },
    follow: ['Tất cả các món', 'Bắt đầu lại'],
  })
  const label = topicLabels[topic] || ''
  const seq = refine && !target ? context.ideaFilter || {} : {}
  const filters = {
    rice: withRice || seq.rice,
    fillet: fillet || seq.fillet,
    sour: sour || seq.sour,
    soupOnly: /\bmon canh\b/.test(positive) || seq.soupOnly,
    skip: [...new Set([...(seq.skip || []).filter((m) => m !== method), ...avoidMethods])],
    method: method || (avoidMethods.includes(seq.method) ? '' : seq.method),
    spicy: !plan.avoid.includes('Đồ cay') && (spicy || seq.spicy),
    soup: wantsSoup || (!method && seq.soup),
    fresh: fresh || seq.fresh,
    lean: lean || seq.lean,
    style: light
      ? 'nhe'
      : filling
        ? 'no'
        : seq.style || (next.people > 1 ? 'nhom' : next.max ? 'no' : ''),
  }
  // When multiple ingredients are requested, require all of them unless the
  // user explicitly requested alternatives. Do not count a possible allergen.
  const also = topicKeys.filter(
    (k) =>
      k !== topic &&
      contains(positive, k) &&
      (!k.startsWith(topic + ' ') || k === 'ca chua') &&
      (!topic.startsWith(k + ' ') || topic === 'ca chua') &&
      !['thit', 'chay', 'hai san'].includes(k) &&
      (k !== 'luon' || /\b(?:va|hoac|voi) luon\b/.test(positive)),
  )
  const combined = /\b(va|hoac|hay|kem|voi|ca hai|vua co)\b/.test(positive)
    ? also
    : seq.combined || []
  const either = /\b(hoac|hay)\b/.test(positive) || (seq.either && !also.length)
  filters.combined = combined
  filters.either = either
  const eligible = catalog.filter((d) => {
    if (
      prefs.hidden.includes(d.id) ||
      (prefs.hidden.includes(5) && d.topics.includes('hai san')) ||
      (plan.veg && !d.topics.includes('chay')) ||
      excludes(d.ingredients, plan.avoid)
    )
      return false
    if (filters.skip.some((m) => d.facets.includes(m))) return false
    if (target) return d.key === target.key
    const matches = topic === 'style' || d.topics.includes(topic)
    if (
      either
        ? !(matches || combined.some((k) => d.topics.includes(k)))
        : !(matches && combined.every((k) => d.topics.includes(k)))
    )
      return false
    return (
      (!filters.method || d.facets.includes(filters.method)) &&
      (!filters.rice || d.facets.includes('com')) &&
      (!filters.fillet || d.facets.includes('phi-le')) &&
      (!filters.sour || d.facets.includes('chua')) &&
      (!filters.soupOnly || d.key.startsWith('canh ')) &&
      (!filters.soup || d.facets.includes('nuoc')) &&
      (!filters.spicy || d.facets.includes('cay')) &&
      (!filters.fresh || d.facets.includes('mat')) &&
      (!filters.lean || d.facets.includes('it-dau'))
    )
  })
  if (!eligible.length) {
    const stopFor = plan.veg
      ? 'Bạn đang chọn ăn chay. '
      : plan.avoid.length
        ? 'Bạn đang tránh ' + plan.avoid.join(', ').toLowerCase() + '. '
        : ''
    return stop(
      stopFor +
        'Mình chưa có món' +
        (label ? ' ' + label : '') +
        ' nào khớp đủ điều kiện. Bạn thử đổi nguyên liệu hoặc cách chế biến nhé.',
    )
  }
  const seen = more && !explicit ? context.seenIdeas || [] : []
  const unseen = eligible.filter((d) => !seen.includes(d.key))
  const pool = unseen.length ? unseen : eligible
  // Favour dishes named for the ingredient over mixed dishes. Spread
  // broad requests across different proteins instead of returning one family.
  const family = (d) => (d.topics.includes('ca') ? 'ca' : d.topics[0])
  const score = (d) =>
    8 * Number(d.facets.includes(filters.style)) +
    4 * Number(!!filters.method && contains(d.key, filters.method)) +
    2 * Number(d.topics[0] === topic && !['ca', 'hai san'].includes(topic)) +
    Number(!['ca', 'hai san'].includes(topic) && contains(d.key, topic))
  pool.sort((a, b) => score(b) - score(a))
  const cap = one ? 1 : /\b(hai|2) mon\b/.test(raw) ? 2 : 3
  const ideas = []
  if (either && combined.length) {
    for (const key of [topic, ...combined]) {
      const d = pool.find((candidate) => candidate.topics.includes(key))
      if (d && !ideas.includes(d) && ideas.length < cap) ideas.push(d)
    }
  }
  const diversity = topic === 'style' || topic === 'thit'
  if (diversity)
    for (const d of pool) {
      if (!ideas.some((old) => family(old) === family(d))) ideas.push(d)
      if (ideas.length === cap) break
    }
  for (const d of pool) {
    if (ideas.length === cap) break
    if (!ideas.includes(d)) ideas.push(d)
  }
  const top = ideas[0]
  const caution = ' Hỏi quán về thành phần nếu bạn bị dị ứng.'
  const subject = top.name[0].toLowerCase() + top.name.slice(1)
  let reply = 'Mình chọn ' + subject + ' nhé. ' + top.detail
  if (price)
    reply =
      'Mình chưa có giá thực đơn cho ' +
      subject +
      '. Bạn hỏi giá theo phần hoặc theo cân trước khi gọi nhé.'
  else if (target) {
    reply = top.name + ' · ' + top.detail
    if (checksIngredient) {
      const part = raw.match(
        /(?:co |chua )(?:thit )?(tom|ca|muc|cua|bo|ga|heo|trung|dau phong|lac|sua|hanh|ot|nam|hai san)\b/,
      )?.[1]
      const ingredient =
        { lac: 'Đậu phộng', 'dau phong': 'Đậu phộng', sua: 'Sữa', hanh: 'Hành', ot: 'Đồ cay' }[
          part
        ] || topicLabels[part]
      const label = ingredient?.toLowerCase()
      const mentions = top.ingredients.some((t) => t.toLowerCase().replace(/^thịt /, '') === label)
      reply =
        top.name +
        (mentions ? ' có thể có ' : ' chưa rõ có ') +
        label +
        (mentions ? '.' : ' hay không.') +
        caution
    } else if (/\b(co cay|cay khong)\b/.test(raw))
      reply =
        top.name +
        (top.facets.includes('cay')
          ? ' thường có vị cay.'
          : ' thường không cay. Bạn có thể dặn quán để riêng ớt.')
    else if (/\b(thanh phan|nguyen lieu|co gi|co .+ khong)\b/.test(raw))
      reply +=
        ' Thành phần có thể có ' +
        top.ingredients
          .filter((x) => x !== 'Hải sản')
          .join(', ')
          .toLowerCase() +
        '.' +
        caution
  } else if (more)
    reply =
      (unseen.length ? 'Đổi sang ' : 'Mình đã gợi ý hết các món phù hợp. Bạn có thể xem lại ') +
      subject +
      ' nhé. ' +
      top.detail
  if (bones || filters.fillet || (selected && context.ideaFilter?.fillet))
    reply +=
      ' Mình chưa thể xác nhận món đã lọc hết xương. Bạn nên dặn quán lọc kỹ và kiểm tra lại trước khi ăn.'
  const action = topic === 'hai san' && !target ? 'Tìm quán hải sản' : 'Tìm quán bán ' + subject
  return {
    reply,
    tags: tagsFor(next, plan),
    ideas,
    follow: [
      ...(eligible.length > ideas.length || !!target ? ['Gợi ý món khác'] : []),
      action,
      'Tất cả các món',
    ],
    context: {
      ...state,
      ideas,
      ideaList: selected ? list : ideas,
      ideaFilter: selected ? context.ideaFilter : filters,
      seenIdeas: [
        ...new Set([
          ...(selected ? context.seenIdeas || [] : unseen.length ? seen : []),
          ...ideas.map((d) => d.key),
        ]),
      ],
    },
  }
}
