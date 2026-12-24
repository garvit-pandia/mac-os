export type Phase = 'boot' | 'lock' | 'desktop'
export type Appearance = 'light' | 'dark'
export type WallpaperId = 'bigsur-day' | 'bigsur-night' | 'bigsur-color-day' | 'bigsur-color-night'

export type AppId =
  | 'finder'
  | 'safari'
  | 'photos'
  | 'calendar'
  | 'notes'
  | 'music'
  | 'settings'
  | 'terminal'
  | 'calculator'
  | 'textedit'
  | 'about'

export interface Rect {
  x: number
  y: number
  w: number
  h: number
}

export interface WindowState {
  id: string
  appId: AppId
  title: string
  x: number
  y: number
  w: number
  h: number
  minW: number
  minH: number
  minimized: boolean
  maximized: boolean
  prev?: Rect
  initialFile?: { path: string; content?: string }
}

export interface SystemState {
  appearance: Appearance
  wallpaper: WallpaperId
  accent: string
  dockSize: number
  dockMagnify: boolean
  brightness: number
  volume: number
  keyboardBrightness: number
  wifi: boolean
  bluetooth: boolean
  dnd: boolean
  screenMirroring: boolean
}

export type FSKind = 'folder' | 'file'
export interface FSNode {
  id: string
  name: string
  kind: FSKind
  children?: FSNode[]
  content?: string
  appHint?: AppId
  icon?: string
}

export interface AppDef {
  id: AppId
  name: string
  icon: string
  defaultRect: Rect
  minSize: { w: number; h: number }
}

export type SpotlightHit = {
  id: string
  label: string
  sublabel?: string
  kind: 'app' | 'file' | 'note' | 'calc'
  score: number
  appId?: AppId
}

export const WALLPAPER_SRC: Record<WallpaperId, string> = {
  'bigsur-day': '/wallpapers/bigsur-day.jpg',
  'bigsur-night': '/wallpapers/bigsur-night.jpg',
  'bigsur-color-day': '/wallpapers/bigsur-color-day.jpg',
  'bigsur-color-night': '/wallpapers/bigsur-color-night.jpg',
}
