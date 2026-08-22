export type CalcState = {
  display: string
  prev: number | null
  op: string | null
  waiting: boolean
  error: boolean
}

export const initialState: CalcState = {
  display: '0',
  prev: null,
  op: null,
  waiting: false,
  error: false,
}

/**
 * Format a number for calculator display.
 * Trims trailing zeros and avoids floating point artifacts.
 * Uses 12 significant digits precision.
 */
export function formatDisplay(n: number): string {
  if (!Number.isFinite(n)) return 'Error'
  if (Object.is(n, -0)) n = 0
  // Use toPrecision to avoid floating artifacts like 0.1+0.2 = 0.30000000000000004
  let str = Number(n.toPrecision(12)).toString()
  // Handle exponential notation for very large/small numbers
  if (str.includes('e') || str.includes('E')) {
    // fallback: try fixed representation
    // determine needed decimals to not lose precision for exponential
    str = n.toFixed(10).replace(/\.?0+$/, '')
    if (str === '-0') str = '0'
    if (str === '') str = '0'
    return str
  }
  // Number(...toPrecision) already trims trailing zeros, but ensure "-0" handled
  if (str === '-0') str = '0'
  // Remove trailing dot if any (should not happen)
  if (str.endsWith('.')) str = str.slice(0, -1)
  return str
}

function normalizeOperator(key: string): string | null {
  switch (key) {
    case '÷':
    case '/':
      return '÷'
    case '×':
    case '*':
    case 'x':
    case 'X':
      return '×'
    case '−':
    case '-':
      return '−'
    case '+':
      return '+'
    default:
      return null
  }
}

function compute(a: number, op: string, b: number): number | null {
  switch (op) {
    case '+':
      return a + b
    case '−':
      return a - b
    case '×':
      return a * b
    case '÷':
      if (b === 0) return null
      return a / b
    default:
      return null
  }
}

export function input(state: CalcState, key: string): CalcState {
  // Normalize aliases
  let k = key
  if (k === '+/-') k = '±'
  if (k === 'Backspace') k = '⌫'
  // Support ascii minus/ slash / star as operators already via normalize
  // But keep k for switch; normalize will handle later.

  // Error state handling
  if (state.error) {
    if (k === 'AC' || k === 'C') {
      return { ...initialState }
    }
    if (/^[0-9]$/.test(k)) {
      return { ...initialState, display: k }
    }
    if (k === '.') {
      return { ...initialState, display: '0.' }
    }
    // Any other key keeps error except AC/C handled above; stay in error
    if (k === '±' || k === '%' || k === '÷' || k === '×' || k === '−' || k === '+' || k === '=' || k === '⌫' || normalizeOperator(k) !== null) {
      return state
    }
    return state
  }

  // AC
  if (k === 'AC') {
    return { ...initialState }
  }

  // C - clear entry
  if (k === 'C') {
    return { ...state, display: '0', waiting: false, error: false }
  }

  // Backspace
  if (k === '⌫') {
    if (state.waiting) {
      return state
    }
    const d = state.display
    if (d.length === 1) {
      return { ...state, display: '0' }
    }
    if (d.length === 2 && d.startsWith('-')) {
      return { ...state, display: '0' }
    }
    let next = d.slice(0, -1)
    if (next === '-' || next === '' || next === '-0') {
      next = '0'
    }
    // If we removed trailing dot, next is e.g., "5." -> "5" already handled
    return { ...state, display: next }
  }

  // ± negate
  if (k === '±') {
    const d = state.display
    if (d === '0' || d === '0.' || d === '-0') return state
    // If display is "Error" not reachable because error handled
    if (d.startsWith('-')) {
      return { ...state, display: d.slice(1) }
    } else {
      return { ...state, display: '-' + d }
    }
  }

  // % percent
  if (k === '%') {
    // Percent divides current display by 100
    // If waiting, apply to display still (which is previous result)
    const val = Number.parseFloat(state.display)
    if (Number.isNaN(val)) return state
    const res = val / 100
    return { ...state, display: formatDisplay(res) }
  }

  // Decimal point
  if (k === '.') {
    if (state.waiting) {
      return { ...state, display: '0.', waiting: false }
    }
    if (state.display.includes('.')) {
      return state
    }
    return { ...state, display: state.display + '.', waiting: false }
  }

  // Digits 0-9
  if (/^[0-9]$/.test(k)) {
    if (state.waiting) {
      return { ...state, display: k, waiting: false }
    }
    const d = state.display
    if (d === '0') {
      // no leading 00
      return { ...state, display: k }
    }
    if (d === '-0') {
      return { ...state, display: '-' + k }
    }
    // Prevent display from growing unbounded (like 12 chars)
    // Keep normalized: just append
    // Optional limit length to avoid overflow
    if (d.replace('-', '').replace('.', '').length >= 12 && !d.includes('.')) {
      // If we already have 12 digits, ignore additional input unless waiting
      // For now allow but could cap
    }
    return { ...state, display: d + k }
  }

  // Operators
  const normOp = normalizeOperator(k)
  if (normOp !== null) {
    const current = Number.parseFloat(state.display)
    // If prev is null, store current as prev and set op
    if (state.prev === null) {
      return { ...state, prev: current, op: normOp, waiting: true }
    }
    if (state.waiting) {
      // Replace operator without computing (user pressed operator twice)
      return { ...state, op: normOp }
    }
    // Have prev and op and not waiting => compute immediate
    if (state.op !== null) {
      const result = compute(state.prev, state.op, current)
      if (result === null) {
        return { display: 'Error', prev: null, op: null, waiting: false, error: true }
      }
      const formatted = formatDisplay(result)
      return { display: formatted, prev: result, op: normOp, waiting: true, error: false }
    }
    // Fallback: should not reach
    return { ...state, prev: current, op: normOp, waiting: true }
  }

  // Equals
  if (k === '=') {
    if (state.prev === null || state.op === null || state.waiting) {
      return state
    }
    const current = Number.parseFloat(state.display)
    const result = compute(state.prev, state.op, current)
    if (result === null) {
      return { display: 'Error', prev: null, op: null, waiting: false, error: true }
    }
    const formatted = formatDisplay(result)
    return { display: formatted, prev: null, op: null, waiting: true, error: false }
  }

  // Unknown key -> no change
  return state
}
