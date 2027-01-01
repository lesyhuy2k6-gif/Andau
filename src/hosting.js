// Vite uses "./" for the portable static site and "/" for the full web server.
// Node scripts also import data.js outside Vite.
const base = import.meta.env?.BASE_URL || '/'
export function mediaUrl(path) {
  return globalThis.localMedia?.[path] || base + path.slice(1)
}

export function hasServer() {
  return (
    import.meta.env?.MODE !== 'pages' &&
    !globalThis.localMedia &&
    /^https?:$/.test(location.protocol)
  )
}
