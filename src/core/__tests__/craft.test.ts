import { describe, expect, it } from 'vitest'
import { RECIPES as BUILTIN } from './fixtures'
import { assemble, missingVars, optionsFor } from '../assemble'
import { hasCJK } from '../cjk'
import { BLOCKS, CONFLICTS, optionLines } from '../blocks'
import { colorName } from '../colorName'
import { sketchSpec } from '../sketch'
import { missingBlocks } from '../structure'
import type { BlockValue, Recipe } from '../types'

const base = BUILTIN.find((r) => r.id === 'travel-picturebook')!
const withBlocks = (blocks: BlockValue[], mode: Recipe['mode'] = 'generate'): Recipe => ({ ...base, id: 'mine-x', mode, blocks })

describe('background color', () => {
  it('names a picked color in plain English and keeps the code', () => {
    expect(colorName('#f3ede1')).toBe('a soft cream')
    expect(colorName('#1f3a68')).toBe('a deep blue')
    expect(colorName('#ffffff')).toBe('a clean neutral white')
    expect(colorName('#fafafa')).toBe('a clean neutral white')
    expect(colorName('#f8f6f0')).toBe('an off-white')
    expect(colorName('#808080')).toBe('a mid gray')
  })

  it('says the background in the color block, and as a term in Midjourney', () => {
    const r = withBlocks([{ kind: 'task', options: ['gen-illustration'] }, { kind: 'color', options: ['pastel'], background: '#1F3A68' }])
    expect(assemble(r, 'paragraph').text).toBe('Create a single illustration. Soft pastel palette. Background color: a deep blue (#1f3a68).')
    expect(assemble(r, 'midjourney').text).toContain('Soft pastel palette, deep blue background #1f3a68')
  })

  it('stands alone as a color block, and grading never repaints the background', () => {
    const blocks: BlockValue[] = [{ kind: 'color', options: [], background: '#f3ede1' }]
    expect(assemble(withBlocks(blocks), 'paragraph').text).toBe('Background color: a soft cream (#f3ede1).')
    expect(assemble(withBlocks(blocks, 'grade'), 'paragraph').text).not.toContain('Background')
  })

  it('becomes the paper the sketch is drawn on', () => {
    expect(sketchSpec(withBlocks([...base.blocks.filter((b) => b.kind !== 'color'), { kind: 'color', options: [], background: '#1F3A68' }])).palette.paper).toBe('#1f3a68')
  })
})

describe('lettering color', () => {
  it('says the picked lettering color after the text style, and as a term in Midjourney', () => {
    const r = withBlocks([{ kind: 'task', options: ['gen-illustration'] }, { kind: 'typography', options: ['handwritten-bottom'], ink: '#1F3A68' }])
    expect(assemble(r, 'paragraph').text).toBe('Create a single illustration. Small handwritten text at the bottom. Lettering color: a deep blue (#1f3a68).')
    expect(assemble(r, 'midjourney').text).toContain('Small handwritten text at the bottom, deep blue lettering #1f3a68')
  })

  it('says nothing with no text', () => {
    const r = withBlocks([{ kind: 'typography', options: ['none'], ink: '#1f3a68' }])
    expect(assemble(r, 'paragraph').text).toBe('No text in the image.')
  })

  it('colors the sketch lettering with the picker, unless the text names a color variable, which then decides', () => {
    const typo = { kind: 'typography' as const, options: ['handwritten-bottom'], text: 'Lettering color: {{ink}}.', ink: '#1F3A68' }
    const r = { ...withBlocks([...base.blocks.filter((b) => b.kind !== 'typography'), typo]), variables: [{ key: 'ink', label: '文字顏色', value: '#6f86a0', kind: 'color' as const }] }
    // The picker is hidden while the text names a variable: a pick left from before says nothing, in the sketch or the prompt.
    expect(sketchSpec(r).text?.color).toBe('#6f86a0')
    expect(assemble(r, 'paragraph').text.match(/Lettering color/g)).toHaveLength(1)
    expect(sketchSpec({ ...r, blocks: r.blocks.map((b) => (b.kind === 'typography' ? { ...b, text: undefined } : b)) }).text?.color).toBe('#1f3a68')
  })
})

describe('letter outline', () => {
  const windows = (extra: string[], stroke?: string) =>
    withBlocks([{ kind: 'task', options: ['gen-poster'] }, { kind: 'typography', options: ['letter-windows', ...extra], text: 'The place name: “Taipei”.', ...(stroke && { stroke }) }])

  it('says the outline and its color, and as a term in Midjourney', () => {
    const r = windows(['outline-bold'], '#1F3A68')
    expect(assemble(r, 'paragraph').text).toContain('Outline each letter with a bold, even line. Letter outline color: a deep blue (#1f3a68).')
    expect(assemble(r, 'midjourney').text).toContain('Outline each letter with a bold, even line, deep blue letter outlines #1f3a68')
    expect(sketchSpec(r).text?.outline).toEqual({ weight: 'bold', color: '#1f3a68' })
  })

  it('drops the color with the outline', () => {
    const r = windows([], '#1f3a68')
    expect(assemble(r, 'paragraph').text).not.toContain('outline')
    expect(sketchSpec(r).text?.outline).toBeUndefined()
    // Without a picked color the sketch draws it in the palette's ink, and the prompt leaves the color to the model.
    expect(sketchSpec(windows(['outline-thin'])).text?.outline).toEqual({ weight: 'thin' })
  })
})

describe('an optional variable', () => {
  const paper = (value: string) => ({ ...withBlocks([{ kind: 'color', options: ['place-muted'], text: 'Background color: {{paper}}. Keep it calm.' }]), variables: [{ key: 'paper', label: '背景色', value, kind: 'color' as const, optional: true }] })

  it('left empty, drops its sentence and is not missing', () => {
    expect(assemble(paper(''), 'paragraph').text).not.toContain('Background')
    expect(assemble(paper(''), 'paragraph').text).toContain('Keep it calm.')
    expect(missingVars(paper(''))).toEqual([])
    expect(assemble(paper('#fafafa'), 'paragraph').text).toContain('Background color: a clean neutral white (#fafafa).')
  })
})

describe('caption under the word', () => {
  const windows = (subline: string, caption?: string) =>
    withBlocks([{ kind: 'task', options: ['gen-poster'] }, { kind: 'typography', options: ['letter-windows', subline], text: 'The place name: “Penghu”.', ...(caption !== undefined && { caption }) }])

  it('says the caption in the user’s words only while it is 自訂', () => {
    expect(assemble(windows('subline-custom', ' TAIWAN ·  澎湖群島 '), 'paragraph').text).toContain('The caption reads: “TAIWAN · 澎湖群島”.')
    expect(assemble(windows('subline-custom', ' TAIWAN '), 'midjourney').text).toContain('caption "TAIWAN"')
    expect(assemble(windows('subline-auto', 'TAIWAN'), 'paragraph').text).not.toContain('TAIWAN')
    expect(assemble(windows('subline-none'), 'paragraph').text).toContain('the only text in the image')
  })

  it('draws the words, bars for one the model makes up, or nothing', () => {
    expect(sketchSpec(windows('subline-custom', 'Taiwan')).text?.caption).toBe('Taiwan')
    expect(sketchSpec(windows('subline-auto')).text?.caption).toBe('')
    expect(sketchSpec(windows('subline-none')).text?.caption).toBeUndefined()
  })
})

describe('Chinese input', () => {
  it('keeps Chinese free text and closes it with 。 so it does not run into the next sentence', () => {
    const r = withBlocks([{ kind: 'subject', options: ['real-landmarks'], text: '畫面裡加一隻橘貓' }, { kind: 'mood', options: ['warm'] }])
    expect(assemble(r, 'paragraph').text).toBe('Use real, recognizable landmarks. 畫面裡加一隻橘貓。 Mood: warm.')
    expect(hasCJK(assemble(r, 'paragraph').text)).toBe(true)
    expect(hasCJK(assemble(base, 'paragraph').text)).toBe(false)
  })

  it('leaves Chinese that already ends a sentence alone', () => {
    const r = withBlocks([{ kind: 'subject', options: [], text: '加一隻橘貓。' }])
    expect(assemble(r, 'paragraph').text).toBe('加一隻橘貓。')
  })
})

describe('hand-drawn media', () => {
  const style = BLOCKS.find((b) => b.kind === 'style')!
  const spec = (ids: string[]) => sketchSpec(withBlocks([{ kind: 'task', options: ['gen-illustration'] }, { kind: 'style', options: ids }]))

  it('offers 手繪 as a main style and six media in one choose-one line', () => {
    expect(style.options.find((o) => o.id === 'hand-drawn')?.group).toBe('main-style')
    expect(style.options.filter((o) => o.group === 'medium').map((o) => o.label)).toEqual(['水彩', '色鉛筆', '蠟筆', '油畫', '鉛筆', '麥克筆'])
  })

  it('draws a medium over the main style, and by hand when there is none', () => {
    expect(spec(['hand-drawn'])).toMatchObject({ look: 'hand', medium: undefined })
    expect(spec(['retro-picturebook', 'm-watercolor'])).toMatchObject({ look: 'picturebook', medium: 'watercolor' })
    expect(spec(['m-crayon'])).toMatchObject({ look: 'hand', medium: 'crayon', technique: 'line' })
  })

  it('contradicts photos and processes of their own, and avoiding the same medium', () => {
    const pairs = new Set(CONFLICTS.map(([a, b]) => `${a}|${b}`))
    for (const m of ['m-watercolor', 'm-oil', 'm-marker']) for (const x of ['film-35mm', 'pixel', 'claymation', 'gen-photo']) expect(pairs.has(`${m}|${x}`)).toBe(true)
    expect(pairs.has('m-oil|oil-paint')).toBe(true)
    expect(pairs.has('m-crayon|pencil-crayon')).toBe(true)
  })
})

describe('童趣 and 小塗鴉', () => {
  const style = BLOCKS.find((b) => b.kind === 'style')!
  const spec = (ids: string[]) => sketchSpec(withBlocks([{ kind: 'task', options: ['gen-illustration'] }, { kind: 'style', options: ids }]))

  it('draws 童趣 in its own cheerful hand, with cute figures', () => {
    expect(spec(['childlike'])).toMatchObject({ look: 'kids', technique: 'kids', figures: 'cute' })
  })

  it('gives 剪紙拼貼 and 日系插畫 hands of their own; cut paper is not drawn, so it takes no medium', () => {
    expect(spec(['paper-cutout'])).toMatchObject({ look: 'cutout', technique: 'cutout' })
    expect(spec(['japanese'])).toMatchObject({ look: 'japanese', technique: 'soft' })
    const pairs = new Set(CONFLICTS.map(([a, b]) => `${a}|${b}`))
    expect(pairs.has('m-watercolor|paper-cutout')).toBe(true)
    expect(pairs.has('paper-cutout|collage')).toBe(true)
  })

  it('makes doodles a touch of their own, no longer part of 裝飾插畫 (folk-flat)', () => {
    expect(style.options.find((o) => o.id === 'folk-flat')?.text).not.toMatch(/doodle/i)
    expect(style.options.find((o) => o.id === 'doodles')?.group).toBeUndefined()
    expect(spec(['folk-flat']).touches.doodles).toBe(false)
    expect(spec(['folk-flat', 'doodles']).touches.doodles).toBe(true)
    expect(BUILTIN.find((r) => r.id === 'folk-doodle')!.blocks.find((b) => b.kind === 'style')!.options).toContain('doodles')
  })
})

describe('photo tasks', () => {
  it('always asks for one result per photo, once, in every photo mode', () => {
    for (const mode of ['transform', 'grade'] as const) {
      // An old recipe that still picks 每張各一 says it once, through the fixed rules.
      const text = assemble(withBlocks([{ kind: 'task', options: ['tf-restyle', 'tf-each'] }], mode), 'paragraph').text
      expect(text.split('one independent result for each uploaded photo')).toHaveLength(2)
    }
    expect(assemble(withBlocks([{ kind: 'task', options: ['gen-illustration'] }]), 'paragraph').text).not.toContain('uploaded photo')
  })


})

describe('grading tasks', () => {
  it('chooses between 調色 and 修光, and 修正畫質 stacks on either', () => {
    const task = BLOCKS.find((b) => b.kind === 'task')!
    const lines = optionLines(task, optionsFor(task, 'grade')).map((l) => [l.label, l.exclusive, l.options.map((o) => o.id)])
    expect(lines).toEqual([
      ['主任務', true, ['tf-grade', 'tf-relight']],
      ['加做', false, ['tf-enhance']],
    ])
    expect(optionsFor(task, 'transform').map((o) => o.id)).not.toContain('tf-relight')
    const text = assemble(withBlocks([{ kind: 'task', options: ['tf-relight', 'tf-enhance'] }], 'grade'), 'paragraph').text
    expect(text).toMatch(/^Fix the light of the uploaded photo: .* Improve the image quality: .* Create one independent result for each uploaded photo\./)
  })
})

describe('topic and place', () => {
  const subject = (topic?: string, place?: string, options: string[] = []): BlockValue => ({ kind: 'subject', options, topic, place })

  it('leads the subject with the topic and the place, in the user’s words', () => {
    const r = withBlocks([{ kind: 'task', options: ['gen-illustration'] }, subject('my family walking by the sea', 'Kamakura', ['no-people'])])
    expect(assemble(r, 'paragraph').text).toBe('Create a single illustration. Subject: my family walking by the sea. Place: Kamakura. No people in the scene.')
    expect(assemble(r, 'midjourney').text).toBe('Create a single illustration, my family walking by the sea, in Kamakura, No people in the scene')
    expect(assemble(withBlocks([subject('我和家人在海邊散步')]), 'paragraph').text).toBe('Subject: 我和家人在海邊散步。')
  })

  it('needs the topic in 從零生圖; picks or a place alone do not do', () => {
    expect(missingBlocks(withBlocks([subject(undefined, '京都', ['no-people'])]))).toContain('subject')
    expect(missingBlocks(withBlocks([subject('巷口的早餐店')]))).not.toContain('subject')
  })

  it('draws the landmark of the place first, then of the topic', () => {
    expect(sketchSpec(withBlocks([subject('a day in Paris', '首爾')])).landmark).toBe('seoul')
    expect(sketchSpec(withBlocks([subject('a day in Paris')])).landmark).toBe('eiffel')
  })
})

describe('a place with no known landmark', () => {
  const subject = (topic?: string, place?: string): BlockValue => ({ kind: 'subject', options: [], topic, place })

  it('draws a plain street, even when the topic names a known place', () => {
    expect(sketchSpec(withBlocks([subject('a day in Paris', '鎌倉')])).landmark).toBeUndefined()
    expect(sketchSpec({ ...withBlocks([subject('巷口的早餐店')]), variables: [] }).landmark).toBeUndefined()
  })
})

describe('方格拼貼', () => {
  const spec = (ids: string[]) => sketchSpec(withBlocks([{ kind: 'task', options: ['gen-illustration'] }, { kind: 'style', options: ids }]))

  it('draws its own tiled hand, keeping a medium from replacing it, and dissolves only when asked', () => {
    expect(spec(['tile-mosaic', 'm-watercolor'])).toMatchObject({ look: 'mosaic', technique: 'mosaic', medium: 'watercolor' })
    expect(spec(['tile-mosaic']).touches.dissolve).toBe(false)
    expect(spec(['tile-mosaic', 'dissolve-edges']).touches.dissolve).toBe(true)
  })
})

describe('color variables', () => {
  const r = withBlocks(
    [
      { kind: 'color', options: [], text: 'Background color: {{paper}}.' },
      { kind: 'typography', options: ['side-hand'], text: 'Lettering color: {{ink}}.' },
    ],
    'transform',
  )
  const vars = (paper: string, ink: string) => ({
    ...r,
    variables: [
      { key: 'paper', label: '背景色', value: paper, kind: 'color' as const },
      { key: 'ink', label: '文字顏色', value: ink, kind: 'color' as const },
    ],
  })

  it('name the picked color in plain English and keep the code', () => {
    const text = assemble(vars('#F6F1E6', '#6f86a0'), 'paragraph').text
    expect(text).toContain('Background color: a soft cream (#f6f1e6).')
    expect(text).toContain('Lettering color: a gray-blue (#6f86a0).')
    expect(assemble(vars('#1f3a68', '#6f86a0'), 'paragraph').text).toContain('Background color: a deep blue (#1f3a68).')
  })

  it('color the sketch: the paper from the 色彩 block, the lettering from the 文字 block, never lettered as words', () => {
    const spec = sketchSpec(vars('#1f3a68', '#c0392b'))
    expect(spec.palette.paper).toBe('#1f3a68')
    expect(spec.text).toMatchObject({ kind: 'hand', color: '#c0392b', value: '' })
  })

  it('decide the background over a picked one, so the prompt names one background and the sketch draws it', () => {
    // A copy of 水彩方格拼貼 whose background was picked while the variable already named it.
    const picked = vars('#f6f1e6', '#6f86a0')
    const both = { ...picked, blocks: picked.blocks.map((b) => (b.kind === 'color' ? { ...b, background: '#1f3a5f' } : b)) }
    const text = assemble(both, 'paragraph').text
    expect(text.match(/Background color/g)).toHaveLength(1)
    expect(text).toContain('#f6f1e6')
    expect(assemble(both, 'midjourney').text).not.toContain('#1f3a5f')
    expect(sketchSpec(both).palette.paper).toBe('#f6f1e6')
  })
})
