import { useState } from 'react'
import { useClock } from '../hooks/useClock'
import { WALLPAPER_SRC } from '../os/types'
import type { WallpaperId } from '../os/types'

export default function LockScreen({
  wallpaper,
  onUnlock,
}: {
  wallpaper: WallpaperId
  onUnlock: () => void
}) {
  const { time, date } = useClock()
  const [pw, setPw] = useState('')
  const [shake, setShake] = useState(false)

  const unlock = () => {
    // any password (including empty) unlocks — this is a simulator
    if (pw.trim().length === 0) {
      // still allow empty unlock on explicit button press
    }
    onUnlock()
  }

  const onKeyDown: React.KeyboardEventHandler<HTMLInputElement> = (e) => {
    if (e.key === 'Enter') {
      // simulate a tiny shake if you want to require non-empty, but we allow any
      if (pw.length === 0 && false) {
        setShake(true)
        setTimeout(() => setShake(false), 500)
      } else unlock()
    }
    if (e.key === 'Escape') onUnlock()
  }

  return (
    <div className="lock-screen" onClick={(e) => {
      // click background focuses input, not unlock (need explicit action)
      if ((e.target as HTMLElement).classList.contains('lock-screen') || (e.target as HTMLElement).classList.contains('lock-bg')) {
        document.getElementById('lock-pw')?.focus()
      }
    }}>
      <div className="lock-bg" style={{ backgroundImage: `url(${WALLPAPER_SRC[wallpaper]})` }} />
      <div className="lock-top-clock">
        <div className="lock-time">{time}</div>
        <div className="lock-date">{date}</div>
      </div>
      <div className="lock-center">
        <div className="lock-avatar">G</div>
        <div className="lock-name">Garvit</div>
        <div className="lock-pw-row" style={shake ? { animation: 'shake 0.4s ease' } as React.CSSProperties : undefined}>
          <input
            id="lock-pw"
            className="lock-pw"
            type="password"
            placeholder="Enter Password"
            value={pw}
            onChange={(e) => setPw(e.target.value)}
            onKeyDown={onKeyDown}
            autoFocus
          />
          <button className="lock-go" onClick={unlock} aria-label="Unlock">
            →
          </button>
        </div>
        <div className="lock-hint">Press Enter or click → to unlock · Esc to skip</div>
      </div>
      <div className="lock-bottom">
        <span onClick={onUnlock}>Sleep</span>
        <span onClick={onUnlock}>Restart</span>
        <span onClick={onUnlock}>Shut Down</span>
      </div>
      <style>{`@keyframes shake{0%,100%{transform:translateX(0)}20%{transform:translateX(-6px)}40%{transform:translateX(6px)}60%{transform:translateX(-4px)}80%{transform:translateX(4px)}}`}</style>
    </div>
  )
}
