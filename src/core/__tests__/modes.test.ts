import { describe, expect, it } from 'vitest'
import { assemble, optionsFor, switchMode } from '../assemble'
import { BLOCK_BY_KIND, BLOCKS, CONFLICTS, contradicted, dropConflicts, refLabel } from '../blocks'
import { stepsFor } from '../steps'
import { requiredBlocks } from '../structure'
import type { Recipe, TaskMode } from '../types'
import { RECIPES as BUILTIN } from './fixtures'

const offered = (mode: TaskMode) =>
  new Set(BLOCKS.filter((d) => !d.modes || d.modes.includes(mode)).flatMap((d) => optionsFor(d, mode).filter((o) => !o.hideIn?.includes(mode)).map((o) => o.id)))

describe('照片調色 mode', () => {
  it('offers nothing that contradicts grading', () => {
    const ids = offered('grade')
    expect(ids.has('tf-grade')).toBe(true)
    for (const id of ['photoreal', 'orig-top', 'tf-restyle', 'r-4-5', 'folk-flat', 'none', 'identity']) expect(ids.has(id), id).toBe(false)
    const pairs = CONFLICTS.filter(([a, b]) => ids.has(a) && ids.has(b) && (a === 'tf-grade' || b === 'tf-grade'))
    expect(pairs).toEqual([])
  })

  it('is no longer offered as a 轉換照片 task', () => {
    expect(offered('transform').has('tf-grade')).toBe(false)
  })

  it('needs no canvas, layout or lettering', () => {
    expect(requiredBlocks('grade')).toEqual(['task', 'color', 'mood', 'avoid', 'priority'])
    const film = BUILTIN.find((r) => r.id === 'film-portrait')!
    expect(stepsFor(film).map((s) => s.id)).toEqual(['job', 'look', 'finish'])
  })

  it('always says its fixed rules right after the task, whatever is picked', () => {
    const flash = BUILTIN.find((r) => r.id === 'flash-portrait')!
    const { segments, text } = assemble(flash, 'paragraph')
    expect(segments.map((s) => s.heading).slice(0, 2)).toEqual(['TASK', 'GROUND RULES'])
    expect(segments[1].blockIndex).toBe(-1)
    expect(text).toContain('Do not add, remove, move or redraw anything in the photo.')
    expect(text).toContain('no fake AI look')
    const bare: Recipe = { ...flash, blocks: [] }
    expect(assemble(bare, 'midjourney').text).toMatch(/^Create one independent result for each uploaded photo. Never combine photos into a collage, Do not add, remove/)
    const restyled = assemble(switchMode(flash, 'transform'), 'paragraph').text
    expect(restyled).not.toContain('Do not add, remove')
    expect(restyled).toContain('Create one independent result for each uploaded photo.')
  })

  it('swaps the main task when switching between photo modes', () => {
    const restyle = BUILTIN.find((r) => r.id === 'folk-doodle')!
    const graded = switchMode(restyle, 'grade')
    const task = (r: Recipe) => r.blocks.find((b) => b.kind === 'task')!.options
    expect(task(graded)).toContain('tf-grade')
    expect(assemble(graded, 'paragraph').text).toMatch(/^Retouch the uploaded photo/)
    // 轉換照片 has no task to choose: its fixed rules restyle, whatever the hidden task block holds.
    const back = assemble(switchMode(graded, 'transform'), 'paragraph').text
    expect(back).toMatch(/^Restyle the uploaded photo/)
    expect(back).not.toContain('Retouch')
    expect(task(switchMode(switchMode(graded, 'transform'), 'grade'))).toEqual(task(graded))
  })

  it('says only the fixed task in a 轉換照片 recipe saved with an old task', () => {
    for (const id of ['tf-grade', 'tf-bg', 'tf-restyle', 'tf-each']) {
      const old: Recipe = { id: 'old', title: '', mode: 'transform', tags: [], variables: [], source: { platform: 'self' }, blocks: [{ kind: 'task', options: [id] }] }
      const text = assemble(old, 'paragraph').text
      expect(text).toMatch(/^Restyle the uploaded photo/)
      expect(text.split('Restyle the uploaded photo')).toHaveLength(2)
      expect(text).not.toMatch(/Retouch|Replace only the background/)
    }
  })
})

describe('contradictions', () => {
  const blocks = [
    { kind: 'composition' as const, options: ['negative-space'] },
    { kind: 'subject' as const, options: ['landmark-set'] },
  ]

  it('take back what a pick contradicts, in any block', () => {
    const picked = [{ ...blocks[0], options: ['one-street'] }, blocks[1]]
    const { blocks: next, dropped } = dropConflicts([{ ...picked[0], options: ['negative-space', 'one-street'] }, picked[1]], 'one-street')
    expect(next[0].options).toEqual(['one-street'])
    expect(dropped.map(refLabel)).toEqual(['大量留白'])
    expect(dropConflicts(blocks, 'symmetry').dropped.map(refLabel)).toEqual(['主次地標'])
  })

  it('name the pick an option would take back', () => {
    const map = contradicted(blocks)
    expect(map.get('one-street')).toBe('大量留白')
    expect(map.get('symmetry')).toBe('主次地標')
    expect(map.has('eye-level')).toBe(false)
  })

  it('only pair options that exist', () => {
    const all = new Set(BLOCKS.flatMap((d) => d.options.map((o) => o.id)))
    for (const [a, b] of CONFLICTS) expect([all.has(a), all.has(b)], `${a}/${b}`).toEqual([true, true])
    expect(BLOCK_BY_KIND.task.options.find((o) => o.id === 'tf-grade')?.label).toBe('調色')
  })
})
