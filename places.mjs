// Optional server-side Google Places API (New) adapter. Catalogue keys only.
import { listings, distance, normalize } from './src/data.js'
import { label } from './src/maps.js'
import { createPlaceResolver } from './place-check.mjs'
export const { matchPlace, placeFacts } = createPlaceResolver({ label, normalize, distance })
const venues = new Map(listings.flat().map((f) => [f.key, f]))
export async function localPlaces(req, res) {
  const key = process.env.GOOGLE_PLACES_API_KEY
  const send = (value, status = 200) => {
    res.writeHead(status, { 'content-type': 'application/json', 'cache-control': 'no-store' })
    res.end(JSON.stringify(value))
  }
  if (req.method === 'GET') return send({ enabled: !!key })
  if (
    !key ||
    req.method !== 'POST' ||
    req.headers.origin !== 'http://' + req.headers.host ||
    req.headers['x-andau'] !== 'check'
  )
    return send({}, 403)
  const f = venues.get(new URL(req.url, 'http://localhost').searchParams.get('shop'))
  if (!f) return send({}, 404)
  try {
    return send({ place: await placeFacts(key, f) })
  } catch {
    return send({}, 503)
  }
}
