import { useCallback, useEffect, useState } from 'react'
import BootScreen from './shell/BootScreen'
import LockScreen from './shell/LockScreen'
import MenuBar from './shell/MenuBar'
import Dock from './shell/Dock'
import WindowFrame from './shell/WindowFrame'
import Spotlight from './shell/Spotlight'
import ControlCenter from './shell/ControlCenter'
import NotificationCenter from './shell/NotificationCenter'
import { SystemProvider, useSystem } from './os/SystemContext'
import { WindowProvider, useWindows } from './os/WindowContext'
import { WALLPAPER_SRC } from './os/types'
import type { AppId, Phase } from './os/types'
import { APP_REGISTRY } from './os/apps'
import Placeholder from './apps/Placeholder'
import Finder from './apps/Finder'
import TerminalApp from './apps/TerminalApp'
import CalculatorApp from './apps/CalculatorApp'
import NotesApp from './apps/NotesApp'
import TextEditApp from './apps/TextEditApp'
import PhotosApp from './apps/PhotosApp'
import MusicApp from './apps/MusicApp'
import CalendarApp from './apps/CalendarApp'
import SafariApp from './apps/SafariApp'
import SystemPreferencesApp from './apps/SystemPreferencesApp'

function AboutThisMac() {
  return (
    <div style={{ padding: 20, textAlign: 'center', height: '100%', display: 'grid', placeItems: 'center' }}>
      <div>
        <img src="/icons/apple.svg" alt="" width={48} height={48} style={{ filter: 'invert(0)', margin: '0 auto', display: 'block', opacity: 0.9 }} />
        <div style={{ fontSize: 18, fontWeight: 700, marginTop: 10 }}>macOS Big Sur</div>
        <div style={{ fontSize: 12, opacity: 0.7, marginTop: 4 }}>Version 11.7 · Build 20G817</div>
        <div style={{ fontSize: 11, opacity: 0.55, marginTop: 8, maxWidth: 300, lineHeight: 1.4 }}>
          Unofficial educational demo. Apple, macOS and Big Sur are trademarks of Apple Inc. Wallpapers and iconography
          recreated for non-commercial study.
        </div>
      </div>
    </div>
  )
}

function AppContent({
  appId,
  windowId,
  file,
}: {
  appId: AppId
  windowId: string
  file?: { path: string; content?: string }
}) {
  switch (appId) {
    case 'finder':
      return <Finder windowId={windowId} />
    case 'terminal':
      return <TerminalApp />
    case 'calculator':
      return <CalculatorApp />
    case 'notes':
      return <NotesApp />
    case 'textedit':
      return <TextEditApp initialFile={file} />
    case 'photos':
      return <PhotosApp windowId={windowId} />
    case 'music':
      return <MusicApp windowId={windowId} />
    case 'calendar':
      return <CalendarApp windowId={windowId} />
    case 'safari':
      return <SafariApp />
    case 'settings':
      return <SystemPreferencesApp />
    case 'about':
      return <AboutThisMac />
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
  const { windows, order, activeId, openApp } = useWindows()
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
      } else if (e.key === 'F3') {
        e.preventDefault()
        setMissionOpen((v) => !v)
      } else if (e.key === 'F4') {
        e.preventDefault()
        setLaunchpadOpen((v) => !v)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [spotlightOpen, launchpadOpen, missionOpen, ccOpen, ncOpen, contextMenu, closeOverlays])

  useEffect(() => {
    const h = () => setLaunchpadOpen(true)
    window.addEventListener('open-launchpad', h as EventListener)
    return () => window.removeEventListener('open-launchpad', h as EventListener)
  }, [])

  const onDesktopPointerDown = useCallback((e: React.PointerEvent) => {
    if (ccOpen || ncOpen) {
      setCcOpen(false)
      setNcOpen(false)
    }
    // Tapping bare wallpaper should clear any control that kept focus after a tap
    // (Safari/iOS leaves focus on the last tapped control when tapping non-focusable areas).
    const target = e.target as HTMLElement
    const onWallpaper =
      target === e.currentTarget ||
      target.classList.contains('desktop-stage') ||
      target.classList.contains('desktop-wallpaper')
    if (onWallpaper) {
      const active = document.activeElement
      if (active instanceof HTMLElement && active !== document.body) active.blur()
    }
  }, [ccOpen, ncOpen])

  const onDesktopContextMenu = useCallback((e: React.MouseEvent) => {
    e.preventDefault()
    // Right-clicking inside an app window belongs to that window, not the desktop.
    if ((e.target as HTMLElement).closest('.window')) return
    setContextMenu({ x: e.clientX, y: e.clientY })
  }, [])

  const visibleWindows = windows.filter((w) => !w.minimized)
  const sorted = [...visibleWindows].sort((a, b) => order.indexOf(a.id) - order.indexOf(b.id))

  const handleSpotlightOpenApp = useCallback(
    (id: AppId) => {
      const entry = APP_REGISTRY[id]
      openApp(id, entry?.name ?? id)
      setSpotlightOpen(false)
    },
    [openApp],
  )

  return (
    <div className="desktop-root" onPointerDown={onDesktopPointerDown} onContextMenu={onDesktopContextMenu}>
      <div className="desktop-wallpaper" style={{ backgroundImage: `url(${WALLPAPER_SRC[wallpaper]})` }} />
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

      <div className="desktop-icons" aria-label="Desktop icons">
        <div
          className="desktop-icon"
          role="button"
          tabIndex={0}
          onDoubleClick={() => window.dispatchEvent(new CustomEvent('open-app', { detail: { appId: 'finder' as AppId } }))}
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

      <div className="desktop-stage" style={{ position: 'absolute', inset: 0, top: 'var(--menubar-h)', overflow: 'hidden' }}>
        {sorted.map((win) => {
          const isFocused = activeId === win.id
          const zIndex = 10 + order.indexOf(win.id)
          return (
            <WindowFrame key={win.id} win={win} isFocused={isFocused} zIndex={zIndex}>
              <AppContent appId={win.appId} windowId={win.id} file={win.initialFile} />
            </WindowFrame>
          )
        })}
      </div>

      <Dock onOpenLaunchpad={() => setLaunchpadOpen(true)} />

      <Spotlight open={spotlightOpen} onClose={() => setSpotlightOpen(false)} onOpenApp={handleSpotlightOpenApp} />

      {launchpadOpen && (
        <div className="launchpad" onPointerDown={() => setLaunchpadOpen(false)} role="dialog" aria-label="Launchpad">
          <input
            className="launchpad-search"
            placeholder="Search"
            autoFocus
            onPointerDown={(e) => e.stopPropagation()}
            onChange={(e) => {
              const q = e.target.value.toLowerCase()
              // filter client-side: hide non-matching via CSS? For now just allow typing, visual filter not required
              void q
            }}
          />
          <div className="launchpad-grid" onPointerDown={(e) => e.stopPropagation()}>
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
        <div className="mission-control" onPointerDown={() => setMissionOpen(false)} role="dialog" aria-label="Mission Control">
          <div className="mission-title">Mission Control — {windows.length} windows • Press Esc to close</div>
          <div className="mission-grid" onPointerDown={(e) => e.stopPropagation()}>
            {windows.length === 0 ? (
              <div style={{ color: '#fff', opacity: 0.7, fontSize: 13 }}>No open windows</div>
            ) : (
              windows.map((w) => (
                <div
                  key={w.id}
                  className="mission-card"
                  onClick={() => {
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

      <ControlCenter open={ccOpen} onClose={() => setCcOpen(false)} />
      <NotificationCenter open={ncOpen} onClose={() => setNcOpen(false)} />

      {contextMenu && (
        <div
          className="menubar-dropdown"
          style={{ top: contextMenu.y, left: contextMenu.x, zIndex: 7000 }}
          role="menu"
          onPointerDown={(e) => e.stopPropagation()}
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
      {contextMenu && <div className="overlay-backdrop" style={{ zIndex: 6999, background: 'transparent' }} onPointerDown={() => setContextMenu(null)} />}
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
      <WindowEventBridge />
      <SystemEventBridge />
    </WindowProvider>
  )
}

function WindowEventBridge() {
  const { dispatch, openApp, windows } = useWindows()
  useEffect(() => {
    const onOpen = (e: Event) => {
      const ce = e as CustomEvent<{
        appId: AppId
        title?: string
        file?: { name?: string; content?: string }
        path?: string
      }>
      const { appId, title, file } = ce.detail
      const entry = APP_REGISTRY[appId]
      const initialFile = file && ce.detail.path ? { path: ce.detail.path, content: file.content } : undefined
      const resolvedTitle = title ?? (appId === 'textedit' && file?.name ? file.name : entry?.name ?? appId)
      openApp(appId, resolvedTitle, undefined, initialFile)
    }
    const onFocus = (e: Event) => {
      const ce = e as CustomEvent<{ id: string }>
      dispatch({ type: 'FOCUS', id: ce.detail.id })
      const w = windows.find((win) => win.id === ce.detail.id)
      if (w?.minimized) dispatch({ type: 'RESTORE', id: ce.detail.id })
    }
    const onNewFolder = () => {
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
