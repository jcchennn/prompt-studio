import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

type State = 'unavailable' | 'downloadable' | 'downloading' | 'available'

/** A fresh copy of the module (it keeps its translator between calls) over a stubbed browser API. */
async function withTranslator(availability: (source: string) => State, translate: (n: number, s: string) => Promise<string>) {
  let created = 0
  const create = vi.fn(async () => {
    const n = ++created
    return { translate: (s: string) => translate(n, s) }
  })
  vi.stubGlobal('Translator', { availability: async ({ sourceLanguage }: { sourceLanguage: string }) => availability(sourceLanguage), create })
  return { t: await import('../translate'), create }
}

describe('the on-device translator', () => {
  beforeEach(() => vi.resetModules())
  afterEach(() => vi.unstubAllGlobals())

  it('says it cannot translate once the browser has no Chinese to English', async () => {
    const { t, create } = await withTranslator(() => 'unavailable', async (_, s) => s)
    const changes = vi.fn()
    t.onTranslateSupport(changes)
    expect(t.canTranslate()).toBe(true)
    await t.warmUp('加一隻橘貓')
    expect(t.canTranslate()).toBe(false)
    expect(changes).toHaveBeenCalledTimes(1)
    expect(create).not.toHaveBeenCalled()
  })

  it('downloads nothing without a click: ahead of time it takes only a model already on the device', async () => {
    const { t, create } = await withTranslator((source) => (source === 'zh' ? 'available' : 'downloadable'), async (_, s) => `<${s}>`)
    await t.warmUp('加一隻橘貓')
    expect(create).toHaveBeenCalledTimes(1)
    expect(create).toHaveBeenCalledWith({ sourceLanguage: 'zh', targetLanguage: 'en' })
    expect(t.translatedNow('warm, 加一隻橘貓')).toBe('warm, <加一隻橘貓>')
  })

  it('waits for a click before a model that must download', async () => {
    const { t, create } = await withTranslator(() => 'downloadable', async (_, s) => s)
    await t.warmUp('加一隻橘貓')
    expect(create).not.toHaveBeenCalled()
    t.prepareTranslator('加一隻橘貓')
    await vi.waitFor(() => expect(create).toHaveBeenCalledWith({ sourceLanguage: 'zh-Hant', targetLanguage: 'en' }))
  })

  it('starts a new translator after one fails, instead of waiting on it forever', async () => {
    const { t, create } = await withTranslator(
      () => 'available',
      async (n, s) => {
        if (n === 1) throw new Error('evicted')
        return `<${s}>`
      },
    )
    await t.warmUp('加一隻橘貓')
    expect(t.translatorReady()).toBe(false)
    await t.warmUp('加一隻橘貓')
    expect(create).toHaveBeenCalledTimes(2)
    expect(t.translatorReady()).toBe(true)
    expect(t.translatedNow('warm, 加一隻橘貓')).toBe('warm, <加一隻橘貓>')
  })
})
