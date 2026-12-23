import { describe, expect, it } from 'vitest'
import { toPost, type CivitaiImage } from './civitai'
import { digest } from './digest'
import { rejectReason, select, similarity, titleFor, type RawPost } from './filter'

const GOOD =
  'A quiet harbor town at dawn, drawn as a storybook illustration.  Fishing boats rest beside a stone pier.\nMuted palette of slate blue and ochre. Soft morning sunlight falls across the roofs. Low camera angle with wide negative space.'

const post = (id: string, prompt: string, reactions = 500, author = id): RawPost => ({
  id,
  prompt,
  source: { platform: 'civitai', url: `https://civitai.com/images/${id}`, author, reactions },
})
const opts = { limit: 10, minReactions: 300, perAuthor: 2 }

describe('rejectReason', () => {
  it('accepts a natural-language prompt', () => expect(rejectReason(GOOD)).toBeNull())

  it.each([
    ['太短', 'The moon at night.'],
    ['太長', 'A calm lake. '.repeat(200)],
    ['Stable Diffusion 語法', `${GOOD} <lora:foo:0.8>`],
    ['Stable Diffusion 語法', `${GOOD} (glow:1.3)`],
    ['Stable Diffusion 語法', `Masterpiece, best quality. ${GOOD}`],
    ['模型觸發詞', `Some_Style, ${GOOD}`],
    ['模型觸發詞', `${GOOD} gloompalette, ethrift`],
    ['結構化標記', `# THE CHARACTER ${GOOD}`],
    ['不適合公開', `${GOOD} She wears lingerie.`],
    ['Stable Diffusion 語法', `${GOOD} BREAK a lighthouse`],
    ['標籤堆疊', '1girl, solo, long hair, blue eyes, smile, school uniform, outdoors, sky, clouds, tree, wind, petals, looking at viewer, upper body.'],
    ['不是英文', '一座安靜的港口小鎮在清晨甦醒，漁船停靠在石造碼頭旁。'.repeat(6)],
  ])('%s', (reason, text) => expect(rejectReason(text)).toBe(reason))
})

describe('titleFor', () => {
  it('cuts long titles at a word', () => {
    expect(titleFor(GOOD)).toBe('Quiet harbor town at dawn, drawn as a…')
  })

  it('extends a title that would be a single word', () => {
    expect(titleFor('NOCTURNE. A velvet worm circles a planet. More.')).toBe('NOCTURNE. A velvet worm circles a planet')
  })
})

describe('select', () => {
  it('takes the most reacted first and respects the limit', () => {
    const other = GOOD.replace(/harbor|dawn|boats|pier|stone/g, 'desert').replace('Fishing', 'Camel')
    const { picked } = select([post('low', other, 400), post('high', GOOD, 900)], { ...opts, limit: 1 })
    expect(picked.map((p) => p.id)).toEqual(['high'])
  })

  it('skips near-duplicates, low reactions and a third post by the same author', () => {
    const a = GOOD
    const b = 'An astronaut repairs a satellite above a glowing planet, drawn as a crisp technical illustration. Muted palette of navy and orange.'
    const c = 'A tiny bakery on a rainy corner, painted in loose gouache with visible brush marks. Warm window light spills onto the wet street at dusk while a cyclist passes.'
    const { picked, rejected } = select(
      [post('1', a, 900, 'x'), post('repost', `${a} Calm.`, 800), post('quiet', b, 10), post('2', b, 700, 'x'), post('3', c, 600, 'x')],
      opts,
    )
    expect(picked.map((p) => p.id)).toEqual(['1', '2'])
    expect(rejected).toEqual({ 內容重複: 1, 熱度不足: 1, 同作者已達上限: 1 })
  })

  it('similarity separates unrelated prompts', () => {
    expect(similarity(GOOD, GOOD)).toBe(1)
    expect(similarity(GOOD, 'An astronaut repairs a satellite above a glowing planet.')).toBeLessThan(0.2)
  })
})

describe('digest', () => {
  it('fences prompts and neutralises markdown in names', () => {
    const p = post('1', `${GOOD} Signed \`@someone\`.`, 900, '@evil_[x](y)')
    const body = digest([p], { 太短: 2 }, 5)
    expect(body).toContain("```text\n")
    expect(body).not.toMatch(/`@someone/)
    expect(body).not.toContain('@evil')
    expect(body).toContain('略過：太短 2')
  })

  it('leaves no HTML entity that GitHub would read as a mention outside the fenced prompt', () => {
    const body = digest([post('2', `&commat;someone ${GOOD}`, 900, '&#64;octocat')], {}, 1)
    // Inside the code fence an entity stays literal text; the title and the author line are Markdown.
    const [outside, fenced] = body.split('```text')
    expect(outside).not.toContain('&')
    expect(fenced).toContain('&commat;someone')
  })
})

describe('rejectReason, on ordinary words', () => {
  it('keeps a prompt where waves break or the bodies are bodies of water', () => {
    expect(rejectReason(`${GOOD} Waves break against the bodies of water around the pier.`)).toBeNull()
  })
})

describe('civitai toPost', () => {
  const image: CivitaiImage = {
    id: 7,
    url: 'https://image.civitai.com/a/b/original=true/b.jpeg',
    type: 'image',
    nsfwLevel: 'None',
    username: 'someone',
    stats: { likeCount: 1, heartCount: 2, laughCount: 3, cryCount: 4 },
    meta: { prompt: GOOD },
  }

  it('maps source, thumbnail and reactions', () => {
    expect(toPost(image)?.source).toEqual({
      platform: 'civitai',
      url: 'https://civitai.com/images/7',
      author: 'someone',
      image: 'https://image.civitai.com/a/b/width=450/b.jpeg',
      reactions: 10,
    })
  })

  it('counts a reaction the API leaves out as none', () => {
    const some = { likeCount: 1, heartCount: 2, laughCount: 3 }
    expect(toPost({ ...image, stats: some })?.source.reactions).toBe(6)
    expect(toPost({ ...image, stats: { ...some, laughCount: null } })?.source.reactions).toBe(3)
    expect(toPost({ ...image, stats: null })?.source.reactions).toBe(0)
  })

  it('drops images without a prompt or not rated safe', () => {
    expect(toPost({ ...image, meta: null })).toBeNull()
    expect(toPost({ ...image, nsfwLevel: 'Soft' })).toBeNull()
  })
})
