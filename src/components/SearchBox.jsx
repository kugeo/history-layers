import { useState } from 'react'

function formatRange(start, end) {
  const s = start < 0 ? `BC${-start}` : `AD${start}`
  const e = end < 0 ? `BC${-end}` : `AD${end}`
  return `${s} – ${e}`
}

export default function SearchBox({ dynasties, onPickDynasty, onPickCity }) {
  const [q, setQ] = useState('')
  const [open, setOpen] = useState(false)

  const query = q.trim().toLowerCase()
  const dynastyHits = query
    ? dynasties.filter((d) => d.name.toLowerCase().includes(query))
    : []
  const cityHits = query
    ? dynasties.flatMap((d) =>
        (d.cities || [])
          .filter((c) => c.name.toLowerCase().includes(query))
          .map((c) => ({ city: c, dynasty: d }))
      )
    : []

  const hasResults = dynastyHits.length > 0 || cityHits.length > 0

  function pickDynasty(d) {
    onPickDynasty(d)
    setQ('')
    setOpen(false)
  }
  function pickCity(city, dynasty) {
    onPickCity({ city, dynasty })
    setQ('')
    setOpen(false)
  }

  return (
    <div className="search-box">
      <input
        type="search"
        placeholder="왕조·도시 검색"
        value={q}
        onChange={(e) => {
          setQ(e.target.value)
          setOpen(true)
        }}
        onFocus={() => setOpen(true)}
        onBlur={() => setTimeout(() => setOpen(false), 150)}
      />
      {open && query && (
        <div className="search-dropdown">
          {!hasResults && <div className="search-empty">검색 결과 없음</div>}
          {dynastyHits.length > 0 && (
            <div className="search-group">
              <div className="search-group-label">왕조</div>
              {dynastyHits.map((d) => (
                <button
                  key={d.id}
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => pickDynasty(d)}
                >
                  <span className="search-main">{d.name}</span>
                  <span className="search-sub">{formatRange(d.startYear, d.endYear)}</span>
                </button>
              ))}
            </div>
          )}
          {cityHits.length > 0 && (
            <div className="search-group">
              <div className="search-group-label">도시</div>
              {cityHits.map(({ city, dynasty }, i) => (
                <button
                  key={`${dynasty.id}-${city.name}-${i}`}
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => pickCity(city, dynasty)}
                >
                  <span className="search-main">
                    {city.name}{city.isCapital ? ' ★' : ''}
                  </span>
                  <span className="search-sub">{dynasty.name}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
