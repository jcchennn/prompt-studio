import { describe, expect, it } from 'vitest'
import { blockApplies, optionsFor } from '../assemble'
import { BLOCK_BY_KIND, BLOCK_ORDER, BLOCKS, CONFLICTS, conflictsIn, contradicted, toggleOption } from '../blocks'
import { isLockedPick, newDraft, settle } from '../defaults'
import { missingBlocks } from '../structure'
import type { BlockKind, OptionDef, Recipe, TaskMode } from '../types'

const MODES: TaskMode[] = ['generate', 'transform', 'grade']
const OPTION = new Map(BLOCKS.flatMap((b) => b.options.map((o) => [o.id, { block: b, option: o }] as const)))
const rendersIn = (id: string, mode: TaskMode) => {
  const hit = OPTION.get(id)!
  return (!hit.block.modes || hit.block.modes.includes(mode)) && (!hit.option.modes || hit.option.modes.includes(mode))
}

/** A click on a chip, as the editor makes it: toggle (adding the block when it is missing), then settle. */
function click(r: Recipe, kind: Exclude<BlockKind, 'custom'>, id: string): Recipe {
  const blocks = r.blocks.slice()
  let i = blocks.findIndex((b) => b.kind === kind && blockApplies(b, r.mode))
  if (i < 0) {
    i = blocks.findIndex((b) => BLOCK_ORDER.indexOf(b.kind) > BLOCK_ORDER.indexOf(kind))
    if (i < 0) i = blocks.length
    blocks.splice(i, 0, { kind, options: [] })
  } else if (isLockedPick(r, i, id)) return r
  blocks[i] = { ...blocks[i], options: toggleOption(BLOCK_BY_KIND[kind], blocks[i].options, id) }
  return settle(r, blocks, i, id).recipe
}

describe('the contradiction table', () => {
  it('names real options, once per pair, never two of one group', () => {
    const seen = new Set<string>()
    for (const [a, b] of CONFLICTS) {
      expect([OPTION.has(a), OPTION.has(b)], `${a}/${b}`).toEqual([true, true])
      const key = [a, b].sort().join('|')
      expect(seen.has(key), `twice: ${key}`).toBe(false)
      seen.add(key)
      const [x, y] = [OPTION.get(a)!, OPTION.get(b)!]
      const sameGroup = x.block === y.block && !!x.option.group && x.option.group === y.option.group
      expect(sameGroup, `${a}/${b} already exclude each other`).toBe(false)
    }
  })

  it('only holds pairs that can meet in some mode', () => {
    for (const [a, b] of CONFLICTS) expect(MODES.some((m) => rendersIn(a, m) && rendersIn(b, m)), `${a}/${b}`).toBe(true)
  })
})

/** A new recipe whose topic is written: 從零生圖 requires one, and it is no pick to make. */
const written = (mode: TaskMode) => {
  const r = newDraft([], mode)
  return { ...r, blocks: r.blocks.map((b) => (b.kind === 'subject' ? { ...b, topic: 'a walk by the sea' } : b)) }
}

describe.each(MODES)('picking any chip in %s', (mode) => {
  const draft = written(mode)
  const offered = BLOCKS.filter((d) => !d.modes || d.modes.includes(mode)).flatMap((d) =>
    optionsFor(d, mode)
      // As the editor offers them on a new recipe: an option that needs another (地名寫法 on 字母窗景) waits for it.
      .filter((o: OptionDef) => !o.hideIn?.includes(mode) && !o.needs)
      .map((o) => [d.kind as Exclude<BlockKind, 'custom'>, o.id] as const),
  )

  it('starts from a new recipe that contradicts nothing', () => {
    expect(conflictsIn(draft.blocks)).toEqual([])
    expect(missingBlocks(draft)).toEqual([])
    const against = contradicted(draft.blocks)
    for (const b of draft.blocks) for (const id of b.options) expect(against.has(id), id).toBe(false)
  })

  it.each(offered)('%s: %s leaves no contradiction and every required choice picked', (kind, id) => {
    const next = click(draft, kind, id)
    expect(conflictsIn(next.blocks)).toEqual([])
    expect(missingBlocks(next)).toEqual([])
  })
})

describe('a swap brings a fitting default back', () => {
  const picks = (r: Recipe, kind: BlockKind) => r.blocks.find((b) => b.kind === kind)?.options ?? []

  it('turns a new illustration into a photo, and a film look into a photo task', () => {
    const photo = click(written('generate'), 'task', 'gen-photo')
    expect(picks(photo, 'style')).toEqual(['film-35mm'])
    const film = click(written('generate'), 'style', 'film-35mm')
    expect(picks(film, 'task')).toEqual(['gen-photo'])
  })

  it('leaves graphite only a monochrome palette', () => {
    expect(picks(click(written('generate'), 'style', 'm-graphite'), 'color')).toEqual(['mono'])
  })

  it('keeps what 保留原貌 keeps', () => {
    const kept = click(written('transform'), 'preserve', 'composition')
    expect(contradicted(kept.blocks).has('close-up')).toBe(true)
    expect(picks(click(kept, 'composition', 'close-up'), 'preserve')).toEqual(['identity'])
  })
})
