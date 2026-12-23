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
  O: '#d98a16', P: '#000000', C: '#8f1230', G: '#a49a9c', Y: '#d98a16',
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

const N = 36
function daruma() {
  const half = (y) => 17.9 * (1 - Math.abs((y - 18.5) / 18.6) ** 2.6) ** (1 / 2.6)
  const rows = range(N, (y) => range(N, (x) => {
    const dx = x - 17.5, w = half(y)
    if (!(Math.abs(dx) < w)) return '.'
    if (Math.abs(dx) > w - 1.2 || y < 1 || y > 34) return 'o'
    // Lit from the upper left, like the rest of the world.
    const light = -0.6 * (dx / 18) - 0.55 * ((y - 18) / 18)
    return light > -0.42 ? 'R' : 'r'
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

// Turns the body around its upright axis. At 180 degrees only the red back and its gold folds show.
function facing(rows, yaw) {
  if (!yaw) return rows
  return rows.map((row, y) => {
    const l = row.search(/[^.]/), w = 17.5 - l
    return [...row].map((c, x) => {
      const dx = x - 17.5
      if (c === '.' || Math.abs(dx) > w - 1.2 || y < 1 || y > 34) return c
      const a = Math.asin(dx / w) - yaw * RAD, front = Math.cos(a) > 0
      const red = -0.6 * (dx / 18) - 0.55 * ((y - 18) / 18) > -0.42 ? 'R' : 'r'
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
function turned(rows, deg, squash) {
  const c = Math.cos(deg * RAD), s = Math.sin(deg * RAD)
  const at = (x, y) => {
    const X = x - S / 2, Y = y - S / 2
    // Squash: shorter by that many pixels, and half as much wider.
    const u = (c * X + s * Y) / (1 + squash / N / 2), v = (c * Y - s * X) / (1 - squash / N)
    return rows[Math.floor(v + N / 2)]?.[Math.floor(u + N / 2)] ?? '.'
  }
  const out = range(S, (y) => range(S, (x) => {
    const n = {}
    for (const i of [0.17, 0.5, 0.83]) for (const j of [0.17, 0.5, 0.83]) {
      const k = at(x + i, y + j)
      n[k] = (n[k] || 0) + 1
    }
    return Object.entries(n).sort((a, b) => b[1] - a[1])[0][0]
  }).join(''))
  // Rows of empty space below the lowest pixel: the sprite is dropped by this much to touch the ground.
  let gap = 0
  while (!/[^.]/.test(out[S - 1 - gap])) gap++
  return { out, gap }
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
    ...ground.map(([deg, squash, face = ''], i) => ({ deg, squash, face, yaw: yaw[0], x: x(i), lift: 0, age: i })),
    ...range(air, (i) => {
      const t = (i + 1) / (air + 1), x0 = x(ground.length - 1)
      return {
        // Turns use 24 degree steps to keep the number of drawn poses small.
        deg: spin ? Math.round((10 + (spin - 16) * t) / 24) * 24 : turning ? 0 : Math.round((10 - 16 * t) / 2) * 2,
        squash: 0, face: '', yaw: Math.round((yaw[0] + (yaw[1] - yaw[0]) * t) / 30) * 30,
        x: Math.round(x0 + (to - x0) * t), lift: 4 * height * t * (1 - t), age: ground.length + i,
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
const GIRTH = 113, ROLLING = 76
const ROLL = [
  [-6, 3], [-4, 5], [0, 5], [0, 3], ...times(8, [0, 0]), [0, 3], [0, 5], [0, 5], [4, 5], [8, 3], [10, 0],
  ...range(ROLLING, (i) => [Math.round(((i + 1) / ROLLING) * 30) * 12, 0, '', (GIRTH * (i + 1)) / ROLLING]),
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

// SVG images cannot run scripts, so the order is shuffled here. Change SHUFFLE for another order.
const SHUFFLE = 8, ROUNDS = 3
function routine() {
  const rand = rng(SHUFFLE), out = []
  let last = ''
  for (let r = 0; r < ROUNDS; r++) {
    const bag = Object.keys(EXTRAS)
    while (bag.length) {
      let i = Math.floor(rand() * bag.length)
      if (bag[i] === last) i = (i + 1) % bag.length
      last = bag.splice(i, 1)[0]
      out.push(...times(1 + Math.floor(rand() * 4), 'hop'), last)
    }
  }
  return out
}

function mascot() {
  const front = daruma()
  const faces = { '': front, left: lookLeft(front), blink: blink(front) }
  const defs = new Map()
  const pose = ({ deg, squash, face, yaw }) => {
    deg = mod(deg, 360)
    yaw = mod(yaw, 360)
    const key = [deg, squash, face, yaw].join()
    if (!defs.has(key)) {
      const { out, gap } = turned(facing(faces[face], yaw), deg, squash)
      defs.set(key, { id: 'd' + defs.size, gap, svg: sprite(out, PAL) })
    }
    return defs.get(key)
  }
  // Dust kicked up on landing. It belongs to the road, so it drifts back at road speed.
  const rand = rng(77)
  const dust = range(12, (i) => ({ side: i % 2 ? 1 : -1, v: 0.3 + rand() * 0.8, up: 0.7 + rand() * 0.9, life: 7 + rand() * 7, big: rand() < 0.35 ? 2 : 1 }))
  const puff = (age, from) => {
    let d = ''
    for (const p of dust) {
      const x = Math.round(S / 2 + from + p.side * (11 + p.v * age)) - 2 * Math.floor(age / 2)
      const y = Math.round(S - 2 - p.up * age + 0.11 * age * age), n = age < 5 ? p.big : 1
      if (age < p.life && y < S) d += `M${x} ${y}h${n}v${n}h-${n}z`
    }
    return d ? `<path fill="${C.paper}" d="${d}"/>` : ''
  }
  const draw = (f, i, move) => {
    const p = pose(f)
    return `<use href="#${p.id}" x="${f.x}" y="${p.gap - Math.round(f.lift)}"/>${puff(f.age, move[i - f.age].x)}`
  }

  // Each move is cut into slots of equal length. A slot loops its own frames all the time, and a
  // second animation shows it only when its turn comes, so a long routine costs very little.
  const moves = { hop: HOP, ...EXTRAS }
  const slots = new Map()
  const order = routine().flatMap((name) => range(moves[name].length / SLOT, (k) => name + k))
  for (const [name, move] of Object.entries(moves)) {
    if (move.length % SLOT) throw new Error(`${name}: ${move.length} frames is not a multiple of ${SLOT}`)
    range(move.length / SLOT, (k) => slots.set(name + k, range(SLOT, (j) => draw(move[k * SLOT + j], k * SLOT + j, move))))
  }
  const at = (n, all) => +((n / all) * 100).toFixed(6) + '%'
  const slotTime = +((SLOT * STEP) / 2).toFixed(3), total = +(order.length * slotTime).toFixed(3)
  let css = '', body = ''
  for (let j = 0; j < SLOT; j++)
    css += `@keyframes f${j}{0%{visibility:${j ? 'hidden' : 'visible'}}${j ? at(j, SLOT) + '{visibility:visible}' : ''}${j < SLOT - 1 ? at(j + 1, SLOT) + '{visibility:hidden}' : ''}}` +
      `.f${j}{visibility:hidden;animation:f${j} ${slotTime}s step-end infinite}`
  for (const [name, frames] of slots) {
    let on = null, keys = ''
    order.forEach((o, i) => {
      if ((o === name) !== on) keys += `${at(i, order.length)}{opacity:${(on = o === name) ? 1 : 0}}`
    })
    css += `@keyframes ${name}{${keys}}`
    body += `<g opacity="0" style="animation:${name} ${total}s step-end infinite">${frames.map((f, j) => `<g class="f${j}">${f}</g>`).join('')}</g>`
  }
  return { css, seconds: total, body: `<defs>${[...defs.values()].map((p) => `<g id="${p.id}">${p.svg}</g>`).join('')}</defs>${body}` }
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
    desc: ABOUT.join(' ') + ' A red daruma keeps hopping forward over dotted hills, with flips, turns, pauses and rolls in between, while a dotted globe turns behind it.',
  })
  mkdirSync(new URL('assets/', root), { recursive: true })
  writeFileSync(new URL('assets/hero.svg', root), svg)
  console.log('assets/hero.svg', (svg.length / 1024).toFixed(0) + ' KB,', m.seconds + ' s routine')
}

hero()
