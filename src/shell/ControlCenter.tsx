import { useEffect, useRef, useState } from 'react'
import { useSystem } from '../os/SystemContext'

export interface ControlCenterProps {
  open: boolean
  onClose: () => void
}

type AirDropMode = 'Contacts Only' | 'Everyone' | 'Off'

const AIRDROP_MODES: AirDropMode[] = ['Contacts Only', 'Everyone', 'Off']

type Track = {
  title: string
  artist: string
  art: string
}

const TRACKS: Track[] = [
  { title: 'Big Sur Morning', artist: 'Roadtrip Radio', art: '/wallpapers/bigsur-day.jpg' },
  { title: 'Golden Gate', artist: 'Coastline', art: '/wallpapers/bigsur-color-day.jpg' },
  { title: 'Night Drive', artist: 'Moonlight Mix', art: '/wallpapers/bigsur-night.jpg' },
]

/* ── Glyphs ────────────────────────────────────────────────────────────
   Big Sur's Control Center draws connectivity glyphs as a filled accent
   circle with a white symbol inside; everything else is a bare glyph. */

function GlyphCircle({ active, children }: { active: boolean; children: React.ReactNode }) {
  return (
    <span
      aria-hidden
      className={`cc-glyph-circle${active ? ' is-on' : ''}`}
    >
      {children}
    </span>
  )
}

function WifiGlyph() {
  return (
    <svg width={15} height={12} viewBox="0 0 15 12" fill="none" style={{ display: 'block' }}>
      <circle cx={7.5} cy={9.3} r={1.35} fill="currentColor" />
      <path d="M4.35 6.6 A4.55 4.55 0 0 1 10.65 6.6" stroke="currentColor" strokeWidth={1.3} strokeLinecap="round" />
      <path d="M2.6 4.65 A7.1 7.1 0 0 1 12.4 4.65" stroke="currentColor" strokeWidth={1.3} strokeLinecap="round" />
      <path d="M0.9 2.75 A9.5 9.5 0 0 1 14.1 2.75" stroke="currentColor" strokeWidth={1.25} strokeLinecap="round" />
    </svg>
  )
}

function BluetoothGlyph() {
  return (
    <svg width={13} height={15} viewBox="0 0 13 15" fill="none" style={{ display: 'block' }}>
      <path
        d="M6.6 1.1 L10.7 5.1 L6.6 9.1 L10.7 13.9 L2.5 6.4 M6.6 1.1 L2.5 5.1 L10.7 13.9 M6.6 1.1 L6.6 14.4"
        stroke="currentColor"
        strokeWidth={1.3}
        strokeLinejoin="round"
        strokeLinecap="round"
      />
    </svg>
  )
}

function AirDropGlyph() {
  return (
    <svg width={15} height={15} viewBox="0 0 15 15" fill="none" style={{ display: 'block' }}>
      <circle cx={7.5} cy={7.5} r={2.4} fill="currentColor" />
      <path d="M7.5 2.1 A5.4 5.4 0 0 1 12.9 7.5" stroke="currentColor" strokeWidth={1.35} strokeLinecap="round" />
      <path d="M7.5 12.9 A5.4 5.4 0 0 1 2.1 7.5" stroke="currentColor" strokeWidth={1.35} strokeLinecap="round" />
      <path d="M12.9 7.5 A5.4 5.4 0 0 1 7.5 12.9" stroke="currentColor" strokeWidth={1.35} strokeLinecap="round" opacity={0.75} />
      <path d="M2.1 7.5 A5.4 5.4 0 0 1 7.5 2.1" stroke="currentColor" strokeWidth={1.35} strokeLinecap="round" opacity={0.75} />
    </svg>
  )
}

function MoonGlyph() {
  return (
    <svg width={17} height={17} viewBox="0 0 17 17" fill="none" style={{ display: 'block' }}>
      {/* Crescent: outer circle minus an offset circle, so the moon reads solid
          rather than as a filled disc. */}
      <path
        d="M11.6 1.6 A7.1 7.1 0 1 0 15.4 11.2 A5.6 5.6 0 0 1 11.6 1.6 Z"
        fill="currentColor"
      />
    </svg>
  )
}

function KeyboardBrightnessGlyph() {
  return (
    <svg width={17} height={12} viewBox="0 0 17 12" fill="none" style={{ display: 'block' }}>
      <rect x={0.8} y={3.4} width={15.4} height={8} rx={1.6} stroke="currentColor" strokeWidth={1.2} />
      <path d="M3.4 6.2 H4.6 M6.1 6.2 H7.3 M8.8 6.2 H10 M11.5 6.2 H12.7 M5 8.5 H12" stroke="currentColor" strokeWidth={1.1} strokeLinecap="round" />
      <path d="M8.5 0.6 V1.6 M12.2 1.6 L11.5 2.5 M4.8 1.6 L5.5 2.5 M15 3.6 L14.1 4.3 M2 3.6 L2.9 4.3" stroke="currentColor" strokeWidth={1.1} strokeLinecap="round" />
    </svg>
  )
}

function ScreenMirroringGlyph() {
  return (
    <svg width={18} height={14} viewBox="0 0 18 14" fill="none" style={{ display: 'block' }}>
      <rect x={6.4} y={0.8} width={10.8} height={7.4} rx={1.5} fill="currentColor" opacity={0.45} />
      <rect x={1} y={4.4} width={11.6} height={7.8} rx={1.6} fill="var(--cc-tile-bg, transparent)" stroke="currentColor" strokeWidth={1.25} />
    </svg>
  )
}

function SunGlyph({ size = 13 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 14 14" fill="none" style={{ display: 'block' }}>
      <circle cx={7} cy={7} r={2.35} fill="currentColor" />
      <path d="M7 0.9 V2.4 M7 11.6 V13.1 M0.9 7 H2.4 M11.6 7 H13.1 M2.7 2.7 L3.8 3.8 M10.2 10.2 L11.3 11.3 M11.3 2.7 L10.2 3.8 M3.8 10.2 L2.7 11.3" stroke="currentColor" strokeWidth={1.15} strokeLinecap="round" />
    </svg>
  )
}

function SpeakerGlyph({ waves }: { waves?: boolean }) {
  return (
    <svg width={15} height={13} viewBox="0 0 15 13" fill="none" style={{ display: 'block' }}>
      <path d="M2.4 4.6 H4.6 L7.9 1.9 V11.1 L4.6 8.4 H2.4 Z" fill="currentColor" />
      {waves && (
        <>
          <path d="M9.4 3.5 A3.9 3.9 0 0 1 9.4 9.5" stroke="currentColor" strokeWidth={1.2} strokeLinecap="round" />
          <path d="M11.3 2 A6.2 6.2 0 0 1 11.3 11" stroke="currentColor" strokeWidth={1.2} strokeLinecap="round" opacity={0.8} />
        </>
      )}
    </svg>
  )
}

function PlayGlyph() {
  return (
    <svg width={11} height={12} viewBox="0 0 11 12" fill="none" style={{ display: 'block' }}>
      <path d="M1.6 1.2 L9.8 6 L1.6 10.8 Z" fill="currentColor" />
    </svg>
  )
}

function PauseGlyph() {
  return (
    <svg width={11} height={12} viewBox="0 0 11 12" fill="none" style={{ display: 'block' }}>
      <rect x={2} y={1.2} width={2.4} height={9.6} rx={0.8} fill="currentColor" />
      <rect x={6.6} y={1.2} width={2.4} height={9.6} rx={0.8} fill="currentColor" />
    </svg>
  )
}

function PrevGlyph() {
  return (
    <svg width={13} height={12} viewBox="0 0 13 12" fill="none" style={{ display: 'block' }}>
      <path d="M11.6 1.2 L4.8 6 L11.6 10.8 Z" fill="currentColor" />
      <path d="M3.4 1.4 V10.6" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" />
    </svg>
  )
}

function NextGlyph() {
  return (
    <svg width={13} height={12} viewBox="0 0 13 12" fill="none" style={{ display: 'block' }}>
      <path d="M1.4 1.2 L8.2 6 L1.4 10.8 Z" fill="currentColor" />
      <path d="M9.6 1.4 V10.6" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" />
    </svg>
  )
}

/* ── Panel ─────────────────────────────────────────────────────────── */

export default function ControlCenter({ open, onClose }: ControlCenterProps) {
  const {
    wifi,
    bluetooth,
    dnd,
    brightness,
    volume,
    keyboardBrightness,
    screenMirroring,
    setWifi,
    setBluetooth,
    setDnd,
    setBrightness,
    setVolume,
    setKeyboardBrightness,
    setScreenMirroring,
  } = useSystem()

  const [airdropMode, setAirdropMode] = useState<AirDropMode>('Contacts Only')
  const [trackIndex, setTrackIndex] = useState(0)
  const [mediaStarted, setMediaStarted] = useState(false)
  const [playing, setPlaying] = useState(false)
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
    if (open) window.dispatchEvent(new CustomEvent('shell-overlay-open', { detail: 'control-center' }))
  }, [open])

  useEffect(() => {
    if (!open) return
    const onOtherOpen = (e: Event) => {
      if ((e as CustomEvent<string>).detail !== 'control-center') onCloseRef.current()
    }
    window.addEventListener('shell-overlay-open', onOtherOpen as EventListener)
    return () => window.removeEventListener('shell-overlay-open', onOtherOpen as EventListener)
  }, [open])

  if (!open) return null

  const brightPct = `${((brightness - 20) / 80) * 100}%`
  const volPct = `${volume}%`
  const kbdPct = `${keyboardBrightness}%`

  const track = TRACKS[trackIndex]
  const airdropOn = airdropMode !== 'Off'

  const toggle = (on: boolean, set: (v: boolean) => void, label: string) => ({
    role: 'switch' as const,
    tabIndex: 0,
    'aria-checked': on,
    'aria-label': label,
    onClick: () => set(!on),
  })

  const cycleAirDrop = () => {
    setAirdropMode((mode) => AIRDROP_MODES[(AIRDROP_MODES.indexOf(mode) + 1) % AIRDROP_MODES.length])
  }

  const handlePlay = () => {
    if (!mediaStarted) {
      setMediaStarted(true)
      setPlaying(true)
      return
    }
    setPlaying((p) => !p)
  }

  const handlePrev = () => {
    setTrackIndex((i) => (i - 1 + TRACKS.length) % TRACKS.length)
    setMediaStarted(true)
    setPlaying(true)
  }

  const handleNext = () => {
    setTrackIndex((i) => (i + 1) % TRACKS.length)
    setMediaStarted(true)
    setPlaying(true)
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
        className="cc-panel"
        role="dialog"
        aria-label="Control Center"
        onPointerDown={(e) => e.stopPropagation()}
        onMouseDown={(e) => e.stopPropagation()}
      >
        {/* Connectivity stack | Do Not Disturb + small tiles */}
        <div className="cc-grid">
          <div className="cc-stack">
            <button type="button" className={`cc-row-btn${wifi ? ' is-on' : ''}`} {...toggle(wifi, setWifi, 'Wi-Fi')}>
              <GlyphCircle active={wifi}>
                <WifiGlyph />
              </GlyphCircle>
              <span className="cc-row-text">
                <span className="cc-row-title">Wi-Fi</span>
                <span className="cc-row-sub">{wifi ? 'Home' : 'Off'}</span>
              </span>
            </button>
            <button
              type="button"
              className={`cc-row-btn${bluetooth ? ' is-on' : ''}`}
              {...toggle(bluetooth, setBluetooth, 'Bluetooth')}
            >
              <GlyphCircle active={bluetooth}>
                <BluetoothGlyph />
              </GlyphCircle>
              <span className="cc-row-text">
                <span className="cc-row-title">Bluetooth</span>
                <span className="cc-row-sub">{bluetooth ? 'On' : 'Off'}</span>
              </span>
            </button>
            <button
              type="button"
              className={`cc-row-btn${airdropOn ? ' is-on' : ''}`}
              aria-label={`AirDrop: ${airdropMode}`}
              title="AirDrop visibility. Click to cycle."
              onClick={cycleAirDrop}
            >
              <GlyphCircle active={airdropOn}>
                <AirDropGlyph />
              </GlyphCircle>
              <span className="cc-row-text">
                <span className="cc-row-title">AirDrop</span>
                <span className="cc-row-sub">{airdropMode}</span>
              </span>
            </button>
          </div>

          <div className="cc-grid-right">
            <button
              type="button"
              className={`cc-tile cc-tile-dnd${dnd ? ' is-on' : ''}`}
              title={dnd ? 'Do Not Disturb: On' : 'Do Not Disturb: Off'}
              {...toggle(dnd, setDnd, 'Do Not Disturb')}
            >
              <span className="cc-tile-glyph">
                <MoonGlyph />
              </span>
              <span className="cc-tile-label">
                Do Not
                <br />
                Disturb
              </span>
            </button>
            <div className="cc-grid-right-low">
              <button
                type="button"
                className={`cc-tile cc-tile-mini${screenMirroring ? ' is-on' : ''}`}
                title={screenMirroring ? 'Screen Mirroring: On' : 'Screen Mirroring: Off'}
                {...toggle(screenMirroring, setScreenMirroring, 'Screen Mirroring')}
              >
                <span className="cc-tile-glyph">
                  <ScreenMirroringGlyph />
                </span>
                <span className="cc-tile-label">
                  Screen
                  <br />
                  Mirroring
                </span>
              </button>
              <div className="cc-tile cc-tile-mini cc-tile-kbd" aria-label="Keyboard brightness">
                <span className="cc-tile-glyph">
                  <KeyboardBrightnessGlyph />
                </span>
                <input
                  className="cc-slider cc-slider-mini"
                  type="range"
                  min={0}
                  max={100}
                  value={keyboardBrightness}
                  onChange={(e) => setKeyboardBrightness(Number(e.target.value))}
                  aria-label="Keyboard brightness"
                  aria-valuetext={`${keyboardBrightness}%`}
                  style={{ ['--cc-slider-pct' as string]: kbdPct }}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Display — Big Sur keeps only the sun glyph at the left of the track. */}
        <div className="cc-slider-module">
          <div className="cc-slider-label">Display</div>
          <div className="cc-slider-row">
            <SunGlyph />
            <input
              className="cc-slider"
              type="range"
              min={20}
              max={100}
              value={brightness}
              onChange={(e) => setBrightness(Number(e.target.value))}
              aria-label="Display brightness"
              aria-valuetext={`${brightness}%`}
              style={{ ['--cc-slider-pct' as string]: brightPct }}
            />
          </div>
        </div>

        {/* Sound */}
        <div className="cc-slider-module">
          <div className="cc-slider-label">Sound</div>
          <div className="cc-slider-row">
            <SpeakerGlyph waves={volume > 0} />
            <input
              className="cc-slider"
              type="range"
              min={0}
              max={100}
              value={volume}
              onChange={(e) => setVolume(Number(e.target.value))}
              aria-label="Volume"
              aria-valuetext={`${volume}%`}
              style={{ ['--cc-slider-pct' as string]: volPct }}
            />
          </div>
        </div>

        {/* Now Playing — Big Sur 11 shows this module with artwork, title,
            artist and bare transport glyphs. */}
        <div className="cc-nowplaying">
          <img
            src={mediaStarted ? track.art : '/wallpapers/bigsur-day.jpg'}
            alt=""
            className="cc-nowplaying-art"
            width={56}
            height={56}
          />
          <div className="cc-nowplaying-meta">
            <div className="cc-nowplaying-title">{mediaStarted ? track.title : 'Not Playing'}</div>
            <div className="cc-nowplaying-sub">
              {mediaStarted ? `${track.artist} · ${playing ? 'Playing' : 'Paused'}` : 'Apple Music'}
            </div>
          </div>
          <div className="cc-nowplaying-controls">
            <button type="button" className="cc-media-btn" aria-label="Previous" title="Previous" onClick={handlePrev}>
              <PrevGlyph />
            </button>
            <button
              type="button"
              className="cc-media-btn"
              aria-label={playing ? 'Pause' : 'Play'}
              title={playing ? 'Pause' : 'Play'}
              onClick={handlePlay}
            >
              {playing ? <PauseGlyph /> : <PlayGlyph />}
            </button>
            <button type="button" className="cc-media-btn" aria-label="Next" title="Next" onClick={handleNext}>
              <NextGlyph />
            </button>
          </div>
        </div>
      </div>
    </>
  )
}
