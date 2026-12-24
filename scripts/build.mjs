// Renders the README panel to assets/hero.svg. Run: pnpm install, then pnpm build
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import opentype from 'opentype.js'
import { C, Grid, doc, film, flip, rng, scroll, sprite } from './dots.mjs'

const root = new URL('../', import.meta.url)

// Edit the words here. README.md repeats them in the image's alt text.
const NAME = 'fathoni.tr'
const ABOUT = ['I build small interactive things for', 'the web, game, n sometimes robots.']

// Natural Earth 110m land (public domain), one character per 2 degrees.
const LAND = readFileSync(new URL('land.txt', import.meta.url), 'utf8').trim().split(/\r?\n/)
const RAD = Math.PI / 180
const mod = (n, m) => ((n % m) + m) % m
const range = (n, fn) => Array.from({ length: n }, (_, i) => fn(i, n))

function land(lon, lat) {
  const row = LAND[Math.min(89, Math.max(0, Math.floor((90 - lat) / 2)))]
  return row[Math.floor(mod(lon + 180, 360) / 2)] === '#'
}

// Orthographic globe, lit from the upper left.
function globe(g, cx, cy, R, lon0, lat0) {
  const s0 = Math.sin(lat0 * RAD), c0 = Math.cos(lat0 * RAD)
  return g.each((px, py) => {
    const x = (px - cx) / R, y = (cy - py) / R, r2 = x * x + y * y
    if (r2 > 1) return
    const z = Math.sqrt(1 - r2)
    const lat = Math.asin(y * c0 + z * s0) / RAD
    const lon = lon0 + Math.atan2(x, z * c0 - y * s0) / RAD
    const light = -0.55 * x + 0.5 * y + 0.67 * z
    if (land(lon, lat)) return light > 0.42 ? 2 : 1
    if (Math.sqrt(r2) * R > R - 1) return light > 0.3 ? 2 : 1
    return 0
  })
}

// Source Serif 4 (SIL OFL), drawn as outlines because SVG images cannot load fonts.
const face = (file) => {
  const b = readFileSync(new URL('fonts/' + file, import.meta.url))
  return opentype.parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength))
}
function write(font, text, x, y, size, fill, tracking = 0) {
  const d = font.getPath(text, x, y, size, { kerning: true, letterSpacing: tracking }).toPathData(1)
  return `<path fill="${fill}" d="${d}"/>`
}

// ---------------------------------------------------------------- daruma

const PAL = {
  o: '#7c0909', r: '#a3080c', R: '#ca1a1d', K: '#141412', W: '#f4f1e8', w: '#cfc9ba',
  O: '#d98a16', P: '#000000', C: '#8f1230', G: '#a49a9c', Y: '#d98a16', L: '#ffd94a',
  N: '#ca1a1d', M: '#3d3d4a', H: '#9fd8ee',
  // The two lower bands of the body. They only differ from the rest in the ghost.
  A: '#a3080c', B: '#a3080c',
  // Space suit: white parts and their edge. Wood: the cut rim and the hollow.
  X: '#f3f1f4', q: '#6a6794', E: '#ffdca0', D: '#47200a',
}
// The sprite takes its colours from CSS variables, so another body colour needs no new drawing.
const vars = (pal) => Object.entries(pal).map(([k, c]) => `--${k}:${c}`).join(';')
const SPRITE = Object.fromEntries(Object.keys(PAL).map((k) => [k, `var(--${k})`]))
const solid = (c) => Object.fromEntries(Object.keys(PAL).map((k) => [k, c]))
const SKINS = {
  blue: { R: '#2f9be6', r: '#1f71b0', o: '#124a78' },
  pink: { R: '#ee66a6', r: '#bd3f7c', o: '#7f2350' },
  purple: { R: '#9a62e0', r: '#7040ae', o: '#46237a' },
  green: { R: '#45b873', r: '#2c864f', o: '#185230' },
  gold: { R: '#f6c62f', r: '#d29a14', o: '#8a5a08', Y: '#ca1a1d' },
  // The pale edge keeps black apart from the background.
  black: { R: '#2a2a33', r: '#1f1f26', o: '#77778a', Y: '#55555f' },
  orange: { R: '#f0801f', r: '#c05f12', o: '#7d3a08', Y: '#ffcf7a' },
  // A lilac white with red seams for the space suit, and a blue white for the ghost.
  astro: { R: '#eceaf0', r: '#b9b5cc', o: '#6a6794', Y: '#ca1a1d' },
  spirit: { R: '#e0f0fb', r: '#c6e0f2', A: '#a4d0ee', B: '#7dbbe4', o: '#4f8fbd', Y: '#8fc3e4',
    // The face too, so nothing black or orange is left on it.
    W: '#f4faff', K: '#3b7cab', O: '#93c9ea', P: '#1f5580', C: '#3b7cab', G: '#b4d8ee' },
  flash: solid('#e6f6ff'),
  ghost1: solid('#6b4399'), ghost2: solid('#462d66'), ghost3: solid('#2c2040'),
}

// Left half of the face; the right half is its mirror.
const FACE = [
  '....WWWWWWWWWW',
  '..WKKKKWWWWWWW',
  '.WKKKKKKKWWWWW',
  '.WKKKKKKKKKWWW',
  'WWKKKOOOKKKKWW',
  'WWKKOOOOOOKKKW',
  'WWKOOWWWWOOKKW',
  'WWKOWWWPPPOOWW',
  'WWOOWWWPPPWOWW',
  'WWOOWWWPPPWOWG',
  'WKKOOWWWWWOOGG',
  'KKKKOOOOOOOCGG',
  'KKWKKWOOOWCCGG',
  'KKWKKWWWWWWWWW',
  '.KKWKKWWWCCCCC',
  '..KKWKKWCCWWWW',
  '....WWWWWWWWWW',
]

// Lit from the upper left, like the rest of the world. x and y count from the sprite's corner.
const lit = (x, y) => (-0.6 * ((x - 17.5) / 18) - 0.55 * ((y - 18) / 18) > -0.42 ? 'R' : 'r')

const N = 36
// Half the width of the body at row y.
const half = (y) => 17.9 * (1 - Math.abs((y - 18.5) / 18.6) ** 2.6) ** (1 / 2.6)
function daruma() {
  const rows = range(N, (y) => range(N, (x) => {
    const dx = x - 17.5, w = half(y)
    if (!(Math.abs(dx) < w)) return '.'
    if (Math.abs(dx) > w - 1.2 || y < 1 || y > 34) return 'o'
    return lit(x, y)
  }))
  FACE.forEach((h, j) => [...h, ...[...h].reverse()].forEach((c, i) => {
    if (c !== '.') rows[j + 5][i + 4] = c
  }))
  // Robe: gold folds on both sides of the belly.
  for (let y = 24; y < 34; y++)
    for (const [c, k] of [[5, 0.42], [9, 0.3], [13, 0.14]]) {
      const x = Math.round(c + (y - 24) * k)
      for (const i of [x, 35 - x]) if ('Rr'.includes(rows[y][i])) rows[y][i] = c === 9 ? 'o' : 'Y'
    }
  return rows.map((r) => r.join(''))
}

// Other faces, all made from the front view.
const paint = (rows, fn) => rows.map((r, y) => [...r].map((c, x) => fn(c, x, y) ?? c).join(''))
const inEye = (x, y) => y > 10 && y < 16 && ((x > 7 && x < 14) || (x > 21 && x < 28))
const lookLeft = (rows) => paint(rows, (c, x, y) => (y < 12 || y > 14 || x < 8 || x > 13 ? c : x < 11 ? 'P' : 'W'))
const blink = (rows) => paint(rows, (c, x, y) => (inEye(x, y) && 'WP'.includes(c) ? (y === 13 ? 'K' : 'O') : c))

const mirror = (x) => Math.min(x, 35 - x)
const dizzy = (rows) => paint(rows, (c, x, y) => {
  const i = mirror(x) - 8, j = y - 11
  return i < 0 || i > 5 || j < 0 || j > 4 || !'WP'.includes(c) ? c : i === j || i + j === 4 ? 'P' : 'W'
})
const wide = (rows) => paint(rows, (c, x, y) => {
  if (x > 15 && x < 20 && y > 17 && y < 22) return 'C'
  return inEye(x, y) && 'WP'.includes(c) ? (y > 11 && y < 14 && mirror(x) > 9 && mirror(x) < 12 ? 'P' : 'W') : c
})
const glow = (rows) => paint(rows, (c, x, y) => (inEye(x, y) && 'WP'.includes(c) ? 'L' : c))
// Draws a line around the face, for bodies that are as light as the face itself.
const LINED = ['astro', 'spirit']
const lined = (rows) => paint(rows, (c, x, y) => ('RrY'.includes(c) && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([i, j]) => /[WKPOCGL]/.test(rows[y + j]?.[x + i] ?? '')) ? 'o' : c))
// The ghost turns blue towards its foot. The bands meet in a checkered row.
const misty = (x, y) => {
  const d = y + (x + y) % 2 * 2
  return d > 31 ? 'B' : d > 25 ? 'A' : lit(x, y)
}
// Drawn instead of the face when it spins too fast to follow.
const smear = range(N, (y) => range(N, (x) => {
  const r = Math.hypot(x - 17.5, y - 17.5), a = mod(Math.atan2(y - 17.5, x - 17.5) / RAD, 360)
  if (r > 17.6) return '.'
  if (r > 16.4) return 'o'
  if (Math.abs(r - 12) < 1.4 && a < 150) return 'W'
  if (Math.abs(r - 12) < 1 && a > 190 && a < 310) return 'Y'
  if (Math.abs(r - 6) < 1 && a > 90 && a < 260) return 'W'
  return 'R'
}).join(''))

// Things to wear, on a canvas of their own that is centred on the body, which starts at (18, 18).
const BIG = 72
const wearable = (fn) => range(BIG, (y) => range(BIG, (x) => fn(mirror(x - 18), y - 18, x - 18) ?? '.').join(''))
const headband = (c, edge) => wearable((m, y) => (y < 2 || y > 4 || m < (y < 3 ? 8 : y < 4 ? 6 : 5) ? null : y === 4 ? edge : c))
const WEAR = {
  glasses: wearable((m, y, x) => {
    const lens = (n) => m >= 5 - n && m <= 15 + n && y >= 10 - n && y <= 17 + n && !((m < 6 || m > 14) && (y < 10 || y > 16)) && !(y > 16 && (m < 7 || m > 13))
    if (lens(0)) {
      const g = (x > 17 ? x - 20 : x - 5) + y - 10
      return y > 10 && y < 16 && (g === 6 || g === 7 || g === 9) ? 'W' : 'P'
    }
    if ((y === 12 || y === 13) && m > 0) return 'P'
    // A white rim keeps the black lenses apart from the black brows.
    return lens(1) ? 'W' : null
  }),
  // A clear glass dome on a white collar, with a small ear piece and a short antenna on each side.
  helmet: wearable((m, y, x) => {
    const r = Math.hypot(x - 17.5, y - 13.5), a = Math.atan2(y - 13.5, x - 17.5) / RAD
    if (m < -2 && m > -6 && y > 9 && y < 18) return y === 10 || y === 17 ? 'q' : y > 12 && y < 15 ? 'N' : 'X'
    if (m === -4 && y > 2 && y < 10) return 'q'
    if (m < -2 && m > -6 && y > -1 && y < 3) return 'C'
    if (y > 22 && y < 27) return m < 0 ? null : y === 23 || y === 26 || m === 0 ? 'q' : 'X'
    if (y > 22) return null
    if (r > 19.4 && r < 20.9) return a > -160 && a < -110 ? 'W' : 'H'
    return r > 16.6 && r < 17.9 && a > -152 && a < -128 ? 'W' : null
  }),
  lamp: wearable((m, y) => (m < -2 && m > -6 && y > -1 && y < 3 ? 'N' : null)),
  // The white triangle that ghosts wear on their forehead.
  cloth: wearable((m, y) => {
    const d = 17.5 - m, w = (y + 7) * 0.75
    if (y >= -6 && y < 6 && d < w) return d > w - 1.6 || y > 4 ? 'o' : 'W'
    return y > 0 && y < 5 && m > (y < 3 ? 6 : 4) ? (y % 3 === 1 ? 'o' : 'W') : null
  }),
  // Behind the body, so only the tips show.
  ears: wearable((m, y) => {
    const w = (y + 8) * 0.55, d = m - 7
    if (y < -8 || y > 9 || d < -w * 0.7 || d > w) return null
    return d < -w * 0.7 + 1.3 || d > w - 1.3 || y < -6 ? 'o' : y > -4 && d > -w * 0.7 + 2.5 && d < w - 2.5 ? 'W' : 'R'
  }),
  band: headband('L', 'O'),
  sash: headband('N', 'C'),
  // Hides everything below the eyes.
  mask: wearable((m, y) => (y < (m > 13 ? 14 : 16) || y > 22 || m < (y > 20 ? 2 : 1) ? null : y === 19 && m > 5 ? 'r' : 'M')),
  // Only the grip and guard show above the shoulder.
  katana: wearable((m, y, x) => {
    const along = x - 25 - (y + 2) * -0.8, d = Math.abs(along)
    if (y < -13 || y > 8) return null
    if (y > -5 && y < -2) return d < 5 ? 'O' : null
    return d < 2 ? (y < -4 ? (mod(y, 3) ? 'w' : 'M') : 'M') : null
  }),
  open: wearable((m, y) => {
    const top = -15 + ((17.5 - m) / 22) ** 2 * 9
    if (m > 16 && y >= -17 && y < 2) return y < -14 ? 'O' : y > -7 ? 'O' : (y - top) % 5 < 1 ? 'O' : 'W'
    if (m < -4 || y < top || y > -6) return null
    return y > -7.5 || Math.abs(m - 10) < 1 || Math.abs(m - 2) < 1 ? 'O' : y > top + 4 ? 'w' : 'W'
  }),
  closed: wearable((m, y) => {
    const d = 17.5 - m
    if (y < -17 || y > 1) return null
    if (d < 1) return 'O'
    return y > -15 && y < -2 && d < 1 + (y + 15) * 0.25 ? (y === -3 ? 'O' : d < 2 ? 'W' : 'w') : null
  }),
}
const BEHIND = ['ears', 'open', 'closed', 'katana']
const OUTFIT = { ninja: ['katana', 'sash', 'mask'], astro: ['helmet', 'lamp'] }

// Turns the body around its upright axis. At 180 degrees only the red back and its gold folds show.
function facing(rows, yaw) {
  if (!yaw) return rows
  return rows.map((row, y) => {
    const l = row.search(/[^.]/), w = 17.5 - l
    return [...row].map((c, x) => {
      const dx = x - 17.5
      if (c === '.' || Math.abs(dx) > w - 1.2 || y < 1 || y > 34) return c
      const a = Math.asin(dx / w) - yaw * RAD, front = Math.cos(a) > 0
      const red = lit(x, y)
      // Never sample the dark outline, or it would smear across the body.
      const from = w * Math.sin(a) * (front ? 1 : -1)
      if (Math.abs(from) > w - 2.5) return red
      const src = row[Math.round(17.5 + from)]
      return !src || 'Rr.'.includes(src) || (!front && y < 24) ? red : src
    }).join('')
  })
}

// Turns the sprite and redraws it on its own pixel grid, so edges stay square.
const S = 52
function turned(rows, deg, squash, size = S, scale = 1, shade = lit) {
  const half = rows.length / 2, body = size === S, pad = (S - N) / 2
  const c = Math.cos(deg * RAD), s = Math.sin(deg * RAD)
  const at = (x, y) => {
    const X = x - size / 2, Y = y - size / 2
    // Squash: shorter by that many pixels, and half as much wider.
    const u = (c * X + s * Y) / (1 + squash / N / 2) / scale, v = (c * Y - s * X) / (1 - squash / N) / scale
    return rows[Math.floor(v + half)]?.[Math.floor(u + half)] ?? '.'
  }
  const out = range(size, (y) => range(size, (x) => {
    const n = {}
    for (const i of [0.17, 0.5, 0.83]) for (const j of [0.17, 0.5, 0.83]) {
      const c = at(x + i, y + j), k = body && c === 'r' ? 'R' : c
      n[k] = (n[k] || 0) + 1
    }
    const top = Object.entries(n).sort((a, b) => b[1] - a[1])[0][0]
    // Shaded after turning, so the shadow stays on the side away from the light.
    return body && top === 'R' ? shade(x - pad, y - pad) : top
  }).join(''))
  // Rows of empty space below the lowest pixel: the sprite is dropped by this much to touch the ground.
  let gap = 0
  while (gap < size && !/[^.]/.test(out[size - 1 - gap])) gap++
  // When it shrinks it stays centred, because that only happens in the air.
  return { out, gap: scale < 1 ? pad : gap }
}

// Everything is tied to the road, which moves one cell (two sprite pixels) every STEP seconds.
// While the daruma touches the ground it is carried back with the road, never sliding on it;
// in the air it makes up that distance. Every move starts with a landing at x = 3 and ends in
// the air just before the next one, so moves can follow each other in any order.
const STEP = 0.06
// [lean, squash, face, distance moved forward over the road]
const LANDING = [[-6, 3], [-4, 5], [0, 5], [4, 3], [8, 1], [10, 0]]
const times = (n, pose) => Array(n).fill(pose)

function hop({ ground = LANDING, air = 18, height = 15, spin = 0, from = 3, to = 3, yaw = [0, 0] } = {}) {
  const x = (i) => from - 2 * Math.floor(i / 2) + Math.round(ground[i][3] ?? 0)
  const turning = yaw[0] !== yaw[1]
  return [
    ...ground.map(([deg, squash, face = ''], i) => ({ deg, squash, face, yaw: yaw[0], x: x(i), lift: 0, age: i, at: from })),
    ...range(air, (i) => {
      const t = (i + 1) / (air + 1), x0 = x(ground.length - 1)
      return {
        // Turns use 24 degree steps to keep the number of drawn poses small.
        deg: spin ? Math.round((10 + (spin - 16) * t) / 24) * 24 : turning ? 0 : Math.round((10 - 16 * t) / 2) * 2,
        squash: 0, face: '', yaw: Math.round((yaw[0] + (yaw[1] - yaw[0]) * t) / 30) * 30,
        x: Math.round(x0 + (to - x0) * t), lift: 4 * height * t * (1 - t), age: ground.length + i, at: from,
      }
    }),
  ]
}

// Lengths must be multiples of SLOT frames.
const SLOT = 12
const PAUSE = [
  [-6, 3], [-4, 5], [0, 3], [0, 0], ...times(5, [0, 0]), ...times(2, [0, 0, 'blink']), ...times(8, [0, 0, 'left']),
  ...times(2, [0, 0]), [0, 3], [0, 5], [0, 5], [4, 5], [4, 3], [8, 1], [10, 0],
]
// One full forward turn along the road. GIRTH is the distance the body covers in that turn, in
// sprite pixels, so it rolls over the ground instead of spinning on the spot.
// Each of the 30 poses lasts two frames and changes together with the road.
const GIRTH = 113, ROLLING = 60
const ROLL = [
  [-6, 3], [-4, 5], [0, 5], [0, 3], ...times(10, [0, 0]), ...times(3, [0, 0, 'blink']), ...times(11, [0, 0]), [0, 3], [0, 5], [0, 5], [4, 5], [8, 3], [10, 0],
  ...range(ROLLING, (i) => Math.floor(i / 2) + 1).map((n) => [n * 12, 0, '', (GIRTH * n) / 30]),
  ...[...times(2, [12, 0]), ...times(3, [0, 0]), ...times(2, [0, 5]), [4, 5], [8, 1], [10, 0]].map(([d, s]) => [d, s, '', GIRTH]),
]
const chase = hop({ from: -8 })
const HOP = hop()
const EXTRAS = {
  frontflip: hop({ air: 30, height: 25, spin: 360 }),
  // Shows its back for one hop, then turns to the front again.
  turn: [...hop({ yaw: [0, 180] }), ...hop({ yaw: [180, 360] })],
  highjump: hop({ air: 30, height: 30 }),
  // Stops, drifts back with the road, looks around, then catches up.
  pause: [...hop({ ground: PAUSE, air: 20, height: 18, to: -8 }), ...chase],
  // Drifts back, rolls forward along the road, then hops back into place.
  roll: hop({ ground: ROLL, air: 16, height: 14 }),
}

// ---------------------------------------------------------------- rare moves

// Effects are plain pixels in the sprite canvas. Cells are [x, y, width, height].
const bits = (cells, fill = C.paper) =>
  `<path fill="${fill}" d="${cells.map(([x, y, w = 1, h = 1]) => `M${Math.round(x)} ${Math.round(y)}h${w}v${h}h-${w}z`).join('')}"/>`
const star = (x, y, r = 2) => [[x - r, y, 2 * r + 1, 1], [x, y - r, 1, 2 * r + 1], ...(r > 2 ? [[x - 1, y - 1, 3, 3]] : [])]
// Stops short of the words, which end at x = -20.
const wind = (x, i, lift = 0) => bits(range(5, (k) => {
  const from = x - 8 - ((i * 5 + k * 11) % 24), left = Math.max(-20, Math.round(from))
  return [left, 20 + k * 7 - lift, Math.round(from + 10 + (k % 3) * 5) - left, 1]
}).filter(([, , w]) => w > 0))
// Streaks that circle the body and hug its round outline; the far side is hidden. Repeats every 9 frames.
const gust = (i) => bits(range(12, (k) => {
  // Narrow and thin at the head and the foot, wide and two pixels thick at the belly.
  const y = 15 + k * 3.1, r = 27 * Math.sqrt(1 - ((y - 32.5) / 18.5) ** 2), near = ((i / 9) * Math.PI + k * 1.9) % Math.PI
  const w = Math.round(3 + r * 0.45 * Math.sin(near))
  return [26 - r * Math.cos(near) - w / 2, y + 2 * Math.sin(near), w, k > 2 && k < 9 ? 2 : 1]
}))
// Dust thrown backwards from the point (x, 52) for as long as it lasts; i is the frame.
const spray = (x, i, power = 1) => bits(range(16, (k) => {
  const age = (i + k) % 8, v = 1 + ((k * 7) % 5) / 3
  return [x - age * v * 1.6, 50 - power * (age * (0.5 + ((k * 3) % 4) / 3) - 0.09 * age * age), age < 5 ? 2 : 1, age < 5 ? 2 : 1]
}).filter(([, y]) => y < 51))

const withFx = (frames, fn) => frames.map((f, i) => ({ ...f, ...fn(i, f) }))
const hold = (n, fn) => range(n, (i) => ({ deg: 0, squash: 0, face: '', yaw: 0, x: 3, lift: 0, age: 99, at: 3, ...fn(i) }))
const looks = (frames, skin, wear) => frames.map((f) => ({ ...f, skin, wear }))

const RARE = {
  // Hops ahead, freezes on landing, and stares while the road carries it back.
  // Nothing may drift past x = -36, or it would cover the words.
  skid: [
    ...hop({ air: 30, height: 18, to: 22 }),
    ...withFx(hop({ from: 22, ground: [[-6, 3], [0, 5], ...range(44, (i) => [0, 0, i > 25 && i < 29 ? 'blink' : 'wide']), [0, 5], [10, 0]], air: 24, height: 18 }),
      (i, f) => (i > 1 && i < 46 ? { stamp: [bits([[25, 0, 3, 8], [25, 10, 3, 3]]), f.x, i < 4 ? 3 : i < 6 ? 1 : 0] } : {})),
  ],
  // Spins around its upright axis, wrapped in streaks of wind.
  tornado: withFx(hop({ air: 54, height: 13, yaw: [0, 1440] }), (i, f) => {
    if (i < 4) return {}
    const x = f.x + (i < 6 ? 0 : Math.round(14 * Math.sin(((i - 5) / 55) * Math.PI)))
    return { x, stamp: [gust(i % 9), x, -Math.round(f.lift)] }
  }),
  // Winds up on the spot, shoots out of the frame, then stands on the road until it is carried back to its place.
  spindash: [
    ...hop().slice(0, 4),
    ...hold(24, (i) => ({ x: 0, ...(i < 12 ? { deg: Math.round((i * 8 + i * i * 2) / 24) * 24 } : { deg: (i % 4) * 90, face: 'smear' }), stamp: [spray(0, i % 8, i < 8 ? 0.6 : i < 16 ? 1.1 : 1.7), 16] })),
    ...hold(12, (i) => {
      const x = Math.round(0.56 * (i + 1) ** 2)
      return { x, deg: (i % 4) * 90, face: 'smear', fx: wind(x, i), stamp: [spray(0, i % 8, 1.7), x + 14] }
    }),
    // About a second of empty road before it comes back into view.
    ...hold(32, () => ({ hide: true })),
    ...hop({ from: 74, ground: [...range(68, (i) => [0, 0, i > 36 && i < 40 ? 'blink' : '']), [0, 3], [0, 5], [4, 3], [10, 0]], air: 24, height: 18 }),
  ],
  // Spins forward, then sits dazed with crosses for eyes while the road carries it back.
  dizzy: [
    ...hop({ air: 30, height: 18, yaw: [0, 720], to: 22 }),
    ...withFx(hop({ from: 22, ground: [[-6, 3], [0, 5], ...times(44, [0, 0, 'dizzy']), [0, 5], [10, 0]], air: 24, height: 18 }), (i, f) => (i > 1 && i < 46
      ? { fx: bits([0, 1, 2].flatMap((k) => star(Math.round(f.x + 26 + 15 * Math.cos(i * 0.2 + k * 2.1)), Math.round(10 + 3 * Math.sin(i * 0.2 + k * 2.1)))), PAL.L) } : {})),
  ],
}

// The look (colour and accessories) only changes in the air. This stops the build when a move breaks
// that rule, or does not start and end in plain red. A new frame field that alters the look belongs in lookOf.
const lookOf = (f) => JSON.stringify([f.skin, f.mix || 0, f.wear, f.wearAlpha ?? 1, f.tuck || 0, f.wipe, f.parasol, f.gap !== undefined, f.alpha ?? 1, !!f.shell])
function checkLook(name, move) {
  const plain = { lift: 0 }
  let last = plain
  for (const [i, f] of [...move, plain].entries()) {
    if (f.hide) continue
    if (lookOf(f) !== lookOf(last) && !(f.lift > 0 && last.lift > 0)) throw new Error(`${name}: the look changes on the ground at frame ${i}`)
    last = f
  }
}

const ease = (t) => {
  const u = Math.min(1, Math.max(0, t))
  return u * u * (3 - 2 * u)
}
// Every change of look happens in this jump: up, floating at the top while it changes, then down with
// the gravity of a plain hop. `fn` gets h, which is 0 when it reaches the top; it lands at h = hang + 13.
// It lands in its usual place, so a plain hop can follow. With the default hang it lasts 60 frames.
const HANG = 28, CLIMB = 14, TOP = 24
// `fall` is how long it takes to come down.
const soar = (fn, hang = HANG, fall = CLIMB) => {
  const air = hang + CLIMB + fall - 2
  const base = [...HOP.slice(0, LANDING.length), ...range(air, (r) => {
    const n = r + 1, left = air + 1 - n, up = Math.min(1, n / CLIMB, left / fall)
    return {
      squash: 0, face: '', yaw: 0, age: LANDING.length + r, at: 3, x: Math.round(-1 + (4 * n) / (air + 1)),
      deg: 2 * Math.round(n < CLIMB ? 5 * (1 - ease(n / CLIMB)) : -3 * (1 - ease(left / fall))),
      lift: TOP * (1 - (1 - up) ** 2) + (up < 1 ? 0 : 2 * Math.sin((Math.PI * (n - CLIMB)) / (hang - 1)) ** 2),
    }
  })]
  return withFx(base, (i, f) => fn(i - LANDING.length - CLIMB + 1, f))
}
const clamp = (n) => Math.min(100, Math.max(0, n))
const disc = (r) => bits(range(2 * r + 1, (j) => {
  const w = Math.floor(Math.sqrt(r * r + r * 0.6 - (j - r) ** 2))
  return [-w, j - r, 2 * w + 1, 1]
}), C.dot)
const heart = bits([[-2, 0, 2, 1], [1, 0, 2, 1], [-3, 1, 7, 2], [-2, 3, 5, 1], [-1, 4, 3, 1], [0, 5]], '#ee66a6')
// An upright beam opens over the body, covers the change, and closes again. The body never moves.
const beam = (h, f, before, after, [edge, mid]) => {
  const w = 2 * Math.round(21 * ease((h - 1) / 8) * (1 - ease((h - 14) / 9))), at = f.x + 26
  const pillar = (n, fill) => (n > 0 ? bits([[at - n, -27, 2 * n, 79]], fill) : '')
  return {
    ...(h < 11 ? before : after),
    fx: w > 0 ? bits([[at - w / 2 - 4, -27, 1, 79], [at + w / 2 + 3, -27, 1, 79]], edge) + pillar(w / 2, edge) + pillar(w / 2 - 6, mid) + pillar(Math.min(5, w / 2 - 12), C.paper) : '',
  }
}
const BLUE = { skin: 'blue', wear: 'glasses' }
// Shakes itself like a cat. `pink` is how much of the colour is on, `tuck` how far the ears are inside the head.
const shake = (h, f, pink, tuck) => ({
  skin: 'pink', mix: 100 - pink, wear: 'ears', tuck: Math.max(0, Math.round(tuck)),
  ...(h > 0 && h < 26 && { deg: 2 * Math.round(3 * Math.sin((h * Math.PI) / 5) * Math.sin((h * Math.PI) / 26)) }),
  marks: [0, 1, 2].filter((k) => h > k * 6 && h < 14 + k * 6).map((k) => [heart, f.x + [2, 48, 12][k], 20 - TOP - (h - k * 6)]),
})
// Rolls up in a little smoke. `black` is how much of the colour is on. Unrolls before it falls.
const rollUp = (h, black) => ({
  ...(h > -10 && { skin: 'black', mix: 100 - black }),
  ...(h < -9 ? {} : h < 20 ? { deg: ((h + 12) % 4) * 90, face: 'smear' } : h < 24 ? { deg: [216, 264, 312, 336][h - 20] } : {}),
  marks: range(7, (k) => [h + 10 - k * 3, k]).filter(([age]) => age >= 0 && age < 12).map(([age, k]) => [disc([3, 5, 6, 5, 3, 1][Math.floor(age / 2)]), [8, 42, 22, 4, 46, 14, 34][k] - age, [44, 42, 40, 30, 28, 20, 26][k] - Math.min(16, k * 5) - age]),
})
// Darts ahead at the top, leaning into it, and comes down there: it lands at x = AHEAD.
const AHEAD = 21
const darting = (h, f) => ({
  x: Math.round(f.x + (AHEAD - 3) * ease((h - 2) / 10)),
  deg: h > 2 && h < 12 ? 2 * Math.round(5 * Math.sin((Math.PI * (h - 2)) / 10)) : f.deg,
  fx: h > 2 && h < 13 ? wind(f.x + 18 * ease((h - 2) / 10) - 14, h, f.lift) : '',
})
const burst = (x, y, age, fill = PAL.L) => bits([[-1, -1], [1, -1], [-1, 0.4], [1, 0.4], [0, -1.4]].flatMap(([dx, dy]) => star(Math.round(x + dx * (8 + age * 4)), Math.round(y + dy * (4 + age * 3)), age < 3 ? 2 : 1)), fill)
// A cosmic vortex: a dark core inside blue rings, a white-hot ring, and a soft pink rim.
// The rings turn by a third, and the waves in the outline by a whole round, in VORTEX steps.
const VORTEX = 6
const hole = (size, turn) => sprite(range(81, (j) => range(81, (i) => {
  const x = (i - 40) / size, y = (j - 40) / size, d = Math.hypot(x, y), a = mod(Math.atan2(y, x) / RAD - (turn * 120) / VORTEX, 120)
  // A few long waves of different length bend the rings, more and more towards the outside.
  const at = Math.atan2(y, x), t = (turn / VORTEX) * 2 * Math.PI
  const wave = Math.sin(2 * at - t) + 0.8 * Math.sin(3 * at + t + 1) + 0.4 * Math.sin(5 * at - t + 2)
  const e = d - wave * 1.3 * ease((d - 9) / 12)
  if (d < 8) return 'k'
  if (d < 9) return 'u'
  if (e < 11.5) return a > 20 && a < 48 && e > 10 ? 'b' : 'n'
  if (e < 14) return a > 70 && a < 100 && e > 12.8 ? 'c' : 'b'
  if (e < 16.5) return a < 30 && e < 15.3 ? 'w' : 'c'
  if (e < 18.5) return 'w'
  if (e < 21) return 'p'
  return e < 23.4 ? 'm' : e < 24.6 ? 'u' : '.'
}).join('')), { k: '#070a1c', u: '#4b2f6b', n: '#24408f', b: '#2f73d8', c: '#74c2ff', w: '#f8ecff', p: '#ffa3b8', m: '#c4569c' })
// The vortex opens above it as it leaves the road and pulls it in while it is still rising. It comes out in its
// other look, already falling: there is no moment in which it hangs still. `fall` must match the one of soar.
const PORTAL = 28, OUT = 15, GROW = 18
const portal = (h, f, before, after, fall = CLIMB) => {
  const size = Math.round(10 * ease((h + 13) / 11) * (1 - ease((h - OUT - 11) / 13))) / 10
  const k = h < OUT ? (h + 9) / 21 : (OUT + GROW - h) / GROW, t = (h - OUT) / (PORTAL - 1 + fall - OUT)
  return {
    ...(h < OUT ? before : after), hide: h > 11 && h < OUT,
    ...(k > 0 && { scale: Math.max(0.08, +(1 - Math.min(1, k) ** 1.5).toFixed(2)), deg: Math.round((k * k * 360) / 24) * 24 }),
    ...(h >= OUT && { lift: TOP * (1 - 0.6 * t - 0.4 * t * t) }),
    back: size > 0 ? [[hole(size, mod(Math.floor(h / 3), VORTEX)), 27 - 40, 34 - TOP - 40]] : [],
  }
}
const ASTRO = { skin: 'astro', wear: 'astro' }
// The skin cracks and falls off in pieces, from the head down. Each entry is the middle of one piece.
const CHIPS = [[17, 1], [8, 4], [28, 4], [2, 11], [34, 12], [1, 20], [35, 21], [5, 28], [30, 28], [13, 32], [22, 32]]
const chipAt = (x, y) => {
  const far = CHIPS.map(([i, j]) => Math.hypot(x - i, y - j) + (((x >> 1) * 3 + (y >> 1) * 5) % 4) * 0.7)
  return far.indexOf(Math.min(...far))
}
// It puffs up, presses itself flat, and trembles like that while the skin comes off. At OPEN it springs up.
const FLAT = 8, OPEN = 42
const peel = (h, f) => {
  const off = (k) => h - 20 - k * 2, gone = CHIPS.filter((_, k) => off(k) >= 0).length
  const body = {
    x: f.x + (h > 2 && h < OPEN - 2 && h % 4 < 2 ? 1 : 0), deg: h > -8 && h < 64 ? 0 : f.deg, face: h > -2 && h < OPEN ? 'blink' : '',
    ...(h > -8 && h < 1 && { scale: +(1 + 0.08 * Math.sin((Math.PI * (h + 8)) / 9)).toFixed(2) }),
    squash: h < 1 ? 0 : Math.round(FLAT * Math.min(1, h / 5) * (1 - ease((h - OPEN + 3) / 3))),
  }
  if (h < 7) return body
  return {
    ...body, skin: 'orange',
    ...(gone < CHIPS.length && { shell: [gone, Math.min(1, Math.ceil((h - 6) / 3) / 4)] }),
    chips: CHIPS.flatMap(([cx, cy], k) => {
      const t = off(k), side = k ? Math.sign(cx - 17.5) * Math.max(0.6, Math.abs(cx - 17.5) / 17.5) : -1
      return t < 0 || t > 26 ? [] : [[k, f.x + Math.round((side * 0.9 + (k % 2 ? 0.2 : -0.2)) * t), Math.round(12 - TOP - (cy < 10 ? 0.9 : cy < 25 ? 0 : -0.9) * t + 0.13 * t * t)]]
    }),
  }
}
// Light for the fusion. The glow sits behind the body.
const LIGHT = { a: '#fff3d6', b: '#ffc45e', c: '#f0801f' }
const ball = (r) => sprite(range(2 * r + 1, (j) => range(2 * r + 1, (i) => {
  const d = Math.hypot(i - r, j - r) / (r + 0.4)
  return d < 0.5 ? 'a' : d < 0.8 ? 'b' : d < 1 ? 'c' : '.'
}).join('')), LIGHT)
const glowing = (r) => sprite(range(71, (j) => range(71, (i) => {
  const d = Math.hypot(i - 35, j - 35)
  return d < r - 5 ? 'b' : d < r - 2 ? 'c' : d < r + 2 && (i + j) % 2 ? 'c' : '.'
}).join('')), LIGHT)
// Every colour goes back to red in its own way. All of these last 60 frames, except purple.
const REVERT = {
  blue: soar((h, f) => beam(h, f, BLUE, {}, ['#ca1a1d', '#ee6a5c'])),
  // The colour comes off and the ears slip into the head.
  pink: soar((h, f) => (h > 25 ? {} : shake(h, f, 100 - clamp(h * 4), (h - 8) * 0.8))),
  // Shoots out of its purple shell in mid-air. The shell fades while the wind takes the headband.
  // It lands ahead and takes two more hops to get back in place.
  purple: [...soar((h, f) => {
    if (h < 3) return { skin: 'purple', wear: 'band' }
    const k = h - 3, w = h % 4 < 2 ? 1 : -1
    return {
      ...darting(h, f), ...(k < 9 && { skin: 'purple', mix: clamp((k + 1) * 11) }),
      ghosts: k < 14 ? [[-Math.floor(k / 2), k < 5 ? 'purple' : 'ghost' + Math.floor((k - 2) / 3 > 3 ? 3 : (k - 2) / 3)]] : [],
      marks: k < 14 ? [[bits([[16, -w, 5, 2], [9, 0, 8, 2], [4, w, 6, 2], [0, 0, 5, 2]].slice(0, 4 - Math.floor(k / 4)), PAL.L), 6 - Math.round(k * 1.9), -2 - Math.round(5 * Math.sin(k / 5))]] : [],
    }
  }), ...hop({ from: AHEAD, to: 12 }), ...hop({ from: 12 })],
  // Tips the umbrella forward in mid-air to hide behind it. The umbrella fades before it comes down red.
  green: soar((h, f) => {
    const tip = [[0.35, 12], [0.5, 16], [0.7, 20], [0.85, 24], [1, 28]][Math.min(4, Math.floor((h + 4) / 2), Math.floor((19 - h) / 2))]
    return {
      ...(h < 8 && { skin: 'green' }),
      ...(h < -4 ? { wear: h < -10 ? 'closed' : 'open' } : h < 20 ? { parasol: tip } : h < 28 ? { wear: 'open', wearAlpha: h < 22 ? 1 : (28 - h) / 7 } : {}),
      ...(h > 23 && h < 30 && { fx: burst(f.x + 26, 6 - f.lift, h - 24) }),
    }
  }),
  ninja: soar((h) => (h < -9 ? { skin: 'black', wear: 'ninja' } : h > 23 ? {} : rollUp(h, 100 - clamp((h + 6) * 4)))),
  // The gold peels off from the bottom up in mid-air and flies away as sparks.
  gold: soar((h, f) => {
    if (h < 0) return { skin: 'gold' }
    const cut = 38 - h * 1.4, y = 8 + cut - Math.round(f.lift)
    if (cut < 7) return h < 29 ? { fx: burst(f.x + 26, 8 - f.lift, h - 23) } : {}
    return { wipe: { from: -20, to: cut, skin: 'gold' }, fx: bits([[f.x + 6, y, 40, 1], ...range(12, (k) => [f.x + 6 + ((k * 13) % 40), y - ((h * 2 + k * k * 5) % 22), k % 3 ? 1 : 2, k % 3 ? 1 : 2])], PAL.L) }
  }),
  astro: soar((h, f) => portal(h, f, ASTRO, {}), PORTAL),
}
// A paper umbrella seen from above, squashed as it tips over.
const parasol = (h) => sprite(range(56, (y) => range(56, (x) => {
  const dx = x - 27.5, dy = (y - 27.5) / h, r = Math.hypot(dx, dy), a = mod(Math.atan2(dy, dx) / RAD, 30) - 15
  if (r > 25) return '.'
  return r > 23 || r < 3 || Math.abs(r - 13) < 0.7 ? 'O' : Math.abs(r * Math.sin(a * RAD)) < 0.7 ? 'w' : 'W'
}).join('')), SPRITE)
// Between its two changes it makes 6 to 8 hops, gold makes 10. Lengthen the move rather than drop hops.
const costume = (enter, skin, wear, hops = [HOP, HOP, EXTRAS.highjump, HOP, HOP, EXTRAS.highjump, HOP].flat()) => [...enter, ...looks(hops, skin, wear), ...REVERT[wear === 'ninja' ? wear : skin]]

// Changes colour while it darts ahead, lands there, and works its way back over the next hops.
const dash = soar((h, f) => (h < 3 ? {} : {
  ...darting(h, f), skin: 'purple', mix: clamp(100 - (h - 2) * 10), ...(h > 6 && { wear: 'band' }),
  ghosts: h < 15 ? [3, 2, 1].map((n) => [darting(h - n * 2, f).x - n, 'ghost' + n]) : [],
}))
const home = [...hop({ from: AHEAD, to: 12 }), ...hop({ from: 12 }), ...times(4, HOP).flat()]
// Crouches, leaps out of the top of the frame, leaves it empty for a moment, and sinks back down green under an umbrella.
const CROUCH = [[-6, 3], [-4, 5], [0, 5], [0, 5], [0, 5], [0, 5], [0, 3], [0, 0]]
const drop = hold(84, (i) => {
  if (i < 8) return { deg: CROUCH[i][0], squash: CROUCH[i][1], x: 3 - 2 * Math.floor(i / 2), age: i }
  if (i < 22) {
    const n = i - 7, lift = 8 * n - 0.165 * n * n
    return { x: -3, at: -3, age: n - 1, lift, squash: n < 11 ? -4 : 0, fx: bits([12, 20, 31, 39].map((x, k) => [x - 3, 54 - lift, 1, Math.min(lift - 2, 10 + ((k * 7) % 12))]).filter(([, , , len]) => len > 1)) }
  }
  if (i < 50) return { hide: true }
  const k = i - 50, lift = 80 * (1 - (k + 1) / 35)
  return {
    lift, x: 3 + Math.round(4 * Math.sin((k * Math.PI) / 17)), deg: 2 * Math.round(2 * Math.sin((k * Math.PI) / 17) * (k < 26 ? 1 : 0) - 3 * ease((k - 25) / 8)),
    skin: 'green', wear: lift > 5 ? 'open' : 'closed',
  }
})
const glide = hop({ air: 30, height: 20 })
const umbrella = [HOP, glide, HOP, HOP, glide, HOP].flat().map((f) => ({ ...f, skin: 'green', wear: f.lift > 5 ? 'open' : 'closed' }))

// Throws stars, and rolls into a black ball for its flips.
const shuriken = (i) => bits(i % 2 ? [[-3, 0, 7, 1], [0, -3, 1, 7], [-1, -1, 3, 3]] : [[-2, -2, 2, 2], [1, -2, 2, 2], [-2, 1, 2, 2], [1, 1, 2, 2], [-1, -1, 3, 3]])
const thrower = withFx(HOP, (i, f) => (i < 8 ? {} : { stamp: [shuriken(i), f.x + 40 + (i - 8) * 6, 20] }))
const ballFlip = EXTRAS.frontflip.map((f, i) => (i > 7 && i < 33 ? { ...f, deg: (i % 4) * 90, face: 'smear', bare: true } : { ...f, deg: i > 5 ? 0 : f.deg }))
// Rolls up red, unrolls black, and then the gear shows.
const ninjaIn = soar((h) => (h < 24 ? rollUp(h, clamp((h + 6) * 4)) : { skin: 'black', wear: 'ninja', wearAlpha: Math.min(1, (h - 23) / 4) }))
const ninjaMove = costume(ninjaIn, 'black', 'ninja', [thrower, ballFlip, thrower, thrower, ballFlip, thrower, thrower].flat()).map((f) => (f.bare ? { ...f, wear: undefined } : f))

// A mikan drops on its head in mid-air and bobs along. Then it is tossed up, and as it falls the daruma
// jumps to meet it: the header shoots it out of the frame.
// `gap` is the space between the head and the fruit; `fruit` places it freely in the air.
const TOSS = 250, HEADER = 286
const mikan = withFx([...times(10, HOP).flat(), ...hop({ air: 30, height: 14 }), ...EXTRAS.highjump], (i, f) => {
  if (i < 24) return i < 15 ? {} : { gap: Math.max(0, 21 - i) * 9 }
  if (i < TOSS) return { gap: i < TOSS - 10 ? 6 * Math.sin(Math.PI * Math.min(1, Math.max(0, f.age - 7) / 16) ** 1.3) : 0 }
  // Heights above a head that stands on the road: 8 when it leaves, 16 when they meet.
  const u = (i - TOSS) / (HEADER - TOSS), up = i <= HEADER ? 8 + 8 * u + 96 * u * (1 - u) : 16 + 10 * (i - HEADER)
  const hit = i - HEADER, spark = 4 + hit * 4
  return {
    ...(up < 46 && { fruit: [24, 9 - Math.round(up)] }),
    ...(hit >= 0 && hit < 4 && { fx: bits([[28 - spark - 5, 0, 5, 1], [29 + spark, 0, 5, 1], [28 - spark - 2, -4 - hit, 2, 2], [29 + spark, -4 - hit, 2, 2]]) }),
  }
})

// At the top of its jump it opens in the middle like a matryoshka. Two small ones jump out, a big and a little
// one, and drop to the road while it closes and comes down further right. They follow half a beat behind.
// At the end they fly back into it as light, and it fades to red.
const START = 24, SPLIT_HANG = HANG + 36, SHUT = OPEN + 17
const FAMILY = [hop({ from: START, to: 13 }), hop({ from: 13 }), HOP, EXTRAS.turn, HOP, HOP, HOP, HOP].flat(), JOIN = FAMILY.length, LEAP = [JOIN + 18, JOIN + 24]
const drift = (h) => Math.round((START - 3) * ease((h - OPEN + 6) / 38))
const split = soar((h, f) => {
  const x = f.x + drift(h), k = h - OPEN, shut = h - SHUT
  // How far the lid is off.
  const up = k < 0 || shut >= 0 ? 0 : shut < -4 ? 1 - (1 - Math.min(1, (k + 1) / 3)) ** 2 : 1 - ((shut + 5) / 5) ** 2
  return {
    ...peel(h, { ...f, x }), ...(up > 0 && { cup: [Math.round(12 * up), -Math.round(13 * up), 4 * Math.round(5 * up)] }),
    fx: shut >= 0 && shut < 4 ? burst(x + 26, 38 - f.lift, shut, LIGHT.b) : '',
  }
}, SPLIT_HANG)
// One small daruma at frame t, counted from the first landing of the big one: [which, x, height, squashed].
const HOME = [-6, -18]
const mini = (t, j) => {
  const out = OPEN + 2 + j * 4, pop = out + LANDING.length + CLIMB - 1 - split.length, land = j * 6 - 12
  // It also starts further right, and gets to its place in two hops.
  const at = (n) => HOME[j] + ([15, 7][n] ?? 0)
  if (t < pop || t >= LEAP[j]) return null
  if (t < land) {
    const u = (t - pop) / (land - pop), from = 2 + drift(out) + [18, 20][j]
    return [j, Math.round(from + (at(0) - from) * u), Math.round(31 * (1 - u) + 92 * u * (1 - u)), false]
  }
  const n = Math.floor((t - land) / 24), p = (t - land) % 24, u = (p - 5) / 19
  return p < 6 ? [j, at(n) - 2 * Math.floor(p / 2), 0, p < 4] : [j, Math.round(at(n) - 4 + (at(n + 1) - at(n) + 4) * u), Math.round(4 * [11, 8][j] * u * (1 - u)), false]
}
// The small ones shoot up into the body as light. From the last hit on, orange turns evenly into red.
const HITS = [11, 16], RED = 38
const fusion = soar((h, f) => {
  const centre = [f.x + 26, 34 - Math.round(f.lift)], last = h - HITS[1]
  const balls = [0, 1].flatMap((j) => range(4, (k) => {
    const from = LEAP[j] - JOIN - LANDING.length - CLIMB + 1, u = (h - k * 1.2 - from) / (HITS[j] - from), r = [6, 4][j] - k
    if (u < 0 || h >= HITS[j]) return null
    const x = HOME[j] + [3, 1][j], y = 46
    return [ball(r), Math.round(x + (centre[0] - x) * u) - r, Math.round(y + (centre[1] - y) * u ** 1.6 - 14 * u * (1 - u)) - r]
  })).filter(Boolean).reverse()
  const glow = h < HITS[0] ? 0 : last < 0 ? 21 + Math.floor((h - HITS[0]) / 2) : 27 - Math.round((last / (RED - HITS[1])) * 11)
  return {
    ...(h < RED && { skin: 'orange', mix: Math.round(clamp((last / (RED - HITS[1])) * 100)) }),
    face: h >= HITS[0] && last < 6 ? 'blink' : '', marks: balls,
    back: glow > 16 ? [[glowing(glow), centre[0] - 35, centre[1] - 35]] : [],
  }
}, HANG + 12)
const minis = (t) => ({ minis: [1, 0].map((j) => mini(t, j)).filter(Boolean) })
const family = [
  ...split.map((f, i) => ({ ...f, ...minis(i - split.length) })),
  ...withFx(looks(FAMILY, 'orange'), minis),
  ...fusion.map((f, i) => ({ ...(i < 20 && { skin: 'orange' }), ...f, ...minis(JOIN + i) })),
]

// These take turns in the same two spots of the loop, so shorter ones get plain hops at the end.
const evenly = (moves) => {
  const longest = Math.max(...Object.values(moves).map((m) => m.length))
  return Object.fromEntries(Object.entries(moves).map(([name, m]) => {
    // A long wait gets a turn in between.
    const n = (longest - m.length) / HOP.length
    return [name, [...m, ...(n > 3 ? [HOP, HOP, EXTRAS.turn, ...times(n - 4, HOP)] : times(n, HOP)).flat()]]
  }))
}
const EPIC = evenly({
  blue: costume(soar((h, f) => beam(h, f, {}, BLUE, ['#2f9be6', '#86c6f2'])), 'blue', 'glasses'),
  green: [...drop, ...umbrella, ...REVERT.green],
  pink: costume(soar((h, f) => (h < 0 ? {} : shake(h, f, clamp(h * 4), (17 - h) * 0.8))), 'pink', 'ears'),
  // Drifts through a few very long hops and lands softly, as if it weighs almost nothing.
  astro: costume(soar((h, f) => portal(h, f, {}, ASTRO, 38), PORTAL, 38), 'astro', 'astro', times(3, hop({ ground: [[-6, 1], [-4, 2], [0, 2], [4, 1], [8, 0], [10, 0]], air: 90, height: 29 })).flat()),
  orange: family,
  ninja: ninjaMove,
  purple: costume(dash, 'purple', 'band', home),
  mikan,
})

const sparkle = (i, f) => ({ fx: (f.fx ?? '') + bits([0, 1, 2].flatMap((k) => {
  const age = (i + k * 7) % 20
  return age > 11 ? [] : star(f.x + [2, 48, 10][k] - Math.floor(age / 2), 14 + ((k * 11 + Math.floor((i + k * 7) / 20) * 7) % 30) - Math.round(f.lift / 2), age < 3 || age > 8 ? 1 : 3)
}), PAL.L) })
const GOLD = [
  // Charges up at the top of its jump: trembles, energy rises around it, and gold fills it from the bottom up.
  ...soar((h, f) => {
    const cut = 38 - (h - 24) * 0.8, filling = h > 23 && cut >= 7, x = f.x + (h > 8 && h < 62 && h % 4 < 2 ? 1 : 0)
    const energy = h > -10 && h < 63 ? range(Math.min(12, 2 + Math.floor((h + 10) / 4)), (k) => [3 + ((k * 17) % 53) - 2, 46 - (((h + 10) * 2 + k * 13) % 54), 1, 4 + (k % 3) * 3]) : []
    if (filling) energy.push([x + 6, 8 + cut - Math.round(f.lift), 40, 1])
    return {
      x, face: h > -4 && h < 68 ? 'glow' : '', ...(h > 23 && { skin: 'gold' }), ...(filling && { wipe: { from: -20, to: cut, skin: '' } }),
      fx: (energy.length ? bits(energy, PAL.L) : '') + (h > 62 && h < 69 ? burst(x + 26, 8 - f.lift, h - 63) : ''),
    }
  }, HANG + 48),
  ...looks(withFx([HOP, HOP, EXTRAS.frontflip, HOP, HOP, EXTRAS.highjump, HOP, EXTRAS.frontflip, HOP, HOP].flat(), sparkle), 'gold'),
  ...REVERT.gold,
  ...EXTRAS.highjump,
]

// Hitodama: a ghost flame. The tail sways between two drawings.
const flame = (rows) => [rows, rows.map((r, y) => (y < rows.length / 4 ? '.' + r.slice(0, -1) : r))].map((r) => sprite(r, { e: '#dff4ff', f: '#5ab9ea', h: '#a9dcf5', d: '#17425f' }))
const SOUL = flame([
  '..........e....', '........eee....', '......eeffe....', '....eeffffe....', '....efffffe....', '....eeffffee...', '....effffffe...',
  '...efffffffe...', '..efffffffffe..', '.eefffddfffffe.', '.efffdffffffee.', 'eeffdfffdddffe.', 'effdfffdfffdfe.', 'effdfffffffdfe.',
  'efffdffffffdfe.', 'eefffddddddfee.', '.eehhhhhhhhee..', '..eeehhhheee...', '....eeeeee.....',
])
const WISP = flame(['......e..', '....eee..', '..eefe...', '..effe...', '..efffe..', '.effffee.', 'effddffe.', 'efdffdfe.', 'efdfddfe.', 'effdfffe.', '.eehhee..', '...ee....'])
const sway = (pair, i) => pair[Math.floor(i / 6) % 2]
// Two small flames circle the ghost. `r` is how far out they are, from 0 to 1.
const orbit = (i, f, r) => {
  const orbs = r > 0.1 ? [0, 1].map((k) => {
    const a = (i / 96 + k / 2) * 2 * Math.PI
    return [Math.sin(a) < 0, [sway(WISP, i + k * 3), Math.round(f.x + 22 + r * 27 * Math.cos(a)), Math.round(31 - f.lift + r * 7 * Math.sin(a) + Math.sin(i / 9 + k * 2))]]
  }) : []
  return { back: orbs.filter(([b]) => b).map(([, o]) => o), marks: orbs.filter(([b]) => !b).map(([, o]) => o) }
}
const HIT = 26, HAUNT = 72, FLOAT = 288
// A flame drifts in and possesses it at the top of its jump. It then floats and never touches the road,
// until the soul leaves through its head and the empty body turns red again and falls.
const GHOST = [
  ...soar((h, f) => {
    const x = h < -13 ? f.x : Math.round(-1 + 4 * ease((h + 13) / 30)), u = (h + 19) / (HIT + 19)
    if (h < HIT) return { x, face: h > 8 ? 'wide' : '', marks: [[sway(SOUL, h + 19), Math.round(88 + (x + 28 - 88) * u), Math.round(1 + 5 * Math.sin(u * 9) * (1 - u))]] }
    const flash = h < HIT + 2
    return {
      x, skin: flash ? 'flash' : 'spirit', face: h < HIT + 8 ? 'wide' : '',
      ...(h > HIT + 5 && { wear: 'cloth', wearAlpha: Math.min(1, (h - HIT - 5) / 6) }),
      ...orbit(h + 19, { ...f, x }, ease((h - HIT - 3) / 16)),
      fx: h < HIT + 6 ? burst(x + 26, 10, h - HIT, '#dff4ff') : '',
    }
  }, HANG + 36).slice(0, HAUNT),
  ...looks(hold(FLOAT, (i) => {
    const a = (i / 144) * 2 * Math.PI, lift = 17 + 7 * Math.cos(2 * a), x = 3 + Math.round(5 * Math.sin(a))
    const dim = [84, 208].map((from) => (i > from && i < from + 48 ? Math.sin(((i - from) / 24) * Math.PI) ** 2 : 0))
    return { x, lift, deg: 2 * Math.round(2.4 * Math.sin(a + 0.9) - 1.9 * (1 - ease(i / 20)) - 1.9 * ease((i - 268) / 20)), face: i % 96 > 60 && i % 96 < 65 ? 'blink' : '', alpha: 1 - 0.6 * Math.max(...dim), ...orbit(i + HAUNT, { x, lift }, 1) }
  }), 'spirit', 'cloth'),
  ...hold(120, (i) => {
    const n = i - 105, down = 24 - 16 * ease((i - 4) / 26), lift = n > 0 ? 8 + 1.96 * n - 0.166 * n * n : down + Math.sin(Math.max(0, i - 30) / 8) * (n > -10 ? -n / 10 : 1)
    const x = 3 + (i < 9 && i % 4 < 2 ? 1 : 0), mix = clamp((i - 52) * 3.2), crown = 17 - Math.round(lift), limp = ease((i - 10) / 14) * (1 - ease((i - 82) / 10))
    const up = ease((i - 24) / 34), away = Math.max(0, i - 72), bottom = Math.round(crown + 19 - 24 * up - 0.05 * away * away)
    // The thread between the soul and the head. It lets go of the head first.
    const thread = i > 34 && i < 72 ? range(Math.max(0, crown + 3 - bottom - Math.round(10 * ease((i - 58) / 12))), (k) => [x + 24 + Math.round(1.5 * Math.sin(k / 2 + i / 4)), bottom - 1 + k, k > 5 ? 2 : 4, 1]) : []
    const around = i < 18 ? orbit(i + HAUNT + FLOAT, { x, lift }, 1 - ease(i / 18)) : {}
    return {
      x, lift, deg: 2 * Math.round(4 * limp), squash: Math.round(3 * limp), face: i < 10 ? 'wide' : i < 92 ? 'blink' : i < 104 ? 'wide' : '',
      ...(mix < 100 && { skin: 'spirit', mix, alpha: 1 - 0.5 * Math.sin((Math.PI * mix) / 100) }), ...(i < 70 && { wear: 'cloth', wearAlpha: Math.min(1, (70 - i) / 16) }),
      ...around,
      back: [...(around.back ?? []), ...(thread.length ? [[bits(thread, '#a9dcf5'), 0]] : []), ...(i > 24 && bottom > -28 ? [[sway(SOUL, i), x + 19 + Math.round(0.03 * away * away), bottom - 19]] : [])],
    }
  }),
]

// SVG images cannot run scripts, so the cards are shuffled here. Change SHUFFLE for another order.
// Every visitor starts at a random card, picked by CSS random() each time the image loads.
const SHUFFLE = 8, ROUNDS = 16, RARE_CARDS = 3, EPIC_SPOTS = 2
// Gold and the ghost are not cards. Each takes the place of plain hops at one spot, in one out of this many
// loops, half of them apart.
const GOLD_LOOPS = 10
function shuffled(cards, rand, last) {
  const bag = [...cards], out = []
  while (bag.length) {
    let i = Math.floor(rand() * bag.length)
    if (bag[i] === last) i = (i + 1) % bag.length
    last = bag.splice(i, 1)[0]
    out.push(last)
  }
  return out
}
function routine() {
  const rand = rng(SHUFFLE), out = []
  const rare = shuffled(times(RARE_CARDS, Object.keys(RARE)).flat(), rand)
  let last = ''
  for (let r = 0; r < ROUNDS; r++) {
    // Spread the rare cards evenly, so they never come in a bunch.
    const cards = [...Object.keys(EXTRAS), ...rare.filter((_, k) => Math.floor((k * ROUNDS) / rare.length) === r)]
    for (last of shuffled(cards, rand, last)) out.push(...times(1 + Math.floor(rand() * 4), 'hop'), last)
    if ((r + 0.5 * (ROUNDS / EPIC_SPOTS)) % (ROUNDS / EPIC_SPOTS) === ROUNDS / EPIC_SPOTS - 1) out.push('hop', 'epic')
  }
  return out
}

// The small ones, big and little, each standing and squashed.
const MINI = [
  ['....ooooooo....', '..ooRRRRRRRoo..', '.oRRRRRRRRRRRo.', '.oRWWWWWWWWWRo.', 'oRWKKKWWWKKKWRo', 'oRWOKKKWKKKOWRo', 'oRWOPWOWOWPOWRo', 'oRWOWWOWOWWOWRo', 'oRWWOOWGWOOWWro', 'oRRWWWWWWWWWRro', 'oRRRWCCCCCWRrro', 'oRRYRRRRRRRYrro', '.oRYRRYRYRRYro.', '.ooRRYRRRYRroo.', '...ooooooooo...'],
  ['....ooooooooo....', '..ooRRRRRRRRRoo..', '.oRRWWWWWWWWWRRo.', 'oRRWKKKWWWKKKWRRo', 'oRWOKKKKWKKKKOWRo', 'oRWOPWWOWOWWPOWRo', 'oRWWOOOWGWOOOWWro', 'oRRWWWCCCCCWWWRro', 'oRRYRRRRRRRRRYrro', '.oRRYRRYRYRRYRro.', '...ooooooooooo...'],
  ['...ooooo...', '..oRRRRRo..', '.oRWWWWWRo.', '.oWKWWWKWo.', 'oRWPWWWPWRo', 'oRWWWCWWWRo', 'oRRWWWWWRro', 'oRRRRRRRrro', '.oRYRRRYro.', '.oRRRRrrro.', '..ooooooo..'],
  ['...ooooooo...', '.ooRRWWWRRoo.', 'oRRWKWWWKWRRo', 'oRWWPWWWPWWRo', 'oRRWWWCWWWRro', 'oRRRWWWWWRrro', '.oRYRRRRRYro.', '..ooooooooo..'],
]
const MIKAN = ['...gg....', '..g.h....', '.aaaaaaa.', 'aabaaaaaa', 'aabaaaaaa', 'aaaaaaaac', 'aaaaaaacc', '.aaaaccc.']

function mascot() {
  const front = daruma()
  const faces = { '': front, left: lookLeft(front), blink: blink(front), wide: wide(front), dizzy: dizzy(front), glow: glow(front), smear }
  // The two halves of the body when it opens, with a wooden rim that curves towards the viewer.
  const seam = (x) => 23 + 3.2 * Math.sqrt(Math.max(0, 1 - ((x - 17.5) / 17.5) ** 2))
  const CUT = {
    hollow: range(N, (y) => range(N, (x) => {
      const r = Math.hypot((x - 17.5) / 17.6, (y - 23) / 3.6)
      return r > 1 ? '.' : r > 0.86 ? 'E' : 'D'
    }).join('')),
    lower: paint(front, (c, x, y) => (c === '.' || y < seam(x) ? '.' : y < seam(x) + 1.4 ? 'E' : c)),
    lid: paint(front, (c, x, y) => (y > seam(x) ? '.' : c !== '.' && y > seam(x) - 1.2 ? 'E' : c)),
  }
  const defs = new Map()
  const drawing = (key, make) => {
    if (!defs.has(key)) {
      // Made first, because making one drawing can add another, and that one takes the next id.
      const made = make()
      defs.set(key, { id: 'd' + defs.size, ...made })
    }
    return defs.get(key)
  }
  const pose = ({ deg, squash, face, yaw, scale = 1, skin, mix = 0 }) => {
    deg = mod(deg, 360)
    yaw = mod(yaw, 360)
    const line = LINED.includes(skin) && mix < 60, mist = skin === 'spirit'
    return drawing([deg, squash, face, yaw, scale, line, mist].join(), () => {
      const { out, gap } = turned(facing(line ? lined(faces[face]) : faces[face], yaw), deg, squash, S, scale, mist ? misty : lit)
      return { gap, out, svg: sprite(out, SPRITE) }
    })
  }
  const worn = (name, { deg, squash, scale = 1 }) => drawing([name, deg, squash, scale].join(), () => ({ svg: sprite(turned(WEAR[name], deg, squash, BIG, scale).out, SPRITE) }))
  // Pieces of skin: the ones still on the body, or a single one. The first `crack` part of the seams is drawn.
  const skinOf = (n, crack, single) => drawing(['skin', n, crack, single].join(), () => {
    const pad = (S - N) / 2, { out } = pose({ deg: 0, squash: 0, face: '', yaw: 0, squash: FLAT })
    return { svg: sprite(paint(out, (c, x, y) => {
      const i = x - pad, j = y - pad, k = chipAt(i, j)
      if (!'RroY'.includes(c) || (single ? k !== n : k < n)) return '.'
      return j < crack * N && (chipAt(i + 1, j) !== k || chipAt(i, j + 1) !== k) ? 'o' : c
    }), SPRITE) }
  })
  // Dust kicked up on landing. It belongs to the road, so it drifts back at road speed.
  const rand = rng(77)
  const dust = range(12, (i) => ({ side: i % 2 ? 1 : -1, v: 0.3 + rand() * 0.8, up: 0.7 + rand() * 0.9, life: 7 + rand() * 7, big: rand() < 0.35 ? 2 : 1 }))
  const puff = (age) => {
    const cells = []
    for (const p of dust) {
      const x = Math.round(S / 2 + p.side * (11 + p.v * age)) - 2 * Math.floor(age / 2)
      const y = Math.round(S - 2 - p.up * age + 0.11 * age * age), n = age < 5 ? p.big : 1
      if (age < p.life && y < S) cells.push([x, y, n, n])
    }
    return bits(cells)
  }
  const draw = (f, dx) => {
    const use = (id, x, y, skin, mix) => `<use href="#${id}"${x + dx ? ` x="${x + dx}"` : ''}${y ? ` y="${y}"` : ''}${skin ? ` class="${skin}"` : ''}${mix ? ` style="--mix:${mix}%"` : ''}/>`
    // Effects that many frames share are drawn once and placed with use.
    const stamp = (svg, x, y = 0) => use(drawing(svg, () => ({ svg })).id, x, y)
    let out = (f.back ?? []).map((b) => stamp(...b)).join('')
    // Opened in the middle: the hollow, whoever is still inside, the lower half in front of them, and the lid.
    const half = (part, deg) => drawing(part + deg, () => ({ svg: sprite(turned(CUT[part], deg, 0).out, SPRITE) })).id
    if (f.cup) out += use(half('hollow', 0), f.x, 8 - Math.round(f.lift), f.skin)
    for (const [j, x, lift, flat] of f.minis ?? []) {
      const rows = MINI[j * 2 + flat]
      out += use(drawing('mini' + j + flat, () => ({ svg: sprite(rows, SPRITE) })).id, x - (flat ? 1 : 0), S - rows.length - lift, 'orange')
    }
    if (f.cup) out += use(half('lower', 0), f.x, 8 - Math.round(f.lift), f.skin) + use(half('lid', f.cup[2]), f.x + f.cup[0], 8 - Math.round(f.lift) + f.cup[1], f.skin)
    else if (!f.hide) {
      const p = pose(f), y = p.gap - Math.round(f.lift), pad = (BIG - S) / 2
      const layers = f.wear ? (OUTFIT[f.wear] ?? [f.wear]).filter((n) => n !== 'lamp' || f.age % 24 < 14) : []
      const put = (behind, skin, mix) => layers.filter((n) => BEHIND.includes(n) === behind).map((n) => use(worn(n, f).id, f.x - pad, y - pad + (f.tuck ?? 0), skin, mix)).join('')
      const faint = (alpha, svg) => ((alpha ?? 1) < 1 && svg ? `<g opacity="${+alpha.toFixed(2)}">${svg}</g>` : svg)
      const figure = (skin, mix) => faint(f.wearAlpha, put(true, skin, mix)) + use(p.id, f.x, y, skin, mix) + faint(f.wearAlpha, put(false, skin, mix))
      for (const [x, skin] of f.ghosts ?? []) out += use(p.id, x, y, skin)
      // The loose ends of the headband flap in the wind.
      const tails = { band: PAL.L, sash: PAL.N, ninja: PAL.N }[f.wear]
      if (tails && !(f.wearAlpha < 0.5)) {
        const w = f.age % 6 < 3 ? 1 : -1
        out += stamp(bits([[9, 0, 5, 2], [4, w, 5, 2], [-1, 0, 5, 2], [8, 3, 5, 2], [4, 4 - w, 4, 2]], tails), f.x, 20 + f.squash - Math.round(f.lift))
      }
      // The open umbrella hides the whole body.
      if (f.parasol?.[0] !== 1) out += faint(f.alpha, figure(f.skin, f.mix))
      if (f.shell) out += use(skinOf(...f.shell).id, f.x, y)
      // Part of the old colour, clipped to a band of rows.
      if (f.wipe) {
        const { from, to, skin } = f.wipe, box = [f.x + dx - pad, Math.round(y + from), BIG, Math.round(to - from)]
        out += `<svg x="${box[0]}" y="${box[1]}" width="${box[2]}" height="${box[3]}" viewBox="${box.join(' ')}">${use(p.id, f.x, y, skin)}</svg>`
      }
      if (f.parasol) out += use(drawing('parasol' + f.parasol[0], () => ({ svg: parasol(f.parasol[0]) })).id, f.x - 2, f.parasol[1] - 28 - Math.round(f.lift))
    }
    for (const [k, x, y] of f.chips ?? []) if (y < S) out += use(skinOf(k, 1, true).id, x, y)
    const orange = (x, y) => use(drawing('mikan', () => ({ svg: sprite(MIKAN, { a: '#f08a1d', b: '#ffc06a', c: '#b85f0c', g: '#45b873', h: '#6b4a1e' }) })).id, x, y)
    if (f.fruit) out += orange(...f.fruit)
    if (f.gap !== undefined) {
      // Sits on the highest pixel of the body right below it.
      const p = pose(f), x = 26 + Math.round(17 * Math.sin(f.deg * RAD)), top = p.out.findIndex((row) => row[x] !== '.')
      out += orange(f.x + x - 4, p.gap - Math.round(f.lift) + top - 7 - Math.round(f.gap))
    }
    if (f.age < 14) out += stamp(puff(f.age), f.at)
    if (f.stamp) out += stamp(...f.stamp)
    for (const mark of f.marks ?? []) out += stamp(...mark)
    return out + (f.fx ? `<g transform="translate(${dx})">${f.fx}</g>` : '')
  }

  // Each move is cut into slots of equal length. The frames of a slot lie side by side on one strip
  // that all slots share, and a slot is visible only when its turn comes. Equal slots are drawn once.
  // Frames stand PITCH apart, further than the view is wide, so nothing leaks into the next one.
  const cell = { x: -60, y: -27, w: 142, h: 80 }, PITCH = 240
  const slots = new Map()
  const cut = (name, move) => {
    checkLook(name, move)
    if (move.length % SLOT) throw new Error(`${name}: ${move.length} frames is not a multiple of ${SLOT}`)
    return range(move.length / SLOT, (k) => {
      const svg = range(SLOT, (j) => draw(move[k * SLOT + j], j * PITCH)).join('')
      if (!slots.has(svg)) slots.set(svg, 'm' + slots.size)
      return slots.get(svg)
    })
  }
  const parts = Object.fromEntries(Object.entries({ hop: HOP, ...EXTRAS, ...RARE }).map(([name, move]) => [name, cut(name, move)]))
  // [the loop in which it comes, its slots]
  const legends = [[GOLD_LOOPS / 2 - 1, cut('ghost', GHOST)], [GOLD_LOOPS - 1, cut('gold', GOLD)]], epics = Object.entries(EPIC).map(([name, move]) => cut(name, move))
  const lead = Math.max(...legends.map(([, l]) => l.length)) / parts.hop.length
  if (legends.some(([, l]) => l.length % parts.hop.length)) throw new Error('gold and the ghost must last a whole number of hops')
  if (epics.some((e) => e.length !== epics[0].length) || epics.length % EPIC_SPOTS) throw new Error('epic moves must be equally long and fill every spot')
  // The everyday strip stays empty in an epic spot.
  const order = [...times(lead, 'hop'), ...routine()].flatMap((name) => (name === 'epic' ? epics[0].map(() => 'epic') : parts[name]))
  const loop = order.length, spots = order.flatMap((o, i) => (o === 'epic' && order[i - 1] !== 'epic' ? [i] : []))
  const epicLoops = epics.length / EPIC_SPOTS

  const slotTime = +((SLOT * STEP) / 2).toFixed(3)
  // @property turns each random() into one number that every part inherits. Browsers without
  // random() keep 0: a fixed start, with gold only in the last loop.
  let css = `@property --start{syntax:'&lt;integer>';inherits:true;initial-value:0}@property --round{syntax:'&lt;integer>';inherits:true;initial-value:0}` +
    `:root{--start:random(0,${loop - 1},1);--round:random(0,${GOLD_LOOPS * epicLoops - 1},1);${vars(PAL)}}` +
    // oklch keeps the colours between vivid, but black and white have no hue of their own to start from.
    Object.entries(SKINS).map(([name, pal]) => `.${name}{${Object.entries(pal).map(([k, c]) => `--${k}:color-mix(in ${['black', 'astro', 'spirit'].includes(name) ? 'oklab' : 'oklch'},${c},${PAL[k]} var(--mix,0%))`).join(';')}}`).join('') +
    `@keyframes strip{to{transform:translateX(${-SLOT * PITCH}px)}}.strip{animation:strip ${slotTime}s steps(${SLOT}) infinite}` +
    `.m,.away{animation:0s step-end infinite;animation-delay:calc((var(--start) + var(--round)*${loop} - var(--late,0))*-${slotTime}s)}.m{visibility:hidden}` +
    [1, epicLoops, GOLD_LOOPS].map((n) => `.n${n}{animation-duration:${+(n * loop * slotTime).toFixed(3)}s}`).join('')
  const percent = (i, loops) => +((i / (loop * loops)) * 100).toFixed(5) + '%'
  // Shows each slot when its turn comes. A span is [first slot, names]; the pattern repeats after `loops` loops.
  const strip = (loops, spans) => {
    let out = ''
    const seen = new Map()
    for (const [svg, name] of slots) {
      const on = spans.flatMap(([from, names]) => names.flatMap((n, i) => (n === name ? [from + i] : [])))
      if (!on.length) continue
      // The slots of one move follow the same pattern, only later, so they share its keyframes.
      const pattern = on.map((i) => i - on[0]).join()
      if (!seen.has(pattern)) {
        seen.set(pattern, { id: `${name}-${loops}`, first: on[0] })
        const has = new Set(on), changes = on[0] ? [[0, 'hidden']] : []
        for (const i of on) {
          if (!has.has(i - 1)) changes.push([i, 'visible'])
          if (!has.has(i + 1) && i + 1 < loop * loops) changes.push([i + 1, 'hidden'])
        }
        css += `@keyframes ${name}-${loops}{${changes.map(([i, v]) => `${percent(i, loops)}{visibility:${v}}`).join('')}}`
      }
      const { id, first } = seen.get(pattern), late = on[0] - first
      out += `<g class="m n${loops}" style="animation-name:${id}${late ? `;--late:${late}` : ''}">${svg}</g>`
    }
    return `<g class="strip">${out}</g>`
  }
  const view = (inner) => `<svg x="${cell.x}" y="${cell.y}" width="${cell.w}" height="${cell.h}" viewBox="${Object.values(cell).join(' ')}">${inner}</svg>`
  // While gold or the ghost is on, the everyday strip is moved out of sight.
  css += `@keyframes away{0%{transform:none}${legends.map(([n, l]) => `${percent(n * loop, GOLD_LOOPS)}{transform:translateY(200px)}${percent(n * loop + l.length, GOLD_LOOPS)}{transform:none}`).join('')}}.away{animation-name:away}`
  const body = view(`<g class="away n${GOLD_LOOPS}">${strip(1, [[0, order]])}</g>` +
    strip(epicLoops, epics.map((e, i) => [Math.floor(i / EPIC_SPOTS) * loop + spots[i % EPIC_SPOTS], e])) + strip(GOLD_LOOPS, legends.map(([n, l]) => [n * loop, l])))
  return { css, seconds: loop * slotTime, body: `<defs>${[...defs.values()].map((p) => `<g id="${p.id}">${p.svg}</g>`).join('')}</defs>${body}` }
}

// ---------------------------------------------------------------- panel

function hero() {
  const W = 100, H = 44
  let css = '', body = ''
  const add = (l) => {
    css += l.css
    body += l.body
  }
  const layer = (h) => {
    // Solid ground under the skyline so nearer hills hide what is behind them.
    let d = ''
    for (let x = 0; x < W; x++) d += `M${x - 0.5} ${h[x] - 0.5}h1.02V${H}h-1.02z`
    return `<path fill="${C.bg}" d="${d}"/>`
  }

  // Stars twinkle by changing size. None sit behind the words or the globe.
  const rand = rng(11)
  const stars = range(150, () => ({ x: Math.floor(rand() * W), y: Math.floor(rand() * 34), v: rand() < 0.2 ? 2 : 1, p: Math.floor(rand() * 40) }))
    .filter(({ x, y }) => !(x > 2 && x < 48 && y > 5 && y < 26) && Math.hypot(x - 72, y - 19) > 20)
  add(film(range(40, (f) => {
    const g = new Grid(W, H)
    for (const s of stars) g.set(s.x, s.y, (f + s.p) % 40 < 3 ? 3 - s.v : s.v)
    const big = f % 20 < 10 ? 4 : 3
    for (let i = -big; i <= big; i++) {
      g.set(94 + i, 7, Math.abs(i) < 3 ? 2 : 1)
      g.set(94, 7 + i, Math.abs(i) < 3 ? 2 : 1)
    }
    for (const [i, j] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) g.set(94 + i, 7 + j, 1)
    return g
  }), 0.25))

  add(film(range(60, (i) => globe(new Grid(W, H), 72, 19, 18, 100 - i * 6, 8)), 0.5))
  // Far range: volcanoes, lit on the left slope.
  const r2 = rng(21)
  const far = range(W, (x) => {
    let h = 2.4 + 1.2 * Math.sin((x / W) * 6 * Math.PI) + 0.8 * Math.sin((x / W) * 14 * Math.PI + 1)
    for (const [c, a, s] of [[20, 8.5, 1.5], [47, 6, 1.5], [84, 8, 1.4]]) {
      const dx = Math.min(Math.abs(x - c), W - Math.abs(x - c))
      h = Math.max(h, a - Math.max(0, dx - 1.5) / s - (dx < 1 ? 1 : 0))
    }
    return Math.round(34 - h)
  })
  const farG = new Grid(W, H).each((x, y) => {
    const top = far[x], depth = y - top
    if (depth < 0) return 0
    const lit = far[mod(x + 2, W)] < top || (far[mod(x - 2, W)] >= top && far[mod(x + 1, W)] <= top)
    if (depth < 2) return lit ? 2 : 1
    return r2() < 0.75 - depth * 0.09 ? 1 : 0
  })
  add(scroll(layer(far) + farG.svg(), 'x', W, 90))

  // Middle: stepped rice terraces.
  const mid = range(W, (x) => 38 - 2 * Math.round(1.1 + 1.1 * Math.sin((x / W) * 4 * Math.PI) + 0.7 * Math.sin((x / W) * 10 * Math.PI + 2)))
  const midG = new Grid(W, H).each((x, y) => {
    const depth = y - mid[x]
    if (depth < 0) return 0
    if (depth === 0) return 2
    return depth % 2 ? 0 : 1
  })
  add(scroll(layer(mid) + midG.svg(), 'x', W, 24))

  // Road.
  const r3 = rng(5)
  const tufts = [3, 17, 24, 41, 55, 62, 79, 92]
  const gaps = [[8, 3], [21, 2], [33, 4], [47, 2], [58, 3], [71, 5], [84, 2], [95, 3]]
  const puddles = [[6, 41, 9], [27, 42, 14], [52, 41, 7], [70, 42, 11], [88, 41, 8]]
  const road = new Grid(W, H).each((x, y) => {
    if (tufts.some((a) => (y === 38 && (x === a || x === a + 2)) || (y === 37 && x === a + 3))) return 1
    if (y < 39) return 0
    // Gaps in the top row show the speed; an unbroken row would look still.
    if (y === 39) return gaps.some(([a, n]) => x >= a && x < a + n) ? 1 : 2
    if (puddles.some(([a, b, n]) => y === b && x >= a && x < a + n)) return 2
    return r3() < 0.02 ? 2 : 1
  })
  add(scroll(layer(Array(W).fill(39)) + road.svg(), 'x', W, W * STEP))

  const title = face('SourceSerif4Subhead-Semibold.ttf'), text = face('SourceSerif4-Regular.ttf')
  let over = write(title, NAME, 58, 176, 134, '#f9faf6', -0.03)
  ABOUT.forEach((line, i) => (over += write(text, line, 64, 232 + i * 38, 31, C.muted)))

  const m = mascot()
  css += m.css
  // The sprite canvas is 52 pixels wide and stands on the road's top row.
  over += `<g transform="translate(${870 - 26 * 6} ${472 - 52 * 6}) scale(6)" shape-rendering="crispEdges">${m.body}</g>`

  const svg = doc({
    w: W, h: H, css, body, over, calm: false,
    title: NAME,
    desc: ABOUT.join(' ') + ' A red daruma keeps hopping forward over dotted hills, with flips, turns, pauses and rolls in between and a rare change of colour, while a dotted globe turns behind it.',
  })
  mkdirSync(new URL('assets/', root), { recursive: true })
  writeFileSync(new URL('assets/hero.svg', root), svg)
  console.log('assets/hero.svg', (svg.length / 1024).toFixed(0) + ' KB,', m.seconds.toFixed(0) + ' s loop')
}

hero()
