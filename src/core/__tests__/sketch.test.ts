import { describe, expect, it } from 'vitest'
import { RECIPES as BUILTIN } from './fixtures'
import { BLOCK_BY_KIND } from '../blocks'
import { LOOK_OF, plateParts, resultCropped, sceneOf, sketchSpec, TECHNIQUE } from '../sketch'
import { BUILTIN as LIBRARY } from '../../data/recipes'
import { missingBlocks } from '../structure'
import type { Recipe } from '../types'

const get = (id: string) => BUILTIN.find((r) => r.id === id)!

describe('sketchSpec', () => {
  it('reads ratio, technique and text from the travel picture book', () => {
    const s = sketchSpec(get('travel-picturebook'))
    expect(s.h / s.w).toBeCloseTo(5 / 4, 1)
    expect(s.technique).toBe('line')
    expect(s.motif).toBe('street')
    expect(s.palette.sky).toBe(s.palette.paper) // unpainted sky
    expect(s.text).toEqual({ kind: 'hand', value: 'Kyoto' })
  })

  it('follows variable edits', () => {
    const r = get('travel-picturebook')
    const edited: Recipe = { ...r, variables: [{ ...r.variables[0], value: 'Tainan' }] }
    expect(sketchSpec(edited).text?.value).toBe('Tainan')
  })

  it('splits the editorial poster and frames its drawing small', () => {
    const s = sketchSpec(get('split-editorial-poster'))
    expect(s.split).toEqual({ dir: 'h', first: 'photo', share: 0.5 })
    expect(s.framing).toBe('small')
    expect(s).toMatchObject({ technique: 'line', look: 'hand' })
  })

  it('places the original photo where the recipe says', () => {
    const r = get('split-editorial-poster')
    const moved: Recipe = { ...r, blocks: r.blocks.map((b) => (b.kind === 'original' ? { ...b, options: ['orig-right', 'orig-third'] } : b)) }
    expect(sketchSpec(moved).split).toEqual({ dir: 'v', first: 'art', share: 1 / 3 })
    expect(sketchSpec(get('folk-doodle')).split).toBeUndefined()
  })

  it('draws the scene of the occasion it is shown for, which the scene switch reads back', () => {
    const r = get('split-editorial-poster')
    for (const o of ['travel', 'people', 'object'] as const) expect(sceneOf(sketchSpec(r, o))).toBe(o)
    expect(sceneOf(sketchSpec({ ...r, occasions: ['pet'] }))).toBe('people')
  })

  it('lays out the photo and artwork parts, and tells when a result is cropped', () => {
    expect(plateParts({ w: 100, h: 125 })).toEqual([{ kind: 'art', x: 0, y: 0, w: 100, h: 125 }])
    expect(plateParts({ w: 90, h: 120, split: { dir: 'v', first: 'art', share: 1 / 3 } })).toEqual([
      { kind: 'art', x: 0, y: 0, w: 60, h: 120 },
      { kind: 'photo', x: 60, y: 0, w: 30, h: 120 },
    ])
    expect(plateParts({ w: 100, h: 160, split: { dir: 'h', first: 'photo', share: 0.5 } }).map((p) => [p.kind, p.y, p.h])).toEqual([
      ['photo', 0, 80],
      ['art', 80, 80],
    ])
    const square = { src: '', width: 800, height: 800 }
    expect(resultCropped(square, { w: 100, h: 100, ratio: [1, 1] } as never)).toBe(false)
    expect(resultCropped(square, { w: 90, h: 160, ratio: [9, 16] } as never)).toBe(true)
    expect(resultCropped(square, { w: 100, h: 100, ratio: [1, 1], split: { dir: 'h', first: 'photo', share: 0.5 } } as never)).toBe(true)
  })

  it('reads a result made at the canvas as uncropped, though the plate rounds it (16:9 is 120 × 68)', () => {
    const wide = sketchSpec({ ...get('travel-picturebook'), blocks: [{ kind: 'format', options: ['r-16-9'] }] })
    expect([wide.w, wide.h, wide.ratio]).toEqual([120, 68, [16, 9]])
    expect(resultCropped({ src: '', width: 1920, height: 1080 }, wide)).toBe(false)
  })

  it('draws every main style in a hand of its own: a missing entry would fall back without a word', () => {
    const main = BLOCK_BY_KIND.style.options.filter((o) => o.group === 'main-style')
    expect(main.length).toBeGreaterThan(10)
    for (const o of main) {
      expect(LOOK_OF[o.id], o.id).toBeDefined()
      expect(TECHNIQUE.some(([id]) => id === o.id), o.id).toBe(true)
    }
  })

  it('lets a touch decide the technique only without a main style', () => {
    const r = get('travel-picturebook')
    const mosaic = sketchSpec({ ...r, blocks: [{ kind: 'style', options: ['charcoal-line', 'tile-mosaic'] }] })
    expect([mosaic.technique, mosaic.touches.charcoal]).toEqual(['mosaic', true])
    expect(sketchSpec({ ...r, blocks: [{ kind: 'style', options: ['charcoal-line'] }] }).technique).toBe('line')
  })

  it('draws posters, characters and woodblock landscapes', () => {
    expect(sketchSpec(get('riso-poster')).framing).toBe('poster')
    expect(sketchSpec(get('riso-poster')).text).toEqual({ kind: 'headline', value: 'Night Market Zine Fair' })
    expect(sketchSpec(get('clay-character')).framing).toBe('close')
    expect(sketchSpec(get('ukiyoe-landscape')).motif).toBe('landscape')
    expect(sketchSpec(get('tilt-shift-city')).tiltShift).toBe(true)
  })

  it('sets the place name in letter windows, in clean geometric shapes under a skyline strip', () => {
    const r = LIBRARY.find((x) => x.id === 'letter-postcard')!
    const spec = sketchSpec(r)
    // 副標 is 自動: a caption the model makes up, drawn as bars.
    expect(spec.text).toEqual({ kind: 'windows', value: 'Paris', caption: '' })
    expect([spec.look, spec.strip, spec.landmark, spec.w / spec.h]).toEqual(['geometric', true, 'eiffel', 1.5])
    // The background is an optional picker in 自訂內容: empty, the look's own paper; picked, that color.
    const pink = { ...r, variables: r.variables.map((v) => (v.key === 'paper' ? { ...v, value: '#ffd6e0' } : v)) }
    expect([spec.palette.paper === '#ffd6e0', sketchSpec(pink).palette.paper]).toEqual([false, '#ffd6e0'])
    // The place is a variable (a city, a country or a sight): another name, another landmark and another word.
    const tokyo = { ...r, variables: r.variables.map((v) => (v.key === 'city' ? { ...v, value: 'Tokyo' } : v)) }
    expect([sketchSpec(tokyo).landmark, sketchSpec(tokyo).text?.value]).toEqual(['tokyo', 'Tokyo'])
    // A name typed in Chinese is lettered as typed; a place with no known landmark gets the plain street.
    const penghu = { ...r, variables: r.variables.map((v) => (v.key === 'city' ? { ...v, value: '澎湖' } : v)) }
    expect([sketchSpec(penghu).landmark, sketchSpec(penghu).text?.value]).toEqual([undefined, '澎湖'])
  })

  it('changes the subject with the occasion it is shown for', () => {
    const r = get('folk-doodle')
    expect(sketchSpec(r, 'pet').motif).toBe('pet')
    expect(sketchSpec(r, 'people').motif).toBe('people')
  })

  it('keeps the same wobble seed while the recipe is edited', () => {
    const r = get('folk-doodle')
    expect(sketchSpec({ ...r, blocks: r.blocks.slice(0, 2) }).seed).toBe(sketchSpec(r).seed)
  })

  it('is plain data that survives JSON, which the editor keys its plate on', () => {
    for (const r of [...LIBRARY, ...BUILTIN])
      for (const occasion of [undefined, 'travel', 'people', 'object'] as const) {
        const spec = sketchSpec(r, occasion)
        expect(JSON.parse(JSON.stringify(spec)), `${r.id} ${occasion}`).toEqual(spec)
      }
  })

  it('draws an empty recipe as a blank outline', () => {
    const empty: Recipe = { id: 'draft-x', title: '', mode: 'transform', tags: [], variables: [], blocks: [], source: { platform: 'self' } }
    expect(sketchSpec(empty).technique).toBe('blank')
    expect(missingBlocks(empty)).toEqual(['preserve', 'style', 'format', 'color', 'typography', 'mood', 'avoid', 'priority'])
  })
})
