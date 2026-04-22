const STEP = 50

function formatYear(y) {
  if (y < 0) return `기원전 ${-y}년`
  if (y === 0) return '0년'
  return `서기 ${y}년`
}

function tickLabel(y) {
  if (y < 0) return `BC ${-y}`
  if (y === 0) return '0'
  return `AD ${y}`
}

function percent(y, minYear, maxYear) {
  if (maxYear === minYear) return 0
  return ((y - minYear) / (maxYear - minYear)) * 100
}

export default function TimeSlider({ year, onChange, disabled, minYear, maxYear, ticks }) {
  return (
    <div className={`time-slider${disabled ? ' disabled' : ''}`}>
      <div className="slider-label">
        {disabled ? '지역 중심 · 모든 시기 표시 중' : formatYear(year)}
      </div>
      <div className="slider-row">
        <input
          type="range"
          min={minYear}
          max={maxYear}
          step={STEP}
          value={year}
          onChange={(e) => onChange(Number(e.target.value))}
          disabled={disabled}
        />
      </div>
      <div className="slider-ticks">
        {ticks.map((y) => (
          <div key={y} className="tick" style={{ left: `${percent(y, minYear, maxYear)}%` }}>
            <span className="tick-mark" />
            <span className="tick-text">{tickLabel(y)}</span>
          </div>
        ))}
      </div>
    </div>
  )
}
