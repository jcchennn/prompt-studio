import { PHOTO_HINT } from './blocks'
import type { BlockKind, BlockValue, Recipe, RecipeSource, SourcePlatform, TaskMode, VarDef } from './types'

/**
 * Rule-based importer: turns a pasted prompt into a Recipe without an LLM. Nothing pasted is lost: a line that only
 * looks like structure stays text.
 *  - {{x}} / 【x】 / [x] / {x} placeholders become variables
 *  - known ALL-CAPS headings (FORMAT, AVOID…) and "標籤：內容" lines become blocks; another ALL-CAPS line is a heading
 *    only when it opens a paragraph with text under it (NO TEXT, or a poster title in a sentence, stays text)
 *  - the poster's note before "Prompt:" / 「指令：」 is dropped, unless it already holds the prompt's own sections
 */

const HEADING_MAP: [RegExp, BlockKind][] = [
  [/^(task|指令|任務)$/i, 'task'],
  [/^(subject|content|主題|內容|場景)$/i, 'subject'],
  [/^(format|layout|ratio|版面|比例|尺寸)$/i, 'format'],
  [/^(preserve|keep|保留)/i, 'preserve'],
  [/^(style|風格|畫風)$/i, 'style'],
  [/^(composition|構圖)$/i, 'composition'],
  [/^(colou?r|palette|色彩|顏色|配色)$/i, 'color'],
  [/^(characters?|people|人物|角色)$/i, 'characters'],
  [/^(typography|text|文字|字體)$/i, 'typography'],
  [/^(visual direction|mood|vibe|氛圍|感覺)$/i, 'mood'],
  [/^(avoid|negative( prompt)?|don'?t|避免|不要)$/i, 'avoid'],
  [/^(final priority|priority|優先|最終)/i, 'priority'],
]

function kindFor(heading: string): BlockKind {
  const h = heading.trim()
  for (const [re, kind] of HEADING_MAP) if (re.test(h)) return kind
  return 'custom'
}

const CAPS_HEADING = /^[A-Z][A-Z0-9 %&/'’—–-]{2,60}$/
/** A label and its text: the label starts with a letter and holds no colon, e.g. 「主題：」, "Composition:", "Negative prompt:". */
const LABEL_LINE = /^(\p{L}[^：:]{0,23}?)\s*[：:]\s*(.*)$/u
/** A label of one word: Latin letters ("Composition"), or a few Chinese, Japanese or Korean ones (「最終優先」). */
const ONE_WORD = /^(?:[A-Za-z][A-Za-z'’-]{0,19}|[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}]{1,8})$/u
/** A label of several words: letters and single spaces only. */
const WORDS = /^[A-Za-z]+(?: [A-Za-z]+){1,2}$/
/** "Prompt:" or 「指令：」, alone on its line or followed by the prompt itself. */
const PREAMBLE_MARK = /^(?:指令|prompt)\s*[：:]\s*(.*)$/i

export function detectMode(text: string): TaskMode {
  return PHOTO_HINT.test(text) ? 'transform' : 'generate'
}

/**
 * The label of a "標籤：內容" line. A label of one word may name anything (it becomes a block of its own); one of
 * several words must name a block the library knows, so a sentence with a colon ("The poster says: hello",
 * 「根據照片製作三張圖：」) stays a sentence. Times, ratios, links and parameters (10:30, 16:9, https:, --ar 2:3)
 * are never labels.
 */
function labelOf(line: string): { label: string; text: string } | null {
  const m = line.match(LABEL_LINE)
  if (!m) return null
  const label = m[1].trim()
  if (/^https?$/i.test(label)) return null
  if (!ONE_WORD.test(label) && !(WORDS.test(label) && kindFor(label) !== 'custom')) return null
  return { label, text: m[2] }
}

/** Gives each placeholder a variable; a pasted {{name}} keeps its name and waits for a value. */
function extractVariables(text: string): { text: string; variables: VarDef[] } {
  const variables: VarDef[] = []
  const keyFor = (name: string, named: boolean) => {
    if (named && /^[\w-]+$/.test(name) && !variables.some((v) => v.key === name)) return name
    let n = variables.length + 1
    while (variables.some((v) => v.key === `var${n}`)) n++
    return `var${n}`
  }
  const out = text.replace(/\{\{\s*([^{}\n]{1,30}?)\s*\}\}|【([^】\n]{1,30})】|\[([^\]\n]{1,30})\]|\{(?!\{)([^{}\n]{1,30})\}/g, (_m, named, a, b, c) => {
    const label = (named ?? a ?? b ?? c).trim()
    let v = variables.find((x) => x.label === label)
    if (!v) {
      v = { key: keyFor(label, named !== undefined), label, value: named ? '' : label }
      variables.push(v)
    }
    return `{{${v.key}}}`
  })
  return { text: out, variables }
}

/** Whether a line already gives the prompt a section the library knows: a heading or a label it can name. */
const knownSection = (line: string) => {
  const l = line.trim()
  if (CAPS_HEADING.test(l)) return kindFor(l) !== 'custom'
  const label = labelOf(l)
  return !!label && kindFor(label.label) !== 'custom'
}

export function parsePrompt(raw: string, title = '匯入的配方'): Recipe {
  let lines = raw.replace(/\r\n?/g, '\n').split('\n')
  // What comes before the first mark is the poster's note, unless it already holds sections of the prompt.
  const mark = lines.findIndex((l) => PREAMBLE_MARK.test(l.trim()))
  if (mark >= 0 && !lines.slice(0, mark).some(knownSection)) lines = lines.slice(mark)

  const body = lines.join('\n').trim()
  const { text, variables } = extractVariables(body)

  const blocks: BlockValue[] = []
  /** The line that opened each block, given back as text if nothing comes under it. */
  const opened = new Map<BlockValue, string>()
  let current = null as BlockValue | null
  const push = (b: BlockValue, line: string) => {
    blocks.push(b)
    opened.set(b, line)
    current = b
  }
  const append = (line: string) => {
    if (!current) push({ kind: 'task', options: [], text: '' }, '')
    current!.text = current!.text ? `${current!.text}\n${line}` : line
  }

  const rows = text.split('\n').map((l) => l.trim())
  rows.forEach((line, i) => {
    if (!line) {
      if (current?.text) append('')
      return
    }
    // The mark starts the prompt's task, with whatever follows it on its line.
    const opening = line.match(PREAMBLE_MARK)
    if (opening) {
      // The mark itself is not the prompt's: nothing gives it back if no text follows on its line.
      push({ kind: 'task', options: [], text: opening[1] }, '')
      return
    }
    if (CAPS_HEADING.test(line)) {
      const kind = kindFor(line)
      // An unknown ALL-CAPS line is a heading only when it opens a paragraph and text follows right under it.
      const heads = (i === 0 || !rows[i - 1]) && !!rows[i + 1] && !CAPS_HEADING.test(rows[i + 1])
      if (kind !== 'custom' || heads) {
        push({ kind, heading: line, options: [], text: '' }, line)
        return
      }
    }
    const label = labelOf(line)
    if (label) {
      const kind = kindFor(label.label)
      push({ kind, heading: kind === 'custom' ? label.label : undefined, options: [], text: label.text }, line)
      return
    }
    append(line)
  })

  const cleaned: BlockValue[] = []
  for (const b of blocks) {
    const body = b.text?.replace(/\n{3,}/g, '\n\n').trim()
    if (body) {
      cleaned.push({ ...b, text: body, heading: b.kind === 'custom' ? b.heading : undefined })
      continue
    }
    // A heading or label with nothing under it was a line of the prompt: it goes back into the text before it.
    const line = opened.get(b)
    if (!line) continue
    const prev = cleaned[cleaned.length - 1]
    if (prev) cleaned[cleaned.length - 1] = { ...prev, text: `${prev.text}\n${line}` }
    else cleaned.push({ kind: 'task', options: [], text: line })
  }

  return {
    id: `import-${Date.now().toString(36)}`,
    title,
    mode: detectMode(body),
    tags: [],
    variables,
    blocks: cleaned,
    source: { platform: 'import' },
    createdAt: new Date().toISOString(),
  }
}

/** Platforms a pasted link can name, by host. */
const HOSTS: [RegExp, SourcePlatform][] = [
  [/(^|\.)threads\.(net|com)$/, 'threads'],
  [/(^|\.)instagram\.com$/, 'instagram'],
  [/(^|\.)(x|twitter)\.com$/, 'x'],
  [/(^|\.)reddit\.com$/, 'reddit'],
  [/(^|\.)civitai\.com$/, 'civitai'],
]

/** Path words that are a site's own pages, never an author's handle. */
const NOT_A_HANDLE = /^(p|reel|reels|tv|stories|explore|i|home|search|intent|hashtag|share|status|r|images|models|posts)$/i

/**
 * The source a pasted link names: its platform and, when the link holds it, the author's handle. A link typed
 * without its scheme gets https://, so it never turns into a path on this site; text that is not a web address
 * gives no link.
 */
export function sourceFromUrl(input: string): RecipeSource {
  const typed = input.trim()
  let url: URL
  try {
    url = new URL(/^https?:\/\//i.test(typed) ? typed : `https://${typed}`)
  } catch {
    return { platform: 'import' }
  }
  if (!url.hostname.includes('.')) return { platform: 'import' }
  const host = url.hostname.replace(/^www\./, '').toLowerCase()
  const platform = HOSTS.find(([re]) => re.test(host))?.[1] ?? 'import'
  const [first, second] = url.pathname.split('/').filter(Boolean).map(decodeURIComponent)
  let author: string | undefined
  if (platform === 'threads' && first?.startsWith('@')) author = first
  else if ((platform === 'instagram' || platform === 'x') && first && !NOT_A_HANDLE.test(first)) author = `@${first.replace(/^@/, '')}`
  else if ((platform === 'reddit' || platform === 'civitai') && /^(u|user)$/i.test(first ?? '') && second) author = platform === 'reddit' ? `u/${second}` : second
  return { platform, url: url.href, ...(author && { author }) }
}
