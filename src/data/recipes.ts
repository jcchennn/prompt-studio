import type { Recipe } from '../core/types'
import folkDoodle from './results/folk-doodle.jpg'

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
    occasions: ['people', 'general'],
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
]

export const ALL_RECIPES: Recipe[] = BUILTIN
