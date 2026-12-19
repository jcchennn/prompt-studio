/**
 * Weekly inspiration crawler: npm run crawl
 * Prints a digest of popular prompts. In GitHub Actions the digest becomes an issue; nothing is written to the site.
 */
import { writeFile } from 'node:fs/promises'
import { fetchCivitai } from './civitai.ts'
import { digest } from './digest.ts'
import { select } from './filter.ts'

const posts = await fetchCivitai(3)
const { picked, rejected } = select(posts, { limit: 12, minReactions: 300, perAuthor: 2 })
const body = digest(picked, rejected, posts.length)

console.log(body)
if (process.env.CRAWL_DIGEST) await writeFile(process.env.CRAWL_DIGEST, body)
