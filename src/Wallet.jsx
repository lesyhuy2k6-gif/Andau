import React, { useState } from 'react'
import {
  Users,
  Plus,
  Wallet as WalletIcon,
  Check,
  ChevronLeft,
  Trash2,
  ReceiptText,
  Download,
  Pencil,
  Utensils,
  CarFront,
  Ticket,
  Hotel,
  ShoppingBag,
} from 'lucide-react'
import { cities } from './data.js'
import { dateLabel, nameOf } from './travel.js'
import { money, categories, tally, statement, newBook, downloadFile } from './ledger.js'
import './wallet.css'

const icons = [Utensils, CarFront, Ticket, Hotel, ShoppingBag]

export default function Wallet({
  Modal,
  close,
  city,
  days,
  index,
  settings,
  entry,
  openBook,
  updateBook,
  privatePlace,
}) {
  const [view, page] = useState('overview')
  const [error, warn] = useState('')
  const [draft, change] = useState(null)
  const [roster, setRoster] = useState([])
  const [tab, switchTab] = useState('history')
  const book = entry?.book || newBook(settings.people)
  const { names, bills } = book
  const { total, sums, persons, moves } = tally(book)
  const cap = settings.days * settings.people * settings.budget * 1000
  function go(v) {
    warn('')
    page(v)
  }
  function persist(next) {
    if (!updateBook(next))
      return warn('Không thể lưu trên thiết bị. Kiểm tra dung lượng và quyền lưu dữ liệu.')
    go('overview')
  }
  function begin(b) {
    change(
      b || {
        title: '',
        category: 0,
        payer: 0,
        split: names.map((_, i) => i),
        amount: '',
        date: days[index]?.date || settings.date,
      },
    )
    go('bill')
  }
  function saveBill(e) {
    e.preventDefault()
    const amount = Number(draft.amount)
    if (!Number.isSafeInteger(amount) || amount <= 0 || amount > 1e10)
      return warn('Nhập số tiền từ 1 đến 10 tỷ đồng.')
    if (!draft.split.length) return warn('Chọn ít nhất một người cùng chia khoản này.')
    if (!draft.date) return warn('Chọn ngày chi.')
    const b = {
      ...draft,
      id: draft.id || Date.now(),
      amount,
      title: draft.title.trim() || categories[draft.category],
      split: [...draft.split].sort((a, b) => a - b),
    }
    persist({
      ...book,
      bills: draft.id ? bills.map((x) => (x.id === draft.id ? b : x)) : [b, ...bills],
    })
    switchTab('history')
  }
  function remove(b) {
    if (window.confirm('Xóa khoản ' + b.title + ' · ' + money(b.amount) + '?'))
      persist({ ...book, bills: bills.filter((x) => x.id !== b.id) })
  }
  function saveNames(e) {
    e.preventDefault()
    const names = roster.map((s) => s.trim())
    if (
      names.some((n) => !n) ||
      new Set(names.map((n) => n.toLocaleLowerCase('vi'))).size !== names.length
    )
      return warn('Mỗi người cần một tên riêng, không trùng nhau.')
    persist({ ...book, names })
  }
  const patch = (x) => {
    warn('')
    change({ ...draft, ...x })
  }
  const exportFile = () =>
    downloadFile(
      'Chi-tieu-' + cities[city] + '-' + settings.date + '.txt',
      'text/plain',
      '\ufeff' + statement(book, city),
    )
  const title =
    view === 'names'
      ? 'Thành viên'
      : view === 'bill'
        ? draft.id
          ? 'Sửa khoản chi'
          : 'Thêm khoản chi'
        : 'Sổ chi tiêu'
  return (
    <Modal title={title} close={view === 'overview' ? close : () => go('overview')} cls="wallet">
      <div className="wallet-body" key={view}>
        {view !== 'overview' && (
          <button className="wallet-back" onClick={() => go('overview')}>
            <ChevronLeft size={16} /> Sổ chi tiêu
          </button>
        )}
        {!entry ? (
          <div className="wallet-intro">
            <WalletIcon size={36} />
            <h3>
              {cities[city]} · {settings.people} người
            </h3>
            <p>
              Lưu lịch trình để ghi các hóa đơn và xem ai cần trả lại bao nhiêu. Mỗi lịch đã lưu có
              một sổ riêng trên thiết bị này.
            </p>
            {privatePlace && <p>Lịch sẽ lưu cả tọa độ xuất phát.</p>}
            <button
              className="primary"
              onClick={() => {
                if (!openBook()) warn('Chưa lưu được lịch. Kiểm tra quyền lưu trên trình duyệt.')
              }}
            >
              Lưu lịch và mở sổ
            </button>
          </div>
        ) : view === 'names' ? (
          <form onSubmit={saveNames}>
            <p>
              Đặt tên để dễ chia tiền. Thành viên thêm sau chỉ tham gia các hóa đơn bạn chọn. Danh
              sách trong sổ độc lập với số người dùng để dự trù.
            </p>
            {roster.map((n, i) => (
              <label className="roster" key={i}>
                Người {i + 1}
                <input
                  aria-label={'Tên người ' + (i + 1)}
                  value={n}
                  maxLength={26}
                  required
                  onChange={(e) => setRoster(roster.map((x, j) => (j === i ? e.target.value : x)))}
                />
                {i === roster.length - 1 &&
                  i > 0 &&
                  !bills.some((b) => b.payer === i || b.split.includes(i)) && (
                    <button
                      type="button"
                      aria-label="Bỏ thành viên cuối"
                      onClick={() => setRoster(roster.slice(0, -1))}
                    >
                      <Trash2 size={18} />
                    </button>
                  )}
              </label>
            ))}
            {roster.length < 12 && (
              <button
                type="button"
                className="wallet-link"
                onClick={() => setRoster([...roster, 'Bạn ' + (roster.length + 1)])}
              >
                <Plus size={16} /> Thêm người
              </button>
            )}
            <button className="primary">Lưu thành viên</button>
          </form>
        ) : view === 'bill' ? (
          <form onSubmit={saveBill}>
            <label>
              Số tiền (đồng)
              <input
                autoFocus
                required
                inputMode="numeric"
                placeholder="Ví dụ 150.000"
                value={draft.amount ? Number(draft.amount).toLocaleString('vi-VN') : ''}
                onChange={(e) =>
                  patch({ amount: e.target.value.replace(/[^0-9]/g, '').slice(0, 11) })
                }
              />
            </label>
            <label>
              Nội dung
              <input
                maxLength={80}
                value={draft.title}
                placeholder={categories[draft.category]}
                onChange={(e) => patch({ title: e.target.value })}
              />
            </label>
            <div className="bill-stops">
              {days
                .find((d) => d.date === draft.date)
                ?.rows.filter((r) => r.stop)
                .map((r) => (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => patch({ title: nameOf(r.stop), category: r.stop.shop ? 0 : 2 })}
                  >
                    {nameOf(r.stop)}
                  </button>
                ))}
            </div>
            <div className="bill-fields">
              <label>
                Nhóm chi
                <select
                  value={draft.category}
                  onChange={(e) => patch({ category: +e.target.value })}
                >
                  {categories.map((x, i) => (
                    <option key={i} value={i}>
                      {x}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Ngày chi
                <input
                  required
                  type="date"
                  min="2020-01-01"
                  max="2101-01-31"
                  value={draft.date}
                  onChange={(e) => patch({ date: e.target.value })}
                />
              </label>
            </div>
            <label>
              Người trả
              <select value={draft.payer} onChange={(e) => patch({ payer: +e.target.value })}>
                {names.map((x, i) => (
                  <option key={i} value={i}>
                    {x}
                  </option>
                ))}
              </select>
            </label>
            <div className="split-head">
              Chia đều cho{' '}
              <button type="button" onClick={() => patch({ split: names.map((_, i) => i) })}>
                Cả nhóm
              </button>
            </div>
            <div className="bill-split">
              {names.map((n, i) => {
                const active = draft.split.includes(i)
                return (
                  <button
                    type="button"
                    key={i}
                    aria-pressed={active}
                    onClick={() =>
                      patch({
                        split: active ? draft.split.filter((j) => j !== i) : [...draft.split, i],
                      })
                    }
                  >
                    {active && <Check size={15} />} {n}
                  </button>
                )
              })}
            </div>
            {!!draft.split.length && (
              <p>
                Khoảng {money(Math.round(+draft.amount / draft.split.length))} mỗi người ·{' '}
                {draft.split.length} người
              </p>
            )}
            <button className="primary" disabled={!draft.split.length}>
              Lưu khoản chi
            </button>
          </form>
        ) : (
          <>
            <div className="book-summary">
              <div>
                <span>Đã chi · {cities[city]}</span>
                <button
                  onClick={() => {
                    setRoster(names)
                    go('names')
                  }}
                >
                  <Users size={16} /> {names.length} người <Pencil size={14} />
                </button>
              </div>
              <strong>{money(total)}</strong>
              <div className="wallet-meals">
                <span>Ăn uống</span>
                <b>
                  {money(sums[0])} / {money(cap)}
                </b>
              </div>
              <progress value={sums[0]} max={cap} aria-label="Ngân sách ăn uống" />
              <small>
                {sums[0] > cap ? 'Vượt dự trù ' : 'Còn '}
                {money(Math.abs(cap - sums[0]))} cho ăn uống
              </small>
            </div>
            <button className="primary new-bill" onClick={() => begin()}>
              <Plus size={18} /> Thêm khoản chi
            </button>
            <div className="wallet-tabs">
              {[
                ['history', 'Đã chi'],
                ['summary', 'Tổng hợp'],
                ['settle', 'Chia tiền'],
              ].map(([key, n]) => (
                <button key={key} aria-pressed={tab === key} onClick={() => switchTab(key)}>
                  {n}
                </button>
              ))}
            </div>
            {!bills.length ? (
              <div className="wallet-empty">
                <ReceiptText />
                <p>
                  Chưa có khoản chi. Nhấn vào số người để đặt tên thành viên, sau đó thêm hóa đơn
                  đầu tiên.
                </p>
              </div>
            ) : tab === 'history' ? (
              bills.map((b) => {
                const Icon = icons[b.category]
                return (
                  <div className="bill-row" key={b.id}>
                    <button onClick={() => begin(b)}>
                      <i>
                        <Icon size={18} />
                      </i>
                      <span>
                        <b>{b.title}</b>
                        <small>
                          {dateLabel(b.date)} · {names[b.payer]} trả · Chia {b.split.length}
                        </small>
                      </span>
                      <strong>{money(b.amount)}</strong>
                    </button>
                    <button aria-label={'Xóa ' + b.title} onClick={() => remove(b)}>
                      <Trash2 size={16} />
                    </button>
                  </div>
                )
              })
            ) : tab === 'summary' ? (
              <>
                {categories.map((x, i) =>
                  sums[i] ? (
                    <div className="wallet-line" key={i}>
                      <span>{x}</span>
                      <b>{money(sums[i])}</b>
                    </div>
                  ) : null,
                )}
                <h3>Chi phí mỗi người</h3>
                {persons.map((p) => (
                  <div key={p.i} className="wallet-line">
                    <span>
                      {p.name}
                      <small>Đã trả {money(p.paid)}</small>
                    </span>
                    <b>{money(p.share)}</b>
                  </div>
                ))}
              </>
            ) : (
              <>
                <h3>Gợi ý hoàn tiền</h3>
                {!moves.length && <p>Không cần hoàn tiền.</p>}
                {moves.map((m, i) => (
                  <div className="wallet-line" key={i}>
                    <span>
                      {names[m.from]} trả {names[m.to]}
                    </span>
                    <b>{money(m.amount)}</b>
                  </div>
                ))}
                <p>
                  Số tiền tính theo người tham gia từng khoản. Đồng lẻ được phân lần lượt theo thứ
                  tự thành viên.
                </p>
              </>
            )}
            {!!bills.length && (
              <button className="wallet-link" onClick={exportFile}>
                <Download size={16} /> Tải bảng chia tiền
              </button>
            )}
            <p className="book-note">
              Sổ tự lưu trên thiết bị này. Xóa lịch trình sẽ xóa cả sổ đi kèm.
            </p>
          </>
        )}
        {error && <p role="alert">{error}</p>}
      </div>
    </Modal>
  )
}
