export type FlowerShape =
  | 'rose'
  | 'spider-lily'
  | 'sunflower'
  | 'orchid'
  | 'peony'
  | 'cherry-blossom'
  | 'hydrangea'
  | 'bougainvillea'

export interface DailyFlowerTheme {
  readonly id: string
  readonly day: number // 0 = Sunday .. 6 = Saturday, -1 for special dates
  readonly shortDay: string
  readonly dayName: string
  readonly flowerName: string
  readonly specialDate?: readonly [number, number] // [month 1-12, day 1-31]
  readonly occasion?: string
  readonly shape: FlowerShape
  readonly palettes: readonly (readonly [string, string, string, string])[]
  readonly corePalette?: readonly [string, string, string, string] // e.g., sunflower disc / orchid lip
  readonly foliage: readonly [string, string, string, string]
  readonly ribbon: readonly [string, string, string, string]
  readonly petalTones: readonly string[]
  readonly emberTones: readonly string[]
  readonly readerInks: readonly string[]
  readonly css: {
    readonly paper: string
    readonly bgTop: string
    readonly bgMid: string
    readonly bgBot: string
    readonly accent: string
    readonly accentSoft: string
    readonly titleGrad: string
    readonly auroraA: string
    readonly auroraB: string
    readonly auraRgba0: string
    readonly auraRgba1: string
    readonly ringA: string
    readonly ringB: string
    readonly comet: string
  }
}

export const dailyThemes: readonly DailyFlowerTheme[] = [
  // 0 · Sunday — Classic Crimson Roses
  {
    id: 'sun',
    day: 0,
    shortDay: 'S',
    dayName: 'Sunday',
    flowerName: 'Crimson Roses',
    shape: 'rose',
    palettes: [
      ['#4f081a', '#a81135', '#e62952', '#ff9eb5'],
      ['#590b1d', '#bd173c', '#f03e65', '#ffb3c4'],
      ['#420615', '#910d2c', '#d11f48', '#ff8da8'],
      ['#610d20', '#cc1b42', '#ff476f', '#ffc2d1'],
      ['#52091b', '#b31438', '#e83159', '#ffa8bd'],
      ['#470717', '#9c0f30', '#db234c', '#ff94ae'],
    ],
    foliage: ['#0d2e26', '#185444', '#2a7d65', '#5eb89b'],
    ribbon: ['#5e091d', '#b8143a', '#f0325d', '#ffb3c4'],
    petalTones: ['#d61f4a', '#a81135', '#ff5c82', '#7a0d27', '#f03e65'],
    emberTones: ['#ff85a1', '#ffb3c4', '#ff476f', '#ffe0e8'],
    readerInks: ['#ff5c82', '#ff85a1', '#f03e65', '#ffa8bd', '#e62952', '#ff7096'],
    css: {
      paper: '#08060a',
      bgTop: '#140910',
      bgMid: '#09060b',
      bgBot: '#060408',
      accent: '#e62952',
      accentSoft: '#ff85a1',
      titleGrad: 'linear-gradient(115deg, #ff476f 0%, #e62952 52%, #ffb3c4 100%)',
      auroraA: 'rgba(214, 30, 74, 0.20)',
      auroraB: 'rgba(148, 16, 48, 0.14)',
      auraRgba0: 'rgba(255, 71, 111, 0.17)',
      auraRgba1: 'rgba(214, 30, 74, 0.07)',
      ringA: '#e62952',
      ringB: '#ff85a1',
      comet: '#ffc2d1',
    },
  },
  // 1 · Monday — Red Spider Lilies
  {
    id: 'mon',
    day: 1,
    shortDay: 'M',
    dayName: 'Monday',
    flowerName: 'Spider Lilies',
    shape: 'spider-lily',
    palettes: [
      ['#5c0b12', '#c41e2e', '#f0444f', '#ffb0a8'],
      ['#691018', '#d62839', '#ff575f', '#ffc2ba'],
      ['#4d090f', '#ab1826', '#de3542', '#ffa39b'],
      ['#6e1217', '#db2b39', '#ff5c5c', '#ffd0c7'],
      ['#570c14', '#ba1c2c', '#eb3f4b', '#ffaba3'],
      ['#4a080e', '#a31624', '#d62f3c', '#ff9c94'],
    ],
    corePalette: ['#6e1217', '#e83845', '#ff786b', '#ffe0d6'],
    foliage: ['#122b20', '#1f4f3b', '#337559', '#6aad8e'],
    ribbon: ['#5c0b12', '#c41e2e', '#f0444f', '#ffc2ba'],
    petalTones: ['#d62839', '#a31624', '#ff5c5c', '#7a1019', '#eb3f4b'],
    emberTones: ['#ff786b', '#ffc2ba', '#f0444f', '#ffe8e0'],
    readerInks: ['#ff5c5c', '#ff8c7a', '#f0444f', '#ffb0a8', '#e83845', '#ff786b'],
    css: {
      paper: '#080507',
      bgTop: '#16090b',
      bgMid: '#0a0607',
      bgBot: '#060405',
      accent: '#e83845',
      accentSoft: '#ff8c7a',
      titleGrad: 'linear-gradient(115deg, #ff5c5c 0%, #e83845 50%, #ffc2ba 100%)',
      auroraA: 'rgba(218, 40, 56, 0.19)',
      auroraB: 'rgba(130, 18, 28, 0.14)',
      auraRgba0: 'rgba(255, 92, 92, 0.16)',
      auraRgba1: 'rgba(214, 40, 57, 0.06)',
      ringA: '#e83845',
      ringB: '#ff9e8a',
      comet: '#ffd0c7',
    },
  },
  // 2 · Tuesday — Yellow Roses
  {
    id: 'tue',
    day: 2,
    shortDay: 'T',
    dayName: 'Tuesday',
    flowerName: 'Yellow Roses',
    shape: 'rose',
    palettes: [
      ['#5c3b09', '#b87d14', '#e8b339', '#ffe89e'],
      ['#66430c', '#c98b1a', '#f2c14e', '#fff0b8'],
      ['#4f3207', '#a36d10', '#d9a12b', '#ffe08a'],
      ['#6b470e', '#d19320', '#f7ca59', '#fff4cc'],
      ['#573808', '#b07612', '#e3ac34', '#ffe599'],
      ['#4a2f06', '#99660e', '#cf9825', '#ffdb80'],
    ],
    foliage: ['#162e1e', '#265236', '#3d7a53', '#74b38a'],
    ribbon: ['#66430c', '#c98b1a', '#f2c14e', '#fff0b8'],
    petalTones: ['#d9a12b', '#b87d14', '#f2c14e', '#8c5c0c', '#e8b339'],
    emberTones: ['#ffe08a', '#fff4cc', '#f2c14e', '#fff9e6'],
    readerInks: ['#f2c14e', '#ffe08a', '#e8b339', '#f7ca59', '#e5a93b', '#ffdb80'],
    css: {
      paper: '#090805',
      bgTop: '#161108',
      bgMid: '#0b0906',
      bgBot: '#070604',
      accent: '#e8b339',
      accentSoft: '#ffe08a',
      titleGrad: 'linear-gradient(115deg, #f7ca59 0%, #e5a93b 52%, #fff2c2 100%)',
      auroraA: 'rgba(224, 168, 46, 0.16)',
      auroraB: 'rgba(138, 92, 16, 0.13)',
      auraRgba0: 'rgba(242, 193, 78, 0.15)',
      auraRgba1: 'rgba(201, 139, 26, 0.06)',
      ringA: '#e8b339',
      ringB: '#ffe08a',
      comet: '#fff2c2',
    },
  },
  // 3 · Wednesday — Sunflowers
  {
    id: 'wed',
    day: 3,
    shortDay: 'W',
    dayName: 'Wednesday',
    flowerName: 'Sunflowers',
    shape: 'sunflower',
    palettes: [
      ['#6e4107', '#cf8911', '#f5b82e', '#ffea94'],
      ['#784809', '#de9616', '#ffc63d', '#fff0ad'],
      ['#613805', '#bd7a0e', '#eba924', '#ffe382'],
      ['#7d4c0a', '#e69f19', '#ffcf4d', '#fff3bd'],
      ['#693e06', '#c78210', '#f0b129', '#ffe78c'],
      ['#593404', '#b0710c', '#e09e1f', '#ffde78'],
    ],
    corePalette: ['#261408', '#4a2811', '#73411d', '#a66838'],
    foliage: ['#142b1a', '#234d2f', '#387549', '#6aa87b'],
    ribbon: ['#6e4107', '#cf8911', '#f5b82e', '#ffea94'],
    petalTones: ['#f5b82e', '#cf8911', '#ffc63d', '#9e6208', '#eba924'],
    emberTones: ['#ffea94', '#fff3bd', '#ffc63d', '#fffae0'],
    readerInks: ['#ffc63d', '#ffea94', '#f5b82e', '#ffcf4d', '#eba924', '#ffe382'],
    css: {
      paper: '#080705',
      bgTop: '#171107',
      bgMid: '#0a0805',
      bgBot: '#060504',
      accent: '#f5b82e',
      accentSoft: '#ffe382',
      titleGrad: 'linear-gradient(115deg, #ffcf4d 0%, #eba924 52%, #fff3bd 100%)',
      auroraA: 'rgba(235, 169, 36, 0.16)',
      auroraB: 'rgba(130, 74, 14, 0.14)',
      auraRgba0: 'rgba(255, 198, 61, 0.15)',
      auraRgba1: 'rgba(207, 137, 17, 0.06)',
      ringA: '#f5b82e',
      ringB: '#ffe382',
      comet: '#fff3bd',
    },
  },
  // 4 · Thursday — Velvet Orchids
  {
    id: 'thu',
    day: 4,
    shortDay: 'T',
    dayName: 'Thursday',
    flowerName: 'Velvet Orchids',
    shape: 'orchid',
    palettes: [
      ['#3b1a5e', '#7e43b8', '#b57eed', '#ebd6ff'],
      ['#46206e', '#8e52c9', '#c48ff7', '#f2e3ff'],
      ['#321552', '#6e36a6', '#a46edb', '#e3c7ff'],
      ['#4d2475', '#9a5cd4', '#ce9eff', '#f6ebff'],
      ['#3f1d63', '#8448bf', '#bc85f0', '#eedbff'],
      ['#2e134a', '#66309c', '#9a64d1', '#dec0ff'],
    ],
    corePalette: ['#5e1445', '#b8327e', '#e868a8', '#ffd6eb'],
    foliage: ['#0f2b29', '#1c524d', '#2f7a73', '#67b0a8'],
    ribbon: ['#46206e', '#8e52c9', '#c48ff7', '#f2e3ff'],
    petalTones: ['#b57eed', '#7e43b8', '#c48ff7', '#582987', '#a46edb'],
    emberTones: ['#ebd6ff', '#f6ebff', '#c48ff7', '#ffd6eb'],
    readerInks: ['#c48ff7', '#ebd6ff', '#b57eed', '#ce9eff', '#e868a8', '#d8b4fe'],
    css: {
      paper: '#08060c',
      bgTop: '#130b1c',
      bgMid: '#09070e',
      bgBot: '#060509',
      accent: '#b57eed',
      accentSoft: '#e3c7ff',
      titleGrad: 'linear-gradient(115deg, #ce9eff 0%, #a46edb 52%, #f2e3ff 100%)',
      auroraA: 'rgba(164, 110, 219, 0.18)',
      auroraB: 'rgba(104, 48, 156, 0.14)',
      auraRgba0: 'rgba(196, 143, 247, 0.16)',
      auraRgba1: 'rgba(126, 67, 184, 0.07)',
      ringA: '#b57eed',
      ringB: '#e3c7ff',
      comet: '#f2e3ff',
    },
  },
  // 5 · Friday — Midnight Dark Roses
  {
    id: 'fri',
    day: 5,
    shortDay: 'F',
    dayName: 'Friday',
    flowerName: 'Midnight Roses',
    shape: 'rose',
    palettes: [
      ['#240610', '#590d24', '#8f1d3e', '#d694a8'],
      ['#2b0813', '#66112b', '#9e2447', '#e0a6b7'],
      ['#1c040c', '#4a0a1d', '#7d1735', '#c98599'],
      ['#300916', '#701430', '#ab294e', '#e8b5c4'],
      ['#260711', '#5e0f27', '#941f41', '#db9bad'],
      ['#1f050d', '#4f0b20', '#821938', '#cf8ca0'],
    ],
    foliage: ['#0c1c1a', '#163632', '#26544e', '#4d827a'],
    ribbon: ['#2b0813', '#66112b', '#9e2447', '#e0a6b7'],
    petalTones: ['#66112b', '#4a0a1d', '#8f1d3e', '#360715', '#9e2447'],
    emberTones: ['#d694a8', '#e8b5c4', '#9e2447', '#f5d8e0'],
    readerInks: ['#d694a8', '#e8b5c4', '#c46c86', '#e0a6b7', '#b55572', '#f0c4d1'],
    css: {
      paper: '#060507',
      bgTop: '#12080d',
      bgMid: '#080508',
      bgBot: '#040305',
      accent: '#b84064',
      accentSoft: '#e0a6b7',
      titleGrad: 'linear-gradient(115deg, #c9597b 0%, #8f1d3e 48%, #ebd0d8 100%)',
      auroraA: 'rgba(138, 25, 58, 0.17)',
      auroraB: 'rgba(72, 12, 32, 0.15)',
      auraRgba0: 'rgba(184, 64, 100, 0.14)',
      auraRgba1: 'rgba(102, 17, 43, 0.06)',
      ringA: '#9e2447',
      ringB: '#d694a8',
      comet: '#e8b5c4',
    },
  },
  // 6 · Saturday — Blush Peonies
  {
    id: 'sat',
    day: 6,
    shortDay: 'S',
    dayName: 'Saturday',
    flowerName: 'Blush Peonies',
    shape: 'peony',
    palettes: [
      ['#5c1c36', '#b54a74', '#e882a9', '#ffdbe8'],
      ['#66213d', '#c45681', '#f294b7', '#ffe6ef'],
      ['#4f172d', '#a33e66', '#db729a', '#ffd1e2'],
      ['#6e2543', '#cf618c', '#fa9ec0', '#fff0f5'],
      ['#591b34', '#b04670', '#e37ca3', '#ffd6e5'],
      ['#4a152a', '#99395f', '#d16991', '#ffc9dd'],
    ],
    foliage: ['#122b24', '#214d40', '#367563', '#6eab99'],
    ribbon: ['#66213d', '#c45681', '#f294b7', '#ffe6ef'],
    petalTones: ['#e882a9', '#b54a74', '#f294b7', '#8a3154', '#db729a'],
    emberTones: ['#ffdbe8', '#fff0f5', '#f294b7', '#ffffff'],
    readerInks: ['#f294b7', '#ffdbe8', '#e882a9', '#fa9ec0', '#db729a', '#ffe6ef'],
    css: {
      paper: '#090609',
      bgTop: '#160c13',
      bgMid: '#0a070a',
      bgBot: '#060507',
      accent: '#e882a9',
      accentSoft: '#ffd1e2',
      titleGrad: 'linear-gradient(115deg, #fa9ec0 0%, #db729a 52%, #ffeef4 100%)',
      auroraA: 'rgba(224, 118, 160, 0.17)',
      auroraB: 'rgba(138, 49, 84, 0.13)',
      auraRgba0: 'rgba(242, 148, 183, 0.15)',
      auraRgba1: 'rgba(181, 74, 116, 0.06)',
      ringA: '#e882a9',
      ringB: '#ffd1e2',
      comet: '#ffe6ef',
    },
  },
]

export const specialThemes: readonly DailyFlowerTheme[] = [
  // Jan 1 (2003) — Her Birthday · Cherry Blossoms
  {
    id: 'jan-1',
    day: -1,
    shortDay: '1/1',
    dayName: 'Jan 1',
    flowerName: 'Cherry Blossoms',
    specialDate: [1, 1],
    occasion: 'Happy Birthday',
    shape: 'cherry-blossom',
    palettes: [
      ['#5c2038', '#c96b8e', '#f7adc8', '#fff0f6'],
      ['#66253e', '#d97a9d', '#ffbed6', '#fff5f9'],
      ['#4f1a30', '#b85c7e', '#eb9bb8', '#ffe8f0'],
      ['#6e2a45', '#e385a8', '#ffc7dc', '#ffffff'],
      ['#591f36', '#c46689', '#f2a5c1', '#ffedf4'],
      ['#4a182c', '#ad5576', '#e091ae', '#ffe3ed'],
    ],
    corePalette: ['#6e3818', '#d98a36', '#f7c86a', '#fff4cc'],
    foliage: ['#1c2620', '#33473b', '#4d6b59', '#82a38f'],
    ribbon: ['#66253e', '#d97a9d', '#ffbed6', '#fff5f9'],
    petalTones: ['#f7adc8', '#ffbed6', '#e385a8', '#fff0f6', '#d97a9d'],
    emberTones: ['#fff0f6', '#ffbed6', '#f7c86a', '#ffffff'],
    readerInks: ['#ffbed6', '#fff0f6', '#f7adc8', '#ffc7dc', '#e385a8', '#ffe3ed'],
    css: {
      paper: '#090608',
      bgTop: '#190e14',
      bgMid: '#0b070a',
      bgBot: '#060406',
      accent: '#f08db2',
      accentSoft: '#ffd1e2',
      titleGrad: 'linear-gradient(115deg, #ffc7dc 0%, #e385a8 50%, #fff5f9 100%)',
      auroraA: 'rgba(240, 141, 178, 0.18)',
      auroraB: 'rgba(156, 72, 106, 0.13)',
      auraRgba0: 'rgba(255, 190, 214, 0.16)',
      auraRgba1: 'rgba(217, 122, 157, 0.06)',
      ringA: '#f08db2',
      ringB: '#ffd1e2',
      comet: '#fff0f6',
    },
  },
  // May 18 (2005) — His Birthday · Blue Hydrangeas
  {
    id: 'may-18',
    day: -1,
    shortDay: '5/18',
    dayName: 'May 18',
    flowerName: 'Blue Hydrangeas',
    specialDate: [5, 18],
    occasion: 'Birthday',
    shape: 'hydrangea',
    palettes: [
      ['#1a2b5c', '#3b64b8', '#7ba4f0', '#dbe8ff'],
      ['#20336b', '#4673cc', '#8cb4fa', '#e6efff'],
      ['#16244f', '#3258a6', '#6c95e3', '#cfe0ff'],
      ['#243875', '#5280db', '#9ec2ff', '#edf4ff'],
      ['#1d2f63', '#406ac2', '#82abf5', '#e0ebff'],
      ['#142047', '#2d5099', '#638bd6', '#c7daff'],
    ],
    corePalette: ['#243875', '#6b8ce3', '#b8ccff', '#f2f6ff'],
    foliage: ['#0e2624', '#1b4744', '#2e6e69', '#61a39e'],
    ribbon: ['#20336b', '#4673cc', '#8cb4fa', '#e6efff'],
    petalTones: ['#7ba4f0', '#4673cc', '#9ec2ff', '#3258a6', '#8cb4fa'],
    emberTones: ['#dbe8ff', '#edf4ff', '#8cb4fa', '#ffffff'],
    readerInks: ['#8cb4fa', '#dbe8ff', '#7ba4f0', '#9ec2ff', '#6c95e3', '#e6efff'],
    css: {
      paper: '#06080d',
      bgTop: '#0b1224',
      bgMid: '#070a12',
      bgBot: '#05060a',
      accent: '#7ba4f0',
      accentSoft: '#c7daff',
      titleGrad: 'linear-gradient(115deg, #9ec2ff 0%, #638bd6 50%, #e6efff 100%)',
      auroraA: 'rgba(108, 149, 227, 0.18)',
      auroraB: 'rgba(45, 80, 153, 0.15)',
      auraRgba0: 'rgba(140, 180, 250, 0.16)',
      auraRgba1: 'rgba(70, 115, 204, 0.06)',
      ringA: '#7ba4f0',
      ringB: '#c7daff',
      comet: '#e6efff',
    },
  },
  // May 27 (2026) — The Day We Met · Blush Hydrangeas
  {
    id: 'may-27',
    day: -1,
    shortDay: '5/27',
    dayName: 'May 27',
    flowerName: 'Blush Hydrangeas',
    specialDate: [5, 27],
    occasion: 'The Day We Met',
    shape: 'hydrangea',
    palettes: [
      ['#3d1d4f', '#8b4fa8', '#cf96e8', '#f5e3ff'],
      ['#4a2052', '#a8599e', '#e3a1d8', '#fae8f7'],
      ['#331845', '#7b4499', '#be84db', '#eed9fa'],
      ['#522459', '#b865ab', '#edb0e2', '#fff0fc'],
      ['#421f54', '#9454ad', '#d69ce8', '#f7e6ff'],
      ['#2e163d', '#6e3d8c', '#b078cf', '#e8d1f5'],
    ],
    corePalette: ['#5c2046', '#c9649c', '#f5a6cf', '#ffe8f4'],
    foliage: ['#102624', '#1e4743', '#326e68', '#68a69f'],
    ribbon: ['#4a2052', '#a8599e', '#e3a1d8', '#fae8f7'],
    petalTones: ['#cf96e8', '#e3a1d8', '#a8599e', '#f5a6cf', '#be84db'],
    emberTones: ['#f5e3ff', '#fae8f7', '#e3a1d8', '#ffffff'],
    readerInks: ['#e3a1d8', '#f5e3ff', '#cf96e8', '#edb0e2', '#f5a6cf', '#fae8f7'],
    css: {
      paper: '#08060b',
      bgTop: '#160d1c',
      bgMid: '#09070d',
      bgBot: '#060408',
      accent: '#d69ce8',
      accentSoft: '#f5d4f0',
      titleGrad: 'linear-gradient(115deg, #edb0e2 0%, #b865ab 50%, #f5e3ff 100%)',
      auroraA: 'rgba(207, 150, 232, 0.18)',
      auroraB: 'rgba(139, 79, 168, 0.14)',
      auraRgba0: 'rgba(227, 161, 216, 0.16)',
      auraRgba1: 'rgba(168, 89, 158, 0.06)',
      ringA: '#d69ce8',
      ringB: '#f5d4f0',
      comet: '#fae8f7',
    },
  },
  // Jun 23 (2026) — The Day We Met Again · Bougainvillea
  {
    id: 'jun-23',
    day: -1,
    shortDay: '6/23',
    dayName: 'Jun 23',
    flowerName: 'Bougainvillea',
    specialDate: [6, 23],
    occasion: 'The Day We Met Again',
    shape: 'bougainvillea',
    palettes: [
      ['#520a33', '#b5196c', '#eb4b9a', '#ffc2e0'],
      ['#5e0e3c', '#c72279', '#f55ea9', '#ffd1e8'],
      ['#45082a', '#9e145d', '#d93d8a', '#ffb3d9'],
      ['#661142', '#d42983', '#ff6bb5', '#ffdbec'],
      ['#4d0a30', '#ad1766', '#e34493', '#ffbadc'],
      ['#3d0726', '#911155', '#cc3580', '#ffa6d1'],
    ],
    corePalette: ['#8a5c3b', '#e8d5b7', '#fff2dc', '#ffffff'],
    foliage: ['#122618', '#224a2e', '#387349', '#6da87e'],
    ribbon: ['#5e0e3c', '#c72279', '#f55ea9', '#ffd1e8'],
    petalTones: ['#eb4b9a', '#b5196c', '#ff6bb5', '#87104f', '#d93d8a'],
    emberTones: ['#ffc2e0', '#fff2dc', '#ff6bb5', '#ffffff'],
    readerInks: ['#ff6bb5', '#ffc2e0', '#eb4b9a', '#f55ea9', '#ffd1e8', '#ff94c9'],
    css: {
      paper: '#09050a',
      bgTop: '#1a0a16',
      bgMid: '#0b060c',
      bgBot: '#060307',
      accent: '#eb4b9a',
      accentSoft: '#ffc2e0',
      titleGrad: 'linear-gradient(115deg, #ff6bb5 0%, #d42983 50%, #ffdbe9 100%)',
      auroraA: 'rgba(212, 41, 131, 0.19)',
      auroraB: 'rgba(135, 16, 79, 0.14)',
      auraRgba0: 'rgba(255, 107, 181, 0.16)',
      auraRgba1: 'rgba(181, 25, 108, 0.07)',
      ringA: '#eb4b9a',
      ringB: '#ffc2e0',
      comet: '#ffdbec',
    },
  },
]

export const allThemes: readonly DailyFlowerTheme[] = [...dailyThemes, ...specialThemes]

export function getInitialTheme(): DailyFlowerTheme {
  if (typeof location !== 'undefined') {
    const params = new URLSearchParams(location.search)
    const dateParam = params.get('date')
    if (dateParam) {
      const match = specialThemes.find(t => t.id === dateParam || t.shortDay === dateParam)
      if (match) return match
    }
    const dayParam = params.get('day')
    if (dayParam !== null) {
      const n = Number(dayParam)
      if (Number.isInteger(n) && n >= 0 && n <= 6) return dailyThemes[n]!
    }
  }
  const now = new Date()
  const month = now.getMonth() + 1
  const date = now.getDate()
  const special = specialThemes.find(
    t => t.specialDate && t.specialDate[0] === month && t.specialDate[1] === date,
  )
  return special ?? dailyThemes[now.getDay()]!
}
