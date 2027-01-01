import React, { useState, Suspense } from 'react'
import { Navigation, Plus, X, Map, ChevronRight, Users, Sparkles, Heart, Vote } from 'lucide-react'
import { modes } from './travel.js'
import { route } from './maps.js'
import { km } from './data.js'
import { meetingOptions, meetingPoints, pollResult } from './meeting.js'
import { Thumb } from './Journal'
import { Invitation, PairButton } from './Pair'
import './meet.css'

export function Tools({ show }) {
  return (
    <div className="homeTools">
      <PairButton show={show} />
      <button className="meetEntry" onClick={() => show('meet')}>
        <Users />
        <span>
          <b>Hẹn ở giữa</b>
          <small>Tìm điểm hẹn thuận đường cho cả nhóm</small>
        </span>
        <ChevronRight />
      </button>
      <button className="tasteEntry" onClick={() => show('taste')}>
        <Sparkles />
        <span>
          <b>Gợi ý theo gu</b>
          <small>Từ quán bạn lưu và đánh giá</small>
        </span>
        <ChevronRight />
      </button>
    </div>
  )
}

const defaults = { kind: 'food', budget: 0, minutes: 0, sort: 'fair', known: false }
const methods = { fair: 'Công bằng', sum: 'Tổng thời gian', cheap: 'Giá thấp' }
function Traveler({ index, points, member, update, remove }) {
  return (
    <div className="traveler">
      <span>{index + 1}</span>
      <select
        aria-label={'Xuất phát ' + (index + 1)}
        value={member.id}
        onChange={(e) => update({ ...member, id: +e.target.value })}
      >
        {points.map((p, i) => (
          <option key={i} value={i}>
            {p.name}
          </option>
        ))}
      </select>
      <select
        aria-label={'Phương tiện ' + (index + 1)}
        value={member.mode}
        onChange={(e) => update({ ...member, mode: e.target.value })}
      >
        {Object.entries(modes).map(([id, [name]]) => (
          <option key={id} value={id}>
            {name}
          </option>
        ))}
      </select>
      {remove && (
        <button aria-label={'Bỏ người ' + (index + 1)} onClick={remove}>
          <X size={17} />
        </button>
      )}
    </div>
  )
}

function Poll({ options, size, pick }) {
  const [votes, vote] = useState(() => Array(size).fill(''))
  const candidates = options.map((o) => o.food)
  const { counts, leaders, cast } = pollResult(candidates, votes)
  return (
    <details className="meetPoll">
      <summary>
        <Vote size={18} /> Bình chọn trên máy này · {cast}/{size}
      </summary>
      <small>
        Chuyền điện thoại cho từng người. Mỗi người một phiếu và có thể đổi ý. Đổi danh sách ứng
        viên sẽ xóa phiếu.
      </small>
      {votes.map((key, i) => (
        <label key={i}>
          Người {i + 1}
          <select
            aria-label={'Phiếu người ' + (i + 1)}
            value={key}
            onChange={(e) => vote(votes.map((v, j) => (i === j ? e.target.value : v)))}
          >
            <option value="">Chưa chọn</option>
            {candidates.map((f, n) => (
              <option key={f.key} value={f.key}>
                {n + 1}. {f.shop}
              </option>
            ))}
          </select>
        </label>
      ))}
      <div className="pollResult" role="status">
        {cast > 0 && (
          <small>
            {counts.map((c, i) => 'Quán ' + (i + 1) + ' · ' + c + ' phiếu').join('   /   ')}
          </small>
        )}
        {leaders.length > 1 && <b>Đang hòa phiếu. Cả nhóm có thể đổi lựa chọn.</b>}
        {leaders.length === 1 && (
          <button onClick={() => pick(leaders[0].key)}>
            {cast === size ? 'Được chọn' : 'Dẫn đầu'} · {leaders[0].shop}
            <ChevronRight size={17} />
          </button>
        )}
      </div>
    </details>
  )
}

function Legs({ item, MapView }) {
  const [map, setMap] = useState(false)
  const { food, legs, max } = item
  return (
    <>
      <div className="meetLegs">
        {legs.map(({ origin, d, time, mode }, i) => (
          <div key={i} className="meetLeg">
            <span>{i + 1}</span>
            <div>
              <b>{origin.name}</b>
              <div className="meetTrack">
                <i style={{ width: Math.max(4, (100 * time) / max) + '%' }} />
              </div>
              <small>
                {modes[mode][0]} · {km(d)} · ~{time} phút
              </small>
            </div>
            <a
              aria-label={'Chỉ đường cho người ' + (i + 1)}
              href={route([origin, food], mode)}
              target="_blank"
              rel="noreferrer"
            >
              <Navigation size={16} />
              Maps
            </a>
          </div>
        ))}
      </div>
      <button className="showMeetMap" aria-expanded={map} onClick={() => setMap(!map)}>
        <Map size={17} />
        {map ? 'Ẩn sơ đồ' : 'Xem sơ đồ nhóm'}
      </button>
      {map && (
        <div className="meetMap">
          <Suspense fallback={<p>Đang dựng sơ đồ…</p>}>
            <MapView
              place={{ ...food, name: food.shop }}
              mode="meet"
              items={legs.map(({ origin }, i) => ({
                ...origin,
                shop: origin.name,
                key: i + '-' + origin.point.join(','),
              }))}
            />
          </Suspense>
          <small>Chấm xanh là điểm hẹn. Đường nét đứt là đường thẳng.</small>
        </div>
      )}
    </>
  )
}

export default function Meet({
  Modal,
  close,
  show,
  place,
  prefs,
  saved,
  like,
  MapView,
  now,
  active,
}) {
  const points = meetingPoints(place)
  const [group, edit] = useState([
    { id: 0, mode: 'two-wheeler' },
    { id: 1, mode: 'two-wheeler' },
  ])
  const [settings, set] = useState(defaults)
  const [selected, pick] = useState('')
  const [offset, page] = useState(0)
  const members = group.map((g) => ({ ...g, origin: points[g.id] }))
  function update(nextGroup, nextSettings = settings) {
    edit(nextGroup)
    set(nextSettings)
    pick('')
    page(0)
  }
  function filter(key, value) {
    update(group, { ...settings, [key]: value })
  }
  const all = meetingOptions(members, prefs, { ...settings, now })
  const start = offset < all.length ? offset : 0
  const options = all.slice(start, start + 3)
  const chosen = options.find((o) => o.food.key === selected) || options[0]
  const food = chosen?.food
  const relaxTime =
    !chosen &&
    settings.minutes &&
    meetingOptions(members, prefs, { ...settings, minutes: 0, now }).length > 0
  const size = members.length
  const defaultPoint = points.findIndex((p, i) => !group.some((g) => g.id === i))
  return (
    <Modal title="Hẹn ở giữa" close={close} inactive={!active} cls="meetSheet">
      <div className="meetBody">
        <small>
          Chọn mốc gần từng người trong cùng khu vực. Mỗi người có thể đi một phương tiện khác nhau.
        </small>
        <div className="travelers">
          {group.map((member, index) => (
            <Traveler
              key={index}
              {...{ member, index, points }}
              update={(m) => update(group.map((g, i) => (i === index ? m : g)))}
              remove={size > 2 ? () => update(group.filter((g, i) => i !== index)) : null}
            />
          ))}
          {size < 4 && (
            <button
              className="addPerson"
              onClick={() =>
                update([...group, { id: Math.max(0, defaultPoint), mode: 'two-wheeler' }])
              }
            >
              <Plus size={16} />
              Thêm người
            </button>
          )}
        </div>
        <div className="meetSettings">
          <label>
            Mục đích
            <select
              aria-label="Mục đích hẹn"
              value={settings.kind}
              onChange={(e) => filter('kind', e.target.value)}
            >
              <option value="food">Ăn bữa</option>
              <option value="drink">Đồ uống</option>
              <option value="all">Tất cả</option>
            </select>
          </label>
          <label>
            Giá/người
            <select
              aria-label="Giá mỗi người"
              value={settings.budget}
              onChange={(e) => filter('budget', +e.target.value)}
            >
              {[0, 30, 50, 80, 100, 150, 250].map((n) => (
                <option key={n} value={n}>
                  {n ? '≤ ' + n + 'k' : 'Tùy ý'}
                </option>
              ))}
            </select>
          </label>
          <label>
            Thời gian đi
            <select
              aria-label="Thời gian đi tối đa"
              value={settings.minutes}
              onChange={(e) => filter('minutes', +e.target.value)}
            >
              {[0, 5, 10, 15, 20, 30, 45, 60].map((n) => (
                <option key={n} value={n}>
                  {n ? n + ' phút' : 'Tùy ý'}
                </option>
              ))}
            </select>
          </label>
        </div>
        <label className="tasteCheck">
          <input
            type="checkbox"
            checked={settings.known}
            onChange={(e) => filter('known', e.target.checked)}
          />{' '}
          Chỉ quán có dữ liệu đang mở
        </label>
        <div className="meetMethods">
          {Object.entries(methods).map(([key, name]) => (
            <button
              key={key}
              aria-pressed={settings.sort === key}
              onClick={() => filter('sort', key)}
            >
              {name}
            </button>
          ))}
        </div>
        <small>
          {settings.sort === 'fair'
            ? 'Rút ngắn thời gian của người đi lâu nhất.'
            : settings.sort === 'sum'
              ? 'Ưu tiên tổng số phút di chuyển thấp nhất.'
              : 'Ưu tiên mức giá tối đa thấp nhất.'}{' '}
          Giữ khẩu vị của bạn, tìm trong cả khu vực.
        </small>
        {!chosen ? (
          <div className="tasteEmpty" role="status">
            Chưa có quán phù hợp với tất cả điều kiện.
            <button
              className="greenAction"
              onClick={() =>
                relaxTime ? filter('minutes', 0) : update(group, { ...defaults, kind: 'all' })
              }
            >
              {relaxTime ? 'Bỏ giới hạn thời gian' : 'Xem mọi loại quán, giữ khẩu vị'}
            </button>
            <small>Nếu vẫn không có kết quả, hãy kiểm tra Khẩu vị ở trang chủ.</small>
          </div>
        ) : (
          <>
            <div className="meetCount">
              <b>
                {start + 1}–{start + options.length} / {all.length} quán
              </b>
              {all.length > 3 && (
                <button
                  onClick={() => {
                    pick('')
                    page(start + 3 >= all.length ? 0 : start + 3)
                  }}
                >
                  {start + 3 >= all.length ? 'Về đầu' : 'Xem nhóm khác'}
                  <ChevronRight size={15} />
                </button>
              )}
            </div>
            <div className="meetPicks">
              {options.map(({ food: f, max, total }, i) => (
                <button key={f.key} aria-pressed={food.key === f.key} onClick={() => pick(f.key)}>
                  <span>{i + 1}</span>
                  <div>
                    <b>{f.shop}</b>
                    <small>
                      {f.name} · {f.min}–{f.max}k
                    </small>
                  </div>
                  <div>
                    <b>~{max} phút</b>
                    <small>Tổng {total} phút</small>
                  </div>
                </button>
              ))}
            </div>
            <small>
              Cột phải là thời gian lâu nhất và tổng của {size} người. Tính theo đường thẳng, chưa
              tính giao thông.
            </small>
            {options.length > 1 && (
              <Poll
                key={JSON.stringify([group, options.map((o) => o.food.key)])}
                {...{ options, size, pick }}
              />
            )}
            <section className="meetChoice">
              <div className="meetName">
                <button
                  onClick={() => show({ ...food, fromMeet: true, fromChat: members[0].origin })}
                >
                  <Thumb f={food} />
                  <span>
                    <b>{food.shop}</b>
                    <small>{food.address} · Xem chi tiết ↗</small>
                  </span>
                </button>
                <button
                  className="meetHeart"
                  aria-label={'Lưu ' + food.shop}
                  aria-pressed={saved.includes(food.key)}
                  onClick={() => like(food)}
                >
                  <Heart size={18} fill={saved.includes(food.key) ? 'currentColor' : 'none'} />
                </button>
              </div>
              <div className="meetTotal">
                <b>
                  {food.min * size}–{food.max * size}k / {size} người
                </b>
                <small>
                  {chosen.open === true ? 'Trong giờ theo dữ liệu' : 'Chưa rõ giờ mở cửa'} · Hỏi lại
                  quán trước khi đi.
                </small>
              </div>
              <Legs item={chosen} MapView={MapView} />
              <small>
                Đi bộ 4 km/h, xe máy 22 km/h, ô tô 25 km/h. Nút Maps của mỗi người gửi mốc đó cho
                Google. Lời rủ chỉ gồm quán và chi phí.
              </small>
              <div className="pairBox">
                <Invitation
                  key={food.key + ':' + size}
                  plan={{ stops: [food], min: food.min, max: food.max }}
                  party={size}
                  place={members[0].origin}
                  noRoute
                />
              </div>
            </section>
          </>
        )}
      </div>
    </Modal>
  )
}
