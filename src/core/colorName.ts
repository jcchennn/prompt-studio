/**
 * Names a picked color in plain English for the prompt, e.g. "a light warm beige". Image models follow a
 * named color more reliably than a hex code alone, so the prompt gives both.
 */
export function colorName(hex: string): string {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
  const max = Math.max(r, g, b)
  const min = Math.min(r, g, b)
  const l = (max + min) / 2
  const d = max - min
  const s = d === 0 ? 0 : d / (1 - Math.abs(2 * l - 1))
  let h = 0
  if (d) h = max === r ? ((g - b) / d + 6) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4
  h *= 60

  // A white with no tint is not off-white: off-white reads as cream, and models paint it so.
  if (l > 0.94 && s < 0.15) return 'a clean neutral white'
  if (l > 0.94 && s < 0.5) return 'an off-white'
  if (l < 0.1) return 'a near-black'
  if (s < 0.12) return l > 0.75 ? 'a light gray' : l > 0.45 ? 'a mid gray' : 'a dark charcoal gray'

  const tone = l > 0.8 ? 'pale' : l > 0.62 ? 'light' : l < 0.3 ? 'deep' : l < 0.45 ? 'dark' : ''
  // A grayish blue reads as gray-blue, not as a muted blue.
  if (s < 0.25 && h >= 195 && h < 250) return article([tone, 'gray-blue'])
  const muted = s < 0.35 ? 'muted' : ''
  // Warm, low-saturation yellows and oranges read as paper colors: beige, cream, tan.
  if (s < 0.5 && h >= 20 && h < 55 && l > 0.6) return article([tone === 'pale' ? 'soft' : tone, h < 40 ? 'warm beige' : 'cream'])
  const hue =
    h < 12 || h >= 345 ? 'red'
      : h < 35 ? (l < 0.45 ? 'brown' : 'orange')
        : h < 55 ? (l < 0.45 ? 'olive brown' : 'mustard yellow')
          : h < 70 ? 'yellow'
            : h < 160 ? 'green'
              : h < 195 ? 'teal'
                : h < 250 ? 'blue'
                  : h < 290 ? 'purple'
                    : 'pink'
  return article([tone, muted, hue])
}

function article(words: string[]) {
  const phrase = words.filter(Boolean).join(' ')
  return `${/^[aeiou]/.test(phrase) ? 'an' : 'a'} ${phrase}`
}

export const isHex = (v: unknown): v is string => typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v)
