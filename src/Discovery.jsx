import Offline from './Offline'
import { NoteEditor } from './Journal'
import { reasons } from './requests.js'
import { mapPin, venueMap } from './maps.js'
import React, { useState, Suspense } from 'react'
import {
  Phone,
  MapPin,
  Heart,
  Dices,
  BookOpenCheck,
  Star,
  Clock3,
  Navigation,
  Bike,
  BadgeCheck,
  BookmarkCheck,
  MapPinned,
  Check,
  Flame,
  Sparkles,
  Compass,
  Utensils,
  CalendarDays,
  Gem,
  Search,
  Sunrise,
  Moon,
  Wallet,
  SlidersHorizontal,
  RefreshCw,
  Share2,
  Award,
  LocateFixed,
  ChevronRight,
  Newspaper,
} from 'lucide-react'
import { cities, foodImage, listings, locations, km, price } from './data.js'
import { contact, links } from './assistant.js'
import {
  checked,
  live,
  openNow,
  quickNames,
  schedule,
  travelMinutes,
  collections,
} from './facts.js'
import { directions, searchNearby } from './maps.js'
import { TripTeaser } from './Planner'
import { AlongTeaser } from './Along'
import { downloadFile } from './ledger.js'
import { specialties } from './travel.js'

const ext = { target: '_blank', rel: 'noreferrer' }
const catalog = new Map(listings.flat().map((f) => [f.key, f]))
const challenge = [
  'Ram bánh mướt',
  'Bánh bèo Hà Tĩnh',
  'Cháo canh Hà Tĩnh',
  'Súp lươn',
  'Mực nướng',
  'Bánh cuốn',
  'Bún cá',
  'Bún chả que tre',
  'Chè bưởi',
  'Bánh mì thịt nướng',
  'Kẹo cu đơ',
  'Bánh đa vừng',
  'Gỏi cá đục',
  'Bánh gai làng Khóng',
  'Bún bò Đò Trai',
  'Cháo lươn',
  'Hến xúc bánh đa',
  'Cháo hàu',
  'Bánh ngào',
  'Bưởi Phúc Trạch',
  'Cam bù Hương Sơn',
  'Lẩu hải sản',
  'Cá trích nướng',
  'Mực nhảy Vũng Áng',
  'Sứa trộn',
  'Mực một nắng Thiên Cầm',
  'Nhút mít',
  'Canh hến',
  'Chim quay',
  'Bánh đúc',
]
export function passportData(visits, stamps) {
  const shops = visits.map((k) => catalog.get(k)).filter(Boolean)
  const marked = challenge.map(
    (name, i) => stamps.includes(i) || shops.some((x) => x.city === 0 && x.name === name),
  )
  const number = marked.filter(Boolean).length
  const badges = [
    [1, 'Bữa đầu tiên'],
    [5, 'Sành món quê'],
    [15, 'Nửa hành trình'],
    [30, 'Thổ địa Hà Tĩnh'],
  ]
  return { shops, marked, number, badges }
}
function Status({ f }) {
  const google = live(f)
  const info = schedule(f)
  const open = openNow(f)
  const time = google?.closes
    ? new Date(google.closes).toLocaleTimeString('vi-VN', {
        timeZone: 'Asia/Ho_Chi_Minh',
        hour: '2-digit',
        minute: '2-digit',
      })
    : ''
  if (open == null) return null
  return (
    <span className={'opening ' + (open ? 'yes' : '')}>
      <i />
      {google?.open != null
        ? open
          ? 'Đang mở' + (time ? ' · Đóng ' + time : '')
          : 'Đang đóng cửa'
        : info.label}
    </span>
  )
}
function Picture({ f }) {
  const g = live(f)
  const [error, bad] = useState('')
  const image = g?.photo && g.photo !== error ? g.photo : null
  return (
    <div
      className={
        'dish-picture' + (!image && (f.name === 'Phở gà' || f.id === 19) ? ' dish-icon' : '')
      }
    >
      <img
        alt={image ? f.shop : f.name}
        src={image || foodImage(f.id, f.name)}
        onError={() => bad(g?.photo)}
        loading="lazy"
      />
      <small>{image ? 'Google Maps' : 'Ảnh minh họa'}</small>
    </div>
  )
}
function Credit({ f }) {
  const g = live(f)
  if (!g) return null
  return (
    <div className="photo-source">
      <a {...ext} href={g.uri || directions(f)}>
        Google Maps
      </a>
      {[...(g.authors || []), ...(g.providers || [])].map(
        (a, i) =>
          a.name && (
            <a key={i} href={a.uri} {...ext}>
              {' '}
              · {a.name}
            </a>
          ),
      )}
    </div>
  )
}
function Score({ f }) {
  const g = live(f)
  return g?.reviews > 0 && g?.rating ? (
    <span className="score">
      <Star size={15} fill="#ffa62e" stroke="#da8a1b" /> {g.rating} (
      {g.reviews.toLocaleString('vi-VN')} đánh giá)
    </span>
  ) : null
}
function Verified({ f }) {
  return checked(f) ? (
    <BadgeCheck
      className="verified"
      size={19}
      aria-label={live(f) ? 'Khớp Google Maps' : 'Khớp hai nguồn'}
      fill="#108360"
      color="white"
    />
  ) : null
}
function Actions({ f }) {
  const { phone } = contact(f)
  return (
    <div className="venue-actions shopRow">
      <a {...ext} href={f.fromChat ? venueMap(f) : directions(f)} aria-label={'Mở Google Maps · ' + f.shop}>
        <Navigation size={16} />
        {live(f) ? 'Chỉ đường' : 'Mở Maps'}
      </a>
      {phone && (
        <a className="dial" href={'tel:' + phone} aria-label={'Gọi ' + f.shop}>
          <Phone size={15} />
          Gọi điện
        </a>
      )}
    </div>
  )
}
export function Venue({ f, like, saved, show, visits, note, mismatch }) {
  const liked = saved.includes(f.key)
  return (
    <article className="venue">
      <button className="card" onClick={() => show(f)}>
        <Picture f={f} />
        <div className="venue-copy">
          <span className="dish-label">{f.name}</span>
          <h3>
            {f.shop} <Verified f={f} />
          </h3>
          <div className="verified-address">{f.address}</div>
          <Score f={f} />
          <div className="v-metrics">
            <MapPin size={15} />
            {f.d == null ? cities[f.city] : km(f.d)}
            {f.d != null && (
              <>
                <i />
                <Bike size={16} />~{travelMinutes(f.d)} phút
              </>
            )}
          </div>
          <Status f={f} />
          <strong>{price(f)}</strong>
          <small className="per-person">Dự kiến / người</small>
          {mismatch && <div className="mismatch">Khác khẩu vị hiện tại</div>}
          {note && (
            <div className="myReview">
              {note.stars > 0 && <b>★ {note.stars}/5 · Của bạn</b>}
              {note.text && <span>{note.text}</span>}
            </div>
          )}
        </div>
      </button>
      <Credit f={f} />
      {visits.includes(f.key) && (
        <span className="visited-flag">
          <Check size={13} />
          Đã ghé
        </span>
      )}
      <button
        className={'heart round ' + (liked ? 'liked' : '')}
        aria-label={(liked ? 'Bỏ lưu ' : 'Lưu ') + f.shop}
        aria-pressed={liked}
        onClick={() => like(f)}
      >
        <Heart size={20} fill={liked ? 'currentColor' : 'none'} />
      </button>
      <Actions f={f} />
    </article>
  )
}
export function VenueDetail({
  Modal,
  food: f,
  notes,
  setNotes,
  similar,
  storageError,
  place,
  liked,
  like,
  close,
  hide,
  visits,
  visit,
  places,
  refresh,
  report,
  again,
}) {
  const [busy, wait] = useState(false),
    [hint, say] = useState('')
  const visited = visits.includes(f.key),
    g = live(f),
    phone = contact(f)
  const origin = f.fromChat || place
  async function lookup() {
    wait(true)
    say('')
    try {
      const res = await fetch('/api/places?shop=' + encodeURIComponent(f.key), {
        method: 'POST',
        headers: { 'X-AnDau': 'check' },
        signal: AbortSignal.timeout(16000),
      })
      if (!res.ok) throw Error()
      const match = (await res.json()).place
      if (match?.closed) {
        report(f, 0)
        return
      }
      if (!match) {
        say('Chưa tìm được một chi nhánh duy nhất khớp tên, địa chỉ hiện có và vị trí.')
        return
      }
      const google = { ...match, expires: Date.now() + 600000 }
      catalog.get(f.key).google = google
      f.google = google
      refresh()
    } catch {
      say('Chưa kết nối được Places. Bạn có thể tra tên quán trên Maps.')
    } finally {
      wait(false)
    }
  }
  return (
    <Modal title={f.shop} close={close} cls="detail venue-detail">
      <div className={'scrollable ' + (f.id === 11 ? 'cafe-detail' : '')}>
        <div className="large-photo">
          <Picture f={f} />
          <button
            className={'heart round ' + (liked ? 'liked' : '')}
            aria-label={liked ? 'Bỏ lưu' : 'Lưu'}
            onClick={like}
          >
            <Heart size={21} fill={liked ? 'currentColor' : 'none'} />
          </button>
        </div>
        <Credit f={f} />
        <div className="detail-dish">
          <h3>{f.name}</h3>
          <Verified f={f} />
        </div>
        <Score f={f} />
        <Status f={f} />
        <div className="estimate">
          <strong>{price(f)}</strong> / người · Giá dự kiến
        </div>
        <div className="address-info">
          <MapPin size={17} />
          <span>
            {g?.address || [f.address, cities[f.city]].filter(Boolean).join(' · ')}
            {f.d != null && (
              <small>
                {km(f.d)} đường thẳng từ {origin.name} · Xe máy ~{travelMinutes(f.d)} phút
              </small>
            )}
          </span>
        </div>
        <div className="branch-check">
          <span>
            {g
              ? 'Chi nhánh khớp Google Maps'
              : f.corroborated
                ? 'Tên và vị trí khớp hai nguồn'
                : f.overture
                  ? 'Địa chỉ từ Overture Maps'
                  : 'Địa chỉ từ OpenStreetMap'}
          </span>
          {!g && <small>Chưa xác nhận quán đang hoạt động hôm nay.</small>}
          <small>Hãy hỏi quán về món trước khi đi.</small>
          <a {...ext} href={mapPin(f)}>
            Xem ghim tham khảo trên bản đồ ↗
          </a>
        </div>
        <Actions f={f} />
        {phone.phone && (
          <small className="origin-note">
            {phone.phone} · {phone.telSource}
          </small>
        )}
        <NoteEditor food={f} {...{ notes, setNotes, similar, storageError }} />
        <details className="issue-box">
          <summary>Báo sai thông tin</summary>
          <p>Chọn lý do để ẩn quán trên thiết bị này. Bạn có thể hiện lại trong Khẩu vị.</p>
          {reasons.map((r, i) => (
            <button key={r} onClick={() => report(f, i)}>
              {r}
            </button>
          ))}
        </details>
        <button className="checkin" onClick={() => visit(f)} aria-pressed={visited}>
          {visited ? <BookmarkCheck size={18} /> : <MapPinned size={18} />}
          {visited ? 'Đã check-in · Hoàn tác' : 'Check-in quán này'}
        </button>
        {again && (
          <button className="checkin more-pick" onClick={again}>
            <Dices size={17} />
            Chọn quán khác
          </button>
        )}
        {places && !g && (
          <button className="checkin" disabled={busy} onClick={lookup}>
            <Search size={17} />
            {busy ? 'Đang đối chiếu…' : 'Đối chiếu Google Maps'}
          </button>
        )}
        {hint && <p role="status">{hint}</p>}
        <div className="evidence-line">
          {!g && 'Kiểm tra số nhà trước khi đi.'}
          {f.roadOffset != null &&
            ' Ghim cách đường cùng tên trên OpenStreetMap khoảng ' + f.roadOffset + ' m.'}
          {f.sourceDate &&
            ' Dữ liệu Overture cập nhật ' + f.sourceDate.split('-').reverse().join('/') + '.'}
          {f.osmDate && ' Bản ghi OSM cập nhật ' + f.osmDate.split('-').reverse().join('/') + '.'}
          {f.source && (
            <a href={f.source} {...ext}>
              OpenStreetMap
            </a>
          )}
          {f.overture && (
            <a
              href={'https://explore.overturemaps.org/?id=' + encodeURIComponent(f.overture)}
              {...ext}
            >
              Overture Maps
            </a>
          )}
        </div>
        {schedule(f) && <p>Hôm nay theo OpenStreetMap · {schedule(f).today}</p>}
        {f.features?.length > 0 && <p>{f.features.join(' · ')}</p>}
        {g?.parking && <p>Có chỗ đỗ xe theo Google Maps.</p>}
        <p>{f.desc}</p>
        <p>
          <b>Có thể chứa </b>
          {f.ingredients.join(', ').toLowerCase()}. Hỏi quán về thực đơn và dị ứng trước khi gọi.
        </p>
        <div className="deepLinks">
          {links(f.shop + ' ' + cities[f.city])
            .slice(0, 2)
            .map((l) => (
              <a href={l.url} key={l.site} {...ext}>
                Tìm quán trên {l.site}
              </a>
            ))}
        </div>
        <button className="hide" onClick={hide}>
          Không gợi ý món này
        </button>
      </div>
    </Modal>
  )
}
export function Quick({ quick, setQuick, show, prefsCount, clear, nav }) {
  const icons = [Clock3, Wallet, LocateFixed, Sunrise, Moon, Heart]
  return (
    <div className="quickbar">
      <div className="quick-scroll">
        {quickNames.map((name, i) => {
          const Icon = icons[i]
          return (
            <button key={i} aria-pressed={quick.includes(i)} onClick={() => setQuick(i)}>
              <Icon size={17} />
              {name}
            </button>
          )
        })}
      </div>
      <button className="prefs" onClick={() => show('preferences')}>
        <SlidersHorizontal size={17} />
        Khẩu vị{prefsCount ? ' (' + prefsCount + ')' : ''}
      </button>
      {!!quick.length && <button onClick={clear}>Đặt lại</button>}
    </div>
  )
}
export function Discover({
  personal,
  eligible,
  place,
  stories,
  visits,
  saved,
  show,
  like,
  nav,
  full,
  prefsCount,
}) {
  const city = cities[place.city]
  const groups = collections(eligible, stories, saved, visits)
  const list = (title, Icon, items, description, more) =>
    items.length ? (
      <section className="feed-block">
        <div className="feed-title">
          <h2>
            <span>
              <Icon size={23} />
            </span>
            {title}
          </h2>
          {more && (
            <button onClick={more}>
              Xem tất cả <ChevronRight size={16} />
            </button>
          )}
        </div>
        <p>{description}</p>
        <div className="grid">
          {items.map((f) => (
            <Venue key={f.key} {...{ f, saved, visits, show, like }} />
          ))}
        </div>
      </section>
    ) : null
  const trending = groups.hot.length > 0
  return (
    <>
      {list(
        trending ? 'Đang hot tại ' + city : 'Gần ' + place.name,
        Flame,
        trending ? groups.hot : eligible.slice(0, 4),
        trending
          ? 'Món được nhắc trong các bài 120 ngày qua · Quán gợi ý quanh ' + place.name
          : 'Các quán gần nhất phù hợp với lựa chọn của bạn.',
        full,
      )}
      {list(
        'Đặc sản nhất định phải thử',
        Utensils,
        groups.regional,
        'Gợi ý món địa phương quanh điểm đến.',
      )}
      {!groups.regional.length && !prefsCount && (
        <section className="feed-block">
          <div className="feed-title">
            <h2>
              <Utensils />
              Đặc sản nhất định phải thử
            </h2>
          </div>
          <p>Tra quán phục vụ món địa phương trên Google Maps.</p>
          <div className="food-terms">
            {specialties[place.city].map((t) => (
              <a {...ext} href={searchNearby(t, place)} key={t}>
                {t}
              </a>
            ))}
          </div>
        </section>
      )}
      {list(
        'Góc quán ít được nhắc',
        Gem,
        groups.gems,
        'Quán bạn chưa ghé, có địa chỉ và món ít xuất hiện trong các bài đã thu thập.',
      )}
      <section className="feed-block">
        <div className="feed-title">
          <h2>
            <Compass />
            Lịch trình khám phá
          </h2>
          <button onClick={() => nav(2)}>
            Bài viết <ChevronRight size={16} />
          </button>
        </div>
        <div className="travel-pair">
          <TripTeaser city={place.city} open={() => nav(3)} />
          <AlongTeaser open={() => nav(5)} />
        </div>
      </section>
      {list(
        'Dành riêng cho bạn',
        Sparkles,
        personal,
        saved.length || visits.length
          ? 'Dựa trên lượt lưu, lượt ghé, số sao và khoảng cách.'
          : 'Gần bạn và phù hợp với khẩu vị đã chọn.',
        () => show('taste'),
      )}
    </>
  )
}
export function Passport({
  Modal,
  MapView,
  visits,
  stamps,
  setStamps,
  close,
  open,
  place,
  nav,
  show,
}) {
  const { shops, marked, number, badges } = passportData(visits, stamps)
  const [region, choose] = useState(shops[0]?.city ?? place.city),
    [sub, page] = useState(0),
    [share, copy] = useState('')
  const visited = shops.filter((s) => s.city === region)
  const center = locations[region][0]
  const [notice, notify] = useState('')
  async function shareText() {
    const message =
      'Hộ chiếu ẩm thực Hà Tĩnh · ' +
      number +
      '/30 món · ' +
      shops.length +
      ' quán đã ghé tại Việt Nam. ' +
      badges
        .filter(([n]) => number >= n)
        .map((b) => b[1])
        .join(' · ') +
      ' #ĂnĐâu'
    copy(message)
    try {
      if (navigator.share) await navigator.share({ text: message })
      else {
        await navigator.clipboard.writeText(message)
        notify('Đã chép thành tích')
      }
    } catch {
      notify('Bạn có thể chọn và sao chép nội dung bên dưới.')
    }
  }
  return (
    <Modal title="Cá nhân" close={close} cls="passport">
      <div className="passport-scroll">
        <div className="passport-top">
          <div>
            <BookOpenCheck size={22} /> Hộ chiếu ẩm thực
          </div>
          <h3>Hà Tĩnh</h3>
          <b>{number} / 30 món</b>
          <progress value={number} max={30} aria-label="Tiến độ thử thách" />
          <button onClick={shareText}>
            <Share2 size={15} />
            Chia sẻ thành tích
          </button>
        </div>
        {share && (
          <div className="share-achievement">
            <p>{notice}</p>
            <textarea readOnly onFocus={(e) => e.target.select()} value={share} />
            <button onClick={() => downloadFile('Huy-hieu.txt', 'text/plain', '\ufeff' + share)}>
              Tải thành tích
            </button>
          </div>
        )}
        <div className="badges">
          {badges.map(([n, name]) => (
            <div key={n} className={number >= n ? 'got' : ''}>
              <Award size={25} />
              {name}
              <small>{number >= n ? 'Đã đạt' : n + ' món'}</small>
            </div>
          ))}
        </div>
        <div className="pass-menu">
          {[
            ['Lịch trình', CalendarDays, 3],
            ['Ăn dọc đường', MapPinned, 5],
            ['Bài viết', Newspaper, 2],
            ['Khẩu vị', Utensils, 'preferences'],
            ['Gọi món', Wallet, 'menu'],
            ['Sổ tay', BookOpenCheck, 4],
          ].map(([t, Icon, v]) => (
            <button
              key={t}
              onClick={() => (typeof v === 'number' ? nav(v, v === 4 ? 2 : 0) : show(v))}
            >
              <Icon size={17} />
              {t}
            </button>
          ))}
        </div>
        <Offline />
        <div className="pass-tabs">
          {['Thử thách 30 món', 'Bản đồ đã ghé (' + shops.length + ')'].map((s, i) => (
            <button
              key={i}
              aria-pressed={sub === i}
              onClick={() => {
                page(i)
                copy('')
                requestAnimationFrame(() =>
                  document.querySelector('.pass-tabs')?.scrollIntoView({ block: 'start' }),
                )
              }}
            >
              {s}
            </button>
          ))}
        </div>
        {sub === 0 ? (
          <>
            <p>
              Đánh dấu món bạn đã thử ở Hà Tĩnh. Check-in quán có món trùng tên sẽ tự thêm dấu. Tiến
              độ chỉ lưu trên thiết bị này.
            </p>
            <div className="challenge">
              {challenge.map((name, i) => {
                const auto = shops.some((f) => f.city === 0 && f.name === name)
                return (
                  <div key={i}>
                    <button
                      aria-pressed={marked[i]}
                      disabled={auto}
                      onClick={() => {
                        setStamps(
                          stamps.includes(i) ? stamps.filter((x) => x !== i) : [...stamps, i],
                        )
                        copy('')
                      }}
                    >
                      <span>{marked[i] ? <Check size={16} /> : i + 1}</span>
                      {name}
                      {auto && <small>Check-in</small>}
                    </button>
                    <a
                      href={searchNearby(name, locations[0][0])}
                      aria-label={'Tìm ' + name}
                      {...ext}
                    >
                      <Search size={16} />
                    </a>
                  </div>
                )
              })}
            </div>
          </>
        ) : !shops.length ? (
          <p>Chọn một quán và nhấn Check-in sau khi ăn để thêm vào bản đồ.</p>
        ) : (
          <>
            <div className="pass-regions">
              {[...new Set(shops.map((x) => x.city))].map((i) => (
                <button key={i} aria-pressed={i === region} onClick={() => choose(i)}>
                  {cities[i]}
                </button>
              ))}
            </div>
            <Suspense fallback={<p>Đang tải…</p>}>
              <MapView place={center} mode="history" items={visited} onOpen={open} />
            </Suspense>
            {visited.map((f, i) => (
              <button className="pass-visit" key={f.key} onClick={() => open(f)}>
                {i + 1}. {f.shop}
                <ChevronRight size={15} />
              </button>
            ))}
          </>
        )}
      </div>
    </Modal>
  )
}

import { pickOptions } from './facts.js'
const moods = [
  ['🍜', 'Ăn no'],
  ['🍢', 'Ăn vặt'],
  ['☕', 'Thư giãn'],
  ['🎲', 'Bất ngờ'],
]
const companies = [
  ['🙋', 'Một mình'],
  ['💕', 'Người yêu'],
  ['👥', 'Bạn bè'],
  ['👨‍👩‍👧', 'Gia đình'],
]
export const basePick = { mood: 3, company: 0, budget: 0 }
export function Picker({
  Modal,
  place,
  pool,
  prefsCount,
  visits,
  saved,
  show,
  close,
  answers,
  setAnswers,
  choices,
  setChoices,
  like,
  radius,
  filtered,
  reset,
}) {
  const { mood, company, budget } = answers
  const canReroll =
    choices?.length > 0 &&
    pickOptions(pool, answers, saved, visits, Date.now(), () => 0).some(
      (f) => !choices.some((c) => c.key === f.key),
    )
  const update = (k, v) => {
    setAnswers({ ...answers, [k]: v, ...(k === 'company' ? { people: v + 1 } : {}) })
  }
  const group = (text, opts, k) => (
    <fieldset>
      <legend>{text}</legend>
      <div className="pick-row">
        {opts.map(([icon, label], i) => (
          <button key={i} aria-pressed={answers[k] === i} onClick={() => update(k, i)}>
            <span aria-hidden="true">{icon}</span>
            {label}
            {answers[k] === i && <Check size={14} />}
          </button>
        ))}
      </div>
    </fieldset>
  )
  function roll() {
    const prev = choices || []
    const all = pickOptions(pool, answers, saved, visits)
    const fresh = all.filter((f) => !prev.some((x) => x.key === f.key))
    setChoices((fresh.length ? fresh : all).slice(0, 3))
  }
  const people = company < 2 ? company + 1 : answers.people || company + 1
  function reason(f) {
    if (company === 1 && f.features?.includes('Ngoài trời')) return 'Có chỗ ngồi ngoài trời'
    if (company === 1 && f.special) return 'Cùng thử đặc sản'
    if (company === 2 && [1, 3, 5, 18, 19].includes(f.id)) return 'Gợi ý món ăn chung'
    if (company === 3 && f.google?.parking && live(f)) return 'Có chỗ đỗ xe'
    if (saved.includes(f.key)) return 'Quán bạn đã lưu'
    if (f.d <= 1) return 'Cách mốc tối đa 1 km'
    return f.min + '–' + f.max + 'k mỗi người'
  }
  return (
    <Modal title={choices ? 'ĂnĐâu chọn cho bạn' : 'Chọn giúp tôi'} cls="picker" close={close}>
      <div className="picker-scroll">
        <div className="picker-origin">
          <MapPin size={16} />
          {place.name} · {km(radius)}
          {prefsCount ? ' · Đã lọc khẩu vị' : ''}
        </div>
        {filtered && !choices && (
          <button className="change-pick" onClick={reset}>
            Đang dùng bộ lọc khám phá <b>Bỏ lọc</b>
          </button>
        )}
        {!choices ? (
          <>
            {group('Bạn đang muốn gì?', moods, 'mood')}
            {group('Đi với ai?', companies, 'company')}
            {company >= 2 && (
              <label className="pick-size">
                Số người{' '}
                <select value={people} onChange={(e) => update('people', +e.target.value)}>
                  {Array.from({ length: 11 }, (_, i) => (
                    <option key={i} value={i + 2}>
                      {i + 2}
                    </option>
                  ))}
                </select>
              </label>
            )}
            <fieldset>
              <legend>Ngân sách mỗi người?</legend>
              <div className="pick-budget">
                {[30, 50, 100, 200, 0].map((v) => (
                  <button key={v} aria-pressed={budget === v} onClick={() => update('budget', v)}>
                    {v ? v + 'k' : 'Thoải mái'}
                  </button>
                ))}
              </div>
            </fieldset>
            <button
              className="primary roll"
              onClick={() => {
                setAnswers({ ...answers, people })
                roll()
              }}
            >
              <Dices size={21} />
              Gợi ý món ăn
            </button>
            <p>Ưu tiên quán trong giờ mở cửa nếu có lịch. Giá dự kiến theo một phần mỗi người.</p>
          </>
        ) : (
          <>
            <button className="change-pick" onClick={() => setChoices(null)}>
              {moods[mood][1]} · {companies[company][1]} ·{' '}
              {budget ? budget + 'k/người' : 'Thoải mái'} <b>Đổi</b>
            </button>
            <div className="pick-results">
              {choices.map((f) => (
                <div key={f.key}>
                  <button className="pick-open" onClick={() => show({ ...f, picked: true })}>
                    <img
                      src={live(f)?.photo || foodImage(f.id, f.name)}
                      onError={(e) => {
                        e.currentTarget.src = foodImage(f.id, f.name)
                      }}
                      alt=""
                    />
                    <span>
                      <b>{f.name}</b>
                      <small>
                        {f.shop} · {km(f.d)}
                      </small>
                      <strong>
                        {f.min * people}–{f.max * people}k / {people} người
                      </strong>
                      <small>
                        {reason(f)} · ~{travelMinutes(f.d)} phút xe máy
                      </small>
                      <Status f={f} />
                    </span>
                    <ChevronRight size={16} />
                  </button>
                  <Credit f={f} />
                  <div className="pick-actions">
                    <Actions f={f} />
                    <button
                      onClick={() => like(f)}
                      aria-label={'Lưu ' + f.shop}
                      aria-pressed={saved.includes(f.key)}
                    >
                      <Heart size={17} fill={saved.includes(f.key) ? 'currentColor' : 'none'} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
            {!choices.length ? (
              <div className="no-pick">
                <Utensils />
                <h3>Chưa có món phù hợp</h3>
                <p>Thử đổi lựa chọn hoặc mở rộng bán kính. App vẫn giữ khẩu vị của bạn.</p>
                <button className="primary roll" onClick={() => setChoices(null)}>
                  Chọn lại
                </button>
                <button className="wallet-link" onClick={() => show('radius')}>
                  Đổi bán kính
                </button>
              </div>
            ) : (
              <>
                {canReroll ? (
                  <button className="primary roll" onClick={roll}>
                    <RefreshCw size={18} />
                    Gợi ý lượt khác
                  </button>
                ) : (
                  <button className="primary roll" onClick={() => setChoices(null)}>
                    Đổi lựa chọn
                  </button>
                )}
                <p>
                  Tổng tiền dự kiến cho {people} người. Ảnh minh họa. Thời gian ước tính theo đường
                  thẳng. Hãy hỏi quán về thực đơn và dị ứng.
                </p>
              </>
            )}
          </>
        )}
      </div>
    </Modal>
  )
}
