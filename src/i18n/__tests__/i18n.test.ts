import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import { BLOCK_BY_KIND, BLOCKS, canvasLabel, GROUP_LABEL, MODE_RULES, MORE_LABEL, optionLines } from '../../core/blocks'
import { optionsFor } from '../../core/assemble'
import { creditText } from '../../core/credit'
import { stepsFor } from '../../core/steps'
import { MODES, OCCASIONS } from '../../core/taxonomy'
import { BUILTIN } from '../../data/recipes'
import { STYLES } from '../../theme'
import { BLOCKS_EN, GROUPS_EN, MORE_EN, OPTIONS_EN, RECIPES_EN, RULES_EN } from '../catalog.en'
import { en } from '../en'
import { detectLocale, recipeTitle, setLocale, varLabel } from '..'
import { zhHant } from '../zh-Hant'

const HAN = /\p{Script=Han}/u

/** The shape of a message object: its keys, array lengths and which entries are functions (with their arity). */
function shape(x: unknown): unknown {
  if (typeof x === 'function') return `fn/${x.length}`
  if (Array.isArray(x)) return x.map(shape)
  if (x && typeof x === 'object') return Object.fromEntries(Object.entries(x).map(([k, v]) => [k, shape(v)]))
  return typeof x
}

afterEach(() => setLocale('zh-Hant'))

describe('the English catalog', () => {
  const options = BLOCKS.flatMap((b) => b.options.map((o) => o.id))
  const rules = Object.values(MODE_RULES).flatMap((m) => m.rules.map((r) => r.id))

  it('names every block, option, line and fixed rule, including retired ones that saved recipes still show', () => {
    expect(BLOCKS.filter((b) => !BLOCKS_EN[b.kind]).map((b) => b.kind)).toEqual([])
    expect(options.filter((id) => !OPTIONS_EN[id])).toEqual([])
    expect(Object.keys(GROUP_LABEL).filter((k) => !GROUPS_EN[k])).toEqual([])
    expect(Object.keys(MORE_LABEL).filter((k) => !MORE_EN[k])).toEqual([])
    expect(rules.filter((id) => !RULES_EN[id])).toEqual([])
  })

  it('names nothing that no longer exists', () => {
    expect(Object.keys(OPTIONS_EN).filter((id) => !options.includes(id))).toEqual([])
    expect(Object.keys(GROUPS_EN).filter((k) => !(k in GROUP_LABEL))).toEqual([])
    expect(Object.keys(RULES_EN).filter((id) => !rules.includes(id))).toEqual([])
  })

  it('names every built-in recipe and its variables', () => {
    for (const r of BUILTIN) {
      expect(RECIPES_EN[r.id]?.title, r.id).toBeTruthy()
      if (r.summary) expect(RECIPES_EN[r.id]?.summary, r.id).toBeTruthy()
      for (const v of r.variables) expect(RECIPES_EN[r.id]?.variables?.[v.key], `${r.id}.${v.key}`).toBeTruthy()
    }
  })

  it('keeps chip labels short, like the Chinese ones', () => {
    expect(Object.entries(OPTIONS_EN).filter(([, label]) => label.length > 21)).toEqual([])
  })
})

describe('the messages', () => {
  it('say everything in both languages, in the same shape', () => {
    expect(shape(en)).toEqual(shape(zhHant))
  })

  it('hold no Chinese in the English copy', () => {
    const source = readFileSync(resolve(__dirname, '../en.ts'), 'utf8')
    expect(source.split('\n').filter((line) => HAN.test(line))).toEqual([])
  })
})

describe('detectLocale', () => {
  it('reads any Chinese as Traditional Chinese and anything else as English', () => {
    expect(detectLocale(['zh-TW'])).toBe('zh-Hant')
    expect(detectLocale(['zh-CN', 'en'])).toBe('zh-Hant')
    expect(detectLocale(['en-US', 'zh-TW'])).toBe('en')
    expect(detectLocale(['ja', 'zh-HK'])).toBe('zh-Hant')
    expect(detectLocale(['fr'])).toBe('en')
  })

  it('falls back to Traditional Chinese when the browser names no language', () => {
    expect(detectLocale([])).toBe('zh-Hant')
  })
})

describe('switching the interface language', () => {
  it('renames labels read anywhere, while the prompt stays the same', () => {
    const r = BUILTIN.find((x) => x.variables.length)!
    const option = BLOCK_BY_KIND.style.options.find((o) => o.id === 'claymation')!
    expect([option.label, OCCASIONS[0].label, MODES[0].label, STYLES[0].label, canvasLabel(['r-4-5']), recipeTitle(r)]).toEqual(['黏土動畫', '風景', '從零生圖', '展牆', '4:5 直式', r.title])
    setLocale('en')
    expect([option.label, OCCASIONS[0].label, MODES[0].label, STYLES[0].label, canvasLabel(['r-4-5']), recipeTitle(r)]).toEqual([
      'Claymation',
      'Places',
      'Text to image',
      'Gallery',
      '4:5 portrait',
      RECIPES_EN[r.id].title,
    ])
    expect(varLabel(r, r.variables[0])).toBe(RECIPES_EN[r.id].variables![r.variables[0].key])
    expect(option.text).toBe('Handmade claymation look with visible fingerprints and soft studio lighting.')
  })

  it('names lines, steps and credits in English', () => {
    setLocale('en')
    const style = BLOCK_BY_KIND.style
    expect(optionLines(style, optionsFor(style, 'generate')).map((l) => l.label)).toEqual(['Main style', 'Medium', 'Effects'])
    const r = BUILTIN[0]
    expect(stepsFor({ ...r, mode: 'generate', blocks: [] }).map((s) => s.label)).toEqual(['Type and canvas', 'Subject', 'Style', 'Composition and text', 'Final touches'])
    expect(stepsFor({ ...r, mode: 'transform', blocks: [] })[1].label).toBe('Keep from photo')
    expect(MODE_RULES.grade!.rules[0].label).toBe(RULES_EN['each-photo'])
    expect(creditText({ platform: 'threads', author: 'someone', adapted: true })).toBe('Adapted from Threads · someone')
  })

  it('keeps a recipe the user named in the name they gave it', () => {
    setLocale('en')
    const mine = { ...BUILTIN[0], id: 'mine-1', title: '我的京都' }
    expect(recipeTitle(mine)).toBe('我的京都')
  })
})
