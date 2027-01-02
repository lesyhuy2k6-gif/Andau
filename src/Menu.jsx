import MenuAdvice from './MenuAdvice.jsx'
import { hasServer } from './hosting.js'
import React, { useEffect, useState, useRef } from 'react'
import {
  Camera,
  ClipboardList,
  Copy,
  Download,
  Minus,
  Plus,
  RotateCcw,
  Sparkles,
  X,
  Check,
} from 'lucide-react'
import { parseMenu, orderText, orderTotal, splitAmount, suggestOrder } from './menu.js'
import { downloadFile, money } from './ledger.js'
import './menu.css'

const example = [
  'Ram bánh mướt 35k',
  'Súp lươn 45.000đ',
  'Bánh mì trứng 25k',
  'Cơm chay 40k',
  'Trà tắc 15k',
  'Cà phê sữa 25k',
].join('\n')

async function thumbnail(file) {
  if (!['image/jpeg', 'image/webp', 'image/png'].includes(file.type) || file.size > 12000000)
    throw Error()
  const bitmap = await createImageBitmap(file)
  try {
    const scale = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height))
    const canvas = document.createElement('canvas')
    canvas.width = Math.max(1, Math.round(bitmap.width * scale))
    canvas.height = Math.max(1, Math.round(bitmap.height * scale))
    const ctx = canvas.getContext('2d')
    ctx.fillStyle = '#fff'
    ctx.fillRect(0, 0, canvas.width, canvas.height)
    ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
    const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.85))
    if (!blob || blob.type !== 'image/jpeg' || blob.size > 1500000) throw Error()
    return blob
  } finally {
    bitmap.close()
  }
}

function PhotoReader({ append }) {
  const input = useRef(),
    request = useRef(),
    version = useRef(0)
  const [photo, set] = useState(null)
  const [available, enable] = useState(false)
  const [busy, wait] = useState(false)
  const [status, say] = useState('')
  useEffect(() => {
    if (!hasServer() || !window.createImageBitmap) return
    const ctrl = new AbortController()
    fetch('/api/chat', { signal: ctrl.signal })
      .then((r) => (r.ok ? r.json() : {}))
      .then((data) => enable(data.enabled === true))
      .catch(() => {})
    return () => {
      version.current++
      ctrl.abort()
      request.current?.abort()
    }
  }, [])
  useEffect(
    () => () => {
      if (photo) URL.revokeObjectURL(photo.url)
    },
    [photo],
  )
  function clear() {
    version.current++
    request.current?.abort()
    set(null)
    say('')
    wait(false)
  }
  async function choose(e) {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    clear()
    const token = version.current
    try {
      const blob = await thumbnail(file)
      if (token === version.current) set({ blob, url: URL.createObjectURL(blob) })
    } catch {
      if (token === version.current)
        say('Chọn ảnh JPG, PNG hoặc WebP dưới 12 MB. Thử cắt ảnh nhỏ hơn.')
    }
  }
  async function read() {
    const token = version.current
    const ctrl = new AbortController()
    request.current = ctrl
    const timer = setTimeout(() => ctrl.abort(), 35000)
    wait(true)
    say('')
    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'content-type': 'image/jpeg', 'x-andau': 'read-menu' },
        body: photo.blob,
        signal: ctrl.signal,
      })
      if (!res.ok) throw Error()
      const { lines } = await res.json()
      if (token !== version.current) return
      if (!lines.length) {
        say('Chưa đọc được giá rõ ràng. Thử chụp gần hơn hoặc nhập tay.')
        return
      }
      append(lines.join('\n'))
      say(
        'Đã thêm ' +
          lines.length +
          ' dòng. Hãy đối chiếu từng món và đơn giá với ảnh trước khi tính.',
      )
    } catch {
      if (token === version.current) say('Không đọc được ảnh. Thử lại hoặc dán thực đơn bên dưới.')
    } finally {
      clearTimeout(timer)
      if (token === version.current) wait(false)
    }
  }
  if (!available) return <small>Chế độ văn bản trên máy. Đọc ảnh cần máy chủ có bật OpenAI.</small>
  return (
    <div className="menuPhoto">
      <input
        hidden
        ref={input}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        onChange={choose}
      />
      {!photo ? (
        <button onClick={() => input.current.click()}>
          <Camera size={18} />
          Chọn ảnh thực đơn
        </button>
      ) : (
        <>
          <img src={photo.url} alt="Ảnh thực đơn đã chọn" />
          <small>
            Chỉ gửi ảnh thực đơn không có người hay dữ liệu cá nhân. Nút bên dưới sẽ gửi ảnh đã thu
            nhỏ tới OpenAI qua máy chủ và có thể tính phí API.
          </small>
          <div className="toolRow">
            <button onClick={read} disabled={busy}>
              {busy ? 'Đang đọc…' : 'Gửi ảnh cho OpenAI để đọc'}
            </button>
            <button onClick={clear}>
              <X size={16} />
              {busy ? 'Hủy' : 'Bỏ ảnh'}
            </button>
          </div>
        </>
      )}
      {status && <small role="status">{status}</small>}
    </div>
  )
}

function Receipt({ rows, people }) {
  const [status, tell] = useState('')
  const [view, see] = useState(false)
  const text = orderText(rows, people)
  async function copy() {
    try {
      await navigator.clipboard.writeText(text)
      tell('Đã chép phiếu gọi món.')
    } catch {
      see(true)
      tell('Hãy chọn nội dung bên dưới và sao chép.')
    }
  }
  return (
    <div className="receipt">
      <div className="toolRow">
        <button onClick={copy}>
          <Copy size={16} />
          Chép phiếu
        </button>
        <button onClick={() => downloadFile('Goi-mon.txt', 'text/plain', '\ufeff' + text)}>
          <Download size={16} />
          Tải phiếu
        </button>
        <button aria-expanded={view} onClick={() => see(!view)}>
          {view ? 'Thu gọn' : 'Xem phiếu'}
        </button>
      </div>
      {status && <small role="status">{status}</small>}
      {view && (
        <textarea
          readOnly
          rows={5}
          value={text}
          aria-label="Phiếu gọi món"
          onFocus={(e) => e.target.select()}
        />
      )}
    </div>
  )
}

export default function Menu({ Modal, close, prefs }) {
  const [input, write] = useState('')
  const [rows, set] = useState([])
  const [skipped, skip] = useState([])
  const [editing, edit] = useState(true)
  const [size, count] = useState('2'),
    [fund, limit] = useState('150')
  const [drink, include] = useState(true)
  const [status, say] = useState('')
  const pane = useRef()
  const people = Number(size),
    budget = Number(fund) * 1000
  const valid =
    Number.isInteger(people) &&
    people > 0 &&
    people <= 50 &&
    Number.isInteger(+fund) &&
    budget >= 1000 &&
    budget <= 100000000
  const total = orderTotal(rows)
  const units = rows.reduce((n, r) => n + r.count, 0)
  function move(next) {
    edit(next)
    say('')
    pane.current.scrollTop = 0
  }
  function analyze() {
    const parsed = parseMenu(input, prefs)
    if (!parsed.rows.length) {
      say('Chưa đọc được dòng nào. Hãy ghi đơn giá rõ ràng, ví dụ “Bún bò 45k”.')
      return
    }
    const prior = new Map(rows.map((r) => [JSON.stringify([r.name, r.amount]), r]))
    set(parsed.rows.map((r) => prior.get(JSON.stringify([r.name, r.amount])) || r))
    skip(parsed.skipped)
    move(false)
  }
  function suggest(variety) {
    const result = suggestOrder(rows, {
      people,
      budget,
      includeDrink: drink,
      variety,
      veg: prefs.veg,
    })
    if (result.error) {
      say(result.error)
      return
    }
    set(result.rows)
    say(
      'Đã chọn ' +
        people +
        ' phần ăn' +
        (drink ? ' và ' + people + ' đồ uống' : '') +
        '. Bạn có thể chỉnh số lượng.',
    )
  }
  function update(row, patch) {
    set(rows.map((r) => (r === row ? { ...r, ...patch } : r)))
    say('')
  }
  return (
    <Modal title="Trợ lý gọi món" close={close} cls="orderSheet">
      <div className="orderPane" ref={pane}>
        {editing ? (
          <>
            <div className="menuIntro">
              <ClipboardList size={22} />
              <div>
                <b>Chọn món theo quỹ nhóm</b>
                <small>
                  Mỗi dòng một món và một giá. Ghi rõ 35k hoặc 35.000đ. Tách từng cỡ thành một dòng
                  riêng.
                </small>
              </div>
            </div>
            <PhotoReader
              append={(text) => write((prev) => [prev.trim(), text].filter(Boolean).join('\n'))}
            />
            <label className="menuLabel">
              Thực đơn
              <textarea
                aria-label="Nội dung thực đơn"
                value={input}
                rows={7}
                maxLength={9000}
                placeholder={example}
                onChange={(e) => {
                  write(e.target.value)
                  say('')
                }}
              />
            </label>
            <div className="toolRow">
              {!input ? (
                <button onClick={() => write(example)}>Thử thực đơn mẫu</button>
              ) : (
                <button
                  onClick={() => {
                    write('')
                    say('')
                  }}
                >
                  Xóa nội dung
                </button>
              )}
              <button className="goMenu" disabled={!input.trim()} onClick={analyze}>
                Đọc giá <Check size={16} />
              </button>
            </div>
            {status && <p role="alert">{status}</p>}
            <small>
              Tối đa 60 món. Giữ nguyên số lượng khi tên và giá không đổi. Đóng công cụ sẽ xóa phiên
              gọi món.
            </small>
          </>
        ) : (
          <>
            <div className="menuHead">
              <b>{rows.length} món</b>
              <button onClick={() => move(true)}>Sửa thực đơn</button>
            </div>
            {skipped.length > 0 && (
              <details className="orderWarning">
                <summary>{skipped.length} dòng chưa tính · Xem lại</summary>
                <small>Giá không rõ, dòng trùng hoặc quá 60 món.</small>
                {skipped.map((s, i) => (
                  <div key={i}>{s}</div>
                ))}
              </details>
            )}
            <MenuAdvice
              rows={rows}
              defaults={{
                people,
                budget,
                includeDrink: drink,
                variety: true,
                veg: prefs.veg,
                avoid: prefs.avoid,
              }}
              apply={(selected, settings) => {
                set(selected)
                count(String(settings.people))
                limit(String(settings.budget / 1000))
                include(settings.includeDrink)
                say('Đã áp dụng lựa chọn từ cuộc trò chuyện. Hãy kiểm tra phiếu trước khi gọi.')
              }}
            />
            <div className="orderFields" onChange={() => say('')}>
              <label>
                Số người
                <input
                  type="number"
                  value={size}
                  min={1}
                  max={50}
                  onChange={(e) => count(e.target.value)}
                />
              </label>
              <label>
                Quỹ nhóm (nghìn đ)
                <input
                  type="number"
                  min={1}
                  max={100000}
                  value={fund}
                  onChange={(e) => limit(e.target.value)}
                />
              </label>
            </div>
            <label className="tasteCheck">
              <input
                type="checkbox"
                checked={drink}
                onChange={(e) => {
                  include(e.target.checked)
                  say('')
                }}
              />{' '}
              Gợi ý thêm một đồ uống mỗi người
            </label>
            <div className="toolRow">
              <button className="goMenu" disabled={!valid} onClick={() => suggest(true)}>
                <Sparkles size={16} />
                Đa dạng
              </button>
              <button disabled={!valid} onClick={() => suggest(false)}>
                Rẻ nhất
              </button>
              <button
                aria-label="Đặt lại số lượng"
                onClick={() => {
                  set(rows.map((r) => ({ ...r, count: 0 })))
                  say('')
                }}
              >
                <RotateCcw size={16} />
              </button>
            </div>
            <small>
              Chọn một cách gợi ý sẽ thay các số lượng bên dưới. Kiểm tra phân loại trước khi chọn.{' '}
              {prefs.veg && 'Ăn chay chỉ tự chọn tên có chữ “chay”.'}
            </small>
            <div className="orderWarning">
              Chỉ dò nguyên liệu trong tên món. Luôn hỏi quán về dị ứng, thành phần và giá.
            </div>
            {status && <p role="status">{status}</p>}
            {!valid && (
              <p role="alert">Nhập số nguyên từ 1–50 người và quỹ từ 1–100.000 nghìn đồng.</p>
            )}
            <div className="orderList">
              {rows.map((r, i) => (
                <div key={i} className={'orderLine' + (r.count ? ' included' : '')}>
                  <div>
                    <b>{r.name}</b>
                    <small>{money(r.amount)} / phần</small>
                    <select
                      aria-label={'Loại ' + r.name}
                      value={r.type}
                      onChange={(e) => update(r, { type: e.target.value })}
                    >
                      <option value="dish">Món ăn</option>
                      <option value="drink">Đồ uống</option>
                      <option value="other">Chọn tay</option>
                    </select>
                    {!!r.flags.length && (
                      <small className="orderFlag">Cần tránh · {r.flags.join(', ')}</small>
                    )}
                  </div>
                  <div className="orderStepper">
                    <button
                      aria-label={'Bớt ' + r.name}
                      disabled={!r.count}
                      onClick={() => update(r, { count: r.count - 1 })}
                    >
                      <Minus size={15} />
                    </button>
                    <b>{r.count}</b>
                    <button
                      aria-label={'Thêm ' + r.name}
                      disabled={r.count >= 99}
                      onClick={() => update(r, { count: r.count + 1 })}
                    >
                      <Plus size={15} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
            {total > 0 && valid && (
              <Receipt
                rows={rows}
                people={people}
                key={people + '-' + rows.map((r) => r.count).join('.')}
              />
            )}
          </>
        )}
      </div>
      {!editing && (
        <div className={'orderTotal' + (valid && budget < total ? ' over' : '')} aria-live="polite">
          <b>
            {units} phần · {money(total)}
          </b>
          {valid && (
            <small>
              {splitAmount(total, people)} · {total > budget ? 'Vượt ' : 'Còn '}
              {money(Math.abs(budget - total))}
            </small>
          )}
          <small>Chưa tính phí phát sinh.</small>
        </div>
      )}
    </Modal>
  )
}
