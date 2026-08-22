import { describe, it, expect } from 'vitest'
import { initialState, input, formatDisplay, type CalcState } from './calculator'

function pressSequence(start: CalcState, keys: string[]): CalcState {
  return keys.reduce((s, k) => input(s, k), start)
}

describe('calculator formatDisplay', () => {
  it('trims trailing zeros', () => {
    expect(formatDisplay(5.0)).toBe('5')
    expect(formatDisplay(5.5)).toBe('5.5')
    expect(formatDisplay(5.5000)).toBe('5.5')
    expect(formatDisplay(0.30000000000000004)).toBe('0.3')
  })

  it('handles integers and negatives', () => {
    expect(formatDisplay(-0)).toBe('0')
    expect(formatDisplay(-5)).toBe('-5')
    expect(formatDisplay(0)).toBe('0')
  })
})

describe('calculator input', () => {
  it('digits build display', () => {
    let s = initialState
    s = input(s, '1')
    expect(s.display).toBe('1')
    s = input(s, '2')
    expect(s.display).toBe('12')
    s = input(s, '3')
    expect(s.display).toBe('123')
  })

  it('no leading 00 and single display zero', () => {
    let s = initialState
    s = input(s, '0')
    expect(s.display).toBe('0')
    s = input(s, '0')
    expect(s.display).toBe('0')
    s = input(s, '5')
    expect(s.display).toBe('5')
  })

  it('decimal handling single dot', () => {
    let s = initialState
    s = input(s, '.')
    expect(s.display).toBe('0.')
    s = input(s, '5')
    expect(s.display).toBe('0.5')
    s = input(s, '.')
    expect(s.display).toBe('0.5') // second dot ignored
    s = input(s, '0')
    expect(s.display).toBe('0.50')
  })

  it('decimal after digits', () => {
    let s = pressSequence(initialState, ['1', '.', '2', '.', '3'])
    expect(s.display).toBe('1.23')
  })

  it('AC clears all', () => {
    let s = pressSequence(initialState, ['1', '2', '+', '3'])
    expect(s.prev).toBe(12)
    expect(s.op).toBe('+')
    s = input(s, 'AC')
    expect(s).toEqual(initialState)
  })

  it('C clears entry but keeps pending operation', () => {
    let s = pressSequence(initialState, ['5', '+'])
    expect(s.prev).toBe(5)
    expect(s.op).toBe('+')
    expect(s.waiting).toBe(true)
    s = input(s, '3')
    expect(s.display).toBe('3')
    s = input(s, 'C')
    expect(s.display).toBe('0')
    expect(s.prev).toBe(5)
    expect(s.op).toBe('+')
    // After C, new digit should replace
    s = input(s, '9')
    expect(s.display).toBe('9')
    s = input(s, '=')
    expect(s.display).toBe('14')
  })

  it('± negates display', () => {
    let s = pressSequence(initialState, ['5'])
    s = input(s, '±')
    expect(s.display).toBe('-5')
    s = input(s, '±')
    expect(s.display).toBe('5')
  })

  it('± on zero stays zero', () => {
    let s = initialState
    s = input(s, '±')
    expect(s.display).toBe('0')
  })

  it('+/- alias for ±', () => {
    let s = pressSequence(initialState, ['8'])
    s = input(s, '+/-')
    expect(s.display).toBe('-8')
    s = input(s, '+/-')
    expect(s.display).toBe('8')
  })

  it('% divides by 100', () => {
    let s = pressSequence(initialState, ['5', '0'])
    s = input(s, '%')
    expect(s.display).toBe('0.5')
    s = pressSequence(initialState, ['2', '0', '0'])
    s = input(s, '%')
    expect(s.display).toBe('2')
  })

  it('basic addition', () => {
    let s = pressSequence(initialState, ['2', '+', '3', '='])
    expect(s.display).toBe('5')
  })

  it('basic subtraction with unicode minus', () => {
    let s = pressSequence(initialState, ['9', '−', '4', '='])
    expect(s.display).toBe('5')
  })

  it('multiplication and division', () => {
    let s = pressSequence(initialState, ['6', '×', '7', '='])
    expect(s.display).toBe('42')
    s = pressSequence(initialState, ['8', '÷', '2', '='])
    expect(s.display).toBe('4')
  })

  it('immediate-execution chain 2+3×4= equals 20 (not 14)', () => {
    const s = pressSequence(initialState, ['2', '+', '3', '×', '4', '='])
    expect(s.display).toBe('20')
  })

  it('chain with same precedence left to right 10−2+3= 11', () => {
    const s = pressSequence(initialState, ['1', '0', '−', '2', '+', '3', '='])
    expect(s.display).toBe('11')
  })

  it('operator chaining replacement: 5 + then × should replace op', () => {
    let s = pressSequence(initialState, ['5', '+'])
    expect(s.op).toBe('+')
    s = input(s, '×')
    expect(s.op).toBe('×')
    expect(s.prev).toBe(5)
    s = pressSequence(s, ['3', '='])
    expect(s.display).toBe('15')
  })

  it('divide by zero -> Error', () => {
    const s = pressSequence(initialState, ['5', '÷', '0', '='])
    expect(s.display).toBe('Error')
    expect(s.error).toBe(true)
  })

  it('divide by zero via ascii slash also Error', () => {
    const s = pressSequence(initialState, ['7', '/', '0', '='])
    expect(s.display).toBe('Error')
    expect(s.error).toBe(true)
  })

  it('AC after Error clears', () => {
    let s = pressSequence(initialState, ['5', '÷', '0', '='])
    expect(s.error).toBe(true)
    s = input(s, 'AC')
    expect(s).toEqual(initialState)
    // C also clears
    s = pressSequence(initialState, ['5', '÷', '0', '='])
    s = input(s, 'C')
    expect(s.display).toBe('0')
    expect(s.error).toBe(false)
  })

  it('digit after Error starts fresh', () => {
    let s = pressSequence(initialState, ['5', '÷', '0', '='])
    expect(s.error).toBe(true)
    s = input(s, '7')
    expect(s.display).toBe('7')
    expect(s.error).toBe(false)
  })

  it('decimal calculation 0.1+0.2=0.3 trims floating error', () => {
    const s = pressSequence(initialState, ['0', '.', '1', '+', '0', '.', '2', '='])
    expect(s.display).toBe('0.3')
  })

  it('backspace deletes last char', () => {
    let s = pressSequence(initialState, ['1', '2', '3'])
    s = input(s, '⌫')
    expect(s.display).toBe('12')
    s = input(s, '⌫')
    expect(s.display).toBe('1')
    s = input(s, '⌫')
    expect(s.display).toBe('0')
  })

  it('Backspace alias works', () => {
    let s = pressSequence(initialState, ['9', '8'])
    s = input(s, 'Backspace')
    expect(s.display).toBe('9')
  })

  it('backspace on negative trims sign', () => {
    let s = pressSequence(initialState, ['5'])
    s = input(s, '±')
    expect(s.display).toBe('-5')
    s = input(s, '⌫')
    expect(s.display).toBe('0')
  })

  it('backspace on single digit returns 0 and not empty', () => {
    let s = pressSequence(initialState, ['5'])
    s = input(s, '⌫')
    expect(s.display).toBe('0')
    s = input(s, '⌫')
    expect(s.display).toBe('0')
  })

  it('equals without pending op does nothing', () => {
    let s = pressSequence(initialState, ['5'])
    const before = s
    s = input(s, '=')
    expect(s.display).toBe('5')
    expect(s.prev).toBe(before.prev)
  })

  it('sequential equals after result does not change', () => {
    let s = pressSequence(initialState, ['2', '+', '3', '='])
    expect(s.display).toBe('5')
    s = input(s, '=')
    expect(s.display).toBe('5')
  })

  it('waiting flag: operator then digit replaces display', () => {
    let s = pressSequence(initialState, ['5', '+'])
    expect(s.waiting).toBe(true)
    s = input(s, '3')
    expect(s.display).toBe('3')
    expect(s.waiting).toBe(false)
  })

  it('complex chain 5×5÷2=12.5', () => {
    const s = pressSequence(initialState, ['5', '×', '5', '÷', '2', '='])
    expect(s.display).toBe('12.5')
  })

  it('ascii operator aliases - and * work', () => {
    let s = pressSequence(initialState, ['9', '-', '3', '='])
    expect(s.display).toBe('6')
    s = pressSequence(initialState, ['4', '*', '5', '='])
    expect(s.display).toBe('20')
  })

  it('multiple dots prevented and leading zeros after dot allowed', () => {
    let s = pressSequence(initialState, ['0', '.', '0', '5'])
    expect(s.display).toBe('0.05')
  })
})
