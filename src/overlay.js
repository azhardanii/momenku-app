import { canvas } from './art.js'

export const FONTS = {
  tangan: { label: 'Tulisan tangan', css: '"Nothing You Could Do"', scale: 1 },
  tinta: { label: 'Tinta', css: '"Homemade Apple"', scale: 0.86 },
  spidol: { label: 'Spidol', css: '"Reenie Beanie"', scale: 1.4 },
  bodoni: { label: 'Bodoni', css: 'italic 400', family: '"Bodoni Moda"', scale: 1.05 },
  tebal: { label: 'Sans tebal', css: '650', family: '"Hanken Grotesk Variable"', scale: 0.92 },
  tipis: { label: 'Sans tipis', css: '350', family: '"Hanken Grotesk Variable"', scale: 0.92 },
}
export const fontString = (id, px) => {
  const f = FONTS[id]
  return f.family ? `${f.css} ${px * f.scale}px ${f.family}` : `${px * f.scale}px ${f.css}`
}
export const loadFonts = () => Promise.all(Object.keys(FONTS).map((k) => document.fonts.load(fontString(k, 40), 'Aa 12')))

export function captionCanvas(text, font) {
  const c = canvas(768, 161), x = c.getContext('2d')
  let px = 78
  x.font = fontString(font, px)
  const w = x.measureText(text).width
  if (w > 720) { px *= 720 / w; x.font = fontString(font, px) }
  x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#000'
  x.translate(384, 80); x.rotate(-0.018)
  x.fillText(text, 0, 0)
  x.lineWidth = 1.6; x.strokeText(text, 0, 0)
  return c
}

/* Draws text items of one layer; stores each item's box (0..1) for dragging. */
export function drawTexts(c, items, layer, selected) {
  const x = c.getContext('2d'), { width: w, height: h } = c
  x.clearRect(0, 0, w, h)
  for (const it of items) {
    if (it.layer !== layer || !it.text.trim()) continue
    const px = it.size / 100 * Math.min(w, h * 0.8)
    x.font = fontString(it.font, px)
    x.fillStyle = it.color; x.textBaseline = 'middle'; x.textAlign = it.align
    const lines = (it.caps ? it.text.toUpperCase() : it.text).split('\n'), lh = px * 1.16
    const width = Math.max(...lines.map((l) => x.measureText(l).width))
    const X = it.x * w, Y = it.y * h, top = Y - lh * lines.length / 2
    lines.forEach((l, i) => x.fillText(l, X, top + lh * (i + 0.5)))
    const left = it.align === 'left' ? X : it.align === 'right' ? X - width : X - width / 2
    const p = px * 0.25
    it.box = [(left - p) / w, (top - p) / h, (width + 2 * p) / w, (lh * lines.length + 2 * p) / h]
    if (it.id === selected) {
      x.strokeStyle = it.color; x.lineWidth = Math.max(1, w / 700); x.setLineDash([w / 130, w / 130])
      x.strokeRect(left - p, top - p, width + 2 * p, lh * lines.length + 2 * p); x.setLineDash([])
    }
  }
}

/* The counter scale on the side. Marks near the pointer swell, like a loupe. */
export function drawDial(c, { style, color, side, p, count, max }) {
  const x = c.getContext('2d'), { width: w, height: h } = c
  x.clearRect(0, 0, w, h)
  if (style === 'off') return
  const u = h / 600, flip = side === 'left', X = (v) => (flip ? v : w - v)
  const marks = Math.max(2, Math.min(count, 14)), top = 20 * u, len = h - 40 * u
  const f = max > 0 ? Math.max(0, Math.min(1, p / max)) : 0
  const py = top + f * len
  x.fillStyle = color
  const sub = style === 'titik' ? 4 : 1
  for (let i = 0; i <= (marks - 1) * sub; i++) {
    const y = top + i / ((marks - 1) * sub) * len
    const near = Math.exp(-Math.pow((y - py) / (30 * u), 2)), major = i % sub === 0
    if (style === 'titik') { x.beginPath(); x.arc(X(24 * u), y, ((major ? 3.4 : 2) + near * 1.8) * u, 0, 7); x.fill() }
    else { const l = (20 + near * 24) * u; x.fillRect(flip ? 4 * u : w - 4 * u - l, y - u, l, 2 * u) }
  }
  if (style === 'titik') x.fillRect(X(24 * u) - 13 * u, py - 13 * u, 26 * u, 26 * u)
  else { const l = 72 * u; x.fillRect(flip ? 4 * u : w - 4 * u - l, py - 4.5 * u, l, 9 * u) }
  x.font = `400 ${31 * u}px "Hanken Grotesk Variable"`; x.textBaseline = 'middle'; x.textAlign = flip ? 'left' : 'right'
  x.fillText(String(Math.floor(p + 0.5) % Math.max(1, count) + 1).padStart(2, '0'), X((style === 'titik' ? 52 : 90) * u), py + u)
}
