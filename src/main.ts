import { animate, spring } from 'motion'
import { createBouquet, paint, roseColor } from './bouquet.ts'
import { setupDialogs } from './dialogs.ts'
import { languages } from './languages.ts'
import { enableMusic } from './music.ts'
import { allThemes, dailyThemes, getInitialTheme, specialThemes, type DailyFlowerTheme } from './themes.ts'

const cover = document.getElementById('cover')!
const reader = document.getElementById('reader')!
const note = document.getElementById('note')!
const home = document.getElementById('home')!
const phrase = document.getElementById('phrase')!
const reading = document.getElementById('reading')!
const native = document.getElementById('native')!
const motion = matchMedia('(prefers-reduced-motion: reduce)')
let activeTheme: DailyFlowerTheme = getInitialTheme()
let inks: readonly string[] = activeTheme.readerInks

function applyThemeCss(theme: DailyFlowerTheme) {
  const root = document.documentElement.style
  root.setProperty('--paper', theme.css.paper)
  root.setProperty('--bg-top', theme.css.bgTop)
  root.setProperty('--bg-mid', theme.css.bgMid)
  root.setProperty('--bg-bot', theme.css.bgBot)
  root.setProperty('--red', theme.css.accent)
  root.setProperty('--cyan', theme.css.accentSoft)
  root.setProperty('--petal', theme.css.accent)
  root.setProperty('--title-grad', theme.css.titleGrad)
  root.setProperty('--aurora-a', theme.css.auroraA)
  root.setProperty('--aurora-b', theme.css.auroraB)
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme.css.paper)
  inks = theme.readerInks
}
applyThemeCss(activeTheme)

const bouquet = createBouquet(choose, (zoomed) => {
  if (zoomed) {
    note.hidden = true
    home.hidden = false
  } else if (progress < .5) {
    note.hidden = false
    home.hidden = true
  }
}, activeTheme)
const journey = document.getElementById('journey')!

// Keep each language at a stable, brisk scroll interval across phone rotations.
const step = 260
const distance = step * languages.length

function sizeJourney() {
  journey.style.height = distance + innerHeight + 'px'
}
sizeJourney()

let current = -1
let progress = 0
let frame = 0
let previousY = scrollY

function showLanguage(index: number) {
  const language = languages[index]!
  document.getElementById('language')!.textContent = language.name
  native.lang = phrase.lang = language.code
  native.textContent = language.native === language.name ? '' : language.native
  phrase.textContent = language.phrase
  const nonLatin = !/\p{Script=Latin}/u.test(language.phrase)
  phrase.classList.toggle('multiscript', nonLatin)
  const size = (nonLatin ? 10 : 14) / Array.from(language.phrase).length
  phrase.style.setProperty('--length', String(Math.min(1, Math.max(.48, size))))
  reading.textContent = language.reading ?? ''
  reading.hidden = !language.reading
  reader.style.setProperty('--accent', inks[roseColor(index)]!)
  paint(roseColor(index), document.getElementById('rose')!)
  document.getElementById('position')!.textContent = `${index + 1} / ${languages.length}`
  if (current !== -1 && !motion.matches && progress > .95) {
    const text = document.getElementById('translation')!
    const dir = index > current ? 14 : -14
    animate(
      text,
      { opacity: [0.25, 1], transform: [`translateY(${dir}px) scale(0.97)`, 'translateY(0px) scale(1)'] },
      { type: spring, stiffness: 320, damping: 28 },
    )
  }
  current = index
}

// Direct 1:1 scroll sync — zero artificial lag, zero scroll-hijacking.
function draw() {
  frame = 0
  const rawPosition = Math.max(0, Math.min(languages.length, scrollY / step))
  progress = Math.min(rawPosition, 1)

  const index = Math.max(0, Math.round(rawPosition) - 1)
  if (index !== current) showLanguage(index)
  const open = progress >= .5
  if (open !== cover.inert) {
    const leavingCover = cover.contains(document.activeElement)
    cover.inert = open
    reader.inert = !open
    note.hidden = open || bouquet.isZoomed()
    home.hidden = !open && !bouquet.isZoomed()
    if (open && leavingCover) phrase.focus({ preventScroll: true })
  }
  const amount = motion.matches ? Number(open) : Math.min(1, Math.max(0, (progress - .42) / .45))
  reader.style.opacity = String(amount)
  const offset = motion.matches ? 0 : Math.max(0, rawPosition - 1) - index
  bouquet.render(progress, index, offset, motion.matches)
}

function requestDraw() {
  if (!frame) frame = requestAnimationFrame(draw)
}

function goTo(page: number) {
  if (bouquet.isZoomed()) bouquet.resetZoom()
  const top = step * page
  const animateScroll = !motion.matches && Math.abs(scrollY - top) <= step * 1.05 && (page === 0 || scrollY < step - 1)
  scrollTo({ top, behavior: animateScroll ? 'smooth' : 'instant' })
  requestDraw()
}

function choose(index: number) {
  goTo((index + languages.length) % languages.length + 1)
}

addEventListener('scroll', () => {
  requestDraw()
  previousY = scrollY
}, { passive: true })
addEventListener('resize', () => {
  // WebKit can clamp the scroll position to the old document's bottom
  // before the taller viewport has been laid out.
  const clamped = previousY > scrollY && scrollY + innerHeight === journey.offsetHeight
  sizeJourney()
  if (clamped) scrollTo(0, previousY)
})
// WebKit can run the module before the stylesheet arrives.
new ResizeObserver(() => {
  bouquet.resize()
  requestDraw()
}).observe(journey)
addEventListener('keydown', (event) => {
  if (event.metaKey || event.ctrlKey || event.altKey || document.querySelector('dialog[open]')) return
  if (event.key === 'ArrowRight' || event.key === 'ArrowDown') {
    event.preventDefault()
    choose(reader.inert ? 0 : current + 1)
  }
  if (event.key === 'ArrowLeft' && !reader.inert) choose(current - 1)
  if (event.key === 'ArrowUp' && !reader.inert) {
    event.preventDefault()
    goTo(current)
  }
  if (event.key === 'Escape') {
    if (bouquet.isZoomed()) bouquet.resetZoom()
    else goTo(0)
  }
  if (event.key === '+' || event.key === '=') {
    event.preventDefault()
    bouquet.zoomBy(1.5)
  }
  if ((event.key === '-' || event.key === '_') && (bouquet.isZoomed() || progress > .5)) {
    event.preventDefault()
    bouquet.zoomBy(1 / 1.5)
  }
})
motion.addEventListener('change', requestDraw)
document.getElementById('bloom')!.onclick = () => choose(0)
document.getElementById('previous')!.onclick = () => choose(current - 1)
document.getElementById('next')!.onclick = () => choose(current + 1)
document.getElementById('shuffle')!.onclick = () => {
  let next = Math.floor(Math.random() * (languages.length - 1))
  if (next >= current) next++
  choose(next)
}
const hint = document.getElementById('hint')
if (hint) {
  const dismissHint = () => {
    hint.classList.add('dismissed')
    removeEventListener('scroll', dismissHint)
    removeEventListener('pointerdown', dismissHint)
    removeEventListener('keydown', dismissHint)
  }
  addEventListener('scroll', dismissHint, { passive: true })
  addEventListener('pointerdown', dismissHint, { passive: true })
  addEventListener('keydown', dismissHint, { passive: true })
}
home.onclick = () => {
  if (bouquet.isZoomed()) bouquet.resetZoom()
  else goTo(0)
}
document.getElementById('zoom-in')!.onclick = () => bouquet.zoomBy(1.55)
document.getElementById('zoom-out')!.onclick = () => bouquet.zoomBy(1 / 1.55)
document.getElementById('zoom-petals')!.onclick = () => {
  if (bouquet.isZoomed()) bouquet.zoomBy(1.55)
  else bouquet.zoomToRose(Math.max(0, current) % 12, 5.8)
}
document.getElementById('zoom-reset')!.onclick = () => bouquet.resetZoom()
document.getElementById('inspect-rose')!.onclick = () => {
  const roseIdx = Math.max(0, current) % 12
  bouquet.zoomToRose(roseIdx, 9.5)
}
setupDialogs(choose)
enableMusic()

// Build the whisper-quiet 7-day + special-dates flower switcher
const dayDots = document.getElementById('day-dots')!
const dayFlower = document.getElementById('day-flower')!
const themeButtons = new Map<string, HTMLButtonElement>()

function addThemeButton(theme: DailyFlowerTheme, isSpecial = false) {
  const btn = document.createElement('button')
  btn.className = isSpecial ? 'day-btn special-btn' : 'day-btn'
  btn.textContent = theme.shortDay
  btn.title = theme.occasion
    ? `${theme.dayName} · ${theme.occasion} · ${theme.flowerName}`
    : `${theme.dayName} · ${theme.flowerName}`
  btn.ariaLabel = isSpecial ? `${theme.shortDay} ${btn.title}` : btn.title
  btn.onclick = () => selectTheme(theme)
  dayDots.append(btn)
  themeButtons.set(theme.id, btn)
}

dailyThemes.forEach(t => addThemeButton(t, false))
const divider = document.createElement('span')
divider.className = 'day-sep'
divider.setAttribute('aria-hidden', 'true')
dayDots.append(divider)
specialThemes.forEach(t => addThemeButton(t, true))

function formatThemeLabel(theme: DailyFlowerTheme) {
  return theme.occasion
    ? `${theme.dayName} · ${theme.occasion} · ${theme.flowerName}`
    : `${theme.dayName} · ${theme.flowerName}`
}

function selectTheme(theme: DailyFlowerTheme) {
  activeTheme = theme
  applyThemeCss(theme)
  bouquet.setTheme(theme)
  dayFlower.textContent = formatThemeLabel(theme)
  allThemes.forEach(t => {
    const btn = themeButtons.get(t.id)
    if (btn) btn.ariaPressed = String(t.id === theme.id)
  })
  if (current >= 0) {
    reader.style.setProperty('--accent', inks[roseColor(current)]!)
    paint(roseColor(current), document.getElementById('rose')!)
  }
}

dayFlower.textContent = formatThemeLabel(activeTheme)
allThemes.forEach(t => {
  const btn = themeButtons.get(t.id)
  if (btn) btn.ariaPressed = String(t.id === activeTheme.id)
})

requestDraw()

// Subtle Framer Motion spring entrance on initial load
if (!motion.matches && scrollY < 10) {
  animate(
    '.dedication',
    { opacity: [0, 1], transform: ['translateY(18px)', 'translateY(0px)'] },
    { type: spring, stiffness: 160, damping: 24 },
  )
}
