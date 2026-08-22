import { useCallback, useRef } from 'react'

export function useDrag(onMove: (dx: number, dy: number) => void, onEnd?: () => void) {
  const start = useRef<{ x: number; y: number } | null>(null)

  const onPointerDown = useCallback(
    (e: React.PointerEvent) => {
      const target = e.currentTarget as HTMLElement
      target.setPointerCapture(e.pointerId)
      start.current = { x: e.clientX, y: e.clientY }
      const handleMove = (ev: PointerEvent) => {
        if (!start.current) return
        const dx = ev.clientX - start.current.x
        const dy = ev.clientY - start.current.y
        start.current = { x: ev.clientX, y: ev.clientY }
        onMove(dx, dy)
      }
      const handleUp = () => {
        start.current = null
        window.removeEventListener('pointermove', handleMove)
        window.removeEventListener('pointerup', handleUp)
        onEnd?.()
      }
      window.addEventListener('pointermove', handleMove)
      window.addEventListener('pointerup', handleUp)
    },
    [onMove, onEnd],
  )

  return { onPointerDown }
}
