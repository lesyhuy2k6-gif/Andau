import { localPlaces } from './places.mjs'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { discover, landmarks } from './discover.mjs'
import { localChat } from './chat-node.mjs'
const host = process.env.CODEX_PREVIEW_HOST
function register(server) {
  server.middlewares.use('/api/places', localPlaces)
  server.middlewares.use('/api/chat', localChat)
  for (const [path, fn] of [
    ['/api/discover', discover],
    ['/api/nearby', landmarks],
  ])
    server.middlewares.use(path, async (req, res) => {
      res.setHeader('Content-Type', 'application/json')
      try {
        const params = Object.fromEntries(new URL(req.url, 'http://localhost').searchParams)
        res.end(JSON.stringify(await fn(params)))
      } catch {
        res.statusCode = 400
        res.end('{}')
      }
    })
}
export default defineConfig({
  plugins: [
    react(),
    { name: 'discovery', configureServer: register, configurePreviewServer: register },
  ],
  server: { allowedHosts: host ? [host] : [] },
})
