import { useState } from 'react'
import { Check, Share2, Copy, Download, CalendarPlus, MapPin, Route, Clock3 } from 'lucide-react'
import { directions, mapSearch } from './maps.js'
import { cities, locations } from './data.js'
import { nameOf, dateLabel, modes, dayRoutes, duration } from './travel.js'
import { calendar, downloadFile } from './ledger.js'
import { clockError, shareUrl, publicBase } from './invite.js'

export function ShareSheet({ Modal, place, days, mode, close }) {
  const [status, msg] = useState('')
  const base = publicBase(location)
  const [asText, setAsText] = useState(!base)
  const [withMaps, setWithMaps] = useState(true)
  const hosted = !asText && !!base
  const start = locations[place.city].find(
    (p) => p.name === place.name && p.point.join() === place.point.join(),
  )
  const plain = (withRoutes) =>
    [
      'ĂnĐâu · ' + cities[place.city] + ' · ' + modes[mode][0],
      ...(start ? ['Xuất phát từ ' + start.name] : []),
      ...days.flatMap((d, i) => {
        const stops = d.rows.filter((r) => r.stop)
        const routes = start
          ? dayRoutes(start, stops, mode)
          : stops.length
            ? dayRoutes(stops[0].stop, stops.slice(1), mode)
            : []
        return [
          '',
          'Ngày ' + (i + 1) + ' · ' + dateLabel(d.date),
          ...stops.map((r) =>
            [r.at + ' ' + r.label, nameOf(r.stop), r.stop.address].filter(Boolean).join(' · '),
          ),
          ...(withRoutes && !start && stops.length
            ? ['Điểm hẹn · ' + mapSearch(stops[0].stop)]
            : []),
          ...(withRoutes ? routes.map((r, i) => 'Chặng ' + (i + 1) + ' · ' + r.url) : []),
        ]
      }),
      '',
      'Giờ Việt Nam. Kiểm tra tên và địa chỉ chi nhánh trước khi đi.',
    ].join('\n')
  const url = hosted ? shareUrl(place, days, mode, base) : plain(withMaps)
  const download = () =>
    downloadFile('Gui-nhom-' + cities[place.city] + '.txt', 'text/plain', '\ufeff' + plain(true))
  async function copy() {
    try {
      await navigator.clipboard.writeText(url)
      msg('Đã chép. Bạn có thể dán vào tin nhắn.')
    } catch {
      document.getElementById('invite-url').select()
      msg('Nội dung đã được chọn. Dùng lệnh sao chép trên thiết bị.')
    }
  }
  async function send() {
    try {
      await navigator.share({
        title: 'ĂnĐâu · ' + cities[place.city],
        ...(hosted ? { url } : { text: url }),
      })
    } catch (e) {
      if (e.name !== 'AbortError') await copy()
    }
  }
  return (
    <Modal title="Chia sẻ lịch trình" close={close}>
      <section className="calendar-sheet">
        <b>
          {cities[place.city]} · {days.length} ngày · {dateLabel(days[0].date)}
        </b>
        <p>
          {hosted
            ? 'Người có quyền mở trang này có thể xem giờ, phương tiện và điểm dừng.'
            : 'Chép lịch vào tin nhắn hoặc tải tệp văn bản có đường dẫn Google Maps từng chặng.'}{' '}
          GPS, ghim riêng, khẩu vị và sổ chi tiêu được giữ riêng. Hãy gửi lại nếu bạn đổi lịch.
        </p>
        {base && (
          <label>
            <input
              type="checkbox"
              checked={asText}
              onChange={(e) => {
                setAsText(e.target.checked)
                msg('')
              }}
            />{' '}
            Gửi dạng văn bản thay cho liên kết ứng dụng
          </label>
        )}
        {!hosted && (
          <label>
            <input
              type="checkbox"
              checked={withMaps}
              onChange={(e) => {
                setWithMaps(e.target.checked)
                msg('')
              }}
            />{' '}
            Kèm đường dẫn Google Maps
          </label>
        )}
        {hosted ? (
          <input
            id="invite-url"
            aria-label="Liên kết lịch trình"
            readOnly
            value={url}
            onFocus={(e) => e.target.select()}
          />
        ) : (
          <textarea
            id="invite-url"
            aria-label="Nội dung lịch trình"
            rows={7}
            readOnly
            value={url}
            onFocus={(e) => e.target.select()}
          />
        )}
        <button className="primary" onClick={copy}>
          <Copy size={17} /> {hosted ? 'Chép liên kết' : 'Chép nội dung'}
        </button>
        <button className="wallet-link" onClick={download}>
          <Download size={17} /> Tải lịch gửi nhóm (.txt)
        </button>
        {navigator.share && (
          <button className="wallet-link" onClick={send}>
            <Share2 size={17} /> Chia sẻ qua ứng dụng
          </button>
        )}
        {status && <p role="status">{status}</p>}
      </section>
    </Modal>
  )
}
export function SharedTrip({ trip, close }) {
  const { city, place, days, mode } = trip
  return (
    <div className="invite-page">
      <div className="invite-bar">
        <button className="brand" onClick={() => close()}>
          ĂnĐâu
        </button>
        <button onClick={() => close()}>Khám phá</button>
      </div>
      {trip.invalid ? (
        <section>
          <h2>Không đọc được lịch này</h2>
          <p>Liên kết có thể bị thiếu hoặc có điểm đã được gỡ. Hãy nhờ người gửi chia sẻ lại.</p>
          <button className="primary" onClick={() => close()}>
            Mở ĂnĐâu
          </button>
        </section>
      ) : (
        <>
          <div className="invite-cover">
            <span>
              <Share2 size={17} /> Lịch được chia sẻ
            </span>
            <h1>
              {cities[city]} · {days.length} ngày
            </h1>
            <b>
              {dateLabel(days[0].date)} · {modes[mode][0]}
            </b>
            {place && <p>Xuất phát từ {place.name}</p>}
          </div>
          <button
            className="wallet-link"
            onClick={() =>
              downloadFile(
                cities[city] + '-' + days[0].date + '.ics',
                'text/calendar',
                calendar(days),
              )
            }
          >
            <CalendarPlus size={18} /> Tải lịch .ics
          </button>
          {days.map((d, i) => {
            const routes = place
              ? dayRoutes(place, d.rows, mode)
              : d.rows.length
                ? dayRoutes(d.rows[0].stop, d.rows.slice(1), mode)
                : []
            return (
              <section key={d.date}>
                <h2>
                  Ngày {i + 1} · {dateLabel(d.date)}
                </h2>
                {!d.rows.length && <p>Chưa có điểm dừng.</p>}
                {d.rows.map(({ slot, label, at, stop }) => (
                  <div key={slot} className="invite-stop">
                    <time>{at}</time>
                    <div>
                      <small>
                        {label}
                        {stop.shop ? ' · ' + stop.name : ''}
                      </small>
                      <b>{nameOf(stop)}</b>
                      {stop.address && <small>{stop.address}</small>}
                    </div>
                    <a target="_blank" rel="noreferrer" href={directions(stop)}>
                      <MapPin size={16} /> Maps
                    </a>
                  </div>
                ))}
                <div className="travel-files">
                  {routes.map((r, i) => (
                    <a href={r.url} key={i} rel="noreferrer" target="_blank">
                      <Route size={17} />{' '}
                      {routes.length > 1 ? 'Chặng ' + (i + 1) : 'Xem tuyến trên Maps'}
                    </a>
                  ))}
                </div>
              </section>
            )
          })}
          <p>Giờ Việt Nam. Kiểm tra chi nhánh, giờ mở cửa và thành phần món ăn trước khi ghé.</p>
          <button className="primary" onClick={() => close(true)}>
            Tạo lịch trình của bạn
          </button>
        </>
      )}
    </div>
  )
}
export function TimeSheet({ day, Modal, close, apply }) {
  const [rows, edit] = useState(day.rows)
  const error = clockError(rows)
  return (
    <Modal title={'Giờ ghé · ' + dateLabel(day.date)} close={close}>
      <div className="calendar-sheet">
        <p>Giờ địa phương tại Việt Nam. Hãy chừa thời gian đi lại giữa các điểm.</p>
        {rows.map((r, i) => (
          <label key={r.id} className="clock-row">
            <Clock3 size={17} />
            <span>
              {r.label}
              <small>
                {duration(r)} phút{!r.stop ? ' · Chưa chọn' : ''}
              </small>
            </span>
            <input
              type="time"
              aria-label={'Giờ ' + r.label}
              value={r.at}
              required
              onChange={(e) =>
                edit(rows.map((x, j) => (i === j ? { ...x, at: e.target.value } : x)))
              }
            />
          </label>
        ))}
        {error && <p role="alert">{error}</p>}
        <button
          className="primary"
          disabled={!!error}
          onClick={() => apply(Object.fromEntries(rows.map((r) => [r.id, r.at])))}
        >
          <Check size={18} /> Áp dụng giờ mới
        </button>
      </div>
    </Modal>
  )
}
