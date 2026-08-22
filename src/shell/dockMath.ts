/**
 * Dock magnification helpers — pure functions extracted for unit testing.
 *
 * Big Sur measured magnification:
 *   scale(d) = 1 + A * exp(-d^2 / 2*sigma^2)
 *   with A = 0.62, sigma = 72px, d = |cursorX - iconCenterX|
 *
 * Icons also lift:
 *   translateY = -6 * (scale - 1) / A   (so at peak scale 1.62 lift is -6px)
 */

/** Gaussian magnification scale for a given distance from cursor. */
export function dockScale(distance: number, A = 0.62, sigma = 72): number {
  return 1 + A * Math.exp(-(distance * distance) / (2 * sigma * sigma))
}

/** Vertical lift for a given scale (negative = up). */
export function dockTranslateY(scale: number, A = 0.62): number {
  return (-6 * (scale - 1)) / A
}

/** Alias for dockTranslateY — kept for spec wording "translate for lift". */
export function dockTranslate(scale: number, A = 0.62): number {
  return dockTranslateY(scale, A)
}

/** Alias "lift". */
export function dockLift(scale: number, A = 0.62): number {
  return dockTranslateY(scale, A)
}

/** Convenience: distance -> { scale, translateY } */
export function dockMagnify(distance: number, A = 0.62, sigma = 72): { scale: number; translateY: number } {
  const scale = dockScale(distance, A, sigma)
  const translateY = dockTranslateY(scale, A)
  return { scale, translateY }
}
