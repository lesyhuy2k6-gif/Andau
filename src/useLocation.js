import { useEffect, useRef, useState } from 'react'
import { distance, locations } from './data.js'

export function pointLocation(point, type = 'pin') {
  const nearest = locations
    .flat()
    .reduce((a, b) => (distance(point, a.point) <= distance(point, b.point) ? a : b))
  return {
    point,
    city: nearest.city,
    name: type === 'gps' ? 'Vị trí của tôi' : 'Điểm đã ghim',
    type,
  }
}

// Geolocation has no AbortSignal. Ignore a late fix if the user has moved on.
export function useLocation(choose) {
  const current = useRef(0)
  const [loading, wait] = useState(false)
  const [error, msg] = useState('')
  useEffect(
    () => () => {
      current.current++
    },
    [],
  )
  function cancel() {
    current.current++
    wait(false)
    msg('')
  }
  function locate() {
    const id = ++current.current
    const fail = (err) => {
      if (id !== current.current) return
      wait(false)
      msg(
        err?.code === 1
          ? 'Chưa được phép truy cập vị trí. Bạn có thể chọn một địa điểm hoặc ghim trên bản đồ.'
          : 'Chưa xác định được vị trí. Hãy chọn một địa điểm hoặc thử lại.',
      )
    }
    if (!navigator.geolocation) return fail()
    wait(true)
    msg('')
    try {
      navigator.geolocation.getCurrentPosition(
        ({ coords }) => {
          if (id !== current.current) return
          wait(false)
          choose(pointLocation([coords.latitude, coords.longitude], 'gps'))
        },
        fail,
        { timeout: 10000, maximumAge: 60000, enableHighAccuracy: true },
      )
    } catch {
      fail()
    }
  }
  return { locate, loading, error, cancel }
}
