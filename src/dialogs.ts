import { paint, roseColor } from './bouquet.ts'
import { languages } from './languages.ts'
import { findLanguages, messages } from './messages.ts'

function setupBook() {
  const book = document.querySelector<HTMLDialogElement>('#book')!
  const pages = document.getElementById('pages')!
  const number = document.querySelector<HTMLInputElement>('#number')!
  const jump = document.querySelector<HTMLFormElement>('#jump')!

  const pageSize = 100
  const numbers = new Intl.NumberFormat('en-US')

  // Write the full book in batches between frames. Its first page and any
  // page selected by number can be read immediately, even during startup.
  function fillPage(page: number) {
    const group = pages.children[page]!
    if (group.childElementCount) return group
    const start = page * pageSize
    for (let i = start; i < start + pageSize; i++) {
      const { code, phrase, name } = messages[i]!
      const entry = document.createElement('div')
      const milestones: Record<number, string> = {
        0: ' · The first ♥',
        622: ' · Jun 23, 2026 ♥',
        2002: ' · Jan 1, 2003 ♥',
        2004: ' · May 18, 2005 ♥',
        2025: ' · May 27, 2026 ♥',
        21999: ' · And still counting ♥',
      }
      const suffix = milestones[i] ?? ''
      entry.className = suffix ? 'entry milestone' : 'entry'
      entry.dataset.label = numbers.format(i + 1) + ' · ' + name + suffix
      entry.lang = code
      entry.dir = 'auto'
      entry.textContent = phrase
      group.append(entry)
    }
    return group
  }

  let nextPage = 0
  function writeBatch() {
    const until = performance.now() + 4
    while (nextPage < pages.childElementCount) {
      fillPage(nextPage++)
      if (performance.now() >= until) {
        requestAnimationFrame(writeBatch)
        break
      }
    }
  }

  function open() {
    if (!pages.childElementCount) {
      for (let i = 0; i < messages.length; i += pageSize) {
        const group = document.createElement('div')
        group.className = 'page'
        pages.append(group)
      }
      writeBatch()
    }
    book.showModal()
  }

  function goTo(n: number) {
    if (!Number.isInteger(n) || n < 1 || n > messages.length) return
    const index = n - 1
    const row = fillPage(Math.floor(index / pageSize)).children[index % pageSize]!
    number.value = String(n)
    pages.querySelector('.chosen')?.classList.remove('chosen')
    row.classList.add('chosen')
    row.scrollIntoView({ block: 'center' })
    pages.focus({ preventScroll: true })
  }

  document.getElementById('count')?.addEventListener('click', open)
  document.getElementById('book-btn')?.addEventListener('click', open)
  document.getElementById('all')!.onclick = open
  document.getElementById('first')!.onclick = () => goTo(1)
  document.getElementById('last')!.onclick = () => goTo(messages.length)
  jump.onsubmit = event => {
    event.preventDefault()
    goTo(number.valueAsNumber)
  }
}

export function setupDialogs(choose: (index: number) => void) {
  const letter = document.querySelector<HTMLDialogElement>('#letter')!
  const finder = document.querySelector<HTMLDialogElement>('#finder')!
  const query = document.querySelector<HTMLInputElement>('#query')!
  const results = document.getElementById('results')!
  const matches = document.getElementById('matches')!

  function search() {
    const list = findLanguages(query.value)
    matches.textContent = list.length === 1 ? '1 language' : `${list.length} languages`
    results.replaceChildren()
    results.scrollTop = 0
    if (!list.length) {
      const empty = document.createElement('p')
      empty.textContent = 'Try another name or spelling.'
      results.append(empty)
    }
    for (const language of list) {
      const index = languages.indexOf(language)
      const button = document.createElement('button')
      const native = document.createElement('bdi')
      native.lang = language.code
      native.textContent = language.native === language.name ? '' : language.native
      button.append(paint(roseColor(index)), language.name, native)
      button.onclick = () => {
        finder.close()
        choose(index)
      }
      results.append(button)
    }
  }

  document.getElementById('note')!.onclick = () => letter.showModal()
  document.getElementById('find')!.onclick = () => {
    query.value = ''
    search()
    finder.showModal()
  }
  query.oninput = search
  query.onkeydown = event => {
    if (event.isComposing) return
    const first = results.querySelector('button')
    if (event.key === 'Enter') {
      event.preventDefault()
      first?.click()
    }
    if (event.key === 'ArrowDown') {
      event.preventDefault()
      first?.focus()
    }
  }

  for (const dialog of document.querySelectorAll('dialog')) {
    dialog.querySelector<HTMLButtonElement>('.close')!.onclick = () => dialog.close()
    dialog.onclick = event => {
      if (event.target === dialog) dialog.close()
    }
  }
  setupBook()
}
