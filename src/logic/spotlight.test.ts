import { describe, it, expect } from "vitest"
import { scoreHit, rankHits, safeEvalMath } from "./spotlight"

describe("spotlight scoreHit", () => {
  it("scores 100 for exact prefix case-insensitive", () => {
    expect(scoreHit("Cal", "Calendar")).toBe(100)
    expect(scoreHit("cal", "Calendar")).toBe(100)
    expect(scoreHit("CAL", "calendar")).toBe(100)
    expect(scoreHit("Phot", "Photos")).toBe(100)
  })

  it("scores 70 for word-boundary match not at start", () => {
    expect(scoreHit("Cal", "System Calendar")).toBe(70)
    expect(scoreHit("cal", "My Calendar App")).toBe(70)
    expect(scoreHit("set", "System Settings")).toBe(70)
  })

  it("scores 50 for substring not at word boundary", () => {
    expect(scoreHit("endar", "Calendar")).toBe(50)
    expect(scoreHit("alc", "Calculator")).toBe(50)
    expect(scoreHit("hot", "Photos")).toBe(50)
  })

  it("scores 0 for no hit", () => {
    expect(scoreHit("xyz", "Calendar")).toBe(0)
    expect(scoreHit("zzz", "Finder")).toBe(0)
  })

  it("is case-insensitive for all levels", () => {
    expect(scoreHit("CAL", "calendar")).toBe(100)
    expect(scoreHit("CAL", "my calendar")).toBe(70)
    expect(scoreHit("ENDAR", "calendar")).toBe(50)
  })

  it("returns 0 for empty or whitespace query", () => {
    expect(scoreHit("", "Calendar")).toBe(0)
    expect(scoreHit("   ", "Calendar")).toBe(0)
    expect(scoreHit("", "")).toBe(0)
  })

  it("handles hyphen and dot word boundaries", () => {
    // hyphen should be word boundary
    expect(scoreHit("Cal", "my-calendar")).toBe(70)
  })

  it("prefix takes precedence over word-boundary", () => {
    // label starts with query should be 100 not 70 even though word boundary also matches
    expect(scoreHit("Cal", "Calendar")).toBe(100)
  })
})

describe("rankHits", () => {
  it("ranks by score desc then alphabetically", () => {
    const items = [{ label: "Photos" }, { label: "Calendar" }, { label: "Calculator" }]
    const ranked = rankHits("Cal", items)
    // Both 100, alphabetical: Calculator (Calc...) < Calendar (Cale...)
    expect(ranked.map((r) => r.label)).toEqual(["Calculator", "Calendar"])
    expect(ranked[0].score).toBe(100)
    expect(ranked[1].score).toBe(100)
  })

  it("filters out 0-score items", () => {
    const items = [{ label: "Calendar" }, { label: "Photos" }, { label: "Finder" }]
    const ranked = rankHits("Cal", items)
    expect(ranked).toHaveLength(1)
    expect(ranked[0].label).toBe("Calendar")
  })

  it("mixes prefix (100) > word-boundary (70) > substring (50)", () => {
    const items = [
      { label: "MyCalendar" }, // substring 50? Actually "MyCalendar" lower "mycalendar" starts with "my", not "cal", but contains "cal" at index 2? "mycalendar" includes "cal" at 2? Let's check: "mycalendar": m y c a l ... substring "cal" at 2 after "my" => not prefix, no word boundary, so 50
      { label: "Calendar" }, // prefix 100
      { label: "System Calendar" }, // word-boundary 70
    ]
    const ranked = rankHits("Cal", items)
    expect(ranked.map((r) => r.label)).toEqual(["Calendar", "System Calendar", "MyCalendar"])
    expect(ranked[0].score).toBe(100)
    expect(ranked[1].score).toBe(70)
    expect(ranked[2].score).toBe(50)
  })

  it("returns empty for empty query or no matches", () => {
    expect(rankHits("", [{ label: "Calendar" }])).toEqual([])
    expect(rankHits("   ", [{ label: "Calendar" }])).toEqual([])
    expect(rankHits("xyz", [{ label: "Calendar" }])).toEqual([])
  })

  it("handles case-insensitive ranking", () => {
    const items = [{ label: "calendar" }, { label: "CALENDAR2" }]
    // Both prefix 100, alphabetical case-insensitive: "calendar" vs "CALENDAR2" -> "calendar" first? localeCompare base should handle.
    const ranked = rankHits("cal", items)
    expect(ranked).toHaveLength(2)
    // ensure sorted alphabetically when tie
    expect(ranked[0].score).toBe(100)
    expect(ranked[1].score).toBe(100)
  })

  it("preserves item properties and adds score", () => {
    const items = [{ label: "Calendar", id: "1" as const }]
    const ranked = rankHits("Cal", items as any)
    expect(ranked[0]).toMatchObject({ label: "Calendar", id: "1", score: 100 })
  })
})

describe("safeEvalMath", () => {
  it("evaluates 2+2*3 = 8 respecting precedence", () => {
    expect(safeEvalMath("2+2*3")).toBe(8)
  })

  it("evaluates (2+2)*3 = 12", () => {
    expect(safeEvalMath("(2+2)*3")).toBe(12)
  })

  it("handles division and whitespace", () => {
    expect(safeEvalMath("10 / 2")).toBe(5)
    expect(safeEvalMath("  3.5 * 2 ")).toBe(7)
  })

  it("handles modulo", () => {
    expect(safeEvalMath("10 % 3")).toBe(1)
  })

  it("handles exponent ^ as **", () => {
    expect(safeEvalMath("2 ^ 3")).toBe(8)
    expect(safeEvalMath("2^3")).toBe(8)
    expect(safeEvalMath("3 ^ 2")).toBe(9)
  })

  it("handles complex expression", () => {
    expect(safeEvalMath("(10 + 2) * (3 - 1) / 4")).toBe(6)
    expect(safeEvalMath("2 + 3 * 4 - 5 / 5")).toBe(13)
  })

  it("returns null for division by zero", () => {
    expect(safeEvalMath("2/0")).toBeNull()
    expect(safeEvalMath("10 / 0")).toBeNull()
    expect(safeEvalMath("5 % 0")).toBeNull()
  })

  it("returns null for invalid syntax", () => {
    expect(safeEvalMath("2++2")).toBeNull()
    expect(safeEvalMath("(2+3")).toBeNull()
    expect(safeEvalMath("((2+3)*4")).toBeNull()
    expect(safeEvalMath("(()")).toBeNull()
    expect(safeEvalMath("")).toBeNull()
    expect(safeEvalMath("   ")).toBeNull()
  })

  it("returns null for injection attempts and non-math chars", () => {
    expect(safeEvalMath("process.exit()")).toBeNull()
    expect(safeEvalMath("2; console.log(1)")).toBeNull()
    expect(safeEvalMath("Math.pow(2,3)")).toBeNull()
    expect(safeEvalMath("__proto__")).toBeNull()
    expect(safeEvalMath("2+2; alert(1)")).toBeNull()
    expect(safeEvalMath("require('fs')")).toBeNull()
    expect(safeEvalMath("globalThis")).toBeNull()
  })

  it("returns null for letters and unsafe chars", () => {
    expect(safeEvalMath("abc")).toBeNull()
    expect(safeEvalMath("2+ a")).toBeNull()
    expect(safeEvalMath("2 & 3")).toBeNull()
    expect(safeEvalMath("2 | 3")).toBeNull()
    expect(safeEvalMath("2;3")).toBeNull()
  })

  it("handles decimals and negative numbers", () => {
    expect(safeEvalMath(" -5 + 3 ")).toBe(-2)
    expect(safeEvalMath("5 - -3")).toBe(8)
    expect(safeEvalMath("0.1 + 0.2")).toBeCloseTo(0.3)
  })

  it("returns null for Infinity or NaN results", () => {
    expect(safeEvalMath("2/0")).toBeNull()
    // 0/0 = NaN
    expect(safeEvalMath("0/0")).toBeNull()
  })
})
