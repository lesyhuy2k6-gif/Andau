// version and assets are generated during the build. Keep each project in its own scope.
const base = new URL(self.registration.scope).pathname
const prefix = base === '/' ? 'andau-shell-' : 'andau-site:' + base + ':'
const cacheName = prefix + version
const paths = assets.map((file) => base + file)
// Never intercept API calls, uploads, queries, third-party content or map tiles.
const allowed = new Set(paths)
self.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(cacheName)
      try {
        await cache.addAll(
          paths.map(
            (path) =>
              new Request(path, { cache: 'reload', credentials: 'omit', redirect: 'error' }),
          ),
        )
        await self.skipWaiting()
      } catch (error) {
        await caches.delete(cacheName)
        throw error
      }
    })(),
  )
})
self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys()
      await Promise.all(
        keys
          .filter((key) => key.startsWith(prefix) && key !== cacheName)
          .map((key) => caches.delete(key)),
      )
      await self.clients.claim()
    })(),
  )
})
self.addEventListener('fetch', (event) => {
  const req = event.request
  const url = new URL(req.url)
  if (
    req.method !== 'GET' ||
    url.origin !== self.location.origin ||
    url.search ||
    req.headers.has('range')
  )
    return
  const name = url.pathname === base ? base + 'index.html' : url.pathname
  if (!allowed.has(name)) return
  event.respondWith(
    (async () => {
      const stored = await caches.match(name, { cacheName })
      return stored || fetch(req)
    })(),
  )
})
