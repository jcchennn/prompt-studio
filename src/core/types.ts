export type TaskMode = 'generate' | 'transform'

export type BlockKind =
  | 'task'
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
  /** Midjourney-style rendering, e.g. "--ar 4:5". Falls back to `text`. */
  mj?: string
  modes?: TaskMode[]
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
}

export interface VarDef {
  key: string
  label: string
  value: string
}

export type SourcePlatform = 'threads' | 'instagram' | 'civitai' | 'reddit' | 'builtin' | 'import'

export interface RecipeSource {
  platform: SourcePlatform
  url?: string
  author?: string
  /** Thumbnail of the original result, served by the source platform. */
  image?: string
  /** Reaction count at the time the recipe was crawled (Recipe.createdAt). */
  reactions?: number
}

export interface Recipe {
  id: string
  title: string
  summary?: string
  mode: TaskMode
  tags: string[]
  variables: VarDef[]
  blocks: BlockValue[]
  source: RecipeSource
  createdAt?: string
}

export type OutputFormat = 'paragraph' | 'sections' | 'midjourney'

export interface Segment {
  /** Index of the block in recipe.blocks, so the UI can link preview ↔ editor. */
  blockIndex: number
  kind: BlockKind
  heading: string
  text: string
}
