import { byKey } from './taste.js'

export function recentKeys(list, key) {
  return byKey.has(key) ? [key, ...list.filter((k) => k !== key)].slice(0, 20) : list
}

// A portable notebook contains only stable catalogue keys, explicit notes and badges.
// No recent views, locations, payment records, external links or chat messages.
export function notebookData({ saved, visits, notes, stamps }) {
  return {
    format: 'andau-notebook',
    version: 1,
    saved: [...new Set(saved.filter((key) => byKey.has(key)))],
    visits: [...new Set(visits.filter((key) => byKey.has(key)))],
    stamps: [...new Set(stamps.filter((n) => Number.isInteger(n) && n >= 0 && n < 30))],
    notes: Object.fromEntries(
      Object.entries(notes)
        .filter(([key]) => byKey.has(key))
        .map(([key, { text, stars }]) => [key, { text, stars }]),
    ),
  }
}

export function readNotebook(json) {
  const fail = () => {
    throw Error('Tệp không đúng định dạng sổ tay ĂnĐâu.')
  }
  if (typeof json !== 'string' || json.length > 2000000) fail()
  let data
  try {
    data = JSON.parse(json.replace(/^\uFEFF/, ''))
  } catch {
    fail()
  }
  if (
    data?.format !== 'andau-notebook' ||
    data.version !== 1 ||
    !data.notes ||
    typeof data.notes !== 'object' ||
    Array.isArray(data.notes) ||
    Object.keys(data.notes).length > 5000
  )
    fail()
  for (const field of ['saved', 'visits', 'stamps']) {
    if (!Array.isArray(data[field]) || data[field].length > 5000) fail()
    for (const n of data[field]) {
      if (
        field === 'stamps'
          ? !Number.isInteger(n) || n < 0 || n >= 30
          : typeof n !== 'string' || n.length > 60
      )
        fail()
    }
  }
  for (const value of Object.values(data.notes)) {
    if (
      !value ||
      typeof value.text !== 'string' ||
      value.text.length > 360 ||
      !Number.isInteger(value.stars) ||
      value.stars < 0 ||
      value.stars > 5
    )
      fail()
  }
  const result = notebookData(data)
  const missing = new Set(
    [...data.saved, ...data.visits, ...Object.keys(data.notes)].filter((k) => !byKey.has(k)),
  )
  return { ...result, missing: missing.size }
}
export function mergeNotebook(here, added) {
  return {
    saved: [...added.saved.filter((k) => !here.saved.includes(k)), ...here.saved],
    visits: [...new Set([...here.visits, ...added.visits])],
    stamps: [...new Set([...here.stamps, ...added.stamps])],
    notes: { ...added.notes, ...here.notes },
  }
}
