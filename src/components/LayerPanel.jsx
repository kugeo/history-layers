function formatRange(start, end) {
  const s = start < 0 ? `BC${-start}` : `AD${start}`
  const e = end < 0 ? `BC${-end}` : `AD${end}`
  return `${s} – ${e}`
}

export default function LayerPanel({
  dynasties,
  enabled,
  onToggle,
  onToggleAll,
  onFocus,
  onDelete,
  onAddClick,
  onEdit,
  onEditCities,
  onEditInfo,
  editingId,
  editingCitiesId,
  colors,
  currentYear,
  mode,
  canEdit,
}) {
  const anyEditing = !!editingId || !!editingCitiesId
  return (
    <aside className="layer-panel">
      <div className="panel-header">
        <h2>왕조 레이어</h2>
        <p className="panel-hint">체크박스로 표시 여부, 이름 클릭으로 해당 시기로 이동.</p>
        <div className="panel-buttons">
          {canEdit && (
            <button type="button" className="add-dynasty-btn" onClick={onAddClick}>
              + 새 왕조
            </button>
          )}
          <button type="button" className="toggle-all-btn" onClick={onToggleAll}>
            전체 선택/해제
          </button>
        </div>
      </div>
      <ul>
        {dynasties.map((d) => {
          const inRange =
            mode === 'diachronic' ||
            (currentYear >= d.startYear && currentYear <= d.endYear)
          const isEditing = editingId === d.id
          const classes = [
            inRange ? 'in-range' : 'out-range',
            isEditing ? 'editing' : '',
          ]
            .filter(Boolean)
            .join(' ')
          return (
            <li key={d.id} className={classes}>
              <label className="row-check" title="표시/숨김">
                <input
                  type="checkbox"
                  checked={enabled[d.id]}
                  onChange={() => onToggle(d.id)}
                />
                <span className="swatch" style={{ background: colors[d.id] }} />
              </label>
              <button
                type="button"
                className="name-btn"
                onClick={() => onFocus(d)}
                title={`${d.name} 시기로 이동 (${formatRange(d.startYear, d.endYear)})`}
              >
                <span className="name">{d.name}</span>
                <span className="years">{formatRange(d.startYear, d.endYear)}</span>
              </button>
              {canEdit && (
                <span className="row-actions">
                  <button
                    type="button"
                    className="info-btn"
                    onClick={() => onEditInfo(d)}
                    disabled={anyEditing}
                    title={`${d.name} 정보 수정 (이름·연도·수도)`}
                    aria-label={`${d.name} 정보 수정`}
                  >
                    ✏️
                  </button>
                  <button
                    type="button"
                    className="edit-btn"
                    onClick={() => onEdit(d)}
                    disabled={anyEditing}
                    title={`${d.name} 영토 편집`}
                    aria-label={`${d.name} 영토 편집`}
                  >
                    🗺️
                  </button>
                  <button
                    type="button"
                    className="cities-btn"
                    onClick={() => onEditCities(d)}
                    disabled={anyEditing}
                    title={`${d.name} 도시 추가/삭제`}
                    aria-label={`${d.name} 도시 편집`}
                  >
                    📍
                  </button>
                  <button
                    type="button"
                    className="delete-btn"
                    onClick={() => {
                      if (confirm(`"${d.name}"을(를) 삭제할까요?`)) onDelete(d.id)
                    }}
                    disabled={anyEditing}
                    title={`${d.name} 삭제`}
                    aria-label={`${d.name} 삭제`}
                  >
                    ×
                  </button>
                </span>
              )}
            </li>
          )
        })}
      </ul>
    </aside>
  )
}
