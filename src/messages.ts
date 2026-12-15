import { featuredCount, languages, type Language } from './languages.ts'

// Each five notes alternate between three featured and two other languages.
// Cycle the two lists independently so their counts differ by at most one.
const featured = languages.slice(0, featuredCount)
const others = languages.slice(featuredCount)

function arrangeMessages(): Language[] {
  let main = 0
  let other = 0
  return Array.from({ length: 22_000 }, (_, i) => (i % 5) % 2 === 0
    ? featured[main++ % featured.length]!
    : others[other++ % others.length]!)
}

export const messages: readonly Language[] = arrangeMessages()

const aliases: Record<string, string> = {
  te: 'telgu', hi: 'हिंदी', zh: 'mandarin', fa: 'farsi', or: 'oriya',
  tl: 'filipino', my: 'myanmar', bn: 'bangla', pa: 'panjabi',
}

// Fold Latin accents and optional Arabic vowels. Keep Indic vowel signs.
function normalize(value: string): string {
  return value.toLowerCase().normalize('NFD')
    .replace(/[\u0300-\u036f\u064b-\u065f]/g, '')
    .replace(/[’ʻ]/g, "'").trim()
}

const searchKeys = languages.map(({ name, native, phrase, code, reading }) =>
  [name, native, phrase, reading ?? '', aliases[code] ?? ''].map(normalize))

export function findLanguages(query: string): readonly Language[] {
  const needle = normalize(query)
  if (!needle) return languages
  const exact: Language[] = []
  const partial: Language[] = []
  languages.forEach((language, i) => {
    const fields = searchKeys[i]!
    if (language.code === needle || fields.includes(needle)) exact.push(language)
    else if (fields.some(text => text.includes(needle))) partial.push(language)
  })
  return exact.concat(partial)
}
