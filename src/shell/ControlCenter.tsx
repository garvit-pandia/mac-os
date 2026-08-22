import { useEffect } from 'react'
import { useSystem } from '../os/SystemContext'

export interface ControlCenterProps {
  open: boolean
  onClose: () => void
}

export default function ControlCenter({ open, onClose }: ControlCenterProps) {
  const { wifi, bluetooth, dnd, brightness, volume, setWifi, setBluetooth, setDnd, setBrightness, setVolume } = useSystem()

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  if (!open) return null

  return (
    <>
      <div
        className="overlay-backdrop"
        style={{ background: 'transparent', zIndex: 5999 }}
        onMouseDown={onClose}
        aria-hidden="true"
      />
      <div className="cc-panel" role="dialog" aria-label="Control Center" onMouseDown={(e) => e.stopPropagation()}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
          <div style={{ fontWeight: 700, fontSize: 13 }}>Control Center</div>
          <button
            onClick={onClose}
            aria-label="Close Control Center"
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

        {/* Row 1: Wi-Fi + Bluetooth */}
        <div className="cc-row">
          <div
            className={`cc-tile${wifi ? ' active' : ''}`}
            role="button"
            tabIndex={0}
            aria-pressed={wifi}
            aria-label={`Wi-Fi ${wifi ? 'on' : 'off'}`}
            onClick={() => setWifi(!wifi)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault()
                setWifi(!wifi)
              }
            }}
            style={{ cursor: 'pointer' }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <span style={{ fontSize: 16, lineHeight: 1 }}>{wifi ? '◉' : '◎'}</span>
              <div>
                <div className="cc-label">Wi-Fi</div>
                <div style={{ fontSize: 11, opacity: wifi ? 0.9 : 0.65 }}>{wifi ? 'Home5G' : 'Off'}</div>
              </div>
            </div>
          </div>
          <div
            className={`cc-tile${bluetooth ? ' active' : ''}`}
            role="button"
            tabIndex={0}
            aria-pressed={bluetooth}
            aria-label={`Bluetooth ${bluetooth ? 'on' : 'off'}`}
            onClick={() => setBluetooth(!bluetooth)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault()
                setBluetooth(!bluetooth)
              }
            }}
            style={{ cursor: 'pointer' }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <span style={{ fontSize: 14, lineHeight: 1 }}>◈</span>
              <div>
                <div className="cc-label">Bluetooth</div>
                <div style={{ fontSize: 11, opacity: bluetooth ? 0.9 : 0.65 }}>{bluetooth ? 'On' : 'Off'}</div>
              </div>
            </div>
          </div>
        </div>

        {/* Row 2: AirDrop + Focus */}
        <div className="cc-row">
          <div className="cc-tile" role="button" tabIndex={0} aria-label="AirDrop" style={{ cursor: 'default', opacity: 0.92 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <span style={{ fontSize: 14, lineHeight: 1 }}>◍</span>
              <div>
                <div className="cc-label">AirDrop</div>
                <div style={{ fontSize: 11, opacity: 0.6 }}>Contacts Only</div>
              </div>
            </div>
          </div>
          <div
            className={`cc-tile${dnd ? ' active' : ''}`}
            role="button"
            tabIndex={0}
            aria-pressed={dnd}
            aria-label={`Focus ${dnd ? 'on' : 'off'}`}
            onClick={() => setDnd(!dnd)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault()
                setDnd(!dnd)
              }
            }}
            style={{ cursor: 'pointer' }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <span style={{ fontSize: 14, lineHeight: 1 }}>{dnd ? '☾' : '○'}</span>
              <div>
                <div className="cc-label">Focus</div>
                <div style={{ fontSize: 11, opacity: dnd ? 0.9 : 0.65 }}>{dnd ? 'Do Not Disturb' : 'Off'}</div>
              </div>
            </div>
          </div>
        </div>

        {/* Row 3: Display & Sound sliders */}
        <div className="cc-row">
          <div className="cc-tile" style={{ flex: 1 }}>
            <div className="cc-label">Display</div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <span aria-hidden style={{ fontSize: 12, opacity: 0.7 }}>
                ☀
              </span>
              <input
                className="cc-slider"
                type="range"
                min={20}
                max={100}
                value={brightness}
                onChange={(e) => setBrightness(Number(e.target.value))}
                aria-label="Display brightness"
              />
            </div>
            <div style={{ fontSize: 10, opacity: 0.6, textAlign: 'right' }}>{brightness}%</div>
          </div>
          <div className="cc-tile" style={{ flex: 1 }}>
            <div className="cc-label">Sound</div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <span aria-hidden style={{ fontSize: 12, opacity: 0.7 }}>
                ♪
              </span>
              <input
                className="cc-slider"
                type="range"
                min={0}
                max={100}
                value={volume}
                onChange={(e) => setVolume(Number(e.target.value))}
                aria-label="Volume"
              />
            </div>
            <div style={{ fontSize: 10, opacity: 0.6, textAlign: 'right' }}>{volume}%</div>
          </div>
        </div>

        {/* Now Playing stub */}
        <div className="cc-tile" style={{ marginBottom: 10 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
            <div>
              <div className="cc-label">Now Playing</div>
              <div style={{ fontSize: 11, opacity: 0.6, marginTop: 2 }}>Not Playing</div>
              <div style={{ fontSize: 11, opacity: 0.75, marginTop: 2, display: 'flex', alignItems: 'center', gap: 6 }}>
                <span style={{ width: 22, height: 22, borderRadius: 4, background: 'rgba(0,0,0,0.08)', display: 'grid', placeItems: 'center', fontSize: 12 }}>
                  ♫
                </span>
                <span>Apple Music</span>
              </div>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 14, opacity: 0.8 }}>
              <span role="button" tabIndex={0} aria-label="Previous" style={{ cursor: 'pointer', padding: 4 }}>
                ⏮
              </span>
              <span
                role="button"
                tabIndex={0}
                aria-label="Play/Pause"
                style={{
                  cursor: 'pointer',
                  width: 28,
                  height: 28,
                  borderRadius: '50%',
                  background: 'rgba(0,0,0,0.08)',
                  display: 'grid',
                  placeItems: 'center',
                }}
              >
                ⏸
              </span>
              <span role="button" tabIndex={0} aria-label="Next" style={{ cursor: 'pointer', padding: 4 }}>
                ⏭
              </span>
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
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
