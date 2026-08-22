import { describe, it, expect } from "vitest"
import { monthMatrix, daysInMonth, isToday, firstWeekday } from "./calendar"

describe("calendar logic", () => {
  it("daysInMonth handles leap year Feb 2024 = 29", () => {
    expect(daysInMonth(2024, 1)).toBe(29)
  })

  it("daysInMonth Feb 2023 non-leap = 28", () => {
    expect(daysInMonth(2023, 1)).toBe(28)
  })

  it("daysInMonth April 2024 = 30 and Jan 2026 = 31", () => {
    expect(daysInMonth(2024, 3)).toBe(30)
    expect(daysInMonth(2026, 0)).toBe(31)
  })

  it("monthMatrix is 6x7 grid of numbers or null", () => {
    const m = monthMatrix(2024, 1)
    expect(m).toHaveLength(6)
    for (const row of m) expect(row).toHaveLength(7)
  })

  it("Feb 2024 leap layout: starts Thursday (4), 29 days, correctly placed", () => {
    const m = monthMatrix(2024, 1)
    expect(firstWeekday(2024, 1)).toBe(4)
    // first week padding: Sun-Wed null, Thu=1
    expect(m[0]).toEqual([null, null, null, null, 1, 2, 3])
    // count non-null = 29
    const flat = m.flat().filter((v) => v !== null)
    expect(flat).toHaveLength(29)
    expect(flat[0]).toBe(1)
    expect(flat[flat.length - 1]).toBe(29)
    // Feb 29 2024 is Thursday at row 4 col 4
    expect(m[4][4]).toBe(29)
    // trailing padding after 29
    expect(m[4][5]).toBeNull()
    expect(m[4][6]).toBeNull()
    expect(m[5]).toEqual([null, null, null, null, null, null, null])
  })

  it("Jan 2026 layout: starts Thursday, 31 days, 6x7 correct", () => {
    const m = monthMatrix(2026, 0)
    expect(firstWeekday(2026, 0)).toBe(4)
    expect(m[0]).toEqual([null, null, null, null, 1, 2, 3])
    const flat = m.flat().filter((v) => v !== null) as number[]
    expect(flat).toHaveLength(31)
    expect(flat).toEqual(Array.from({ length: 31 }, (_, i) => i + 1))
    // last row after 31: row 4 has 25-31, row5 empty
    expect(m[4]).toEqual([25, 26, 27, 28, 29, 30, 31])
    expect(m[5]).toEqual([null, null, null, null, null, null, null])
  })

  it("Dec 2024 starts Sunday (0): first row 1-7 no padding", () => {
    expect(firstWeekday(2024, 11)).toBe(0)
    const m = monthMatrix(2024, 11)
    expect(m[0]).toEqual([1, 2, 3, 4, 5, 6, 7])
    const flat = m.flat().filter((v) => v !== null)
    expect(flat).toHaveLength(31)
  })

  it("June 2024 starts Saturday (6): first row only 1 at Sat", () => {
    expect(firstWeekday(2024, 5)).toBe(6)
    const m = monthMatrix(2024, 5)
    expect(m[0]).toEqual([null, null, null, null, null, null, 1])
    expect(m[1]).toEqual([2, 3, 4, 5, 6, 7, 8])
    const flat = m.flat().filter((v) => v !== null)
    expect(flat).toHaveLength(30)
  })

  it("Sep 2024 starts Sunday and Feb 2023 non-leap trailing check", () => {
    expect(firstWeekday(2024, 8)).toBe(0)
    const sep = monthMatrix(2024, 8)
    expect(sep[0][0]).toBe(1)
    expect(sep.flat().filter((v) => v !== null)).toHaveLength(30)

    const feb23 = monthMatrix(2023, 1)
    expect(feb23.flat().filter((v) => v !== null)).toHaveLength(28)
  })

  it("isToday returns true for current date and false otherwise", () => {
    const now = new Date()
    expect(isToday(now.getFullYear(), now.getMonth(), now.getDate())).toBe(true)
    // tomorrow should be false (unless month boundary edge handling, pick clearly different)
    expect(isToday(1999, 0, 1)).toBe(false)
    expect(isToday(3000, 11, 31)).toBe(false)
  })

  it("monthMatrix sequentially ordered and null padding only at start/end", () => {
    // March 2024 starts Friday (5)
    const m = monthMatrix(2024, 2)
    expect(firstWeekday(2024, 2)).toBe(5)
    const flat = m.flat()
    // find first non-null index should be 5
    expect(flat.findIndex((v) => v !== null)).toBe(5)
    // last non-null should be value 31
    const lastIdx = flat.lastIndexOf(31)
    expect(lastIdx).toBeGreaterThan(5)
    // all days 1..31 appear exactly once in order
    const days = flat.filter((v) => v !== null) as number[]
    expect(days).toEqual(Array.from({ length: 31 }, (_, i) => i + 1))
  })
})
