/**
 * Pure Spotlight search ranker + safe math evaluator
 */

function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
}

/**
 * 100 exact prefix, 70 word-boundary, 50 substring, 0 no hit
 * case-insensitive, trims query/label
 */
export function scoreHit(query: string, label: string): number {
  if (!query || !label) return 0
  const q = query.trim().toLowerCase()
  const l = label.trim().toLowerCase()
  if (q === "" || l === "") return 0

  if (l.startsWith(q)) return 100

  // word-boundary: query matches at start of any word in label
  // \b is word boundary; escaped query ensures literal match
  try {
    const re = new RegExp(`\\b${escapeRegExp(q)}`, "i")
    if (re.test(label)) return 70
  } catch {
    // fallback to split method if regex invalid (should not happen)
    const words = l.split(/[^a-z0-9]+/)
    if (words.some((w) => w.startsWith(q))) return 70
  }

  if (l.includes(q)) return 50
  return 0
}

export function rankHits<T extends { label: string }>(
  query: string,
  items: T[],
): (T & { score: number })[] {
  const trimmed = query.trim()
  if (trimmed === "") return []
  const scored = items.map((item) => ({
    ...item,
    score: scoreHit(query, item.label),
  }))
  const filtered = scored.filter((h) => h.score > 0)
  filtered.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score
    return a.label.localeCompare(b.label, undefined, { sensitivity: "base" })
  })
  return filtered
}

/**
 * Safe math evaluator.
 * Only allows chars: digits, whitespace, + - * / % ( ) . ^
 * ^ is treated as exponent (**).
 * Returns null on invalid/unsafe or division by zero (non-finite).
 */
export function safeEvalMath(expr: string): number | null {
  if (typeof expr !== "string") return null
  const trimmed = expr.trim()
  if (trimmed === "") return null

  // strict allowlist
  if (!/^[\d\s+\-*/%().^]+$/.test(trimmed)) return null

  // reject empty parentheses or obviously invalid? Let evaluator handle.
  // Transform ^ to ** for exponent
  let sanitized = trimmed.replace(/\^/g, "**")

  // Defense: after replacement, still ensure no letters
  if (/[a-zA-Z]/.test(sanitized)) return null
  // Also ensure no dangerous sequences like `//` comment? Actually // is division division, valid but could be comment start.
  // For safety, reject `//`? But maths "8 // 2" not typical. We'll allow single / only? Keep simple: allow but eval will handle.
  // To block comment injection, reject if sanitized contains `//`? Not needed as letters not allowed, but `//` alone is division; keep.
  // Ensure balanced? Not needed.

  try {
    // Use Function constructor for isolated eval
    // eslint-disable-next-line no-new-func
    const fn = new Function(`"use strict"; return (${sanitized});`)
    const result = fn()
    if (typeof result !== "number" || !Number.isFinite(result)) return null
    return result
  } catch {
    return null
  }
}
