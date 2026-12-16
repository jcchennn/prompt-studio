import { detectMode } from '../../src/core/parse.ts'
import type { BlockValue, Recipe, RecipeSource } from '../../src/core/types.ts'

/** A post from any source, before filtering. Add a new platform by producing these. */
export interface RawPost {
  id: string
  prompt: string
  source: RecipeSource & { url: string; reactions: number }
}

export const MIN_LENGTH = 120
export const MAX_LENGTH = 1800

export const normalize = (s: string) => s.replace(/\s+/g, ' ').trim()

const REJECT: [string, RegExp][] = [
  ['Stable Diffusion 語法', /<lora:|\([^()]*:\s*\d(\.\d+)?\)|\bBREAK\b|\bscore_\d|\{\{|\bmasterpiece\b|\bbest quality\b|\babsurdres\b/i],
  // some_token, or bare lowercase words trailing after the last sentence ("… sunlight. gloompalette, ethrift")
  ['模型觸發詞', /\b\w+_\w+\b|[.!?]\s[a-z]\w*(,\s?\w+)*$/],
  ['結構化標記', /(^|\s)#{1,4}\s|^\s*[[{]/],
  ['不適合公開', /\b(nsfw|nude|naked|nudity|topless|lingerie|cleavage|busty|breasts?|erotic|sexy|seductive|gore|corpses?|bloody|bodies)\b/i],
]

/** Why a prompt is not usable as a recipe, or null when it is. */
export function rejectReason(raw: string): string | null {
  const text = normalize(raw)
  if (text.length < MIN_LENGTH) return '太短'
  if (text.length > MAX_LENGTH) return '太長'
  for (const [reason, re] of REJECT) if (re.test(text)) return reason
  const letters = text.match(/\p{L}/gu) ?? []
  if (letters.filter((c) => /[a-z]/i.test(c)).length < letters.length * 0.95) return '不是英文'
  const words = text.split(' ').length
  if (!/[.!]/.test(text) || (text.match(/,/g) ?? []).length / words > 0.2) return '標籤堆疊'
  return null
}

const wordSet = (s: string) => new Set(s.toLowerCase().match(/[a-z]{3,}/g) ?? [])

/** Jaccard similarity of the words used; catches reposts with small edits. */
export function similarity(a: string, b: string): number {
  const x = wordSet(a)
  const y = wordSet(b)
  const shared = [...x].filter((w) => y.has(w)).length
  return shared / (x.size + y.size - shared || 1)
}

const SENTENCE_KIND: [RegExp, BlockValue['kind'], string?][] = [
  [/\b(palette|colou?r scheme|colou?rs|hues|monochrom\w*)\b/i, 'color'],
  [/\b(lighting|lit by|backlit|sunlight|moonlight|rim light|highlights|shadows)\b/i, 'custom', 'LIGHTING'],
  [/\b(composition|camera|angle|close-up|framing|framed|foreground|background|perspective|depth of field|viewpoint|negative space)\b/i, 'composition'],
  [/\b(style|aesthetic|illustration|painting|photograph\w*|linework|brush\w*|texture[sd]?|render\w*|grain|shading)\b/i, 'style'],
]

/**
 * Sorts sentences into blocks without rewording or reordering them: joining the
 * blocks back together always gives the original prompt.
 */
export function splitBlocks(raw: string): BlockValue[] {
  const blocks: BlockValue[] = []
  normalize(raw)
    .split(/(?<=[.!?])\s(?=["“]?[A-Z])/)
    .forEach((sentence, i) => {
      const hit = SENTENCE_KIND.find(([re]) => re.test(sentence))
      const kind = i === 0 ? 'task' : (hit?.[1] ?? 'subject')
      const heading = i === 0 ? undefined : hit?.[2]
      const last = blocks[blocks.length - 1]
      if (i > 0 && last.kind === kind) last.text += ` ${sentence}`
      else blocks.push({ kind, ...(heading && { heading }), options: [], text: sentence })
    })
  return blocks
}

const TAGS: [RegExp, string][] = [
  [/\banime|manga\b/i, '動漫'],
  [/\bphoto(graph\w*|realis\w*)?\b|\b35mm\b/i, '攝影'],
  [/\bcinematic\b/i, '電影感'],
  [/\bwatercolou?r\b/i, '水彩'],
  [/\boil paint/i, '油畫'],
  [/\b(ink (contours?|lines?|outlines?|drawing|illustration)|linework|crosshatch\w*)\b/i, '墨線'],
  [/\bflat colou?rs?\b|\bflat illustration\b/i, '扁平'],
  [/\b(3d|clay\w*)\b/i, '立體'],
  [/\bpixel art\b/i, '像素'],
  [/\bposter\b/i, '海報'],
  [/\billustration\b/i, '插畫'],
  [/\bportrait\b/i, '人像'],
  [/\b(landscape|mountains?|meadow|forest|lake|ocean|valley)\b/i, '風景'],
  [/\b(city|street|alley|rooftop)\b/i, '城市'],
  [/\b(cat|dog|fox|bird|wolf|horse)s?\b/i, '動物'],
  [/\b(dragon|knight|wizard|fantasy|mythical)\b/i, '奇幻'],
]

export const tagsFor = (text: string) => TAGS.filter(([re]) => re.test(text)).map(([, tag]) => tag).slice(0, 4)

export function titleFor(raw: string): string {
  // At least 12 characters, so a one-word opener ("NOCTURNE.") pulls in what follows it.
  const first = (normalize(raw).match(/^.{12}[^.!?:;]*/)?.[0] ?? normalize(raw)).replace(/^(an?|the)\s+/i, '')
  let title = first
  if (first.length > 44) {
    title = first.slice(0, 44)
    title = `${title.slice(0, title.lastIndexOf(' ')).replace(/[,\s]+$/, '')}…`
  }
  return title.charAt(0).toUpperCase() + title.slice(1)
}

export function toRecipe(post: RawPost, now: string): Recipe {
  return {
    id: post.id,
    title: titleFor(post.prompt),
    mode: detectMode(post.prompt),
    tags: tagsFor(post.prompt),
    variables: [],
    blocks: splitBlocks(post.prompt),
    source: post.source,
    createdAt: now,
  }
}

const fullText = (r: Recipe) => r.blocks.map((b) => b.text ?? '').join(' ')

export interface Selection {
  added: Recipe[]
  rejected: Record<string, number>
}

/** Most-reacted posts first; skips unusable, already known, near-duplicate and over-represented authors. */
export function select(
  posts: RawPost[],
  existing: Recipe[],
  opts: { limit: number; minReactions: number; perAuthor: number; now: string },
): Selection {
  const added: Recipe[] = []
  const rejected: Record<string, number> = {}
  const reject = (why: string) => (rejected[why] = (rejected[why] ?? 0) + 1)
  const texts = existing.map(fullText)
  const ids = new Set(existing.map((r) => r.id))

  for (const post of [...posts].sort((a, b) => b.source.reactions - a.source.reactions)) {
    if (added.length >= opts.limit) break
    const why =
      post.source.reactions < opts.minReactions
        ? '熱度不足'
        : ids.has(post.id)
          ? '已經收錄'
          : (rejectReason(post.prompt) ??
            (texts.some((t) => similarity(t, post.prompt) > 0.6) ? '內容重複' : null) ??
            (added.filter((r) => r.source.author === post.source.author).length >= opts.perAuthor ? '同作者已達上限' : null))
    if (why) {
      reject(why)
      continue
    }
    const recipe = toRecipe(post, opts.now)
    added.push(recipe)
    texts.push(fullText(recipe))
    ids.add(recipe.id)
  }
  return { added, rejected }
}
