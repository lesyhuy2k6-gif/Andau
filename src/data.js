import { mediaUrl } from './hosting.js'
import audit from './audit.json' with { type: 'json' }
import evidence from './evidence.json' with { type: 'json' }
// Coordinates derived from OpenStreetMap, © OpenStreetMap contributors (ODbL).
// The Hà Tĩnh museum is an estimate on Nguyễn Huy Tự, based on the published address.
import snapshot from './regions.json' with { type: 'json' }
export const cities = snapshot.regions.map((r) => r.city)
export const provinces = snapshot.regions.map((r) => r.province)
const excluded = new Set(snapshot.exclude)
export const mapBounds = snapshot.regions.map((r) => r.bounds)
const original = [
  [
    ['Bảo tàng Hà Tĩnh', 18.35153, 105.89527, 'museum', '221 Nguyễn Huy Tự · Gần đúng'],
    ['Sân vận động Hà Tĩnh', 18.333325, 105.907676, 'stadium'],
    ['Chợ Hà Tĩnh', 18.338076, 105.904628, 'market'],
    ['Công viên Lý Tự Trọng', 18.339102, 105.902069, 'park'],
    ['Vincom Plaza Hà Tĩnh', 18.337695, 105.895774, 'market'],
    ['Công viên Trần Phú', 18.350513, 105.892171, 'park'],
    ['Trung tâm Văn hóa Hà Tĩnh', 18.339703, 105.898462, 'landmark'],
    ['Đền Võ Miếu', 18.34217, 105.908584, 'landmark'],
    ['Biển Thiên Cầm', 18.277138, 106.098072, 'beach'],
    ['Ngã ba Đồng Lộc', 18.398992, 105.73848, 'landmark'],
    ['Chùa Hương Tích', 18.538371, 105.789392, 'landmark'],
    ['Khu lưu niệm Nguyễn Du', 18.664766, 105.766721, 'museum'],
    ['Chợ Giang Đình', 18.663182, 105.759296, 'market'],
    ['Ga cáp treo Hương Tích', 18.527594, 105.784163, 'landmark'],
  ],
  [
    ['Cầu Trường Tiền', 16.468892, 107.588862, 'bridge'],
    ['Ngọ Môn', 16.467703, 107.579155, 'landmark'],
    ['Bảo tàng Cổ vật Cung đình Huế', 16.471399, 107.581892, 'museum'],
    ['Sân vận động Tự Do', 16.467325, 107.597596, 'stadium'],
    ['Chợ Đông Ba', 16.47292, 107.589109, 'market'],
    ['Đại Nội Huế', 16.468973, 107.578127, 'landmark'],
    ['Điện Thái Hòa', 16.468836, 107.578358, 'landmark'],
    ['Công viên Thương Bạc', 16.468384, 107.585428, 'park'],
    ['Chùa Thiên Mụ', 16.45372, 107.544581, 'landmark'],
    ['Lăng Khải Định', 16.399017, 107.590339, 'landmark'],
    ['Quốc Tử Giám', 16.47067, 107.582594, 'landmark'],
  ],
  [
    ['Cầu Rồng', 16.06114, 108.227056, 'bridge'],
    ['Chợ Hàn', 16.068269, 108.224517, 'market'],
    ['Bảo tàng Đà Nẵng', 16.074919, 108.223829, 'museum'],
    ['Bảo tàng Mỹ thuật Đà Nẵng', 16.071209, 108.217712, 'museum'],
    ['Bảo tàng Điêu khắc Chăm', 16.060401, 108.223282, 'museum'],
    ['Cầu Sông Hàn', 16.07214, 108.226811, 'bridge'],
    ['Bãi biển Mỹ Khê', 16.075625, 108.246878, 'beach'],
    ['Công viên APEC', 16.058099, 108.223308, 'park'],
    ['Chợ Cồn', 16.068133, 108.214379, 'market'],
    ['Nhà thờ Chính tòa Đà Nẵng', 16.066705, 108.223015, 'landmark'],
    ['Làng Bích Họa Đà Nẵng', 16.06071, 108.220025, 'landmark'],
  ],
]
export const locations = snapshot.regions.map(({ spots }, city) =>
  [...(original[city] || []), ...spots].map(([name, lat, lng, type, address]) => ({
    city,
    name,
    point: [lat, lng],
    type,
    address,
  })),
)

export const categories = [
  ['Tất cả'],
  ['Đặc sản', '1f525'],
  ['Món nước', '1f35c'],
  ['Cơm', '1f35a'],
  ['Các loại bánh', '1f95f'],
  ['Hải sản', '1f990'],
  ['Ăn vặt', '1f362'],
  ['Đồ uống', '1f964'],
  ['Cà phê chill'],
]
export const restrictions = [
  'Hải sản',
  'Tôm',
  'Cá',
  'Thịt heo',
  'Thịt bò',
  'Thịt gà',
  'Trứng',
  'Sữa',
  'Đậu phộng',
  'Đậu nành',
  'Lúa mì',
  'Đồ cay',
  'Hành',
  'Nấm',
  'Dừa',
  'Lươn',
  'Mực',
  'Mắm',
  'Mè',
]
// Typical ingredients and price ranges in thousands of VND, not vendor-specific menus.
const recipes = [
  [
    'Ram bánh mướt',
    [4],
    25,
    40,
    'Thịt heo, Trứng, Hành, Mắm, Cá, Nấm, Đồ cay',
    'Bánh mướt tráng mỏng, mềm và thơm mùi gạo. Cuốn bánh quanh chiếc ram giòn rụm, thêm rau sống rồi chấm nước mắm tỏi ớt.',
  ],
  [
    'Bún bò Huế',
    [2],
    35,
    55,
    'Thịt bò, Thịt heo, Hành, Mắm, Cá, Tôm, Đồ cay',
    'Bún sợi to, thịt bò thái lát và giò heo trong nước dùng thơm sả, đậm vị mắm ruốc và sa tế.',
  ],
  [
    'Bánh bèo Hà Tĩnh',
    [4, 6, 5],
    15,
    30,
    'Tôm, Thịt heo, Hành, Mắm, Cá, Đồ cay',
    'Lớp bột lọc dai trong ôm lấy nhân tôm thịt. Bánh ăn cùng hành phi, rau thơm và nước mắm chua ngọt.',
  ],
  [
    'Cháo canh Hà Tĩnh',
    [2, 5],
    30,
    45,
    'Lúa mì, Tôm, Trứng, Thịt heo, Hành, Mắm, Cá, Đồ cay',
    'Sợi bột mì dày, mềm trong nước dùng sánh nhẹ, ăn kèm tôm, giò, trứng cút và hành lá.',
  ],
  [
    'Mực nướng',
    [5],
    100,
    180,
    'Mực, Đồ cay, Mắm, Cá',
    'Mực nướng xém cạnh, thịt ngọt và giòn, thường ăn kèm muối ớt chanh và rau thơm.',
  ],
  [
    'Bún thịt nướng',
    [2],
    30,
    50,
    'Thịt heo, Đậu phộng, Hành, Mắm, Cá, Đồ cay, Đậu nành',
    'Thịt heo nướng thơm trên than, bún tươi, rau sống và đồ chua. Trộn đều với nước chấm trước khi ăn.',
  ],
  [
    'Súp lươn',
    [2],
    35,
    55,
    'Lươn, Hành, Đồ cay, Mắm, Cá, Lúa mì',
    'Thịt lươn xào nghệ, nước súp cay ấm và rau răm. Thử chấm cùng bánh mì nóng giòn.',
  ],
  [
    'Cơm chay',
    [3],
    25,
    45,
    'Đậu nành, Nấm, Lúa mì, Hành',
    'Cơm trắng dẻo ăn với đậu hũ sốt cà, nấm và rau củ xào theo mùa.',
  ],
  [
    'Bánh mì thịt nướng',
    [4, 6],
    20,
    35,
    'Lúa mì, Trứng, Sữa, Thịt heo, Hành, Đồ cay, Đậu nành, Mắm, Cá',
    'Bánh mì vỏ giòn kẹp thịt nướng, dưa leo, rau mùi và đồ chua, tiện mang theo khi đi dạo.',
  ],
  [
    'Chè bưởi',
    [6],
    15,
    30,
    'Dừa, Đậu phộng',
    'Cùi bưởi giòn dai nấu cùng đậu xanh và nước cốt dừa béo nhẹ, dùng với đá lạnh.',
  ],
  [
    'Cà phê sữa đá',
    [7],
    20,
    40,
    'Sữa',
    'Cà phê đậm vị pha cùng sữa đặc, khuấy đều với đá. Một lựa chọn cho buổi nghỉ chân giữa hành trình.',
  ],
  [
    'Cơm gà',
    [3],
    35,
    60,
    'Thịt gà, Hành, Mắm, Cá, Đồ cay, Đậu nành',
    'Cơm vàng thơm ăn kèm đùi gà, dưa leo, rau thơm và nước chấm.',
  ],
  [
    'Phở bò',
    [2],
    35,
    60,
    'Thịt bò, Hành, Mắm, Cá, Đồ cay',
    'Bánh phở mềm trong nước dùng thơm hồi quế, ăn cùng thịt bò thái mỏng, hành và rau thơm.',
  ],
  [
    'Bánh cuốn',
    [4],
    20,
    40,
    'Thịt heo, Hành, Mắm, Cá, Nấm, Đồ cay',
    'Lớp bánh gạo hấp mỏng cuốn thịt băm và mộc nhĩ, ăn với hành phi và chả.',
  ],
  [
    'Trà sữa trân châu',
    [7, 6],
    25,
    55,
    'Sữa, Đậu nành',
    'Trà pha sữa mát lạnh với trân châu đường đen dai mềm.',
  ],
  [
    'Bún cá',
    [2, 5],
    25,
    45,
    'Cá, Mắm, Hành, Đồ cay, Lúa mì',
    'Bún tươi, cá chiên, cà chua và thì là trong nước dùng chua dịu.',
  ],
  [
    'Mì Quảng tôm thịt',
    [2, 5],
    30,
    55,
    'Tôm, Thịt heo, Đậu phộng, Trứng, Hành, Mắm, Cá, Đồ cay, Mè',
    'Sợi mì gạo bản lớn trộn nước nhân tôm thịt, đậu phộng rang và bánh tráng mè.',
  ],
  [
    'Sushi cá hồi',
    [5, 3],
    55,
    160,
    'Cá, Trứng, Đậu nành, Lúa mì, Mè',
    'Cơm trộn giấm ăn cùng cá hồi, rong biển, gừng và nước tương. Hỏi quán về lựa chọn cá chín.',
  ],
  [
    'Lẩu nướng',
    [2, 5],
    90,
    150,
    'Thịt bò, Thịt heo, Tôm, Cá, Mực, Đồ cay, Mắm, Đậu nành, Mè, Nấm, Hành, Đậu phộng, Lúa mì, Trứng, Sữa',
    'Món nướng tại bàn và lẩu dùng chung. Hãy hỏi quán về loại thịt, hải sản, nước dùng và khẩu phần.',
  ],
]
export const foods = recipes.map(([name, cats, min, max, tags, desc], i) => {
  const ingredients = tags.split(', ')
  if (ingredients.some((t) => ['Mực', 'Tôm', 'Cá'].includes(t))) ingredients.push('Hải sản')
  return { id: i + 1, name, cats, min, max, ingredients, desc, veg: [8, 10, 11].includes(i + 1) }
})
const shops = [
  [
    [1, 'Bánh Mướt Bà Huệ', 18.342417, 105.896392, true],
    [2, 'Nhà hàng Cơm Huế', 18.334881, 105.893854],
    [3, 'Khu ẩm thực Chợ Hà Tĩnh', 18.338076, 105.904628, true],
    [4, 'Bánh Canh Nam Liên', 18.346055, 105.910845, true],
    [7, 'Súp Lươn Dũng Cường', 18.341435, 105.894092, true],
    [6, 'Bún Chả Que Tre', 18.34232, 105.898413, false, 'Bún chả que tre'],
    [8, 'Chay Sala', 18.344268, 105.890537],
    [5, 'Nhà hàng Bồng Lam Hải', 18.345247, 105.893085],
    [9, 'Nghĩa Bánh Mỳ Xiên Nướng', 18.341919, 105.897004],
    [10, 'Chè Bưởi Sài Gòn', 18.341583, 105.90152],
    [11, 'The Light Coffee Roaster', 18.348496, 105.89434],
    [12, 'Cơm 34 Lý Tự Trọng', 18.341403, 105.899155],
    [4, 'Bánh Canh Lâm Phước Thọ', 18.342817, 105.897966, true],
    [8, 'Chay Thuận Duyên', 18.341549, 105.902115],
    [6, 'Bún Chả Hợp Thành', 18.341908, 105.898665, false, 'Bún chả que tre'],
    [11, '2D Coffee', 18.340621, 105.896436],
    [9, 'Bánh Mì Bin Bin', 18.347735, 105.895796],
    [13, 'Cơm Phở Hùng Chung', 18.345653, 105.887933],
    [13, 'Tiệm Phở Nguyễn Huy Tự', 18.343853, 105.89928],
    [14, 'Bánh Cuốn Bắc', 18.329038, 105.897463],
    [15, 'Ding Tea Hàm Nghi', 18.335161, 105.891224],
    [16, 'Bún Cá Bà Loan', 18.339346, 105.896521],
  ],
  [
    [2, 'Bún Bò Huế Bà Gái', 16.463887, 107.589516, true],
    [4, 'Bánh Canh Nam Phổ Thúy', 16.464976, 107.58915, true, 'Bánh canh Nam Phổ'],
    [8, 'An Nhi Chay', 16.464941, 107.589282],
    [9, 'Bánh Mì Trường Tiền O Tho', 16.465527, 107.59184],
    [6, 'Bún Thịt Nướng Nguyễn Lộ Trạch', 16.470215, 107.604446],
    [10, 'Chè Thanh', 16.476711, 107.582452, true],
    [11, 'Cà Phê Hèo', 16.465066, 107.588998],
    [2, 'Quán Cẩm', 16.469916, 107.59327, true],
    [2, 'Bún Bò Bà Nga', 16.477919, 107.583212, true],
    [8, 'Chay Thanh Liễu', 16.470875, 107.598097],
    [9, 'Bánh Mì Đông Ba', 16.463255, 107.590188],
    [11, 'Cộng Cà Phê', 16.46601, 107.59453],
    [2, 'Bún Bò Huế Thúy', 16.465304, 107.589373, true],
    [13, 'Phở Thanh', 16.468068, 107.596575],
    [18, 'Tokyo BBQ & Sushi', 16.468403, 107.594965],
    [11, 'Brick Café', 16.471653, 107.596279],
    [11, 'T Roaster', 16.453594, 107.54838],
    [8, 'Tam Vegan', 16.454086, 107.55232],
    [11, 'The One Coffee & Bakery', 16.398341, 107.590404],
  ],
  [
    [12, 'Cơm Gà Hồng Ngọc', 16.069636, 108.221183, true],
    [5, 'Năm Rảnh Hải Sản', 16.065873, 108.229712, true],
    [6, 'Bún Thịt Nướng Bà Ngọc', 16.077752, 108.216518],
    [9, 'Bánh Mì Bà Ry', 16.05711, 108.221548],
    [2, 'Bún Bò Bà Diệu', 16.058561, 108.208515],
    [8, 'Chay Ngọc Chi', 16.065051, 108.22271],
    [11, 'Cộng Cà Phê', 16.069025, 108.224971],
    [10, 'Chè Xuân Trang', 16.071271, 108.220509],
    [12, 'Wow Cơm Gà', 16.065148, 108.23056, true],
    [11, 'Trình Cà Phê', 16.067343, 108.221589],
    [9, 'I Love Bánh Mì', 16.069073, 108.223865],
    [17, 'Mỳ Quảng Cô Sáu', 16.066123, 108.229693, true],
    [18, 'Ken Sushi', 16.062915, 108.22078],
    [18, 'Totoro Nướng & Sushi', 16.064715, 108.220795],
    [13, 'Phở 29', 16.066153, 108.22276],
    [11, 'Àla Cafe', 16.073674, 108.221715],
    [11, 'Khâu Cà Phê', 16.063484, 108.218786],
    [11, 'Brewman', 16.064301, 108.222986],
    [5, 'Hải sản Cua Biển', 16.07864, 108.245682],
    [11, 'Cloud Garden Cafe', 16.074539, 108.243531],
    [13, 'Phở Trang', 16.06728, 108.239792],
    [9, 'Bánh mì Chang Chang', 16.077426, 108.211994],
  ],
]
// Fail closed when an index changes. Keep legacy keys stable for saved trips.
export const inquiries = audit.inquiries
// Avoid silently redirecting a request for a specific removed branch to another restaurant.
export const unlisted = snapshot.regions.map((region, city) =>
  [...(shops[city] || []), ...region.shops].flatMap(([, shop], i) => {
    const token = normalize(shop)
      .replace(/[^a-z0-9]+/g, ' ')
      .trim()
      .replace(/^nha hang /, '')
    return !audit.keep[city + '-' + i] &&
      token.length >= 11 &&
      token.split(' ').length >= 3 &&
      ![
        'bun bo hue',
        'banh beo ha tinh',
        'mi quang',
        'ca phe sua da',
        'quan banh mi',
        'nha hang chay',
        'banh mi ngon',
        'bun cha ha noi',
        'bun cha ca',
        'com ga hoi an',
        'ca phe trung',
      ].includes(token)
      ? [token]
      : []
  }),
)
export const listings = snapshot.regions.map((region, city) =>
  [...(shops[city] || []), ...region.shops]
    .map(([id, shop, lat, lng, special, name], i) => {
      const food = foods[id - 1]
      return {
        ...food,
        ...snapshot.info[[lat, lng].join(',')],
        ...evidence[city + '-' + i],
        name: name || food.name,
        city,
        key: city + '-' + i,
        shop,
        point: [lat, lng],
        special,
      }
    })
    .filter(
      (f) =>
        !excluded.has(f.key) && f.hours !== 'Đóng cửa' && audit.keep[f.key]?.matchKey === f.shop,
    )
    .map((f) => ({ ...f, ...audit.keep[f.key] }))
    .concat(audit.extra.filter((x) => x.city === city).map((x) => ({ ...foods[x.id - 1], ...x }))),
)

export function distance([a, b], [c, d]) {
  const r = Math.PI / 180
  return (
    12742 *
    Math.asin(
      Math.min(
        1,
        Math.sqrt(
          Math.sin(((c - a) * r) / 2) ** 2 +
            Math.cos(a * r) * Math.cos(c * r) * Math.sin(((d - b) * r) / 2) ** 2,
        ),
      ),
    )
  )
}
export function normalize(s) {
  return s
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .replaceAll('đ', 'd')
    .trim()
}
export const km = (d) =>
  d < 1
    ? Math.round(d * 1000) + ' m'
    : d.toLocaleString('vi-VN', { maximumFractionDigits: 1, minimumFractionDigits: 1 }) + ' km'
export const price = (f) => f.min + '.000 – ' + f.max + '.000đ'

export function foodImage(id, name) {
  const path =
    name === 'Phở gà'
      ? '/icons/1f35c.svg'
      : id === 19
        ? '/icons/1f372.svg'
        : '/images/' + id + '.webp'
  return mediaUrl(path)
}
