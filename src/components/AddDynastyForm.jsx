import { useEffect, useState } from 'react'

export default function AddDynastyForm({ onAdd, onClose, initial = null }) {
  const isEdit = Boolean(initial)

  const [name, setName] = useState(initial?.name ?? '')
  const [capital, setCapital] = useState(initial?.capital ?? '')
  const [startYear, setStartYear] = useState(
    initial ? String(Math.abs(initial.startYear)) : ''
  )
  const [startEra, setStartEra] = useState(
    initial ? (initial.startYear < 0 ? 'BC' : 'AD') : 'BC'
  )
  const [endYear, setEndYear] = useState(
    initial ? String(Math.abs(initial.endYear)) : ''
  )
  const [endEra, setEndEra] = useState(
    initial ? (initial.endYear < 0 ? 'BC' : 'AD') : 'BC'
  )
  const [error, setError] = useState('')

  useEffect(() => {
    function onKey(e) {
      if (e.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [onClose])

  function submit(e) {
    e.preventDefault()
    const trimmedName = name.trim()
    if (!trimmedName) {
      setError('왕조명을 입력하세요.')
      return
    }
    const startNum = Number(startYear)
    const endNum = Number(endYear)
    if (startYear === '' || endYear === '' || !Number.isFinite(startNum) || !Number.isFinite(endNum)) {
      setError('연도를 숫자로 입력하세요.')
      return
    }
    const start = startEra === 'BC' ? -Math.abs(startNum) : Math.abs(startNum)
    const end = endEra === 'BC' ? -Math.abs(endNum) : Math.abs(endNum)
    if (start > end) {
      setError('시작 연도가 종료 연도보다 이후입니다.')
      return
    }

    if (isEdit) {
      onAdd({
        ...initial,
        name: trimmedName,
        startYear: start,
        endYear: end,
        capital: capital.trim(),
      })
    } else {
      onAdd({
        id: `custom-${Date.now()}`,
        name: trimmedName,
        startYear: start,
        endYear: end,
        capital: capital.trim(),
        polygon: [],
        cities: [],
      })
    }
    onClose()
  }

  return (
    <div className="modal-overlay" onClick={onClose}>
      <form
        className="modal-card"
        onClick={(e) => e.stopPropagation()}
        onSubmit={submit}
      >
        <h2>{isEdit ? '왕조 정보 수정' : '새 왕조 추가'}</h2>

        <label>
          이름 *
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="예: 티무르 제국"
            autoFocus
          />
        </label>

        <div className="year-row">
          <label className="year-field">
            시작 연도
            <div className="year-input">
              <select
                value={startEra}
                onChange={(e) => setStartEra(e.target.value)}
              >
                <option value="BC">BC</option>
                <option value="AD">AD</option>
              </select>
              <input
                type="number"
                min="0"
                value={startYear}
                onChange={(e) => setStartYear(e.target.value)}
                placeholder="예: 1370"
              />
            </div>
          </label>

          <label className="year-field">
            종료 연도
            <div className="year-input">
              <select
                value={endEra}
                onChange={(e) => setEndEra(e.target.value)}
              >
                <option value="BC">BC</option>
                <option value="AD">AD</option>
              </select>
              <input
                type="number"
                min="0"
                value={endYear}
                onChange={(e) => setEndYear(e.target.value)}
                placeholder="예: 1507"
              />
            </div>
          </label>
        </div>

        <label>
          수도 (선택)
          <input
            type="text"
            value={capital}
            onChange={(e) => setCapital(e.target.value)}
            placeholder="예: 사마르칸트"
          />
        </label>

        {error && <div className="form-error">{error}</div>}

        {!isEdit && (
          <p className="form-hint">
            추가한 후 지도에서 🗺️ 버튼으로 영토를 그릴 수 있습니다.
          </p>
        )}

        <div className="modal-actions">
          <button type="button" onClick={onClose}>취소</button>
          <button type="submit" className="primary">
            {isEdit ? '저장' : '추가'}
          </button>
        </div>
      </form>
    </div>
  )
}
