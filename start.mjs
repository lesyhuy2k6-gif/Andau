import { localPlaces } from './places.mjs'
import { createServer } from 'node:http'
import { localChat } from './chat-node.mjs'
import worker from './worker-build/server/index.js'

const port = Number(process.env.PORT || 5173)
const host = '127.0.0.1'
const origin = 'http://' + host + ':' + port
const server = createServer(async (req, res) => {
  try {
    if (![host + ':' + port, 'localhost:' + port].includes(req.headers.host)) {
      res.writeHead(403).end()
      return
    }
    if (req.url.split('?')[0] === '/api/places') return localPlaces(req, res)
    if (req.url === '/api/chat') return localChat(req, res)
    if (!['GET', 'HEAD'].includes(req.method)) {
      res.writeHead(405).end()
      return
    }
    const response = await worker.fetch(new Request(origin + req.url, { method: req.method }))
    const body = Buffer.from(await response.arrayBuffer())
    res.writeHead(response.status, Object.fromEntries(response.headers))
    res.end(body)
  } catch {
    res
      .writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' })
      .end('Không xử lý được yêu cầu.')
  }
})
server.on('error', (err) => {
  console.error(
    err.code === 'EADDRINUSE'
      ? 'Cổng đang được sử dụng. Hãy đổi PORT hoặc tắt bản đang chạy.'
      : err.message,
  )
  process.exitCode = 1
})
server.listen(port, host, () => console.log('Mở ĂnĐâu tại ' + origin + '  •  Nhấn Ctrl+C để dừng.'))
