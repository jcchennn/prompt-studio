import type { Recipe } from '../core/types'
import folkDoodle from './results/folk-doodle.webp'
import watercolorTiles from './results/watercolor-tiles.webp'
import letterPostcard from './results/letter-postcard.webp'

const b = (kind: Recipe['blocks'][number]['kind'], options: string[], text?: string) => ({ kind, options, text })

/**
 * The built-in recipe library, rebuilt to the current option rules: every recipe must pass
 * src/data/__tests__/recipes.test.ts. A recipe adapted from someone's prompt keeps its source URL and author.
 */
export const BUILTIN: Recipe[] = [
  {
    // Adapted from Ciri_ai's prompt on X: a folk flat illustration with doodles, bold colors and a handmade feel.
    id: 'folk-doodle',
    title: '北歐風塗鴉插畫',
    summary: '把整張照片變成可愛、手作感的扁平插畫，加上小塗鴉',
    mode: 'transform',
    // Keeps pose and expression and draws cute characters: a recipe for people.
    occasions: ['people'],
    look: 'illustration',
    tags: ['插畫', '可愛', '扁平', '塗鴉'],
    variables: [],
    source: { platform: 'x', url: 'https://x.com/Ciri_ai/status/2053108486238883965', author: 'Ciri_ai', adapted: true },
    // Made by the owner with this recipe's prompt.
    result: { src: folkDoodle, width: 800, height: 800 },
    blocks: [
      b('preserve', ['pose', 'composition']),
      b('style', ['folk-flat', 'handmade', 'doodles']),
      b('format', ['r-1-1']),
      b('composition', ['simplify']),
      b('characters', ['cute']),
      b('color', ['bold-playful', 'different-from-original']),
      b('typography', ['none']),
      b('mood', ['whimsical']),
      b('avoid', ['photoreal', '3d', 'gradient']),
      b('priority', ['handmade-first']),
    ],
  },
  {
    // Adapted from missk___daily's prompt on Threads: the photo on top, the same scene rebuilt below from watercolor paper squares.
    id: 'watercolor-tiles',
    title: '水彩方格拼貼',
    summary: '上半留原照，下半用上百片水彩紙方格重組同一個畫面，邊緣慢慢散開',
    mode: 'transform',
    // Reads through color blocks and broad shapes: places and objects. A face at 30–45 tiles across loses its features.
    occasions: ['travel', 'object'],
    look: 'illustration',
    tags: ['拼貼', '水彩', '方格', '原照並排'],
    // The two colors the original prompt names, offered as pickers: the paper and the handwriting.
    variables: [
      { key: 'paper', label: '背景色', value: '#f6f1e6', kind: 'color' },
      { key: 'ink', label: '文字顏色', value: '#6f86a0', kind: 'color' },
    ],
    source: { platform: 'threads', url: 'https://www.threads.com/@missk___daily/post/DeBDdkzk8nm', author: 'missk___daily', adapted: true },
    // Made by the owner with this recipe's prompt; it holds the original photo on top, as the recipe asks.
    result: { src: watercolorTiles, width: 864, height: 1152, split: true },
    blocks: [
      b('original', ['orig-top', 'orig-half', 'orig-untouched', 'orig-full-bleed']),
      b('preserve', ['pose', 'clothing', 'color-mood', 'objects', 'lettering']),
      b('style', ['tile-mosaic', 'm-watercolor', 'dissolve-edges']),
      b('format', ['r-3-4']),
      b('composition', ['margin-frame', 'subject-first']),
      b('color', ['clear-vivid'], 'Background color: {{paper}}.'),
      b('typography', ['side-hand'], 'Lettering color: {{ink}}.'),
      b('mood', ['fresh', 'bright']),
      b('avoid', ['pixelated', 'hard-tiles', 'grid-filter', 'glossy', 'relief', 'debris', 'unrecognizable', 'text-heavy']),
      b('priority', ['restraint']),
    ],
  },
  {
    // Adapted from ai_traveler_k's prompt on Threads (2026-05-08), which credits @kinggriffindor (no earlier post of theirs
    // found); the same text appeared on X three days later. A place's name (a city, a country or a sight) in giant letters,
    // each letter a window onto a different scene, under a thin skyline strip. Made a landscape postcard here instead of the original 16:9 poster.
    // The name may be typed in any language: it is spell-checked, and kept as typed or turned into the local name.
    id: 'letter-postcard',
    title: '旅遊地名明信片',
    summary: '地名放成大大的字母，每個字母裡各畫一處當地風景，上方一條細細的天際線',
    mode: 'generate',
    occasions: ['travel'],
    look: 'illustration',
    tags: ['明信片', '字體', '幾何扁平', '城市', '國家', '景點'],
    // The background is an optional picker in the last step: left empty, the palette picks it.
    variables: [
      // A city, a country or a sight: any place with a name to letter. The key stays `city` (saved recipes use it).
      { key: 'city', label: '地點', value: 'Paris' },
      { key: 'paper', label: '背景色', value: '', kind: 'color', optional: true },
    ],
    source: { platform: 'threads', url: 'https://www.threads.com/@ai_traveler_k/post/DYEjuPAGENv', author: 'ai_traveler_k', adapted: true },
    // Made by the owner with this recipe's prompt (Paris, 副標 自動, no background picked).
    result: { src: letterPostcard, width: 1536, height: 1024 },
    blocks: [
      b('task', ['gen-poster']),
      { kind: 'subject', options: ['real-landmarks'], topic: 'A typographic travel postcard of {{city}}' },
      b('style', ['geometric-flat']),
      b('format', ['orient-landscape', 'r-2-3']),
      b('composition', ['top-strip', 'edge-margin']),
      b('color', ['place-muted'], 'Background color: {{paper}}.'),
      b('typography', ['letter-windows', 'name-english', 'subline-auto', 'exact-type', 'window-detail'], 'The place name: “{{city}}”.'),
      b('mood', ['quiet', 'refined', 'thoughtful', 'premium']),
      b('avoid', ['photoreal', 'gradient', 'texture-noise', 'garbled-text']),
      b('priority', ['type-first']),
    ],
  },
]

export const ALL_RECIPES: Recipe[] = BUILTIN
