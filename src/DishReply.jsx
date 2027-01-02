import React, { useState } from 'react'
import {
  ChefHat,
  Clock,
  Copy,
  Search,
  Minus,
  Plus,
  Sparkles,
  ThumbsDown,
  ThumbsUp,
} from 'lucide-react'
import { groceries, recipeFor } from './kitchen.js'

function CookingCard({ recipe, initial }) {
  const [people, count] = useState(initial)
  const [done, mark] = useState([])
  const [status, notify] = useState('')
  const ingredients = groceries(recipe, people)
  const left = ingredients.filter((x) => !done.includes(x.name))
  function change(n) {
    count(n)
    mark([])
    notify('')
  }
  async function copy() {
    const text =
      recipe.name + ' · ' + people + ' người\n' + left.map((x) => '• ' + x.label).join('\n')
    try {
      await navigator.clipboard.writeText(text)
      notify('Đã chép các nguyên liệu còn thiếu.')
    } catch {
      notify(text)
    }
  }
  return (
    <section className="cook-card" aria-label={'Công thức ' + recipe.name}>
      <div className="cook-title">
        <ChefHat size={20} />
        <b>{recipe.name}</b>
      </div>
      <div className="cook-serving">
        <span>
          <Clock size={14} /> ~{recipe.minutes} phút
        </span>
        <div>
          <button
            aria-label="Bớt một người"
            disabled={people <= 1}
            onClick={() => change(people - 1)}
          >
            <Minus size={16} />
          </button>
          <strong aria-live="polite">{people} người</strong>
          <button
            aria-label="Thêm một người"
            disabled={people >= 12}
            onClick={() => change(people + 1)}
          >
            <Plus size={16} />
          </button>
        </div>
      </div>
      <h4>
        Nguyên liệu <span>· Tích những thứ đã có</span>
      </h4>
      {ingredients.map((x) => (
        <label key={x.name}>
          <input
            type="checkbox"
            checked={done.includes(x.name)}
            onChange={(e) => {
              mark(e.target.checked ? [...done, x.name] : done.filter((n) => n !== x.name))
              notify('')
            }}
          />
          <span>{x.label}</span>
        </label>
      ))}
      <button className="cook-copy" disabled={!left.length} onClick={copy}>
        <Copy size={15} />
        {left.length ? 'Chép danh sách cần mua (' + left.length + ')' : 'Đã đủ nguyên liệu'}
      </button>
      {status && <p role="status">{status}</p>}
      <h4>Cách nấu</h4>
      <ol>
        {recipe.steps.map((step) => (
          <li key={step}>{step}</li>
        ))}
      </ol>
      <small>Lượng và thời gian ước tính. Kiểm tra nhãn gia vị nếu bạn có dị ứng.</small>
    </section>
  )
}

export default function DishReply({ turn, votes, onVote, send, busy, current }) {
  const learned = Object.keys(votes).length > 0
  if (turn.recipe) return <CookingCard recipe={turn.recipe} initial={turn.context.people || 1} />
  return (
    <div className="idea-list">
      <div className="idea-title">
        {turn.split ? 'Gợi ý từng món riêng' : 'Gợi ý món ăn'} · Chưa xác nhận quán
      </div>
      {turn.ideas.map((dish, n) => {
        const vote = votes[dish.key]
        const recipe = recipeFor(dish.key)
        return (
          <div className="idea-row" key={dish.key}>
            <button
              className="idea-pick"
              disabled={busy}
              onClick={() => send('Tìm quán bán ' + dish.name.toLowerCase())}
              aria-label={'Tìm quán gần đây cho món ' + dish.name}
            >
              <span className="idea-number">{n + 1}</span>
              <span>
                <b>{dish.name}</b>
                {(n > 0 || turn.split) && (
                  <small>
                    {turn.quick && recipe ? recipe.minutes + ' phút · ' : ''}
                    {dish.detail}
                  </small>
                )}
              </span>
              <span className="idea-search">
                <Search size={14} aria-hidden="true" /> Tìm quán
              </span>
            </button>
            <div className="idea-tools">
              {recipe && (
                <button
                  className="idea-cook"
                  disabled={busy}
                  aria-label={'Cách nấu ' + dish.name}
                  onClick={() => send('Cách nấu ' + dish.name)}
                >
                  <ChefHat size={15} />
                  Cách nấu
                </button>
              )}
              <button
                title="Thích"
                aria-label={'Thích ' + dish.name}
                aria-pressed={vote === 1}
                onClick={() => onVote(dish.key, 1)}
              >
                <ThumbsUp size={15} />
                {vote === 1 ? 'Đã thích' : 'Thích'}
              </button>
              <button
                title="Không hợp"
                aria-label={'Không hợp ' + dish.name}
                aria-pressed={vote === -1}
                onClick={() => onVote(dish.key, -1)}
              >
                <ThumbsDown size={15} />
                Không hợp
              </button>
            </div>
          </div>
        )
      })}
      {current && learned && (
        <button disabled={busy} onClick={() => send('Gợi ý hợp gu')} className="chat-learn">
          <Sparkles size={16} />
          Gợi ý theo gu vừa chọn
        </button>
      )}
      <p aria-live="polite">
        {learned
          ? 'Gu món chỉ dùng trong cuộc trò chuyện này. Nhấn lại để bỏ chọn.'
          : 'Chọn món để tìm quán trong khu vực bạn đã chọn.'}
      </p>
    </div>
  )
}
