import { useState } from 'react'
import BootScreen from './shell/BootScreen'
import LockScreen from './shell/LockScreen'
import { SystemProvider, useSystem } from './os/SystemContext'
import { WindowProvider } from './os/WindowContext'
import { WALLPAPER_SRC } from './os/types'
import type { Phase } from './os/types'

// Desktop shell will be progressively enhanced by parallel agents
// Keep minimal here so Boot/Lock phases work without MenuBar/Dock yet
function DesktopShell({
  onLock,
  onRestart,
}: {
  onLock: () => void
  onRestart: () => void
}) {
  const { wallpaper, brightness } = useSystem()
  // Placeholder desktop — MenuBar/Dock/WindowFrame are added by Task 5-7 agents
  // Import lazily to avoid crash if not yet built: try dynamic
  return (
    <div className="desktop-root">
      <div className="desktop-wallpaper" style={{ backgroundImage: `url(${WALLPAPER_SRC[wallpaper]})` }} />
      {/* Brightness overlay */}
      <div
        aria-hidden
        style={{
          position: 'fixed',
          inset: 0,
          background: '#000',
          opacity: (100 - brightness) / 220,
          pointerEvents: 'none',
          zIndex: 5,
        }}
      />
      <div className="desktop-stage" style={{ display: 'grid', placeItems: 'center', color: '#fff', textShadow: '0 1px 12px rgba(0,0,0,0.8)' }}>
        <div style={{ textAlign: 'center', opacity: 0.9 }}>
          <div style={{ fontSize: 22, fontWeight: 600 }}>macOS Big Sur</div>
          <div style={{ fontSize: 13, opacity: 0.85, marginTop: 8 }}>Desktop shell loading — MenuBar & Dock arriving…</div>
          <div style={{ marginTop: 16, display: 'flex', gap: 8, justifyContent: 'center' }}>
            <button
              onClick={onLock}
              style={{ padding: '6px 12px', borderRadius: 6, border: 'none', cursor: 'pointer', background: 'rgba(255,255,255,0.9)' }}
            >
              Lock Screen
            </button>
            <button
              onClick={onRestart}
              style={{ padding: '6px 12px', borderRadius: 6, border: 'none', cursor: 'pointer', background: 'rgba(255,255,255,0.9)' }}
            >
              Restart
            </button>
          </div>
        </div>
      </div>
      {/* Future: MenuBar, Dock, Windows, DesktopIcons, Overlays */}
    </div>
  )
}

function Phases() {
  const [phase, setPhase] = useState<Phase>('boot')
  const { wallpaper } = useSystem()

  if (phase === 'boot') return <BootScreen onDone={() => setPhase('lock')} />
  if (phase === 'lock') return <LockScreen wallpaper={wallpaper} onUnlock={() => setPhase('desktop')} />
  return (
    <WindowProvider>
      <DesktopShell onLock={() => setPhase('lock')} onRestart={() => setPhase('boot')} />
    </WindowProvider>
  )
}

export default function App() {
  return (
    <SystemProvider>
      <Phases />
    </SystemProvider>
  )
}
