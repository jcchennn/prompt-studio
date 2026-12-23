import { describe, expect, it } from 'vitest'
import { assemble, missingVars } from '../assemble'
import { restartIn } from '../defaults'
import { detectMode, parsePrompt, sourceFromUrl } from '../parse'
import type { OutputFormat } from '../types'

const FORMATS: OutputFormat[] = ['paragraph', 'sections', 'midjourney']
const say = (raw: string, format: OutputFormat = 'paragraph') => assemble(parsePrompt(raw), format).text

describe('reading a pasted prompt’s mode', () => {
  it('needs words about an uploaded photo, not just “image”', () => {
    expect(detectMode('A fox asleep in a snowy forest, children’s book style.\nThe entire image should feel like a 1950s postcard.')).toBe('generate')
    expect(detectMode('A poster. Make this image feel warm.')).toBe('generate')
    expect(detectMode('Replace only the background of this photo with a quiet beach at dusk.')).toBe('transform')
    expect(detectMode('Turn my image into a watercolor painting.')).toBe('transform')
  })

  it('adds no fixed rules to a task that already says what to do with the photo', () => {
    const r = parsePrompt('Replace only the background of this photo with a quiet beach at dusk.')
    expect(r.mode).toBe('transform')
    for (const f of FORMATS) {
      expect(assemble(r, f).text).not.toMatch(/whole scene|independent result/)
      expect(assemble(r, f).segments.some((s) => s.blockIndex === -1)).toBe(false)
    }
  })
})

describe('ALL-CAPS lines', () => {
  it('keeps a capitalized sentence as text, in every format', () => {
    for (const f of FORMATS) expect(say('A watercolor map of Taipei with tiny landmarks.\nNO TEXT', f)).toContain('NO TEXT')
    expect(say('A retro travel poster with the title:\nSUMMER IN KYOTO\nwarm colors', 'midjourney')).toContain('SUMMER IN KYOTO')
  })

  it('makes a heading of a known name, or of a line that opens a paragraph with text under it', () => {
    const r = parsePrompt('TOP 50% — ORIGINAL PHOTO\nKeep the photo as it is.\n\nBOTTOM 50% — ILLUSTRATION\nDraw it in watercolor.\n\nAVOID\nText.')
    expect(r.blocks.map((b) => [b.kind, b.heading])).toEqual([
      ['custom', 'TOP 50% — ORIGINAL PHOTO'],
      ['custom', 'BOTTOM 50% — ILLUSTRATION'],
      ['avoid', undefined],
    ])
    // A heading the library has no block for is said with its text where the format prints no headings.
    expect(assemble(r, 'paragraph').text).toMatch(/^TOP 50% — ORIGINAL PHOTO: Keep the photo as it is\. BOTTOM 50% — ILLUSTRATION: Draw it in watercolor\./)
  })

  it('gives a heading with nothing under it back as a line of text', () => {
    expect(parsePrompt('A lighthouse at dusk.\nAVOID').blocks).toEqual([{ kind: 'task', options: [], text: 'A lighthouse at dusk.\nAVOID' }])
  })
})

describe('label lines', () => {
  it('reads labels of more than one word that name a block', () => {
    expect(say('A cozy cafe interior.\nNegative prompt: blurry, lowres', 'midjourney')).toBe('A cozy cafe interior --no blurry, lowres')
    expect(say('A cozy cafe interior.\nAvoid: text\nComposition: rule of thirds', 'midjourney')).toBe('A cozy cafe interior, rule of thirds --no text')
  })

  it('never reads a time, a ratio or a sentence as a label', () => {
    expect(say('16:9 vertical poster of a fox in the snow.')).toBe('16:9 vertical poster of a fox in the snow.')
    expect(say('Opening at 10:30 on Sunday.')).toBe('Opening at 10:30 on Sunday.')
    expect(parsePrompt('A sign. The poster says: welcome home').blocks).toHaveLength(1)
  })

  it('says a label it has no block for, as pasted', () => {
    expect(say('A quiet kitchen.\nLighting: soft window light')).toBe('A quiet kitchen. Lighting: soft window light')
  })
})

describe('placeholders', () => {
  it('keeps a pasted {{name}} as a variable waiting for its value', () => {
    const r = parsePrompt('A postcard of {{city}} at night, [blue] sky.')
    expect(r.blocks[0].text).toBe('A postcard of {{city}} at night, {{var2}} sky.')
    expect(r.variables).toEqual([
      { key: 'city', label: 'city', value: '' },
      { key: 'var2', label: 'blue', value: 'blue' },
    ])
    expect(missingVars(r).map((v) => v.key)).toEqual(['city'])
  })
})

describe('the poster’s note', () => {
  it('drops what comes before an inline “Prompt:”, keeping the prompt on that line', () => {
    expect(parsePrompt('Loved how this came out!\nPrompt: A cozy cafe at night, film grain').blocks).toEqual([
      { kind: 'task', options: [], text: 'A cozy cafe at night, film grain' },
    ])
  })

  it('keeps sections above 「指令：」 that belong to the prompt', () => {
    expect(parsePrompt('風格：水彩\n指令：\n畫一張京都的街景').blocks.map((b) => [b.kind, b.text])).toEqual([
      ['style', '水彩'],
      ['task', '畫一張京都的街景'],
    ])
  })
})

describe('switching an imported prompt’s mode', () => {
  it('keeps what was pasted: blocks with free text stay, without picks, with the variables they name', () => {
    const imported = parsePrompt('Replace only the background of this photo with a beach in {{town}}.\n\nSTYLE\nWatercolor.\n\nCOLOR\nWarm [sand] tones.')
    const next = restartIn(imported, 'generate')
    expect(next.blocks.find((b) => b.kind === 'task')?.text).toBe(imported.blocks[0].text)
    expect(next.blocks.find((b) => b.kind === 'style')?.text).toBe('Watercolor.')
    expect(next.variables.map((v) => v.key)).toEqual(['town', 'var2'])
  })
})

describe('a pasted source link', () => {
  it('names the platform and, when the link holds it, the author', () => {
    expect(sourceFromUrl('x.com/someone/status/123')).toEqual({ platform: 'x', url: 'https://x.com/someone/status/123', author: '@someone' })
    expect(sourceFromUrl('https://twitter.com/someone/status/1')).toMatchObject({ platform: 'x', author: '@someone' })
    expect(sourceFromUrl('https://www.threads.net/@studio/post/abc')).toMatchObject({ platform: 'threads', author: '@studio' })
    expect(sourceFromUrl('https://www.reddit.com/r/midjourney/comments/abc/x/')).toEqual({ platform: 'reddit', url: 'https://www.reddit.com/r/midjourney/comments/abc/x/' })
    expect(sourceFromUrl('https://www.instagram.com/p/abc/')).toEqual({ platform: 'instagram', url: 'https://www.instagram.com/p/abc/' })
    expect(sourceFromUrl('https://civitai.com/user/maker')).toMatchObject({ platform: 'civitai', author: 'maker' })
    expect(sourceFromUrl('example.com/post')).toEqual({ platform: 'import', url: 'https://example.com/post' })
  })

  it('gives no link for text that is not a web address', () => {
    expect(sourceFromUrl('my notes')).toEqual({ platform: 'import' })
  })
})
