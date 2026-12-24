import { useCallback, useEffect, useRef, useState } from 'react'

type Tab = {
  id: string
  title: string
  url: string
  history: string[]
  histIdx: number
}

function titleForUrl(url: string): string {
  if (url === 'bigsur://start') return 'Start Page'
  if (url.startsWith('bigsur://search')) {
    try {
      const q = new URL(url).searchParams.get('q') ?? ''
      return `Search: ${q}`
    } catch {
      return 'Search'
    }
  }
  if (url === 'https://apple.com' || url === 'https://apple.com/' || url === 'https://www.apple.com' || url === 'https://www.apple.com/') return 'Apple'
  if (url === 'https://en.wikipedia.org/wiki/MacOS_Big_Sur') return 'macOS Big Sur — Wikipedia'
  // generic title from host
  try {
    if (url.startsWith('bigsur://')) return 'Start Page'
    const u = new URL(url)
    return u.hostname.replace(/^www\./, '') || url
  } catch {
    return url
  }
}

function normalizeUrl(raw: string): string {
  let s = raw.trim()
  if (!s) return s
  if (s === 'bigsur://start') return s
  if (s.startsWith('bigsur://')) return s
  if (s.includes('://')) return s
  // bare host like apple.com or github.com/... vs free-text search
  const looksLikeHost = /^(localhost|(\d{1,3}\.){3}\d{1,3}|[^\s/]+\.[a-z]{2,})(:\d+)?([/?#].*)?$/i.test(s)
  if (!looksLikeHost || /\s/.test(s)) {
    return `bigsur://search?q=${encodeURIComponent(s)}`
  }
  return 'https://' + s
}

// Favorites for start page
const FAVORITES: { name: string; url: string; icon: string; bg: string }[] = [
  { name: 'Apple', url: 'https://apple.com', icon: '', bg: '#000000' },
  { name: 'YouTube', url: 'https://youtube.com', icon: '▶', bg: '#FF0000' },
  { name: 'GitHub', url: 'https://github.com', icon: '⌥', bg: '#24292f' },
  { name: 'Twitter', url: 'https://twitter.com', icon: '𝕏', bg: '#1DA1F2' },
  { name: 'Notion', url: 'https://notion.so', icon: 'N', bg: '#111111' },
  { name: 'Figma', url: 'https://figma.com', icon: '⬢', bg: '#A259FF' },
]

// --- Page components ---

function StartPage({ onNavigate }: { onNavigate: (url: string) => void }) {
  return (
    <div
      style={{
        minHeight: '100%',
        background:
          'radial-gradient(800px 400px at 50% -10%, rgba(0,122,255,0.08), transparent 60%), linear-gradient(180deg, #f7f7f8 0%, #ffffff 55%, #f2f3f5 100%)',
        padding: '28px 24px 40px',
      }}
    >
      <div style={{ maxWidth: 760, margin: '0 auto' }}>
        <div style={{ textAlign: 'center', marginBottom: 28 }}>
          <div
            style={{
              width: 56,
              height: 56,
              borderRadius: 14,
              background: 'linear-gradient(135deg,#4facfe 0%,#00f2fe 100%)',
              display: 'inline-grid',
              placeItems: 'center',
              fontSize: 28,
              color: '#fff',
              boxShadow: '0 8px 24px rgba(79,172,254,0.35)',
            }}
          >
            ◍
          </div>
          <h1
            style={{
              marginTop: 14,
              fontSize: 26,
              fontWeight: 700,
              letterSpacing: '-0.03em',
              color: '#1d1d1f',
            }}
          >
            Start Page
          </h1>
          <div style={{ fontSize: 12, color: 'rgba(0,0,0,0.55)', marginTop: 4 }}>
            Favorites • Privacy Report • Recently Closed
          </div>
        </div>

        {/* Favorites grid */}
        <div style={{ marginBottom: 28 }}>
          <div
            style={{
              fontSize: 13,
              fontWeight: 600,
              color: '#1d1d1f',
              marginBottom: 12,
              letterSpacing: '-0.01em',
            }}
          >
            Favorites
          </div>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(6, minmax(0, 1fr))',
              gap: 14,
            }}
          >
            {FAVORITES.map((fav) => (
              <button
                key={fav.name}
                onClick={() => onNavigate(fav.url)}
                style={{
                  border: 'none',
                  background: 'transparent',
                  cursor: 'pointer',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: 8,
                  padding: 8,
                  borderRadius: 10,
                }}
                aria-label={`Open ${fav.name}`}
                title={fav.url}
              >
                <span
                  style={{
                    width: 64,
                    height: 64,
                    borderRadius: 16,
                    background: fav.bg,
                    color: '#fff',
                    display: 'grid',
                    placeItems: 'center',
                    fontSize: fav.name === 'Apple' ? 22 : 18,
                    fontWeight: 700,
                    boxShadow: '0 4px 14px rgba(0,0,0,0.14), 0 0 0 0.5px rgba(0,0,0,0.08) inset',
                    flexShrink: 0,
                  }}
                >
                  {fav.icon}
                </span>
                <span style={{ fontSize: 11, color: '#1d1d1f', fontWeight: 500, lineHeight: 1.2 }}>{fav.name}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Privacy Report decorative */}
        <div
          style={{
            background: 'rgba(255,255,255,0.86)',
            border: '0.5px solid rgba(0,0,0,0.08)',
            borderRadius: 16,
            padding: 16,
            boxShadow: '0 4px 18px rgba(0,0,0,0.06)',
            backdropFilter: 'blur(8px)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 10 }}>
            <span
              style={{
                width: 28,
                height: 28,
                borderRadius: 8,
                background: 'linear-gradient(135deg,#667eea,#764ba2)',
                display: 'grid',
                placeItems: 'center',
                color: '#fff',
                fontSize: 14,
              }}
            >
              ◉
            </span>
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: 12, fontWeight: 700, color: '#1d1d1f' }}>Privacy Report</div>
              <div style={{ fontSize: 11, color: 'rgba(0,0,0,0.55)' }}>Safari has prevented 0 trackers this week</div>
            </div>
            <span style={{ fontSize: 12, color: 'rgba(0,0,0,0.3)' }}>›</span>
          </div>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center', marginTop: 6 }}>
            <div style={{ flex: 1, height: 6, background: '#ececec', borderRadius: 999, overflow: 'hidden' }}>
              <div style={{ width: '68%', height: '100%', background: 'linear-gradient(90deg,#007aff,#5ac8fa)' }} />
            </div>
            <span style={{ fontSize: 10, fontWeight: 600, color: 'rgba(0,0,0,0.55)' }}>68% blocked</span>
          </div>
          <div style={{ display: 'flex', gap: 6, marginTop: 10 }}>
            {['apple.com', 'google.com', 'facebook.com'].map((d) => (
              <span
                key={d}
                style={{
                  fontSize: 10,
                  padding: '4px 8px',
                  borderRadius: 999,
                  background: 'rgba(0,0,0,0.06)',
                  color: 'rgba(0,0,0,0.62)',
                }}
              >
                {d} • 12
              </span>
            ))}
          </div>
        </div>

        {/* Recently closed / reading list decorative */}
        <div
          style={{
            marginTop: 16,
            background: 'rgba(255,255,255,0.76)',
            border: '0.5px solid rgba(0,0,0,0.08)',
            borderRadius: 16,
            padding: 14,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <div>
            <div style={{ fontSize: 12, fontWeight: 600, color: '#1d1d1f' }}>Reading List</div>
            <div style={{ fontSize: 11, color: 'rgba(0,0,0,0.55)', marginTop: 2 }}>Save pages to read later — even offline</div>
          </div>
          <button
            onClick={() => onNavigate('https://en.wikipedia.org/wiki/MacOS_Big_Sur')}
            style={{
              border: 'none',
              background: 'var(--accent, #007aff)',
              color: '#fff',
              fontSize: 11,
              fontWeight: 600,
              padding: '6px 12px',
              borderRadius: 999,
              cursor: 'pointer',
            }}
          >
            Explore Big Sur
          </button>
        </div>
      </div>
    </div>
  )
}

function ApplePage({ onNavigate }: { onNavigate: (url: string) => void }) {
  return (
    <div style={{ minHeight: '100%', background: '#fff', color: '#1d1d1f' }}>
      {/* fake apple nav */}
      <div
        style={{
          height: 44,
          background: 'rgba(0,0,0,0.82)',
          backdropFilter: 'blur(12px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 22,
          color: 'rgba(255,255,255,0.82)',
          fontSize: 11,
          letterSpacing: '-0.01em',
        }}
      >
        <span style={{ fontSize: 14 }}></span>
        <span>Store</span>
        <span>Mac</span>
        <span>iPad</span>
        <span style={{ fontWeight: 600, color: '#fff' }}>iPhone</span>
        <span>Watch</span>
        <span>AirPods</span>
        <span>TV & Home</span>
        <span>Support</span>
      </div>
      {/* hero */}
      <div style={{ textAlign: 'center', padding: '44px 20px 32px', background: '#000', color: '#f5f5f7' }}>
        <div style={{ fontSize: 11, fontWeight: 600, color: '#f56300', letterSpacing: '0.04em' }}>NEW</div>
        <h1
          style={{
            fontSize: 48,
            fontWeight: 600,
            letterSpacing: '-0.04em',
            marginTop: 6,
            lineHeight: 1,
          }}
        >
          iPhone 15 Pro
        </h1>
        <div style={{ fontSize: 22, fontWeight: 400, marginTop: 8, letterSpacing: '-0.02em', opacity: 0.95 }}>
          Titanium. So strong. So light. So Pro.
        </div>
        <div style={{ marginTop: 10, fontSize: 13, color: '#86868b' }}>From $999 or $41.62/mo. for 24 mo.*</div>
        <div style={{ marginTop: 18, display: 'flex', gap: 12, justifyContent: 'center' }}>
          <button
            onClick={() => onNavigate('https://en.wikipedia.org/wiki/MacOS_Big_Sur')}
            style={{
              background: '#0071e3',
              color: '#fff',
              border: 'none',
              borderRadius: 999,
              padding: '8px 18px',
              fontSize: 12,
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            Learn more
          </button>
          <button
            style={{
              background: 'transparent',
              color: '#2997ff',
              border: 'none',
              fontSize: 12,
              cursor: 'pointer',
            }}
          >
            Buy ›
          </button>
        </div>
        <div
          style={{
            marginTop: 30,
            height: 220,
            borderRadius: 18,
            background:
              'radial-gradient(600px 200px at 50% 10%, rgba(255,255,255,0.16), transparent 60%), linear-gradient(180deg,#2b2b2f,#0a0a0a)',
            border: '0.5px solid rgba(255,255,255,0.08)',
            display: 'grid',
            placeItems: 'center',
            maxWidth: 720,
            marginLeft: 'auto',
            marginRight: 'auto',
          }}
        >
          <div style={{ textAlign: 'center' }}>
            <div
              style={{
                width: 260,
                height: 150,
                borderRadius: 24,
                background: 'linear-gradient(180deg,#3a3a3e,#111113)',
                border: '2px solid #4a4a4e',
                margin: '0 auto',
                position: 'relative',
                boxShadow: '0 16px 40px rgba(0,0,0,0.5)',
              }}
            >
              <div
                style={{
                  position: 'absolute',
                  inset: 6,
                  borderRadius: 18,
                  background: 'linear-gradient(135deg,#a8edea 0%,#fed6e3 100%)',
                  opacity: 0.96,
                }}
              />
              <div
                style={{
                  position: 'absolute',
                  top: 8,
                  left: '50%',
                  transform: 'translateX(-50%)',
                  width: 72,
                  height: 10,
                  borderRadius: 999,
                  background: '#111',
                }}
              />
            </div>
            <div style={{ marginTop: 10, fontSize: 11, color: '#86868b' }}>Titanium • A17 Pro • Action button</div>
          </div>
        </div>
      </div>
      {/* secondary */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: '1fr 1fr',
          gap: 12,
          padding: 12,
          background: '#f5f5f7',
        }}
      >
        <div style={{ background: '#fff', borderRadius: 18, padding: 20, textAlign: 'center' }}>
          <div style={{ fontSize: 11, fontWeight: 600, color: '#f56300' }}>NEW</div>
          <div style={{ fontSize: 20, fontWeight: 600, letterSpacing: '-0.02em', marginTop: 4 }}>MacBook Air</div>
          <div style={{ fontSize: 12, color: '#6e6e73', marginTop: 4 }}>Lean. Mean. M3 machine.</div>
          <div style={{ marginTop: 10, fontSize: 12, color: '#0071e3' }}>Learn more › &nbsp; Buy ›</div>
        </div>
        <div style={{ background: '#000', borderRadius: 18, padding: 20, textAlign: 'center', color: '#f5f5f7' }}>
          <div style={{ fontSize: 20, fontWeight: 600, letterSpacing: '-0.02em' }}>Watch</div>
          <div style={{ fontSize: 10, letterSpacing: '0.14em', color: '#ff3b30', marginTop: 2 }}>SERIES 9</div>
          <div style={{ fontSize: 12, color: '#a1a1a6', marginTop: 4 }}>Smarter. Brighter. Mightier.</div>
          <div style={{ marginTop: 10, fontSize: 12, color: '#2997ff' }}>Learn more › &nbsp; Buy ›</div>
        </div>
      </div>
      <div
        style={{
          padding: '10px 14px',
          fontSize: 10,
          color: '#6e6e73',
          background: '#f5f5f7',
          borderTop: '0.5px solid rgba(0,0,0,0.06)',
          textAlign: 'center',
          lineHeight: 1.45,
        }}
      >
        * Monthly pricing is available when you select Apple Card Monthly Installments. Educational demo — not affiliated with Apple Inc.
      </div>
    </div>
  )
}

function WikiPage() {
  return (
    <div style={{ minHeight: '100%', background: '#fff', color: '#202122' }}>
      <div
        style={{
          borderBottom: '1px solid #a2a9b1',
          background: '#f6f6f6',
          padding: '10px 14px',
          display: 'flex',
          alignItems: 'center',
          gap: 10,
          fontSize: 12,
        }}
      >
        <span style={{ fontWeight: 700, fontSize: 18, letterSpacing: '-0.02em' }}>W</span>
        <span style={{ fontFamily: 'serif', fontSize: 16 }}>Wikipedia</span>
        <span style={{ opacity: 0.6, marginLeft: 6 }}>The Free Encyclopedia</span>
        <span style={{ marginLeft: 'auto', fontSize: 11, opacity: 0.7 }}>Article • Talk • Read • View source • History</span>
      </div>
      <div style={{ display: 'flex', minHeight: 0 }}>
        <div
          style={{
            width: 170,
            borderRight: '1px solid #c8ccd1',
            background: '#f6f6f6',
            padding: '14px 12px',
            fontSize: 11,
            lineHeight: 1.6,
            display: 'none',
          }}
          className="wiki-sidebar"
        >
          {/* hidden on small, kept for semantics */}
        </div>
        <div style={{ flex: 1, padding: '16px 20px', maxWidth: 760 }}>
          <h1
            style={{
              fontFamily: 'serif',
              fontSize: 28,
              fontWeight: 400,
              borderBottom: '1px solid #a2a9b1',
              paddingBottom: 6,
              marginBottom: 8,
              lineHeight: 1.2,
            }}
          >
            macOS Big Sur
          </h1>
          <div style={{ fontSize: 11, color: '#54595d', marginBottom: 12 }}>From Wikipedia, the free encyclopedia</div>

          <div
            style={{
              float: 'right',
              width: 270,
              border: '1px solid #a2a9b1',
              background: '#f8f9fa',
              padding: 8,
              marginLeft: 14,
              marginBottom: 10,
              fontSize: 11,
              lineHeight: 1.5,
            }}
          >
            <div style={{ textAlign: 'center', fontWeight: 700, fontSize: 12, background: '#eaecf0', padding: '4px 6px', margin: -8, marginBottom: 8 }}>
              macOS Big Sur
            </div>
            <div
              style={{
                height: 150,
                background: 'linear-gradient(135deg,#667eea 0%,#764ba2 100%)',
                borderRadius: 6,
                display: 'grid',
                placeItems: 'center',
                color: '#fff',
                fontSize: 28,
                marginBottom: 8,
              }}
            >
              11
            </div>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 11 }}>
              <tbody>
                <tr>
                  <td style={{ fontWeight: 600, padding: '3px 0', verticalAlign: 'top' }}>Developer</td>
                  <td style={{ padding: '3px 0' }}>Apple Inc.</td>
                </tr>
                <tr>
                  <td style={{ fontWeight: 600, padding: '3px 0' }}>Initial release</td>
                  <td style={{ padding: '3px 0' }}>November 12, 2020</td>
                </tr>
                <tr>
                  <td style={{ fontWeight: 600, padding: '3px 0' }}>Version</td>
                  <td style={{ padding: '3px 0' }}>11.7.10 (20G1426)</td>
                </tr>
                <tr>
                  <td style={{ fontWeight: 600, padding: '3px 0' }}>Preceded by</td>
                  <td style={{ padding: '3px 0' }}>macOS Catalina</td>
                </tr>
                <tr>
                  <td style={{ fontWeight: 600, padding: '3px 0' }}>Succeeded by</td>
                  <td style={{ padding: '3px 0' }}>macOS Monterey</td>
                </tr>
              </tbody>
            </table>
          </div>

          <p style={{ fontSize: 13, lineHeight: 1.65, marginBottom: 10 }}>
            <b>macOS Big Sur</b> (version 11) is the seventeenth major release of <a href="#" style={{ color: '#0645ad' }}>macOS</a>,
            Apple&apos;s desktop operating system for Macintosh computers. It was announced at Apple&apos;s Worldwide Developers Conference
            (WWDC) on June 22, 2020, and was released to the public on November 12, 2020.
          </p>
          <p style={{ fontSize: 13, lineHeight: 1.65, marginBottom: 10 }}>
            Big Sur is named after the coastal region in Central California. It introduced a major visual redesign — the first since{' '}
            <a href="#" style={{ color: '#0645ad' }}>
              OS X Yosemite
            </a>{' '}
            — with a refreshed translucent menu bar, new app icons in the iOS-inspired squircle style, a floating Dock, and the Control
            Center ported from iOS. The system also added support for Apple silicon, Safari 14 with enhanced privacy reporting, Messages
            and Maps redesigns, and a new Notification Center.
          </p>
          <h2
            style={{
              fontFamily: 'serif',
              fontSize: 18,
              fontWeight: 400,
              borderBottom: '1px solid #a2a9b1',
              paddingBottom: 4,
              marginTop: 16,
              marginBottom: 8,
            }}
          >
            Design
          </h2>
          <p style={{ fontSize: 13, lineHeight: 1.65, marginBottom: 10 }}>
            The Big Sur interface emphasizes depth and translucency. Windows gain rounded corners and a lighter title bar; the Dock is
            detached from the screen edge and floats with a glass material. System sounds were also re-recorded, and the startup chime
            returned after being removed in 2016 models. The wallpaper in this simulator is the abstract Big Sur coastline illustration
            found in the default light and dark variants.
          </p>
          <h2
            style={{
              fontFamily: 'serif',
              fontSize: 18,
              fontWeight: 400,
              borderBottom: '1px solid #a2a9b1',
              paddingBottom: 4,
              marginTop: 16,
              marginBottom: 8,
            }}
          >
            Reception
          </h2>
          <p style={{ fontSize: 13, lineHeight: 1.65 }}>
            Critics praised Big Sur&apos;s visual refresh and stability on both Intel and Apple silicon Macs. Some users noted initial
            installation issues during the launch week due to server load. The release marked the beginning of the two-year transition
            from Intel processors to Apple silicon.
          </p>
          <div
            style={{
              marginTop: 18,
              border: '1px solid #a2a9b1',
              background: '#f8f9fa',
              padding: '8px 10px',
              fontSize: 11,
              color: '#54595d',
            }}
          >
            <b>Categories</b>: MacOS | 2020 software | Apple operating systems | Educational demo — content adapted for simulation.
          </div>
        </div>
      </div>
    </div>
  )
}

function NotFoundPage({ url }: { url: string }) {
  return (
    <div
      style={{
        minHeight: '100%',
        display: 'grid',
        placeItems: 'center',
        background: '#f5f5f7',
        color: '#1d1d1f',
        padding: 24,
        textAlign: 'center',
      }}
    >
      <div style={{ maxWidth: 460 }}>
        <div
          style={{
            width: 56,
            height: 56,
            borderRadius: 14,
            background: '#e8e8ed',
            display: 'grid',
            placeItems: 'center',
            margin: '0 auto',
            fontSize: 22,
            color: '#6e6e73',
          }}
        >
          ⚠
        </div>
        <h2 style={{ fontSize: 20, fontWeight: 600, letterSpacing: '-0.02em', marginTop: 16 }}>Safari Can&apos;t Find the Server</h2>
        <div style={{ fontSize: 12, color: '#6e6e73', marginTop: 8, lineHeight: 1.5 }}>
          Safari can&apos;t open the page &ldquo;<span style={{ color: '#1d1d1f', wordBreak: 'break-all' }}>{url}</span>&rdquo; because Safari
          can&apos;t find the server. External browsing is disabled in this educational simulation.
        </div>
        <div
          style={{
            marginTop: 14,
            fontSize: 12,
            color: '#515154',
            background: '#fff',
            border: '0.5px solid rgba(0,0,0,0.08)',
            borderRadius: 10,
            padding: '10px 12px',
            textAlign: 'left',
            lineHeight: 1.5,
          }}
        >
          <div style={{ fontWeight: 600, marginBottom: 4 }}>Try:</div>
          <ul style={{ margin: 0, paddingLeft: 16 }}>
            <li>Check the address for typing errors such as ww.example.com instead of www.example.com</li>
            <li>Try one of the available pages: bigsur://start, apple.com, or the Big Sur Wikipedia article</li>
          </ul>
        </div>
        <div style={{ fontSize: 11, color: '#86868b', marginTop: 10 }}>NSURLErrorDomain – simulated offline (internal pages only)</div>
      </div>
    </div>
  )
}

function SearchPage({ query, onNavigate }: { query: string; onNavigate: (url: string) => void }) {
  const q = query.trim()
  const results = [
    { title: 'Apple', url: 'https://apple.com', host: 'apple.com', snippet: 'macOS Big Sur brings a major redesign to macOS with a new look, Control Center, and Safari updates.' },
    { title: 'macOS Big Sur - Wikipedia', url: 'https://en.wikipedia.org/wiki/MacOS_Big_Sur', host: 'en.wikipedia.org', snippet: 'macOS Big Sur is the seventeenth major release of macOS, released in November 2020.' },
    { title: 'Start Page', url: 'bigsur://start', host: 'Start Page', snippet: 'Open Safari favorites and frequently visited sites.' },
  ]
  return (
    <div style={{ minHeight: '100%', background: '#fff', color: '#1d1d1f', padding: '0 0 32px' }}>
      <div style={{ position: 'sticky', top: 0, background: 'rgba(255,255,255,0.95)', borderBottom: '0.5px solid rgba(0,0,0,0.12)', padding: '14px 22px', zIndex: 1 }}>
        <div style={{ fontSize: 11, color: '#86868b', marginBottom: 4 }}>Simulated search results</div>
        <div style={{ fontSize: 18, fontWeight: 600 }}>Results for “{q}”</div>
      </div>
      <div style={{ maxWidth: 720, margin: '0 auto', padding: '18px 22px', display: 'flex', flexDirection: 'column', gap: 10 }}>
        {results.map((r) => (
          <button
            key={r.url}
            type="button"
            onClick={() => onNavigate(r.url)}
            style={{
              textAlign: 'left',
              border: '0.5px solid rgba(0,0,0,0.1)',
              borderRadius: 10,
              background: '#fff',
              padding: '12px 14px',
              cursor: 'pointer',
              font: 'inherit',
              color: 'inherit',
            }}
          >
            <div style={{ fontSize: 11, color: '#3c7a3c', marginBottom: 2 }}>{r.host}</div>
            <div style={{ fontSize: 15, color: '#1a4fd6', fontWeight: 500 }}>{r.title}</div>
            <div style={{ fontSize: 12, color: '#515154', marginTop: 3, lineHeight: 1.4 }}>{r.snippet}</div>
          </button>
        ))}
        <div style={{ fontSize: 11, color: '#86868b', marginTop: 6 }}>
          Press Escape in the address bar to return to the current page.
        </div>
      </div>
    </div>
  )
}

// --- Main Safari App ---

export default function SafariApp() {
  const [tabs, setTabs] = useState<Tab[]>([
    { id: '1', title: 'Start Page', url: 'bigsur://start', history: ['bigsur://start'], histIdx: 0 },
  ])
  const [activeTabId, setActiveTabId] = useState<string>('1')
  const activeTab = tabs.find((t) => t.id === activeTabId) ?? tabs[0]
  const [omnibox, setOmnibox] = useState<string>(activeTab.url)
  const [isLoading, setIsLoading] = useState<boolean>(false)
  const [progress, setProgress] = useState<number>(0)
  const [bookmarked, setBookmarked] = useState<Set<string>>(new Set())
  const nextIdRef = useRef(2)
  const loadTimerRef = useRef<number | null>(null)

  // Sync omnibox when active tab changes (but not while user is typing? we keep it simple: sync on tab switch)
  useEffect(() => {
    setOmnibox(activeTab.url)
  }, [activeTab.url, activeTab.id])

  const triggerLoading = useCallback(() => {
    // clear any pending timer
    if (loadTimerRef.current !== null) window.clearTimeout(loadTimerRef.current)
    setIsLoading(true)
    setProgress(0)
    // animate to 100 on next frame
    requestAnimationFrame(() => {
      requestAnimationFrame(() => setProgress(100))
    })
    loadTimerRef.current = window.setTimeout(() => {
      setIsLoading(false)
      loadTimerRef.current = null
    }, 1500)
  }, [])

  useEffect(() => {
    return () => {
      if (loadTimerRef.current !== null) window.clearTimeout(loadTimerRef.current)
    }
  }, [])

  const navigateTo = useCallback(
    (raw: string) => {
      const target = normalizeUrl(raw)
      if (!target) return
      setTabs((prev) =>
        prev.map((t) => {
          if (t.id !== activeTabId) return t
          // if same url, just trigger refresh
          if (t.url === target) return t
          const sliced = t.history.slice(0, t.histIdx + 1)
          sliced.push(target)
          return {
            ...t,
            url: target,
            title: titleForUrl(target),
            history: sliced,
            histIdx: sliced.length - 1,
          }
        }),
      )
      setOmnibox(target)
      triggerLoading()
    },
    [activeTabId, triggerLoading],
  )

  const goBack = useCallback(() => {
    const tab = tabs.find((t) => t.id === activeTabId)
    if (!tab || tab.histIdx <= 0) return
    const newIdx = tab.histIdx - 1
    const url = tab.history[newIdx] ?? tab.url
    setTabs((prev) =>
      prev.map((t) => (t.id === activeTabId ? { ...t, histIdx: newIdx, url, title: titleForUrl(url) } : t)),
    )
    triggerLoading()
  }, [tabs, activeTabId, triggerLoading])

  const goForward = useCallback(() => {
    const tab = tabs.find((t) => t.id === activeTabId)
    if (!tab || tab.histIdx >= tab.history.length - 1) return
    const newIdx = tab.histIdx + 1
    const url = tab.history[newIdx] ?? tab.url
    setTabs((prev) =>
      prev.map((t) => (t.id === activeTabId ? { ...t, histIdx: newIdx, url, title: titleForUrl(url) } : t)),
    )
    triggerLoading()
  }, [tabs, activeTabId, triggerLoading])

  const refresh = useCallback(() => {
    triggerLoading()
  }, [triggerLoading])

  const newTab = useCallback(() => {
    const id = String(nextIdRef.current++)
    const tab: Tab = { id, title: 'Start Page', url: 'bigsur://start', history: ['bigsur://start'], histIdx: 0 }
    setTabs((prev) => [...prev, tab])
    setActiveTabId(id)
    triggerLoading()
  }, [triggerLoading])

  const closeTab = useCallback(
    (id: string, e?: React.MouseEvent) => {
      if (e) e.stopPropagation()
      if (tabs.length === 1) {
        // keep one start tab if last closed
        setTabs([{ id: '1', title: 'Start Page', url: 'bigsur://start', history: ['bigsur://start'], histIdx: 0 }])
        setActiveTabId('1')
        return
      }
      const idx = tabs.findIndex((t) => t.id === id)
      if (idx === -1) return
      const next = tabs.filter((t) => t.id !== id)
      setTabs(next)
      if (id === activeTabId) {
        const fallback = next[Math.max(0, idx - 1)] ?? next[0]
        if (fallback) setActiveTabId(fallback.id)
      }
    },
    [tabs, activeTabId],
  )

  const canBack = (activeTab.histIdx ?? 0) > 0
  const canForward = (activeTab.histIdx ?? 0) < (activeTab.history.length - 1)

  const renderContent = () => {
    const url = activeTab.url
    if (url === 'bigsur://start') return <StartPage onNavigate={navigateTo} />
    if (url.startsWith('bigsur://search')) {
      let q = ''
      try {
        q = new URL(url).searchParams.get('q') ?? ''
      } catch {
        q = ''
      }
      return <SearchPage query={q} onNavigate={navigateTo} />
    }
    if (url === 'https://apple.com' || url === 'https://www.apple.com' || url === 'https://apple.com/') return <ApplePage onNavigate={navigateTo} />
    if (url === 'https://en.wikipedia.org/wiki/MacOS_Big_Sur') return <WikiPage />
    // also handle bare variants that normalize to apple.com etc
    if (url === 'https://youtube.com' || url === 'https://github.com' || url === 'https://twitter.com' || url === 'https://notion.so' || url === 'https://figma.com') {
      // for favorites that aren't explicitly listed as full pages, show Apple-style placeholder? But spec says any other -> 404
      // We'll keep favorites that map to real internal pages? Only apple.com and wiki are internal.
      // So for other favorites, treat as 404 to stay faithful to spec, but we could optionally navigate them to 404 page.
      // To make favorites useful, we redirect those to apple.com demo? We'll show 404 as spec says.
      return <NotFoundPage url={url} />
    }
    return <NotFoundPage url={url} />
  }

  return (
    <div
      style={{
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        background: 'var(--surface-card, #fff)',
        position: 'relative',
        overflow: 'hidden',
        fontFamily: '-apple-system, BlinkMacSystemFont, Inter, sans-serif',
      }}
    >
      {/* Tab bar */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 6,
          padding: '6px 8px 0',
          background: '#dee1e6',
          borderBottom: '0.5px solid rgba(0,0,0,0.08)',
          overflowX: 'auto',
          flexShrink: 0,
        }}
        className="thin-scroll"
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, flex: 1, minWidth: 0 }}>
          {tabs.map((tab) => {
            const isActive = tab.id === activeTabId
            return (
              <div
                key={tab.id}
                onClick={() => setActiveTabId(tab.id)}
                role="tab"
                aria-selected={isActive}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 6,
                  minWidth: 120,
                  maxWidth: 180,
                  height: 28,
                  padding: '0 8px',
                  borderRadius: 8,
                  background: isActive ? '#f5f5f7' : 'rgba(0,0,0,0.06)',
                  border: isActive ? '0.5px solid rgba(0,0,0,0.08)' : '0.5px solid transparent',
                  boxShadow: isActive ? '0 1px 4px rgba(0,0,0,0.08)' : 'none',
                  cursor: 'pointer',
                  flexShrink: 0,
                  position: 'relative',
                }}
                title={tab.url}
              >
                <span style={{ fontSize: 11, opacity: 0.75, flexShrink: 0 }}>
                  {tab.url === 'bigsur://start' ? '◍' : tab.url.includes('apple.com') ? '' : tab.url.includes('wikipedia') ? 'W' : '🌐'}
                </span>
                <span
                  style={{
                    fontSize: 12,
                    fontWeight: isActive ? 500 : 400,
                    color: isActive ? '#1d1d1f' : 'rgba(0,0,0,0.6)',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap',
                    flex: 1,
                    minWidth: 0,
                  }}
                >
                  {tab.title}
                </span>
                <button
                  onClick={(e) => closeTab(tab.id, e)}
                  aria-label={`Close ${tab.title}`}
                  style={{
                    width: 16,
                    height: 16,
                    borderRadius: 4,
                    border: 'none',
                    background: 'transparent',
                    display: 'grid',
                    placeItems: 'center',
                    cursor: 'pointer',
                    color: 'rgba(0,0,0,0.45)',
                    fontSize: 11,
                    flexShrink: 0,
                  }}
                >
                  ×
                </button>
              </div>
            )
          })}
        </div>
        <button
          onClick={newTab}
          aria-label="New Tab"
          title="New Tab"
          style={{
            width: 24,
            height: 24,
            borderRadius: 6,
            border: '0.5px solid rgba(0,0,0,0.08)',
            background: 'rgba(255,255,255,0.72)',
            display: 'grid',
            placeItems: 'center',
            cursor: 'pointer',
            fontSize: 14,
            lineHeight: 1,
            flexShrink: 0,
          }}
        >
          +
        </button>
      </div>

      {/* Toolbar */}
      <div className="safari-bar" style={{ position: 'relative', flexShrink: 0 }}>
        <button
          aria-label="Back"
          onClick={goBack}
          disabled={!canBack}
          style={{
            width: 26,
            height: 26,
            borderRadius: 6,
            border: '0.5px solid transparent',
            background: canBack ? 'rgba(0,0,0,0.06)' : 'transparent',
            color: canBack ? 'rgba(0,0,0,0.82)' : 'rgba(0,0,0,0.26)',
            cursor: canBack ? 'pointer' : 'default',
            display: 'grid',
            placeItems: 'center',
            fontSize: 16,
            fontWeight: 600,
          }}
        >
          ‹
        </button>
        <button
          aria-label="Forward"
          onClick={goForward}
          disabled={!canForward}
          style={{
            width: 26,
            height: 26,
            borderRadius: 6,
            border: '0.5px solid transparent',
            background: canForward ? 'rgba(0,0,0,0.06)' : 'transparent',
            color: canForward ? 'rgba(0,0,0,0.82)' : 'rgba(0,0,0,0.26)',
            cursor: canForward ? 'pointer' : 'default',
            display: 'grid',
            placeItems: 'center',
            fontSize: 16,
            fontWeight: 600,
          }}
        >
          ›
        </button>
        <button
          aria-label="Refresh"
          onClick={refresh}
          style={{
            width: 26,
            height: 26,
            borderRadius: 6,
            border: '0.5px solid transparent',
            background: 'rgba(0,0,0,0.06)',
            color: 'rgba(0,0,0,0.82)',
            cursor: 'pointer',
            display: 'grid',
            placeItems: 'center',
            fontSize: 13,
          }}
          title="Reload"
        >
          ↻
        </button>

        <div className="safari-omnibox" style={{ flex: 1, minWidth: 0 }}>
          <span
            aria-hidden
            style={{
              fontSize: 11,
              color: activeTab.url.startsWith('https://') ? '#1a9e32' : 'rgba(0,0,0,0.42)',
              flexShrink: 0,
            }}
            title={activeTab.url.startsWith('https://') ? 'Secure' : 'Not secure'}
          >
            {activeTab.url.startsWith('https://') ? '🔒' : '◯'}
          </span>
          <input
            value={omnibox}
            onChange={(e) => setOmnibox(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault()
                navigateTo(omnibox)
              } else if (e.key === 'Escape') {
                e.preventDefault()
                setOmnibox(activeTab.url)
                e.currentTarget.blur()
              }
            }}
            onBlur={() => setOmnibox(activeTab.url)}
            onFocus={(e) => e.currentTarget.select()}
            placeholder="Search or enter website name"
            aria-label="Address and Search"
            style={{
              flex: 1,
              minWidth: 0,
              border: 'none',
              outline: 'none',
              background: 'transparent',
              fontSize: 12,
              color: 'var(--text-primary, #1d1d1f)',
              fontFamily: 'inherit',
            }}
            spellCheck={false}
            autoComplete="off"
          />
          <button
            aria-label={bookmarked.has(activeTab.url) ? 'Remove Bookmark' : 'Add Bookmark'}
            title={bookmarked.has(activeTab.url) ? 'Remove Bookmark' : 'Add Bookmark'}
            aria-pressed={bookmarked.has(activeTab.url)}
            onClick={() => {
              setBookmarked((prev) => {
                const next = new Set(prev)
                if (next.has(activeTab.url)) next.delete(activeTab.url)
                else next.add(activeTab.url)
                return next
              })
            }}
            style={{
              border: 'none',
              background: 'transparent',
              cursor: 'pointer',
              color: bookmarked.has(activeTab.url) ? 'var(--accent, #007aff)' : 'rgba(0,0,0,0.35)',
              fontSize: 13,
              padding: 2,
              lineHeight: 1,
              flexShrink: 0,
            }}
          >
            {bookmarked.has(activeTab.url) ? '★' : '☆'}
          </button>
        </div>

        <button
          onClick={newTab}
          aria-label="New Tab"
          title="New Tab"
          style={{
            width: 26,
            height: 26,
            borderRadius: 6,
            border: '0.5px solid var(--border-subtle, rgba(0,0,0,0.08))',
            background: 'var(--surface-card, #fff)',
            display: 'grid',
            placeItems: 'center',
            cursor: 'pointer',
            fontSize: 14,
            color: 'rgba(0,0,0,0.72)',
            flexShrink: 0,
          }}
        >
          +
        </button>
      </div>

      {/* Loading bar */}
      <div
        aria-hidden
        style={{
          height: 2,
          background: 'transparent',
          position: 'relative',
          overflow: 'hidden',
          flexShrink: 0,
        }}
      >
        {isLoading && (
          <div
            style={{
              position: 'absolute',
              left: 0,
              top: 0,
              bottom: 0,
              width: `${progress}%`,
              background: 'var(--accent, #007aff)',
              transition: progress === 0 ? 'none' : 'width 1.45s linear',
              borderRadius: '0 999px 999px 0',
            }}
          />
        )}
      </div>

      {/* Content */}
      <div
        style={{
          flex: 1,
          overflow: 'auto',
          background: '#fff',
          position: 'relative',
          minHeight: 0,
        }}
        className="thin-scroll"
      >
        {renderContent()}
      </div>

      {/* footer status subtle */}
      <div
        style={{
          height: 20,
          borderTop: '0.5px solid var(--border-subtle, rgba(0,0,0,0.06))',
          background: 'var(--surface-titlebar, #f2f2f4)',
          display: 'flex',
          alignItems: 'center',
          padding: '0 10px',
          fontSize: 11,
          color: 'rgba(0,0,0,0.45)',
          flexShrink: 0,
          gap: 8,
        }}
      >
        <span style={{ opacity: 0.9 }}>{activeTab.history.length} history items</span>
        <span style={{ marginLeft: 'auto', maxWidth: 260, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
          {activeTab.url}
        </span>
      </div>
    </div>
  )
}
