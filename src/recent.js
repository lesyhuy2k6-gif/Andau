const day = 86400000
export function recent(r, now = Date.now()) {
  const ts = Date.parse(r.date)
  return Number.isFinite(ts) && ts <= now && ts >= Math.floor(now / day) * day - 119 * day
}
const domains = { Facebook: 'facebook.com', TikTok: 'tiktok.com', YouTube: 'youtube.com' }
export function searchWeb(q, site = '', days = 120) {
  const now = new Date(),
    after = new Date(now.getTime() - days * day).toISOString().slice(0, 10)
  const term = [
    domains[site] ? 'site:' + domains[site] : '',
    q
      .replace(/[^\p{L}\p{N} ]/gu, ' ')
      .trim()
      .split(/\s+/)
      .slice(0, 14)
      .join(' '),
    'after:' + after,
  ]
    .filter(Boolean)
    .join(' ')
  return 'https://www.google.com/search?' + new URLSearchParams({ q: term, hl: 'vi' })
}
export function usable(rows, cities) {
  return rows
    .filter((r) => recent(r))
    .map((r) => {
      if (r.reference || !r.url || r.url.startsWith('https://news.google.com/')) {
        return { ...r, reference: true, url: searchWeb(cities[r.city] + ' ' + r.title, r.site) }
      }
      return r
    })
}
