// Topics are positive evidence (what the dish is about). Ingredients include
// possible seasonings too and are ONLY used for exclusions and explanations.
import { normalize } from './data.js'

export const topicLabels = {
  'hai san': 'hải sản',
  ca: 'cá',
  'ca chua': 'cà chua',
  'ca hoi': 'cá hồi',
  'ca loc': 'cá lóc',
  'ca thu': 'cá thu',
  'ca ngu': 'cá ngừ',
  'ca lang': 'cá lăng',
  'ca ro': 'cá rô',
  'ca tre': 'cá trê',
  'ca chep': 'cá chép',
  'ca dieu hong': 'cá diêu hồng',
  'ca basa': 'cá basa',
  tom: 'tôm',
  muc: 'mực',
  hau: 'hàu',
  ngheu: 'nghêu',
  ghe: 'ghẹ',
  cua: 'cua',
  oc: 'ốc',
  ga: 'gà',
  bo: 'bò',
  heo: 'heo',
  vit: 'vịt',
  thit: 'thịt',
  trung: 'trứng',
  nam: 'nấm',
  'dau hu': 'đậu hũ',
  rau: 'rau',
  luon: 'lươn',
  chay: 'món chay',
}
const main = {
  ca: 'Cá',
  'ca chua': 'Cà chua',
  tom: 'Tôm',
  muc: 'Mực',
  hau: 'Hàu',
  ngheu: 'Nghêu',
  ghe: 'Ghẹ',
  cua: 'Cua',
  oc: 'Ốc',
  ga: 'Thịt gà',
  bo: 'Thịt bò',
  heo: 'Thịt heo',
  vit: 'Thịt vịt',
  trung: 'Trứng',
  nam: 'Nấm',
  'dau hu': 'Đậu nành',
  rau: 'Rau',
  luon: 'Lươn',
}
const shellfish = new Set(['tom', 'muc', 'hau', 'ngheu', 'ghe', 'cua', 'oc'])
const meat = new Set(['ga', 'bo', 'heo', 'vit'])
const book = []

// Vietnamese names, positive topics, facets, possible additional ingredients,
// short explanation, optional matching ID for a hidden dish in preferences.
function add(name, topics, facets, possible, detail, id) {
  const keys = topics.split(',')
  const tags = facets.split(' ')
  if (keys.some((k) => k.startsWith('ca ') && k !== 'ca chua')) keys.push('ca')
  if (keys.some((k) => shellfish.has(k))) keys.push('hai san')
  if (keys.some((k) => meat.has(k))) keys.push('thit')
  const ingredients = new Set([...keys.map((k) => main[k]).filter(Boolean), ...possible.split(',').filter(Boolean)])
  if (tags.includes('cay')) ingredients.add('Đồ cay')
  if (ingredients.has('Mắm')) ingredients.add('Cá')
  if (keys.includes('hai san') || ingredients.has('Cá') || ingredients.has('Tôm')) ingredients.add('Hải sản')
  book.push({ name, key: normalize(name), topics: keys, facets: tags, ingredients: [...ingredients], detail, id })
}

// Keep seafood and fish distinct when a user asks for a particular ingredient.
add('Bún cá', 'ca,ca chua', 'nuoc no chien', 'Hành,Mắm,Lúa mì', 'Cá chiên, cà chua và thì là ăn cùng bún trong nước dùng chua dịu.', 16)
add('Cá kho tộ', 'ca', 'kho no com', 'Mắm,Hành,Đậu nành', 'Cá kho đậm vị, ăn với cơm nóng và dưa leo.')
add('Cháo cá lóc', 'ca loc', 'nuoc nhe it-dau', 'Hành,Mắm', 'Cháo mềm, cá lóc gỡ thịt, thơm nhẹ mùi gừng.')
add('Cá diêu hồng hấp gừng', 'ca dieu hong', 'hap nhe it-dau nhom com', 'Hành,Đậu nành', 'Cá hấp mềm với gừng và hành, ít dầu mỡ, dễ chia nhau.')
add('Cá nướng muối ớt', 'ca', 'nuong cay nhom', 'Mắm', 'Da cá nướng thơm, vị mặn cay, có thể cuốn cùng rau sống.')
add('Canh chua cá lóc', 'ca loc,ca chua', 'nuoc nhom it-dau chua com', 'Mắm,Hành', 'Cá lóc nấu với me, dứa và cà chua, hợp ăn cùng cơm.')
add('Cá hồi áp chảo', 'ca hoi,rau', 'ap-chao no com phi-le', 'Sữa', 'Phi lê cá hồi áp chảo vàng mặt, ăn kèm rau củ và sốt chanh bơ.')
add('Cá hồi nướng giấy bạc', 'ca hoi,nam', 'nuong nhe com phi-le', 'Đậu nành', 'Phi lê cá hồi nướng cùng nấm và rau củ, thịt mềm và giữ được nước.')
add('Cháo cá hồi', 'ca hoi', 'nuoc nhe it-dau', 'Hành', 'Cháo gạo với cá hồi xé nhỏ, ăn nóng với chút gừng.')
add('Cá thu sốt cà chua', 'ca thu,ca chua', 'no sot com', 'Hành,Mắm', 'Cá thu cắt khúc, rim sốt cà chua chua ngọt để ăn với cơm.')
add('Cá thu chiên giòn', 'ca thu', 'chien no com', 'Mắm', 'Cá thu chiên vàng, chấm nước mắm gừng, hợp ăn cơm.')
add('Cá lóc nướng trui', 'ca loc', 'nuong nhom', 'Mắm,Đậu phộng,Hành', 'Thịt cá lóc nướng thơm, gỡ ra cuốn bánh tráng với rau.')
add('Lẩu cá chép om dưa', 'ca chep', 'lau nuoc nhom chua', 'Hành,Mắm', 'Vị chua dịu của dưa cải, thêm thì là và bún, hợp ăn chung.')
add('Cá basa kho nghệ', 'ca basa,rau', 'kho no com', 'Mắm,Hành', 'Cá béo mềm kho với nghệ tươi, ăn với cơm và rau luộc.')
add('Cá diêu hồng chiên xù', 'ca dieu hong', 'chien nhom', 'Mắm', 'Cá giòn bên ngoài, thịt mềm bên trong, cuốn rau và bánh tráng.')
add('Cá hấp sả', 'ca', 'hap nhe it-dau', '', 'Hấp với sả và gừng để giữ vị ngọt của cá, chấm muối chanh.')
add('Bún chả cá', 'ca,ca chua', 'nuoc no', 'Hành,Mắm,Trứng,Lúa mì', 'Chả cá dai, nước dùng nấu cùng dứa và cà chua.')
add('Cơm cá nướng', 'ca,rau', 'nuong no com phi-le', 'Mắm,Hành', 'Cơm nóng ăn với phi lê cá nướng và rau luộc.')

add('Mực hấp gừng', 'muc', 'hap nhe it-dau', '', 'Mực giòn ngọt, thơm gừng, hợp khi bạn muốn ăn nhẹ.')
add('Bún hải sản', 'tom,muc', 'nuoc no', 'Cá,Mắm,Hành', 'Bún ăn với tôm, mực và nước dùng nóng, hợp cho một bữa no.')
add('Tôm nướng muối ớt', 'tom', 'nuong cay', '', 'Vị mặn cay, vỏ tôm thơm xém cạnh.')
add('Lẩu hải sản', 'tom,muc', 'lau nhom cay nuoc', 'Cá,Mắm,Nấm', 'Nước lẩu chua cay, nhúng tôm, mực và rau, tiện ăn chung.')
add('Cháo hàu', 'hau', 'no nuoc', 'Hành,Mắm,Cá', 'Cháo nóng, hàu béo mềm, dễ ăn khi muốn đổi vị.')
add('Nghêu hấp sả', 'ngheu', 'hap nhe it-dau', '', 'Nghêu ngọt và thơm sả, có chút nước hấp để húp nóng.')
add('Mực nướng sa tế', 'muc', 'nuong cay', 'Tôm,Đậu phộng,Mắm,Cá', 'Mực nướng xém cạnh, thơm và cay đậm.', 5)
add('Tôm hấp sả', 'tom', 'hap nhe it-dau', '', 'Tôm giữ vị ngọt tự nhiên, thoảng mùi sả.')
add('Cơm rang hải sản', 'tom,muc,trung', 'rang no com', 'Hành,Đậu nành', 'Cơm rang cùng trứng, tôm và mực, chắc bụng và dễ chia.')
add('Hàu nướng mỡ hành', 'hau', 'nuong', 'Hành,Đậu phộng', 'Hàu béo, thơm hành, thường rắc thêm đậu phộng.')
add('Ghẹ hấp sả', 'ghe', 'nhom hap it-dau', '', 'Thịt ghẹ ngọt, hợp để cả nhóm nhâm nhi.')
add('Ốc hương rang muối', 'oc', 'rang nhe cay', '', 'Ốc giòn, đậm vị muối ớt, hợp ăn vặt.')
add('Cua rang me', 'cua', 'rang nhom chua', 'Mắm,Cá', 'Thịt cua ngọt, áo sốt me chua dịu.')
add('Mực chiên giòn', 'muc', 'chien nhe', 'Trứng,Lúa mì', 'Mực tẩm bột chiên giòn, chấm sốt chua ngọt.')
add('Mực xào dứa', 'muc', 'xao no', 'Hành,Mắm', 'Mực xào nhanh với dứa và cần tây, chua ngọt vừa ăn.')
add('Tôm rang thịt', 'tom,heo', 'rang no com', 'Mắm,Hành', 'Tôm và thịt ba chỉ rang cháy cạnh, ăn cùng cơm nóng.')
add('Gỏi cuốn tôm thịt', 'tom,heo,rau', 'nhe mat it-dau', 'Đậu phộng,Đậu nành,Mắm', 'Bánh tráng cuốn tôm, thịt luộc, rau sống và bún, ăn mát và nhẹ.')
add('Ốc hấp lá chanh', 'oc', 'hap nhe it-dau', 'Mắm', 'Ốc hấp sả và lá chanh, ăn nóng với nước chấm gừng.')
add('Bún ốc', 'oc,ca chua', 'nuoc no chua', 'Đậu nành,Mắm,Hành', 'Bún với ốc giòn và cà chua, nước dùng có vị chua nhẹ.')
add('Bánh canh cua', 'cua', 'nuoc no', 'Trứng,Tôm,Mắm,Hành,Lúa mì', 'Sợi bánh canh mềm, nước dùng sánh, thêm thịt cua xé.')
add('Nghêu xào bơ tỏi', 'ngheu', 'xao nhe', 'Sữa', 'Thịt nghêu xào bơ và tỏi thơm, có thể chấm cùng bánh mì.')

add('Cơm gà', 'ga', 'no com', 'Hành,Mắm,Đậu nành', 'Cơm dẻo, gà xé và rau răm, ăn kèm dưa chua.', 12)
add('Phở gà', 'ga', 'nuoc no it-dau', 'Hành,Mắm', 'Bánh phở mềm, gà thái lát và nước dùng nóng thơm gừng.', 13)
add('Gà nướng mật ong', 'ga', 'nuong nhom', 'Đậu nành', 'Gà nướng vàng, thơm mật ong, hợp chia nhau với xôi.')
add('Cháo gà', 'ga', 'nuoc nhe it-dau', 'Hành,Mắm', 'Cháo gà xé, thêm gừng và rau thơm, hợp ăn nhẹ.')
add('Gà rang gừng', 'ga', 'rang no com', 'Hành,Mắm', 'Gà rang gừng đậm vị, ăn với cơm trắng.')
add('Gà hấp lá chanh', 'ga', 'hap nhom it-dau', '', 'Gà hấp giữ vị ngọt, chấm muối chanh.')
add('Gà rán', 'ga', 'chien no', 'Lúa mì,Trứng,Sữa', 'Gà tẩm bột chiên giòn, ăn kèm rau trộn.')
add('Lẩu gà nấm', 'ga,nam', 'lau nuoc nhom', 'Hành,Mắm', 'Nước dùng từ gà và nấm, thêm rau và bún cho cả nhóm.')
add('Bún bò Huế', 'bo', 'nuoc no cay', 'Thịt heo,Mắm,Tôm,Hành', 'Bún sợi to, thịt bò, nước dùng thơm sả và sa tế.', 2)
add('Phở bò', 'bo', 'nuoc no', 'Hành,Mắm', 'Bánh phở với thịt bò, nước dùng thơm quế và hồi.', 13)
add('Bò lúc lắc', 'bo', 'xao no com', 'Đậu nành,Hành,Sữa', 'Bò thái vuông xào với ớt chuông, ăn cùng cơm hoặc khoai.')
add('Bò nướng lá lốt', 'bo', 'nuong nhom', 'Đậu phộng,Mắm,Hành', 'Bò cuốn lá lốt nướng thơm, ăn cùng bún và rau.')
add('Bò kho', 'bo', 'kho no', 'Hành,Mắm', 'Bò hầm mềm với cà rốt và sả, chấm bánh mì.')
add('Bò xào nấm', 'bo,nam', 'xao no', 'Đậu nành,Hành', 'Bò xào nhanh cùng nấm để giữ độ mềm và vị ngọt.')
add('Bò né', 'bo,trung', 'ap-chao no', 'Sữa,Hành,Đậu nành,Lúa mì', 'Thịt bò áp chảo với trứng ốp la, ăn cùng bánh mì.')
add('Bún thịt nướng', 'heo', 'nuong no', 'Đậu phộng,Mắm,Hành,Đậu nành', 'Bún trộn thịt heo nướng, rau thơm và nước chấm.', 6)
add('Thịt kho trứng', 'heo,trung', 'kho no com', 'Mắm,Dừa', 'Thịt heo kho mềm với trứng, hợp ăn cùng cơm và dưa chua.')
add('Cơm sườn nướng', 'heo', 'nuong no com', 'Mắm,Hành', 'Sườn heo ướp đậm vị, nướng thơm, ăn với cơm và đồ chua.')
add('Bún chả', 'heo', 'nuong no', 'Mắm,Hành', 'Chả viên và thịt heo nướng, ăn với bún và nước chấm chua ngọt.', 6)
add('Thịt heo luộc cuốn bánh tráng', 'heo,rau', 'luoc nhe it-dau', 'Mắm', 'Thịt luộc thái mỏng cuốn với rau thơm và bánh tráng.')
add('Vịt nướng', 'vit', 'nuong nhom', 'Đậu nành', 'Da vịt nướng vàng, hợp ăn chung với rau và bún.')
add('Bún măng vịt', 'vit', 'nuoc no', 'Mắm,Hành', 'Thịt vịt với bún, măng và nước dùng nóng.')
add('Cháo vịt', 'vit', 'nuoc nhe', 'Hành,Mắm', 'Cháo gạo nấu với vịt, ăn kèm gừng và rau thơm.')
add('Súp lươn', 'luon', 'nuoc cay', 'Hành,Mắm,Lúa mì', 'Lươn xào nghệ, nước súp cay ấm, thường chấm cùng bánh mì.', 7)
add('Cháo lươn', 'luon', 'nuoc nhe', 'Hành,Mắm', 'Cháo mềm, lươn xé nhỏ và rau răm.')
add('Miến lươn', 'luon', 'nuoc no', 'Hành,Mắm', 'Miến dong, lươn và nước dùng thơm rau răm.')

add('Cơm chiên trứng', 'trung', 'chien rang no com', 'Hành,Đậu nành', 'Cơm rang tơi với trứng và rau củ, dễ ăn.')
add('Trứng hấp nấm', 'trung,nam', 'hap nhe it-dau', 'Đậu nành,Hành', 'Trứng hấp mềm mịn cùng nấm thái nhỏ.')
add('Bánh mì ốp la', 'trung', 'no', 'Lúa mì,Sữa,Đậu nành', 'Bánh mì giòn kẹp trứng ốp la và dưa leo.', 9)
add('Đậu hũ sốt cà chua', 'dau hu,chay,ca chua', 'sot no com', 'Hành', 'Đậu hũ mềm thấm sốt cà chua, ăn kèm cơm trắng.')
add('Bún nấm chay', 'nam,chay', 'nuoc no it-dau', 'Đậu nành,Hành', 'Bún với nấm và nước dùng rau củ ngọt thanh.')
add('Gỏi cuốn chay', 'rau,dau hu,chay', 'mat nhe it-dau', 'Đậu phộng', 'Rau sống, bún và đậu hũ cuốn bánh tráng, chấm tương.')
add('Nấm đùi gà nướng', 'nam,chay', 'nuong nhom', 'Đậu nành', 'Nấm đùi gà nướng thơm, dai nhẹ, chấm xì dầu.')
add('Cơm chay', 'rau,dau hu,nam,chay', 'no com', 'Hành,Lúa mì', 'Cơm với đậu hũ, nấm và rau theo mùa.', 8)
add('Lẩu nấm chay', 'nam,rau,chay', 'lau nhom nuoc it-dau', 'Đậu nành', 'Nước dùng từ rau củ và nấm, ăn cùng rau xanh và bún.')
add('Rau củ hấp', 'rau,chay', 'nhe hap it-dau mat', '', 'Rau củ hấp vừa chín, chấm muối chanh.')
add('Đậu hũ kho nấm', 'dau hu,nam,chay', 'kho no com', 'Hành', 'Đậu hũ và nấm kho với xì dầu, ăn cùng cơm nóng.')
add('Rau muống xào tỏi', 'rau,chay', 'xao nhe', 'Đậu nành', 'Rau xào nhanh với tỏi, giòn và thơm.')
add('Cơm rang rau củ', 'rau,chay', 'rang chien no com', 'Đậu nành', 'Cơm rang với đậu Hà Lan, cà rốt và ngô.')

add('Canh bí đỏ nấu tôm', 'tom,rau', 'nuoc nhe it-dau com', 'Mắm,Hành', 'Bí đỏ mềm, nước canh ngọt vị tôm, ăn cùng cơm nóng.')
add('Canh nấm đậu hũ', 'nam,dau hu,chay', 'nuoc nhe it-dau', 'Đậu nành', 'Nấm và đậu hũ non nấu với nước dùng rau củ.')
add('Canh cải thịt băm', 'heo,rau', 'nuoc nhe it-dau', 'Mắm,Hành', 'Rau cải nấu thịt heo băm, thêm chút gừng.')
add('Gà luộc', 'ga', 'luoc it-dau nhom', '', 'Gà luộc xé hoặc chặt miếng, chấm muối chanh.')
add('Cá lóc kho tiêu', 'ca loc', 'kho cay no com', 'Mắm,Hành', 'Cá kho săn với tiêu và ớt, ăn cùng cơm trắng.')
add('Cá hồi hấp gừng', 'ca hoi', 'hap nhe it-dau', '', 'Cá hồi hấp chín với gừng, có thể vắt thêm chút chanh.')
add('Cá hồi sốt chanh dây', 'ca hoi', 'sot chua no', 'Sữa', 'Phi lê cá hồi áp chảo với sốt chanh dây chua dịu.')

add('Trứng chiên cá cơm', 'trung,ca', 'chien no com', 'Hành,Mắm', 'Trứng chiên với cá cơm nhỏ và hành lá, ăn cùng cơm nóng.')
add('Lẩu cá và tôm', 'ca,tom,ca chua', 'lau nhom nuoc chua', 'Hành,Mắm', 'Cá cắt lát và tôm nhúng nước lẩu nấu với dứa, cà chua và rau.')
add('Cá cuộn tôm hấp', 'ca,tom', 'hap it-dau nhe', 'Hành,Đậu nành', 'Phi lê cá bọc tôm hấp với gừng, dùng với xì dầu.')
add('Cá ngừ áp chảo', 'ca ngu', 'ap-chao no com phi-le', 'Đậu nành,Mè', 'Phi lê cá ngừ áp chảo ăn với cơm, rắc mè rang.')
add('Cá lăng nướng riềng', 'ca lang', 'nuong nhom', 'Mắm', 'Cá lăng ướp riềng và nghệ rồi nướng thơm, ăn với bún và rau.')
add('Cá rô kho gừng', 'ca ro', 'kho no com', 'Mắm,Hành', 'Cá rô kho cùng gừng thái sợi, hợp ăn cùng cơm trắng.')
add('Cá trê chiên giòn', 'ca tre', 'chien no', 'Mắm', 'Cá trê chiên vàng giòn, chấm mắm gừng.')
add('Cơm chiên cá mặn', 'ca,trung', 'chien no com', 'Hành,Đậu nành', 'Cơm rang cùng cá mặn xé nhỏ, trứng và cải xanh.')
add('Cá viên chiên', 'ca', 'chien nhe', 'Trứng,Lúa mì,Đậu nành', 'Viên chả cá chiên vàng, hợp làm món ăn vặt.')
add('Cá ngừ kho dứa', 'ca ngu', 'kho no com', 'Mắm,Hành', 'Cá ngừ kho cùng dứa chua ngọt, ăn với cơm nóng.')

add('Trứng xào cà chua', 'ca chua,trung', 'xao no com', 'Hành', 'Trứng mềm xào cùng cà chua chín và hành lá, ăn với cơm nóng.')
add('Canh cà chua đậu hũ', 'ca chua,dau hu,chay', 'nuoc com chua it-dau', 'Hành', 'Canh chua dịu với đậu hũ non, cà chua và hành lá.')
add('Cà chua nhồi thịt', 'ca chua,heo', 'no com sot', 'Hành,Nấm', 'Thịt heo xay trộn mộc nhĩ, nhồi vào cà chua rồi rim cho ngấm sốt.')
add('Salad cà chua dưa leo', 'ca chua,rau,chay', 'nhe it-dau mat', '', 'Cà chua và dưa leo trộn dầu giấm, hợp khi muốn ăn nhẹ.')
add('Súp cà chua', 'ca chua,chay', 'nhe it-dau nuoc', 'Hành', 'Súp nóng nấu từ cà chua chín xay với hành tây và nước dùng rau củ.')

// These are explicit variants. Optional toppings of the generic dishes above
// are not evidence that a particular version contains both proteins.
add('Bún bò giò heo', 'bo,heo', 'nuoc no', 'Mắm,Tôm,Hành', 'Bắp bò thái lát và khoanh giò heo hầm mềm, ăn cùng bún sợi to và nước dùng thơm sả.', 2)
add('Thịt viên bò heo sốt cà chua', 'bo,heo,ca chua', 'sot no com', 'Hành', 'Trộn thịt bò xay với thịt heo xay để viên thịt mềm, rồi rim trong sốt cà chua ăn với cơm.')
add('Lẩu bò và ba chỉ heo', 'bo,heo,nam,rau', 'lau nuoc nhom', 'Đậu nành,Hành', 'Nhúng thịt bò và ba chỉ heo thái mỏng cùng nấm, rau cải trong nồi nước dùng nóng.')
add('Bánh mì chảo bò xíu mại', 'bo,heo,trung,ca chua', 'ap-chao no', 'Lúa mì,Đậu nành,Hành', 'Thịt bò áp chảo, xíu mại thịt heo và trứng ốp la, ăn cùng bánh mì giòn.')
add('Xiên nướng bò và heo', 'bo,heo,rau', 'nuong nhom', 'Đậu nành,Hành', 'Xiên thịt bò, nạc vai heo và ớt chuông, nướng thơm rồi ăn kèm rau.')
add('Bò xào ba chỉ heo', 'bo,heo,rau', 'xao no com', 'Đậu nành,Hành', 'Đảo ba chỉ heo cho săn, thêm thịt bò thái mỏng và cải thìa, ăn với cơm nóng.')
add('Cơm chiên bò và lạp xưởng', 'bo,heo,trung', 'chien rang no', 'Đậu nành,Hành', 'Cơm chiên với bò thái hạt lựu, lạp xưởng thịt heo và trứng.')
add('Miến gà thịt băm', 'ga,heo,nam', 'nuoc no', 'Hành,Mắm', 'Miến chan nước luộc gà với gà xé, thịt heo băm và nấm hương.')
add('Trứng hấp thịt băm', 'trung,heo', 'hap com it-dau', 'Hành,Mắm', 'Trứng đánh tan hấp với thịt heo xay và hành lá, mềm mịn, hợp ăn cùng cơm.')
add('Bò xào bông cải', 'bo,rau', 'xao com', 'Đậu nành', 'Bông cải xanh giòn xào với thịt bò thái mỏng và tỏi.')
add('Phở gà bò', 'ga,bo', 'nuoc no', 'Hành,Mắm', 'Bánh phở với gà xé và thịt bò chín thái lát, thêm hành và rau thơm.')
add('Lẩu gà bò nấm', 'ga,bo,nam,rau', 'lau nuoc nhom', 'Hành', 'Nấu chín gà với nấm, rồi thêm bò thái mỏng và rau cải cho cả nhóm.')
add('Cơm chiên gà trứng', 'ga,trung', 'chien rang no', 'Hành,Đậu nành', 'Hạt cơm săn, trứng tơi và gà xé, rắc thêm hành lá.')
add('Gà xào nấm', 'ga,nam,rau', 'xao com', 'Đậu nành,Hành', 'Gà thái miếng xào cùng nấm và cải ngọt, ăn với cơm nóng.')
add('Tôm xào trứng', 'tom,trung', 'xao com', 'Hành', 'Tôm bóc vỏ xào với trứng và hành lá.')
add('Canh đậu hũ thịt băm', 'dau hu,heo,rau', 'nuoc it-dau com', 'Hành,Mắm', 'Đậu hũ non nấu cùng thịt heo băm và rau cải, dùng nóng.')
add('Cá hồi sốt nấm', 'ca hoi,nam', 'sot com', 'Sữa', 'Cá hồi áp chảo với sốt nấm béo nhẹ, ăn cùng cơm.')
add('Lẩu bò hải sản', 'bo,tom,muc,rau', 'lau nuoc nhom', 'Mắm,Hành', 'Lẩu thịt bò với tôm, mực và rau cải, hợp khi đi nhóm.')
add('Chả cá thịt heo', 'ca,heo', 'chien com', 'Hành,Mắm', 'Thịt cá đã gỡ xương quết cùng thịt heo xay rồi chiên thành miếng, chấm nước mắm gừng.')
add('Lẩu cá và bò', 'ca,bo,rau', 'lau nuoc nhom', 'Hành,Mắm', 'Lẩu phi lê cá và bò thái lát với rau, nhúng riêng từng loại cho chín.')
add('Lẩu tôm nấm', 'tom,nam,rau', 'lau nuoc nhom', 'Hành', 'Tôm tươi nấu với nấm và rau, dùng kèm bún.')
add('Trứng hấp đậu hũ', 'trung,dau hu', 'hap com it-dau', 'Hành,Đậu nành', 'Trứng hấp với đậu hũ non và hành lá, ăn nóng với cơm.')

// These variants use salt and water, without stock or seasoning from other seafood.
add('Cháo cua bí đỏ', 'cua', 'nuoc nhe it-dau', 'Hành', 'Cháo mềm, thịt cua gỡ và bí đỏ. Nấu bằng nước lọc, nêm muối và thêm hành lá.')
add('Canh cua rau đay', 'cua,rau', 'nuoc com it-dau', '', 'Canh cua đồng nấu rau đay và mướp, nêm muối, ăn cùng cơm nóng.')

export const catalog = book
export const byName = new Map(book.map((d) => [d.key, d]))
