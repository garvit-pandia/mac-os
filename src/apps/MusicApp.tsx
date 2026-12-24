import { useEffect, useRef, useState, useCallback } from 'react'

export interface MusicAppProps {
  windowId?: string
}

type Track = {
  id: string
  title: string
  artist: string
  duration: string
  gradient: string
}

const TRACKS: Track[] = [
  { id: 't1', title: 'Blinding Lights', artist: 'The Weeknd', duration: '3:20', gradient: 'linear-gradient(135deg, #ff512f 0%, #dd2476 100%)' },
  { id: 't2', title: 'Levitating', artist: 'Dua Lipa', duration: '3:23', gradient: 'linear-gradient(135deg, #7f00ff 0%, #e100ff 100%)' },
  { id: 't3', title: "Save Your Tears", artist: 'The Weeknd', duration: '3:35', gradient: 'linear-gradient(135deg, #00c6ff 0%, #0072ff 100%)' },
  { id: 't4', title: "Don't Start Now", artist: 'Dua Lipa', duration: '3:03', gradient: 'linear-gradient(135deg, #f7971e 0%, #ffd200 100%)' },
  { id: 't5', title: 'Take On Me', artist: 'a-ha', duration: '3:45', gradient: 'linear-gradient(135deg, #0f0c29 0%, #302b63 50%, #24243e 100%)' },
]

export default function MusicApp({ windowId: _windowId }: MusicAppProps) {
  void _windowId
  const [current, setCurrent] = useState(0)
  const [playing, setPlaying] = useState(false)
  const [progress, setProgress] = useState(0)
  const intervalRef = useRef<number | null>(null)

  const track = TRACKS[current] ?? TRACKS[0]

  const goPrev = useCallback(() => {
    setCurrent((i) => (i - 1 + TRACKS.length) % TRACKS.length)
    setProgress(0)
  }, [])

  const goNext = useCallback(() => {
    setCurrent((i) => (i + 1) % TRACKS.length)
    setProgress(0)
  }, [])

  const togglePlay = useCallback(() => {
    setPlaying((p) => !p)
  }, [])

  // Progress timer
  useEffect(() => {
    if (!playing) {
      if (intervalRef.current !== null) {
        window.clearInterval(intervalRef.current)
        intervalRef.current = null
      }
      return
    }
    intervalRef.current = window.setInterval(() => {
      setProgress((prev) => Math.min(100, prev + 0.6))
    }, 380)
    return () => {
      if (intervalRef.current !== null) {
        window.clearInterval(intervalRef.current)
        intervalRef.current = null
      }
    }
  }, [playing])

  // Advance track once playback reaches the end
  useEffect(() => {
    if (!playing || progress < 100) return
    setCurrent((i) => (i + 1) % TRACKS.length)
    setProgress(0)
  }, [playing, progress])

  // Reset progress when track changes manually (already done in goNext/goPrev, also handle direct row click)
  const selectTrack = useCallback(
    (idx: number) => {
      if (idx === current) {
        setPlaying((p) => !p)
        return
      }
      setCurrent(idx)
      setProgress(0)
      setPlaying(true)
    },
    [current],
  )

  // Seek via clicking progress bar
  const onSeek = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect()
    const x = e.clientX - rect.left
    const pct = Math.max(0, Math.min(100, (x / rect.width) * 100))
    setProgress(pct)
  }, [])

  return (
    <div
      style={{
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        background: 'var(--surface-card)',
        color: 'var(--text-primary)',
        minHeight: 0,
      }}
    >
      {/* Now playing header */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 12,
          padding: '12px 12px 10px',
          borderBottom: '0.5px solid var(--border-subtle)',
          background: 'var(--surface-titlebar)',
          flexShrink: 0,
        }}
      >
        <div
          aria-hidden
          style={{
            width: 56,
            height: 56,
            borderRadius: 8,
            background: track.gradient,
            flexShrink: 0,
            boxShadow: '0 4px 12px rgba(0,0,0,0.18)',
          }}
        />
        <div style={{ flex: 1, minWidth: 0 }}>
          <div
            style={{
              fontSize: 12,
              fontWeight: 600,
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap',
            }}
          >
            {track.title}
          </div>
          <div style={{ fontSize: 11, opacity: 0.62, marginTop: 1 }}>{track.artist}</div>
          <div
            style={{
              marginTop: 8,
              height: 4,
              borderRadius: 999,
              background: 'rgba(0,0,0,0.10)',
              overflow: 'hidden',
              cursor: 'pointer',
              position: 'relative',
            }}
            role="progressbar"
            aria-valuenow={Math.round(progress)}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label="Playback progress"
            onClick={onSeek}
          >
            <div
              style={{
                height: '100%',
                width: `${progress}%`,
                background: 'var(--accent)',
                borderRadius: 999,
                transition: playing ? 'width 0.38s linear' : 'width 0.15s ease',
              }}
            />
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 4, flexShrink: 0 }}>
          <button
            aria-label="Previous"
            onClick={goPrev}
            style={{
              width: 30,
              height: 30,
              borderRadius: '50%',
              border: '0.5px solid var(--border-subtle)',
              background: 'var(--surface-card)',
              cursor: 'pointer',
              display: 'grid',
              placeItems: 'center',
              fontSize: 13,
              color: 'var(--text-primary)',
            }}
          >
            ⏮
          </button>
          <button
            aria-label={playing ? 'Pause' : 'Play'}
            onClick={togglePlay}
            style={{
              width: 36,
              height: 36,
              borderRadius: '50%',
              border: 'none',
              background: 'var(--accent)',
              color: '#fff',
              cursor: 'pointer',
              display: 'grid',
              placeItems: 'center',
              fontSize: 14,
              boxShadow: '0 2px 8px rgba(0,122,255,0.35)',
            }}
          >
            {playing ? '⏸' : '▶'}
          </button>
          <button
            aria-label="Next"
            onClick={goNext}
            style={{
              width: 30,
              height: 30,
              borderRadius: '50%',
              border: '0.5px solid var(--border-subtle)',
              background: 'var(--surface-card)',
              cursor: 'pointer',
              display: 'grid',
              placeItems: 'center',
              fontSize: 13,
              color: 'var(--text-primary)',
            }}
          >
            ⏭
          </button>
        </div>
      </div>

      {/* Playlist */}
      <div style={{ flex: 1, overflow: 'auto', minHeight: 0 }} className="thin-scroll">
        {TRACKS.map((t, idx) => {
          const active = idx === current
          return (
            <div
              key={t.id}
              className={`music-row ${active ? 'active' : ''}`}
              role="button"
              tabIndex={0}
              aria-label={`Play ${t.title} by ${t.artist}`}
              onClick={() => selectTrack(idx)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') selectTrack(idx)
              }}
              style={{
                background: active ? 'var(--accent-soft)' : undefined,
              }}
            >
              <div
                aria-hidden
                style={{
                  width: 36,
                  height: 36,
                  borderRadius: 6,
                  background: t.gradient,
                  flexShrink: 0,
                  boxShadow: '0 1px 4px rgba(0,0,0,0.12)',
                  position: 'relative',
                  display: 'grid',
                  placeItems: 'center',
                  color: '#fff',
                  fontSize: 11,
                }}
              >
                {active && playing ? (
                  <span style={{ fontSize: 10, filter: 'drop-shadow(0 1px 2px rgba(0,0,0,0.4))' }}>♫</span>
                ) : active ? (
                  <span style={{ fontSize: 10 }}>▶</span>
                ) : null}
              </div>
              <div style={{ flex: 1, minWidth: 0, overflow: 'hidden' }}>
                <div
                  style={{
                    fontSize: 12,
                    fontWeight: active ? 600 : 400,
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap',
                    color: 'var(--text-primary)',
                  }}
                >
                  {t.title}
                </div>
                <div
                  style={{
                    fontSize: 11,
                    opacity: 0.62,
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap',
                  }}
                >
                  {t.artist}
                </div>
              </div>
              <div style={{ fontSize: 11, opacity: 0.58, fontVariantNumeric: 'tabular-nums', flexShrink: 0 }}>{t.duration}</div>
              {active && (
                <div
                  aria-hidden
                  style={{
                    width: 6,
                    height: 6,
                    borderRadius: '50%',
                    background: 'var(--accent)',
                    flexShrink: 0,
                    opacity: playing ? 1 : 0.42,
                    boxShadow: playing ? '0 0 0 4px var(--accent-soft)' : undefined,
                  }}
                />
              )}
            </div>
          )
        })}
      </div>

      {/* Bottom controls bar — per apps.css .music-controls */}
      <div className="music-controls">
        <button
          aria-label="Previous track"
          onClick={goPrev}
          style={{
            border: '0.5px solid var(--border-subtle)',
            background: 'var(--surface-card)',
            borderRadius: 6,
            padding: '4px 10px',
            cursor: 'pointer',
            fontSize: 11,
            color: 'var(--text-primary)',
          }}
        >
          Prev
        </button>
        <button
          aria-label={playing ? 'Pause' : 'Play'}
          onClick={togglePlay}
          style={{
            border: 'none',
            background: 'var(--accent)',
            color: '#fff',
            borderRadius: 6,
            padding: '4px 14px',
            cursor: 'pointer',
            fontSize: 11,
            fontWeight: 600,
          }}
        >
          {playing ? 'Pause' : 'Play'}
        </button>
        <button
          aria-label="Next track"
          onClick={goNext}
          style={{
            border: '0.5px solid var(--border-subtle)',
            background: 'var(--surface-card)',
            borderRadius: 6,
            padding: '4px 10px',
            cursor: 'pointer',
            fontSize: 11,
            color: 'var(--text-primary)',
          }}
        >
          Next
        </button>
        <div style={{ flex: 1 }} />
        <div
          style={{
            flex: '0 1 160px',
            height: 4,
            borderRadius: 999,
            background: 'rgba(0,0,0,0.12)',
            overflow: 'hidden',
            cursor: 'pointer',
          }}
          role="progressbar"
          aria-valuenow={Math.round(progress)}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label="Playback progress"
          onClick={onSeek}
        >
          <div style={{ height: '100%', width: `${progress}%`, background: 'var(--accent)', borderRadius: 999 }} />
        </div>
        <span style={{ fontSize: 11, opacity: 0.6, fontVariantNumeric: 'tabular-nums', minWidth: 32, textAlign: 'right' }}>
          {Math.round(progress)}%
        </span>
      </div>
    </div>
  )
}
