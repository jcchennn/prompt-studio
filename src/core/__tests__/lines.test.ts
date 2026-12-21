import { describe, expect, it } from 'vitest'
import { optionsFor } from '../assemble'
import { BLOCK_BY_KIND, BLOCKS, FEATURED, FOLD_AT, GROUP_LABEL, optionLines, toggleOption, unmet, waiting } from '../blocks'

const lines = (kind: keyof typeof BLOCK_BY_KIND, mode: 'generate' | 'transform' | 'grade') =>
  optionLines(BLOCK_BY_KIND[kind], optionsFor(BLOCK_BY_KIND[kind], mode)).map((l) => [l.label, l.exclusive, l.options.map((o) => o.id)])

describe('option lines', () => {
  it('name every exclusive group', () => {
    for (const def of BLOCKS) for (const o of def.options) if (o.group) expect(GROUP_LABEL[o.group], `${def.kind}/${o.group}`).toBeTruthy()
    for (const def of BLOCKS) for (const o of def.options) if (o.line) expect(GROUP_LABEL[o.line], `${def.kind}/${o.line}`).toBeTruthy()
  })

  it('never mix choose-one options with options that stack', () => {
    for (const def of BLOCKS)
      for (const mode of ['generate', 'transform', 'grade'] as const)
        for (const line of optionLines(def, optionsFor(def, mode))) {
          if (line.exclusive && line.label) expect(new Set(line.options.filter((o) => !o.alone).map((o) => o.group)).size).toBe(1)
          // A group offered with a single option is a plain chip: nothing to choose between.
          if (!line.exclusive && line.options.length > 1) expect(line.options.every((o) => !o.group && !o.alone)).toBe(true)
        }
  })

  it('split composition into subject size, crop and the rest', () => {
    expect(lines('composition', 'generate')).toEqual([
      ['主體大小', true, ['negative-space', 'close-up', 'margin-frame']],
      ['取景', true, ['half-length', 'full-length']],
      ['構圖手法', false, ['subject-small', 'one-street', 'eye-level', 'symmetry', 'simplify', 'subject-first', 'top-strip', 'edge-margin', 'hint-surroundings']],
    ])
  })

  it('split the subject into who is in it, the pet and the rest', () => {
    expect(lines('subject', 'generate').map(([label, , ids]) => [label, ids])).toEqual([
      ['主體安排', ['landmark-set', 'city-sampler', 'single-subject']],
      ['人物', ['no-people', 'solo', 'pair', 'people-group']],
      ['寵物', ['with-pet', 'pet-lead']],
      ['關係', ['family', 'friends', 'couple']],
      ['畫面元素', ['real-landmarks', 'local-vehicle', 'daily-details', 'locals']],
    ])
  })

  it('make the main style single-select, showing six common styles per mode before 展開, with media and touches apart', () => {
    // As the editor offers them: options no longer offered in a mode stay out.
    const offered = (mode: 'generate' | 'transform' | 'grade') =>
      optionLines(BLOCK_BY_KIND.style, optionsFor(BLOCK_BY_KIND.style, mode).filter((o) => !o.hideIn?.includes(mode))).map((l) => [
        l.label,
        l.options.map((o) => o.id),
        l.more.map((o) => o.id),
      ])
    expect(offered('generate')).toEqual([
      ['主要風格', ['hand-drawn', 'childlike', 'japanese', 'folk-flat', 'paper-cutout', 'film-35mm'], ['risograph', 'ukiyoe', 'geometric-flat', 'tile-mosaic', 'claymation']],
      ['畫材', ['m-watercolor', 'm-colored-pencil', 'm-crayon', 'm-oil', 'm-graphite', 'm-marker'], []],
      ['效果', ['charcoal-line', 'acrylic-handmade', 'handmade', 'dissolve-edges', 'doodles'], []],
    ])
    expect(offered('transform')[0]).toEqual([
      '主要風格',
      ['hand-drawn', 'childlike', 'japanese', 'folk-flat', 'paper-cutout', 'claymation'],
      ['risograph', 'ukiyoe', 'geometric-flat', 'tile-mosaic', 'tilt-shift'],
    ])
    // A short line does not fold.
    expect(offered('grade')).toEqual([['', ['film-35mm', 'compact-flash', 'editorial-photo'], []]])
  })

  it('fold only groups that name their common options', () => {
    for (const def of BLOCKS)
      for (const mode of ['generate', 'transform', 'grade'] as const)
        for (const line of optionLines(def, optionsFor(def, mode)))
          if (line.more.length) {
            expect(line.options).toHaveLength(FOLD_AT)
            expect(FEATURED[line.more[0].group!]).toBeDefined()
          }
    for (const ids of Object.values(FEATURED)) for (const id of ids) expect(BLOCKS.some((d) => d.options.some((o) => o.id === id)), id).toBe(true)
  })

  it('keep a block whose options all exclude each other on one line', () => {
    expect(lines('task', 'generate')).toEqual([['', true, ['gen-illustration', 'gen-photo', 'gen-poster', 'gen-character']]])
    expect(lines('priority', 'transform')[0][1]).toBe(true)
  })

  it('keep the text styles apart from the typesetting that stacks on them', () => {
    expect(lines('typography', 'generate')).toEqual([
      ['文字樣式', true, ['none', 'handwritten-bottom', 'editorial-minimal', 'side-hand', 'letter-windows', 'centered-hand']],
      ['地名寫法', true, ['name-english', 'name-as-typed', 'name-local']],
      ['字框', true, ['outline-thin', 'outline-bold']],
      ['副標', true, ['subline-none', 'subline-auto', 'subline-custom']],
      ['窗景', false, ['window-detail']],
      ['排字', false, ['exact-type']],
    ])
  })

  it('give each original-photo choice its own line', () => {
    expect(lines('original', 'transform').map((l) => l[0])).toEqual(['原照位置', '原照占比', '原照調色', '呈現方式'])
    // 轉換照片 has no task to choose (its fixed rules restyle); 照片調色 chooses 調色 or 修光 and may add 修正畫質.
    expect(lines('task', 'grade').map((l) => l[0])).toEqual(['主任務', '加做'])
  })

  it('keep a block of stacking options on one plain line', () => {
    expect(lines('avoid', 'generate')).toHaveLength(1)
    expect(lines('avoid', 'generate')[0][1]).toBe(false)
  })
})

describe('lines of options that stack', () => {
  it('split 保留原貌 by what it keeps, none of them choose-one', () => {
    expect(lines('preserve', 'transform')).toEqual([
      ['人物', false, ['identity', 'pose', 'proportions', 'clothing', 'makeup']],
      ['畫面', false, ['composition', 'objects', 'lettering']],
      ['光影色調', false, ['lighting', 'color-mood']],
    ])
  })

  it('split 氛圍 by feeling', () => {
    expect(lines('mood', 'generate')).toEqual([
      ['溫柔', false, ['quiet', 'poetic', 'relaxed', 'thoughtful', 'warm', 'nostalgic']],
      ['輕快', false, ['innocent', 'humorous', 'whimsical', 'fresh', 'bright']],
      ['質感', false, ['refined', 'minimal', 'cinematic', 'premium']],
    ])
  })

  it('keep options without a line under 其他 once a block has named lines', () => {
    const def = { ...BLOCK_BY_KIND.preserve, options: [...BLOCK_BY_KIND.preserve.options, { id: 'x', label: 'x', text: 'x' }] }
    expect(optionLines(def, def.options).map((l) => l.label)).toEqual(['人物', '畫面', '光影色調', '其他'])
  })
})

describe('a group that follows another', () => {
  const style = BLOCK_BY_KIND.style
  const offered = optionsFor(style, 'transform').filter((o) => !o.hideIn?.includes('transform'))

  it('hides 畫材 while the 主要風格 takes no medium, and shows it again for one that does', () => {
    expect(waiting('medium', offered, ['claymation'])).toBe(true)
    expect(waiting('medium', offered, ['paper-cutout'])).toBe(true)
    expect(waiting('medium', offered, ['hand-drawn'])).toBe(false)
    expect(waiting('medium', offered, [])).toBe(false)
  })

  it('keeps a picked medium in view, so it can be taken back', () => {
    expect(waiting('medium', offered, ['claymation', 'm-watercolor'])).toBe(false)
  })

  it('only waits where a group says what it follows', () => {
    expect(waiting('main-style', offered, ['m-watercolor'])).toBe(false)
  })
})

describe('the names of stacking lines', () => {
  it('split 色彩 into how it is painted, its contrast and skin and hair', () => {
    expect(lines('color', 'transform').map(([label, , ids]) => [label, ids])).toEqual([
      ['主色調', ['bold-playful', 'extract-4', 'restrained-7', 'pastel', 'place-muted', 'mono', 'film-warm', 'cool-blue']],
      ['上色', ['different-from-original', 'gouache', 'misregister', 'unpainted-sky']],
      ['對比', ['clear-vivid', 'soft-contrast', 'dehaze']],
      ['膚色髮色', ['true-skin', 'clear-skin', 'hair-sheen']],
    ])
  })

  it('never say only 可多選 in any block or mode', () => {
    for (const mode of ['generate', 'transform', 'grade'] as const)
      for (const def of BLOCKS) expect(lines(def.kind, mode).map((l) => l[0]), `${mode}/${def.kind}`).not.toContain('可多選')
  })
})

describe('options that need another', () => {
  const typography = BLOCK_BY_KIND.typography

  it('come and go with 字母窗景, so a plain new recipe never offers 地名寫法', () => {
    expect(unmet(typography, 'name-local', ['side-hand'])).toBe(true)
    expect(unmet(typography, 'name-local', ['letter-windows'])).toBe(false)
    const on = toggleOption(typography, toggleOption(typography, ['letter-windows'], 'name-local'), 'exact-type')
    expect(on).toEqual(['letter-windows', 'name-local', 'exact-type'])
    // Another text style, or none, takes them back with 字母窗景.
    expect(toggleOption(typography, on, 'side-hand')).toEqual(['side-hand'])
    expect(toggleOption(typography, on, 'letter-windows')).toEqual([])
  })
})
