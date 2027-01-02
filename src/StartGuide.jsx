import React, { useEffect, useRef, useState } from 'react'
import {
  ArrowRight,
  ChevronRight,
  Sparkles,
  Users,
  Utensils,
  Wallet,
  X,
  Heart,
  CircleHelp,
  Copy,
} from 'lucide-react'
import { mediaUrl } from './hosting.js'
import './start-guide.css'
import { publicBase } from './invite.js'

export function GuideButton({ show }) {
  return (
    <button className="guide-link" onClick={() => show('guide')} aria-haspopup="dialog">
      <CircleHelp size={16} />
      Cách dùng ĂnĐâu
    </button>
  )
}

export function FirstVisit({ start, show, dismiss }) {
  const row = useRef()
  const [floating, float] = useState(false)
  useEffect(() => {
    if (!window.IntersectionObserver) return
    // One launcher. Keep it in the welcome panel until that panel scrolls past the header.
    const observer = new IntersectionObserver(
      ([entry]) => {
        float(!entry.isIntersecting && entry.boundingClientRect.bottom <= 64)
      },
      { rootMargin: '-60px 0px 0px 0px' },
    )
    observer.observe(row.current)
    return () => observer.disconnect()
  }, [])
  return (
    <section className="first-visit" aria-label="Bắt đầu với ĂnĐâu">
      <img src={mediaUrl('/bowl.svg')} alt="" />
      <div>
        <h2>Lần đầu dùng ĂnĐâu?</h2>
        <p>Chọn món hợp gu, vừa túi tiền. Tìm điểm hẹn tiện đường cho cả nhóm.</p>
      </div>
      <div className="first-actions" ref={row}>
        <button
          className={floating ? 'ask-ai' : 'ask-ai guide-cta'}
          onClick={start}
          aria-haspopup="dialog"
        >
          <Sparkles size={17} />
          <span>{floating ? 'Hỏi AI' : 'Hỏi AI chọn món'}</span>
        </button>
        <button onClick={() => show('guide')} aria-haspopup="dialog">
          Xem hướng dẫn <ArrowRight size={15} />
        </button>
      </div>
      <button className="hide-guide" aria-label="Ẩn lời chào" onClick={dismiss}>
        <X size={17} />
      </button>
    </section>
  )
}

const paths = [
  [
    'chat',
    Sparkles,
    'Chưa biết ăn gì',
    'Chọn nơi, bán kính rồi kể món bạn thích và tầm tiền. Hỏi tiếp “rẻ hơn” hoặc “gần nhất”.',
  ],
  [
    'meet',
    Users,
    'Mỗi người ở một nơi',
    'Chọn điểm xuất phát và phương tiện của từng người. So sánh đường đi rồi bình chọn quán.',
  ],
  [
    'pair',
    Utensils,
    'Muốn ăn rồi đi cà phê',
    'Nhập quỹ cả nhóm để ghép hai điểm dừng. Giữ quán bạn thích và đổi quán còn lại.',
  ],
  [
    'menu',
    Wallet,
    'Đang cầm thực đơn',
    'Dán tên và giá món, bấm Đọc giá rồi hỏi “2 người 120k kèm nước”.',
  ],
  [
    'taste',
    Heart,
    'Tìm quán giống quán đã thích',
    'Lưu quán bằng nút trái tim hoặc chấm sao để nhận gợi ý theo gu.',
  ],
]

function ShareGuide() {
  const [status, setStatus] = useState('')
  const base = publicBase(location)
  if (!base) return null
  const url = base + '#huong-dan'
  async function copy() {
    try {
      await navigator.clipboard.writeText(url)
      setStatus('Đã chép link hướng dẫn.')
    } catch {
      setStatus(url)
    }
  }
  return (
    <div className="share-guide">
      <button onClick={copy}>
        <Copy size={15} />
        Chép link hướng dẫn
      </button>
      <span role="status">{status}</span>
    </div>
  )
}

export function Guide({ Modal, close, open }) {
  return (
    <Modal title="Cách dùng ĂnĐâu" cls="guide-modal" close={close}>
      <p>
        ĂnĐâu giúp bạn quyết định ăn món gì và gặp nhau ở đâu. Biết tên món rồi? Gõ vào ô{' '}
        <b>Ăn gì?</b> trên trang Khám phá để tìm nhanh.
      </p>
      <div className="guide-paths">
        {paths.map(([key, Icon, name, info]) => (
          <button key={key} onClick={() => open(key)}>
            <Icon size={20} />
            <span>
              <b>{name}</b>
              <small>{info}</small>
            </span>
            <ChevronRight size={17} />
          </button>
        ))}
      </div>
      <p>
        Chốt được quán, bạn có thể gọi trước hoặc mở chỉ đường. ĂnĐâu chưa nhận đơn giao hàng. Giá
        và giờ mở cửa cần được xác nhận với quán.
      </p>
      <ShareGuide />
    </Modal>
  )
}
