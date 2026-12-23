import { memo, useId, useMemo, type ReactElement } from 'react'
import { plateParts, type Cast, type Framing, type Landmark, type Look, type Medium, type Motif, type Palette, type SketchSpec, type SketchText } from '../core/sketch'

/*
 * Draws a SketchSpec as an SVG plate in a flat-vignette manner: a small scene of rounded, outline-free
 * shapes on the paper ground, a soft blob behind it and a floor line under it, with faceless people.
 * Every recipe is drawn the same way; its palette colors the clothes and objects, and its technique is
 * only a light layer of texture on top (misregistration, gouges, washes, pixels, highlights, grain).
 *
 * Each motif is drawn on a 100 × 90 stage with the floor at y = 80, then fitted into the plate.
 */

type Pt = [number, number]
type Col = number | 'sky' | 'ground' | 'paper' | 'ink' | Neutral
type Neutral = 'skin' | 'skin2' | 'tan' | 'hair' | 'hair2' | 'dark' | 'light' | 'blush' | 'mouth'
interface Shape {
  pts: Pt[]
  c: Col
  /** Drawn from an ellipse: clay gives it a highlight. */
  round?: boolean
  /** An open stroke (strings, wires, steam) instead of a filled shape. */
  line?: boolean
  alpha?: number
  /** A cast shadow on the floor: shaded by the style, never outlined. */
  soft?: boolean
  /** Stroke width of a line in stage units (faces); unset lines are hairlines. */
  w?: number
  /** Backdrop that may run past the plate: left out when a scene is fitted to its content. */
  bleed?: boolean
}
type Figures = SketchSpec['figures']

/** Skin, hair and furniture stay neutral so the recipe's colors read in clothes and objects. */
const NEUTRAL: Record<Neutral, string> = { skin: '#f2b9a6', skin2: '#a0616a', tan: '#cf9670', hair2: '#7a5640', hair: '#2f2e41', dark: '#3f3d56', light: '#e4e2df', blush: '#ee9488', mouth: '#b5524d' }

function rng(seed: number) {
  let a = seed || 1
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function ell(cx: number, cy: number, rx: number, ry = rx, from = 0, to = Math.PI * 2, n = 20): Pt[] {
  const pts: Pt[] = []
  const full = to - from >= Math.PI * 2 - 1e-6
  const steps = full ? n : Math.max(4, Math.round(n / 2))
  for (let i = 0; i < steps + (full ? 0 : 1); i++) {
    const t = from + ((to - from) * i) / steps
    pts.push([cx + rx * Math.cos(t), cy + ry * Math.sin(t)])
  }
  return pts
}

/** A polygon with each corner replaced by a short curve. */
function round(pts: Pt[], r: number, steps = 4): Pt[] {
  const out: Pt[] = []
  const n = pts.length
  for (let i = 0; i < n; i++) {
    const p0 = pts[(i - 1 + n) % n]
    const p1 = pts[i]
    const p2 = pts[(i + 1) % n]
    const d1 = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]) || 1
    const d2 = Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) || 1
    const k1 = Math.min(r, d1 / 2) / d1
    const k2 = Math.min(r, d2 / 2) / d2
    const a: Pt = [p1[0] + (p0[0] - p1[0]) * k1, p1[1] + (p0[1] - p1[1]) * k1]
    const b: Pt = [p1[0] + (p2[0] - p1[0]) * k2, p1[1] + (p2[1] - p1[1]) * k2]
    for (let s = 0; s <= steps; s++) {
      const t = s / steps
      const u = 1 - t
      out.push([u * u * a[0] + 2 * u * t * p1[0] + t * t * b[0], u * u * a[1] + 2 * u * t * p1[1] + t * t * b[1]])
    }
  }
  return out
}

const rect = (x: number, y: number, w: number, h: number): Pt[] => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]]
const rr = (x: number, y: number, w: number, h: number, r: number) => round(rect(x, y, w, h), r)
const S = (pts: Pt[], c: Col, alpha?: number): Shape => ({ pts, c, alpha })
const E = (cx: number, cy: number, rx: number, ry: number, c: Col): Shape => ({ pts: ell(cx, cy, rx, ry), c, round: true })
const L = (pts: Pt[], w?: number): Shape => ({ pts, c: 'ink', line: true, w })

/** A thick, round-ended bar from a to b: a raised arm, a stem. */
function bar(a: Pt, b: Pt, w: number): Pt[] {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1
  const nx = (-(b[1] - a[1]) / l) * (w / 2)
  const ny = ((b[0] - a[0]) / l) * (w / 2)
  return round([[a[0] + nx, a[1] + ny], [b[0] + nx, b[1] + ny], [b[0] - nx, b[1] - ny], [a[0] - nx, a[1] - ny]], w * 0.45)
}

function sag(a: Pt, b: Pt, dip: number, n = 12): Pt[] {
  const pts: Pt[] = []
  for (let i = 0; i <= n; i++) {
    const t = i / n
    pts.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t + dip * 4 * t * (1 - t)])
  }
  return pts
}

/** A lens-shaped leaf (or flame) from its base, pointing at angle a. */
function leaf(x: number, y: number, len: number, a: number, c: Col): Shape {
  const ux = Math.cos(a)
  const uy = Math.sin(a)
  const w = len * 0.3
  const pts: Pt[] = []
  for (let i = 0; i <= 8; i++) {
    const t = i / 8
    const d = (Math.sin(Math.PI * t) * w) / 2
    pts.push([x + ux * len * t - uy * d, y + uy * len * t + ux * d])
  }
  for (let i = 7; i > 0; i--) {
    const t = i / 8
    const d = (Math.sin(Math.PI * t) * w) / 2
    pts.push([x + ux * len * t + uy * d, y + uy * len * t - ux * d])
  }
  return { pts, c }
}

function plant(x: number, floor: number, size: number, pot: Col, leaves: Col): Shape[] {
  const pw = size * 0.42
  const ph = size * 0.32
  const out = [-2.35, -1.95, -1.57, -1.2, -0.8].map((a, i) => leaf(x, floor - ph, size * (i === 2 ? 0.95 : 0.72), a, leaves))
  out.push(S(round([[x - pw / 2, floor - ph], [x + pw / 2, floor - ph], [x + pw * 0.36, floor], [x - pw * 0.36, floor]], 0.6), pot))
  return out
}

function heart(cx: number, cy: number, size: number, c: Col): Shape {
  const pts: Pt[] = []
  for (let i = 0; i < 28; i++) {
    const t = (i / 28) * Math.PI * 2
    const x = 16 * Math.sin(t) ** 3
    const y = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t))
    pts.push([cx + (x * size) / 16, cy + (y * size) / 16])
  }
  return { pts, c }
}

/** A map pin: a circle drawn down to a point, with a hole. */
function pin(cx: number, cy: number, r: number, c: Col): Shape[] {
  const arc = ell(cx, cy, r, r, Math.PI / 2 + 0.6, Math.PI / 2 - 0.6 + Math.PI * 2, 24)
  return [S([[cx, cy + r * 2.1], ...arc], c), E(cx, cy, r * 0.4, r * 0.4, 'paper')]
}

/** A soft, slightly irregular blob behind the scene. */
function blob(cx: number, cy: number, rx: number, ry: number, r: () => number): Shape {
  const p = r() * Math.PI * 2
  const pts: Pt[] = []
  for (let i = 0; i < 32; i++) {
    const t = (i / 32) * Math.PI * 2
    const k = 1 + 0.05 * Math.sin(3 * t + p) + 0.03 * Math.sin(5 * t + p * 2)
    pts.push([cx + rx * k * Math.cos(t), cy + ry * k * Math.sin(t)])
  }
  return { pts, c: 'sky' }
}

/** Closed, smiling eyes: two small upturned arcs. */
const smile = (x: number, y: number, gap: number, size: number, w: number) => [
  L(sag([x - gap - size, y], [x - gap, y], -size * 0.5, 6), w),
  L(sag([x + gap, y], [x + gap + size, y], -size * 0.5, 6), w),
]

type Hair = 'short' | 'long' | 'bun' | 'tuft'

interface Who {
  hair: Hair
  /** Hair color; dark by default. */
  hairCol?: Col
  skin?: Col
  /** A nose line and an open smile, for grown-ups drawn large enough to carry them. */
  grown?: boolean
}

/**
 * A head with a face: closed smiling eyes, blush, a small or open mouth, and a nose line on grown-ups.
 * Faces stay a few strokes so they read as warmth, not as anyone in particular.
 */
function head(cx: number, cy: number, r: number, who: Who): Shape[] {
  const hc = who.hairCol ?? 'hair'
  const skin = who.skin ?? 'skin'
  const out: Shape[] = []
  if (who.hair === 'long') out.push(S(rr(cx - 1.15 * r, cy - 0.6 * r, 2.3 * r, 2.4 * r, 0.9 * r), hc))
  if (who.grown && r > 5) out.push(E(cx - 0.95 * r, cy + 0.21 * r, 0.22 * r, 0.28 * r, skin))
  out.push(E(cx, cy, r, 1.08 * r, skin))
  if (who.hair === 'short')
    out.push(S([...ell(cx, cy - 0.17 * r, 1.075 * r, 1.03 * r, Math.PI, Math.PI * 2, 16), [cx + 1.07 * r, cy + 0.08 * r], [cx + 0.87 * r, cy - 0.22 * r], [cx + 0.42 * r, cy - 0.27 * r], [cx - 0.08 * r, cy - 0.4 * r], [cx - 0.53 * r, cy - 0.22 * r], [cx - 0.75 * r, cy + 0.08 * r], [cx - 0.85 * r, cy + 0.45 * r], [cx - 1.05 * r, cy + 0.33 * r]], hc))
  else if (who.hair === 'long')
    out.push(S([...ell(cx, cy - 0.1 * r, 1.1 * r, r, Math.PI, Math.PI * 2, 16), [cx + 1.1 * r, cy + 0.3 * r], [cx + 0.5 * r, cy - 0.35 * r], [cx, cy - 0.55 * r], [cx - 0.5 * r, cy - 0.35 * r], [cx - 1.1 * r, cy + 0.3 * r]], hc))
  else {
    out.push(S(ell(cx, cy - 0.18 * r, 1.05 * r, 0.9 * r, Math.PI * 0.95, Math.PI * 2.05, 14), hc))
    out.push(who.hair === 'bun' ? E(cx + 0.1 * r, cy - 1.15 * r, 0.42 * r, 0.42 * r, hc) : E(cx + 0.12 * r, cy - 1.02 * r, 0.25 * r, 0.25 * r, hc))
  }
  out.push(...smile(cx, cy + 0.17 * r, 0.21 * r, 0.29 * r, Math.max(0.3, 0.058 * r)))
  out.push(E(cx - 0.55 * r, cy + 0.53 * r, 0.19 * r, 0.12 * r, 'blush'), E(cx + 0.57 * r, cy + 0.53 * r, 0.19 * r, 0.12 * r, 'blush'))
  if (who.grown && r > 5) {
    out.push(L([[cx + 0.07 * r, cy + 0.3 * r], [cx + 0.17 * r, cy + 0.55 * r], [cx + 0.05 * r, cy + 0.6 * r]], 0.042 * r))
    out.push(S(ell(cx + 0.03 * r, cy + 0.77 * r, 0.25 * r, 0.2 * r, 0, Math.PI, 10), 'mouth'))
  } else out.push(E(cx, cy + 0.68 * r, 0.16 * r, 0.13 * r, 'mouth'))
  return out
}

/** Half-length: rounded shoulders that run off the bottom edge, a neck, a round collar and the head. */
function bust(cx: number, cy: number, r: number, shirt: Col, who: Who): Shape[] {
  const skin = who.skin ?? 'skin'
  const out: Shape[] = [
    S(round([[cx - 2.85 * r, 92], [cx - 2.7 * r, cy + 2.75 * r], [cx - 1.85 * r, cy + 1.83 * r], [cx, cy + 1.5 * r], [cx + 1.67 * r, cy + 1.75 * r], [cx + 2.67 * r, cy + 2.5 * r], [cx + 3 * r, 92]], 0.75 * r), shirt),
    S(rect(cx - 0.33 * r, cy + 0.8 * r, 0.67 * r, 0.86 * r), skin),
    E(cx - 0.3 * r, cy + 1.63 * r, 0.42 * r, 0.22 * r, 'paper'),
    E(cx + 0.33 * r, cy + 1.63 * r, 0.42 * r, 0.22 * r, 'paper'),
  ]
  // Long hair falls behind the shoulders, so it goes under them.
  return who.hair === 'long' ? [...head(cx, cy, r, who).slice(0, 1), ...out, ...head(cx, cy, r, who).slice(1)] : [...out, ...head(cx, cy, r, who)]
}

type Arm = Pt | 'down' | 'wave'

/** Where a standing figure's head, shoulders and hips fall. */
function frame(foot: number, h: number, fig: Figures, kid: boolean) {
  const r = h * (kid ? 0.15 : 0.115) * (fig === 'plain' ? 1 : 1.22)
  const hy = foot - h + r
  return { r, hy, sy: hy + r * 1.05, hip: foot - h * 0.42, sw: h * 0.24 }
}

/** Where an arm ends: hanging, waving, or reaching for a point. */
function handAt(cx: number, foot: number, h: number, fig: Figures, kid: boolean, arm: Arm, side: -1 | 1): Pt {
  const { sy, hip, sw } = frame(foot, h, fig, kid)
  if (arm === 'down') return [cx + side * (sw / 2 + h * 0.028), hip + h * 0.05]
  if (arm === 'wave') return [cx + side * (sw / 2 + h * 0.12), sy - h * 0.12]
  return arm
}

/** Full-length, feet at `foot`: legs, rounded body, arms that hang, wave or reach for a hand at a point. */
function figure(cx: number, foot: number, h: number, shirt: Col, who: Who, fig: Figures, kid = false, arms: [Arm, Arm] = ['down', 'down']): Shape[] {
  const { r, hy, sy, hip, sw } = frame(foot, h, fig, kid)
  const hw = h * 0.2
  const lw = h * 0.085
  const aw = h * 0.07
  const face = head(cx, hy, r, who)
  // Long hair hangs behind the body, so it is drawn first.
  const behind = who.hair === 'long' ? face.splice(0, 1) : []
  const out: Shape[] = [{ ...E(cx, foot + 0.4, hw * 0.85, 1.1, 'light'), soft: true }, ...behind]
  for (const side of [-1, 1]) out.push(S(bar([cx + side * hw * 0.25, hip - 1], [cx + side * hw * 0.25, foot - 1], lw), kid ? 'dark' : 'hair'), E(cx + side * hw * 0.3, foot - 0.6, lw * 0.75, lw * 0.4, 'dark'))
  out.push(S(round([[cx - sw / 2, sy], [cx + sw / 2, sy], [cx + hw / 2, hip + 1], [cx - hw / 2, hip + 1]], h * 0.06), shirt))
  arms.forEach((arm, i) => {
    const side = i ? 1 : -1
    const from: Pt = [cx + side * sw * 0.42, sy + aw * 0.6]
    const to = handAt(cx, foot, h, fig, kid, arm, side)
    out.push(S(bar(from, to, aw), shirt), E(to[0], to[1], aw * 0.62, aw * 0.62, who.skin ?? 'skin'))
  })
  out.push(S(rect(cx - r * 0.3, hy + r * 0.8, r * 0.6, sy - hy - r * 0.6), who.skin ?? 'skin'), ...face)
  return out
}

/** A dog's face, front on: floppy ears, eyes, muzzle, nose and tongue. */
function dogHead(cx: number, cy: number, r: number): Shape[] {
  return [
    E(cx, cy, r, 0.9 * r, 1),
    leaf(cx - 0.73 * r, cy - 0.62 * r, 1.22 * r, 1.95, 'skin2'),
    leaf(cx + 0.73 * r, cy - 0.62 * r, 1.22 * r, 1.19, 'skin2'),
    E(cx, cy + 0.5 * r, 0.56 * r, 0.41 * r, 'light'),
    E(cx, cy + 0.86 * r, 0.16 * r, 0.2 * r, 'mouth'),
    E(cx, cy + 0.28 * r, 0.2 * r, 0.15 * r, 'hair'),
    E(cx - 0.39 * r, cy - 0.18 * r, 0.115 * r, 0.127 * r, 'hair'),
    E(cx + 0.39 * r, cy - 0.18 * r, 0.115 * r, 0.127 * r, 'hair'),
  ]
}

/** A dog sitting on the floor, `s` tall to the top of its head. */
function dogSitting(cx: number, floor: number, s: number): Shape[] {
  return [
    { ...E(cx, floor + 0.4, s * 0.45, 1, 'light'), soft: true },
    leaf(cx + s * 0.36, floor - s * 0.18, s * 0.42, -0.7, 1),
    E(cx, floor - s * 0.3, s * 0.36, s * 0.3, 1),
    E(cx, floor - s * 0.42, s * 0.2, s * 0.24, 'light'),
    S(bar([cx - s * 0.13, floor - s * 0.38], [cx - s * 0.13, floor - s * 0.04], s * 0.1), 1),
    S(bar([cx + s * 0.13, floor - s * 0.38], [cx + s * 0.13, floor - s * 0.04], s * 0.1), 1),
    ...dogHead(cx, floor - s * 0.74, s * 0.27),
  ]
}

const hearts = (x: number, y: number) => [heart(x, y + 8, 3.2, 0), heart(x + 8, y, 2.2, 3)]

/**
 * The portrait (肖像): who is in it and how much of them follows the recipe's 人物, 寵物 and 取景 options.
 * Half-length scenes are cropped at the bottom edge; full-length ones stand on soft shadows.
 */
function portrait(s: SketchSpec): Shape[] {
  const { count, crop, pet, bond } = s.cast
  const fig = s.figures
  const out: Shape[] = []
  const people = count !== 'none'
  if (pet === 'lead') {
    if (crop === 'half') {
      out.push(E(48, 92, 27, 21, 1), E(48, 84, 11, 10, 'light'), ...dogHead(48, 50, 20))
      // A hand comes in from the edge to scratch its head.
      if (people) out.push(S(bar([104, 8], [90, 16], 10), 0), S(bar([94, 14], [61, 29], 7.5), 'skin'), E(59, 30.5, 5, 4.2, 'skin'), L([[56.4, 28.4], [59.6, 29.6]], 0.45), L([[55.8, 31], [59, 31.6]], 0.45))
      out.push(...hearts(14, 24))
    } else {
      out.push(...dogSitting(44, 84, 58))
      // A collar and a lead running to a hand at the edge: someone is walking it.
      if (people) out.push(S(round([[36, 57], [52, 57], [52, 60.2], [36, 60.2]], 1.5), 0), L(sag([50, 59.5], [88, 30], 6, 12), 0.6), S(bar([102, 24], [91, 30], 6), 0), E(89.6, 30.6, 3, 3.2, 'skin'))
      out.push(E(80, 81, 4, 4, 3), ...hearts(12, 18))
    }
    return out
  }
  const grown: Who = { hair: 'short', grown: true }
  const pair = count === 'pair' || count === 'default'
  const scene = crop === 'half' ? halfScene : fullScene
  out.push(...scene(count === 'solo' ? 'solo' : pair ? 'pair' : 'group', bond, grown, fig))
  if (pet === 'with') {
    if (crop === 'half') out.push(E(17, 88, 10.5, 7.5, 1), ...dogHead(17, 72.5, 8.2))
    else out.push(...(count === 'group' ? dogSitting(47, 87, 17) : dogSitting(count === 'solo' ? 76 : 80, 84, 24)))
  }
  return out
}

/** Four-pointed sparkles: the friends' accent, where family and couples get hearts. */
function sparkles(x: number, y: number): Shape[] {
  const star = (cx: number, cy: number, r: number, c: Col): Shape => ({
    pts: Array.from({ length: 8 }, (_, i) => {
      const a = (i * Math.PI) / 4 - Math.PI / 2
      const d = i % 2 ? r * 0.28 : r
      return [cx + d * Math.cos(a), cy + d * Math.sin(a)] as Pt
    }),
    c,
  })
  return [star(x, y + 8, 3.4, 1), star(x + 8, y, 2.4, 3), star(x + 3, y - 6, 1.6, 0)]
}

const accent = (bond: Cast['bond'], x: number, y: number) => (bond === 'friends' ? sparkles(x, y) : hearts(x, y))

/** A forearm raised in front of the body, hand making a V. */
function peace(x: number, base: number, top: number, sleeve: Col): Shape[] {
  return [
    S(bar([x - 1, 92], [x, base], 7), sleeve),
    S(bar([x, base + 2], [x + 0.4, top], 5.6), 'skin'),
    S(bar([x - 0.8, top + 1], [x - 2.6, top - 7], 1.7), 'skin'),
    S(bar([x + 1.2, top + 1], [x + 3, top - 7], 1.7), 'skin'),
    E(x + 0.2, top + 0.6, 3, 2.8, 'skin'),
  ]
}

type Many = 'solo' | 'pair' | 'group'

function halfScene(many: Many, bond: Cast['bond'], grown: Who): Shape[] {
  const out: Shape[] = []
  if (many === 'solo') {
    out.push(...bust(47, 34, 12.5, 0, { hair: 'long', grown: true }))
    out.push(S(bar([70, 92], [72, 62], 8), 0), S(bar([72, 64], [73, 52], 6.4), 'skin'), E(73.2, 49.6, 3.8, 4.2, 'skin'), ...hearts(78, 20))
  } else if (many === 'group') {
    if (bond === 'friends') {
      // Three friends of an age, the middle one a step forward.
      out.push(...bust(22, 32, 10, 3, { hair: 'bun', grown: true }), ...bust(76, 31, 10, 2, { hair: 'short', hairCol: 'hair2', skin: 'tan', grown: true }))
      out.push(...bust(49, 38, 10.6, 0, { hair: 'long', grown: true }), ...sparkles(44, 4))
    } else {
      out.push(...bust(28, 31, 10.5, 0, { hair: 'long', grown: true }), ...bust(68, 29, 11, 3, { ...grown, hairCol: 'hair2' }))
      out.push(...bust(48, 52, 8.4, 2, { hair: 'tuft', skin: 'tan' }), ...hearts(44, 2))
    }
  } else if (bond === 'couple') {
    // Heads leaning in, nearly touching.
    out.push(...bust(63, 31, 12, 3, { ...grown, hairCol: 'hair2' }), ...bust(37, 35, 11.4, 0, { hair: 'long', grown: true }))
    out.push(heart(50, 15, 3.6, 0))
  } else if (bond === 'friends') {
    // One throws an arm over the other's shoulder; the other makes a V.
    out.push(...bust(66, 34, 11.4, 0, { hair: 'short', skin: 'tan', hairCol: 'hair2', grown: true }), ...bust(33, 33, 11.4, 3, { hair: 'bun', grown: true }))
    out.push(S(bar([42, 62], [74, 55], 6.4), 3), E(75.4, 55, 3.3, 3, 'tan'))
    out.push(...peace(79, 70, 50, 0), ...sparkles(12, 14))
  } else {
    // Family: an adult holds a child, who reaches for their cheek.
    out.push(...bust(42, 33, 12, 0, grown))
    out.push(S(bar([60, 66], [57.5, 76], 4.4), 'dark'), S(bar([66.5, 66], [66.5, 77], 4.4), 'dark'))
    out.push(S(round([[55, 53], [71, 53], [73.5, 69], [53.5, 69]], 4), 2), S(bar([57.5, 56.5], [50.6, 46.6], 3.6), 2), E(50, 45.8, 2.1, 2.1, 'skin'))
    out.push(...head(64, 43, 8, { hair: 'tuft' }))
    out.push(S(bar([78, 73], [55, 72], 7.6), 'skin'), E(55, 71.6, 3.6, 3.4, 'skin'), L([[52.6, 70.4], [55.2, 70.9]], 0.4), L([[52.4, 72.6], [55, 72.8]], 0.4))
    out.push(...hearts(77, 23))
  }
  return out
}

function fullScene(many: Many, bond: Cast['bond'], grown: Who, fig: Figures): Shape[] {
  const floor = 84
  const out: Shape[] = []
  if (many === 'solo') {
    out.push(...figure(44, floor, 66, 0, { hair: 'long', grown: true }, fig, false, ['down', 'wave']), ...hearts(70, 18))
  } else if (many === 'group') {
    if (bond === 'friends') {
      out.push(...figure(21, floor, 62, 3, { hair: 'bun', grown: true }, fig, false, ['wave', [34, 58]]))
      out.push(...figure(49, floor, 64, 0, { hair: 'long', grown: true }, fig, false, [[34, 58], [63, 58]]))
      out.push(...figure(76, floor, 62, 2, { hair: 'short', hairCol: 'hair2', skin: 'tan', grown: true }, fig, false, [[63, 58], 'wave']), ...sparkles(46, 6))
    } else {
      out.push(...figure(17, floor, 60, 0, { hair: 'long', grown: true }, fig, false, ['down', [28, 60]]))
      out.push(...figure(76, floor, 64, 3, { ...grown, hairCol: 'hair2' }, fig, false, [[63.5, 58], 'down']))
      out.push(...figure(37, floor, 38, 2, { hair: 'tuft', skin: 'tan' }, fig, true, [[28, 60], [46.5, 63]]))
      out.push(...figure(55, floor, 42, 1, { hair: 'bun' }, fig, true, [[46.5, 63], [63.5, 58]]), ...hearts(40, 8))
    }
  } else if (bond === 'family') {
    out.push(...figure(34, floor, 64, 0, grown, fig, false, ['down', [50, 60]]))
    out.push(...figure(60, floor, 40, 2, { hair: 'tuft' }, fig, true, [[50, 60], 'wave']), ...hearts(74, 16))
  } else {
    // Couples hold hands; friends link arms and wave with the other.
    const outer: Arm = bond === 'friends' ? 'wave' : 'down'
    out.push(...figure(36, floor, 64, 0, { hair: 'long', grown: true }, fig, false, [outer, [50, 58]]))
    out.push(...figure(64, floor, 67, 3, { ...grown, hairCol: 'hair2', skin: bond === 'friends' ? 'tan' : 'skin' }, fig, false, [[50, 58], outer]))
    out.push(...accent(bond, 46, 8))
  }
  return out
}

const CREW: { who: Who; shirt: Col }[] = [
  { who: { hair: 'short', grown: true }, shirt: 0 },
  { who: { hair: 'long', grown: true }, shirt: 3 },
  { who: { hair: 'bun', grown: true, skin: 'tan' }, shirt: 2 },
  { who: { hair: 'short', hairCol: 'hair2', grown: true }, shirt: 1 },
]

/** How many people a scene shows, from the 人物 options: `fallback` when none is picked, none for 無人物. */
const headcount = (s: SketchSpec, fallback = 1) => ({ none: 0, solo: 1, default: fallback, pair: 2, group: 3 })[s.cast.count]

/**
 * People standing together and holding hands, centered on `cx`. In a family every second figure is a child;
 * friends wave with their outer arms. Returns the shapes and each head, for hats and such.
 */
function together(n: number, bond: Cast['bond'], cx: number, floor: number, h: number, fig: Figures, outer: [Arm, Arm] = ['down', 'down']) {
  const kid = (i: number) => bond === 'family' && n > 1 && i % 2 === 1
  const hs = Array.from({ length: n }, (_, i) => (kid(i) ? h * 0.62 : h))
  const xs = hs.map((_, i) => cx + (i - (n - 1) / 2) * h * 0.4)
  const holds = xs.slice(1).map((x, i) => [(xs[i] + x) / 2, floor - Math.min(hs[i], hs[i + 1]) * 0.4] as Pt)
  const ends: [Arm, Arm] = bond === 'friends' && n > 1 ? ['wave', 'wave'] : outer
  const shapes: Shape[] = []
  const heads: { x: number; y: number; r: number }[] = []
  xs.forEach((x, i) => {
    const arms: [Arm, Arm] = [i ? holds[i - 1] : ends[0], i < n - 1 ? holds[i] : ends[1]]
    const crew = CREW[i % CREW.length]
    shapes.push(...figure(x, floor, hs[i], crew.shirt, kid(i) ? { hair: 'tuft' } : crew.who, fig, kid(i), arms))
    const { r, hy } = frame(floor, hs[i], fig, kid(i))
    heads.push({ x, y: hy, r })
  })
  const left = n ? handAt(xs[0], floor, hs[0], fig, kid(0), ends[0], -1) : ([cx, floor - h * 0.5] as Pt)
  return { shapes, heads, left }
}

/** Half-width of a lattice tower (Eiffel, Tokyo) at height y: a curved taper from wide feet to a needle. */
function towerHalf(y: number) {
  const prof: Pt[] = [[14, 0.6], [22, 1.4], [38, 4], [50, 6.2], [62, 8.4], [80, 13.5]]
  for (let i = 1; i < prof.length; i++) {
    const [y0, w0] = prof[i - 1]
    const [y1, w1] = prof[i]
    if (y <= y1) return w0 + ((w1 - w0) * (y - y0)) / (y1 - y0)
  }
  return prof[prof.length - 1][1]
}

/** The tower between two heights, following its taper. */
function slab(cx: number, top: number, bottom: number, half = towerHalf): Pt[] {
  return [[cx - half(bottom), bottom], [cx - half(top), top], [cx + half(top), top], [cx + half(bottom), bottom]]
}

/** A lattice tower on four legs with an arch between them. */
function latticeTower(cx: number, c: Col, bands: boolean): Shape[] {
  const out: Shape[] = [S(slab(cx, 14, 50), c), S(slab(cx, 50, 63), c)]
  const arch = (from: number, to: number) => ell(cx, 80, 6.6, 12.5, from, to, 12)
  out.push(S([[cx - towerHalf(80), 80], [cx - towerHalf(63), 63], [cx, 63], ...arch(Math.PI, Math.PI * 1.5).reverse()], c))
  out.push(S([[cx, 63], [cx + towerHalf(63), 63], [cx + towerHalf(80), 80], ...arch(Math.PI * 1.5, Math.PI * 2).reverse()], c))
  if (bands) for (const [a, b] of [[27, 30], [42, 45], [55, 58]]) out.push(S(slab(cx, a, b), 'paper', 0.9))
  out.push(S(rr(cx - 9.4, 61.6, 18.8, 2, 0.5), 'dark'), S(rr(cx - 7, 48.8, 14, 1.8, 0.5), 'dark'), S(rr(cx - 2.6, 36.8, 5.2, 1.4, 0.4), 'dark'))
  out.push(L([[cx, 14], [cx, 8]], 0.5))
  return out
}

/** Each landmark stands on the floor centered on cx, and says where the pin goes. */
function landmark(which: Landmark, cx: number): { shapes: Shape[]; pin: Pt } {
  const out: Shape[] = []
  switch (which) {
    case 'eiffel':
      return { shapes: latticeTower(cx, 3, false), pin: [cx + 14, 20] }
    case 'tokyo':
      return { shapes: latticeTower(cx, 0, true), pin: [cx + 14, 20] }
    case 'bigben': {
      out.push(S(rect(cx - 5, 40, 10, 40), 2), S(rr(cx - 5.8, 28.6, 11.6, 12, 0.5), 2), S(rect(cx - 4.4, 22.6, 8.8, 6.2), 2))
      for (const x of [-2.6, -0.6, 1.4]) out.push(S(rect(cx + x, 44, 1.2, 32), 'paper', 0.55))
      out.push(S(round([[cx - 5, 23], [cx, 9.5], [cx + 5, 23]], 0.5), 'dark'), E(cx, 34.6, 3.8, 3.8, 'paper'))
      out.push(L([[cx, 34.6], [cx, 32]], 0.45), L([[cx, 34.6], [cx + 1.8, 35.4]], 0.45), L([[cx, 9.5], [cx, 6]], 0.4))
      return { shapes: out, pin: [cx + 13, 20] }
    }
    case 'taipei101': {
      out.push(S(rect(cx - 6, 66, 12, 14), 3))
      for (let i = 0; i < 8; i++) {
        const yb = 66 - i * 5.4
        out.push(S([[cx - 4.8, yb], [cx - 6.6, yb - 5.4], [cx + 6.6, yb - 5.4], [cx + 4.8, yb]], 3), S(rect(cx - 6.6, yb - 5.4, 13.2, 0.9), 'dark'))
      }
      out.push(S(rr(cx - 3.6, 15, 7.2, 8.4, 0.6), 3), S(rect(cx - 0.45, 5, 0.9, 10), 'dark'))
      return { shapes: out, pin: [cx + 14, 16] }
    }
    case 'pagoda': {
      out.push(S(rect(cx - 11, 77, 22, 3), 'light'))
      let y = 77
      for (let i = 0; i < 5; i++) {
        const bw = 11 - i * 1.4
        const rw = bw + 9 - i * 0.6
        out.push(S(rect(cx - bw / 2, y - 6, bw, 6), 0), S(rr(cx - 1, y - 4.6, 2, 3.2, 0.6), 'dark', 0.8))
        out.push(S(round([[cx - rw / 2, y - 5.2], [cx - rw / 2 + 2.6, y - 8], [cx + rw / 2 - 2.6, y - 8], [cx + rw / 2, y - 5.2], [cx, y - 6.4]], 0.6), 'dark'))
        y -= 8
      }
      out.push(S(rect(cx - 0.4, y - 12, 0.8, 12.5), 'dark'))
      for (const ry of [y - 3, y - 5.5, y - 8]) out.push(E(cx, ry, 1.6, 0.5, 'dark'))
      return { shapes: out, pin: [cx + 14, y - 2] }
    }
    case 'fuji':
      out.push(E(cx + 20, 24, 5.5, 5.5, 0), S(round([[cx - 34, 80], [cx - 8, 36], [cx + 8, 36], [cx + 34, 80]], 1.2), 3))
      out.push(S(round([[cx - 8, 36], [cx + 8, 36], [cx + 12.4, 43.6], [cx + 8, 41.4], [cx + 4.4, 45.8], [cx, 41.6], [cx - 4, 45], [cx - 8.4, 41.8], [cx - 12.2, 43.4]], 0.5), 'paper'))
      return { shapes: out, pin: [cx - 20, 24] }
    case 'colosseum': {
      const arc = ell(cx, 54, 26, 6, Math.PI, Math.PI * 2, 20)
      out.push(S([...arc, [cx + 26, 80], [cx - 26, 80]], 1))
      for (const [i, yr] of [55.4, 63, 70.6].entries()) {
        for (let x = cx - 23 + (i % 2) * 1.2; x < cx + 22; x += 4.6) out.push(S(round(rect(x, yr + 1.6, 2.6, 4.8), 1), 'dark', 0.75))
        out.push(S(rect(cx - 26, yr + 7, 52, 0.8), 'light', 0.8))
      }
      return { shapes: out, pin: [cx, 34] }
    }
    case 'opera': {
      // Pale shells read against any sky only with their ridge drawn.
      const sail = (x0: number, w: number, h: number, c: Col) => {
        const edge = ell(x0 + w, 72, w, h, Math.PI, Math.PI * 1.5, 12)
        return [S([...edge, [x0 + w, 72]], c), L([...edge, [x0 + w, 72]], 0.35)]
      }
      out.push(S(rr(cx - 28, 71.4, 56, 8.6, 0.8), 2))
      for (const [x, w, h, c] of [[-22, 10, 14, 'light'], [-15, 12, 21, 'paper'], [-7, 13, 26, 'light'], [6, 9, 12, 'paper'], [12, 10, 17, 'light'], [19, 8, 11, 'paper']] as const)
        out.push(...sail(cx + x, w, h, c))
      return { shapes: out, pin: [cx + 16, 34] }
    }
    case 'pyramids':
      out.push(E(cx + 22, 22, 5, 5, 0))
      out.push(S(round([[cx - 28, 80], [cx - 4, 40], [cx + 20, 80]], 0.8), 'tan'), S([[cx - 4, 40], [cx + 20, 80], [cx + 2, 80]], 'dark', 0.22))
      out.push(S(round([[cx + 8, 80], [cx + 22, 56], [cx + 36, 80]], 0.6), 'tan'), S([[cx + 22, 56], [cx + 36, 80], [cx + 25, 80]], 'dark', 0.22))
      return { shapes: out, pin: [cx - 4, 26] }
    case 'seoul':
      // N Seoul Tower on Namsan: a slim shaft, a round observation deck and a striped mast on a green hill.
      out.push(S(round([[cx - 30, 80], [cx - 9, 64], [cx + 9, 64], [cx + 30, 80]], 2), 2))
      out.push(S(rect(cx - 1.2, 34, 2.4, 31), 1), S(rr(cx - 4.4, 28.6, 8.8, 6.2, 2.4), 1), S(rect(cx - 4.4, 30.8, 8.8, 1.3), 'paper', 0.9))
      out.push(S(rect(cx - 0.9, 20, 1.8, 9), 1), S(rect(cx - 0.35, 8, 0.7, 12.5), 'dark'), S(rect(cx - 0.6, 12, 1.2, 1.4), 0), S(rect(cx - 0.6, 16, 1.2, 1.4), 0))
      out.push(S(rr(cx - 5.4, 61, 10.8, 4.6, 0.8), 3))
      return { shapes: out, pin: [cx + 13, 20] }
    case 'marinabay': {
      // Marina Bay Sands: three towers, each split down the middle, under one long ship of a roof.
      for (const x of [-15, -3.5, 8]) {
        out.push(S([[cx + x, 80], [cx + x + 0.8, 38], [cx + x + 7, 38], [cx + x + 7.4, 80]], 3), S(rect(cx + x + 3.7, 40, 0.6, 38), 'paper', 0.8))
        for (let y = 44; y < 78; y += 5) out.push(S(rect(cx + x + 1.4, y, 5, 0.5), 'paper', 0.5))
      }
      out.push(S(round([[cx - 21, 35.6], [cx + 22, 34.4], [cx + 19.4, 38.4], [cx - 17.4, 38.8]], 0.6), 1))
      return { shapes: out, pin: [cx, 22] }
    }
    case 'liberty':
      // The Statue of Liberty: a stone pedestal, a robed figure, a crown of rays, a raised torch and a tablet.
      out.push(S(rect(cx - 9, 74, 18, 6), 'tan'), S(rect(cx - 6.4, 58, 12.8, 16), 'tan'), S(rr(cx - 7.6, 56.4, 15.2, 2, 0.4), 'tan'))
      out.push(S(rect(cx - 2.6, 62, 1.6, 8), 'dark', 0.35), S(rect(cx + 1, 62, 1.6, 8), 'dark', 0.35))
      out.push(S(round([[cx - 4.6, 56.4], [cx - 3.2, 40], [cx - 1.6, 36], [cx + 1.6, 36], [cx + 3.2, 40], [cx + 4.6, 56.4]], 0.8), 3))
      out.push(S(bar([cx + 2, 39], [cx + 5.6, 23], 2), 3), S(rr(cx - 6, 40.6, 2.8, 5, 0.4), 3))
      for (const a of [-2.6, -2.1, -1.57, -1.05, -0.55]) out.push(leaf(cx + Math.cos(a) * 1.6, 32.4 + Math.sin(a) * 1.6, 3, a, 3))
      out.push(E(cx, 33.2, 2, 2.3, 3), S(rect(cx + 4.6, 20.6, 2.2, 2.6), 3), leaf(cx + 5.7, 20.8, 4.4, -Math.PI / 2, 1))
      return { shapes: out, pin: [cx - 14, 22] }
  }
}

/** A street with no famous sight: four town buildings of different heights, windows, doors and one shop awning. */
function townRow(cx: number): { shapes: Shape[]; pin: Pt } {
  const out: Shape[] = []
  const houses: [number, number, number, Col][] = [
    [-28, 13, 42, 1],
    [-15, 12, 30, 3],
    [-3, 14, 46, 'tan'],
    [11, 17, 36, 2],
  ]
  for (const [dx, w, top, c] of houses) {
    const x = cx + dx
    out.push(S(rect(x, top, w, 80 - top), c), S(rect(x - 0.6, top - 1.4, w + 1.2, 1.6), 'dark', 0.75))
    const cols = w > 14 ? 3 : 2
    const gap = (w - cols * 2.6) / (cols + 1)
    for (let y = top + 4; y < 62; y += 7) for (let k = 0; k < cols; k++) out.push(S(rect(x + gap + k * (2.6 + gap), y, 2.6, 3.6), 'paper', 0.75))
    out.push(S(rect(x + w / 2 - 1.8, 71, 3.6, 9), 'dark', 0.7))
  }
  // A shop awning, striped, over the third building's door.
  const [ax, aw] = [cx - 3.8, 15.6]
  out.push(S(round([[ax, 65], [ax + aw, 65], [ax + aw - 0.6, 68.6], [ax + 0.6, 68.6]], 0.4), 0))
  for (let k = 1; k < 6; k += 2) out.push(S(rect(ax + (k * aw) / 6, 65, aw / 6, 3.6), 'paper', 0.85))
  return { shapes: out, pin: [cx + 4, 26] }
}

/**
 * The 風景 street: a famous landmark of the recipe's place (or a row of town buildings, for a place with none), a lamp post and a plant. Nobody is in it
 * unless the recipe picks 單人 / 雙人 / 多人 (a traveller with a suitcase, or a party), or 街上有路人.
 */
function street(s: SketchSpec): Shape[] {
  const fig = s.figures
  const sight = s.landmark ? landmark(s.landmark, 58) : townRow(58)
  // Inside 字母窗景's letters the street runs on as a panorama: town buildings either side of the sight, for every letter to frame.
  if (s.text?.kind === 'windows') sight.shapes.push(...townRow(-8).shapes, ...townRow(124).shapes)
  const xs = sight.shapes.flatMap((sh) => sh.pts.map(([x]) => x))
  const [left, right] = [Math.min(...xs), Math.max(...xs)]
  // People keep to the landmark's scale, so a pair never towers over the Opera House.
  const tall = 80 - Math.min(...sight.shapes.flatMap((sh) => sh.pts.map(([, y]) => y)))
  const h = Math.max(16, Math.min(40, tall * 0.55))
  const u = h / 40
  const lamp = left - 3
  // The ground runs past the plate on both sides, since the plate is fitted to the landmark, not the stage.
  const out: Shape[] = [...sight.shapes, { ...S(rect(-200, 79.6, 500, 0.8), 'ground'), bleed: true }, ...plant(right + 5, 80, 11, 'dark', 2)]
  // A lamp post at the corner of the square.
  out.push(S(rect(lamp - 0.4, 56, 0.9, 24), 'dark'), S(round([[lamp - 2, 56.6], [lamp + 1.8, 56.6], [lamp + 0.9, 53.6], [lamp - 1.1, 53.6]], 0.4), 'dark'), E(lamp, 57.6, 1.3, 1, 'light'))
  if (s.locals)
    [[left - 10, 1, 'bun'], [58 - 8, 3, 'short'], [58 + 9, 0, 'long'], [right + 12, 2, 'short']].forEach(([x, c, hair], i) =>
      out.push(...figure(x as number, 80, (18 + (i % 2) * 2) * Math.max(u, 0.7), c as number, { hair: hair as Hair, hairCol: i % 2 ? 'hair2' : 'hair' }, fig, false, i === 1 ? ['down', 'wave'] : ['down', 'down'])),
    )
  const n = headcount(s, 0)
  if (n === 1) {
    // A lone traveller left of the lamp, one hand on a suitcase.
    const px = lamp - 18 * u
    const top = 80 - 13 * u
    out.push(S(rr(px + 7.5 * u, top, 7 * u, 12.6 * u, 1.4 * u), 1), L([[px + 9.5 * u, top], [px + 9.5 * u, top - 2.4 * u], [px + 12.5 * u, top - 2.4 * u], [px + 12.5 * u, top]], 0.5))
    out.push(...together(1, s.cast.bond, px, 80, 42 * u, fig, ['down', [px + 11 * u, top - 2.4 * u]]).shapes)
  } else if (n) out.push(...together(n, s.cast.bond, lamp - (11 + (n - 1) * 8) * u, 80, h, fig).shapes)
  out.push(...pin(sight.pin[0], sight.pin[1], 4, 0))
  return out
}

/** The 風景 view: Mount Fuji with clouds on its flank, a near hill of pines, and small travellers at the foot when picked. */
function mountains(s: SketchSpec): Shape[] {
  const out: Shape[] = [E(82, 20, 6.5, 6.5, 1)]
  // Mount Fuji: a wide cone with a flat crater and a snowcap running down in drips.
  out.push(S(round([[2, 80], [44, 26], [60, 26], [98, 80]], 1.5), 0))
  out.push(S(round([[44, 26], [60, 26], [67, 36], [63, 33.6], [59.5, 38.6], [55.2, 34], [51, 38.2], [46.6, 33.8], [36.4, 36]], 0.5), 'paper'))
  // Bands of cloud across its flank.
  out.push(S(rr(14, 56, 34, 3.6, 1.8), 'paper', 0.9), S(rr(54, 49, 26, 3.2, 1.6), 'paper', 0.9))
  // A near hill with pines.
  out.push(S(round([[52, 80], [78, 66], [100, 64], [100, 80]], 2), 3))
  for (const x of [80, 87, 93]) out.push(S(round([[x - 3.2, 66], [x, 53], [x + 3.2, 66]], 0.5), 'dark'))
  out.push(S(rect(0, 79.6, 100, 0.8), 'ground'))
  const n = headcount(s, 0)
  if (n) out.push(...together(n, s.cast.bond, 16 + (n - 1) * 3, 80, 26, s.figures).shapes)
  return out
}

/** 物品, an everyday desk: a window and its plant, someone at a laptop, a mug, a sleeping cat. */
function desk(s: SketchSpec): Shape[] {
  const out: Shape[] = [S(rr(8, 12, 24, 27, 1), 3, 0.9), S(rect(19.4, 12, 1.2, 27), 'paper'), S(rect(8, 25.4, 24, 1.2), 'paper'), S(rr(6, 39, 28, 1.8, 0.6), 'light')]
  out.push(...plant(25, 39, 10, 4, 2), S(rect(0, 79.6, 100, 0.8), 'ground'))
  out.push(S(rr(55, 37, 15, 25, 3), 1), S(rect(61, 62, 3, 18), 'dark'))
  if (headcount(s)) {
    const face = head(62.5, 33.5, 6.6, { hair: 'long', grown: true })
    out.push(face[0], S(round([[54.5, 58], [56.5, 45], [62.5, 42.5], [68.5, 45], [70.5, 58]], 3), 0), S(rect(61.3, 38.5, 2.4, 5), 'skin'), ...face.slice(1))
    out.push(S(bar([57, 46.5], [54.5, 55], 3), 0), S(bar([68, 46.5], [70.5, 55], 3), 0))
  }
  out.push(S(rr(53.5, 45, 18, 11.5, 0.8), 'light'), heart(62.5, 50.6, 1.8, 0))
  out.push(S(rr(30, 56.5, 64, 3, 0.8), 'dark'), S(rect(33, 59, 1.6, 21), 'dark'), S(rect(89.4, 59, 1.6, 21), 'dark'))
  out.push(S(rr(79, 49.5, 5, 7, 0.8), 0), S(round([[84, 51], [86.2, 51], [86.2, 54.5], [84, 54.5]], 0.8), 0))
  out.push(L([[80.8, 47.5], [81.6, 45.5], [80.6, 43.5], [81.4, 41.5]]), L([[82.8, 47.5], [83.6, 45.5], [82.6, 43.5]]))
  // A cat asleep on the desk, curled, tail round.
  out.push(S(bar([47, 55.4], [50.6, 53], 1.6), 1), E(42.5, 53.4, 6.4, 3.2, 1), E(37.2, 53.4, 3.1, 2.9, 1))
  out.push(S(round([[35, 51.6], [35.5, 48.8], [37.3, 51]], 0.3), 1), S(round([[37.8, 51], [39.2, 48.8], [39.6, 51.6]], 0.3), 1))
  out.push(L(sag([35.8, 53.6], [37.4, 53.6], 0.6, 4), 0.3), S(rr(86, 53, 8, 3.4, 0.5), 2), S(rr(87, 49.8, 7, 3.2, 0.5), 4))
  return out
}

/** 物品 as a poster (and the retired 紀念日), a celebration: bunting, balloons, a cake on a table, and the party in hats. */
function party(s: SketchSpec): Shape[] {
  const out: Shape[] = []
  const wire = sag([4, 9], [96, 9], 6, 24)
  out.push(L(wire))
  for (let k = 0; k < 5; k++) {
    const [fx, fy] = wire[4 + k * 4]
    out.push(S(round([[fx - 2.6, fy], [fx + 2.6, fy], [fx, fy + 5.5]], 0.4), k))
  }
  out.push(S(rect(0, 79.6, 100, 0.8), 'ground'), S(rr(50, 62, 44, 3, 0.8), 'dark'), S(rect(53, 65, 1.6, 15), 'dark'), S(rect(88.4, 65, 1.6, 15), 'dark'))
  out.push(S(rr(58, 48, 28, 14, 1.5), 0), S(rr(58, 48, 28, 3.5, 1.5), 'paper'), S(rr(63, 38, 18, 10, 1.5), 4), S(rr(63, 38, 18, 2.8, 1.2), 'paper'))
  for (const x of [67, 72, 77]) out.push(S(rect(x - 0.6, 32, 1.2, 6), 3), leaf(x, 32, 4, -Math.PI / 2, 1))
  const n = headcount(s, 2)
  const crowd = together(n, s.cast.bond, n > 2 ? 26 : 22, 80, 44, s.figures, ['wave', 'down'])
  out.push(L(sag([11, 31.5], crowd.left, 2, 8)), L(sag([20, 25.5], crowd.left, 2, 8)), E(11, 24, 5.6, 7, 0), E(20, 18, 5.6, 7, 3))
  out.push(...crowd.shapes)
  // Party hats.
  crowd.heads.forEach(({ x, y, r }, i) => out.push(S(round([[x - r * 0.62, y - r * 0.78], [x + r * 0.15, y - r * 2.3], [x + r * 0.7, y - r * 0.7]], 0.3), (i + 1) % 4), E(x + r * 0.15, y - r * 2.3, r * 0.26, r * 0.26, 'paper')))
  return out
}

/** A five-pointed star. */
function star(cx: number, cy: number, size: number, c: Col): Shape {
  const pts: Pt[] = []
  for (let k = 0; k < 10; k++) {
    const a = -Math.PI / 2 + (k * Math.PI) / 5
    const d = k % 2 ? size * 0.45 : size
    pts.push([cx + Math.cos(a) * d, cy + Math.sin(a) * d])
  }
  return { pts: round(pts, size * 0.08, 2), c }
}

/**
 * 小塗鴉: little stars, squiggles, hearts, sparkles and dots in the margins of the stage. They are the style's,
 * not the scene's, so they never decide where a plate is fitted.
 */
function doodles(r: () => number): Shape[] {
  const spots: Pt[] = [[7, 9], [29, 4], [71, 5], [93, 11], [4, 34], [96, 31]]
  const out: Shape[] = []
  spots.forEach(([x, y], i) => {
    switch ((i + Math.floor(r() * 4)) % 4) {
      case 0:
        out.push(star(x, y, 3.2, 1))
        break
      case 1:
        out.push(L(Array.from({ length: 11 }, (_, k) => [x - 4 + k * 0.8, y + Math.sin(k * 1.3) * 1.1] as Pt), 0.45))
        break
      case 2:
        out.push(heart(x, y, 2.5, 0))
        break
      default:
        out.push(L([[x - 2.3, y], [x + 2.3, y]], 0.45), L([[x, y - 2.3], [x, y + 2.3]], 0.45))
    }
    out.push(E(x + 4.2, y + 3.2, 0.6, 0.6, 'ink'))
  })
  return out.map((sh) => ({ ...sh, bleed: true }))
}

/** Where the plate zooms in when the recipe asks for a close-up. */
const FOCUS: Record<Motif, Pt> = { street: [58, 50], landscape: [52, 42], people: [50, 46], pet: [66, 62], still: [62, 48], cake: [60, 50] }

function motif(m: Motif, s: SketchSpec, r: () => number, photo: boolean): Shape[] {
  // The portrait is a close, cropped embrace that needs no backdrop or floor.
  const out: Shape[] = photo || m === 'people' ? [] : [{ ...blob(50, 45, 46, 38, r), bleed: m === 'street' }]
  switch (m) {
    case 'street':
      out.push(...street(s))
      break
    case 'landscape':
      out.push(...mountains(s))
      break
    case 'people':
      out.push(...portrait(s))
      break
    case 'pet':
      // Recipes saved under the retired 寵物 occasion: the portrait with the animal as its subject.
      out.push(...portrait({ ...s, cast: { ...s.cast, pet: 'lead', crop: 'full' } }))
      break
    case 'still':
      out.push(...desk(s))
      break
    case 'cake':
      out.push(...party(s))
      break
  }
  return out
}

/** Mixes two #rrggbb colors; t = 0 gives a, 1 gives b. */
function mix(a: string, b: string, t: number) {
  const n = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16))
  const [x, y] = [n(a), n(b)]
  return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join('')
}

function color(c: Col, p: Palette) {
  if (typeof c === 'number') return p.colors[c % p.colors.length]
  if (c in NEUTRAL) return NEUTRAL[c as Neutral]
  return p[c as 'sky' | 'ground' | 'paper' | 'ink']
}

function path(pts: Pt[], r: () => number, wobble = 0, dx = 0, dy = 0, closed = true) {
  return (
    pts
      .map(([x, y], i) => {
        const jx = wobble ? (r() - 0.5) * 2 * wobble : 0
        const jy = wobble ? (r() - 0.5) * 2 * wobble : 0
        return `${i ? 'L' : 'M'}${(x + jx + dx).toFixed(2)} ${(y + jy + dy).toFixed(2)}`
      })
      .join('') + (closed ? 'Z' : '')
  )
}

const PHOTO_PALETTE = { colors: ['#9a6b55', '#5b6a78', '#c9a98a', '#465446', '#b9928f'], sky: '#c5cfd2', ground: '#8d8a78', paper: '#ddd7cc' }
const PHOTO_LOOKS: Look[] = ['film', 'flash', 'editorial', 'tilt', 'snapshot']

function inside([x, y]: Pt, pts: Pt[]) {
  let hit = false
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [xi, yi] = pts[i]
    const [xj, yj] = pts[j]
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) hit = !hit
  }
  return hit
}

/**
 * The scene sampled on a grid of `across` cells, one color per cell (the paper where nothing is drawn).
 * With `lines`, strokes mark their cells dark: a face stroke shrinks to one cell, longer strokes keep their length.
 */
function sampleGrid(shapes: Shape[], p: Palette, w: number, h: number, across: number, lines: boolean) {
  const b = w / across
  const cols = Math.ceil(w / b)
  const rows = Math.ceil(h / b)
  const grid: string[] = new Array(cols * rows).fill(p.paper)
  for (const sh of shapes) {
    if (sh.soft || sh.c === 'blush') continue
    if (sh.line) {
      if (!lines) continue
      const len = sh.pts.slice(1).reduce((sum, q, s) => sum + Math.hypot(q[0] - sh.pts[s][0], q[1] - sh.pts[s][1]), 0)
      const pts = sh.w && len < b * 3 ? [sh.pts[Math.floor(sh.pts.length / 2)]] : sh.pts
      for (let s = 0; s < pts.length; s++) {
        const [a, c] = [pts[Math.max(0, s - 1)], pts[s]]
        const n = Math.max(1, Math.ceil(Math.hypot(c[0] - a[0], c[1] - a[1]) / (b / 2)))
        for (let k = 0; k <= n; k++) {
          const [x, y] = [a[0] + ((c[0] - a[0]) * k) / n, a[1] + ((c[1] - a[1]) * k) / n]
          const [cx, cy] = [Math.floor(x / b), Math.floor(y / b)]
          if (cx >= 0 && cy >= 0 && cx < cols && cy < rows) grid[cy * cols + cx] = NEUTRAL.dark
        }
      }
      continue
    }
    const fill = color(sh.c, p)
    const xs = sh.pts.map((q) => q[0])
    const ys = sh.pts.map((q) => q[1])
    for (let cy = Math.max(0, Math.floor(Math.min(...ys) / b)); cy <= Math.min(rows - 1, Math.floor(Math.max(...ys) / b)); cy++)
      for (let cx = Math.max(0, Math.floor(Math.min(...xs) / b)); cx <= Math.min(cols - 1, Math.floor(Math.max(...xs) / b)); cx++)
        if (inside([(cx + 0.5) * b, (cy + 0.5) * b], sh.pts)) grid[cy * cols + cx] = fill
  }
  return { grid, cols, rows, b }
}

/** Pixel art: the scene sampled on a coarse grid, one flat color per cell, with no anti-aliasing. */
function pixelate(shapes: Shape[], p: Palette, w: number, h: number): ReactElement[] {
  const { grid, cols, rows, b } = sampleGrid(shapes, p, w, h, 40, true)
  // Runs of one color in a row become one rect.
  const out: ReactElement[] = []
  for (let cy = 0; cy < rows; cy++)
    for (let cx = 0; cx < cols; ) {
      const c = grid[cy * cols + cx]
      let end = cx + 1
      while (end < cols && grid[cy * cols + end] === c) end++
      out.push(<rect key={`${cx}-${cy}`} x={cx * b} y={cy * b} width={(end - cx) * b + 0.05} height={b + 0.05} fill={c} />)
      cx = end
    }
  return out
}

/**
 * 方格拼貼: the scene sampled on a coarser grid, each cell a separate square of tinted paper with a thin paper gap,
 * soft corners, a slight shift and its own tone. 邊緣消散 thins the squares out toward the edges and scatters a few beyond.
 */
function mosaic(shapes: Shape[], p: Palette, w: number, h: number, r: () => number, dissolve: boolean): ReactElement[] {
  const { grid, cols, rows, b } = sampleGrid(shapes, p, w, h, 34, false)
  const gap = b * 0.14
  const out: ReactElement[] = []
  for (let cy = 0; cy < rows; cy++)
    for (let cx = 0; cx < cols; cx++) {
      const c = grid[cy * cols + cx]
      // Draw every random number up front, so a cell keeps its wobble whether it shows or not.
      const [keep, jx, jy, tone, wash] = [r(), r(), r(), r(), r()]
      if (c === p.paper) continue
      if (dissolve) {
        // Distance from the plate's center, as an ellipse that reaches the edges at 1.
        const d = Math.hypot(((cx + 0.5) / cols - 0.5) / 0.5, ((cy + 0.5) / rows - 0.5) / 0.5)
        const chance = d < 0.72 ? 1 : d < 1.02 ? (1.02 - d) / 0.3 : 0.04
        if (keep > chance) continue
      }
      const size = b - gap
      const x = cx * b + gap / 2 + (jx - 0.5) * gap
      const y = cy * b + gap / 2 + (jy - 0.5) * gap
      const fill = tone < 0.5 ? mix(c, p.paper, tone * 0.3) : mix(c, '#000000', (tone - 0.5) * 0.12)
      out.push(
        <rect key={`${cx}-${cy}`} x={x} y={y} width={size} height={size} rx={size * 0.14} fill={fill} opacity={0.88 + wash * 0.12} />,
        // A darker wash pools along one side of the square.
        <rect key={`${cx}-${cy}w`} x={x} y={y + size * 0.55} width={size} height={size * 0.45} rx={size * 0.14} fill={mix(c, '#000000', 0.12)} opacity={0.18 + wash * 0.12} />,
      )
    }
  return out
}

/** Shapes that are ground, not things: they never take an outline. */
/** The part of a polygon right of x, cut along a straight line: a clean geometric shadow. */
function rightOf(pts: Pt[], x: number): Pt[] {
  const out: Pt[] = []
  pts.forEach((a, i) => {
    const b = pts[(i + 1) % pts.length]
    if (a[0] >= x) out.push(a)
    if (a[0] >= x !== b[0] >= x) out.push([x, a[1] + ((b[1] - a[1]) * (x - a[0])) / (b[0] - a[0])])
  })
  return out
}

const unlined = (sh: Shape) => sh.soft || sh.c === 'sky' || sh.c === 'ground' || sh.c === 'blush' || sh.c === 'mouth'

/**
 * Each main style has its own hand over the same shapes:
 * folk flat fills; picture book a wobbly ink line over offset fills; paper cover a broken pencil line over faint color;
 * riso two or three overprinted inks off register; ukiyo-e bold carved outlines and a graded sky; clay shaded, lit forms;
 * botanical a fine line over pooled washes; pixel a coarse grid; the photo styles a soft photograph with their own light.
 */
const GRAPHITE = '#4a4744'

/** The texture each medium leaves on the paper, as one filter over the whole drawn scene. */
function mediumFilter(m: Medium, fid: string, seed: number): ReactElement {
  const s = seed % 89
  switch (m) {
    case 'watercolor':
      // Wet edges wander and soften.
      return (
        <filter key="medium" id={fid} x="-5%" y="-5%" width="110%" height="110%">
          <feTurbulence type="fractalNoise" baseFrequency={0.35} numOctaves={2} seed={s} />
          <feDisplacementMap in="SourceGraphic" scale={1.6} xChannelSelector="R" yChannelSelector="G" />
          <feGaussianBlur stdDeviation={0.3} />
        </filter>
      )
    case 'crayon':
      // Wax skips over the paper's tooth: fine noise knocks small holes out of every stroke (in sRGB, so the threshold means what it says).
      return (
        <filter key="medium" id={fid} x="-5%" y="-5%" width="110%" height="110%" colorInterpolationFilters="sRGB">
          <feTurbulence type="fractalNoise" baseFrequency={1.4} numOctaves={2} seed={s} result="tooth" />
          <feColorMatrix in="tooth" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  6 0 0 0 -1.75" result="mask" />
          <feDisplacementMap in="SourceGraphic" in2="tooth" scale={1.1} xChannelSelector="R" yChannelSelector="G" result="moved" />
          <feComposite in="moved" in2="mask" operator="in" />
        </filter>
      )
    case 'oil':
      // Thick paint: the edges drag and a raking light catches the ridges of the brushwork.
      return (
        <filter key="medium" id={fid} x="-5%" y="-5%" width="110%" height="110%">
          <feTurbulence type="fractalNoise" baseFrequency="0.12 0.5" numOctaves={2} seed={s} result="brush" />
          <feDisplacementMap in="SourceGraphic" in2="brush" scale={2.2} xChannelSelector="R" yChannelSelector="G" result="paint" />
          <feDiffuseLighting in="brush" surfaceScale={1} lightingColor="#ffffff" diffuseConstant={1} result="light">
            <feDistantLight azimuth={225} elevation={58} />
          </feDiffuseLighting>
          <feComposite in="paint" in2="light" operator="arithmetic" k1={0.4} k2={0.68} k3={0} k4={0} result="lit" />
          <feComposite in="lit" in2="paint" operator="in" />
        </filter>
      )
    default:
      // Pencils and markers: only the slight tremble of a hand-held line.
      return (
        <filter key="medium" id={fid} x="-5%" y="-5%" width="110%" height="110%">
          <feTurbulence type="fractalNoise" baseFrequency={1.1} numOctaves={1} seed={s} />
          <feDisplacementMap in="SourceGraphic" scale={m === 'marker' ? 0.4 : 0.7} xChannelSelector="R" yChannelSelector="G" />
        </filter>
      )
  }
}

function Region({ spec, look, framing, w, h, uid }: { spec: SketchSpec; look: Look; framing: Framing; w: number; h: number; uid: string }) {
  const p = look === 'snapshot' && spec.look !== 'snapshot' ? { ...spec.palette, ...PHOTO_PALETTE } : spec.palette
  const r = rng(spec.seed)
  const photo = PHOTO_LOOKS.includes(look)
  const t = spec.touches
  const box =
    framing === 'small'
      ? { x: w * 0.25, y: h * 0.27, w: w * 0.5, h: h * 0.46 }
      : framing === 'poster'
        ? { x: w * 0.1, y: h * 0.36, w: w * 0.8, h: h * 0.58 }
        : { x: w * 0.06, y: h * 0.08, w: w * 0.88, h: h * 0.84 }
  let k = Math.min(box.w / 100, box.h / 90)
  let ox = box.x + (box.w - 100 * k) / 2
  let oy = box.y + (box.h - 90 * k) / 2
  if (spec.motif === 'people' && framing !== 'small') {
    // The portrait is half-length and bleeds off the bottom edge, as a close portrait is cropped.
    k = Math.min((w * 0.92) / 80, (h * 0.86) / 74)
    ox = w / 2 - 47 * k
    oy = h - 90 * k
  } else if (framing === 'close') {
    const [fx, fy] = FOCUS[spec.motif]
    k *= 1.55
    ox = box.x + box.w / 2 - fx * k
    oy = box.y + box.h / 2 - fy * k
  }
  const drawn = motif(spec.motif, spec, r, photo)
  if (t.doodles && !photo) drawn.push(...doodles(r))
  if (spec.motif === 'street' && framing !== 'close') {
    // The street is its landmark: fit the landmark (and whoever stands by it) to the plate, so it fills it.
    const pts = drawn.filter((sh) => !sh.bleed).flatMap((sh) => sh.pts)
    const [x0, x1] = [Math.min(...pts.map(([x]) => x)), Math.max(...pts.map(([x]) => x))]
    const [y0, y1] = [Math.min(...pts.map(([, y]) => y)), Math.max(...pts.map(([, y]) => y))]
    // As on the stage, a ninth of the height stays under the floor for lettering.
    const room = box.h * 0.89
    k = Math.min(box.w / (x1 - x0), room / (y1 - y0))
    ox = box.x + (box.w - (x1 - x0) * k) / 2 - x0 * k
    oy = box.y + (room - (y1 - y0) * k) / 2 - y0 * k
  }
  const shapes = drawn.map((sh) => ({ ...sh, w: sh.w && sh.w * k, pts: sh.pts.map(([x, y]) => [ox + x * k, oy + y * k] as Pt) }))
  const floorY = oy + 80 * k
  const id = (name: string) => `${uid}-${look}-${name}`
  const url = (name: string) => `url(#${id(name)})`
  const defs: ReactElement[] = []
  const back: ReactElement[] = []
  const wob = (base: number) => base + (t.handmade ? 0.3 : 0)

  // Ground.
  if (photo) {
    const backdrop = look === 'editorial'
    defs.push(
      <linearGradient key="bg" id={id('bg')} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor={backdrop ? mix(p.paper, '#ffffff', 0.3) : p.sky} />
        <stop offset={Math.min(0.98, floorY / h - 0.04)} stopColor={backdrop ? p.paper : mix(p.sky, p.ground, 0.25)} />
        <stop offset={Math.min(1, floorY / h + 0.04)} stopColor={backdrop ? mix(p.paper, p.ground, 0.25) : p.ground} />
        <stop offset="1" stopColor={backdrop ? mix(p.paper, p.ground, 0.35) : mix(p.ground, '#000000', 0.15)} />
      </linearGradient>,
    )
    back.push(<rect key="bg" width={w} height={h} fill={url('bg')} />)
  } else back.push(<rect key="paper" width={w} height={h} fill={p.paper} />)

  if (look === 'ukiyoe') {
    // Bokashi: the sky graded from a deep band at the top, and wood grain across it.
    defs.push(
      <linearGradient key="bk" id={id('bk')} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor={p.colors[0]} stopOpacity={0.85} />
        <stop offset="0.28" stopColor={p.colors[0]} stopOpacity={0} />
      </linearGradient>,
    )
    back.push(<rect key="bk" width={w} height={h} fill={url('bk')} />)
    for (let g = 0; g < 9; g++) {
      const y = 4 + g * (h / 9) + r() * 3
      back.push(<path key={`grain${g}`} d={`M${r() * w * 0.3} ${y}Q${w / 2} ${y + (r() - 0.5) * 3} ${w * (0.7 + r() * 0.3)} ${y}`} fill="none" stroke={p.ink} strokeWidth={0.25} opacity={0.12} />)
    }
  }

  const lineCol =
    look === 'riso' ? p.colors[1 % p.colors.length]
      : look === 'cover' ? '#6b6862'
        : look === 'botanical' ? '#4b4a3f'
          : look === 'clay' ? '#4a3530'
            : look === 'picturebook' || look === 'ukiyoe' || look === 'blank' || look === 'kids' ? p.ink
              : look === 'hand' ? GRAPHITE
                : look === 'japanese' ? '#6e675f'
                : NEUTRAL.dark
  // Riso: every color goes to one of the spot inks, at a tint.
  const inks = [p.colors[0], p.colors[1 % p.colors.length], p.colors[2 % p.colors.length]]
  const riso = (c: Col): [string, number] | undefined => {
    if (typeof c === 'number') return [inks[c % 3], 0.88]
    const tint: Partial<Record<string, [number, number]>> = { skin: [0, 0.28], tan: [0, 0.45], skin2: [0, 0.6], blush: [0, 0.7], mouth: [0, 0.95], hair: [1, 1], hair2: [1, 0.7], dark: [1, 0.95], ink: [1, 1], light: [2, 0.4], sky: [1, 0.14], ground: [2, 0.3] }
    const hit = tint[c]
    return hit && [inks[hit[0]], hit[1]]
  }

  // Clay: one lit gradient per color.
  const lit = new Map<string, string>()
  const clayFill = (fill: string) => {
    if (!lit.has(fill)) {
      const gid = `cg${lit.size}`
      lit.set(fill, gid)
      defs.push(
        <radialGradient key={gid} id={id(gid)} cx="0.36" cy="0.3" r="0.8">
          <stop offset="0" stopColor={mix(fill, '#ffffff', 0.38)} />
          <stop offset="0.55" stopColor={fill} />
          <stop offset="1" stopColor={mix(fill, '#000000', 0.22)} />
        </radialGradient>,
      )
    }
    return url(lit.get(fill)!)
  }

  // 畫材 replaces how a drawn look lays its fills and lines; photos, pixels, clay and the empty draft keep their own process.
  const med: Medium | undefined = spec.medium && !photo && look !== 'pixel' && look !== 'mosaic' && look !== 'clay' && look !== 'blank' ? spec.medium : undefined
  // Hatching and marker streaks: one pattern per color, in plate units so every plate hatches alike.
  const patterns = new Map<string, string>()
  const strokes = (fill: string, kind: 'hatch' | 'streak', gap: number, width: number, angle: number) => {
    const key = `${kind}${fill}${gap}`
    if (!patterns.has(key)) {
      const pid = `pt${patterns.size}`
      patterns.set(key, pid)
      defs.push(
        <pattern key={pid} id={id(pid)} width={gap} height={gap} patternUnits="userSpaceOnUse" patternTransform={`rotate(${angle})`}>
          <line x1={0} y1={gap / 2} x2={gap} y2={gap / 2} stroke={fill} strokeWidth={width} strokeLinecap="round" opacity={kind === 'streak' ? 0.7 : 0.85} />
        </pattern>,
      )
    }
    return url(patterns.get(key)!)
  }
  const paintMedium = (sh: Shape, i: number, m: Medium) => {
    const fill = color(sh.c, p)
    const alpha = sh.alpha ?? 1
    const outline = !unlined(sh)
    const wide = sh.c === 'sky' || sh.c === 'ground'
    if (sh.soft) {
      parts.push(<path key={i} d={path(sh.pts, r, 0.3)} fill={m === 'graphite' ? GRAPHITE : '#3d3a36'} opacity={0.14} />)
      return
    }
    switch (m) {
      case 'watercolor':
        // Two washes laid a little apart, pooling darker at the edge; the pencil underdrawing barely shows.
        parts.push(
          <path key={i} d={path(sh.pts, r, 0.5, 0.4, 0.3)} fill={fill} opacity={0.72 * alpha} />,
          <path key={`${i}b`} d={path(sh.pts, r, 0.5, -0.5, 0.4)} fill={fill} opacity={0.25 * alpha} />,
          <path key={`${i}e`} d={path(sh.pts, r, 0.4)} fill="none" stroke={mix(fill, '#000000', 0.2)} strokeWidth={0.7} opacity={0.3 * alpha} />,
        )
        if (outline) parts.push(<path key={`${i}o`} d={path(sh.pts, r, 0.2)} fill="none" stroke={GRAPHITE} strokeWidth={0.18} opacity={0.4} />)
        return
      case 'pencil':
        // A light layer of color, hatched over in the same pencil, and an edge pressed harder.
        parts.push(<path key={i} d={path(sh.pts, r, 0.2)} fill={mix(fill, p.paper, wide ? 0.7 : 0.5)} opacity={alpha} />)
        if (!wide) parts.push(<path key={`${i}h`} d={path(sh.pts, r, 0.2)} fill={strokes(mix(fill, '#000000', 0.18), 'hatch', 1.5, 0.55, 38)} opacity={alpha} />)
        if (outline) parts.push(<path key={`${i}o`} d={path(sh.pts, r, wob(0.25))} fill="none" stroke={mix(fill, '#000000', 0.35)} strokeWidth={0.32} strokeLinecap="round" opacity={0.85} />)
        return
      case 'crayon':
        // Waxy color with a heavy crayon edge; the paper's tooth breaks both (the wax filter below).
        parts.push(<path key={i} d={path(sh.pts, r, wob(0.3))} fill={fill} opacity={0.95 * alpha} />)
        if (outline) parts.push(<path key={`${i}o`} d={path(sh.pts, r, wob(0.45))} fill="none" stroke={mix(fill, '#000000', 0.32)} strokeWidth={0.95} strokeLinecap="round" strokeLinejoin="round" opacity={0.9} />)
        return
      case 'oil':
        // Opaque paint with a darker turned edge; the brush texture comes from the impasto filter below.
        parts.push(<path key={i} d={path(sh.pts, r, wob(0.3))} fill={fill} opacity={alpha} />)
        if (!wide) parts.push(<path key={`${i}e`} d={path(sh.pts, r, wob(0.35))} fill="none" stroke={mix(fill, '#000000', 0.25)} strokeWidth={0.7} opacity={0.5} />)
        return
      case 'graphite': {
        // Color becomes value: a soft gray tone, hatched where it is dark, and a graphite line.
        const [cr, cg, cb] = [1, 3, 5].map((k) => parseInt(fill.slice(k, k + 2), 16) / 255)
        const dark = 1 - (0.3 * cr + 0.59 * cg + 0.11 * cb)
        parts.push(<path key={i} d={path(sh.pts, r, 0.2)} fill={mix(p.paper, '#7d7a75', Math.min(0.85, dark * (wide ? 0.4 : 0.9)))} opacity={alpha} />)
        if (!wide && dark > 0.3) parts.push(<path key={`${i}h`} d={path(sh.pts, r, 0.2)} fill={strokes(GRAPHITE, 'hatch', 1.2, 0.3, 42)} opacity={Math.min(0.9, dark) * alpha} />)
        if (outline) parts.push(<path key={`${i}o`} d={path(sh.pts, r, wob(0.3))} fill="none" stroke={GRAPHITE} strokeWidth={0.3} strokeLinecap="round" opacity={0.85} />)
        return
      }
      case 'marker':
        // Flat marker color with darker streaks where strokes overlap, and a bold fineliner edge.
        parts.push(<path key={i} d={path(sh.pts, r, 0.1)} fill={fill} opacity={0.92 * alpha} />)
        if (!wide) parts.push(<path key={`${i}s`} d={path(sh.pts, r, 0.1)} fill={strokes(mix(fill, '#000000', 0.24), 'streak', 2.6, 1.3, -24)} opacity={alpha} />)
        if (outline) parts.push(<path key={`${i}o`} d={path(sh.pts, r, 0.08)} fill="none" stroke="#2b2a2a" strokeWidth={0.5} strokeLinejoin="round" opacity={0.95} />)
        return
    }
  }

  // Each shape's fill and outline go in turn, so a line never shows through what stands in front of it.
  const parts: ReactElement[] = []
  const shadows: ReactElement[] = []
  const flashCopy: string[] = []
  shapes.forEach((sh, i) => {
    if (sh.line) {
      const off = look === 'riso' && spec.misregister ? 1.2 : 0
      parts.push(<path key={i} d={path(sh.pts, r, wob(look === 'picturebook' || look === 'cover' ? 0.15 : 0), off, off * 0.66, false)} fill="none" stroke={lineCol} strokeWidth={(sh.w ?? 0.35) * (look === 'ukiyoe' ? 1.3 : 1)} strokeLinecap="round" strokeLinejoin="round" opacity={sh.w ? 0.9 : 0.75} />)
      return
    }
    if (med) {
      paintMedium(sh, i, med)
      return
    }
    const fill = color(sh.c, p)
    const alpha = sh.alpha ?? 1
    const outline = !unlined(sh)
    switch (look) {
      case 'cutout':
        // Cut paper: each piece casts a soft shadow on the one below, and has no line of its own.
        if (sh.soft) {
          shadows.push(<path key={i} d={path(sh.pts, r)} fill="#2b2622" opacity={0.12} />)
          return
        }
        parts.push(
          <path key={`${i}s`} d={path(sh.pts, r, wob(0.15), 0.9, 1.2)} fill="#2b2622" opacity={0.28 * alpha} />,
          <path key={i} d={path(sh.pts, r, wob(0.15))} fill={fill} opacity={alpha} />,
        )
        // The pale core of the paper shows where it was cut.
        if (!unlined(sh)) parts.push(<path key={`${i}e`} d={path(sh.pts, r, wob(0.15))} fill="none" stroke={mix(fill, '#ffffff', 0.55)} strokeWidth={0.4} opacity={0.75} />)
        return
      case 'japanese':
        // Quiet flat color under a fine, even line.
        parts.push(<path key={i} d={path(sh.pts, r, wob(0.05))} fill={fill} opacity={alpha} />)
        if (outline) parts.push(<path key={`${i}o`} d={path(sh.pts, r, wob(0.08))} fill="none" stroke={lineCol} strokeWidth={0.24} strokeLinejoin="round" opacity={0.8} />)
        return
      case 'kids':
        // A child's picture book: full, cheerful color inside a thick, rounded, wobbly line.
        parts.push(<path key={i} d={path(sh.pts, r, wob(0.3))} fill={fill} opacity={alpha} />)
        if (outline) parts.push(<path key={`${i}o`} d={path(sh.pts, r, wob(0.4))} fill="none" stroke={lineCol} strokeWidth={1.1} strokeLinecap="round" strokeLinejoin="round" opacity={0.9} />)
        return
      case 'hand':
        // Plain hand drawing: flat color and a sketchy pencil line gone over twice.
        parts.push(<path key={i} d={path(sh.pts, r, wob(0.25), 0.5, 0.4)} fill={fill} opacity={0.92 * alpha} />)
        if (outline)
          parts.push(
            <path key={`${i}o`} d={path(sh.pts, r, wob(0.3))} fill="none" stroke={t.charcoal ? '#33384a' : GRAPHITE} strokeWidth={0.35} strokeLinecap="round" opacity={0.85} />,
            <path key={`${i}o2`} d={path(sh.pts, r, wob(0.45), -0.25, 0.2)} fill="none" stroke={GRAPHITE} strokeWidth={0.2} opacity={0.4} />,
          )
        return
      case 'blank':
        if (sh.c !== 'sky' && !sh.soft) parts.push(<path key={i} d={path(sh.pts, r)} fill="#ffffff" stroke={p.ink} strokeWidth={0.4} strokeDasharray="1.6 1.2" />)
        return
      case 'riso': {
        const ink = riso(sh.c)
        if (!ink) {
          parts.push(<path key={i} d={path(sh.pts, r, 0.1)} fill={fill} />)
          return
        }
        // Each color is an ink at a tint, knocked out of what lies under it; the second ink is printed on its own pass, off register.
        const off = spec.misregister && ink[0] === inks[1]
        parts.push(<path key={i} d={path(sh.pts, r, 0.1, off ? 1.2 : 0, off ? 0.8 : 0)} fill={mix(p.paper, ink[0], ink[1] * alpha)} />)
        return
      }
      case 'clay':
        if (sh.soft) {
          shadows.push(<path key={i} d={path(sh.pts, r)} fill="#3d3230" opacity={0.18} />)
          return
        }
        parts.push(<path key={i} d={path(sh.pts, r, wob(0.1))} fill={sh.c === 'sky' || sh.c === 'ground' ? fill : clayFill(fill)} opacity={alpha} />)
        if (sh.round) {
          const xs = sh.pts.map((q) => q[0])
          const ys = sh.pts.map((q) => q[1])
          const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)]
          if (x1 - x0 > 2.5) parts.push(<ellipse key={`${i}h`} cx={x0 + (x1 - x0) * 0.33} cy={y0 + (y1 - y0) * 0.27} rx={(x1 - x0) * 0.12} ry={(y1 - y0) * 0.08} fill="#ffffff" opacity={0.5} />)
        }
        return
      case 'botanical':
        // A wash that bleeds past its line and pools at the edge, then a fine, exact outline.
        parts.push(
          <path key={i} d={path(sh.pts, r, 0.4, 0.5, 0.3)} fill={fill} opacity={0.5 * alpha} />,
          <path key={`${i}b`} d={path(sh.pts, r, 0.4, -0.6, 0.5)} fill={fill} opacity={0.22 * alpha} />,
          <path key={`${i}p`} d={path(sh.pts, r, 0.3)} fill="none" stroke={mix(fill, '#000000', 0.15)} strokeWidth={0.8} opacity={0.3} />,
        )
        if (outline) parts.push(<path key={`${i}o`} d={path(sh.pts, r, 0.05)} fill="none" stroke={lineCol} strokeWidth={0.22} strokeLinejoin="round" opacity={0.9} />)
        return
      case 'picturebook':
        // Color laid a little off the ink line, as in a printed picture book.
        parts.push(<path key={i} d={path(sh.pts, r, wob(0.3), 0.9, 0.6)} fill={fill} opacity={0.9 * alpha} />)
        if (outline) parts.push(<path key={`${i}o`} d={path(sh.pts, r, wob(0.4))} fill="none" stroke={t.charcoal ? '#33384a' : lineCol} strokeWidth={t.charcoal ? 0.8 : 0.5} strokeLinejoin="round" strokeLinecap="round" opacity={0.9} />)
        return
      case 'cover': {
        parts.push(<path key={i} d={path(sh.pts, r, wob(0.3), 1.1, 0.7)} fill={t.acrylic ? fill : mix(fill, p.paper, 0.4)} opacity={alpha} />)
        if (outline) {
          const dash = `${(2 + r() * 3).toFixed(1)} ${(0.4 + r() * 0.8).toFixed(1)} ${(1 + r() * 2).toFixed(1)} ${(0.3 + r() * 0.6).toFixed(1)}`
          parts.push(
            <path key={`${i}o`} d={path(sh.pts, r, wob(0.3))} fill="none" stroke={t.charcoal ? '#33384a' : lineCol} strokeWidth={0.3} strokeDasharray={dash} strokeLinecap="round" opacity={0.85} />,
            <path key={`${i}o2`} d={path(sh.pts, r, wob(0.4), 0.3, -0.2)} fill="none" stroke={lineCol} strokeWidth={0.2} opacity={0.35} />,
          )
        }
        return
      }
      case 'geometric': {
        // Clean vector shapes: exact edges, no line, and the right half of each colored shape in a hard shade of its own color.
        parts.push(<path key={i} d={path(sh.pts, r)} fill={fill} opacity={alpha} />)
        if (typeof sh.c === 'number' && !sh.soft) {
          const xs = sh.pts.map(([x]) => x)
          const half = rightOf(sh.pts, (Math.min(...xs) + Math.max(...xs)) / 2)
          if (half.length > 2) parts.push(<path key={`${i}s`} d={path(half, r)} fill={mix(fill, p.ink, 0.2)} opacity={alpha} />)
        }
        return
      }
      case 'ukiyoe':
        parts.push(<path key={i} d={path(sh.pts, r)} fill={fill} opacity={alpha} />)
        if (outline) parts.push(<path key={`${i}o`} d={path(sh.pts, r)} fill="none" stroke={p.ink} strokeWidth={0.85} strokeLinejoin="round" />)
        return
      default: {
        if (photo && sh.soft) {
          shadows.push(<path key={i} d={path(sh.pts, r)} fill="#000000" opacity={0.2} />)
          return
        }
        const d = path(sh.pts, r, wob(0))
        if (look === 'flash' && sh.c !== 'sky' && sh.c !== 'ground') flashCopy.push(d)
        parts.push(<path key={i} d={d} fill={fill} opacity={alpha} />)
        // The charcoal touch draws a loose line on styles that have none of their own.
        if (t.charcoal && !photo && outline) parts.push(<path key={`${i}o`} d={path(sh.pts, r, wob(0.35))} fill="none" stroke="#33384a" strokeWidth={0.6} opacity={0.75} />)
      }
    }
  })

  // Filters each style draws through.
  const filters: Partial<Record<Look, number>> = { film: 0.9, flash: 0.3, editorial: 0.5, tilt: 0.45, snapshot: 0.9, clay: 0.15, botanical: 0.35 }
  const blur = filters[look] ?? 0
  if (blur) defs.push(<filter key="soft" id={id('soft')} x="-5%" y="-5%" width="110%" height="110%"><feGaussianBlur stdDeviation={blur} /></filter>)
  const rough = !med && (t.acrylic || t.charcoal || look === 'botanical' || look === 'cutout')
  if (med) defs.push(mediumFilter(med, id('medium'), spec.seed))
  if (rough)
    defs.push(
      <filter key="rough" id={id('rough')} x="-5%" y="-5%" width="110%" height="110%">
        <feTurbulence type="fractalNoise" baseFrequency={t.acrylic ? 0.5 : 0.9} numOctaves={2} seed={spec.seed % 89} />
        <feDisplacementMap in="SourceGraphic" scale={t.acrylic ? 1.8 : 0.9} xChannelSelector="R" yChannelSelector="G" />
      </filter>,
    )
  if (look === 'clay') defs.push(<filter key="drop" id={id('drop')} x="-10%" y="-10%" width="120%" height="130%"><feDropShadow dx={0.6} dy={1.4} stdDeviation={1.2} floodColor="#3d3230" floodOpacity={0.25} /></filter>)

  const scene = (
    <>
      {shadows}
      {flashCopy.length > 0 && (
        // On-camera flash throws a hard shadow just behind and to one side of the subject.
        <g transform="translate(3 1.6)" opacity={0.42}>
          {flashCopy.map((d, i) => <path key={i} d={d} fill="#1d1b1a" />)}
        </g>
      )}
      {parts}
    </>
  )

  return (
    <g>
      <defs>{defs}</defs>
      {back}
      {look === 'pixel' ? (
        <g shapeRendering="crispEdges">{pixelate(shapes, p, w, h)}</g>
      ) : look === 'mosaic' ? (
        <g>{mosaic(shapes, p, w, h, r, t.dissolve)}</g>
      ) : (
        <g filter={blur ? url('soft') : undefined} style={look === 'tilt' ? { filter: 'saturate(1.45)' } : undefined}>
          <g filter={look === 'clay' ? url('drop') : med ? url('medium') : rough ? url('rough') : undefined}>{scene}</g>
        </g>
      )}
      {look === 'flash' && (
        // Flash falls off fast: a bright subject in front of a background that drops into shadow.
        <>
          <defs>
            <radialGradient id={id('flashfall')} cx="0.5" cy="0.58" r="0.7">
              <stop offset="0.38" stopColor="#000" stopOpacity={0} />
              <stop offset="1" stopColor="#000" stopOpacity={0.7} />
            </radialGradient>
            <radialGradient id={id('flashhot')} cx="0.5" cy="0.5" r="0.45">
              <stop offset="0" stopColor="#fff" stopOpacity={0.22} />
              <stop offset="1" stopColor="#fff" stopOpacity={0} />
            </radialGradient>
          </defs>
          <rect width={w} height={h} fill={url('flashhot')} style={{ mixBlendMode: 'screen' }} />
          <rect width={w} height={h} fill={url('flashfall')} />
        </>
      )}
      {look === 'film' && (
        // Warm, faded stock with a light leak at one edge.
        <>
          <defs>
            <radialGradient id={id('leak')} cx="1" cy="0.15" r="0.6">
              <stop offset="0" stopColor="#ff8a3d" stopOpacity={0.55} />
              <stop offset="1" stopColor="#ff8a3d" stopOpacity={0} />
            </radialGradient>
          </defs>
          <rect width={w} height={h} fill="#f2c98a" opacity={0.22} style={{ mixBlendMode: 'multiply' }} />
          <rect width={w} height={h} fill="#3b2a1e" opacity={0.12} style={{ mixBlendMode: 'screen' }} />
          <rect width={w} height={h} fill={url('leak')} style={{ mixBlendMode: 'screen' }} />
        </>
      )}
      {look === 'editorial' && <rect width={w} height={h} fill="#5f7f86" opacity={0.1} style={{ mixBlendMode: 'multiply' }} />}
    </g>
  )
}

function Lettering({ text, spec }: { text: SketchText; spec: SketchSpec }) {
  const { w, h, palette: p } = spec
  // On a dark background the user picked, lettering turns light so it still reads.
  const [pr, pg, pb] = [1, 3, 5].map((k) => parseInt(p.paper.slice(k, k + 2), 16) / 255)
  const ink = text.color ?? (0.3 * pr + 0.59 * pg + 0.11 * pb < 0.45 ? mix(p.paper, '#ffffff', 0.85) : spec.look === 'riso' ? p.colors[1] : p.ink)
  if (text.kind === 'headline') {
    if (!text.value) return <g fill={ink}><rect x={w * 0.08} y={h * 0.08} width={w * 0.7} height={h * 0.07} /><rect x={w * 0.08} y={h * 0.18} width={w * 0.46} height={h * 0.07} /></g>
    const words = text.value.toUpperCase().split(/\s+/)
    const lines: string[] = []
    for (const word of words) {
      const last = lines[lines.length - 1]
      if (last !== undefined && (last + ' ' + word).length <= 12) lines[lines.length - 1] = `${last} ${word}`
      else lines.push(word)
    }
    const shown = lines.slice(0, 3)
    const size = Math.min(14, (w * 0.84) / (Math.max(...shown.map((l) => l.length)) * 0.6))
    return (
      <text x={w * 0.08} y={h * 0.06 + size} fill={ink} fontSize={size} fontWeight={800} fontFamily="'Inter Tight', system-ui, sans-serif" letterSpacing={-0.3}>
        {shown.map((l, i) => <tspan key={i} x={w * 0.08} dy={i ? size * 0.95 : 0}>{l}</tspan>)}
      </text>
    )
  }
  if (text.kind === 'hand') {
    if (!text.value) return <path d={`M${w * 0.36} ${h - 7} q3 -3 6 0 t6 0 t6 0 t6 0 t6 0`} fill="none" stroke={ink} strokeWidth={0.8} strokeLinecap="round" />
    return <text x={w / 2} y={h - 5} textAnchor="middle" fill={ink} fontSize={7.5} fontFamily="Iansui, 'Bradley Hand', 'Segoe Print', cursive" fontStyle="italic">{text.value}</text>
  }
  if (!text.value) return <g fill={ink}><rect x={8} y={h - 12} width={w * 0.3} height={1.4} /><rect x={8} y={h - 8.5} width={w * 0.18} height={1} /></g>
  return <text x={8} y={h - 7} fill={ink} fontSize={4.6} fontWeight={600} letterSpacing={0.9} fontFamily="'Inter Tight', system-ui, sans-serif">{text.value.toUpperCase()}</text>
}

/** 頂部天際線: a thin strip of skyline, a tram, the sun, a cloud and two birds over a ground line. */
function SkylineStrip({ spec, x, w, base }: { spec: SketchSpec; x: number; w: number; base: number }) {
  const p = spec.palette
  const r = rng(spec.seed ^ 0x2f1a)
  const towers: ReactElement[] = []
  for (let at = x, i = 0; at < x + w - 2; i++) {
    const tw = 2.4 + r() * 3
    const th = 2 + r() * 6.5
    towers.push(<rect key={i} x={at} y={base - th} width={Math.min(tw, x + w - at)} height={th} fill={i % 4 === 2 ? p.colors[i % p.colors.length] : mix(p.ink, p.paper, 0.55)} />)
    at += tw + (r() < 0.3 ? 1.5 : 0.3)
  }
  const tram = x + w * 0.56
  const bird = (bx: number, by: number) => `M${bx} ${by}q0.9 -1 1.8 0q0.9 -1 1.8 0`
  return (
    <g>
      <circle cx={x + w * 0.82} cy={base - 9} r={2.4} fill={p.colors[2 % p.colors.length]} />
      <rect x={x + w * 0.2} y={base - 11} width={8} height={1.8} rx={0.9} fill={p.sky} />
      <path d={`${bird(x + w * 0.38, base - 10)}${bird(x + w * 0.44, base - 11.5)}`} fill="none" stroke={p.ink} strokeWidth={0.3} />
      {towers}
      <rect x={tram} y={base - 3} width={9} height={2.6} rx={0.6} fill={p.colors[0]} />
      {[1, 3.4, 5.8].map((dx) => <rect key={dx} x={tram + dx} y={base - 2.4} width={1.6} height={0.9} fill={p.paper} />)}
      <rect x={x} y={base} width={w} height={0.45} fill={p.ink} opacity={0.7} />
    </g>
  )
}

/**
 * 字母窗景: the word set in giant capitals at their natural proportions, each letter a window onto one panorama of the scene,
 * tinted in turn by the palette. A short word spreads across the width with wider spacing, never stretched. Without a word,
 * tall rounded windows stand in for the letters.
 */
function LetterWindows({ spec, uid, word }: { spec: SketchSpec; uid: string; word: string }) {
  const { w, h, palette: p } = spec
  const outline = spec.text?.outline
  const letters = [...word.toUpperCase().replace(/[^\p{L}\p{N}]/gu, '')].slice(0, 12)
  // A name typed in Chinese, Japanese or Korean is set as square characters, not narrow capitals.
  const cjk = letters.some((ch) => /[\u3040-\u30ff\u3400-\u9fff\uac00-\ud7af]/.test(ch))
  const n = letters.length || 5
  const [bx, bw] = [w * 0.05, w * 0.9]
  const top = spec.strip ? h * 0.26 : h * 0.1
  // A caption (副標) takes a short band under the word.
  const caption = spec.text?.caption
  const bh = (caption !== undefined ? h * 0.8 : h * 0.92) - top
  const cell = bw / n
  // Inter Tight capitals are about 0.64 em wide and 0.73 em tall, CJK characters about 0.95 em each way: as tall as the
  // band, unless the word is too long for the width; then the letters spread evenly across it.
  const [wide, tall] = cjk ? [0.95, 0.95] : [0.64, 0.73]
  const size = Math.min(bh / tall, (cell * 0.98) / wide)
  const base = top + bh - (bh - size * tall) / 2
  const glyph = (i: number, props: Record<string, unknown> = {}) =>
    letters.length ? (
      <text key={i} transform={`translate(${bx + cell * (i + 0.5)} ${base - (cjk ? size * 0.1 : 0)})`} textAnchor="middle" fontSize={size} fontWeight={900} fontFamily="'Inter Tight', system-ui, sans-serif" {...props}>
        {letters[i]}
      </text>
    ) : (
      <rect key={i} x={bx + cell * (i + 0.1)} y={top} width={cell * 0.8} height={bh} rx={cell * 0.18} {...props} />
    )
  const clip = `${uid}-letters`
  return (
    <>
      <rect width={w} height={h} fill={p.paper} />
      {spec.strip && <SkylineStrip spec={spec} x={bx} w={bw} base={h * 0.2} />}
      <clipPath id={clip}>{Array.from({ length: n }, (_, i) => glyph(i))}</clipPath>
      <g clipPath={`url(#${clip})`}>
        <svg x={bx} y={top} width={bw} height={bh} viewBox={`0 0 ${bw} ${bh}`}>
          <Region spec={{ ...spec, palette: { ...p, paper: p.sky } }} look={spec.look} framing="scene" w={bw} h={bh} uid={`${uid}w`} />
        </svg>
        {Array.from({ length: n }, (_, i) => glyph(i, { fill: p.colors[i % p.colors.length], opacity: 0.22 }))}
      </g>
      {caption !== undefined &&
        (caption ? (
          <text x={w / 2} y={h * 0.895} textAnchor="middle" fontSize={h * 0.045} letterSpacing={h * 0.012} fontWeight={600} fill={p.ink} fontFamily="'Inter Tight', system-ui, sans-serif">
            {caption.toUpperCase()}
          </text>
        ) : (
          <g fill={p.ink}>
            <rect x={w / 2 - w * 0.09} y={h * 0.855} width={w * 0.18} height={h * 0.028} rx={h * 0.006} />
            <rect x={w / 2 - w * 0.13} y={h * 0.905} width={w * 0.26} height={h * 0.014} rx={h * 0.004} opacity={0.5} />
          </g>
        ))}
      {/* 字框: drawn over the windows, at an even width whatever the plate's size. */}
      {outline &&
        Array.from({ length: n }, (_, i) =>
          glyph(i, { fill: 'none', stroke: outline.color ?? p.ink, strokeWidth: w * (outline.weight === 'bold' ? 0.008 : 0.003), vectorEffect: 'non-scaling-stroke', strokeLinejoin: 'round' }),
        )}
    </>
  )
}

/** Grain left on top, per style; film looks get at least 0.2. */
const GRAIN: Record<Look, number> = { riso: 0.32, film: 0.3, snapshot: 0.2, cover: 0.2, tilt: 0.15, ukiyoe: 0.16, botanical: 0.14, picturebook: 0.12, flash: 0.12, clay: 0.08, editorial: 0.06, folk: 0.05, hand: 0.12, kids: 0.06, cutout: 0.14, japanese: 0.06, mosaic: 0.1, geometric: 0, pixel: 0, blank: 0 }

/**
 * @param art a real result made with the recipe's prompt: drawn in place of the artwork, cropped to the
 * recipe's canvas, while an original-photo part stays a drawn stand-in.
 * @param whole the result already holds the original photo (`RecipeResult.split`): it fills the whole plate. Overlays that would fake the
 * result (lettering, tilt-shift, vignette, grain) are left off it.
 *
 * Drawn again only when a prop changes: the editor keeps one spec object per drawing, so typing that the plate
 * does not show leaves it alone.
 */
export const Sketch = memo(function Sketch({ spec, label, art, whole, fill }: { spec: SketchSpec; label?: string; art?: string; whole?: boolean; fill?: boolean }) {
  const raw = useId()
  const uid = `sk${raw.replace(/[^a-zA-Z0-9]/g, '')}`
  const { w, h, split } = spec
  const body = useMemo(() => {
    // 字母窗景 draws its scene inside the letters, so the lettering is the plate.
    if (spec.text?.kind === 'windows' && !split && !art) return <LetterWindows spec={spec} uid={uid} word={spec.text.value} />
    if (!split && !art) return <Region spec={spec} look={spec.look} framing={spec.framing} w={w} h={h} uid={uid} />
    // A result made with the photo beside it already holds both parts.
    if (art && whole) return <image href={art} width={w} height={h} preserveAspectRatio="xMidYMid slice" />
    // Photo part and artwork part, each drawn in its own viewport.
    const parts = plateParts(spec)
    return (
      <>
        {parts.map((p) => (
          <svg key={p.kind} x={p.x} y={p.y} width={p.w} height={p.h} viewBox={`0 0 ${p.w} ${p.h}`}>
            {p.kind === 'art' && art ? (
              <image href={art} width={p.w} height={p.h} preserveAspectRatio="xMidYMid slice" />
            ) : (
              <Region spec={spec} look={p.kind === 'photo' ? 'snapshot' : spec.look} framing={p.kind === 'photo' ? 'scene' : spec.framing} w={p.w} h={p.h} uid={uid} />
            )}
          </svg>
        ))}
        {parts.length > 1 &&
          (split?.dir === 'h' ? (
            <line x1={0} x2={w} y1={parts[1].y} y2={parts[1].y} stroke={spec.palette.ink} strokeWidth={0.3} opacity={0.4} />
          ) : (
            <line y1={0} y2={h} x1={parts[1].x} x2={parts[1].x} stroke={spec.palette.ink} strokeWidth={0.3} opacity={0.4} />
          ))}
      </>
    )
  }, [spec, split, uid, w, h, art, whole])
  const grain = spec.look === 'blank' || spec.look === 'pixel' ? 0 : Math.max(spec.grain ? 0.2 : 0, GRAIN[spec.look])

  return (
    <svg
      className="sketch"
      viewBox={`0 0 ${w} ${h}`}
      // Filling a frame of another shape crops the plate around its center.
      preserveAspectRatio={fill ? 'xMidYMid slice' : undefined}
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      style={{ ['--rw' as string]: w, ['--rh' as string]: h }}
    >
      <defs>
        <filter id={`${uid}-grain`} x="0" y="0" width="100%" height="100%">
          <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves={2} seed={spec.seed % 97} stitchTiles="stitch" />
          <feColorMatrix type="saturate" values="0" />
        </filter>
        <filter id={`${uid}-tilt`}>
          <feGaussianBlur stdDeviation={1.8} />
        </filter>
        <linearGradient id={`${uid}-band`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fff" />
          <stop offset="0.3" stopColor="#000" />
          <stop offset="0.68" stopColor="#000" />
          <stop offset="1" stopColor="#fff" />
        </linearGradient>
        <mask id={`${uid}-bands`}>
          <rect width={w} height={h} fill={`url(#${uid}-band)`} />
        </mask>
        <radialGradient id={`${uid}-vig`} cx="0.5" cy="0.5" r="0.75">
          <stop offset="0.7" stopColor="#2a1c10" stopOpacity="0" />
          <stop offset="1" stopColor="#2a1c10" stopOpacity="0.35" />
        </radialGradient>
        <clipPath id={`${uid}-clip`}>
          <rect width={w} height={h} />
        </clipPath>
      </defs>
      <g clipPath={`url(#${uid}-clip)`}>
        {body}
        {spec.tiltShift && !art && (
          <g mask={`url(#${uid}-bands)`} filter={`url(#${uid}-tilt)`}>
            {body}
          </g>
        )}
        {spec.text && spec.text.kind !== 'windows' && !art && <Lettering text={spec.text} spec={spec} />}
        {spec.vignette && !art && <rect width={w} height={h} fill={`url(#${uid}-vig)`} />}
        {grain > 0 && !art && <rect width={w} height={h} filter={`url(#${uid}-grain)`} opacity={grain} style={{ mixBlendMode: 'multiply' }} />}
      </g>
    </svg>
  )
})
