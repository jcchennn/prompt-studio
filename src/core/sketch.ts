import { isHex } from './colorName'
import { BLOCK_BY_KIND, canvasOf } from './blocks'
import type { Occasion, Recipe, RecipeResult } from './types'
import { namedColor, replaceVars, withoutSentences } from './vars'

/**
 * Turns a recipe into a description of its sketch preview: ratio, layout, palette,
 * technique, subject and text. Pure rules, no randomness except a seed derived from
 * the recipe id, so a plate keeps its wobble while the user edits it.
 * The sketch is an illustration of the recipe, never a stand-in for AI output.
 */

export type Technique = 'line' | 'flat' | 'kids' | 'cutout' | 'soft' | 'paper' | 'carved' | 'riso' | 'clay' | 'photo' | 'watercolor' | 'pixel' | 'mosaic' | 'blank'
/**
 * How the plate is drawn, one per main style (主要風格): the scene stays the same, the hand changes.
 * `snapshot` is a photo with no named style (grading recipes, the photo half of a split).
 */
export type Look =
  | 'folk'
  | 'picturebook'
  | 'cover'
  | 'riso'
  | 'ukiyoe'
  | 'clay'
  | 'botanical'
  | 'pixel'
  | 'film'
  | 'flash'
  | 'editorial'
  | 'tilt'
  | 'snapshot'
  | 'blank'
  | 'hand'
  | 'kids'
  | 'cutout'
  | 'japanese'
  | 'mosaic'
  | 'geometric'

/** The drawing medium (畫材) a drawn look is made with; it changes how fills and lines are laid, not the scene. */
export type Medium = 'watercolor' | 'pencil' | 'crayon' | 'oil' | 'graphite' | 'marker'

const MEDIUM_OF: Record<string, Medium> = {
  'm-watercolor': 'watercolor',
  'm-colored-pencil': 'pencil',
  'm-crayon': 'crayon',
  'm-oil': 'oil',
  'm-graphite': 'graphite',
  'm-marker': 'marker',
}

/** Touches that stack on any main style (the style block's 可多選 line). */
export interface Touches {
  charcoal: boolean
  acrylic: boolean
  handmade: boolean
  /** 小塗鴉: little stars, squiggles, dots and hearts scattered around the scene. */
  doodles: boolean
  /** 邊緣消散: the artwork breaks up toward its edges into loose pieces on the paper. */
  dissolve: boolean
}

export type Motif = 'street' | 'landscape' | 'people' | 'pet' | 'still' | 'cake'
export type Framing = 'scene' | 'small' | 'close' | 'poster'

export interface Palette {
  paper: string
  sky: string
  ground: string
  /** Line color; also eyes and small marks. */
  ink: string
  /** Subject colors, used in turn. */
  colors: string[]
}

export interface SketchText {
  /** windows: the word set in giant letters, each a window onto the scene (字母窗景). */
  kind: 'hand' | 'editorial' | 'headline' | 'windows'
  /** The lettering color a color variable in the 文字 block picks. */
  color?: string
  /** Empty when the recipe asks for text but does not say what: drawn as bars. */
  value: string
  /** 字框: a line around each letter, with the color picked for it (otherwise the palette's ink). */
  outline?: { weight: 'thin' | 'bold'; color?: string }
  /** 副標: a small caption under the word, in the user's words, or '' for one the model makes up (drawn as bars). */
  caption?: string
}

/** The canvas is shared between the original photo and the artwork. */
export interface Split {
  dir: 'h' | 'v'
  /** Which part comes first: top for 'h', left for 'v'. */
  first: 'photo' | 'art'
  /** The photo's share of the canvas. */
  share: number
}

export interface SketchSpec {
  w: number
  h: number
  /** The canvas as picked (w and h are rounded to whole units, so 16:9 is 120 × 68). */
  ratio: [number, number]
  split?: Split
  technique: Technique
  look: Look
  touches: Touches
  motif: Motif
  framing: Framing
  palette: Palette
  misregister: boolean
  grain: boolean
  vignette: boolean
  tiltShift: boolean
  /** 頂部天際線: a thin skyline strip along the top, drawn over the 字母窗景 letters. */
  strip: boolean
  figures: 'plain' | 'bighead' | 'cute'
  people: boolean
  /** The 畫材 chosen for a drawn style, if any. */
  medium?: Medium
  /** Passers-by in the street (街上有路人). */
  locals: boolean
  /** The famous sight behind the 風景 street, from the place the recipe names; none for a place it does not know. */
  landmark?: Landmark
  /** Who the portrait shows and how much of them: drawn by the 肖像 scene only. */
  cast: Cast
  text?: SketchText
  seed: number
}

export interface Cast {
  /** `default` is the keepsake scene (an adult holding a child, a dog peeking in) when no count is picked. */
  count: 'default' | 'none' | 'solo' | 'pair' | 'group'
  crop: 'half' | 'full'
  pet: 'none' | 'with' | 'lead'
  /** Picked by the 關係 options; without one, the recipe id picks, so a gallery of portraits is not all families. */
  bond: 'family' | 'friends' | 'couple'
}

export type Landmark =
  | 'eiffel' | 'bigben' | 'tokyo' | 'taipei101' | 'pagoda' | 'fuji' | 'colosseum' | 'opera' | 'pyramids' | 'seoul' | 'marinabay' | 'liberty'

/** Matches any of the names: Chinese ones anywhere, Latin ones as whole words (Rome, never monochrome). */
const names = (...words: string[]) => new RegExp(words.map((w) => (/^[\x20-\x7e]+$/.test(w) ? `\\b${w}\\b` : w)).join('|'), 'i')

/** Place names, in Chinese or English, and the landmark that says them at a glance. First match wins. */
const LANDMARK_WORDS: [RegExp, Landmark][] = [
  [names('京都', 'kyoto', '奈良', 'nara'), 'pagoda'],
  [names('東京', 'tokyo'), 'tokyo'],
  [names('富士', 'fuji', '日本', 'japan'), 'fuji'],
  [names('巴黎', 'paris', '法國', 'france'), 'eiffel'],
  [names('倫敦', 'london', '英國', 'england', 'britain', 'uk'), 'bigben'],
  [names('台北', '臺北', 'taipei', '九份', 'jiufen', '台灣', '臺灣', 'taiwan'), 'taipei101'],
  [names('羅馬', 'rome', '義大利', 'italy'), 'colosseum'],
  [names('雪梨', 'sydney', '澳洲', 'australia'), 'opera'],
  [names('埃及', 'egypt', '開羅', 'cairo', 'giza'), 'pyramids'],
  [names('韓國', '南韓', '首爾', '釜山', 'korea', 'seoul', 'busan'), 'seoul'],
  [names('新加坡', 'singapore'), 'marinabay'],
  [names('美國', '紐約', 'new york', 'nyc', 'america', 'usa', 'united states'), 'liberty'],
]

/**
 * The landmark of the place the recipe names: its 地點 decides when written; without one, its topic, then its
 * variables and free text. Variables are filled in first, so a 地點 of {{city}} names the city typed. A recipe
 * that names no known place gets none, and the street is a plain one.
 */
export function landmarkOf(recipe: Recipe): Landmark | undefined {
  const named = (words: string) => LANDMARK_WORDS.find(([re]) => re.test(fill(words, recipe)))?.[1]
  // The place the user names comes first; then the topic; then the variables and any free text.
  const place = recipe.blocks.map((b) => b.place ?? '').join(' ')
  const topic = recipe.blocks.map((b) => b.topic ?? '').join(' ')
  const rest = [...recipe.variables.map((v) => v.value), ...recipe.blocks.map((b) => b.text ?? '')].join(' ')
  if (place.trim()) return named(place)
  return named(topic) ?? named(rest)
}

const BONDS: Cast['bond'][] = ['family', 'friends', 'couple']

function castOf(subject: string[], composition: string[], seed: number): Cast {
  const count: Cast['count'] = subject.includes('no-people')
    ? 'none'
    : subject.includes('solo') || subject.includes('single-subject')
      ? 'solo'
      : subject.includes('pair')
        ? 'pair'
        : subject.includes('people-group')
          ? 'group'
          : 'default'
  const pet: Cast['pet'] = subject.includes('pet-lead') || count === 'none' ? 'lead' : subject.includes('with-pet') || count === 'default' ? 'with' : 'none'
  const picked = BONDS.find((b) => subject.includes(b))
  // A couple is two people; a group or one person falls back to the next bond in line.
  let bond = picked ?? BONDS[(seed >>> 8) % 3]
  if (bond === 'couple' && (count === 'group' || count === 'solo')) bond = picked ? 'family' : BONDS[(seed + 1) % 2]
  return { count, crop: composition.includes('full-length') ? 'full' : 'half', pet, bond }
}

const W = 120
/** First matching style option decides the technique. */
/** How each style is drawn, first match first (exported for the test that every main style has one). */
export const TECHNIQUE: [string, Technique][] = [
  ['ukiyoe', 'carved'],
  ['risograph', 'riso'],
  ['claymation', 'clay'],
  ['folk-flat', 'flat'],
  ['paper-cover', 'paper'],
  ['retro-picturebook', 'line'],
  ['hand-drawn', 'line'],
  ['childlike', 'kids'],
  ['paper-cutout', 'cutout'],
  ['japanese', 'soft'],
  ['watercolor-botanical', 'watercolor'],
  ['pixel', 'pixel'],
  ['tile-mosaic', 'mosaic'],
  ['geometric-flat', 'flat'],
  ['tilt-shift', 'photo'],
  ['film-35mm', 'photo'],
  ['editorial-photo', 'photo'],
  ['compact-flash', 'photo'],
  // Touches drawn over any look (`touches`) come last: they set the technique only when no main style is picked.
  ['charcoal-line', 'line'],
  ['handmade', 'line'],
]

/** The hand each main style is drawn in (exported for the test that every main style has one). */
export const LOOK_OF: Record<string, Look> = {
  'folk-flat': 'folk',
  'retro-picturebook': 'picturebook',
  'paper-cover': 'cover',
  risograph: 'riso',
  ukiyoe: 'ukiyoe',
  claymation: 'clay',
  'watercolor-botanical': 'botanical',
  pixel: 'pixel',
  'film-35mm': 'film',
  'compact-flash': 'flash',
  'editorial-photo': 'editorial',
  'tilt-shift': 'tilt',
  'hand-drawn': 'hand',
  childlike: 'kids',
  'paper-cutout': 'cutout',
  japanese: 'japanese',
  'tile-mosaic': 'mosaic',
  'geometric-flat': 'geometric',
}

/** Without a main style: a photo technique is a plain snapshot, line touches draw a picture book, nothing at all is a draft. */
const LOOK_OF_TECHNIQUE: Partial<Record<Technique, Look>> = { photo: 'snapshot', line: 'picturebook', blank: 'blank' }

/*
 * Palettes keep each technique's hues but sit low in saturation, on warm paper with
 * charcoal rather than pure black: quiet, film-faded colors, not toy colors.
 */
const BASE: Record<Technique, Palette> = {
  line: { paper: '#f3ede1', sky: '#dde3dc', ground: '#e4d9c5', ink: '#38393b', colors: ['#c27a63', '#d6b46e', '#82998a', '#8ea4b3', '#c6a09c'] },
  cutout: { paper: '#f3ede2', sky: '#cfdfe0', ground: '#d8ccb3', ink: '#3a3632', colors: ['#e07a5f', '#f2c879', '#7fae96', '#3f5c80', '#e3989a'] },
  soft: { paper: '#f7f4ee', sky: '#e2eaec', ground: '#ebe4d6', ink: '#5d5953', colors: ['#e6a898', '#a6c2b6', '#ecd38c', '#9db2cc', '#d7b7c3'] },
  kids: { paper: '#fbf5e8', sky: '#d6ebf1', ground: '#cfe2b2', ink: '#2d2a32', colors: ['#ef6a5a', '#f8c444', '#4daf83', '#4a8be0', '#f39bbf'] },
  flat: { paper: '#f6efe1', sky: '#ecd9bd', ground: '#b9c7ad', ink: '#2e2c29', colors: ['#cc6a4f', '#dcac4e', '#558a72', '#55709f', '#d494a0'] },
  paper: { paper: '#f2eee5', sky: '#f2eee5', ground: '#e6e0d2', ink: '#3b3a36', colors: ['#cbb9a2', '#a9b5a2', '#d9aa92', '#b9c1cc'] },
  carved: { paper: '#ece1c8', sky: '#e4d5b3', ground: '#c8b892', ink: '#26304a', colors: ['#40597b', '#b5644a', '#d2b57c', '#70866b'] },
  riso: { paper: '#f5f1e8', sky: '#f5f1e8', ground: '#f5f1e8', ink: '#3b6fa8', colors: ['#f07aa8', '#3b6fa8', '#f4d35e'] },
  clay: { paper: '#efe4d9', sky: '#efe4d9', ground: '#e1cdbc', ink: '#3d3230', colors: ['#e3a69d', '#9fc3b7', '#e8cf8f', '#b5a9d2'] },
  photo: { paper: '#e5e0d6', sky: '#cbd3d4', ground: '#8f8f7c', ink: '#2e2c2a', colors: ['#a96c58', '#5d6c79', '#cfb18f', '#465245', '#bfa09d'] },
  watercolor: { paper: '#faf8f2', sky: '#e7eeeb', ground: '#e8eadf', ink: '#56645a', colors: ['#97b3a0', '#e0aaa5', '#c6badb', '#e9cf98'] },
  pixel: { paper: '#f1e9d8', sky: '#c3d3dd', ground: '#a9bf96', ink: '#2b2a3a', colors: ['#c4706c', '#e3c77a', '#7fa36d', '#6677a8'] },
  // Clear, true-to-photo tints on warm paper: the squares carry the color, so it stays luminous.
  mosaic: { paper: '#f6f1e6', sky: '#8fbbe0', ground: '#d8c6a2', ink: '#4f6d8a', colors: ['#d9574a', '#3f7fc0', '#e9b949', '#5f9e6e', '#e48fa0'] },
  blank: { paper: '#ffffff', sky: '#ffffff', ground: '#ffffff', ink: '#a8a29e', colors: ['#f5f5f4', '#e7e5e4', '#f5f5f4'] },
}

const COLOR_OVERRIDE: Record<string, Partial<Palette>> = {
  pastel: { colors: ['#eec5c8', '#c3dcd3', '#f1dfaa', '#cdc8e6'], sky: '#e6edf0' },
  mono: { colors: ['#3a3a3a', '#626262', '#8f8f8f', '#bcbcbc'], sky: '#ebeae7', ground: '#d6d5d1' },
  'bold-playful': { colors: ['#d8603f', '#e3ab3d', '#3f8f6e', '#456fb8', '#df8aa0'] },
  'different-from-original': { colors: ['#d8603f', '#456fb8', '#e3ab3d', '#3f8f6e'] },
  // Muted, vintage travel-poster tones, as for a coastal city: aqua, sand, coral, teal.
  'place-muted': { colors: ['#6fa8a3', '#e0c49a', '#de8f7b', '#4f7f8c', '#c9a98c'], sky: '#d5e6e2', ground: '#e6d6b8' },
  'film-warm': { colors: ['#bf8d6c', '#8a7b6e', '#dcc5a6', '#627073'], paper: '#ece1cf', sky: '#e2d5bf', ground: '#a69577' },
}

function hash(s: string): number {
  let h = 2166136261
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619)
  return h >>> 0
}

/** The text with its variables' values in place; an empty or unknown one says nothing. */
function fill(text: string, recipe: Recipe): string {
  return replaceVars(text, (key) => recipe.variables.find((x) => x.key === key)?.value.trim() ?? '')
}

/**
 * A block's color: the color variable its text names decides when there is one (empty, it gives none, as in the
 * prompt); otherwise the block's own picker.
 */
function colorOf(recipe: Recipe, kind: 'color' | 'typography', own: 'background' | 'ink'): string | undefined {
  const blocks = recipe.blocks.filter((b) => b.kind === kind)
  const named = blocks.map((b) => namedColor(b, recipe.variables)).find(Boolean)
  const hex = named ? named.value : blocks.map((b) => b[own]).find(isHex)
  return isHex(hex) ? hex.toLowerCase() : undefined
}

function textOf(recipe: Recipe): SketchText | undefined {
  const t = textKind(recipe)
  const color = colorOf(recipe, 'typography', 'ink')
  return t && color ? { ...t, color } : t
}

function textKind(recipe: Recipe): SketchText | undefined {
  const b = recipe.blocks.find((x) => x.kind === 'typography')
  if (!b || b.options.includes('none')) return undefined
  // A color variable is not something to letter.
  const colors = new Set(recipe.variables.filter((v) => v.kind === 'color').map((v) => v.key))
  const written = b.text ? fill(withoutSentences(b.text, colors), recipe) : ''
  const quoted = written.match(/["“]([^"”]*)["”]/)?.[1]?.trim() ?? ''
  const firstVar = recipe.variables.filter((v) => v.kind !== 'color').map((v) => v.value.trim()).find(Boolean) ?? ''
  if (b.options.includes('letter-windows')) {
    const weight: 'bold' | 'thin' | undefined = b.options.includes('outline-bold') ? 'bold' : b.options.includes('outline-thin') ? 'thin' : undefined
    const outline = weight && { weight, ...(isHex(b.stroke) && { color: b.stroke.toLowerCase() }) }
    const caption = b.options.includes('subline-custom') ? (b.caption?.trim() ?? '') : b.options.includes('subline-auto') ? '' : undefined
    return { kind: 'windows', value: quoted || firstVar, ...(outline && { outline }), ...(caption !== undefined && { caption }) }
  }
  if (/headline|title/i.test(written) || (b.options.length === 0 && recipe.blocks.some((x) => x.options.includes('gen-poster'))))
    return { kind: 'headline', value: quoted || firstVar }
  if (/handwritten/i.test(written) || b.options.includes('handwritten-bottom') || b.options.includes('centered-hand') || b.options.includes('side-hand')) return { kind: 'hand', value: quoted || firstVar }
  if (b.options.includes('editorial-minimal')) return { kind: 'editorial', value: firstVar }
  if (written.trim()) return { kind: 'editorial', value: quoted || firstVar }
  return undefined
}

/** The offered occasion whose scene a plate draws: the editor's scene switch marks it. */
export function sceneOf(spec: Pick<SketchSpec, 'motif'>): 'travel' | 'people' | 'object' {
  return spec.motif === 'street' || spec.motif === 'landscape' ? 'travel' : spec.motif === 'people' || spec.motif === 'pet' ? 'people' : 'object'
}

/** Whether a plate shows a result other than as it was made: another shape, or sharing the canvas with the photo. */
export function resultCropped(result: RecipeResult, spec: SketchSpec) {
  // A result that holds the photo fills the whole plate; one that does not shares it with the drawn photo.
  return (!result.split && !!spec.split) || Math.abs(result.width / result.height - spec.ratio[0] / spec.ratio[1]) > 0.01
}

export interface PlatePart {
  kind: 'photo' | 'art'
  x: number
  y: number
  w: number
  h: number
}

/** Where the original photo and the artwork sit on the plate, in plate units; one art part when the plate is not split. */
export function plateParts({ w, h, split }: Pick<SketchSpec, 'w' | 'h' | 'split'>): PlatePart[] {
  if (!split) return [{ kind: 'art', x: 0, y: 0, w, h }]
  const along = split.dir === 'h' ? h : w
  const firstSize = split.first === 'photo' ? along * split.share : along - along * split.share
  const second = split.first === 'photo' ? 'art' : 'photo'
  return split.dir === 'h'
    ? [{ kind: split.first, x: 0, y: 0, w, h: firstSize }, { kind: second, x: 0, y: firstSize, w, h: h - firstSize }]
    : [{ kind: split.first, x: 0, y: 0, w: firstSize, h }, { kind: second, x: firstSize, y: 0, w: w - firstSize, h }]
}

function splitOf(original: string[], format: string[]): Split | undefined {
  const pos = ['orig-top', 'orig-bottom', 'orig-left', 'orig-right'].find((id) => original.includes(id))
  const share = original.includes('orig-third') ? 1 / 3 : original.includes('orig-two-thirds') ? 2 / 3 : 0.5
  if (pos) return { dir: pos === 'orig-top' || pos === 'orig-bottom' ? 'h' : 'v', first: pos === 'orig-top' || pos === 'orig-left' ? 'photo' : 'art', share }
  // An even split with no original photo named: drawn photo on top, as recipes made before the block existed meant.
  if (format.includes('split-h')) return { dir: 'h', first: 'photo', share: 0.5 }
  return undefined
}

/** @param occasion shows the recipe for this occasion, e.g. in a filtered gallery; defaults to the recipe's first. */
export function sketchSpec(recipe: Recipe, occasion?: Occasion): SketchSpec {
  const opts = (kind: string) => recipe.blocks.filter((b) => b.kind === kind).flatMap((b) => b.options)
  const style = opts('style')
  const color = opts('color')
  const format = opts('format')
  const task = opts('task')
  const subject = opts('subject')
  const composition = opts('composition')
  const characters = opts('characters')
  const original = opts('original')

  const ratio = canvasOf(format.map((id) => BLOCK_BY_KIND.format.options.find((o) => o.id === id)).filter((o) => o !== undefined)).ar ?? [4, 5]
  const medium = style.map((id) => MEDIUM_OF[id]).find(Boolean)
  // A medium with no main style is drawn by hand.
  const technique: Technique =
    TECHNIQUE.find(([id]) => style.includes(id))?.[1] ??
    (recipe.mode === 'grade' || task.includes('gen-photo') || task.includes('tf-grade') ? 'photo' : medium ? 'line' : 'blank')
  const background = colorOf(recipe, 'color', 'background')

  let palette = { ...BASE[technique], colors: [...BASE[technique].colors] }
  for (const id of color) palette = { ...palette, ...COLOR_OVERRIDE[id] }
  if (color.includes('extract-4') || color.includes('restrained-7')) palette.colors = palette.colors.slice(0, 4)
  // A picked background is the paper the scene is drawn on (grading keeps the photo's own).
  if (background && recipe.mode !== 'grade') palette.paper = background.toLowerCase()
  if (color.includes('unpainted-sky')) palette.sky = palette.paper

  const framing: Framing = task.includes('gen-poster')
    ? 'poster'
    : task.includes('gen-character') || composition.includes('close-up') || subject.includes('single-subject')
      ? 'close'
      : composition.includes('negative-space') || composition.includes('subject-small')
        ? 'small'
        : 'scene'

  // Retired occasions (pet, milestone, everyday) keep their own scenes for recipes saved with them.
  const occ = occasion ?? recipe.occasions?.[0] ?? (subject.includes('real-landmarks') ? 'travel' : 'object')
  const motif: Motif =
    occ === 'travel'
      ? technique === 'carved' ? 'landscape' : 'street'
      : occ === 'people' ? 'people'
        : occ === 'pet' ? 'pet'
          : occ === 'milestone' || ((occ === 'object' || occ === 'general') && framing === 'poster') ? 'cake'
            : 'still'

  return {
    w: W,
    h: Math.round((W * ratio[1]) / ratio[0]),
    ratio: [ratio[0], ratio[1]],
    split: splitOf(original, format),
    technique,
    look: style.map((id) => LOOK_OF[id]).find(Boolean) ?? (medium ? 'hand' : LOOK_OF_TECHNIQUE[technique]) ?? 'folk',
    medium,
    touches: { charcoal: style.includes('charcoal-line'), acrylic: style.includes('acrylic-handmade'), handmade: style.includes('handmade'), doodles: style.includes('doodles'), dissolve: style.includes('dissolve-edges') },
    motif,
    framing,
    palette,
    misregister: technique === 'riso' || color.includes('misregister'),
    grain: technique === 'photo' || technique === 'riso' || style.includes('film-35mm'),
    vignette: style.includes('film-35mm'),
    tiltShift: style.includes('tilt-shift'),
    strip: composition.includes('top-strip'),
    figures: characters.includes('big-head') ? 'bighead' : characters.includes('cute') || technique === 'clay' || technique === 'kids' ? 'cute' : 'plain',
    people: !subject.includes('no-people'),
    locals: subject.includes('locals'),
    landmark: landmarkOf(recipe),
    cast: castOf(subject, composition, hash(recipe.id)),
    text: textOf(recipe),
    seed: hash(recipe.id),
  }
}
