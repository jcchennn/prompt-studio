import { isOccasion, OCCASION_OF, type ShownOccasion } from './core/taxonomy'

/** Each view has its own path under the site's base, so the back button works and links can be shared. */
export type View =
  | { name: 'start' }
  | { name: 'gallery'; occasion: ShownOccasion | 'all' }
  | { name: 'favorites' }
  | { name: 'mine' }
  | { name: 'import' }
  | { name: 'edit' }

function viewOf(key: string): View {
  if (key === 'all') return { name: 'gallery', occasion: 'all' }
  // A link to a retired occasion (/pet, /everyday, /milestone) opens the one it folded into; /general, every recipe.
  if (isOccasion(key)) return { name: 'gallery', occasion: OCCASION_OF[key] === 'any' ? 'all' : (OCCASION_OF[key] as ShownOccasion) }
  if (key === 'favorites' || key === 'mine' || key === 'import' || key === 'edit') return { name: key }
  return { name: 'start' }
}

/** `base` is Vite's BASE_URL: `/` at a domain root, `/prompt-studio/` on GitHub Pages; it always ends in a slash. */
export function pathOf(v: View, base: string): string {
  return base + (v.name === 'start' ? '' : v.name === 'gallery' ? v.occasion : v.name)
}

/**
 * Reads the view from a URL. Links from before path routing (`#/travel`) still open their view.
 * An unknown path opens the home page.
 */
export function parseLocation(pathname: string, hash: string, base: string): View {
  if (hash.startsWith('#/')) return viewOf(hash.slice(2).replace(/\/$/, ''))
  const rest = pathname.startsWith(base) ? pathname.slice(base.length) : pathname === base.replace(/\/$/, '') ? '' : null
  return rest === null ? { name: 'start' } : viewOf(rest.replace(/\/$/, ''))
}
