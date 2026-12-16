import type { BlockKind, BlockValue, Recipe, TaskMode, VarDef } from './types'

/**
 * Rule-based importer: turns a pasted prompt into a Recipe without an LLM.
 *  - 【x】 / [x] / {x} placeholders become variables
 *  - ALL-CAPS heading lines and "標籤：內容" lines become blocks
 *  - text before a lone "指令：" / "Prompt:" line is treated as the poster's note and dropped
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
const LABEL_LINE = /^([^\s：:]{1,10})[：:]\s*(.*)$/
const PREAMBLE_MARK = /^(指令|prompt)\s*[：:]\s*$/i

const TRANSFORM_HINT = /(uploaded (photo|image)|this (photo|image)|the (original|entire) (photo|image)|original photograph|上傳|原圖|原照|這張(照片|圖)|照片(轉|改|變成))/i

export function detectMode(text: string): TaskMode {
  return TRANSFORM_HINT.test(text) ? 'transform' : 'generate'
}

function extractVariables(text: string): { text: string; variables: VarDef[] } {
  const variables: VarDef[] = []
  const out = text.replace(/【([^】\n]{1,30})】|\[([^\]\n]{1,30})\]|\{(?!\{)([^}\n]{1,30})\}/g, (_m, a, b, c) => {
    const label = (a ?? b ?? c).trim()
    let v = variables.find((x) => x.label === label)
    if (!v) {
      v = { key: `var${variables.length + 1}`, label, value: label }
      variables.push(v)
    }
    return `{{${v.key}}}`
  })
  return { text: out, variables }
}

export function parsePrompt(raw: string, title = '匯入的配方'): Recipe {
  let lines = raw.replace(/\r\n?/g, '\n').split('\n')
  const mark = lines.findIndex((l) => PREAMBLE_MARK.test(l.trim()))
  if (mark >= 0) lines = lines.slice(mark + 1)

  const body = lines.join('\n').trim()
  const { text, variables } = extractVariables(body)

  const blocks: BlockValue[] = []
  let current = null as BlockValue | null
  const push = (b: BlockValue) => {
    blocks.push(b)
    current = b
  }
  const append = (line: string) => {
    if (!current) push({ kind: 'task', options: [], text: '' })
    current!.text = current!.text ? `${current!.text}\n${line}` : line
  }

  for (const rawLine of text.split('\n')) {
    const line = rawLine.trim()
    if (!line) {
      if (current?.text) append('')
      continue
    }
    if (CAPS_HEADING.test(line)) {
      push({ kind: kindFor(line), heading: line, options: [], text: '' })
      continue
    }
    const m = line.match(LABEL_LINE)
    if (m && !/^https?$/i.test(m[1])) {
      const kind = kindFor(m[1])
      push({ kind, heading: kind === 'custom' ? m[1] : undefined, options: [], text: m[2] })
      continue
    }
    append(line)
  }

  const cleaned = blocks
    .map((b) => ({ ...b, text: b.text?.replace(/\n{3,}/g, '\n\n').trim() }))
    .filter((b) => b.text)
    .map((b) => (b.kind !== 'custom' ? { ...b, heading: undefined } : b))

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

