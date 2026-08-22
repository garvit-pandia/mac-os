import { useEffect, useMemo, useState } from 'react'
import { usePersistedState } from '../hooks/usePersistedState'

type Note = {
  id: string
  folder: string
  title: string
  body: string
  updated: number
}

const FOLDERS = ['Notes', 'Work'] as const

const defaultNotes: Note[] = [
  {
    id: '1',
    folder: 'Notes',
    title: 'Welcome',
    body: 'Welcome to Notes...\n\nTry creating a new note.',
    updated: Date.now(),
  },
  {
    id: '2',
    folder: 'Notes',
    title: 'Shopping List',
    body: 'Shopping List\n\n- Milk\n- Bread\n- Coffee\n- Apples',
    updated: Date.now() - 1000 * 60 * 60,
  },
  {
    id: '3',
    folder: 'Work',
    title: 'Meeting Notes',
    body: 'Meeting Notes\n\n- Review Big Sur design\n- Ship simulator\n- QA pass',
    updated: Date.now() - 1000 * 60 * 60 * 2,
  },
]

export default function NotesApp() {
  const [notes, setNotes] = usePersistedState<Note[]>('macos:notes', defaultNotes)
  const [selectedFolder, setSelectedFolder] = useState<string>(FOLDERS[0])
  const [selectedId, setSelectedId] = useState<string>(() => defaultNotes[0]?.id ?? '1')

  // Ensure selectedId is valid when notes change or folder changes
  const filtered = useMemo(() => notes.filter((n) => n.folder === selectedFolder), [notes, selectedFolder])

  const selectedNote = useMemo(() => notes.find((n) => n.id === selectedId) ?? null, [notes, selectedId])

  // If selected note not in current folder, auto-select first in folder
  useEffect(() => {
    if (filtered.length === 0) return
    const existsInFolder = filtered.some((n) => n.id === selectedId)
    if (!existsInFolder) {
      setSelectedId(filtered[0].id)
    }
  }, [filtered, selectedId])

  // Fallback if selectedId not found at all (e.g., after delete)
  useEffect(() => {
    if (!selectedNote && notes.length > 0) {
      // Prefer first in current folder, else first overall
      const fallback = filtered[0] ?? notes[0]
      if (fallback) setSelectedId(fallback.id)
    }
  }, [selectedNote, notes, filtered])

  const handleSelect = (id: string) => {
    setSelectedId(id)
  }

  const handleTitleChange = (value: string) => {
    if (!selectedNote) return
    setNotes((prev) => prev.map((n) => (n.id === selectedNote.id ? { ...n, title: value, updated: Date.now() } : n)))
  }

  const handleBodyChange = (value: string) => {
    if (!selectedNote) return
    setNotes((prev) => prev.map((n) => (n.id === selectedNote.id ? { ...n, body: value, updated: Date.now() } : n)))
  }

  const handleNewNote = () => {
    const id = String(Date.now())
    const newNote: Note = {
      id,
      folder: selectedFolder,
      title: 'Untitled',
      body: '',
      updated: Date.now(),
    }
    setNotes((prev) => [newNote, ...prev])
    setSelectedId(id)
  }

  const handleDelete = () => {
    if (!selectedNote) return
    setNotes((prev) => prev.filter((n) => n.id !== selectedNote.id))
    // selectedId correction handled by useEffect above
  }

  return (
    <div className="notes">
      {/* Sidebar: folders */}
      <div className="notes-sidebar thin-scroll">
        <div
          style={{
            padding: '10px 10px 6px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 8,
          }}
        >
          <span style={{ fontSize: 11, fontWeight: 700, opacity: 0.55, letterSpacing: '0.04em' }}>FOLDERS</span>
          <button
            onClick={handleNewNote}
            title="New note"
            aria-label="New note"
            style={{
              border: '0.5px solid var(--border-subtle)',
              background: 'var(--surface-card)',
              borderRadius: 6,
              padding: '2px 7px',
              cursor: 'pointer',
              fontSize: 11,
              lineHeight: 1,
              color: 'var(--text-primary)',
            }}
          >
            + New
          </button>
        </div>
        {FOLDERS.map((folder) => {
          const active = selectedFolder === folder
          const count = notes.filter((n) => n.folder === folder).length
          return (
            <div
              key={folder}
              role="button"
              tabIndex={0}
              onClick={() => setSelectedFolder(folder)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') setSelectedFolder(folder)
              }}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '6px 10px',
                margin: '2px 6px',
                borderRadius: 6,
                cursor: 'pointer',
                background: active ? 'var(--accent)' : 'transparent',
                color: active ? '#fff' : 'var(--text-primary)',
                fontSize: 12,
                fontWeight: active ? 600 : 400,
              }}
            >
              <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span style={{ fontSize: 13, opacity: active ? 1 : 0.75 }}>{folder === 'Work' ? '💼' : '📝'}</span>
                <span>{folder}</span>
              </span>
              <span style={{ fontSize: 11, opacity: active ? 0.9 : 0.55 }}>{count}</span>
            </div>
          )
        })}
      </div>

      {/* Middle list: note titles */}
      <div className="notes-list thin-scroll">
        <div
          style={{
            padding: '8px 10px',
            borderBottom: '0.5px solid var(--border-subtle)',
            background: 'var(--surface-titlebar)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 8,
            position: 'sticky',
            top: 0,
            zIndex: 1,
          }}
        >
          <span style={{ fontSize: 12, fontWeight: 600 }}>{selectedFolder}</span>
          <span style={{ fontSize: 11, opacity: 0.6 }}>{filtered.length} notes</span>
        </div>
        {filtered.length === 0 ? (
          <div style={{ padding: 20, textAlign: 'center', color: 'var(--text-secondary)', fontSize: 12 }}>
            No notes in {selectedFolder}
            <div style={{ marginTop: 8 }}>
              <button
                onClick={handleNewNote}
                style={{
                  padding: '4px 10px',
                  borderRadius: 6,
                  border: '0.5px solid var(--border-subtle)',
                  background: 'var(--accent)',
                  color: '#fff',
                  cursor: 'pointer',
                  fontSize: 11,
                }}
              >
                New note
              </button>
            </div>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            {filtered
              .slice()
              .sort((a, b) => b.updated - a.updated)
              .map((note) => {
                const isActive = note.id === selectedId
                const preview = note.body.split('\n').slice(0, 2).join(' ').slice(0, 80)
                return (
                  <div
                    key={note.id}
                    role="button"
                    tabIndex={0}
                    onClick={() => handleSelect(note.id)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') handleSelect(note.id)
                    }}
                    style={{
                      padding: '10px 12px',
                      borderBottom: '0.5px solid var(--border-subtle)',
                      background: isActive ? 'var(--accent-soft)' : 'transparent',
                      cursor: 'pointer',
                      textAlign: 'left',
                    }}
                  >
                    <div
                      style={{
                        fontSize: 12,
                        fontWeight: 600,
                        color: 'var(--text-primary)',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {note.title || 'Untitled'}
                    </div>
                    <div
                      style={{
                        fontSize: 11,
                        color: 'var(--text-secondary)',
                        marginTop: 3,
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {preview || 'No additional text'}
                    </div>
                    <div style={{ fontSize: 10, opacity: 0.5, marginTop: 4 }}>{new Date(note.updated).toLocaleDateString()}</div>
                  </div>
                )
              })}
          </div>
        )}
      </div>

      {/* Right editor */}
      <div className="notes-editor">
        {selectedNote ? (
          <>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                padding: '8px 10px',
                borderBottom: '0.5px solid var(--border-subtle)',
                background: 'var(--surface-titlebar)',
                flexShrink: 0,
              }}
            >
              <div style={{ flex: 1, minWidth: 0 }}>
                <input
                  value={selectedNote.title}
                  onChange={(e) => handleTitleChange(e.target.value)}
                  placeholder="Title"
                  aria-label="Note title"
                  style={{
                    width: '100%',
                    border: 'none',
                    outline: 'none',
                    background: 'transparent',
                    fontSize: 13,
                    fontWeight: 600,
                    color: 'var(--text-primary)',
                  }}
                />
                <div style={{ fontSize: 10, opacity: 0.5 }}>{new Date(selectedNote.updated).toLocaleString()}</div>
              </div>
              <button
                onClick={handleDelete}
                title="Delete note"
                aria-label="Delete note"
                style={{
                  padding: '4px 10px',
                  borderRadius: 6,
                  border: '0.5px solid var(--border-subtle)',
                  background: 'transparent',
                  cursor: 'pointer',
                  fontSize: 11,
                  color: 'var(--text-secondary)',
                  flexShrink: 0,
                }}
              >
                Delete
              </button>
            </div>
            <textarea
              value={selectedNote.body}
              onChange={(e) => handleBodyChange(e.target.value)}
              placeholder="Notes…"
              aria-label="Note body"
              style={{
                flex: 1,
                border: 'none',
                outline: 'none',
                resize: 'none',
                padding: 14,
                fontSize: 13,
                lineHeight: 1.6,
                background: 'var(--surface-card)',
                color: 'var(--text-primary)',
              }}
            />
          </>
        ) : (
          <div style={{ flex: 1, display: 'grid', placeItems: 'center', color: 'var(--text-secondary)', fontSize: 12, padding: 20 }}>
            <div style={{ textAlign: 'center' }}>
              <div style={{ fontSize: 28, marginBottom: 8, opacity: 0.4 }}>📝</div>
              <div>No note selected</div>
              <button
                onClick={handleNewNote}
                style={{
                  marginTop: 10,
                  padding: '4px 10px',
                  borderRadius: 6,
                  border: '0.5px solid var(--border-subtle)',
                  background: 'var(--accent)',
                  color: '#fff',
                  cursor: 'pointer',
                  fontSize: 11,
                }}
              >
                New note
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
