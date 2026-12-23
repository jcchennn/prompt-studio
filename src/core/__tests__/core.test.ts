import { describe, expect, it } from 'vitest'
import { RECIPES as BUILTIN } from './fixtures'
import { assemble, missingVars, switchMode } from '../assemble'
import { BLOCK_BY_KIND, conflictsIn, toggleOption } from '../blocks'
import { settle } from '../defaults'
import { parsePrompt } from '../parse'
import { BUILTIN as LIBRARY } from '../../data/recipes'
import type { Recipe } from '../types'

describe('assemble', () => {
  const recipe = BUILTIN.find((r) => r.id === 'travel-picturebook')!

  it('paragraph interpolates variables and lists avoid terms', () => {
    const { text } = assemble(recipe, 'paragraph')
    expect(text).toContain('The theme is Kyoto.')
    expect(text).toContain('Small handwritten text "Kyoto" at the bottom.')
    expect(text).toMatch(/Avoid: photorealism, bird's-eye view, gradients/)
  })

  it('sections uses headings and keeps the task line first', () => {
    const { text } = assemble(recipe, 'sections')
    expect(text.startsWith('Create a single illustration.')).toBe(true)
    expect(text).toContain('\n\nFORMAT\nVertical 4:5 composition.')
    expect(text).toContain('AVOID\nPhotorealism, bird')
  })

  it('midjourney emits --ar and --no params', () => {
    const { text } = assemble(recipe, 'midjourney')
    expect(text).toMatch(/--ar 4:5 --no photorealism/)
    expect(text).not.toContain('Avoid:')
  })

  it('drops transform-only blocks in generate mode', () => {
    const r = { ...recipe, blocks: [...recipe.blocks, { kind: 'preserve' as const, options: ['identity'] }] }
    expect(assemble(r, 'paragraph').text).not.toContain('Preserve')
  })

  it('reports empty variables', () => {
    const r = { ...recipe, variables: [{ key: 'city', label: '城市', value: ' ' }] }
    expect(missingVars(r).map((v) => v.key)).toEqual(['city'])
    expect(assemble(r, 'paragraph').text).toContain('The theme is [城市].')
  })

  it('every builtin recipe, shipped or kept as a fixture, assembles to non-empty text in all formats', () => {
    for (const r of [...LIBRARY, ...BUILTIN])
      for (const f of ['paragraph', 'sections', 'midjourney'] as const) expect(assemble(r, f).text.length).toBeGreaterThan(40)
  })
})

describe('switchMode', () => {
  const taskLine = (r: Recipe) => assemble(r, 'paragraph').segments.find((s) => s.kind === 'task')?.text

  it('adds no task in 轉換照片: its fixed rules restyle, right after the task’s free text', () => {
    const recipe = BUILTIN.find((r) => r.id === 'travel-picturebook')!
    const switched = switchMode(recipe, 'transform')
    expect(switched.blocks.find((b) => b.kind === 'task')).toEqual(recipe.blocks.find((b) => b.kind === 'task'))
    expect(taskLine(switched)).toBe('The theme is Kyoto.')
    expect(assemble(switched, 'paragraph').text).toContain('The theme is Kyoto. Restyle the uploaded photo as a new artwork')
  })

  it('restores the original task for every builtin recipe when switching back', () => {
    for (const r of BUILTIN) {
      const other = r.mode === 'generate' ? 'transform' : 'generate'
      expect(taskLine(switchMode(switchMode(r, other), r.mode))).toBe(taskLine(r))
    }
  })

  it('leaves a task that is only free text unchanged', () => {
    const r = parsePrompt('Make a poster of a lighthouse.')
    expect(taskLine(switchMode(r, 'transform'))).toBe('Make a poster of a lighthouse.')
  })
})

describe('parsePrompt', () => {
  it('round-trips a pasted sectioned prompt in sections format', () => {
    const r = parsePrompt('Make a poster of [Taipei 101].\n\nCOLOR\nTwo inks only.\n\nAVOID\nGradients.')
    expect(r.variables[0].label).toBe('Taipei 101')
    expect(assemble(r, 'sections').text).toBe('Make a poster of Taipei 101.\n\nCOLOR\nTwo inks only.\n\nAVOID\nGradients.')
  })
})

describe('detectMode', () => {
  it('does not treat "照片寫實" (photorealism) as a photo transform', async () => {
    const { detectMode } = await import('../parse')
    expect(detectMode('避免：照片寫實、漸層')).toBe('generate')
    expect(detectMode('Transform the entire uploaded image')).toBe('transform')
    expect(detectMode('把這張照片變成插畫')).toBe('transform')
  })
})

describe('toggleOption', () => {
  const format = BLOCK_BY_KIND.format
  const typography = BLOCK_BY_KIND.typography

  it('keeps one aspect ratio but stacks layout options', () => {
    expect(toggleOption(format, ['r-1-1', 'split-h'], 'r-4-5')).toEqual(['r-4-5', 'split-h'])
    expect(toggleOption(format, ['r-3-4'], 'split-h')).toEqual(['r-3-4', 'split-h'])
    expect(toggleOption(format, ['r-3-4'], 'keep-ratio')).toEqual(['keep-ratio'])
  })

  it('lets "no text" stand alone', () => {
    expect(toggleOption(typography, ['handwritten-bottom'], 'none')).toEqual(['none'])
    expect(toggleOption(typography, ['none'], 'handwritten-bottom')).toEqual(['handwritten-bottom'])
  })

  it('keeps one position and one share for the original photo', () => {
    const original = BLOCK_BY_KIND.original
    expect(toggleOption(original, ['orig-top', 'orig-half', 'orig-graded'], 'orig-left')).toEqual(['orig-left', 'orig-half', 'orig-graded'])
    expect(toggleOption(original, ['orig-top', 'orig-half'], 'orig-third')).toEqual(['orig-top', 'orig-third'])
  })

  it('keeps one main task but stacks "each photo"', () => {
    const task = BLOCK_BY_KIND.task
    expect(toggleOption(task, ['tf-restyle'], 'tf-each')).toEqual(['tf-restyle', 'tf-each'])
    expect(toggleOption(task, ['tf-restyle', 'tf-each'], 'tf-grade')).toEqual(['tf-grade', 'tf-each'])
  })

  it('flags contradictions across blocks', () => {
    const found = conflictsIn([
      { kind: 'style', options: ['film-35mm'] },
      { kind: 'avoid', options: ['photoreal', 'busy'] },
    ])
    expect(found.map((c) => [c.a.label, c.b.label])).toEqual([['照片寫實', '底片攝影']])
  })

  it('unselects an option that is on', () => {
    expect(toggleOption(format, ['r-1-1', 'split-h'], 'r-1-1')).toEqual(['split-h'])
  })

  it('keeps a recipe’s own pick order, so a click and its undo read the same', () => {
    // 旅遊地名明信片 says its caption before the type details, unlike the library: its prompt is pinned.
    const postcard = LIBRARY.find((r) => r.id === 'letter-postcard')!
    const i = postcard.blocks.findIndex((b) => b.kind === 'typography')
    const picks = postcard.blocks[i].options
    const on = toggleOption(typography, picks, 'outline-thin')
    expect(on.filter((x) => x !== 'outline-thin')).toEqual(picks)
    expect(toggleOption(typography, on, 'outline-thin')).toEqual(picks)

    // Through the editor's click: the recipe, and so its prompt, comes back unchanged.
    const click = (r: Recipe, id: string) => {
      const blocks = r.blocks.slice()
      blocks[i] = { ...blocks[i], options: toggleOption(typography, blocks[i].options, id) }
      return settle(r, blocks, i, id).recipe
    }
    expect(click(click(postcard, 'outline-thin'), 'outline-thin')).toEqual(postcard)
    expect(click(click(postcard, 'subline-custom'), 'subline-auto')).toEqual(postcard)
  })

  it('puts a swapped pick where the old one was, and new picks in library order', () => {
    expect(toggleOption(typography, ['letter-windows', 'subline-auto', 'exact-type'], 'subline-none')).toEqual(['letter-windows', 'subline-none', 'exact-type'])
    const avoid = BLOCK_BY_KIND.avoid
    const clicked = ['busy', 'gradient', 'photoreal'].reduce((picks, id) => toggleOption(avoid, picks, id), [] as string[])
    expect(clicked).toEqual(['photoreal', 'gradient', 'busy'])
  })
})
