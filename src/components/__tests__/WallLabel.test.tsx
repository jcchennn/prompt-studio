import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { assemble, joinSegments } from '../../core/assemble'
import { parsePrompt } from '../../core/parse'
import { RECIPES } from '../../core/__tests__/fixtures'
import type { OutputFormat, Recipe } from '../../core/types'
import { BUILTIN } from '../../data/recipes'
import { WallLabel } from '../WallLabel'

const FORMATS: OutputFormat[] = ['paragraph', 'sections', 'midjourney']
const none = () => {}

function label(recipe: Recipe, format: OutputFormat): string {
  return renderToStaticMarkup(
    <WallLabel
      recipe={recipe}
      assembled={assemble(recipe, format)}
      format={format}
      missing={[]}
      linkedBlock={null}
      changedBlock={null}
      copyState="idle"
      status=""
      promptOpen
      onTogglePrompt={none}
      onFormat={none}
      onHoverBlock={none}
      onNoticed={none}
      onCopy={none}
    />,
  )
}

const decode = (html: string) =>
  html.replace(/<[^>]+>/g, '').replace(/&quot;/g, '"').replace(/&#x27;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&')

/** The prompt body as a reader sees it: a heading is a line of its own (`.hd` is a block). */
const bodyOf = (html: string) => decode((html.match(/<p class="body"[^>]*>([\s\S]*?)<\/p>/)?.[1] ?? '').replace(/<span class="hd">([\s\S]*?)<\/span>/g, '$1\n'))
const avoidLineOf = (html: string) => decode(html.match(/<p class="avoid[^"]*"[^>]*>([\s\S]*?)<\/p>/)?.[1] ?? '')

describe('the prompt label', () => {
  const recipes = [
    ...RECIPES,
    ...BUILTIN,
    parsePrompt('AVOID: blurry\nTASK: Make a poster of a lighthouse.'),
    parsePrompt('A lighthouse at dusk.\n\nAVOID\ngradients\n3D rendering'),
    parsePrompt('A lighthouse at dusk --ar 2:3 --stylize 250\n\nAVOID\n- text'),
  ]

  it('reads exactly as the copied prompt, the avoid line apart', () => {
    for (const r of recipes) {
      for (const f of FORMATS) {
        const assembled = assemble(r, f)
        const avoid = f === 'midjourney' ? undefined : assembled.segments.find((s) => s.kind === 'avoid')
        const rest = assembled.segments.filter((s) => s !== avoid).map((s, i) => (i === 0 ? { ...s, sep: '' } : s))
        expect(bodyOf(label(r, f)), `${r.id} ${f}`).toBe(joinSegments(rest))
        if (!avoid) expect(joinSegments(rest), `${r.id} ${f}`).toBe(assembled.text)
      }
    }
  })

  it('marks a variable’s value only as a whole word', () => {
    const r: Recipe = {
      id: 'w',
      title: '',
      mode: 'generate',
      tags: [],
      source: { platform: 'self' },
      variables: [{ key: 'name', label: '名字', value: 'Art' }],
      blocks: [{ kind: 'task', options: [], text: 'Artwork for {{name}}.' }],
    }
    const html = label(r, 'paragraph')
    expect(html).toContain('Artwork for <span class="var-mark">Art</span>.')
  })

  it('lower-cases only a first letter that merely starts the sentence', () => {
    const avoid = (ids: string[]): Recipe => ({ id: 'a', title: '', mode: 'grade', tags: [], variables: [], source: { platform: 'self' }, blocks: [{ kind: 'avoid', options: ids }] })
    expect(avoidLineOf(label(avoid(['hdr']), 'paragraph'))).toMatch(/^Avoid — HDR halos/)
    expect(avoidLineOf(label(parsePrompt('A fox.\n\nAVOID\nGradients'), 'paragraph'))).toBe('Avoid — gradients')
  })
})
