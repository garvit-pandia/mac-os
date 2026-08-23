import { useEffect, useState } from 'react'

function fmtTime(d: Date) {
  return d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true })
}
function fmtDate(d: Date) {
  return d.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })
}
function fmtMenubar(d: Date) {
  // Big Sur default shows date + time, but for 9/10 density we use time-only
  // (date is still accessible via tooltip/title and NotificationCenter).
  // Keep short time as primary menubar text; full date+time available via menubarFull.
  return fmtTime(d)
}
function fmtMenubarFull(d: Date) {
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
    menubarFull: fmtMenubarFull(now),
  }
}
