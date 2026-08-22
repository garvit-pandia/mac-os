import { useState } from 'react'
import { useSystem } from '../os/SystemContext'
import { WALLPAPER_SRC } from '../os/types'
import type { WallpaperId } from '../os/types'

type Category = 'wallpaper' | 'appearance' | 'dock' | 'sound' | 'about'

const CATEGORIES: { id: Category; label: string; icon: string }[] = [
  { id: 'wallpaper', label: 'Wallpaper', icon: '🖼️' },
  { id: 'appearance', label: 'Appearance', icon: '🎨' },
  { id: 'dock', label: 'Dock', icon: '🗄️' },
  { id: 'sound', label: 'Sound', icon: '🔊' },
  { id: 'about', label: 'About', icon: '' },
]

const WALLPAPERS: { id: WallpaperId; label: string }[] = [
  { id: 'bigsur-day', label: 'Big Sur Light' },
  { id: 'bigsur-night', label: 'Big Sur Dark' },
  { id: 'bigsur-color-day', label: 'Color Light' },
  { id: 'bigsur-color-night', label: 'Color Dark' },
]

const ACCENTS: { name: string; value: string }[] = [
  { name: 'Blue', value: '#007aff' },
  { name: 'Purple', value: '#af52de' },
  { name: 'Pink', value: '#ff2d55' },
  { name: 'Red', value: '#ff3b30' },
  { name: 'Orange', value: '#ff9500' },
  { name: 'Yellow', value: '#ffcc00' },
  { name: 'Green', value: '#28cd41' },
  { name: 'Graphite', value: '#8e8e93' },
]

export default function SystemPreferencesApp() {
  const {
    appearance,
    wallpaper,
    accent,
    dockSize,
    dockMagnify,
    volume,
    setAppearance,
    setWallpaper,
    setAccent,
    setDockSize,
    setDockMagnify,
    setVolume,
  } = useSystem()

  const [active, setActive] = useState<Category>('wallpaper')

  const handleReset = () => {
    try {
      const keys: string[] = []
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i)
        if (k && k.startsWith('macos:')) keys.push(k)
      }
      keys.forEach((k) => localStorage.removeItem(k))
    } catch {
      // ignore
    }
    window.location.reload()
  }

  return (
    <div
      className="sysprefs"
      style={{
        display: 'flex',
        height: '100%',
        minHeight: 0,
        background: 'var(--surface-card)',
        color: 'var(--text-primary)',
      }}
    >
      {/* Sidebar */}
      <div
        className="finder-sidebar thin-scroll"
        style={{
          width: 160,
          flexShrink: 0,
          background: 'var(--surface-sidebar)',
          borderRight: '0.5px solid var(--border-subtle)',
          padding: '10px 8px',
          overflow: 'auto',
        }}
      >
        <div
          style={{
            fontSize: 10,
            fontWeight: 700,
            opacity: 0.5,
            margin: '6px 6px 8px',
            letterSpacing: '0.04em',
          }}
        >
          System Preferences
        </div>
        {CATEGORIES.map((c) => {
          const isActive = active === c.id
          return (
            <div
              key={c.id}
              role="button"
              tabIndex={0}
              onClick={() => setActive(c.id)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault()
                  setActive(c.id)
                }
              }}
              className={`finder-sidebar-item ${isActive ? 'active' : ''}`}
              style={{
                background: isActive ? 'var(--accent)' : undefined,
                color: isActive ? '#fff' : undefined,
                padding: '5px 8px',
                borderRadius: 6,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                fontSize: 12,
                marginBottom: 2,
                userSelect: 'none',
              }}
            >
              <span
                style={{
                  width: 20,
                  height: 20,
                  borderRadius: 5,
                  background: isActive ? 'rgba(255,255,255,0.22)' : 'var(--surface-card)',
                  border: '0.5px solid var(--border-subtle)',
                  display: 'grid',
                  placeItems: 'center',
                  fontSize: 11,
                  flexShrink: 0,
                }}
                aria-hidden
              >
                {c.icon}
              </span>
              <span style={{ flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {c.label}
              </span>
            </div>
          )
        })}

        <div
          style={{
            marginTop: 16,
            padding: '8px 6px 0',
            borderTop: '0.5px solid var(--border-subtle)',
            fontSize: 11,
            color: 'var(--text-secondary)',
            lineHeight: 1.4,
          }}
        >
          <div style={{ fontWeight: 600, color: 'var(--text-primary)', marginBottom: 2 }}>Tip</div>
          <div style={{ opacity: 0.8 }}>Changes save automatically and persist across reloads.</div>
        </div>
      </div>

      {/* Main */}
      <div
        className="thin-scroll"
        style={{
          flex: 1,
          minWidth: 0,
          padding: 20,
          overflow: 'auto',
          background: 'var(--surface-card)',
        }}
      >
        {active === 'wallpaper' && (
          <div>
            <h2 style={{ fontSize: 18, fontWeight: 700, marginBottom: 4 }}>Desktop & Wallpaper</h2>
            <p style={{ fontSize: 12, color: 'var(--text-secondary)', marginBottom: 14 }}>
              Choose a Big Sur wallpaper. The selection applies instantly and persists.
            </p>
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
                gap: 12,
                maxWidth: 520,
              }}
            >
              {WALLPAPERS.map((w) => {
                const isActive = wallpaper === w.id
                return (
                  <button
                    key={w.id}
                    type="button"
                    onClick={() => setWallpaper(w.id)}
                    aria-pressed={isActive}
                    aria-label={`Set wallpaper to ${w.label}`}
                    style={{
                      border: isActive ? '2px solid var(--accent)' : '0.5px solid var(--border-subtle)',
                      borderRadius: 10,
                      overflow: 'hidden',
                      padding: 0,
                      cursor: 'pointer',
                      background: 'var(--surface-card)',
                      boxShadow: isActive ? '0 0 0 3px var(--accent-soft)' : '0 1px 4px rgba(0,0,0,0.08)',
                      textAlign: 'left',
                    }}
                  >
                    <div
                      style={{
                        aspectRatio: '16 / 10',
                        backgroundImage: `url(${WALLPAPER_SRC[w.id]})`,
                        backgroundSize: 'cover',
                        backgroundPosition: 'center',
                        position: 'relative',
                      }}
                    >
                      {isActive && (
                        <span
                          style={{
                            position: 'absolute',
                            top: 6,
                            right: 6,
                            width: 22,
                            height: 22,
                            borderRadius: '50%',
                            background: 'var(--accent)',
                            color: '#fff',
                            display: 'grid',
                            placeItems: 'center',
                            fontSize: 12,
                            boxShadow: '0 2px 8px rgba(0,0,0,0.25)',
                          }}
                          aria-hidden
                        >
                          ✓
                        </span>
                      )}
                    </div>
                    <div
                      style={{
                        padding: '8px 10px',
                        fontSize: 12,
                        fontWeight: isActive ? 600 : 400,
                        color: isActive ? 'var(--accent)' : 'var(--text-primary)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: 8,
                        background: 'var(--surface-card)',
                      }}
                    >
                      <span>{w.label}</span>
                      {isActive && <span style={{ fontSize: 10, opacity: 0.8, fontWeight: 400 }}>Active</span>}
                    </div>
                  </button>
                )
              })}
            </div>
            <div
              style={{
                marginTop: 14,
                padding: '10px 12px',
                borderRadius: 8,
                background: 'var(--surface-titlebar)',
                border: '0.5px solid var(--border-subtle)',
                maxWidth: 520,
                fontSize: 11,
                color: 'var(--text-secondary)',
                lineHeight: 1.45,
              }}
            >
              Current: <strong style={{ color: 'var(--text-primary)', fontWeight: 600 }}>{WALLPAPERS.find((x) => x.id === wallpaper)?.label ?? wallpaper}</strong> — change appears on the desktop immediately.
            </div>
          </div>
        )}

        {active === 'appearance' && (
          <div style={{ maxWidth: 520 }}>
            <h2 style={{ fontSize: 18, fontWeight: 700, marginBottom: 4 }}>Appearance</h2>
            <p style={{ fontSize: 12, color: 'var(--text-secondary)', marginBottom: 16 }}>
              Adjust the look of windows, buttons, and controls.
            </p>

            <section style={{ marginBottom: 22 }}>
              <div style={{ fontSize: 12, fontWeight: 600, marginBottom: 8 }}>Appearance</div>
              <div
                style={{
                  display: 'inline-flex',
                  border: '0.5px solid var(--border-subtle)',
                  borderRadius: 8,
                  overflow: 'hidden',
                  background: 'var(--surface-titlebar)',
                }}
                role="group"
                aria-label="Appearance"
              >
                <button
                  type="button"
                  aria-pressed={appearance === 'light'}
                  onClick={() => setAppearance('light')}
                  style={{
                    padding: '7px 18px',
                    border: 'none',
                    borderRight: '0.5px solid var(--border-subtle)',
                    background: appearance === 'light' ? 'var(--accent)' : 'transparent',
                    color: appearance === 'light' ? '#fff' : 'var(--text-primary)',
                    fontSize: 12,
                    fontWeight: appearance === 'light' ? 600 : 400,
                    cursor: 'pointer',
                    minWidth: 90,
                  }}
                >
                  Light
                </button>
                <button
                  type="button"
                  aria-pressed={appearance === 'dark'}
                  onClick={() => setAppearance('dark')}
                  style={{
                    padding: '7px 18px',
                    border: 'none',
                    background: appearance === 'dark' ? 'var(--accent)' : 'transparent',
                    color: appearance === 'dark' ? '#fff' : 'var(--text-primary)',
                    fontSize: 12,
                    fontWeight: appearance === 'dark' ? 600 : 400,
                    cursor: 'pointer',
                    minWidth: 90,
                  }}
                >
                  Dark
                </button>
              </div>
              <div style={{ fontSize: 11, color: 'var(--text-secondary)', marginTop: 6 }}>
                Currently using <strong style={{ color: 'var(--text-primary)' }}>{appearance === 'dark' ? 'Dark' : 'Light'}</strong> mode.
              </div>
            </section>

            <section>
              <div style={{ fontSize: 12, fontWeight: 600, marginBottom: 8 }}>Accent color</div>
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(8, 32px)',
                  gap: 10,
                  alignItems: 'center',
                }}
                role="group"
                aria-label="Accent color"
              >
                {ACCENTS.map((a) => {
                  const isActive = accent.toLowerCase() === a.value.toLowerCase()
                  return (
                    <button
                      key={a.value}
                      type="button"
                      title={a.name}
                      aria-label={`Set accent to ${a.name}`}
                      aria-pressed={isActive}
                      onClick={() => setAccent(a.value)}
                      style={{
                        width: 32,
                        height: 32,
                        borderRadius: '50%',
                        border: isActive ? '2.5px solid var(--surface-card)' : '0.5px solid rgba(0,0,0,0.12)',
                        background: a.value,
                        boxShadow: isActive
                          ? `0 0 0 2px ${a.value}, 0 2px 8px rgba(0,0,0,0.18)`
                          : '0 1px 4px rgba(0,0,0,0.12) inset, 0 1px 3px rgba(0,0,0,0.08)',
                        cursor: 'pointer',
                        display: 'grid',
                        placeItems: 'center',
                        color: '#fff',
                        fontSize: 12,
                        fontWeight: 700,
                        outline: 'none',
                      }}
                    >
                      {isActive ? '✓' : ''}
                    </button>
                  )
                })}
              </div>
              <div style={{ display: 'flex', gap: 10, marginTop: 8, flexWrap: 'wrap' }}>
                {ACCENTS.map((a) => (
                  <span
                    key={a.name}
                    style={{
                      fontSize: 10,
                      color: accent.toLowerCase() === a.value.toLowerCase() ? 'var(--text-primary)' : 'var(--text-secondary)',
                      fontWeight: accent.toLowerCase() === a.value.toLowerCase() ? 600 : 400,
                      textAlign: 'center',
                      minWidth: 32,
                    }}
                  >
                    {a.name}
                  </span>
                ))}
              </div>
              <div
                style={{
                  marginTop: 12,
                  padding: '8px 10px',
                  borderRadius: 8,
                  background: 'var(--surface-titlebar)',
                  border: '0.5px solid var(--border-subtle)',
                  fontSize: 11,
                  color: 'var(--text-secondary)',
                }}
              >
                Accent: <span style={{ color: accent, fontWeight: 700 }}>{ACCENTS.find((x) => x.value.toLowerCase() === accent.toLowerCase())?.name ?? accent}</span>
                <span style={{ marginLeft: 8, opacity: 0.7 }}>{accent}</span>
                {/* preview button */}
                <button
                  type="button"
                  style={{
                    marginLeft: 10,
                    padding: '3px 10px',
                    borderRadius: 6,
                    border: 'none',
                    background: accent,
                    color: '#fff',
                    fontSize: 11,
                    fontWeight: 600,
                    cursor: 'default',
                    verticalAlign: 'middle',
                  }}
                >
                  Preview
                </button>
              </div>
            </section>
          </div>
        )}

        {active === 'dock' && (
          <div style={{ maxWidth: 520 }}>
            <h2 style={{ fontSize: 18, fontWeight: 700, marginBottom: 4 }}>Dock</h2>
            <p style={{ fontSize: 12, color: 'var(--text-secondary)', marginBottom: 18 }}>
              Customize the Dock size and magnification.
            </p>

            <section style={{ marginBottom: 22 }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
                <div style={{ fontSize: 12, fontWeight: 600 }}>Size</div>
                <div
                  style={{
                    fontSize: 11,
                    fontVariantNumeric: 'tabular-nums',
                    color: 'var(--text-secondary)',
                    background: 'var(--surface-titlebar)',
                    border: '0.5px solid var(--border-subtle)',
                    padding: '2px 7px',
                    borderRadius: 6,
                  }}
                >
                  {dockSize} px
                </div>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <span style={{ fontSize: 11, opacity: 0.6, flexShrink: 0 }}>40</span>
                <input
                  type="range"
                  min={40}
                  max={72}
                  value={dockSize}
                  onChange={(e) => setDockSize(Number(e.target.value))}
                  aria-label="Dock size"
                  style={{ flex: 1, accentColor: 'var(--accent)', cursor: 'pointer' }}
                />
                <span style={{ fontSize: 11, opacity: 0.6, flexShrink: 0 }}>72</span>
              </div>
              <div
                style={{
                  marginTop: 10,
                  display: 'flex',
                  alignItems: 'flex-end',
                  gap: 6,
                  height: 40,
                  padding: '6px 10px',
                  borderRadius: 8,
                  background: 'var(--surface-titlebar)',
                  border: '0.5px solid var(--border-subtle)',
                  justifyContent: 'center',
                }}
                aria-hidden
              >
                {/* size preview bar */}
                <div
                  style={{
                    width: Math.round((dockSize / 72) * 28) + 10,
                    height: Math.round((dockSize / 72) * 28) + 10,
                    borderRadius: 7,
                    background: 'linear-gradient(180deg,#5ac8fa,#007aff)',
                    boxShadow: '0 2px 8px rgba(0,0,0,0.18)',
                    transition: 'width 0.12s, height 0.12s',
                  }}
                />
                <div
                  style={{
                    width: Math.round((dockSize / 72) * 24) + 8,
                    height: Math.round((dockSize / 72) * 24) + 8,
                    borderRadius: 7,
                    background: 'linear-gradient(180deg,#ffcc00,#ff9500)',
                    opacity: 0.95,
                  }}
                />
                <div
                  style={{
                    width: Math.round((dockSize / 72) * 22) + 8,
                    height: Math.round((dockSize / 72) * 22) + 8,
                    borderRadius: 7,
                    background: 'linear-gradient(180deg,#bf5af2,#af52de)',
                    opacity: 0.95,
                  }}
                />
              </div>
              <div style={{ fontSize: 11, color: 'var(--text-secondary)', marginTop: 6 }}>Drag to adjust the Dock icon size.</div>
            </section>

            <section>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '12px 12px',
                  borderRadius: 8,
                  background: 'var(--surface-titlebar)',
                  border: '0.5px solid var(--border-subtle)',
                  gap: 12,
                }}
              >
                <div>
                  <div style={{ fontSize: 12, fontWeight: 600 }}>Magnification</div>
                  <div style={{ fontSize: 11, color: 'var(--text-secondary)', marginTop: 2 }}>Magnify icons when hovering over the Dock</div>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={dockMagnify}
                  aria-label="Toggle Dock magnification"
                  onClick={() => setDockMagnify(!dockMagnify)}
                  style={{
                    width: 42,
                    height: 24,
                    borderRadius: 999,
                    border: 'none',
                    background: dockMagnify ? 'var(--accent)' : 'rgba(0,0,0,0.18)',
                    position: 'relative',
                    cursor: 'pointer',
                    flexShrink: 0,
                    transition: 'background 0.18s',
                    boxShadow: 'inset 0 0 0 0.5px rgba(0,0,0,0.08)',
                  }}
                >
                  <span
                    style={{
                      position: 'absolute',
                      top: 2,
                      left: dockMagnify ? 20 : 2,
                      width: 20,
                      height: 20,
                      borderRadius: '50%',
                      background: '#fff',
                      boxShadow: '0 1px 4px rgba(0,0,0,0.22)',
                      transition: 'left 0.18s',
                      display: 'block',
                    }}
                  />
                </button>
              </div>
              <div style={{ fontSize: 11, color: 'var(--text-secondary)', marginTop: 6 }}>
                {dockMagnify ? 'Magnification is on — hover over Dock icons to see the effect.' : 'Magnification is off.'}
              </div>
            </section>
          </div>
        )}

        {active === 'sound' && (
          <div style={{ maxWidth: 520 }}>
            <h2 style={{ fontSize: 18, fontWeight: 700, marginBottom: 4 }}>Sound</h2>
            <p style={{ fontSize: 12, color: 'var(--text-secondary)', marginBottom: 18 }}>Adjust system volume.</p>

            <section
              style={{
                padding: 14,
                borderRadius: 10,
                background: 'var(--surface-titlebar)',
                border: '0.5px solid var(--border-subtle)',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
                <div style={{ fontSize: 12, fontWeight: 600 }}>Output volume</div>
                <div
                  style={{
                    fontSize: 11,
                    fontVariantNumeric: 'tabular-nums',
                    color: 'var(--text-secondary)',
                    background: 'var(--surface-card)',
                    border: '0.5px solid var(--border-subtle)',
                    padding: '2px 7px',
                    borderRadius: 6,
                  }}
                >
                  {volume} %
                </div>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <span style={{ fontSize: 14, opacity: volume === 0 ? 0.4 : 0.85, flexShrink: 0 }} aria-hidden>
                  {volume === 0 ? '🔇' : volume < 33 ? '🔈' : volume < 66 ? '🔉' : '🔊'}
                </span>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={volume}
                  onChange={(e) => setVolume(Number(e.target.value))}
                  aria-label="Volume"
                  style={{ flex: 1, accentColor: 'var(--accent)', cursor: 'pointer' }}
                />
                <span style={{ fontSize: 14, opacity: 0.85, flexShrink: 0 }} aria-hidden>
                  🔊
                </span>
              </div>
              <div
                style={{
                  marginTop: 10,
                  height: 6,
                  borderRadius: 999,
                  background: 'var(--surface-card)',
                  border: '0.5px solid var(--border-subtle)',
                  overflow: 'hidden',
                }}
                aria-hidden
              >
                <div
                  style={{
                    width: `${volume}%`,
                    height: '100%',
                    background: 'var(--accent)',
                    borderRadius: 999,
                    transition: 'width 0.12s',
                  }}
                />
              </div>
              <div style={{ display: 'flex', gap: 8, marginTop: 10 }}>
                <button
                  type="button"
                  onClick={() => setVolume(0)}
                  style={{
                    padding: '4px 10px',
                    borderRadius: 6,
                    border: '0.5px solid var(--border-subtle)',
                    background: 'var(--surface-card)',
                    fontSize: 11,
                    cursor: 'pointer',
                    color: 'var(--text-primary)',
                  }}
                >
                  Mute
                </button>
                <button
                  type="button"
                  onClick={() => setVolume(70)}
                  style={{
                    padding: '4px 10px',
                    borderRadius: 6,
                    border: '0.5px solid var(--border-subtle)',
                    background: 'var(--surface-card)',
                    fontSize: 11,
                    cursor: 'pointer',
                    color: 'var(--text-primary)',
                  }}
                >
                  70%
                </button>
                <button
                  type="button"
                  onClick={() => setVolume(100)}
                  style={{
                    padding: '4px 10px',
                    borderRadius: 6,
                    border: '0.5px solid var(--border-subtle)',
                    background: 'var(--surface-card)',
                    fontSize: 11,
                    cursor: 'pointer',
                    color: 'var(--text-primary)',
                  }}
                >
                  Max
                </button>
              </div>
              <div style={{ fontSize: 11, color: 'var(--text-secondary)', marginTop: 8 }}>
                Output: <strong style={{ color: 'var(--text-primary)' }}>Built-in Speakers</strong> — volume updates persist.
              </div>
            </section>
          </div>
        )}

        {active === 'about' && (
          <div style={{ maxWidth: 520 }}>
            <div style={{ display: 'flex', gap: 16, alignItems: 'flex-start', marginBottom: 18 }}>
              <img
                src="/icons/apple.svg"
                alt=""
                width={48}
                height={48}
                style={{
                  flexShrink: 0,
                  borderRadius: 10,
                  padding: 8,
                  background: 'var(--surface-titlebar)',
                  border: '0.5px solid var(--border-subtle)',
                }}
              />
              <div>
                <h2 style={{ fontSize: 18, fontWeight: 700, lineHeight: 1.1 }}>macOS Big Sur</h2>
                <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-secondary)', marginTop: 2 }}>Version 11.7 · Build 20G817</div>
                <div style={{ fontSize: 11, color: 'var(--text-secondary)', marginTop: 6, lineHeight: 1.5 }}>
                  Unofficial educational demo — Apple, macOS and Big Sur are trademarks of Apple Inc. Wallpapers and iconography are recreated for non-commercial study.
                </div>
              </div>
            </div>

            <section
              style={{
                borderRadius: 10,
                border: '0.5px solid var(--border-subtle)',
                overflow: 'hidden',
                background: 'var(--surface-card)',
              }}
            >
              <div
                style={{
                  padding: '10px 12px',
                  background: 'var(--surface-titlebar)',
                  borderBottom: '0.5px solid var(--border-subtle)',
                  fontSize: 12,
                  fontWeight: 600,
                }}
              >
                Overview
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '140px 1fr', fontSize: 12 }}>
                {[
                  ['Mac', 'MacBook Pro (Simulator)'],
                  ['Processor', '2.3 GHz 8-Core (Virtual)'],
                  ['Memory', '16 GB 2667 MHz DDR4'],
                  ['Startup Disk', 'Macintosh HD'],
                  ['Graphics', 'Apple Virtual GPU 1536 MB'],
                  ['Serial Number', 'C02XYZ0MD6R5'],
                ].map(([k, v]) => (
                  <div key={k} style={{ display: 'contents' }}>
                    <div
                      style={{
                        padding: '8px 12px',
                        borderBottom: '0.5px solid var(--border-subtle)',
                        borderRight: '0.5px solid var(--border-subtle)',
                        color: 'var(--text-secondary)',
                        background: 'var(--surface-card)',
                        fontWeight: 500,
                      }}
                    >
                      {k}
                    </div>
                    <div
                      style={{
                        padding: '8px 12px',
                        borderBottom: '0.5px solid var(--border-subtle)',
                        background: 'var(--surface-card)',
                        color: 'var(--text-primary)',
                      }}
                    >
                      {v}
                    </div>
                  </div>
                ))}
              </div>
            </section>

            <section
              style={{
                marginTop: 16,
                padding: 12,
                borderRadius: 10,
                background: 'var(--surface-titlebar)',
                border: '0.5px solid var(--border-subtle)',
              }}
            >
              <div style={{ fontSize: 12, fontWeight: 600, marginBottom: 6 }}>Reset Simulator</div>
              <div style={{ fontSize: 11, color: 'var(--text-secondary)', lineHeight: 1.5, marginBottom: 10 }}>
                Clears all persisted preferences and files that start with <code style={{ background: 'var(--surface-card)', padding: '1px 5px', borderRadius: 4, border: '0.5px solid var(--border-subtle)', fontSize: 11 }}>macos:*</code> in localStorage and reloads the simulator to its initial state. This cannot be undone.
              </div>
              <button
                type="button"
                onClick={handleReset}
                style={{
                  padding: '6px 14px',
                  borderRadius: 6,
                  border: '0.5px solid rgba(255,59,48,0.28)',
                  background: '#ff3b30',
                  color: '#fff',
                  fontSize: 12,
                  fontWeight: 600,
                  cursor: 'pointer',
                  boxShadow: '0 1px 4px rgba(0,0,0,0.12)',
                }}
              >
                Erase All Content and Settings…
              </button>
            </section>

            <div style={{ fontSize: 10, color: 'var(--text-tertiary)', marginTop: 12, lineHeight: 1.5 }}>
              © 2026 Simulator build. Not affiliated with Apple Inc.
            </div>
          </div>
        )}
      </div>

      <style>{`
        .sysprefs input[type="range"] { accent-color: var(--accent); }
      `}</style>
    </div>
  )
}

export { SystemPreferencesApp }
