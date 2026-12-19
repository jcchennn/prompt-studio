import { describe, expect, it } from 'vitest'
import { RECIPES as BUILTIN } from './fixtures'
import { sketchSpec } from '../sketch'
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

  it('draws posters, characters and woodblock landscapes', () => {
    expect(sketchSpec(get('riso-poster')).framing).toBe('poster')
    expect(sketchSpec(get('riso-poster')).text).toEqual({ kind: 'headline', value: 'Night Market Zine Fair' })
    expect(sketchSpec(get('clay-character')).framing).toBe('close')
    expect(sketchSpec(get('ukiyoe-landscape')).motif).toBe('landscape')
    expect(sketchSpec(get('tilt-shift-city')).tiltShift).toBe(true)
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

  it('draws an empty recipe as a blank outline', () => {
    const empty: Recipe = { id: 'draft-x', title: '', mode: 'transform', tags: [], variables: [], blocks: [], source: { platform: 'self' } }
    expect(sketchSpec(empty).technique).toBe('blank')
    expect(missingBlocks(empty)).toEqual(['preserve', 'style', 'format', 'color', 'typography', 'mood', 'avoid', 'priority'])
  })
})
