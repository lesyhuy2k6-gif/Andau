import { cities } from './src/data.js'
import fs from 'node:fs'
import { discover } from './discover.mjs'
const cached = JSON.parse(fs.readFileSync('src/stories.json', 'utf8'))
const seen = new Set(cached.flatMap((p) => [p.url, p.title.slice(0, 38)]).filter(Boolean))
const avoid =
  /chết|tai nạn|bắt giữ|tỉnh khác|tình hình|bão |cướp|lũ |quy hoạch|đầu tư|tử vong|vi phạm|chiến tranh|thiệt hại|tiêu cực|tội phạm|bị phạt|ngộ độc|bệnh |thuốc |tuyển |đấu thầu|đóng cửa|khai trương|nhân viên|bất động sản|dự án|tổ chức|tổ quốc|hàng không|sân bay|cơ quan|chính quyền|tranh chấp|Công an|chính phủ|cử tri|điều tra|học sinh/i
const match =
  /check.in|thăm |tham quan|điểm đến|du lịch|bánh|quán |món |bún |cơm |phở |cà phê|cafe|ăn gì|ăn sáng|ẩm thực|đặc sản|hải sản|nhà hàng|mì |ăn vặt|khám phá|FOOD TOUR|review|ăn ngon|ăn chơi|địa điểm/i
const results = []
for (const city of cities.keys()) {
  for (const topic of ['', 'quán ăn', 'đặc sản', 'địa điểm du lịch']) {
    const { rows, answered } = await discover({ city, topic })
    for (const r of rows) {
      if (
        (r.url && seen.has(r.url)) ||
        seen.has(r.title.slice(0, 38)) ||
        !match.test(r.title) ||
        avoid.test(r.title)
      )
        continue
      if (r.url) seen.add(r.url)
      seen.add(r.title.slice(0, 38))
      r.phone = ''
      r.title = r.title.replace(/[-–•_\s]+$/, '').slice(0, 84)
      results.push(r)
    }
    console.log(city, topic, answered, results.length)
    await new Promise((done) => setTimeout(done, 1200))
  }
}
fs.writeFileSync('more.json', JSON.stringify(results))
