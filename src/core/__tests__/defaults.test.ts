import { describe, expect, it } from 'vitest'
import { assemble } from '../assemble'
import { conflictsIn, dropConflicts, toggleOption, BLOCK_BY_KIND, BLOCK_ORDER } from '../blocks'
import { clickOption, heldSlots, isBlank, isLockedPick, newDraft, placeFor, resetStacking, restartIn, resettable, settle, switchIn, withDefaults } from '../defaults'
import { parsePrompt } from '../parse'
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

describe('a click on a chip', () => {
  it('leaves the only pick of a required choice and swaps it for another', () => {
    const r = draft('generate')
    const i = r.blocks.findIndex((b) => b.kind === 'format')
    expect(clickOption(r, i, 'r-9-16')).toBeNull()
    expect(clickOption(r, i, 'r-1-1')?.recipe.blocks[i].options).toEqual(['orient-portrait', 'r-1-1'])
  })

  it('puts a new block where its kind comes in the canonical order', () => {
    const r = draft('generate')
    const at = placeFor(r.blocks, 'composition')
    const order = [...r.blocks.slice(0, at), { kind: 'composition' as const }, ...r.blocks.slice(at)].map((b) => BLOCK_ORDER.indexOf(b.kind))
    expect(order).toEqual(order.toSorted((a, b) => a - b))
    expect(r.blocks[at - 1].kind).toBe('format')
    expect(placeFor([], 'mood')).toBe(0)
    expect(placeFor(r.blocks, 'custom')).toBe(r.blocks.length)
  })
})

describe('重設', () => {
  it('is offered only on long blocks of stacking options', () => {
    expect(resettable('preserve', 'transform')).toBe(true)
    expect(resettable('avoid', 'generate')).toBe(true)
    expect(resettable('mood', 'generate')).toBe(true)
    expect(resettable('format', 'generate')).toBe(false)
    expect(resettable('typography', 'generate')).toBe(false)
  })

  it('takes back stacking picks, keeps choose-one picks and text, and refills a required block', () => {
    const r = newDraft([], 'generate')
    const at = (k: string) => r.blocks.findIndex((b) => b.kind === k)
    const color = { kind: 'color' as const, options: ['bold-playful', 'misregister', 'soft-contrast'], text: '自己寫的' }
    const mood = { kind: 'mood' as const, options: ['quiet', 'poetic'] }
    const blocks = r.blocks.map((b) => (b.kind === 'color' ? color : b.kind === 'mood' ? mood : b))
    const recipe = { ...r, blocks }
    expect(resetStacking(recipe, at('color')).blocks[at('color')]).toEqual({ kind: 'color', options: ['bold-playful'], text: '自己寫的' })
    expect(resetStacking(recipe, at('mood')).blocks[at('mood')].options).toEqual(['warm'])
  })
})

describe('switching mode', () => {
  it('starts every setting over in the new mode, as a new draft would', () => {
    const r = { ...newDraft([], 'generate'), title: '京都', occasions: ['travel' as const], variables: [{ key: 'city', label: '城市', value: '京都' }] }
    const edited = { ...r, blocks: r.blocks.map((b) => (b.kind === 'mood' ? { ...b, options: ['quiet', 'poetic'] } : b.kind === 'subject' ? { ...b, topic: '{{city}}的街角' } : b)) }
    for (const mode of ['transform', 'grade'] as const) {
      const next = restartIn(edited, mode)
      expect(next.blocks).toEqual(newDraft([], mode).blocks)
      expect(next.variables).toEqual([])
      expect([next.id, next.title, next.occasions, next.mode]).toEqual([r.id, '京都', ['travel'], mode])
    }
  })
})

describe("the editor's mode switch", () => {
  const draft = { ...newDraft([], 'generate'), title: '京都' }
  const edited = { ...draft, blocks: draft.blocks.map((b) => (b.kind === 'mood' ? { ...b, options: ['quiet', 'poetic'] } : b)) }

  it('keeps the recipe from before a run of switches', () => {
    const one = switchIn(edited, 'transform')
    const two = switchIn(one.next, 'grade', one.run)
    expect(two.run?.before).toBe(edited)
    expect(two.next).toEqual(restartIn(edited, 'grade'))
  })

  it('brings the recipe back on switching back to its mode', () => {
    const one = switchIn(edited, 'transform')
    const two = switchIn(one.next, 'grade', one.run)
    const back = switchIn(two.next, 'generate', two.run)
    expect(back.next).toBe(edited)
    expect(back.run).toBeNull()
  })

  it('starts a new run once something else has changed', () => {
    const one = switchIn(edited, 'transform')
    const renamed = { ...one.next, title: '大阪' }
    const two = switchIn(renamed, 'generate', one.run)
    expect(two.run?.before).toBe(renamed)
    expect(two.next).toEqual(restartIn(renamed, 'generate'))
    expect(two.next.blocks.find((b) => b.kind === 'mood')?.options).toEqual(['warm'])
  })
})

describe('a draft worth keeping', () => {
  it('is blank as ＋ 新建 or a mode switch leaves it', () => {
    const draft = newDraft(['travel'])
    expect(isBlank(draft)).toBe(true)
    expect(isBlank(restartIn(draft, 'generate'))).toBe(true)
  })

  it('holds something once it has a name, a variable or any other pick', () => {
    const draft = newDraft([], 'generate')
    expect(isBlank({ ...draft, title: '阿嬤的八十大壽' })).toBe(false)
    expect(isBlank({ ...draft, variables: [{ key: 'city', label: '城市', value: '' }] })).toBe(false)
    expect(isBlank({ ...draft, blocks: draft.blocks.map((b) => (b.kind === 'subject' ? { ...b, topic: '全家在餐廳慶生' } : b)) })).toBe(false)
    expect(isBlank({ ...draft, blocks: draft.blocks.map((b) => (b.kind === 'mood' ? { ...b, options: ['quiet'] } : b)) })).toBe(false)
  })
})

describe('a pasted recipe with two blocks of a kind', () => {
  const pasted = parsePrompt('Make a poster of a lighthouse.\nLAYOUT: wide white margins\nRATIO: square\nSTYLE: watercolor')
  const formats = pasted.blocks.flatMap((b, i) => (b.kind === 'format' ? [i] : []))

  it('fills a required choice once, wherever it is picked', () => {
    expect(formats).toHaveLength(2)
    const second = formats[1]
    const blocks = pasted.blocks.slice()
    blocks[second] = { ...blocks[second], options: toggleOption(BLOCK_BY_KIND.format, blocks[second].options, 'r-1-1') }
    const { recipe } = settle(pasted, blocks, second, 'r-1-1')
    expect(recipe.blocks[formats[0]].options).toEqual([])
    expect(assemble(recipe, 'midjourney').text.match(/--ar/g)).toHaveLength(1)
    expect(assemble(recipe, 'paragraph').text).not.toContain('9:16')
  })

  it('leaves a pick free while the other block holds the same choice', () => {
    const r: Recipe = { ...pasted, blocks: [...pasted.blocks, { kind: 'style', options: ['hand-drawn'] }, { kind: 'style', options: ['film-35mm'] }] }
    const at = r.blocks.length - 2
    expect(isLockedPick(r, at, 'hand-drawn')).toBe(false)
    expect(isLockedPick({ ...r, blocks: r.blocks.slice(0, -1) }, at, 'hand-drawn')).toBe(true)
  })
})
