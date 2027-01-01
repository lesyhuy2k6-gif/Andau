const version="d8c3a0772592f394"
const assets=["app-192.png","app-512.png","assets/MapView-CKRWeqNk.js","assets/MapView-vh-t_kPv.css","assets/be-vietnam-pro-extra-400-normal-BQfS5Kip.woff2","assets/be-vietnam-pro-extra-500-normal-CflTLoEw.woff2","assets/be-vietnam-pro-extra-600-normal-v09rR_zw.woff2","assets/be-vietnam-pro-extra-700-normal-DN8UCPaw.woff2","assets/be-vietnam-pro-latin-400-normal-CUeZSnpy.woff2","assets/be-vietnam-pro-latin-500-normal-Bbj_xnOx.woff2","assets/be-vietnam-pro-latin-600-normal-BIOSsb3K.woff2","assets/be-vietnam-pro-latin-700-normal-BTn4XQvX.woff2","assets/be-vietnam-pro-latin-ext-400-normal-D9tec7IF.woff2","assets/be-vietnam-pro-latin-ext-500-normal-CX8GRyty.woff2","assets/be-vietnam-pro-latin-ext-600-normal-DO8iRZIy.woff2","assets/be-vietnam-pro-latin-ext-700-normal--lFok7e8.woff2","assets/be-vietnam-pro-vietnamese-400-normal-DxWXQzWG.woff2","assets/be-vietnam-pro-vietnamese-500-normal-B9Cv-RWO.woff2","assets/be-vietnam-pro-vietnamese-600-normal-Cgpw_CRT.woff2","assets/be-vietnam-pro-vietnamese-700-normal-Cy3kG7ja.woff2","assets/index-0EwH4YPH.js","assets/index-CIpOZwUS.css","assets/nunito-cyrillic-1000-normal-CtacbME9.woff2","assets/nunito-cyrillic-900-normal-D_MguAhL.woff2","assets/nunito-cyrillic-ext-1000-normal-EQMwJE-A.woff2","assets/nunito-cyrillic-ext-900-normal-Dra-MekB.woff2","assets/nunito-extra-1000-normal-Du21sV2h.woff2","assets/nunito-extra-900-normal-BS00Y3kN.woff2","assets/nunito-latin-1000-normal-CPskclEb.woff2","assets/nunito-latin-900-normal-icjfHLl5.woff2","assets/nunito-latin-ext-1000-normal-BELu5FFt.woff2","assets/nunito-latin-ext-900-normal-DmIZLwLy.woff2","assets/nunito-vietnamese-1000-normal-u_Z8icqx.woff2","assets/nunito-vietnamese-900-normal-DjoOvrfE.woff2","avatar.svg","bowl.svg","icons/1f35a.svg","icons/1f35c.svg","icons/1f362.svg","icons/1f372.svg","icons/1f525.svg","icons/1f95f.svg","icons/1f964.svg","icons/1f990.svg","images/1.webp","images/10.webp","images/11.webp","images/12.webp","images/13.webp","images/14.webp","images/15.webp","images/16.webp","images/17.webp","images/18.webp","images/2.webp","images/3.webp","images/4.webp","images/5.webp","images/6.webp","images/7.webp","images/8.webp","images/9.webp","images/hero.webp","index.html","licenses/CDLA-Permissive-2.0.txt","licenses/be-vietnam-pro.txt","licenses/leaflet.txt","licenses/lucide-react.txt","licenses/nunito.txt","licenses/react-dom.txt","licenses/react.txt","manifest.webmanifest","map0.svg","map1.svg","map10.svg","map11.svg","map12.svg","map13.svg","map14.svg","map15.svg","map16.svg","map17.svg","map18.svg","map19.svg","map2.svg","map20.svg","map21.svg","map22.svg","map23.svg","map24.svg","map25.svg","map26.svg","map27.svg","map28.svg","map29.svg","map3.svg","map30.svg","map31.svg","map32.svg","map33.svg","map34.svg","map35.svg","map4.svg","map5.svg","map6.svg","map7.svg","map8.svg","map9.svg"]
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
