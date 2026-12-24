import type { AppId, AppDef, Rect } from './types'

const BASE_RECT: Rect = { x: 120, y: 120, w: 700, h: 450 }
const CASCADE = 24

const APP_NAMES: Record<AppId, string> = {
  finder: 'Finder',
  safari: 'Safari',
  photos: 'Photos',
  calendar: 'Calendar',
  notes: 'Notes',
  music: 'Music',
  settings: 'System Preferences',
  terminal: 'Terminal',
  calculator: 'Calculator',
  textedit: 'TextEdit',
  about: 'About This Mac',
}

const APP_ICONS: Record<AppId, string> = {
  finder: '/icons/finder.svg',
  safari: '/icons/safari.svg',
  photos: '/icons/photos.svg',
  calendar: '/icons/calendar.svg',
  notes: '/icons/notes.svg',
  music: '/icons/music.svg',
  settings: '/icons/settings.svg',
  terminal: '/icons/terminal.svg',
  calculator: '/icons/calculator.svg',
  textedit: '/icons/textedit.svg',
  about: '/icons/about.svg',
}

const MIN_SIZES: Record<AppId, { w: number; h: number }> = {
  finder: { w: 560, h: 360 },
  safari: { w: 820, h: 520 },
  terminal: { w: 560, h: 340 },
  calculator: { w: 260, h: 320 },
  photos: { w: 500, h: 380 },
  calendar: { w: 500, h: 380 },
  notes: { w: 500, h: 380 },
  music: { w: 500, h: 380 },
  settings: { w: 500, h: 380 },
  textedit: { w: 500, h: 380 },
  about: { w: 500, h: 380 },
}

// Ordered ids determine cascade offset index
const ORDERED_IDS: AppId[] = [
  'finder',
  'safari',
  'photos',
  'calendar',
  'notes',
  'music',
  'settings',
  'terminal',
  'calculator',
  'textedit',
  'about',
]

const APP_DEFAULT_SIZES: Partial<Record<AppId, { w: number; h: number }>> = {
  calculator: { w: 300, h: 430 },
  settings: { w: 720, h: 520 },
  about: { w: 380, h: 260 },
  terminal: { w: 640, h: 400 },
  safari: { w: 880, h: 560 },
}

function rectForIndex(index: number, id: AppId): Rect {
  const size = APP_DEFAULT_SIZES[id]
  return {
    x: BASE_RECT.x + CASCADE * index,
    y: BASE_RECT.y + CASCADE * index,
    w: size?.w ?? BASE_RECT.w,
    h: size?.h ?? BASE_RECT.h,
  }
}

export const APP_REGISTRY: Record<AppId, AppDef> = ORDERED_IDS.reduce(
  (acc, id, index) => {
    acc[id] = {
      id,
      name: APP_NAMES[id],
      icon: APP_ICONS[id],
      defaultRect: rectForIndex(index, id),
      minSize: MIN_SIZES[id],
    }
    return acc
  },
  {} as Record<AppId, AppDef>,
)

// Dock order: visible dock apps in left-to-right order.
// Finder Safari Photos Calendar Notes Music | Settings Terminal Calculator TextEdit
// Trash is rendered as a separate slot after DOCK_ORDER, not an AppId.
// About This Mac is intentionally excluded from the Dock.
export const DOCK_ORDER: AppId[] = [
  'finder',
  'safari',
  'photos',
  'calendar',
  'notes',
  'music',
  'settings',
  'terminal',
  'calculator',
  'textedit',
]

export function appTitle(id: AppId): string {
  return APP_REGISTRY[id]?.name ?? APP_NAMES[id] ?? id
}

export function appIcon(id: AppId): string {
  return APP_REGISTRY[id]?.icon ?? APP_ICONS[id] ?? `/icons/${id}.svg`
}
