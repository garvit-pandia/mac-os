import { useCallback, useEffect, useMemo, useState } from 'react'
import { ROOT, getNodeAtPath, listDir, pathJoin } from '../os/fs'
import type { AppId, FSNode } from '../os/types'
import { usePersistedState } from '../hooks/usePersistedState'

export interface FinderProps {
  windowId?: string
}

type ViewMode = 'grid' | 'list'

// ---------------------------------------------------------------------------
// Path helpers (canonical form for extraMap keys)
// ---------------------------------------------------------------------------

function toCanon(p: string): string {
  if (p == null) return '/'
  let s = p.trim()
  if (s === '' || s === '.') return '/'
  // expand tilde -> HOME alias
  if (s === '~' || s.startsWith('~/')) s = '/Users/garvit' + s.slice(1)
  else if (s.startsWith('~')) s = '/Users/garvit' + s.slice(1)
  // canonicalize /Users -> /Macintosh HD/Users
  if (s === '/Users' || s.startsWith('/Users/')) s = '/Macintosh HD' + s
  // normalize pure (remove ., .., duplicate slashes)
  const parts = s.split('/')
  const stack: string[] = []
  for (const seg of parts) {
    if (seg === '' || seg === '.') continue
    if (seg === '..') {
      if (stack.length > 0) stack.pop()
      continue
    }
    stack.push(seg)
  }
  return '/' + stack.join('/')
}

function getNodeWithExtra(root: FSNode, rawPath: string, extraMap: Record<string, FSNode[]>): FSNode | null {
  const direct = getNodeAtPath(root, rawPath)
  if (direct) return direct
  const canon = toCanon(rawPath)
  if (canon === '/') return root
  const segs = canon.split('/').filter(Boolean)
  // Walk with extra overlay
  let cur: FSNode | null = root
  let curCanon = ''
  for (let i = 0; i < segs.length; i++) {
    const seg = segs[i]
    const parentCanon = curCanon === '' ? '/' : curCanon
    const realChildren: FSNode[] = cur?.children ?? []
    const extraChildren: FSNode[] = extraMap[parentCanon] ?? []
    // For root, also check extra for canonical "/"? The above handles.
    const all = [...realChildren, ...extraChildren]
    const found = all.find((c) => c.name === seg)
    if (!found) return null
    cur = found
    curCanon = '/' + segs.slice(0, i + 1).join('/')
  }
  return cur
}

function mergedChildren(node: FSNode, canon: string, extraMap: Record<string, FSNode[]>): FSNode[] {
  const real = listDir(node)
  const base: FSNode[] = real ?? []
  const extra = extraMap[canon] ?? []
  return [...base, ...extra]
}

// ---------------------------------------------------------------------------
// Sidebar config
// ---------------------------------------------------------------------------

type SidebarItem = {
  id: string
  label: string
  path: string | null
  icon: string
  disabled?: boolean
}

const FAVORITES: SidebarItem[] = [
  { id: 'airdrop', label: 'AirDrop', path: '/Users/garvit/Desktop', icon: '◯' },
  { id: 'recents', label: 'Recents', path: '/Users/garvit/Desktop', icon: '🕒' },
  { id: 'applications', label: 'Applications', path: '/Users/garvit/Applications', icon: '◧' },
  { id: 'desktop', label: 'Desktop', path: '/Users/garvit/Desktop', icon: '🖥' },
  { id: 'documents', label: 'Documents', path: '/Users/garvit/Documents', icon: '📄' },
  { id: 'downloads', label: 'Downloads', path: '/Users/garvit/Downloads', icon: '⬇' },
]

const LOCATIONS: SidebarItem[] = [
  { id: 'macintosh-hd', label: 'Macintosh HD', path: '/Macintosh HD', icon: '💾' },
]

const TAGS: { id: string; label: string; color: string }[] = [
  { id: 'red', label: 'Red', color: '#ff3b30' },
  { id: 'orange', label: 'Orange', color: '#ff9500' },
  { id: 'yellow', label: 'Yellow', color: '#ffcc00' },
  { id: 'green', label: 'Green', color: '#28cd41' },
  { id: 'blue', label: 'Blue', color: '#007aff' },
  { id: 'purple', label: 'Purple', color: '#af52de' },
  { id: 'grey', label: 'Grey', color: '#8e8e93' },
]

// ---------------------------------------------------------------------------
// Icon / kind helpers
// ---------------------------------------------------------------------------

function iconForNode(node: FSNode): string {
  if (node.kind === 'folder') return '/icons/finder.svg'
  const hint = node.appHint
  if (hint === 'photos') return '/icons/photos.svg'
  if (hint === 'music') return '/icons/music.svg'
  if (hint === 'terminal') return '/icons/terminal.svg'
  if (hint === 'calculator') return '/icons/calculator.svg'
  if (hint === 'safari') return '/icons/safari.svg'
  if (hint === 'finder') return '/icons/finder.svg'
  // fallback by extension
  const ext = node.name.split('.').pop()?.toLowerCase() ?? ''
  if (['png', 'jpg', 'jpeg', 'gif', 'webp', 'bmp', 'avif', 'svg'].includes(ext)) return '/icons/photos.svg'
  if (['mp3', 'wav', 'm4a', 'aac', 'mp4', 'mov'].includes(ext)) return '/icons/music.svg'
  return '/icons/textedit.svg'
}

function kindFor(node: FSNode): string {
  if (node.kind === 'folder') {
    if (node.name.endsWith('.app')) return 'Application'
    return 'Folder'
  }
  const ext = node.name.split('.').pop()?.toLowerCase() ?? ''
  if (['txt', 'md', 'rtf'].includes(ext)) return 'Plain Text'
  if (['png', 'jpg', 'jpeg', 'gif', 'webp', 'bmp', 'avif', 'svg'].includes(ext)) return 'Image'
  if (['mp3', 'wav', 'm4a', 'aac'].includes(ext)) return 'Music'
  if (['mp4', 'mov', 'avi', 'mkv'].includes(ext)) return 'Movie'
  if (['zip', 'gz', 'tar'].includes(ext)) return 'Archive'
  if (['js', 'ts', 'tsx', 'json', 'html', 'css'].includes(ext)) return 'Code'
  return 'Document'
}

function sizeFor(node: FSNode, extraMap: Record<string, FSNode[]>): string {
  if (node.kind === 'folder') {
    const canon = toCanon(node.id)
    const realCount = node.children?.length ?? 0
    const extraCount = extraMap[canon]?.length ?? 0
    const total = realCount + extraCount
    if (total === 0) return '--'
    return `${total} items`
  }
  if (node.content != null) {
    const bytes = new Blob([node.content]).size
    if (bytes < 1024) return `${bytes} bytes`
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
  }
  // synthetic image/music etc -> show --
  return '--'
}

function appHintForFile(node: FSNode): AppId {
  if (node.appHint) return node.appHint
  const ext = node.name.split('.').pop()?.toLowerCase() ?? ''
  if (['png', 'jpg', 'jpeg', 'gif', 'webp', 'bmp', 'avif', 'svg'].includes(ext)) return 'photos'
  if (['mp3', 'wav', 'm4a', 'aac'].includes(ext)) return 'music'
  if (['txt', 'md', 'rtf', 'js', 'ts', 'json', 'html', 'css'].includes(ext)) return 'textedit'
  return 'textedit'
}

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

export default function Finder({ windowId: _windowId }: FinderProps) {
  void _windowId
  const initialPath = '/Users/garvit/Desktop'
  const [history, setHistory] = useState<string[]>([initialPath])
  const [histIdx, setHistIdx] = useState(0)
  const currentPath = history[histIdx] ?? initialPath

  const [view, setView] = useState<ViewMode>('grid')
  // extra folders overlay, persisted
  const [extraMap, setExtraMap] = usePersistedState<Record<string, FSNode[]>>('macos:finder-extra', {})

  const [selected, setSelected] = useState<string | null>(null)

  const canGoBack = histIdx > 0
  const canGoForward = histIdx < history.length - 1

  const navigateTo = useCallback(
    (next: string) => {
      const target = next.trim() || '/'
      // avoid duplicate push if same as current
      if (target === currentPath) return
      setHistory((prev) => {
        const sliced = prev.slice(0, histIdx + 1)
        sliced.push(target)
        return sliced
      })
      setHistIdx((i) => i + 1)
      setSelected(null)
    },
    [currentPath, histIdx],
  )

  const goBack = useCallback(() => {
    if (!canGoBack) return
    setHistIdx((i) => i - 1)
    setSelected(null)
  }, [canGoBack])

  const goForward = useCallback(() => {
    if (!canGoForward) return
    setHistIdx((i) => i + 1)
    setSelected(null)
  }, [canGoForward])

  // Resolve current node with extra overlay, fallback to ROOT
  const curNode: FSNode = useMemo(() => {
    const found = getNodeWithExtra(ROOT, currentPath, extraMap)
    if (found) return found
    // fallback to root if missing
    return ROOT
  }, [currentPath, extraMap])

  const curCanon = useMemo(() => toCanon(currentPath), [currentPath])

  // If curCanon resolves to ROOT fallback, we should list ROOT children? curNode is ROOT then canon "/" ?
  // Ensure listing uses correct canon for merged children: if curNode is ROOT but currentPath invalid,
  // we show ROOT contents. Use canonical of actual node id when fallback?
  const listCanon = useMemo(() => {
    if (curNode === ROOT && toCanon(currentPath) !== '/') {
      // fallback happened, we tried to find path but got ROOT erroneously? Check if original canon not found.
      // In fallback case, curNode is ROOT, but we should list ROOT's extra for "/"
      const found = getNodeWithExtra(ROOT, currentPath, extraMap)
      if (!found) return '/'
    }
    return curCanon
  }, [curNode, curCanon, currentPath, extraMap])

  const children: FSNode[] = useMemo(() => {
    // If curNode is a file, list its parent instead? For now show empty and treat as file view
    if (curNode.kind === 'file') return []
    return mergedChildren(curNode, listCanon, extraMap)
  }, [curNode, listCanon, extraMap])

  // breadcrumbs from canonical
  const crumbs = useMemo(() => {
    const canon = toCanon(currentPath)
    if (canon === '/') return [{ name: 'Macintosh HD', path: '/Macintosh HD' }]
    const segs = canon.split('/').filter(Boolean)
    return segs.map((seg, i) => ({
      name: seg,
      path: '/' + segs.slice(0, i + 1).join('/'),
    }))
  }, [currentPath])

  const isSidebarActive = useCallback(
    (itemPath: string | null) => {
      if (!itemPath) return false
      const a = toCanon(currentPath)
      const b = toCanon(itemPath)
      return a === b || a.startsWith(b + '/')
    },
    [currentPath],
  )

  // Helper to create folder at explicit canonical target
  const createFolderAt = useCallback(
    (targetCanonIn: string) => {
      const canon = toCanon(targetCanonIn)
      const node = getNodeWithExtra(ROOT, canon, extraMap) ?? getNodeAtPath(ROOT, canon) ?? ROOT
      const targetNode = node && node.kind === 'folder' ? node : ROOT
      const targetCanon = node && node.kind === 'folder' ? canon : '/'
      const existing = mergedChildren(targetNode, targetCanon, extraMap).map((c) => c.name)
      const existingSet = new Set(existing)
      let base = 'Untitled Folder'
      let name = base
      let counter = 2
      while (existingSet.has(name)) {
        name = `${base} ${counter}`
        counter++
      }
      const id = pathJoin(targetCanon, name)
      const newNode: FSNode = { id, name, kind: 'folder', children: [] }
      setExtraMap((prev) => {
        const copy: Record<string, FSNode[]> = { ...prev }
        const arr = copy[targetCanon] ? [...copy[targetCanon]] : []
        arr.push(newNode)
        copy[targetCanon] = arr
        return copy
      })
      setSelected(name)
      if (targetCanon !== curCanon) {
        navigateTo(targetCanon)
      }
    },
    [curCanon, extraMap, setExtraMap, navigateTo],
  )

  const handleNewFolder = useCallback(() => {
    // Toolbar button: create in currently viewed folder if folder, else Desktop
    if (curNode && curNode.kind === 'folder') {
      createFolderAt(curCanon)
    } else {
      createFolderAt('/Users/garvit/Desktop')
    }
  }, [curNode, curCanon, createFolderAt])

  const handleNewFolderDesktop = useCallback(() => {
    // Global 'new-folder' event: always Desktop per spec
    createFolderAt('/Users/garvit/Desktop')
  }, [createFolderAt])

  // Listen to global 'new-folder' event (Desktop creation)
  useEffect(() => {
    const handler = () => handleNewFolderDesktop()
    window.addEventListener('new-folder', handler as EventListener)
    return () => window.removeEventListener('new-folder', handler as EventListener)
  }, [handleNewFolderDesktop])

  // Also support direct window event with detail path? optional
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const mod = e.metaKey || e.ctrlKey
      if (mod && e.key.toLowerCase() === 'n') {
        // Cmd+N new folder inside finder when focused; prevent default browser
        // Only if finder is presumably focused (we assume globally for demo)
        // Check if active element is inside finder? For simplicity always handle when this component is mounted and user presses Cmd+N
        // But to avoid hijacking globally, we only act if e.target is inside .finder
        const target = e.target as HTMLElement | null
        const inside = target?.closest?.('.finder')
        if (inside) {
          e.preventDefault()
          handleNewFolder()
        }
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [handleNewFolder])

  const onItemSingleClick = useCallback((node: FSNode) => {
    setSelected(node.name)
  }, [])

  const onItemDoubleClick = useCallback(
    (node: FSNode) => {
      if (node.kind === 'folder') {
        const nextPath = pathJoin(currentPath, node.name)
        navigateTo(nextPath)
      } else {
        const appId = appHintForFile(node)
        window.dispatchEvent(new CustomEvent('open-app', { detail: { appId, file: node, path: pathJoin(currentPath, node.name) } }))
      }
    },
    [currentPath, navigateTo],
  )

  // Deselect when clicking empty main area
  const onMainMouseDown = useCallback(
    (e: React.MouseEvent) => {
      const target = e.target as HTMLElement
      if (target.closest('.finder-grid-item') || target.closest('.finder-list-row') || target.closest('.finder-breadcrumbs') || target.closest('button')) return
      // if click on main background, clear selection
      setSelected(null)
    },
    [],
  )

  return (
    <div className="finder" style={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
      {/* Toolbar */}
      <div className="finder-toolbar" style={{ gap: 8, flexShrink: 0 }}>
        <div style={{ display: 'flex', gap: 4, alignItems: 'center' }}>
          <button
            aria-label="Back"
            disabled={!canGoBack}
            onClick={goBack}
            style={{
              width: 26,
              height: 22,
              borderRadius: 6,
              border: '0.5px solid var(--border-subtle)',
              background: canGoBack ? 'var(--surface-card)' : 'transparent',
              opacity: canGoBack ? 1 : 0.42,
              cursor: canGoBack ? 'pointer' : 'default',
              display: 'grid',
              placeItems: 'center',
              fontSize: 14,
            }}
          >
            ‹
          </button>
          <button
            aria-label="Forward"
            disabled={!canGoForward}
            onClick={goForward}
            style={{
              width: 26,
              height: 22,
              borderRadius: 6,
              border: '0.5px solid var(--border-subtle)',
              background: canGoForward ? 'var(--surface-card)' : 'transparent',
              opacity: canGoForward ? 1 : 0.42,
              cursor: canGoForward ? 'pointer' : 'default',
              display: 'grid',
              placeItems: 'center',
              fontSize: 14,
            }}
          >
            ›
          </button>
        </div>

        {/* Breadcrumbs / path bar */}
        <div
          className="finder-breadcrumbs"
          style={{
            flex: 1,
            display: 'flex',
            alignItems: 'center',
            gap: 0,
            overflow: 'hidden',
            fontSize: 11,
            color: 'var(--text-secondary)',
            background: 'var(--surface-card)',
            border: '0.5px solid var(--border-subtle)',
            borderRadius: 6,
            padding: '4px 8px',
            minWidth: 0,
          }}
          onMouseDown={(e) => e.stopPropagation()}
        >
          <span style={{ marginRight: 6, opacity: 0.7, flexShrink: 0 }}>📁</span>
          <div style={{ display: 'flex', alignItems: 'center', gap: 2, overflow: 'hidden', flexWrap: 'nowrap' }}>
            {crumbs.map((c, idx) => (
              <span key={c.path} style={{ display: 'flex', alignItems: 'center', gap: 2, whiteSpace: 'nowrap', flexShrink: 0 }}>
                {idx > 0 && <span style={{ opacity: 0.4, margin: '0 2px' }}>›</span>}
                <button
                  onClick={() => navigateTo(c.path)}
                  style={{
                    border: 'none',
                    background: 'transparent',
                    cursor: 'pointer',
                    padding: '2px 4px',
                    borderRadius: 4,
                    fontSize: 11,
                    color: idx === crumbs.length - 1 ? 'var(--text-primary)' : 'var(--text-secondary)',
                    fontWeight: idx === crumbs.length - 1 ? 600 : 400,
                    maxWidth: 120,
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                  }}
                  title={c.path}
                >
                  {c.name}
                </button>
              </span>
            ))}
          </div>
        </div>

        {/* View toggle + New Folder */}
        <div style={{ display: 'flex', gap: 6, alignItems: 'center', flexShrink: 0 }}>
          <div
            style={{
              display: 'flex',
              border: '0.5px solid var(--border-subtle)',
              borderRadius: 6,
              overflow: 'hidden',
              background: 'var(--surface-card)',
            }}
            role="group"
            aria-label="View mode"
          >
            <button
              aria-label="Grid view"
              aria-pressed={view === 'grid'}
              onClick={() => setView('grid')}
              style={{
                width: 28,
                height: 22,
                border: 'none',
                background: view === 'grid' ? 'var(--accent)' : 'transparent',
                color: view === 'grid' ? '#fff' : 'var(--text-secondary)',
                cursor: 'pointer',
                display: 'grid',
                placeItems: 'center',
                fontSize: 12,
              }}
              title="Icon view"
            >
              ⊞
            </button>
            <button
              aria-label="List view"
              aria-pressed={view === 'list'}
              onClick={() => setView('list')}
              style={{
                width: 28,
                height: 22,
                border: 'none',
                background: view === 'list' ? 'var(--accent)' : 'transparent',
                color: view === 'list' ? '#fff' : 'var(--text-secondary)',
                cursor: 'pointer',
                display: 'grid',
                placeItems: 'center',
                fontSize: 12,
              }}
              title="List view"
            >
              ☰
            </button>
          </div>
          <button
            onClick={handleNewFolder}
            title="New Folder"
            style={{
              height: 22,
              padding: '0 8px',
              borderRadius: 6,
              border: '0.5px solid var(--border-subtle)',
              background: 'var(--surface-card)',
              cursor: 'pointer',
              fontSize: 11,
              color: 'var(--text-primary)',
              whiteSpace: 'nowrap',
            }}
          >
            New Folder
          </button>
        </div>
      </div>

      {/* Body */}
      <div className="finder-body" style={{ flex: 1, minHeight: 0 }}>
        {/* Sidebar */}
        <div className="finder-sidebar thin-scroll">
          <div className="finder-sidebar-section">Favorites</div>
          {FAVORITES.map((item) => {
            const active = isSidebarActive(item.path)
            return (
              <div
                key={item.id}
                className={`finder-sidebar-item ${active ? 'active' : ''}`}
                onClick={() => item.path && navigateTo(item.path)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && item.path) navigateTo(item.path)
                }}
                style={{
                  background: active ? 'var(--accent)' : undefined,
                  color: active ? '#fff' : undefined,
                }}
              >
                <span style={{ width: 16, textAlign: 'center', fontSize: 12, opacity: active ? 1 : 0.85 }}>{item.icon}</span>
                <span style={{ flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{item.label}</span>
              </div>
            )
          })}

          <div className="finder-sidebar-section">Locations</div>
          {LOCATIONS.map((item) => {
            const active = isSidebarActive(item.path)
            return (
              <div
                key={item.id}
                className={`finder-sidebar-item ${active ? 'active' : ''}`}
                onClick={() => item.path && navigateTo(item.path)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && item.path) navigateTo(item.path)
                }}
                style={{
                  background: active ? 'var(--accent)' : undefined,
                  color: active ? '#fff' : undefined,
                }}
              >
                <span style={{ width: 16, textAlign: 'center', fontSize: 12 }}>{item.icon}</span>
                <span>{item.label}</span>
              </div>
            )
          })}

          <div className="finder-sidebar-section">Tags</div>
          {TAGS.map((t) => (
            <div
              key={t.id}
              className="finder-sidebar-item"
              style={{ opacity: 0.92, cursor: 'default' }}
              title={t.label}
            >
              <span
                style={{
                  width: 12,
                  height: 12,
                  borderRadius: '50%',
                  background: t.color,
                  display: 'inline-block',
                  flexShrink: 0,
                  border: '0.5px solid rgba(0,0,0,0.12)',
                }}
              />
              <span style={{ fontSize: 12 }}>{t.label}</span>
            </div>
          ))}
        </div>

        {/* Main */}
        <div className="finder-main thin-scroll" onMouseDown={onMainMouseDown} style={{ position: 'relative' }}>
          {curNode.kind === 'file' ? (
            <div style={{ padding: 24, textAlign: 'center', color: 'var(--text-secondary)' }}>
              <img src={iconForNode(curNode)} alt="" width={64} height={64} style={{ margin: '0 auto 12px', display: 'block' }} />
              <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-primary)' }}>{curNode.name}</div>
              <div style={{ fontSize: 11, marginTop: 4 }}>{kindFor(curNode)} • {sizeFor(curNode, extraMap)}</div>
              <button
                onClick={() => {
                  const p = currentPath.split('/').slice(0, -1).join('/') || '/'
                  navigateTo(p || '/Macintosh HD')
                }}
                style={{
                  marginTop: 12,
                  padding: '4px 10px',
                  borderRadius: 6,
                  border: '0.5px solid var(--border-subtle)',
                  background: 'var(--surface-card)',
                  cursor: 'pointer',
                  fontSize: 11,
                }}
              >
                Show in Enclosing Folder
              </button>
            </div>
          ) : children.length === 0 ? (
            <div
              style={{
                height: '100%',
                display: 'grid',
                placeItems: 'center',
                color: 'var(--text-tertiary)',
                fontSize: 12,
                textAlign: 'center',
                padding: 20,
              }}
            >
              <div>
                <div style={{ fontSize: 32, marginBottom: 8, opacity: 0.5 }}>∅</div>
                <div>Folder is empty</div>
                <div style={{ marginTop: 4, opacity: 0.7 }}>Drag files here or create a new folder</div>
              </div>
            </div>
          ) : view === 'grid' ? (
            <div className="finder-grid">
              {children.map((node) => {
                const isSelected = selected === node.name
                return (
                  <div
                    key={node.id}
                    className={`finder-grid-item ${isSelected ? 'selected' : ''}`}
                    onClick={() => onItemSingleClick(node)}
                    onDoubleClick={() => onItemDoubleClick(node)}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') onItemDoubleClick(node)
                    }}
                    style={{
                      background: isSelected ? 'rgba(0,122,255,0.15)' : undefined,
                      border: isSelected ? '0.5px solid rgba(0,122,255,0.22)' : '0.5px solid transparent',
                    }}
                    title={node.name}
                  >
                    <img
                      src={iconForNode(node)}
                      alt=""
                      style={{ width: 48, height: 48, objectFit: 'contain' as const, display: 'block' }}
                      draggable={false}
                    />
                    <span
                      style={{
                        fontSize: 11,
                        lineHeight: 1.2,
                        maxWidth: 84,
                        wordBreak: 'break-word',
                        textAlign: 'center',
                        color: isSelected ? 'var(--text-primary)' : 'var(--text-primary)',
                        background: isSelected ? 'var(--accent)' : 'transparent',
                        borderRadius: 4,
                        padding: isSelected ? '1px 4px' : '1px 0',
                      }}
                    >
                      {node.name}
                    </span>
                  </div>
                )
              })}
            </div>
          ) : (
            <div className="finder-list" style={{ fontSize: 12 }}>
              {/* header */}
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: '1fr 90px 120px',
                  gap: 8,
                  padding: '6px 8px',
                  borderBottom: '0.5px solid var(--border-subtle)',
                  fontSize: 11,
                  fontWeight: 600,
                  color: 'var(--text-secondary)',
                  position: 'sticky',
                  top: 0,
                  background: 'var(--surface-card)',
                  zIndex: 1,
                }}
              >
                <span>Name</span>
                <span style={{ textAlign: 'right' }}>Size</span>
                <span>Kind</span>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column' }}>
                {children.map((node) => {
                  const isSelected = selected === node.name
                  return (
                    <div
                      key={node.id}
                      className={`finder-list-row ${isSelected ? 'selected' : ''}`}
                      onClick={() => onItemSingleClick(node)}
                      onDoubleClick={() => onItemDoubleClick(node)}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') onItemDoubleClick(node)
                      }}
                      style={{
                        display: 'grid',
                        gridTemplateColumns: '1fr 90px 120px',
                        gap: 8,
                        padding: '4px 8px',
                        alignItems: 'center',
                        cursor: 'pointer',
                        background: isSelected ? 'var(--accent)' : 'transparent',
                        color: isSelected ? '#fff' : 'var(--text-primary)',
                        borderRadius: 4,
                      }}
                      title={node.name}
                    >
                      <span style={{ display: 'flex', alignItems: 'center', gap: 6, minWidth: 0, overflow: 'hidden' }}>
                        <img
                          src={iconForNode(node)}
                          alt=""
                          width={22}
                          height={22}
                          style={{ flexShrink: 0, objectFit: 'contain' }}
                          draggable={false}
                        />
                        <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{node.name}</span>
                      </span>
                      <span style={{ textAlign: 'right', fontVariantNumeric: 'tabular-nums', opacity: isSelected ? 1 : 0.7, fontSize: 11 }}>{sizeFor(node, extraMap)}</span>
                      <span style={{ opacity: isSelected ? 1 : 0.7, fontSize: 11, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{kindFor(node)}</span>
                    </div>
                  )
                })}
              </div>
            </div>
          )}

          {/* status bar */}
          <div
            style={{
              position: 'absolute',
              bottom: 0,
              left: 0,
              right: 0,
              height: 22,
              borderTop: '0.5px solid var(--border-subtle)',
              background: 'var(--surface-titlebar)',
              display: 'flex',
              alignItems: 'center',
              padding: '0 8px',
              fontSize: 11,
              color: 'var(--text-secondary)',
              gap: 8,
            }}
          >
            <span>{children.length} items</span>
            {selected && <span style={{ opacity: 0.7 }}>• {selected} selected</span>}
            <span style={{ marginLeft: 'auto', opacity: 0.6 }}>{curCanon}</span>
          </div>
        </div>
      </div>

      {/* extra inline styles for list selected hover etc. */}
      <style>{`
        .finder-grid-item:hover { background: rgba(0,0,0,0.06); }
        [data-theme='dark'] .finder-grid-item:hover { background: rgba(255,255,255,0.07); }
        .finder-list-row:hover { background: rgba(0,0,0,0.06); }
        [data-theme='dark'] .finder-list-row:hover { background: rgba(255,255,255,0.08); }
        .finder-list-row.selected:hover, .finder-grid-item.selected:hover { filter: brightness(1.02); }
      `}</style>
    </div>
  )
}
