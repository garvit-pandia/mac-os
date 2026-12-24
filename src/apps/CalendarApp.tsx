import { useMemo, useState } from 'react'
import { daysInMonth, isToday, monthMatrix } from '../logic/calendar'

export interface CalendarAppProps {
  windowId?: string
}

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
const MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
]

export default function CalendarApp({ windowId: _windowId }: CalendarAppProps) {
  void _windowId
  const now = new Date()
  const [year, setYear] = useState(now.getFullYear())
  const [month, setMonth] = useState(now.getMonth())
  const [selected, setSelected] = useState<number | null>(now.getDate())

  const matrix = useMemo(() => monthMatrix(year, month), [year, month])

  const shiftMonth = (delta: number) => {
    let nextMonth = month + delta
    let nextYear = year
    if (nextMonth < 0) {
      nextMonth = 11
      nextYear -= 1
    } else if (nextMonth > 11) {
      nextMonth = 0
      nextYear += 1
    }
    setMonth(nextMonth)
    setYear(nextYear)
    setSelected((day) => (day === null ? null : Math.min(day, daysInMonth(nextYear, nextMonth))))
  }

  const goPrev = () => shiftMonth(-1)

  const goNext = () => shiftMonth(1)

  const goToday = () => {
    const d = new Date()
    setYear(d.getFullYear())
    setMonth(d.getMonth())
    setSelected(d.getDate())
  }

  return (
    <div
      style={{
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        background: 'var(--surface-card)',
        color: 'var(--text-primary)',
        overflow: 'hidden',
      }}
    >
      {/* Header */}
      <div className="calendar-head" style={{ flexShrink: 0 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <button
            aria-label="Previous month"
            onClick={goPrev}
            style={{
              width: 28,
              height: 28,
              borderRadius: 6,
              border: '0.5px solid var(--border-subtle)',
              background: 'var(--surface-card)',
              cursor: 'pointer',
              display: 'grid',
              placeItems: 'center',
              fontSize: 14,
              color: 'var(--text-primary)',
            }}
          >
            ‹
          </button>
          <button
            aria-label="Next month"
            onClick={goNext}
            style={{
              width: 28,
              height: 28,
              borderRadius: 6,
              border: '0.5px solid var(--border-subtle)',
              background: 'var(--surface-card)',
              cursor: 'pointer',
              display: 'grid',
              placeItems: 'center',
              fontSize: 14,
              color: 'var(--text-primary)',
            }}
          >
            ›
          </button>
          <div style={{ fontSize: 14, fontWeight: 600, marginLeft: 6, letterSpacing: '-0.01em' }}>
            {MONTHS[month]} {year}
          </div>
        </div>
        <button
          onClick={goToday}
          style={{
            padding: '4px 10px',
            borderRadius: 6,
            border: '0.5px solid var(--border-subtle)',
            background: 'var(--surface-card)',
            cursor: 'pointer',
            fontSize: 11,
            fontWeight: 600,
            color: 'var(--text-primary)',
          }}
        >
          Today
        </button>
      </div>

      {/* Weekdays row */}
      <div
        aria-hidden
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(7, 1fr)',
          gap: 1,
          background: 'var(--border-subtle)',
          borderTop: '0.5px solid var(--border-subtle)',
          borderBottom: '0.5px solid var(--border-subtle)',
          flexShrink: 0,
        }}
      >
        {WEEKDAYS.map((wd) => (
          <div
            key={wd}
            style={{
              background: 'var(--surface-titlebar)',
              padding: '6px 4px',
              textAlign: 'center',
              fontSize: 10,
              fontWeight: 600,
              letterSpacing: '0.04em',
              opacity: 0.62,
              color: 'var(--text-secondary)',
            }}
          >
            {wd}
          </div>
        ))}
      </div>

      {/* Grid */}
      <div style={{ flex: 1, overflow: 'auto', background: 'var(--border-subtle)' }} className="thin-scroll">
        <div className="calendar-grid">
          {matrix.flatMap((row, rIdx) =>
            row.map((day, cIdx) => {
              const key = `${rIdx}-${cIdx}`
              if (day === null) {
                return (
                  <div
                    key={key}
                    className="calendar-cell"
                    aria-hidden
                    style={{
                      background: 'var(--surface-card)',
                      opacity: 0.42,
                    }}
                  />
                )
              }
              const today = isToday(year, month, day)
              const isSelected = selected === day
              return (
                <div
                  key={key}
                  role="button"
                  tabIndex={0}
                  aria-label={`${MONTHS[month]} ${day}, ${year}${today ? ' today' : ''}${isSelected ? ' selected' : ''}`}
                  aria-pressed={isSelected}
                  onClick={() => setSelected(day)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') setSelected(day)
                  }}
                  className={`calendar-cell${today ? ' today' : ''}`}
                  style={
                    isSelected
                      ? {
                          background: 'var(--accent)',
                          color: '#fff',
                          fontWeight: 600,
                          boxShadow: 'inset 0 0 0 1px rgba(0,0,0,0.06)',
                        }
                      : today
                        ? undefined
                        : { background: 'var(--surface-card)' }
                  }
                >
                  <div
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      width: 22,
                      height: 22,
                      borderRadius: '50%',
                      background: isSelected ? 'rgba(255,255,255,0.18)' : today ? 'var(--accent)' : 'transparent',
                      color: isSelected ? '#fff' : today ? '#fff' : 'var(--text-primary)',
                      fontSize: 12,
                      fontWeight: today || isSelected ? 600 : 400,
                      lineHeight: 1,
                    }}
                  >
                    {day}
                  </div>
                </div>
              )
            }),
          )}
        </div>
      </div>

      {/* Footer info */}
      <div
        style={{
          padding: '8px 12px',
          borderTop: '0.5px solid var(--border-subtle)',
          background: 'var(--surface-titlebar)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          fontSize: 11,
          color: 'var(--text-secondary)',
          flexShrink: 0,
        }}
      >
        <span>
          {selected !== null ? `${MONTHS[month]} ${selected}, ${year}` : 'No date selected'}
          {selected !== null && isToday(year, month, selected) ? ' • Today' : ''}
        </span>
        <span style={{ opacity: 0.55, fontSize: 10 }}>{WEEKDAYS[new Date(year, month, selected ?? 1).getDay()] ?? ''}</span>
      </div>
    </div>
  )
}
