import { useMemo, useRef, useState, useEffect } from 'react'
import { MapContainer, TileLayer, Polygon, Tooltip, CircleMarker, useMap } from 'react-leaflet'
import 'leaflet/dist/leaflet.css'
import '@geoman-io/leaflet-geoman-free'
import '@geoman-io/leaflet-geoman-free/dist/leaflet-geoman.css'
import L from 'leaflet'
import markerIcon2x from 'leaflet/dist/images/marker-icon-2x.png'
import markerIcon from 'leaflet/dist/images/marker-icon.png'
import markerShadow from 'leaflet/dist/images/marker-shadow.png'
import { sampleDynasties, colorFor } from './data/dynasties'
import TimeSlider from './components/TimeSlider'
import LayerPanel from './components/LayerPanel'
import DataButtons from './components/DataButtons'
import SearchBox from './components/SearchBox'
import AddDynastyForm from './components/AddDynastyForm'
import './App.css'

function MapFlyTo({ target }) {
  const map = useMap()
  useEffect(() => {
    if (target) {
      map.flyTo([target.lat, target.lng], target.zoom ?? 6, { duration: 1.2 })
    }
  }, [target, map])
  return null
}

// 오른쪽 버튼 드래그로 지도 이동 (편집 중에도 작동)
function RightDragPan() {
  const map = useMap()
  useEffect(() => {
    const container = map.getContainer()
    let dragging = false
    let lastX = 0
    let lastY = 0

    function onDown(e) {
      if (e.button !== 2) return
      dragging = true
      lastX = e.clientX
      lastY = e.clientY
      container.style.cursor = 'grabbing'
    }
    function onMove(e) {
      if (!dragging) return
      const dx = e.clientX - lastX
      const dy = e.clientY - lastY
      lastX = e.clientX
      lastY = e.clientY
      map.panBy([-dx, -dy], { animate: false })
    }
    function onUp(e) {
      if (e.button !== 2) return
      dragging = false
      container.style.cursor = ''
    }
    function onContext(e) {
      e.preventDefault()
    }

    container.addEventListener('mousedown', onDown)
    window.addEventListener('mousemove', onMove)
    window.addEventListener('mouseup', onUp)
    container.addEventListener('contextmenu', onContext)

    return () => {
      container.removeEventListener('mousedown', onDown)
      window.removeEventListener('mousemove', onMove)
      window.removeEventListener('mouseup', onUp)
      container.removeEventListener('contextmenu', onContext)
    }
  }, [map])
  return null
}

delete L.Icon.Default.prototype._getIconUrl
L.Icon.Default.mergeOptions({
  iconRetinaUrl: markerIcon2x,
  iconUrl: markerIcon,
  shadowUrl: markerShadow,
})

const MIDDLE_EAST_CENTER = [33, 45]
const DEFAULT_ZOOM = 4
const STORAGE_KEY = 'historylayers:data:v1'
const DATA_VERSION = 1

const IS_VIEW_ONLY = import.meta.env.VITE_VIEW_ONLY === 'true'

function loadDynasties() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return sampleDynasties
    const parsed = JSON.parse(raw)
    if (Array.isArray(parsed?.dynasties)) return parsed.dynasties
    return sampleDynasties
  } catch {
    return sampleDynasties
  }
}

function App() {
  const [dynasties, setDynasties] = useState(loadDynasties)
  const [year, setYear] = useState(-500)
  const [mode, setMode] = useState('synchronic')
  const [enabled, setEnabled] = useState(() =>
    Object.fromEntries(dynasties.map((d) => [d.id, true]))
  )
  const [flyTarget, setFlyTarget] = useState(null)
  const [panelOpen, setPanelOpen] = useState(true)
  const [showAddForm, setShowAddForm] = useState(false)
  const [editInfoId, setEditInfoId] = useState(null)
  const [editingId, setEditingId] = useState(null)
  const [editingCitiesId, setEditingCitiesId] = useState(null)
  const [exportingImage, setExportingImage] = useState(false)
  const [map, setMap] = useState(null)
  const editLayerRef = useRef(null)

  const editingCitiesDynasty = editingCitiesId
    ? dynasties.find((d) => d.id === editingCitiesId)
    : null

  const editInfoDynasty = editInfoId
    ? dynasties.find((d) => d.id === editInfoId)
    : null

  const editingDynasty = editingId
    ? dynasties.find((d) => d.id === editingId)
    : null

  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ version: DATA_VERSION, dynasties })
      )
    } catch {
      // localStorage 용량 초과나 비활성 브라우저 환경은 무시
    }
  }, [dynasties])

  // 왕조 목록이 바뀌면 체크 상태도 동기화 (새 왕조는 기본 on, 삭제된 건 제거)
  useEffect(() => {
    setEnabled((prev) => {
      const next = {}
      for (const d of dynasties) {
        next[d.id] = prev[d.id] ?? true
      }
      return next
    })
  }, [dynasties])

  const colors = useMemo(
    () => Object.fromEntries(dynasties.map((d, i) => [d.id, colorFor(i)])),
    [dynasties]
  )

  const yearRange = useMemo(() => {
    if (dynasties.length === 0) {
      return { minYear: -1000, maxYear: 2000, ticks: [-1000, 0, 1000, 2000] }
    }
    const rawMin = Math.min(...dynasties.map((d) => d.startYear))
    const rawMax = Math.max(...dynasties.map((d) => d.endYear))
    const minYear = Math.floor(rawMin / 50) * 50
    const maxYear = Math.ceil(rawMax / 50) * 50
    const ticks = []
    const tickStart = Math.ceil(minYear / 1000) * 1000
    for (let y = tickStart; y <= maxYear; y += 1000) {
      ticks.push(y)
    }
    return { minYear, maxYear, ticks }
  }, [dynasties])

  useEffect(() => {
    if (year < yearRange.minYear) setYear(yearRange.minYear)
    else if (year > yearRange.maxYear) setYear(yearRange.maxYear)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [yearRange.minYear, yearRange.maxYear])

  const visible = dynasties
    .filter((d) => {
      if (d.id === editingId) return false
      if (!enabled[d.id]) return false
      if (mode === 'diachronic') return true
      return year >= d.startYear && year <= d.endYear
    })
    .sort((a, b) => a.startYear - b.startYear)

  function toggle(id) {
    setEnabled((prev) => ({ ...prev, [id]: !prev[id] }))
  }

  function toggleAll() {
    const allOn = dynasties.every((d) => enabled[d.id])
    setEnabled(Object.fromEntries(dynasties.map((d) => [d.id, !allOn])))
  }

  function focusDynasty(d) {
    const mid = Math.round((d.startYear + d.endYear) / 2 / 50) * 50
    setYear(mid)
    setMode('synchronic')
    setEnabled((prev) => ({ ...prev, [d.id]: true }))
  }

  function handlePickCity({ city, dynasty }) {
    focusDynasty(dynasty)
    setFlyTarget({ lat: city.lat, lng: city.lng, zoom: 6, t: Date.now() })
  }

  function deleteDynasty(id) {
    setDynasties((prev) => prev.filter((d) => d.id !== id))
  }

  function addDynasty(newDynasty) {
    setDynasties((prev) => [...prev, newDynasty])
    setEnabled((prev) => ({ ...prev, [newDynasty.id]: true }))
  }

  function updateDynasty(updated) {
    setDynasties((prev) =>
      prev.map((d) => (d.id === updated.id ? updated : d))
    )
  }

  function startEdit(dynasty) {
    setEditingCitiesId(null)
    setEditingId(dynasty.id)
    setEnabled((prev) => ({ ...prev, [dynasty.id]: true }))
  }

  function startEditCities(dynasty) {
    setEditingId(null)
    setEditingCitiesId(dynasty.id)
    setEnabled((prev) => ({ ...prev, [dynasty.id]: true }))
  }

  function finishEditCities() {
    setEditingCitiesId(null)
  }

  function addCity(dynastyId, city) {
    setDynasties((prev) =>
      prev.map((d) =>
        d.id === dynastyId
          ? { ...d, cities: [...(d.cities || []), city] }
          : d
      )
    )
  }

  function removeCity(dynastyId, cityIndex) {
    setDynasties((prev) =>
      prev.map((d) =>
        d.id === dynastyId
          ? { ...d, cities: (d.cities || []).filter((_, i) => i !== cityIndex) }
          : d
      )
    )
  }

  function finishEdit() {
    const layer = editLayerRef.current
    let coords = []
    if (layer) {
      const latlngs = layer.getLatLngs()
      const ring = Array.isArray(latlngs[0]) ? latlngs[0] : latlngs
      coords = ring.map((ll) => [ll.lat, ll.lng])
    }
    setDynasties((prev) =>
      prev.map((d) => (d.id === editingId ? { ...d, polygon: coords } : d))
    )
    setEditingId(null)
  }

  function cancelEdit() {
    setEditingId(null)
  }

  useEffect(() => {
    if (!map || !editingId) return
    const dynasty = dynasties.find((d) => d.id === editingId)
    if (!dynasty) return

    // 전역 snap 옵션 끄기 (다른 왕조 폴리곤 선/점에 자동으로 붙는 현상 방지)
    map.pm.setGlobalOptions({ snappable: false, allowSelfIntersection: false })

    let layer = null
    if (dynasty.polygon && dynasty.polygon.length >= 3) {
      layer = L.polygon(dynasty.polygon, {
        color: '#fbbf24',
        fillColor: '#fbbf24',
        fillOpacity: 0.2,
        weight: 2,
        dashArray: '6,6',
      }).addTo(map)
      layer.pm.enable({ allowSelfIntersection: false, snappable: false })
      try {
        map.fitBounds(layer.getBounds(), { padding: [40, 40] })
      } catch {
        // 빈 bounds 방어
      }
    }
    editLayerRef.current = layer

    map.pm.addControls({
      position: 'topright',
      drawPolygon: true,
      drawMarker: false,
      drawCircle: false,
      drawCircleMarker: false,
      drawRectangle: false,
      drawPolyline: false,
      drawText: false,
      editMode: true,
      dragMode: false,
      cutPolygon: false,
      removalMode: true,
      rotateMode: false,
    })

    function onCreate(e) {
      if (editLayerRef.current && editLayerRef.current !== e.layer) {
        try {
          editLayerRef.current.pm.disable()
          map.removeLayer(editLayerRef.current)
        } catch {
          // 이미 제거된 경우 무시
        }
      }
      editLayerRef.current = e.layer
      e.layer.setStyle({
        color: '#fbbf24',
        fillColor: '#fbbf24',
        fillOpacity: 0.2,
        weight: 2,
        dashArray: '6,6',
      })
      e.layer.pm.enable({ allowSelfIntersection: false, snappable: false })
    }
    function onRemove(e) {
      if (editLayerRef.current === e.layer) {
        editLayerRef.current = null
      }
    }
    map.on('pm:create', onCreate)
    map.on('pm:remove', onRemove)

    return () => {
      // 모든 Geoman 편집/그리기 모드 종료 (vertex 마커 정리)
      try {
        map.pm.disableGlobalEditMode()
        map.pm.disableGlobalRemovalMode()
        map.pm.disableDraw()
      } catch {
        // 일부 상태에서 메서드가 없을 수 있어 방어
      }
      map.pm.removeControls()
      map.off('pm:create', onCreate)
      map.off('pm:remove', onRemove)
      if (editLayerRef.current) {
        try {
          editLayerRef.current.pm.disable()
          map.removeLayer(editLayerRef.current)
        } catch {
          // 이미 제거된 경우 무시
        }
        editLayerRef.current = null
      }
    }
    // editingId 바뀔 때만 재실행; dynasties 전체에 의존하지 않음 (편집 중 원본 변동 금지)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [map, editingId])

  useEffect(() => {
    if (!map || !editingCitiesId) return
    const targetId = editingCitiesId

    function onMapClick(e) {
      const name = prompt('도시 이름을 입력하세요:')
      if (!name || !name.trim()) return
      const isCapital = confirm('수도(★)로 표시할까요?')
      addCity(targetId, {
        name: name.trim(),
        lat: e.latlng.lat,
        lng: e.latlng.lng,
        isCapital,
      })
    }

    map.on('click', onMapClick)
    return () => {
      map.off('click', onMapClick)
    }
  }, [map, editingCitiesId])

  function handleExport() {
    const payload = { version: DATA_VERSION, dynasties }
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json',
    })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `historylayers-${new Date().toISOString().slice(0, 10)}.json`
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
  }

  function handleImport(file) {
    const reader = new FileReader()
    reader.onload = () => {
      try {
        const parsed = JSON.parse(reader.result)
        if (!Array.isArray(parsed?.dynasties)) {
          alert('JSON 형식이 올바르지 않습니다. (dynasties 배열이 필요)')
          return
        }
        setDynasties(parsed.dynasties)
        alert(`${parsed.dynasties.length}개 왕조를 불러왔습니다.`)
      } catch {
        alert('JSON 파일을 읽을 수 없습니다.')
      }
    }
    reader.readAsText(file)
  }

  function handleReset() {
    if (!confirm('현재 데이터를 모두 지우고 샘플 데이터로 되돌릴까요?')) return
    setDynasties(sampleDynasties)
  }

  async function handleExportImage() {
    if (!map || exportingImage) return
    setExportingImage(true)
    try {
      const html2canvas = (await import('html2canvas')).default
      const container = map.getContainer()
      const canvas = await html2canvas(container, {
        useCORS: true,
        backgroundColor: '#ffffff',
        scale: 2,
        logging: false,
      })
      await new Promise((resolve) => {
        canvas.toBlob((blob) => {
          if (!blob) {
            resolve()
            return
          }
          const url = URL.createObjectURL(blob)
          const a = document.createElement('a')
          a.href = url
          a.download = `historylayers-map-${new Date().toISOString().slice(0, 10)}.png`
          document.body.appendChild(a)
          a.click()
          document.body.removeChild(a)
          URL.revokeObjectURL(url)
          resolve()
        }, 'image/png')
      })
    } catch (err) {
      console.error(err)
      alert('이미지 저장에 실패했습니다. 콘솔을 확인해주세요.')
    } finally {
      setExportingImage(false)
    }
  }

  return (
    <div className="app">
      <header className="top-bar">
        <button
          type="button"
          className={`panel-toggle${panelOpen ? ' active' : ''}`}
          onClick={() => setPanelOpen((v) => !v)}
          title={panelOpen ? '왕조 패널 닫기' : '왕조 패널 열기'}
          aria-label="왕조 레이어 패널 토글"
        >
          ☰
        </button>

        <h1>HistoryLayers</h1>
        <span className="subtitle">역사 학습용 중첩 지도 · MVP</span>

        <SearchBox
          dynasties={dynasties}
          onPickDynasty={focusDynasty}
          onPickCity={handlePickCity}
        />

        <DataButtons
          onExport={handleExport}
          onImport={handleImport}
          onReset={handleReset}
          onExportImage={handleExportImage}
          exportingImage={exportingImage}
          canEdit={!IS_VIEW_ONLY}
        />

        <div className="mode-toggle">
          <button
            className={mode === 'synchronic' ? 'active' : ''}
            onClick={() => setMode('synchronic')}
            title="선택한 시점에 공존한 세력을 본다"
          >
            시대별
          </button>
          <button
            className={mode === 'diachronic' ? 'active' : ''}
            onClick={() => setMode('diachronic')}
            title="같은 땅을 거쳐간 모든 세력을 시대 무관하게 겹쳐본다"
          >
            지역 중심
          </button>
        </div>
      </header>

      {editingId && editingDynasty && (
        <div className="edit-banner">
          <span className="edit-label">
            영토 편집 중: <strong>{editingDynasty.name}</strong>
          </span>
          <span className="edit-hint">
            지도 오른쪽 도구로 점을 그리거나 드래그해서 모양을 수정하세요.
          </span>
          <button type="button" className="primary" onClick={finishEdit}>
            저장
          </button>
          <button type="button" onClick={cancelEdit}>취소</button>
        </div>
      )}

      {editingCitiesId && editingCitiesDynasty && (
        <div className="edit-banner cities">
          <span className="edit-label">
            도시 편집 중: <strong>{editingCitiesDynasty.name}</strong>
          </span>
          <span className="edit-hint">
            빈 지도를 클릭하면 도시 추가 · 기존 점을 클릭하면 삭제.
          </span>
          <button type="button" className="primary" onClick={finishEditCities}>
            완료
          </button>
        </div>
      )}

      <div className="workspace">
        {panelOpen && (
          <LayerPanel
            dynasties={dynasties}
            enabled={enabled}
            onToggle={toggle}
            onToggleAll={toggleAll}
            onFocus={focusDynasty}
            onDelete={deleteDynasty}
            onAddClick={() => setShowAddForm(true)}
            onEdit={startEdit}
            onEditCities={startEditCities}
            onEditInfo={(d) => setEditInfoId(d.id)}
            editingId={editingId}
            editingCitiesId={editingCitiesId}
            colors={colors}
            currentYear={year}
            mode={mode}
            canEdit={!IS_VIEW_ONLY}
          />
        )}

        <main className="map-area">
          <MapContainer
            ref={setMap}
            center={MIDDLE_EAST_CENTER}
            zoom={DEFAULT_ZOOM}
            style={{ height: '100%', width: '100%' }}
          >
            <TileLayer
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; <a href="https://carto.com/attributions">CARTO</a>'
              url="https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png"
              subdomains="abcd"
              crossOrigin="anonymous"
            />
            <MapFlyTo target={flyTarget} />
            <RightDragPan />

            {visible.map((d) => (
              <Polygon
                key={d.id}
                positions={d.polygon}
                pathOptions={{
                  color: colors[d.id],
                  fillColor: colors[d.id],
                  fillOpacity: 0.3,
                  weight: 2,
                }}
              >
                <Tooltip sticky>
                  <strong>{d.name}</strong>
                  <br />
                  {d.startYear} ~ {d.endYear}
                  <br />
                  수도: {d.capital}
                </Tooltip>
              </Polygon>
            ))}

            {visible.flatMap((d) =>
              (d.cities || []).map((city, cityIndex) => (
                <CircleMarker
                  key={`${d.id}-${city.name}-${cityIndex}`}
                  center={[city.lat, city.lng]}
                  radius={city.isCapital ? 5 : 3.5}
                  bubblingMouseEvents={false}
                  pathOptions={{
                    color: editingCitiesId === d.id ? '#f59e0b' : '#ffffff',
                    weight: editingCitiesId === d.id ? 2 : 1.5,
                    fillColor: city.isCapital ? '#111827' : '#4b5563',
                    fillOpacity: 1,
                  }}
                  eventHandlers={
                    editingCitiesId === d.id
                      ? {
                          click: () => {
                            if (confirm(`"${city.name}"을(를) 삭제할까요?`)) {
                              removeCity(d.id, cityIndex)
                            }
                          },
                        }
                      : undefined
                  }
                >
                  <Tooltip
                    permanent
                    direction="top"
                    offset={[0, 2]}
                    className="city-label"
                  >
                    {city.name}{city.isCapital ? ' ★' : ''}
                  </Tooltip>
                </CircleMarker>
              ))
            )}
          </MapContainer>
        </main>
      </div>

      <TimeSlider
        year={year}
        onChange={setYear}
        disabled={mode === 'diachronic'}
        minYear={yearRange.minYear}
        maxYear={yearRange.maxYear}
        ticks={yearRange.ticks}
      />

      {showAddForm && !IS_VIEW_ONLY && (
        <AddDynastyForm
          onAdd={addDynasty}
          onClose={() => setShowAddForm(false)}
        />
      )}

      {editInfoDynasty && !IS_VIEW_ONLY && (
        <AddDynastyForm
          initial={editInfoDynasty}
          onAdd={updateDynasty}
          onClose={() => setEditInfoId(null)}
        />
      )}
    </div>
  )
}

export default App
