// Dot-lattice SVG engine. Rules live in frontend.md.
export const C = { bg: '#141412', dot: '#6a6a68', muted: '#a3a39e', paper: '#e8e6df', red: '#ca1a1d' }

// Cell values: 0 empty, 1 small, 2 large, 3 large paper, 4 large red.
const CLASS = ['', 's', 'l', 'b', 'r']

export function rng(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export class Grid {
  constructor(w, h) {
    this.w = w
    this.h = h
    this.d = new Uint8Array(w * h)
  }
  get(x, y) {
    return x < 0 || y < 0 || x >= this.w || y >= this.h ? 0 : this.d[y * this.w + x]
  }
  set(x, y, v) {
    x = Math.round(x)
    y = Math.round(y)
    if (x >= 0 && y >= 0 && x < this.w && y < this.h) this.d[y * this.w + x] = v
  }
  each(fn) {
    for (let y = 0; y < this.h; y++)
      for (let x = 0; x < this.w; x++) {
        const v = fn(x, y)
        if (v !== undefined) this.d[y * this.w + x] = v
      }
    return this
  }
  // One path per dot class. A horizontal run is a single dashed line, so files stay small.
  svg() {
    const out = ['', '', '', '', '']
    for (let y = 0; y < this.h; y++)
      for (let x = 0; x < this.w; x++) {
        const v = this.get(x, y)
        if (!v) continue
        let n = 1
        while (this.get(x + n, y) === v) n++
        out[v] += `M${x} ${y}h${n - 1 || ''}.01`
        x += n - 1
      }
    return out.map((d, v) => (d ? `<path class="${CLASS[v]}" d="${d}"/>` : '')).join('')
  }
}

let uid = 0
const pct = (n) => +(n * 100).toFixed(3) + '%'

// items: one SVG string per tick. Returns markup and css. Equal neighbours are merged.
export function flip(items, tick, still = 0) {
  const id = 'k' + uid++
  const n = items.length
  let css = '', body = ''
  for (let i = 0; i < n; ) {
    let j = i + 1
    while (j < n && items[j] === items[i]) j++
    if (i === 0 && j === n) return { body: items[0], css }
    const on = still >= i && still < j ? ' still' : ''
    if (items[i]) {
      const k = id + '-' + i
      const start = i ? `0%{visibility:hidden}${pct(i / n)}{visibility:visible}` : '0%{visibility:visible}'
      css += `@keyframes ${k}{${start}${j < n ? pct(j / n) + '{visibility:hidden}' : ''}100%{visibility:${j < n ? 'hidden' : 'visible'}}}`
      body += `<g class="f${on}" style="animation:${k} ${+(n * tick).toFixed(3)}s step-end infinite">${items[i]}</g>`
    }
    i = j
  }
  return { body, css }
}

// Cells that never change are drawn once; only the rest is flipped.
export function film(grids, tick, still = 0) {
  const { w, h } = grids[0]
  const base = new Grid(w, h)
  base.each((x, y) => {
    const v = grids[0].get(x, y)
    return grids.every((g) => g.get(x, y) === v) ? v : 0
  })
  const moving = grids.map((g) => new Grid(w, h).each((x, y) => (base.get(x, y) ? 0 : g.get(x, y))).svg())
  const f = flip(moving, tick, still)
  return { body: base.svg() + f.body, css: f.css }
}

// Moves a tile one whole cell per step, so dots never leave the lattice.
export function scroll(tile, axis, cells, secs, dir = -1) {
  const id = 'k' + uid++
  const t = axis === 'x' ? 'translateX' : 'translateY'
  const [from, to] = dir < 0 ? [0, -cells] : [-cells, 0]
  const copy = axis === 'x' ? `translate(${cells} 0)` : `translate(0 ${cells})`
  return {
    body: `<g style="animation:${id} ${secs}s steps(${cells}) infinite">${tile}<g transform="${copy}">${tile}</g></g>`,
    css: `@keyframes ${id}{from{transform:${t}(${from}px)}to{transform:${t}(${to}px)}}`,
  }
}

// Solid pixel sprite. rows: strings, pal: char -> hex. Each colour becomes one traced outline.
export function sprite(rows, pal) {
  const at = (x, y) => rows[y]?.[x]
  const edges = {}
  rows.forEach((row, y) => {
    for (let x = 0; x < row.length; x++) {
      const c = row[x]
      if (!pal[c]) continue
      const e = (edges[c] ??= new Map())
      const add = (a, b, p, q) => {
        const k = a + ',' + b
        if (!e.has(k)) e.set(k, [])
        e.get(k).push([p, q])
      }
      if (at(x, y - 1) !== c) add(x, y, x + 1, y)
      if (at(x + 1, y) !== c) add(x + 1, y, x + 1, y + 1)
      if (at(x, y + 1) !== c) add(x + 1, y + 1, x, y + 1)
      if (at(x - 1, y) !== c) add(x, y + 1, x, y)
    }
  })
  return Object.entries(edges).map(([c, e]) => {
    let path = ''
    for (const [start, ends] of e)
      while (ends.length) {
        let [x, y] = start.split(',').map(Number), axis = '', len = 0
        path += `M${x} ${y}`
        for (let next = ends.pop(); next; next = e.get(x + ',' + y)?.pop()) {
          const a = next[0] === x ? 'v' : 'h', n = next[0] - x + next[1] - y
          if (a === axis) len += n
          else {
            if (axis) path += axis + len
            axis = a
            len = n
          }
          ;[x, y] = next
        }
        path += axis + len + 'z'
      }
    return `<path fill="${pal[c]}" d="${path}"/>`
  }).join('')
}

// calm: false keeps the scene moving even when the visitor asks for reduced motion.
export function doc({ w, h, pitch = 12, title, desc, css, body, over = '', calm = true }) {
  const still = calm ? '@media (prefers-reduced-motion:reduce){*{animation:none!important}.still{visibility:visible}}' : ''
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w * pitch} ${h * pitch}" role="img" aria-labelledby="t d">` +
    `<title id="t">${title}</title><desc id="d">${desc}</desc>` +
    `<style>.s,.l,.b,.r{fill:none;stroke:${C.dot};stroke-linecap:round;stroke-dasharray:0 1;stroke-width:.56}.s{stroke-width:.28}.b{stroke:${C.paper};stroke-width:.66}.r{stroke:${C.red};stroke-width:.72}` +
    `.f{visibility:hidden}${css}${still}</style>` +
    `<rect width="100%" height="100%" fill="${C.bg}"/>` +
    `<g transform="translate(${pitch / 2} ${pitch / 2}) scale(${pitch})">${body}</g>${over}</svg>\n`
}
