import { useEffect } from 'react'
import { useSystem } from '../os/SystemContext'

export interface ControlCenterProps {
  open: boolean
  onClose: () => void
}

function CCWifiIcon({ active }: { active: boolean }) {
  return (
    <span
      aria-hidden
      style={{
        width: 28,
        height: 28,
        borderRadius: '50%',
        background: active ? 'rgba(255,255,255,0.92)' : 'rgba(0,0,0,0.06)',
        color: active ? '#007aff' : 'var(--text-primary)',
        display: 'grid',
        placeItems: 'center',
        flexShrink: 0,
      }}
    >
      <svg width={14} height={12} viewBox="0 0 15 12" fill="none" style={{ display: 'block' }}>
        <circle cx={7.5} cy={9.2} r={1.2} fill="currentColor" />
        <path d="M4.2 6.8 A4.6 4.6 0 0 1 10.8 6.8" stroke="currentColor" strokeWidth={1.15} strokeLinecap="round" />
        <path d="M2.6 4.9 A7.1 7.1 0 0 1 12.4 4.9" stroke="currentColor" strokeWidth={1.15} strokeLinecap="round" />
        <path d="M1 3.0 A9.2 9.2 0 0 1 14 3.0" stroke="currentColor" strokeWidth={1.1} strokeLinecap="round" opacity={0.92} />
      </svg>
    </span>
  )
}

function CCBluetoothIcon({ active }: { active: boolean }) {
  return (
    <span
      aria-hidden
      style={{
        width: 28,
        height: 28,
        borderRadius: '50%',
        background: active ? 'rgba(255,255,255,0.92)' : 'rgba(0,0,0,0.06)',
        color: active ? '#007aff' : 'var(--text-primary)',
        display: 'grid',
        placeItems: 'center',
        flexShrink: 0,
      }}
    >
      <svg width={12} height={14} viewBox="0 0 12 14" fill="none" style={{ display: 'block' }}>
        <path d="M6 1 L10 5.5 L6 9 L10 12.5 L6 9 L2 12.5 L6 9 L2 5.5 Z" stroke="currentColor" strokeWidth={1.15} strokeLinejoin="round" fill="none" />
        <path d="M6 1 L6 12.5" stroke="currentColor" strokeWidth={0.9} opacity={0.9} />
      </svg>
    </span>
  )
}

function CCAirDropIcon() {
  return (
    <span
      aria-hidden
      style={{
        width: 28,
        height: 28,
        borderRadius: '50%',
        background: 'rgba(0,0,0,0.06)',
        color: 'var(--text-primary)',
        display: 'grid',
        placeItems: 'center',
        flexShrink: 0,
      }}
    >
      <svg width={14} height={14} viewBox="0 0 14 14" fill="none" style={{ display: 'block' }}>
        <circle cx={7} cy={7} r={3.2} stroke="currentColor" strokeWidth={1.15} />
        <circle cx={7} cy={7} r={1.1} fill="currentColor" />
        <path d="M7 3.8 A3.2 3.2 0 0 0 3.8 7" stroke="currentColor" strokeWidth={1} strokeLinecap="round" opacity={0.85} />
        <path d="M10.2 7 A3.2 3.2 0 0 0 7 3.8" stroke="currentColor" strokeWidth={1} strokeLinecap="round" opacity={0.85} />
        <path d="M7 10.2 A3.2 3.2 0 0 0 10.2 7" stroke="currentColor" strokeWidth={1} strokeLinecap="round" opacity={0.85} />
      </svg>
    </span>
  )
}

function CCFocusIcon({ active }: { active: boolean }) {
  return (
    <span
      aria-hidden
      style={{
        width: 28,
        height: 28,
        borderRadius: '50%',
        background: active ? 'rgba(255,255,255,0.92)' : 'rgba(0,0,0,0.06)',
        color: active ? '#7d5bbe' : 'var(--text-primary)',
        display: 'grid',
        placeItems: 'center',
        flexShrink: 0,
      }}
    >
      <svg width={12} height={12} viewBox="0 0 12 12" fill="none" style={{ display: 'block' }}>
        {active ? <path d="M7.5 1.2 A5.2 5.2 0 0 1 10.8 6 A5 5 0 0 1 5.5 11.1 A4.6 4.6 0 0 0 7.5 1.2Z" fill="currentColor" /> : <circle cx={6} cy={6} r={3.4} stroke="currentColor" strokeWidth={1.15} />}
      </svg>
    </span>
  )
}

function BrightnessGlyph({ active }: { active?: boolean }) {
  return (
    <svg width={14} height={14} viewBox="0 0 14 14" fill="none" aria-hidden style={{ display: 'block', color: active ? '#fff' : 'var(--text-primary)', opacity: active ? 1 : 0.7 }}>
      <circle cx={7} cy={7} r={2.2} stroke="currentColor" strokeWidth={1.15} />
      <path d="M7 1.2 L7 2.6 M7 11.4 L7 12.8 M1.2 7 L2.6 7 M11.4 7 L12.8 7 M2.9 2.9 L3.9 3.9 M10.1 10.1 L11.1 11.1 M11.1 2.9 L10.1 3.9 M3.9 10.1 L2.9 11.1" stroke="currentColor" strokeWidth={1} strokeLinecap="round" />
    </svg>
  )
}

function VolumeGlyph({ active }: { active?: boolean }) {
  return (
    <svg width={14} height={14} viewBox="0 0 14 14" fill="none" aria-hidden style={{ display: 'block', color: active ? '#fff' : 'var(--text-primary)', opacity: active ? 1 : 0.7 }}>
      <path d="M2.5 5.2 H4.8 L8.2 2.8 V11.2 L4.8 8.8 H2.5 Z" stroke="currentColor" strokeWidth={1.1} strokeLinejoin="round" fill="currentColor" fillOpacity={0.9} />
      <path d="M9.6 4.2 A4.6 4.6 0 0 1 9.6 9.8" stroke="currentColor" strokeWidth={1} strokeLinecap="round" fill="none" />
      <path d="M10.9 3.1 A6.4 6.4 0 0 1 10.9 10.9" stroke="currentColor" strokeWidth={1} strokeLinecap="round" fill="none" opacity={0.75} />
    </svg>
  )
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

  // slider pct for gradient
  const brightPct = `${((brightness - 20) / 80) * 100}%`
  const volPct = `${volume}%`

  return (
    <>
      <div
        className="overlay-backdrop"
        style={{ background: 'transparent', zIndex: 5999 }}
        onMouseDown={onClose}
        aria-hidden="true"
      />
      <div className="cc-panel" role="dialog" aria-label="Control Center" onMouseDown={(e) => e.stopPropagation()}>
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
            <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
              <CCWifiIcon active={wifi} />
              <div style={{ minWidth: 0 }}>
                <div className="cc-label">Wi-Fi</div>
                <div style={{ fontSize: 11, opacity: wifi ? 0.92 : 0.62, fontWeight: 400, lineHeight: 1.2 }}>{wifi ? 'Home5G' : 'Off'}</div>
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
            <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
              <CCBluetoothIcon active={bluetooth} />
              <div style={{ minWidth: 0 }}>
                <div className="cc-label">Bluetooth</div>
                <div style={{ fontSize: 11, opacity: bluetooth ? 0.92 : 0.62, fontWeight: 400, lineHeight: 1.2 }}>{bluetooth ? 'On' : 'Off'}</div>
              </div>
            </div>
          </div>
        </div>

        {/* Row 2: AirDrop + Focus */}
        <div className="cc-row">
          <div className="cc-tile" role="button" tabIndex={0} aria-label="AirDrop" style={{ cursor: 'default' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
              <CCAirDropIcon />
              <div style={{ minWidth: 0 }}>
                <div className="cc-label">AirDrop</div>
                <div style={{ fontSize: 11, opacity: 0.58, fontWeight: 400, lineHeight: 1.2 }}>Contacts Only</div>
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
            <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
              <CCFocusIcon active={dnd} />
              <div style={{ minWidth: 0 }}>
                <div className="cc-label">Focus</div>
                <div style={{ fontSize: 11, opacity: dnd ? 0.92 : 0.62, fontWeight: 400, lineHeight: 1.2 }}>{dnd ? 'Do Not Disturb' : 'Off'}</div>
              </div>
            </div>
          </div>
        </div>

        {/* Row 3: Display & Sound sliders — no % labels, 4px track, white thumb */}
        <div className="cc-row">
          <div className={`cc-tile${brightness > 20 ? ' active' : ''}`} style={{ flex: 1, gap: 10 }}>
            <div className="cc-label" style={{ opacity: brightness > 20 ? 1 : 0.92 }}>Display</div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <BrightnessGlyph active={brightness > 20} />
              <input
                className="cc-slider"
                type="range"
                min={20}
                max={100}
                value={brightness}
                onChange={(e) => setBrightness(Number(e.target.value))}
                aria-label="Display brightness"
                style={{ ['--cc-slider-pct' as string]: brightPct }}
              />
            </div>
          </div>
          <div className={`cc-tile${volume > 0 ? ' active' : ''}`} style={{ flex: 1, gap: 10 }}>
            <div className="cc-label" style={{ opacity: volume > 0 ? 1 : 0.92 }}>Sound</div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <VolumeGlyph active={volume > 0} />
              <input
                className="cc-slider"
                type="range"
                min={0}
                max={100}
                value={volume}
                onChange={(e) => setVolume(Number(e.target.value))}
                aria-label="Volume"
                style={{ ['--cc-slider-pct' as string]: volPct }}
              />
            </div>
          </div>
        </div>

        {/* Now Playing — 48x48 artwork, 4px progress, no washout */}
        <div className="cc-tile" style={{ padding: 10 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <img
              src="/wallpapers/bigsur-day.jpg"
              alt=""
              className="cc-nowplaying-art"
              width={48}
              height={48}
              style={{ width: 48, height: 48 }}
            />
            <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 4 }}>
              <div style={{ fontSize: 12, fontWeight: 600, lineHeight: 1.1, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>Not Playing</div>
              <div style={{ fontSize: 11, opacity: 0.68, lineHeight: 1.1, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>Apple Music • No song</div>
              <div className="cc-nowplaying-track" style={{ marginTop: 4 }}>
                <div className="cc-nowplaying-fill" style={{ width: '0%' }} />
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 10, opacity: 0.55, marginTop: 1, fontVariantNumeric: 'tabular-nums' }}>
                <span>0:00</span>
                <span>-3:42</span>
              </div>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0 }}>
              <span
                role="button"
                tabIndex={0}
                aria-label="Previous"
                style={{
                  cursor: 'pointer',
                  width: 26,
                  height: 26,
                  borderRadius: '50%',
                  display: 'grid',
                  placeItems: 'center',
                  color: 'var(--text-primary)',
                  opacity: 0.82,
                }}
              >
                <svg width={12} height={12} viewBox="0 0 12 12" fill="none" aria-hidden>
                  <path d="M8.5 2 L4.2 6 L8.5 10" stroke="currentColor" strokeWidth={1.2} strokeLinecap="round" strokeLinejoin="round" />
                  <rect x={2} y={2} width={1.2} height={8} rx={0.6} fill="currentColor" />
                </svg>
              </span>
              <span
                role="button"
                tabIndex={0}
                aria-label="Play"
                style={{
                  cursor: 'pointer',
                  width: 28,
                  height: 28,
                  borderRadius: '50%',
                  background: 'var(--text-primary)',
                  color: 'var(--surface-card)',
                  display: 'grid',
                  placeItems: 'center',
                  boxShadow: '0 1px 4px rgba(0,0,0,0.18)',
                }}
              >
                <svg width={10} height={10} viewBox="0 0 10 10" fill="none" aria-hidden style={{ marginLeft: 1 }}>
                  <path d="M2.2 1.5 L8.2 5 L2.2 8.5 Z" fill="currentColor" />
                </svg>
              </span>
              <span
                role="button"
                tabIndex={0}
                aria-label="Next"
                style={{
                  cursor: 'pointer',
                  width: 26,
                  height: 26,
                  borderRadius: '50%',
                  display: 'grid',
                  placeItems: 'center',
                  color: 'var(--text-primary)',
                  opacity: 0.82,
                }}
              >
                <svg width={12} height={12} viewBox="0 0 12 12" fill="none" aria-hidden>
                  <path d="M3.5 2 L7.8 6 L3.5 10" stroke="currentColor" strokeWidth={1.2} strokeLinecap="round" strokeLinejoin="round" />
                  <rect x={8.8} y={2} width={1.2} height={8} rx={0.6} fill="currentColor" />
                </svg>
              </span>
            </div>
          </div>
        </div>
      </div>
    </>
  )
}
