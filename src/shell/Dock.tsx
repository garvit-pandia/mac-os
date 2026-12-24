import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useWindows } from '../os/WindowContext'
import { useSystem } from '../os/SystemContext'
import type { AppId } from '../os/types'
import { dockScale, dockTranslateY } from './dockMath'

// Re-export helpers for spec "Export helper pure function in same file"
export { dockScale, dockTranslateY }
export const dockTranslate = dockTranslateY
export const dockLift = dockTranslateY

type DockAppId = AppId | 'launchpad' | 'trash'

interface DockProps {
  onOpenApp?: (appId: AppId) => void
  onOpenLaunchpad?: () => void
}

const DOCK_ORDER: DockAppId[] = [
  'finder',
  'launchpad',
  'safari',
  'photos',
  'calendar',
  'notes',
  'music',
  'settings',
  'terminal',
  'calculator',
  'textedit',
  'trash',
]

const DOCK_META: Record<DockAppId, { name: string; icon: string }> = {
  finder: { name: 'Finder', icon: '/icons/finder.svg' },
  launchpad: { name: 'Launchpad', icon: '/icons/launchpad.svg' },
  safari: { name: 'Safari', icon: '/icons/safari.svg' },
  photos: { name: 'Photos', icon: '/icons/photos.svg' },
  calendar: { name: 'Calendar', icon: '/icons/calendar.svg' },
  notes: { name: 'Notes', icon: '/icons/notes.svg' },
  music: { name: 'Music', icon: '/icons/music.svg' },
  settings: { name: 'System Preferences', icon: '/icons/settings.svg' },
  terminal: { name: 'Terminal', icon: '/icons/terminal.svg' },
  calculator: { name: 'Calculator', icon: '/icons/calculator.svg' },
  textedit: { name: 'TextEdit', icon: '/icons/textedit.svg' },
  trash: { name: 'Trash', icon: '/icons/trash.svg' },
  // `about` is not in dock but keep for completeness if ever referenced
  about: { name: 'About This Mac', icon: '/icons/finder.svg' },
} as Record<DockAppId, { name: string; icon: string }>

export default function Dock({ onOpenApp, onOpenLaunchpad }: DockProps) {
  const { windows, activeId, dispatch, openApp } = useWindows()
  const { dockMagnify } = useSystem()

  const dockRef = useRef<HTMLDivElement>(null)
  const itemRefs = useRef<Map<string, HTMLDivElement>>(new Map())
  const [cursorX, setCursorX] = useState<number | null>(null)
  const rafRef = useRef<number>(0)
  const pendingX = useRef<number | null>(null)
  const [bouncing, setBouncing] = useState<Set<string>>(new Set())
  const prevIdsRef = useRef<Set<string>>(new Set())
  const [contextMenu, setContextMenu] = useState<{ appId: DockAppId; x: number; y: number } | null>(null)

  // Trigger bounce for 700ms
  const triggerBounce = useCallback((appId: string) => {
    setBouncing((prev) => {
      const next = new Set(prev)
      next.add(appId)
      return next
    })
    const win = typeof window !== 'undefined' ? window : (globalThis as unknown as { setTimeout: typeof setTimeout })
    win.setTimeout(() => {
      setBouncing((prev) => {
        const next = new Set(prev)
        next.delete(appId)
        return next
      })
    }, 700)
  }, [])

  // Detect newly opened windows -> bounce
  useEffect(() => {
    const currentIds = new Set(windows.map((w) => w.id))
    const prevIds = prevIdsRef.current
    if (prevIds.size !== 0) {
      for (const w of windows) {
        if (!prevIds.has(w.id)) {
          triggerBounce(w.appId)
        }
      }
    }
    prevIdsRef.current = currentIds
  }, [windows, triggerBounce])

  // Close context menu on outside click / Esc
  useEffect(() => {
    if (!contextMenu) return
    const onDown = (e: PointerEvent) => {
      const t = e.target as HTMLElement
      if (t.closest('[data-dock-context-menu]')) return
      setContextMenu(null)
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setContextMenu(null)
    }
    document.addEventListener('pointerdown', onDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('pointerdown', onDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [contextMenu])

  const handleMouseMove = useCallback(
    (e: React.MouseEvent) => {
      if (!dockMagnify) return
      pendingX.current = e.clientX
      if (rafRef.current) return
      rafRef.current = requestAnimationFrame(() => {
        rafRef.current = 0
        if (pendingX.current !== null) {
          setCursorX(pendingX.current)
        }
      })
    },
    [dockMagnify],
  )

  const handleMouseLeave = useCallback(() => {
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current)
      rafRef.current = 0
    }
    pendingX.current = null
    setCursorX(null)
  }, [])

  const getScale = useCallback(
    (appId: string): { scale: number; translateY: number } => {
      if (!dockMagnify || cursorX === null) return { scale: 1, translateY: 0 }
      const el = itemRefs.current.get(appId)
      if (!el) return { scale: 1, translateY: 0 }
      const rect = el.getBoundingClientRect()
      const centerX = rect.left + rect.width / 2
      const distance = Math.abs(cursorX - centerX)
      const scale = dockScale(distance)
      const translateY = dockTranslateY(scale)
      return { scale, translateY }
    },
    [cursorX, dockMagnify],
  )

  const handleItemClick = useCallback(
    (appId: DockAppId) => {
      // Launchpad is an overlay, not a window — dispatch custom event
      if (appId === 'launchpad') {
        if (onOpenLaunchpad) onOpenLaunchpad()
        if (typeof window !== 'undefined') window.dispatchEvent(new CustomEvent('open-launchpad'))
        triggerBounce(appId)
        return
      }

      if (appId === 'trash') {
        const finderMinimized = windows.filter((w) => w.appId === 'finder' && w.minimized)
        const finderOpen = windows.filter((w) => w.appId === 'finder' && !w.minimized)
        if (finderMinimized.length > 0) {
          const last = finderMinimized[finderMinimized.length - 1]
          dispatch({ type: 'RESTORE', id: last.id })
          dispatch({ type: 'FOCUS', id: last.id })
          return
        }
        if (finderOpen.length > 0) {
          const isFocused = activeId ? finderOpen.some((w) => w.id === activeId) : false
          if (!isFocused) {
            const toFocus = finderOpen[finderOpen.length - 1]
            dispatch({ type: 'FOCUS', id: toFocus.id })
          }
          return
        }
        if (onOpenApp) onOpenApp('finder')
        else openApp('finder', 'Finder')
        triggerBounce(appId)
        return
      }

      // Real appId
      const typedId = appId as AppId
      const openWins = windows.filter((w) => w.appId === typedId && !w.minimized)
      const minimizedWins = windows.filter((w) => w.appId === typedId && w.minimized)

      if (minimizedWins.length > 0) {
        const toRestore = minimizedWins[minimizedWins.length - 1]
        dispatch({ type: 'RESTORE', id: toRestore.id })
        dispatch({ type: 'FOCUS', id: toRestore.id })
        return
      }
      if (openWins.length > 0) {
        const isFocused = activeId ? openWins.some((w) => w.id === activeId) : false
        if (isFocused) {
          // focused -> leave (spec: do nothing)
          return
        }
        const toFocus = openWins[openWins.length - 1]
        dispatch({ type: 'FOCUS', id: toFocus.id })
        return
      }
      // Closed -> open
      const meta = DOCK_META[typedId]
      const title = meta?.name ?? typedId
      if (onOpenApp) onOpenApp(typedId)
      else openApp(typedId, title)
      triggerBounce(appId)
    },
    [windows, activeId, dispatch, openApp, onOpenApp, onOpenLaunchpad, triggerBounce],
  )

  const handleContextMenu = useCallback((e: React.MouseEvent, appId: DockAppId) => {
    e.preventDefault()
    setContextMenu({ appId, x: e.clientX, y: e.clientY })
  }, [])

  const minimizedWindows = useMemo(() => windows.filter((w) => w.minimized), [windows])

  const mainOrder = useMemo(() => DOCK_ORDER.filter((id) => id !== 'trash'), [])

  const isActive = useCallback(
    (appId: DockAppId): boolean => {
      if (appId === 'launchpad' || appId === 'trash') return false
      return windows.some((w) => w.appId === appId && !w.minimized)
    },
    [windows],
  )

  const handleQuit = useCallback(
    (appId: DockAppId) => {
      if (appId === 'launchpad' || appId === 'trash') {
        setContextMenu(null)
        return
      }
      const typed = appId as AppId
      const wins = windows.filter((w) => w.appId === typed)
      for (const w of wins) {
        dispatch({ type: 'CLOSE', id: w.id })
      }
      setContextMenu(null)
    },
    [windows, dispatch],
  )

  const handleOpenFromMenu = useCallback(
    (appId: DockAppId) => {
      setContextMenu(null)
      handleItemClick(appId)
    },
    [handleItemClick],
  )

  // Trash icon source: full if any minimized windows exist (spec keeps simple)
  const trashIcon = minimizedWindows.length > 0 ? '/icons/trash-full.svg' : '/icons/trash.svg'

  return (
    <>
      <div className="dock-wrap" role="toolbar" aria-label="Dock">
        <div
          ref={dockRef}
          className="dock"
          onMouseMove={handleMouseMove}
          onMouseLeave={handleMouseLeave}
        >
          {mainOrder.map((appId) => {
            const meta = DOCK_META[appId]
            const active = isActive(appId)
            const isBouncing = bouncing.has(appId)
            const { scale, translateY } = getScale(appId)
            const style: React.CSSProperties =
              scale !== 1 ? { transform: `scale(${scale}) translateY(${translateY}px)` } : {}

            return (
              <div
                key={appId}
                ref={(el) => {
                  if (el) itemRefs.current.set(appId, el)
                  else itemRefs.current.delete(appId)
                }}
                className={`dock-item${active ? ' is-active' : ''}${isBouncing ? ' bouncing' : ''}`}
                style={style}
                role="button"
                tabIndex={0}
                aria-label={meta.name}
                onClick={() => handleItemClick(appId)}
                onContextMenu={(e) => handleContextMenu(e, appId)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault()
                    handleItemClick(appId)
                  }
                }}
              >
                <div className="dock-icon">
                  <img src={meta.icon} alt={meta.name} draggable={false} />
                </div>
                <div className="dock-dot" aria-hidden="true" />
                <div className="dock-tooltip" role="tooltip">
                  {meta.name}
                </div>
              </div>
            )
          })}

          {/* Minimized windows slot before Trash */}
          {minimizedWindows.length > 0 &&
            minimizedWindows.map((win) => {
              const meta = DOCK_META[win.appId as DockAppId] ?? { name: win.title, icon: '/icons/finder.svg' }
              const minKey = `min-${win.id}`
              const { scale, translateY } = getScale(minKey)
              const style: React.CSSProperties =
                scale !== 1 ? { transform: `scale(${scale}) translateY(${translateY}px)` } : {}
              const isFocused = activeId === win.id

              return (
                <div
                  key={minKey}
                  ref={(el) => {
                    if (el) itemRefs.current.set(minKey, el)
                    else itemRefs.current.delete(minKey)
                  }}
                  className={`dock-item${isFocused ? ' is-active' : ''}`}
                  style={style}
                  role="button"
                  tabIndex={0}
                  aria-label={win.title}
                  onClick={() => {
                    dispatch({ type: 'RESTORE', id: win.id })
                    dispatch({ type: 'FOCUS', id: win.id })
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault()
                      dispatch({ type: 'RESTORE', id: win.id })
                      dispatch({ type: 'FOCUS', id: win.id })
                    }
                  }}
                  title={win.title}
                >
                  <div className="dock-icon" style={{ border: '1px solid rgba(0,0,0,0.08)' }}>
                    <img src={meta.icon} alt={win.title} draggable={false} />
                  </div>
                  <div className="dock-dot" style={{ opacity: 1, background: 'rgba(0,0,0,0.45)' }} />
                  <div className="dock-tooltip" role="tooltip">
                    {win.title}
                  </div>
                </div>
              )
            })}

          <div className="dock-sep" aria-hidden="true" />

          {/* Trash */}
          {(() => {
            const appId: DockAppId = 'trash'
            const meta = DOCK_META[appId]
            const isBouncing = bouncing.has(appId)
            const { scale, translateY } = getScale(appId)
            const style: React.CSSProperties =
              scale !== 1 ? { transform: `scale(${scale}) translateY(${translateY}px)` } : {}
            return (
              <div
                key={appId}
                ref={(el) => {
                  if (el) itemRefs.current.set(appId, el)
                  else itemRefs.current.delete(appId)
                }}
                className={`dock-item${isBouncing ? ' bouncing' : ''}`}
                style={style}
                role="button"
                tabIndex={0}
                aria-label={meta.name}
                onClick={() => handleItemClick(appId)}
                onContextMenu={(e) => handleContextMenu(e, appId)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault()
                    handleItemClick(appId)
                  }
                }}
              >
                <div className="dock-icon" style={{ background: 'transparent', boxShadow: 'none' }}>
                  <img
                    src={trashIcon}
                    alt={meta.name}
                    draggable={false}
                    style={{ objectFit: 'contain', padding: 4 }}
                  />
                </div>
                <div className="dock-dot" aria-hidden="true" style={{ opacity: 0 }} />
                <div className="dock-tooltip" role="tooltip">
                  {meta.name}
                </div>
              </div>
            )
          })()}
        </div>
      </div>

      {/* Minimal right-click menu */}
      {contextMenu && (
        <div
          data-dock-context-menu
          role="menu"
          onPointerDown={(e) => e.stopPropagation()}
          style={{
            position: 'fixed',
            left: Math.min(contextMenu.x, (typeof window !== 'undefined' ? window.innerWidth : 1280) - 180),
            top: Math.max(8, contextMenu.y - 60),
            minWidth: 160,
            background: 'rgba(255,255,255,0.94)',
            backdropFilter: 'blur(24px) saturate(180%)',
            WebkitBackdropFilter: 'blur(24px) saturate(180%)',
            border: '0.5px solid rgba(0,0,0,0.12)',
            borderRadius: 8,
            boxShadow: '0 12px 40px rgba(0,0,0,0.22)',
            padding: 4,
            zIndex: 8000,
            fontSize: 13,
          }}
        >
          <div style={{ padding: '4px 10px', fontWeight: 600, opacity: 0.75, fontSize: 11 }}>
            {DOCK_META[contextMenu.appId]?.name ?? contextMenu.appId}
          </div>
          <div
            role="menuitem"
            onClick={() => handleOpenFromMenu(contextMenu.appId)}
            style={{ padding: '4px 10px', borderRadius: 4, cursor: 'pointer' }}
            onPointerEnter={(e) => {
              if (e.pointerType === 'mouse') (e.currentTarget as HTMLDivElement).style.background = 'var(--accent)'
            }}
            onPointerLeave={(e) => {
              if (e.pointerType === 'mouse') (e.currentTarget as HTMLDivElement).style.background = 'transparent'
            }}
          >
            Open
          </div>
          {isActive(contextMenu.appId) && (
            <div
              role="menuitem"
              onClick={() => handleQuit(contextMenu.appId)}
              style={{ padding: '4px 10px', borderRadius: 4, cursor: 'pointer' }}
              onPointerEnter={(e) => {
                if (e.pointerType !== 'mouse') return
                ;(e.currentTarget as HTMLDivElement).style.background = 'var(--accent)'
                ;(e.currentTarget as HTMLDivElement).style.color = '#fff'
              }}
              onPointerLeave={(e) => {
                if (e.pointerType !== 'mouse') return
                ;(e.currentTarget as HTMLDivElement).style.background = 'transparent'
                ;(e.currentTarget as HTMLDivElement).style.color = 'inherit'
              }}
            >
              Quit
            </div>
          )}
          <div
            role="menuitem"
            aria-disabled
            style={{ padding: '4px 10px', borderRadius: 4, opacity: 0.45, cursor: 'default' }}
          >
            Show in Finder
          </div>
        </div>
      )}
    </>
  )
}
