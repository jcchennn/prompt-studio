import type { CSSProperties } from 'react'
import type { RecipeResult } from '../core/types'

/** A real AI result made with a recipe's prompt, hung like a plate and tagged, so it is never taken for a sketch. */
export function Result({ result, label }: { result: RecipeResult; label: string }) {
  return (
    <span className="result" style={{ '--rw': result.width, '--rh': result.height } as CSSProperties}>
      <img src={result.src} width={result.width} height={result.height} alt={label} loading="lazy" decoding="async" />
      <span className="result-tag">AI 成果</span>
    </span>
  )
}
