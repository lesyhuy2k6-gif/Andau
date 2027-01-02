import assert from 'node:assert/strict'
import { locations } from './src/data.js'
import { catalog, topicLabels } from './src/dishCatalog.js'
import { suggest } from './src/dialogue.js'
import { excludes } from './src/assistant.js'
import { ingredientList, trainTaste, coverMeal, labelOf } from './src/mealMatch.js'
import { recipeFor, groceries } from './src/kitchen.js'

const question = 'có cả thịt lợn và thịt bò thì sao'
let turns = 0
function ask(q, last = {}, prefs = {}) {
  turns++
  const res = suggest(q, last.context || {}, last.center || locations[0][0], 3, {
    veg: false,
    avoid: [],
    hidden: [],
    ...prefs,
  })
  assert(res.reply && !/undefined|NaN|\[object Object\]/.test(res.reply), q)
  const ideas = res.ideas || []
  if (ideas.length) assert(!res.items.length && !res.leads?.length && res.localOnly, q)
  assert(ideas.length <= 3 && new Set(ideas.map((d) => d.key)).size === ideas.length, q)
  for (const d of [...ideas, ...res.items]) {
    assert(!excludes(d.ingredients, [...(res.context.avoid || []), ...(prefs.avoid || [])]), q)
    if (prefs.veg || res.context.veg) assert(d.veg || d.topics?.includes('chay'))
  }
  return res
}
function both(r, ...keys) {
  assert(
    r.ideas?.length && !r.split && r.ideas.every((d) => keys.every((k) => d.topics.includes(k))),
    keys + ' → ' + r.reply,
  )
  return r
}
const fish = ask('món gì có cá á')
const mix = both(ask(question, fish), 'bo', 'heo')
assert.equal(mix.ideas[0].name, 'Bún bò giò heo')
assert.equal(mix.center.name, 'Bảo tàng Hà Tĩnh')
assert.equal(mix.range, 3)
assert.match(mix.reply, /thịt heo và thịt bò/)
for (const city of locations) {
  const start = { center: city[0] }
  const a = ask('món gì có cá á', start)
  const b = both(ask(question, a), 'bo', 'heo')
  assert(b.ideas.every((d) => !d.topics.includes('ca')))
  const c = both(ask('món thứ hai có gì', b), 'bo', 'heo')
  assert.equal(c.ideas[0].key, b.ideas[1].key)
  assert.equal(ask('ăn ở đâu?', c).search, c.ideas[0].name.toLowerCase())
  const other = both(ask('món khác đi', b), 'bo', 'heo')
  assert(!other.ideas.some((d) => b.ideas.includes(d)))
  both(ask('thêm trứng', b), 'bo', 'heo', 'trung')
  both(ask('thay bò bằng gà', b), 'ga', 'heo')
  both(ask('tôi không ăn bò nữa', b), 'heo')
  const menu = ask('Tách thành hai món', b)
  assert(menu.split && menu.ideas.length === 2)
  assert(
    menu.ideas.some((d) => d.topics.includes('bo')) &&
      menu.ideas.some((d) => d.topics.includes('heo')),
  )
  assert(menu.ideas.every((d) => !d.topics.includes('bo') || !d.topics.includes('heo')))
  both(ask('gộp chung', menu), 'bo', 'heo')
  const cook = ask('món thứ 2 nấu thế nào cho 4 người?', b)
  assert.equal(cook.context.people, 4)
  assert.equal(cook.recipe?.name, b.ideas[1].name)
  assert.equal(ask('cho 6 người', cook).recipe?.name, cook.recipe.name)
}
for (const q of [
  'thịt lợn với bò',
  'co ca thit lon va thit bo thi sao',
  'thịt bò + thịt heo',
  'cả heo lẫn bò',
  'tủ lạnh có thịt heo, thịt bò nấu gì',
  'bò với ba chỉ',
  'thịt heo và thịt bò',
  'vừa có bò vừa có lợn',
  'món có cả bò và heo',
  'bo va lon',
  'thịt bò thịt heo',
  'có thịt lợn thịt bò',
  'có cả bò và lợn ko',
  'heo với bò cho 3 người',
  'co ca bo va heo',
  'có món gì có cả thịt lợn và thịt bò không'.normalize('NFD'),
]) {
  both(ask(q, fish), 'bo', 'heo')
}
for (const q of [
  'bò hoặc heo',
  'thịt lợn hay bò',
  'một trong hai cũng được',
  'chỉ muốn ăn 1 trong 2 thôi',
]) {
  const r = ask(q, mix)
  for (const key of ['bo', 'heo'])
    assert(
      r.ideas?.some((d) => d.topics.includes(key)),
      q,
    )
  assert(r.ideas.every((d) => d.topics.includes('bo') || d.topics.includes('heo')))
}
both(ask('có món nào nữa không', mix), 'bo', 'heo')
assert(both(ask('món nào có nước', mix), 'bo', 'heo').ideas.every((d) => d.facets.includes('nuoc')))
both(ask('bỏ bò thêm gà', mix), 'heo', 'ga')
both(ask('bỏ thịt lợn', mix), 'bo')
assert(both(ask('thèm thịt gà', mix), 'ga').ideas.every((d) => !d.topics.includes('heo')))
both(ask('gà và nấm', mix), 'ga', 'nam')
both(ask('trứng và cà chua', mix), 'trung', 'ca chua')
both(ask('có cá và thịt bò', mix), 'ca', 'bo')
both(ask('món có cả thịt heo, thịt bò và cà chua', fish), 'heo', 'bo', 'ca chua')
assert.match(ask('món thứ 2 có tôm không', mix).reply, /Thịt viên.*tôm/)
assert.match(ask('quán nào có cả bò và heo').search, /thịt bò và thịt heo/)
const split = ask('có món gì có cá và lươn')
assert(split.split && split.ideas.length === 2)
assert.match(split.reply, /món riêng/)
assert(ask('cá và lươn trong cùng một món').blocked)
for (const prefs of [
  { veg: true },
  { avoid: ['Thịt heo'] },
  { avoid: ['Thịt bò'] },
  { avoid: ['Thịt'] },
]) {
  const r = ask(question, fish, prefs)
  assert(!r.ideas && r.blocked && !r.items.length && !r.recipe)
}
both(ask('không cay', mix), 'bo', 'heo')
assert(!ask('cách nấu bún bò giò heo', mix, { avoid: ['Thịt heo'] }).recipe)
const noSea = both(ask('không hải sản', mix), 'bo', 'heo')
assert(!noSea.ideas.some((d) => d.ingredients.includes('Hải sản')))
assert.deepEqual(ingredientList('ca hoi va ca chua'), ['ca hoi', 'ca chua'])
assert.deepEqual(ingredientList('ca phe o ca mau'), [])
const chef = ask('món nào nấu nhanh nhất', mix)
assert.equal(chef.ideas[0].name, 'Bò xào ba chỉ heo')
const tooFast = ask('tôi chỉ có 15 phút', mix)
assert(tooFast.blocked && !tooFast.ideas)
both(ask('Nấu trong 60 phút', tooFast), 'bo', 'heo')
assert(ask('nấu trong 20 phút').ideas.every((d) => recipeFor(d.key).minutes <= 20))
assert(ask('nấu dưới 20 phút').ideas.every((d) => recipeFor(d.key).minutes < 20))
let recipes = 0
for (const d of catalog) {
  const recipe = recipeFor(d.key)
  if (!recipe) continue
  recipes++
  assert.equal(ask('Cách nấu ' + d.name).recipe?.name, d.name)
  for (const count of [1, 2, 3, 4, 12]) {
    const items = groceries(recipe, count)
    assert.equal(items.length, new Set(items.map((x) => x.name)).size)
    assert(items.every((x) => x.amount > 0 && x.label.includes(x.name)))
  }
}
assert.equal(recipes, 14)
assert.equal(groceries(recipeFor(mix.ideas[1].key), 4)[0].amount, 300)
const liked = mix.ideas[1],
  disliked = mix.ideas[0]
const votes = { [liked.key]: 1, [disliked.key]: -1 }
const model = trainTaste(votes)
assert(model.score(liked) > 0 && model.score(disliked) < 0)
assert.equal(trainTaste().score(liked), 0)
const personalised = both(ask('Gợi ý hợp gu', mix, { dishVotes: votes }), 'bo', 'heo')
assert(!personalised.ideas.some((d) => votes[d.key]))
assert.equal(ask(question, fish, { dishVotes: votes }).ideas[0].key, liked.key)
assert.equal(ask(question, fish).ideas[0], disliked)
assert(ask('Gợi ý hợp gu', mix, { dishVotes: votes, avoid: ['Thịt bò'] }).blocked)
assert(ask('Gợi ý hợp gu', mix).blocked)
const keys = Object.keys(topicLabels).filter((k) => !['thit', 'chay', 'hai san'].includes(k))
let pairs = 0
for (const [i, a] of keys.entries())
  for (const b of keys.slice(i + 1)) {
    const pool = catalog.filter((d) => d.topics.includes(a) || d.topics.includes(b))
    // Skip parent/child queries such as "cá và cá hồi".
    if (a === 'ca' && b.startsWith('ca ') && b !== 'ca chua') continue
    const query = 'có cả ' + labelOf(a) + ' và ' + labelOf(b) + ' thì sao'
    const r = ask(query, fish)
    if (pool.some((d) => d.topics.includes(a) && d.topics.includes(b))) {
      both(r, a, b)
      continue
    }
    assert(r.split && [a, b].every((k) => r.ideas.some((d) => d.topics.includes(k))), query)
    const result = coverMeal(pool, [a, b], () => 0)
    assert.equal(result.length, 2, a + ' ' + b)
    assert([a, b].every((k) => result.some((d) => d.topics.includes(k))))
    pairs++
  }
console.log(
  turns,
  'ingredient chat turns;',
  pairs,
  'fallback pairs;',
  recipes,
  'recipes; session preference model OK',
)
