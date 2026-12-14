// WCAG 2.x colour helpers. Pure — used by getBooks() at runtime and by
// scripts/extract-spine-colors.ts at build time.

function parseHex(hex: string): [number, number, number] {
  const h = hex.replace('#', '')
  const full = h.length === 3 ? [...h].map((c) => c + c).join('') : h
  const n = parseInt(full, 16)
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
}

function toHex([r, g, b]: [number, number, number]): string {
  return `#${[r, g, b].map((v) => Math.round(v).toString(16).padStart(2, '0')).join('')}`
}

/** WCAG relative luminance, 0 (black) … 1 (white). */
export function luminance(hex: string): number {
  const [r, g, b] = parseHex(hex).map((v) => {
    const c = v / 255
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

/** WCAG contrast ratio between two colours, 1 … 21. */
export function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x)
  return (hi + 0.05) / (lo + 0.05)
}

/** Alpha-composite `overlay` at `alpha` onto `base` (both opaque hex). */
export function mix(base: string, overlay: string, alpha: number): string {
  const b = parseHex(base)
  const o = parseHex(overlay)
  return toHex([0, 1, 2].map((i) => b[i] * (1 - alpha) + o[i] * alpha) as [number, number, number])
}

/**
 * Black or white text for a background. At the 0.179 crossover both choices
 * give 4.58:1, so the returned colour always clears WCAG AA (4.5:1).
 */
export function textOn(hex: string): '#000' | '#fff' {
  return luminance(hex) > 0.179 ? '#000' : '#fff'
}

/**
 * The spine's rounding gradient (transparent at 30% → rgba(0,0,0,.25) at
 * 100%) darkens the text band. Glyphs on the narrowest spines reach ~72% of
 * the width, where the overlay is .25 × 42/70 ≈ .15 black. Contrast is judged
 * against that worst-case composite, not the flat colour.
 * Keep in sync with .book__spine in Book.css.
 */
export const SPINE_TEXT_SHADE = 0.15

export function spineTextBackground(hex: string): string {
  return mix(hex, '#000000', SPINE_TEXT_SHADE)
}
