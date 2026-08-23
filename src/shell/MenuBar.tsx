import { useEffect, useRef, useState } from 'react'
import { useSystem } from '../os/SystemContext'
import { useWindows } from '../os/WindowContext'
import { useClock } from '../hooks/useClock'
import type { AppId } from '../os/types'

function AppleIcon() {
  return (
    <svg viewBox="0 0 24 24" width={15} height={15} fill="currentColor" aria-hidden="true">
      <path d="M17.05 12.54c-.03-2.89 2.36-4.27 2.47-4.34-1.35-1.97-3.44-2.24-4.18-2.27-1.78-.18-3.47 1.05-4.37 1.05-.9 0-2.29-1.02-3.76-1-1.93.03-3.72 1.12-4.71 2.85-2.01 3.49-.51 8.66 1.45 11.49.96 1.39 2.1 2.94 3.6 2.88 1.44-.06 1.99-.93 3.73-.93s2.23.93 3.76.9c1.55-.03 2.53-1.41 3.48-2.8 1.09-1.61 1.54-3.16 1.56-3.24-.03-.01-3-1.15-3.03-4.59zM14.14 4.06c.79-.96 1.33-2.29 1.18-3.62-1.14.05-2.53.76-3.35 1.72-.73.85-1.38 2.21-1.21 3.51 1.28.1 2.58-.65 3.38-1.61z" />
    </svg>
  )
}

function BatteryIcon({ level = 87, charging = true }: { level?: number; charging?: boolean }) {
  const pct = Math.max(0, Math.min(100, level))
  // inner fill width proportional: 18px outline inner width 16, cap excluded
  const fillW = (pct / 100) * 14.5
  return (
    <svg width={24} height={12} viewBox="0 0 24 12" fill="none" aria-hidden="true" style={{ display: 'block' }}>
      <rect x={0.5} y={2} width={18} height={8} rx={2} ry={2} stroke="currentColor" strokeWidth={1} opacity={1} />
      <rect x={19.2} y={4.2} width={1.7} height={3.6} rx={0.7} fill="currentColor" opacity={1} />
      <rect x={1.7} y={3.2} width={fillW} height={5.6} rx={1} fill="currentColor" />
      {charging && pct < 100 && (
        <g transform="translate(7.5 2.2)">
          <path d="M4.2 0.2 L1.1 5.2 H3.2 L2.0 8.2 L6.0 3.4 H4.0 Z" fill={pct > 50 ? '#fff' : 'currentColor'} />
        </g>
      )}
    </svg>
  )
}

function WifiIcon({ connected }: { connected: boolean }) {
  return (
    <svg width={15} height={12} viewBox="0 0 15 12" fill="none" aria-hidden="true" style={{ display: 'block' }}>
      {/* center dot */}
      <circle cx={7.5} cy={9.2} r={1.2} fill="currentColor" opacity={connected ? 1 : 0.45} />
      {/* arcs — stroke 1.15 per Spark M2 */}
      <path d="M4.2 6.8 A4.6 4.6 0 0 1 10.8 6.8" stroke="currentColor" strokeWidth={1.15} strokeLinecap="round" opacity={connected ? 1 : 0.28} />
      <path d="M2.6 4.9 A7.1 7.1 0 0 1 12.4 4.9" stroke="currentColor" strokeWidth={1.15} strokeLinecap="round" opacity={connected ? 1 : 0.18} />
      <path d="M1 3.0 A9.2 9.2 0 0 1 14 3.0" stroke="currentColor" strokeWidth={1.15} strokeLinecap="round" opacity={connected ? 0.95 : 0.12} />
      {!connected && <path d="M1.5 10.5 L13.5 1.5" stroke="currentColor" strokeWidth={1.1} strokeLinecap="round" opacity={0.7} />}
    </svg>
  )
}

function SpotlightIcon() {
  return (
    <svg width={14} height={14} viewBox="0 0 14 14" fill="none" aria-hidden="true" style={{ display: 'block' }}>
      <circle cx={6} cy={6} r={4.2} stroke="currentColor" strokeWidth={1.25} />
      <path d="M9.2 9.2 L12.6 12.6" stroke="currentColor" strokeWidth={1.25} strokeLinecap="round" />
    </svg>
  )
}

function ControlCenterIcon() {
  return (
    <svg width={14} height={14} viewBox="0 0 14 14" fill="none" aria-hidden="true" style={{ display: 'block' }}>
      <rect x={0.7} y={2.2} width={12.6} height={1.9} rx={0.95} fill="currentColor" opacity={0.92} />
      <circle cx={4.1} cy={3.15} r={1.7} fill="currentColor" stroke="var(--menubar-bg, #fff)" strokeWidth={0.9} />
      <rect x={0.7} y={8.9} width={12.6} height={1.9} rx={0.95} fill="currentColor" opacity={0.92} />
      <circle cx={9.6} cy={9.85} r={1.7} fill="currentColor" stroke="var(--menubar-bg, #fff)" strokeWidth={0.9} />
    </svg>
  )
}

export interface MenuBarProps {
  onLock: () => void
  onRestart: () => void
  onOpenSpotlight: () => void
  onToggleCC: () => void
  onToggleNC: () => void
}

const APP_TITLE: Record<AppId, string> = {
  finder: 'Finder',
  safari: 'Safari',
  photos: 'Photos',
  calendar: 'Calendar',
  notes: 'Notes',
  music: 'Music',
  settings: 'System Preferences',
  terminal: 'Terminal',
  calculator: 'Calculator',
  textedit: 'TextEdit',
  about: 'About This Mac',
}

const STANDARD_MENUS = ['File', 'Edit', 'View', 'Window', 'Help'] as const

export default function MenuBar({
  onLock,
  onRestart,
  onOpenSpotlight,
  onToggleCC,
  onToggleNC,
}: MenuBarProps) {
  const { wifi } = useSystem()
  const { windows, activeId, dispatch, openApp } = useWindows()
  const { menubar, menubarFull } = useClock()

  const [appleOpen, setAppleOpen] = useState(false)
  const [activeMenu, setActiveMenu] = useState<string | null>(null)
  const [wifiOpen, setWifiOpen] = useState(false)
  const [batteryOpen, setBatteryOpen] = useState(false)

  const barRef = useRef<HTMLDivElement>(null)

  const activeAppId: AppId | null = (() => {
    if (!activeId) return null
    const w = windows.find((win) => win.id === activeId)
    return w ? w.appId : null
  })()

  const activeAppName = activeAppId ? (APP_TITLE[activeAppId] ?? 'Finder') : 'Finder'

  const closeAll = () => {
    setAppleOpen(false)
    setActiveMenu(null)
    setWifiOpen(false)
    setBatteryOpen(false)
  }

  // outside click / Escape handling
  useEffect(() => {
    const onDown = (e: MouseEvent) => {
      const t = e.target as HTMLElement
      if (barRef.current && barRef.current.contains(t)) return
      // also check if click inside any dropdown
      if (t.closest('.menubar-dropdown')) return
      closeAll()
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeAll()
    }
    document.addEventListener('mousedown', onDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [])

  const handleAppleClick = () => {
    const next = !appleOpen
    closeAll()
    setAppleOpen(next)
  }

  const handleMenuClick = (label: string) => {
    const isSame = activeMenu === label
    closeAll()
    if (!isSame) setActiveMenu(label)
  }

  const handleWifiClick = () => {
    const next = !wifiOpen
    closeAll()
    setWifiOpen(next)
  }

  const handleBatteryClick = () => {
    const next = !batteryOpen
    closeAll()
    setBatteryOpen(next)
  }

  const handleSpotlightClick = () => {
    closeAll()
    onOpenSpotlight()
  }

  const handleCCClick = () => {
    closeAll()
    onToggleCC()
  }

  const handleClockClick = () => {
    closeAll()
    onToggleNC()
  }

  const handleAbout = () => {
    closeAll()
    openApp('about', 'About This Mac')
  }

  const handlePrefs = () => {
    closeAll()
    openApp('settings', 'System Preferences')
  }

  const handleCloseWindow = () => {
    closeAll()
    if (activeId) dispatch({ type: 'CLOSE', id: activeId })
  }

  const handleNewWindow = () => {
    closeAll()
    const appToOpen: AppId = activeAppId ?? 'finder'
    const title = APP_TITLE[appToOpen] ?? 'Finder'
    openApp(appToOpen, title)
  }

  const handleQuit = () => {
    closeAll()
    if (activeId) dispatch({ type: 'CLOSE', id: activeId })
  }

  return (
    <div className="menubar" ref={barRef} role="menubar" aria-label="Menu bar">
      <div className="menubar-left">
        {/* Apple logo — inline SVG with currentColor (no img + invert) */}
        <div
          className={`menubar-apple${appleOpen ? ' active' : ''}`}
          role="button"
          tabIndex={0}
          aria-haspopup="true"
          aria-expanded={appleOpen}
          aria-label="Apple menu"
          onClick={handleAppleClick}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault()
              handleAppleClick()
            }
          }}
        >
          <AppleIcon />
        </div>

        <span className="menubar-app-name" aria-label={`Active app ${activeAppName}`}>
          {activeAppName}
        </span>

        {STANDARD_MENUS.map((label) => (
          <div key={label} style={{ position: 'relative' }}>
            <div
              className={`menubar-item${activeMenu === label ? ' active' : ''}`}
              role="button"
              tabIndex={0}
              aria-haspopup="true"
              aria-expanded={activeMenu === label}
              onClick={() => handleMenuClick(label)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault()
                  handleMenuClick(label)
                }
              }}
            >
              {label}
            </div>
            {activeMenu === label && (
              <div
                className="menubar-dropdown"
                role="menu"
                style={
                  label === 'File'
                    ? { top: 24, left: 0 }
                    : label === 'Edit'
                      ? { top: 24, left: 0 }
                      : label === 'View'
                        ? { top: 24, left: 0 }
                        : label === 'Window'
                          ? { top: 24, left: 0 }
                          : { top: 24, left: 0 }
                }
              >
                {label === 'File' ? (
                  <>
                    <div
                      className="menubar-dropdown-item"
                      role="menuitem"
                      onClick={handleNewWindow}
                    >
                      <span>New Window</span>
                      <span style={{ opacity: 0.5, fontSize: 11, marginLeft: 24 }}>⌘N</span>
                    </div>
                    <div
                      className="menubar-dropdown-item"
                      role="menuitem"
                      onClick={() => closeAll()}
                    >
                      <span>Open…</span>
                      <span style={{ opacity: 0.5, fontSize: 11, marginLeft: 24 }}>⌘O</span>
                    </div>
                    <div className="menubar-sep" />
                    <div
                      className="menubar-dropdown-item"
                      role="menuitem"
                      onClick={handleCloseWindow}
                    >
                      <span>Close Window</span>
                      <span style={{ opacity: 0.5, fontSize: 11, marginLeft: 24 }}>⌘W</span>
                    </div>
                    <div className="menubar-sep" />
                    <div className="menubar-dropdown-item" role="menuitem" onClick={handleQuit}>
                      <span>Quit {activeAppName}</span>
                      <span style={{ opacity: 0.5, fontSize: 11, marginLeft: 24 }}>⌘Q</span>
                    </div>
                  </>
                ) : label === 'Edit' ? (
                  <>
                    <div className="menubar-dropdown-item" role="menuitem" onClick={() => closeAll()}>
                      <span>Undo</span>
                      <span style={{ opacity: 0.5, fontSize: 11, marginLeft: 24 }}>⌘Z</span>
                    </div>
                    <div className="menubar-dropdown-item" role="menuitem" onClick={() => closeAll()}>
                      <span>Redo</span>
                      <span style={{ opacity: 0.5, fontSize: 11, marginLeft: 24 }}>⇧⌘Z</span>
                    </div>
                    <div className="menubar-sep" />
                    <div className="menubar-dropdown-item" role="menuitem" onClick={() => closeAll()}>
                      <span>Cut</span>
                      <span style={{ opacity: 0.5, fontSize: 11, marginLeft: 24 }}>⌘X</span>
                    </div>
                    <div className="menubar-dropdown-item" role="menuitem" onClick={() => closeAll()}>
                      <span>Copy</span>
                      <span style={{ opacity: 0.5, fontSize: 11, marginLeft: 24 }}>⌘C</span>
                    </div>
                    <div className="menubar-dropdown-item" role="menuitem" onClick={() => closeAll()}>
                      <span>Paste</span>
                      <span style={{ opacity: 0.5, fontSize: 11, marginLeft: 24 }}>⌘V</span>
                    </div>
                  </>
                ) : label === 'View' ? (
                  <>
                    <div className="menubar-dropdown-item" role="menuitem" onClick={() => closeAll()}>
                      <span>Show View Options</span>
                    </div>
                    <div className="menubar-dropdown-item" role="menuitem" onClick={() => closeAll()}>
                      <span>Sort By</span>
                      <span style={{ opacity: 0.5 }}>›</span>
                    </div>
                  </>
                ) : label === 'Window' ? (
                  <>
                    <div className="menubar-dropdown-item" role="menuitem" onClick={() => closeAll()}>
                      <span>Minimize</span>
                      <span style={{ opacity: 0.5, fontSize: 11, marginLeft: 24 }}>⌘M</span>
                    </div>
                    <div className="menubar-dropdown-item" role="menuitem" onClick={() => closeAll()}>
                      <span>Zoom</span>
                    </div>
                    <div className="menubar-sep" />
                    <div className="menubar-dropdown-item" role="menuitem" onClick={() => closeAll()}>
                      <span>Bring All to Front</span>
                    </div>
                  </>
                ) : (
                  <>
                    <div className="menubar-dropdown-item" role="menuitem" onClick={() => closeAll()}>
                      <span>{activeAppName} Help</span>
                    </div>
                  </>
                )}
              </div>
            )}
          </div>
        ))}
      </div>

      <div className="menubar-right">
        {/* Battery — SF Symbol battery.100.bolt style, 87% text + proportional fill */}
        <div style={{ position: 'relative' }}>
          <div
            className={`menubar-icon${batteryOpen ? ' active' : ''}`}
            role="button"
            tabIndex={0}
            aria-haspopup="true"
            aria-expanded={batteryOpen}
            aria-label="Battery 87 percent, charging"
            onClick={handleBatteryClick}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault()
                handleBatteryClick()
              }
            }}
            style={{ width: 'auto', padding: '0 5px', gap: 6, display: 'inline-flex', alignItems: 'center' }}
          >
            <span style={{ fontSize: 12, fontWeight: 400, fontVariantNumeric: 'tabular-nums', letterSpacing: '-0.01em' }}>87%</span>
            <BatteryIcon level={87} charging />
          </div>
          {batteryOpen && (
            <div
              className="menubar-dropdown"
              role="menu"
              style={{ top: 24, right: 0, left: 'auto' }}
            >
              <div style={{ padding: '6px 10px 8px 10px', fontSize: 12, fontWeight: 600 }}>Battery</div>
              <div className="menubar-dropdown-item" role="menuitem" onClick={() => closeAll()}>
                <span>87% — Charging</span>
              </div>
              <div className="menubar-dropdown-item" role="menuitem" onClick={() => closeAll()}>
                <span>Power Source: Power Adapter</span>
              </div>
              <div className="menubar-sep" />
              <div className="menubar-dropdown-item" role="menuitem" onClick={() => closeAll()}>
                <span>Battery Preferences…</span>
              </div>
            </div>
          )}
        </div>

        {/* Wi-Fi — SF Symbol wifi arcs, no text label */}
        <div style={{ position: 'relative' }}>
          <div
            className={`menubar-icon${wifiOpen ? ' active' : ''}`}
            role="button"
            tabIndex={0}
            aria-haspopup="true"
            aria-expanded={wifiOpen}
            aria-label={wifi ? 'Wi-Fi connected' : 'Wi-Fi off'}
            onClick={handleWifiClick}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault()
                handleWifiClick()
              }
            }}
            style={{ opacity: wifi ? 1 : 0.9, padding: '0 4px' }}
            title={wifi ? 'Wi-Fi: Home5G' : 'Wi-Fi Off'}
          >
            <WifiIcon connected={wifi} />
          </div>
          {wifiOpen && (
            <div
              className="menubar-dropdown"
              role="menu"
              style={{ top: 24, right: 0, left: 'auto', minWidth: 220 }}
            >
              <div style={{ padding: '6px 10px 4px 10px', fontSize: 12, fontWeight: 600 }}>Wi-Fi</div>
              <div className="menubar-sep" />
              <div className="menubar-dropdown-item" role="menuitem" onClick={() => closeAll()}>
                <span>Home5G ✓</span>
              </div>
              <div className="menubar-dropdown-item" role="menuitem" onClick={() => closeAll()}>
                <span>CoffeeShop</span>
              </div>
              <div className="menubar-sep" />
              <div className="menubar-dropdown-item" role="menuitem" onClick={() => closeAll()}>
                <span>Network Preferences…</span>
              </div>
            </div>
          )}
        </div>

        {/* Spotlight — SF Symbol magnifyingglass */}
        <div
          className="menubar-icon"
          role="button"
          tabIndex={0}
          aria-label="Spotlight search"
          onClick={handleSpotlightClick}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault()
              handleSpotlightClick()
            }
          }}
          style={{ padding: '0 5px' }}
        >
          <SpotlightIcon />
        </div>

        {/* Control Center — SF Symbol switch.2 */}
        <div
          className="menubar-icon"
          role="button"
          tabIndex={0}
          aria-label="Control Center"
          onClick={handleCCClick}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault()
              handleCCClick()
            }
          }}
          style={{ padding: '0 5px' }}
        >
          <ControlCenterIcon />
        </div>

        {/* Time — time-only default, full date in tooltip for 9/10 density */}
        <div
          className="menubar-clock"
          role="button"
          tabIndex={0}
          aria-label={`Date and time: ${menubarFull}, open Notification Center`}
          title={menubarFull}
          onClick={handleClockClick}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault()
              handleClockClick()
            }
          }}
        >
          {menubar}
        </div>
      </div>

      {/* Apple dropdown — per spec at top:6 left:8 when open (menubar-h is 24, so 24 positions below bar; spec shorthand top:6 left:8 captured here) */}
      {appleOpen && (
        <div
          className="menubar-dropdown"
          role="menu"
          aria-label="Apple menu"
          style={{ top: 24, left: 8 }}
        >
          <div className="menubar-dropdown-item" role="menuitem" onClick={handleAbout}>
            <span>About This Mac</span>
          </div>
          <div className="menubar-sep" />
          <div className="menubar-dropdown-item" role="menuitem" onClick={handlePrefs}>
            <span>System Preferences…</span>
          </div>
          <div className="menubar-dropdown-item" role="menuitem" onClick={() => closeAll()}>
            <span>App Store…</span>
          </div>
          <div className="menubar-sep" />
          <div className="menubar-dropdown-item" role="menuitem" onClick={onLock}>
            <span>Sleep</span>
          </div>
          <div className="menubar-dropdown-item" role="menuitem" onClick={onRestart}>
            <span>Restart…</span>
          </div>
          <div className="menubar-dropdown-item" role="menuitem" onClick={onRestart}>
            <span>Shut Down…</span>
          </div>
          <div className="menubar-sep" />
          <div className="menubar-dropdown-item" role="menuitem" onClick={onLock}>
            <span>Lock Screen</span>
          </div>
        </div>
      )}
    </div>
  )
}
