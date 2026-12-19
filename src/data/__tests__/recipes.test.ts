import { describe, expect, it } from 'vitest'
import { BLOCK_BY_KIND, BLOCK_ORDER, conflictsIn } from '../../core/blocks'
import { missingBlocks, requiredBlocks } from '../../core/structure'
import { LOOKS, OCCASIONS } from '../../core/taxonomy'
import { BUILTIN } from '../recipes'

describe.each(BUILTIN.map((r) => [r.title, r] as const))('built-in recipe %s', (_, r) => {
  const kinds = r.blocks.map((b) => b.kind)

  it('has occasions and a look', () => {
    expect(r.occasions?.length).toBeGreaterThan(0)
    for (const o of r.occasions ?? []) expect(OCCASIONS.map((x) => x.id)).toContain(o)
    expect(LOOKS.map((x) => x.id)).toContain(r.look)
  })

  it('has every required block, once', () => {
    for (const kind of requiredBlocks(r.mode)) expect(kinds.filter((k) => k === kind), kind).toHaveLength(1)
    expect(missingBlocks(r)).toEqual([])
  })

  it('keeps blocks in library order', () => {
    const order = kinds.filter((k) => k !== 'custom').map((k) => BLOCK_ORDER.indexOf(k))
    expect(order).toEqual([...order].sort((a, b) => a - b))
  })

  it('uses only known options that apply to its mode', () => {
    for (const b of r.blocks) {
      if (b.kind === 'custom') continue
      for (const id of b.options) {
        const opt = BLOCK_BY_KIND[b.kind].options.find((o) => o.id === id)
        expect(opt, `${b.kind}:${id}`).toBeDefined()
        expect(!opt?.modes || opt.modes.includes(r.mode), `${b.kind}:${id}`).toBe(true)
      }
    }
  })

  it('picks at most one option per group, and alone options alone', () => {
    for (const b of r.blocks) {
      if (b.kind === 'custom') continue
      const defs = b.options.map((id) => BLOCK_BY_KIND[b.kind as Exclude<typeof b.kind, 'custom'>].options.find((o) => o.id === id))
      const groups = defs.map((o) => o?.group).filter(Boolean)
      expect(new Set(groups).size, b.kind).toBe(groups.length)
      if (defs.some((o) => o?.alone)) expect(b.options, b.kind).toHaveLength(1)
    }
  })

  it('has no contradicting options', () => {
    expect(conflictsIn(r.blocks).map((c) => `${c.a.label} / ${c.b.label}`)).toEqual([])
  })

  it('has a variable when generating, and uses every variable', () => {
    if (r.mode === 'generate') expect(r.variables.length).toBeGreaterThan(0)
    const text = r.blocks.map((b) => b.text ?? '').join(' ')
    for (const v of r.variables) expect(text, v.key).toContain(`{{${v.key}}}`)
  })
})

it('built-in recipe ids are unique', () => {
  expect(new Set(BUILTIN.map((r) => r.id)).size).toBe(BUILTIN.length)
})
