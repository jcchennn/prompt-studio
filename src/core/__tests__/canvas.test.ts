import { describe, expect, it } from 'vitest'
import { assemble } from '../assemble'
import { canvasLabel } from '../blocks'
import { sketchSpec } from '../sketch'
import type { Recipe } from '../types'

const recipe = (format: string[]): Recipe => ({
  id: 'canvas-test',
  title: 't',
  mode: 'generate',
  tags: [],
  variables: [],
  source: { platform: 'self' },
  blocks: [
    { kind: 'task', options: ['gen-illustration'] },
    { kind: 'format', options: format },
  ],
})

describe('ratio and orientation', () => {
  it('turn a ratio when the other orientation is picked', () => {
    const r = recipe(['orient-landscape', 'r-4-5'])
    expect(assemble(r, 'paragraph').text).toContain('Horizontal 5:4 composition.')
    expect(assemble(r, 'paragraph').text).not.toContain('orientation')
    expect(assemble(r, 'midjourney').text).toContain('--ar 5:4')
    expect(canvasLabel(['orient-landscape', 'r-4-5'])).toBe('5:4 橫式')
    expect([sketchSpec(r).w > sketchSpec(r).h]).toEqual([true])
  })

  it('keep the old sentence when no orientation is picked', () => {
    expect(assemble(recipe(['r-3-4']), 'paragraph').text).toContain('Strict 3:4 vertical composition.')
    expect(assemble(recipe(['orient-portrait', 'r-3-4']), 'paragraph').text).toContain('Strict 3:4 vertical composition.')
    expect(canvasLabel(['r-3-4'])).toBe('3:4 直式')
  })

  it('size a postcard as A6, landscape unless turned', () => {
    expect(assemble(recipe(['r-postcard']), 'paragraph').text).toContain('148 × 100 mm (A6), horizontal')
    expect(assemble(recipe(['orient-portrait', 'r-postcard']), 'paragraph').text).toContain('100 × 148 mm (A6), vertical')
    expect(assemble(recipe(['orient-portrait', 'r-postcard']), 'midjourney').text).toContain('--ar 2:3')
    expect(canvasLabel(['r-postcard'])).toBe('明信片 橫式')
  })

  it('ignore orientation on a square, and say it alone when no ratio is picked', () => {
    expect(assemble(recipe(['orient-landscape', 'r-1-1']), 'midjourney').text).toContain('--ar 1:1')
    expect(canvasLabel(['orient-landscape', 'r-1-1'])).toBe('1:1')
    expect(assemble(recipe(['orient-landscape']), 'paragraph').text).toContain('Horizontal (landscape) orientation.')
  })

  it('still read the 16:9 option saved before orientation had its own chips', () => {
    expect(assemble(recipe(['r-16-9']), 'midjourney').text).toContain('--ar 16:9')
    expect(canvasLabel(['r-16-9'])).toBe('16:9 橫式')
  })
})
