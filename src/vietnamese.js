// Keep distinctions which would be lost on accent folding. All further matches
// use whole Vietnamese syllables so "ca" can never match "cay" or "cafe".
import { normalize } from './data.js'

export function chatWords(input) {
  const s = input
    .normalize('NFC')
    .toLowerCase()
    .replace(/(?<!\p{L})(?:dễ nấu|nấu dễ|dễ làm|làm nhanh|ít thời gian)(?!\p{L})/gu, 'nau nhanh')
    .replace(/(?<!\p{L})(?:mức|để(?!\s+xe)|dễ|nhỉ|ạ|á|nè|nhá|nhé|vậy|ơi)(?!\p{L})/gu, ' ')
    .replace(/(?<!\p{L})ba chỉ(?!\p{L}| heo| lợn| bò)/gu, 'ba chi heo')
    .replace(/(?<!\p{L})lợn(?!\p{L})/gu, 'heo')
    .replace(/(?<!\p{L})thèm(?!\p{L})/gu, 'muon an')
    .replace(/(?<!\p{L})luôn(?!\p{L})/gu, ' ')
    .replace(/(?<!\p{L})bỏ qua(?!\p{L}| (?:chỗ |bãi )?(?:để |đỗ |gửi )?xe)/gu, 'tranh')
    .replace(/(?<!\p{L})đừng(?: cho| thêm| bỏ| dùng| lấy| gợi ý| chọn)?(?!\p{L})/gu, 'tranh')
    .replace(/(?<!\p{L})chào(?: buổi (?:sáng|trưa|chiều|tối))?(?!\p{L})/gu, 'hello')
    .replace(/(?<!\p{L})bò\s+quá(?!\p{L})/gu, 'bo')
    .replace(/(?<!\p{L})đưa(?!\p{L})/gu, 'goi y')
    .replace(/(?<!\p{L})đứa(?!\p{L})/gu, 'nguoi')
    .replace(/(?<!\p{L})đói(?: bụng)?(?!\p{L})/gu, 'muon an no')
    .replace(/(?<!\p{L})bơ(?!\p{L}| tỏi)/gu, 'avocado')
    .replace(/(?<!\p{L})số(?=\s+(?:của|quán|liên hệ|đt))/gu, 'sdt')
    .replace(/(?<!\p{L})của(?!\p{L})/gu, ' ')
    .replace(/(?<!tất )(?<!\p{L})cả(?!\p{L}|\s+(?:các|nhóm|hai|nhà|bọn|đám|phần|bữa))/gu, ' ')
    .replace(/(?<!\p{L})chê(?!\p{L})/gu, 'khong thich')
    .replace(/(?<!\p{L})ngán(?!\p{L})/gu, 'khong an')
    .replace(/(?<!\p{L})bỏ\s+(?!(?:lọc|qua|hết|giới hạn|đi)\b)/gu, 'tranh ')
  return (
    normalize(s)
      // Preserve an explicit ingredient list before stripping punctuation.
      .replace(
        /\b(ca|trung|tom|muc|rau|ga|bo|nam|oc|cua|dau hu|dau phu|thit|heo)\s*[,;+]\s*(?=(?:ca|trung|tom|muc|rau|ga|bo|nam|oc|cua|dau hu|dau phu|thit|heo)\b)/g,
        '$1 va ',
      )
      .replace(/[^a-z0-9]+/g, ' ')
      .trim()
      .replace(/\ban xong (?:thi )?(?:nen )?(?=di dau|di choi|tham quan)/g, ' ')
      .replace(/^ca (?=(?:thit |bo (?:va|voi)|heo (?:va|voi)|ga (?:va|voi)|tom (?:va|voi)))/, '')
      .replace(
        /\b(?:(?:mon(?: an)?(?: (?:gi|nao)(?: do)?)?|do an|an (?:cai )?gi(?: do)?|(quan(?: an)?|bun|pho|mi)(?= co )) (?:co |nhieu )?nuoc(?: leo| dung)?|nuoc dung nong|nuoc leo|do nuoc)\b(?! (?:ep|ngot|cham|mam|uong|dua|mia|loc|trai cay)\b)/g,
        (_, food) => (food ? food + ' mon nuoc' : 'mon nuoc'),
      )
      .replace(/\b(?:co |con )?mon (?:gi|nao) nua(?: khong)?\b/g, 'mon khac')
      .replace(/\b(?:mon gi|mon nao) (?:tu|tu nhung) nguyen lieu\b/g, 'mon gi lam tu')
      .replace(/\b(?:de nau|de lam|che bien nhanh|nau don gian|nau cap toc)\b/g, 'nau nhanh')
      .replace(/\b(?:mot|1) trong (?:hai|2)(?: loai)?\b/g, 'mot trong hai')

      .replace(/\bpork\b/g, 'heo')
      .replace(/\bbeef\b/g, 'bo')
      .replace(
        /\b(?:lon|thit lon)\b(?= (?:va|hoac|voi|hay|bo|ga)\b)|(?<=\b(?:va|voi|hoac|hay) )lon\b/g,
        'heo',
      )
      .replace(
        /\b(co|gom|can|muon|an|dung) ca (?=(?:thit |heo |bo va |ga va |tom va |lon va ))/g,
        '$1 ',
      )
      .replace(/\b(?:de xuat|recommend|suggest)\b/g, 'goi y')
      .replace(/\b(?:khong(?: co)?|bot|loc|rut|it) xuong\b/g, 'it xuong')
      .replace(/\b(ca ?phe|ca fe|coffee|coffe|cafe|caffe|cf)\b/g, 'ca phe')
      .replace(/\b(seafood|do bien|hai san tuoi song)\b/g, 'hai san')
      .replace(/\b(my quang|banh my)\b/g, (m) => m.replace('my', 'mi'))
      .replace(/\b(tui|mik|mk)\b/g, 'minh')
      .replace(/\b(mun|muon dc)\b/g, 'muon')
      .replace(/\b(ko|khum|khong|khongg+|k0|hok|hem|k)(?!\s*m\b)\b/g, (word, _, offset, str) =>
        word === 'k' && /\d\s*$/.test(str.slice(0, offset)) ? word : 'khong',
      )
      .replace(/\bhong (?=an|thich|muon|dung|uong)/g, 'khong ')
      .replace(
        /\bkhong (?:con |can )?(?:phai )?(?:tranh|kieng) hai san(?: nua)?\b/g,
        'bo loc hai san',
      )
      // A negative seafood preference must survive the later "không phải X"
      // correction rule. Otherwise it silently becomes a positive request.
      .replace(
        /\b(?:khong phai(?: la)?|khong can|khong muon|khong co|khong chua|khong dung|khong an|khong lay|khong thich|(?:ngoai |loai )?tru|tranh|kieng|di ung(?: voi)?)(?: cac)?(?: mon(?: an)?| do an| loai)?(?: co| chua| lam tu| tu)? hai san\b/g,
        'tranh hai san',
      )
      .replace(/\b(dc|dk)\b/g, 'duoc')
      .replace(
        /\b(?:lien quan den|duoc lam tu|su dung nguyen lieu|nguyen lieu chinh la)\b/g,
        'lam tu',
      )
      .replace(
        /\b(?:chu (?:co phai |phai )?|dau (?:co )?phai |dau (?:co )?(?:hoi|can|muon) )(?:la )?(?:quan |uong )?ca phe(?: (?:gi|dau))?\b/g,
        'bo qua do uong',
      )
      .replace(/\b(cho xin|xin|cho minh|cho toi) so (?:cua )?quan\b/g, 'sdt quan')
      .replace(/\bsdt (?:cua |lien he )/g, 'sdt ')
      .replace(
        /\b(doi quan|cho quan khac|tim quan khac|quan nao khac|quan gi khac)\b/g,
        'quan khac',
      )
      .replace(
        /\b(doi mon di|doi sang mon khac|doi mon khac|mon nao khac|mon gi khac|goi y khac|doi vi|khac di|con gi khac|con nua khong)\b/g,
        'mon khac',
      )
      .replace(/\b(khong co quan|khong co cho) (?:nao )?gan day\b/g, 'tim quan gan day')
      .replace(
        /\b(khong muon an|khong the an|khong an duoc|khong thich an|khong thich|khong dung|khong muon dung|khong duoc an|khong an noi|khong lay|khong chua|khong muon co|khong cho|khong co chua|khong an mon|an kieng|loai tru)\b/g,
        'khong an',
      )
      .replace(
        /\b(khong an|kieng|tranh|di ung) (?:voi )?(?:cac mon |mon |do an )?(?:co |chua |lam tu )?/g,
        '$1 ',
      )
      .replace(
        /\b(?:khong|tranh|kieng)(?: an| muon| can| co)?(?: uong)? (ca phe|do uong|nuoc uong|tra sua)(?: sua da| nua)?\b/g,
        (_, drink) =>
          drink === 'ca phe'
            ? 'bo qua cafe'
            : drink === 'tra sua'
              ? 'bo qua trasua'
              : 'bo qua do uong',
      )
      .replace(/\bkhong (?:muon )?uong nua\b/g, 'bo qua do uong')
      .replace(
        /\bkhong (?:phai |can )?(?:la )?(?:cafe|ca phe|do uong|nuoc uong)\b/g,
        'bo qua do uong',
      )
      .replace(
        /\b(?:khong phai|khong can) (?:la )?(?:mon )?(?:ca phe|ca|thit bo|bo|ga|tom|muc|tra sua|pho|bun|com)\b/g,
        ' ',
      )
      .replace(
        /\bkhong (?:phai |dung )?(?:y )?(?:minh|toi|em) (?:noi|bao|hoi|muon|can|thich)\b/g,
        'toi muon',
      )
      .replace(
        /\b(?:y (?:minh|toi|em|t) (?:la|hoi)|(?:minh|toi|em|t) (?:dang )?hoi (?:ve )?|y la )/g,
        ' ',
      )
      .replace(
        /\bkhong (?:phai|doi) (?:la )?(?:mon |quan )?(?!chay\b)[a-z0-9 ]+? (?:ma la|ma muon|ma|la|doi sang|chuyen sang) /g,
        ' ',
      )
      .replace(/\b(?:khong phai|khong can) (?:quan|nha hang|dia chi)\b/g, ' ')
      .replace(/\b(?:toi|minh|em|t) (?:can|muon) goi y\b/g, 'goi y')
      .replace(/\b(?:gan minh|quanh minh|gan vi tri hien tai)\b/g, 'gan toi')
      .replace(
        /\b(?:chon (?:mot |1 )?mon (?:cho|giup|dum|ho) (?:toi|minh|em|tui)|chon dum|chon cho (?:toi|minh)|chon ho|chon dai|random|chon ngau nhien)\b/g,
        'chon giup',
      )
      .replace(/\b(?:khong can cay|it cay|bot cay|khong qua cay|khong an ot)\b/g, 'khong cay')
      .replace(/\b(?:u?hm|ok|oke|okela|ah|a) (?=(?:cho|tim|toi|minh|goi y|thu|mon|an) )/g, ' ')
      .replace(/\bkhong (?:can|muon) (?:tim )?(?:quan|cho an|dia chi)\b/g, ' ')
      .replace(/\b(?:thit lon|lon quay)\b/g, (m) => m.replace('lon', 'heo'))
      .replace(/\bca ran\b/g, 'ca chien')
      .replace(/\b(?:hot|trung) (?:ga|vit)\b/g, 'trung')
      .replace(/\b(?:sdt|so dt|s d t|dien thoai quan|so lien lac)\b/g, 'sdt')
      .replace(/\b(?:ca ba sa|ca ba xa)\b/g, 'ca basa')
      .replace(/\b(?:dau phu|tau hu)\b/g, 'dau hu')
      .replace(/\b(?:gi cung (?:duoc|ok)|gi cung dc|tuy ban|mon nao cung duoc)\b/g, 'gi cung duoc')
      .replace(/\b(?:nen an gi|chon mon gi)\b/g, 'an gi')
      .replace(/\b(?:an cai nao cung duoc|an sao cung duoc)\b/g, 'an gi cung duoc')
      .replace(/\b(?:doi sang|chuyen sang|thay bang|doi qua|chuyen qua)\b/g, 'doi thanh')
      .replace(/\bkhong (?=bo qua (?:do uong|cafe|trasua))/g, '')
      .replace(/\b(?:khac|doi|tiep|nua)(?: di| nua)?$/, (word, offset) =>
        offset === 0 ? 'mon khac' : word,
      )
      .replace(
        /\b(?:a|nha|nhe|nhi|ha|ak|ah|di a|voi a|z|vay|lun|luon nha|nha ban|nhe ban|do a|ta|co ma|thoi ma)$/,
        ' ',
      )
      .replace(/\s+/g, ' ')
      .trim()
  )
}

// Ignore function words and compounds before looking for ingredient names.
// Keep the original query separately for the place, time and address parsers.
export function ingredientWords(s) {
  return s
    .replace(
      /\b(ca phe(?: sua da)?|ca mau|ca nhan|ca chua|ca rot|ca phao|ca tim|ca ri|ca hai|ca ngay|ca dem|ca tuan|ca nhom|ca nha|ca bon|ca dam|ca bua|ca phan|ca \d+ nguoi|tat ca|gia ca|cau ca|ca doi|ca dan|ca thang|ca may|hai ba trung|duong di|di an|di dau|nha hang|bo tui|bo tien|bo phim|di xem phim|het bao nhieu|gio nay|tai sao|kha nang|di bo|bo qua|bo loc|bo gioi han|bo het|bo may|san bay|nha ga|ga ha noi|ga sai gon|ga tau|ga xe|ga cap treo|thoi gian|thu nam|nam sao|nam nay|nam o|nam trong|nam gan|nam nao|nam nguoi|nam dua|nam ban|nam khach|viet nam|mien nam|nam pho|hen ho|hen nhom|hen o giua|hen ban|hen nhau|di hen|co hen|ghe qua|ghe tham|co the ghe|muon ghe|di ghe|so dien thoai|so nha|so (?:mot|hai|ba|\d+)|so sanh|muc gia|muc tien|dau xe|banh mi|ca phe|tra sua|ca nhac|thanh pho|mo cua|dong cua|cua hang|den cua|cua (?:toi|minh|quan|mon)|gia cua|an kem voi|di kem|cho de xe|de an|de thuong|de ngoi|de tim|de lam|de uong|hanh trinh|trung tam|trung binh|trung bay|khong gian|phan lon|gia re|banh canh nam pho)\b/g,
      ' ',
    )
    .replace(/\s+/g, ' ')
    .trim()
}

const slots = { mot: 1, nhat: 1, hai: 2, ba: 3, 'dau tien': 1, dau: 1 }
export function selection(s, count) {
  const text = s
    .replace(/\b(?:mot|1) trong (?:hai|2)\b/g, ' ')
    .replace(/\b\d+ \d+ (?:trieu|tr|km|k)\b/g, ' ')
    .replace(/\b(hai san|hai phong|hai duong|hai chau|hai ba trung)\b/g, ' ')
    .replace(
      /\b(?:[1-9]|mot|hai|ba) (?:nguoi|dua|khach|ban|km|m|mon|quan|phan|suat|gio|k|ngan|nghin)\b/g,
      ' ',
    )
  if (/\b(mon|quan|cai|lua chon) (?:cuoi|sau cung)\b/.test(text)) return count || 1
  if (/\b(mon dau hu|mon dau phong|mon dau nanh|quan dau hu|mon ba chi)\b/.test(text)) return 0
  const ord = text.match(
    /(?:\b(?:thu|so|mon|quan|cai|lua chon|lay|chon) |^)(dau tien|dau|nhat|mot|hai|ba|[1-9])\b/,
  )
  return ord ? slots[ord[1]] || Number(ord[1]) : 0
}

export function budget(text) {
  const s = normalize(text).replace(/(\d)[., ]000(?=\D|$)/g, (_, digit) => digit + '000')
  const value = s.match(
    /\b(\d{1,4}(?:[.,]\d{1,2})?)\s*(trieu|tr|k(?!m)|ngan|nghin|000)(?:\s*(?:vnd|dong|d))?\b/,
  )
  if (!value) return 0
  return Math.round(Number(value[1].replace(',', '.')) * (value[2].startsWith('tr') ? 1000 : 1))
}

// Preview and search must agree on group size and whether the price is per person.
// Amounts are in thousands of đồng. The raw amount stays zero on a follow-up without a new price.
export function chatBudget(text, context = {}, s = chatWords(text)) {
  const group = s
    .replace(/\b(moi|tren) (mot|1) nguoi\b/g, 'moi nguoi')
    .match(/\b(1[0-2]|[1-9]|mot|hai|ba|bon|nam|sau|bay|tam|chin|muoi) (?:nguoi|dua|khach|ban)\b/)
  const people = group
    ? Number(group[1]) ||
      ['', 'mot', 'hai', 'ba', 'bon', 'nam', 'sau', 'bay', 'tam', 'chin', 'muoi'].indexOf(group[1])
    : context.people || 1
  const amount = budget(text)
  const perHead = amount
    ? /\b(moi (?:1 |mot )?nguoi|mot nguoi|1 nguoi|tren nguoi|nguoi mot|moi suat|moi phan)\b/.test(
        s,
      ) || /\/\s*(nguoi|suat|ban|phan)/.test(normalize(text))
    : !!context.perHead
  return { group: !!group, people, amount, perHead, total: amount * (perHead ? people : 1) }
}
