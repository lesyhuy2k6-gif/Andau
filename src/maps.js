import { cities, provinces, normalize } from './data.js'
export const isPin = (p) => ['gps', 'pin'].includes(p.type)
export function label(p) {
  if (isPin(p)) return p.point.join(',')
  const name = p.shop || p.name
  const street =
    p.shop || p.type === 'shop'
      ? p.address || ''
      : (p.address || '').split(' · ')[0].replace('Gần đúng', '')
  const city = cities[p.city]
  return [
    name,
    street && !normalize(name).includes(normalize(street)) ? street : '',
    city,
    p.city === 10 || p.city === 23 ? provinces[p.city] : '',
    'Việt Nam',
  ]
    .filter(Boolean)
    .join(', ')
}
const validID = (p) => p?.google?.expires > Date.now() && p.google.id
export function mapSearch(p) {
  const q = new URLSearchParams({ api: '1', query: label(p) })
  if (validID(p)) q.set('query_place_id', validID(p))
  return 'https://www.google.com/maps/search/?' + q
}
export const mapPin = (p) =>
  'https://www.google.com/maps/search/?' +
  new URLSearchParams({ api: '1', query: p.point.join(',') })
export function route(stops, mode = '') {
  const params = new URLSearchParams({ api: '1', destination: label(stops.at(-1)) })
  if (validID(stops.at(-1))) params.set('destination_place_id', validID(stops.at(-1)))
  if (stops.length > 1 && validID(stops[0])) params.set('origin_place_id', validID(stops[0]))
  const via = stops.slice(1, -1)
  if (via.length && via.every(validID)) params.set('waypoint_place_ids', via.map(validID).join('|'))
  if (mode) params.set('travelmode', mode)
  if (stops.length > 1) params.set('origin', label(stops[0]))
  if (stops.length > 2) params.set('waypoints', stops.slice(1, -1).map(label).join('|'))
  return 'https://www.google.com/maps/dir/?' + params
}
export const directions = (p) => {
  if (p.google?.expires > Date.now() && p.google.id) {
    const link = new URL(route([p]))
    link.searchParams.set('destination_place_id', p.google.id)
    return link.href
  }
  return p.shop || p.type === 'shop' ? mapSearch(p) : route([p])
}
// A free-text match can land in another province. Chat only links to the
// matched venue's pin (or a live Place ID already checked for this venue).
export const venueMap = (p) => (validID(p) ? route([{ ...p, type: 'pin' }]) : mapPin(p))
export function searchNearby(term, p) {
  const query = term + ' gần ' + label(p)
  return 'https://www.google.com/maps/search/?' + new URLSearchParams({ api: '1', query })
}
