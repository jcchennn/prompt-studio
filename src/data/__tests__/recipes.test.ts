import { describe, expect, it } from 'vitest'
import { assemble } from '../../core/assemble'
import { BLOCK_BY_KIND, BLOCK_ORDER, conflictsIn } from '../../core/blocks'
import { missingBlocks, requiredBlocks } from '../../core/structure'
import { LOOKS, OCCASIONS } from '../../core/taxonomy'
import { BUILTIN } from '../recipes'

describe.each(BUILTIN.map((r) => [r.title, r] as const))('built-in recipe %s', (_, r) => {
  const kinds = r.blocks.map((b) => b.kind)

  it('has occasions and a look', () => {
    expect(r.occasions?.length).toBeGreaterThan(0)
    for (const o of r.occasions ?? []) expect(OCCASIONS.map((x) => x.id)).toContain(o)
    expect(LOOKS.map((x) => x.id)).toContain(r.look)
  })

  it('has every required block, once', () => {
    for (const kind of requiredBlocks(r.mode)) expect(kinds.filter((k) => k === kind), kind).toHaveLength(1)
    expect(missingBlocks(r)).toEqual([])
  })

  it('keeps blocks in library order', () => {
    const order = kinds.filter((k) => k !== 'custom').map((k) => BLOCK_ORDER.indexOf(k))
    expect(order).toEqual([...order].sort((a, b) => a - b))
  })

  it('uses only known options that apply to its mode', () => {
    for (const b of r.blocks) {
      if (b.kind === 'custom') continue
      for (const id of b.options) {
        const opt = BLOCK_BY_KIND[b.kind].options.find((o) => o.id === id)
        expect(opt, `${b.kind}:${id}`).toBeDefined()
        expect(!opt?.modes || opt.modes.includes(r.mode), `${b.kind}:${id}`).toBe(true)
      }
    }
  })

  it('picks at most one option per group, and alone options alone', () => {
    for (const b of r.blocks) {
      if (b.kind === 'custom') continue
      const defs = b.options.map((id) => BLOCK_BY_KIND[b.kind as Exclude<typeof b.kind, 'custom'>].options.find((o) => o.id === id))
      const groups = defs.map((o) => o?.group).filter(Boolean)
      expect(new Set(groups).size, b.kind).toBe(groups.length)
      if (defs.some((o) => o?.alone)) expect(b.options, b.kind).toHaveLength(1)
    }
  })

  it('has no contradicting options', () => {
    expect(conflictsIn(r.blocks).map((c) => `${c.a.label} / ${c.b.label}`)).toEqual([])
  })

  it('has a variable when generating, and uses every variable', () => {
    if (r.mode === 'generate') expect(r.variables.length).toBeGreaterThan(0)
    const text = r.blocks.map((b) => b.text ?? '').join(' ')
    for (const v of r.variables) expect(text, v.key).toContain(`{{${v.key}}}`)
  })
})

it('built-in recipe ids are unique', () => {
  expect(new Set(BUILTIN.map((r) => r.id)).size).toBe(BUILTIN.length)
})

it('assembles 北歐風塗鴉插畫 into the prompt the owner settled on, word for word', () => {
  const r = BUILTIN.find((x) => x.id === 'folk-doodle')!
  expect(assemble(r, 'paragraph').text).toBe(
    'Restyle the uploaded photo as a new artwork in the style described below, transforming the whole scene rather than parts of it. Create one independent result for each uploaded photo. Never combine photos into a collage. Preserve faithfully: pose and expression, original composition and perspective. Decorative style folk flat illustration. Handmade, slightly imperfect feel, as if drawn on a sheet of white paper. Add small hand-drawn doodles around the subject: stars, squiggles, dots and little hearts. Square 1:1 composition. Simplify aggressively; remove unnecessary details while keeping immediate recognition. Cute, childlike and whimsical characters. Bold and playful color palette. Use colors completely different from the original image. No text in the image. Mood: whimsical. Avoid: photorealism, 3D rendering, gradients. Prioritize a handmade, imperfect feel over polish.',
  )
  expect(r.result?.src).toBeTruthy()
})

// The result was made before the lettering color became a variable: then the side-hand sentence said "thin, gray-blue
// handwritten script"; the same color is now its own sentence. Every other word is as it was.
it('assembles 水彩方格拼貼 into the prompt its result was made with, word for word', () => {
  const r = BUILTIN.find((x) => x.id === 'watercolor-tiles')!
  expect(assemble(r, 'paragraph').text).toBe(
    "Restyle the uploaded photo as a new artwork in the style described below, transforming the whole scene rather than parts of it. Create one independent result for each uploaded photo. Never combine photos into a collage. Keep the original photo itself in the top part of the canvas and place the new artwork in the bottom part. The two parts should read as one connected design. The photo and the artwork each take exactly half of the canvas. Leave the photo part completely untouched: no retouching, filters or color grading. The photo runs full-bleed to the canvas edges on its side and meets the artwork part along one clean, straight line. Preserve faithfully: pose and expression, clothing, original color mood, objects and spatial relationships, real lettering on objects, copied exactly and never invented. Rebuild the scene as a mosaic of hundreds of small square paper tiles on one even horizontal and vertical grid, about 30–45 tiles across the subject, nearly equal in size with only slight shifts. Each tile takes the color and value of its spot in the photo, so together they form a recognizable image; generalize the details instead of laying a grid over the photo. Thin, slightly uneven gaps of bare paper show between tiles, whose corners are soft and a little irregular. Each tile reads as its own separately colored piece of thin paper with natural variation in tone, lying almost flat with only a faint edge shadow. Painted in transparent watercolor: soft washes, wet edges and paper showing through. Let the artwork dissolve into the paper toward its edges: dense and continuous over the core of the subject, breaking up near its outline, with a few loose fragments scattered beyond it in nearby colors. Vary the density; never fill the background evenly or close it in a rectangular border, and keep the key features intact. Strict 3:4 vertical composition. The artwork fills about 70–80% of the width of its part, centered or slightly right of center, with clear paper margins around it. For people and single objects, keep the subject and only a little of the surroundings; for landscapes, keep the broad shapes of sky, horizon, water and land. Clear, vivid, luminous color that keeps the photo's key hues, with no overall yellow or sepia cast. Background color: a soft cream (#f6f1e6). Optional short English phrase in a thin handwritten script, broken over two to four lines in the empty margin beside the artwork; at most one tiny, widely spaced serif word and a thin short dash may go with it. No headline, no watermark. Lettering color: a gray-blue (#6f86a0). Mood: fresh, bright. Avoid: digital pixelation or 8-bit pixel art, flat, hard-edged solid squares or ceramic tiles with grout, a grid filter laid over the whole photo, glossy textures, heavy embossing or relief, excessive scattered fragments, an unrecognizable subject, excessive typography. Prioritize recognition, restraint, negative space and material texture over decorative complexity.",
  )
  expect(r.result?.split).toBe(true)
})

// The owner made its result with this prompt, for Paris with 副標 自動 and no background picked.
it('assembles 旅遊地名明信片 into the prompt its result was made with, word for word', () => {
  const r = BUILTIN.find((x) => x.id === 'letter-postcard')!
  expect(assemble(r, 'paragraph').text).toBe(
    "Create a single poster design. Subject: A typographic travel postcard of Paris. Use real, recognizable landmarks. Mid-century modern illustration in the Swiss graphic tradition: flat geometric vector shapes with perfectly clean edges, simplified forms, clean geometric shadows and subtle line-art details. Horizontal 3:2 composition. Run a thin panoramic strip along the top: a minimal silhouette skyline with only a few small details, such as a tram, a boat, birds or the sun, evenly spaced and quiet, to balance the heavier composition below. Leave a clear, even margin of plain background along all four edges, so nothing touches the edge of the canvas. A cohesive palette of only four to six muted, low-saturation colors drawn from the place itself: for example aqua, sand, coral and muted teal for a coastal city, or terracotta, beige and ochre for a desert one. Set the place name as one giant word across the center in bold, heavy sans-serif letters (capitals in Latin script) that fill most of the canvas height, at their natural proportions, never squashed or stretched; a short name spans the width with wider letter spacing instead. Each letter or character is a window onto a different scene of the place, and the scenes flow from letter to letter like one connected panorama. Write the place name in English, whatever language it is given in, translating or romanizing it into its usual English name (for example, 澎湖 becomes Penghu, 威尼斯 becomes Venice). Under the giant word, add a small, centered caption of one or a few short lines in widely spaced capitals: the country or region, optionally with a short phrase in the local language. Every word appears only once: do not repeat the place name, and write a name that is spelled the same in the local language once, not twice; each line says something new. Keep it quiet so the word leads. Correct any misspelling of the place name to its standard spelling (for example, Kaoshiung becomes Kaohsiung), and spell the place name and any caption exactly, professionally typeset. Fill each letter with a rich, detailed scene with its own depth and perspective: iconic landmarks, famous streets and transport, local nature and characteristic architecture, mixing map-like top-down views with side-view streets. The place name: “Paris”. Mood: quiet, refined, thoughtful, premium. Avoid: photorealism, gradients, texture noise or grain, misspelled, distorted or gibberish lettering and random symbols. Prioritize exactly spelled, cleanly set lettering and crisp, print-ready edges over extra detail.",
  )
  expect(r.result?.src).toBeTruthy()
})

describe('result images', () => {
  it('are WebP, which is about half the size of a JPEG at the same look', async () => {
    const { readdirSync } = await import('node:fs')
    const files = readdirSync(new URL('../results/', import.meta.url))
    expect(files.length).toBeGreaterThan(0)
    for (const f of files) expect(f).toMatch(/\.webp$/)
  })
})
