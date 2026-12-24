import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import type { Appearance, SystemState, WallpaperId } from './types'

const DEFAULT: SystemState = {
  appearance: 'light',
  wallpaper: 'bigsur-day',
  accent: '#007aff',
  dockSize: 52,
  dockMagnify: true,
  brightness: 100,
  volume: 70,
  keyboardBrightness: 50,
  wifi: true,
  bluetooth: true,
  dnd: false,
  screenMirroring: false,
}

type Ctx = SystemState & {
  setAppearance: (v: Appearance) => void
  setWallpaper: (v: WallpaperId) => void
  setAccent: (v: string) => void
  setDockSize: (v: number) => void
  setDockMagnify: (v: boolean) => void
  setBrightness: (v: number) => void
  setVolume: (v: number) => void
  setKeyboardBrightness: (v: number) => void
  setWifi: (v: boolean) => void
  setBluetooth: (v: boolean) => void
  setDnd: (v: boolean) => void
  setScreenMirroring: (v: boolean) => void
}

const SystemContext = createContext<Ctx | null>(null)
const LS_KEY = 'macos:system'

function load(): SystemState {
  try {
    const raw = localStorage.getItem(LS_KEY)
    if (raw) return { ...DEFAULT, ...(JSON.parse(raw) as Partial<SystemState>) }
  } catch {}
  // auto dark if prefers
  if (typeof window !== 'undefined' && window.matchMedia?.('(prefers-color-scheme: dark)').matches) {
    return { ...DEFAULT, appearance: 'dark' }
  }
  return DEFAULT
}

export function SystemProvider({ children }: { children: ReactNode }) {
  const [s, setS] = useState<SystemState>(() => load())

  useEffect(() => {
    try {
      localStorage.setItem(LS_KEY, JSON.stringify(s))
    } catch {}
    document.documentElement.setAttribute('data-theme', s.appearance)
    document.documentElement.style.setProperty('--dock-icon-size', `${s.dockSize}px`)
    document.documentElement.style.setProperty('--accent', s.accent)
    // brightness overlay handled by consumer via s.brightness
  }, [s])

  const ctx = useMemo<Ctx>(
    () => ({
      ...s,
      setAppearance: (appearance) => setS((p) => ({ ...p, appearance })),
      setWallpaper: (wallpaper) => setS((p) => ({ ...p, wallpaper })),
      setAccent: (accent) => setS((p) => ({ ...p, accent })),
      setDockSize: (dockSize) => setS((p) => ({ ...p, dockSize })),
      setDockMagnify: (dockMagnify) => setS((p) => ({ ...p, dockMagnify })),
      setBrightness: (brightness) => setS((p) => ({ ...p, brightness })),
      setVolume: (volume) => setS((p) => ({ ...p, volume })),
      setKeyboardBrightness: (keyboardBrightness) => setS((p) => ({ ...p, keyboardBrightness })),
      setWifi: (wifi) => setS((p) => ({ ...p, wifi })),
      setBluetooth: (bluetooth) => setS((p) => ({ ...p, bluetooth })),
      setDnd: (dnd) => setS((p) => ({ ...p, dnd })),
      setScreenMirroring: (screenMirroring) => setS((p) => ({ ...p, screenMirroring })),
    }),
    [s],
  )

  return <SystemContext.Provider value={ctx}>{children}</SystemContext.Provider>
}

export function useSystem() {
  const c = useContext(SystemContext)
  if (!c) throw new Error('useSystem outside provider')
  return c
}
