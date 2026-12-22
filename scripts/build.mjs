// Renders the README panel to assets/hero.svg. Run: pnpm install, then pnpm build
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import opentype from 'opentype.js'
import { C, Grid, doc, film, flip, rng, scroll, sprite } from './dots.mjs'

const root = new URL('../', import.meta.url)

// Edit the words here. README.md repeats them in the image's alt text.
const NAME = 'fathoni.tr'
const ABOUT = ['I build small interactive things for', 'the web, game, n sometimes robots.', 'Based in Indonesia.']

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

// Turns the sprite and redraws it on its own pixel grid, so edges stay square.
const S = 52
function turned(rows, deg) {
  const c = Math.cos(deg * RAD), s = Math.sin(deg * RAD)
  const at = (x, y) => {
    const X = x - S / 2, Y = y - S / 2
    return rows[Math.floor(c * Y - s * X + N / 2)]?.[Math.floor(c * X + s * Y + N / 2)] ?? '.'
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

// Eight seconds: five hops, one somersault, then it rocks back upright.
function mascot(tick) {
  const rows = daruma()
  const defs = new Map()
  const pose = (deg) => {
    deg = ((Math.round(deg) % 360) + 360) % 360
    if (!defs.has(deg)) {
      const { out, gap } = turned(rows, deg)
      defs.set(deg, { id: 'd' + deg, gap, svg: sprite(out, PAL) })
    }
    return defs.get(deg)
  }
  const frames = []
  const puff = (age, n, seed) => {
    const rand = rng(seed)
    let d = ''
    for (let i = 0; i < n; i++) {
      const side = i % 2 ? 1 : -1, v = 0.8 + rand() * 1.6, up = 0.8 + rand() * 1.5, big = rand() < 0.3 && age < 3 ? 2 : 1
      const x = Math.round(S / 2 + side * (13 + v * age) - age * 1.2), y = Math.round(S - 1 - up * age + 0.22 * age * age)
      if (y < S && age < 5 + rand() * 4) d += `M${x} ${y}h${big}v${big}h-${big}z`
    }
    return d ? `<path fill="${C.paper}" d="${d}"/>` : ''
  }
  const push = (deg, lift, fx = '') => {
    const p = pose(deg)
    frames.push(`<use href="#${p.id}" y="${p.gap - Math.round(lift)}"/>${fx}`)
  }
  for (let h = 0; h < 5; h++) {
    const lean = h % 2 ? 8 : -8
    for (let i = 0; i < 10; i++) {
      const t = i / 10
      push(i < 2 || i > 8 ? 0 : i < 4 || i > 6 ? lean / 2 : lean, 4 * 4.5 * t * (1 - t), i < 4 && h ? puff(i + 1, 4, 40 + h) : '')
    }
  }
  push(-8, 0)
  push(-8, 0)
  for (let i = 1; i < 21; i++) {
    const t = i / 21
    push(Math.min(360, Math.round((t * 1.04 * 360) / 20) * 20), 4 * 15 * t * (1 - t), i < 9 ? puff(i, 12, 77) : '')
  }
  const rock = [0, 8, 12, 8, 0, -8, -12, -8, 0, 4, 8, 4, 0, -4, -4, 0]
  rock.forEach((deg, i) => push(deg, 0, i < 9 ? puff(i + 1, 16, 99) : ''))
  while (frames.length < 100) push(0, 0)
  const f = flip(frames, tick)
  return { css: f.css, body: `<defs>${[...defs.values()].map((p) => `<g id="${p.id}">${p.svg}</g>`).join('')}</defs>${f.body}` }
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
  add(scroll(layer(far) + farG.svg(), 'x', W, 120))

  // Middle: stepped rice terraces.
  const mid = range(W, (x) => 38 - 2 * Math.round(1.1 + 1.1 * Math.sin((x / W) * 4 * Math.PI) + 0.7 * Math.sin((x / W) * 10 * Math.PI + 2)))
  const midG = new Grid(W, H).each((x, y) => {
    const depth = y - mid[x]
    if (depth < 0) return 0
    if (depth === 0) return 2
    return depth % 2 ? 0 : 1
  })
  add(scroll(layer(mid) + midG.svg(), 'x', W, 36))

  // Road.
  const r3 = rng(5)
  const puddles = [[6, 41, 9], [27, 42, 14], [52, 41, 7], [70, 42, 11], [88, 41, 8]]
  const road = new Grid(W, H).each((x, y) => {
    if (y < 39) return 0
    if (y === 39) return 2
    if (puddles.some(([a, b, n]) => y === b && x >= a && x < a + n)) return 2
    return r3() < 0.02 ? 2 : 1
  })
  add(scroll(layer(Array(W).fill(39)) + road.svg(), 'x', W, 10))

  const title = face('SourceSerif4Subhead-Semibold.ttf'), text = face('SourceSerif4-Regular.ttf')
  let over = write(title, NAME, 58, 164, 134, '#f9faf6', -0.03)
  ABOUT.forEach((line, i) => (over += write(text, line, 64, 218 + i * 38, 31, C.muted)))

  const m = mascot(0.08)
  css += m.css
  // The sprite canvas is 52 pixels wide and stands on the road's top row.
  over += `<g transform="translate(${870 - 26 * 6} ${472 - 52 * 6}) scale(6)" shape-rendering="crispEdges">${m.body}</g>`

  const svg = doc({
    w: W, h: H, css, body, over, calm: false,
    title: NAME,
    desc: ABOUT.join(' ') + ' A red daruma hops over dotted hills, somersaults, and always lands upright, while a dotted globe turns behind it.',
  })
  mkdirSync(new URL('assets/', root), { recursive: true })
  writeFileSync(new URL('assets/hero.svg', root), svg)
  console.log('assets/hero.svg', (svg.length / 1024).toFixed(0) + ' KB')
}

hero()
