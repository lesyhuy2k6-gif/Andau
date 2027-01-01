import { useEffect, useState } from 'react'
import { CloudDownload, Check, Trash2 } from 'lucide-react'

function ready(worker) {
  return new Promise((resolve, reject) => {
    const check = () => {
      if (worker.state === 'activated') resolve()
      else if (worker.state === 'redundant') reject()
      else worker.addEventListener('statechange', check, { once: true })
    }
    check()
  })
}
const scope = new URL('./', location.href.startsWith('http') ? location.href : 'https://localhost/')
const workerUrl = new URL('offline.js', scope).href
const prefix = scope.pathname === '/' ? 'andau-shell-' : 'andau-site:' + scope.pathname + ':'
const ours = (reg) =>
  reg && [reg.active, reg.installing, reg.waiting].some((w) => w?.scriptURL === workerUrl)
export default function Offline() {
  const supported =
    !window.localMedia &&
    window.isSecureContext &&
    'serviceWorker' in navigator &&
    'caches' in window &&
    document.querySelector('link[rel="manifest"]') &&
    !location.hostname.endsWith('--preview.chatgpt.site')
  const [saved, mark] = useState(false)
  const [busy, wait] = useState(false)
  const [hint, msg] = useState('')
  const [confirm, ask] = useState(false)
  useEffect(() => {
    if (!supported) return
    navigator.serviceWorker
      .getRegistration(scope.href)
      .then(async (reg) => {
        if (ours(reg) && reg.active && (await caches.keys()).some((k) => k.startsWith(prefix)))
          mark(true)
      })
      .catch(() => {})
  }, [supported])
  if (!supported) return null
  async function save() {
    wait(true)
    msg('Đang tải dữ liệu và sơ đồ đường phố…')
    try {
      const current = await navigator.serviceWorker.getRegistration(scope.href)
      if (current && !ours(current)) {
        msg('Trang đã có bộ nhớ ngoại tuyến khác. Giữ nguyên cấu hình hiện tại.')
        return
      }
      const reg = await navigator.serviceWorker.register(workerUrl, {
        scope: scope.href,
        updateViaCache: 'none',
      })
      if (current) await reg.update()
      const worker = reg.installing || reg.waiting || reg.active
      if (!worker) throw Error()
      await ready(worker)
      if (!(await caches.keys()).some((k) => k.startsWith(prefix))) throw Error()
      mark(true)
      msg('Đã lưu. Mở lại trang chủ để dùng phiên bản vừa tải.')
    } catch {
      msg('Chưa tải xong. Hãy kiểm tra kết nối và dung lượng trống rồi thử lại.')
    } finally {
      wait(false)
    }
  }
  async function remove() {
    wait(true)
    try {
      const reg = await navigator.serviceWorker.getRegistration(scope.href)
      if (ours(reg)) await reg.unregister()
      const keys = await caches.keys()
      await Promise.all(keys.filter((k) => k.startsWith(prefix)).map((k) => caches.delete(k)))
      mark(false)
      ask(false)
      msg('Đã gỡ bản ngoại tuyến. Sổ tay và chuyến đi vẫn còn.')
    } catch {
      msg('Không thể gỡ bản ngoại tuyến. Thử lại khi trình duyệt cho phép lưu trữ.')
    } finally {
      wait(false)
    }
  }
  return (
    <details className="offlineCard">
      <summary>
        {saved ? <Check size={17} /> : <CloudDownload size={17} />}{' '}
        {saved ? 'Đã lưu bản ngoại tuyến' : 'Dùng khi mất mạng'}
      </summary>
      <p>
        Tải khoảng 6 MB vào trình duyệt. Khi mất mạng, mở lại trang chủ để tìm món, xem sơ đồ và
        dùng sổ tay. Google Maps cần Internet.
        {import.meta.env.MODE === 'pages' &&
          ' Bản web tĩnh dùng dữ liệu lưu sẵn và nhận thực đơn dạng chữ.'}
      </p>
      <div className="toolRow">
        {!confirm && (
          <button disabled={busy} onClick={save}>
            {saved ? 'Kiểm tra bản mới' : 'Tải để dùng ngoại tuyến'}
          </button>
        )}
        {saved && !confirm && (
          <button disabled={busy} onClick={() => ask(true)}>
            <Trash2 size={16} />
            Gỡ
          </button>
        )}
        {confirm && (
          <>
            <button disabled={busy} onClick={remove}>
              Gỡ bản ngoại tuyến
            </button>
            <button disabled={busy} onClick={() => ask(false)}>
              Hủy
            </button>
          </>
        )}
      </div>
      <small role="status">{hint}</small>
    </details>
  )
}
