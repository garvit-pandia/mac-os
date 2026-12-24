import { useCallback, useRef, type ReactNode } from 'react'
import { useWindows } from '../os/WindowContext'
import { getWorkspaceRect } from '../os/windowReducer'
import type { WindowState } from '../os/types'

export interface WindowFrameProps {
  win: WindowState
  isFocused: boolean
  zIndex: number
  children: ReactNode
}

type ResizeDir = 'n' | 's' | 'e' | 'w' | 'ne' | 'nw' | 'se' | 'sw'

function topVisibleWindow(windows: WindowState[], order: string[], excludeId: string): WindowState | null {
  let best: WindowState | null = null
  let bestIdx = -1
  for (const w of windows) {
    if (w.id === excludeId || w.minimized) continue
    const idx = order.indexOf(w.id)
    if (idx > bestIdx) {
      best = w
      bestIdx = idx
    }
  }
  return best
}

export function WindowFrame({ win, isFocused, zIndex, children }: WindowFrameProps) {
  const { dispatch, windows, order } = useWindows()

  const dragRaf = useRef<number>(0)
  const pendingDrag = useRef<{ x: number; y: number } | null>(null)

  const resizeRaf = useRef<number>(0)
  const pendingResize = useRef<{ w: number; h: number; x?: number; y?: number } | null>(null)

  const handleFocus = useCallback(() => {
    if (!isFocused) {
      dispatch({ type: 'FOCUS', id: win.id })
    }
  }, [isFocused, dispatch, win.id])

  const handleClose = useCallback(
    (e: React.MouseEvent) => {
      e.stopPropagation()
      dispatch({ type: 'CLOSE', id: win.id })
      const next = topVisibleWindow(windows, order, win.id)
      if (next) dispatch({ type: 'FOCUS', id: next.id })
    },
    [dispatch, win.id, windows, order],
  )

  const handleMinimize = useCallback(
    (e: React.MouseEvent) => {
      e.stopPropagation()
      dispatch({ type: 'MINIMIZE', id: win.id })
      const next = topVisibleWindow(windows, order, win.id)
      if (next) dispatch({ type: 'FOCUS', id: next.id })
    },
    [dispatch, win.id, windows, order],
  )

  const handleZoom = useCallback(
    (e?: React.MouseEvent | React.SyntheticEvent) => {
      e?.stopPropagation()
      dispatch({ type: 'TOGGLE_MAXIMIZE', id: win.id, workspace: getWorkspaceRect() })
    },
    [dispatch, win.id],
  )

  const handleTitleDoubleClick = useCallback(
    (e: React.MouseEvent) => {
      if ((e.target as HTMLElement).closest('.traffic-btn')) return
      handleZoom(e)
    },
    [handleZoom],
  )

  const onTitlePointerDown = useCallback(
    (e: React.PointerEvent) => {
      if ((e.target as HTMLElement).closest('.traffic-btn')) return
      if (e.button !== 0) return

      const target = e.currentTarget as HTMLElement
      const startX = e.clientX
      const startY = e.clientY
      const origX = win.x
      const origY = win.y

      try {
        target.setPointerCapture(e.pointerId)
      } catch {
        // ignore if capture fails
      }

      const onMove = (ev: PointerEvent) => {
        const dx = ev.clientX - startX
        const dy = ev.clientY - startY
        pendingDrag.current = { x: origX + dx, y: origY + dy }
        if (dragRaf.current) return
        dragRaf.current = requestAnimationFrame(() => {
          dragRaf.current = 0
          const p = pendingDrag.current
          if (p) {
            dispatch({ type: 'MOVE', id: win.id, x: p.x, y: p.y })
          }
        })
      }

      const onUp = (ev: PointerEvent) => {
        try {
          target.releasePointerCapture(ev.pointerId)
        } catch {
          // ignore
        }
        window.removeEventListener('pointermove', onMove)
        window.removeEventListener('pointerup', onUp)
        if (dragRaf.current) {
          cancelAnimationFrame(dragRaf.current)
          dragRaf.current = 0
        }
        const p = pendingDrag.current
        if (p) {
          dispatch({ type: 'MOVE', id: win.id, x: p.x, y: p.y })
          pendingDrag.current = null
        }
      }

      window.addEventListener('pointermove', onMove)
      window.addEventListener('pointerup', onUp)
    },
    [win.x, win.y, win.id, dispatch],
  )

  const createResizeHandler = useCallback(
    (dir: ResizeDir) =>
      (e: React.PointerEvent) => {
        if (e.button !== 0) return
        e.stopPropagation()
        e.preventDefault()
        const target = e.currentTarget as HTMLElement
        const startX = e.clientX
        const startY = e.clientY
        const startRect = { x: win.x, y: win.y, w: win.w, h: win.h }
        const minW = win.minW
        const minH = win.minH

        try {
          target.setPointerCapture(e.pointerId)
        } catch {
          // ignore
        }

        const onMove = (ev: PointerEvent) => {
          const dx = ev.clientX - startX
          const dy = ev.clientY - startY

          let nextX = startRect.x
          let nextY = startRect.y
          let nextW = startRect.w
          let nextH = startRect.h

          switch (dir) {
            case 'e':
              nextW = startRect.w + dx
              break
            case 'w':
              nextW = startRect.w - dx
              nextX = startRect.x + dx
              break
            case 's':
              nextH = startRect.h + dy
              break
            case 'n':
              nextH = startRect.h - dy
              nextY = startRect.y + dy
              break
            case 'se':
              nextW = startRect.w + dx
              nextH = startRect.h + dy
              break
            case 'sw':
              nextW = startRect.w - dx
              nextX = startRect.x + dx
              nextH = startRect.h + dy
              break
            case 'ne':
              nextW = startRect.w + dx
              nextH = startRect.h - dy
              nextY = startRect.y + dy
              break
            case 'nw':
              nextW = startRect.w - dx
              nextX = startRect.x + dx
              nextH = startRect.h - dy
              nextY = startRect.y + dy
              break
          }

          // clamp to minW/minH and keep edge anchored
          if (dir.includes('w') || dir === 'e' || dir.includes('e')) {
            if (nextW < minW) {
              if (dir.includes('w')) {
                nextX = startRect.x + startRect.w - minW
              }
              nextW = minW
            }
          }
          if (dir.includes('n') || dir === 's' || dir.includes('s')) {
            if (nextH < minH) {
              if (dir.includes('n')) {
                nextY = startRect.y + startRect.h - minH
              }
              nextH = minH
            }
          }

          // clamp x>=0 y>=24 and adjust w/h to keep opposite edge stable
          if (nextX < 0) {
            if (dir.includes('w')) {
              nextW += nextX
              if (nextW < minW) nextW = minW
            }
            nextX = 0
          }
          if (nextY < 24) {
            if (dir.includes('n')) {
              nextH += nextY - 24
              if (nextH < minH) nextH = minH
            }
            nextY = 24
          }

          const hasX = dir.includes('w')
          const hasY = dir.includes('n')

          pendingResize.current = {
            w: nextW,
            h: nextH,
            ...(hasX ? { x: nextX } : {}),
            ...(hasY ? { y: nextY } : {}),
          }

          if (resizeRaf.current) return
          resizeRaf.current = requestAnimationFrame(() => {
            resizeRaf.current = 0
            const p = pendingResize.current
            if (p) {
              dispatch({ type: 'RESIZE', id: win.id, w: p.w, h: p.h, x: p.x, y: p.y })
            }
          })
        }

        const onUp = (ev: PointerEvent) => {
          try {
            target.releasePointerCapture(ev.pointerId)
          } catch {
            // ignore
          }
          window.removeEventListener('pointermove', onMove)
          window.removeEventListener('pointerup', onUp)
          if (resizeRaf.current) {
            cancelAnimationFrame(resizeRaf.current)
            resizeRaf.current = 0
          }
          const p = pendingResize.current
          if (p) {
            dispatch({ type: 'RESIZE', id: win.id, w: p.w, h: p.h, x: p.x, y: p.y })
            pendingResize.current = null
          }
        }

        window.addEventListener('pointermove', onMove)
        window.addEventListener('pointerup', onUp)
      },
    [win.x, win.y, win.w, win.h, win.minW, win.minH, win.id, dispatch],
  )

  return (
    <div
      className={`window${isFocused ? ' is-focused' : ''}`}
      style={{
        left: win.x,
        top: win.y,
        width: win.w,
        height: win.h,
        zIndex,
      }}
      onMouseDown={handleFocus}
      role="group"
      aria-label={win.title}
    >
      <div className="window-titlebar" onPointerDown={onTitlePointerDown} onDoubleClick={handleTitleDoubleClick}>
        <div className="window-traffic">
          <button type="button" className="traffic-btn traffic-close" aria-label="Close" onClick={handleClose}>
            ×
          </button>
          <button type="button" className="traffic-btn traffic-min" aria-label="Minimize" onClick={handleMinimize}>
            −
          </button>
          <button type="button" className="traffic-btn traffic-zoom" aria-label="Zoom" onClick={handleZoom}>
            +
          </button>
        </div>
        <div className="window-title" title={win.title}>
          {win.title}
        </div>
      </div>
      <div className="window-body thin-scroll">{children}</div>

      {/* resize handles - 8 directions */}
      <div className="window-resize-handle n" onPointerDown={createResizeHandler('n')} />
      <div className="window-resize-handle s" onPointerDown={createResizeHandler('s')} />
      <div className="window-resize-handle e" onPointerDown={createResizeHandler('e')} />
      <div className="window-resize-handle w" onPointerDown={createResizeHandler('w')} />
      <div className="window-resize-handle ne" onPointerDown={createResizeHandler('ne')} />
      <div className="window-resize-handle nw" onPointerDown={createResizeHandler('nw')} />
      <div className="window-resize-handle se" onPointerDown={createResizeHandler('se')} />
      <div className="window-resize-handle sw" onPointerDown={createResizeHandler('sw')} />
    </div>
  )
}

export default WindowFrame
