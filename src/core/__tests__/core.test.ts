import { existsSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { RECIPES as BUILTIN } from './fixtures'
import { assemble, missingVars, switchMode } from '../assemble'
import { BLOCK_BY_KIND, conflictsIn, toggleOption } from '../blocks'
import { parsePrompt } from '../parse'
import type { Recipe } from '../types'

const sample = (name: string) => {
  const p = resolve(__dirname, '../../../sample', name)
  return existsSync(p) ? readFileSync(p, 'utf8') : null
}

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

  it('every builtin recipe assembles to non-empty text in all formats', () => {
    for (const r of BUILTIN)
      for (const f of ['paragraph', 'sections', 'midjourney'] as const) expect(assemble(r, f).text.length).toBeGreaterThan(40)
  })
})

describe('switchMode', () => {
  const taskLine = (r: Recipe) => assemble(r, 'paragraph').segments.find((s) => s.kind === 'task')?.text

  it('keeps a task instruction when the task also has free text', () => {
    const recipe = BUILTIN.find((r) => r.id === 'travel-picturebook')!
    expect(taskLine(switchMode(recipe, 'transform'))).toBe(
      'Restyle the uploaded photo as a new artwork in the style described below, transforming the whole scene rather than parts of it. The theme is Kyoto.',
    )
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
  it('single paragraph becomes one task block (sample a)', () => {
    const raw = sample('a.txt')
    if (!raw) return
    const r = parsePrompt(raw)
    expect(r.mode).toBe('transform')
    expect(r.blocks).toHaveLength(1)
    expect(r.blocks[0].kind).toBe('task')
  })

  it('ALL-CAPS headings map to blocks (sample b)', () => {
    const raw = sample('b.txt')
    if (!raw) return
    const r = parsePrompt(raw)
    const kinds = r.blocks.map((b) => b.kind)
    expect(kinds[0]).toBe('task')
    expect(kinds).toEqual(expect.arrayContaining(['format', 'color', 'typography', 'mood', 'avoid', 'priority', 'custom']))
    expect(r.blocks.find((b) => b.heading?.startsWith('TOP 50%'))).toBeTruthy()
  })

  it('Chinese labels, preamble and 【】 variables (sample c)', () => {
    const raw = sample('c.txt')
    if (!raw) return
    const r = parsePrompt(raw)
    expect(r.variables).toEqual([{ key: 'var1', label: '倫敦', value: '倫敦' }])
    expect(r.blocks.map((b) => b.kind)).toEqual(['subject', 'subject', 'style', 'characters', 'color', 'avoid'])
    expect(JSON.stringify(r)).not.toContain('歡迎大家')
    const out = assemble({ ...r, variables: [{ key: 'var1', label: '倫敦', value: '京都' }] }, 'paragraph').text
    expect(out).toContain('主題京都')
    expect(out).not.toContain('{{')
  })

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
    expect(found.map((c) => [c.a.label, c.b.label])).toEqual([['照片寫實', '底片']])
  })

  it('unselects an option that is on', () => {
    expect(toggleOption(format, ['r-1-1', 'split-h'], 'r-1-1')).toEqual(['split-h'])
  })
})
