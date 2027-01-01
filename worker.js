export default {
  async fetch(request, env = {}) {
    const u = new URL(request.url)
    if (u.pathname === '/api/places')
      return handlePlaces(request, env.GOOGLE_PLACES_API_KEY, searchIndex, placeResolver.placeFacts)
    if (u.pathname === '/api/chat') return chatRequest(request, env.OPENAI_API_KEY)
    if (!['GET', 'HEAD'].includes(request.method))
      return new Response('Method not allowed', { status: 405 })
    if (u.pathname === '/api/nearby') {
      try {
        return Response.json(await landmarks(Object.fromEntries(u.searchParams)), {
          headers: { 'Cache-Control': 'private, max-age=3600' },
        })
      } catch {
        return Response.json([], { status: 503 })
      }
    }
    if (u.pathname === '/api/discover') {
      try {
        const payload = await discover(Object.fromEntries(u.searchParams))
        return Response.json(payload, { headers: { 'Cache-Control': 'private, max-age=300' } })
      } catch {
        return Response.json({ answered: 0, rows: [] }, { status: 400 })
      }
    }
    const asset = files[u.pathname === '/' ? '/index.html' : u.pathname]
    if (!asset) return new Response('Not found', { status: 404 })
    const data = atob(asset[1]),
      bytes = new Uint8Array(data.length)
    for (let i = 0; i < data.length; i++) bytes[i] = data.charCodeAt(i)
    return new Response(request.method === 'HEAD' ? null : bytes, {
      headers: {
        'Content-Type': asset[0],
        'Cache-Control': u.pathname.startsWith('/assets/')
          ? 'private, max-age=86400'
          : 'private, no-cache',
        'X-Content-Type-Options': 'nosniff',
      },
    })
  },
}
