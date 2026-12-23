import { describe, expect, it } from 'vitest'
import { isOccasion, OCCASION_OF } from '../core/taxonomy'
import { PAGES } from '../pages'
import { parseLocation, pathOf, type View } from '../route'

const VIEWS: View[] = [
  { name: 'start' },
  { name: 'gallery', occasion: 'all' },
  { name: 'gallery', occasion: 'travel' },
  { name: 'gallery', occasion: 'people' },
  { name: 'gallery', occasion: 'object' },
  { name: 'favorites' },
  { name: 'mine' },
  { name: 'import' },
  { name: 'edit' },
]

describe('routes', () => {
  for (const base of ['/', '/prompt-studio/']) {
    it(`every view round-trips through its path under ${base}`, () => {
      for (const v of VIEWS) expect(parseLocation(pathOf(v, base), '', base)).toEqual(v)
    })
  }

  it('paths have no hash', () => {
    expect(pathOf({ name: 'gallery', occasion: 'travel' }, '/prompt-studio/')).toBe('/prompt-studio/travel')
    expect(pathOf({ name: 'start' }, '/prompt-studio/')).toBe('/prompt-studio/')
  })

  it('the base without its slash and a trailing slash both work', () => {
    expect(parseLocation('/prompt-studio', '', '/prompt-studio/')).toEqual({ name: 'start' })
    expect(parseLocation('/prompt-studio/edit/', '', '/prompt-studio/')).toEqual({ name: 'edit' })
  })

  it('old hash links still open their view', () => {
    expect(parseLocation('/prompt-studio/', '#/travel', '/prompt-studio/')).toEqual({ name: 'gallery', occasion: 'travel' })
    expect(parseLocation('/', '#/edit', '/')).toEqual({ name: 'edit' })
    expect(parseLocation('/', '#/', '/')).toEqual({ name: 'start' })
  })

  it('a retired occasion opens the one it folded into, and general opens every recipe', () => {
    expect(parseLocation('/pet', '', '/')).toEqual({ name: 'gallery', occasion: 'people' })
    expect(parseLocation('/general', '', '/')).toEqual({ name: 'gallery', occasion: 'all' })
  })

  it('an unknown path or one outside the base opens the home page', () => {
    expect(parseLocation('/nope', '', '/')).toEqual({ name: 'start' })
    expect(parseLocation('/elsewhere/all', '', '/prompt-studio/')).toEqual({ name: 'start' })
  })
})

describe('an occasion in the path', () => {
  it('is one of the occasion ids, never a property every object has', () => {
    expect(isOccasion('travel')).toBe(true)
    expect(isOccasion('pet')).toBe(true)
    for (const key of ['toString', 'constructor', '__proto__', 'hasOwnProperty']) {
      expect(isOccasion(key)).toBe(false)
      expect(parseLocation(`/${key}`, '', '/')).toEqual({ name: 'start' })
    }
  })
})

describe('the pages the build writes', () => {
  it('give every view and every retired occasion a page, each opening a view', () => {
    for (const v of VIEWS) if (v.name !== 'start') expect(PAGES, pathOf(v, '/')).toContain(pathOf(v, '/').slice(1))
    for (const id of Object.keys(OCCASION_OF)) expect(PAGES).toContain(id)
    for (const page of PAGES) expect(parseLocation(`/${page}`, '', '/').name, page).not.toBe('start')
  })
})
