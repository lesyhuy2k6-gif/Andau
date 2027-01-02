import React from 'react'
import {
  ArrowRight,
  Check,
  ChevronRight,
  LocateFixed,
  MapPin,
  MapPinned,
  Utensils,
  Sparkles,
} from 'lucide-react'
import { cities, normalize } from './data.js'
import { useLocation } from './useLocation.js'
import { chatBudget } from './vietnamese.js'
import './chat-start.css'

function Step({ number }) {
  return (
    <div className="start-step">
      <span>Bước {number} / 2</span>
      <i />
      <i className={number === 2 ? 'current' : ''} />
    </div>
  )
}

export function FindArea({
  place,
  point,
  pick,
  range,
  select,
  radii,
  formatRadius,
  search,
  confirm,
  menu,
  cancel,
}) {
  const gps = useLocation(pick)
  const chosen = Boolean(point && range)
  const manual = point && point !== place && point.type !== 'gps'
  const options = range && !radii.includes(range) ? [...radii, range].sort((a, b) => a - b) : radii
  const hint =
    !point && !range
      ? 'Chọn vị trí và bán kính để tiếp tục.'
      : !point
        ? 'Bạn cần chọn vị trí tìm quán.'
        : !range
          ? 'Chọn bán kính quanh vị trí này.'
          : 'Tính theo đường thẳng từ điểm đã chọn.'
  return (
    <section className="area-start" aria-labelledby="area-title">
      <Step number={1} />
      <h2 id="area-title" tabIndex={-1}>
        Bạn muốn tìm quán ở đâu?
      </h2>
      <p>Chọn một điểm gần bạn hoặc nơi bạn sắp đến.</p>
      <div className="start-locations">
        <button
          className="start-gps"
          onClick={() => {
            pick(null)
            gps.locate()
          }}
          disabled={gps.loading}
          aria-pressed={point?.type === 'gps'}
        >
          <LocateFixed size={20} />
          <span>{gps.loading ? 'Đang định vị…' : 'Vị trí của tôi'}</span>
          {point?.type === 'gps' && <Check size={18} />}
        </button>
        <button
          onClick={() => {
            gps.cancel()
            search()
          }}
          className="start-picker"
          aria-pressed={!!manual}
        >
          <MapPinned size={20} />
          <span>
            {manual ? point.name : 'Tìm địa điểm hoặc ghim bản đồ'}
            {manual && <small>{cities[point.city]} · Chạm để đổi</small>}
          </span>
          {manual ? <Check size={18} /> : <ChevronRight size={18} />}
        </button>
        {place.type !== 'gps' && (
          <button
            className="start-current"
            aria-pressed={point === place}
            onClick={() => {
              gps.cancel()
              pick(place)
            }}
          >
            <MapPin size={20} />
            <span>
              <small>Dùng điểm đang xem</small>
              {place.name}
            </span>
            {point === place && <Check size={18} />}
          </button>
        )}
      </div>
      {gps.error && <p role="alert">{gps.error}</p>}
      <h3 id="range-title">Tìm trong bán kính bao nhiêu?</h3>
      <div className="start-radii" role="group" aria-label="Bán kính tìm quán">
        {options.map((r) => (
          <button key={r} onClick={() => select(r)} aria-pressed={range === r}>
            {formatRadius(r)}
          </button>
        ))}
      </div>
      <small role="status">{hint}</small>
      <button className="step-action" disabled={!chosen || gps.loading} onClick={confirm}>
        Tiếp tục <ArrowRight size={18} />
      </button>
      {cancel ? (
        <button className="start-extra" onClick={cancel}>
          Giữ khu vực cũ
        </button>
      ) : (
        <button className="start-extra" onClick={menu}>
          <Utensils size={16} />
          Đọc thực đơn
        </button>
      )}
    </section>
  )
}

const groupBudget = 'Dưới 50k'
const personalBudget = 'Dưới 50k/người'
const prompts = [
  ['Chọn kiểu ăn uống', ['Đặc sản', 'Ăn trưa', 'Món chay', 'Cà phê']],
  ['Điều gì quan trọng với bạn?', [groupBudget, 'Gần nhất', 'Không cay', '2 người']],
]
export function MealStart({ draft, write, send, menu, disabled }) {
  // Treat each chip as a removable phrase. Never replace a typed question.
  const parts = draft
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)
  const has = (q) => parts.some((s) => normalize(s) === normalize(q))
  const perPerson = has(personalBudget)
  const budget = perPerson ? personalBudget : groupBudget
  const { amount, people, perHead, total, group } = chatBudget(draft)
  const replacement = perPerson ? groupBudget : personalBudget
  const amended = parts
    .map((s) => (normalize(s) === normalize(budget) ? replacement : s))
    .join(', ')
  const canChange = amount === 50 && has(budget) && perHead === perPerson && amended.length <= 500
  function disabledChoice(q) {
    if (q === groupBudget && amount && !has(budget)) return true
    if (q === '2 người' && group && !has(q)) return true
    return disabled
  }
  function toggle(q) {
    const phrase = q === groupBudget ? budget : q
    const next = has(phrase)
      ? parts.filter((s) => normalize(s) !== normalize(phrase))
      : [...parts, phrase]
    if (next.join(', ').length <= 500) write(next.join(', '))
  }
  const sample = 'Gợi ý món ngon gần đây'
  return (
    <section className="meal-start" aria-labelledby="meal-title">
      <Step number={2} />
      <h2 id="meal-title" tabIndex={-1}>
        Bạn muốn ăn món thế nào?
      </h2>
      <p>Chạm để ghép câu hỏi hoặc tự nhập bên dưới.</p>
      {prompts.map(([label, choices]) => (
        <div className="meal-options" key={label} role="group" aria-label={label}>
          <h3>{label}</h3>
          {choices.map((q) => (
            <button
              key={q}
              disabled={disabledChoice(q)}
              aria-pressed={has(q === groupBudget ? budget : q)}
              onClick={() => toggle(q)}
            >
              {has(q === groupBudget ? budget : q) && <Check size={14} />}
              {q}
            </button>
          ))}
        </div>
      ))}
      {amount > 0 && people > 1 ? (
        <div className="meal-budget">
          <b aria-live="polite">
            Tối đa {total}k cho {people} người
          </b>
          {canChange ? (
            <button disabled={disabled} onClick={() => write(amended)}>
              {perPerson ? 'Đổi sang 50k cả nhóm' : 'Đổi sang 50k mỗi người'}
            </button>
          ) : (
            <span>{perHead ? amount + 'k mỗi người' : 'Quỹ cả nhóm'}</span>
          )}
        </div>
      ) : (
        <p className="meal-example">
          Ví dụ “2 người, thích phở bò, không ăn cay, tổng 120k”. Bạn có thể hỏi tiếp “quán nào gần
          hơn?”
        </p>
      )}
      <button
        className="step-action"
        onClick={() => send(draft.trim() || sample)}
        disabled={disabled}
      >
        <Sparkles size={17} />
        {draft.trim() ? 'Xem gợi ý' : 'Chưa biết ăn gì, chọn giúp mình'}
      </button>
      <button className="start-extra" onClick={menu}>
        <Utensils size={16} />
        Đọc thực đơn
      </button>
    </section>
  )
}
