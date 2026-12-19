import { ExternalLink } from 'lucide-react'
import { creditWho, creditWord } from '../core/credit'
import type { RecipeSource } from '../core/types'

/** The recipe's source under its name, linked when the post is known. */
export function Credit({ source: src }: { source: RecipeSource }) {
  return (
    <p className="credit-line">
      {creditWord(src)}{' '}
      {src.url ? (
        <a href={src.url} target="_blank" rel="noreferrer">
          {creditWho(src)}
          <ExternalLink size={12} aria-hidden />
        </a>
      ) : (
        creditWho(src)
      )}
    </p>
  )
}
