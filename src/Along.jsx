import React, { Suspense, useState } from 'react'
import {
  MapPin,
  Route,
  Search,
  SlidersHorizontal,
  ChevronDown,
  ArrowUpDown,
  Map as MapIcon,
  Heart,
  Navigation,
  Check,
  Wallet,
  Footprints,
  Flag,
  ChevronLeft,
  Info,
} from 'lucide-react'
import { cities, km, locations, foodImage, distance } from './data.js'
import { along } from './along.js'
import { directions, route, searchNearby, isPin } from './maps.js'
import { cost, modes, nameOf } from './travel.js'
import './along.css'

const choices = [
  ['all', 'Tất cả'],
  ['food', 'Đồ ăn'],
  ['coffee', 'Cà phê'],
  ['special', 'Đặc sản'],
  ['saved', 'Đã lưu'],
]
const initial = { mode: 'walking', extra: 1, budget: 0, kind: 'all', term: '', sort: 'extra' }
const ext = { target: '_blank', rel: 'noreferrer' }
function placeName(p) {
  if (isPin(p)) return p.name + ' · ' + p.point.map((x) => x.toFixed(4)).join(', ')
  return nameOf(p)
}
export function AlongTeaser({ open }) {
  return (
    <button className="trip-teaser along-teaser" onClick={open}>
      <span className="calendar-icon">
        <Route size={23} />
      </span>
      <div>
        <b>Ăn dọc đường</b>
        <small>Tìm quán tiện ghé giữa hai điểm</small>
      </div>
      <span className="teaser-art">
        <svg className="coast" viewBox="0 0 520 160" aria-hidden="true">
          <circle cx="324" cy="71" r="48" fill="#ffcb80" />
          <path fill="#ffdbad" d="M4 160Q50 92 122 95T209 89T270 63T354 83T429 63T520 46V160Z" />
          <path d="M128 160Q240 99 280 107Q339 119 390 103T520 90V160Z" fill="#eea665" />
          <path fill="#bbd7b8" d="M0 160Q95 130 188 137T311 127T445 116L520 100V160Z" />
          <path
            d="M120 158Q176 122 292 142T457 116"
            stroke="#fff7dd"
            fill="none"
            strokeWidth="25"
          />
          <path
            d="M120 158Q176 122 292 142T457 116"
            stroke="#d86635"
            strokeWidth="4"
            strokeDasharray="7 10"
            fill="none"
            strokeLinecap="round"
          />
          <path fill="#468b76" d="M431 160L468 85L499 124L520 98V160Z" />
          <path fill="#235c54" d="M446 160L488 68L520 133V160ZM47 160L90 107L127 160Z" />
          <path
            d="M229 136C215 115 192 99 192 73A37 37 0 1 1 266 73C266 99 242 116 229 136"
            fill="#df602c"
          />
          <circle cx="229" cy="73" r="14" fill="#fff9e8" />
          <path
            d="M110 58q11 0 14 7q4-9 14-9M136 39q9 0 12 7q4-8 12-8"
            fill="none"
            stroke="#824626"
            strokeWidth="2.5"
            strokeLinecap="round"
          />
        </svg>
      </span>
    </button>
  )
}
function Option({ icon: Icon, label, value, set, children }) {
  return (
    <label className="road-option">
      <span>
        <Icon size={16} />
        {label}
      </span>
      <select aria-label={label} value={value} onChange={(e) => set(e.target.value)}>
        {children}
      </select>
      <ChevronDown size={16} />
    </label>
  )
}
export default function Along({
  active,
  place,
  prefs,
  saved,
  like,
  show,
  nav,
  Location,
  MapView,
  externalModal,
}) {
  const [from, start] = useState(place)
  const [to, finish] = useState(() =>
    locations[place.city].find((p) => distance(place.point, p.point) > 0.035),
  )
  const [picker, pick] = useState(null)
  const [filter, change] = useState(initial)
  const [selected, select] = useState('')
  const [limit, more] = useState(8)
  if (!active) return null
  const set = (patch) => {
    change({ ...filter, ...patch })
    more(8)
    select('')
  }
  const stops = along(from, to, prefs, filter, saved)
  const best = stops.find((s) => s.key === selected) || stops[0]
  const same = distance(from.point, to.point) < 0.035
  const mode = filter.mode
  const target = () =>
    document.getElementById('along-map')?.scrollIntoView({ block: 'start', behavior: 'smooth' })
  function choose(p) {
    if (p.shop) p = { ...p, name: p.shop }
    if (picker === 'from') start(p)
    else finish(p)
    pick(null)
    select('')
    more(8)
  }
  const detail = () => show({ ...best, fromChat: from })
  const other = picker === 'from' ? to : from
  const filterCount =
    prefs.hidden.length + prefs.avoid.length + Number(prefs.veg) + Number(!!prefs.checked)
  return (
    <section className="along">
      <div className="along-heading">
        <button onClick={() => nav(0)}>
          <ChevronLeft size={16} /> Khám phá
        </button>
        <h1>Ăn dọc đường</h1>
        <p>Chọn nơi xuất phát và điểm đến để tìm quán ít phải đi vòng.</p>
      </div>
      <div className="road-options">
        <div className="road-ends">
          <button onClick={() => pick('from')} className="road-end">
            <span>
              <MapPin />
              Xuất phát
            </span>
            <b>{placeName(from)}</b>
            <ChevronDown />
          </button>
          <button
            aria-label="Đảo chiều hành trình"
            className="reverse"
            onClick={() => {
              start(to)
              finish(from)
              select('')
            }}
          >
            <ArrowUpDown size={18} />
          </button>
          <button onClick={() => pick('to')} className="road-end">
            <span>
              <Flag />
              Điểm đến
            </span>
            <b>{placeName(to)}</b>
            <ChevronDown />
          </button>
        </div>
        <div className="road-filters">
          <Option
            icon={Footprints}
            label="Di chuyển"
            value={mode}
            set={(v) => change({ ...filter, mode: v })}
          >
            {Object.entries(modes).map(([k, [v]]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </Option>
          <Option
            icon={Route}
            label="Vòng thêm"
            value={filter.extra}
            set={(v) => set({ extra: +v })}
          >
            {[0.2, 0.5, 1, 2, 3, 5, 10].map((x) => (
              <option key={x} value={x}>
                ≤ {km(x)}
              </option>
            ))}
          </Option>
          <Option
            icon={Wallet}
            label="Mỗi người"
            value={filter.budget}
            set={(v) => set({ budget: +v })}
          >
            <option value="0">Tùy ý</option>
            {[30, 40, 50, 70, 100, 150, 300].map((v) => (
              <option key={v} value={v}>
                ≤ {cost(v)}
              </option>
            ))}
          </Option>
        </div>
      </div>
      <div className="road-tools">
        <label className="input">
          <Search size={18} />
          <input
            value={filter.term}
            type="search"
            maxLength={80}
            onChange={(e) => set({ term: e.target.value })}
            placeholder="Tìm món, quán…"
            aria-label="Tìm quán dọc đường"
          />
        </label>
        <button className="road-taste" onClick={() => show('preferences')}>
          <SlidersHorizontal size={17} />
          Khẩu vị {filterCount || ''}
        </button>
        <div className="road-kinds">
          {choices.map(([id, name]) => (
            <button key={id} onClick={() => set({ kind: id })} aria-pressed={filter.kind === id}>
              {name}
            </button>
          ))}
        </div>
      </div>
      <div className="road-layout">
        <div>
          <div className="road-results">
            <h2 aria-live="polite">{stops.length} quán gợi ý</h2>
            <label>
              <select
                aria-label="Sắp xếp quán dọc đường"
                value={filter.sort}
                onChange={(e) => set({ sort: e.target.value })}
              >
                <option value="extra">Ít đi vòng</option>
                <option value="price">Giá thấp</option>
                <option value="near">Gần điểm đầu</option>
              </select>
              <ChevronDown size={16} />
            </label>
          </div>
          <p className="road-note">
            <Info size={16} />
            <span>
              {from.city !== to.city
                ? 'Chỉ có dữ liệu ở ' + cities[from.city] + ' và ' + cities[to.city] + '. '
                : ''}
              Ước tính theo đường thẳng. Hãy kiểm tra đường đi và chi nhánh trên Maps.
            </span>
          </p>
          {!best && (
            <div className="road-empty">
              <Route size={29} />
              <h3>{same ? 'Hai điểm quá gần nhau' : 'Chưa có quán phù hợp'}</h3>
              <p>
                {same
                  ? 'Chọn hai địa điểm cách nhau hơn 35 m.'
                  : 'Thử tăng quãng đường đi vòng hoặc thay đổi bộ lọc. Dữ liệu quán tập trung ở khu vực trung tâm.'}
              </p>
              {!same && (
                <button onClick={() => set({ ...initial, mode, extra: 10 })}>
                  Mở rộng đến 10 km, giữ khẩu vị
                </button>
              )}
              <button onClick={() => pick('to')}>Chọn điểm đến khác</button>
              <a {...ext} href={searchNearby('quán ăn', to)}>
                Tìm trên Maps gần điểm đến
              </a>
            </div>
          )}
          {stops.slice(0, limit).map((f) => {
            const chosen = best.key === f.key,
              liked = saved.includes(f.key)
            return (
              <div className={'road-card' + (chosen ? ' chosen' : '')} key={f.key}>
                <button className="road-choice" aria-pressed={chosen} onClick={() => select(f.key)}>
                  <img src={foodImage(f.id, f.name)} alt="" />
                  <div>
                    <h3>{f.shop}</h3>
                    <span>
                      {f.name} · {f.min}–{f.max}k
                    </span>
                    <small>{[f.address, cities[f.city]].filter(Boolean).join(' · ')}</small>
                    {f.corroborated && <small className="source-badge">Khớp hai nguồn</small>}
                  </div>
                </button>
                <button
                  className="road-heart"
                  aria-pressed={liked}
                  aria-label={(liked ? 'Bỏ lưu ' : 'Lưu ') + f.shop}
                  onClick={() => like(f)}
                >
                  <Heart size={20} fill={liked ? 'currentColor' : 'none'} />
                </button>
                <div className="road-actions">
                  <strong>{f.extra < 0.01 ? 'Thêm dưới 10 m' : '+ ' + km(f.extra)}</strong>
                  <button onClick={() => show({ ...f, fromChat: from })}>Chi tiết</button>
                  <button
                    onClick={() => {
                      select(f.key)
                      if (window.innerWidth <= 850) requestAnimationFrame(target)
                    }}
                  >
                    {chosen ? <Check size={16} /> : <MapIcon size={16} />}Xem tuyến
                  </button>
                </div>
              </div>
            )
          })}
          {limit < stops.length && (
            <button className="road-more" onClick={() => more(limit + 8)}>
              Xem thêm quán <ChevronDown size={16} />
            </button>
          )}
        </div>
        <aside className="road-panel" id="along-map">
          <Suspense fallback={<div className="mapbox" />}>
            <MapView
              place={from}
              mode="trip"
              items={[
                ...(best ? [best] : []),
                {
                  ...to,
                  shop: to.name === from.name ? placeName(to) : nameOf(to),
                  key: 'end' + to.point.join(','),
                },
              ]}
              onOpen={(item) => (item.key === best?.key ? detail() : pick('to'))}
            />
          </Suspense>
          <div className="road-recap">
            <div className="road-stats">
              <b>{km(best?.total ?? distance(from.point, to.point))}</b>
              <span>
                ~
                {Math.ceil(((best?.total ?? distance(from.point, to.point)) * 60) / modes[mode][1])}{' '}
                phút di chuyển
              </span>
            </div>
            <div className="road-track">
              <div>
                <i />
                <span>{placeName(from)}</span>
              </div>
              {best && (
                <div>
                  <i>1</i>
                  <span>
                    <button onClick={detail}>{best.shop}</button>
                    <small>{km(best.first)} từ điểm đầu</small>
                  </span>
                  <a {...ext} href={directions(best)}>
                    Kiểm tra quán
                  </a>
                </div>
              )}
              <div>
                <i>{best ? 2 : 1}</i>
                <span>
                  {placeName(to)}
                  {best && <small>{km(best.last)} từ quán</small>}
                </span>
              </div>
            </div>
            {!same && (
              <a
                className="primary road-go"
                {...ext}
                href={route(best ? [from, best, to] : [from, to], mode)}
              >
                <Navigation size={17} />{' '}
                {best ? 'Mở tuyến trên Google Maps' : 'Đi thẳng trên Google Maps'}
              </a>
            )}
            <p>
              Đường nét đứt là sơ đồ giữa các điểm. Ước tính theo tốc độ {modes[mode][1]} km/h, chưa
              tính thời gian dừng.
            </p>
            <button
              className="road-return"
              onClick={() =>
                document.querySelector('.road-results').scrollIntoView({ block: 'start' })
              }
            >
              Quay lại danh sách quán
            </button>
          </div>
        </aside>
      </div>
      {picker && !externalModal && (
        <Location
          place={picker === 'from' ? from : to}
          title={picker === 'from' ? 'Chọn điểm xuất phát' : 'Chọn điểm đến'}
          choose={choose}
          close={() => pick(null)}
          saved={saved}
          other={other}
        />
      )}
    </section>
  )
}
