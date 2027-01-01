import { writeFileSync } from 'node:fs'
import { cities, provinces, listings, locations, inquiries } from './src/data.js'
import { mapSearch, mapPin } from './src/maps.js'
const rows = [
  [
    'Khu vực',
    'Tỉnh, thành',
    'Loại',
    'Tên',
    'Địa chỉ có trong dữ liệu',
    'Mức đối chiếu (chưa xác minh Google)',
    'Tìm trên Google Maps',
    'Nguồn OpenStreetMap',
    'Mã Overture Maps',
    'Ngày cập nhật OSM',
    'Ngày cập nhật nguồn Overture',
    'Ghim cách đường cùng tên (m)',
    'Ghim tham khảo',
    'Phạm vi sử dụng',
  ],
]
for (const [city, name] of cities.entries()) {
  for (const x of [
    ...listings[city],
    ...inquiries.filter((f) => f.city === city),
    ...locations[city],
  ]) {
    rows.push([
      name,
      provinces[city],
      x.shop ? (x.id === 11 ? 'Cà phê' : 'Ăn uống') : 'Điểm đến',
      x.shop || x.name,
      x.address || '',
      x.corroborated
        ? 'Khớp tên và vị trí OSM + Overture'
        : x.shop
          ? 'Chưa khớp hai nguồn'
          : 'Mốc tham khảo',
      mapSearch(x),
      x.source || '',
      x.overture || '',
      x.osmDate || '',
      x.sourceDate || '',
      String(x.roadOffset ?? ''),
      mapPin(x),
      !x.shop
        ? 'Mốc tham khảo'
        : x.id
          ? 'Gợi ý theo dữ liệu, chưa xác nhận còn hoạt động'
          : 'Chỉ liên hệ để hỏi món nếu có số, chưa xác nhận thực đơn',
    ])
  }
}
const quoted = (text) => '"' + text.replace(/^(?=\s*[=+@-])/, "'").replaceAll('"', '""') + '"'
writeFileSync(
  process.argv[2] || 'Kiem-tra-Maps.csv',
  '\ufeff' + rows.map((row) => row.map(quoted).join(',')).join('\r\n') + '\r\n',
)
