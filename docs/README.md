# Language of Love

[Open the bouquet](https://language-of-love.netlify.app/)

[![Language of Love, a crimson ASCII rose bouquet woven from 117 languages](../src/public/letter.jpg)](https://language-of-love.netlify.app/)

Scroll into the bouquet or choose a rose to glide straight into its petals. Zoom into any crimson ASCII rose (pinch, double-click, or use the **Petals** control) to watch each character unfold into “I love you” across 117 languages, and hover or tap any petal phrase to inspect its language and entry number. Search by language, native script, or phrase. Use the arrow keys to move between languages and Escape to reset zoom or return to the bouquet. The envelope opens a short note, and the music button opens the embedded player for Sade’s *By Your Side*.

Select **All 22,000 messages** to open the numbered collection and jump to any entry.

## The collection

English, Hindi, Kannada, Malayalam, Tamil and Telugu have 2,200 entries each. The remaining 8,800 cycle through 111 other languages, 79 or 80 times each. See [the translations](../src/languages.ts) and [the sequence](../src/messages.ts).

The wording is romantic, with a male speaker addressing a woman where that distinction applies. Regional and personal preferences vary. References for checking phrases include [Omniglot](https://www.omniglot.com/language/phrases/iloveyou.htm) and [Wiktionary](https://en.wiktionary.org/wiki/I_love_you#Translations).

## Local development

Use Node.js 22.18 or later. Run these commands from the repository directory.

```sh
cd src
npm ci
npm test
npm run dev
```

Run `npm run build` in `src` to type-check and create the static site in `src/dist`. Use `npm run preview` to serve the build. Only the contents of `src/dist` are deployed.
