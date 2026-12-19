import { describe, expect, it } from 'vitest'
import { assemble } from '../assemble'
import { conflictsIn, dropConflicts, toggleOption, BLOCK_BY_KIND } from '../blocks'
import { heldSlots, isLockedPick, withDefaults } from '../defaults'
import { missingBlocks } from '../structure'
import type { Recipe, TaskMode } from '../types'

const draft = (mode: TaskMode): Recipe =>
  withDefaults({ id: 'draft-x', title: '', mode, occasions: [], tags: [], variables: [], blocks: [], source: { platform: 'self' } })
const picks = (r: Recipe) => Object.fromEntries(r.blocks.map((b) => [b.kind, b.options]))

describe('required choices start picked, like radio buttons', () => {
  it('gives a new recipe every required choice, on an Instagram Stories canvas', () => {
    expect(picks(draft('generate'))).toEqual({
      task: ['gen-illustration'],
      subject: [],
      style: ['hand-drawn'],
      format: ['orient-portrait', 'r-9-16'],
      color: ['restrained-7'],
      typography: ['none'],
      mood: ['warm'],
      avoid: ['ai-look'],
      priority: ['restraint'],
    })
    expect(picks(draft('transform'))).toMatchObject({ preserve: ['identity'], format: ['orient-portrait', 'r-9-16'] })
    expect(picks(draft('transform')).task).toBeUndefined()
    expect(picks(draft('grade'))).toEqual({ task: ['tf-grade'], color: ['film-warm'], mood: ['warm'], avoid: ['ai-look'], priority: ['faithful'] })
    // The topic is the one required thing a new recipe cannot pick for the user: 從零生圖 asks for it.
    expect(missingBlocks(draft('generate'))).toEqual(['subject'])
    for (const mode of ['transform', 'grade'] as const) expect(missingBlocks(draft(mode))).toEqual([])
    for (const mode of ['generate', 'transform', 'grade'] as const) {
      expect(conflictsIn(draft(mode).blocks)).toEqual([])
    }
    expect(assemble(draft('generate'), 'paragraph').text).toContain('Vertical 9:16 composition for stories.')
  })

  it('never lets the only pick of a required choice be clicked away', () => {
    const r = draft('generate')
    const at = (kind: string) => r.blocks.findIndex((b) => b.kind === kind)
    expect(isLockedPick(r, at('style'), 'hand-drawn')).toBe(true)
    expect(isLockedPick(r, at('format'), 'r-9-16')).toBe(true)
    expect(isLockedPick(r, at('typography'), 'none')).toBe(true)
    expect(isLockedPick(r, at('mood'), 'warm')).toBe(true)
    // Stacking options and optional groups come and go freely.
    const more: Recipe = { ...r, blocks: r.blocks.map((b) => (b.kind === 'mood' ? { ...b, options: ['warm', 'quiet'] } : b.kind === 'style' ? { ...b, options: ['hand-drawn', 'm-watercolor', 'doodles'] } : b)) }
    expect(isLockedPick(more, at('mood'), 'warm')).toBe(false)
    expect(isLockedPick(more, at('style'), 'm-watercolor')).toBe(false)
    expect(isLockedPick(more, at('style'), 'doodles')).toBe(false)
  })

  it('gives back a default when a pick elsewhere takes a required choice away', () => {
    const r = draft('generate')
    const at = r.blocks.findIndex((b) => b.kind === 'style')
    const ukiyoe: Recipe = { ...r, blocks: r.blocks.map((b, i) => (i === at ? { ...b, options: ['ukiyoe'] } : b)) }
    const blocks = ukiyoe.blocks.slice()
    blocks[at] = { ...blocks[at], options: toggleOption(BLOCK_BY_KIND.style, blocks[at].options, 'm-watercolor') }
    const dropped = dropConflicts(blocks, 'm-watercolor').blocks
    expect(dropped[at].options).toEqual(['m-watercolor'])
    expect(withDefaults({ ...r, blocks: dropped }, heldSlots(ukiyoe)).blocks[at].options).toEqual(['hand-drawn', 'm-watercolor'])
  })

  it('leaves a choice empty when every option of it contradicts the recipe', () => {
    const r = draft('transform')
    const blocks = r.blocks.map((b) => (b.kind === 'format' ? { ...b, options: ['keep-ratio'] } : b))
    expect(withDefaults({ ...r, blocks }).blocks.find((b) => b.kind === 'format')!.options).toEqual(['keep-ratio'])
  })
})
