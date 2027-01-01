import { ShareSheet, TimeSheet } from './Invite'
import { Share2 } from 'lucide-react'
import TripWallet from './Wallet'
import { calendar, downloadFile, newBook, money, tally } from './ledger.js'
import { via, extraLabel } from './along.js'
import { normalize } from './data.js'
import { CalendarPlus, Search } from 'lucide-react'
import { foodImage } from './data.js'
import React, { useState, useMemo, Suspense } from 'react'
import {
  MapPin,
  Navigation,
  Landmark,
  ChevronDown,
  Check,
  Download,
  CalendarDays,
  SlidersHorizontal,
  Utensils,
  Map as MapIcon,
  Bookmark,
  Trash2,
  CheckCircle2,
  Circle,
  Footprints,
  Clock3,
  ExternalLink,
  RefreshCw,
  Plus,
  Wallet,
  ArrowLeftRight,
  Route,
  Users,
  ChevronRight,
} from 'lucide-react'
import { cities, provinces, km } from './data.js'
import {
  planTrip,
  dayRoutes,
  initialSettings,
  modes,
  cost,
  tripText,
  dateLabel,
  specialties,
  nameOf,
} from './travel.js'
import { directions, searchNearby, isPin } from './maps.js'
import './planner.css'

const external = { target: '_blank', rel: 'noreferrer' }
const today = () => new Date(Date.now() + 7 * 3600000).toISOString().slice(0, 10)
const titleOf = (stop) => (stop.id === 11 || stop.id === 15 ? stop.shop : stop.name)
function Scenic() {
  return (
    <svg className="coast" viewBox="0 0 520 160" aria-hidden="true">
      <circle cx="365" cy="76" r="52" fill="#ffb873" />
      <path
        fill="#b1dbcb"
        d="M25 143Q92 98 137 106C181 122 190 47 218 54S244 90 270 85S293 38 317 56L374 105Q446 60 480 67L520 80V160H25"
      />
      <path
        fill="#66ac9f"
        d="M72 160C101 115 151 137 183 105Q204 75 219 94T250 108L276 99Q306 89 338 114T422 85Q480 43 520 54V160"
      />
      <path fill="#338b81" d="M340 148Q393 125 397 78T433 38Q445 10 467 17T490 65L520 44V160H340" />
      <path fill="#92cec8" d="M0 160Q95 131 158 138T303 132T520 123V160" />
      <path
        d="M229 145H295M347 152H410M302 141H360M158 150H200"
        fill="none"
        strokeWidth="3"
        strokeLinecap="round"
        stroke="#eff8ed"
      />
      <g fill="#165e56">
        <path d="M381 137Q422 108 461 116T520 90V160L460 152Z" />
        <path d="M67 155Q106 116 163 118T253 146L149 151Z" />
      </g>
      <g transform="translate(145 43)">
        <path fill="#e2703b" d="M11 78V63H22V49H30V35H40V49H48V63H59V78Z" />
        <path
          d="M0 55Q22 58 35 40Q48 58 70 55L58 65H12ZM10 39Q28 37 35 25Q42 37 60 39L49 46H21ZM21 23Q31 22 35 6Q39 22 49 23L43 30H27Z"
          fill="#245453"
        />
        <path stroke="#ffe6a8" strokeWidth="5" d="M22 68V77M35 68V77M48 68V77" />
      </g>
      <g stroke="#256e68" fill="none" strokeWidth="2.5" strokeLinecap="round">
        <path d="M266 23q9 1 12 8q4-8 13-9M302 16q6 0 9 5q2-5 9-6" />
      </g>
      <g transform="translate(325 87)">
        <path fill="#fff9e9" d="M0 8L-22 41H0Z" />
        <path fill="#ff7e48" d="M4 0L22 41H4Z" />
        <path d="M-28 43H27L17 50H-17Z" fill="#804c31" />
      </g>
    </svg>
  )
}
export function TripTeaser({ open, city }) {
  return (
    <button className="trip-teaser" onClick={open}>
      <span className="calendar-icon">
        <CalendarDays size={22} />
      </span>
      <div>
        <b>Lên lịch trình</b>
        <small>{cities[city]} · Lịch ghé quán và chia chi phí</small>
      </div>
      <span className="teaser-art">
        <Scenic />
      </span>
    </button>
  )
}

function Thumb({ stop }) {
  return stop.id ? (
    <img src={foodImage(stop.id, stop.name)} alt="" />
  ) : (
    <span className="sight-thumb">
      <Landmark size={25} />
    </span>
  )
}
function Availability({ Modal, settings, close, apply }) {
  const [start, from] = useState(settings.window?.start || '08:00')
  const [end, to] = useState(settings.window?.end || '18:00')
  const min = (t) => +t.slice(0, 2) * 60 + Number(t.slice(3))
  const valid = start && end && min(end) - min(start) > 45
  return (
    <Modal title="Thời gian rảnh" close={close}>
      <div className="free-time">
        <p>Xếp lịch mỗi ngày từ lúc xuất phát đến khi kết thúc điểm cuối, theo giờ Việt Nam.</p>
        <div>
          <label>
            Từ
            <input type="time" value={start} onChange={(e) => from(e.target.value)} />
          </label>
          <label>
            Đến
            <input type="time" value={end} onChange={(e) => to(e.target.value)} />
          </label>
        </div>
        <p>
          {valid
            ? 'Mỗi bữa hoặc lần uống cà phê dự kiến 45 phút, tham quan 90 phút. Thời gian đi lại ước tính theo đường thẳng.'
            : 'Cần hơn 45 phút trong cùng ngày để đủ thời gian ăn và di chuyển.'}
        </p>
        <button className="primary roll" disabled={!valid} onClick={() => apply({ start, end })}>
          Xếp lịch trong khung giờ
        </button>
        {settings.window && (
          <button className="wallet-link" onClick={() => apply(null)}>
            Bỏ giới hạn thời gian
          </button>
        )}
      </div>
    </Modal>
  )
}
export default function Planner({
  active,
  place,
  radius,
  prefs,
  saved,
  changePlace,
  setRadius,
  show,
  Modal,
  MapView,
  message,
  plans,
  storePlans,
}) {
  const [settings, configure] = useState({ ...initialSettings, date: today() })
  const [alarm, setAlarm] = useState(false)
  const [term, filter] = useState('')
  const [index, setIndex] = useState(0)
  const [edits, edit] = useState({})
  const [done, complete] = useState([])
  const [overlay, display] = useState('')
  const [current, setCurrent] = useState(null)
  const [focus, setFocus] = useState('')
  const signature = JSON.stringify([place.name, place.point, radius, prefs])
  const [scope, setScope] = useState(signature)
  if (signature !== scope) {
    setScope(signature)
    edit({})
    complete([])
    setIndex(0)
    setCurrent(null)
    display('')
    setFocus('')
  }
  const days = useMemo(
    () => (active ? planTrip(place, radius, prefs, settings, saved, edits) : []),
    [active, signature, settings, saved, edits],
  )
  if (!active) return null
  const day = days[index] || days[0]
  const { city } = place
  const routes = dayRoutes(place, day.rows, settings.mode)
  const row = day.rows.find((r) => r.id === overlay)
  const entry = plans.find((t) => t.id === current)
  const next = row && day.rows.find((r) => r.stop && r.slot > row.slot)?.stop
  const alternatives = row?.alternatives
    .filter((x) => normalize([nameOf(x), x.name, x.address].join(' ')).includes(normalize(term)))
    .map((x) => ({ ...x, via: via(row.prev, x, next) }))
    .sort((x, y) => x.via.extra - y.via.extra)
  const points = day.rows
    .filter((r) => r.stop)
    .map((r) => ({ ...r.stop, shop: nameOf(r.stop), row: r.id }))
  const price = (n) => cost(n * settings.people)
  const sum = (prop) => days.reduce((n, d) => n + d[prop], 0)
  const allCost = price(sum('low')) + ' – ' + price(sum('high'))
  const isPrivate = isPin(place)
  function adjust(k, v) {
    configure({ ...settings, [k]: v, ...(k === 'coffee' ? { times: {} } : {}) })
    if (k !== 'people' && k !== 'date') {
      edit({})
      complete([])
      setIndex(0)
      setFocus('')
    }
  }
  function replace(id, key) {
    // Keep the other planned stops stable when a single stop changes.
    const updated = { ...edits, ...choicesForDays(), [id]: key }
    if (key === undefined) delete updated[id]
    edit(updated)
    display('')
    complete(done.filter((x) => !x.startsWith(id + ':')))
  }
  function choicesForDays() {
    return Object.fromEntries(
      days.flatMap((d) =>
        d.rows.filter((r) => r.stop || r.skipped).map((r) => [r.id, r.stop?.key || null]),
      ),
    )
  }
  function writeEntry(next) {
    try {
      const list = [next, ...plans.filter((t) => t.id !== next.id)]
      localStorage.setItem('andau.trips', JSON.stringify(list))
      storePlans(list)
      setCurrent(next.id)
      return true
    } catch {
      return false
    }
  }
  function savePlan(wallet = false) {
    const id = current || Date.now()
    const ok = writeEntry({
      id,
      settings,
      place,
      radius,
      choices: choicesForDays(),
      done,
      book: entry?.book || (wallet ? newBook(settings.people) : undefined),
    })
    if (!wallet)
      message(
        ok
          ? 'Đã lưu lịch trình trên thiết bị'
          : 'Không lưu được. Bạn có thể tải lịch trình về máy.',
      )
    return ok
  }
  function loadPlan(entry) {
    const { place: p, radius: r, settings: s } = entry
    setScope(JSON.stringify([p.name, p.point, r, prefs]))
    configure(s)
    changePlace(p)
    setRadius(r)
    edit(entry.choices)
    complete(entry.done)
    setIndex(0)
    setCurrent(entry.id)
    display('')
    setFocus('')
    message('Đã mở lịch và áp dụng khẩu vị hiện tại')
  }
  function exportTrip() {
    downloadFile(
      cities[city] + '-' + settings.date + '.txt',
      'text/plain',
      '\ufeff' + tripText(place, settings, days),
    )
  }
  function exportCalendar() {
    downloadFile(
      cities[city] + '-' + settings.date + '.ics',
      'text/calendar',
      calendar(days, alarm),
    )
    display('')
    message('Mở tệp .ics trong ứng dụng lịch để nhập các điểm dừng.')
  }
  function focusStop(item) {
    setFocus(item.row)
    document
      .getElementById('trip-' + item.row)
      ?.scrollIntoView({ block: 'center', behavior: 'smooth' })
  }
  return (
    <div className="trip">
      <section className="trip-top">
        <Scenic />
        <div>
          <button className="trip-city" onClick={() => show('city')}>
            <MapPin size={16} />
            {cities[city]}
            {provinces[city] !== cities[city] ? ' · ' + provinces[city] : ''}
            <ChevronDown size={14} />
          </button>
          <h1>Lịch trình của bạn</h1>
          <button className="trip-origin" onClick={() => show('location')}>
            Từ <b>{place.name}</b>
            <ChevronDown size={15} />
          </button>
        </div>
      </section>
      <div className="trip-options">
        <label>
          <span>
            <CalendarDays />
            Ngày đi
          </span>
          <input
            type="date"
            min="2020-01-01"
            max="2100-12-31"
            value={settings.date}
            onChange={(e) => {
              if (e.target.value && e.target.validity.valid) adjust('date', e.target.value)
            }}
          />
        </label>
        <label>
          <span>
            <Clock3 />
            Thời gian
          </span>
          <select
            value={settings.days + '-' + settings.period}
            onChange={(e) => {
              const [days, period] = e.target.value.split('-')
              adjust('period', period)
              configure({ ...settings, days: +days, period, times: {}, window: null })
            }}
          >
            <option value="1-am">Buổi sáng</option>
            <option value="1-pm">Chiều và tối</option>
            {[1, 2, 3].map((d) => (
              <option key={d} value={d + '-day'}>
                {d} ngày
              </option>
            ))}
          </select>
        </label>
        <label>
          <span>
            <Wallet />
            Ăn uống / người / ngày
          </span>
          <select value={settings.budget} onChange={(e) => adjust('budget', +e.target.value)}>
            {[50, 100, 150, 200, 250, 300, 500, 800].map((n) => (
              <option value={n} key={n}>
                {cost(n)}
              </option>
            ))}
          </select>
        </label>
        <label>
          <span>
            <Users />
            Số người
          </span>
          <select value={settings.people} onChange={(e) => adjust('people', +e.target.value)}>
            {Array.from({ length: 12 }, (_, i) => (
              <option value={i + 1} key={i}>
                {i + 1} người
              </option>
            ))}
          </select>
        </label>
        <label>
          <span>
            <Footprints />
            Di chuyển
          </span>
          <select value={settings.mode} onChange={(e) => adjust('mode', e.target.value)}>
            {Object.entries(modes).map(([k, [v]]) => (
              <option value={k} key={k}>
                {v}
              </option>
            ))}
          </select>
        </label>
      </div>
      <div className="trip-tools">
        <button onClick={() => show('radius')}>
          <MapIcon size={16} />
          {radius < 1 ? km(radius) : radius + ' km'}
          <ChevronDown size={13} />
        </button>
        <button onClick={() => show('preferences')}>
          <SlidersHorizontal size={16} />
          Khẩu vị{' '}
          {prefs.avoid.length + prefs.hidden.length + Number(prefs.veg) + Number(!!prefs.checked) ||
            ''}
        </button>
        {settings.period !== 'am' && (
          <button aria-pressed={settings.coffee} onClick={() => adjust('coffee', !settings.coffee)}>
            {settings.coffee ? <Check size={16} /> : <Plus size={16} />}Cà phê
          </button>
        )}
        <button
          className="availability"
          aria-pressed={!!settings.window}
          onClick={() => display('window')}
        >
          <Clock3 size={16} />
          {settings.window ? settings.window.start + ' – ' + settings.window.end : 'Thời gian rảnh'}
        </button>
        <button className="open-book" onClick={() => display('wallet')}>
          <Wallet size={16} /> Sổ chi tiêu
          {entry?.book?.bills.length ? ' · ' + money(tally(entry.book).total) : ''}
        </button>
        <button onClick={() => display('library')}>
          <Bookmark size={16} />
          Lịch đã lưu ({plans.length})
        </button>
      </div>
      <div className="trip-grid">
        <section className="trip-main">
          <div className="trip-daytabs">
            {days.map((d, i) => (
              <button
                key={i}
                aria-pressed={i === index}
                onClick={() => {
                  setIndex(i)
                  setFocus('')
                }}
              >
                Ngày {i + 1}
                <small>{dateLabel(d.date).slice(0, 5)}</small>
              </button>
            ))}
            <button
              className="trip-mapjump"
              onClick={() =>
                document.getElementById('trip-map').scrollIntoView({ behavior: 'smooth' })
              }
            >
              <MapIcon size={16} />
              Xem tuyến
            </button>
          </div>
          <div className="day-commands">
            <button onClick={() => display(settings.window ? 'window' : 'time')}>
              <Clock3 size={16} /> {settings.window ? 'Đổi khung giờ' : 'Chỉnh giờ'}
            </button>
            <button onClick={() => display('share')} disabled={!sum('number')}>
              <Share2 size={16} /> Chia sẻ lịch
            </button>
          </div>
          {settings.window && (
            <p className="window-hint">
              {day.number
                ? 'Đã tính cả thời gian di chuyển từ ' + place.name + '.'
                : 'Chưa có điểm dừng phù hợp. Hãy tăng thời gian rảnh hoặc đổi điểm xuất phát.'}
            </p>
          )}
          <div className="day-info">
            {day.number} điểm dừng · {km(day.total)} · Khoảng {day.minutes} phút di chuyển
          </div>
          <div className="trip-timeline">
            {day.rows.map((r) => {
              const f = r.stop
              const key = r.id + ':' + f?.key
              const visited = done.includes(key)
              return (
                <div
                  id={'trip-' + r.id}
                  className={
                    'trip-event ' + (focus === r.id ? 'focused ' : '') + (visited ? 'visited' : '')
                  }
                  key={r.id}
                >
                  <div className="trip-time">
                    {r.at}
                    <small>{r.label}</small>
                  </div>
                  <span className={'trip-step ' + r.kind}>
                    {visited ? <Check size={16} /> : r.order || '–'}
                  </span>
                  {f ? (
                    <div className="trip-card">
                      <div className="trip-title">
                        <button
                          onClick={() =>
                            f.shop ? show({ ...f, fromChat: place }) : display('spot' + r.id)
                          }
                        >
                          <Thumb stop={f} />
                          <span>
                            <b>{titleOf(f)}</b>
                            <small>
                              {f.id === 11 || f.id === 15 ? f.name : f.shop || 'Điểm tham quan'}
                            </small>
                            {f.shop && (
                              <strong>
                                {f.min}–{f.max}k / người{f.corroborated ? ' · Khớp hai nguồn' : ''}
                              </strong>
                            )}
                          </span>
                        </button>
                        <button
                          className="trip-tick"
                          aria-label={(visited ? 'Bỏ đánh dấu ' : 'Đánh dấu đã ghé ') + nameOf(f)}
                          aria-pressed={visited}
                          onClick={() =>
                            complete(visited ? done.filter((x) => x !== key) : [...done, key])
                          }
                        >
                          {visited ? <CheckCircle2 size={21} /> : <Circle size={21} />}
                        </button>
                      </div>
                      <div className="leg">
                        {km(r.leg)} từ {r.order === 1 ? 'điểm đầu' : 'điểm trước'} · ~{r.minutes}{' '}
                        phút
                      </div>
                      <div className="trip-buttons">
                        <a {...external} href={directions(f)}>
                          <Navigation /> {f.shop ? 'Mở Maps' : 'Chỉ đường'}
                        </a>
                        <button
                          onClick={() => {
                            filter('')
                            display(r.id)
                          }}
                        >
                          <ArrowLeftRight />
                          Đổi điểm
                        </button>
                        <button onClick={() => replace(r.id, null)}>Bỏ qua</button>
                      </div>
                    </div>
                  ) : (
                    <div className="trip-missing">
                      {r.skipped
                        ? 'Đã bỏ qua'
                        : r.kind === 'sight'
                          ? 'Chưa có điểm khác trong bán kính này.'
                          : 'Chưa có quán phù hợp với ngân sách và khẩu vị.'}
                      {r.skipped ? (
                        <button onClick={() => replace(r.id, undefined)}>Thêm lại</button>
                      ) : (
                        <>
                          <a
                            href={searchNearby(
                              r.kind === 'sight'
                                ? 'điểm tham quan'
                                : r.kind === 'drink'
                                  ? 'quán cà phê'
                                  : 'quán ăn',
                              r.prev,
                            )}
                            {...external}
                          >
                            Tìm quanh đây
                          </a>
                          <button onClick={() => show('radius')}>Đổi bán kính</button>
                        </>
                      )}
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        </section>
        <aside className="trip-side">
          <section className="trip-overview">
            <div id="trip-map">
              <Suspense fallback={<div className="mapbox" />}>
                <MapView
                  place={place}
                  radius={radius}
                  mode="trip"
                  items={points}
                  onOpen={focusStop}
                />
              </Suspense>
            </div>
            <div className="trip-recap">
              <div className="route-links">
                {routes.map((r, i) => (
                  <a key={i} href={r.url} {...external}>
                    <Route size={17} />
                    {routes.length > 1
                      ? 'Chặng ' + (i + 1) + ' · ' + r.start + ' → ' + r.end
                      : 'Mở tuyến trên Google Maps'}
                    <ExternalLink size={13} />
                  </a>
                ))}
              </div>
              <p>
                Đường nối và khoảng cách tính theo đường thẳng. Kiểm tra đường thực tế và tên từng
                chi nhánh trên Maps.
              </p>
              <div className="sumline">
                <div>
                  Ăn uống · {settings.people} người · {settings.days} ngày<b>{allCost}</b>
                </div>
                <Wallet size={23} />
              </div>
              <progress value={sum('high')} max={settings.budget * settings.days} />
              <p>
                Ngân sách {cost(settings.people * settings.days * settings.budget)} cho cả nhóm. Chỉ
                tính các món đã chọn, chưa gồm vé và đi lại.
              </p>
              <div className="plan-actions">
                <button className="primary" onClick={() => savePlan()} disabled={!sum('number')}>
                  <Bookmark size={17} />
                  {current ? 'Cập nhật lịch' : 'Lưu lịch trình'}
                </button>
                <button onClick={exportTrip}>
                  <Download size={17} />
                  Tải về
                </button>
              </div>
              <div className="travel-files">
                <button onClick={() => display('calendar')} disabled={!sum('number')}>
                  <CalendarPlus size={17} /> Xuất lịch .ics
                </button>
                <button onClick={() => display('wallet')}>
                  <Wallet size={17} /> Sổ chi tiêu
                </button>
              </div>
              {isPrivate && <p>Khi lưu, tọa độ điểm bắt đầu sẽ nằm trên thiết bị này.</p>}
              {current && (
                <button className="clone" onClick={() => setCurrent(null)}>
                  Tạo bản sao
                </button>
              )}
            </div>
          </section>
          {!prefs.avoid.length && !prefs.hidden.length && !prefs.veg && !prefs.checked && (
            <section className="local-taste">
              <h3>
                <Utensils size={17} />
                Đặc sản {cities[city]}
              </h3>
              <p>Tìm quán trên Maps quanh {place.name}. Kiểm tra thực đơn trước khi đi.</p>
              {specialties[city].map((t) => (
                <a key={t} href={searchNearby(t, place)} {...external}>
                  {t}
                  <ExternalLink size={14} />
                </a>
              ))}
            </section>
          )}
        </aside>
      </div>
      <p className="trip-disclaimer">
        Giờ ghé là gợi ý. Thời gian đi lại ước tính theo tốc độ {modes[settings.mode][1]} km/h. Hỏi
        quán về giờ mở cửa, giá và dị ứng. Lịch ưu tiên quán đã lưu khi phù hợp.
      </p>
      {overlay === 'window' && (
        <Availability
          {...{ Modal, settings }}
          close={() => display('')}
          apply={(span) => {
            configure({ ...settings, window: span, period: 'day', times: {} })
            edit({})
            complete([])
            setIndex(0)
            setFocus('')
            display('')
          }}
        />
      )}
      {overlay === 'share' && (
        <ShareSheet {...{ Modal, place, days }} mode={settings.mode} close={() => display('')} />
      )}
      {overlay === 'time' && (
        <TimeSheet
          {...{ day, Modal }}
          close={() => display('')}
          apply={(times) => {
            configure({ ...settings, times: { ...settings.times, ...times } })
            display('')
          }}
        />
      )}
      {overlay === 'wallet' && (
        <TripWallet
          {...{ Modal, city, days, index, settings, entry }}
          close={() => display('')}
          privatePlace={isPrivate}
          openBook={() => savePlan(true)}
          updateBook={(book) => writeEntry({ ...entry, book })}
        />
      )}
      {overlay === 'calendar' && (
        <Modal title="Xuất lịch chuyến đi" close={() => display('')}>
          <section className="calendar-sheet">
            <b>
              {cities[city]} · {dateLabel(settings.date)}
            </b>
            <p>
              {sum('number')} điểm dừng trong {days.length} ngày, theo giờ Việt Nam. Mỗi lần ăn uống
              dự kiến 45 phút, tham quan 90 phút.
            </p>
            <label>
              <input type="checkbox" checked={alarm} onChange={(e) => setAlarm(e.target.checked)} />{' '}
              Nhắc trước 15 phút
            </label>
            <p>
              Nhập tệp .ics vào ứng dụng lịch. Mỗi sự kiện có địa chỉ và liên kết Maps. Việc nhắc
              giờ tùy thuộc ứng dụng nhận lịch.
            </p>
            <button className="primary" onClick={exportCalendar}>
              <Download size={18} /> Tải tệp .ics
            </button>
          </section>
        </Modal>
      )}
      {overlay === 'library' && (
        <Modal title="Lịch đã lưu" close={() => display('')}>
          {!plans.length && <p>Nhấn Lưu lịch trình để giữ chuyến đi trên thiết bị này.</p>}
          {plans.map((p) => (
            <div className="plan-entry" key={p.id}>
              <button onClick={() => loadPlan(p)}>
                <b>
                  {cities[p.place.city]} · {dateLabel(p.settings.date)}
                </b>
                <small>
                  {p.place.name} · {p.settings.days} ngày · {p.settings.people} người
                  {p.book?.bills?.length ? ' · Đã chi ' + money(tally(p.book).total) : ''}
                </small>
              </button>
              <button
                aria-label="Xóa lịch"
                onClick={() => {
                  if (
                    window.confirm(
                      p.book?.bills?.length
                        ? 'Xóa lịch này và toàn bộ ' + p.book.bills.length + ' khoản chi đi kèm?'
                        : 'Xóa lịch trình đã lưu này?',
                    )
                  ) {
                    storePlans(plans.filter((t) => t.id !== p.id))
                    if (p.id === current) setCurrent(null)
                  }
                }}
              >
                <Trash2 size={18} />
              </button>
            </div>
          ))}
        </Modal>
      )}
      {row && (
        <Modal title={'Đổi điểm · ' + row.at} close={() => display('')}>
          <p>
            Ưu tiên điểm ít phải đi vòng từ {nameOf(row.prev)}
            {next ? ' đến ' + nameOf(next) : ''}. Khoảng cách tính theo đường thẳng.
          </p>
          <label className="input">
            <Search size={17} />
            <input
              type="search"
              aria-label="Tìm điểm thay thế"
              placeholder="Tìm theo tên, món hoặc đường"
              value={term}
              onChange={(e) => filter(e.target.value)}
            />
          </label>
          {!alternatives.length && term && <p>Không có điểm phù hợp từ khóa này.</p>}
          {!row.alternatives.length && !term && (
            <p>Chưa có lựa chọn khác. Bạn có thể tăng bán kính hoặc ngân sách.</p>
          )}
          {alternatives.map((x) => (
            <button className="swap-option" key={x.key} onClick={() => replace(row.id, x.key)}>
              <Thumb stop={x} />
              <span>
                <b>{nameOf(x)}</b>
                <small>
                  {x.shop ? x.name + ' · ' + x.min + '–' + x.max + 'k · ' : ''}
                  {next
                    ? 'Vòng thêm ' + extraLabel(x.via.extra).toLowerCase()
                    : km(x.via.first) + ' từ điểm trước'}
                </small>
              </span>
              <ChevronRight size={17} />
            </button>
          ))}
        </Modal>
      )}
      {day.rows
        .filter((r) => overlay === 'spot' + r.id && r.stop)
        .map((r) => (
          <Modal key={r.id} title={r.stop.name} close={() => display('')}>
            <p>
              {cities[city]} · {km(r.stop.d)} từ {place.name}
            </p>
            <a {...external} className="primary" href={directions(r.stop)}>
              Chỉ đường
            </a>
            <button
              className="clone"
              onClick={() => {
                changePlace(r.stop)
                display('')
              }}
            >
              Lập lịch từ điểm này
            </button>
          </Modal>
        ))}
    </div>
  )
}
