import {
  buildBouquetCells,
  getLanguage,
  roseSpecs,
  type DriftingPetal,
  type PetalCell,
} from './ascii-bouquet.ts'
import { languages } from './languages.ts'
import { dailyThemes, type DailyFlowerTheme } from './themes.ts'

let activeTheme: DailyFlowerTheme = dailyThemes[0]!

export function roseColor(index: number) {
  return roseSpecs[index]?.color ?? index % 6
}

export function paint(index: number, element = document.createElement('span')) {
  const palette = activeTheme.palettes[index % activeTheme.palettes.length]!
  element.className = 'paint ascii-mark'
  element.style.setProperty('--rose-deep', palette[0])
  element.style.setProperty('--rose-mid', palette[1])
  element.style.setProperty('--rose-light', palette[2])
  element.style.setProperty('--rose-glow', palette[3])
  element.textContent = '✿'
  return element
}

const clamp = (v: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v))
function ease(v: number) {
  const t = clamp(v)
  return t * t * (3 - 2 * t)
}

interface FallingPetal {
  x: number
  y: number
  z: number
  size: number
  rot: number
  spin: number
  swayAmp: number
  swayFreq: number
  color: string
  phase: number
}

interface Ember {
  x: number
  y: number
  z: number
  r: number
  color: string
  phase: number
}

interface WakeMote {
  x: number
  y: number
  vx: number
  vy: number
  life: number
  r: number
}

interface BurstPetal {
  x: number
  y: number
  vx: number
  vy: number
  rot: number
  spin: number
  size: number
  life: number
  color: string
}

interface BurstWord {
  x: number
  y: number
  vy: number
  text: string
  life: number
}

interface ShootingLight {
  x: number
  y: number
  vx: number
  vy: number
  len: number
  life: number
  nextAt: number
}

export interface BouquetController {
  render: (progress: number, index: number, offset: number, reduce: boolean) => void
  resize: () => void
  setTheme: (theme: DailyFlowerTheme) => void
  zoomToRose: (roseIndex: number, zoom?: number) => void
  zoomBy: (factor: number) => void
  resetZoom: () => void
  isZoomed: () => boolean
}

export function createBouquet(
  select: (index: number) => void,
  onZoomChange?: (zoomed: boolean, zoom: number) => void,
  initialTheme: DailyFlowerTheme = dailyThemes[0]!,
): BouquetController {
  activeTheme = initialTheme
  const stage = document.querySelector<HTMLElement>('.stage')!
  const aurora = document.querySelector<HTMLElement>('.aurora')!
  const canvas = document.querySelector<HTMLCanvasElement>('#bouquet-canvas')!
  const ctx = canvas.getContext('2d', { alpha: true })!
  const bouquet = document.querySelector<HTMLElement>('#bouquet')!
  const dedication = document.querySelector<HTMLElement>('.dedication')!
  const invitation = document.querySelector<HTMLElement>('#bloom')!
  const zoomBar = document.querySelector<HTMLElement>('#zoom-controls')!
  const zoomValue = document.querySelector<HTMLElement>('#zoom-level')!
  const zoomReset = document.querySelector<HTMLButtonElement>('#zoom-reset')!
  const petalCard = document.querySelector<HTMLElement>('#petal-card')!
  const petalPhrase = document.querySelector<HTMLElement>('#petal-phrase')!
  const petalMeta = document.querySelector<HTMLElement>('#petal-meta')!
  const petalOpen = document.querySelector<HTMLButtonElement>('#petal-open')!

  let currentTheme = initialTheme
  let cells: PetalCell[] = []
  let roseCells: PetalCell[][] = []
  let drifting: DriftingPetal[] = []
  let foliageCells: PetalCell[] = []
  let wordCells: PetalCell[] = []
  const numbers = new Intl.NumberFormat('en-US')

  // Pre-bake soft cursor aura sprite ONCE per theme (1 GPU drawImage per frame, 0 gradient cost!)
  const AURA_TEX = 256
  const auraSprite = document.createElement('canvas')
  auraSprite.width = AURA_TEX
  auraSprite.height = AURA_TEX
  function bakeAura() {
    const actx = auraSprite.getContext('2d')!
    actx.clearRect(0, 0, AURA_TEX, AURA_TEX)
    const half = AURA_TEX * 0.5
    const grad = actx.createRadialGradient(half, half, 0, half, half, half)
    grad.addColorStop(0, currentTheme.css.auraRgba0)
    grad.addColorStop(0.42, currentTheme.css.auraRgba1)
    grad.addColorStop(1, 'rgba(0, 0, 0, 0)')
    actx.fillStyle = grad
    actx.fillRect(0, 0, AURA_TEX, AURA_TEX)
  }

  // Lightweight cursor wake motes + click/tap petal burst pools (zero GC churn)
  const wakeMotes: WakeMote[] = Array.from({ length: 16 }, () => ({
    x: 0, y: 0, vx: 0, vy: 0, life: 0, r: 1.5,
  }))
  let wakeCursor = 0
  let lastWakeX = -9999
  let lastWakeY = -9999

  const burstPetals: BurstPetal[] = Array.from({ length: 24 }, () => ({
    x: 0, y: 0, vx: 0, vy: 0, rot: 0, spin: 0, size: 6, life: 0, color: '#e62952',
  }))
  let burstPetalCursor = 0
  const burstWords: BurstWord[] = Array.from({ length: 6 }, () => ({
    x: 0, y: 0, vy: 0, text: '', life: 0,
  }))
  let burstWordCursor = 0

  // Dreamy shooting light that glides across the sky every few seconds
  const comet: ShootingLight = { x: 0, y: 0, vx: 0, vy: 0, len: 0, life: 0, nextAt: 2.2 }
  // Opening bloom-in animation start timestamp
  let openStart = performance.now()

  function spawnBurst(x: number, y: number) {
    if (stateReduce) return
    const tones = currentTheme.petalTones
    for (let i = 0; i < 4; i++) {
      const bp = burstPetals[burstPetalCursor++ % burstPetals.length]!
      const angle = (Math.PI * 2 * i) / 4 + Math.random() * 0.9
      const speed = 0.7 + Math.random() * 1.4
      bp.x = x
      bp.y = y
      bp.vx = Math.cos(angle) * speed
      bp.vy = Math.sin(angle) * speed - 0.8
      bp.rot = Math.random() * Math.PI * 2
      bp.spin = (Math.random() - 0.5) * 2.4
      bp.size = 4.5 + Math.random() * 3.5
      bp.life = 1
      bp.color = tones[burstPetalCursor % tones.length]!
    }
    const bw = burstWords[burstWordCursor++ % burstWords.length]!
    const lang = languages[Math.floor(Math.random() * languages.length)]!
    bw.x = x
    bw.y = y - 10
    bw.vy = -0.55
    bw.text = lang.phrase
    bw.life = 1
    ensureLoop()
  }

  // Offscreen GPU-cached bitmaps for the 12 ASCII blooms + foliage
  const FOLIAGE_TEX = 840
  const ROSE_TEX = 360
  const foliageSprite = document.createElement('canvas')
  foliageSprite.width = FOLIAGE_TEX
  foliageSprite.height = FOLIAGE_TEX
  const roseSprites = roseSpecs.map(() => {
    const c = document.createElement('canvas')
    c.width = ROSE_TEX
    c.height = ROSE_TEX
    return c
  })

  function bakeSprites() {
    bakeAura()
    const fctx = foliageSprite.getContext('2d')!
    fctx.clearRect(0, 0, FOLIAGE_TEX, FOLIAGE_TEX)
    fctx.textAlign = 'center'
    fctx.textBaseline = 'middle'
    const fScale = FOLIAGE_TEX * 0.48
    const fHalf = FOLIAGE_TEX * 0.5
    const fLatin = `500 ${(fScale * 0.044).toFixed(1)}px "JetBrains Mono Variable", "Noto", monospace`
    const fNative = `400 ${(fScale * 0.041).toFixed(1)}px "Noto", "JetBrains Mono Variable", sans-serif`
    for (const cell of foliageCells) {
      fctx.font = cell.isNonLatin ? fNative : fLatin
      fctx.globalAlpha = clamp(0.48 + cell.shade * 0.52, 0.3, 1)
      fctx.fillStyle = cell.color
      fctx.fillText(cell.glyph, fHalf + cell.x * fScale, fHalf + cell.y * fScale)
    }

    roseSpecs.forEach((spec, idx) => {
      const sprite = roseSprites[idx]!
      const rctx = sprite.getContext('2d')!
      rctx.clearRect(0, 0, ROSE_TEX, ROSE_TEX)
      const half = ROSE_TEX * 0.5
      const rScale = (ROSE_TEX * 0.42) / spec.radius

      const pal = currentTheme.palettes[spec.color % currentTheme.palettes.length]!
      const grad = rctx.createRadialGradient(half, half, ROSE_TEX * 0.04, half, half, ROSE_TEX * 0.46)
      grad.addColorStop(0, pal[1] + '3d')
      grad.addColorStop(0.55, pal[0] + '1e')
      grad.addColorStop(1, pal[0] + '00')
      rctx.fillStyle = grad
      rctx.beginPath()
      rctx.arc(half, half, ROSE_TEX * 0.46, 0, Math.PI * 2)
      rctx.fill()

      rctx.textAlign = 'center'
      rctx.textBaseline = 'middle'
      const glyphPx = Math.max(8.5, spec.radius * rScale * (currentTheme.shape === 'spider-lily' ? 0.16 : 0.175))
      const latinFont = `500 ${glyphPx.toFixed(1)}px "JetBrains Mono Variable", "Noto", monospace`
      const nativeFont = `400 ${(glyphPx * 0.94).toFixed(1)}px "Noto", "JetBrains Mono Variable", sans-serif`
      for (const cell of roseCells[idx]!) {
        rctx.font = cell.isNonLatin ? nativeFont : latinFont
        rctx.globalAlpha = clamp(0.44 + cell.shade * 0.56, 0.28, 1)
        rctx.fillStyle = cell.color
        rctx.fillText(cell.glyph, half + cell.rx * rScale, half + cell.ry * rScale)
      }
    })
  }

  function loadThemeData(theme: DailyFlowerTheme) {
    currentTheme = theme
    activeTheme = theme
    const built = buildBouquetCells(theme)
    cells = built.cells
    roseCells = built.roseCells
    drifting = built.drifting
    foliageCells = cells.filter(c => c.roseIndex < 0)
    wordCells = cells
      .filter(c => c.lodTier <= 2)
      .sort((a, b) => Number(a.isNonLatin) - Number(b.isNonLatin))
    fallingPetals.forEach((pt, i) => {
      pt.color = theme.petalTones[i % theme.petalTones.length]!
    })
    embers.forEach((em, i) => {
      em.color = theme.emberTones[i % theme.emberTones.length]!
    })
    bakeSprites()
  }

  // Drifting crimson rose petals + rising luminous embers
  const petalTones = ['#d61f4a', '#a81135', '#ff5c82', '#7a0d27', '#f03e65']
  const fallingPetals: FallingPetal[] = Array.from({ length: 18 }, (_, i) => {
    const s1 = Math.sin(i * 12.9898) * 43758.5453
    const s2 = Math.sin(i * 78.233 + 1.7) * 43758.5453
    const s3 = Math.sin(i * 39.425 + 4.2) * 43758.5453
    const s4 = Math.sin(i * 91.13 + 0.5) * 43758.5453
    const z = 0.45 + (s3 - Math.floor(s3)) * 0.95
    return {
      x: s1 - Math.floor(s1),
      y: s2 - Math.floor(s2),
      z,
      size: (5.5 + (s4 - Math.floor(s4)) * 6.0) * z,
      rot: (i * 1.1) % (Math.PI * 2),
      spin: (i % 2 === 0 ? 1 : -1) * (0.35 + (i % 4) * 0.14),
      swayAmp: 16 + (i % 5) * 8,
      swayFreq: 0.45 + (i % 4) * 0.16,
      color: petalTones[i % petalTones.length]!,
      phase: i * 1.37,
    }
  })

  const emberTones = currentTheme.emberTones
  const embers: Ember[] = Array.from({ length: 24 }, (_, i) => {
    const s1 = Math.sin(i * 45.164 + 2.1) * 43758.5453
    const s2 = Math.sin(i * 19.317 + 0.8) * 43758.5453
    const s3 = Math.sin(i * 63.726 + 3.4) * 43758.5453
    return {
      x: s1 - Math.floor(s1),
      y: s2 - Math.floor(s2),
      z: 0.4 + (s3 - Math.floor(s3)) * 1.0,
      r: 0.9 + (i % 3) * 0.55,
      color: emberTones[i % emberTones.length]!,
      phase: i * 0.91,
    }
  })

  loadThemeData(initialTheme)
  document.fonts?.ready.then(() => {
    bakeSprites()
    ensureLoop()
  })

  // Accessible rose hotspots aligned with the 12 crimson ASCII roses.
  // Hovering previews that rose's actual "I love you" phrase + language name.
  let hoveredRose = -1
  roseSpecs.forEach((spec, i) => {
    const language = languages[i]!
    const button = document.createElement('button')
    button.ariaLabel = `Open ${language.name} rose`
    button.style.left = (spec.x * 0.5 + 0.5) * 100 + '%'
    button.style.top = (spec.y * 0.5 + 0.5) * 100 + '%'
    button.style.setProperty('--size', spec.radius * 92 + '%')
    const label = document.createElement('span')
    const phraseEl = document.createElement('em')
    phraseEl.lang = language.code
    phraseEl.textContent = language.phrase
    const nameEl = document.createElement('small')
    nameEl.textContent = language.name
    label.append(phraseEl, nameEl)
    button.append(label)
    button.onpointerenter = () => { hoveredRose = i }
    button.onpointerleave = () => { if (hoveredRose === i) hoveredRose = -1 }
    button.onclick = () => select(i)
    button.ondblclick = (e) => {
      e.preventDefault()
      e.stopPropagation()
      zoomToRose(i, 6.2)
    }
    bouquet.append(button)
  })

  // Snappy, responsive camera (1:1 direct drag + fast exponential ease for wheel/buttons)
  const MIN_ZOOM = 1
  const MAX_ZOOM = 20
  let camZoom = 1
  let camX = 0
  let camY = 0
  let velX = 0
  let velY = 0

  let manualZoom = 1
  let manualX = 0
  let manualY = 0
  let manualActive = false

  let pointerX = -9999
  let pointerY = -9999
  let smoothPtrScreenX = -9999
  let smoothPtrScreenY = -9999
  let smoothPtrX = 0.5
  let smoothPtrY = 0.5
  let ptrVelX = 0
  let ptrVelY = 0
  let pointerActive = false
  let hoveredCell: PetalCell | null = null
  let pinnedCell: PetalCell | null = null

  // Cached DOM states to prevent redundant per-frame style/text mutations
  let lastNotifiedZoomed: boolean | null = null
  let lastZoomText = ''
  let lastStageZoomed: boolean | null = null
  let lastCoverFade = -1
  let lastAuroraX = 0
  let lastAuroraY = 0

  let viewW = innerWidth
  let viewH = innerHeight
  let dpr = Math.min(devicePixelRatio || 1, 2)
  let baseCx = viewW * 0.715
  let baseCy = viewH * 0.525
  let baseRadius = Math.min(viewW * 0.26, viewH * 0.405)

  let stateProgress = 0
  let stateIndex = 0
  let stateOffset = 0
  let stateReduce = false

  function resize() {
    viewW = innerWidth
    viewH = innerHeight
    dpr = Math.min(devicePixelRatio || 1, 2)
    canvas.width = Math.max(1, Math.round(viewW * dpr))
    canvas.height = Math.max(1, Math.round(viewH * dpr))
    canvas.style.width = viewW + 'px'
    canvas.style.height = viewH + 'px'

    const rect = bouquet.getBoundingClientRect()
    if (rect.width > 10) {
      baseCx = rect.left + rect.width * 0.5
      baseCy = rect.top + rect.height * 0.5
      baseRadius = rect.width * 0.49
    } else {
      const portrait = viewH >= viewW
      baseCx = portrait ? viewW * 0.5 : viewW * 0.715
      baseCy = portrait ? viewH * 0.615 : viewH * 0.525
      baseRadius = (portrait ? Math.min(viewW * 0.88, viewH * 0.42) : Math.min(viewW * 0.52, viewH * 0.81)) * 0.49
    }
    drawFrame(performance.now())
  }

  // Smooth continuous path between roses as you scroll through languages (no discrete snaps!)
  function desiredCamera() {
    if (manualActive) {
      return { x: manualX, y: manualY, zoom: manualZoom }
    }
    const open = stateReduce ? Math.round(stateProgress) : ease(stateProgress)
    if (open <= 0.001) {
      return { x: 0, y: 0, zoom: 1 }
    }
    const exactLang = Math.max(0, stateIndex + stateOffset)
    const i0 = Math.floor(exactLang)
    const frac = ease(exactLang - i0)
    const r0 = roseSpecs[i0 % roseSpecs.length]!
    const r1 = roseSpecs[(i0 + 1) % roseSpecs.length]!
    const rx = r0.x + (r1.x - r0.x) * frac
    const ry = r0.y + (r1.y - r0.y) * frac + 0.035
    return {
      x: rx * open,
      y: ry * open,
      zoom: 1 + open * 4.4,
    }
  }

  function clampManual() {
    const span = Math.max(0, 1 - 1 / Math.max(1, manualZoom)) * 0.96
    manualX = clamp(manualX, -span, span)
    manualY = clamp(manualY, -span, span)
  }

  function currentOrigin() {
    const centerMix = ease((camZoom - 1) / 1.4)
    const cx = baseCx + (viewW * 0.5 - baseCx) * centerMix
    const cy = baseCy + (viewH * 0.46 - baseCy) * centerMix
    const scale = baseRadius * (1 + centerMix * 0.16) * camZoom
    return { cx, cy, scale }
  }

  function screenToBouquet(sx: number, sy: number) {
    const { cx, cy, scale } = currentOrigin()
    return {
      bx: (sx - cx) / scale + camX,
      by: (sy - cy) / scale + camY,
    }
  }

  function zoomAtScreenPoint(factor: number, sx: number, sy: number) {
    if (!manualActive) {
      manualZoom = camZoom
      manualX = camX
      manualY = camY
      manualActive = true
    }
    velX = 0
    velY = 0
    const before = screenToBouquet(sx, sy)
    manualZoom = clamp(manualZoom * factor, MIN_ZOOM, MAX_ZOOM)
    if (manualZoom < 1.06 && stateProgress < 0.25) {
      manualZoom = 1
      manualX = 0
      manualY = 0
      manualActive = false
      pinnedCell = null
    } else {
      const nextCenterMix = ease((manualZoom - 1) / 1.4)
      const nextCx = baseCx + (viewW * 0.5 - baseCx) * nextCenterMix
      const nextCy = baseCy + (viewH * 0.46 - baseCy) * nextCenterMix
      const nextScale = baseRadius * (1 + nextCenterMix * 0.16) * manualZoom
      manualX = before.bx - (sx - nextCx) / nextScale
      manualY = before.by - (sy - nextCy) / nextScale
      clampManual()
    }
    notifyZoomState()
    ensureLoop()
  }

  function zoomToRose(roseIndex: number, zoom = 6.0) {
    const spec = roseSpecs[roseIndex % roseSpecs.length]!
    velX = 0
    velY = 0
    manualActive = true
    manualZoom = clamp(zoom, MIN_ZOOM, MAX_ZOOM)
    manualX = spec.x
    manualY = spec.y
    pinnedCell = null
    clampManual()
    notifyZoomState()
    ensureLoop()
  }

  function zoomBy(factor: number) {
    if (!manualActive && camZoom <= 1.05 && factor > 1) {
      zoomToRose(0, 5.6)
      return
    }
    zoomAtScreenPoint(factor, viewW * 0.5, viewH * 0.46)
  }

  function resetZoom() {
    velX = 0
    velY = 0
    manualActive = false
    manualZoom = 1
    manualX = 0
    manualY = 0
    pinnedCell = null
    hoveredCell = null
    updatePetalCard(null)
    notifyZoomState()
    ensureLoop()
  }

  function isZoomed() {
    return manualActive && (manualZoom > 1.04 || camZoom > 1.04)
  }

  // Only mutate DOM when values actually change (zero per-frame layout thrash!)
  function notifyZoomState() {
    const target = desiredCamera()
    const zoomed = manualActive && manualZoom > 1.04
    const stageZoomed = zoomed || stateProgress > 0.35
    if (stageZoomed !== lastStageZoomed) {
      lastStageZoomed = stageZoomed
      stage.classList.toggle('zoomed', stageZoomed)
    }
    const text = `${target.zoom.toFixed(1)}×`
    if (text !== lastZoomText) {
      lastZoomText = text
      zoomValue.textContent = text
    }
    if (zoomed !== lastNotifiedZoomed) {
      lastNotifiedZoomed = zoomed
      zoomBar.dataset.zoomed = zoomed ? 'true' : 'false'
      zoomReset.hidden = !zoomed
      onZoomChange?.(zoomed, target.zoom)
    }
  }

  let activeCardCell: PetalCell | null = null
  function updatePetalCard(cell: PetalCell | null) {
    if (cell === activeCardCell) return
    activeCardCell = cell
    if (!cell || camZoom < 2.3 || !manualActive) {
      petalCard.hidden = true
      return
    }
    const lang = getLanguage(cell)
    petalPhrase.lang = lang.code
    petalPhrase.dir = 'auto'
    petalPhrase.textContent = lang.phrase
    const readingText = lang.reading ? ` · ${lang.reading}` : ''
    const nativeText = lang.native !== lang.name ? ` (${lang.native})` : ''
    petalMeta.textContent = `${lang.name}${nativeText}${readingText} · #${numbers.format(cell.messageIndex + 1)} / 22,000`
    petalOpen.onclick = () => {
      const idx = cell.languageIndex
      resetZoom()
      select(idx)
    }
    petalCard.hidden = false
  }

  // Direct 1:1 pointer drag with momentum inertia + smooth wheel/pinch zoom
  let dragging = false
  let dragMoved = false
  let dragLastX = 0
  let dragLastY = 0
  const pointers = new Map<number, { x: number; y: number }>()
  let pinchDist = 0

  stage.addEventListener('wheel', (event) => {
    if (document.querySelector('dialog[open]')) return
    if (!manualActive && !event.ctrlKey) return
    event.preventDefault()
    const delta = clamp(-event.deltaY, -140, 140)
    const factor = Math.exp(delta * (event.ctrlKey ? 0.012 : 0.0052))
    zoomAtScreenPoint(factor, event.clientX, event.clientY)
  }, { passive: false })

  stage.addEventListener('pointerdown', (event) => {
    if ((event.target as HTMLElement).closest('button, a, dialog, #zoom-controls, #petal-card, #reader, #player')) return
    pointers.set(event.pointerId, { x: event.clientX, y: event.clientY })
    if (pointers.size === 2) {
      const [a, b] = Array.from(pointers.values())
      pinchDist = Math.hypot(a!.x - b!.x, a!.y - b!.y)
      dragging = false
      return
    }
    if (manualActive || stateProgress > 0.35) {
      if (!manualActive) {
        manualZoom = camZoom
        manualX = camX
        manualY = camY
        manualActive = true
        notifyZoomState()
      }
      dragging = true
      dragMoved = false
      velX = 0
      velY = 0
      dragLastX = event.clientX
      dragLastY = event.clientY
      stage.classList.add('dragging')
      stage.setPointerCapture(event.pointerId)
    } else {
      // Gentle petal + whisper burst on clicking/tapping empty space
      spawnBurst(event.clientX, event.clientY)
    }
  })

  // Site-wide passive cursor tracking so all animations react everywhere on the page
  addEventListener('pointermove', (event) => {
    if (pointerActive) {
      ptrVelX = clamp((event.clientX - pointerX) * 0.35, -18, 18)
      ptrVelY = clamp((event.clientY - pointerY) * 0.35, -18, 18)
    } else {
      smoothPtrScreenX = event.clientX
      smoothPtrScreenY = event.clientY
    }
    pointerX = event.clientX
    pointerY = event.clientY
    pointerActive = true

    // Spawn subtle crimson wake motes on smooth cursor sweeps
    if (!stateReduce && event.pointerType !== 'touch') {
      const dist = Math.hypot(pointerX - lastWakeX, pointerY - lastWakeY)
      if (dist > 22) {
        lastWakeX = pointerX
        lastWakeY = pointerY
        const m = wakeMotes[wakeCursor++ % wakeMotes.length]!
        m.x = pointerX + (Math.random() - 0.5) * 8
        m.y = pointerY + (Math.random() - 0.5) * 8
        m.vx = ptrVelX * 0.12 + (Math.random() - 0.5) * 0.5
        m.vy = ptrVelY * 0.12 - 0.35 - Math.random() * 0.4
        m.life = 1
        m.r = 1.1 + (wakeCursor % 3) * 0.55
      }
    }
    ensureLoop()
  }, { passive: true })

  document.addEventListener('pointerleave', () => {
    pointerActive = false
    hoveredRose = -1
  })

  stage.addEventListener('pointermove', (event) => {
    if (pointers.has(event.pointerId)) {
      pointers.set(event.pointerId, { x: event.clientX, y: event.clientY })
    }
    if (pointers.size === 2) {
      const [a, b] = Array.from(pointers.values())
      const dist = Math.hypot(a!.x - b!.x, a!.y - b!.y)
      if (pinchDist > 10 && dist > 10) {
        const midX = (a!.x + b!.x) * 0.5
        const midY = (a!.y + b!.y) * 0.5
        zoomAtScreenPoint(dist / pinchDist, midX, midY)
      }
      pinchDist = dist
      return
    }
    if (dragging && manualActive) {
      const dx = event.clientX - dragLastX
      const dy = event.clientY - dragLastY
      if (Math.abs(dx) + Math.abs(dy) > 3) dragMoved = true
      dragLastX = event.clientX
      dragLastY = event.clientY
      const { scale } = currentOrigin()
      const stepX = -dx / scale
      const stepY = -dy / scale
      // Direct 1:1 locked to pointer for zero rubbery drag lag!
      manualX += stepX
      manualY += stepY
      clampManual()
      camX = manualX
      camY = manualY
      velX = stepX * 0.65
      velY = stepY * 0.65
      ensureLoop()
    }
  })

  function endPointer(event: PointerEvent) {
    pointers.delete(event.pointerId)
    if (pointers.size < 2) pinchDist = 0
    if (dragging) {
      dragging = false
      stage.classList.remove('dragging')
      if (!dragMoved && manualActive && hoveredCell) {
        pinnedCell = hoveredCell
        updatePetalCard(pinnedCell)
      }
    }
  }
  stage.addEventListener('pointerup', endPointer)
  stage.addEventListener('pointercancel', endPointer)
  stage.addEventListener('pointerleave', () => {
    pointerActive = false
    hoveredRose = -1
  })

  stage.addEventListener('dblclick', (event) => {
    if ((event.target as HTMLElement).closest('button, a, dialog, #zoom-controls, #petal-card, #reader')) return
    if (!manualActive || manualZoom < 4) zoomAtScreenPoint(5.4, event.clientX, event.clientY)
    else if (manualZoom < 11) zoomAtScreenPoint(2.2, event.clientX, event.clientY)
    else resetZoom()
  })

  let rafId = 0
  let lastFrameTime = performance.now()

  function ensureLoop() {
    if (!rafId) rafId = requestAnimationFrame(loop)
  }

  function loop(now: number) {
    rafId = 0
    const dtSec = Math.min(0.034, Math.max(0.004, (now - lastFrameTime) / 1000))
    lastFrameTime = now

    // Smooth inertia glide after releasing a drag
    if (manualActive && !dragging && (Math.abs(velX) > 0.0001 || Math.abs(velY) > 0.0001)) {
      manualX += velX
      manualY += velY
      clampManual()
      const friction = Math.exp(-dtSec * 9.5)
      velX *= friction
      velY *= friction
    }

    const target = desiredCamera()
    // Snappy, responsive exponential smoothing (feels immediate, zero sluggishness)
    const k = stateReduce ? 1 : 1 - Math.exp(-dtSec * 15)
    camZoom += (target.zoom - camZoom) * k
    if (!dragging) {
      camX += (target.x - camX) * k
      camY += (target.y - camY) * k
    }
    if (Math.abs(target.zoom - camZoom) < 0.002) camZoom = target.zoom
    if (Math.abs(target.x - camX) < 0.0004) camX = target.x
    if (Math.abs(target.y - camY) < 0.0004) camY = target.y

    const targetPtrX = pointerActive ? pointerX / Math.max(1, viewW) : 0.5
    const targetPtrY = pointerActive ? pointerY / Math.max(1, viewH) : 0.5
    smoothPtrX += (targetPtrX - smoothPtrX) * (stateReduce ? 1 : 0.11)
    smoothPtrY += (targetPtrY - smoothPtrY) * (stateReduce ? 1 : 0.11)
    if (pointerActive) {
      smoothPtrScreenX += (pointerX - smoothPtrScreenX) * (stateReduce ? 1 : 0.18)
      smoothPtrScreenY += (pointerY - smoothPtrScreenY) * (stateReduce ? 1 : 0.18)
    }
    ptrVelX *= Math.exp(-dtSec * 8)
    ptrVelY *= Math.exp(-dtSec * 8)

    // Update GPU-composited aurora parallax shift (throttled to 0.5px precision)
    if (!stateReduce) {
      const ax = Math.round((smoothPtrX - 0.5) * 48)
      const ay = Math.round((smoothPtrY - 0.5) * 36)
      if (ax !== lastAuroraX || ay !== lastAuroraY) {
        lastAuroraX = ax
        lastAuroraY = ay
        aurora.style.transform = `translate3d(${ax}px, ${ay}px, 0)`
      }
    }

    drawFrame(now, dtSec)

    const settling =
      Math.abs(target.zoom - camZoom) > 0.002 ||
      Math.abs(target.x - camX) > 0.0004 ||
      Math.abs(target.y - camY) > 0.0004 ||
      Math.abs(velX) > 0.0001 ||
      Math.abs(velY) > 0.0001
    if (!stateReduce || settling) {
      rafId = requestAnimationFrame(loop)
    }
  }

  const drawOrder = [2, 3, 6, 4, 8, 10, 11, 5, 9, 7, 1, 0]
  // Fixed font sizes for GPU-scaled zoomed phrases (ZERO HarfBuzz re-shaping per frame!)
  const FIXED_WORD_PX = 18
  const wordFontLatin = `400 ${FIXED_WORD_PX}px "Outfit Variable", "Noto", sans-serif`
  const wordFontNative = `400 ${FIXED_WORD_PX}px "Noto", "Outfit Variable", sans-serif`

  function drawFrame(now: number, dtSec = 0.016) {
    const t = stateReduce ? 0 : now * 0.001
    const zoomMix = clamp((camZoom - 1) / 1.4)

    // Subtle site-wide cursor counter-parallax on the cover hero title
    const coverFade = Math.round((1 - ease(zoomMix * 1.15)) * 1000) / 1000
    const heroShiftX = stateReduce ? 0 : (smoothPtrX - 0.5) * -14 * coverFade
    const heroShiftY = stateReduce ? 0 : (smoothPtrY - 0.5) * -10 * coverFade
    if (coverFade !== lastCoverFade) {
      lastCoverFade = coverFade
      dedication.style.opacity = invitation.style.opacity = String(coverFade)
      bouquet.style.pointerEvents = zoomMix > 0.15 ? 'none' : ''
      bouquet.style.opacity = String(1 - ease(zoomMix * 1.3))
    }
    if (!stateReduce && coverFade > 0.01) {
      dedication.style.transform = `translate3d(${heroShiftX.toFixed(1)}px, calc(${(-zoomMix * 4.2).toFixed(2)}vh + ${heroShiftY.toFixed(1)}px), 0)`
    }

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    ctx.clearRect(0, 0, viewW, viewH)

    const { cx, cy, scale } = currentOrigin()
    const portrait = viewH >= viewW
    const px = (smoothPtrX - 0.5) * 34
    const py = (smoothPtrY - 0.5) * 24

    // 0. Site-wide soft crimson cursor light aura (1 GPU drawImage call)
    if (pointerActive && !stateReduce && smoothPtrScreenX > -200) {
      const auraSize = 360
      ctx.globalAlpha = 0.9
      ctx.drawImage(auraSprite, smoothPtrScreenX - auraSize * 0.5, smoothPtrScreenY - auraSize * 0.5, auraSize, auraSize)
    }

    // 0b. Occasional dreamy crimson-pearl shooting light across the obsidian sky
    if (!stateReduce) {
      if (comet.life <= 0 && t >= comet.nextAt) {
        comet.x = viewW * (0.12 + Math.random() * 0.65)
        comet.y = viewH * (0.06 + Math.random() * 0.34)
        const angle = 0.32 + Math.random() * 0.32
        const speed = 420 + Math.random() * 220
        comet.vx = Math.cos(angle) * speed
        comet.vy = Math.sin(angle) * speed
        comet.len = 95 + Math.random() * 65
        comet.life = 1
        comet.nextAt = t + 4.8 + Math.random() * 4.5
      }
      if (comet.life > 0) {
        comet.x += comet.vx * dtSec
        comet.y += comet.vy * dtSec
        comet.life = Math.max(0, comet.life - dtSec * 1.15)
        const speed = Math.hypot(comet.vx, comet.vy) || 1
        const tx = comet.x - (comet.vx / speed) * comet.len * comet.life
        const ty = comet.y - (comet.vy / speed) * comet.len * comet.life
        const alpha = Math.sin(comet.life * Math.PI) * 0.55
        ctx.save()
        ctx.globalAlpha = alpha
        ctx.strokeStyle = currentTheme.css.comet
        ctx.lineWidth = 1.25
        ctx.lineCap = 'round'
        ctx.beginPath()
        ctx.moveTo(tx, ty)
        ctx.lineTo(comet.x, comet.y)
        ctx.stroke()
        ctx.globalAlpha = alpha * 1.4
        ctx.fillStyle = '#fff0f5'
        ctx.beginPath()
        ctx.arc(comet.x, comet.y, 1.8, 0, Math.PI * 2)
        ctx.fill()
        ctx.restore()
      }
    }

    // 1. Soft crimson heartbeat / bloom pulse rings (syncs to 72 BPM when music is active)
    const ringFade = 1 - ease(zoomMix * 1.15)
    if (ringFade > 0.02) {
      const musicActive = document.body.dataset.music === 'active'
      const pulseSpeed = musicActive ? 0.3 : 0.18 // 72 BPM = 1.2 Hz / 4 bars = 0.3 cycles/sec
      const beatGlow = musicActive ? 1 + 0.32 * Math.pow(0.5 + 0.5 * Math.sin(t * Math.PI * 2.4), 3) : 1
      const bShiftX = stateReduce ? 0 : px * 0.22
      const bShiftY = stateReduce ? 0 : py * 0.22
      ctx.save()
      ctx.translate(cx + bShiftX, cy + bShiftY)
      for (let p = 0; p < 3; p++) {
        const cycle = (t * pulseSpeed + p / 3) % 1
        const r = scale * (0.36 + cycle * 0.88)
        ctx.globalAlpha = (1 - cycle) * (1 - cycle) * 0.22 * beatGlow * ringFade
        ctx.strokeStyle = p === 1 ? currentTheme.css.ringB : currentTheme.css.ringA
        ctx.lineWidth = musicActive ? 1.35 : 1.1
        ctx.beginPath()
        ctx.arc(0, 0, r, 0, Math.PI * 2)
        ctx.stroke()
      }
      ctx.globalAlpha = 0.15 * ringFade
      ctx.strokeStyle = currentTheme.css.ringB
      ctx.lineWidth = 0.9
      ctx.setLineDash([3, 12])
      ctx.rotate(t * 0.04 + (smoothPtrX - 0.5) * 0.35)
      ctx.beginPath()
      ctx.arc(0, 0, scale * 0.98, 0, Math.PI * 2)
      ctx.stroke()
      ctx.restore()
    }

    // 2. Rising luminous rose-pollen embers (react to cursor breeze & repulsion)
    for (let i = 0; i < embers.length; i++) {
      const em = embers[i]!
      const riseY = ((em.y - t * 0.016 * em.z - stateOffset * 0.012 * em.z) % 1 + 1) % 1
      const swayX = Math.sin(t * 0.7 + em.phase) * 14 * em.z
      let ex = ((em.x * viewW + swayX + px * em.z * 0.65) % viewW + viewW) % viewW
      let ey = ((riseY * viewH + py * em.z * 0.65) % viewH + viewH) % viewH
      let boost = 0
      if (pointerActive && !stateReduce) {
        const dx = ex - smoothPtrScreenX
        const dy = ey - smoothPtrScreenY
        const d2 = dx * dx + dy * dy
        if (d2 > 1 && d2 < 140 * 140) {
          const d = Math.sqrt(d2)
          const k = 1 - d / 140
          ex += (dx / d) * k * 24 + ptrVelX * k * 0.6
          ey += (dy / d) * k * 24 + ptrVelY * k * 0.6
          boost = k * 0.4
        }
      }
      ctx.globalAlpha = Math.min(1, (0.22 + 0.5 * (0.5 + 0.5 * Math.sin(t * 2.0 + em.phase))) * em.z + boost)
      ctx.fillStyle = em.color
      ctx.beginPath()
      ctx.arc(ex, ey, em.r * (1 + boost), 0, Math.PI * 2)
      ctx.fill()
    }

    // 3. Drifting crimson rose-petal silhouettes (part & swirl organically around cursor)
    for (let i = 0; i < fallingPetals.length; i++) {
      const pt = fallingPetals[i]!
      const fallY = (pt.y + t * 0.022 * pt.z + stateOffset * 0.01 * pt.z) % 1
      const windX = Math.sin(t * pt.swayFreq + pt.phase) * pt.swayAmp
      let sx = ((pt.x * viewW + windX + px * pt.z * 0.85) % (viewW + 40) + (viewW + 40)) % (viewW + 40) - 20
      let sy = ((fallY * (viewH + 40) + py * pt.z * 0.75) % (viewH + 40) + (viewH + 40)) % (viewH + 40) - 20
      let tilt = pt.rot + t * pt.spin
      if (pointerActive && !stateReduce) {
        const dx = sx - smoothPtrScreenX
        const dy = sy - smoothPtrScreenY
        const d2 = dx * dx + dy * dy
        if (d2 > 1 && d2 < 170 * 170) {
          const d = Math.sqrt(d2)
          const k = 1 - d / 170
          sx += (dx / d) * k * k * 42 + ptrVelX * k * 0.8
          sy += (dy / d) * k * k * 42 + ptrVelY * k * 0.8
          tilt += k * 0.9
        }
      }
      const flutter = 0.48 + 0.52 * Math.abs(Math.cos(t * 1.1 + pt.phase))

      ctx.save()
      ctx.translate(sx, sy)
      ctx.rotate(tilt)
      ctx.scale(1, flutter)
      ctx.globalAlpha = (0.18 + pt.z * 0.26) * (1 - zoomMix * 0.35)
      ctx.fillStyle = pt.color
      const s = pt.size
      ctx.beginPath()
      ctx.moveTo(0, -s)
      ctx.bezierCurveTo(s * 0.95, -s * 0.45, s * 0.85, s * 0.75, 0, s)
      ctx.bezierCurveTo(-s * 0.85, s * 0.75, -s * 0.95, -s * 0.45, 0, -s)
      ctx.fill()
      ctx.restore()
    }

    // 3b. Subtle crimson cursor wake motes + click/tap petal bursts
    if (!stateReduce) {
      for (let i = 0; i < wakeMotes.length; i++) {
        const m = wakeMotes[i]!
        if (m.life <= 0.01) continue
        m.x += m.vx
        m.y += m.vy
        m.vx *= 0.96
        m.vy *= 0.96
        m.life = Math.max(0, m.life - dtSec * 1.45)
        ctx.globalAlpha = m.life * 0.55
        ctx.fillStyle = currentTheme.css.accentSoft
        ctx.beginPath()
        ctx.arc(m.x, m.y, m.r * m.life, 0, Math.PI * 2)
        ctx.fill()
      }
      for (let i = 0; i < burstPetals.length; i++) {
        const bp = burstPetals[i]!
        if (bp.life <= 0.01) continue
        bp.x += bp.vx
        bp.y += bp.vy
        bp.vy += 0.025
        bp.vx *= 0.98
        bp.rot += bp.spin * dtSec
        bp.life = Math.max(0, bp.life - dtSec * 0.85)
        ctx.save()
        ctx.translate(bp.x, bp.y)
        ctx.rotate(bp.rot)
        ctx.globalAlpha = bp.life * 0.72
        ctx.fillStyle = bp.color
        const s = bp.size * (0.6 + bp.life * 0.4)
        ctx.beginPath()
        ctx.moveTo(0, -s)
        ctx.bezierCurveTo(s * 0.9, -s * 0.4, s * 0.8, s * 0.7, 0, s)
        ctx.bezierCurveTo(-s * 0.8, s * 0.7, -s * 0.9, -s * 0.4, 0, -s)
        ctx.fill()
        ctx.restore()
      }
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.font = wordFontLatin
      for (let i = 0; i < burstWords.length; i++) {
        const bw = burstWords[i]!
        if (bw.life <= 0.01) continue
        bw.y += bw.vy
        bw.life = Math.max(0, bw.life - dtSec * 0.62)
        ctx.save()
        ctx.translate(bw.x, bw.y)
        ctx.scale(0.88, 0.88)
        ctx.globalAlpha = Math.sin(bw.life * Math.PI) * 0.75
        ctx.fillStyle = currentTheme.css.comet
        ctx.fillText(bw.text, 0, 0)
        ctx.restore()
      }
    }

    // 4. Drifting ambient multilingual phrases on cover (react to cursor proximity)
    const driftFade = 1 - ease(zoomMix * 1.3)
    if (driftFade > 0.02) {
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.font = wordFontLatin
      const driftScale = Math.max(11, Math.min(viewW, viewH) * 0.014) / FIXED_WORD_PX
      for (let i = 0; i < drifting.length; i++) {
        const p = drifting[i]!
        let dx = ((portrait ? p.phoneX : p.x) / 100) * viewW + Math.sin(t * 0.5 + p.phase) * 12 + px * p.depth * 0.8
        let dy = ((portrait ? p.phoneY : p.y) / 100) * viewH + Math.cos(t * 0.42 + p.phase) * 9 + py * p.depth * 0.8
        let glow = 0
        if (pointerActive && !stateReduce) {
          const rx = dx - smoothPtrScreenX
          const ry = dy - smoothPtrScreenY
          const d2 = rx * rx + ry * ry
          if (d2 > 1 && d2 < 160 * 160) {
            const d = Math.sqrt(d2)
            const k = 1 - d / 160
            dx += (rx / d) * k * 18
            dy += (ry / d) * k * 18
            glow = k * 0.4
          }
        }
        ctx.save()
        ctx.translate(dx, dy)
        ctx.rotate((p.angle * Math.PI) / 180)
        ctx.scale(driftScale, driftScale)
        ctx.globalAlpha = (0.25 + glow) * driftFade
        ctx.fillStyle = p.color
        ctx.fillText(p.phrase, 0, 0)
        ctx.restore()
      }
    }

    // 5. GPU-Cached 12-Rose Crimson ASCII Bouquet with opening bloom-in, 3D cursor tilt & hover halo!
    const glyphAlpha = Math.max(0.11, 1 - ease((camZoom - 2.2) / 2.1))
    const damp = 1 / Math.sqrt(camZoom)
    const elapsedOpen = stateReduce ? 10 : (now - openStart) * 0.001
    const foliageIntro = ease(elapsedOpen / 1.1)
    ctx.globalAlpha = glyphAlpha * foliageIntro

    const foliageShiftX = stateReduce ? 0 : px * 0.18 * damp
    const foliageShiftY = stateReduce ? 0 : py * 0.18 * damp
    const fDrawSize = (scale / 0.48) * (0.92 + 0.08 * foliageIntro)
    ctx.drawImage(foliageSprite, cx + foliageShiftX - camX * scale - fDrawSize * 0.5, cy + foliageShiftY - camY * scale - fDrawSize * 0.5, fDrawSize, fDrawSize)

    for (let k = 0; k < drawOrder.length; k++) {
      const idx = drawOrder[k]!
      const spec = roseSpecs[idx]!
      // Staggered organic unfurl on initial page load
      const roseIntro = ease((elapsedOpen - k * 0.045) / 0.85)
      if (roseIntro <= 0.01) continue
      const depthLayer = 0.22 + (k / drawOrder.length) * 0.22
      const swayX = stateReduce ? 0 : Math.sin(t * 0.8 + spec.seed) * 0.006 * damp
      const swayY = stateReduce ? 0 : Math.cos(t * 0.65 + spec.seed * 1.3) * 0.005 * damp
      const introSpread = 0.78 + 0.22 * roseIntro
      let rx = cx + (spec.x * introSpread + swayX - camX) * scale + (stateReduce ? 0 : px * depthLayer * damp)
      let ry = cy + (spec.y * introSpread + swayY - camY) * scale + (stateReduce ? 0 : py * depthLayer * damp)

      // Magnetic cursor proximity bloom & gentle lean on nearby roses
      let proximityBoost = hoveredRose === idx && camZoom < 1.2 ? 0.075 : 0
      if (pointerActive && !stateReduce && camZoom < 2.2) {
        const dx = rx - smoothPtrScreenX
        const dy = ry - smoothPtrScreenY
        const d2 = dx * dx + dy * dy
        if (d2 > 1 && d2 < 200 * 200) {
          const d = Math.sqrt(d2)
          const factor = 1 - d / 200
          proximityBoost = Math.max(proximityBoost, factor * 0.085)
          rx += (dx / d) * factor * 7
          ry += (dy / d) * factor * 7
        }
      }

      const drawSize = (spec.radius * scale / 0.42) * (0.74 + 0.26 * roseIntro) * (1 + proximityBoost)
      if (rx + drawSize * 0.5 < -20 || rx - drawSize * 0.5 > viewW + 20 || ry + drawSize * 0.5 < -20 || ry - drawSize * 0.5 > viewH + 20) {
        continue
      }
      ctx.globalAlpha = glyphAlpha * roseIntro
      ctx.drawImage(roseSprites[idx]!, rx - drawSize * 0.5, ry - drawSize * 0.5, drawSize, drawSize)

      // Delicate luminous halo ring around the hovered rose
      if (hoveredRose === idx && camZoom < 1.35) {
        ctx.save()
        ctx.globalAlpha = 0.52
        ctx.strokeStyle = currentTheme.css.accentSoft
        ctx.lineWidth = 1.15
        ctx.beginPath()
        ctx.arc(rx, ry, spec.radius * scale * 1.08, 0, Math.PI * 2)
        ctx.stroke()
        ctx.restore()
      }
    }

    // 6. Semantic Zoom — GPU-scaled fixed-font "I love you" phrases (zero per-frame font thrash!)
    const wordMix = ease((camZoom - 1.8) / 1.9)
    if (wordMix > 0.02) {
      const tier1Alpha = ease((camZoom - 4.4) / 2.2)
      const tier2Alpha = ease((camZoom - 8.6) / 3.0)
      const activeLangIndex = stateProgress >= 0.45 ? stateIndex : -1
      const wordBaseSize = clamp(baseRadius * 0.0122 * camZoom, 8.5, 24)

      let nearestCell: PetalCell | null = null
      let nearestDistSq = 48 * 48
      const canInspect = camZoom >= 2.2 && manualActive

      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      let lastNonLatin: boolean | null = null
      let drawn = 0
      const maxVisibleWords = 75

      for (let i = 0; i < wordCells.length && drawn < maxVisibleWords; i++) {
        const cell = wordCells[i]!
        if (cell.lodTier === 1 && tier1Alpha < 0.04) continue
        if (cell.lodTier === 2 && tier2Alpha < 0.04) continue

        let sx: number
        let sy: number
        if (cell.roseIndex >= 0) {
          const spec = roseSpecs[cell.roseIndex]!
          const swayX = stateReduce ? 0 : Math.sin(t * 0.8 + spec.seed) * 0.006 * damp
          const swayY = stateReduce ? 0 : Math.cos(t * 0.65 + spec.seed * 1.3) * 0.005 * damp
          sx = cx + (spec.x + cell.rx + swayX - camX) * scale
          sy = cy + (spec.y + cell.ry + swayY - camY) * scale
        } else {
          sx = cx + (cell.x - camX) * scale
          sy = cy + (cell.y - camY) * scale
        }

        if (sx < -80 || sx > viewW + 80 || sy < -36 || sy > viewH + 36) continue

        const tierAlpha = cell.lodTier === 0 ? 1 : cell.lodTier === 1 ? tier1Alpha : tier2Alpha
        const alpha = wordMix * tierAlpha * (cell.roseIndex >= 0 ? 0.94 : 0.7)
        if (alpha < 0.05) continue

        drawn++

        if (canInspect && pointerActive && !dragging) {
          const dx = sx - pointerX
          const dy = sy - pointerY
          const d2 = dx * dx + dy * dy
          if (d2 < nearestDistSq) {
            nearestDistSq = d2
            nearestCell = cell
          }
        }

        if (cell.isNonLatin !== lastNonLatin) {
          lastNonLatin = cell.isNonLatin
          ctx.font = cell.isNonLatin ? wordFontNative : wordFontLatin
        }

        const lang = getLanguage(cell)
        const isHighlighted = cell === hoveredCell || cell === pinnedCell
        const isCurrentLang = activeLangIndex >= 0 && cell.languageIndex === activeLangIndex
        const tierScale = cell.lodTier === 0 ? 1.04 : cell.lodTier === 1 ? 0.86 : 0.74
        const lengthFit = clamp(14 / Math.max(14, lang.phrase.length), 0.66, 1)
        const scaleFactor = clamp((wordBaseSize * tierScale * lengthFit * (isHighlighted ? 1.15 : 1)) / FIXED_WORD_PX, 0.48, 1.35)

        ctx.save()
        ctx.translate(sx, sy)
        ctx.rotate(isHighlighted ? cell.angle * 0.2 : cell.angle)
        ctx.scale(scaleFactor, scaleFactor)

        if (isHighlighted) {
          const metrics = ctx.measureText(lang.phrase)
          const bw = metrics.width + 22
          const bh = FIXED_WORD_PX * 1.48 + 10
          ctx.globalAlpha = 0.94
          ctx.fillStyle = '#120a12'
          ctx.beginPath()
          ctx.roundRect(-bw * 0.5, -bh * 0.5, bw, bh, bh * 0.5)
          ctx.fill()
          ctx.strokeStyle = 'rgba(230, 41, 82, 0.75)'
          ctx.lineWidth = 1.2 / scaleFactor
          ctx.stroke()
          ctx.globalAlpha = 1
          ctx.fillStyle = '#ffffff'
        } else {
          ctx.globalAlpha = isCurrentLang ? Math.min(1, alpha * 1.15) : alpha
          ctx.fillStyle = isCurrentLang ? '#ffffff' : cell.color
        }
        ctx.fillText(lang.phrase, 0, 0)
        ctx.restore()
      }

      if (canInspect) {
        hoveredCell = nearestCell
        updatePetalCard(hoveredCell ?? pinnedCell)
      } else if (activeCardCell) {
        hoveredCell = null
        updatePetalCard(null)
      }

      // 7. Hidden secret heart message deep inside the center rose (zoom >= 10.5x)
      const secretAlpha = ease((camZoom - 10.2) / 2.8)
      if (secretAlpha > 0.02) {
        const centerRose = roseSpecs[0]!
        const hx = cx + (centerRose.x - camX) * scale
        const hy = cy + (centerRose.y - camY) * scale
        if (hx > -180 && hx < viewW + 180 && hy > -80 && hy < viewH + 80) {
          ctx.save()
          ctx.translate(hx, hy)
          ctx.globalAlpha = secretAlpha * 0.95
          ctx.fillStyle = '#140a10'
          ctx.beginPath()
          ctx.roundRect(-162, -32, 324, 64, 32)
          ctx.fill()
          ctx.strokeStyle = currentTheme.css.accentSoft
          ctx.lineWidth = 1.2
          ctx.stroke()
          ctx.textAlign = 'center'
          ctx.textBaseline = 'middle'
          ctx.font = '400 15px "Instrument Serif", Georgia, serif'
          ctx.fillStyle = '#ffe5ec'
          ctx.fillText('♥  You found the heart of the bouquet', 0, -9)
          ctx.font = '400 11.5px "JetBrains Mono Variable", monospace'
          ctx.fillStyle = currentTheme.css.accentSoft
          ctx.fillText('Every language, every lifetime.', 0, 12)
          ctx.restore()
        }
      }
    } else if (activeCardCell) {
      hoveredCell = null
      updatePetalCard(null)
    }
  }

  function render(progress: number, index: number, offset: number, reduce: boolean) {
    stateProgress = progress
    stateIndex = index
    stateOffset = offset
    stateReduce = reduce

    if (progress > 0.08 && manualActive && !dragging) {
      manualActive = false
    }
    notifyZoomState()
    ensureLoop()
  }

  function setTheme(theme: DailyFlowerTheme) {
    loadThemeData(theme)
    openStart = performance.now()
    ensureLoop()
  }

  resize()
  notifyZoomState()
  ensureLoop()

  return { render, resize, setTheme, zoomToRose, zoomBy, resetZoom, isZoomed }
}
