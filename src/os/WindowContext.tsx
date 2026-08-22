import { createContext, useContext, useMemo, useReducer, type ReactNode } from 'react'
import type { AppId, Rect } from './types'
import { getWorkspaceRect, initialState, windowReducer, type WindowManagerState } from './windowReducer'

type Ctx = WindowManagerState & {
  dispatch: React.Dispatch<import('./windowReducer').WindowAction>
  openApp: (appId: AppId, title?: string, rect?: Rect) => string
  closeWindow: (id: string) => void
  focusWindow: (id: string) => void
  zIndexOf: (id: string) => number
}

const WindowContext = createContext<Ctx | null>(null)

export function WindowProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(windowReducer, initialState)

  const api = useMemo<Ctx>(() => {
    const zIndexOf = (id: string) => {
      const idx = state.order.indexOf(id)
      return idx === -1 ? 1 : 10 + idx
    }
    const openApp = (appId: AppId, title?: string, rect?: Rect) => {
      const id = `win-${state.nextId}`
      const resolvedTitle = title ?? appId[0].toUpperCase() + appId.slice(1)
      dispatch({ type: 'OPEN', appId, title: resolvedTitle, rect })
      return id
    }
    const closeWindow = (id: string) => dispatch({ type: 'CLOSE', id })
    const focusWindow = (id: string) => dispatch({ type: 'FOCUS', id })
    return { ...state, dispatch, openApp, closeWindow, focusWindow, zIndexOf }
  }, [state])

  // expose workspace helper for consumers
  ;(api as unknown as Record<string, unknown>).getWorkspaceRect = getWorkspaceRect

  return <WindowContext.Provider value={api}>{children}</WindowContext.Provider>
}

export function useWindows() {
  const c = useContext(WindowContext)
  if (!c) throw new Error('useWindows outside provider')
  return c
}
