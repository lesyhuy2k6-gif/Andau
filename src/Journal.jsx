import React, { useRef, useState } from 'react'
import {
  Star,
  NotebookPen,
  Search,
  Heart,
  Download,
  Upload,
  Sparkles,
  CircleCheck,
  History,
  ChevronRight,
  MapPin,
  Settings2,
} from 'lucide-react'
import { cities, normalize, distance, km, foodImage } from './data.js'
import { matchesTaste } from './along.js'
import { byKey, rankTaste, nearPool, buildProfile, lowRating } from './taste.js'
import { notebookData, readNotebook, mergeNotebook } from './notebook.js'
import { downloadFile } from './ledger.js'
import { openNow } from './facts.js'
import './personal.css'

export function NoteEditor({ food, notes, setNotes, similar, storageError }) {
  const note = notes[food.key] || { stars: 0, text: '' }
  function edit(next) {
    const value = { ...note, ...next }
    setNotes((prev) => {
      const all = { ...prev }
      if (value.stars || value.text) all[food.key] = value
      else delete all[food.key]
      return all
    })
  }
  return (
    <div className="notePanel">
      <div className="noteTools">
        <details className="noteEditor">
          <summary>
            <NotebookPen size={17} />
            {note.stars
              ? note.stars + ' / 5 sao'
              : note.text
                ? 'Ghi chú của tôi'
                : 'Chấm sao & ghi chú'}
          </summary>
          <div role="group" aria-label="Đánh giá của tôi" className="myStars">
            {[1, 2, 3, 4, 5].map((i) => (
              <button
                key={i}
                aria-label={i + ' sao'}
                aria-pressed={i === note.stars}
                onClick={() => edit({ stars: i === note.stars ? 0 : i })}
              >
                <Star size={23} fill={i <= note.stars ? '#f7ae32' : 'none'} />
              </button>
            ))}
          </div>
          <small>
            {
              [
                'Chấm 4–5 sao để nhận thêm gợi ý tương tự.',
                'Sẽ tránh quán này khi gợi ý theo gu.',
                'Sẽ tránh quán này khi gợi ý theo gu.',
                'Trung lập · Không dùng để học gu.',
                'Hợp gu · Ưu tiên món tương tự.',
                'Rất hợp gu · Ưu tiên món tương tự.',
              ][note.stars]
            }
          </small>
          <textarea
            aria-label="Ghi chú riêng"
            placeholder="Món nên gọi, chỗ ngồi, giá thực tế…"
            maxLength={360}
            rows={3}
            value={note.text}
            onChange={(e) => edit({ text: e.target.value })}
          />
          <small role="status">
            {storageError
              ? 'Bộ nhớ bị chặn hoặc đã đầy. Ghi chú chỉ có trong phiên này.'
              : 'Tự lưu trên máy · ' +
                note.text.length +
                '/360 ký tự. Chạm lại số sao để bỏ đánh giá.'}
          </small>
        </details>
        <button className="similarAction" onClick={() => similar(food)}>
          <Sparkles size={16} /> Quán tương tự
        </button>
      </div>
    </div>
  )
}

function Backup({ data, apply, storageError }) {
  const [preview, stage] = useState(null)
  const [status, say] = useState('')
  const file = useRef()
  async function read(e) {
    const f = e.target.files?.[0]
    e.target.value = ''
    if (!f) return
    stage(null)
    say('')
    try {
      if (f.size > 2000000) throw Error()
      stage(readNotebook(await f.text()))
    } catch {
      say('Không đọc được tệp. Hãy chọn bản sao JSON của sổ tay ĂnĐâu dưới 2 MB.')
    }
  }
  return (
    <details className="journalBackup">
      <summary>
        <Settings2 size={16} /> Sao lưu & nhập sổ tay
      </summary>
      <p>
        Tệp gồm quán đã lưu, check-in, dấu hộ chiếu, số sao và ghi chú riêng. Không gồm GPS, lịch sử
        xem, hội thoại, chuyến đi và chi tiêu. Hãy giữ tệp ở nơi riêng tư.
      </p>
      <div className="toolRow">
        <button
          onClick={() =>
            downloadFile('So-tay.json', 'application/json', JSON.stringify(notebookData(data)))
          }
        >
          <Download size={16} />
          Tải bản sao
        </button>
        <button onClick={() => file.current.click()}>
          <Upload size={16} />
          Chọn tệp JSON
        </button>
        <input hidden ref={file} type="file" accept="application/json,.json" onChange={read} />
      </div>
      {preview && (
        <div className="journalPreview">
          <b>
            Trong tệp có {preview.saved.length} quán đã lưu, {preview.visits.length} lượt ghé,{' '}
            {preview.stamps.length} dấu và {Object.keys(preview.notes).length} mục ghi chú hoặc đánh
            giá.
          </b>
          <p>
            Giữ ghi chú trên máy nếu trùng quán.{' '}
            {preview.missing > 0 &&
              'Bỏ qua ' + preview.missing + ' quán không còn trong danh sách.'}
          </p>
          <div className="toolRow">
            <button
              onClick={() => {
                apply(mergeNotebook(data, preview))
                stage(null)
                say('Đã gộp sổ tay.')
              }}
            >
              Gộp vào sổ tay
            </button>
            <button onClick={() => stage(null)}>Hủy</button>
          </div>
        </div>
      )}
      <span role="status">
        {storageError
          ? 'Không thể lưu đầy đủ trên thiết bị này. Hãy tải bản sao trước khi rời trang.'
          : status}
      </span>
    </details>
  )
}

export function Library({
  initial,
  data,
  apply,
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
}) {
  const { saved, visits, notes } = data
  const [tab, select] = useState(initial),
    [term, search] = useState(''),
    [order, sort] = useState('recent'),
    [area, local] = useState(false)
  const [clearing, confirm] = useState(false)
  const tabs = [
    ['Đã lưu', Heart, saved.toReversed()],
    ['Đã xem', History, recent],
    ['Sổ tay', NotebookPen, Object.keys(notes).reverse()],
    ['Đã ghé', CircleCheck, visits],
  ]
  const groups = tabs.map(([, , keys]) =>
    keys.map((k) => byKey.get(k)).filter((f) => f && !prefs.issues?.[f.key]),
  )
  const items = groups[tab]
    .filter(
      (f) =>
        (!area || f.city === place.city) &&
        normalize(
          [f.name, f.shop, f.address, cities[f.city], notes[f.key]?.text].join(' '),
        ).includes(normalize(term)),
    )
    .map((f) => (f.city === place.city ? { ...f, d: distance(f.point, place.point) } : f))
  const stars = (f) => notes[f.key]?.stars || 0
  if (order === 'stars') items.sort((a, b) => stars(b) - stars(a))
  if (order === 'near') items.sort((a, b) => (a.d ?? Infinity) - (b.d ?? Infinity))
  if (order === 'price') items.sort((a, b) => a.max - b.max)
  const unavailable = tabs[tab][2].length - groups[tab].length
  return (
    <section className="journal">
      <div className="journalTitle">
        <div>
          <span>Góc của tôi</span>
          <h1>Bộ sưu tập</h1>
        </div>
        <button className="greenAction" onClick={() => show('taste')}>
          <Sparkles size={16} />
          Gợi ý theo gu
        </button>
      </div>
      <div className="journalTabs">
        {tabs.map(([name, Icon], i) => (
          <button
            key={name}
            aria-pressed={i === tab}
            onClick={() => {
              select(i)
              search('')
              confirm(false)
              sort('recent')
              local(false)
            }}
          >
            <Icon size={18} />
            <span>{name}</span>
            <b>{groups[i].length}</b>
          </button>
        ))}
      </div>
      <div className="journalSearch">
        <label>
          <Search size={17} />
          <input
            type="search"
            aria-label="Tìm trong sổ tay"
            value={term}
            onChange={(e) => search(e.target.value)}
            placeholder="Tìm quán, món, ghi chú…"
          />
        </label>
        <select aria-label="Thứ tự sổ tay" value={order} onChange={(e) => sort(e.target.value)}>
          <option value="recent">Mới thêm</option>
          <option value="near">Gần nhất</option>
          <option value="stars">Nhiều sao</option>
          <option value="price">Giá thấp</option>
        </select>
        <button aria-pressed={area} onClick={() => local(!area)}>
          <MapPin size={15} />
          {cities[place.city]}
        </button>
      </div>
      {tab === 1 && (
        <div className="journalHistory">
          <label>
            <input
              type="checkbox"
              checked={remember}
              onChange={(e) => setRemember(e.target.checked)}
            />
            Ghi lại 20 quán xem gần nhất trên máy
          </label>
          {recent.length > 0 &&
            (clearing ? (
              <div className="toolRow">
                <button
                  onClick={() => {
                    setRecent([])
                    confirm(false)
                  }}
                >
                  Xóa tất cả lượt xem
                </button>
                <button onClick={() => confirm(false)}>Hủy</button>
              </div>
            ) : (
              <button onClick={() => confirm(true)}>Xóa lịch sử</button>
            ))}
        </div>
      )}
      {unavailable > 0 && <p>{unavailable} mục đã ẩn hoặc thiếu thông tin địa chỉ.</p>}
      <Backup {...{ data, apply, storageError }} />
      {storageError && (
        <p role="alert">Trình duyệt không lưu được dữ liệu. Hãy tải bản sao trước khi đóng.</p>
      )}
      {!items.length ? (
        <div className="empty">
          <NotebookPen size={32} className="accent" />
          {groups[tab].length ? (
            <>
              <h3>Không có kết quả phù hợp</h3>
              <button
                className="primary"
                onClick={() => {
                  search('')
                  local(false)
                }}
              >
                Xóa bộ lọc
              </button>
            </>
          ) : (
            <>
              <h3>
                {
                  [
                    'Bạn chưa lưu món nào',
                    'Chưa có quán vừa xem',
                    'Chưa có ghi chú',
                    'Bạn chưa check-in',
                  ][tab]
                }
              </h3>
              <p>
                {
                  [
                    'Nhấn trái tim để lưu quán.',
                    remember
                      ? 'Mở chi tiết một quán để xem lại ở đây.'
                      : 'Bật ghi lại lượt xem nếu muốn lưu lịch sử.',
                    'Trong chi tiết quán, chọn Chấm sao & ghi chú.',
                    'Mở quán đã đến và chọn Check-in quán này.',
                  ][tab]
                }
              </p>
              <button className="primary" onClick={() => nav(0)}>
                Khám phá món ngon
              </button>
            </>
          )}
        </div>
      ) : (
        <div className="grid">
          {items.map((f) => (
            <Venue
              key={f.key}
              {...{ f, like, visits, saved, show }}
              note={notes[f.key]}
              mismatch={!matchesTaste(f, prefs)}
            />
          ))}
        </div>
      )}
    </section>
  )
}

export function Thumb({ f }) {
  const src = foodImage(f.id, f.name)
  return <img className="tasteThumb" alt="" src={src} />
}
export function TastePanel({
  Modal,
  close,
  show,
  place,
  radius,
  prefs,
  notes,
  saved,
  visits,
  like,
  now,
  seed,
  active,
  viaMeet,
}) {
  const [kind, set] = useState('all'),
    [budget, cap] = useState(0),
    [fresh, exclude] = useState(true)
  const [limit, more] = useState(5)
  const [range, change] = useState(radius)
  const history = buildProfile({ saved, visits, notes, prefs })
  const examples = history.filter((s) => s.weight > 0).length
  const pool = nearPool(place, range, prefs)
  const items = rankTaste(pool, { saved, visits, notes, prefs, seed, kind, budget, fresh, now })
  const hidden = pool.filter((f) => lowRating(notes, f.key)).length
  return (
    <Modal
      title={seed ? 'Quán tương tự' : 'Gợi ý theo gu'}
      close={close}
      inactive={!active}
      cls="tasteSheet"
    >
      <div className="tasteBody">
        <div className="tasteIntro">
          <Sparkles size={21} />
          <div>
            <b>
              {seed
                ? 'Giống ' + seed.shop
                : examples
                  ? 'Học từ ' + examples + ' quán của bạn'
                  : 'Bắt đầu với các quán gần bạn'}
            </b>
            <small>
              {seed
                ? 'So tên món, loại bữa, tầm giá và tiện ích.'
                : 'Chấm 4–5 sao để tăng ưu tiên, 1–2 sao để tránh quán. Ghi chú chỉ dành cho bạn.'}
            </small>
            {hidden > 0 && <small>Đã loại {hidden} quán bạn chấm 1–2 sao trong vùng.</small>}
          </div>
        </div>
        <div className="tasteLocation">
          <MapPin size={16} />
          {place.name}
        </div>
        <div className="toolRow tasteOptions" onChange={() => more(5)}>
          {!seed && (
            <select value={kind} aria-label="Loại quán" onChange={(e) => set(e.target.value)}>
              <option value="all">Tất cả</option>
              <option value="food">Đồ ăn</option>
              <option value="drink">Đồ uống</option>
            </select>
          )}
          <select
            value={budget}
            aria-label="Giá tối đa một phần"
            onChange={(e) => cap(+e.target.value)}
          >
            {[0, 30, 50, 80, 100, 150, 250].map((v) => (
              <option value={v} key={v}>
                {v ? '≤ ' + v + 'k' : 'Mọi giá'}
              </option>
            ))}
          </select>
          <select
            value={range}
            aria-label="Bán kính gợi ý"
            onChange={(e) => change(+e.target.value)}
          >
            {[...new Set([0.5, 1, 2, 3, 5, 10, 20, range])]
              .sort((a, b) => a - b)
              .map((v) => (
                <option key={v} value={v}>
                  {km(v)}
                </option>
              ))}
          </select>
        </div>
        <label className="tasteCheck">
          <input
            type="checkbox"
            checked={fresh}
            onChange={(e) => {
              exclude(e.target.checked)
              more(5)
            }}
          />{' '}
          Ẩn quán đã ghé hoặc đã chấm sao
        </label>
        <small role="status">
          {items.length} gợi ý · Đường thẳng từ mốc · Kiểm tra giờ và thực đơn trước khi đi.
        </small>
        {items.slice(0, limit).map((f) => (
          <div className="tasteItem" key={f.key}>
            <button onClick={() => show({ ...f, fromTaste: true, seedKey: seed?.key, viaMeet })}>
              <Thumb f={f} />
              <span>
                <b>{f.shop}</b>
                <small>
                  {f.name} · {km(f.d)}
                </small>
                <strong>
                  {f.min}–{f.max}k / người
                </strong>
                <small>{f.why}</small>
                <small>
                  {openNow(f, now) === true ? 'Trong giờ theo dữ liệu' : 'Chưa rõ giờ mở cửa'}
                </small>
              </span>
            </button>
            <button
              aria-label={'Lưu ' + f.shop}
              aria-pressed={saved.includes(f.key)}
              onClick={() => like(f)}
            >
              <Heart size={18} fill={saved.includes(f.key) ? 'currentColor' : 'none'} />
            </button>
          </div>
        ))}
        {items.length > limit && (
          <button className="greenAction" onClick={() => more(limit + 5)}>
            Xem thêm <ChevronRight size={15} />
          </button>
        )}
        {!items.length && (
          <div className="tasteEmpty">
            Chưa có quán phù hợp. Thử mở rộng bán kính hoặc thay đổi giới hạn giá. Khẩu vị của bạn
            vẫn được giữ.
          </div>
        )}
      </div>
    </Modal>
  )
}
