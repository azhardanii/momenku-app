/* Procedural art: paper, backdrops, and sample pictures used until the user adds photos. */

const rng = (seed) => () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
export const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c }

/* Grain comes from one cached tile per strength, so it costs a single fill. */
const grainTiles = new Map()
function noise(ctx, w, h, amount) {
  if (!grainTiles.has(amount)) {
    const s = 512, c = canvas(s, s), x = c.getContext('2d'), img = x.createImageData(s, s), d = img.data, r = rng(17)
    for (let i = 0; i < d.length; i += 4) {
      const n = (r() - 0.5) * amount * 1.6
      d[i] = d[i + 1] = d[i + 2] = n > 0 ? 255 : 0
      d[i + 3] = Math.abs(n)
    }
    x.putImageData(img, 0, 0)
    grainTiles.set(amount, c)
  }
  ctx.fillStyle = ctx.createPattern(grainTiles.get(amount), 'repeat')
  ctx.fillRect(0, 0, w, h)
}

/* Drawn on the CPU: thousands of small strokes would otherwise stall the graphics queue the 3D view needs. */
const cpu = (c) => c.getContext('2d', { willReadFrequently: true })

function blotches(ctx, w, h, seed, count, alpha, dark = '0,0,0', light = '255,255,255') {
  const r = rng(seed)
  for (let i = 0; i < count; i++) {
    const x = r() * w, y = r() * h, s = (0.04 + r() * 0.16) * w
    for (const ox of [-w, 0, w]) for (const oy of [-h, 0, h]) {
      if (x + ox + s < 0 || x + ox - s > w || y + oy + s < 0 || y + oy - s > h) continue
      const g = ctx.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, s)
      const col = i % 2 ? dark : light
      g.addColorStop(0, `rgba(${col},${alpha})`); g.addColorStop(1, `rgba(${col},0)`)
      ctx.fillStyle = g; ctx.fillRect(x + ox - s, y + oy - s, s * 2, s * 2)
    }
  }
}

export function paperTexture() {
  const s = 512, c = canvas(s, s), x = c.getContext('2d')
  x.fillStyle = '#e4e4e4'; x.fillRect(0, 0, s, s)
  blotches(x, s, s, 4, 90, 0.045)
  const r = rng(9)
  x.lineWidth = 0.7
  for (let i = 0; i < 46; i++) {
    let px = r() * s, py = r() * s, a = r() * 6.28
    x.strokeStyle = i % 2 ? 'rgba(0,0,0,.07)' : 'rgba(255,255,255,.3)'
    x.beginPath(); x.moveTo(px, py)
    for (let j = 0; j < 7; j++) { a += (r() - 0.5) * 0.9; px += Math.cos(a) * 13; py += Math.sin(a) * 13; x.lineTo(px, py) }
    x.stroke()
  }
  noise(x, s, s, 15, 3)
  return c
}

/* ---------- backdrops ---------- */

const flat = (color, grain = 6) => (x, w, h) => { x.fillStyle = color; x.fillRect(0, 0, w, h); noise(x, w, h, grain, 5) }

function kraft(x, w, h) {
  x.fillStyle = '#bf9465'; x.fillRect(0, 0, w, h)
  blotches(x, w, h, 12, 70, 0.045, '90,50,20', '255,225,180')
  const r = rng(7), k = w / 1080
  for (let i = 0; i < 15000; i++) {
    const horizontal = r() < 0.5, px = r() * w, py = r() * h, l = (5 + r() * 34) * k
    x.fillStyle = r() < 0.5 ? `rgba(88,50,20,${r() * 0.12})` : `rgba(255,228,188,${r() * 0.14})`
    horizontal ? x.fillRect(px, py, l, 1.6 * k) : x.fillRect(px, py, 1.6 * k, l)
  }
  noise(x, w, h, 13, 5)
}

function linen(x, w, h) {
  x.fillStyle = '#ddd7cc'; x.fillRect(0, 0, w, h)
  const r = rng(3), k = w / 1080
  for (let i = 0; i < w; i += 3 * k) { x.fillStyle = `rgba(${r() < 0.5 ? '120,105,85' : '255,255,255'},${r() * 0.16})`; x.fillRect(i, 0, 1.7 * k, h) }
  for (let i = 0; i < h; i += 3 * k) { x.fillStyle = `rgba(${r() < 0.5 ? '120,105,85' : '255,255,255'},${r() * 0.16})`; x.fillRect(0, i, w, 1.7 * k) }
  noise(x, w, h, 9, 5)
}

function wood(x, w, h) {
  const r = rng(23), n = 5, bw = w / n
  for (let i = 0; i < n; i++) {
    const tone = r() * 16 - 8, X = i * bw
    x.fillStyle = `rgb(${112 + tone},${72 + tone * 0.8},${44 + tone * 0.6})`; x.fillRect(X, 0, bw + 1, h)
    x.save(); x.beginPath(); x.rect(X, 0, bw, h); x.clip()
    for (let j = 0; j < 46; j++) {
      const px = X + r() * bw, sway = (r() - 0.5) * bw * 0.16
      x.strokeStyle = j % 3 ? `rgba(44,22,8,${0.06 + r() * 0.16})` : `rgba(230,180,130,${r() * 0.12})`
      x.lineWidth = w * (0.0008 + r() * 0.003)
      x.beginPath(); x.moveTo(px, -5); x.bezierCurveTo(px + sway, h * 0.33, px - sway, h * 0.66, px + sway * 0.4, h + 5); x.stroke()
    }
    x.restore()
    x.fillStyle = 'rgba(20,8,2,.6)'; x.fillRect(X, 0, Math.max(1, w * 0.003), h)
  }
  blotches(x, w, h, 44, 40, 0.05, '30,12,4', '255,215,170')
  noise(x, w, h, 13, 5)
}

function plaid(x, w, h) {
  const u = w / 27
  // [colour, width] thread sequence, mirrored around both ends
  const seq = [['#7c1119', 5], ['#4a4a26', 0.7], ['#7c1119', 0.7], ['#8a6a34', 0.35], ['#3a2116', 3.4], ['#61512a', 1.2], ['#2c3b27', 1.6], ['#c9a86a', 0.18], ['#2c3b27', 1.2], ['#7a5a33', 0.8], ['#371a14', 2.6]]
  const full = [...seq, ...seq.slice(1, -1).reverse()]
  const stripes = (ctx, len, across, vertical, start) => {
    let p = start * u, i = 0
    while (p < len) { const [c, s] = full[i++ % full.length]; ctx.fillStyle = c; vertical ? ctx.fillRect(p, 0, s * u + 1, across) : ctx.fillRect(0, p, across, s * u + 1); p += s * u }
  }
  stripes(x, w, h, true, -2.2)
  const weft = canvas(w, h), y = weft.getContext('2d')
  stripes(y, h, w, false, -1.4)
  const t = Math.max(2, Math.round(w / 360)), tw = canvas(t * 4, t * 4), z = tw.getContext('2d')
  z.fillStyle = '#000'
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) if ((i + j) % 4 < 2) z.fillRect(i * t, j * t, t, t)
  y.globalCompositeOperation = 'destination-in'
  y.fillStyle = y.createPattern(tw, 'repeat'); y.fillRect(0, 0, w, h)
  x.drawImage(weft, 0, 0)
  blotches(x, w, h, 31, 40, 0.05)
  noise(x, w, h, 26, 5)
}

function checks(a, b, n) {
  return (x, w, h) => {
    x.fillStyle = a; x.fillRect(0, 0, w, h); x.fillStyle = b
    const s = w / n
    for (let i = 0; i < n; i++) for (let j = 0; j * s < h; j++) if ((i + j) % 2) x.fillRect(i * s, j * s, s + 0.5, s + 0.5)
    noise(x, w, h, 8, 5)
  }
}

function gingham(x, w, h) {
  x.fillStyle = '#f6f0e8'; x.fillRect(0, 0, w, h)
  const s = w / 18
  x.fillStyle = 'rgba(190,30,40,.5)'
  for (let i = 0; i < w; i += s * 2) x.fillRect(i, 0, s, h)
  for (let i = 0; i < h; i += s * 2) x.fillRect(0, i, w, s)
  noise(x, w, h, 12, 5)
}

function stars(x, w, h) {
  const g = x.createLinearGradient(0, 0, w * 0.4, h)
  g.addColorStop(0, '#0b1030'); g.addColorStop(0.55, '#2a2358'); g.addColorStop(1, '#0d1129')
  x.fillStyle = g; x.fillRect(0, 0, w, h)
  blotches(x, w, h, 61, 26, 0.1, '10,8,40', '170,110,220')
  const r = rng(29), u = Math.max(w, h) / 1500
  for (let i = 0; i < 420; i++) {
    const big = i % 40 === 0, s = (big ? 2.6 : 0.5 + r() * 1.3) * u
    x.fillStyle = `rgba(255,${235 + r() * 20},${215 + r() * 40},${big ? 0.95 : 0.25 + r() * 0.6})`
    x.beginPath(); x.arc(r() * w, r() * h, s, 0, 7); x.fill()
  }
  noise(x, w, h, 7, 5)
}

function sky(x, w, h) {
  const g = x.createLinearGradient(0, 0, 0, h)
  g.addColorStop(0, '#8fb2e0'); g.addColorStop(0.55, '#d8cfe0'); g.addColorStop(1, '#f3cdb8')
  x.fillStyle = g; x.fillRect(0, 0, w, h); noise(x, w, h, 7, 5)
}

export const BACKDROPS = {
  gunung: { label: 'Gunung', draw: (x, w, h) => scene(x, w, h, SCENES[0]) },
  kraft: { label: 'Kraft', draw: kraft },
  kayu: { label: 'Kayu', draw: wood },
  plaid: { label: 'Tartan', draw: plaid },
  linen: { label: 'Linen', draw: linen },
  gingham: { label: 'Gingham', draw: gingham },
  catur: { label: 'Catur', draw: checks('#f1eee8', '#1b1a19', 12) },
  langit: { label: 'Langit', draw: sky },
  bintang: { label: 'Bintang', draw: stars },
  merah: { label: 'Merah', draw: flat('#b3101c') },
  kuning: { label: 'Kuning', draw: flat('#e6bd2c') },
  putih: { label: 'Putih', draw: flat('#efece6') },
  hitam: { label: 'Hitam', draw: flat('#161514') },
}

export function drawBackdrop(id, w, h) {
  const c = canvas(w, h), x = cpu(c)
  if (id.startsWith('#')) flat(id)(x, w, h)
  else (BACKDROPS[id] || BACKDROPS.kraft).draw(x, w, h)
  return c
}

/* ---------- sample pictures ---------- */

const SCENES = [
  { sky: ['#3f7fd0', '#b9d6ef'], sun: null, ridges: ['#7d94b3', '#4e6a80', '#5c7a3c', '#2c4327'], rough: 1, snow: true, seed: 5 },
  { sky: ['#2b4a7f', '#f29a5c', '#ffd9a0'], sun: [0.62, 0.5, 0.055, '#fff3d6'], sea: '#2e4f72', seed: 2 },
  { sky: ['#87bde8', '#e9f3f7'], sun: null, ridges: ['#9fbccb', '#7fa35b', '#5d8a3c'], rough: 0.35, flowers: '#f2d13c', seed: 8 },
  { sky: ['#e7875a', '#f8c98a'], sun: [0.3, 0.34, 0.08, '#fff0cf'], ridges: ['#c9683f', '#a5472c', '#71291d'], rough: 0.5, seed: 14 },
  { sky: ['#0d1533', '#33427a'], sun: [0.72, 0.2, 0.045, '#f4efda'], ridges: ['#232f58', '#151d3b', '#0a0f22'], stars: true, rough: 0.8, seed: 21 },
  { sky: ['#5fb4d8', '#d9f0f2'], sun: null, sea: '#1b8c9c', sand: '#e6cf9f', seed: 6 },
  { sky: ['#b7c6cf', '#e8ecec'], sun: null, ridges: ['#a3b4bc', '#7c929b', '#52696f', '#2c4044'], rough: 0.7, mist: true, seed: 33 },
  { sky: ['#7a5aa0', '#eba6a6', '#f9d9b7'], sun: [0.5, 0.52, 0.06, '#fff2da'], ridges: ['#86659b', '#5d4783', '#43326b'], rough: 0.3, flowers: '#b58ae0', seed: 41 },
  { sky: ['#4c86c4', '#cfe3ee'], sun: [0.8, 0.16, 0.05, '#ffffff'], ridges: ['#b8c9d8', '#dfe8ef', '#f4f7fa'], rough: 0.9, trees: true, seed: 52 },
  { sky: ['#1c2440', '#c25b56', '#f3a56b'], sun: null, city: true, seed: 60 },
  { sky: ['#8ed0ea', '#f2f8f0'], sun: null, ridges: ['#8fb8a6', '#4f8d5b', '#2f6b3d'], rough: 0.5, trees: true, seed: 71 },
  { sky: ['#f0b37a', '#f9e2bd'], sun: [0.5, 0.42, 0.1, '#fff8e6'], sea: '#b57a52', seed: 80 },
]
const DATES = ['12 jan', '3 feb', '18 maret', '7 april', '27 mei', '4 juni', '16 juli', '23 agustus', '9 sept', '11 okt', '20 nov', '25 des']

function scene(x, w, h, s) {
  const r = rng(s.seed), hz = h * 0.56
  let g = x.createLinearGradient(0, 0, 0, hz * 1.12)
  s.sky.forEach((c, i) => g.addColorStop(i / (s.sky.length - 1), c))
  x.fillStyle = g; x.fillRect(0, 0, w, h)
  if (s.stars) for (let i = 0; i < 170; i++) { x.fillStyle = `rgba(255,255,255,${r()})`; const q = r() * w * 0.004 + 0.4; x.fillRect(r() * w, r() * hz, q, q) }
  if (s.sun) {
    const [sx, sy, sr, sc] = s.sun
    g = x.createRadialGradient(sx * w, sy * h, 0, sx * w, sy * h, sr * w * 7)
    g.addColorStop(0, sc + 'cc'); g.addColorStop(0.25, sc + '44'); g.addColorStop(1, sc + '00')
    x.fillStyle = g; x.fillRect(0, 0, w, h)
    x.fillStyle = sc; x.beginPath(); x.arc(sx * w, sy * h, sr * w, 0, 7); x.fill()
  }
  if (!s.stars) for (let i = 0; i < 5; i++) {
    const cx = r() * w, cy = r() * hz * 0.6 + h * 0.03, cs = w * (0.1 + r() * 0.16)
    for (let j = 0; j < 46; j++) {
      const px = cx + (r() + r() - 1) * cs * 2, py = cy + (r() + r() - 1) * cs * 0.16, ps = cs * (0.12 + r() * 0.2)
      g = x.createRadialGradient(px, py, 0, px, py, ps); g.addColorStop(0, 'rgba(255,255,255,.1)'); g.addColorStop(1, 'rgba(255,255,255,0)')
      x.fillStyle = g; x.fillRect(px - ps, py - ps, ps * 2, ps * 2)
    }
  }
  const line = (y0, amp, rough) => {
    const ph = Array.from({ length: 9 }, () => r() * 6.28)
    return (u) => { let v = 0; for (let i = 0; i < 9; i++) { const f = 1.3 * Math.pow(1.85, i); v += (i < 3 ? Math.sin(u * f + ph[i]) : 1 - 2 * Math.abs(Math.sin(u * f + ph[i]))) * Math.pow(0.52, i) * (i > 2 ? rough * 1.5 : 1) } return y0 - v * amp }
  }
  ;(s.ridges || []).forEach((c, i, all) => {
    const k = i / all.length, f = line(hz + k * h * 0.32, h * (0.13 - k * 0.125), s.rough * (1 + k))
    x.beginPath(); x.moveTo(0, h)
    let top = h
    for (let px = 0; px <= w; px += 2) { const y = f(px / w * 4); top = Math.min(top, y); x.lineTo(px, y) }
    x.lineTo(w, h); x.closePath()
    g = x.createLinearGradient(0, top, 0, top + h * 0.34)
    g.addColorStop(0, s.snow && i === 0 ? '#eef3f8' : c); g.addColorStop(s.snow && i === 0 ? 0.3 : 0.6, c); g.addColorStop(1, s.mist ? '#e8ecec' : c)
    x.fillStyle = g; x.fill()
    x.save(); x.clip()
    for (let j = 0; j < 520; j++) { const px = r() * w, py = top + r() * h * 0.5, l = w * (0.01 + r() * 0.05); x.strokeStyle = j % 2 ? 'rgba(0,0,0,.05)' : 'rgba(255,255,220,.07)'; x.lineWidth = w * 0.003 * (1 + r() * 2); x.beginPath(); x.moveTo(px, py); x.lineTo(px + l, py + l * (r() * 1.2 - 0.1)); x.stroke() }
    if (s.trees && i === all.length - 1) for (let j = 0; j < 70; j++) {
      const px = r() * w, py = f(px / w * 4) + r() * h * 0.2, th = h * (0.05 + r() * 0.08)
      x.fillStyle = `rgba(${20 + r() * 20},${45 + r() * 25},${35 + r() * 15},.9)`
      for (let q = 0; q < 4; q++) { x.beginPath(); x.moveTo(px, py - th + q * th * 0.2); x.lineTo(px - th * 0.1 * (q + 1), py - th * 0.62 + q * th * 0.22); x.lineTo(px + th * 0.1 * (q + 1), py - th * 0.62 + q * th * 0.22); x.fill() }
    }
    if (s.flowers && i === all.length - 1) for (let j = 0; j < 1500; j++) { const v = Math.sqrt(r()), py = hz + h * 0.14 + v * h * 0.32; x.fillStyle = j % 5 ? s.flowers : '#fff'; x.globalAlpha = 0.75; x.beginPath(); x.arc(r() * w, py, w * 0.0015 + v * v * w * 0.007, 0, 7); x.fill() }
    x.restore()
  })
  if (s.sea) seaLayer(x, w, h, hz, s, r, 0)
  if (s.city) {
    for (let k = 0; k < 3; k++) for (let px = -10; px < w;) {
      const bw = w * (0.05 + r() * 0.09), bh = h * (0.12 + r() * 0.3) * (1 - k * 0.2), y = h * (0.7 + k * 0.1) - bh
      x.fillStyle = ['#5b3f5c', '#33294a', '#171729'][k]; x.fillRect(px, y, bw, h)
      if (k) for (let a = px + bw * 0.14; a < px + bw * 0.8; a += bw * 0.2) for (let b = y + bw * 0.15; b < h; b += bw * 0.26) if (r() < 0.4) { x.fillStyle = `rgba(255,${190 + r() * 50},120,${0.4 + r() * 0.6})`; x.fillRect(a, b, bw * 0.1, bw * 0.13) }
      px += bw * 1.02
    }
  }
  noise(x, w, h, 13, s.seed)
}

function seaLayer(x, w, h, hz, s, r, t) {
  const g = x.createLinearGradient(0, hz, 0, h)
  g.addColorStop(0, s.sky[s.sky.length - 1]); g.addColorStop(0.12, s.sea); g.addColorStop(1, s.sea)
  x.fillStyle = g; x.fillRect(0, hz, w, h)
  const sx = s.sun ? s.sun[0] : 0.5
  for (let j = 0; j < 600; j++) {
    const v = r(), py = hz + v * v * (h - hz), l = w * (0.01 + v * 0.07), ph = r() * 6.28
    const px = s.sun && j % 3 === 0 ? (sx + (r() - 0.5) * (0.12 + v * 0.3)) * w : r() * w
    const a = 0.5 + 0.5 * Math.sin(ph + t * 6.28)
    x.fillStyle = j % 3 === 0 ? `rgba(255,245,220,${0.5 * a})` : j % 3 === 1 ? `rgba(0,20,40,${0.13 * a})` : `rgba(255,255,255,${0.13 * a})`
    x.fillRect(px - l / 2 + Math.sin(ph + t * 6.28) * w * 0.008, py, l, 0.8 + v * h * 0.005)
  }
  if (s.sand) {
    x.fillStyle = 'rgba(255,255,255,.85)'; x.beginPath(); x.moveTo(0, h)
    for (let px = 0; px <= w; px += 4) x.lineTo(px, h * 0.83 + Math.sin(px / w * 7) * h * 0.018 - h * 0.008)
    x.lineTo(w, h); x.fill()
    x.fillStyle = s.sand; x.beginPath(); x.moveTo(0, h)
    for (let px = 0; px <= w; px += 4) x.lineTo(px, h * 0.845 + Math.sin(px / w * 7 + 0.2) * h * 0.018)
    x.lineTo(w, h); x.fill()
  }
}

export const SAMPLE_COUNT = SCENES.length
export function samplePhoto(i) {
  const c = canvas(608, 720)
  scene(cpu(c), 608, 720, SCENES[i])
  return { source: c, caption: DATES[i] }
}

/* Sample clip: sun setting over moving water. t in 0..1 */
export function sampleClipFrame(t) {
  const w = 480, h = 648, c = canvas(w, h), x = cpu(c)
  const s = { sky: ['#32518c', '#ee8f62', '#ffd79c'], sun: [0.3 + t * 0.4, 0.2 + t * 0.33, 0.07, '#fff3d6'], sea: '#2c4f74' }
  const hz = h * 0.56
  let g = x.createLinearGradient(0, 0, 0, hz)
  s.sky.forEach((q, i) => g.addColorStop(i / 2, q)); x.fillStyle = g; x.fillRect(0, 0, w, h)
  g = x.createRadialGradient(s.sun[0] * w, s.sun[1] * h, 0, s.sun[0] * w, s.sun[1] * h, w * 0.5)
  g.addColorStop(0, '#fff3d6dd'); g.addColorStop(0.25, '#fff3d644'); g.addColorStop(1, '#fff3d600')
  x.fillStyle = g; x.fillRect(0, 0, w, h)
  x.fillStyle = s.sun[3]; x.beginPath(); x.arc(s.sun[0] * w, s.sun[1] * h, s.sun[2] * w, 0, 7); x.fill()
  seaLayer(x, w, h, hz, s, rng(9), t * 3)
  const bx = w * (0.78 - t * 0.5), by = h * 0.66 + Math.sin(t * 25) * 3
  x.fillStyle = '#1d1f33'
  x.beginPath(); x.moveTo(bx - 52, by); x.lineTo(bx + 52, by); x.quadraticCurveTo(bx + 34, by + 22, bx, by + 22); x.quadraticCurveTo(bx - 36, by + 22, bx - 52, by); x.fill()
  x.fillStyle = '#f7ead2'; x.beginPath(); x.moveTo(bx - 2, by - 108); x.quadraticCurveTo(bx + 58, by - 52, bx + 40, by - 8); x.lineTo(bx - 2, by - 8); x.fill()
  x.fillStyle = '#d9553f'; x.beginPath(); x.moveTo(bx - 7, by - 92); x.quadraticCurveTo(bx - 40, by - 42, bx - 40, by - 8); x.lineTo(bx - 7, by - 8); x.fill()
  x.strokeStyle = '#1d1f33'; x.lineWidth = 2
  for (let i = 0; i < 5; i++) {
    const px = w * ((0.1 + i * 0.13 + t * 0.7) % 1.1), py = h * (0.2 + 0.05 * Math.sin(i * 2 + t * 8)), f = 6 * Math.sin(t * 40 + i * 2)
    x.beginPath(); x.moveTo(px - 11, py - f); x.quadraticCurveTo(px - 4, py - 5, px, py); x.quadraticCurveTo(px + 4, py - 5, px + 11, py - f); x.stroke()
  }
  return c
}
