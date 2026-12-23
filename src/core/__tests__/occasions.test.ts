import { describe, expect, it } from 'vitest'
import { RECIPES as BUILTIN } from './fixtures'
import { landmarkOf, sketchSpec } from '../sketch'
import { BUILTIN as LIBRARY } from '../../data/recipes'
import { inOccasion, OCCASION_OF, occasionsOf, OCCASIONS } from '../taxonomy'
import type { Recipe } from '../types'

const saved = (occasions: Recipe['occasions']): Recipe => ({ ...BUILTIN[0], id: 'mine-x', occasions })

describe('occasions', () => {
  it('offers 風景, 肖像 and 物品', () => {
    expect(OCCASIONS.map((o) => o.label)).toEqual(['風景', '肖像', '物品'])
  })

  it('folds retired ids into an offered occasion, and lists 通用 under every one', () => {
    const offered = OCCASIONS.map((o) => o.id) as string[]
    for (const to of Object.values(OCCASION_OF)) expect([...offered, 'any']).toContain(to)
    expect(inOccasion(saved(['pet']), 'people')).toBe(true)
    expect(inOccasion(saved(['milestone']), 'people')).toBe(true)
    expect(inOccasion(saved(['everyday']), 'object')).toBe(true)
    expect(inOccasion(saved(['everyday']), 'people')).toBe(false)
    expect(occasionsOf(saved(['general']))).toEqual(['travel', 'people', 'object'])
    expect(occasionsOf(saved(undefined))).toEqual([])
  })

  it('never tags a built-in recipe with the retired 通用: one that suits any photo carries every occasion', () => {
    for (const r of LIBRARY) expect(r.occasions, r.id).not.toContain('general')
  })

  it('lists every offered occasion with at least two of the old recipes, through the ids they fold into', () => {
    for (const o of OCCASIONS) expect(BUILTIN.filter((r) => inOccasion(r, o.id)).length).toBeGreaterThanOrEqual(2)
  })

  it('opens no occasion of the shipped library empty', () => {
    for (const o of OCCASIONS) expect(LIBRARY.filter((r) => inOccasion(r, o.id)).length, o.id).toBeGreaterThanOrEqual(1)
  })

  it('draws a poster under 物品 as an event, other recipes as a still life', () => {
    const get = (id: string) => BUILTIN.find((r) => r.id === id)!
    expect(sketchSpec(get('riso-poster'), 'object').motif).toBe('cake')
    expect(sketchSpec(get('folk-doodle'), 'object').motif).toBe('still')
    // A recipe saved with 通用 keeps drawing as before.
    expect(sketchSpec(get('riso-poster'), 'general').motif).toBe('cake')
  })
})

describe('portrait cast', () => {
  const withBlocks = (subject: string[], composition: string[]): Recipe => ({
    ...BUILTIN[0],
    blocks: [{ kind: 'subject', options: subject }, { kind: 'composition', options: composition }],
  })
  const cast = (subject: string[], composition: string[] = []) => sketchSpec(withBlocks(subject, composition), 'people').cast

  it('draws the keepsake scene, half-length with a dog, when nothing is picked', () => {
    expect(cast([])).toMatchObject({ count: 'default', crop: 'half', pet: 'with' })
  })

  it('follows the 人物, 寵物 and 取景 options', () => {
    expect(cast(['solo'], ['full-length'])).toMatchObject({ count: 'solo', crop: 'full', pet: 'none' })
    expect(cast(['pair', 'with-pet'])).toMatchObject({ count: 'pair', crop: 'half', pet: 'with' })
    expect(cast(['locals']).count).toBe('default')
    expect(cast(['solo', 'locals']).count).toBe('solo')
    expect(cast(['single-subject']).count).toBe('solo')
    expect(cast(['pet-lead']).pet).toBe('lead')
    expect(cast(['no-people'])).toMatchObject({ count: 'none', crop: 'half', pet: 'lead' })
  })

  it('follows the 關係 option, and never makes a couple of one person or a crowd', () => {
    expect(cast(['pair', 'friends']).bond).toBe('friends')
    expect(cast(['pair', 'couple']).bond).toBe('couple')
    expect(cast(['solo', 'couple']).bond).toBe('family')
    const bonds = new Set(['folk-doodle', 'film-portrait', 'flash-portrait'].map((id) => sketchSpec(BUILTIN.find((r) => r.id === id)!, 'people').cast.bond))
    expect(bonds.size).toBe(3)
  })

  it('puts the landmark of the place the recipe names behind the 風景 street', () => {
    const at = (value: string) => landmarkOf({ ...BUILTIN[0], id: 'mine-x', variables: [{ key: 'city', label: '城市', value }] })
    expect(sketchSpec(BUILTIN.find((r) => r.id === 'travel-picturebook')!).landmark).toBe('pagoda')
    expect([at('巴黎'), at('London'), at('東京'), at('台北'), at('富士山'), at('Rome'), at('雪梨'), at('Cairo'), at('首爾'), at('Singapore'), at('紐約')]).toEqual([
      'eiffel', 'bigben', 'tokyo', 'taipei101', 'fuji', 'colosseum', 'opera', 'pyramids', 'seoul', 'marinabay', 'liberty',
    ])
    // A place with no landmark of its own, or no place at all, draws a plain street: never someone else's sight.
    expect(at('Reykjavik')).toBeUndefined()
    expect(landmarkOf({ ...BUILTIN[0], id: 'mine-x', variables: [], blocks: [] })).toBeUndefined()
  })
})
