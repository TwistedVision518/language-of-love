import assert from 'node:assert/strict'
import test from 'node:test'
import { buildBouquetCells, getLanguage, roseSpecs } from '../src/ascii-bouquet.ts'
import { languages } from '../src/languages.ts'
import { findLanguages, messages } from '../src/messages.ts'
import { allThemes } from '../src/themes.ts'

test('117 unique, displayable translations, with the requested languages first', () => {
  assert.equal(languages.length, 117)
  for (const key of ['name', 'native', 'code', 'phrase']) {
    assert.equal(new Set(languages.map(l => l[key])).size, 117, key)
    assert.ok(languages.every(l => l[key].trim() && l[key] === l[key].trim()))
  }
  assert.equal(Intl.getCanonicalLocales(languages.map(l => l.code)).length, 117)
  assert.deepEqual(languages.slice(0, 6).map(l => l.code), ['en', 'hi', 'kn', 'ml', 'ta', 'te'])
  assert.equal(languages[0].phrase, 'I love you')
  const scripts = [/\p{Script=Devanagari}/u, /\p{Script=Kannada}/u, /\p{Script=Malayalam}/u,
    /\p{Script=Tamil}/u, /\p{Script=Telugu}/u]
  scripts.forEach((script, i) => assert.match(languages[i + 1].phrase, script))
})

test('22,000 messages, 60% in the six main languages, with every language included', () => {
  assert.equal(messages.length, 22_000)
  const counts = new Map()
  for (const language of messages) {
    assert.ok(languages.includes(language))
    counts.set(language, (counts.get(language) ?? 0) + 1)
  }
  assert.equal(counts.size, 117)
  for (const language of languages.slice(0, 6)) assert.equal(counts.get(language), 2_200)
  for (const language of languages.slice(6)) assert.ok([79, 80].includes(counts.get(language)))
})

test('search accepts English, native writing, phrases, accents and common aliases', () => {
  for (const language of languages) {
    for (const key of ['name', 'native', 'phrase', 'code']) {
      assert.equal(findLanguages(language[key])[0], language, language[key])
    }
  }
  for (const [query, code] of [
    ['  TELGu  ', 'te'], ['telu', 'te'], ['ಕನ್ನಡ', 'kn'], ['സ്നേഹിക്കുന്നു', 'ml'],
    ['maori', 'mi'], ['मैं तुमसे', 'hi'], ['தமிழ்', 'ta'], ['ninnu', 'te'],
    ['je t\'aime', 'fr'], ['farsi', 'fa'], ['أحبك', 'ar'], ['hindī', 'hi'],
  ]) assert.equal(findLanguages(query)[0]?.code, code, query)
  assert.deepEqual(findLanguages('   '), languages)
  assert.deepEqual(findLanguages('<script>'), [])
})

test('ASCII bouquet weaves all 117 languages across 12 multicolored roses with valid 22,000 indices', () => {
  const { cells, roseCells, drifting } = buildBouquetCells()
  assert.equal(roseSpecs.length, 12)
  assert.equal(roseCells.length, 12)
  assert.ok(cells.length > 1500, `expected lush bouquet cells, got ${cells.length}`)
  assert.ok(drifting.length >= 6)

  const seenLanguages = new Set()
  for (const cell of cells) {
    assert.ok(cell.glyph.trim().length > 0, 'each cell has an intact multilingual glyph')
    assert.ok(cell.messageIndex >= 0 && cell.messageIndex < messages.length)
    assert.equal(getLanguage(cell), messages[cell.messageIndex])
    seenLanguages.add(getLanguage(cell).code)
  }
  assert.equal(seenLanguages.size, 117, 'all 117 languages appear inside the ASCII bouquet')
  for (let i = 0; i < 12; i++) {
    assert.ok(roseCells[i].length > 80, `rose ${i} should have dense petal cells`)
  }
})

test('all 11 daily and special-date flower themes weave all 117 languages with valid 22,000 indices', () => {
  assert.equal(allThemes.length, 11)
  for (const theme of allThemes) {
    const { cells, roseCells } = buildBouquetCells(theme)
    assert.ok(cells.length > 1000, `${theme.flowerName} should have dense cells, got ${cells.length}`)
    const langs = new Set(cells.map(c => getLanguage(c).code))
    assert.equal(langs.size, 117, `${theme.flowerName} must include all 117 languages`)
    assert.equal(roseCells.length, 12)
  }
})
