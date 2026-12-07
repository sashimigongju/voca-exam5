import { useEffect, useRef, useState } from 'react'

export default function RangePicker({ entries, names, onChange }) {
  const [mode, setMode] = useState('range')
  const anchor = useRef(null)
  const dragging = useRef(false)
  const touchStart = useRef(null)

  useEffect(() => {
    const stop = () => { dragging.current = false }
    window.addEventListener('pointerup', stop)
    window.addEventListener('pointercancel', stop)
    return () => {
      window.removeEventListener('pointerup', stop)
      window.removeEventListener('pointercancel', stop)
    }
  }, [])

  function selectRange(start, end) {
    onChange(entries.slice(Math.min(start, end), Math.max(start, end) + 1).map(entry => entry.name))
  }

  function startDrag(event, index) {
    if (mode !== 'range' || event.button !== 0 || event.pointerType === 'touch') return
    if (!event.shiftKey || anchor.current === null) anchor.current = index
    dragging.current = true
    selectRange(anchor.current, index)
  }

  function selectEndpoint(index) {
    if (touchStart.current === null) {
      touchStart.current = index
      selectRange(index, index)
    } else {
      selectRange(touchStart.current, index)
      touchStart.current = null
    }
  }

  return (
    <>
      <div className="mode-toggle" role="group" aria-label="선택 방식">
        {[['range', '연속 범위'], ['individual', '개별 선택']].map(([value, label]) => (
          <button key={value} type="button" className="mode-toggle-button" aria-pressed={mode === value}
            onClick={() => { setMode(value); touchStart.current = null; anchor.current = null }}>
            {label}
          </button>
        ))}
      </div>
      {mode === 'range' && <p className="touch-range-hint">시작 범위와 끝 범위를 차례로 눌러 주세요.</p>}
      <div className="day-list" aria-label="출제 범위">
        {entries.map((entry, index) => {
          const checked = names.includes(entry.name)
          return (
            <label key={entry.name} className={`day-option${checked ? ' selected' : ''}`}
              onPointerDown={event => startDrag(event, index)}
              onPointerEnter={() => { if (dragging.current) selectRange(anchor.current, index) }}
              onPointerUp={event => {
                if (mode === 'range' && event.pointerType === 'touch') selectEndpoint(index)
              }}>
              <input type="checkbox" aria-label={entry.name} checked={checked}
                onChange={() => {
                  if (mode === 'individual') onChange(checked ? names.filter(name => name !== entry.name) : [...names, entry.name])
                }}
                onKeyDown={event => {
                  if (mode === 'range' && (event.key === ' ' || event.key === 'Enter')) {
                    event.preventDefault()
                    selectEndpoint(index)
                  }
                }} />
              <span className="day-option-name">{entry.name}</span>
              <span className="day-option-count">{entry.words.length.toLocaleString('ko-KR')}개</span>
            </label>
          )
        })}
      </div>
    </>
  )
}
