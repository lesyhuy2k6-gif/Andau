// A one-ingredient exception is not permission to drop a whole food group.
// Only a conversational preference can change here. Saved choices and stated
// allergies are still checked independently, including on later turns.
import { normalize } from './data.js'
import { topicLabels } from './dishCatalog.js'
import { ingredientList } from './mealMatch.js'

const group = 'Hải sản'
const seafood = {
  cua: 'Cua',
  tom: 'Tôm',
  muc: 'Mực',
  ghe: 'Ghẹ',
  hau: 'Hàu',
  ngheu: 'Nghêu',
  oc: 'Ốc',
  ca: 'Cá',
}
const kinds = Object.values(seafood)
export const onlyTag = (key) => 'Hải sản chỉ chọn ' + topicLabels[key]

export function fitsSeafood(food, key) {
  if (!key || !food.ingredients.includes(group)) return true
  const allowed = seafood[key]
  return (
    food.ingredients.includes(allowed) &&
    !food.ingredients.some((x) => kinds.includes(x) && x !== allowed)
  )
}

// Short answers have meaning only directly after a food clarification.
export function answerSeafood(s, pending) {
  if (!pending) return s
  if (s === 'khong phai ' + pending || s === 'khong muon ' + pending) return 'van tranh hai san'
  if (s === 'chon ' + pending || s === 'minh chon ' + pending) return 'chi an ' + pending
  if (/^(?:co|duoc|u|uh|um|ok|oke|dong y|dung|dung roi|duoc roi|dung vay)$/.test(s))
    return 'chi an ' + pending
  if (/^(?:khong|thoi|khong dau|giu nguyen|van tranh|khong an)$/.test(s)) return 'van tranh hai san'
  return s
}

export function seafoodChange({ text, raw, explicit, context, prefs, excluded, veg }) {
  const old = context.avoid || []
  const avoid = [...new Set([...old, ...excluded])]
  const allergy = /\b(di ung|phan ve|kieng|(?:khong|ko|k|khum) (?:the an|an duoc|duoc an))\b/.test(
    normalize(text),
  )
  const locked = !!context.seafoodLocked || (excluded.includes(group) && allergy)
  const saved = prefs.avoid.includes(group)
  const state = {
    avoid,
    seafoodLocked: locked,
    seafoodOnly: excluded.includes(group) || locked ? '' : context.seafoodOnly || '',
    pendingSeafood: undefined,
  }
  const positives = ingredientList(raw)
  const specific = positives.filter((k) => Object.hasOwn(seafood, k))
  const generic = positives.includes('hai san')
  const pending = context.pendingSeafood
  const changeGroup =
    generic &&
    /\b(?:bo (?:bo )?loc|go (?:bo )?loc|khong (?:can )?(?:tranh|kieng)|an duoc|co the (?:la|an)|chap nhan|cho phep) (?:mon )?hai san\b|\bhai san (?:thi |cung )?(?:an )?(?:duoc|ok)\b/.test(
      raw,
    )
  const confirmPending =
    pending && changeGroup && !specific.length && !excluded.length && !/\b(?:bo|go) loc\b/.test(raw)
  const key = specific.length === 1 ? specific[0] : confirmPending ? pending : ''
  const label = topicLabels[key]
  const isQuestion = /\b(?:khong|duoc khong|khong nhi|hay khong)$/.test(raw) || /\?\s*$/.test(text)
  const explicitChoice =
    key &&
    !isQuestion &&
    (changeGroup ||
      new RegExp(
        '\\b(?:(?:chi (?:(?:muon |can )?(?:chon |an |lay )?)|an duoc |co the an |cho phep |chap nhan |doi (?:thanh|y (?:cho minh )?an) |ngoai le (?:cho )?)(?:mon )?' +
          key +
          '|' +
          key +
          ' (?:thi |van |cung )?(?:an )?(?:duoc|ok|thoi))\\b',
      ).test(raw))
  // “Hải sản nhưng mà là cua” describes one ingredient. Ignore the
  // umbrella term in the positive request, never the negative constraints.
  const narrow = key && generic && /\b(nhung|chi|cu the|rieng|phai la|y la)\b/.test(raw)
  const target = narrow || (key && changeGroup) ? key : ''
  const result = { state, target }
  const restricted = avoid.includes(group) || saved || locked || state.seafoodOnly
  if (!restricted && !narrow && !/\bchi (?:an|chon|lay|muon)\b/.test(raw)) return result
  if (!key && !changeGroup) return result
  if (
    /\b(?:thanh phan|nguyen lieu|co (?:chua )?\w+ khong|co di ung)\b/.test(raw) &&
    !explicitChoice
  )
    return result
  if (saved || locked || prefs.hidden.includes(5) || prefs.veg || veg) {
    if (!restricted && !changeGroup && !explicitChoice) return result
    const reason = locked
      ? 'Bạn đã báo dị ứng hoặc cần kiêng hải sản.'
      : 'Khẩu vị hiện tại của bạn đang loại hải sản.'
    return {
      ...result,
      reply: reason + ' Mình vẫn giữ điều kiện này khi gợi ý món.',
      follow: ['Món nước không hải sản', 'Tất cả các món'],
    }
  }
  // Negated alternatives must never count as consent to the pending exception.
  if (
    key &&
    new RegExp('\\b(?:khong (?:phai|muon|lay|chon)|tru) (?:la |mon )*' + key + '\\b').test(raw)
  )
    return {
      ...result,
      reply: 'Mình vẫn giữ các món cần tránh. Bạn muốn thử món khác chứ?',
      follow: ['Vẫn tránh hải sản', 'Tất cả các món'],
    }
  if (avoid.includes(seafood[key]) || prefs.avoid.includes(seafood[key])) return result
  if (explicitChoice || (changeGroup && !key && !specific.length && !isQuestion)) {
    state.avoid = avoid.filter((x) => x !== group)
    state.seafoodOnly = key || ''
    return { ...result, changed: true }
  }
  if (key && restricted && state.seafoodOnly !== key && !excluded.includes(group) && explicit) {
    state.pendingSeafood = key
    const prefix = state.seafoodOnly
      ? 'Bạn đang chỉ chọn ' + topicLabels[state.seafoodOnly] + ' trong nhóm hải sản.'
      : 'Trước đó bạn muốn tránh hải sản.'
    return {
      ...result,
      reply: prefix + ' Bạn muốn ăn ' + label + ' và vẫn tránh các loại hải sản khác chứ?',
      follow: ['Chỉ ăn ' + label, 'Vẫn tránh hải sản'],
    }
  }
  return result
}
