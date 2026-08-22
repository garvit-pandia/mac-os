/**
 * Pure calendar helpers.
 * monthMatrix is 0-indexed month, 6x7 grid, week starts Sunday.
 */

export function daysInMonth(year: number, month: number): number {
  // month is 0-indexed; day 0 of next month = last day of this month
  return new Date(year, month + 1, 0).getDate()
}

export function isToday(year: number, month: number, day: number): boolean {
  const now = new Date()
  return now.getFullYear() === year && now.getMonth() === month && now.getDate() === day
}

/** Also useful for direct Date comparison in UI */
export function isTodayDate(date: Date): boolean {
  const now = new Date()
  return (
    date.getFullYear() === now.getFullYear() &&
    date.getMonth() === now.getMonth() &&
    date.getDate() === now.getDate()
  )
}

export function firstWeekday(year: number, month: number): number {
  return new Date(year, month, 1).getDay() // 0 = Sunday
}

/**
 * 6x7 grid of day numbers or null for padding.
 * Week starts Sunday (col 0 = Sunday).
 */
export function monthMatrix(year: number, month: number): (number | null)[][] {
  const days = daysInMonth(year, month)
  const start = firstWeekday(year, month)
  const matrix: (number | null)[][] = Array.from({ length: 6 }, () => Array<number | null>(7).fill(null))

  let day = 1
  for (let row = 0; row < 6; row++) {
    for (let col = 0; col < 7; col++) {
      const idx = row * 7 + col
      if (idx < start) continue
      if (day <= days) {
        matrix[row][col] = day++
      }
    }
  }
  return matrix
}
