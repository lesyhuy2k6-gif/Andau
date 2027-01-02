// Small, handwritten home recipes. Quantities refer to two servings, not
// to a restaurant's menu. Use weights for items like tomatoes and onions.
import { normalize } from './data.js'
const book = new Map()
function recipe(name, minutes, items, steps) {
  book.set(normalize(name), { name, minutes, items, steps })
}

recipe(
  'Bún bò giò heo',
  100,
  [
    [200, 'g', 'bắp bò'],
    [300, 'g', 'giò heo chặt khoanh'],
    [350, 'g', 'bún sợi to'],
    [1300, 'ml', 'nước'],
    [2, 'cây', 'sả'],
    [30, 'g', 'hành tím'],
    [10, 'ml', 'nước mắm'],
  ],
  [
    'Đập dập sả, bóc hành. Chần giò heo, bỏ nước chần. Dùng dao và thớt riêng cho thịt sống.',
    'Cho bắp bò, giò heo, sả, hành và nước vào nồi. Đun sôi, hớt bọt rồi hạ lửa hầm đến khi cả hai loại thịt chín mềm.',
    'Vớt thịt ra, thái bắp bò ngang thớ. Lọc nước dùng, nêm nước mắm vừa miệng rồi đun sôi lại.',
    'Trụng bún, xếp bắp bò và giò heo lên trên rồi chan nước dùng nóng.',
  ],
)
recipe(
  'Thịt viên bò heo sốt cà chua',
  30,
  [
    [150, 'g', 'thịt bò xay'],
    [150, 'g', 'thịt heo xay'],
    [300, 'g', 'cà chua'],
    [30, 'g', 'hành tím'],
    [80, 'ml', 'nước'],
    [10, 'ml', 'dầu ăn'],
    [2, 'g', 'muối'],
  ],
  [
    'Thái nhỏ cà chua và băm hành. Trộn hai loại thịt với một nửa hành và chút muối, vo viên đều.',
    'Làm nóng dầu, áp chảo các mặt viên thịt cho vàng. Để riêng, chưa ăn ở bước này.',
    'Phi thơm phần hành còn lại, xào cà chua cho mềm, thêm nước và cho thịt viên vào rim.',
    'Đảo nhẹ cho sốt bám đều. Kiểm tra tâm viên thịt đạt ít nhất 71°C trước khi dọn với cơm.',
  ],
)
recipe(
  'Lẩu bò và ba chỉ heo',
  35,
  [
    [200, 'g', 'thịt bò thái mỏng'],
    [200, 'g', 'ba chỉ heo thái mỏng'],
    [150, 'g', 'nấm'],
    [240, 'g', 'rau cải'],
    [1200, 'ml', 'nước dùng rau củ'],
    [300, 'g', 'bún'],
    [15, 'ml', 'nước tương'],
  ],
  [
    'Rửa sạch rau và nấm. Xếp từng loại thịt ra đĩa riêng và chuẩn bị đũa gắp đồ sống riêng.',
    'Đun sôi nước dùng, thêm nấm và nêm nước tương. Nấu nấm chín kỹ.',
    'Thả ba chỉ rồi đến thịt bò từng mẻ nhỏ. Đợi nước sôi trở lại và thịt chín kỹ trước khi gắp ra bằng đũa sạch.',
    'Cho rau vào nấu chín, dùng nước lẩu và thịt với bún.',
  ],
)
recipe(
  'Bánh mì chảo bò xíu mại',
  35,
  [
    [150, 'g', 'thịt bò thái lát'],
    [150, 'g', 'thịt heo xay'],
    [2, 'quả', 'trứng'],
    [2, 'ổ', 'bánh mì'],
    [150, 'g', 'cà chua'],
    [10, 'ml', 'dầu ăn'],
    [10, 'ml', 'nước tương'],
  ],
  [
    'Vo thịt heo thành viên nhỏ. Băm cà chua, xào với dầu và chút nước tương.',
    'Cho thịt viên vào sốt, đậy nắp và nấu đến khi nhiệt độ tâm viên đạt ít nhất 71°C.',
    'Ở chảo khác, xào chín bò, chiên trứng chín cả lòng đỏ và lòng trắng. Dọn với bánh mì và xíu mại.',
  ],
)
recipe(
  'Xiên nướng bò và heo',
  40,
  [
    [180, 'g', 'thịt bò'],
    [180, 'g', 'nạc vai heo'],
    [150, 'g', 'ớt chuông'],
    [20, 'ml', 'nước tương'],
    [10, 'ml', 'dầu ăn'],
  ],
  [
    'Cắt thịt và ớt chuông thành miếng đều nhau. Ướp riêng từng loại thịt với dầu và nước tương trong ngăn mát.',
    'Xiên riêng từng loại thịt để dễ canh độ chín. Nướng ớt chuông riêng.',
    'Nướng trở đều tay đến khi thịt chín kỹ. Dùng đĩa sạch để dọn và bỏ nước ướp thừa đã tiếp xúc với thịt sống.',
  ],
)
recipe(
  'Bò xào ba chỉ heo',
  25,
  [
    [160, 'g', 'thịt bò'],
    [140, 'g', 'ba chỉ heo'],
    [250, 'g', 'cải thìa'],
    [15, 'ml', 'nước tương'],
  ],
  [
    'Rửa rau, cắt khúc. Thái mỏng bò và ba chỉ trên thớt riêng cho thịt.',
    'Đảo ba chỉ trên chảo nóng để ra mỡ và chín kỹ. Trút ra đĩa sạch.',
    'Xào thịt bò, thêm rau, nước tương và ba chỉ. Đảo đến khi rau vừa mềm và thịt chín hẳn.',
  ],
)
recipe(
  'Bún cá',
  35,
  [
    [300, 'g', 'phi lê cá'],
    [350, 'g', 'bún'],
    [200, 'g', 'cà chua'],
    [15, 'g', 'thì là'],
    [20, 'g', 'hành'],
    [900, 'ml', 'nước dùng rau củ'],
    [15, 'ml', 'dầu ăn'],
    [10, 'ml', 'nước mắm'],
  ],
  [
    'Thái múi cau cà chua, cắt nhỏ hành và thì là. Kiểm tra xương cá, cắt cá thành miếng vừa ăn.',
    'Chiên cá vàng hai mặt, kiểm tra phần dày nhất đạt ít nhất 63°C.',
    'Xào cà chua với hành, thêm nước dùng, đun sôi rồi nêm nước mắm. Xếp bún, cá, thì là vào tô rồi chan nước nóng.',
  ],
)
recipe(
  'Cá kho tộ',
  40,
  [
    [350, 'g', 'cá cắt khoanh'],
    [15, 'ml', 'nước mắm'],
    [15, 'g', 'hành tím'],
    [10, 'g', 'đường'],
    [150, 'ml', 'nước'],
  ],
  [
    'Băm hành. Ướp cá với hành, nước mắm và đường trong ngăn mát khoảng 10 phút.',
    'Xếp cá vào nồi, thêm nước, đun sôi rồi hạ lửa cho nước kho sánh lại.',
    'Kiểm tra phần dày nhất của cá đạt ít nhất 63°C. Gỡ xương cẩn thận trước khi ăn với cơm.',
  ],
)
recipe(
  'Cháo cá lóc',
  45,
  [
    [100, 'g', 'gạo'],
    [250, 'g', 'phi lê cá lóc'],
    [1000, 'ml', 'nước'],
    [10, 'g', 'gừng'],
    [10, 'g', 'hành lá'],
    [8, 'ml', 'nước mắm'],
  ],
  [
    'Vo gạo, thêm nước rồi ninh nhỏ lửa, khuấy để cháo không dính đáy.',
    'Hấp cá với gừng tới khi phần dày nhất đạt ít nhất 63°C. Gỡ thịt và rà kỹ xương.',
    'Cho thịt cá vào cháo khi gạo nở mềm, nêm nước mắm rồi đun sôi trở lại. Rắc hành lá.',
  ],
)
recipe(
  'Thịt kho trứng',
  55,
  [
    [300, 'g', 'thịt heo'],
    [2, 'quả', 'trứng'],
    [250, 'ml', 'nước dừa'],
    [15, 'ml', 'nước mắm'],
    [20, 'g', 'hành tím'],
  ],
  [
    'Luộc trứng chín kỹ, bóc vỏ. Thịt heo cắt miếng vuông, ướp với hành và nước mắm.',
    'Đảo thịt cho săn, thêm nước dừa và đun sôi. Hạ nhỏ lửa, kho đến khi thịt chín mềm.',
    'Cho trứng vào kho tiếp cho ngấm, kiểm tra thịt chín kỹ rồi dọn với cơm.',
  ],
)
recipe(
  'Trứng xào cà chua',
  12,
  [
    [4, 'quả', 'trứng'],
    [250, 'g', 'cà chua'],
    [15, 'g', 'hành lá'],
    [10, 'ml', 'dầu ăn'],
    [2, 'g', 'muối'],
  ],
  [
    'Thái cà chua, cắt hành rồi đánh trứng với chút muối.',
    'Xào cà chua với dầu đến khi mềm, thêm trứng và đảo nhẹ.',
    'Khi trứng đã chín hoàn toàn, rắc hành và dùng nóng.',
  ],
)
recipe(
  'Gà xào nấm',
  25,
  [
    [300, 'g', 'thịt gà bỏ xương'],
    [200, 'g', 'nấm'],
    [150, 'g', 'cải ngọt'],
    [15, 'ml', 'nước tương'],
    [10, 'ml', 'dầu ăn'],
  ],
  [
    'Làm sạch nấm và rau. Thái thịt gà trên thớt riêng.',
    'Xào gà với dầu, cho nấm vào đảo cùng rồi nêm nước tương.',
    'Thêm cải, đảo đều đến khi nấm chín và phần dày nhất của thịt gà đạt ít nhất 74°C.',
  ],
)
recipe(
  'Đậu hũ sốt cà chua',
  18,
  [
    [300, 'g', 'đậu hũ'],
    [250, 'g', 'cà chua'],
    [15, 'g', 'hành lá'],
    [10, 'ml', 'dầu ăn'],
    [2, 'g', 'muối'],
  ],
  [
    'Cắt đậu thành miếng vuông, thái cà chua và hành lá.',
    'Xào cà chua với dầu, thêm chút nước và muối rồi đun cho sốt sánh.',
    'Cho đậu vào, trở nhẹ để ngấm sốt. Đun nóng kỹ rồi rắc hành lá.',
  ],
)
recipe(
  'Bò xào nấm',
  20,
  [
    [250, 'g', 'thịt bò'],
    [200, 'g', 'nấm'],
    [15, 'ml', 'nước tương'],
    [10, 'ml', 'dầu ăn'],
    [15, 'g', 'hành tím'],
  ],
  [
    'Rửa sạch nấm, băm hành. Thái bò ngang thớ trên thớt riêng.',
    'Phi thơm hành với dầu, xào nấm đến khi chín, trút ra đĩa.',
    'Xào chín thịt bò với nước tương, cho nấm vào đảo đều rồi dùng nóng.',
  ],
)
recipe(
  'Cháo cua bí đỏ',
  35,
  [
    [90, 'g', 'gạo tẻ'],
    [120, 'g', 'thịt cua đã nấu chín, gỡ vỏ'],
    [160, 'g', 'bí đỏ gọt vỏ'],
    [850, 'ml', 'nước lọc'],
    [10, 'g', 'hành lá'],
    [2, 'g', 'muối'],
  ],
  [
    'Vo gạo, cho vào nồi cùng nước lọc. Đun sôi rồi hạ nhỏ lửa và khuấy đều cho gạo nở.',
    'Cắt bí đỏ thành hạt lựu. Khi gạo bắt đầu mềm, cho bí vào nấu đến khi nhừ.',
    'Nhặt kỹ mảnh vỏ còn sót trong thịt cua. Cho thịt cua vào cháo, khuấy và đun sôi lại đến khi nóng đều.',
    'Nêm muối vừa miệng, rắc hành lá đã rửa sạch và thái nhỏ. Dùng khi còn ấm.',
  ],
)
export const recipeFor = (key) => book.get(key)
export function groceries(recipe, people) {
  const count = Math.max(1, Math.min(12, Math.trunc(people) || 1))
  return recipe.items.map(([qty, unit, name]) => {
    const n = (qty * count) / 2
    const amount = ['quả', 'ổ', 'cây'].includes(unit) ? Math.ceil(n) : n
    return { name, amount, unit, label: amount.toLocaleString('vi-VN') + ' ' + unit + ' ' + name }
  })
}
