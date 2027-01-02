// A recipe lists possible allergens. Only the actual dish or venue label is positive evidence.
import { normalize, distance, inquiries } from './data.js'
import { catalog, topicLabels } from './dishCatalog.js'
import { ingredientWords } from './vietnamese.js'
const words = (s) =>
  normalize(s)
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
const contains = (s, t) => (' ' + s + ' ').includes(' ' + t + ' ')
const requests = [
  ...catalog.map((d) => d.name.toLowerCase()),
  'cá kho',
  'cá chiên',
  'cá hấp',
  'cá nướng',
  'cá rán',
  'cá lăng',
  'cá ngừ',
  'cá rô',
  'cá trê',
  'cá chép',
  'cá diêu hồng',
  'cá thu',
  'cá lóc',
  'cá basa',
  'cá viên chiên',
  'chả cá',
  'canh chua cá',
  'cà chua',
  'cà pháo',
  'cà tím',
  'cà ri',
  'cà rốt',
  'cá sấu',
  'bún cá lóc',
  'cơm rang trứng',
  'cà phê',
  'bún đậu mắm tôm',
  'bún đậu',
  'bún hải sản',
  'bún riêu',
  'bún mắm',
  'bún chả cá',
  'bún ốc',
  'bún thịt nướng',
  'bún sứa',
  'bún cá',
  'bún bò',
  'bánh đa cua',
  'bánh mì chảo',
  'bánh mì thịt nướng',
  'bánh mì que',
  'bánh canh cua',
  'bánh canh cá lóc',
  'bánh cuốn',
  'bánh tráng trộn',
  'bánh tráng nướng',
  'bánh bột lọc',
  'bánh xèo',
  'bánh khọt',
  'xôi gà',
  'gỏi cá',
  'cao lầu',
  'phở gà',
  'phở bò',
  'phở cuốn',
  'cơm tấm',
  'cơm hến',
  'cơm gà',
  'cơm rang',
  'trà đào',
  'trà chanh',
  'trà sữa',
  'trà trái cây',
  'cà phê trứng',
  'cà phê muối',
  'cà phê sữa đá',
  'chè bưởi',
  'chè thái',
  'súp lươn',
  'cháo lươn',
  'cháo hàu',
  'lẩu thái',
  'lẩu hải sản',
  'lẩu bò',
  'lẩu nướng',
  'cơm chay',
  'gà rán',
  'vịt quay',
  'hủ tiếu',
  'sushi cá hồi',
  'ramen',
  'mì cay',
  'pizza',
  'buffet',
  'mực nướng',
  'mực hấp',
  'mực chiên',
  'mực xào',
  'mực nhảy',
  'mực tươi',
  'chả mực',
  'mực khô',
  'mực',
  'hải sản',
  'tôm hùm',
  'tôm',
  'ốc',
  'cua',
  'hàu',
  'sò',
  'cá hồi',
  'ghẹ',
  'bạch tuộc',
  'nghêu',
  'hến',
  'dê',
  'thịt chó',
  'nem nướng',
  'bò né',
  'bò kho',
  'bò bít tết',
  'mì ý',
  'bánh kem',
  'kem',
  'sinh tố',
  'nước ép',
  'sò huyết',
  'chè',
  'bánh mướt',
  'ram bánh mướt',
  'bánh bèo',
  'chả giò',
  'đồ nướng',
  'đậu hũ',
  'đậu phụ',
  'gà nướng',
  'gà luộc',
  'thịt nướng',
  'chân gà',
  'hamburger',
  'trà sữa trân châu',
]
  .map((s) => [words(s), s])
  .sort((a, b) => b[0].length - a[0].length)
const labels = new Map([
  ...requests,
  ...Object.entries(topicLabels),
  ['bun cha', 'bún chả'],
  ['pho', 'phở'],
  ['ca phe', 'cà phê'],
  ['bun', 'bún'],
  ['com', 'cơm'],
  ['mon chay', 'món chay'],
  ['banh mi', 'bánh mì'],
  ['chao canh', 'cháo canh'],
  ['mi quang', 'mì Quảng'],
  ['banh', 'bánh'],
  ['luon', 'lươn'],
])
export const foodText = (key) => labels.get(key) || key
// Only dishes identified in the venue data. A vegetarian restaurant, a
// grill/hotpot place or a generic "món lươn" label is not evidence of soup.
const soups = new Set([
  'Phở',
  'Phở gà',
  'Phở bò',
  'Bún bò',
  'Bún bò Huế',
  'Bún cá',
  'Súp lươn',
  'Cháo canh',
  'Cháo canh Hà Tĩnh',
  'Bánh canh Nam Phổ',
])
export const servesSoup = (f) => soups.has(f.name)
export function explicitFood(s) {
  const pos = s
    .replace(
      /\b(?:khong(?: an| co| dung)?|kieng|tranh|di ung(?: voi)?) (?:thit )?(?:hai san|ca hoi|tom|ca|muc|do cay|cay|thit|bo|ga|heo|lon|sua|trung|dau phong|mam|hanh|nam|oc|cua|gluten|lac|me|dau nanh|luon|dua)\b/g,
      ' ',
    )
    .replace(
      /\b(so dien thoai|so \d+|so nha|so mot|so hai|so ba|gio cua|mo cua|dong cua|cua toi|cua minh|cua hang|gia cua|dia chi cua|cua quan|cua mon|an kem|di kem|bo loc mon|con ban khong|quan nay co gi|cho de xe)\b/g,
      ' ',
    )
  const nouns = ingredientWords(pos)
  const match = requests.find(([k]) => (k.includes(' ') ? contains(pos, k) : contains(nouns, k)))
  if (match) return match[0]
  if (/\b(?:ca phe|tra sua|sua da|nuoc ep)\b/.test(pos)) return ''
  return Object.keys(topicLabels).find((k) => k !== 'chay' && contains(nouns, k)) || ''
}
export function directMatch(f, key) {
  if (!key) return true
  const name = words(f.name).replace(/\bbanh my\b/g, 'banh mi')
  const shop = words(f.shop).replace(/\bbanh my\b/g, 'banh mi')
  if (key === 'ca phe') return f.id === 11
  if (key === 'ca chua') return contains(name, key)
  // A positive match must be the dish itself. "Cá" in a sauce warning or
  // "ca" in a cafe name is never enough to qualify a restaurant.
  if (Object.hasOwn(topicLabels, key) && !['chay', 'hai san', 'muc'].includes(key)) {
    if (key === 'thit') return /\b(thit|ga|bo|heo|vit)\b/.test(name)
    return f.id !== 11 && f.id !== 15 && contains(ingredientWords(name), key)
  }
  if (key === 'com chay') return contains(shop, 'com chay') || contains(name, key)
  if (key === 'chay' || key === 'mon chay') return f.id === 8
  if (key === 'pho') return f.id === 13
  if (key === 'muc' || key.startsWith('muc ') || key === 'cha muc' || key === 'hai san')
    return contains(name, key) && contains(shop, key)
  if (contains(name, key)) return true
  return contains(shop, key) && (!labels.has(key) || contains(key, name))
}
export const isSeafood = (key) =>
  !key.includes('mam tom') &&
  /\b(muc|hai san|tom|cua|oc|hau|so|ghe|bach tuoc|ngheu|hen)\b/.test(key || '')
export function askFirst(key, center, range, prefs, plan, next) {
  if (
    !isSeafood(key) ||
    plan.seafoodOnly ||
    prefs.checked ||
    prefs.hidden.includes(5) ||
    plan.veg ||
    plan.avoid.length ||
    next.park ||
    next.requireOpen ||
    next.activeOnly ||
    next.max ||
    next.features?.length ||
    next.hour != null
  )
    return []
  return inquiries
    .filter(
      (f) =>
        f.city === center.city &&
        f.phone &&
        !prefs.issues?.[f.key] &&
        !next.excludedShops?.includes(f.key),
    )
    .map((f) => ({ ...f, d: distance(center.point, f.point) }))
    .filter((f) => f.d <= range)
    .sort((a, b) => a.d - b.d)
    .slice(0, 1)
}
export const reasons = [
  'Quán đã đóng hoặc chuyển đi',
  'Địa chỉ hoặc ghim sai',
  'Quán không bán món này',
]
export function reportIntent(s) {
  if (
    /\b(khong con ban|khong (?:co |con )?ban (?:mon nay|mon do|nua)|khong co mon (nay|do)|sai mon)\b/.test(
      s,
    )
  )
    return 2
  if (
    /\b(sai (vi tri|dia chi|ghim|quan|dia diem)|(?:vi tri|dia chi|ghim) (?:bi |nay |do )?sai|khong tim thay quan|khong dung dia chi)\b/.test(
      s,
    )
  )
    return 1
  if (
    (!/\b(chua|khong|may gio|khi nao)\b/.test(s) &&
      /\b((?:da |nghi )?dong cua (?:roi|vinh vien)|nghi ban|dep tiem|chuyen (di|dia diem)|ngung (kinh doanh|hoat dong)|da dong cua)\b/.test(
        s,
      )) ||
    /\b(khong con (?:nua|hoat dong|ton tai|kinh doanh))\b/.test(s)
  )
    return 0
  return -1
}
