import { describe, expect, it } from 'vitest'
import { BLOCK_ORDER } from '../blocks'
import { setLocale } from '../../i18n'
import { libraryKinds, PARAMS_STEP, STEPS, stepAt, stepDone, stepIndexOf, stepKinds, stepsFor, varsStep } from '../steps'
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

describe('a library recipe', () => {
  const generate = BUILTIN.find((r) => r.id === 'travel-picturebook')!
  const transform = BUILTIN.find((r) => r.mode === 'transform')!
  const grade = BUILTIN.find((r) => r.mode === 'grade')!

  it('asks for its parameters, then only the canvas and the layout', () => {
    expect(stepsFor(generate, true).map((s) => s.label)).toEqual(['版面', '構圖與文字', '自訂內容'])
    expect(stepsFor({ ...transform, variables: [] }, true).map((s) => s.label)).toEqual(['版面', '構圖與文字'])
    expect(libraryKinds('generate')).toEqual(['format', 'composition', 'typography'])
    expect(libraryKinds('transform')).toEqual(['format', 'original', 'composition', 'typography'])
  })

  it('keeps every step of a 照片調色 recipe, and of the user’s own recipes', () => {
    expect(stepsFor(grade, true)).toEqual(stepsFor(grade))
    expect(stepsFor(generate).map((s) => s.id)).toEqual(['job', 'content', 'look', 'layout', 'finish'])
  })

  it('keeps its place when saved as a copy: 自訂內容 becomes 主題, where the variables are', () => {
    const library = stepsFor(generate, true)
    const own = stepsFor(generate)
    expect(own[stepAt(own, 'params')].id).toBe('content')
    expect(own[stepAt(own, 'layout')].id).toBe('layout')
    expect(library[stepAt(library, 'content')].id).toBe('params')
    expect(stepAt(library, 'look')).toBe(0)
    expect(stepAt(library, null)).toBe(0)
    expect(library[varsStep(library)].id).toBe('params')
    expect(own[varsStep(own)].id).toBe('content')
  })

  it('names its steps in the language shown', () => {
    setLocale('en')
    const english = stepsFor(generate, true).map((s) => s.label)
    setLocale('zh-Hant')
    expect(english).toEqual(['Canvas', 'Composition and text', 'Your details'])
  })

  it('counts the parameters step done once every variable is filled', () => {
    const empty = { ...generate, variables: generate.variables.map((v) => ({ ...v, value: '' })) }
    expect(stepDone(PARAMS_STEP, empty)).toBe(false)
    expect(stepDone(PARAMS_STEP, generate)).toBe(generate.variables.every((v) => v.value.trim() !== ''))
    // An optional variable may stay empty (旅遊地名明信片's 背景色).
    const city = { key: 'city', label: '地點', value: 'Paris' }
    expect(stepDone(PARAMS_STEP, { ...generate, variables: [city, { key: 'paper', label: '背景色', value: '', kind: 'color' as const, optional: true }] })).toBe(true)
  })
})

describe('step names', () => {
  it('name what each step decides, per mode', () => {
    const r = BUILTIN.find((x) => x.mode === 'generate')!
    expect(stepsFor(r).map((s) => s.label)).toEqual(['類型與版面', '主題', '風格', '構圖與文字', '注意事項'])
    expect(stepsFor({ ...r, mode: 'transform', blocks: [] }).map((s) => s.label)).toEqual(['類型與版面', '保留原貌', '風格', '構圖與文字', '注意事項'])
    expect(stepsFor({ ...r, mode: 'grade', blocks: [] })[0].label).toBe('類型')
  })
})
