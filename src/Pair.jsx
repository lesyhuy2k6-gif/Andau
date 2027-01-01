import React, { useState } from 'react'
import { Sparkles, ArrowRight, Heart, Navigation, Copy } from 'lucide-react'
import { combinations } from './pair.js'
import { km } from './data.js'
import { route } from './maps.js'
import { openNow } from './facts.js'
import './pair.css'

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
  const valid =
    Number.isInteger(+party) &&
    party >= 1 &&
    party <= 50 &&
    Number.isInteger(+budget) &&
    budget > 0 &&
    budget <= 100000
  // Keep the displayed itinerary stable while users save stops.
  const [profile] = useState(saved)
  const all = combinations(eligible, {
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
                    {f.shop} · {f.address}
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
                      pin(pinned === f.key ? '' : f.key)
                      turn(0)
                    }}
                  >
                    {pinned === f.key ? 'Bỏ giữ' : 'Giữ'}
                  </button>
                )}
              </div>
            ))}
            <div className="pairLine">
              <a
                href={route([place, ...p.stops])}
                target="_blank"
                rel="noreferrer"
              >
                <Navigation size={15} /> Mở Maps
              </a>
              <button
                onClick={async () => {
                  const text = [
                    'ĂnĐâu · ' +
                      party +
                      ' người · ' +
                      p.min * party +
                      '–' +
                      p.max * party +
                      'k',
                    ...p.stops.map(
                      (f) => f.name + ' · ' + f.shop + ' · ' + f.address,
                    ),
                    route(p.stops),
                  ].join('\n')
                  try {
                    await navigator.clipboard.writeText(text)
                    window.alert('Đã chép lời rủ')
                  } catch {
                    window.prompt('Sao chép lời rủ', text)
                  }
                }}
              >
                <Copy size={15} /> Chép lời rủ
              </button>
            </div>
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
