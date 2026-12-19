import { describe, expect, it } from 'vitest'
import { cjkRuns, replaceCJK, replaceKnown } from '../cjk'

const fake = async (s: string) => `<${s}>.`

describe('translating the Chinese in a prompt', () => {
  it('finds each Chinese clause, keeping Latin words inside it', () => {
    expect(cjkRuns('Use real landmarks, 加一隻在屋簷上睡覺的橘貓, warm')).toEqual(['加一隻在屋簷上睡覺的橘貓'])
    expect(cjkRuns('The theme is 京都, Small handwritten text "京都" at the bottom')).toEqual(['京都'])
    expect(cjkRuns('拍一張 Kyoto 街頭的照片, cinematic')).toEqual(['拍一張 Kyoto 街頭的照片'])
    expect(cjkRuns('No Chinese here.')).toEqual([])
  })

  it('replaces only the Chinese, dropping a period the Midjourney commas do not want', async () => {
    expect(await replaceCJK('Use real landmarks, 加一隻橘貓, warm --ar 4:5', fake)).toBe('Use real landmarks, <加一隻橘貓>, warm --ar 4:5')
  })

  it('keeps a sentence closed where the Chinese closed it with 。', async () => {
    expect(await replaceCJK('Mood: warm. 加一隻橘貓。 Done.', fake)).toBe('Mood: warm. <加一隻橘貓>. Done.')
  })

  it('replaces synchronously only when every phrase is already translated', () => {
    const known = new Map([['加一隻橘貓', 'Add an orange cat.']])
    expect(replaceKnown('warm, 加一隻橘貓, --ar 4:5', known)).toBe('warm, Add an orange cat, --ar 4:5')
    expect(replaceKnown('warm, 加一隻橘貓, 京都', known)).toBeNull()
  })
})
