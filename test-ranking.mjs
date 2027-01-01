import assert from 'node:assert/strict'
import { combinations } from './src/pair.js'
import { listings } from './src/data.js'

const sample = listings[0].filter(f => f.id !== 11)
const meal = { ...sample[0], d: 1, min: 20, max: 40 }
const other = { ...sample.find(f => f.name !== meal.name), point: meal.point, d: 0.8, min: 20, max: 35 }
const drink = { ...listings[0].find(f => f.id === 11), d: 1 }
const pool = [other, meal, drink].map(f => ({ ...f, hours: undefined }))
const saved = [meal.key]
const best = combinations(pool, { saved })[0]
assert.equal(best.stops[0].key, meal.key)
assert.equal(best.max, meal.max + drink.max)
assert.equal(combinations(pool, { saved, mode:'cheap' })[0].stops[0].key, other.key)
assert.equal(combinations(pool, { saved, visits:saved, fresh:true }).length, 1)
assert.equal(combinations(pool, { coffee:false, mode:'near' })[0].stops[0].key, other.key)
assert.deepEqual(combinations([meal]), [])
console.log('Ranking and visit filters OK')
