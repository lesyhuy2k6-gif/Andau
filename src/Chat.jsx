import DishReply from './DishReply.jsx'
import { hasServer } from './hosting.js'
import { FindArea, MealStart } from './ChatStart.jsx'
import { reasons } from './requests.js'
import { live } from './facts.js'
import { mapSearch, searchNearby } from './maps.js'
import { foodImage, cities } from './data.js'
import React, { useEffect, useRef, useState } from 'react'
import {
  Volume2,
  Route,
  Sparkles,
  MapPin,
  Navigation,
  Phone,
  Mic,
  Square,
  ArrowUp,
  RotateCcw,
  X,
  ChevronDown,
  Utensils,
  Coffee,
} from 'lucide-react'
import { suggest } from './dialogue.js'
import { km, price, normalize } from './data.js'
import { directions, route } from './maps.js'
import { contact } from './assistant.js'
import './chat.css'
const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition
const prompts = ['Món gì có cá?', 'Đặc sản gần đây', 'Ăn trưa dưới 50k', 'Cà phê ngồi chill']
function Choice({ food: f, open }) {
  const image = foodImage(f.id, f.name)
  const phone = contact(f).phone
  return (
    <div className="chat-choice">
      <button onClick={() => open(f)}>
        {f.id === 11 ? (
          <span className="coffee-icon">
            <Coffee size={25} />
          </span>
        ) : (
          <img alt="" src={image} />
        )}
        <span>
          <b>{f.id === 11 ? f.shop : f.name}</b>
          <small>{f.id === 11 ? f.features?.join(' · ') || 'Quán cà phê' : f.shop}</small>
          <small className="chat-address">
            {live(f)?.address || f.address + ', ' + cities[f.city]}
          </small>
          <strong>
            {f.min * (f.party || 1)}–{f.max * (f.party || 1)}k {f.party > 1 ? 'cả nhóm' : ''}{' '}
            <i>·</i> {km(f.d)} {f.estimate ? '· ~' + f.estimate + ' phút' : ''}
          </strong>
          {f.why && <small>{f.why}</small>}
        </span>
      </button>
      {phone && (
        <a aria-label={'Gọi ' + f.shop} href={'tel:' + phone}>
          <Phone size={16} />
        </a>
      )}
      <a
        aria-label={'Tra Google Maps · ' + f.shop}
        target="_blank"
        rel="noreferrer"
        href={directions(f)}
      >
        <Navigation size={17} />
      </a>
    </div>
  )
}

function Inquiry({ f, report }) {
  return (
    <div className="inquiry">
      <div className="ask-label">
        <Phone size={15} />
        Gọi hỏi trước · Chưa rõ thực đơn
      </div>
      <b>{f.shop}</b>
      <span>
        {f.address}, {cities[f.city]} · {km(f.d)}
      </span>
      <div>
        <a href={'tel:' + f.phone}>
          <Phone size={15} />
          {f.phone}
        </a>
        <a href={mapSearch(f)} target="_blank" rel="noreferrer">
          <Navigation size={15} />
          Tra Maps
        </a>
      </div>
      <small>Số từ {f.telSource} · Chưa xác nhận còn hoạt động</small>
      <details>
        <summary>Báo sai thông tin</summary>
        {reasons.map((reason, i) => (
          <button key={i} onClick={() => report(f, i)}>
            {reason}
          </button>
        ))}
      </details>
    </div>
  )
}
export default function Chat({
  active,
  start,
  hide,
  Location,
  radii,
  formatRadius,
  place,
  radius,
  prefs,
  changePlace,
  setRadius,
  modal,
  show,
  report,
}) {
  const [approved, approve] = useState(null)
  const [editing, edit] = useState(null)
  // Keep provisional choices separate from discovery and from the last confirmed area.
  const sameArea = approved?.place === place && approved.radius === radius
  const choosing = !sameArea || !!editing
  const point = editing?.place || null
  const range = editing?.radius || null
  function pick(place) {
    edit((prev) => ({ ...prev, place }))
  }
  function select(radius) {
    edit((prev) => ({ ...prev, radius }))
  }
  function confirmArea() {
    if (!point || !range) return
    if (point !== place) changePlace(point)
    if (range !== radius) setRadius(range)
    approve({ place: point, radius: range })
    edit(null)
  }
  const [draft, write] = useState('')
  const [history, update] = useState([])
  const [votes, setVotes] = useState({})
  const turnId = useRef(0)
  function vote(key, value) {
    setVotes((previous) => {
      const next = { ...previous }
      if (next[key] === value) delete next[key]
      else next[key] = value
      return next
    })
  }
  const [ai, enable] = useState(false)
  const [busy, wait] = useState(false)
  const [notice, say] = useState('')
  const [listening, listen] = useState(false)
  const ref = useRef(),
    log = useRef(),
    mic = useRef(),
    field = useRef(),
    pending = useRef()
  const visible = active && !modal
  const last = history.at(-1)
  const areaChanged = last && (last.center !== place || last.range !== radius)
  const refreshArea =
    areaChanged && !last.ideas?.length && (last.items.length || last.empty || last.leads?.length)
  useEffect(() => {
    if (!active || !hasServer()) return
    const ctrl = new AbortController()
    fetch('/api/chat', { signal: ctrl.signal })
      .then((r) => r.json())
      .then((x) => enable(x.enabled === true))
      .catch(() => {})
    return () => ctrl.abort()
  }, [active])
  useEffect(() => {
    if (!visible) return
    const d = ref.current
    d.showModal()
    document.body.style.overflow = 'hidden'

    return () => {
      window.speechSynthesis?.cancel()
      d.close()
      document.body.style.overflow = ''
      mic.current?.abort()
      mic.current = null
      listen(false)
      say('')
    }
  }, [visible])
  useEffect(() => {
    if (!visible) return
    if (choosing) ref.current.querySelector('#area-title')?.focus({ preventScroll: true })
    else if (matchMedia('(pointer:fine)').matches) field.current?.focus({ preventScroll: true })
    else ref.current.querySelector('#meal-title')?.focus({ preventScroll: true })
  }, [visible, choosing])
  useEffect(() => {
    const box = log.current
    if (!box) return
    const answer = box.querySelector('.exchange:last-child .bot-text')
    if (answer) {
      const start =
        answer.getBoundingClientRect().top - box.getBoundingClientRect().top + box.scrollTop
      box.scrollTop = Math.max(0, Math.min(start - 8, box.scrollHeight - box.clientHeight))
    } else box.scrollTop = 0
  }, [visible, last, busy, choosing])
  function clear() {
    window.speechSynthesis?.cancel()
    pending.current?.abort()
    pending.current = null
    wait(false)
    update([])
    setVotes({})
    write('')
    say('')
    mic.current?.abort()
    approve(null)
    edit(null)
  }
  function speak() {
    if (listening) {
      mic.current?.stop()
      return
    }
    try {
      const recognition = new Recognition()
      recognition.lang = 'vi-VN'
      recognition.onresult = (e) => {
        if (mic.current === recognition)
          write((draft + ' ' + e.results[0][0].transcript).trim().slice(0, 500))
      }
      recognition.onerror = (e) => {
        if (e.error !== 'aborted')
          say('Không nghe được. Bạn kiểm tra quyền micro hoặc nhập bằng bàn phím nhé.')
      }
      recognition.onend = () => {
        if (mic.current === recognition) {
          mic.current = null
          listen(false)
        }
      }
      mic.current = recognition
      say('')
      recognition.start()
      listen(true)
    } catch {
      listen(false)
      say('Bạn thử nhập bằng bàn phím nhé.')
    }
  }
  async function send(value) {
    window.speechSynthesis?.cancel()
    const question = value.trim()
    if (!question || busy || listening || choosing) return
    if (
      /^(doc (thuc don|menu)|goi mon|tro ly goi mon|tinh tien mon)[.!?]*$/.test(normalize(question))
    ) {
      write('')
      show('menu')
      return
    }
    if (/^(hen o giua|tim diem hen|hen nhom)[.!?]*$/.test(normalize(question))) {
      write('')
      show('meet')
      return
    }
    if (
      /^(goi y theo gu|theo gu cua toi|quan hop gu|hop gu cua toi)[.!?]*$/.test(normalize(question))
    ) {
      write('')
      show('taste')
      return
    }
    const ctx = last?.context || {}
    const result = suggest(
      question,
      areaChanged
        ? {
            ...ctx,
            items: [],
            shown: [],
            choiceList: undefined,
            leads: [],
            venue: '',
            excludedShops: [],
          }
        : ctx,
      place,
      radius,
      { ...prefs, dishVotes: votes },
    )
    if (/^bat dau lai[.!?]*$/.test(normalize(question))) setVotes({})
    const turn = { ...result, question, turnId: ++turnId.current }
    approve({ place: result.center, radius: result.range })
    if (result.center !== place) changePlace(result.center)
    if (result.range !== radius) setRadius(result.range)
    write('')
    say('')
    const thread = history.slice(-29)
    update([...thread, turn])
    if (
      result.localOnly ||
      !ai ||
      !result.items.length ||
      result.empty ||
      result.blocked ||
      result.spots ||
      result.context.park ||
      result.context.people > 1
    )
      return
    const ctrl = new AbortController()
    pending.current = ctrl
    wait(true)
    const timeout = setTimeout(() => ctrl.abort(), 12000)
    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        signal: ctrl.signal,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          question,
          history: thread
            .filter((x) => !x.localOnly)
            .slice(-3)
            .map((x) => [x.question, x.reply.slice(0, 320)]),
          hint: result.reply,
          filters: result.tags,
          cards: result.items.map((f) => ({
            name: f.name,
            shop: f.shop,
            distance: km(f.d),
            price: price(f),
            ingredients: f.ingredients,
            features: f.features,
            description: f.desc,
            address: f.address,
            hasPhone: !!contact(f).phone,
            confirmed: !!live(f),
          })),
        }),
      })
      if (!response.ok) throw Error()
      const { reply } = await response.json()
      if (!reply) throw Error()
      // Only render facts from current results, even if the language model returns unsolicited text.
      const decision = JSON.parse(reply)
      const f = result.items[decision.index]
      if (!f || !Number.isInteger(decision.index)) return
      const detail = {
        address: f.shop + ' · ' + f.address + ', ' + cities[f.city] + '.',
        nearby:
          f.shop + ' cách ' + result.center.name + ' khoảng ' + km(f.d) + ' theo đường thẳng.',
        price: 'Mỗi phần ' + f.name.toLowerCase() + ' dự kiến ' + price(f) + '.',
        phone: contact(f).phone
          ? 'Bạn có thể gọi ' + f.shop + ' để hỏi món trước khi đi.'
          : 'Chưa có số điện thoại của ' + f.shop + '.',
        ingredients:
          'Thành phần thường gặp của ' +
          f.name.toLowerCase() +
          ' gồm ' +
          f.ingredients.join(', ').toLowerCase() +
          '. Hãy hỏi quán trước khi gọi.',
        feature: f.features?.length
          ? 'Tiện ích ghi nhận tại ' + f.shop + ' gồm ' + f.features.join(', ') + '.'
          : null,
        confirm: 'Bạn muốn xem địa chỉ hay tìm quán khác?',
      }
      const extra = detail[decision.focus]
      if (pending.current === ctrl && typeof extra === 'string' && !result.reply.includes(extra))
        update([...thread, { ...turn, reply: result.reply + ' ' + extra, online: true }])
    } catch {
      if (pending.current === ctrl) say('Chưa kết nối được OpenAI. Đang dùng gợi ý trên máy.')
    } finally {
      clearTimeout(timeout)
      if (pending.current === ctrl) {
        pending.current = null
        wait(false)
      }
    }
  }
  const follow =
    last?.follow ??
    (last?.choosePlace
      ? ['Bắt đầu lại']
      : last?.reports?.length
        ? ['Quán khác', 'Tất cả các món', 'Bắt đầu lại']
        : last?.empty && last.context.park
          ? ['Không cần chỗ để xe', 'Mở rộng 5 km']
          : last?.empty
            ? [
                ...(last.alternative ? [last.alternative] : []),
                ...(radius < 20 ? ['Mở rộng ' + (radius < 5 ? 5 : 20) + ' km'] : []),
                'Tất cả các món',
                ...(last.context.max ? ['Bỏ giới hạn giá'] : []),
                ...(last.context.requireOpen || last.context.hour != null ? ['Bỏ lọc giờ'] : []),
                ...(last.context.activeOnly ? ['Bỏ lọc hoạt động'] : []),
              ]
            : last?.items.length
              ? last.items[0].id === 11
                ? ['Quán khác', 'Gần nhất', 'Chỉ đường']
                : ['Cà phê gần quán', 'Đổi món', 'Gần nhất', 'Rẻ hơn']
              : prompts)
  function readAloud(t) {
    const synth = window.speechSynthesis
    if (synth.speaking) {
      synth.cancel()
      return
    }
    const content =
      t.reply +
      (t.ideas?.length > 1
        ? ' Bạn cũng có thể thử ' +
          t.ideas
            .slice(1)
            .map((d) => d.name)
            .join(' hoặc ') +
          '.'
        : '') +
      ' ' +
      t.items.map((f) => f.shop + ', khoảng ' + Math.round(f.d * 1000) + ' mét').join('. ')
    const utterance = new SpeechSynthesisUtterance(content)
    utterance.lang = 'vi-VN'
    const voice = synth.getVoices().find((v) => v.lang.startsWith('vi'))
    if (voice) utterance.voice = voice
    utterance.onerror = (e) => {
      if (!['canceled', 'interrupted'].includes(e.error))
        say('Thiết bị chưa hỗ trợ đọc tiếng Việt.')
    }
    say('')
    synth.speak(utterance)
  }
  function changeArea() {
    edit({ place, radius })
    window.speechSynthesis?.cancel()
  }
  function dismiss() {
    edit(null)
    hide()
  }
  return (
    <>
      {start && (
        <button className="ask-ai" aria-label="Hỏi AI" aria-haspopup="dialog" onClick={start}>
          <Sparkles size={20} />
          <span>Hỏi AI</span>
        </button>
      )}
      {active && modal === 'chat-location' && (
        <Location
          place={point || place}
          choose={(next) => {
            pick(next)
            show(null)
          }}
          close={() => show(null)}
          title="Tìm quanh địa điểm"
        />
      )}
      {visible && (
        <dialog
          className="talk"
          ref={ref}
          aria-label="Trò chuyện với ĂnĐâu"
          onCancel={dismiss}
          onClick={(e) => {
            if (e.target === e.currentTarget) dismiss()
          }}
        >
          <div className="talk-inner">
            <div className="talk-head">
              <span className="bot">
                <Sparkles size={21} />
              </span>
              <div>
                <h2>Trợ lý ĂnĐâu</h2>
                <small>
                  {ai ? 'OpenAI · Gửi nội dung chat khi hỏi' : 'Gợi ý trên máy · Dữ liệu có sẵn'}
                </small>
              </div>
              {!choosing && (
                <button onClick={clear} title="Trò chuyện mới" aria-label="Trò chuyện mới">
                  <RotateCcw size={18} />
                </button>
              )}
              <button onClick={dismiss} aria-label="Đóng trò chuyện">
                <X size={21} />
              </button>
            </div>
            {choosing ? (
              <div className="talk-log setup-log">
                <FindArea
                  {...{
                    place,
                    point,
                    pick,
                    range,
                    select,
                    radii,
                    formatRadius,
                  }}
                  confirm={confirmArea}
                  search={() => show('chat-location')}
                  cancel={sameArea ? () => edit(null) : null}
                  menu={() => show('menu')}
                />
              </div>
            ) : (
              <>
                <div className="talk-area">
                  <button
                    onClick={changeArea}
                    disabled={busy || listening}
                    aria-label={'Đổi vị trí, đang chọn ' + place.name}
                  >
                    <MapPin size={15} />
                    <span>{place.name}</span>
                    <ChevronDown size={13} />
                  </button>
                  <button
                    onClick={changeArea}
                    disabled={busy || listening}
                    aria-label={'Đổi bán kính, đang chọn ' + formatRadius(radius)}
                  >
                    {formatRadius(radius)}
                    <ChevronDown size={13} />
                  </button>
                  <button
                    onClick={() => show('preferences')}
                    aria-label="Khẩu vị"
                    title="Khẩu vị và món cần tránh"
                  >
                    <Utensils size={15} />
                  </button>
                </div>
                <div className="talk-log" role="log" ref={log}>
                  {!history.length ? (
                    <MealStart
                      {...{ draft, write, send }}
                      menu={() => show('menu')}
                      disabled={busy || listening}
                    />
                  ) : (
                    history.map((t) => (
                      <div className="exchange" key={t.turnId}>
                        <div className="user-text">{t.question}</div>
                        <div className="bot-text">
                          <small>
                            <Sparkles size={14} />
                            {t.online ? 'OpenAI' : 'ĂnĐâu'} · {t.center.name}
                            {'speechSynthesis' in window && (
                              <button
                                className="read-chat"
                                title="Đọc gợi ý"
                                aria-label="Đọc gợi ý"
                                onClick={() => readAloud(t)}
                              >
                                <Volume2 size={16} />
                              </button>
                            )}
                          </small>
                          {t.reply}
                          {t.tags?.length > 0 && (
                            <div className="talk-tags">{t.tags.join(' · ')}</div>
                          )}
                        </div>
                        {t.ideas?.length > 0 && (
                          <DishReply
                            turn={t}
                            votes={votes}
                            onVote={vote}
                            send={send}
                            busy={busy || listening}
                            current={last === t}
                          />
                        )}
                        {t.choosePlace && (
                          <button className="spot-pick" onClick={changeArea}>
                            <MapPin size={16} />
                            Chọn vị trí
                          </button>
                        )}
                        {t.reports?.map((f) => (
                          <button
                            key={f.key}
                            disabled={!!prefs.issues?.[f.key]}
                            className="report-chat"
                            onClick={() => report(f, t.issue)}
                          >
                            {prefs.issues?.[f.key]
                              ? 'Đã ẩn trên thiết bị'
                              : 'Ẩn ' + f.shop + ' · ' + reasons[t.issue]}
                          </button>
                        ))}
                        {t.leads
                          ?.filter((f) => !prefs.issues?.[f.key])
                          .map((f) => (
                            <Inquiry key={f.key} f={f} report={report} />
                          ))}
                        {t.search && (
                          <a
                            className="chat-map"
                            target="_blank"
                            rel="noreferrer"
                            href={searchNearby(t.search, t.center)}
                          >
                            <MapPin size={16} />
                            Tìm “{t.search}” quanh đây trên Maps
                          </a>
                        )}
                        {t.items
                          .filter((f) => !prefs.issues?.[f.key])
                          .map((f) => (
                            <Choice
                              key={f.key}
                              food={f}
                              open={(f) => show({ ...f, fromChat: t.center })}
                            />
                          ))}
                        {!!t.items.length && (
                          <div className="source-hint">
                            {t.items.some((f) => !!prefs.issues?.[f.key])
                              ? 'Đã ẩn quán bạn báo sai. '
                              : ''}
                            Gợi ý theo tên hoặc loại quán. Gọi trước để xác nhận món và giờ bán.
                          </div>
                        )}
                        {t.center.type === 'shop' &&
                          t.items[0]?.id === 11 &&
                          !prefs.issues?.[t.items[0].key] && (
                            <a
                              className="two-stop"
                              href={route([t.center, t.items[0]], 'walking')}
                              target="_blank"
                              rel="noreferrer"
                            >
                              <Route size={17} />
                              Đi qua {t.center.name} đến {t.items[0].shop}
                            </a>
                          )}
                        {t.spots?.map((p) => (
                          <button
                            key={p.name}
                            className="spot-pick"
                            onClick={() => send('Ăn gì gần ' + p.name + '?')}
                          >
                            <MapPin size={16} />
                            {p.name} · {km(p.d)}
                          </button>
                        ))}
                      </div>
                    ))
                  )}
                </div>
                {refreshArea ? (
                  <div className="area-refresh" role="status">
                    <span>Kết quả trên thuộc khu vực cũ.</span>
                    <button disabled={busy || listening} onClick={() => send('Tìm quanh đây')}>
                      Tìm quanh đây
                    </button>
                  </div>
                ) : (
                  last && (
                    <div className={last.ideas?.length ? 'talk-next idea-actions' : 'talk-next'}>
                      {[
                        ...(last.center === place && last.items.length > 1 ? ['So sánh giá'] : []),
                        ...follow,
                        ...(last.center === place && last.items.length
                          ? ['Soạn lời hỏi quán']
                          : []),
                      ]
                        .filter((q) => q !== 'Cà phê gần quán' || last.center === place)
                        .map((q) => (
                          <button
                            onClick={() => send(q)}
                            key={q}
                            aria-label={q}
                            disabled={busy || listening}
                          >
                            {last.ideas?.length ? (
                              <>
                                <span className="long-action">{q}</span>
                                <span className="short-action" aria-hidden="true">
                                  {q.startsWith('Tìm quán')
                                    ? 'Tìm quán'
                                    : q === 'Gợi ý món khác'
                                      ? 'Món khác'
                                      : q === 'Tách thành hai món'
                                        ? 'Tách món'
                                        : q === 'Gộp chung'
                                          ? 'Gộp món'
                                          : 'Tất cả'}
                                </span>
                              </>
                            ) : (
                              q
                            )}
                          </button>
                        ))}
                    </div>
                  )
                )}
                <div className="talk-bottom">
                  <form
                    onSubmit={(e) => {
                      e.preventDefault()
                      send(draft)
                    }}
                  >
                    <input
                      ref={field}
                      value={draft}
                      onChange={(e) => write(e.target.value)}
                      maxLength={500}
                      placeholder={listening ? 'Đang nghe…' : 'Hỏi món ngon, quán cà phê…'}
                      aria-label="Câu hỏi của bạn"
                      autoComplete="off"
                    />
                    {Recognition && (
                      <button
                        type="button"
                        onClick={speak}
                        aria-label={listening ? 'Dừng nghe' : 'Nhập bằng giọng nói'}
                        title="Nhận giọng nói qua trình duyệt"
                        disabled={busy}
                      >
                        {listening ? <Square size={16} /> : <Mic size={20} />}
                      </button>
                    )}
                    <button
                      className="send-chat"
                      aria-label="Gửi câu hỏi"
                      disabled={!draft.trim() || busy || listening}
                    >
                      <ArrowUp size={21} />
                    </button>
                  </form>
                  <small role="status">
                    {listening
                      ? 'Đang nghe tiếng Việt. Kiểm tra nội dung rồi nhấn gửi.'
                      : busy
                        ? 'Đang hỏi OpenAI…'
                        : notice || 'Giá ước tính. Hãy hỏi quán về thành phần gây dị ứng.'}
                  </small>
                </div>
              </>
            )}
          </div>
        </dialog>
      )}
    </>
  )
}
