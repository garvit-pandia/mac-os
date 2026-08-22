import { useCallback, useEffect, useState } from 'react'

export interface PhotosAppProps {
  windowId?: string
}

type Photo = {
  id: string
  label: string
  src?: string
  gradient?: string
}

const PHOTOS: Photo[] = [
  { id: 'w1', label: 'Big Sur Day', src: '/wallpapers/bigsur-day.jpg' },
  { id: 'w2', label: 'Big Sur Night', src: '/wallpapers/bigsur-night.jpg' },
  { id: 'w3', label: 'Big Sur Color Day', src: '/wallpapers/bigsur-color-day.jpg' },
  { id: 'w4', label: 'Big Sur Color Night', src: '/wallpapers/bigsur-color-night.jpg' },
  { id: 'g1', label: 'Violet Dream', gradient: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)' },
  { id: 'g2', label: 'Sunset Glow', gradient: 'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)' },
  { id: 'g3', label: 'Ocean Breeze', gradient: 'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)' },
  { id: 'g4', label: 'Forest Mist', gradient: 'linear-gradient(135deg, #43e97b 0%, #38f9d7 100%)' },
  { id: 'g5', label: 'Golden Hour', gradient: 'linear-gradient(135deg, #fa709a 0%, #fee140 100%)' },
  { id: 'g6', label: 'Midnight City', gradient: 'linear-gradient(135deg, #2c3e50 0%, #4ca1af 100%)' },
]

export default function PhotosApp({ windowId: _windowId }: PhotosAppProps) {
  void _windowId
  const [selected, setSelected] = useState<number | null>(null)

  const open = useCallback((idx: number) => setSelected(idx), [])
  const close = useCallback(() => setSelected(null), [])
  const prev = useCallback(() => {
    setSelected((s) => {
      if (s === null) return s
      return (s - 1 + PHOTOS.length) % PHOTOS.length
    })
  }, [])
  const next = useCallback(() => {
    setSelected((s) => {
      if (s === null) return s
      return (s + 1) % PHOTOS.length
    })
  }, [])

  // Keyboard nav when lightbox open
  useEffect(() => {
    if (selected === null) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close()
      else if (e.key === 'ArrowLeft') prev()
      else if (e.key === 'ArrowRight') next()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [selected, close, prev, next])

  const active = selected !== null ? PHOTOS[selected] : null

  return (
    <div
      style={{
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        background: 'var(--surface-card)',
        position: 'relative',
        overflow: 'hidden',
      }}
    >
      <div style={{ flex: 1, overflow: 'auto' }} className="thin-scroll">
        <div className="photos-grid">
          {PHOTOS.map((photo, idx) => (
            <div
              key={photo.id}
              role="button"
              tabIndex={0}
              aria-label={`Open ${photo.label}`}
              onClick={() => open(idx)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') open(idx)
              }}
              style={{
                position: 'relative',
                overflow: 'hidden',
                borderRadius: 8,
                cursor: 'pointer',
                background: 'var(--surface-titlebar)',
                boxShadow: '0 1px 4px rgba(0,0,0,0.08)',
              }}
              title={photo.label}
            >
              {photo.src ? (
                <img src={photo.src} alt={photo.label} draggable={false} />
              ) : (
                <div
                  aria-hidden
                  style={{
                    width: '100%',
                    aspectRatio: '4 / 3',
                    borderRadius: 8,
                    background: photo.gradient,
                  }}
                />
              )}
              <div
                style={{
                  position: 'absolute',
                  left: 6,
                  bottom: 6,
                  right: 6,
                  fontSize: 10,
                  fontWeight: 600,
                  color: '#fff',
                  textShadow: '0 1px 6px rgba(0,0,0,0.65)',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap',
                  pointerEvents: 'none',
                }}
              >
                {photo.label}
              </div>
            </div>
          ))}
        </div>
      </div>

      {active !== null && selected !== null && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`${active.label} preview`}
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) close()
          }}
          style={{
            position: 'absolute',
            inset: 0,
            background: 'rgba(0,0,0,0.88)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 10,
            padding: 18,
          }}
        >
          {/* Close */}
          <button
            aria-label="Close"
            onClick={close}
            style={{
              position: 'absolute',
              top: 12,
              right: 12,
              width: 30,
              height: 30,
              borderRadius: '50%',
              border: 'none',
              background: 'rgba(255,255,255,0.14)',
              color: '#fff',
              cursor: 'pointer',
              display: 'grid',
              placeItems: 'center',
              fontSize: 16,
              backdropFilter: 'blur(6px)',
            }}
          >
            ✕
          </button>

          {/* Prev */}
          <button
            aria-label="Previous"
            onClick={(e) => {
              e.stopPropagation()
              prev()
            }}
            style={{
              position: 'absolute',
              left: 14,
              top: '50%',
              transform: 'translateY(-50%)',
              width: 36,
              height: 36,
              borderRadius: '50%',
              border: 'none',
              background: 'rgba(255,255,255,0.14)',
              color: '#fff',
              cursor: 'pointer',
              display: 'grid',
              placeItems: 'center',
              fontSize: 22,
              backdropFilter: 'blur(6px)',
            }}
          >
            ‹
          </button>

          {/* Next */}
          <button
            aria-label="Next"
            onClick={(e) => {
              e.stopPropagation()
              next()
            }}
            style={{
              position: 'absolute',
              right: 14,
              top: '50%',
              transform: 'translateY(-50%)',
              width: 36,
              height: 36,
              borderRadius: '50%',
              border: 'none',
              background: 'rgba(255,255,255,0.14)',
              color: '#fff',
              cursor: 'pointer',
              display: 'grid',
              placeItems: 'center',
              fontSize: 22,
              backdropFilter: 'blur(6px)',
            }}
          >
            ›
          </button>

          <div
            style={{
              maxWidth: '86%',
              maxHeight: '86%',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: 10,
            }}
            onMouseDown={(e) => e.stopPropagation()}
          >
            {active.src ? (
              <img
                src={active.src}
                alt={active.label}
                style={{
                  maxWidth: '100%',
                  maxHeight: '72vh',
                  objectFit: 'contain',
                  borderRadius: 10,
                  boxShadow: '0 20px 60px rgba(0,0,0,0.55)',
                  display: 'block',
                }}
                draggable={false}
              />
            ) : (
              <div
                style={{
                  width: 560,
                  maxWidth: '72vw',
                  aspectRatio: '16 / 10',
                  borderRadius: 12,
                  background: active.gradient,
                  boxShadow: '0 20px 60px rgba(0,0,0,0.55)',
                }}
              />
            )}
            <div style={{ color: '#fff', fontSize: 12, fontWeight: 600, opacity: 0.92, textAlign: 'center' }}>
              {active.label}
              <span style={{ opacity: 0.55, fontWeight: 400, marginLeft: 8 }}>
                {selected + 1} / {PHOTOS.length}
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
