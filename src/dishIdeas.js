// Resolve meal ideas independently of shop availability. A local suggestion is
// never proof of a menu, opening time, price, or an allergy-safe preparation.
import { catalog, byName, topicLabels } from './dishCatalog.js'
import { recipeFor } from './kitchen.js'
import { excludes } from './assistant.js'
import { fitsSeafood, onlyTag } from './seafood.js'
import { mealRequest, coverMeal, joinNames, trainTaste } from './mealMatch.js'

const contains = (s, t) => (' ' + s + ' ').includes(' ' + t + ' ')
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
    plan.seafoodOnly && onlyTag(plan.seafoodOnly),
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
  const request = mealRequest(raw, context)
  const personal =
    /\b(?:goi y hop gu|mon hop gu|mon giong gu|goi y theo luot thich|dua vao mon da thich|theo gu vua chon|theo gu trong chat)\b/.test(
      raw,
    )
  const votes = prefs.dishVotes || {}
  const prior = context.ideas || []
  const list = context.ideaList || prior
  const timeMatch = raw.match(/\b(\d{1,3})\s*(?:phut|ph|p)\b/)
  const tight = /\b(?:duoi|chua den) \d+\s*(?:phut|ph|p)\b/.test(raw)
  const quick =
    (!!timeMatch && !/\b(di bo|xe may|o to|den quan|di chuyen|quay lai|nghi chan)\b/.test(raw)) ||
    /\b(?:nau nhanh|nhanh nhat|ton it thoi gian|kip gio)\b/.test(raw)
  const cooking =
    /\b(cach (?:nau|lam|che bien)|cong thuc|huong dan (?:nau|lam)|nau the nao|nau nhu (?:the )?nao|lam nhu (?:the )?nao|nau sao|lam sao de nau|tu nau|lam the nao|nau mon (?:so |thu )?(?:mot|hai|ba|[123]|nay|do)|cac buoc|can mua gi|can chuan bi gi|danh sach di cho)\b/.test(
      raw,
    ) ||
    !!(
      group &&
      context.cookingKey &&
      !explicit &&
      !request.multiple &&
      !/\b(an gi|doi mon|mon khac|tim quan|di dau)\b/.test(raw)
    )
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
  const namedDish = byName.get(exactAliases[explicit] || explicit)
  const fixed =
    request.multiple && !request.wanted.every((k) => namedDish?.topics.includes(k))
      ? null
      : namedDish
  const known = fixed && list.find((d) => d.key === fixed.key)
  const previous = ordinal ? list[index] : prior[0]
  const ingredientQuestion = raw.replace(
    /^(?:trong )?(?:mon|cai) (?:thu |so )?(?:mot|hai|ba|dau tien|cuoi|[123]) /,
    '',
  )
  const checksIngredient =
    /^(?:trong )?(?:(?:mon|cai) (?:nay|do|ay) )?(?:co|chua|co chua) (?:thit )?(?:tom|ca|muc|cua|bo|ga|heo|trung|dau phong|lac|sua|hanh|ot|nam|hai san)(?: trong do)? khong$/.test(
      ingredientQuestion,
    )
  const pointed =
    ordinal ||
    cooking ||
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
    if (refer && !explicit && !(/\bca hai\b/.test(raw) && context.ideaFilter?.split))
      return { searchKey: previous.key }
    if (/\bca hai\b/.test(raw) && context.ideaFilter?.split && !explicit) {
      const names = prior.map((d) => d.name.toLowerCase()).join(' và ')
      return {
        reply:
          'Mình chưa có thực đơn xác nhận một quán bán cả ' +
          names +
          '. Bạn có thể tìm riêng từng món.',
        context,
        follow: prior.map((d) => 'Tìm quán bán ' + d.name.toLowerCase()),
      }
    }
    if (request.multiple && !fixed && !request.either) {
      const names = joinNames(request.wanted)
      if (plan.veg || plan.avoid.length)
        return {
          reply:
            'Mình chưa xác minh được quán có ' +
            names +
            ' và đáp ứng khẩu vị bạn đã chọn. Hãy hỏi quán về thành phần trước khi đặt.',
          blocked: true,
          context,
          follow: ['Gợi ý món có ' + names, 'Bắt đầu lại'],
        }
      return {
        reply:
          'Mình chưa có thực đơn xác nhận quán phục vụ cả ' +
          names +
          ' quanh mốc này. Bạn có thể xem gợi ý món trước.',
        search: names,
        empty: true,
        context: { ...next, items: [], leads: [], key: '' },
        follow: ['Gợi ý món có ' + names, 'Tất cả các món'],
      }
    }
    return
  }
  const selected = known || (refer ? previous : null)
  const question = cooking || questionWords.test(raw)
  const carry = !!context.ideaFilter && !explicit && (personal || quick)
  const direct = carry
    ? context.key
    : personal || (quick && !explicit)
      ? 'style'
      : request.multiple || request.inherit
        ? request.wanted[0]
        : focusOf(explicit, positive, raw, prior.length)
  const method = methods.find(([, pattern]) => pattern.test(positive))?.[0]
  const light = /\b(an nhe|nhe bung|mon nhe|nhe nhang|an vat|nham nhi)\b/.test(positive)
  const filling = /\b(an no|bua chinh|an sang|an trua|an toi|chac bung|no|gia re|tiet kiem)\b/.test(
    positive,
  )
  const wantsSoup =
    plan.keepSoup || /\b(mon nuoc|mon nong|do nong|nhieu nuoc|nuoc dung)\b/.test(positive)
  const fresh = /\b(mat mat|mon mat|thanh mat|an mat|nao mat|do mat)\b/.test(positive)
  const lean = /\b(it dau|it mo|thanh dam|healthy|giam can)\b/.test(positive)
  const sour = /\b(do chua|vi chua|mon chua|nao chua|nau chua|canh chua)\b/.test(positive)
  const spicy = /\b(cay|sa te)\b/.test(positive)
  const refine =
    !!prior.length &&
    !personal &&
    !request.inherit &&
    !explicit &&
    (!otherFood.test(raw) || withRice) &&
    (more ||
      refer ||
      quick ||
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
  if (!selected && !refine && !direct && !fixed) {
    if (cooking && !explicit && !prior.length)
      return {
        reply: 'Bạn muốn nấu món nào? Cho mình biết vài nguyên liệu đang có và số người ăn nhé.',
        follow: ['Cách nấu bún bò giò heo', 'Cách nấu cá kho tộ', 'Cách nấu đậu hũ sốt cà chua'],
        context,
        clarify: true,
      }
    return
  }
  if (
    !selected &&
    !refine &&
    /\b(mon nay|quan nay|mon do|quan do|thanh phan|nguyen lieu)\b/.test(raw) &&
    context.items?.length
  )
    return
  // Preserve explicit venue searches and existing named-dish matches.
  if (!selected && !refine && !request.multiple && !personal && !quick) {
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
  const target = selected || fixed
  const maySuggest = (d) =>
    !prefs.hidden.includes(d.id) &&
    !(prefs.hidden.includes(5) && d.topics.includes('hai san')) &&
    (!plan.veg || d.topics.includes('chay')) &&
    fitsSeafood(d, plan.seafoodOnly) &&
    !excludes(d.ingredients, plan.avoid)
  const keep = (refine || request.inherit || carry) && !target
  const seq = keep ? context.ideaFilter || {} : {}
  let topic = selected ? context.key : direct || fixed?.topics[0] || context.key
  let wanted =
    request.multiple || request.inherit
      ? request.wanted
      : seq.wanted || (topic && topic !== 'style' ? [topic] : [])
  if ((refine || request.inherit) && hasExclusions && !selected && wanted.length) {
    wanted = wanted.filter((k) => catalog.some((d) => d.topics.includes(k) && maySuggest(d)))
    if (!wanted.length) return
    topic = wanted[0]
  }
  if (!topic) return
  const either =
    wanted.length > 1 && (request.multiple || request.switchMode ? request.either : !!seq.either)
  const split =
    wanted.length > 1 && (request.split || (!request.multiple && !request.switchMode && seq.split))
  const label = joinNames(wanted, either) || topicLabels[topic] || ''
  const state = {
    ...next,
    soup: false,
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
  const filters = {
    wanted,
    either,
    split,
    personal: personal || seq.personal,
    quick: quick || seq.quick,
    minutes: timeMatch && quick ? Number(timeMatch[1]) : seq.minutes,
    tight: timeMatch ? tight : seq.tight,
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
  const model = trainTaste(votes)
  if (personal && !model.learned)
    return stop(
      'Bạn bấm Thích hoặc Không hợp bên cạnh một món trước nhé. Mình sẽ dùng lựa chọn đó để gợi ý trong cuộc trò chuyện này.',
    )
  const candidates = catalog.filter((d) => {
    if (!maySuggest(d)) return false
    if (filters.skip.some((m) => d.facets.includes(m))) return false
    if (
      filters.quick &&
      (!recipeFor(d.key) ||
        (filters.minutes != null &&
          (filters.tight
            ? recipeFor(d.key).minutes >= filters.minutes
            : recipeFor(d.key).minutes > filters.minutes)))
    )
      return false
    if (target) return d.key === target.key
    if (cooking && !recipeFor(d.key)) return false
    if (votes[d.key] === -1 || (filters.personal && votes[d.key] === 1)) return false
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
  const eligible = candidates.filter(
    (d) =>
      target ||
      !wanted.length ||
      (either
        ? wanted.some((k) => d.topics.includes(k))
        : wanted.every((k) => d.topics.includes(k))),
  )
  const seen = more && !explicit ? context.seenIdeas || [] : []
  const unseen = eligible.filter((d) => !seen.includes(d.key))
  const pool = unseen.length ? unseen : eligible
  // Favour dishes named for the ingredient over mixed dishes. Spread
  // broad requests across different proteins instead of returning one family.
  const family = (d) => (d.topics.includes('ca') ? 'ca' : d.topics[0])
  const score = (d) =>
    (filters.quick ? -12 * recipeFor(d.key).minutes : 0) +
    (model.learned ? 6 * model.score(d) : 0) +
    (wanted.length > 1
      ? 0
      : 2 * Number(d.topics[0] === topic && !['ca', 'hai san'].includes(topic)) +
        Number(!['ca', 'hai san'].includes(topic) && contains(d.key, topic))) +
    8 * Number(d.facets.includes(filters.style)) +
    4 * Number(!!filters.method && contains(d.key, filters.method))
  if (
    (!eligible.length || split) &&
    !target &&
    !either &&
    wanted.length > 1 &&
    !request.hard &&
    !one &&
    !filters.quick &&
    !cooking
  ) {
    const rank = (d) => score(d) - (seen.includes(d.key) ? 10 : 0)
    const pair = coverMeal(candidates, wanted, rank)
    if (pair.length) {
      return {
        reply:
          (split
            ? 'Mình tách ' + label + ' thành '
            : 'Mình chưa có một món dùng đủ ' + label + '. Bạn có thể ghép ') +
          pair.length +
          ' món riêng nhé. ' +
          pair
            .map(
              (d) => d.name + ' có ' + joinNames(wanted.filter((k) => d.topics.includes(k))) + '.',
            )
            .join(' '),
        tags: tagsFor(next, plan),
        ideas: pair,
        split: true,
        follow: [
          'Gợi ý món khác',
          'Tìm quán bán ' + pair[0].name.toLowerCase(),
          eligible.length ? 'Gộp chung' : 'Tất cả các món',
        ],
        context: {
          ...state,
          ideas: pair,
          ideaList: pair,
          ideaFilter: { ...filters, split: true },
          seenIdeas: [...new Set([...seen, ...pair.map((d) => d.key)])],
        },
      }
    }
  }
  if (!eligible.length || split) {
    const why = plan.veg
      ? 'Bạn đang chọn ăn chay. '
      : plan.avoid.length
        ? 'Bạn đang tránh ' + plan.avoid.join(', ').toLowerCase() + '. '
        : ''
    const alternatives = wanted.filter((k) => candidates.some((d) => d.topics.includes(k)))
    if (filters.quick) {
      const bound =
        filters.minutes != null
          ? (filters.tight ? ' dưới ' : ' trong ') + filters.minutes + ' phút'
          : ''
      const noTime = stop(
        why +
          'Mình chưa có công thức' +
          (label ? ' ' + label : '') +
          ' phù hợp' +
          bound +
          '. Bạn có thể tăng thời gian hoặc đổi nguyên liệu.',
      )
      noTime.context = { ...state, ideaFilter: filters }
      noTime.follow =
        filters.minutes != null && filters.minutes < 60
          ? ['Nấu trong 60 phút', 'Bắt đầu lại']
          : noTime.follow
      return noTime
    }
    const result = stop(
      why +
        'Mình chưa có ' +
        (split ? 'đủ món riêng cho ' : 'món ') +
        (label || 'ăn') +
        ' khớp đủ điều kiện.',
    )
    if (wanted.length > 1 && alternatives.length) {
      const choices = alternatives.slice(0, 2).map((k) => 'Gợi ý món ' + joinNames([k]))
      if (request.hard && coverMeal(candidates, wanted, score).length)
        choices.unshift('Tách thành hai món')
      result.follow = [...choices, 'Bắt đầu lại']
      result.context = { ...state, ideaFilter: filters }
      result.reply += ' Bạn có muốn thử ' + joinNames(alternatives, true) + ' riêng không?'
    }
    return result
  }
  pool.sort((a, b) => score(b) - score(a))
  const cap = one || cooking ? 1 : /\b(hai|2) mon\b/.test(raw) ? 2 : 3
  const ideas = []
  if (either) {
    for (const key of wanted) {
      const d =
        pool.find(
          (candidate) =>
            candidate.topics.includes(key) &&
            !wanted.some((k) => k !== key && candidate.topics.includes(k)),
        ) || pool.find((candidate) => candidate.topics.includes(key))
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
    if (ideas.length >= cap) break
    if (!ideas.includes(d)) ideas.push(d)
  }
  const top = ideas[0]
  const caution = ' Hỏi quán về thành phần nếu bạn bị dị ứng.'
  const subject = top.name[0].toLowerCase() + top.name.slice(1)
  let reply = plan.seafoodOnly
    ? 'Bạn thử ' + subject + ' nhé. ' + top.detail
    : 'Mình chọn ' + subject + ' nhé. ' + top.detail
  if (price)
    reply =
      'Mình chưa có giá thực đơn cho ' +
      subject +
      '. Bạn hỏi giá theo phần hoặc theo cân trước khi gọi nhé.'
  else if (target) {
    reply = top.name + ' · ' + top.detail
    if (checksIngredient) {
      const part = ingredientQuestion.match(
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
  if (!price && !target && !more && wanted.length > 1) {
    reply =
      (either
        ? 'Với ' + label + ', bạn thử '
        : 'Muốn có cả ' + label + ' trong cùng một món, bạn thử ') +
      subject +
      ' nhé. ' +
      top.detail
  }
  if (target && request.multiple && /\bco .+ khong\b/.test(raw)) {
    const matches = request.wanted.every((k) => top.topics.includes(k))
    reply =
      top.name +
      (matches ? ' trong gợi ý này có cả ' : ' chưa có đủ thông tin để xác nhận có cả ') +
      joinNames(request.wanted) +
      '. ' +
      top.detail +
      caution
  }
  if (filters.quick && !target && !price) {
    reply =
      top.name + ' mất khoảng ' + recipeFor(top.key).minutes + ' phút cho hai phần. ' + top.detail
  }
  if (!target && model.learned && !price) {
    const neighbor = model.similarTo(top)
    if (neighbor && model.score(top) > 0)
      reply += ' Món này hợp với gu bạn đã chọn ở món ' + neighbor.name.toLowerCase() + '.'
    else if (filters.personal)
      reply += ' Mình đã tính đến các món bạn đánh dấu trong cuộc trò chuyện này.'
  }
  if (bones || filters.fillet || (selected && context.ideaFilter?.fillet))
    reply +=
      ' Mình chưa thể xác nhận món đã lọc hết xương. Bạn nên dặn quán lọc kỹ và kiểm tra lại trước khi ăn.'
  const recipe = cooking && recipeFor(top.key)
  if (cooking) {
    reply = recipe
      ? 'Mình gợi ý cách nấu ' +
        subject +
        ' tại nhà. Bạn có thể đổi số người và tích những thứ đã có để lập danh sách đi chợ.'
      : 'Mình chưa có công thức định lượng cho ' + subject + '. ' + top.detail
  }
  const action = topic === 'hai san' && !target ? 'Tìm quán hải sản' : 'Tìm quán bán ' + subject
  return {
    reply,
    tags: [
      ...(filters.soup && plan.seafoodOnly ? ['Món nước'] : []),
      ...tagsFor(next, plan),
    ].filter((t) => !recipe || !/^\d+ người$/.test(t)),
    recipe: recipe || undefined,
    quick: filters.quick,
    ideas,
    follow: [
      ...(eligible.length > ideas.length || !!target ? ['Gợi ý món khác'] : []),
      action,
      wanted.length === 2 && !either && !target && coverMeal(candidates, wanted, score).length
        ? 'Tách thành hai món'
        : 'Tất cả các món',
    ],
    context: {
      ...state,
      cookingKey: recipe ? top.key : undefined,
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
