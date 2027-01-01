import { chatRequest } from './chat-server.mjs'
import { Readable } from 'node:stream'
export async function localChat(req, res) {
  try {
    const opts = { method: req.method, headers: req.headers }
    if (req.method === 'POST') {
      opts.body = Readable.toWeb(req)
      opts.duplex = 'half'
    }
    const url = 'http://' + req.headers.host + '/api/chat'
    const response = await chatRequest(new Request(url, opts), process.env.OPENAI_API_KEY)
    res.writeHead(response.status, Object.fromEntries(response.headers))
    res.end(await response.text())
  } catch {
    res.writeHead(400).end()
  }
}
