const cities = [
  'Hà Tĩnh',
  'Huế',
  'Đà Nẵng',
  'Hà Nội',
  'TP. Hồ Chí Minh',
  'Đà Lạt',
  'Hội An',
  'Nha Trang',
  'Cần Thơ',
  'Hải Phòng',
  'Vinh',
  'Quy Nhơn',
  'Vũng Tàu',
  'Hạ Long',
  'Sa Pa',
  'Phú Quốc',
  'Ninh Bình',
  'Đồng Hới',
  'Buôn Ma Thuột',
  'Hà Giang',
  'Cao Bằng',
  'Lạng Sơn',
  'Lai Châu',
  'Điện Biên Phủ',
  'Sơn La',
  'Thái Nguyên',
  'Việt Trì',
  'Bắc Ninh',
  'Hưng Yên',
  'Thanh Hóa',
  'Kon Tum',
  'Biên Hòa',
  'Tây Ninh',
  'Mỹ Tho',
  'Vĩnh Long',
  'Cà Mau',
]
const platforms = {
  Facebook: 'facebook.com',
  TikTok: 'tiktok.com',
  YouTube: 'youtube.com',
  'Báo chí': '',
}
const plain = (s) => s.normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase().replaceAll('đ', 'd')
const clean = (s) =>
  s
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(
      /&(amp|lt|gt|quot|apos|#39|#x27);/g,
      (_, k) => ({ amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" })[k] || "'",
    )
    .replace(/<[^>]*>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
const citySlug = (s) => plain(s).replace(/[^a-z]/g, '')
const topics =
  /\b(mon|quan|nha hang|an gi|am thuc|review|food|foodtour|cafe|ca phe|ca phe|an vat|an sang|dac san|an ngon|an dem|buffet|banh|com|bun|pho bo|che |nuong|hai san|du lich|diem den|tham quan|kham pha|check in|an uong|mi quang|lau|chua|bao tang|bien|du khach)\b/
const reject =
  /que quan|tui ni long|nhat ban|an ninh|quan doi|hoc sinh|cong an|vi pham|truy dieu|truy to|tu thien|thuong vong|xe may|vu viec|nhan vien|benh vien|ng[o] doc|tuyen dung|tuyen nhan|tuyen gap|tu vong|tai nan|truy na|dieu tra|khoi to|tu thien|canh bao|mat tich|gia dat|bat dong san|phan lo|dau thau|mua ban|thanh ly|cho thue|ung ho|ho tro dong bao|lua dao/
// Separate destinations from homonymous streets and personal names.
export function mentionsArea(text, city) {
  const words = plain(text)
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
  if (city === 4) return /tphcm|saigon|hochiminh/.test(citySlug(text))
  if (city === 10)
    return (
      /\b(thanh pho vinh|tp vinh|thanh vinh|pho vinh|vinh nghe an|vinh nghe|vinh city)\b/.test(
        words,
      ) && !/\b(tra vinh|vinh long|vinh phuc|vinh yen)\b/.test(words)
    )
  if (city === 23)
    return (
      /\b(tp dien bien phu|thanh pho dien bien phu|muong thanh|muong phang|doi a1|tinh dien bien)\b/.test(
        words,
      ) && !/\b(binh thanh|gia dinh|ba ria|ho chi minh|sai gon|da nang)\b/.test(words)
    )
  return citySlug(text).includes(citySlug(cities[city]))
}
const fresh = (stamp) =>
  stamp <= Date.now() && stamp >= (Math.floor(Date.now() / 86400000) - 119) * 86400000
export function parseFeed(xml, city, site, topic) {
  let result = [],
    seen = new Set()
  for (const part of xml.split('<item>').slice(1)) {
    const text = clean(part.match(/<title>([\s\S]*?)<\/title>/)?.[1] || '').normalize('NFKC')
    const url = clean(part.match(/<link>([^<]*)<\/link>/)?.[1] || '')
    const stamp = Date.parse(part.match(/<pubDate>([^<]+)</)?.[1])
    const source = part.match(/<source url="https?:\/\/([^/"]+)/)?.[1] || ''
    const host = platforms[site]
    if (host && !(source === host || source.endsWith('.' + host))) continue
    if (!/^https:\/\/news\.google\.com\/rss\/articles\//.test(url) || !fresh(stamp)) continue
    const raw = plain(text)
    if (!mentionsArea(text, city) || reject.test(raw) || !topics.test(raw)) continue
    if (
      topic &&
      !plain(topic)
        .split(/\s+/)
        .some((w) => w.length >= 2 && raw.includes(w))
    )
      continue
    const title = text
      .replace(/\s+- (Facebook|YouTube|TikTok)$/i, '')
      .split(/#|📞|☎|hotline|liên hệ|đặt bàn|điện thoại/i)[0]
      .replace(/(?:\+?84|0)(?:[ .-]?\d){9,10}/g, '')
      .trim()
      .slice(0, 100)
    if (
      /^(.*?\. )?xem thêm[:…]/i.test(title) ||
      title.length < 15 ||
      seen.has(plain(title).slice(0, 38))
    )
      continue
    seen.add(plain(title).slice(0, 38))
    const numbers = [
      ...text.matchAll(
        /(?:hotline|đặt bàn|đặt món|hotline\/zalo|đặt hàng)\s*[:.-]?\s*((?:0|\+84)(?:[ .-]?\d){9,10})(?!\d)/gi,
      ),
    ]
    const num = numbers.length === 1 ? numbers[0][1].replace(/\D/g, '').replace(/^84/, '0') : ''
    const phone = /^0([35789]\d{8}|2\d{9})$/.test(num) ? num : ''
    result.push({
      title,
      city,
      reference: true,
      site,
      date: new Date(stamp).toISOString().slice(0, 10),
      phone,
    })
  }
  return result.sort((a, b) => b.date.localeCompare(a.date)).slice(0, 12)
}
export async function discover(input, fetcher = fetch) {
  const city = Number(input.city)
  const topic = String(input.topic || '')
    .normalize('NFC')
    .replace(/[^\p{L} \d]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 64)
  if (!Number.isInteger(city) || !cities[city] || /\d{7}/.test(topic)) throw Error('bad request')
  const tasks = Object.entries(platforms).map(async ([site, domain]) => {
    const q = [
      topic || (domain ? 'món ngon' : 'điểm đến du lịch'),
      city === 10
        ? '("TP Vinh" OR "Vinh Nghệ An" OR "thành phố Vinh")'
        : city === 23
          ? '("TP Điện Biên Phủ" OR "Mường Phăng" OR "thành phố Điện Biên Phủ")'
          : city === 4
            ? '("TPHCM" OR "Sài Gòn")'
            : '"' + cities[city] + '"',
      domain ? 'site:' + domain : '',
      'when:120d',
    ]
      .join(' ')
      .trim()
    const url =
      'https://news.google.com/rss/search?' +
      new URLSearchParams({ q, hl: 'vi', gl: 'VN', ceid: 'VN:vi' })
    const res = await fetcher(url, {
      headers: {
        Accept: 'application/rss+xml, application/xml;q=0.9, text/xml;q=0.8',
        'Accept-Language': 'vi-VN,vi;q=0.9',
        'User-Agent': 'AnDau/1.0 (https://an-dau-viet-nam-ht.toughridge256.chatgpt.site/)',
      },
      signal: AbortSignal.timeout(9500),
      cf: { cacheTtl: 1800, cacheEverything: true },
    })
    if (!res.ok) throw Error('RSS ' + res.status)
    const xml = await res.text()
    if (!xml.includes('<rss') || xml.length > 2500000) throw Error('No XML')
    return parseFeed(xml, city, site, topic)
  })
  const newspapers = ['tuoitre.vn', 'thanhnien.vn'].map(async (host) => {
    const res = await fetcher('https://' + host + '/rss/du-lich.rss', {
      signal: AbortSignal.timeout(6500),
      cf: { cacheTtl: 3600, cacheEverything: true },
    })
    if (!res.ok) throw Error('RSS ' + res.status)
    const xml = await res.text()
    if (!xml.includes('<rss')) throw Error('No XML')
    return xml
      .split('<item>')
      .slice(1)
      .flatMap((part) => {
        const field = (name) =>
          clean(part.split('<' + name + '>')[1]?.split('</' + name + '>')[0] || '')
        const title = field('title'),
          url = field('link'),
          stamp = Date.parse(field('pubDate'))
        const text = plain(title + ' ' + field('description'))
        if (
          !url.startsWith('https://' + host + '/') ||
          !fresh(stamp) ||
          !mentionsArea(text, city) ||
          reject.test(text) ||
          !topics.test(text)
        )
          return []
        if (
          topic &&
          !plain(topic)
            .split(' ')
            .some((w) => w.length > 1 && text.includes(w))
        )
          return []
        return [
          {
            title: title.slice(0, 100),
            city,
            url,
            site: 'Báo chí',
            date: new Date(stamp).toISOString().slice(0, 10),
            phone: '',
          },
        ]
      })
      .slice(0, 8)
  })
  const responses = await Promise.allSettled([...tasks, ...newspapers])
  return {
    status: responses.map((r) =>
      r.status === 'fulfilled'
        ? 'OK'
        : /^RSS [0-9]{3}$|^No XML$/.test(r.reason?.message)
          ? r.reason.message
          : r.reason?.name || 'Error',
    ),
    direct: responses.slice(4).filter((r) => r.status === 'fulfilled').length,
    answered: responses.slice(0, 4).filter((r) => r.status === 'fulfilled').length,
    rows: responses.flatMap((r) => r.value || []),
  }
}

// The server receives only a rounded map centre. The browser applies the exact radius.
export async function landmarks(input, fetcher = fetch) {
  const lat = Number(input.lat),
    lng = Number(input.lng)
  if (!Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180)
    throw Error('Invalid position')
  const params = new URLSearchParams({
    action: 'query',
    format: 'json',
    list: 'geosearch',
    gscoord: lat.toFixed(2) + '|' + lng.toFixed(2),
    gsradius: 10000,
    gslimit: 100,
  })
  const res = await fetcher('https://vi.wikipedia.org/w/api.php?' + params, {
    signal: AbortSignal.timeout(7000),
    headers: { 'User-Agent': 'AnDau/1.0 (https://an-dau-viet-nam-ht.toughridge256.chatgpt.site/)' },
    cf: { cacheTtl: 86400, cacheEverything: true },
  })
  if (!res.ok) throw Error('unavailable')
  const json = await res.json()
  return (json.query?.geosearch || [])
    .filter(
      (r) =>
        /^(bảo tàng|cầu |đền |đình |đại nội|khu (du lịch|di tích|lưu niệm)|sân vận động|chợ |thành cổ|vườn quốc gia|công viên|chùa |nhà (thờ|hát)|quảng trường|bãi (biển|tắm)|biển |lăng |điện |núi |hồ |tháp |làng |suối |thác |hang |động |đảo |hoàng thành|phố (cổ|đi bộ)|vịnh |tượng đài)/iu.test(
          r.title,
        ) &&
        !r.title.includes('(') &&
        !/[<>]/.test(r.title) &&
        Number.isInteger(r.pageid) &&
        Number.isFinite(r.lat) &&
        Number.isFinite(r.lon),
    )
    .map((r) => ({
      name: r.title,
      point: [r.lat, r.lon],
      type: 'wiki',
      wiki: 'https://vi.wikipedia.org/?curid=' + r.pageid,
    }))
}
