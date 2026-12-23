import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { STYLES } from '../theme'

const css = readFileSync(resolve(__dirname, '../themes.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '')

/** Hex color tokens of the block whose selector list ends with `selector`. */
function colors(selector: string): Record<string, string> {
  for (const [, selectors, body] of css.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    if (selectors.split(',').at(-1)!.trim() !== selector) continue
    return Object.fromEntries([...body.matchAll(/--([\w-]+):\s*(#[0-9a-f]{6});/g)].map((m) => [m[1], m[2]]))
  }
  throw new Error(`no block for ${selector}`)
}

const luminance = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}
const contrast = (a: string, b: string) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x)
  return (hi + 0.05) / (lo + 0.05)
}

// [text, ground] pairs the stylesheet actually draws
const PAIRS = [
  ...['ink', 'ink-2', 'mute', 'accent', 'danger'].flatMap((t) => ['wall', 'panel', 'accent-tint'].map((g) => [t, g])),
  ['ink', 'danger-tint'],
  ['mute', 'danger-tint'],
  ['on-ink', 'on'],
  ['on-ink', 'on-hover'],
  ['accent-ink', 'accent'],
  ['ok-ink', 'ok'],
]

// Tokens only some styles set: their own top bar, a hue per kind of block, and colors their skin draws with
const OPTIONAL_PAIRS = [
  ['bar-ink', 'bar'],
  ['bar-mute', 'bar'],
  ['bar-on-ink', 'bar-on'],
  ['bar-on-ink', 'bar-on-hover'],
  ...[1, 2, 3, 4, 5].flatMap((i) => [['on-ink', `hue-${i}`], [`hue-${i}`, 'wall'], [`hue-${i}`, 'accent-tint']]),
]
const isOptional = (token: string) => /^(bar|hue-|deco-)/.test(token)

const palettes = STYLES.flatMap((s) => [
  { name: `${s.id} light`, selector: `[data-style="${s.id}"]` },
  { name: `${s.id} dark`, selector: `[data-style="${s.id}"][data-theme="dark"]` },
])

describe.each(palettes)('palette: $name', ({ name, selector }) => {
  const c = colors(selector)

  it('defines every color token', () => {
    const required = Object.keys(c).filter((t) => !isOptional(t))
    expect(required.sort()).toEqual(Object.keys(colors('[data-style="gallery"]')).sort())
    const light = colors(`[data-style="${name.split(' ')[0]}"]`)
    expect(Object.keys(c).filter(isOptional)).toEqual(Object.keys(light).filter(isOptional))
  })

  it('keeps text at WCAG AA contrast', () => {
    const pairs = [...PAIRS, ...OPTIONAL_PAIRS.filter(([t, g]) => c[t] && c[g])]
    const failing = pairs.map(([t, g]) => ({ pair: `${t} on ${g}`, ratio: +contrast(c[t], c[g]).toFixed(2) })).filter((p) => !(p.ratio >= 4.5))
    expect(failing).toEqual([])
  })
})
