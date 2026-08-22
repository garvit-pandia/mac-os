import { useEffect, useRef, useState } from 'react'
import { useSystem } from '../os/SystemContext'
import { useWindows } from '../os/WindowContext'
import { useClock } from '../hooks/useClock'
import type { AppId } from '../os/types'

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
  const { appearance, wifi } = useSystem()
  const { windows, activeId, dispatch, openApp } = useWindows()
  const { menubar } = useClock()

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
        {/* Apple logo */}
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
          {/* use inline SVG with currentColor so it adapts; fallback to /icons/apple.svg via img with invert filter */}
          <img
            src="/icons/apple.svg"
            alt=""
            aria-hidden="true"
            width={14}
            height={14}
            style={{
              display: 'block',
              filter: appearance === 'light' ? 'invert(1)' : 'none',
              opacity: 0.92,
            }}
          />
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
        {/* Battery */}
        <div style={{ position: 'relative' }}>
          <div
            className={`menubar-icon${batteryOpen ? ' active' : ''}`}
            role="button"
            tabIndex={0}
            aria-haspopup="true"
            aria-expanded={batteryOpen}
            aria-label="Battery 87 percent"
            onClick={handleBatteryClick}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault()
                handleBatteryClick()
              }
            }}
            style={{ width: 'auto', padding: '0 4px', gap: 4, display: 'flex', alignItems: 'center' }}
          >
            <span style={{ fontSize: 11, fontVariantNumeric: 'tabular-nums' }}>87%</span>
            <span
              aria-hidden="true"
              style={{
                position: 'relative',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                width: 22,
                height: 11,
                border: '1px solid currentColor',
                borderRadius: 3,
                paddingRight: 2,
                opacity: 0.92,
              }}
            >
              <span
                style={{
                  width: '78%',
                  height: 5,
                  background: 'currentColor',
                  borderRadius: 1,
                  display: 'block',
                }}
              />
              <span
                style={{
                  position: 'absolute',
                  right: -3,
                  top: 3,
                  width: 2,
                  height: 4,
                  background: 'currentColor',
                  borderRadius: 1,
                }}
              />
              <span
                style={{
                  position: 'absolute',
                  left: '50%',
                  top: '50%',
                  transform: 'translate(-50%,-50%)',
                  fontSize: 7,
                  lineHeight: 1,
                }}
              >
                ⚡
              </span>
            </span>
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

        {/* Wi-Fi */}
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
            style={{ opacity: wifi ? 1 : 0.45 }}
          >
            {/* simple Wi-Fi glyph */}
            <span aria-hidden="true" style={{ fontSize: 13, lineHeight: 1 }}>
              {wifi ? '◉' : '◎'}
            </span>
            <span
              aria-hidden="true"
              style={{ fontSize: 9, marginLeft: 1, opacity: 0.9, letterSpacing: 0 }}
            >
              Wi-Fi
            </span>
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

        {/* Spotlight */}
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
        >
          <span aria-hidden="true" style={{ fontSize: 13 }}>
            🔍
          </span>
        </div>

        {/* Control Center */}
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
        >
          <span aria-hidden="true" style={{ fontSize: 13 }}>
            ⧉
          </span>
        </div>

        {/* Date/time */}
        <div
          className="menubar-clock"
          role="button"
          tabIndex={0}
          aria-label="Date and time, open Notification Center"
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
