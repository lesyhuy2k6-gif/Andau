import React, { useState } from 'react'
import {
  Sparkles,
  ArrowRight,
  Heart,
  Navigation,
  Copy,
  Download,
  Share2,
  X,
} from 'lucide-react'
import { combinations } from './pair.js'
import { km } from './data.js'
import { downloadFile } from './ledger.js'
import { parsePairRequest, filterPair, pairInvitation } from './pairRequest.js'
import { route, mapSearch } from './maps.js'
import { openNow } from './facts.js'
import './pair.css'

const emptyFilters = { veg: false, avoid: [], features: [] }
function Invitation({ plan, party, place }) {
  const [status, message] = useState('')
  const [manual, select] = useState(false)
  const text = pairInvitation(plan, party)
  async function copy() {
    try {
      await navigator.clipboard.writeText(text)
      message('Đã chép lời rủ và đường dẫn Maps. Bạn có thể dán vào tin nhắn.')
    } catch {
      select(true)
      message(
        'Trình duyệt chưa cho phép chép. Chọn văn bản bên dưới để sao chép.',
      )
    }
  }
  async function share() {
    try {
      await navigator.share({ title: 'Hẹn nhóm cùng ĂnĐâu', text })
    } catch (e) {
      if (e.name !== 'AbortError') {
        select(true)
        message(
          'Thiết bị chưa chia sẻ được. Bạn có thể chép lời rủ hoặc tải tệp.',
        )
      }
    }
  }
  return (
    <div className="pairInvite">
      <div className="pairLine">
        <a
          href={route([place, ...plan.stops])}
          target="_blank"
          rel="noreferrer"
        >
          <Navigation size={15} /> Mở Maps
        </a>
        <button onClick={copy}>
          <Copy size={15} /> Chép lời rủ
        </button>
      </div>
      <div className="pairLine">
        {navigator.share && (
          <button onClick={share}>
            <Share2 size={15} /> Chia sẻ
          </button>
        )}
        <button
          onClick={() =>
            downloadFile('Hen-nhom.txt', 'text/plain', '\ufeff' + text)
          }
        >
          <Download size={15} /> Tải lời rủ
        </button>
        <button
          aria-expanded={manual}
          onClick={() => {
            select(!manual)
            message('')
          }}
        >
          {manual ? 'Thu gọn' : 'Xem lời rủ'}
        </button>
      </div>
      {status && <small role="status">{status}</small>}
      {manual && (
        <textarea
          rows={5}
          aria-label="Lời rủ nhóm"
          readOnly
          value={text}
          onFocus={(e) => e.target.select()}
        />
      )}
    </div>
  )
}

export function PairButton({ show }) {
  return (
    <button className="pairEntry" onClick={() => show('pair')}>
      <Sparkles />
      <span>
        <b>Ghép bữa theo gu</b>
        <small>Ăn gì, uống đâu trong ngân sách cả nhóm?</small>
      </span>
      <ArrowRight />
    </button>
  )
}
export function Pair({
  Modal,
  close,
  eligible,
  saved,
  visits,
  like,
  place,
  radius,
  now,
}) {
  const [party, count] = useState('2'),
    [budget, limit] = useState('250'),
    [coffee, add] = useState(true),
    [fresh, exclude] = useState(false),
    [mode, order] = useState('taste')
  const [pinned, pin] = useState(''),
    [page, turn] = useState(0)
  const [filters, setFilters] = useState(emptyFilters)
  const [error, setError] = useState('')
  const [applied, setApplied] = useState('')
  function apply(e) {
    e.preventDefault()
    const req = parsePairRequest(e.currentTarget.elements.request.value)
    if (req.error) {
      setError(req.error)
      return
    }
    setError('')
    count(String(req.people))
    limit(String(req.total))
    add(req.coffee)
    exclude(req.fresh)
    order(req.mode)
    setFilters(req.filters)
    setApplied('Đã điền các ô bên dưới. Kiểm tra lại trước khi chọn quán.')
    reset()
    const details = e.currentTarget.closest('details')
    details.open = false
    details.querySelector('summary').focus()
  }
  const constraints = [
    filters.veg && 'Ăn chay',
    ...filters.avoid.map((t) => 'Tránh ' + t),
    ...(coffee ? filters.features : []),
  ].filter(Boolean)
  const valid =
    Number.isInteger(+party) &&
    party >= 1 &&
    party <= 50 &&
    Number.isInteger(+budget) &&
    budget > 0 &&
    budget <= 100000
  // Keep the displayed itinerary stable while users save stops.
  const [profile] = useState(saved)
  const all = combinations(filterPair(eligible, filters), {
    saved: profile,
    visits,
    coffee,
    fresh,
    mode,
    now,
  })
  const available = all.filter((p) => p.max * party <= budget)
  const choices = available.filter(
    (p) => !pinned || p.stops.some((f) => f.key === pinned),
  )
  const i = choices.length ? page % choices.length : 0
  const p = choices[i]
  const minimum = all.reduce((a, b) => Math.min(a, b.max), Infinity) * party
  function reset() {
    pin('')
    turn(0)
  }
  return (
    <Modal title="Ghép bữa theo gu" close={close}>
      <div className="pairBox">
        <small>
          {place.name} · Trong {km(radius)} · Giữ khẩu vị hiện tại
        </small>
        <details className="pairQuick">
          <summary>
            <Sparkles size={16} /> Nhập nhanh bằng một câu
          </summary>
          <form onSubmit={apply}>
            <textarea
              aria-label="Yêu cầu ghép bữa"
              maxLength={200}
              rows={2}
              name="request"
              placeholder="4 người, 100k/người, gần nhất, cà phê có wifi"
              required
            />
            <small>
              Nhập số người và quỹ. Có thể thêm “tiết kiệm”, “chưa ghé”, “không
              cà phê”, “ăn chay” hoặc “không cay”.
            </small>
            <button type="submit">Áp dụng</button>
            {error && <small role="alert">{error}</small>}
          </form>
        </details>
        {applied && (
          <div className="pairApplied">
            <span role="status">
              {constraints.length
                ? constraints.join(' · ') +
                  '. Hãy xác nhận thành phần với quán.'
                : applied}
            </span>
            <button
              aria-label="Bỏ lọc bổ sung và đóng thông báo"
              onClick={() => {
                setFilters(emptyFilters)
                setApplied('')
                reset()
              }}
            >
              <X size={16} />
            </button>
          </div>
        )}
        <div className="pairLine" onChange={reset}>
          <label>
            Số người
            <input
              type="number"
              min="1"
              max="50"
              value={party}
              onChange={(e) => count(e.target.value)}
            />
          </label>
          <label>
            Quỹ nhóm (nghìn đ)
            <input
              type="number"
              min="1"
              max="100000"
              value={budget}
              onChange={(e) => limit(e.target.value)}
            />
          </label>
        </div>
        <div className="pairLine">
          {[
            ['Thêm cà phê', coffee, add],
            ['Chưa ghé', fresh, exclude],
          ].map(([name, value, set]) => (
            <button
              key={name}
              aria-pressed={value}
              onClick={() => {
                set(!value)
                reset()
              }}
            >
              {value ? '✓ ' : ''}
              {name}
            </button>
          ))}
        </div>
        <div className="pairLine">
          {Object.entries({
            taste: 'Hợp gu',
            near: 'Gần nhất',
            cheap: 'Tiết kiệm',
          }).map(([id, name]) => (
            <button
              key={id}
              aria-pressed={mode === id}
              onClick={() => {
                order(id)
                reset()
              }}
            >
              {name}
            </button>
          ))}
        </div>
        {!valid ? (
          <p>
            Nhập số nguyên từ 1 đến 50 người và quỹ từ 1 đến 100.000 nghìn đồng.
          </p>
        ) : !p ? (
          <div role="status">
            {pinned ? (
              <button onClick={reset}>Bỏ giữ quán để tìm lại</button>
            ) : all.length ? (
              <>
                <p>Quỹ chưa đủ theo giá cao nhất mỗi phần.</p>
                <button onClick={() => limit(String(minimum))}>
                  Tăng quỹ lên {minimum}k
                </button>
              </>
            ) : (
              <p>
                Chưa có lựa chọn phù hợp. Thử mở rộng bán kính hoặc tắt bớt tùy
                chọn.
              </p>
            )}
            {coffee && (
              <button
                onClick={() => {
                  add(false)
                  reset()
                }}
              >
                Chỉ tìm món ăn
              </button>
            )}
          </div>
        ) : (
          <>
            <div className="pairTotal" aria-live="polite">
              <b>
                {p.min * party}–{p.max * party}k cả nhóm
              </b>
              <small>
                {p.min}–{p.max}k/người · Dư ít nhất {budget - p.max * party}k
              </small>
              <small>
                {km(p.path)} đường thẳng qua các điểm · Chưa tính phụ phí
              </small>
            </div>
            {mode === 'taste' && (
              <small>
                {p.match
                  ? 'Gợi ý dựa trên quán đã lưu · ' + p.match.shop
                  : saved.length
                    ? 'Cân nhắc độ giống với quán đã lưu, giá và khoảng cách.'
                    : 'Thả tim quán yêu thích để cá nhân hóa gợi ý ngay trên máy.'}
              </small>
            )}
            {p.stops.map((f, n) => (
              <div className="pairStop" key={f.key}>
                <div>
                  <b>
                    {n + 1}. {f.name} · {f.min}–{f.max}k
                  </b>
                  <small>
                    <a
                      className="pairPlace"
                      target="_blank"
                      rel="noreferrer"
                      href={mapSearch(f)}
                    >
                      {f.shop} · {f.address}
                    </a>
                  </small>
                  <small>
                    {openNow(f, now) === true
                      ? 'Trong giờ theo dữ liệu'
                      : 'Chưa rõ giờ mở cửa'}{' '}
                    · Nên gọi trước
                  </small>
                </div>
                <button
                  aria-label={'Lưu ' + f.shop}
                  aria-pressed={saved.includes(f.key)}
                  onClick={() => like(f)}
                >
                  <Heart size={16} />
                </button>
                {coffee && (
                  <button
                    aria-pressed={pinned === f.key}
                    onClick={() => {
                      const next = pinned === f.key ? '' : f.key
                      pin(next)
                      turn(
                        available
                          .filter(
                            (plan) =>
                              !next ||
                              plan.stops.some((stop) => stop.key === next),
                          )
                          .indexOf(p),
                      )
                    }}
                  >
                    {pinned === f.key ? 'Bỏ giữ' : 'Giữ'}
                  </button>
                )}
              </div>
            ))}
            <Invitation
              key={party + '-' + p.stops.map((f) => f.key).join('/')}
              plan={p}
              party={party}
              place={place}
            />
            {choices.length > 1 ? (
              <div className="pairLine">
                <button
                  onClick={() =>
                    turn((i + choices.length - 1) % choices.length)
                  }
                >
                  Trước
                </button>
                <small>
                  {i + 1} / {choices.length}
                </small>
                <button onClick={() => turn(i + 1)}>Đổi gợi ý</button>
              </div>
            ) : (
              <small>Chỉ có một phương án phù hợp.</small>
            )}
            <small>
              Ước tính một phần mỗi người tại mỗi điểm. Maps nhận cả điểm xuất
              phát khi mở tuyến. Lời rủ chỉ gồm các quán và chi phí.
            </small>
          </>
        )}
      </div>
    </Modal>
  )
}
