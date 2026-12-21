import type { CSSProperties } from 'react'
import { plateParts, type SketchSpec } from '../core/sketch'
import type { RecipeResult } from '../core/types'
import { msg } from '../i18n'
import { Sketch } from './Sketch'

/**
 * A real AI result made with a recipe's prompt, tagged so it is never taken for a sketch.
 * With `spec` it is cropped to the recipe's canvas, and with 原照並排 the original-photo part stays a drawn
 * stand-in, tagged as one, unless the result was made with the photo beside it (`split`) and fills the plate. Without, it fills whatever holds it (an entry tile, which stands for an occasion, not a layout).
 */
export function Result({ result, spec, label }: { result: RecipeResult; spec?: SketchSpec; label: string }) {
  if (!spec)
    return (
      <span className="result fill">
        <img src={result.src} width={result.width} height={result.height} alt={label} loading="lazy" decoding="async" />
        <span className="result-tag">{msg().plate.result}</span>
      </span>
    )
  const tagAt = (p: { x: number; y: number; h: number }): CSSProperties => ({
    left: `calc(${(p.x / spec.w) * 100}% + 6px)`,
    bottom: `calc(${100 - ((p.y + p.h) / spec.h) * 100}% + 6px)`,
  })
  return (
    <span className="result" style={{ '--rw': spec.w, '--rh': spec.h } as CSSProperties}>
      <Sketch spec={spec} art={result.src} whole={result.split} label={label} />
      {(result.split ? [{ kind: 'art' as const, x: 0, y: 0, w: spec.w, h: spec.h }] : plateParts(spec)).map((p) => (
        <span key={p.kind} className={`result-tag${p.kind === 'photo' ? ' drawn' : ''}`} style={tagAt(p)}>
          {p.kind === 'photo' ? msg().plate.photoStandIn : msg().plate.result}
        </span>
      ))}
    </span>
  )
}
