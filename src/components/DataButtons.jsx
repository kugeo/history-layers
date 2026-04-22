export default function DataButtons({
  onExport,
  onImport,
  onReset,
  onExportImage,
  exportingImage,
  canEdit,
}) {
  function handleFile(e) {
    const file = e.target.files?.[0]
    if (file) onImport(file)
    e.target.value = ''
  }

  return (
    <div className="data-buttons">
      <button onClick={onExportImage} type="button" disabled={exportingImage}>
        {exportingImage ? '저장 중…' : '이미지 저장'}
      </button>
      {canEdit && (
        <>
          <button onClick={onExport} type="button">JSON 내보내기</button>
          <label className="file-btn">
            JSON 불러오기
            <input type="file" accept=".json,application/json" onChange={handleFile} hidden />
          </label>
          <button onClick={onReset} type="button" className="danger">샘플로 초기화</button>
        </>
      )}
    </div>
  )
}
