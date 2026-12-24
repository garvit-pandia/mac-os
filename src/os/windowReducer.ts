import type { AppId, Rect, WindowState } from './types'

export interface WindowManagerState {
  windows: WindowState[]
  order: string[]
  activeId: string | null
  nextId: number
}

export type WindowAction =
  | { type: 'OPEN'; appId: AppId; title: string; rect?: Rect; minW?: number; minH?: number; file?: { path: string; content?: string } }
  | { type: 'CLOSE'; id: string }
  | { type: 'FOCUS'; id: string }
  | { type: 'MINIMIZE'; id: string }
  | { type: 'RESTORE'; id: string }
  | { type: 'TOGGLE_MAXIMIZE'; id: string; workspace: Rect }
  | { type: 'MOVE'; id: string; x: number; y: number }
  | { type: 'RESIZE'; id: string; w: number; h: number; x?: number; y?: number }
  | { type: 'SET_TITLE'; id: string; title: string }

export const initialState: WindowManagerState = {
  windows: [],
  order: [],
  activeId: null,
  nextId: 1,
}

export function getWorkspaceRect(): Rect {
  // Window coordinates are relative to .desktop-stage, which already starts
  // below the menubar, so y starts at 0.
  const fallback: Rect = { x: 0, y: 0, w: 1920, h: 1080 - 24 - 90 }
  if (typeof window !== 'undefined' && typeof window.innerWidth === 'number' && typeof window.innerHeight === 'number') {
    return {
      x: 0,
      y: 0,
      w: window.innerWidth,
      h: Math.max(0, window.innerHeight - 24 - 90),
    }
  }
  return fallback
}

function cascadeRect(count: number): Rect {
  const base: Rect = { x: 120, y: 120, w: 700, h: 450 }
  const offset = 28 * count
  return {
    x: base.x + offset,
    y: base.y + offset,
    w: base.w,
    h: base.h,
  }
}

export function windowReducer(state: WindowManagerState, action: WindowAction): WindowManagerState {
  switch (action.type) {
    case 'OPEN': {
      const id = `win-${state.nextId}`
      const raw = action.rect ?? cascadeRect(state.windows.length)
      const workspace = getWorkspaceRect()
      const w = Math.min(raw.w, workspace.w)
      const h = Math.min(raw.h, workspace.h)
      const x = Math.max(0, Math.min(raw.x, Math.max(0, workspace.w - w)))
      const y = Math.max(0, Math.min(raw.y, Math.max(0, workspace.h - h)))
      const rect = { x, y, w, h }
      const minW = action.minW ?? 300
      const minH = action.minH ?? 200
      const win: WindowState = {
        id,
        appId: action.appId,
        title: action.title,
        x: rect.x,
        y: rect.y,
        w: rect.w,
        h: rect.h,
        minW,
        minH,
        minimized: false,
        maximized: false,
        prev: undefined,
        initialFile: action.file,
      }
      return {
        windows: [...state.windows, win],
        order: [...state.order, id],
        activeId: id,
        nextId: state.nextId + 1,
      }
    }
    case 'CLOSE': {
      const idx = state.windows.findIndex((w) => w.id === action.id)
      if (idx === -1) return state
      const windows = state.windows.filter((w) => w.id !== action.id)
      const order = state.order.filter((oid) => oid !== action.id)
      const activeId = order.length > 0 ? order[order.length - 1] : null
      return { ...state, windows, order, activeId }
    }
    case 'FOCUS': {
      if (!state.order.includes(action.id)) return state
      const winExists = state.windows.some((w) => w.id === action.id)
      if (!winExists) return state
      const order = [...state.order.filter((oid) => oid !== action.id), action.id]
      return { ...state, order, activeId: action.id }
    }
    case 'MINIMIZE': {
      const idx = state.windows.findIndex((w) => w.id === action.id)
      if (idx === -1) return state
      const windows = state.windows.map((w) => (w.id === action.id ? { ...w, minimized: true } : w))
      let activeId = state.activeId
      if (activeId === action.id) {
        const nextId = [...state.order]
          .reverse()
          .find((id) => id !== action.id && windows.some((w) => w.id === id && !w.minimized))
        activeId = nextId ?? null
      }
      return { ...state, windows, activeId }
    }
    case 'RESTORE': {
      const idx = state.windows.findIndex((w) => w.id === action.id)
      if (idx === -1) return state
      const windows = state.windows.map((w) => (w.id === action.id ? { ...w, minimized: false } : w))
      return { ...state, windows }
    }
    case 'TOGGLE_MAXIMIZE': {
      const win = state.windows.find((w) => w.id === action.id)
      if (!win) return state
      const ws = action.workspace
      let nextWin: WindowState
      if (!win.maximized) {
        const prev: Rect = { x: win.x, y: win.y, w: win.w, h: win.h }
        nextWin = {
          ...win,
          prev,
          x: ws.x,
          y: ws.y,
          w: ws.w,
          h: ws.h,
          maximized: true,
        }
      } else {
        const prev = win.prev
        if (!prev) {
          // if no prev stored, just toggle off
          nextWin = { ...win, maximized: false, prev: undefined }
        } else {
          nextWin = {
            ...win,
            x: prev.x,
            y: prev.y,
            w: prev.w,
            h: prev.h,
            maximized: false,
            prev: undefined,
          }
        }
      }
      const windows = state.windows.map((w) => (w.id === action.id ? nextWin : w))
      return { ...state, windows }
    }
    case 'MOVE': {
      const win = state.windows.find((w) => w.id === action.id)
      if (!win) return state
      const workspace = getWorkspaceRect()
      const maxX = Math.max(0, workspace.w - 120)
      const maxY = Math.max(0, workspace.h - 80)
      const clampedX = Math.max(0, Math.min(action.x, maxX))
      const clampedY = Math.max(0, Math.min(action.y, maxY))
      const windows = state.windows.map((w) => (w.id === action.id ? { ...w, x: clampedX, y: clampedY } : w))
      return { ...state, windows }
    }
    case 'RESIZE': {
      const win = state.windows.find((w) => w.id === action.id)
      if (!win) return state
      const clampedW = Math.max(win.minW, action.w)
      const clampedH = Math.max(win.minH, action.h)
      const clampedX = action.x !== undefined ? Math.max(0, action.x) : win.x
      const clampedY = action.y !== undefined ? Math.max(0, action.y) : win.y
      const windows = state.windows.map((w) =>
        w.id === action.id ? { ...w, w: clampedW, h: clampedH, x: clampedX, y: clampedY } : w,
      )
      return { ...state, windows }
    }
    case 'SET_TITLE': {
      const win = state.windows.find((w) => w.id === action.id)
      if (!win) return state
      const windows = state.windows.map((w) => (w.id === action.id ? { ...w, title: action.title } : w))
      return { ...state, windows }
    }
    default:
      return state
  }
}
