import { useEffect, useMemo, useRef, useState } from 'react'
import { monthMatrix, isToday } from '../logic/calendar'
import { useClock } from '../hooks/useClock'

export interface NotificationCenterProps {
  open: boolean
  onClose: () => void
}

type Notification = {
  id: string
  app: string
  title: string
  body: string
  time: string
  appIcon: string
}

const DEFAULT_NOTIFICATIONS: Notification[] = [
  {
    id: 'welcome',
    app: 'Finder',
    title: 'Welcome to macOS Big Sur',
    body: 'This is an educational simulation. Click an app in the Dock to open a window.',
    time: 'now',
    appIcon: '/icons/finder.svg',
  },
  {
    id: 'finder-tip',
    app: 'Finder',
    title: 'New Folder created on Desktop',
    body: 'Try right-click → New Folder to make another one.',
    time: '9:41 AM',
    appIcon: '/icons/finder.svg',
  },
  {
    id: 'safari-tip',
    app: 'Safari',
    title: 'Start page is ready',
    body: 'Favorites and the Big Sur article are available in Safari.',
    time: '9:30 AM',
    appIcon: '/icons/safari.svg',
  },
]

const WEEKDAYS = ['S', 'M', 'T', 'W', 'T', 'F', 'S']

export default function NotificationCenter({ open, onClose }: NotificationCenterProps) {
  const { now } = useClock()
  const [notifications, setNotifications] = useState<Notification[]>(DEFAULT_NOTIFICATIONS)
  const [calDate, setCalDate] = useState(() => new Date())
  const [selectedDay, setSelectedDay] = useState<number | null>(null)
  const [editingWidgets, setEditingWidgets] = useState(false)
  const [showCalendar, setShowCalendar] = useState(true)
  const [showWeather, setShowWeather] = useState(true)
  const onCloseRef = useRef(onClose)

  useEffect(() => {
    onCloseRef.current = onClose
  }, [onClose])

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCloseRef.current()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open])

  // Keep the two menu-bar panels mutually exclusive even when opened by keyboard.
  useEffect(() => {
    if (open) window.dispatchEvent(new CustomEvent('shell-overlay-open', { detail: 'notification-center' }))
  }, [open])

  useEffect(() => {
    if (!open) return
    const onOtherOpen = (e: Event) => {
      if ((e as CustomEvent<string>).detail !== 'notification-center') onCloseRef.current()
    }
    window.addEventListener('shell-overlay-open', onOtherOpen as EventListener)
    return () => window.removeEventListener('shell-overlay-open', onOtherOpen as EventListener)
  }, [open])

  const year = calDate.getFullYear()
  const month = calDate.getMonth()
  const matrix = useMemo(() => monthMatrix(year, month), [year, month])
  const monthName = useMemo(
    () => calDate.toLocaleDateString('en-US', { month: 'long' }),
    [calDate],
  )
  const monthLabel = monthName.toUpperCase()
  const fullDate = useMemo(
    () => now.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' }),
    [now],
  )

  if (!open) return null

  const shiftMonth = (delta: number) => {
    setCalDate((d) => new Date(d.getFullYear(), d.getMonth() + delta, 1))
    setSelectedDay(null)
  }

  const openCalendarOn = (day: number) => {
    setSelectedDay(day)
    window.dispatchEvent(new CustomEvent('open-app', { detail: { appId: 'calendar' } }))
    onClose()
  }

  return (
    <>
      <div
        className="overlay-backdrop"
        style={{ background: 'transparent', zIndex: 5999 }}
        onPointerDown={(e) => {
          e.stopPropagation()
          onClose()
        }}
        aria-hidden="true"
      />
      <div
        className="nc-panel"
        role="dialog"
        aria-label="Notification Center"
        onPointerDown={(e) => e.stopPropagation()}
        onMouseDown={(e) => e.stopPropagation()}
      >
        <div className="nc-date">{fullDate}</div>

        {notifications.length > 0 ? (
          <div className="nc-stack">
            {notifications.map((n) => (
              <div className="nc-notification" key={n.id}>
                <div className="nc-notification-head">
                  <img className="nc-app-icon" src={n.appIcon} alt="" width={34} height={34} />
                  <span className="nc-app-name">{n.app.toUpperCase()}</span>
                  <span className="nc-time">{n.time}</span>
                </div>
                <div className="nc-notification-title">{n.title}</div>
                <div className="nc-notification-body">{n.body}</div>
                <button
                  className="nc-dismiss"
                  onClick={() => setNotifications((prev) => prev.filter((x) => x.id !== n.id))}
                  aria-label={`Dismiss ${n.title}`}
                  title="Dismiss"
                >
                  ✕
                </button>
              </div>
            ))}
          </div>
        ) : (
          <div
            style={{
              fontSize: 11,
              color: 'var(--text-secondary)',
              textAlign: 'center',
              padding: '6px 0',
            }}
          >
            No new notifications
          </div>
        )}

        {editingWidgets && (
          <div
            id="nc-widget-gallery"
            style={{
              background: 'var(--surface-card)',
              borderRadius: 16,
              padding: 12,
              boxShadow: '0 2px 10px rgba(0, 0, 0, 0.07)',
              display: 'flex',
              flexDirection: 'column',
              gap: 8,
            }}
          >
            <div
              style={{
                fontSize: 11,
                fontWeight: 700,
                letterSpacing: '0.04em',
                color: 'var(--text-secondary)',
              }}
            >
              WIDGETS
            </div>
            {[
              {
                key: 'calendar',
                label: 'Calendar',
                shown: showCalendar,
                setShown: setShowCalendar,
              },
              {
                key: 'weather',
                label: 'Weather',
                shown: showWeather,
                setShown: setShowWeather,
              },
            ].map((w) => (
              <div
                key={w.key}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 8,
                }}
              >
                <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-primary)' }}>
                  {w.label}
                </span>
                <button
                  type="button"
                  aria-label={`${w.shown ? 'Remove' : 'Add'} ${w.label} widget`}
                  aria-pressed={w.shown}
                  onClick={() => w.setShown((v) => !v)}
                  style={{
                    border: 'none',
                    borderRadius: 999,
                    padding: '3px 10px',
                    fontSize: 11,
                    fontWeight: 600,
                    fontFamily: 'inherit',
                    cursor: 'pointer',
                    background: w.shown ? 'rgba(120, 120, 128, 0.18)' : 'var(--accent)',
                    color: w.shown ? 'var(--text-primary)' : 'var(--text-on-accent)',
                  }}
                >
                  {w.shown ? 'Remove' : 'Add'}
                </button>
              </div>
            ))}
          </div>
        )}

        {showCalendar && (
          <div className="nc-widget nc-widget-calendar">
            <div className="nc-cal-head">
              <span className="nc-cal-month" aria-live="polite" title={`${monthName} ${year}`}>
                {monthLabel}
              </span>
              <span className="nc-cal-nav">
                <button
                  type="button"
                  aria-label="Previous month"
                  onClick={() => shiftMonth(-1)}
                >
                  ‹
                </button>
                <button
                  type="button"
                  aria-label="Next month"
                  onClick={() => shiftMonth(1)}
                >
                  ›
                </button>
              </span>
            </div>
            <div className="nc-cal-grid">
              {WEEKDAYS.map((wd, i) => (
                <div className="nc-cal-wd" key={`${wd}-${i}`}>
                  {wd}
                </div>
              ))}
              {matrix.map((row, rIdx) =>
                row.map((day, cIdx) => {
                  if (day === null) {
                    return (
                      <div
                        key={`${rIdx}-${cIdx}`}
                        className="nc-cal-day is-empty"
                        aria-hidden="true"
                      />
                    )
                  }
                  const today = isToday(year, month, day)
                  const selected = selectedDay === day
                  return (
                    <button
                      key={`${rIdx}-${cIdx}`}
                      type="button"
                      className={`nc-cal-day${today ? ' is-today' : ''}${selected ? ' is-selected' : ''}`}
                      aria-label={`${monthName} ${day}, ${year}${today ? ', today' : ''}. Open Calendar.`}
                      aria-pressed={selected}
                      title="Open Calendar"
                      onClick={() => openCalendarOn(day)}
                      style={{
                        border: 'none',
                        padding: 0,
                        fontFamily: 'inherit',
                        fontSize: 11,
                        lineHeight: '22px',
                        height: 22,
                        width: '100%',
                        borderRadius: '50%',
                        cursor: 'pointer',
                        background: today ? '#ff3b30' : selected ? 'var(--accent)' : 'transparent',
                        color: today || selected ? '#fff' : 'var(--text-primary)',
                        fontWeight: today || selected ? 600 : 400,
                      }}
                    >
                      {day}
                    </button>
                  )
                }),
              )}
            </div>
          </div>
        )}

        {showWeather && (
          <div className="nc-widget nc-widget-weather">
            <div>
              <div className="nc-weather-city">San Francisco</div>
              <div className="nc-weather-temp">72°</div>
              <div className="nc-weather-cond">Sunny</div>
            </div>
            <div className="nc-weather-range">
              <div>H: 78°</div>
              <div>L: 62°</div>
            </div>
          </div>
        )}

        {!showCalendar && !showWeather && !editingWidgets && (
          <div
            style={{
              fontSize: 11,
              color: 'var(--text-secondary)',
              textAlign: 'center',
              padding: '4px 0',
            }}
          >
            Widgets hidden. Use Edit Widgets to add them back.
          </div>
        )}

        <button
          className="nc-edit-widgets"
          onClick={() => setEditingWidgets((v) => !v)}
          aria-expanded={editingWidgets}
          aria-controls={editingWidgets ? 'nc-widget-gallery' : undefined}
        >
          {editingWidgets ? 'Done' : 'Edit Widgets'}
        </button>
      </div>
    </>
  )
}
