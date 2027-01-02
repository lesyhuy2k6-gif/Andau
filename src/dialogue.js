import { chatWords, ingredientWords, selection, chatBudget } from './vietnamese.js'
import { byName, topicLabels } from './dishCatalog.js'
import { dishIdeas } from './dishIdeas.js'
import { answerSeafood, fitsSeafood, onlyTag, seafoodChange } from './seafood.js'
import {
  explicitFood,
  directMatch,
  foodText,
  askFirst,
  reportIntent,
  servesSoup,
} from './requests.js'
import { checked, parking, openNow, schedule, live, travelMinutes } from './facts.js'
import {
  cities,
  locations,
  unlisted,
  listings,
  normalize,
  distance,
  km,
  price,
  restrictions,
} from './data.js'
import {
  accepts,
  contact,
  findPlace,
  interpret,
  intentText,
  cityFor,
  cafeFeatures,
} from './assistant.js'

const clean = (text) =>
  normalize(text)
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
const has = (text, term) => (' ' + text + ' ').includes(' ' + term + ' ')
const dishes = [
  ...new Set(
    listings
      .flat()
      .map((f) => clean(f.name))
      .concat([
        'banh muot',
        'banh beo',
        'banh mi',
        'banh canh',
        'chao canh',
        'bun bo',
        'bun cha',
        'pho',
        'mi quang',
        'sushi',
        'sua da',
        'ca phe',
        'tra sua',
        'com',
        'bun',
        'banh',
        'che',
        'chao',
        'luon',
        'muc',
        'mi',
        'pizza',
        'lau',
        'kem',
        'xoi',
        'ga ran',
        'hamburger',
        'nem',
        'goi cuon',
        'banh xeo',
        'bo kho',
        'vit',
        'hu tieu',
      ]),
  ),
].sort((a, b) => b.length - a.length)
const ingredients = [
  ...restrictions.map((t) => [clean(t), t]),
  ['bo', 'Thịt bò'],
  ['heo', 'Thịt heo'],
  ['lon', 'Thịt heo'],
  ['ga', 'Thịt gà'],
  ['lac', 'Đậu phộng'],
  ['cay', 'Đồ cay'],
]
const slot = { mot: 1, nhat: 1, hai: 2, ba: 3, 'dau tien': 1, dau: 1 }
const priority = (text) => {
  if (/\b(gan nhat|gan hon|gan day|gan toi|di bo)\b/.test(text)) return 'near'
  if (/\b(re|binh dan|tiet kiem|gia thap)\b/.test(text)) return 'cheap'
  return ''
}
export function suggest(text, context, place, radius, prefs) {
  const s = answerSeafood(chatWords(text), context.pendingSeafood)
  const issue = reportIntent(s)
  if (issue >= 0) {
    const which = s.match(/(?:quan|so|thu) (?:thu )?(1|2|3|mot|hai|ba|dau tien)\b/)?.[1]
    const entries = context.items?.length ? context.items : context.leads || []
    const target = entries[which ? (slot[which] || +which) - 1 : 0]
    if (!target || (!which && entries.length > 1 && !/quan nay|quan dau|quan do/.test(s)))
      return {
        reply: entries.length
          ? 'Bạn muốn bỏ quán nào trong danh sách vừa rồi? Hãy chọn bên dưới.'
          : 'Bạn mở chi tiết quán rồi chọn Báo sai thông tin để ẩn địa điểm đó nhé.',
        items: [],
        reports: entries,
        issue,
        center: place,
        context,
        range: radius,
        blocked: true,
      }
    return {
      reply:
        'Mình đã bỏ ' +
        target.shop +
        ' khỏi lượt tìm tiếp theo. Bạn có thể ẩn quán trên thiết bị này để tránh gặp lại.',
      items: [],
      reports: [target],
      issue,
      center: place,
      range: radius,
      blocked: true,
      context: {
        ...context,
        excludedShops: [...new Set([...(context.excludedShops || []), target.key])],
        items: entries.filter((f) => f.key !== target.key),
        choiceList: undefined,
        leads: [],
      },
    }
  }
  if (/^(bat dau lai|lam lai|xoa bo loc|bo het bo loc|tim lai tu dau)$/.test(s))
    return {
      reply: 'Mình đã xóa điều kiện trong cuộc trò chuyện. Khẩu vị đã lưu vẫn được giữ.',
      context: {},
      center: place,
      range: radius,
      items: [],
      blocked: true,
    }
  const { group, people, amount, perHead } = chatBudget(text, context, s)
  const car = /\b(cho (de|dau|gui) xe|bai (do|dau|giu|gui) xe|do xe|parking)\b/.test(s)
  const park = /\b(bo qua|khong can|bo) (cho |bai )?(de |do |dau |gui )?xe\b/.test(s)
    ? false
    : car || !!context.park
  const requireOpen = /\b(khong can mo|bo loc gio)\b/.test(s)
    ? false
    : /\b(dang mo|con mo|mo bay gio|mo gio nay|mo cua gio nay|mo cua bay gio|mo luc nay|quan (?:an )?nao (?:con |dang )?mo cua|quan gi mo cua|(?:tim|kiem) quan mo cua)\b/.test(
        s,
      ) || !!context.requireOpen
  const mode = /\bdi bo\b/.test(s)
    ? 'walking'
    : /\b(o to|taxi)\b/.test(s)
      ? 'driving'
      : s.includes('xe may')
        ? 'two-wheeler'
        : context.mode || 'two-wheeler'
  const activeOnly = /bo loc hoat dong|khong can xac nhan/.test(s)
    ? false
    : /\b(con hoat dong|con kinh doanh|con ban khong|da xac minh|dang hoat dong|con ton tai|van hoat dong)\b/.test(
        s,
      ) || !!context.activeOnly
  const h = normalize(text).match(/\b(\d{1,2})\s*(?:h|gio|:)\s*(\d{1,2})?\b/)
  let hour = h
    ? Number(h[1]) * 60 + Number(h[2] || 0)
    : /bo loc gio|bay gio/.test(s)
      ? null
      : (context.hour ?? null)
  if (h && +h[1] < 12 && /gio (toi|chieu)|h (toi|chieu)/.test(s)) hour += 720
  const area = cityFor(s, place.city)
  const found = findPlace(s, area)
  let center = found || (area !== place.city ? locations[area][0] : place)
  const prior = context.items || []
  const afterMeal = /\bca phe\b/.test(s) && /\b(gan quan|sau khi an|an xong|sau bua)\b/.test(s)
  if (afterMeal && prior.length && prior[0].id !== 11 && center === place) {
    const start = prior[0]
    center = {
      type: 'shop',
      point: start.point,
      name: start.shop,
      city: start.city,
      address: start.address,
    }
  }
  const r = normalize(text).match(/\b(\d+(?:[.,]\d+)?)\s*(km|m|kilomet)\b/)
  const asked = r ? Number(r[1].replace(',', '.')) / (r[2] === 'm' ? 1000 : 1) : radius
  const range = asked > 0 && asked <= 20 ? asked : radius
  const out = (reply, items = [], extra = {}) => ({
    reply,
    items,
    center,
    range,
    context,
    ...extra,
  })
  if (
    /^(?:sai roi|khong phai|nham roi|ban hieu sai|tra loi sai|sai y|lac de|khong dung y|khong phai vay|hieu sai roi|khong dung|sai|khong hieu|nham|noi gi vay)$/.test(
      s,
    ) ||
    /\b(hoi mot dang|tra loi mot neo|khong hieu y|khong phai cai do)\b/.test(s)
  )
    return out(
      'Mình hiểu chưa đúng ý bạn. Bạn muốn gợi ý món, tìm quán hay xem thành phần? Bạn có thể nói “món có cá” hoặc “tìm quán bún cá”.',
      [],
      {
        clarify: true,
        localOnly: true,
        follow: ['Món gì có cá?', 'Tìm quán gần đây', 'Bắt đầu lại'],
      },
    )
  if (h && (+h[1] > 23 || +h[2] > 59))
    return out('Bạn nhập lại giờ theo dạng 18h30 nhé.', [], { blocked: true })
  if (
    /\b(gan toi|gan cho toi|quanh toi|gan vi tri (?:cua )?toi)\b/.test(s) &&
    !['gps', 'pin'].includes(place.type)
  )
    return out(
      'Chọn vị trí của bạn hoặc ghim trên bản đồ để mình tính khoảng cách đúng điểm xuất phát.',
      [],
      { choosePlace: true, blocked: true },
    )
  if (
    !found &&
    /\b(gan|quanh|tai) (cho |duong |cong vien |nha tho |truong |khach san |trung tam |bien |ben xe |san bay |ho |ga |cau |vincom|ben cang )/.test(
      s,
    ) &&
    !s.includes(clean(place.name))
  )
    return out(
      'Mình chưa xác định được đúng địa điểm này. Bạn chọn mốc hoặc ghim vị trí để tìm quán xung quanh nhé.',
      [],
      { choosePlace: true, blocked: true },
    )
  if (r && (asked <= 0 || asked > 20))
    return out('Bạn chọn bán kính lớn hơn 0 và tối đa 20 km nhé.')
  if (
    /^(xin chao|xin hello|chao|hello|hi|alo|chao ban|hello ban|hi ban|ban la ai|ban lam duoc gi)$/.test(
      s,
    )
  )
    return out(
      'Chào bạn! Mình có thể tìm món quanh ' +
        center.name +
        ', lọc theo giá và khẩu vị. Bạn thích ăn gì?',
    )
  if (/^(cam on|thanks|thank you|ok|oke)\b/.test(s) && s.split(' ').length < 5)
    return out('Chúc bạn ăn ngon! Khi cần, bạn có thể hỏi mình đường đi hoặc đổi món.')
  if (/^ca$/.test(s) && !/cá/iu.test(text.normalize('NFC')))
    return out('Bạn đang hỏi món cá, cà phê hay món làm từ cà?', [], {
      clarify: true,
      localOnly: true,
      follow: ['Món cá', 'Cà phê', 'Món cà tím'],
    })
  const skipDrinks = /\bbo qua (do uong|cafe|trasua)\b/.test(s)
  const skipCoffee = /\bbo qua (do uong|cafe)\b/.test(s)
  const skipTea = /\bbo qua (do uong|trasua)\b/.test(s)
  const avoidMethods = []
  const clause = s
    // "Không ăn cá chiên" excludes the preparation, whereas "dị ứng cá"
    // must keep excluding the ingredient, including on the following turn.
    .replace(
      /\b(?:khong an|tranh) (ca|ga|tom|muc|bo|heo|vit) (chien|ran|nuong|hap|xao|kho|rang|luoc)\b/g,
      '$1 tranh $2',
    )
    .replace(
      /\b(?:khong(?: an| co)?|tranh|dung|kieng) (?:mon |do )?(chien|ran|nuong|hap|xao|kho|rang|luoc|lau)\b/g,
      (_, m) => {
        avoidMethods.push(m === 'ran' ? 'chien' : m)
        return ' '
      },
    )
    .replace(/\bbo qua (do uong|cafe|trasua)\b/g, ' ')
    .replace(/\bho guom\b/g, 'ho hoan kiem')
    .replace(clean(center.name), '')
    .replace(/\bbun bo hue\b/g, 'bun bo')
    .replace(clean(cities[area]), '')
    .replace(/\bthanh pho\b/g, ' ')
    .replace(/\bpho\b/g, (word) =>
      /(^|[^\p{L}])phố(?=$|[^\p{L}])/iu.test(text) && !/(^|[^\p{L}])phở(?=$|[^\p{L}])/iu.test(text)
        ? ' '
        : word,
    )
    .replace(/\b(sai gon|tp hcm|tphcm|ho chi minh)\b/g, ' ')
  // A detail reply shows one card, but a later ordinal still addresses
  // the original list. Unnumbered questions address the current card.
  const choices = context.choiceList || prior
  const ordinal = selection(s, context.ideaList?.length || context.ideas?.length || choices.length)
  const previous = ordinal ? choices : prior
  const index = ordinal ? ordinal - 1 : 0
  const lookingBack =
    ordinal ||
    /\b(mon nay|quan nay|mon do|quan do|chi duong|duong di|dia chi|thanh phan|nguyen lieu|tai sao|vi sao|bao nhieu tien|mo cua|dong cua|co gi trong|gia bao nhieu|co .+ khong|so dien thoai|sdt)\b/.test(
      s,
    )
  const named = listings[center.city]
    .filter((f) => clean(f.shop).length >= 6 && has(s, clean(f.shop)))
    .sort((a, b) => b.shop.length - a.shop.length)[0]
  const unavailable = unlisted[center.city].find((label) => has(s, label))
  if (!named && unavailable)
    return out(
      'Địa điểm bạn hỏi chưa có đủ dữ liệu để xác nhận đúng chi nhánh và tình trạng hoạt động. Mình đã loại địa điểm này khỏi gợi ý.',
      [],
      { blocked: true, empty: true, context: { ...context, items: [], leads: [] } },
    )
  const parse = interpret(clause)
  const veg = parse.veg || (!!context.veg && !s.includes('khong chay'))
  let explicit = explicitFood(parse.remaining)
  const seafood = seafoodChange({
    text,
    raw: parse.remaining.trim(),
    explicit,
    context,
    prefs,
    excluded: parse.avoid,
    veg,
  })
  if (seafood.target) {
    explicit = seafood.target
    parse.remaining = parse.remaining.replace(/\bhai san\b/g, seafood.target)
  }
  const positive = ingredientWords(parse.remaining)
  const { avoid, seafoodOnly } = seafood.state
  const unsupported = avoid.filter(
    (t) => !restrictions.includes(t) && t !== 'Thịt' && t !== 'Thịt vịt',
  )
  if (unsupported.length)
    return out(
      'Mình chưa đủ dữ liệu để loại trừ ' +
        unsupported.join(', ').toLowerCase() +
        '. Hãy xác nhận thành phần và nguy cơ tiếp xúc chéo trực tiếp với quán.',
      [],
      { blocked: true, context: { ...context, ...seafood.state }, follow: ['Bắt đầu lại'] },
    )
  const max = /\b(bo gioi han gia|khong gioi han|gia nao cung duoc)\b/.test(s)
    ? 0
    : amount || context.max || 0
  const plan = {
    avoid: [...new Set([...prefs.avoid, ...avoid])],
    seafoodOnly,
    keepSoup: !!(
      (context.soup || context.ideaFilter?.soup) &&
      seafood.changed &&
      !avoidMethods.length
    ),
    veg: !!(prefs.veg || veg),
    max: max / (perHead ? 1 : people),
    phone: false,
    intent: '',
    key: '',
  }
  const allowed = (f) =>
    !(skipCoffee && f.id === 11) &&
    !(skipTea && f.id === 15) &&
    !prefs.issues?.[f.key] &&
    (!prefs.checked || f.corroborated) &&
    (!activeOnly || !!live(f)) &&
    (hour == null || schedule(f, Date.now(), hour)?.open === true) &&
    !prefs.hidden.includes(f.id) &&
    (!max || f.max * (perHead ? 1 : people) <= max) &&
    (!park || parking(f)) &&
    (!requireOpen || openNow(f) === true) &&
    fitsSeafood(f, seafoodOnly) &&
    accepts(f, plan)
  const next = {
    ...context,
    leads: [],
    ideas: undefined,
    cookingKey: undefined,
    ideaList: undefined,
    choiceList: undefined,
    ideaFilter: undefined,
    returnTo: undefined,
    seenIdeas: undefined,
    ...seafood.state,
    veg,
    max,
    people,
    perHead,
    park,
    requireOpen,
    mode,
    activeOnly,
    hour,
  }
  if (seafood.reply) {
    const soup = !!(context.soup || context.ideaFilter?.soup || /\bmon nuoc\b/.test(positive))
    return out(seafood.reply, [], {
      localOnly: true,
      blocked: true,
      clarify: !!seafood.state.pendingSeafood,
      leads: [],
      context: { ...next, soup, items: [], key: '', venue: '', intent: '', ingredient: '' },
      tags: [
        soup && 'Món nước',
        max && 'Tối đa ' + max + 'k' + (people > 1 ? (perHead ? ' mỗi người' : ' cả nhóm') : ''),
      ].filter(Boolean),
      follow: seafood.follow,
    })
  }
  if (/^(so sanh( cac quan| gia| cac mon)?|quan nao dang chon|soan loi hoi quan)$/.test(s)) {
    if (s.startsWith('so sanh') && context.ideas?.length) {
      const list = context.ideaList || context.ideas
      return out(
        'Mình chưa có giá tại quán để so sánh ' +
          list.map((d) => d.name.toLowerCase()).join(', ') +
          '. Bạn chọn một món để tìm quán và hỏi giá nhé.',
        [],
        {
          localOnly: true,
          follow: list.map((d) => 'Tìm quán bán ' + d.name.toLowerCase()),
        },
      )
    }
    const options = s.startsWith('so sanh') ? choices : previous
    const items = options.filter((f) => f.city === center.city && f.d <= range && allowed(f))
    if (!items.length) return out('Bạn hãy tìm món trước để mình có danh sách quán phù hợp nhé.')
    const near = items.reduce((a, b) => (a.d <= b.d ? a : b))
    const cheap = items.reduce((a, b) => (a.max <= b.max ? a : b))
    const first = items[0]
    const diff = (near.max - cheap.max) * people
    const reply = s.startsWith('soan')
      ? `Mẫu cho ${first.shop} · Chào quán, nhóm mình có ${people} người. Quán còn chỗ và có phục vụ ${first.name.toLowerCase()} không ạ? Giá mỗi phần hiện tại và phụ phí thế nào?` +
        (plan.veg ? ' Quán có món chay không?' : '') +
        (plan.avoid.length
          ? ' Nhóm cần tránh ' +
            plan.avoid.join(', ') +
            '. Quán kiểm tra giúp cả thành phần và nguy cơ tiếp xúc chéo được không ạ?'
          : '')
      : items.length < 2
        ? 'Chỉ có một quán phù hợp. Thử mở rộng bán kính để so sánh thêm nhé.'
        : `Trong ${items.length} gợi ý, ${near.shop} gần nhất (${km(near.d)} đường thẳng).` +
          (diff
            ? ` Chọn ${cheap.shop} (${km(cheap.d)}) giảm mức dự trù từ ${near.max * people}k còn ${cheap.max * people}k, chênh ${diff}k cho ${people} người.`
            : ` Quán này cũng có mức dự trù thấp nhất, ${near.max * people}k cho ${people} người.`) +
          ' Tính theo giá cao nhất một phần mỗi người, chưa gồm đi lại.'
    return out(reply, items, { localOnly: true, context: { ...next, items } })
  }
  const detail = (f) => {
    let answer =
      f.id === 11
        ? f.shop +
          ' cách ' +
          center.name +
          ' khoảng ' +
          km(f.d) +
          '. ' +
          (f.features?.length
            ? 'Tiện ích được ghi nhận gồm ' + f.features.join(', ') + '.'
            : 'Chưa có thông tin về tiện ích.')
        : f.desc
    if (/\b(mo cua|dong cua)\b/.test(s))
      answer =
        live(f)?.open != null
          ? live(f).open
            ? 'Google Maps cho biết quán đang mở.'
            : 'Google Maps cho biết quán hiện đang đóng cửa.'
          : schedule(f)
            ? f.shop +
              ' · ' +
              schedule(f).label +
              '. Lịch hôm nay theo OpenStreetMap · ' +
              schedule(f).today +
              '.'
            : 'Chưa có giờ mở cửa cho quán này. Bạn nên hỏi quán trước khi đến.'
    else if (/\b(sdt|goi dien|so dien thoai)\b/.test(s))
      answer = contact(f).phone
        ? 'Bạn có thể gọi ' + f.shop + ' bằng nút điện thoại bên dưới.'
        : 'Mình chưa có số điện thoại đã xác minh cho ' + f.shop + '.'
    else if (/\b(chi duong|duong di|dia chi|o dau)\b/.test(s))
      answer =
        f.shop + ' ở ' + f.address + ', ' + cities[f.city] + '. Kiểm tra tên và số nhà khi mở Maps.'
    else if (/\b(gia|bao nhieu tien)\b/.test(s))
      answer =
        'Một phần ' +
        f.name.toLowerCase() +
        ' khoảng ' +
        price(f) +
        '. Bạn hỏi lại giá tại quán nhé.'
    else if (/\b(tai sao|vi sao)\b/.test(s))
      answer =
        'Mình chọn ' +
        f.name +
        ' vì ' +
        (f.special ? 'đây là đặc sản địa phương, ' : '') +
        'giá từ ' +
        f.min +
        '.000đ và quán cách ' +
        center.name +
        ' khoảng ' +
        km(f.d) +
        '.'
    else if (f.id === 11 && /\b(wifi|wi fi|ngoai troi|may lanh|cho ngoi|dieu hoa)\b/.test(s))
      answer = f.features?.length
        ? 'Thông tin đã ghi nhận cho ' +
          f.shop +
          ' gồm ' +
          f.features.join(', ') +
          '. Bạn nên kiểm tra thêm với quán.'
        : 'Chưa có thông tin tiện ích cho ' + f.shop + '.'
    else if (/\b(thanh phan|nguyen lieu|chua|co gi|co .+ khong)\b/.test(s))
      answer =
        'Món này có thể chứa ' +
        f.ingredients.join(', ').toLowerCase() +
        '. Hãy hỏi quán trước khi gọi nếu bạn bị dị ứng.'
    const choiceList = choices.some((x) => x.key === f.key) ? choices : [f]
    return out(answer, [f], { localOnly: true, context: { ...next, items: [f], choiceList } })
  }
  const negative = clause
    .replace(/bo qua do uong/g, '')
    .replace(/bo qua (cho )?(de |do |dau )?xe/g, '')
    .match(/\b(?:khong(?: an| co)?|kieng|di ung|tranh|bo qua) (.+)/)
  const unknown =
    negative &&
    !parse.avoid.length &&
    !/^(chay|gioi han|qua |biet|can|co gi|dung y|phai|dung roi|lam sao|muon gi|hieu|co dau)/.test(
      negative[1],
    ) &&
    !/\b(khong co gi|co gi khong)\b/.test(clause)
  if (unknown)
    return out(
      'Mình chưa xác định được thành phần bạn muốn tránh. Bạn thử nhập “không ăn tôm” hoặc chọn trong Khẩu vị trước khi tìm tiếp nhé.',
      [],
      { blocked: true },
    )
  // Questions about a displayed meal are not requests to start a new search.
  // Possible ingredients are useful for warnings, never an exact menu claim.
  const focus = previous[index]
  const asksIngredients = /\b(thanh phan|nguyen lieu|chua gi|co .+ khong|cay khong)\b/.test(clause)
  const pointsToMeal = ordinal || /\b(mon nay|mon do|mon ay|phan nay|cai nay|cai do)\b/.test(clause)
  if (
    focus &&
    !named &&
    focus.id !== 11 &&
    pointsToMeal &&
    asksIngredients &&
    !parse.avoid.length &&
    !/\b(quan|ban|dia chi|gia|mo cua|o dau|gan day)\b/.test(clause) &&
    center === place &&
    focus.d <= range &&
    allowed(focus)
  ) {
    const parts = focus.ingredients.filter((t) => t !== 'Hải sản')
    const requested = ingredients.find(([w]) => has(positive, w))?.[1]
    const warning =
      requested && focus.ingredients.includes(requested)
        ? ' có thể có ' + requested.toLowerCase() + '.'
        : requested
          ? ' chưa rõ có ' + requested.toLowerCase() + ' hay không.'
          : '.'
    return out(
      focus.name +
        warning +
        ' Thành phần tham khảo gồm ' +
        parts.join(', ').toLowerCase() +
        '. Bạn hỏi quán về nguyên liệu và tiếp xúc chéo nếu bị dị ứng nhé.',
      [focus],
      { localOnly: true, context: { ...next, items: [focus], choiceList: choices } },
    )
  }
  const restore =
    context.returnTo &&
    !explicit &&
    /\b(mon khac|doi mon|goi y them|xem them|mon thu|mon so|mon [1-3])\b/.test(s)
  const asksSoup = /\b(mon nuoc|nhieu nuoc|nuoc dung)\b/.test(positive)
  const refinesSoup =
    context.ideaFilter?.soup && parse.avoid.length && !context.ideaFilter.wanted?.length
  // A soup request with exclusions needs local menu evidence. A generic
  // recipe list cannot answer it, even if the query omitted "tìm quán".
  const soupSearch =
    (asksSoup || refinesSoup) &&
    !explicit &&
    !/\b(nau|cong thuc|cach lam|tai nha|che bien)\b/.test(clause) &&
    (plan.avoid.includes('Hải sản') ||
      /\b(quan|nha hang|dia chi|gan day|quanh day|o dau)\b/.test(clause) ||
      !!found ||
      !!r ||
      center !== place)
  const idea =
    !soupSearch &&
    dishIdeas({
      text: clause.trim(),
      positive,
      raw: parse.remaining.trim(),
      hasLocation: !!(found || r || center !== place),
      hasBudget: !!amount,
      explicit,
      context: restore ? { ...context, ...context.returnTo } : context,
      plan,
      next,
      prefs,
      index,
      ordinal,
      named,
      group,
      avoidMethods,
      hasExclusions: parse.avoid.length > 0,
    })
  if (idea?.searchKey) explicit = idea.searchKey
  else if (idea) {
    const { reply, ...details } = idea
    const acknowledgment =
      seafood.changed && idea.ideas?.length
        ? seafoodOnly
          ? 'Được, mình chỉ chọn ' + topicLabels[seafoodOnly] + ' trong nhóm hải sản. '
          : 'Mình đã bỏ điều kiện tránh hải sản trong cuộc trò chuyện. '
        : ''
    return out(acknowledgment + reply, [], { ...details, leads: [], localOnly: true })
  }
  if (avoidMethods.length && !idea)
    return out(
      'Mình chưa thể xác nhận cách chế biến tại từng quán. Bạn thử hỏi món theo nguyên liệu, ví dụ “cá không chiên” nhé.',
      [],
      { clarify: true, localOnly: true, follow: ['Cá không chiên', 'Món hấp', 'Tất cả các món'] },
    )
  const lead = context.leads?.[index]
  if (
    !previous.length &&
    lead &&
    !named &&
    !explicit &&
    center === place &&
    !r &&
    !amount &&
    !parse.avoid.length &&
    !car &&
    !h &&
    /\b(quan nay|quan do|dia chi|o dau|sdt|so dien thoai|goi dien|chi duong|hoat dong|mo cua|dong cua|con ban|may gio)\b/.test(
      s,
    )
  ) {
    if (
      lead.inquiryOnly &&
      context.soup &&
      lead.city === center.city &&
      distance(center.point, lead.point) <= range &&
      allowed(lead) &&
      !context.excludedShops?.includes(lead.key)
    )
      return out(
        lead.shop +
          ' ở ' +
          lead.address +
          ', ' +
          cities[lead.city] +
          '. Mình chưa xác nhận quán có món nước không hải sản. Bạn nên gọi hỏi về nước dùng và gia vị trước khi đi.',
        [],
        { context, leads: [lead], localOnly: true, follow: ['Quán khác', 'Tất cả các món'] },
      )
    const available = askFirst(context.key || '', center, range, prefs, plan, next).find(
      (f) => f.key === lead.key,
    )
    if (available)
      return out(
        available.shop +
          ' ở ' +
          available.address +
          ', ' +
          cities[available.city] +
          '. Bạn có thể gọi ' +
          available.phone +
          ' để hỏi trực tiếp. Mình chưa xác nhận được món ' +
          foodText(context.key) +
          ' hay giờ mở cửa.',
        [],
        { context, leads: [available], blocked: true },
      )
  }
  const subject = previous[index]
  if (
    !named &&
    (ordinal || /\b(quan nay|quan do|cho do)\b/.test(s)) &&
    subject &&
    !prefs.issues?.[subject.key] &&
    center === place
  ) {
    if (explicit && !directMatch(subject, explicit))
      return out(
        'Mình chưa có thực đơn xác nhận ' +
          subject.shop +
          ' bán ' +
          foodText(explicit) +
          '. Bạn hãy gọi quán để hỏi trước.',
        [],
        { blocked: true, context: next },
      )
    if (
      /\b(con mo|con hoat dong|con kinh doanh|da dong cua chua|con ton tai|nghi chua)\b/.test(s) &&
      !live(subject)
    )
      return out(
        'Mình chưa xác nhận được ' +
          subject.shop +
          ' còn hoạt động hôm nay.' +
          (contact(subject).phone ? ' Bạn có thể gọi trực tiếp để kiểm tra.' : ''),
        [],
        {
          blocked: true,
          context: { ...next, activeOnly: context.activeOnly, requireOpen: context.requireOpen },
        },
      )
  }
  if (
    !subject &&
    !named &&
    !idea?.searchKey &&
    (/(^| )(quan nay|quan do|mon do|mon nay)( |$)/.test(s) ||
      (ordinal && /\b(dia chi|so dien thoai|sdt|chi duong|o dau)\b/.test(s)) ||
      /^(?:(?:cho )?(?:xin|minh|toi) )?(?:sdt|so dien thoai)(?: quan)?$/.test(s))
  )
    return out('Bạn đang hỏi quán nào? Hãy nhập tên quán hoặc chọn một gợi ý trước nhé.', [], {
      blocked: true,
    })
  const wantsOther =
    /\b(mon khac|doi mon|khac nua|con gi|con mon|goi y khac|quan khac|them mon|xem them)\b/.test(s)
  const query = parse.remaining.replace(/\bpho co\b/g, ' ')
  const features = cafeFeatures(clause)
  const key =
    explicit ||
    (named ? clean(named.name) : '') ||
    (parse.veg ? 'mon chay' : '') ||
    (afterMeal || has(query, 'chill') || has(query, 'ca phe') || features.length
      ? 'ca phe'
      : dishes.find((d) => has(query, d)) || '')
  if (lookingBack && previous.length && ordinal && !previous[index])
    return out(
      'Danh sách vừa rồi có ' + previous.length + ' lựa chọn. Bạn muốn xem quán nào?',
      [],
      { blocked: true },
    )
  const condition =
    /\b(dang mo|mo cua bay gio|con mo|dang hoat dong|khong can|bo loc|gan nhat|re hon|doi mon|doi quan|mo rong|quan khac|bo gioi han|moi nguoi|di bo|xe may|o to|thoi gian|tat ca cac mon|tim lai|day la)\b/.test(
      s,
    )
  const general =
    skipDrinks || /\b(tat ca cac mon|gi cung duoc|bo loc mon|tim lai|an gi cung duoc)\b/.test(s)
  const openMeal =
    /\b(an gi|an cai gi|mon gi|mon nao|mon an nao|gi de an|co gi an|co gi ngon|mon ngon|an gi day|gi an|nen an|mua gi an|chon giup|doi bung)\b/.test(
      clause,
    )
  const unknownFood = clause
    .replace(
      /\b(nghi giup|khong biet|chua biet|dang|nay|nen|hom|ngay mai|cung|cho|cai|anh|em|rat|xin|thuc su|di an|thu|ngay|t|hay|lua chon|chut|co the|ma|nghi|gio|cho nao|vua|the|chot|ngau nhien|thi|xiu|xem|lam on|re re|moi|ta|lan nay|nua|ngon ngon|vua tui tien|chua an|tim giup|muon doi|ban oi|an duoc|tim kiem|xin chao|muon di)\b/g,
      ' ',
    )
    .replace(/\bcua\b/g, ' ')
    .replace(
      /\b(mot|hai|ba|day|cho toi|bat ky|trong|pham vi|danh cho|them|tim giup|cho minh|toi muon|minh muon|toi thich|giup minh|nhe|nha|tim kiem|tim|goi y|mon an|mon|an|quan|ban|muon|ngon|tot|thich|gan|quanh|o dau|o|co|mua|lai|gi|nao|khong|duoc|duoi|toi da|gia|khoang|tam|tien|thoi|sang|trua|toi|bua|vat|nhe|dac san|dia phuong|chay|noi tieng|noi day|noi|gan day|uống|uong|do|ngot|nhat|re|chill|ngoi|hen ho|voi|giup|minh|de|la|hom nay|di|dau|tham|choi|ngan|nghin|nguoi|ha|tinh|vincom|plaza|huong dan|khach|k|km|m)\b|\d+\s*(km|m|k)?\b/g,
      ' ',
    )
    .replace(/\s+/g, ' ')
    .trim()
  if (
    !named &&
    !key &&
    !asksSoup &&
    unknownFood &&
    !general &&
    !wantsOther &&
    (!openMeal || /\b(?:mon gi|mon nao) (?:lam tu|co|voi|kieu|chua)\b/.test(clause)) &&
    !parse.avoid.length &&
    !parse.phone &&
    !car &&
    !activeOnly &&
    !requireOpen &&
    !hour &&
    !lookingBack &&
    !condition &&
    !features.length &&
    !parse.veg &&
    !/\b(tham quan|du lich|san van dong|bao tang|diem tam|di dau|giai khat|binh dan|ca phe|co cho|dem|gia dinh|ban be|nguo[i] yeu|ngan sach|dan dia|bat ngo|xung quanh|an no|thanh pho|da nang|dat ban|hcm|sai gon)\b/.test(
      s,
    ) &&
    !ingredients.some(([i]) => has(positive, i)) &&
    /\b(tim|mon|an|quan|muon|ban|thich)\b/.test(clause)
  )
    return out(
      'Mình chưa có đủ thông tin về “' +
        text.trim().slice(0, 100) +
        '” quanh ' +
        center.name +
        '. Bạn có thể tra trực tiếp hoặc nhập tên món cụ thể hơn.',
      [],
      {
        empty: true,
        blocked: true,
        search: unknownFood,
        context: { ...next, items: [], key: unknownFood },
      },
    )
  const same = previous.find((f) => key && directMatch(f, key))
  if (
    lookingBack &&
    !asksSoup &&
    !named &&
    !afterMeal &&
    !parse.avoid.length &&
    !openMeal &&
    !general &&
    !group &&
    !car &&
    !h &&
    !activeOnly &&
    !/\b(dang mo|gan nhat|re hon)\b/.test(s) &&
    (ordinal || same || !key) &&
    previous.length &&
    center === place &&
    !r &&
    !amount &&
    !wantsOther
  ) {
    const f = ordinal ? previous[index] : same || previous[0]
    if (!f)
      return out('Danh sách vừa rồi có ' + previous.length + ' lựa chọn. Bạn muốn xem món nào?')
    if (allowed(f) && f.city === center.city && f.d <= range) return detail(f)
  }
  let intent = ''
  if (/\b(dac san|ban dia|dia phuong|noi tieng)\b/.test(s)) intent = 'local'
  else if (/\b(sang|diem tam|lot da)\b/.test(clause)) intent = 'breakfast'
  else if (/\b(trua|an toi|toi nay|bua toi|an no|bua chinh|an dem)\b/.test(clause)) intent = 'meal'
  else if (/\b(an vat|an nhe|an choi|qua chieu|bua xe)\b/.test(clause)) intent = 'snack'
  else if (/\b(ngot|trang mieng)\b/.test(clause)) intent = 'sweet'
  else if (/\b(uong|giai khat|khat nuoc)\b/.test(clause)) intent = 'drinks'
  else if (
    !key &&
    !lookingBack &&
    !wantsOther &&
    !priority(s) &&
    !negative &&
    !r &&
    !max &&
    !general &&
    !openMeal &&
    ['meal', 'breakfast', 'sweet', 'snack', 'drinks'].includes(parse.intent)
  )
    intent = parse.intent
  const leaveIdeas =
    context.ideas?.length &&
    !key &&
    (parse.avoid.length || /\b(an gi|mon gi|mon nao|an chay)\b/.test(clause))
  const changingMeal =
    (openMeal || (wantsOther && !s.includes('quan khac'))) &&
    (context.key === 'ca phe' || context.intent === 'drinks')
  const refresh =
    changingMeal ||
    leaveIdeas ||
    general ||
    !!key ||
    !!intent ||
    !!parse.veg ||
    asksSoup ||
    soupSearch
  const refineMeal = !general && !key && ['meal', 'breakfast'].includes(intent)
  next.soup = !!(asksSoup || soupSearch || (context.soup && (!refresh || refineMeal)))
  next.key = refresh ? key : context.key || ''
  next.venue = named?.key || (!refresh && !wantsOther ? context.venue : '')
  next.features = features.length
    ? [...new Set([...(context.key === 'ca phe' ? context.features || [] : []), ...features])]
    : refresh
      ? []
      : context.features || []
  next.intent = refresh ? (key ? '' : intent) : context.intent || ''
  next.sort = priority(s) || (refresh ? '' : context.sort) || ''
  next.phone = parse.phone || (!refresh && context.phone) || false
  const ingredient = !general && !key && !negative && ingredients.find(([t]) => has(positive, t))
  next.ingredient = ingredient?.[1] || (refresh ? '' : context.ingredient || '')
  if (wantsOther && !key && !s.includes('quan khac')) {
    next.key = ''
    next.ingredient = ''
  }
  if (/\b(di dau|tham quan|di choi)\b/.test(s) && !key && !intent && !has(clause, 'an')) {
    const spots = locations[center.city]
      .map((p) => ({ ...p, d: distance(center.point, p.point) }))
      .filter((p) => p.d > 0.01 && p.d <= range)
      .sort((a, b) => a.d - b.d)
      .slice(0, 3)
    return out(
      spots.length
        ? 'Bạn có thể ghé các điểm này. Chọn một nơi để mình tìm món xung quanh.'
        : 'Chưa có điểm tham quan nào khác trong bán kính này.',
      [],
      { spots },
    )
  }
  if (
    !refresh &&
    !next.soup &&
    !openMeal &&
    !wantsOther &&
    !priority(s) &&
    !parse.phone &&
    !ingredient &&
    !r &&
    !parse.avoid.length &&
    !amount &&
    !lookingBack &&
    !group &&
    !car &&
    !requireOpen &&
    center === place &&
    !has(s, clean(center.name)) &&
    !/\b(an|mon|quan|doi|ngon|goi y|gan|tim|chon|thich|them|gi|duoc|gia|day|thu|chay)\b/.test(s)
  ) {
    return out('Mình chuyên tìm món và quán ăn. Bạn muốn thử đặc sản, ăn no hay tìm món nhẹ?', [], {
      clarify: true,
    })
  }
  const excludedShops =
    wantsOther && s.includes('quan khac')
      ? [
          ...new Set([
            ...(context.excludedShops || []),
            ...previous.map((f) => f.key),
            ...(context.leads || []).map((f) => f.key),
          ]),
        ]
      : context.excludedShops || []
  next.excludedShops = excludedShops
  const others = wantsOther
    ? [...new Set([...(context.shown || []), ...previous.map((f) => f.id)])]
    : []
  const nearby = listings[center.city]
    .map((f) => ({ ...f, d: distance(center.point, f.point) }))
    .filter(
      (f) =>
        f.city === center.city &&
        f.d <= range &&
        allowed(f) &&
        (!next.venue || next.venue === f.key) &&
        !excludedShops.includes(f.key) &&
        (!/\bre hon\b/.test(s) || !previous.length || f.max < previous[0].max) &&
        next.features.every((v) => f.features?.includes(v)),
    )
  const candidates = nearby
    .filter(
      (f) =>
        (!next.soup || servesSoup(f)) &&
        (next.key || next.intent || next.phone || ![11, 15].includes(f.id)) &&
        (!next.phone || contact(f).phone) &&
        (!next.ingredient || directMatch(f, clean(next.ingredient).replace(/^thit /, ''))) &&
        (next.key ? directMatch(f, next.key) : accepts(f, { avoid: [], intent: next.intent })) &&
        (!wantsOther ||
          (s.includes('quan khac') ? !excludedShops.includes(f.key) : !others.includes(f.id))),
    )
    .sort(
      (a, b) =>
        (!next.sort
          ? Number(!!live(b)) - Number(!!live(a)) ||
            Number(checked(b)) - Number(checked(a)) ||
            Number(!!contact(b).phone) - Number(!!contact(a).phone)
          : 0) ||
        (next.sort === 'cheap'
          ? a.min - b.min
          : next.sort === 'near'
            ? 0
            : Number(!!b.special) - Number(!!a.special)) ||
        a.d - b.d,
    )
  const distinct = candidates.filter((f, i) => candidates.findIndex((x) => x.id === f.id) === i)
  const pool =
    next.key || distinct.length === 1
      ? candidates
      : [...distinct, ...candidates.filter((x) => !distinct.includes(x))]
  const items = pool.slice(
    0,
    /\b(chon (giup|ho)|(?:mot|1) (?:mon|quan)|gan nhat|re nhat|chot)\b/.test(s)
      ? 1
      : /\b(?:hai|2) (?:mon|quan)\b/.test(s)
        ? 2
        : 3,
  )
  for (const f of items) {
    f.party = people
    f.estimate = travelMinutes(f.d, mode)
    f.why = [
      checked(f)
        ? live(f)
          ? 'Khớp Google Maps'
          : 'Khớp hai nguồn'
        : f.address
          ? f.overture
            ? 'Overture Maps'
            : 'OpenStreetMap'
          : 'Trong bán kính',
      park && 'Có chỗ đỗ xe',
      requireOpen && 'Trong giờ mở cửa',
      max && 'Trong ngân sách',
      plan.avoid.length && 'Đã lọc nguyên liệu',
    ]
      .filter(Boolean)
      .join(' · ')
  }
  next.items = items
  next.shown = others
  const tags = [
    next.soup && 'Món nước',
    seafoodOnly && next.key !== 'ca phe' && onlyTag(seafoodOnly),
    next.intent && intentText[next.intent],
    activeOnly && 'Yêu cầu xác nhận hoạt động',
    hour != null &&
      'Theo lịch lúc ' + Math.floor(hour / 60) + 'h' + String(hour % 60).padStart(2, '0'),
    ...next.features,
    people > 1 && people + ' người',
    max && 'tối đa ' + max + 'k' + (people > 1 ? (perHead ? ' mỗi người' : ' cả nhóm') : ''),
    park && 'Có chỗ đỗ xe',
    requireOpen && 'Đang mở cửa',
    items.length && (mode === 'walking' ? 'Đi bộ' : mode === 'driving' ? 'Ô tô' : 'Xe máy'),
    plan.veg && 'ăn chay',
    plan.avoid.length && 'tránh ' + plan.avoid.join(', ').toLowerCase(),
    next.phone && 'có SĐT',
  ].filter(Boolean)
  let reply = ''
  if (!items.length)
    reply =
      (wantsOther ? 'Mình chưa tìm thấy thêm món' : 'Mình chưa tìm thấy món') +
      ' phù hợp trong ' +
      (Number.isInteger(range) ? range + ' km' : km(range)) +
      ' quanh ' +
      center.name +
      '. ' +
      (range < 20
        ? 'Bạn muốn mở rộng bán kính hay tìm món khác?'
        : 'Bạn thử đổi điểm tìm kiếm nhé.')
  else if (
    lookingBack &&
    key &&
    !parse.avoid.length &&
    /dia chi|chi duong|nguyen lieu|thanh phan|gia bao nhieu/.test(s)
  )
    return detail(items[0])
  else {
    const top = items[0]
    reply =
      top.id === 11
        ? 'Bạn thử ' +
          top.shop +
          ' nhé. Quán cách ' +
          center.name +
          ' khoảng ' +
          km(top.d) +
          '. ' +
          (top.features?.length
            ? 'Theo OpenStreetMap, quán có ' + top.features.join(', ') + '.'
            : 'Bạn nên hỏi quán về chỗ ngồi trước khi đến.')
        : next.sort === 'near'
          ? top.shop + ' gần nhất, cách ' + center.name + ' khoảng ' + km(top.d) + '.'
          : next.sort === 'cheap'
            ? top.name + ' có giá khởi điểm thấp nhất, từ ' + top.min + '.000đ/phần.'
            : `Bạn thử ${top.name} ở ${top.shop} nhé. Quán cách ${center.name} khoảng ${km(top.d)}, giá tham khảo ${price(top)}/phần.`
  }
  if (!items.length && park)
    reply =
      'Chưa có quán nào quanh ' +
      center.name +
      ' đáp ứng đủ yêu cầu và có nguồn xác nhận chỗ đỗ xe. Bạn có thể hỏi “Không cần chỗ để xe” để giữ các điều kiện còn lại.'
  else if (items.length && people > 1)
    reply =
      'Thử ' +
      (items[0].id === 11 ? items[0].shop : items[0].name + ' ở ' + items[0].shop) +
      ' nhé. Nhóm ' +
      people +
      ' người dự trù ' +
      items[0].min * people +
      '–' +
      items[0].max * people +
      'k nếu mỗi người gọi một phần.' +
      (plan.avoid.length ? ' Nên hỏi lại quán về thành phần.' : '')
  const search = next.key ? foodText(next.key) : next.ingredient
  const previousIdea = context.ideas?.find((d) => d.key === next.key)
  if (previousIdea) {
    next.returnTo = {
      key: context.key,
      ideas: context.ideas,
      ideaList: context.ideaList,
      ideaFilter: context.ideaFilter,
      seenIdeas: context.seenIdeas,
    }
  } else if (context.returnTo && !refresh) next.returnTo = context.returnTo
  if (next.soup && !items.length) {
    const avoidsSeafood = plan.avoid.includes('Hải sản')
    const areaLabel =
      center.type === 'gps' ? 'vị trí của bạn (' + cities[center.city] + ')' : center.name
    const dish = search ? 'món nước phù hợp với “' + search + '”' : 'món nước'
    const exclusion = avoidsSeafood ? ' không hải sản' : ''
    const local =
      'trong ' + (Number.isInteger(range) ? range + ' km' : km(range)) + ' quanh ' + areaLabel
    // A phone contact is a way to ask, never a match or a destination.
    // Do not infer a specific soup, price or allergen-safe broth from "chay".
    const canAsk =
      avoidsSeafood &&
      plan.avoid.length === 1 &&
      !search &&
      !next.venue &&
      !max &&
      !park &&
      !requireOpen &&
      !activeOnly &&
      hour == null &&
      !next.intent &&
      !prefs.checked &&
      !next.features.length
    const leads = canAsk
      ? nearby
          .filter((f) => f.veg && f.id === 8 && f.phone && f.address && has(clean(f.shop), 'chay'))
          .sort((a, b) => a.d - b.d)
          .slice(0, 1)
          .map((f) => ({ ...f, inquiryOnly: true }))
      : []
    next.leads = leads
    let message = 'Mình chưa xác nhận được quán nào có ' + dish + exclusion + ' ' + local + '.'
    if (leads.length)
      message += ' Bạn thử hỏi quán chay bên dưới về bún nấm nấu bằng nước rau củ nhé.'
    else if (avoidsSeafood)
      message +=
        ' Hãy hỏi kỹ về nước mắm, tôm khô và dụng cụ dùng chung, nhất là nếu bạn bị dị ứng.'
    return out(message, [], {
      empty: true,
      localOnly: true,
      context: next,
      tags,
      leads,
      alternative: leads.length ? 'Quán khác' : undefined,
    })
  }
  const leads =
    !items.length && search && !next.venue
      ? askFirst(next.key || clean(search), center, range, prefs, plan, next)
      : []
  next.leads = leads
  if (!items.length && !park) {
    const what = search ? ' phục vụ ' + search : ' phù hợp'
    if (activeOnly)
      reply =
        'Chưa có quán' +
        what +
        ' được xác nhận còn hoạt động trong ' +
        km(range) +
        ' quanh ' +
        center.name +
        '.'
    else if (requireOpen || hour != null)
      reply =
        'Mình chưa tìm thấy quán' +
        what +
        ' có lịch mở cửa khớp trong ' +
        km(range) +
        ' quanh ' +
        center.name +
        '.'
    else if (search)
      reply =
        'Mình chưa xác nhận được quán' +
        what +
        ' trong ' +
        (Number.isInteger(range) ? range + ' km' : km(range)) +
        ' quanh ' +
        center.name +
        '.' +
        (leads.length ? ' Bạn có thể gọi quán hải sản bên dưới để hỏi món và giờ mở cửa.' : '')
  }
  if (
    !items.length &&
    !leads.length &&
    !park &&
    !activeOnly &&
    !requireOpen &&
    hour == null &&
    next.key === 'ca' &&
    !plan.veg &&
    !plan.avoid.includes('Cá') &&
    !plan.avoid.includes('Hải sản')
  ) {
    reply =
      'Mình chưa thấy quán ghi rõ món cá trong ' +
      km(range) +
      ' quanh ' +
      center.name +
      '. Bạn có thể xem gợi ý món cá bên dưới.'
  }
  if (veg && next.key === 'mon chay' && !items.length)
    reply = 'Mình chưa có địa chỉ quán chay đáp ứng đủ điều kiện quanh ' + center.name + '.'
  const topic = topicLabels[byName.get(next.key)?.topics[0] || next.key]
  const alternative =
    !items.length &&
    !leads.length &&
    topic &&
    !next.park &&
    (previousIdea ? 'Gợi ý món khác' : 'Gợi ý món ' + topic)
  return out(reply, items, {
    alternative,
    context: next,
    tags,
    leads,
    search: items.length ? null : search,
    empty: !items.length,
  })
}
