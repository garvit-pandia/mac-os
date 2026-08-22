import { describe, it, expect } from 'vitest'
import { dockScale, dockTranslateY, dockTranslate, dockLift } from './dockMath'

describe('dockScale', () => {
  it('at center distance 0 returns approx 1.62 (1 + A)', () => {
    expect(dockScale(0)).toBeCloseTo(1.62, 2)
    expect(dockScale(0, 0.62, 72)).toBeCloseTo(1.62, 2)
  })

  it('at sigma (72px) returns approx 1.376 (1 + A*exp(-0.5))', () => {
    // 1 + 0.62 * exp(-0.5) ≈ 1.3760
    expect(dockScale(72)).toBeCloseTo(1.376, 2)
  })

  it('at 3 sigma (216px) returns approx 1.007 (near 1.00, exp(-4.5) tail)', () => {
    // 1 + 0.62 * exp(-4.5) ≈ 1.00689
    expect(dockScale(216)).toBeCloseTo(1.0069, 2)
    // Spec says at 3sigma ~1.01
    expect(dockScale(216)).toBeGreaterThan(1)
    expect(dockScale(216)).toBeLessThan(1.02)
  })

  it('is monotonic decreasing with distance', () => {
    const distances = [0, 18, 36, 72, 108, 144, 216, 400, 800]
    const scales = distances.map((d) => dockScale(d))
    for (let i = 1; i < scales.length; i++) {
      expect(scales[i]).toBeLessThan(scales[i - 1])
    }
  })

  it('approaches 1 at large distances', () => {
    expect(dockScale(1000)).toBeCloseTo(1, 2)
    expect(dockScale(500)).toBeGreaterThan(1)
    expect(dockScale(500)).toBeLessThan(1.01)
  })

  it('handles custom A and sigma', () => {
    expect(dockScale(0, 1, 72)).toBeCloseTo(2, 5)
    expect(dockScale(0, 0.62, 100)).toBeCloseTo(1.62, 5)
    // at sigma with custom sigma, same factor exp(-0.5)
    expect(dockScale(100, 0.62, 100)).toBeCloseTo(1.376, 2)
  })

  it('is symmetric (uses absolute distance squared)', () => {
    expect(dockScale(50)).toBe(dockScale(-50))
    expect(dockScale(120)).toBe(dockScale(-120))
  })
})

describe('dockTranslateY / dockTranslate / dockLift', () => {
  it('at scale 1 (no magnification) translate is 0', () => {
    expect(dockTranslateY(1)).toBeCloseTo(0, 5)
    expect(dockTranslate(1)).toBeCloseTo(0, 5)
    expect(dockLift(1)).toBeCloseTo(0, 5)
  })

  it('at peak scale 1.62 translate is -6px', () => {
    expect(dockTranslateY(1.62)).toBeCloseTo(-6, 2)
    expect(dockTranslate(1.62)).toBeCloseTo(-6, 2)
    expect(dockLift(1.62)).toBeCloseTo(-6, 2)
  })

  it('at sigma scale ~1.376 translate is approx -3.64', () => {
    const s = dockScale(72) // ~1.376
    // -6 * (0.376)/0.62 ≈ -3.64
    expect(dockTranslateY(s)).toBeCloseTo(-3.64, 2)
  })

  it('is linear in (scale-1)', () => {
    expect(dockTranslateY(1.31)).toBeCloseTo(-3, 2) // (0.31/0.62)* -6 = -3
    expect(dockTranslateY(1.31, 0.62)).toBeCloseTo((-6 * 0.31) / 0.62, 5)
  })

  it('handles custom A', () => {
    // with A=1, scale 2 -> translate -6
    expect(dockTranslateY(2, 1)).toBeCloseTo(-6, 5)
    expect(dockTranslateY(1.5, 1)).toBeCloseTo(-3, 5)
  })
})
