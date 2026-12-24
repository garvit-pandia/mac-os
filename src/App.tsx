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
  const [helpTitle, setHelpTitle] = useState<string | null>(null)
  const [viewOptionsOpen, setViewOptionsOpen] = useState(false)
  const [iconSize, setIconSize] = useState<'small' | 'medium' | 'large'>('medium')
  const [launchpadQuery, setLaunchpadQuery] = useState('')
  const [desktopIconSelected, setDesktopIconSelected] = useState(false)

  const closeOverlays = useCallback(() => {
    setSpotlightOpen(false)
    setLaunchpadOpen(false)
    setMissionOpen(false)
    setCcOpen(false)
    setNcOpen(false)
    setContextMenu(null)
    setHelpTitle(null)
    setViewOptionsOpen(false)
  }, [])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const isMac = navigator.platform.toUpperCase().includes('MAC')
      const mod = isMac ? e.metaKey : e.ctrlKey
      if (mod && e.code === 'Space') {
        e.preventDefault()
        setSpotlightOpen((v) => !v)
      } else if (e.key === 'Escape') {
        if (
          spotlightOpen ||
          launchpadOpen ||
          missionOpen ||
          ccOpen ||
          ncOpen ||
          contextMenu ||
          helpTitle ||
          viewOptionsOpen
        ) {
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
  }, [spotlightOpen, launchpadOpen, missionOpen, ccOpen, ncOpen, contextMenu, helpTitle, viewOptionsOpen, closeOverlays])

  useEffect(() => {
    const h = () => setLaunchpadOpen(true)
    window.addEventListener('open-launchpad', h as EventListener)
    return () => window.removeEventListener('open-launchpad', h as EventListener)
  }, [])

  useEffect(() => {
    if (launchpadOpen) setLaunchpadQuery('')
  }, [launchpadOpen])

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
      setDesktopIconSelected(false)
      const active = document.activeElement
      if (active instanceof HTMLElement && active !== document.body) active.blur()
    }
  }, [ccOpen, ncOpen])

  const onDesktopContextMenu = useCallback((e: React.MouseEvent) => {
    e.preventDefault()
    // Right-clicking inside an app window or menu bar belongs to that surface, not the desktop.
    if ((e.target as HTMLElement).closest('.window, .menubar, .menubar-dropdown')) return
    const menuW = 248
    const menuH = 236
    setContextMenu({
      x: Math.max(8, Math.min(e.clientX, window.innerWidth - menuW)),
      y: Math.max(32, Math.min(e.clientY, window.innerHeight - menuH)),
    })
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
        onShowViewOptions={() => setViewOptionsOpen(true)}
        onShowHelp={(appName) => setHelpTitle(appName)}
      />

      <div className="desktop-icons" aria-label="Desktop icons" style={{ visibility: ncOpen ? 'hidden' : undefined }}>
        <div
          className={`desktop-icon${desktopIconSelected ? ' selected' : ''}`}
          role="button"
          tabIndex={0}
          aria-pressed={desktopIconSelected}
          onClick={() => setDesktopIconSelected(true)}
          onDoubleClick={() => window.dispatchEvent(new CustomEvent('open-app', { detail: { appId: 'finder' as AppId } }))}
          onKeyDown={(e) => {
            if (e.key === 'Enter') window.dispatchEvent(new CustomEvent('open-app', { detail: { appId: 'finder' as AppId } }))
            else if (e.key === ' ') {
              e.preventDefault()
              setDesktopIconSelected(true)
            }
          }}
        >
          <div
            className="desktop-icon-img"
            style={{
              width: iconSize === 'small' ? 42 : iconSize === 'large' ? 66 : 54,
              height: iconSize === 'small' ? 42 : iconSize === 'large' ? 66 : 54,
            }}
          >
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
            value={launchpadQuery}
            autoFocus
            onPointerDown={(e) => e.stopPropagation()}
            onChange={(e) => setLaunchpadQuery(e.target.value)}
          />
          <div className="launchpad-grid" onPointerDown={(e) => e.stopPropagation()}>
            {(Object.keys(APP_REGISTRY) as AppId[])
              .filter((id) => APP_REGISTRY[id].name.toLowerCase().includes(launchpadQuery.trim().toLowerCase()))
              .map((id) => (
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
            {launchpadQuery.trim() !== '' &&
              !(Object.keys(APP_REGISTRY) as AppId[]).some((id) =>
                APP_REGISTRY[id].name.toLowerCase().includes(launchpadQuery.trim().toLowerCase()),
              ) && (
                <div style={{ gridColumn: '1 / -1', color: 'rgba(255,255,255,0.8)', fontSize: 13, textAlign: 'center' }}>
                  No apps match “{launchpadQuery}”
                </div>
              )}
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

      {helpTitle && (
        <>
          <div
            className="overlay-backdrop"
            style={{ zIndex: 7500, background: 'rgba(0, 0, 0, 0.18)' }}
            onPointerDown={() => setHelpTitle(null)}
          />
          <div
            role="dialog"
            aria-label={`${helpTitle} Help`}
            style={{
              position: 'fixed',
              top: '18vh',
              left: '50%',
              transform: 'translateX(-50%)',
              width: 'min(460px, 92vw)',
              background: 'var(--surface-window)',
              color: 'var(--text-primary)',
              border: '0.5px solid rgba(0, 0, 0, 0.14)',
              borderRadius: 12,
              boxShadow: '0 24px 80px rgba(0, 0, 0, 0.35)',
              padding: 20,
              zIndex: 7501,
            }}
          >
            <div style={{ fontSize: 16, fontWeight: 700, marginBottom: 8 }}>{helpTitle} Help</div>
            <div style={{ fontSize: 13, lineHeight: 1.5, opacity: 0.85 }}>
              Open Spotlight with ⌘Space (or Ctrl+Space outside macOS) and Launchpad from the Dock. Use the File, Edit,
              View and Window menus for window and text commands. Press Esc to close menus and overlays.
            </div>
            <button
              type="button"
              onClick={() => setHelpTitle(null)}
              style={{
                marginTop: 16,
                padding: '5px 14px',
                borderRadius: 6,
                border: 'none',
                background: 'var(--accent)',
                color: '#fff',
                cursor: 'pointer',
                fontSize: 13,
              }}
            >
              Done
            </button>
          </div>
        </>
      )}

      {viewOptionsOpen && (
        <>
          <div
            className="overlay-backdrop"
            style={{ zIndex: 7500, background: 'rgba(0, 0, 0, 0.18)' }}
            onPointerDown={() => setViewOptionsOpen(false)}
          />
          <div
            role="dialog"
            aria-label="Desktop View Options"
            style={{
              position: 'fixed',
              top: '18vh',
              left: '50%',
              transform: 'translateX(-50%)',
              width: 'min(360px, 92vw)',
              background: 'var(--surface-window)',
              color: 'var(--text-primary)',
              border: '0.5px solid rgba(0, 0, 0, 0.14)',
              borderRadius: 12,
              boxShadow: '0 24px 80px rgba(0, 0, 0, 0.35)',
              padding: 20,
              zIndex: 7501,
            }}
          >
            <div style={{ fontSize: 15, fontWeight: 700, marginBottom: 12 }}>Desktop View Options</div>
            <div style={{ fontSize: 12, opacity: 0.7, marginBottom: 8 }}>Icon size</div>
            <div style={{ display: 'flex', gap: 6 }}>
              {(['small', 'medium', 'large'] as const).map((size) => (
                <button
                  key={size}
                  type="button"
                  aria-pressed={iconSize === size}
                  onClick={() => setIconSize(size)}
                  style={{
                    flex: 1,
                    padding: '6px 8px',
                    borderRadius: 6,
                    border: '0.5px solid rgba(0, 0, 0, 0.18)',
                    background: iconSize === size ? 'var(--accent)' : 'transparent',
                    color: iconSize === size ? '#fff' : 'inherit',
                    cursor: 'pointer',
                    fontSize: 12,
                    textTransform: 'capitalize',
                  }}
                >
                  {size}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => setViewOptionsOpen(false)}
              style={{
                marginTop: 16,
                padding: '5px 14px',
                borderRadius: 6,
                border: 'none',
                background: 'var(--accent)',
                color: '#fff',
                cursor: 'pointer',
                fontSize: 13,
              }}
            >
              Done
            </button>
          </div>
        </>
      )}

      {contextMenu && (
        <div
          className="menubar-dropdown"
          style={{ position: 'fixed', top: contextMenu.y, left: contextMenu.x, zIndex: 7000 }}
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
          <div
            className="menubar-dropdown-item"
            role="menuitem"
            onClick={() => {
              window.dispatchEvent(new CustomEvent('open-app', { detail: { appId: 'about' as AppId } }))
              setContextMenu(null)
            }}
          >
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
          <div
            className="menubar-dropdown-item disabled"
            role="menuitem"
            aria-disabled="true"
            title="Not available in this demo"
          >
            <span>Use Stacks</span>
          </div>
          <div
            className="menubar-dropdown-item disabled"
            role="menuitem"
            aria-disabled="true"
            title="Not available in this demo"
          >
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
