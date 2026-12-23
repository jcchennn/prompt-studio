import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { fingerprint, followLibrary, recipeFrom, recipesFrom } from '../core/persisted'
import type { Recipe } from '../core/types'
import { ALL_RECIPES } from '../data/recipes'

const recipe = (id: string, title = id): Recipe => ({ id, title, mode: 'generate', tags: [], variables: [], blocks: [], source: { platform: 'self' } })

/** A fresh store module (it caches what it read) over an empty localStorage. */
async function freshStore() {
  const data = new Map<string, string>()
  vi.stubGlobal('localStorage', {
    getItem: (k: string) => data.get(k) ?? null,
    setItem: (k: string, v: string) => void data.set(k, v),
    removeItem: (k: string) => void data.delete(k),
  })
  return { store: await import('../store'), data }
}

const mine = { fallback: () => [] as Recipe[], read: recipesFrom }

describe('the store', () => {
  beforeEach(() => vi.resetModules())
  afterEach(() => vi.unstubAllGlobals())

  it('starts an update from what another tab wrote, so its recipes are never written over', async () => {
    const { store, data } = await freshStore()
    store.updateStored('mine', [recipe('x')], true, mine)
    // Another tab saves a new recipe.
    data.set('prompt-studio:mine', JSON.stringify([recipe('y'), recipe('x')]))
    const next = store.updateStored('mine', (m: Recipe[]) => m.map((r) => (r.id === 'x' ? { ...r, title: 'renamed' } : r)), true, mine)
    expect(next.map((r) => [r.id, r.title])).toEqual([
      ['y', 'y'],
      ['x', 'renamed'],
    ])
  })

  it('keeps an open recipe per tab: it does not start from another tab’s', async () => {
    const { store, data } = await freshStore()
    const how = { fallback: () => recipe('draft-a'), read: recipeFrom }
    store.updateStored('working', recipe('draft-a', 'mine'), false, how)
    data.set('prompt-studio:working', JSON.stringify(recipe('draft-b')))
    expect(store.updateStored('working', (r: Recipe) => ({ ...r, title: 'edited' }), false, how).id).toBe('draft-a')
  })

  it('keeps a copy of what it cannot read, and starts from the default', async () => {
    const { store, data } = await freshStore()
    data.set('prompt-studio:mine', '[{"id": "x", "blocks": [] }, ')
    expect(store.readStored('mine', mine)).toEqual([])
    expect([...data.keys()].filter((k) => k.startsWith('prompt-studio:mine:backup-'))).toHaveLength(1)
    // A list with one unreadable recipe keeps the rest, and a copy of the whole.
    data.set('prompt-studio:mine', JSON.stringify([recipe('a'), { title: 'no id' }]))
    expect(store.readStored('mine', mine).map((r) => r.id)).toEqual(['a'])
    expect([...data.keys()].filter((k) => k.startsWith('prompt-studio:mine:backup-'))).toHaveLength(2)
  })

  it('puts the open recipe aside for the error page’s fresh start', async () => {
    const { store, data } = await freshStore()
    data.set('prompt-studio:working', JSON.stringify(recipe('draft-x')))
    store.forget('working')
    expect(data.has('prompt-studio:working')).toBe(false)
    expect([...data.keys()].some((k) => k.startsWith('prompt-studio:working:backup-'))).toBe(true)
  })
})

describe('reading a stored recipe', () => {
  it('repairs what it can: missing lists, a block kind it does not know, a bad option', () => {
    const r = recipeFrom({
      id: 'old',
      blocks: [
        { kind: 'style', options: ['hand-drawn', 3] },
        { kind: 'sticker', options: ['x'], text: 'Add three stickers.' },
        { kind: 'mood', options: 'warm' },
        'nonsense',
      ],
    })
    expect(r).toMatchObject({ id: 'old', title: '', mode: 'generate', tags: [], variables: [], source: { platform: 'self' } })
    expect(r?.blocks).toEqual([
      { kind: 'style', options: ['hand-drawn'] },
      { kind: 'custom', heading: 'STICKER', options: [], text: 'Add three stickers.' },
      { kind: 'mood', options: [] },
    ])
  })

  it('reads a 轉換照片 recipe saved with 只調色調光 (before 照片調色 had a mode of its own) as 照片調色', () => {
    expect(recipeFrom({ id: 'g', mode: 'transform', blocks: [{ kind: 'task', options: ['tf-grade'] }] })?.mode).toBe('grade')
    expect(recipeFrom({ id: 't', mode: 'transform', blocks: [{ kind: 'style', options: ['hand-drawn'] }] })?.mode).toBe('transform')
  })

  it('gives up only without an id or blocks', () => {
    expect(recipeFrom({ title: 'x', blocks: [] })).toBeNull()
    expect(recipeFrom({ id: 'x' })).toBeNull()
    expect(recipeFrom('x')).toBeNull()
  })
})

describe('an open library recipe', () => {
  const lib = ALL_RECIPES.find((r) => r.result)!
  /** What opening it stores: a copy without the result image. */
  const opened = (): Recipe => ({ ...structuredClone(lib), result: undefined })
  const update: Recipe = { ...lib, blocks: lib.blocks.map((b, i) => (i === 0 ? { ...b, text: 'Reworded by an update.' } : b)) }

  it('counts the same as the library without its result image, whatever order a block was written in', () => {
    const reordered = { ...opened(), blocks: lib.blocks.map(({ kind, ...rest }) => ({ ...rest, kind })) }
    expect(fingerprint(opened())).toBe(fingerprint(lib))
    expect(fingerprint(reordered)).toBe(fingerprint(lib))
    expect(fingerprint(update)).not.toBe(fingerprint(lib))
  })

  it('follows a library update while it is as it was opened', () => {
    const shown = followLibrary(opened(), fingerprint(lib), update)
    expect(shown).toEqual(update)
    expect(shown).not.toBe(update)
  })

  it('stays as the user left it once edited', () => {
    const edited = { ...opened(), title: 'My take' }
    expect(followLibrary(edited, fingerprint(lib), update)).toBe(edited)
  })

  it('stays as it is when the library has not changed, or no fingerprint was kept', () => {
    const copy = opened()
    expect(followLibrary(copy, fingerprint(lib), lib)).toBe(copy)
    expect(followLibrary(copy, '', update)).toBe(copy)
  })
})
