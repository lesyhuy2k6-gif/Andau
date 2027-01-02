import { catalog, topicLabels } from './dishCatalog.js'
import { ingredientWords } from './vietnamese.js'

// Scan compounds first: cá hồi is one ingredient, cà chua isn't a fish,
// and "thịt" in thịt heo doesn't require an extra kind of meat.
const known = Object.keys(topicLabels)
  .filter((k) => k !== 'chay' && k !== 'thit')
  .sort((a, b) => b.length - a.length)
const terms = new RegExp('\\b(?:' + known.join('|') + ')\\b', 'g')
export function ingredientList(text) {
  const nouns = ingredientWords(
    text
      .replace(/\b(?:ba chi|suon|chan gio)(?! (?:bo|heo|lon))\b/g, 'heo')
      .replace(/\bca chua\b/g, 'tomatotag'),
  )
    .replace(/\btomatotag\b/g, 'ca chua')
    .replace(/\b(?:ca hai|ca hai loai|cho ca nhom|vua du|lam gi|so sanh|hom nay)\b/g, ' ')
    .replace(/\b(?:dau hu|dau phu)\b/g, 'dau hu')
  return [...new Set(nouns.match(terms) || [])]
}
export const labelOf = (k) =>
  ({ bo: 'thịt bò', heo: 'thịt heo', ga: 'thịt gà', vit: 'thịt vịt' })[k] || topicLabels[k] || ''
export function joinNames(keys, either = false) {
  const labels = keys.map(labelOf).filter(Boolean)
  if (labels.length <= 1) return labels[0] || ''
  return labels.slice(0, -1).join(', ') + (either ? ' hoặc ' : ' và ') + labels.at(-1)
}

const joins =
  /\b(va|voi|kem|cung|vua|gom|lan|ca hai|ket hop|tron|chung|them|hoac|hay|tu lanh|san co|co san)\b/
const options = /\b(hoac|hay|mot trong|loai nao cung duoc|gi cung duoc)\b/
const separate =
  /\b(tach (?:thanh |ra )?(?:hai |2 )?mon|tach rieng|an rieng|hai mon rieng|2 mon rieng|moi thu mot mon|moi loai mot mon|lam rieng|nau rieng|chia thanh hai mon|chia ra)\b/
const together =
  /\b(chung mot mon|cung mot mon|chung 1 mon|cung 1 mon|gop (?:chung|lai)|nau chung|chung voi nhau|ket hop lai|ghep lai)\b/
const memoryModes =
  /^(?:mot trong hai|mot trong hai cung duoc|loai nao cung duoc|ca hai|ca hai luon|ca hai cung duoc|doi mot trong hai)$/
export function mealRequest(raw, context) {
  const old = context.ideaFilter?.wanted || []
  const switching =
    memoryModes.test(raw) ||
    separate.test(raw) ||
    together.test(raw) ||
    /\bmot trong hai\b/.test(raw)
  const found = ingredientList(raw)
  const change = raw.match(/\b(?:thay|doi) (?:thit )?(.+?) (?:bang|thanh|sang) (?:thit )?(.+)$/)
  let wanted = found
  let inherit = false
  if (old.length && change) {
    const drop = ingredientList(change[1])
    const add = ingredientList(change[2])
    if (drop.length && add.length && drop.some((k) => old.includes(k))) {
      wanted = [...new Set([...old.filter((k) => !drop.includes(k)), ...add])]
      inherit = true
    }
  } else if (
    old.length &&
    found.length &&
    /\b(?:them|bo sung|kem them|cho them|ket hop them) (?:ca |ti |chut |it |thit |mon )*(?:tom|muc|ca|bo|ga|heo|vit|nam|trung|dau hu|rau|hai san|ngheu|cua|luon)\b/.test(
      raw,
    ) &&
    !/\b(?:mon khac|doi sang)\b/.test(raw)
  ) {
    wanted = [...new Set([...old, ...found])]
    inherit = true
  } else if (old.length && !found.length && switching) {
    inherit = true
    wanted = old
  }
  // A leading "hay" in a new question need not be a choice. Require a
  // connector between ingredients for OR unless referring to the last pair.
  const either =
    !separate.test(raw) &&
    (/\b(?:hoac|mot trong|1 trong|loai nao cung duoc)\b/.test(raw) ||
      raw.split(/\bhay\b/).filter((s) => ingredientList(s).length).length > 1)
  const multiple =
    wanted.length > 1 &&
    (inherit ||
      joins.test(raw) ||
      options.test(raw) ||
      separate.test(raw) ||
      together.test(raw) ||
      /\b(?:bo (?:thit )?heo|heo (?:thit )?bo|tom muc|muc tom|tom thit|bo ga|ga bo)\b/.test(raw))
  return {
    wanted,
    multiple,
    inherit,
    either,
    split: separate.test(raw),
    hard: together.test(raw),
    switchMode: switching,
  }
}

// A small bounded set-cover search for a real pair/trio. It never re-adds
// candidates removed by an allergy, budget-independent preference or method.
export function coverMeal(pool, wanted, rank) {
  if (wanted.length < 2 || wanted.length > 6) return []
  const full = (1 << wanted.length) - 1
  const states = new Map([[0, { ideas: [], score: 0 }]])
  for (const d of pool) {
    const mask = wanted.reduce((m, k, i) => m | (d.topics.includes(k) ? 1 << i : 0), 0)
    if (!mask || mask === full) continue
    for (const [prev, state] of [...states]) {
      const key = prev | mask
      if (key === prev || state.ideas.length >= 3) continue
      const current = states.get(key)
      const ideas = [...state.ideas, d]
      const score =
        state.score + rank(d) + (prev & mask ? -3 : 0) + Number(wanted.includes(d.topics[0]))
      if (
        !current ||
        ideas.length < current.ideas.length ||
        (ideas.length === current.ideas.length && score > current.score)
      )
        states.set(key, { ideas, score })
    }
  }
  return (states.get(full)?.ideas || []).sort(
    (a, b) =>
      wanted.findIndex((k) => a.topics.includes(k)) - wanted.findIndex((k) => b.topics.includes(k)),
  )
}

// Per-chat logistic preference model. Each explicit vote is a labelled
// example. Refit after undoing a vote so no hidden training state survives.
const vectors = new Map(
  catalog.map((d) => {
    const values = [
      ...d.topics.map((t) => ['food:' + t, ['thit', 'hai san'].includes(t) ? 0.35 : 1]),
      ...d.facets.map((t) => ['style:' + t, ['no', 'nhe', 'com', 'nhom'].includes(t) ? 0.35 : 0.8]),
      ['base:' + d.key.split(' ')[0], 0.5],
    ]
    const scale = Math.hypot(...values.map(([, v]) => v))
    return [d.key, values.map(([k, v]) => [k, v / scale])]
  }),
)
export function trainTaste(votes = {}) {
  const examples = catalog.filter((d) => [1, -1].includes(votes[d.key]))
  const weights = new Map()
  const logit = (d) => vectors.get(d.key).reduce((s, [k, v]) => s + (weights.get(k) || 0) * v, 0)
  for (let epoch = 0; epoch < 12 && examples.length; epoch++) {
    const gradient = new Map()
    for (const d of examples) {
      const diff = Number(votes[d.key] === 1) - 1 / (1 + Math.exp(-logit(d)))
      for (const [k, v] of vectors.get(d.key)) gradient.set(k, (gradient.get(k) || 0) + diff * v)
    }
    for (const [k, g] of gradient)
      weights.set(k, 0.95 * (weights.get(k) || 0) + (1.2 * g) / Math.sqrt(examples.length))
  }
  return {
    learned: examples.length > 0,
    score: (d) => Math.tanh(logit(d) / 2),
    similarTo(d) {
      const features = new Map(vectors.get(d.key))
      return examples
        .filter((x) => votes[x.key] === 1 && x.key !== d.key)
        .map((x) => ({
          dish: x,
          score: vectors.get(x.key).reduce((s, [k, v]) => s + v * (features.get(k) || 0), 0),
        }))
        .sort((a, b) => b.score - a.score)
        .find((x) => x.score > 0.2)?.dish
    },
  }
}
