// Shared between the Node server and the bundled Worker. Only known catalogue keys are accepted.
export function createPlaceResolver({ label, normalize, distance }) {
  const fields =
    'id,displayName,location,formattedAddress,googleMapsUri,rating,userRatingCount,nationalPhoneNumber,currentOpeningHours,photos,parkingOptions,businessStatus,attributions'
  const text = (s) => normalize(s || '').replace(/[^a-z0-9]/g, '')
  function identifyPlace(f, places) {
    const number = f.address?.match(/^\d+[a-z]?\b/i)?.[0]
    const matches = places.filter((p) => {
      if (
        !['OPERATIONAL', 'CLOSED_TEMPORARILY', 'CLOSED_PERMANENTLY'].includes(p.businessStatus) ||
        !p.id ||
        !p.location ||
        text(p.displayName?.text) !== text(f.shop)
      )
        return false
      if (
        !Number.isFinite(p.location.latitude) ||
        !Number.isFinite(p.location.longitude) ||
        distance(f.point, [p.location.latitude, p.location.longitude]) > 0.08
      )
        return false
      const address = normalize(p.formattedAddress || '')
      const strip = (x) =>
        normalize(x)
          .split(',')[0]
          .replace(/^(?:so )?\s*/, '')
          .replace(/\b(?:duong|pho|d\.)\s+/g, '')
          .replace(/\s+/g, ' ')
          .trim()
      const expected = strip(f.address || '')
      const actual = strip(address)
      if (!expected || !actual) return false
      if (number) return expected === actual
      return actual === expected || actual.replace(/^\d+[a-z]?\s+/, '') === expected
    })
    return matches.length === 1 ? matches[0] : null
  }
  function matchPlace(f, places) {
    const match = identifyPlace(f, places)
    return match?.businessStatus === 'OPERATIONAL' ? match : null
  }
  const safe = (s) => (/^https:\/\//.test(s) ? s : undefined)
  async function placeFacts(key, f, request = fetch) {
    const headers = {
      'Content-Type': 'application/json',
      'X-Goog-Api-Key': key,
      'X-Goog-FieldMask': fields
        .split(',')
        .map((x) => 'places.' + x)
        .join(','),
    }
    const response = await request('https://places.googleapis.com/v1/places:searchText', {
      method: 'POST',
      headers,
      signal: AbortSignal.timeout(8500),
      body: JSON.stringify({
        textQuery: label(f),
        languageCode: 'vi',
        regionCode: 'VN',
        locationBias: {
          circle: { center: { latitude: f.point[0], longitude: f.point[1] }, radius: 120 },
        },
      }),
    })
    if (!response.ok) throw Error('Places unavailable')
    const p = identifyPlace(f, (await response.json()).places || [])
    if (!p) return null
    if (p.businessStatus !== 'OPERATIONAL')
      return { closed: true, temporary: p.businessStatus === 'CLOSED_TEMPORARILY' }
    const tel = (p.nationalPhoneNumber || '').replace(/\s/g, '')
    const out = {
      id: p.id,
      uri: safe(p.googleMapsUri),
      address: p.formattedAddress,
      phone: /^0\d{9,10}$/.test(tel) ? tel : null,
      rating: p.rating,
      reviews: p.userRatingCount,
      open: p.currentOpeningHours?.openNow,
      closes: p.currentOpeningHours?.nextCloseTime,
      parking: [
        'freeParkingLot',
        'paidParkingLot',
        'freeGarageParking',
        'paidGarageParking',
        'valetParking',
      ].some((k) => p.parkingOptions?.[k] === true),
      providers: (p.attributions || []).map((x) => ({
        name: x.provider,
        uri: safe(x.providerUri),
      })),
    }
    const photo = p.photos?.[0]
    if (photo?.name?.startsWith('places/' + p.id + '/photos/')) {
      try {
        const img = await request(
          'https://places.googleapis.com/v1/' +
            photo.name +
            '/media?maxWidthPx=840&skipHttpRedirect=true',
          { headers: { 'X-Goog-Api-Key': key }, signal: AbortSignal.timeout(6000) },
        )
        if (img.ok) {
          out.photo = safe((await img.json()).photoUri)
          out.authors =
            photo.authorAttributions?.map((x) => ({ name: x.displayName, uri: safe(x.uri) })) || []
        }
      } catch {}
    }
    return out
  }

  return { matchPlace, placeFacts }
}
export async function handlePlaces(request, key, venues, placeFacts) {
  const send = (value, status = 200) =>
    Response.json(value, { status, headers: { 'Cache-Control': 'no-store' } })
  if (request.method === 'GET') return send({ enabled: !!key })
  const url = new URL(request.url)
  if (
    !key ||
    request.method !== 'POST' ||
    request.headers.get('Origin') !== url.origin ||
    request.headers.get('X-AnDau') !== 'check'
  )
    return send({}, 403)
  const shop = venues.get(url.searchParams.get('shop'))
  if (!shop) return send({}, 404)
  try {
    return send({ place: await placeFacts(key, shop) })
  } catch {
    return send({}, 503)
  }
}
