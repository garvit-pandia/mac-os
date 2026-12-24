import { useEffect, useRef, useState } from 'react'
import type { KeyboardEvent as ReactKeyboardEvent, MouseEvent as ReactMouseEvent } from 'react'
import { useSystem } from '../os/SystemContext'
import { useWindows } from '../os/WindowContext'
import { getWorkspaceRect } from '../os/windowReducer'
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
  onShowViewOptions: () => void
  onShowHelp: (appName: string) => void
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
type MenuId = 'apple' | (typeof STANDARD_MENUS)[number] | 'battery' | 'wifi'

const TEXT_INPUT_TYPES = new Set(['text', 'search', 'email', 'url', 'tel', 'password'])

function isTextControl(el: Element | null): el is HTMLInputElement | HTMLTextAreaElement {
  if (el instanceof HTMLTextAreaElement) return !el.disabled && !el.readOnly
  if (el instanceof HTMLInputElement) {
    return !el.disabled && !el.readOnly && TEXT_INPUT_TYPES.has(el.type)
  }
  return false
}

function isEditableElement(el: Element | null): el is HTMLElement {
  if (isTextControl(el)) return true
  return el instanceof HTMLElement && el.isContentEditable
}

function setNativeControlValue(el: HTMLInputElement | HTMLTextAreaElement, value: string) {
  const proto = el instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype
  const setter = Object.getOwnPropertyDescriptor(proto, 'value')?.set
  if (setter) setter.call(el, value)
  else el.value = value
  el.dispatchEvent(new Event('input', { bubbles: true }))
}

function MenuItem({
  label,
  shortcut,
  onClick,
  disabled = false,
  checked,
}: {
  label: string
  shortcut?: string
  onClick?: () => void
  disabled?: boolean
  checked?: boolean
}) {
  return (
    <div
      className={`menubar-dropdown-item${disabled ? ' disabled' : ''}`}
      role="menuitem"
      aria-disabled={disabled || undefined}
      onClick={disabled ? undefined : onClick}
    >
      <span>{label}</span>
      {shortcut ? <span style={{ opacity: 0.5, fontSize: 11, marginLeft: 24 }}>{shortcut}</span> : null}
      {checked !== undefined ? <span style={{ opacity: 0.85, fontSize: 12, marginLeft: 16 }}>{checked ? '✓' : ''}</span> : null}
    </div>
  )
}

function noFocus(e: ReactMouseEvent) {
  if (e.button === 0) e.preventDefault()
}

export default function MenuBar({
  onLock,
  onRestart,
  onOpenSpotlight,
  onToggleCC,
  onToggleNC,
  onShowViewOptions,
  onShowHelp,
}: MenuBarProps) {
  const { wifi, setWifi } = useSystem()
  const { windows, order, activeId, dispatch, openApp } = useWindows()
  const { menubar, menubarFull } = useClock()

  const [openMenu, setOpenMenu] = useState<MenuId | null>(null)
  const [network, setNetwork] = useState('Home5G')
  const [sortBy, setSortBy] = useState<'name' | 'kind' | 'date'>('name')
  const [sortOpen, setSortOpen] = useState(false)

  const barRef = useRef<HTMLDivElement>(null)
  const lastEditableRef = useRef<HTMLElement | null>(null)
  const clipboardRef = useRef('')

  const activeWindow = activeId ? windows.find((win) => win.id === activeId) : undefined
  const activeAppId: AppId | null = activeWindow ? activeWindow.appId : null
  const activeAppName = activeAppId ? (APP_TITLE[activeAppId] ?? 'Finder') : 'Finder'

  const closeAll = () => {
    setOpenMenu(null)
    setSortOpen(false)
  }

  // Remember the last editable element so Edit menu actions still reach it after clicking the menu bar.
  useEffect(() => {
    const onFocusIn = (e: FocusEvent) => {
      const target = e.target
      if (target instanceof HTMLElement && isEditableElement(target)) {
        lastEditableRef.current = target
      }
    }
    document.addEventListener('focusin', onFocusIn)
    return () => document.removeEventListener('focusin', onFocusIn)
  }, [])

  // outside click / Escape handling
  useEffect(() => {
    const onDown = (e: PointerEvent) => {
      const t = e.target as HTMLElement
      if (barRef.current && barRef.current.contains(t)) return
      if (t.closest('.menubar-dropdown')) return
      setOpenMenu(null)
      setSortOpen(false)
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpenMenu(null)
        setSortOpen(false)
      }
    }
    document.addEventListener('pointerdown', onDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('pointerdown', onDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [])

  const toggleMenu = (id: MenuId) => {
    setSortOpen(false)
    setOpenMenu((prev) => (prev === id ? null : id))
  }

  const hoverMenu = (id: MenuId) => {
    if (openMenu === null || openMenu === id) return
    setSortOpen(false)
    setOpenMenu(id)
  }

  const triggerProps = (id: MenuId) => ({
    onMouseDown: noFocus,
    onClick: () => toggleMenu(id),
    onMouseEnter: () => hoverMenu(id),
    onKeyDown: (e: ReactKeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault()
        toggleMenu(id)
      }
    },
  })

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

  const handleOpen = () => {
    closeAll()
    openApp('finder', 'Finder')
  }

  const handleQuit = () => {
    closeAll()
    const targets = activeAppId
      ? windows.filter((w) => w.appId === activeAppId)
      : activeWindow
        ? [activeWindow]
        : []
    targets.forEach((w) => dispatch({ type: 'CLOSE', id: w.id }))
  }

  const focusNextVisible = (excludeId: string) => {
    const next = [...order].reverse().find((id) => id !== excludeId && windows.some((w) => w.id === id && !w.minimized))
    if (next) dispatch({ type: 'FOCUS', id: next })
  }

  const handleMinimize = () => {
    closeAll()
    if (!activeId) return
    dispatch({ type: 'MINIMIZE', id: activeId })
    focusNextVisible(activeId)
  }

  const handleZoom = () => {
    closeAll()
    if (!activeId) return
    dispatch({ type: 'TOGGLE_MAXIMIZE', id: activeId, workspace: getWorkspaceRect() })
    dispatch({ type: 'FOCUS', id: activeId })
  }

  const handleBringAllToFront = () => {
    closeAll()
    windows.filter((w) => w.minimized).forEach((w) => dispatch({ type: 'RESTORE', id: w.id }))
    const target = activeId ?? [...order].reverse()[0]
    if (target) dispatch({ type: 'FOCUS', id: target })
  }

  const handleViewOptions = () => {
    closeAll()
    onShowViewOptions()
  }

  const handleHelp = () => {
    const appName = activeAppName
    closeAll()
    onShowHelp(appName)
  }

  const handleWifiNetwork = (name: string) => {
    closeAll()
    setNetwork(name)
    setWifi(true)
  }

  const handleToggleWifi = () => {
    closeAll()
    setWifi(!wifi)
  }

  const handleBatteryPrefs = () => {
    closeAll()
    openApp('settings', 'System Preferences')
  }

  const runEditCommand = (command: 'undo' | 'redo' | 'cut' | 'copy' | 'paste') => {
    closeAll()
    const active = document.activeElement
    let target: HTMLElement | null = null
    if (isEditableElement(active)) {
      target = active
    } else {
      const last = lastEditableRef.current
      if (last && last.isConnected && isEditableElement(last)) target = last
    }
    if (!target) return
    target.focus()

    if (command === 'undo' || command === 'redo') {
      document.execCommand(command)
      return
    }

    if (isTextControl(target)) {
      const start = target.selectionStart ?? target.value.length
      const end = target.selectionEnd ?? start
      if (command === 'copy' || command === 'cut') {
        const selected = target.value.slice(start, end)
        if (!selected) return
        clipboardRef.current = selected
        try {
          void navigator.clipboard?.writeText(selected).catch(() => {})
        } catch {}
        if (command === 'copy') return
        setNativeControlValue(target, target.value.slice(0, start) + target.value.slice(end))
        target.focus()
        target.setSelectionRange(start, start)
        return
      }
      const insert = (text: string) => {
        if (!text) return
        const value = target.value
        const s = Math.min(start, value.length)
        const e = Math.min(end, value.length)
        setNativeControlValue(target, value.slice(0, s) + text + value.slice(e))
        const pos = s + text.length
        target.focus()
        target.setSelectionRange(pos, pos)
      }
      if (clipboardRef.current) insert(clipboardRef.current)
      else if (navigator.clipboard?.readText) navigator.clipboard.readText().then(insert).catch(() => {})
      return
    }

    // contentEditable target
    const selection = window.getSelection()
    const hasSelection =
      selection !== null &&
      selection.rangeCount > 0 &&
      selection.anchorNode !== null &&
      target.contains(selection.anchorNode)
    const selected = hasSelection ? selection.toString() : ''
    if (command === 'copy' || command === 'cut') {
      if (!selected) return
      clipboardRef.current = selected
      try {
        void navigator.clipboard?.writeText(selected).catch(() => {})
      } catch {}
      if (command === 'copy') return
      if (!document.execCommand('delete') && hasSelection && selection.rangeCount > 0) {
        const range = selection.getRangeAt(0)
        if (target.contains(range.commonAncestorContainer)) {
          range.deleteContents()
          target.dispatchEvent(new Event('input', { bubbles: true }))
        }
      }
      return
    }
    const insertText = (text: string) => {
      if (!text) return
      target.focus()
      if (document.execCommand('insertText', false, text)) return
      const sel = window.getSelection()
      if (!sel || sel.rangeCount === 0) return
      const range = sel.getRangeAt(0)
      if (!target.contains(range.commonAncestorContainer)) return
      range.deleteContents()
      const node = document.createTextNode(text)
      range.insertNode(node)
      range.setStartAfter(node)
      range.collapse(true)
      sel.removeAllRanges()
      sel.addRange(range)
      target.dispatchEvent(new Event('input', { bubbles: true }))
    }
    if (clipboardRef.current) insertText(clipboardRef.current)
    else if (navigator.clipboard?.readText) navigator.clipboard.readText().then(insertText).catch(() => {})
  }

  return (
    <div className="menubar" ref={barRef} role="menubar" aria-label="Menu bar">
      <div className="menubar-left">
        {/* Apple logo — inline SVG with currentColor (no img + invert) */}
        <div className="menubar-anchor">
          <div
            className={`menubar-apple${openMenu === 'apple' ? ' active' : ''}`}
            role="button"
            tabIndex={0}
            aria-haspopup="true"
            aria-expanded={openMenu === 'apple'}
            aria-label="Apple menu"
            {...triggerProps('apple')}
          >
            <AppleIcon />
          </div>
          {openMenu === 'apple' && (
            <div
              className="menubar-dropdown"
              role="menu"
              aria-label="Apple menu"
              onMouseDown={noFocus}
            >
              <MenuItem label="About This Mac" onClick={handleAbout} />
              <div className="menubar-sep" />
              <MenuItem label="System Preferences…" onClick={handlePrefs} />
              <MenuItem label="App Store…" onClick={() => closeAll()} />
              <div className="menubar-sep" />
              <MenuItem
                label="Sleep"
                onClick={() => {
                  closeAll()
                  onLock()
                }}
              />
              <MenuItem
                label="Restart…"
                onClick={() => {
                  closeAll()
                  onRestart()
                }}
              />
              <MenuItem
                label="Shut Down…"
                onClick={() => {
                  closeAll()
                  onRestart()
                }}
              />
              <div className="menubar-sep" />
              <MenuItem
                label="Lock Screen"
                onClick={() => {
                  closeAll()
                  onLock()
                }}
              />
            </div>
          )}
        </div>

        <span className="menubar-app-name" aria-label={`Active app ${activeAppName}`}>
          {activeAppName}
        </span>

        {STANDARD_MENUS.map((label) => (
          <div key={label} className="menubar-anchor">
            <div
              className={`menubar-item${openMenu === label ? ' active' : ''}`}
              role="button"
              tabIndex={0}
              aria-haspopup="true"
              aria-expanded={openMenu === label}
              {...triggerProps(label)}
            >
              {label}
            </div>
            {openMenu === label && (
              <div className="menubar-dropdown" role="menu" onMouseDown={noFocus}>
                {label === 'File' ? (
                  <>
                    <MenuItem label="New Window" shortcut="⌘N" onClick={handleNewWindow} />
                    <MenuItem label="Open…" shortcut="⌘O" onClick={handleOpen} />
                    <div className="menubar-sep" />
                    <MenuItem label="Close Window" shortcut="⌘W" onClick={handleCloseWindow} />
                    <div className="menubar-sep" />
                    <MenuItem label={`Quit ${activeAppName}`} shortcut="⌘Q" onClick={handleQuit} />
                  </>
                ) : label === 'Edit' ? (
                  <>
                    <MenuItem label="Undo" shortcut="⌘Z" onClick={() => runEditCommand('undo')} />
                    <MenuItem label="Redo" shortcut="⇧⌘Z" onClick={() => runEditCommand('redo')} />
                    <div className="menubar-sep" />
                    <MenuItem label="Cut" shortcut="⌘X" onClick={() => runEditCommand('cut')} />
                    <MenuItem label="Copy" shortcut="⌘C" onClick={() => runEditCommand('copy')} />
                    <MenuItem label="Paste" shortcut="⌘V" onClick={() => runEditCommand('paste')} />
                  </>
                ) : label === 'View' ? (
                  <>
                    <MenuItem label="Show View Options" onClick={handleViewOptions} />
                    <MenuItem
                      label="Sort By"
                      shortcut="▸"
                      onClick={() => setSortOpen((v) => !v)}
                    />
                    {sortOpen && (
                      <div style={{ paddingLeft: 12 }}>
                        {(['name', 'kind', 'date'] as const).map((option) => (
                          <MenuItem
                            key={option}
                            label={option === 'name' ? 'Name' : option === 'kind' ? 'Kind' : 'Date Modified'}
                            checked={sortBy === option}
                            onClick={() => {
                              setSortBy(option)
                              closeAll()
                            }}
                          />
                        ))}
                      </div>
                    )}
                  </>
                ) : label === 'Window' ? (
                  <>
                    <MenuItem label="Minimize" shortcut="⌘M" onClick={handleMinimize} />
                    <MenuItem label="Zoom" onClick={handleZoom} />
                    <div className="menubar-sep" />
                    <MenuItem label="Bring All to Front" onClick={handleBringAllToFront} />
                  </>
                ) : (
                  <>
                    <MenuItem label={`${activeAppName} Help`} onClick={handleHelp} />
                    <MenuItem label="Keyboard Shortcuts" onClick={handleHelp} />
                  </>
                )}
              </div>
            )}
          </div>
        ))}
      </div>

      <div className="menubar-right">
        {/* Battery — SF Symbol battery.100.bolt style, 87% text + proportional fill */}
        <div className="menubar-anchor">
          <div
            className={`menubar-icon${openMenu === 'battery' ? ' active' : ''}`}
            role="button"
            tabIndex={0}
            aria-haspopup="true"
            aria-expanded={openMenu === 'battery'}
            aria-label="Battery 87 percent, charging"
            {...triggerProps('battery')}
            style={{ width: 'auto', padding: '0 5px', gap: 6, display: 'inline-flex', alignItems: 'center' }}
          >
            <BatteryIcon level={87} charging />
          </div>
          {openMenu === 'battery' && (
            <div className="menubar-dropdown menubar-dropdown-right" role="menu" onMouseDown={noFocus}>
              <div style={{ padding: '6px 10px 8px 10px', fontSize: 12, fontWeight: 600 }}>Battery</div>
              <MenuItem label="87% · Charging" onClick={() => closeAll()} />
              <MenuItem label="Power Source: Power Adapter" onClick={() => closeAll()} />
              <div className="menubar-sep" />
              <MenuItem label="Battery Preferences…" onClick={handleBatteryPrefs} />
            </div>
          )}
        </div>

        {/* Wi-Fi — SF Symbol wifi arcs, no text label */}
        <div className="menubar-anchor">
          <div
            className={`menubar-icon${openMenu === 'wifi' ? ' active' : ''}`}
            role="button"
            tabIndex={0}
            aria-haspopup="true"
            aria-expanded={openMenu === 'wifi'}
            aria-label={wifi ? `Wi-Fi connected to ${network}` : 'Wi-Fi off'}
            {...triggerProps('wifi')}
            style={{ opacity: wifi ? 1 : 0.9, padding: '0 4px' }}
            title={wifi ? `Wi-Fi: ${network}` : 'Wi-Fi Off'}
          >
            <WifiIcon connected={wifi} />
          </div>
          {openMenu === 'wifi' && (
            <div
              className="menubar-dropdown menubar-dropdown-right"
              role="menu"
              onMouseDown={noFocus}
              style={{ minWidth: 220 }}
            >
              <div style={{ padding: '6px 10px 4px 10px', fontSize: 12, fontWeight: 600 }}>Wi-Fi</div>
              <div className="menubar-sep" />
              <MenuItem label="Home5G" checked={network === 'Home5G'} onClick={() => handleWifiNetwork('Home5G')} />
              <MenuItem label="CoffeeShop" checked={network === 'CoffeeShop'} onClick={() => handleWifiNetwork('CoffeeShop')} />
              <div className="menubar-sep" />
              <MenuItem label={wifi ? 'Turn Wi-Fi Off' : 'Turn Wi-Fi On'} onClick={handleToggleWifi} />
              <div className="menubar-sep" />
              <MenuItem label="Network Preferences…" onClick={handlePrefs} />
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
    </div>
  )
}
