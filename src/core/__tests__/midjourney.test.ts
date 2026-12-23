import { describe, expect, it } from 'vitest'
import { assemble } from '../assemble'
import { BLOCK_BY_KIND, BLOCKS, MODE_RULES } from '../blocks'
import { hasCJK } from '../cjk'
import { parsePrompt } from '../parse'
import type { BlockValue, Recipe, TaskMode } from '../types'
import { BUILTIN } from '../../data/recipes'

const mj = (r: Recipe) => assemble(r, 'midjourney')
const recipe = (blocks: BlockValue[], mode: TaskMode = 'generate'): Recipe => ({ id: 'mj', title: '', mode, tags: [], variables: [], source: { platform: 'self' }, blocks })
const avoidText = (id: string) => BLOCK_BY_KIND.avoid.options.find((o) => o.id === id)!.text

describe('a Midjourney copy', () => {
  it('holds no Chinese the user did not type, so it is never sent to the translator', () => {
    for (const b of BLOCKS) for (const o of b.options) expect(hasCJK(o.midjourney ?? o.text), o.id).toBe(false)
    for (const rules of Object.values(MODE_RULES)) for (const r of rules.rules) expect(hasCJK(r.text), r.id).toBe(false)
    for (const r of BUILTIN) expect(hasCJK(mj(r).text), r.id).toBe(false)
  })

  it('keeps what the format block says in the user’s words', () => {
    const r = parsePrompt('A lighthouse at dusk.\n\nFORMAT\nPrint-ready A4 portrait poster with bleed.')
    expect(mj(r).text).toBe('A lighthouse at dusk, Print-ready A4 portrait poster with bleed')
  })

  it('reads a typed avoid list as --no terms, without markers, labels or periods', () => {
    expect(mj(parsePrompt('A lighthouse at dusk.\n\nAVOID\n- gradients\n- 3D rendering.')).text).toBe('A lighthouse at dusk --no gradients, 3D rendering')
    expect(mj(recipe([{ kind: 'task', options: [], text: 'A fox.' }, { kind: 'avoid', options: [], text: 'Negative prompt: blurry, lowres' }])).text).toBe(
      'A fox --no blurry, lowres',
    )
  })

  it('joins free text lines with commas where they do not end a sentence', () => {
    expect(mj(recipe([{ kind: 'style', options: [], text: '- watercolor\n- soft light\nQuiet morning.' }])).text).toBe('watercolor, soft light, Quiet morning')
  })

  it('says each parameter once, at the end: the picked canvas wins over a typed --ar', () => {
    const typed = parsePrompt('A lighthouse at dusk --ar 2:3 --stylize 250')
    expect(mj(typed).text).toBe('A lighthouse at dusk --ar 2:3 --stylize 250')
    const picked: Recipe = { ...typed, blocks: [...typed.blocks, { kind: 'format', options: ['r-9-16'] }] }
    expect(mj(picked).text).toBe('A lighthouse at dusk --ar 9:16 --stylize 250')
    // A typed --no joins the avoid block's.
    const avoided = recipe([{ kind: 'task', options: [], text: 'A fox --no blur' }, { kind: 'avoid', options: ['gradient'] }])
    expect(mj(avoided).text).toBe(`A fox --no ${avoidText('gradient')}, blur`)
  })

  it('leaves out what the mode hides, parameters included', () => {
    // 照片調色 has no canvas to choose: a 9:16 kept from an older version of the app says nothing.
    const graded = recipe([{ kind: 'task', options: ['tf-grade'] }, { kind: 'format', options: ['r-9-16'] }], 'grade')
    expect(mj(graded).text).not.toContain('--ar')
  })

  it('links --ar to the format block and --no to the avoid block', () => {
    const r = recipe([{ kind: 'task', options: ['gen-illustration'] }, { kind: 'format', options: ['r-1-1'] }, { kind: 'avoid', options: ['gradient'] }])
    const params = mj(r).segments.filter((s) => s.heading === 'PARAMS')
    expect(params.map((s) => [s.text.split(' ')[0], s.blockIndex])).toEqual([
      ['--ar', 1],
      ['--no', 2],
    ])
  })
})
