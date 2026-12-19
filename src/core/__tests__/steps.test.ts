import { describe, expect, it } from 'vitest'
import { BLOCK_ORDER } from '../blocks'
import { STEPS, stepDone, stepIndexOf, stepKinds } from '../steps'
import { RECIPES as BUILTIN } from './fixtures'

describe('guided steps', () => {
  it('put every block kind in exactly one step', () => {
    for (const kind of BLOCK_ORDER) expect(STEPS.filter((s) => s.kinds.includes(kind)), kind).toHaveLength(1)
    expect(STEPS.flatMap((s) => s.kinds)).toHaveLength(BLOCK_ORDER.length)
  })

  it('leave transform-only blocks out of a generate recipe', () => {
    expect(stepKinds(STEPS[0], 'generate')).toEqual(['task', 'format'])
    expect(stepKinds(STEPS[0], 'transform')).toEqual(['format', 'original'])
    expect(stepKinds(STEPS[1], 'transform')).toEqual(['preserve'])
    expect(stepKinds(STEPS[2], 'transform')).toEqual(['style', 'characters', 'color', 'mood'])
  })

  it('find the step that holds a block', () => {
    expect(STEPS[stepIndexOf('color')].id).toBe('look')
    expect(STEPS[stepIndexOf('format')].id).toBe('job')
    expect(STEPS[stepIndexOf('custom')].id).toBe('finish')
  })

  it('mark a step done only when it has something and no required block is missing', () => {
    const r = BUILTIN[0]
    expect(stepDone(STEPS[2], r)).toBe(true)
    const noStyle = { ...r, blocks: r.blocks.filter((b) => b.kind !== 'style') }
    expect(stepDone(STEPS[2], noStyle)).toBe(false)
    expect(stepDone(STEPS[2], { ...r, blocks: [] })).toBe(false)
  })
})
