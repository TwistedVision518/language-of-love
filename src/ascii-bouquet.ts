import { languages, type Language } from './languages.ts'
import { messages } from './messages.ts'
import { dailyThemes, type DailyFlowerTheme, type FlowerShape } from './themes.ts'

export interface RoseSpec {
  readonly x: number // normalized [-1, 1] in bouquet space
  readonly y: number
  readonly radius: number
  readonly color: number
  readonly seed: number
}

// 12 sculpted blooms arranged in a balanced organic dome.
export const roseSpecs: readonly RoseSpec[] = [
  { x: 0.00, y: -0.14, radius: 0.255, color: 0, seed: 0.2 },
  { x: -0.44, y: -0.22, radius: 0.21, color: 3, seed: 1.1 },
  { x: -0.26, y: -0.53, radius: 0.195, color: 1, seed: 2.3 },
  { x: 0.08, y: -0.52, radius: 0.20, color: 2, seed: 3.4 },
  { x: -0.54, y: 0.07, radius: 0.175, color: 4, seed: 4.5 },
  { x: -0.25, y: 0.17, radius: 0.185, color: 5, seed: 5.1 },
  { x: 0.43, y: -0.54, radius: 0.205, color: 3, seed: 1.8 },
  { x: 0.30, y: -0.28, radius: 0.175, color: 5, seed: 2.9 },
  { x: 0.59, y: -0.18, radius: 0.19, color: 0, seed: 3.9 },
  { x: 0.43, y: 0.06, radius: 0.195, color: 2, seed: 4.8 },
  { x: 0.32, y: 0.29, radius: 0.16, color: 1, seed: 0.7 },
  { x: 0.11, y: 0.27, radius: 0.18, color: 4, seed: 5.7 },
]

export const rosePalettes = dailyThemes[0]!.palettes

export interface PetalCell {
  readonly x: number
  readonly y: number
  readonly rx: number
  readonly ry: number
  readonly kind: 'rose' | 'leaf' | 'stem' | 'ribbon'
  readonly roseIndex: number
  readonly ring: number
  readonly shade: number
  readonly color: string
  readonly glyph: string // intact grapheme cluster from one of the 117 languages
  readonly isNonLatin: boolean
  readonly angle: number
  readonly phase: number
  readonly lodTier: number // 0 = earliest phrase reveal, 1 = mid zoom, 2 = deep zoom
  readonly messageIndex: number // 0..21999
  readonly languageIndex: number // 0..116
}

export interface DriftingPetal {
  readonly x: number
  readonly y: number
  readonly phoneX: number
  readonly phoneY: number
  readonly depth: number
  readonly size: number
  readonly color: string
  readonly phrase: string
  readonly angle: number
  readonly phase: number
}

const segmenter = typeof Intl !== 'undefined' && 'Segmenter' in Intl
  ? new Intl.Segmenter(undefined, { granularity: 'grapheme' })
  : null

const languageGraphemes: string[][] = languages.map(({ phrase }) => {
  const raw = segmenter
    ? Array.from(segmenter.segment(phrase), s => s.segment)
    : Array.from(phrase)
  const clean = raw.filter(g => g.trim().length > 0)
  return clean.length ? clean : ['·']
})

const languageIsNonLatin: boolean[] = languages.map(({ phrase }) => !/\p{Script=Latin}/u.test(phrase))

const languageToMessageIndices: number[][] = languages.map(() => [])
const languageIndexByCode = new Map<string, number>()
languages.forEach((lang, i) => languageIndexByCode.set(lang.code, i))
messages.forEach((msg, idx) => {
  const li = languageIndexByCode.get(msg.code)
  if (li !== undefined) languageToMessageIndices[li]!.push(idx)
})

function pickPaletteColor(palette: readonly [string, string, string, string], shade: number): string {
  if (shade < 0.25) return palette[0]
  if (shade < 0.56) return palette[1]
  if (shade < 0.84) return palette[2]
  return palette[3]
}

function clampUpright(rad: number): number {
  let a = ((rad + Math.PI) % (2 * Math.PI)) - Math.PI
  if (a > Math.PI * 0.4) a -= Math.PI
  if (a < -Math.PI * 0.4) a += Math.PI
  return a * 0.52
}

interface ShapeSample {
  readonly inside: boolean
  readonly shade: number
  readonly ring: number
  readonly useCore: boolean
}

// Evaluates each botanical silhouette in local bloom coordinates.
function sampleFlowerShape(
  shape: FlowerShape,
  rx: number,
  ry: number,
  radius: number,
  seed: number,
  gx: number,
  gy: number,
): ShapeSample {
  const dist = Math.hypot(rx, ry * 1.03)
  const normR = dist / radius
  const theta = Math.atan2(ry, rx)

  if (shape === 'sunflower') {
    // Rich Fibonacci seed disc in the center + 14 pointed golden ray petals
    if (normR <= 0.43) {
      const spiral = 0.5 + 0.5 * Math.sin(normR * 22 + theta * 5 + seed)
      const rim = normR > 0.34 ? 0.24 : 0
      const shade = Math.max(0.06, Math.min(0.95, 0.14 + spiral * 0.52 + rim))
      return { inside: true, shade, ring: Math.floor(normR * 5), useCore: true }
    }
    const rays = 14
    const rayWave = Math.pow(0.5 + 0.5 * Math.cos(rays * theta + seed), 1.45)
    const maxR = 0.48 + 0.56 * rayWave
    if (normR > maxR) return { inside: false, shade: 0, ring: 0, useCore: false }
    const tipLight = (normR - 0.42) / Math.max(0.12, maxR - 0.42)
    const shade = Math.max(0.12, Math.min(0.98, 0.22 + rayWave * 0.44 + tipLight * 0.32))
    return { inside: true, shade, ring: Math.min(5, Math.floor(normR * 5)), useCore: false }
  }

  if (shape === 'spider-lily') {
    // 6 slender starburst recurved petals + graceful long stamens
    const petals = 6
    const wave = Math.pow(0.5 + 0.5 * Math.cos(petals * theta + seed + normR * 0.8), 3.4)
    const petalLimit = 0.26 + 0.80 * wave
    // Delicate thin filaments/stamens radiating between petals
    const stamenWave = Math.pow(0.5 + 0.5 * Math.cos(petals * (theta + Math.PI / petals) + seed - normR * 0.4), 18)
    const onStamen = stamenWave > 0.65 && normR <= 1.08 && normR >= 0.22
    if (normR > petalLimit && !onStamen) return { inside: false, shade: 0, ring: 0, useCore: false }
    if (onStamen && normR > petalLimit) {
      const tip = normR > 0.92 ? 0.96 : 0.62
      return { inside: true, shade: tip, ring: 4, useCore: true }
    }
    const shade = Math.max(0.1, Math.min(0.98, 0.18 + wave * 0.45 + normR * 0.36))
    return { inside: true, shade, ring: Math.min(5, Math.floor(normR * 5)), useCore: normR < 0.2 }
  }

  if (shape === 'orchid') {
    // Iconic bilateral Phalaenopsis moth orchid:
    // broad butterfly lateral wings + dorsal sepal + 2 lower sepals + sculpted central lip
    const nx = rx / radius
    const ny = ry / radius
    // Central lip (labellum)
    const lipDist = Math.hypot(nx * 1.45, (ny - 0.1) * 1.15)
    if (lipDist < 0.34) {
      const shade = Math.max(0.1, Math.min(0.96, 0.24 + (1 - lipDist / 0.34) * 0.65))
      return { inside: true, shade, ring: 0, useCore: true }
    }
    // 2 wide lateral butterfly wings
    const leftWing = Math.hypot((nx + 0.44) * 1.05, (ny + 0.04) * 1.38)
    const rightWing = Math.hypot((nx - 0.44) * 1.05, (ny + 0.04) * 1.38)
    // Top dorsal sepal
    const topSepal = Math.hypot(nx * 1.48, (ny + 0.52) * 1.12)
    // 2 lower sepals
    const botLeft = Math.hypot((nx + 0.30) * 1.45, (ny - 0.46) * 1.25)
    const botRight = Math.hypot((nx - 0.30) * 1.45, (ny - 0.46) * 1.25)
    const best = Math.min(leftWing, rightWing, topSepal, botLeft, botRight)
    if (best > 0.52) return { inside: false, shade: 0, ring: 0, useCore: false }
    const edge = 1 - best / 0.52
    const vein = 0.5 + 0.5 * Math.cos(theta * 9 + seed)
    const shade = Math.max(0.1, Math.min(0.98, 0.16 + (1 - edge) * 0.54 + vein * 0.22))
    return { inside: true, shade, ring: Math.min(5, Math.floor(normR * 5)), useCore: false }
  }

  if (shape === 'cherry-blossom') {
    // Iconic 5 heart-notched sakura petals with warm golden-blush stamen center
    if (normR < 0.22) {
      const stamen = 0.5 + 0.5 * Math.cos(10 * theta + seed)
      return { inside: true, shade: 0.3 + stamen * 0.65, ring: 0, useCore: true }
    }
    const petals = 5
    const a = petals * theta + seed
    const lobe = 0.5 + 0.5 * Math.cos(a)
    // Characteristic sakura cleft notch right at the outer tip of each petal
    const tipNotch = 1 - 0.16 * Math.pow(Math.max(0, Math.cos(a)), 10)
    const maxR = (0.34 + 0.70 * Math.pow(lobe, 0.75)) * tipNotch
    if (normR > maxR) return { inside: false, shade: 0, ring: 0, useCore: false }
    const petalFade = (normR - 0.2) / Math.max(0.15, maxR - 0.2)
    const shade = Math.max(0.12, Math.min(0.98, 0.22 + petalFade * 0.56 + lobe * 0.2))
    return { inside: true, shade, ring: Math.min(5, Math.floor(normR * 5)), useCore: false }
  }

  if (shape === 'hydrangea') {
    // Lush spherical hydrangea dome composed of 7 overlapping 4-petal star florets
    const nx = rx / radius
    const ny = ry / radius
    if (normR > 1.06) return { inside: false, shade: 0, ring: 0, useCore: false }
    let bestD = 99
    let bestWave = 0
    let floretCenter = false
    for (let f = 0; f < 7; f++) {
      const fx = f === 0 ? 0 : Math.cos((f - 1) * (Math.PI / 3) + seed * 0.5) * 0.52
      const fy = f === 0 ? 0 : Math.sin((f - 1) * (Math.PI / 3) + seed * 0.5) * 0.52
      const dx = nx - fx
      const dy = ny - fy
      const d = Math.hypot(dx, dy)
      const fa = Math.atan2(dy, dx)
      const fWave = 0.5 + 0.5 * Math.cos(4 * fa + seed + f * 0.7)
      const fMax = 0.26 + 0.24 * Math.pow(fWave, 0.75)
      if (d <= fMax && d < bestD) {
        bestD = d
        bestWave = fWave
        floretCenter = d < 0.09
      }
    }
    if (bestD > 10) return { inside: false, shade: 0, ring: 0, useCore: false }
    const shade = floretCenter
      ? 0.92
      : Math.max(0.12, Math.min(0.98, 0.16 + bestWave * 0.44 + (bestD / 0.5) * 0.34))
    return { inside: true, shade, ring: Math.min(5, Math.floor(normR * 5)), useCore: floretCenter }
  }

  if (shape === 'bougainvillea') {
    // 3 papery triangular-heart bougainvillea bracts surrounding tiny pearl-white florets
    if (normR < 0.20) {
      const floret = 0.5 + 0.5 * Math.cos(3 * theta + seed + 1.0)
      return { inside: true, shade: 0.48 + floret * 0.5, ring: 0, useCore: true }
    }
    const bracts = 3
    const a = bracts * theta + seed
    const lobe = 0.5 + 0.5 * Math.cos(a)
    // Broad papery heart-ovate bract tapering gently toward the outer tip
    const maxR = 0.24 + 0.82 * Math.pow(lobe, 0.68)
    if (normR > maxR) return { inside: false, shade: 0, ring: 0, useCore: false }
    // Subtle central midrib vein + papery edge sheen
    const vein = Math.pow(Math.max(0, Math.cos(a)), 6) * 0.22
    const edge = (normR - 0.18) / Math.max(0.15, maxR - 0.18)
    const shade = Math.max(0.10, Math.min(0.98, 0.18 + edge * 0.48 + lobe * 0.18 + vein))
    return { inside: true, shade, ring: Math.min(5, Math.floor(normR * 5)), useCore: false }
  }

  if (shape === 'peony') {
    // Cloud-like multi-ruffled layered peony petals
    const lobes = normR < 0.4 ? 7 : 9
    const twist = normR * 2.1 + seed
    const wave = 0.5 + 0.5 * Math.cos(lobes * theta + twist)
    const maxR = 0.88 + 0.16 * Math.pow(wave, 0.5)
    if (normR > maxR) return { inside: false, shade: 0, ring: 0, useCore: false }
    const ringCoord = normR * 6.0 + 0.4 * Math.sin(lobes * theta + twist)
    const ringFrac = ringCoord - Math.floor(ringCoord)
    const ridge = Math.pow(Math.sin(ringFrac * Math.PI), 0.65)
    const shade = Math.max(0.1, Math.min(0.98, 0.16 + ridge * 0.54 + normR * 0.24))
    return { inside: true, shade, ring: Math.min(5, Math.floor(ringCoord)), useCore: false }
  }

  // Default: 'rose' (Crimson, Yellow, Midnight Dark)
  const lobes = normR < 0.42 ? 5 : 6
  const spiralTwist = normR * 2.8 + seed
  const petalWave = 0.5 + 0.5 * Math.cos(lobes * theta + spiralTwist)
  const maxR = 0.86 + 0.16 * Math.pow(petalWave, 0.6)
  if (normR > maxR) return { inside: false, shade: 0, ring: 0, useCore: false }
  const ringCoord = normR * 5.0 + 0.32 * Math.sin(lobes * theta + spiralTwist)
  const ringIndex = Math.min(5, Math.floor(ringCoord))
  const ringFrac = ringCoord - Math.floor(ringCoord)
  const ridge = Math.pow(Math.sin(ringFrac * Math.PI), 0.72)
  const directional = Math.cos(theta + 2.2) * 0.15
  const coreGlow = normR < 0.22 ? 0.22 : 0
  if (normR > 0.78 && ridge < 0.24 && (gx + gy) % 2 === 0) {
    return { inside: false, shade: 0, ring: 0, useCore: false }
  }
  const shade = Math.max(
    0.06,
    Math.min(0.98, 0.12 + ridge * 0.56 + normR * 0.18 + directional + coreGlow),
  )
  return { inside: true, shade, ring: ringIndex, useCore: false }
}

export function buildBouquetCells(theme: DailyFlowerTheme = dailyThemes[0]!): {
  cells: PetalCell[]
  roseCells: PetalCell[][]
  drifting: DriftingPetal[]
} {
  const cells: PetalCell[] = []
  const roseCells: PetalCell[][] = roseSpecs.map(() => [])
  const langCursors = new Int32Array(languages.length)
  const graphemeCursors = new Int32Array(languages.length)

  function nextMessageFor(langIdx: number): number {
    const list = languageToMessageIndices[langIdx]!
    const pos = langCursors[langIdx]!
    langCursors[langIdx] = pos + 1
    return list[pos % list.length]!
  }

  function nextGraphemeFor(langIdx: number): string {
    const list = languageGraphemes[langIdx]!
    const pos = graphemeCursors[langIdx]!
    graphemeCursors[langIdx] = pos + 1
    return list[pos % list.length]!
  }

  // 1. Clean curved stems converging at the ribbon waist
  const tieX = 0.04
  const tieY = 0.56
  const stemStarts: readonly [number, number][] = [
    [-0.40, 0.08], [-0.22, 0.20], [-0.03, 0.16], [0.12, 0.26], [0.30, 0.24], [0.40, 0.10],
  ]
  stemStarts.forEach(([sx, sy], si) => {
    const endX = tieX + (sx - tieX) * -0.32 + (si - 2.5) * 0.024
    const endY = 0.90 + (si % 3) * 0.022
    const steps = 28
    for (let k = 0; k <= steps; k++) {
      const t = k / steps
      const mt = 1 - t
      const cx = tieX + (sx - tieX) * 0.08
      const x = mt * mt * sx + 2 * mt * t * cx + t * t * endX
      const y = mt * mt * sy + 2 * mt * t * tieY + t * t * endY
      const dx = 2 * mt * (cx - sx) + 2 * t * (endX - cx)
      const dy = 2 * mt * (tieY - sy) + 2 * t * (endY - tieY)
      const shade = 0.26 + (Math.sin(t * 8 + si) * 0.5 + 0.5) * 0.54
      const langIdx = (si * 19 + k) % languages.length
      cells.push({
        x, y, rx: 0, ry: 0,
        kind: 'stem',
        roseIndex: -1,
        ring: 0,
        shade,
        color: pickPaletteColor(theme.foliage, shade),
        glyph: Math.abs(dx) < 0.12 ? '│' : dx > 0 ? '╲' : '╱',
        isNonLatin: false,
        angle: clampUpright(Math.atan2(dy, dx)),
        phase: si * 0.9 + t * 2.2,
        lodTier: k % 5 === 0 ? 1 : 2,
        messageIndex: nextMessageFor(langIdx),
        languageIndex: langIdx,
      })
    }
  })

  // 2. Sculpted veined leaves tucked behind the bloom dome
  const leafSpecs: readonly [number, number, number, number][] = [
    [-0.48, -0.32, -2.55, 0.25],
    [-0.54, -0.02, -2.95, 0.24],
    [-0.40, 0.24, 2.55, 0.23],
    [-0.27, -0.55, -2.05, 0.22],
    [-0.06, -0.57, -1.65, 0.21],
    [0.24, -0.57, -1.15, 0.22],
    [0.48, -0.49, -0.65, 0.23],
    [0.58, -0.29, -0.25, 0.23],
    [0.54, 0.02, 0.18, 0.24],
    [0.42, 0.22, 0.62, 0.22],
    [0.30, 0.34, 0.95, 0.20],
    [-0.27, 0.34, 2.25, 0.20],
  ]
  leafSpecs.forEach(([lx, ly, rot, len], li) => {
    const cos = Math.cos(rot)
    const sin = Math.sin(rot)
    for (let u = 0; u <= 8; u++) {
      const tu = u / 8
      const halfW = Math.sin(tu * Math.PI) * len * 0.34
      const cols = Math.max(1, Math.round(halfW / 0.026) * 2 + 1)
      for (let v = 0; v < cols; v++) {
        const tv = cols === 1 ? 0 : (v / (cols - 1)) * 2 - 1
        const localX = (tu - 0.08) * len
        const localY = tv * halfW
        const x = lx + localX * cos - localY * sin
        const y = ly + localX * sin + localY * cos
        const vein = Math.abs(tv) < 0.18
        const shade = Math.min(0.95, vein ? 0.84 : 0.22 + (1 - Math.abs(tv)) * 0.44 + tu * 0.18)
        const langIdx = (li * 13 + u * 3 + v) % languages.length
        cells.push({
          x, y, rx: 0, ry: 0,
          kind: 'leaf',
          roseIndex: -1,
          ring: 0,
          shade,
          color: pickPaletteColor(theme.foliage, shade),
          glyph: vein ? '─' : nextGraphemeFor(langIdx),
          isNonLatin: !vein && languageIsNonLatin[langIdx]!,
          angle: clampUpright(rot),
          phase: li * 0.7 + tu * 1.5,
          lodTier: (u + v) % 5 === 0 ? 1 : 2,
          messageIndex: nextMessageFor(langIdx),
          languageIndex: langIdx,
        })
      }
    }
  })

  // 3. 12 sculpted multilingual ASCII blooms in today's botanical shape
  const drawOrder = [2, 3, 6, 4, 8, 10, 11, 5, 9, 7, 1, 0]
  let globalLangCursor = 0
  const gridStep = theme.shape === 'spider-lily' ? 0.0255 : 0.0285

  for (const rIdx of drawOrder) {
    const spec = roseSpecs[rIdx]!
    const palette = theme.palettes[spec.color % theme.palettes.length]!
    const corePal = theme.corePalette ?? palette
    const halfSpan = Math.ceil((spec.radius * 1.1) / gridStep)

    for (let gy = -halfSpan; gy <= halfSpan; gy++) {
      const ry = gy * gridStep
      const rowLangIdx = (rIdx + (gy + halfSpan) * 4) % languages.length
      for (let gx = -halfSpan; gx <= halfSpan; gx++) {
        const rx = gx * gridStep
        const sample = sampleFlowerShape(theme.shape, rx, ry, spec.radius, spec.seed, gx, gy)
        if (!sample.inside) continue

        const theta = Math.atan2(ry, rx)
        const normR = Math.hypot(rx, ry) / spec.radius

        const usePrimary = (gy + halfSpan) % 3 === 0
        const langIdx = usePrimary
          ? rIdx
          : ((gx + halfSpan) % 5 === 0 ? (globalLangCursor++ % languages.length) : rowLangIdx)
        const messageIndex = nextMessageFor(langIdx)
        const glyph = nextGraphemeFor(langIdx)
        const color = pickPaletteColor(sample.useCore ? corePal : palette, sample.shade)

        const lodTier =
          (gx % 3 === 0 && gy % 3 === 0) ? 0 :
          (gx % 2 === 0 && gy % 2 === 0) ? 1 : 2

        const cell: PetalCell = {
          x: spec.x + rx,
          y: spec.y + ry,
          rx,
          ry,
          kind: 'rose',
          roseIndex: rIdx,
          ring: sample.ring,
          shade: sample.shade,
          color,
          glyph,
          isNonLatin: languageIsNonLatin[langIdx]!,
          angle: clampUpright(theta + Math.PI * 0.5),
          phase: spec.seed + normR * 3.0 + theta * 0.5,
          lodTier,
          messageIndex,
          languageIndex: langIdx,
        }
        cells.push(cell)
        roseCells[rIdx]!.push(cell)
      }
    }
  }

  // 4. Sculpted ribbon bow at the bouquet waist
  for (let side = -1; side <= 1; side += 2) {
    for (let i = 0; i < 24; i++) {
      const t = (i / 24) * Math.PI * 2
      const lx = tieX + side * (0.115 + Math.cos(t) * 0.115)
      const ly = tieY + Math.sin(t) * 0.066 + side * 0.01 * Math.cos(t)
      const shade = 0.28 + (Math.sin(t) * 0.5 + 0.5) * 0.65
      const langIdx = (i + (side > 0 ? 0 : 3)) % 6
      cells.push({
        x: lx, y: ly, rx: 0, ry: 0,
        kind: 'ribbon',
        roseIndex: -1,
        ring: 1,
        shade,
        color: pickPaletteColor(theme.ribbon, shade),
        glyph: nextGraphemeFor(langIdx),
        isNonLatin: languageIsNonLatin[langIdx]!,
        angle: clampUpright(t + Math.PI * 0.5),
        phase: i * 0.3,
        lodTier: i % 4 === 0 ? 0 : 2,
        messageIndex: nextMessageFor(langIdx),
        languageIndex: langIdx,
      })
    }
    for (let i = 0; i < 18; i++) {
      const t = i / 17
      const tx = tieX + side * (0.04 + t * 0.15 + Math.sin(t * 4.0) * 0.024)
      const ty = tieY + 0.02 + t * 0.34
      const shade = 0.3 + (1 - t) * 0.54
      const langIdx = (i * 5 + (side > 0 ? 1 : 2)) % languages.length
      cells.push({
        x: tx, y: ty, rx: 0, ry: 0,
        kind: 'ribbon',
        roseIndex: -1,
        ring: 1,
        shade,
        color: pickPaletteColor(theme.ribbon, shade),
        glyph: nextGraphemeFor(langIdx),
        isNonLatin: languageIsNonLatin[langIdx]!,
        angle: clampUpright(side * 0.35),
        phase: t * 3.0,
        lodTier: i % 4 === 0 ? 1 : 2,
        messageIndex: nextMessageFor(langIdx),
        languageIndex: langIdx,
      })
    }
  }
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2
    cells.push({
      x: tieX + Math.cos(a) * 0.02,
      y: tieY + Math.sin(a) * 0.016,
      rx: 0, ry: 0,
      kind: 'ribbon',
      roseIndex: -1,
      ring: 0,
      shade: 0.9,
      color: theme.ribbon[3],
      glyph: '♥',
      isNonLatin: false,
      angle: 0,
      phase: i,
      lodTier: 0,
      messageIndex: nextMessageFor(0),
      languageIndex: 0,
    })
  }

  // 5. Subtle floating multilingual ambient wisps
  const driftingSpecs: readonly [number, number, number, number, number, number, number, number][] = [
    [8, 20, 10, 16, 0.65, 0.95, 0, -5],
    [43, 13, 86, 13, 1.0, 0.85, 2, 10],
    [5, 62, 7, 39, 0.85, 1.0, 1, -11],
    [46, 68, 90, 36, 1.15, 0.92, 3, 8],
    [13, 86, 12, 86, 0.75, 0.95, 4, -7],
    [40, 92, 84, 86, 0.95, 0.88, 5, 11],
  ]
  const drifting: DriftingPetal[] = driftingSpecs.map(([x, y, phoneX, phoneY, depth, size, colorIdx, angle], i) => {
    const lang = languages[i]!
    return {
      x, y, phoneX, phoneY, depth, size,
      color: theme.palettes[colorIdx % theme.palettes.length]![2],
      phrase: lang.phrase,
      angle,
      phase: i * 1.4,
    }
  })

  return { cells, roseCells, drifting }
}

export function getLanguage(cell: PetalCell): Language {
  return messages[cell.messageIndex]!
}
