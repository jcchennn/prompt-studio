import { useCallback, useEffect, useState } from 'react'
import { parseLocation, pathOf, type View } from '../route'

const BASE = import.meta.env.BASE_URL
const here = () => parseLocation(location.pathname, location.hash, BASE)

/** The view, kept in the path under the base so the back button works and links can be shared. */
export function useRoute() {
  const [view, setView] = useState<View>(here)
  useEffect(() => {
    const onPop = () => {
      const v = here()
      // An old hash link, a retired occasion or an unknown path is rewritten to the view's own path, without a new history entry.
      if (location.pathname !== pathOf(v, BASE) || location.hash) history.replaceState(null, '', pathOf(v, BASE))
      setView(v)
    }
    onPop()
    window.addEventListener('popstate', onPop)
    return () => window.removeEventListener('popstate', onPop)
  }, [])
  /** `replace` swaps the current entry (a filter click) instead of adding a page to go back through. */
  const go = useCallback((v: View, replace = false) => {
    const path = pathOf(v, BASE)
    if (location.pathname !== path) {
      if (replace) history.replaceState(null, '', path)
      else history.pushState(null, '', path)
    }
    setView(v)
    if (!replace) window.scrollTo(0, 0)
  }, [])
  return [view, go] as const
}
