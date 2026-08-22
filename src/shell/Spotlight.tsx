import { useEffect, useMemo, useRef, useState } from 'react'
import { APP_REGISTRY } from '../os/apps'
import { ROOT } from '../os/fs'
import type { AppId, FSNode } from '../os/types'
import { rankHits, safeEvalMath } from '../logic/spotlight'

export interface SpotlightProps {
  open: boolean
  onClose: () => void
  onOpenApp: (appId: AppId) => void
}

type Hit = {
  id: string
  label: string
  sublabel: string
  kind: 'app' | 'file' | 'note' | 'calc'
  appId?: AppId
  icon: string
  score: number
}

function collectFSNodes(root: FSNode): FSNode[] {
  const out: FSNode[] = []
  function walk(node: FSNode) {
    if (node !== root) {
      out.push(node)
    }
    if (node.children) {
      for (const child of node.children) {
        walk(child)
      }
    }
  }
  walk(root)
  return out
}

type NotesRaw = {
  id: string
  title: string
  body: string
  folder: string
}

const FALLBACK_NOTES: NotesRaw[] = [
  { id: '1', title: 'Welcome', body: 'Welcome to Notes...', folder: 'Notes' },
  { id: '2', title: 'Shopping List', body: 'Shopping List - Milk ...', folder: 'Notes' },
  { id: '3', title: 'Meeting Notes', body: 'Meeting Notes - Review Big Sur design', folder: 'Work' },
]

function loadNotes(): NotesRaw[] {
  try {
    const raw = typeof localStorage !== 'undefined' ? localStorage.getItem('macos:notes') : null
    if (raw) {
      const parsed = JSON.parse(raw) as unknown
      if (Array.isArray(parsed)) {
        const arr = parsed as NotesRaw[]
        // validate shape
        if (arr.length > 0 && typeof arr[0].title === 'string') {
          return arr
        }
      }
    }
  } catch {
    // ignore
  }
  return FALLBACK_NOTES
}

function iconForFile(node: FSNode): string {
  if (node.appHint && APP_REGISTRY[node.appHint]) return APP_REGISTRY[node.appHint].icon
  if (node.kind === 'folder') return APP_REGISTRY.finder.icon
  const ext = node.name.split('.').pop()?.toLowerCase() ?? ''
  if (['png', 'jpg', 'jpeg', 'gif', 'webp', 'bmp', 'avif', 'svg'].includes(ext)) return APP_REGISTRY.photos.icon
  if (['mp3', 'wav', 'm4a', 'aac'].includes(ext)) return APP_REGISTRY.music.icon
  return APP_REGISTRY.textedit.icon
}

export default function Spotlight({ open, onClose, onOpenApp }: SpotlightProps) {
  const [query, setQuery] = useState('')
  const [selected, setSelected] = useState(0)
  const inputRef = useRef<HTMLInputElement>(null)

  // Reset query/selection when opened
  useEffect(() => {
    if (open) {
      setQuery('')
      setSelected(0)
      // focus after mount
      requestAnimationFrame(() => inputRef.current?.focus())
    }
  }, [open])

  // Keep selected in bounds when hits change
  const hits: Hit[] = useMemo(() => {
    const q = query.trim()
    if (q === '') return []

    const calcVal = safeEvalMath(q)
    const calcHit: Hit | null =
      calcVal !== null
        ? {
            id: '__calc__',
            label: `${q} = ${calcVal}`,
            sublabel: 'Calculator',
            kind: 'calc',
            icon: APP_REGISTRY.calculator.icon,
            score: 999,
          }
        : null

    const appItems = (Object.values(APP_REGISTRY) as (typeof APP_REGISTRY)[AppId][]).map((def) => ({
      id: `app:${def.id}`,
      label: def.name,
      sublabel: 'App',
      kind: 'app' as const,
      appId: def.id as AppId,
      icon: def.icon,
    }))

    const fsNodes = collectFSNodes(ROOT)
    const fileItems = fsNodes.map((node) => ({
      id: `file:${node.id}`,
      label: node.name,
      sublabel: node.kind === 'folder' ? 'Folder' : 'Document',
      kind: 'file' as const,
      appId: node.appHint as AppId | undefined,
      icon: iconForFile(node),
    }))

    const notes = loadNotes()
    const noteItems = notes.map((n) => ({
      id: `note:${n.id}`,
      label: n.title || 'Untitled',
      sublabel: `Notes • ${n.folder}`,
      kind: 'note' as const,
      appId: 'notes' as AppId,
      icon: APP_REGISTRY.notes.icon,
    }))

    const appRanked = rankHits(q, appItems)
    const fileRanked = rankHits(q, fileItems)
    const noteRanked = rankHits(q, noteItems)

    const merged: Hit[] = [
      ...(appRanked as unknown as Hit[]),
      ...(fileRanked as unknown as Hit[]),
      ...(noteRanked as unknown as Hit[]),
    ]

    merged.sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score
      return a.label.localeCompare(b.label, undefined, { sensitivity: 'base' })
    })

    const sliced = merged.slice(0, 8)
    if (calcHit) {
      return [calcHit, ...sliced].slice(0, 8)
    }
    return sliced
  }, [query])

  useEffect(() => {
    setSelected(0)
  }, [hits.length, query])

  const handleSelect = (hit: Hit) => {
    if (hit.kind === 'calc') {
      // Show result only — close overlay, optionally copy to clipboard
      try {
        const parts = hit.label.split('=')
        const val = parts[1]?.trim()
        if (val && typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
          void navigator.clipboard.writeText(val)
        }
      } catch {
        // ignore
      }
      onClose()
      return
    }
    if (hit.kind === 'app' && hit.appId) {
      onOpenApp(hit.appId)
      onClose()
      return
    }
    if (hit.kind === 'note') {
      onOpenApp('notes')
      onClose()
      return
    }
    if (hit.kind === 'file') {
      const target: AppId = hit.appId ?? 'finder'
      // Prefer onOpenApp, fallback to custom event for path-aware handlers
      try {
        onOpenApp(target)
      } catch {
        window.dispatchEvent(new CustomEvent('open-app', { detail: { appId: target } }))
      }
      // Also dispatch open-app with file id for Finder-aware listeners
      try {
        window.dispatchEvent(new CustomEvent('open-app', { detail: { appId: target, fileId: hit.id } }))
      } catch {
        // ignore
      }
      onClose()
      return
    }
    // generic fallback
    if (hit.appId) {
      onOpenApp(hit.appId)
      onClose()
    }
  }

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setSelected((prev) => (hits.length === 0 ? 0 : (prev + 1) % hits.length))
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setSelected((prev) => (hits.length === 0 ? 0 : (prev - 1 + hits.length) % hits.length))
    } else if (e.key === 'Enter') {
      e.preventDefault()
      const hit = hits[selected]
      if (hit) handleSelect(hit)
    } else if (e.key === 'Escape') {
      e.preventDefault()
      onClose()
    }
  }

  if (!open) return null

  return (
    <div className="overlay-backdrop" onMouseDown={onClose}>
      <div
        className="spotlight-panel"
        onMouseDown={(e) => e.stopPropagation()}
        role="dialog"
        aria-label="Spotlight"
      >
        <div className="spotlight-input-row">
          <span aria-hidden>🔍</span>
          <input
            ref={inputRef}
            className="spotlight-input"
            placeholder="Spotlight Search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={handleKeyDown}
            autoFocus
            aria-label="Spotlight search"
          />
          <button
            onClick={onClose}
            aria-label="Close Spotlight"
            style={{ border: 'none', background: 'transparent', cursor: 'pointer', opacity: 0.6, fontSize: 14, lineHeight: 1 }}
          >
            ✕
          </button>
        </div>
        <div className="spotlight-results" role="listbox" aria-label="Spotlight results">
          {query.trim() === '' ? (
            <div style={{ padding: '12px 14px', color: 'var(--text-secondary)', fontSize: 12 }}>
              Search apps, files, notes, or type a calculation (e.g., 2+2*3). Press Esc to close.
            </div>
          ) : hits.length === 0 ? (
            <div style={{ padding: '12px 14px', color: 'var(--text-secondary)', fontSize: 12 }}>No results for “{query}”</div>
          ) : (
            hits.map((hit, idx) => (
              <div
                key={hit.id}
                className={`spotlight-hit${idx === selected ? ' active' : ''}`}
                onMouseEnter={() => setSelected(idx)}
                onMouseDown={(e) => {
                  // prevent input blur before click
                  e.preventDefault()
                }}
                onClick={() => handleSelect(hit)}
                role="option"
                aria-selected={idx === selected}
              >
                <img src={hit.icon} alt="" />
                <span style={{ flex: 1, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {hit.label}
                </span>
                <small>{hit.sublabel}</small>
              </div>
            ))
          )}

          {query.trim() === '' && (
            <div style={{ padding: '0 6px 10px' }}>
              {(Object.keys(APP_REGISTRY) as AppId[]).slice(0, 5).map((id) => (
                <div
                  key={id}
                  className="spotlight-hit"
                  onClick={() => {
                    onOpenApp(id)
                    onClose()
                  }}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(ev) => {
                    if (ev.key === 'Enter') {
                      onOpenApp(id)
                      onClose()
                    }
                  }}
                >
                  <img src={APP_REGISTRY[id].icon} alt="" />
                  <span style={{ flex: 1 }}>{APP_REGISTRY[id].name}</span>
                  <small>App</small>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
