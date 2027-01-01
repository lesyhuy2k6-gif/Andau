import { foodImage } from './data.js'
import React, { useState, useEffect, useRef, lazy, Suspense } from 'react'
import {
  Sparkles,
  Phone,
  MapPin,
  Navigation,
  ExternalLink,
  Landmark,
  LocateFixed,
  ChevronRight,
  Search,
  RefreshCw,
  CirclePlus,
  Trash2,
  X,
  Compass,
  Store,
  Utensils,
  TrendingUp,
  SlidersHorizontal,
} from 'lucide-react'
import { cities, foods, km, price, normalize, locations, distance } from './data'
import { links, platforms, intentText, rankStories, contact, getHighlights } from './assistant'
import featured from './stories.json'
import './explore.css'

const external = { target: '_blank', rel: 'noreferrer' }
import { directions, searchNearby } from './maps.js'
import { usable, recent, searchWeb } from './recent.js'
export function Contact({ item }) {
  const { phone, fb, source, telSource } = contact(item)
  if (!phone && !fb) return null
  return (
    <div className="contact">
      {phone && (
        <a href={'tel:' + phone}>
          <Phone size={14} />
          {phone}
        </a>
      )}
      {fb && (
        <a {...external} href={searchWeb(item.shop + ' ' + cities[item.city], 'Facebook')}>
          Tìm Facebook
        </a>
      )}
      {telSource === 'Overture Maps' ? (
        <span>Overture Maps</span>
      ) : (
        source && (
          <a {...external} href={source}>
            Nguồn
          </a>
        )
      )}
    </div>
  )
}
export function QueryField({ value, set, submit, city }) {
  const [visible, open] = useState(false)
  const box = useRef()
  const terms = value
    ? foods
        .filter((f) => normalize(f.name).includes(normalize(value)))
        .slice(0, 5)
        .map((f) => f.name)
    : ['Đặc sản dưới 50k', 'Ăn sáng không cay', 'Ăn chay', 'Quán có SĐT', 'Cà phê chill']
  return (
    <div
      ref={box}
      className="food-input field"
      onBlur={(e) => {
        if (!box.current?.contains(e.relatedTarget)) open(false)
      }}
    >
      <Utensils className="accent" />
      <label>
        <small>Ăn gì?</small>
        <input
          maxLength="100"
          autoComplete="off"
          value={value}
          placeholder="Món ăn, tên quán…"
          onFocus={() => open(true)}
          onChange={(e) => {
            set(e.target.value)
            open(true)
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              open(false)
              submit()
            }
            if (e.key === 'Escape') open(false)
          }}
        />
      </label>
      {value && (
        <button
          aria-label="Xóa tìm kiếm"
          onClick={() => {
            set('')
            open(false)
          }}
        >
          <X size={16} />
        </button>
      )}
      {visible && terms.length > 0 && (
        <div className="suggest">
          <small>{value ? 'Món ăn' : 'Thử tìm'}</small>
          {terms.map((t) => (
            <button
              key={t}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => {
                set(t)
                open(false)
              }}
            >
              <Search size={15} />
              {t}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
export function Highlights({ place, choose, stories }) {
  const spots = getHighlights(place.city, stories)
  return (
    <div className="highlights">
      <b>
        <TrendingUp size={18} />
        Điểm nổi bật
      </b>
      <div>
        {spots
          .filter((p) => p.name !== place.name)
          .map((p) => (
            <button
              key={p.name}
              title={
                p.mentions
                  ? p.mentions + ' bài nhắc đến trong 90 ngày qua'
                  : 'Chọn làm tâm tìm kiếm'
              }
              onClick={() => choose(p)}
            >
              <MapPin size={15} />
              {p.name}
              {p.mentions > 0 && <i className="pulse" />}
            </button>
          ))}
      </div>
    </div>
  )
}
export function useStories(city, topic, active) {
  const [state, set] = useState({ rows: [], mode: 'idle' })
  const [retry, again] = useState(0)
  useEffect(() => {
    if (!active) return
    const controller = new AbortController()
    if (!/^https?:$/.test(location.protocol)) {
      set({ mode: 'offline', rows: [] })
      return
    }
    set({ mode: 'loading', rows: [] })
    const timer = setTimeout(() => controller.abort(), 13000)
    let alive = true
    fetch('/api/discover?' + new URLSearchParams({ city, topic }), { signal: controller.signal })
      .then((r) => {
        if (!r.ok) throw Error()
        return r.json()
      })
      .then((data) => {
        if (alive)
          set({
            mode: data.answered ? 'success' : 'offline',
            answered: data.answered,
            direct: data.direct,
            fresh: data.rows.length,
            rows: data.rows,
          })
      })
      .catch(() => {
        if (alive) set({ rows: [], mode: 'offline' })
      })
      .finally(() => clearTimeout(timer))
    return () => {
      alive = false
      clearTimeout(timer)
      controller.abort()
    }
  }, [city, topic, active, retry])
  const urls = new Set(state.rows.map((r) => r.title))
  const rows = [...state.rows, ...featured.filter((s) => !urls.has(s.title))].filter(
    (s) => s.city === city,
  )
  return { ...state, rows: usable(rows, cities), refresh: () => again((n) => n + 1) }
}
export function useNearby(place, radius, active) {
  const [extras, set] = useState([])
  useEffect(() => {
    if (!active || !/^https?:$/.test(location.protocol)) return
    const ctrl = new AbortController()
    set([])
    const [lat, lng] = place.point.map((n) => n.toFixed(2))
    fetch('/api/nearby?' + new URLSearchParams({ lat, lng }), { signal: ctrl.signal })
      .then((r) => r.json())
      .then((data) => {
        if (!ctrl.signal.aborted && Array.isArray(data)) set(data)
      })
      .catch(() => {})
    return () => ctrl.abort()
  }, [place, active])
  const known = locations[place.city]
  const extra = extras
    .filter(
      (p) =>
        !known.some(
          (o) => normalize(o.name) === normalize(p.name) || distance(o.point, p.point) < 0.08,
        ),
    )
    .map((p) => ({ ...p, city: place.city }))
  return [...known, ...extra]
    .map((p) => ({ ...p, d: distance(place.point, p.point) }))
    .filter((p) => p.d <= radius)
    .sort((a, b) => a.d - b.d)
}
export function Around({
  place,
  near,
  items,
  radius,
  open,
  choose,
  MapView,
  sourceView,
  showLocation,
  showRadius,
  plan,
}) {
  const [showSpots, select] = useState(!items.length || plan.intent === 'places')
  useEffect(() => {
    select(!items.length || plan.intent === 'places')
  }, [place.name, items.length, plan.intent])
  const mode = showSpots ? 'spots' : 'food'
  const spots = near.filter((p) => p.name !== place.name)
  return (
    <>
      <div className="map-layout">
        <Suspense fallback={<div>Đang tải bản đồ…</div>}>
          <MapView
            place={place}
            radius={radius}
            items={items}
            spots={spots}
            mode={mode}
            onOpen={open}
            onSpot={choose}
          />
        </Suspense>
        <div className="places">
          <div className="switching">
            <button className={!showSpots ? 'on' : ''} onClick={() => select(false)}>
              Quán ăn ({items.length})
            </button>
            <button className={showSpots ? 'on' : ''} onClick={() => select(true)}>
              Điểm đến ({spots.length})
            </button>
          </div>
          {showSpots
            ? spots.map((p) => (
                <div key={p.name} className="spotRow">
                  <button onClick={() => choose(p)}>
                    <Landmark size={21} />
                    <span>
                      {p.name}
                      <small>{km(p.d)} · Chọn làm tâm</small>
                    </span>
                  </button>
                  {p.wiki && (
                    <a className="wiki" href={p.wiki} {...external}>
                      Wiki
                    </a>
                  )}
                  <a aria-label={'Chỉ đường tới ' + p.name} href={directions(p)} {...external}>
                    <Navigation size={18} />
                  </a>
                </div>
              ))
            : items.map((f, i) => (
                <div key={f.key} className="shopresult">
                  <button className="place" onClick={() => open(f)}>
                    <span>{i + 1}</span>
                    <img src={foodImage(f.id, f.name)} alt="" />
                    <div>
                      <b>{f.name}</b>
                      <small>
                        {f.shop} · {km(f.d)}
                      </small>
                      <strong>{price(f)}</strong>
                    </div>
                    <ChevronRight size={16} />
                  </button>
                  <Contact item={f} />
                </div>
              ))}
          {!(showSpots ? spots.length : items.length) && (
            <div className="notfound">
              <Compass size={28} />
              <h3>
                {showSpots ? 'Chưa có điểm tham quan khác' : 'Chưa có quán phù hợp'} trong vòng này
              </h3>
              <button onClick={showRadius}>Đổi bán kính</button>
              <button onClick={showLocation}>Đổi tâm</button>
            </div>
          )}
        </div>
      </div>
      <div className="mapLegend">
        <span>
          <i /> {place.name} · {radius === 0.5 ? '500 m' : radius + ' km'}
        </span>
        <span>
          <i /> Quán ăn
        </span>
        <span>
          <i /> Điểm đến
        </span>
        <a href={directions(place)} {...external}>
          Chỉ đường tới tâm
        </a>
      </div>
      {!items.length && (
        <p className="emptyNote">
          Chưa có quán phù hợp với tọa độ đã biết. Bạn có thể xem các bài đăng bên dưới hoặc{' '}
          <a href={searchNearby(plan.key || 'quán ăn', place)} {...external}>
            tìm thêm trên Google Maps
          </a>
          .
        </p>
      )}
      {sourceView}
    </>
  )
}
function SourceImport({ city, save }) {
  const [text, setText] = useState('')
  const [link, setLink] = useState('')
  const [date, setDate] = useState('')
  const [error, msg] = useState('')
  function submit(e) {
    e.preventDefault()
    let url
    try {
      url = new URL(link.trim())
      if (url.protocol !== 'https:' || url.username || url.password) throw Error()
    } catch {
      msg('Nhập liên kết https hợp lệ.')
      return
    }
    const host = url.hostname.replace(/^www\./, '')
    const site =
      platforms
        .slice(0, 3)
        .find(
          (p) => host === p.toLowerCase() + '.com' || host.endsWith('.' + p.toLowerCase() + '.com'),
        ) || host
    const title = text.trim().replace(/\s+/g, ' ')
    if (!title) {
      msg('Thêm tên món hoặc tên quán.')
      return
    }
    if (!recent({ date })) {
      msg('Ngày đăng phải thuộc 120 ngày gần đây.')
      return
    }
    if (url.hostname === 'news.google.com') {
      msg('Hãy dán đường dẫn bài gốc thay cho trang trung gian.')
      return
    }
    save({ city, site, title, url: url.href, date, personal: true })
    setDate('')
    setText('')
    setLink('')
    msg('')
  }
  return (
    <form onSubmit={submit} className="sourceImport">
      <input
        placeholder="Tên món hoặc quán trong bài"
        required
        maxLength={100}
        value={text}
        onChange={(e) => setText(e.target.value)}
      />
      <input
        type="url"
        required
        maxLength={1600}
        placeholder="https://…"
        value={link}
        onChange={(e) => setLink(e.target.value)}
      />
      <label>
        Ngày đăng{' '}
        <input type="date" value={date} onChange={(e) => setDate(e.target.value)} required />
      </label>
      <button className="primary">Lưu trên máy</button>
      {error && <p>{error}</p>}
    </form>
  )
}
export function Stories({
  place,
  plan,
  term,
  state,
  records,
  setRecords,
  alert,
  standalone = false,
}) {
  const [site, filter] = useState('')
  const [adding, add] = useState(false)
  const [more, expand] = useState(false)
  const [days, windowDays] = useState(120)
  const [copy, showCopy] = useState('')
  async function copyText(r) {
    const text = cities[city] + ' ' + r.title
    try {
      await navigator.clipboard.writeText(text)
      alert('Đã sao chép từ khóa')
    } catch {
      showCopy(copy === text ? '' : text)
    }
  }
  const city = place.city
  useEffect(() => {
    expand(false)
    filter('')
  }, [term, city])
  const rows = rankStories([...records, ...state.rows], plan, place, city)
  const selected = (
    site === 'Đã lưu'
      ? usable(
          records.filter((r) => r.city === city),
          cities,
        )
      : rows.filter((r) => !site || r.site === site)
  )
    .filter(
      (r) => Math.floor(Date.now() / 86400000) - Math.floor(Date.parse(r.date) / 86400000) < days,
    )
    .map((r) =>
      r.reference ? { ...r, url: searchWeb(cities[city] + ' ' + r.title, r.site, days) } : r,
    )
  const topic =
    (plan.key || intentText[plan.intent] || 'món ngon') +
    ' ' +
    (place.type === 'pin' || place.type === 'gps' ? cities[city] : place.name + ' ' + cities[city])
  const live = state.mode === 'success'
  function save(row) {
    if (records.some((s) => s.city === row.city && s.title === row.title && s.site === row.site))
      return alert('Bài này đã được lưu')
    setRecords([row, ...records].slice(0, 100))
    if (row.personal) filter('Đã lưu')
    add(false)
    alert('Đã lưu bài trên máy')
  }
  return (
    <section className="stories">
      <div className="sectionhead">
        <h2>
          <Sparkles size={23} /> {standalone ? 'Bài viết và video' : 'Bài viết & video'} ·{' '}
          {cities[city]}
        </h2>
        <button className="refresh" onClick={state.refresh} disabled={state.mode === 'loading'}>
          <RefreshCw size={16} />
          Tìm lại
        </button>
      </div>
      <p className="sub" role="status">
        {state.mode === 'loading'
          ? 'Đang tìm bài công khai…'
          : live
            ? 'Đã tra ' +
              state.answered +
              '/4 nguồn qua Google Tin tức. Tìm thấy ' +
              state.fresh +
              ' bài trước khi lọc.'
            : (state.direct
                ? 'Đã tra ' + state.direct + ' nguồn báo. Chưa cập nhật được mạng xã hội. '
                : '') + 'Đang dùng danh sách đã thu thập.'}{' '}
        Bài tham khảo theo khu vực, chưa xác minh khoảng cách, giá hoặc thành phần. Số điện thoại có
        thể đã thay đổi.
      </p>
      <div className="age-choice">
        <label>
          Ngày đăng{' '}
          <select
            aria-label="Thời gian đăng"
            value={days}
            onChange={(e) => windowDays(+e.target.value)}
          >
            {[30, 60, 90, 120].map((n) => (
              <option value={n} key={n}>
                {n} ngày gần nhất
              </option>
            ))}
          </select>
        </label>
        <span>
          Ngày theo nguồn lập chỉ mục. Khi thiếu liên kết gốc, hãy tìm theo tiêu đề hoặc chép từ
          khóa vào ứng dụng. Một số bài cần đăng nhập.
        </span>
      </div>
      <div className="feedtabs">
        {['', ...platforms, 'Đã lưu'].map((s) => (
          <button
            key={s}
            className={site === s ? 'on' : ''}
            onClick={() => {
              filter(s)
              expand(false)
            }}
          >
            {s || 'Tất cả'}
          </button>
        ))}
        <button className="addlink" onClick={() => add(!adding)}>
          <CirclePlus size={16} />
          Thêm bài
        </button>
      </div>
      {adding && <SourceImport city={city} save={save} />}
      {copy && (
        <input
          className="copy-key"
          aria-label="Sao chép từ khóa"
          value={copy}
          readOnly
          onFocus={(e) => e.target.select()}
        />
      )}
      <div className="feedgrid">
        {selected.slice(0, more ? selected.length : 6).map((r) => (
          <div className="story" key={r.url}>
            <div>
              <span className={'channel ' + r.site.split(' ')[0]}>{r.site}</span>{' '}
              <time>{new Date(r.date).toLocaleDateString('vi-VN')}</time>
              {records.some(
                (row) => row.city === r.city && row.title === r.title && row.site === r.site,
              ) && (
                <button
                  aria-label="Bỏ lưu bài"
                  onClick={() =>
                    setRecords(
                      records.filter(
                        (row) =>
                          !(row.city === r.city && row.title === r.title && row.site === r.site),
                      ),
                    )
                  }
                >
                  <Trash2 size={15} />
                </button>
              )}
            </div>
            <a
              className="storyname"
              {...external}
              href={r.url}
              title={r.reference ? 'Tìm lại theo tiêu đề' : 'Mở bài gốc'}
            >
              {r.title}
              <ExternalLink size={15} />
            </a>
            {r.address && <small>{r.address}</small>}
            <div className="storylinks">
              {r.reference && (
                <a href={r.url} {...external}>
                  Tìm lại qua Google
                </a>
              )}
              {r.reference && <button onClick={() => copyText(r)}>Chép từ khóa</button>}
              {!r.reference && (
                <a href={searchWeb(cities[city] + ' ' + r.title, r.site, days)} {...external}>
                  Tìm theo tiêu đề
                </a>
              )}
              {r.phone && (
                <a href={'tel:' + r.phone}>
                  <Phone size={14} />
                  {r.phone}
                </a>
              )}
              {!records.some(
                (row) => row.city === r.city && row.title === r.title && row.site === r.site,
              ) && <button onClick={() => save(r)}>Lưu bài</button>}
            </div>
          </div>
        ))}
      </div>
      {selected.length === 0 && (
        <p className="sub">
          Chưa tìm thấy bài trùng khớp. Hãy thử tên món ngắn hơn hoặc tìm theo nguồn bên dưới.
        </p>
      )}
      {selected.length > 6 && (
        <button className="morelinks" onClick={() => expand(!more)}>
          {more ? 'Thu gọn' : 'Xem thêm bài'}
        </button>
      )}
      <div className="deepLinks">
        <b>Tìm theo nguồn · {days} ngày</b>
        {links(topic, days).map((l) => (
          <a key={l.site} {...external} href={l.url}>
            {l.site}
            <ExternalLink size={13} />
          </a>
        ))}
      </div>
    </section>
  )
}
