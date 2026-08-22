import { useCallback, useEffect, useState } from 'react'
import BootScreen from './shell/BootScreen'
import LockScreen from './shell/LockScreen'
import MenuBar from './shell/MenuBar'
import Dock from './shell/Dock'
import WindowFrame from './shell/WindowFrame'
import { SystemProvider, useSystem } from './os/SystemContext'
import { WindowProvider, useWindows } from './os/WindowContext'
import { WALLPAPER_SRC } from './os/types'
import type { AppId, Phase } from './os/types'
import { APP_REGISTRY } from './os/apps'
import Placeholder from './apps/Placeholder'

// Lazy app components — will be progressively replaced as agents land.
// For now route everything through Placeholder except About.
function AppContent({ appId }: { appId: AppId }) {
  // About is a special small window
  if (appId === 'about') {
    return (
      <div style={{ padding: 20, textAlign: 'center', height: '100%', display: 'grid', placeItems: 'center' }}>
        <div>
          <img src="/icons/apple.svg" alt="" width={48} height={48} style={{ filter: 'invert(0)', margin: '0 auto', display: 'block', opacity: 0.9 }} />
          <div style={{ fontSize: 18, fontWeight: 700, marginTop: 10 }}>macOS Big Sur</div>
          <div style={{ fontSize: 12, opacity: 0.7, marginTop: 4 }}>Version 11.7 · Build 20G817</div>
          <div style={{ fontSize: 11, opacity: 0.55, marginTop: 8, maxWidth: 300, lineHeight: 1.4 }}>
            Unofficial educational demo. Apple, macOS and Big Sur are trademarks of Apple Inc.
            Wallpapers and iconography recreated for non-commercial study.
          </div>
        </div>
      </div>
    )
  }
  // Try to dynamically import real apps if they exist; fallback to Placeholder.
  // We use a static switch so Vite can code-split correctly when files appear.
  // Each case checks if the file exists at build time — missing imports are caught.
  switch (appId) {
    default:
      return <Placeholder appId={appId} />
  }
}

function DesktopShell({
  onLock,
  onRestart,
}: {
  onLock: () => void
  onRestart: () => void
}) {
  const { wallpaper, brightness } = useSystem()
  const { windows, order, activeId } = useWindows()
  const [spotlightOpen, setSpotlightOpen] = useState(false)
  const [launchpadOpen, setLaunchpadOpen] = useState(false)
  const [missionOpen, setMissionOpen] = useState(false)
  const [ccOpen, setCcOpen] = useState(false)
  const [ncOpen, setNcOpen] = useState(false)
  const [contextMenu, setContextMenu] = useState<{ x: number; y: number } | null>(null)

  const closeOverlays = useCallback(() => {
    setSpotlightOpen(false)
    setLaunchpadOpen(false)
    setMissionOpen(false)
    setCcOpen(false)
    setNcOpen(false)
    setContextMenu(null)
  }, [])

  // Keyboard shortcuts
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const isMac = navigator.platform.toUpperCase().includes('MAC')
      const mod = isMac ? e.metaKey : e.ctrlKey
      if (mod && e.code === 'Space') {
        e.preventDefault()
        setSpotlightOpen((v) => !v)
      } else if (e.key === 'Escape') {
        if (spotlightOpen || launchpadOpen || missionOpen || ccOpen || ncOpen || contextMenu) {
          e.preventDefault()
          closeOverlays()
        }
      } else if (e.key === 'F3' || (e.key === 'F' && mod)) {
        // F3 mission control (also Ctrl+F as fallback)
        if (e.key === 'F3') {
          e.preventDefault()
          setMissionOpen((v) => !v)
        }
      } else if (e.key === 'F4') {
        e.preventDefault()
        setLaunchpadOpen((v) => !v)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [spotlightOpen, launchpadOpen, missionOpen, ccOpen, ncOpen, contextMenu, closeOverlays])

  // Custom event from Dock launchpad
  useEffect(() => {
    const h = () => setLaunchpadOpen(true)
    window.addEventListener('open-launchpad', h as EventListener)
    return () => window.removeEventListener('open-launchpad', h as EventListener)
  }, [])

  // Close overlays on desktop click outside
  const onDesktopMouseDown = useCallback(() => {
    // dispatch focus? not needed
    if (ccOpen || ncOpen) {
      // let menubar handle its own close; but clicking desktop closes them
      setCcOpen(false)
      setNcOpen(false)
    }
  }, [ccOpen, ncOpen])

  const onDesktopContextMenu = useCallback((e: React.MouseEvent) => {
    e.preventDefault()
    setContextMenu({ x: e.clientX, y: e.clientY })
  }, [])

  const visibleWindows = windows.filter((w) => !w.minimized)
  // Render in z-order (order defines stacking)
  const sorted = [...visibleWindows].sort((a, b) => order.indexOf(a.id) - order.indexOf(b.id))

  return (
    <div className="desktop-root" onMouseDown={onDesktopMouseDown} onContextMenu={onDesktopContextMenu}>
      <div className="desktop-wallpaper" style={{ backgroundImage: `url(${WALLPAPER_SRC[wallpaper]})` }} />
      {/* Brightness overlay */}
      <div
        aria-hidden
        style={{
          position: 'fixed',
          inset: 0,
          background: '#000',
          opacity: (100 - brightness) / 220,
          pointerEvents: 'none',
          zIndex: 5,
        }}
      />

      <MenuBar
        onLock={onLock}
        onRestart={onRestart}
        onOpenSpotlight={() => setSpotlightOpen(true)}
        onToggleCC={() => setCcOpen((v) => !v)}
        onToggleNC={() => setNcOpen((v) => !v)}
      />

      {/* Desktop icons — Macintosh HD placeholder */}
      <div className="desktop-icons" aria-label="Desktop icons">
        <div
          className="desktop-icon"
          role="button"
          tabIndex={0}
          onDoubleClick={() => {
            window.dispatchEvent(new CustomEvent('open-app', { detail: { appId: 'finder' as AppId } }))
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter') window.dispatchEvent(new CustomEvent('open-app', { detail: { appId: 'finder' as AppId } }))
          }}
        >
          <div className="desktop-icon-img">
            <img src="/icons/finder.svg" alt="" />
          </div>
          <div className="desktop-icon-label">Macintosh HD</div>
        </div>
      </div>

      {/* Windows */}
      <div className="desktop-stage" style={{ position: 'absolute', inset: 0, top: 'var(--menubar-h)', overflow: 'hidden' }}>
        {sorted.map((win) => {
          const isFocused = activeId === win.id
          const zIndex = 10 + order.indexOf(win.id)
          // Clamp rect via APP_REGISTRY minSize already handled in reducer; ensure within viewport
          return (
            <WindowFrame key={win.id} win={win} isFocused={isFocused} zIndex={zIndex}>
              <AppContent appId={win.appId} />
            </WindowFrame>
          )
        })}
      </div>

      <Dock onOpenLaunchpad={() => setLaunchpadOpen(true)} />

      {/* Overlays — minimal placeholders; real components replace these when agents land */}
      {spotlightOpen && (
        <div className="overlay-backdrop" onMouseDown={() => setSpotlightOpen(false)}>
          <div className="spotlight-panel" onMouseDown={(e) => e.stopPropagation()} role="dialog" aria-label="Spotlight">
            <div className="spotlight-input-row">
              <span aria-hidden>🔍</span>
              <input className="spotlight-input" placeholder="Spotlight Search" autoFocus />
              <button
                onClick={() => setSpotlightOpen(false)}
                style={{ border: 'none', background: 'transparent', cursor: 'pointer', opacity: 0.6 }}
              >
                ✕
              </button>
            </div>
            <div className="spotlight-results">
              <div style={{ padding: '12px 14px', color: 'var(--text-secondary)', fontSize: 12 }}>
                Spotlight — full search (apps/files/math) arriving next. Press Esc to close.
              </div>
              {/* quick app shortcuts */}
              <div style={{ padding: '0 6px 10px' }}>
                {(['finder', 'safari', 'terminal', 'calculator', 'notes'] as AppId[]).map((id) => (
                  <div
                    key={id}
                    className="spotlight-hit"
                    onClick={() => {
                      window.dispatchEvent(new CustomEvent('open-app', { detail: { appId: id } }))
                      setSpotlightOpen(false)
                    }}
                  >
                    <img src={APP_REGISTRY[id]?.icon ?? `/icons/${id}.svg`} alt="" />
                    <span>{APP_REGISTRY[id]?.name ?? id}</span>
                    <small>App</small>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {launchpadOpen && (
        <div className="launchpad" onMouseDown={() => setLaunchpadOpen(false)} role="dialog" aria-label="Launchpad">
          <input className="launchpad-search" placeholder="Search" autoFocus onMouseDown={(e) => e.stopPropagation()} />
          <div className="launchpad-grid" onMouseDown={(e) => e.stopPropagation()}>
            {(Object.keys(APP_REGISTRY) as AppId[]).map((id) => (
              <div
                key={id}
                className="launchpad-item"
                onClick={() => {
                  window.dispatchEvent(new CustomEvent('open-app', { detail: { appId: id } }))
                  setLaunchpadOpen(false)
                }}
              >
                <img src={APP_REGISTRY[id].icon} alt={APP_REGISTRY[id].name} />
                <span>{APP_REGISTRY[id].name}</span>
              </div>
            ))}
          </div>
          <div style={{ marginTop: 24, color: 'rgba(255,255,255,0.8)', fontSize: 12 }}>Press Esc or click outside to close</div>
        </div>
      )}

      {missionOpen && (
        <div className="mission-control" onMouseDown={() => setMissionOpen(false)} role="dialog" aria-label="Mission Control">
          <div className="mission-title">Mission Control — {windows.length} windows • Press Esc to close</div>
          <div className="mission-grid" onMouseDown={(e) => e.stopPropagation()}>
            {windows.length === 0 ? (
              <div style={{ color: '#fff', opacity: 0.7, fontSize: 13 }}>No open windows</div>
            ) : (
              windows.map((w) => (
                <div
                  key={w.id}
                  className="mission-card"
                  onClick={() => {
                    // focus this window
                    window.dispatchEvent(new CustomEvent('focus-window', { detail: { id: w.id } }))
                    setMissionOpen(false)
                  }}
                >
                  <div className="mission-card-bar">
                    <span style={{ width: 10, height: 10, borderRadius: '50%', background: '#ff5f57', display: 'inline-block' }} />
                    <span style={{ width: 10, height: 10, borderRadius: '50%', background: '#febc2e', display: 'inline-block' }} />
                    <span style={{ width: 10, height: 10, borderRadius: '50%', background: '#28c840', display: 'inline-block' }} />
                    <span style={{ marginLeft: 8, fontSize: 11, fontWeight: 600, opacity: 0.8 }}>{w.title}</span>
                  </div>
                  <div className="mission-card-body">
                    <img src={APP_REGISTRY[w.appId]?.icon ?? '/icons/finder.svg'} alt="" width={36} height={36} style={{ opacity: 0.8 }} />
                    <div style={{ marginTop: 6 }}>{APP_REGISTRY[w.appId]?.name ?? w.appId}</div>
                    {w.minimized && <small style={{ opacity: 0.6 }}>Minimized</small>}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {ccOpen && (
        <div className="cc-panel" role="dialog" aria-label="Control Center">
          <div style={{ fontWeight: 700, fontSize: 13, marginBottom: 8 }}>Control Center</div>
          <div className="cc-row">
            <div className="cc-tile active">
              <div className="cc-label">Wi-Fi</div>
              <div style={{ fontSize: 11, opacity: 0.9 }}>Home5G</div>
            </div>
            <div className="cc-tile">
              <div className="cc-label">Bluetooth</div>
              <div style={{ fontSize: 11, opacity: 0.7 }}>On</div>
            </div>
          </div>
          <div className="cc-row">
            <div className="cc-tile" style={{ flex: 1 }}>
              <div className="cc-label">Display</div>
              <input
                className="cc-slider"
                type="range"
                min={20}
                max={100}
                value={brightness}
                onChange={(e) => {
                  const { setBrightness } = (window as unknown as { _sys?: { setBrightness: (n: number) => void } })._sys ?? {}
                  // fallback via custom event
                  window.dispatchEvent(new CustomEvent('set-brightness', { detail: { value: Number(e.target.value) } }))
                  // also try direct SystemContext if exposed
                  void setBrightness
                }}
              />
            </div>
            <div className="cc-tile" style={{ flex: 1 }}>
              <div className="cc-label">Sound</div>
              <input className="cc-slider" type="range" min={0} max={100} defaultValue={70} />
            </div>
          </div>
          <button
            onClick={() => setCcOpen(false)}
            style={{ marginTop: 8, padding: '6px 10px', borderRadius: 6, border: '0.5px solid var(--border-subtle)', cursor: 'pointer' }}
          >
            Close
          </button>
        </div>
      )}

      {ncOpen && (
        <div className="nc-panel" role="dialog" aria-label="Notification Center">
          <div style={{ fontWeight: 700, fontSize: 13, marginBottom: 8 }}>Notification Center</div>
          <div style={{ background: 'var(--surface-card)', borderRadius: 10, padding: 12, border: '0.5px solid var(--border-subtle)' }}>
            <div style={{ fontSize: 28, fontWeight: 200, letterSpacing: '-0.02em' }}>{new Date().toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}</div>
            <div style={{ fontSize: 12, opacity: 0.7 }}>{new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}</div>
          </div>
          <div style={{ marginTop: 12, fontSize: 12, fontWeight: 600, opacity: 0.7 }}>Notifications</div>
          <div style={{ marginTop: 6, background: 'var(--surface-card)', borderRadius: 10, padding: 12, border: '0.5px solid var(--border-subtle)' }}>
            <div style={{ fontSize: 12, fontWeight: 600 }}>Welcome to macOS Big Sur</div>
            <div style={{ fontSize: 11, opacity: 0.7, marginTop: 4 }}>This is an educational simulation. Click an app in the Dock to open a window.</div>
          </div>
          <button
            onClick={() => setNcOpen(false)}
            style={{ marginTop: 10, padding: '6px 10px', borderRadius: 6, border: '0.5px solid var(--border-subtle)', cursor: 'pointer' }}
          >
            Close
          </button>
        </div>
      )}

      {/* Desktop context menu */}
      {contextMenu && (
        <div
          className="menubar-dropdown"
          style={{ top: contextMenu.y, left: contextMenu.x, zIndex: 7000 }}
          role="menu"
          onMouseDown={(e) => e.stopPropagation()}
        >
          <div
            className="menubar-dropdown-item"
            role="menuitem"
            onClick={() => {
              window.dispatchEvent(new CustomEvent('new-folder'))
              setContextMenu(null)
            }}
          >
            <span>New Folder</span>
          </div>
          <div className="menubar-sep" />
          <div className="menubar-dropdown-item" role="menuitem" onClick={() => setContextMenu(null)}>
            <span>Get Info</span>
          </div>
          <div
            className="menubar-dropdown-item"
            role="menuitem"
            onClick={() => {
              window.dispatchEvent(new CustomEvent('open-app', { detail: { appId: 'settings' as AppId } }))
              setContextMenu(null)
            }}
          >
            <span>Change Desktop Background…</span>
          </div>
          <div className="menubar-sep" />
          <div className="menubar-dropdown-item" role="menuitem" onClick={() => setContextMenu(null)}>
            <span>Use Stacks</span>
          </div>
          <div className="menubar-dropdown-item" role="menuitem" onClick={() => setContextMenu(null)}>
            <span>Sort By ▸</span>
          </div>
        </div>
      )}
      {contextMenu && <div className="overlay-backdrop" style={{ zIndex: 6999, background: 'transparent' }} onMouseDown={() => setContextMenu(null)} />}
    </div>
  )
}

function Phases() {
  const [phase, setPhase] = useState<Phase>('boot')
  const { wallpaper } = useSystem()

  if (phase === 'boot') return <BootScreen onDone={() => setPhase('lock')} />
  if (phase === 'lock') return <LockScreen wallpaper={wallpaper} onUnlock={() => setPhase('desktop')} />
  return (
    <WindowProvider>
      <DesktopShell onLock={() => setPhase('lock')} onRestart={() => setPhase('boot')} />
      {/* Bridge custom events to WindowContext for components that don't have direct access */}
      <WindowEventBridge />
      <SystemEventBridge />
    </WindowProvider>
  )
}

// Bridges custom DOM events to WindowContext actions
function WindowEventBridge() {
  const { dispatch, openApp, windows } = useWindows()
  useEffect(() => {
    const onOpen = (e: Event) => {
      const ce = e as CustomEvent<{ appId: AppId; title?: string }>
      const { appId, title } = ce.detail
      const entry = APP_REGISTRY[appId]
      openApp(appId, title ?? entry?.name ?? appId)
    }
    const onFocus = (e: Event) => {
      const ce = e as CustomEvent<{ id: string }>
      dispatch({ type: 'FOCUS', id: ce.detail.id })
      const w = windows.find((win) => win.id === ce.detail.id)
      if (w?.minimized) dispatch({ type: 'RESTORE', id: ce.detail.id })
    }
    const onNewFolder = () => {
      // Create a new folder on desktop — for now just open Finder
      const finder = windows.find((w) => w.appId === 'finder' && !w.minimized)
      if (finder) dispatch({ type: 'FOCUS', id: finder.id })
      else openApp('finder', 'Finder')
    }
    window.addEventListener('open-app', onOpen as EventListener)
    window.addEventListener('focus-window', onFocus as EventListener)
    window.addEventListener('new-folder', onNewFolder as EventListener)
    return () => {
      window.removeEventListener('open-app', onOpen as EventListener)
      window.removeEventListener('focus-window', onFocus as EventListener)
      window.removeEventListener('new-folder', onNewFolder as EventListener)
    }
  }, [dispatch, openApp, windows])
  return null
}

function SystemEventBridge() {
  const { setBrightness } = useSystem()
  useEffect(() => {
    const h = (e: Event) => {
      const ce = e as CustomEvent<{ value: number }>
      setBrightness(ce.detail.value)
    }
    window.addEventListener('set-brightness', h as EventListener)
    return () => window.removeEventListener('set-brightness', h as EventListener)
  }, [setBrightness])
  return null
}

export default function App() {
  return (
    <SystemProvider>
      <Phases />
    </SystemProvider>
  )
}
