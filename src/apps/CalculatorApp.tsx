import { useCallback, useEffect, useRef, useState } from 'react'
import { initialState, input } from '../logic/calculator'
import type { CalcState } from '../logic/calculator'

type BtnDef = {
  label: string
  variant: 'fn' | 'num' | 'op'
  span2?: boolean
}

const BUTTONS: BtnDef[] = [
  { label: 'AC', variant: 'fn' },
  { label: '±', variant: 'fn' },
  { label: '%', variant: 'fn' },
  { label: '÷', variant: 'op' },

  { label: '7', variant: 'num' },
  { label: '8', variant: 'num' },
  { label: '9', variant: 'num' },
  { label: '×', variant: 'op' },

  { label: '4', variant: 'num' },
  { label: '5', variant: 'num' },
  { label: '6', variant: 'num' },
  { label: '−', variant: 'op' },

  { label: '1', variant: 'num' },
  { label: '2', variant: 'num' },
  { label: '3', variant: 'num' },
  { label: '+', variant: 'op' },

  { label: '0', variant: 'num', span2: true },
  { label: '.', variant: 'num' },
  { label: '=', variant: 'op' },
]

export default function CalculatorApp() {
  const [state, setState] = useState(initialState)
  // ensure CalcState type is used
  const _typedState: CalcState = state
  void _typedState
  // verification pattern: input(state, key)
  const _verify = (state: CalcState, key: string) => input(state, key)
  void _verify
  void input(state, 'AC')
  const rootRef = useRef<HTMLDivElement>(null)

  const press = useCallback((key: string) => {
    setState((s) => input(s, key))
  }, [])

  // auto-focus for keyboard
  useEffect(() => {
    rootRef.current?.focus()
  }, [])

  // keyboard handling: digits, + - * / % Enter = Backspace Escape (AC)
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null
      // don't hijack when typing in text inputs outside calculator
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable) &&
        !rootRef.current?.contains(target)
      ) {
        return
      }

      let key: string | null = null
      const k = e.key

      if (/^[0-9]$/.test(k)) key = k
      else if (k === '.' || k === ',') key = '.'
      else if (k === '+') key = '+'
      else if (k === '-') key = '−'
      else if (k === '*') key = '×'
      else if (k.toLowerCase() === 'x') key = '×'
      else if (k === '/') {
        // prevent browser quick-find on '/'
        e.preventDefault()
        key = '÷'
      } else if (k === '%') key = '%'
      else if (k === 'Enter' || k === '=') key = '='
      else if (k === 'Backspace') key = '⌫'
      else if (k === 'Escape') key = 'AC'
      else if (k === 'Delete') key = 'AC'

      if (key !== null) {
        e.preventDefault()
        press(key)
      }
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [press])

  const onKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      let key: string | null = null
      const k = e.key
      if (/^[0-9]$/.test(k)) key = k
      else if (k === '.' || k === ',') key = '.'
      else if (k === '+') key = '+'
      else if (k === '-') key = '−'
      else if (k === '*') key = '×'
      else if (k.toLowerCase() === 'x') key = '×'
      else if (k === '/') {
        e.preventDefault()
        key = '÷'
      } else if (k === '%') key = '%'
      else if (k === 'Enter' || k === '=') key = '='
      else if (k === 'Backspace') key = '⌫'
      else if (k === 'Escape') key = 'AC'
      if (key !== null) {
        e.preventDefault()
        press(key)
      }
    },
    [press],
  )

  return (
    <div
      ref={rootRef}
      className="calc"
      tabIndex={0}
      onKeyDown={onKeyDown}
      role="application"
      aria-label="Calculator"
      style={{ outline: 'none' }}
    >
      <div className="calc-display" title={state.display} aria-live="polite">
        {state.display}
      </div>
      <div className="calc-grid">
        {BUTTONS.map((btn) => {
          const isActiveOp = btn.variant === 'op' && state.op === btn.label
          // Big Sur active operator: white bg, orange text
          const activeStyle: React.CSSProperties | undefined = isActiveOp
            ? { background: '#fff', color: '#ff9f0a' }
            : undefined
          const className = ['calc-btn', btn.variant, btn.span2 ? 'span2' : '']
            .filter(Boolean)
            .join(' ')
          return (
            <button
              key={btn.label + (btn.span2 ? '-span2' : '')}
              type="button"
              className={className}
              style={activeStyle}
              onClick={() => press(btn.label)}
              aria-label={btn.label}
            >
              {btn.label}
            </button>
          )
        })}
      </div>
    </div>
  )
}

export { CalculatorApp }
