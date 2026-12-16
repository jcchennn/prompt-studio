/**
 * Weekly crawler: npm run crawl [-- --dry-run]
 * Appends popular prompts to src/data/community.json. In GitHub Actions the result goes into a PR for review.
 */
import { readFile, writeFile } from 'node:fs/promises'
import type { Recipe } from '../../src/core/types.ts'
import { fetchCivitai } from './civitai.ts'
import { select } from './recipe.ts'

const DATA = new URL('../../src/data/community.json', import.meta.url)
const dryRun = process.argv.includes('--dry-run')

const existing: Recipe[] = JSON.parse(await readFile(DATA, 'utf8'))
const posts = await fetchCivitai(3)
const { added, rejected } = select(posts, existing, {
  limit: 12,
  minReactions: 300,
  perAuthor: 2,
  now: new Date().toISOString(),
})

// Titles and author names are other people's text: drop characters that mean something in Markdown or ping someone.
const plain = (s: string) => s.replace(/[`*_@#[\]<>|\\]/g, ' ').trim()
const summary = [
  `新增 ${added.length} 個配方，檢查了 ${posts.length} 則附有 prompt 的熱門貼文。`,
  '',
  ...added.map((r) => `- [${plain(r.title)}](${r.source.url})：${plain(r.source.author ?? '未具名')}，${r.source.reactions} 個回應`),
  '',
  `略過：${Object.entries(rejected).map(([why, n]) => `${why} ${n}`).join('、') || '無'}`,
  '',
  '不想收錄的，直接在這個 PR 裡從 `src/data/community.json` 刪掉那一筆，再合併。',
].join('\n')

console.log(summary)
if (!dryRun && added.length) await writeFile(DATA, `${JSON.stringify([...added, ...existing], null, 2)}\n`)
if (process.env.CRAWL_SUMMARY) await writeFile(process.env.CRAWL_SUMMARY, summary)
