import { mediaUrl } from './hosting.js'
import { useEffect, useRef, useState } from 'react'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { km, mapBounds } from './data'

export default function MapView({
  place,
  items = [],
  onPick,
  onOpen,
  radius,
  spots = [],
  mode,
  onSpot,
}) {
  const el = useRef()
  const [failed, setFailed] = useState(false)
  const callbacks = useRef()
  callbacks.current = { onOpen, onPick, onSpot }
  const points = JSON.stringify([
    place.point,
    radius,
    mode,
    place.name,
    spots.map((p) => p.name),
    items.map((i) => i.key),
  ])
  useEffect(() => {
    setFailed(false)
    const map = L.map(el.current, {
      scrollWheelZoom: false,
      zoomAnimation: false,
      fadeAnimation: false,
      zoomSnap: 0.1,
    }).setView(place.point, 15)
    map.attributionControl.setPrefix(false)
    // Keep a local street map beneath the online tiles in case the tile server is unavailable.
    const bounds =
      [
        [
          [18.32, 105.88],
          [18.365, 105.925],
        ],
        [
          [16.46, 107.572],
          [16.482, 107.605],
        ],
        [
          [16.056, 108.205],
          [16.078, 108.238],
        ],
      ][place.city] || mapBounds[place.city]
    const pane = map.createPane('local')
    pane.style.zIndex = 150
    if (L.latLngBounds(bounds).pad(0.2).contains(place.point))
      L.imageOverlay(mediaUrl('/map' + place.city + '.svg'), bounds, { pane: 'local' }).addTo(map)
    const tiles = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
    }).addTo(map)
    let loaded = false
    tiles.on('tileerror', () => {
      if (!loaded) setFailed(true)
    })
    tiles.on('tileload', () => {
      loaded = true
      setFailed(false)
    })
    const plain = (value) => {
      const el = document.createElement('span')
      el.textContent = value
      return el
    }
    const icon = (text) =>
      L.divIcon({
        className: 'pin ' + (text ? '' : 'origin'),
        html: '<span><i>' + text + '</i></span>',
        iconSize: [32, 32],
        iconAnchor: [16, 32],
      })
    const start = L.marker(place.point, {
      icon: icon(''),
      draggable: !!onPick,
      zIndexOffset: 500,
      title: place.name,
    }).addTo(map)
    start.bindTooltip(plain(place.name), { direction: 'top', offset: [0, -34] })
    if (onPick) {
      function pick(latlng) {
        start.setLatLng(latlng)
        callbacks.current.onPick([latlng.lat, latlng.lng])
      }
      map.on('click', (e) => pick(e.latlng))
      start.on('dragend', () => pick(start.getLatLng()))
    } else if (mode === 'trip' || mode === 'history' || mode === 'meet') {
      const coords = [place.point, ...items.map((f) => f.point)]
      if (mode === 'history') map.removeLayer(start)
      else if (mode === 'meet') {
        items.forEach((f) =>
          L.polyline([place.point, f.point], {
            color: '#d95624',
            weight: 3,
            dashArray: '6 8',
            interactive: false,
          }).addTo(map),
        )
      } else
        L.polyline(coords, {
          color: '#d95624',
          weight: 3.5,
          dashArray: '6 8',
          lineCap: 'round',
          interactive: false,
        }).addTo(map)
      items.forEach((f, i) => {
        const pin = L.marker(f.point, { icon: icon(i + 1), title: f.shop }).addTo(map)
        pin.bindTooltip(plain(i + 1 + '. ' + f.shop), { direction: 'top', offset: [0, -30] })
        pin.on('click', () => callbacks.current.onOpen?.(f))
      })
      map.fitBounds(L.latLngBounds(mode === 'history' ? coords.slice(1) : coords), {
        padding: [40, 48],
        maxZoom: 16,
        animate: false,
      })
    } else {
      items.forEach((f, i) => {
        L.marker(f.point, { icon: icon(i + 1), title: f.shop })
          .addTo(map)
          .bindTooltip(f.name + ' · ' + km(f.d), { direction: 'top', offset: [0, -34] })
          .on('click', () => callbacks.current.onOpen?.(f))
      })
      const ring = L.circle(place.point, {
        radius: radius * 1000,
        weight: 2,
        color: '#f55823',
        fillOpacity: 0.065,
        dashArray: '6 5',
        interactive: false,
      }).addTo(map)
      for (const spot of spots) {
        L.marker(spot.point, {
          icon: L.divIcon({
            className: 'sightIcon',
            html: '<span>★</span>',
            iconSize: [24, 24],
            iconAnchor: [12, 12],
          }),
          title: spot.name,
          zIndexOffset: mode === 'spots' ? 360 : -100,
        })
          .addTo(map)
          .bindTooltip(plain(spot.name + ' · ' + km(spot.d)))
          .on('click', () => callbacks.current.onSpot(spot))
      }
      map.fitBounds(ring.getBounds(), { padding: [14, 14], maxZoom: 17, animate: false })
    }
    const observer = new ResizeObserver(() => map.invalidateSize())
    observer.observe(el.current)
    return () => {
      observer.disconnect()
      map.remove()
    }
  }, [points])
  return (
    <div className="mapbox">
      <div ref={el} className="map" />
      {failed && <div className="tile-error">Bản đồ dự phòng · Chỉ hiển thị khu vực trung tâm</div>}
    </div>
  )
}
