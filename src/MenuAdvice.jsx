import React, { useState } from 'react'
import { ArrowUp, Sparkles } from 'lucide-react'
import { readOrderRequest, priceAdvice } from './menuAdvice.js'
import { money } from './ledger.js'
import { splitAmount } from './menu.js'
import { joinNames } from './mealMatch.js'

export default function MenuAdvice({ rows, defaults, apply }) {
  const [draft, edit] = useState('')
  const [last, remember] = useState(null)
  const [warning, warn] = useState('')
  const settings = last?.settings
  // Recalculate from current classifications even after manual edits.
  const answer = settings && !warning ? priceAdvice(rows, settings) : null
  function reset() {
    remember(null)
    warn('')
    edit('')
  }
  function send(input) {
    const text = input.trim()
    if (!text) return
    const result = readOrderRequest(text, settings || defaults, rows)
    if (result.error) {
      warn(result.error)
      return
    }
    remember({ settings: result.settings, question: text })
    warn('')
    edit('')
  }
  return (
    <details className="menu-advice">
      <summary>
        <Sparkles size={16} />
        Hỏi theo thực đơn này
      </summary>
      <small>Chỉ tính theo giá vừa đọc. Mỗi người một phần ăn, có thể kèm một đồ uống.</small>
      {last && <div className="menu-ask">{last.question}</div>}
      <div aria-live="polite">
        {settings && !warning && (
          <div className="menu-limits">
            {[
              settings.people + ' người',
              money(settings.budget) + ' cả nhóm',
              settings.includeDrink ? 'Kèm nước' : 'Không kèm nước',
              settings.variety ? 'Đa dạng' : 'Rẻ nhất',
              settings.veg ? 'Món chay' : '',
              joinNames(settings.wanted, settings.either),
              settings.avoid.length ? 'Tránh ' + settings.avoid.join(', ') : '',
            ]
              .filter(Boolean)
              .join(' · ')}
          </div>
        )}
        {(warning || answer?.error) && <p>{warning || answer.error}</p>}
        {answer?.rows && (
          <>
            {answer.rows
              .filter((r) => r.count)
              .map((r, index) => (
                <div className="menu-math" key={index}>
                  <span>
                    {r.count} × {r.name} ({money(r.amount)})
                  </span>
                  <b>{money(r.count * r.amount)}</b>
                </div>
              ))}
            <div className="menu-math">
              <b>Tạm tính</b>
              <b>{money(answer.total)}</b>
            </div>
            <small>
              {splitAmount(answer.total, settings.people)} · Còn {money(answer.left)}. Chưa gồm phụ
              phí. Chỉ dò nguyên liệu theo tên món, cần hỏi quán về dị ứng.
            </small>
            <button
              className="apply-menu"
              onClick={(e) => {
                const panel = e.currentTarget.closest('details')
                apply(answer.rows, settings)
                reset()
                panel.open = false
              }}
            >
              Áp dụng vào phiếu
            </button>
          </>
        )}
      </div>
      <div className="menu-hints">
        {(!last
          ? ['2 người 120k kèm nước', 'Chọn rẻ nhất']
          : [
              settings.includeDrink ? 'Bỏ nước' : 'Thêm nước',
              settings.variety ? 'Chọn rẻ nhất' : 'Chọn đa dạng',
            ]
        ).map((q) => (
          <button key={q} onClick={() => send(q)}>
            {q}
          </button>
        ))}
        {(last || warning) && <button onClick={reset}>Hỏi lại từ đầu</button>}
      </div>
      <form
        onSubmit={(e) => {
          e.preventDefault()
          send(draft)
        }}
      >
        <input
          value={draft}
          aria-label="Hỏi về thực đơn"
          placeholder={last ? 'Đổi quỹ, số người, món kiêng…' : 'Ví dụ 3 người, mỗi người 50k'}
          onChange={(e) => edit(e.target.value)}
          maxLength={300}
        />
        <button aria-label="Gửi câu hỏi thực đơn" disabled={!draft.trim()}>
          <ArrowUp size={17} />
        </button>
      </form>
    </details>
  )
}
