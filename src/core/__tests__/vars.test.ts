import { describe, expect, it } from 'vitest'
import { assemble, interpolate, missingVars } from '../assemble'
import { landmarkOf, sketchSpec } from '../sketch'
import type { BlockValue, Recipe, VarDef } from '../types'
import { sentences } from '../vars'

const recipe = (blocks: BlockValue[], variables: VarDef[] = []): Recipe => ({ id: 'v', title: '', mode: 'generate', tags: [], variables, source: { platform: 'self' }, blocks })

describe('variables in a recipe’s words', () => {
  it('leaves a {{name}} no variable has as typed', () => {
    expect(interpolate('Our trip to {{city}}.', [])).toBe('Our trip to {{city}}.')
    expect(interpolate('我們在{{城市}}的旅行', [])).toBe('我們在{{城市}}的旅行')
  })

  it('drops only the sentence of an empty optional variable, keeping decimals and other lines', () => {
    const paper: VarDef = { key: 'paper', label: '背景色', value: '', optional: true, kind: 'color' }
    expect(sentences('Lines 1.5 mm wide. Paper: {{paper}}.\nInk stays blue.')).toEqual(['Lines 1.5 mm wide. ', 'Paper: {{paper}}.', '\n', 'Ink stays blue.'])
    expect(interpolate('Lines 1.5 mm wide. Paper: {{paper}}.\nInk stays blue.', [paper])).toBe('Lines 1.5 mm wide.\nInk stays blue.')
    expect(interpolate('背景用{{paper}}。字用藍色。', [paper])).toBe('字用藍色。')
  })

  it('counts a variable named in a topic or place as missing until filled', () => {
    const city: VarDef = { key: 'city', label: '地點', value: '' }
    const r = recipe([{ kind: 'subject', options: [], topic: 'A street corner', place: '{{ city }}' }], [city])
    expect(missingVars(r)).toEqual([city])
    expect(missingVars({ ...r, variables: [{ ...city, value: 'Kyoto' }] })).toEqual([])
    expect(assemble({ ...r, variables: [{ ...city, value: 'Kyoto' }] }, 'paragraph').text).toContain('Place: Kyoto.')
  })
})

describe('variables in the sketch', () => {
  it('finds the landmark of a place given as a variable, by whole words', () => {
    const place = (p: string, vars: VarDef[] = []) => landmarkOf(recipe([{ kind: 'subject', options: [], place: p }], vars))
    expect(place('{{city}}', [{ key: 'city', label: '城市', value: 'Kyoto' }])).toBe('pagoda')
    expect(place('Rome')).toBe('colosseum')
    expect(place('a monochrome harbor')).toBeUndefined()
    expect(place('a Japanese garden')).toBeUndefined()
    expect(place('京都的巷子')).toBe('pagoda')
  })

  it('letters the value of a variable written with spaces in its braces', () => {
    const r = recipe(
      [
        { kind: 'task', options: ['gen-poster'] },
        { kind: 'typography', options: ['letter-windows'], text: 'The place name: “{{ city }}”.' },
      ],
      [{ key: 'city', label: '城市', value: 'Paris' }],
    )
    expect(sketchSpec(r).text).toMatchObject({ kind: 'windows', value: 'Paris' })
  })
})
