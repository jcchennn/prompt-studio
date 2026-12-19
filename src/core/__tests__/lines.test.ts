import { describe, expect, it } from 'vitest'
import { optionsFor } from '../assemble'
import { BLOCK_BY_KIND, BLOCKS, GROUP_LABEL, optionLines } from '../blocks'

const lines = (kind: keyof typeof BLOCK_BY_KIND, mode: 'generate' | 'transform' | 'grade') =>
  optionLines(BLOCK_BY_KIND[kind], optionsFor(BLOCK_BY_KIND[kind], mode)).map((l) => [l.label, l.exclusive, l.options.map((o) => o.id)])

describe('option lines', () => {
  it('name every exclusive group', () => {
    for (const def of BLOCKS) for (const o of def.options) if (o.group) expect(GROUP_LABEL[o.group], `${def.kind}/${o.group}`).toBeTruthy()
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
      ['主體大小', true, ['negative-space', 'close-up']],
      ['取景', true, ['half-length', 'full-length']],
      ['可多選', false, ['subject-small', 'one-street', 'eye-level', 'symmetry', 'simplify', 'hint-surroundings']],
    ])
  })

  it('split the subject into who is in it, the pet and the rest', () => {
    expect(lines('subject', 'generate').map(([label, , ids]) => [label, ids])).toEqual([
      ['範圍', ['landmark-set', 'single-subject']],
      ['人物', ['no-people', 'solo', 'pair', 'people-group']],
      ['寵物', ['with-pet', 'pet-lead']],
      ['關係', ['family', 'friends', 'couple']],
      ['可多選', ['real-landmarks', 'local-vehicle', 'daily-details', 'locals']],
    ])
  })

  it('make the main style single-select, offering only a short list per mode, with media and touches apart', () => {
    // As the editor offers them: options no longer offered in a mode stay out.
    const offered = (mode: 'generate' | 'transform' | 'grade') =>
      optionLines(BLOCK_BY_KIND.style, optionsFor(BLOCK_BY_KIND.style, mode).filter((o) => !o.hideIn?.includes(mode))).map((l) => [l.label, l.options.map((o) => o.id)])
    expect(offered('generate')).toEqual([
      ['主要風格', ['hand-drawn', 'childlike', 'folk-flat', 'paper-cutout', 'japanese', 'risograph', 'ukiyoe', 'claymation', 'film-35mm']],
      ['畫材', ['m-watercolor', 'm-colored-pencil', 'm-crayon', 'm-oil', 'm-graphite', 'm-marker']],
      ['可多選', ['charcoal-line', 'acrylic-handmade', 'handmade', 'doodles']],
    ])
    expect(offered('transform')[0]).toEqual(['主要風格', ['hand-drawn', 'childlike', 'folk-flat', 'paper-cutout', 'japanese', 'risograph', 'ukiyoe', 'claymation', 'tilt-shift']])
    expect(offered('grade')).toEqual([['', ['film-35mm', 'compact-flash', 'editorial-photo']]])
  })

  it('keep a block whose options all exclude each other on one line', () => {
    expect(lines('typography', 'generate')).toEqual([['', true, ['none', 'handwritten-bottom', 'editorial-minimal', 'centered-hand']]])
    expect(lines('task', 'generate')).toEqual([['', true, ['gen-illustration', 'gen-photo', 'gen-poster', 'gen-character']]])
    expect(lines('priority', 'transform')[0][1]).toBe(true)
  })

  it('give each original-photo choice its own line', () => {
    expect(lines('original', 'transform').map((l) => l[0])).toEqual(['位置', '比例', '原照調色', '可多選'])
    // 轉換照片 has no task to choose (its fixed rules restyle); 照片調色 chooses 調色 or 修光 and may add 修正畫質.
    expect(lines('task', 'grade').map((l) => l[0])).toEqual(['主任務', '可多選'])
  })

  it('keep a block of stacking options on one plain line', () => {
    expect(lines('mood', 'generate')).toHaveLength(1)
    expect(lines('mood', 'generate')[0][1]).toBe(false)
  })
})
