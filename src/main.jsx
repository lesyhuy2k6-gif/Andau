import { hasServer, mediaUrl } from './hosting.js'
import Menu from './Menu'
import { Library, TastePanel } from './Journal'
import { recentKeys } from './notebook.js'
import { byKey, rankTaste } from './taste.js'
import { Pair } from './Pair'
import Meet, { Tools } from './Meet'
import { reasons } from './requests.js'
import { inquiries } from './data.js'
import { Quick, Venue, VenueDetail, Discover, Passport, Picker, basePick } from './Discovery'
import { matchesQuick } from './facts.js'
import { Dices, UserRound, MapPinCheck } from 'lucide-react'
import { foodImage } from './data.js'
import React, { useEffect, useRef, useState, lazy, Suspense } from 'react'
import { createRoot } from 'react-dom/client'
import {
  Compass,
  Coffee,
  Newspaper,
  Sparkles,
  Map as MapIcon,
  Heart,
  ChevronDown,
  MapPin,
  Search,
  Radius,
  SlidersHorizontal,
  ArrowUpDown,
  LayoutGrid,
  Navigation,
  Store,
  X,
  Check,
  LocateFixed,
  MapPinned,
  Landmark,
  Trees,
  ShoppingBag,
  Goal,
  ChevronRight,
  Ban,
  Utensils,
  ZoomIn,
  Info,
  Soup,
} from 'lucide-react'
import '@fontsource/be-vietnam-pro/400.css'
import '@fontsource/be-vietnam-pro/500.css'
import '@fontsource/be-vietnam-pro/600.css'
import '@fontsource/be-vietnam-pro/700.css'
import '@fontsource/nunito/900.css'
import '@fontsource/nunito/1000.css'
import {
  cities,
  provinces,
  locations,
  categories,
  foods,
  listings,
  normalize,
  km,
  price,
  distance,
  restrictions,
} from './data'
import './style.css'
import './discovery.css'
import { Around, Stories, Contact, QueryField, Highlights, useStories, useNearby } from './Explore'
import { findPlace, interpret, accepts, intentText, links, rankStories } from './assistant'
import { SharedTrip } from './Invite'
import { readTrip } from './invite'
import Along, { AlongTeaser } from './Along'
import Planner, { TripTeaser } from './Planner'
import { CalendarDays } from 'lucide-react'
import Chat from './Chat'
import { pointLocation, useLocation } from './useLocation'
import { FirstVisit, Guide, GuideButton } from './StartGuide'
import stories from './stories.json'

const MapView = lazy(() => import('./MapView'))
const tabs = [
  ['Khám phá', Compass],
  ['Bản đồ', MapIcon],
  ['Bài viết', Newspaper],
  ['Lịch trình', CalendarDays],
  ['Đã lưu', Heart],
]
const sorts = ['Đề xuất', 'Gần nhất', 'Giá thấp đến cao', 'Giá cao đến thấp']
const radii = [0.5, 1, 2, 3, 5, 10, 20]
const toggle = (arr, x) => (arr.includes(x) ? arr.filter((i) => i !== x) : [...arr, x])
const formatRadius = (x) => (x === 0.5 ? '500 m' : x + ' km')
const limits = { avoid: [], hidden: [], veg: false, issues: {} }
const countPrefs = (p) =>
  p.avoid.length +
  p.hidden.length +
  Number(p.veg) +
  Number(!!p.checked) +
  Object.keys(p.issues || {}).length
const formDefault = { max: 0, term: '' }
import { directions, searchNearby } from './maps.js'
function useLocal(key, initial) {
  const [value, set] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(key)) ?? initial
    } catch {
      return initial
    }
  })
  const [failed, mark] = useState(false)
  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(value))
      mark(false)
    } catch {
      mark(true)
    }
  }, [key, value])
  return [value, set, failed]
}
function Modal({ title, close, children, cls = '', inactive = false }) {
  const ref = useRef()
  useEffect(() => {
    if (inactive) return
    const node = ref.current
    const pane = node.querySelector('.meetBody, .tasteBody')
    const scrollTop = pane?.scrollTop
    node.showModal()
    if (pane) pane.scrollTop = scrollTop
    document.body.style.overflow = 'hidden'
    return () => {
      node.close()
      document.body.style.overflow = ''
    }
  }, [inactive])
  return (
    <dialog
      ref={ref}
      className={cls}
      aria-label={title}
      onCancel={close}
      onClick={(e) => {
        if (e.target === e.currentTarget) close()
      }}
    >
      <div className="dialog-content">
        <div className="dialog-head">
          <h2>{title}</h2>
          <button className="round" aria-label="Đóng" onClick={close}>
            <X />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  )
}
function Row({ Icon, children, active, click }) {
  return (
    <button className={'row ' + (active ? 'current' : '')} onClick={click}>
      {Icon && <Icon />}
      <span>{children}</span>
      {active ? <Check size={18} /> : <ChevronRight size={16} />}
    </button>
  )
}
function Select({ title, options, value, choose, close }) {
  const [term, setTerm] = useState('')
  return (
    <Modal title={title} close={close} cls="small">
      {options === cities && (
        <div className="input">
          <Search size={17} />
          <input
            placeholder="Tìm khu vực hoặc tỉnh thành…"
            aria-label="Tìm thành phố"
            value={term}
            onChange={(e) => setTerm(e.target.value)}
          />
        </div>
      )}
      {options === cities && <p>36 khu vực du lịch · 34 tỉnh, thành</p>}
      <div className="choices">
        {options.map((label, i) =>
          !normalize(
            label +
              (options === cities ? ' ' + provinces[i] : '') +
              (i === 4 ? ' Sai Gon TPHCM' : ''),
          ).includes(normalize(term)) ? null : (
            <Row key={label} active={i === value} click={() => choose(i)}>
              {label}
              {options === cities && (
                <small>
                  {provinces[i] === label
                    ? locations[i][0].name
                    : provinces[i] + ' · ' + locations[i][0].name}
                </small>
              )}
            </Row>
          ),
        )}
      </div>
    </Modal>
  )
}
function Location({ place, choose, close, title = 'Chọn địa điểm', saved, other }) {
  const [query, setQuery] = useState('')
  const [pin, setPin] = useState(null)
  const { loading, error, locate } = useLocation(choose)
  const matches = (query ? locations.flat() : locations[place.city]).filter((p) =>
    normalize([p.name, p.type, p.address, cities[p.city], provinces[p.city]].join(' ')).includes(
      normalize(query),
    ),
  )
  const addresses = saved ? listings.flat() : []
  const liked = saved
    ?.map((key) => addresses.find((f) => f.key === key))
    .filter(
      (f) =>
        f &&
        f.key !== other?.key &&
        (!query
          ? f.city === place.city
          : normalize(f.shop + ' ' + cities[f.city]).includes(normalize(query))),
    )
  const icons = {
    museum: Landmark,
    park: Trees,
    stadium: Goal,
    market: ShoppingBag,
  }
  return (
    <Modal title={pin ? 'Ghim vị trí' : title} close={close} cls="location">
      {pin ? (
        <>
          <p>Chạm vào bản đồ hoặc kéo ghim tới điểm bạn muốn ghé.</p>
          <Suspense fallback="Đang tải bản đồ…">
            <MapView place={place} onPick={setPin} />
          </Suspense>
          <div className="actions">
            <button onClick={() => setPin(null)}>Quay lại</button>
            <button className="primary" onClick={() => choose(pointLocation(pin))}>
              Chọn điểm này
            </button>
          </div>
        </>
      ) : (
        <>
          <label className="input">
            <Search />
            <input
              autoFocus
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Tìm bảo tàng, sân vận động, chợ…"
            />
          </label>
          <div className="locate-actions">
            <button disabled={loading} onClick={locate}>
              <LocateFixed />
              {loading ? 'Đang định vị…' : 'Vị trí của tôi'}
            </button>
            <button disabled={loading} onClick={() => setPin(place.point)}>
              <MapPinned />
              Ghim trên bản đồ
            </button>
          </div>
          {error && (
            <p className="warning" role="alert">
              {error}
            </p>
          )}
          {!!liked?.length && (
            <>
              <h3>Quán đã lưu</h3>
              {liked.map((f) => (
                <Row key={f.key} Icon={Heart} active={place.key === f.key} click={() => choose(f)}>
                  {f.shop}
                  <small>{f.address || cities[f.city]}</small>
                </Row>
              ))}
            </>
          )}
          <h3>{query ? 'Kết quả tìm kiếm' : 'Điểm đến ở ' + cities[place.city]}</h3>
          {!matches.length && !liked?.length && (
            <p>Chưa có điểm này trong danh sách. Bạn có thể ghim trực tiếp trên bản đồ.</p>
          )}
          {matches.map((p) => (
            <Row
              key={p.city + '-' + p.name}
              Icon={icons[p.type] || MapPin}
              active={place.name === p.name}
              click={() => choose(p)}
            >
              {p.name}
              <small>{p.address || cities[p.city]}</small>
            </Row>
          ))}
        </>
      )}
    </Modal>
  )
}
function checkButton(text, active, action) {
  return (
    <button
      key={text}
      aria-pressed={active}
      className={'option ' + (active ? 'picked' : '')}
      onClick={action}
    >
      {active && <Check size={15} />}
      {text}
    </button>
  )
}
function Preferences({ prefs, save, close, city }) {
  const [p, set] = useState(prefs)
  return (
    <Modal title="Khẩu vị của bạn" close={close}>
      <div className="scrollable">
        {checkButton('Ăn chay', p.veg, () => set({ ...p, veg: !p.veg }))}
        <h3>Độ tin cậy của vị trí</h3>
        {checkButton('Chỉ quán khớp hai nguồn', p.checked, () =>
          set({ ...p, checked: !p.checked }),
        )}
        <p className="note">
          Tên tương đồng và vị trí lệch dưới 80 m giữa OpenStreetMap và Overture Maps. Một số khu
          vực có thể chưa có quán khớp.
        </p>
        {!!Object.keys(p.issues || {}).length && (
          <section className="issue-list">
            <h3>Quán đã ẩn trên thiết bị</h3>
            {Object.entries(p.issues).map(([key, reason]) => (
              <button
                key={key}
                onClick={() => {
                  const issues = { ...p.issues }
                  delete issues[key]
                  set({ ...p, issues })
                }}
              >
                <span>
                  {[...listings.flat(), ...inquiries].find((f) => f.key === key)?.shop || key}
                  <small>{reason}</small>
                </span>
                <b>Hiện lại</b>
              </button>
            ))}
          </section>
        )}
        <h3>Nguyên liệu cần tránh</h3>
        <div className="options">
          {restrictions.map((t) =>
            checkButton(t, p.avoid.includes(t), () => set({ ...p, avoid: toggle(p.avoid, t) })),
          )}
        </div>
        <p className="note">
          Bộ lọc dựa trên thành phần thường gặp. Hải sản bao gồm cả cá và nước mắm. Nếu dị ứng, hãy
          xác nhận với quán trước khi ăn.
        </p>
        <h3>Món không muốn ăn</h3>
        <div className="options">
          {foods.map((f) =>
            checkButton(
              listings[city].find((s) => s.id === f.id)?.name || f.name,
              p.hidden.includes(f.id),
              () => set({ ...p, hidden: toggle(p.hidden, f.id) }),
            ),
          )}
        </div>
      </div>
      <div className="actions">
        <button onClick={() => set({ ...limits, issues: p.issues })}>Đặt lại</button>
        <button className="primary" onClick={() => save(p)}>
          Áp dụng{countPrefs(p) > 0 ? ' (' + countPrefs(p) + ')' : ''}
        </button>
      </div>
    </Modal>
  )
}
function Filters({ filters, save, close }) {
  const [v, set] = useState(filters)
  return (
    <Modal title="Bộ lọc" close={close}>
      <form
        onSubmit={(e) => {
          e.preventDefault()
          save(v)
        }}
      >
        <label className="input">
          <Search />
          <input
            autoFocus
            value={v.term}
            onChange={(e) => set({ ...v, term: e.target.value })}
            placeholder="Tìm tên món hoặc quán ăn"
          />
        </label>
        <h3>Giá tối đa mỗi phần</h3>
        <div className="options">
          {[0, 25, 40, 60, 100, 200].map((n) => (
            <button
              type="button"
              key={n}
              className={'option ' + (v.max === n ? 'picked' : '')}
              onClick={() => set({ ...v, max: n })}
            >
              {n === 0 ? 'Tất cả' : n + '.000đ'}
            </button>
          ))}
        </div>
        <p className="note">Lọc theo mức giá khởi điểm tham khảo.</p>
        <div className="actions">
          <button type="button" onClick={() => set(formDefault)}>
            Đặt lại
          </button>
          <button className="primary">Áp dụng</button>
        </div>
      </form>
    </Modal>
  )
}
function Field({ Icon, label, value, click }) {
  return (
    <button className="field" onClick={click}>
      <Icon className="accent" />
      <span>
        <small>{label}</small>
        <b>{value}</b>
      </span>
      <ChevronDown size={16} />
    </button>
  )
}
function HeartButton({ active, click, name }) {
  return (
    <button
      aria-pressed={active}
      aria-label={(active ? 'Bỏ lưu ' : 'Lưu ') + name}
      className={'heart round ' + (active ? 'liked' : '')}
      onClick={click}
    >
      <Heart size={20} fill={active ? 'currentColor' : 'none'} />
    </button>
  )
}
function App({ initialTab = 0, initialPlace = locations[0][0] }) {
  const [tab, setTab] = useState(initialTab)
  const [place, setPlace] = useState(initialPlace)
  const [radius, setRadius] = useState(3)
  const [activeChat, setActiveChat] = useState(false)
  const [seenGuide, markGuide] = useLocal('andau.guideSeen', false)
  function openChat() {
    close()
    markGuide(true)
    setActiveChat(true)
  }
  function guideAction(action) {
    markGuide(true)
    if (action === 'chat') openChat()
    else show(action)
  }
  const [prefs, setPrefs] = useLocal('andau.prefs', limits)
  const [saved, setSaved, saveError] = useLocal('andau.hearts', [])
  const [visits, record, visitError] = useLocal('andau.visits', [])
  const [stamps, setStamps, stampError] = useLocal('andau.stamps', [])
  const [notes, setNotes, noteError] = useLocal('andau.notes', {})
  const [recent, setRecent, historyError] = useLocal('andau.views', [])
  const [remember, setRemember] = useLocal('andau.rememberViews', true)
  const storageError = noteError || saveError || visitError || stampError || historyError
  function restore(data) {
    setNotes(data.notes)
    setSaved(data.saved)
    record(data.visits)
    setStamps(data.stamps)
  }
  const [quick, quickly] = useState([])
  const [catalog, all] = useState(false)
  const [answers, setAnswers] = useState(basePick)
  const [choices, setChoices] = useState(null)
  const [places, allowPlaces] = useState(false)
  const [now, tick] = useState(Date.now())
  const [mobile, smallScreen] = useState(window.innerWidth <= 760)
  useEffect(() => {
    const resize = () => smallScreen(window.innerWidth <= 760)
    window.addEventListener('resize', resize)
    const t = setInterval(() => tick(Date.now()), 30000)
    if (hasServer())
      fetch('/api/places')
        .then((r) => (r.ok ? r.json() : {}))
        .then((d) => allowPlaces(!!d.enabled))
        .catch(() => {})
    return () => {
      window.removeEventListener('resize', resize)
      clearInterval(t)
    }
  }, [])
  function visit(f) {
    const next = visits.includes(f.key) ? visits.filter((k) => k !== f.key) : [f.key, ...visits]
    record(next)
  }
  function surprise() {
    setChoices(null)
    show('pick')
  }
  const [cat, setCat] = useState(0)
  const [extras, amenities] = useState([])
  const cafes = cat === 8
  const [sort, setSort] = useState(0)
  const [filters, setFilters] = useState(formDefault)
  const [query, setQuery] = useState('')
  const [records, setRecords] = useLocal('andau.sources', [])
  const [requestId, trigger] = useState(0)
  const [modal, show] = useState(null)
  useEffect(() => {
    // Direct entry from a shared link. Only open a screen, never send a message or request GPS.
    function shortcut() {
      if (location.hash === '#hoi-ai') openChat()
      else if (location.hash === '#huong-dan') {
        setActiveChat(false)
        show('guide')
      } else return
      try {
        history.replaceState(null, '', location.pathname + location.search)
      } catch {}
    }
    shortcut()
    window.addEventListener('hashchange', shortcut)
    return () => window.removeEventListener('hashchange', shortcut)
  }, [])
  useEffect(() => {
    if (remember && modal?.key) setRecent((list) => recentKeys(list, modal.key))
  }, [modal?.key, remember])
  const [toast, notify] = useState('')
  const timer = useRef()
  const results = useRef()
  const city = place.city
  const isSaved = tab === 4
  const planning = tab === 3
  const onRoad = tab === 5
  const [plans, storePlans] = useLocal('andau.trips', [])
  const prefsCount = countPrefs(prefs)
  const filterCount = Number(!!filters.max) + Number(!!filters.term)
  function message(s) {
    notify(s)
    clearTimeout(timer.current)
    timer.current = setTimeout(() => notify(''), 2900)
  }
  function close() {
    show(null)
  }
  const [libraryStart, setLibraryStart] = useState(0)
  function nav(n, section = 0) {
    if (n === 4) setLibraryStart(section)
    close()
    if (n === 0 && tab === 0) reset()
    if (n === 1 || n === 2) setFilters({ ...filters, term: query.trim() })
    setTab(n)
    window.scrollTo(0, 0)
  }
  function reset() {
    quickly([])
    all(false)
    setCat(0)
    setFilters(formDefault)
    setQuery('')
    setSort(0)
  }
  function changePlace(p) {
    close()
    setPlace(p)
    if (p.city !== city) reset()
    setSort(1)
    if (isSaved) setTab(0)
  }
  function chooseCity(c) {
    if (c !== city || outside) {
      changePlace(locations[c][0])
      setSort(0)
      setRadius(3)
    }
    close()
  }
  function like(f) {
    setSaved(toggle(saved, f.key))
    message(saved.includes(f.key) ? 'Đã bỏ lưu ' + f.name : 'Đã lưu ' + f.name)
  }
  function report(f, reason) {
    setPrefs((current) => ({ ...current, issues: { ...current.issues, [f.key]: reasons[reason] } }))
    setChoices(null)
    close()
    message('Đã ẩn ' + f.shop + '. Bạn có thể hiện lại trong Khẩu vị.')
  }
  function hide(f) {
    if (!prefs.hidden.includes(f.id)) setPrefs({ ...prefs, hidden: [...prefs.hidden, f.id] })
    close()
    message('Đã ẩn món trong Khẩu vị của bạn')
  }
  const around = listings[city]
    .map((f) => ({ ...f, d: distance(place.point, f.point) }))
    .sort((a, b) => a.d - b.d)
  const plan = interpret(filters.term)
  const topic =
    plan.key || (plan.veg ? 'ăn chay' : plan.phone ? 'quán' : intentText[plan.intent]) || ''
  const externalArea =
    ['gps', 'pin', 'wiki'].includes(place.type) &&
    around[0].d > 20 &&
    !locations[city].some((p) => distance(place.point, p.point) < 20)
  const feeds = useStories(city, topic, !externalArea && (tab === 1 || tab === 2 || tab === 0))
  const nearby = useNearby(place, radius, tab === 1)
  const sourceView = externalArea ? (
    <p className="emptyNote">
      Khu vực này chưa có danh sách quán. Bạn có thể xem các điểm tham quan trên bản đồ hoặc{' '}
      <a href={searchNearby(plan.key || 'quán ăn', place)} target="_blank" rel="noreferrer">
        tìm quán trên Google Maps
      </a>
      .
    </p>
  ) : (
    <Stories
      place={place}
      term={filters.term}
      plan={plan}
      state={feeds}
      records={records}
      setRecords={setRecords}
      alert={message}
      standalone={tab === 2}
    />
  )
  const inRange = around.filter((f) => f.d <= radius)
  const eligible = inRange.filter(
    (f) =>
      matchesQuick(f, quick, now) &&
      (!prefs.checked || f.corroborated) &&
      (!prefs.veg || f.veg) &&
      !prefs.issues?.[f.key] &&
      !prefs.hidden.includes(f.id) &&
      !f.ingredients.some((t) => prefs.avoid.includes(t)) &&
      (!filters.max || f.min <= filters.max) &&
      accepts(f, plan) &&
      (!cat ||
        (cafes
          ? f.id === 11 && extras.every((a) => f.features?.includes(a))
          : cat === 1
            ? f.special
            : f.cats.includes(cat))),
  )
  const chosen = [...new Map(eligible.toReversed().map((f) => [f.id, f])).values()]
  const order = listings[city].map((f) => f.id)
  const compare = [
    (a, b) => order.indexOf(a.id) - order.indexOf(b.id),
    (a, b) => a.d - b.d,
    (a, b) => a.min - b.min,
    (a, b) => b.min - a.min,
  ][sort]
  chosen.sort(compare)
  eligible.sort(compare)
  const items = cafes || quick.length || catalog ? eligible : chosen
  const outside = externalArea
  const home =
    tab === 0 &&
    !catalog &&
    !quick.length &&
    !cat &&
    !filterCount &&
    !outside &&
    eligible.length > 0
  const firstVisit = home && !seenGuide
  function setQuick(i) {
    if (i === 2 && !quick.includes(i) && place.type !== 'gps') {
      show('near')
      return
    }
    quickly(toggle(quick, i))
    setSort(1)
  }
  function reveal() {
    all(true)
    requestAnimationFrame(() => results.current?.scrollIntoView({ block: 'start' }))
  }
  const navItems = mobile
    ? [
        [0, 'Khám phá', Compass],
        [1, 'Bản đồ', MapIcon],
        ['pick', 'Chọn giúp', Dices],
        [4, 'Đã lưu', Heart],
        ['account', 'Cá nhân', UserRound],
      ]
    : tabs.map(([n, I], i) => [i, n, I])

  function search(next) {
    const target = next || findPlace(query, city)
    let term = query.trim()
    if (target) {
      setPlace(target)
      if (!next) {
        const compact = normalize(term),
          key = normalize(target.name).replace(/ (ha tinh|da nang|hue)$/, '')
        const start = compact.indexOf(key)
        if (start < 0 && target.city !== city)
          term = compact
            .replace(normalize(cities[target.city]), '')
            .replace(/\b(sai gon|tp hcm|tphcm|ho chi minh)\b/g, '')
            .replace(/\b(o|tai|gan|quanh)\s*$/, '')
            .trim()
        if (start >= 0)
          term = term
            .slice(0, start)
            .replace(/(gần|gan|quanh|ở|tại|tới|đến|từ)\s*$/i, '')
            .trim()
      }
    }
    const wanted = interpret(term)
    setQuery(term)
    setFilters({ ...filters, term })
    if (term !== filters.term) setCat(0)
    setSort(wanted.cheap ? 2 : 1)
    setTab(tab === 2 && !next ? 2 : 1)
    if (tab === 1 || tab === 2) feeds.refresh()
    requestAnimationFrame(() =>
      results.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }),
    )
  }
  const cityName = outside ? 'quanh đây' : cities[city]
  return (
    <>
      <header>
        <div className="wrap bar">
          <button className="brand" onClick={() => nav(0)}>
            <img src={mediaUrl('/bowl.svg')} alt="" />
            ĂnĐâu
          </button>
          <nav>
            {navItems.map(([i, name, Icon]) => (
              <button
                key={name}
                className={i === 'pick' ? 'nav-dice' : tab === i || (!i && onRoad) ? 'active' : ''}
                onClick={() =>
                  i === 'pick' ? surprise() : i === 'account' ? show('account') : nav(i)
                }
              >
                <Icon size={20} />
                {name}
              </button>
            ))}
          </nav>
          <div className="right">
            <button className="city" onClick={() => show('city')}>
              <MapPin size={20} />
              {outside ? 'Đổi khu vực' : cityName}
              <ChevronDown size={16} />
            </button>
            <button
              className="avatar"
              aria-label="Hộ chiếu ẩm thực"
              onClick={() => show('account')}
            >
              <img src={mediaUrl('/avatar.svg')} alt="" />
            </button>
          </div>
        </div>
      </header>
      {!isSaved && !planning && !onRoad && (
        <section className="hero">
          <div className="wrap intro">
            <button className="position-chip" onClick={() => show('location')}>
              <MapPinCheck size={16} />
              {place.type === 'gps'
                ? outside
                  ? 'Vị trí hiện tại'
                  : 'Vị trí hiện tại · ' + cityName
                : 'Đang khám phá · ' + cityName}
              <ChevronDown size={15} />
            </button>
            <h1>
              Bạn muốn ăn gì,{' '}
              <span>
                đi đâu?
                <svg className="rays" viewBox="0 0 42 45" aria-hidden="true">
                  <path
                    d="M6 18Q8 12 11 4M17 26Q26 18 32 15M21 37Q28 36 38 36"
                    stroke="currentColor"
                    fill="none"
                    strokeWidth="5.5"
                    strokeLinecap="round"
                  />
                </svg>
              </span>
            </h1>

            {!firstVisit && <GuideButton show={show} />}
            <div className="searchbar">
              <QueryField value={query} set={setQuery} city={city} submit={() => search()} />
              <Field
                Icon={MapPin}
                label="Đi đâu?"
                value={place.name}
                click={() => show('location')}
              />
              <Field
                Icon={Radius}
                label="Bán kính"
                value={formatRadius(radius)}
                click={() => show('radius')}
              />
              <div className="find-tools">
                <button className="find" aria-label="Tìm kiếm" onClick={() => search()}>
                  <Search size={20} />
                  <span>Tìm kiếm</span>
                </button>
                <button className="primary dice" onClick={surprise}>
                  <Dices size={22} /> Chọn giúp tôi
                </button>
              </div>
            </div>
          </div>
        </section>
      )}
      <main className="wrap" ref={results}>
        {home &&
          (seenGuide ? (
            <Tools show={show} />
          ) : (
            <FirstVisit show={show} start={openChat} dismiss={() => markGuide(true)} />
          ))}
        <Planner
          active={planning}
          {...{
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
            like,
          }}
        />
        <Along
          key={city + place.point.join(',')}
          active={onRoad}
          externalModal={modal}
          {...{ place, prefs, saved, like, show, nav, Location, MapView }}
        />
        {(tab === 0 || tab === 1) && (
          <Quick {...{ quick, setQuick, show, prefsCount, nav }} clear={() => quickly([])} />
        )}
        {isSaved && (
          <Library
            initial={libraryStart}
            key={libraryStart}
            {...{
              storageError,
              place,
              prefs,
              show,
              like,
              nav,
              Venue,
              recent,
              setRecent,
              remember,
              setRemember,
            }}
            data={{ saved, visits, notes, stamps }}
            apply={restore}
          />
        )}
        {home && (
          <Discover
            {...{ eligible, place, visits, saved, like, show, nav, prefsCount }}
            personal={rankTaste(eligible, { saved, visits, notes, prefs, now }).slice(0, 4)}
            stories={feeds.rows}
            full={reveal}
          />
        )}
        {!isSaved && !planning && !onRoad && !outside && !home && (
          <Highlights place={place} choose={search} stories={feeds.rows} />
        )}
        {quick.length > 0 && tab !== 2 && !planning && !onRoad && !isSaved && (
          <p className="filter-note">
            {quick.includes(0) && 'Chỉ hiện quán có lịch mở cửa phù hợp theo giờ Việt Nam. '}
            {quick.includes(1) && 'Giá cao nhất dưới 50.000đ/phần. '}
            {quick.includes(2) && 'Trong vòng 1 km từ mốc đã chọn. '}
            {quick.includes(3) && 'Món gợi ý cho bữa sáng. '}
            {quick.includes(4) && 'Có lịch hoạt động lúc 22 giờ hôm nay. '}
            {quick.includes(5) && 'Gợi ý cà phê, chỗ ngồi ngoài trời hoặc món ăn chung.'}
          </p>
        )}
        {home && (
          <div className="feed-title catalog-title">
            <h2>Tất cả món ăn</h2>
            <button onClick={() => nav(2)}>
              Bài viết và video
              <ChevronRight size={16} />
            </button>
          </div>
        )}
        {tab === 2 && <>{sourceView}</>}
        {tab !== 2 && !planning && !onRoad && !isSaved && (
          <>
            <div className="filterbar">
              <div className="cats">
                {[0, 8, 1, 2, 3, 4, 5, 6, 7].map((i) => {
                  const [label, icon] = categories[i]
                  return (
                    <button
                      key={label}
                      aria-pressed={cat === i}
                      className={cat === i ? 'selected' : ''}
                      onClick={() => {
                        setCat(i)
                        if (i === 0) all(true)
                        window.scrollTo(0, document.querySelector('main').offsetTop)
                        amenities([])
                        if (i === 8) {
                          setQuery('')
                          setFilters({ ...filters, term: '' })
                          setSort(1)
                        }
                      }}
                    >
                      {i === 8 ? (
                        <Coffee size={18} color={cafes ? 'currentColor' : '#a56435'} />
                      ) : icon ? (
                        <img src={mediaUrl('/icons/' + icon + '.svg')} alt="" />
                      ) : (
                        <LayoutGrid size={18} />
                      )}{' '}
                      {label}
                    </button>
                  )
                })}
              </div>
              <button
                className={'filter ' + (filterCount ? 'applied' : '')}
                onClick={() => show('filter')}
              >
                <SlidersHorizontal size={18} />
                Bộ lọc{filterCount ? ' (' + filterCount + ')' : ''}
              </button>
            </div>
            {(prefsCount > 0 || filterCount > 0) && (
              <div className="applied-list">
                {prefs.checked && (
                  <button onClick={() => setPrefs({ ...prefs, checked: false })}>
                    Khớp hai nguồn <X />
                  </button>
                )}
                {prefs.veg && (
                  <button onClick={() => setPrefs({ ...prefs, veg: false })}>
                    Ăn chay <X />
                  </button>
                )}
                {prefs.avoid.map((t) => (
                  <button
                    key={t}
                    onClick={() => setPrefs({ ...prefs, avoid: toggle(prefs.avoid, t) })}
                  >
                    Tránh {t.toLowerCase()} <X />
                  </button>
                ))}
                {prefs.hidden.map((id) => (
                  <button
                    key={id}
                    onClick={() => setPrefs({ ...prefs, hidden: toggle(prefs.hidden, id) })}
                  >
                    Ẩn {listings[city].find((s) => s.id === id)?.name || foods[id - 1].name}
                    <X />
                  </button>
                ))}
                {filters.term && (
                  <button
                    onClick={() => {
                      setQuery('')
                      setFilters({ ...filters, term: '' })
                    }}
                  >
                    {filters.term}
                    <X />
                  </button>
                )}
                {!!filters.max && (
                  <button onClick={() => setFilters({ ...filters, max: 0 })}>
                    Từ {filters.max}.000đ trở xuống
                    <X />
                  </button>
                )}
              </div>
            )}
            {!home && (
              <div className="sectionhead">
                <h2>
                  {cafes ? 'Cà phê chill' : tab === 1 ? 'Quanh ' + place.name : 'Món ngon gợi ý'}
                </h2>
                <button className="sort" onClick={() => show('sort')}>
                  <ArrowUpDown size={17} />
                  <span>Sắp xếp theo</span>
                  <b>{sorts[sort]}</b>
                  <ChevronDown size={15} />
                </button>
              </div>
            )}
            {cafes && (
              <div className="coffee-filters">
                <span>
                  {eligible.length} quán · {formatRadius(radius)}
                </span>
                {['Wi-Fi', 'Ngoài trời', 'Có máy lạnh'].map((v) => (
                  <button
                    key={v}
                    aria-pressed={extras.includes(v)}
                    onClick={() => amenities(toggle(extras, v))}
                  >
                    {extras.includes(v) && <Check size={14} />}
                    {v}
                  </button>
                ))}
                <button onClick={() => nav(tab === 1 ? 0 : 1)}>
                  {tab === 1 ? <LayoutGrid size={15} /> : <MapIcon size={15} />}
                  {tab === 1 ? 'Danh sách' : 'Bản đồ'}
                </button>
              </div>
            )}
            {tab === 1 && (
              <p className="insight">
                <Sparkles size={16} />
                {[
                  plan.key ? 'Theo từ khóa' : intentText[plan.intent],
                  plan.veg ? 'Ăn chay' : '',
                  plan.max ? 'Giá từ ' + plan.max + '.000đ trở xuống' : '',
                  ...plan.avoid.map((t) => 'Tránh ' + t.toLowerCase()),
                  plan.phone ? 'Có số điện thoại' : '',
                  eligible.length + ' quán trong vòng ' + formatRadius(radius),
                ]
                  .filter(Boolean)
                  .join(' · ')}
              </p>
            )}
            {home ? null : tab === 1 ? (
              <Around
                place={place}
                near={nearby}
                items={eligible}
                radius={radius}
                open={show}
                choose={search}
                MapView={MapView}
                plan={plan}
                sourceView={sourceView}
                showLocation={() => show('location')}
                showRadius={() => show('radius')}
              />
            ) : items.length === 0 ? (
              <div className="empty">
                <Soup className="accent" size={43} />
                <h3>
                  {outside ? 'Vị trí này nằm ngoài vùng dữ liệu' : 'Chưa tìm thấy món phù hợp'}
                </h3>
                <p>
                  {outside
                    ? 'Có dữ liệu cho ' +
                      cities.length +
                      ' khu vực. Bạn có thể đổi thành phố hoặc tìm trên Google Maps.'
                    : 'Thử tăng bán kính, đổi địa điểm hoặc điều chỉnh bộ lọc.'}
                </p>
                <div className="empty-buttons">
                  {outside ? (
                    <a
                      className="primary"
                      target="_blank"
                      rel="noreferrer"
                      href={searchNearby('quán ăn', place)}
                    >
                      Tìm quán trên Google Maps
                    </a>
                  ) : (
                    radius < 20 && (
                      <button
                        className="primary"
                        onClick={() => setRadius(radii.find((r) => r > radius))}
                      >
                        <ZoomIn size={18} />
                        Tăng bán kính
                      </button>
                    )
                  )}
                  <button className="option" onClick={() => show('location')}>
                    Đổi địa điểm
                  </button>
                  {(cat !== 0 || filterCount > 0 || quick.length > 0) && (
                    <button className="option" onClick={reset}>
                      Xóa bộ lọc
                    </button>
                  )}
                  {prefsCount > 0 && (
                    <button className="option" onClick={() => show('preferences')}>
                      Đổi khẩu vị
                    </button>
                  )}
                </div>
              </div>
            ) : cafes ? (
              <div className="coffee-list">
                {items.map((f) => (
                  <div className="coffee-row" key={f.key}>
                    <button className="cafe-info" onClick={() => show(f)}>
                      <span>
                        <Coffee size={21} />
                      </span>
                      <div>
                        <b>{f.shop}</b>
                        {f.corroborated && <small className="source-badge">Khớp hai nguồn</small>}
                        <small>
                          {km(f.d)}
                          {f.address ? ' · ' + f.address : ''}
                        </small>
                        {!!f.features?.length && <em>{f.features.join(' · ')}</em>}
                      </div>
                    </button>
                    <HeartButton
                      active={saved.includes(f.key)}
                      click={() => like(f)}
                      name={f.shop}
                    />
                    <a
                      href={directions(f)}
                      aria-label={'Tìm trên Google Maps · ' + f.shop}
                      target="_blank"
                      rel="noreferrer"
                    >
                      <Navigation size={18} />
                    </a>
                  </div>
                ))}
              </div>
            ) : (
              <div className="grid">
                {items.map((f) => (
                  <Venue key={f.key} {...{ f, saved, visits, show, like }} />
                ))}
              </div>
            )}
            <p className="notice">
              <Info size={16} />
              Khoảng cách đường thẳng từ {place.name}
              {place.address ? ' (vị trí gần đúng)' : ''}. Giá và thực đơn chỉ để tham khảo. Hãy xác
              nhận với quán nếu bạn có dị ứng.
            </p>
          </>
        )}
      </main>
      <footer className="wrap">
        Dữ liệu vị trí ©{' '}
        <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">
          OpenStreetMap
        </a>{' '}
        · Biểu tượng{' '}
        <a href="https://github.com/twitter/twemoji" target="_blank" rel="noreferrer">
          Twemoji
        </a>{' '}
        (
        <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noreferrer">
          CC BY 4.0
        </a>
        ) ·{' '}
        <a href="https://overturemaps.org/attribution/" target="_blank" rel="noreferrer">
          Overture Maps
        </a>{' '}
        · CDLA Permissive 2.0 · Ảnh minh họa
      </footer>
      <Chat
        active={activeChat}
        start={firstVisit ? null : openChat}
        hide={() => setActiveChat(false)}
        {...{
          place,
          radius,
          prefs,
          changePlace,
          setRadius,
          modal,
          show,
          report,
          Location,
          radii,
          formatRadius,
        }}
      />
      {modal === 'guide' && <Guide Modal={Modal} close={close} open={guideAction} />}
      {modal === 'city' && (
        <Select
          title="Chọn điểm đến"
          options={cities}
          value={city}
          choose={chooseCity}
          close={close}
        />
      )}
      {modal === 'location' && <Location place={place} choose={changePlace} close={close} />}
      {modal === 'radius' && (
        <Select
          title="Bán kính tìm kiếm"
          options={(radii.includes(radius) ? radii : [...radii, radius]).map(formatRadius)}
          value={radii.includes(radius) ? radii.indexOf(radius) : radii.length}
          choose={(i) => {
            setRadius(radii[i] || radius)
            close()
          }}
          close={close}
        />
      )}
      {modal === 'preferences' && (
        <Preferences
          city={city}
          prefs={prefs}
          save={(p) => {
            setPrefs(p)
            close()
          }}
          close={close}
        />
      )}
      {modal === 'filter' && (
        <Filters
          filters={filters}
          save={(v) => {
            setFilters(v)
            setQuery(v.term)
            close()
          }}
          close={close}
        />
      )}
      {modal === 'sort' && (
        <Select
          title="Sắp xếp theo"
          options={sorts}
          value={sort}
          choose={(i) => {
            setSort(i)
            close()
          }}
          close={close}
        />
      )}
      {modal === 'menu' && <Menu {...{ Modal, close, prefs }} />}
      {modal === 'account' && (
        <Passport
          {...{ Modal, MapView, visits, stamps, setStamps, close, place, nav, show }}
          open={show}
        />
      )}
      {modal === 'near' && (
        <Location
          place={place}
          close={close}
          title="Chọn mốc gần tôi"
          choose={(p) => {
            changePlace(p)
            quickly(p.city === city ? [...quick, 2] : [2])
            setTab(0)
          }}
        />
      )}
      {(modal === 'meet' || modal?.fromMeet || modal?.viaMeet) && (
        <Meet
          {...{ Modal, show, close, place, prefs, saved, like, MapView, now }}
          active={modal === 'meet'}
        />
      )}
      {(modal === 'taste' || modal?.screen === 'taste' || modal?.fromTaste) && (
        <TastePanel
          key={modal?.seedKey || 'taste'}
          {...{ Modal, show, place, radius, prefs, notes, saved, visits, like, now }}
          viaMeet={modal?.viaMeet}
          close={modal?.viaMeet ? () => show('meet') : close}
          active={!modal?.fromTaste}
          seed={byKey.get(modal?.seedKey)}
        />
      )}
      {modal === 'pair' && (
        <Pair
          {...{ Modal, close, eligible, saved, visits, notes, prefs, like, place, radius, now }}
        />
      )}
      {modal === 'pick' && (
        <Picker
          {...{
            Modal,
            place,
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
          }}
          pool={eligible}
          filtered={!!(cat || quick.length || filterCount)}
          reset={reset}
        />
      )}
      {modal?.key && (
        <VenueDetail
          key={modal.key}
          {...{ Modal, place, visits, visit, places, report }}
          food={modal}
          {...{ notes, setNotes, storageError }}
          similar={(f) =>
            show({ screen: 'taste', seedKey: f.key, viaMeet: !!(modal.fromMeet || modal.viaMeet) })
          }
          liked={saved.includes(modal.key)}
          like={() => like(modal)}
          hide={() => hide(modal)}
          close={
            modal.fromMeet
              ? () => show('meet')
              : modal.fromTaste
                ? () => show({ screen: 'taste', seedKey: modal.seedKey, viaMeet: modal.viaMeet })
                : modal.picked
                  ? () => show('pick')
                  : close
          }
          refresh={() => tick(Date.now())}
        />
      )}
      {toast && (
        <div role="status" className="toast">
          {toast}
        </div>
      )}
    </>
  )
}
function Entry() {
  const [invite, read] = useState(() => readTrip(location.hash))
  const [initial, init] = useState({})
  useEffect(() => {
    const open = () => {
      read(readTrip(location.hash))
      window.scrollTo(0, 0)
    }
    window.addEventListener('hashchange', open)
    return () => window.removeEventListener('hashchange', open)
  }, [])
  function exit(plan = false) {
    init({ initialTab: plan ? 3 : 0, initialPlace: invite.place || locations[invite.city]?.[0] })
    try {
      history.replaceState(null, '', location.pathname + location.search)
    } catch {}
    read(null)
    window.scrollTo(0, 0)
  }
  return invite ? <SharedTrip trip={invite} close={exit} /> : <App {...initial} />
}
createRoot(document.getElementById('root')).render(<Entry />)
