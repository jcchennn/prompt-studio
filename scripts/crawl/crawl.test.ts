import { describe, expect, it } from 'vitest'
import { assemble } from '../../src/core/assemble'
import { toPost, type CivitaiImage } from './civitai'
import { normalize, rejectReason, select, similarity, splitBlocks, titleFor, toRecipe, type RawPost } from './recipe'

const GOOD =
  'A quiet harbor town at dawn, drawn as a storybook illustration.  Fishing boats rest beside a stone pier.\nMuted palette of slate blue and ochre. Soft morning sunlight falls across the roofs. Low camera angle with wide negative space.'

const post = (id: string, prompt: string, reactions = 500, author = id): RawPost => ({
  id,
  prompt,
  source: { platform: 'civitai', url: `https://civitai.com/images/${id}`, author, reactions },
})
const opts = { limit: 10, minReactions: 300, perAuthor: 2, now: '2026-01-01T00:00:00.000Z' }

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
    ['標籤堆疊', '1girl, solo, long hair, blue eyes, smile, school uniform, outdoors, sky, clouds, tree, wind, petals, looking at viewer, upper body.'],
    ['不是英文', '一座安靜的港口小鎮在清晨甦醒，漁船停靠在石造碼頭旁。'.repeat(6)],
  ])('%s', (reason, text) => expect(rejectReason(text)).toBe(reason))
})

describe('toRecipe', () => {
  it('sorts sentences into blocks', () => {
    expect(splitBlocks(GOOD).map((b) => b.heading ?? b.kind)).toEqual(['task', 'subject', 'color', 'LIGHTING', 'composition'])
  })

  it('copies back exactly the original wording', () => {
    expect(assemble(toRecipe(post('1', GOOD), opts.now), 'paragraph').text).toBe(normalize(GOOD))
  })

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
    const { added } = select([post('low', other, 400), post('high', GOOD, 900)], [], { ...opts, limit: 1 })
    expect(added.map((r) => r.id)).toEqual(['high'])
  })

  it('skips known ids, near-duplicates and low reactions', () => {
    const known = toRecipe(post('known', GOOD), opts.now)
    const { added, rejected } = select([post('known', GOOD), post('repost', `${GOOD} Calm.`), post('quiet', GOOD, 10)], [known], opts)
    expect(added).toEqual([])
    expect(rejected).toEqual({ 已經收錄: 1, 內容重複: 1, 熱度不足: 1 })
  })

  it('similarity separates unrelated prompts', () => {
    expect(similarity(GOOD, GOOD)).toBe(1)
    expect(similarity(GOOD, 'An astronaut repairs a satellite above a glowing planet.')).toBeLessThan(0.2)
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

  it('drops images without a prompt or not rated safe', () => {
    expect(toPost({ ...image, meta: null })).toBeNull()
    expect(toPost({ ...image, nsfwLevel: 'Soft' })).toBeNull()
  })
})
