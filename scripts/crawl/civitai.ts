import type { RawPost } from './filter.ts'

/** The parts of GET /api/v1/images this crawler reads. */
export interface CivitaiImage {
  id: number
  url: string
  type: string
  nsfwLevel: string
  username: string | null
  stats: { likeCount: number; heartCount: number; laughCount: number; cryCount: number }
  meta: { prompt?: string } | null
}

// `withMeta=true` is required: without it the API returns meta: null and no prompts.
const FIRST_PAGE =
  'https://civitai.com/api/v1/images?limit=100&sort=Most%20Reactions&period=Week&nsfw=None&type=image&withMeta=true'

export function toPost(image: CivitaiImage): RawPost | null {
  const prompt = image.meta?.prompt
  if (!prompt || image.type !== 'image' || image.nsfwLevel !== 'None') return null
  const { likeCount, heartCount, laughCount, cryCount } = image.stats
  return {
    id: `civitai-${image.id}`,
    prompt,
    source: {
      platform: 'civitai',
      url: `https://civitai.com/images/${image.id}`,
      ...(image.username && { author: image.username }),
      ...(image.url.startsWith('https://image.civitai.com/') && { image: image.url.replace('/original=true/', '/width=450/') }),
      reactions: likeCount + heartCount + laughCount + cryCount,
    },
  }
}

interface Page {
  items: CivitaiImage[]
  metadata?: { nextPage?: string }
}

async function getPage(url: string): Promise<Page> {
  for (let attempt = 1; ; attempt++) {
    try {
      const res = await fetch(url, { signal: AbortSignal.timeout(60_000) })
      if (!res.ok) throw new Error(`Civitai 回應 HTTP ${res.status}`)
      return (await res.json()) as Page
    } catch (err) {
      if (attempt === 3) throw err
      await new Promise((r) => setTimeout(r, attempt * 5000))
    }
  }
}

export async function fetchCivitai(pages: number): Promise<RawPost[]> {
  const posts: RawPost[] = []
  let url: string | undefined = FIRST_PAGE
  for (let i = 0; i < pages && url; i++) {
    const page = await getPage(url)
    posts.push(...page.items.map(toPost).filter((p) => p !== null))
    url = page.metadata?.nextPage
  }
  // A feed with no prompts at all means the API changed; fail loudly instead of reporting a quiet week.
  if (!posts.length) throw new Error('Civitai 沒有回傳任何 prompt，API 格式可能改了')
  return posts
}
