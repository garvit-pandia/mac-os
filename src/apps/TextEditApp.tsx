import { useEffect } from 'react'
import { usePersistedState } from '../hooks/usePersistedState'

type TextDoc = {
  path: string
  content: string
}

const defaultDoc: TextDoc = {
  path: '/Users/garvit/Documents/notes.txt',
  content: 'Hello from TextEdit\n\nThis is a simple text document.',
}

export default function TextEditApp({ initialFile }: { initialFile?: { path: string; content?: string } }) {
  const initialDoc: TextDoc = initialFile
    ? { path: initialFile.path, content: initialFile.content ?? '' }
    : defaultDoc
  const [doc, setDoc] = usePersistedState<TextDoc>('macos:textedit', initialDoc)

  useEffect(() => {
    if (!initialFile) return
    setDoc({ path: initialFile.path, content: initialFile.content ?? '' })
  }, [initialFile, setDoc])

  const filename = doc.path.split('/').pop() ?? 'Untitled.txt'

  return (
    <div style={{ height: '100%', display: 'flex', flexDirection: 'column', background: 'var(--surface-card)' }}>
      {/* Toolbar with filename */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 8,
          padding: '8px 10px',
          background: 'var(--surface-titlebar)',
          borderBottom: '0.5px solid var(--border-subtle)',
          flexShrink: 0,
        }}
      >
        <img src="/icons/textedit.svg" alt="" width={16} height={16} style={{ flexShrink: 0 }} />
        <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-primary)' }}>{filename}</span>
        <span style={{ fontSize: 11, color: 'var(--text-secondary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', flex: 1 }}>
          — {doc.path}
        </span>
        <span style={{ fontSize: 10, opacity: 0.5, flexShrink: 0 }}>Autosaved</span>
      </div>

      {/* Path editable row (optional) */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 6,
          padding: '6px 10px',
          borderBottom: '0.5px solid var(--border-subtle)',
          background: 'var(--surface-card)',
          flexShrink: 0,
        }}
      >
        <label htmlFor="textedit-path" style={{ fontSize: 11, color: 'var(--text-secondary)', flexShrink: 0 }}>
          Path:
        </label>
        <input
          id="textedit-path"
          value={doc.path}
          onChange={(e) => setDoc({ ...doc, path: e.target.value })}
          style={{
            flex: 1,
            minWidth: 0,
            border: '0.5px solid var(--border-subtle)',
            borderRadius: 6,
            padding: '4px 8px',
            fontSize: 11,
            background: 'var(--surface-card)',
            color: 'var(--text-primary)',
            outline: 'none',
          }}
        />
      </div>

      {/* Editor */}
      <textarea
        value={doc.content}
        onChange={(e) => setDoc({ ...doc, content: e.target.value })}
        aria-label="TextEdit content"
        placeholder="Start typing…"
        style={{
          flex: 1,
          width: '100%',
          border: 'none',
          outline: 'none',
          resize: 'none',
          padding: 14,
          fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
          fontSize: 13,
          lineHeight: 1.6,
          background: 'var(--surface-card)',
          color: 'var(--text-primary)',
        }}
      />
    </div>
  )
}
