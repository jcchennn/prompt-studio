/** generate: draw from words. transform: turn a photo into something new. grade: keep the photo, change only its color and light. */
export type TaskMode = 'generate' | 'transform' | 'grade'

/** What memory the image keeps. Labels live in core/taxonomy.ts. */
/**
 * Occasion ids are persisted. Only travel (風景), people (肖像) and object (物品) are offered. general (通用, any
 * photo) is retired: a recipe that suits any photo carries all three. general, pet, everyday and milestone are kept so
 * recipes saved with them still load (see OCCASION_OF).
 */
export type Occasion = 'travel' | 'people' | 'object' | 'general' | 'pet' | 'everyday' | 'milestone'

/** Style family, for filtering the gallery. */
export type Look = 'illustration' | 'print' | 'photo' | 'craft'

export type BlockKind =
  | 'task'
  | 'original'
  | 'subject'
  | 'format'
  | 'preserve'
  | 'style'
  | 'composition'
  | 'color'
  | 'characters'
  | 'typography'
  | 'mood'
  | 'avoid'
  | 'priority'
  | 'custom'

/** One selectable chip inside a block. `text` is the English fragment it contributes. */
export interface OptionDef {
  id: string
  label: string
  text: string
  /**
   * The fragment in a Midjourney copy, when it must differ from `text`: a copy treats any Chinese in it as the user's
   * own words and translates it, so an example written in Chinese is left out there.
   */
  midjourney?: string
  /** The canvas shape this option sets, in its own orientation; Midjourney gets it as `--ar`. */
  ratio?: [number, number]
  /** The text when the user turns the canvas to the other orientation. */
  turned?: string
  /** An orientation chip: turns a ratio option, or stands alone when no ratio is picked. */
  orient?: 'portrait' | 'landscape'
  modes?: TaskMode[]
  /** Options sharing a group exclude each other, e.g. aspect ratios. */
  group?: string
  /** Lines up options that stack under one label (a GROUP_LABEL key), for display only: unlike `group`, they never exclude each other. */
  line?: string
  /** Picking this clears every other option in the block, and picking another clears this, e.g. "no text". */
  alone?: boolean
  /** Not offered as a chip in these modes, because another block does the job there; still rendered when already selected. */
  hideIn?: TaskMode[]
  /**
   * Offered only while this option of the same block is picked, and taken back with it: 地名寫法 and 拼字正確 mean
   * something only when 字母窗景 letters a place name. Still shown while selected.
   */
  needs?: string
}

export interface BlockDef {
  kind: Exclude<BlockKind, 'custom'>
  label: string
  /** English section heading used in the "sections" output format. */
  heading: string
  /** sentences: each option is a full sentence. list: options are terms joined into one line. */
  render: 'sentences' | 'list'
  /** Lead-in for list blocks, e.g. "Avoid:". */
  lead?: string
  /** Separator used when a list block is rendered in sections format. */
  sectionJoin?: string
  /** Only one option may be active at a time. */
  single?: boolean
  /** Short note under the block name in the editor, e.g. which options exclude each other. */
  hint?: string
  modes?: TaskMode[]
  options: OptionDef[]
}

export interface BlockValue {
  kind: BlockKind
  /** Only for custom blocks, or to override the default heading. */
  heading?: string
  options: string[]
  /** Free text written by the user or imported from a source; may contain {{var}}. */
  text?: string
  /** 色彩 only: the background color picked with the color picker, as #rrggbb. */
  background?: string
  /** 文字 only: the lettering color picked with the color picker, as #rrggbb. Unset leaves it to the model. */
  ink?: string
  /** 文字 only: the letters' outline color, said only while a 字框 (細框, 粗框) is picked, as #rrggbb. */
  stroke?: string
  /** 文字 only: the caption's own words under the giant word, said only while 副標 is 自訂. */
  caption?: string
  /** 主題內容 only: what to draw, in the user's own words (從零生圖 requires it). May hold {{variables}}. */
  topic?: string
  /** 主題內容 only: where it takes place, optional. Also picks the sketch's landmark. */
  place?: string
}

export interface VarDef {
  key: string
  label: string
  value: string
  /** A color, picked with a color picker and kept as #rrggbb; the prompt names it in English plus the code. */
  kind?: 'color'
  /** May be left empty: the sentence that names it is then left out of the prompt, not flagged as missing. */
  optional?: boolean
}

export type SourcePlatform = 'threads' | 'instagram' | 'civitai' | 'reddit' | 'x' | 'builtin' | 'import' | 'self'

export interface RecipeSource {
  platform: SourcePlatform
  url?: string
  /** A library recipe rewritten from someone's prompt into this tool's blocks: credited as 改編自, not as its source. */
  adapted?: boolean
  author?: string
  /** Thumbnail of the original result, served by the source platform. */
  image?: string
  /** Reaction count at the time the recipe was crawled (Recipe.createdAt). */
  reactions?: number
}

/** An image made with a recipe's own prompt: a real AI result, never a sketch, and labelled as one. */
export interface RecipeResult {
  src: string
  width: number
  height: number
  /** Made with 原照並排: the image already holds the original photo, so it fills the whole plate instead of the artwork part. */
  split?: boolean
}

export interface Recipe {
  id: string
  title: string
  summary?: string
  mode: TaskMode
  /** Optional so recipes saved before occasions existed still load. Built-in recipes always set it. */
  occasions?: Occasion[]
  look?: Look
  tags: string[]
  variables: VarDef[]
  blocks: BlockValue[]
  source: RecipeSource
  /** A result made with this recipe's prompt, shown in place of its sketch. Library recipes only. */
  result?: RecipeResult
  createdAt?: string
}

export type OutputFormat = 'paragraph' | 'sections' | 'midjourney'

export interface Segment {
  /** Index of the block in recipe.blocks, so the UI can link preview ↔ editor; -1 for a mode's fixed rules. */
  blockIndex: number
  kind: BlockKind
  heading: string
  /** What comes before it in the copied prompt: nothing for the first, then a space, a comma or a blank line. */
  sep: string
  /** Whether the copied prompt prints the heading on a line of its own above the text (the 分段 format). */
  titled: boolean
  text: string
}
