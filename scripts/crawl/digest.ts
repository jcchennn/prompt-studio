import { normalize, tagsFor, titleFor, type RawPost } from './filter.ts'

// Titles and author names are other people's text: drop characters that mean something in Markdown or ping someone.
// `&` goes too: GitHub reads &commat;name or &#64;name as @name, which would mention that user.
const plain = (s: string) => s.replace(/[`*_@#[\]<>|\\&]/g, ' ').replace(/\s+/g, ' ').trim()

/** The body of the weekly inspiration issue. Prompts sit in code blocks, so their text cannot format or ping anything. */
export function digest(picked: RawPost[], rejected: Record<string, number>, checked: number): string {
  const skipped = Object.entries(rejected).map(([why, n]) => `${why} ${n}`).join('、') || '無'
  return [
    `本週從 ${checked} 則附有 prompt 的熱門貼文中挑出 ${picked.length} 則。這些只是靈感，不會自動上架；`,
    '值得留下的，請照 PRODUCT.md 的配方結構改寫成內建配方，並註明出處。',
    '',
    ...picked.flatMap((p, i) => {
      const tags = tagsFor(p.prompt)
      return [
        `### ${i + 1}. ${plain(titleFor(p.prompt))}`,
        '',
        `[原圖](${p.source.url})・${plain(p.source.author ?? '未具名')}・${p.source.reactions} 個回應${tags.length ? `・${tags.join('、')}` : ''}`,
        '',
        ...(p.source.image ? [`<img src="${p.source.image}" width="240" alt="">`, ''] : []),
        '```text',
        normalize(p.prompt).replace(/`/g, "'"),
        '```',
        '',
      ]
    }),
    `略過：${skipped}`,
  ].join('\n')
}
