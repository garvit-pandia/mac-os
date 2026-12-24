import { useEffect, useState } from 'react'

function fmtTime(d: Date) {
  return d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true })
}

function fmtDate(d: Date) {
  return d.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })
}

// Big Sur's default menu-bar clock renders "Tue Nov 10 9:41 AM" — abbreviated
// weekday, abbreviated month, day, 12-hour time, no leading zero.
function fmtMenubar(d: Date) {
  const wd = d.toLocaleDateString('en-US', { weekday: 'short' })
  const mo = d.toLocaleDateString('en-US', { month: 'short' })
  return `${wd} ${mo} ${d.getDate()} ${fmtTime(d)}`
}

export function useClock() {
  const [now, setNow] = useState(() => new Date())
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000)
    return () => clearInterval(id)
  }, [])
  return {
    now,
    time: fmtTime(now),
    date: fmtDate(now),
    menubar: fmtMenubar(now),
    menubarFull: fmtMenubar(now),
  }
}
