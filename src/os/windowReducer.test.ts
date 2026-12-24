import { describe, it, expect } from 'vitest'
import { windowReducer, initialState, getWorkspaceRect, type WindowManagerState } from './windowReducer'
import type { Rect } from './types'

function openWindow(state: WindowManagerState, overrides: Partial<{ appId: any; title: string; rect: Rect; minW: number; minH: number }> = {}) {
  return windowReducer(state, {
    type: 'OPEN',
    appId: overrides.appId ?? 'finder',
    title: overrides.title ?? 'Finder',
    rect: overrides.rect,
    minW: overrides.minW,
    minH: overrides.minH,
  })
}

describe('windowReducer', () => {
  it('OPEN assigns id win-nextId, uses cascade rect when not provided, sets activeId and pushes to order end', () => {
    const s1 = windowReducer(initialState, { type: 'OPEN', appId: 'finder', title: 'Finder' })
    expect(s1.windows).toHaveLength(1)
    expect(s1.windows[0].id).toBe('win-1')
    expect(s1.windows[0].x).toBe(120)
    expect(s1.windows[0].y).toBe(120)
    expect(s1.windows[0].w).toBe(700)
    expect(s1.windows[0].h).toBe(450)
    expect(s1.order).toEqual(['win-1'])
    expect(s1.activeId).toBe('win-1')
    expect(s1.nextId).toBe(2)

    const s2 = windowReducer(s1, { type: 'OPEN', appId: 'terminal', title: 'Terminal' })
    expect(s2.windows[1].id).toBe('win-2')
    expect(s2.order).toEqual(['win-1', 'win-2'])
    expect(s2.activeId).toBe('win-2')
  })

  it('OPEN cascades offset 28 per count', () => {
    let s = initialState
    s = openWindow(s, { title: 'W1' })
    expect(s.windows[0].x).toBe(120)
    expect(s.windows[0].y).toBe(120)
    s = openWindow(s, { title: 'W2' })
    expect(s.windows[1].x).toBe(148)
    expect(s.windows[1].y).toBe(148)
    s = openWindow(s, { title: 'W3' })
    expect(s.windows[2].x).toBe(176)
    expect(s.windows[2].y).toBe(176)
  })

  it('OPEN uses provided rect when given', () => {
    const rect: Rect = { x: 50, y: 50, w: 800, h: 600 }
    const s = windowReducer(initialState, { type: 'OPEN', appId: 'safari', title: 'Safari', rect })
    expect(s.windows[0].x).toBe(50)
    expect(s.windows[0].y).toBe(50)
    expect(s.windows[0].w).toBe(800)
    expect(s.windows[0].h).toBe(600)
  })

  it('OPEN respects minW/minH custom values', () => {
    const s = windowReducer(initialState, { type: 'OPEN', appId: 'calculator', title: 'Calc', minW: 250, minH: 300 })
    expect(s.windows[0].minW).toBe(250)
    expect(s.windows[0].minH).toBe(300)
    const sDefault = windowReducer(initialState, { type: 'OPEN', appId: 'finder', title: 'Finder' })
    expect(sDefault.windows[0].minW).toBe(300)
    expect(sDefault.windows[0].minH).toBe(200)
  })

  it('CLOSE removes window and refocuses last order or null', () => {
    let s = initialState
    s = openWindow(s, { title: 'A' }) // win-1
    s = openWindow(s, { title: 'B' }) // win-2 active
    s = openWindow(s, { title: 'C' }) // win-3 active
    expect(s.order).toEqual(['win-1', 'win-2', 'win-3'])
    expect(s.activeId).toBe('win-3')

    const sClosed = windowReducer(s, { type: 'CLOSE', id: 'win-3' })
    expect(sClosed.windows).toHaveLength(2)
    expect(sClosed.windows.map((w) => w.id)).toEqual(['win-1', 'win-2'])
    expect(sClosed.order).toEqual(['win-1', 'win-2'])
    expect(sClosed.activeId).toBe('win-2')

    const sClosed2 = windowReducer(sClosed, { type: 'CLOSE', id: 'win-2' })
    expect(sClosed2.activeId).toBe('win-1')
    const sClosedLast = windowReducer(sClosed2, { type: 'CLOSE', id: 'win-1' })
    expect(sClosedLast.windows).toHaveLength(0)
    expect(sClosedLast.order).toEqual([])
    expect(sClosedLast.activeId).toBeNull()
  })

  it('CLOSE with unknown id returns same state', () => {
    const s = openWindow(initialState, { title: 'A' })
    const s2 = windowReducer(s, { type: 'CLOSE', id: 'win-999' })
    expect(s2).toBe(s)
  })

  it('FOCUS moves id to end and sets activeId', () => {
    let s = initialState
    s = openWindow(s, { title: 'A' })
    s = openWindow(s, { title: 'B' })
    s = openWindow(s, { title: 'C' })
    // order win-1, win-2, win-3 active win-3
    const sFocused = windowReducer(s, { type: 'FOCUS', id: 'win-1' })
    expect(sFocused.order).toEqual(['win-2', 'win-3', 'win-1'])
    expect(sFocused.activeId).toBe('win-1')

    const sFocused2 = windowReducer(sFocused, { type: 'FOCUS', id: 'win-2' })
    expect(sFocused2.order).toEqual(['win-3', 'win-1', 'win-2'])
    expect(sFocused2.activeId).toBe('win-2')
  })

  it('FOCUS with unknown id returns same state', () => {
    const s = openWindow(initialState, { title: 'A' })
    const s2 = windowReducer(s, { type: 'FOCUS', id: 'unknown' })
    expect(s2).toBe(s)
  })

  it('MINIMIZE sets minimized true, retains order and refocuses remaining window', () => {
    let s = initialState
    s = openWindow(s, { title: 'A' })
    s = openWindow(s, { title: 'B' })
    const winId = s.windows[0].id
    const sMin = windowReducer(s, { type: 'MINIMIZE', id: winId })
    const win = sMin.windows.find((w) => w.id === winId)
    expect(win?.minimized).toBe(true)
    expect(sMin.order).toEqual(s.order) // retains order
    expect(sMin.windows).toHaveLength(2) // keeps registry
    expect(sMin.activeId).not.toBe(winId)
  })

  it('RESTORE clears minimized', () => {
    let s = initialState
    s = openWindow(s, { title: 'A' })
    const id = s.windows[0].id
    s = windowReducer(s, { type: 'MINIMIZE', id })
    expect(s.windows[0].minimized).toBe(true)
    const sRestored = windowReducer(s, { type: 'RESTORE', id })
    expect(sRestored.windows[0].minimized).toBe(false)
  })

  it('TOGGLE_MAXIMIZE stores prev when maximizing to workspace rect, restores prev when toggling back', () => {
    let s = initialState
    s = openWindow(s, { title: 'A', rect: { x: 100, y: 100, w: 500, h: 400 } })
    const id = s.windows[0].id
    const workspace: Rect = { x: 0, y: 24, w: 1920, h: 966 }

    const sMax = windowReducer(s, { type: 'TOGGLE_MAXIMIZE', id, workspace })
    const winMax = sMax.windows.find((w) => w.id === id)!
    expect(winMax.maximized).toBe(true)
    expect(winMax.prev).toEqual({ x: 100, y: 100, w: 500, h: 400 })
    expect(winMax.x).toBe(workspace.x)
    expect(winMax.y).toBe(workspace.y)
    expect(winMax.w).toBe(workspace.w)
    expect(winMax.h).toBe(workspace.h)

    const sRestored = windowReducer(sMax, { type: 'TOGGLE_MAXIMIZE', id, workspace })
    const winRestored = sRestored.windows.find((w) => w.id === id)!
    expect(winRestored.maximized).toBe(false)
    expect(winRestored.prev).toBeUndefined()
    expect(winRestored.x).toBe(100)
    expect(winRestored.y).toBe(100)
    expect(winRestored.w).toBe(500)
    expect(winRestored.h).toBe(400)
  })

  it('MOVE clamps to min bounds x>=0 y>=0', () => {
    let s = initialState
    s = openWindow(s, { title: 'A', rect: { x: 100, y: 100, w: 500, h: 400 } })
    const id = s.windows[0].id
    const sMoved = windowReducer(s, { type: 'MOVE', id, x: -50, y: -10 })
    expect(sMoved.windows[0].x).toBe(0)
    expect(sMoved.windows[0].y).toBe(0)

    const sMoved2 = windowReducer(s, { type: 'MOVE', id, x: 200, y: 300 })
    expect(sMoved2.windows[0].x).toBe(200)
    expect(sMoved2.windows[0].y).toBe(300)
  })

  it('RESIZE clamps to minW/minH and workspace bounds for optional x/y', () => {
    let s = initialState
    s = openWindow(s, { title: 'A', rect: { x: 100, y: 100, w: 500, h: 400 }, minW: 320, minH: 240 })
    const id = s.windows[0].id

    // w/h below min should clamp
    const sResized = windowReducer(s, { type: 'RESIZE', id, w: 100, h: 100 })
    expect(sResized.windows[0].w).toBe(320)
    expect(sResized.windows[0].h).toBe(240)

    // x/y clamping
    const sResized2 = windowReducer(s, { type: 'RESIZE', id, w: 600, h: 500, x: -20, y: -5 })
    expect(sResized2.windows[0].x).toBe(0)
    expect(sResized2.windows[0].y).toBe(0)
    expect(sResized2.windows[0].w).toBe(600)
    expect(sResized2.windows[0].h).toBe(500)

    // without x/y should keep original position
    const sResized3 = windowReducer(s, { type: 'RESIZE', id, w: 400, h: 300 })
    expect(sResized3.windows[0].x).toBe(100)
    expect(sResized3.windows[0].y).toBe(100)
  })

  it('SET_TITLE updates window title', () => {
    let s = initialState
    s = openWindow(s, { title: 'Old' })
    const id = s.windows[0].id
    const sTitled = windowReducer(s, { type: 'SET_TITLE', id, title: 'New Title' })
    expect(sTitled.windows[0].title).toBe('New Title')
    // other windows unchanged
    s = openWindow(sTitled, { title: 'Second' })
    const sTitled2 = windowReducer(s, { type: 'SET_TITLE', id, title: 'Changed Again' })
    expect(sTitled2.windows.find((w) => w.id === id)?.title).toBe('Changed Again')
    expect(sTitled2.windows.find((w) => w.id === 'win-2')?.title).toBe('Second')
  })

  it('getWorkspaceRect fallback returns 1920x1080 minus menubar and dock', () => {
    // In node env window is undefined, should fallback
    const rect = getWorkspaceRect()
    expect(rect).toEqual({ x: 0, y: 0, w: 1920, h: 966 })
  })

  it('getWorkspaceRect uses window.innerWidth/innerHeight when available', () => {
    const origWindow: any = (globalThis as any).window
    ;(globalThis as any).window = { innerWidth: 1440, innerHeight: 900 }
    const rect = getWorkspaceRect()
    expect(rect).toEqual({ x: 0, y: 0, w: 1440, h: 786 }) // 900-24-90
    ;(globalThis as any).window = origWindow
  })

  it('handles unknown ids gracefully for all actions', () => {
    const s = openWindow(initialState, { title: 'A' })
    expect(windowReducer(s, { type: 'MINIMIZE', id: 'nope' })).toBe(s)
    expect(windowReducer(s, { type: 'RESTORE', id: 'nope' })).toBe(s)
    expect(windowReducer(s, { type: 'MOVE', id: 'nope', x: 10, y: 10 })).toBe(s)
    expect(windowReducer(s, { type: 'RESIZE', id: 'nope', w: 100, h: 100 })).toBe(s)
    expect(windowReducer(s, { type: 'SET_TITLE', id: 'nope', title: 'x' })).toBe(s)
    expect(windowReducer(s, { type: 'TOGGLE_MAXIMIZE', id: 'nope', workspace: { x: 0, y: 24, w: 100, h: 100 } })).toBe(s)
  })
})
