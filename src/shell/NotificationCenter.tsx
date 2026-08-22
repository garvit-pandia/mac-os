import { useEffect, useMemo, useState } from 'react'
import { monthMatrix, isToday } from '../logic/calendar'
import { useClock } from '../hooks/useClock'

export interface NotificationCenterProps {
  open: boolean
  onClose: () => void
}

type Notification = {
  id: string
  title: string
  body: string
  time: string
  appIcon: string
}

const DEFAULT_NOTIFICATIONS: Notification[] = [
  {
    id: 'welcome',
    title: 'Welcome to macOS Big Sur',
    body: 'This is an educational simulation. Click an app in the Dock to open a window.',
    time: 'now',
    appIcon: '/icons/finder.svg',
  },
  {
    id: 'finder-tip',
    title: 'Finder',
    body: 'New Folder created on Desktop. Try right-click → New Folder.',
    time: '9:41 AM',
    appIcon: '/icons/finder.svg',
  },
  {
    id: 'safari-tip',
    title: 'Safari',
    body: 'Start page with favorites and Big Sur article is ready.',
    time: '9:30 AM',
    appIcon: '/icons/safari.svg',
  },
]

const WEEKDAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa']

export default function NotificationCenter({ open, onClose }: NotificationCenterProps) {
  const { now } = useClock()
  const [notifications, setNotifications] = useState<Notification[]>(DEFAULT_NOTIFICATIONS)
  const [calDate, setCalDate] = useState(() => new Date())

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  const year = calDate.getFullYear()
  const month = calDate.getMonth()

  const matrix = useMemo(() => monthMatrix(year, month), [year, month])

  const monthLabel = useMemo(
    () => calDate.toLocaleDateString('en-US', { month: 'long', year: 'numeric' }),
    [calDate],
  )

  const timeStr = useMemo(
    () => now.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }),
    [now],
  )
  const dateStr = useMemo(
    () => now.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' }),
    [now],
  )

  const handleClear = () => setNotifications([])

  const handleDismiss = (id: string) => {
    setNotifications((prev) => prev.filter((n) => n.id !== id))
  }

  if (!open) return null

  return (
    <>
      <div
        className="overlay-backdrop"
        style={{ background: 'transparent', zIndex: 5999 }}
        onMouseDown={onClose}
        aria-hidden="true"
      />
      <div className="nc-panel" role="dialog" aria-label="Notification Center" onMouseDown={(e) => e.stopPropagation()}>
        {/* Header with close */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
          <div style={{ fontWeight: 700, fontSize: 13 }}>Notification Center</div>
          <button
            onClick={onClose}
            aria-label="Close Notification Center"
            style={{
              border: '0.5px solid var(--border-subtle)',
              background: 'var(--surface-card)',
              borderRadius: 6,
              padding: '4px 8px',
              cursor: 'pointer',
              fontSize: 11,
            }}
          >
            ✕
          </button>
        </div>

        {/* Date widget */}
        <div
          style={{
            background: 'var(--surface-card)',
            borderRadius: 10,
            padding: 12,
            border: '0.5px solid var(--border-subtle)',
          }}
        >
          <div style={{ fontSize: 28, fontWeight: 200, letterSpacing: '-0.02em', lineHeight: 1 }}>{timeStr}</div>
          <div style={{ fontSize: 12, opacity: 0.7, marginTop: 4 }}>{dateStr}</div>
        </div>

        {/* Weather widget — static */}
        <div
          style={{
            marginTop: 10,
            background: 'linear-gradient(135deg, #007aff 0%, #5ac8fa 100%)',
            color: '#fff',
            borderRadius: 10,
            padding: 12,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <div>
            <div style={{ fontSize: 11, opacity: 0.9, fontWeight: 600, letterSpacing: '0.02em' }}>San Francisco</div>
            <div style={{ fontSize: 22, fontWeight: 300, letterSpacing: '-0.02em', marginTop: 2 }}>72° Sunny</div>
            <div style={{ fontSize: 11, opacity: 0.85, marginTop: 2 }}>H: 78° L: 62°</div>
          </div>
          <div style={{ fontSize: 32, lineHeight: 1, opacity: 0.95 }} aria-hidden>
            ☀
          </div>
        </div>

        {/* Mini calendar */}
        <div
          style={{
            marginTop: 10,
            background: 'var(--surface-card)',
            borderRadius: 10,
            padding: 10,
            border: '0.5px solid var(--border-subtle)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
            <button
              aria-label="Previous month"
              onClick={() => setCalDate((d) => new Date(d.getFullYear(), d.getMonth() - 1, 1))}
              style={{
                border: '0.5px solid var(--border-subtle)',
                background: 'transparent',
                borderRadius: 6,
                width: 24,
                height: 24,
                display: 'grid',
                placeItems: 'center',
                cursor: 'pointer',
                fontSize: 12,
                color: 'var(--text-secondary)',
              }}
            >
              ‹
            </button>
            <div style={{ fontSize: 12, fontWeight: 600 }}>{monthLabel}</div>
            <button
              aria-label="Next month"
              onClick={() => setCalDate((d) => new Date(d.getFullYear(), d.getMonth() + 1, 1))}
              style={{
                border: '0.5px solid var(--border-subtle)',
                background: 'transparent',
                borderRadius: 6,
                width: 24,
                height: 24,
                display: 'grid',
                placeItems: 'center',
                cursor: 'pointer',
                fontSize: 12,
                color: 'var(--text-secondary)',
              }}
            >
              ›
            </button>
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(7, 1fr)',
              gap: 2,
              fontSize: 11,
              textAlign: 'center',
            }}
          >
            {WEEKDAYS.map((wd) => (
              <div key={wd} style={{ opacity: 0.45, fontWeight: 600, padding: '2px 0', fontSize: 10 }}>
                {wd}
              </div>
            ))}
            {matrix.map((row, rIdx) =>
              row.map((day, cIdx) => {
                const today = day !== null && isToday(year, month, day)
                return (
                  <div
                    key={`${rIdx}-${cIdx}`}
                    style={{
                      height: 24,
                      display: 'grid',
                      placeItems: 'center',
                      borderRadius: 6,
                      fontSize: 11,
                      background: today ? 'var(--accent)' : 'transparent',
                      color: today ? '#fff' : day === null ? 'transparent' : 'var(--text-primary)',
                      fontWeight: today ? 700 : 400,
                      opacity: day === null ? 0 : 1,
                      cursor: day !== null ? 'default' : 'default',
                    }}
                  >
                    {day ?? 1}
                  </div>
                )
              }),
            )}
          </div>
        </div>

        {/* Notifications */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: 12 }}>
          <div style={{ fontSize: 12, fontWeight: 600, opacity: 0.7 }}>Notifications</div>
          {notifications.length > 0 && (
            <button
              onClick={handleClear}
              style={{
                border: '0.5px solid var(--border-subtle)',
                background: 'var(--surface-card)',
                borderRadius: 6,
                padding: '3px 8px',
                cursor: 'pointer',
                fontSize: 11,
                color: 'var(--text-secondary)',
              }}
            >
              Clear
            </button>
          )}
        </div>

        <div style={{ marginTop: 8, display: 'flex', flexDirection: 'column', gap: 8 }}>
          {notifications.length === 0 ? (
            <div
              style={{
                background: 'var(--surface-card)',
                borderRadius: 10,
                padding: 16,
                border: '0.5px solid var(--border-subtle)',
                textAlign: 'center',
                color: 'var(--text-secondary)',
                fontSize: 12,
              }}
            >
              No new notifications
            </div>
          ) : (
            notifications.map((n) => (
              <div
                key={n.id}
                style={{
                  background: 'var(--surface-card)',
                  borderRadius: 10,
                  padding: 10,
                  border: '0.5px solid var(--border-subtle)',
                  display: 'flex',
                  gap: 10,
                }}
              >
                <img
                  src={n.appIcon}
                  alt=""
                  width={28}
                  height={28}
                  style={{ borderRadius: 6, flexShrink: 0, marginTop: 2 }}
                />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <div style={{ fontSize: 12, fontWeight: 600, flex: 1, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {n.title}
                    </div>
                    <span style={{ fontSize: 10, opacity: 0.5, whiteSpace: 'nowrap' }}>{n.time}</span>
                  </div>
                  <div style={{ fontSize: 11, opacity: 0.7, marginTop: 3, lineHeight: 1.4 }}>{n.body}</div>
                </div>
                <button
                  onClick={() => handleDismiss(n.id)}
                  aria-label={`Dismiss ${n.title}`}
                  style={{
                    border: 'none',
                    background: 'rgba(0,0,0,0.06)',
                    borderRadius: '50%',
                    width: 20,
                    height: 20,
                    display: 'grid',
                    placeItems: 'center',
                    cursor: 'pointer',
                    fontSize: 10,
                    color: 'var(--text-secondary)',
                    flexShrink: 0,
                  }}
                >
                  ✕
                </button>
              </div>
            ))
          )}
        </div>

        <div style={{ marginTop: 12, display: 'flex', justifyContent: 'flex-end' }}>
          <button
            onClick={onClose}
            style={{
              padding: '6px 10px',
              borderRadius: 6,
              border: '0.5px solid var(--border-subtle)',
              background: 'var(--surface-card)',
              cursor: 'pointer',
              fontSize: 12,
            }}
          >
            Close
          </button>
        </div>
      </div>
    </>
  )
}
