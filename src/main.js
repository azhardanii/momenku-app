import '@fontsource-variable/hanken-grotesk'
import '@fontsource/nothing-you-could-do/latin-400.css'
import '@fontsource/homemade-apple/latin-400.css'
import '@fontsource/reenie-beanie/latin-400.css'
import '@fontsource/bodoni-moda/latin-400-italic.css'
import './style.css'
import { gsap } from 'gsap'
import { icon } from './icons.js'
import { readClip } from './clip.js'
import { Engine, FILTERS, FORMATS, makeTexture } from './engine.js'
import { buildSchedule, ManualTrack, mod, MOVE } from './motion.js'
import { BACKDROPS, canvas, drawBackdrop, paperTexture, SAMPLE_COUNT, sampleClipFrame, samplePhoto } from './art.js'
import { captionCanvas, drawDial, drawTexts, FONTS, fontString, loadFonts } from './overlay.js'
import { Sound } from './sound.js'
import { download, renderVideo } from './export.js'

const $ = (id) => document.getElementById(id)
const YEAR = new Date().getFullYear()
const MONTHS = ['jan', 'feb', 'maret', 'april', 'mei', 'juni', 'juli', 'agustus', 'sept', 'okt', 'nov', 'des']
const ASPECTS = { '9:16': [9, 16], '4:5': [4, 5], '1:1': [1, 1], '4:3': [4, 3], '16:9': [16, 9] }
const MAX_PHOTOS = 40
const TRAIL = 36, DENSE = 2 // clip: 36 trail cards, the main card shows twice as many frames

let textId = 0
const text = (t, over = {}) => ({ id: ++textId, text: t, x: 0.5, y: 0.085, size: 7.5, font: 'tangan', color: '#ffffff', align: 'center', layer: 'behind', caps: false, ...over })
const template = (over) => ({
  format: 'mini', paper: '#ebe6dd', paperK: 1, gloss: 0.8, filter: 'asli', capFont: 'tangan', ink: '#23211f',
  backdrop: 'kraft', custom: null, dial: 'garis', dialSide: 'right', dialColor: '#ffffff',
  hold: 0.55, speed: 1, blur: 0.55, depth: 1, zoom: 1, ending: 'loop', ...over,
})

const state = {
  mode: 'deck', tab: 'template', aspect: '4:5', quality: 1080, fps: 60, selected: 0, textSel: null,
  t: {
    deck: template({ format: 'square', backdrop: 'gunung', dial: 'off', ending: 'rewind', texts: [text(`${YEAR} dalam foto`)] }),
    wheel: template({ backdrop: 'plaid', texts: [text(`Cerita ${YEAR}`)] }),
    video: template({ backdrop: 'kraft', dial: 'titik', dialColor: '#171615', texts: [text('Momen\nkecil', { color: '#171615', x: 0.95, y: 0.1, align: 'right', layer: 'front' })], clipCaption: 'sore di laut' }),
    karusel: template({ backdrop: 'langit', paper: '#fbfbfa', dial: 'off', texts: [text(`Putaran ${YEAR}`, { color: '#24324f' })] }),
    sampul: template({ format: 'square', backdrop: 'hitam', paper: '#fbfbfa', dial: 'off', texts: [text('Koleksi foto', { font: 'bodoni' })] }),
    pita: template({ backdrop: 'kuning', paper: '#1d1c1b', ink: '#f3efe7', capFont: 'spidol', dial: 'off', texts: [text(`ROL ${YEAR}`, { font: 'tebal', color: '#171615' })] }),
    tebar: template({ format: 'square', backdrop: 'kayu', filter: 'hangat', dial: 'off', texts: [text('Di meja kita')] }),
    jemur: template({ backdrop: 'linen', paper: '#fbfbfa', filter: 'pudar', dial: 'off', texts: [text('Baru dicetak', { color: '#171615', font: 'tinta', size: 6.5 })] }),
    lorong: template({ format: 'square', backdrop: '#24324f', paper: '#fbfbfa', dial: 'off', texts: [text('Lorong waktu')] }),
    balik: template({ format: 'square', backdrop: 'merah', capFont: 'spidol', filter: 'pesta', hold: 0.7, dial: 'off', texts: [text('Coba balik', { font: 'spidol' })] }),
    spiral: template({ backdrop: '#e9c9cf', paper: '#fbfbfa', ink: '#a3202a', dial: 'off', texts: [text('Naik turun', { color: '#8c1420' })] }),
    dinding: template({ format: 'square', backdrop: 'putih', paper: '#fbfbfa', dial: 'off', texts: [] }),
    rolodeks: template({ format: 'wide', backdrop: '#3e4f3c', dial: 'off', texts: [text(`Arsip ${YEAR}`, { font: 'bodoni' })] }),
    kocok: template({ backdrop: '#1f5a41', paper: '#fbfbfa', dial: 'off', texts: [text('Kocok kenangan')] }),
    buku: template({ backdrop: 'kraft', filter: 'hangat', dial: 'off', texts: [text(`Album ${YEAR}`, { color: '#171615', font: 'tinta', size: 6.5 })] }),
    hujan: template({ format: 'square', backdrop: '#5f7f9e', paper: '#fbfbfa', dial: 'off', texts: [text('Hujan kenangan', { layer: 'front', font: 'bodoni', color: '#14233a' })] }),
    slot: template({ backdrop: '#5a1f4a', paper: '#fbfbfa', dial: 'off', hold: 0.8, texts: [] }),
    globe: template({ format: 'square', backdrop: '#0f3b44', paper: '#fbfbfa', dial: 'off', texts: [text('Keliling dunia')] }),
    kubus: template({ format: 'square', backdrop: '#c98b5a', paper: '#fbfbfa', dial: 'off', texts: [text('Segala sisi', { font: 'bodoni' })] }),
    orbit: template({ format: 'square', backdrop: 'bintang', paper: '#fbfbfa', dial: 'off', texts: [text('Pusat semestaku')] }),
    ledak: template({ format: 'square', backdrop: '#e2592b', paper: '#fbfbfa', filter: 'pesta', capFont: 'spidol', dial: 'off', texts: [text('BOOM!', { font: 'tebal' })] }),
    angin: template({ backdrop: 'langit', paper: '#fbfbfa', filter: 'pudar', dial: 'off', texts: [text('Terbawa angin', { color: '#24324f' })] }),
    zoom: template({ format: 'square', backdrop: 'putih', paper: '#fbfbfa', dial: 'off', texts: [text('Lebih dalam', { color: '#171615', font: 'bodoni' })] }),
    cetak: template({ format: 'square', backdrop: '#e8b7a2', paper: '#fbfbfa', dial: 'off', hold: 0.7, texts: [text('Cekrek!', { font: 'spidol', color: '#8c1420' })] }),
    mozaik: template({ format: 'square', backdrop: 'linen', paper: '#fbfbfa', dial: 'off', texts: [text(`Semua ${YEAR}`, { color: '#171615' })] }),
  },
}
const S = () => state.t[state.mode]

let photos = [], isSample = true
let clip = { frames: [], trail: [], sample: true, live: null, liveIdx: -1 }
let clipCaption = null
const sound = new Sound()
const view = $('view')

function say(msg, bad = false) { $('status').textContent = msg; $('status').classList.toggle('bad', bad) }

let engine
try { engine = new Engine(view, paperTexture()) } catch (e) {
  say('WebGL tidak aktif di browser ini. Nyalakan akselerasi perangkat keras, lalu muat ulang.', true)
  throw e
}

/* ---------- playback ---------- */

const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
let auto = !reduced, time = 0, last = 0, dirty = true, exporting = null
let schedule, track = null, lastStep = 0
const count = () => (state.mode === 'video' ? Math.max(1, Math.ceil(clip.frames.length / DENSE)) : Math.max(1, photos.length))
const P = (t) => (track ? track.P(t) : schedule.P(t))

function reschedule(keep = true) {
  const p = keep && schedule ? P(time) : 0
  schedule = buildSchedule({ mode: state.mode, count: count(), hold: S().hold, speed: S().speed, ending: S().ending })
  if (track) track = new ManualTrack(Math.round(p))
  else time = keep ? schedule.timeOf(p) : 0
  dirty = true
}
function setAuto(on) {
  if (on === auto) return
  const p = P(time)
  auto = on
  if (on) { track = null; time = schedule.timeOf(p); sound.startMusic() }
  else { track = new ManualTrack(p); track.push(time, state.mode === 'video' ? p : Math.round(p), 0.45, state.mode); sound.stopMusic() }
  syncPlay()
  dirty = true
}
const limit = (p) => (state.mode === 'video' ? Math.max(0, Math.min(count() - 1, p)) : p)
function step(dir) {
  setAuto(false)
  track.push(time, limit(Math.round(track.target) + dir), (MOVE[state.mode] || 0.52) / S().speed, state.mode)
}

/* ---------- render config ---------- */

const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)

function getPhoto(c) {
  if (state.mode !== 'video') return photos[mod(c.photo, photos.length)]
  const end = clip.frames.length - 1
  if (c.main) {
    const i = Math.max(0, Math.min(end, Math.round(c.photo * DENSE)))
    if (i !== clip.liveIdx) { clip.live.image = clip.frames[i]; clip.live.needsUpdate = true; clip.liveIdx = i }
    return { tex: clip.live, w: clip.w, h: clip.h, seed: 0.3, pan: 0, caption: clipCaption }
  }
  const i = Math.min(end, c.photo * DENSE)
  clip.trail[i] ||= makeTexture(clip.frames[i])
  return { tex: clip.trail[i], w: clip.w, h: clip.h, seed: (i * 0.137) % 1, pan: 0, caption: clipCaption }
}
const config = () => {
  const s = S()
  return {
    mode: state.mode, count: count(), format: s.format, zoom: s.zoom, depth: s.depth, shutter: s.blur * 0.05,
    filter: FILTERS[s.filter], paper: rgb(s.paper), paperK: s.paperK, ink: rgb(s.ink), gloss: s.gloss, getPhoto,
  }
}

const layers = {}
function layerCanvas(name, w, h) {
  let l = layers[name]
  if (!l || l.c.width !== w || l.c.height !== h) {
    l?.tex.dispose()
    const c = canvas(w, h)
    l = layers[name] = { c, tex: makeTexture(c, { mip: false }) }
    l.tex.premultiplyAlpha = true
    engine.setLayer(name, l.tex)
  }
  return l
}
let textsDirty = true, dialKey = ''
function drawOverlays(p) {
  const { w, h } = engine, s = S()
  if (textsDirty) {
    for (const name of ['behind', 'front']) {
      const l = layerCanvas(name, w, h)
      drawTexts(l.c, s.texts, name, exporting ? null : state.textSel)
      l.tex.needsUpdate = true
    }
    textsDirty = false
  }
  const dh = Math.round(h * 0.44), dw = Math.round(dh * 0.36)
  const key = [p.toFixed(3), s.dial, s.dialColor, s.dialSide, w, h, count(), state.mode].join()
  if (key !== dialKey) {
    dialKey = key
    const l = layerCanvas('dial', dw, dh)
    drawDial(l.c, { style: s.dial, color: s.dialColor, side: s.dialSide, p: state.mode === 'video' ? p : mod(p, count()), count: count(), max: count() - 1 })
    l.tex.needsUpdate = true
    const x = 1 - dw / w - 0.05
    engine.setDialRect(s.dialSide === 'left' ? -x : x, 0.16, 2 * dw / w, 2 * dh / h)
  }
}

let bgTex = null, bgKey = ''
function updateBackdrop() {
  const s = S(), [a, b] = ASPECTS[state.aspect], k = 1500 / Math.max(a, b)
  const key = s.backdrop + state.aspect + (s.custom ? s.custom.id : '')
  if (key === bgKey) return
  bgKey = key
  bgTex?.dispose()
  bgTex = makeTexture(s.backdrop === 'custom' ? s.custom.source : drawBackdrop(s.backdrop, Math.round(a * k), Math.round(b * k)))
  engine.setBackdrop(bgTex)
  dirty = true
}

/* Slower graphics chips get fewer blur samples, then a smaller preview. Export is unaffected. */
let resolution = 1, slow = 0
function tune(dt) {
  if (dt > 0.09) return
  slow = dt > 0.02 ? slow + 1 : Math.max(0, slow - 0.25)
  if (slow > 24) {
    slow = 0
    if (engine.liveSamples > 5) engine.liveSamples -= 3
    else if (resolution > 0.6) { resolution -= 0.15; fitStage() }
  }
}

function fitStage() {
  if (exporting) return
  const box = $('stage').getBoundingClientRect(), [a, b] = ASPECTS[state.aspect]
  const w = Math.max(40, Math.min(box.width, box.height * a / b)), h = w * b / a
  view.style.width = `${w}px`; view.style.height = `${h}px`
  const d = Math.min(devicePixelRatio || 1, 2) * resolution
  const even = (v) => Math.max(2, Math.round(v / 2) * 2)
  engine.setSize(even(w * d), even(h * d))
  textsDirty = dirty = true
}

function frame(now) {
  requestAnimationFrame(frame)
  const dt = Math.min(0.1, (now - last) / 1000 || 0); last = now
  if (exporting) return
  time += dt
  if (!auto && !track.moving(time) && !dirty) return
  if (auto) tune(dt)
  dirty = false
  const p = P(time), n = Math.round(p)
  if (n !== lastStep) { if (sound.flick) sound.play(); lastStep = n }
  drawOverlays(p)
  engine.render(P, time, config())
}

/* ---------- photos and clips ---------- */

let photoSeq = 0
function addPhoto(source, caption) {
  photos.push({ id: ++photoSeq, source, tex: makeTexture(source), w: source.width, h: source.height, seed: (photoSeq * 0.317) % 1, pan: 0, text: caption, caption: null })
}
function refreshCaptions(list = photos) {
  for (const p of list) { p.caption?.dispose(); p.caption = makeTexture(captionCanvas(p.text, S().capFont)) }
  clipCaption?.dispose()
  clipCaption = makeTexture(captionCanvas(state.t.video.clipCaption, state.t.video.capFont))
  dirty = true
}

async function photoDate(file) {
  // JPEG files keep the capture time as plain text near the start.
  const head = new TextDecoder('latin1').decode(await file.slice(0, 131072).arrayBuffer())
  const m = head.match(/(20\d\d|19\d\d):(\d\d):(\d\d) \d\d:\d\d:\d\d/)
  if (m && +m[2] >= 1 && +m[2] <= 12) return `${+m[3]} ${MONTHS[+m[2] - 1]}`
  const d = new Date(file.lastModified)
  return `${d.getDate()} ${MONTHS[d.getMonth()]}`
}
async function shrink(file, max) {
  const bmp = await createImageBitmap(file, { imageOrientation: 'from-image' })
  const k = Math.min(1, max / Math.max(bmp.width, bmp.height))
  const c = canvas(Math.round(bmp.width * k), Math.round(bmp.height * k)), x = c.getContext('2d')
  x.imageSmoothingQuality = 'high'; x.drawImage(bmp, 0, 0, c.width, c.height); bmp.close()
  return c
}

function busy(f) { $('busy').hidden = f === null; if (f !== null) $('busy').value = f }

async function importPhotos(files) {
  $('upload').hidden = true
  say('Memuat foto...'); busy(0)
  const bad = [], ready = []
  const room = MAX_PHOTOS - (isSample ? 0 : photos.length)
  for (const f of files.slice(0, room)) {
    try { ready.push([await shrink(f, 1500), await photoDate(f)]) } catch { bad.push(f.name) }
    busy((ready.length + bad.length) / Math.min(files.length, room))
  }
  busy(null)
  if (ready.length) {
    if (isSample) { photos = []; isSample = false; state.selected = 0 }
    const from = photos.length
    ready.forEach(([c, d]) => addPhoto(c, d))
    refreshCaptions(photos.slice(from))
    reschedule(false); touch()
  }
  if (state.tab === 'template' && ready.length) openStep('foto'); else renderPanel()
  syncUpload()
  const cut = files.length - room
  if (bad.length) say(`Tidak bisa dibaca: ${bad.join(', ')}. Ubah dulu ke JPG atau PNG.`, true)
  else if (cut > 0) say(`Maksimal ${MAX_PHOTOS} foto. ${cut} foto terakhir dilewati.`, true)
  else say(`${ready.length} foto masuk.`)
}

function useClip(frames, sample) {
  clip.trail.forEach((t) => t.dispose()); clip.live?.dispose()
  clip = { frames, trail: [], sample, w: frames[0].width, h: frames[0].height, live: makeTexture(frames[0]), liveIdx: 0 }
}
async function importClip(file) {
  $('upload').hidden = true
  say('Membaca klip...'); busy(0)
  let done = null
  try { done = await readClip(file, TRAIL * DENSE, busy) } catch { /* reported below */ }
  busy(null)
  if (done) { useClip(done.frames, false); reschedule(false) }
  renderPanel(); syncUpload()
  if (done) say(done.cut ? 'Klip masuk. Dipakai 10 detik pertama.' : 'Klip masuk.')
  else say('Klip ini tidak bisa dibaca. Coba MP4 (H.264) atau WebM.', true)
}

let onPick = null
function pick(accept, multiple, fn) { const f = $('file'); f.accept = accept; f.multiple = multiple; f.value = ''; onPick = fn; f.click() }
$('file').onchange = (e) => { const list = [...e.target.files]; if (list.length) onPick?.(list) }
const pickPhotos = () => pick('image/*', true, importPhotos)
const pickClip = () => pick('video/*', false, ([f]) => importClip(f))
const pickMedia = () => (state.mode === 'video' ? pickClip() : pickPhotos())
const usingSample = () => (state.mode === 'video' ? clip.sample : isSample)
function syncUpload() {
  const video = state.mode === 'video'
  $('upload').textContent = video ? 'Pakai klipku' : 'Pakai fotoku'
  $('upload').hidden = !usingSample()
  if (usingSample()) say(video ? 'Ini masih klip contoh.' : 'Ini masih foto contoh.')
  syncRail()
}
$('upload').onclick = pickMedia

/* ---------- undo ---------- */

const undoStack = []
let current = null, commitTimer = 0
function snapshot() {
  const t = {}
  for (const [k, s] of Object.entries(state.t)) t[k] = { ...s, texts: s.texts.map((q) => ({ ...q })) }
  return { t, aspect: state.aspect, mode: state.mode, photos: photos.map((p) => ({ p, text: p.text, pan: p.pan })), isSample }
}
const fingerprint = (s) => JSON.stringify([s.aspect, s.mode, s.photos.map((q) => [q.p.id, q.text, q.pan]), s.t], (k, v) => (k === 'custom' ? v?.id : k === 'box' ? undefined : v))
function commit() {
  clearTimeout(commitTimer); commitTimer = 0
  const now = snapshot()
  if (current && fingerprint(current) === fingerprint(now)) return
  if (current) { undoStack.push(current); if (undoStack.length > 60) undoStack.shift() }
  current = now
  $('undo').disabled = !undoStack.length
}
const commitSoon = () => { clearTimeout(commitTimer); commitTimer = setTimeout(commit, 350) }
function undo() {
  if (exporting) return
  if (commitTimer) commit()
  const s = undoStack.pop()
  if (!s) return
  current = s
  for (const k of Object.keys(s.t)) state.t[k] = { ...s.t[k], texts: s.t[k].texts.map((q) => ({ ...q })) }
  const modeChanged = state.mode !== s.mode
  state.aspect = s.aspect; state.mode = s.mode; state.textSel = null; isSample = s.isSample
  photos = s.photos.map(({ p, text: words, pan }) => Object.assign(p, { text: words, pan }))
  state.selected = Math.min(state.selected, photos.length - 1)
  $('undo').disabled = !undoStack.length
  refreshCaptions(); reschedule(!modeChanged); updateBackdrop(); fitStage(); syncAspects(); renderPanel()
  say('Perubahan terakhir dibatalkan.'); syncUpload()
}

/* ---------- ready-made looks ---------- */

const INK_DARK = '#23211f', INK_LIGHT = '#f3efe7'
const look = (label, o) => ({ label, paper: '#ebe6dd', ink: INK_DARK, filter: 'asli', capFont: 'tangan', color: '#ffffff', ...o })
const LOOKS = {
  alam: look('Jalan-jalan', { backdrop: 'gunung' }),
  kraft: look('Buku kenangan', { backdrop: 'kraft', filter: 'hangat', color: '#171615' }),
  tartan: look('Akhir tahun', { backdrop: 'plaid', filter: 'hangat' }),
  galeri: look('Galeri malam', { backdrop: 'hitam', filter: 'hitamp', paper: '#fbfbfa', capFont: 'tipis' }),
  piknik: look('Piknik', { backdrop: 'gingham', paper: '#fbfbfa', color: '#8c1420', ink: '#a3202a' }),
  pastel: look('Senja pastel', { backdrop: 'langit', filter: 'senja', paper: '#fbfbfa', color: '#24324f' }),
  pesta: look('Pesta', { backdrop: 'merah', filter: 'pesta', paper: '#1d1c1b', ink: INK_LIGHT, capFont: 'spidol' }),
  retro: look('Retro', { backdrop: 'kuning', filter: 'pudar', color: '#171615', capFont: 'spidol' }),
  manis: look('Manis', { backdrop: '#e9c9cf', paper: '#f0b9c6', color: '#8c1420', ink: '#a3202a' }),
}
const lookSettings = (l, s = S()) => ({
  backdrop: l.backdrop, filter: l.filter, paper: l.paper, ink: l.ink, capFont: l.capFont, dialColor: l.color,
  texts: s.texts.map((q) => ({ ...q, color: l.color })),
})
function applyLook(id) {
  Object.assign(S(), lookSettings(LOOKS[id]))
  refreshCaptions(); updateBackdrop(); touch()
}
const activeLook = () => Object.keys(LOOKS).find((id) => { const l = LOOKS[id], s = S(); return l.backdrop === s.backdrop && l.filter === s.filter && l.paper === s.paper && l.ink === s.ink })

/* Renders small stills or short loops with the real engine, using the user's own pictures. */
function miniatures(jobs, w, h) {
  const keep = { mode: state.mode, track, sel: state.textSel }
  const out = jobs.map(({ mode, over = {}, times }) => {
    const original = state.t[mode]
    state.mode = mode; state.textSel = null
    const s = state.t[mode] = { ...original, ...over }
    if (!over.texts) s.texts = original.texts.map((q) => ({ ...q }))
    const sch = buildSchedule({ mode, count: count(), hold: s.hold, speed: s.speed, ending: s.ending })
    const tex = makeTexture(s.backdrop === 'custom' ? s.custom.source : drawBackdrop(s.backdrop, w * 2, h * 2))
    engine.setBackdrop(tex); engine.setSize(w, h); textsDirty = true; dialKey = ''
    const frames = times(sch, s).map((t) => {
      drawOverlays(sch.P(t)); engine.render(sch.P, t, config(), { samples: 6 })
      const c = canvas(w, h); c.getContext('2d').drawImage(view, 0, 0); return c
    })
    tex.dispose()
    state.t[mode] = original
    return frames
  })
  state.mode = keep.mode; track = keep.track; state.textSel = keep.sel
  if (bgTex) engine.setBackdrop(bgTex)
  dialKey = ''
  fitStage()
  drawOverlays(P(time)); engine.render(P, time, config())
  return out
}

/* ---------- panel parts ---------- */

function el(tag, props = {}, ...kids) {
  const n = document.createElement(tag)
  for (const [k, v] of Object.entries(props)) k.includes('-') || k === 'role' ? n.setAttribute(k, v) : (n[k] = v)
  n.append(...kids.filter((k) => k != null))
  return n
}
const touch = () => { textsDirty = dirty = true; dialKey = ''; commitSoon() }
const press = (box, on) => box.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', b === on))
const section = (title, ...kids) => el('section', { className: 'part' }, title ? el('h3', {}, title) : null, ...kids)
const row = (name, control) => el('div', { className: 'row' }, el('span', { className: 'name' }, name), control)
const more = (title, ...kids) => {
  const d = el('details', { className: 'more', open: opened.has(title) }, el('summary', {}, title), el('div', { className: 'rows' }, ...kids))
  d.ontoggle = () => (d.open ? opened.add(title) : opened.delete(title))
  return d
}
const opened = new Set()

function seg(name, options, value, set) {
  const box = el('div', { className: 'seg', role: 'group', 'aria-label': name })
  for (const [k, label] of Object.entries(options)) {
    const b = el('button', { type: 'button', 'aria-pressed': k === String(value) }, label)
    b.onclick = () => { press(box, b); set(k); touch() }
    box.append(b)
  }
  return row(name, box)
}
function range(name, [low, high], min, max, stepBy, value, set) {
  const input = el('input', { type: 'range', min, max, step: stepBy, value, 'aria-label': `${name}: ${low} sampai ${high}` })
  input.oninput = () => { set(+input.value); touch() }
  return row(name, el('div', { className: 'slide' }, input, el('span', {}, low), el('span', {}, high)))
}
function toggle(name, value, set) {
  return el('label', { className: 'toggle' }, name, el('input', { type: 'checkbox', role: 'switch', checked: value, onchange: (e) => { set(e.target.checked); touch() } }))
}
function swatches(name, colors, value, set) {
  const box = el('div', { className: 'swatches', role: 'group', 'aria-label': name })
  for (const [c, label] of Object.entries(colors)) {
    const chip = el('span'); chip.style.background = c
    const b = el('button', { type: 'button', 'aria-label': label, title: label, 'aria-pressed': c === value }, chip)
    b.onclick = () => { press(box, b); set(c); touch() }
    box.append(b)
  }
  const own = value.startsWith('#') && !(value in colors)
  box.append(el('label', { className: `own${own ? ' on' : ''}`, title: 'Pilih warna sendiri' }, el('input', { type: 'color', value: value.startsWith('#') ? value : '#ffffff', 'aria-label': `${name}: pilih warna sendiri`, oninput: (e) => { press(box, null); e.target.parentNode.classList.add('on'); set(e.target.value); touch() } })))
  return el('div', { className: 'stack' }, el('span', { className: 'name' }, name), box)
}
function thumbs(name, items, value, set, cls = '') {
  const box = el('div', { className: `thumbs ${cls}`, role: 'group', 'aria-label': name })
  for (const it of items) {
    const b = el('button', { type: 'button', 'aria-pressed': it.id === value }, it.art, el('span', {}, it.label))
    b.onclick = () => { if (it.id !== 'pick') press(box, b); set(it.id); touch() }
    box.append(b)
  }
  return box
}
const action = (label, fn, cls = 'soft', disabled = false) => el('button', { type: 'button', className: cls, onclick: fn, disabled }, label)
function fontRow(value, set) {
  const box = el('div', { className: 'fonts', role: 'group', 'aria-label': 'Huruf' })
  for (const [k, f] of Object.entries(FONTS)) {
    const b = el('button', { type: 'button', 'aria-pressed': k === value }, f.label)
    b.style.font = fontString(k, 17)
    b.onclick = () => { press(box, b); set(k); touch() }
    box.append(b)
  }
  return el('div', { className: 'stack' }, el('span', { className: 'name' }, 'Huruf'), box)
}

function polaroid(source, { filter = 'asli', format = S().format, paper = S().paper } = {}) {
  const c = canvas(150, 188), x = c.getContext('2d', { willReadFrequently: true }), f = FORMATS[format], F = FILTERS[filter]
  x.fillStyle = '#fbe3e4'; x.fillRect(0, 0, 150, 188)
  const k = Math.min(126 / f.w, 160 / f.h), w = f.w * k, h = f.h * k, X = (150 - w) / 2, Y = (188 - h) / 2
  x.fillStyle = paper; x.shadowColor = 'rgba(60,10,20,.3)'; x.shadowBlur = 7; x.shadowOffsetY = 3; x.fillRect(X, Y, w, h); x.shadowColor = 'transparent'
  const ww = Math.round(f.ww * k), wh = Math.round(f.wh * k), wx = Math.round((150 - ww) / 2), wy = Math.round(Y + f.top * k)
  const s = Math.max(ww / source.width, wh / source.height)
  x.drawImage(source, (source.width - ww / s) / 2, (source.height - wh / s) / 2, ww / s, wh / s, wx, wy, ww, wh)
  if (filter !== 'asli') {
    const img = x.getImageData(wx, wy, ww, wh), d = img.data
    for (let i = 0; i < d.length; i += 4) {
      const l = d[i] * 0.299 + d[i + 1] * 0.587 + d[i + 2] * 0.114
      for (let j = 0; j < 3; j++) { const v = ((l + (d[i + j] - l) * F.sat) * F.tint[j] - 128) * F.con + 128; d[i + j] = v * (1 - F.fade) + F.fade * 222 }
    }
    x.putImageData(img, wx, wy)
  }
  return c
}
const examplePhoto = () => (state.mode === 'video' ? clip.frames[clip.frames.length >> 1] : (photos[state.selected] || photos[0]).source)

function jumpTo(i) {
  setAuto(false)
  const here = Math.round(track.target), n = photos.length
  let jump = mod(i - here, n)
  if (jump > n / 2) jump -= n
  if (jump) track.push(time, here + jump, 0.7, state.mode)
}

/* ---------- steps ---------- */

const COLORS = { '#ffffff': 'Putih', '#171615': 'Hitam', '#c4161f': 'Merah', '#e6bd2c': 'Kuning', '#24324f': 'Biru tua' }
const GROUPS = { semua: 'Semua', tumpuk: 'Tumpuk', jajar: 'Berjajar', ruang: '3D', efek: 'Efek', klip: 'Video' }
const TEMPLATES = {
  deck: ['Tumpukan', 'Foto terbang satu per satu', 'tumpuk'],
  wheel: ['Kipas', 'Foto berputar bergantian', 'ruang'],
  video: ['Klip', 'Satu video, banyak jejak', 'klip'],
  karusel: ['Karusel', 'Berputar melingkar seperti komidi', 'ruang'],
  sampul: ['Sampul', 'Berjajar miring, satu di tengah', 'jajar'],
  tebar: ['Tebar', 'Foto jatuh berserakan di meja', 'tumpuk'],
  jemur: ['Jemuran', 'Dijepit di tali dan berayun', 'jajar'],
  lorong: ['Lorong', 'Terbang maju melewati foto', 'ruang'],
  pita: ['Pita film', 'Meluncur miring seperti rol film', 'jajar'],
  balik: ['Balik', 'Satu kartu besar yang membalik', 'tumpuk'],
  spiral: ['Spiral', 'Foto naik memutar seperti tangga', 'ruang'],
  dinding: ['Dinding', 'Tiga baris foto berlawanan arah', 'jajar'],
  rolodeks: ['Rolodeks', 'Kartu arsip jatuh ke depan', 'tumpuk'],
  cetak: ['Cetak', 'Keluar dari kamera lalu muncul gambarnya', 'efek'],
  zoom: ['Zoom', 'Masuk ke foto di dalam foto', 'efek'],
  ledak: ['Ledakan', 'Foto meledak lalu berkumpul lagi', 'efek'],
  buku: ['Buku', 'Halaman album dibuka satu per satu', 'tumpuk'],
  orbit: ['Orbit', 'Foto kecil mengitari foto utama', 'ruang'],
  slot: ['Slot', 'Tiga gulungan berputar lalu berhenti', 'jajar'],
  globe: ['Globe', 'Bola dunia dari foto', 'ruang'],
  kubus: ['Kubus', 'Berputar dari sisi ke sisi', 'ruang'],
  mozaik: ['Mozaik', 'Semua foto tampil, satu membesar', 'jajar'],
  angin: ['Angin', 'Foto melayang tertiup angin', 'efek'],
  kocok: ['Kocok', 'Kartu dikocok ke bawah tumpukan', 'tumpuk'],
  hujan: ['Hujan', 'Foto berjatuhan dari atas', 'efek'],
}

let loops = [], loopStep = 0
setInterval(() => {
  // the small previews follow the main play button
  if (!auto || exporting || document.hidden) return
  loopStep++
  for (const { c, frames } of loops) if (c.isConnected) c.getContext('2d').drawImage(frames[loopStep % frames.length], 0, 0)
}, 70)

let miniCache = {}, sampleReady = false, themeTab = 'gerak', themeGroup = 'semua', previewRun = 0
const THUMB = [160, 200]

function chips(name, cls, options, value, set) {
  const box = el('div', { className: cls, role: 'group', 'aria-label': name })
  for (const [k, label] of Object.entries(options)) {
    const b = el('button', { type: 'button', 'aria-pressed': k === value, onclick: () => set(k) }, label)
    b.dataset.k = `${cls}-${k}`
    box.append(b)
  }
  return box
}
function themeGrid(name, items, value, set) {
  const box = el('div', { className: 'themes', role: 'group', 'aria-label': name })
  for (const { id, label, hint, art } of items) {
    const b = el('button', { type: 'button', 'aria-pressed': id === value, title: hint || label, onclick: () => set(id, b, box) }, art, el('span', {}, label))
    b.dataset.k = id
    box.append(b)
  }
  return box
}

/* Previews are made one per tick, the visible ones only, so the panel opens at once
   and stays responsive. A newer panel stops the older run. */
function fillPreviews(jobs) {
  const run = ++previewRun
  const next = () => {
    if (run !== previewRun || exporting || !sampleReady || state.tab !== 'template') return
    const job = jobs.shift()
    if (!job) return
    job()
    setTimeout(next, 12)
  }
  setTimeout(next, 30)
}
function checkMiniCache() {
  const media = photos.map((p) => p.id).join() + clip.sample + clip.w + clip.frames.length
  if (miniCache.media !== media) miniCache = { media, loops: {}, looks: {} }
}
function loopFrames(mode) {
  const n = mode === 'video' ? 24 : 18, span = (to) => Array.from({ length: n }, (_, i) => to * i / n)
  return miniCache.loops[mode] ||= miniatures([{
    mode, times: (sch, s) => span(mode === 'video' ? sch.dur / 2 : (s.hold + MOVE[mode] / s.speed)),
  }], ...THUMB)[0]
}
function lookStill(id) {
  const looks = miniCache.looks[state.mode] ||= {}
  return looks[id] ||= miniatures([{ mode: state.mode, over: lookSettings(LOOKS[id]), times: () => [state.mode === 'video' ? 0.9 : 0] }], ...THUMB)[0][0]
}

function templateStep() {
  checkMiniCache()
  loops = []
  const again = (set) => (k) => { set(k); renderPanel(); $('body').scrollTop = 0 }
  const tabs = chips('Bagian tema', 'tabs', { gerak: `Gerakan (${Object.keys(TEMPLATES).length})`, warna: `Warna (${Object.keys(LOOKS).length})` }, themeTab, again((k) => { themeTab = k }))
  const art = () => canvas(...THUMB)

  if (themeTab === 'warna') {
    const items = Object.entries(LOOKS).map(([id, l]) => ({ id, label: l.label, art: art() }))
    fillPreviews(items.map(({ id, art }) => () => art.getContext('2d').drawImage(lookStill(id), 0, 0)))
    return [
      el('div', { className: 'theme-bar' }, tabs),
      themeGrid('Warna siap pakai', items, activeLook(), (id, b, box) => { press(box, b); applyLook(id) }),
      el('p', { className: 'note' }, 'Latar, warna, dan filter langsung berganti. Gerakannya tetap.'),
    ]
  }
  const items = Object.entries(TEMPLATES).filter(([, t]) => themeGroup === 'semua' || t[2] === themeGroup)
    .map(([id, [label, hint]]) => ({ id, label, hint, art: art() }))
  fillPreviews(items.map(({ id, art }) => () => {
    const frames = loopFrames(id)
    art.getContext('2d').drawImage(frames[0], 0, 0)
    loops.push({ c: art, frames })
  }))
  const [label, hint] = TEMPLATES[state.mode]
  return [
    el('div', { className: 'theme-bar' }, tabs, chips('Jenis gerakan', 'filters', GROUPS, themeGroup, again((k) => { themeGroup = k }))),
    el('p', { className: 'chosen' }, el('strong', {}, label), ` ${hint}`),
    themeGrid('Gerakan', items, state.mode, openTemplate),
  ]
}

const dropZone = (title, hint, fn) => el('button', { type: 'button', className: 'zone', onclick: fn }, icon('foto'), el('strong', {}, title), el('span', {}, hint))

function photoStep() {
  if (state.mode === 'video') return [
    dropZone(clip.sample ? 'Pilih satu klip' : 'Ganti klip', 'Atau seret ke sini. Dipakai maksimal 10 detik pertama.', pickClip),
    section('Tulisan di kartu', el('input', { className: 'input', 'aria-label': 'Tulisan di kartu', value: S().clipCaption, maxLength: 40, oninput: (e) => { S().clipCaption = e.target.value; refreshCaptions([]); touch() } })),
    el('p', { className: 'note' }, 'Mau pakai banyak foto? Pilih gerakan selain Klip di langkah Tema.'),
  ]
  const p = photos[state.selected], frame = FORMATS[S().format]
  const place = (from, to) => { photos.splice(to, 0, ...photos.splice(from, 1)); state.selected = to; jumpTo(to); touch(); renderPanel() }
  const remove = () => {
    photos.splice(state.selected, 1); state.selected = Math.max(0, state.selected - 1)
    reschedule(); jumpTo(state.selected); touch(); renderPanel(); say('Foto dihapus. Tekan Urungkan kalau salah.')
  }
  const label = (q) => q.text || 'Tanpa tulisan'
  const words = el('input', { className: 'input', 'aria-label': 'Tulisan di kartu ini', value: p.text, maxLength: 32 })
  const grid = thumbs('Fotomu', photos.map((q, i) => ({ id: i, label: label(q), art: polaroid(q.source) })), state.selected, (i) => { state.selected = i; jumpTo(i); renderPanel(); $('body').querySelector('.editor').scrollIntoView({ block: 'nearest', behavior: reduced ? 'auto' : 'smooth' }) })
  ;[...grid.children].forEach((b, i) => {
    b.draggable = true
    b.ondragstart = (e) => { e.dataTransfer.setData('text/plain', String(i)); e.dataTransfer.effectAllowed = 'move'; dragFrom = i }
    b.ondragover = (e) => { if (dragFrom !== null) { e.preventDefault(); b.classList.add('target') } }
    b.ondragleave = () => b.classList.remove('target')
    b.ondragend = () => { dragFrom = null }
    b.ondrop = (e) => { if (dragFrom === null) return; e.preventDefault(); const from = dragFrom; dragFrom = null; if (from !== i) place(from, i); else b.classList.remove('target') }
  })
  words.oninput = () => { p.text = words.value; grid.children[state.selected].lastChild.textContent = label(p); refreshCaptions([p]); touch() }
  const full = !isSample && photos.length >= MAX_PHOTOS
  return [
    full ? el('p', { className: 'note' }, `Sudah ${MAX_PHOTOS} foto, jumlah maksimal. Hapus satu untuk menambah.`)
      : dropZone(isSample ? 'Pilih fotomu' : 'Tambah foto', isSample ? 'Atau seret ke sini. 10 sampai 20 foto paling pas.' : `Sekarang ${photos.length} foto. Bisa sampai ${MAX_PHOTOS}.`, pickPhotos),
    section('Foto terpilih', el('div', { className: 'editor' },
      polaroid(p.source),
      el('div', { className: 'rows' }, words,
        range('Bagian foto yang tampil', p.w / p.h > frame.ww / frame.wh ? ['Kiri', 'Kanan'] : ['Atas', 'Bawah'], -1, 1, 0.02, p.pan, (v) => { p.pan = v }),
        el('div', { className: 'actions' },
          action('Maju', () => place(state.selected, state.selected - 1), 'soft', state.selected === 0),
          action('Mundur', () => place(state.selected, state.selected + 1), 'soft', state.selected === photos.length - 1),
          action('Hapus', remove, 'soft', photos.length < 2))))),
    section(isSample ? 'Foto contoh' : 'Urutan foto', grid, el('p', { className: 'note' }, 'Ketuk untuk memilih, seret untuk menukar urutan.')),
  ]
}
let dragFrom = null

function backdropStep() {
  const s = S()
  const items = Object.entries(BACKDROPS).map(([id, b]) => {
    const c = canvas(150, 188); b.draw(c.getContext('2d', { willReadFrequently: true }), 150, 188)
    return { id, label: b.label, art: c }
  })
  if (s.custom) {
    const c = canvas(150, 188), src = s.custom.source, k = Math.max(150 / src.width, 188 / src.height)
    c.getContext('2d').drawImage(src, 75 - src.width * k / 2, 94 - src.height * k / 2, src.width * k, src.height * k)
    items.unshift({ id: 'custom', label: 'Fotomu', art: c })
  }
  items.unshift({ id: 'pick', label: 'Dari foto', art: el('span', { className: 'pick', 'aria-hidden': 'true' }, '+') })
  const choose = (id) => {
    if (id !== 'pick') { s.backdrop = id; updateBackdrop(); return }
    pick('image/*', false, async ([f]) => {
      try { s.custom = { id: ++photoSeq, source: await shrink(f, 2400) }; s.backdrop = 'custom'; updateBackdrop(); touch(); say('Latar diganti.') }
      catch { say('Gambar ini tidak bisa dibaca. Ubah dulu ke JPG atau PNG.', true) }
      renderPanel()
    })
  }
  return [
    thumbs('Latar', items, s.backdrop, choose),
    section('', swatches('Warna polos', { '#d8c3a5': 'Pasir', '#e9c9cf': 'Merah muda', '#3e4f3c': 'Hijau tua', '#24324f': 'Biru tua', '#c98b5a': 'Karamel' }, s.backdrop, (c) => { s.backdrop = c; updateBackdrop() })),
  ]
}

function styleStep() {
  const s = S()
  return [
    section('Filter foto', thumbs('Filter foto', Object.entries(FILTERS).map(([id, f]) => ({ id, label: f.label, art: polaroid(examplePhoto(), { filter: id }) })), s.filter, (id) => { s.filter = id })),
    section('Bentuk bingkai', thumbs('Bentuk bingkai', [['mini', 'Mini'], ['square', 'Persegi'], ['wide', 'Lebar']].map(([id, label]) => ({ id, label, art: polaroid(examplePhoto(), { format: id }) })), s.format, (id) => { s.format = id })),
    section('', swatches('Warna kertas', { '#ebe6dd': 'Krem', '#fbfbfa': 'Putih', '#1d1c1b': 'Hitam', '#f0b9c6': 'Merah muda', '#a9c6e4': 'Biru muda', '#efd77a': 'Kuning' }, s.paper, (c) => {
      const [r, g, b] = rgb(c), dark = r * 0.3 + g * 0.6 + b * 0.1 < 0.4
      if (dark && s.ink === INK_DARK) s.ink = INK_LIGHT
      if (!dark && s.ink === INK_LIGHT) s.ink = INK_DARK
      s.paper = c
    })),
    range('Ukuran kartu', ['Kecil', 'Besar'], 0.6, 1.3, 0.01, s.zoom, (v) => { s.zoom = v }),
    more('Atur detail kertas dan tulisan',
      fontRow(s.capFont, (v) => { s.capFont = v; refreshCaptions() }),
      swatches('Warna tinta', { [INK_DARK]: 'Hitam', [INK_LIGHT]: 'Putih', '#22418a': 'Biru', '#a3202a': 'Merah' }, s.ink, (c) => { s.ink = c }),
      range('Tekstur', ['Halus', 'Kasar'], 0, 1.6, 0.05, s.paperK, (v) => { s.paperK = v }),
      range('Kilau', ['Doff', 'Mengilap'], 0, 1.6, 0.05, s.gloss, (v) => { s.gloss = v })),
  ]
}

function textStep() {
  const s = S(), it = s.texts.find((q) => q.id === state.textSel) || s.texts[0]
  if (it && state.textSel !== it.id) { state.textSel = it.id; textsDirty = dirty = true }
  const add = (words, over) => {
    const n = text(words, { color: s.texts[0]?.color || '#ffffff', layer: 'front', ...over })
    s.texts.push(n); state.textSel = n.id; touch(); renderPanel()
    $('body').querySelector('textarea').select()
  }
  const list = el('div', { className: 'texts', role: 'group', 'aria-label': 'Teks di panggung' }, ...s.texts.map((q) => {
    const b = el('button', { type: 'button', 'aria-pressed': q === it }, q.text.split('\n')[0] || 'Kosong')
    b.style.fontFamily = fontString(q.font, 16).replace(/^.*px /, '')
    b.onclick = () => { state.textSel = q.id; textsDirty = dirty = true; renderPanel() }
    return b
  }))
  const words = it && el('textarea', { className: 'input', rows: 2, value: it.text, 'aria-label': 'Isi teks' })
  if (it) words.oninput = () => { it.text = words.value; list.children[s.texts.indexOf(it)].textContent = it.text.split('\n')[0] || 'Kosong'; touch() }
  return [
    el('div', { className: 'actions' },
      action('+ Judul', () => add('Judul baru', { y: 0.3, size: 8 })),
      action('+ Tulisan kecil', () => add('Tulis di sini', { y: 0.93, font: 'tebal', size: 4 }))),
    s.texts.length > 1 ? list : null,
    it ? section('Isi teks', words) : el('p', { className: 'note' }, 'Belum ada teks. Tambahkan judul atau tulisan kecil di atas.'),
    it && el('div', { className: 'rows' },
      fontRow(it.font, (v) => { it.font = v }),
      swatches('Warna', COLORS, it.color, (c) => { it.color = c }),
      range('Ukuran', ['Kecil', 'Besar'], 2, 18, 0.1, it.size, (v) => { it.size = v })),
    it && el('div', { className: 'actions' }, action('Hapus teks ini', () => { s.texts.splice(s.texts.indexOf(it), 1); state.textSel = null; touch(); renderPanel() })),
    it && more('Atur posisi dan lapisan',
      seg('Rata', { left: 'Kiri', center: 'Tengah', right: 'Kanan' }, it.align, (v) => { it.align = v }),
      seg('Lapisan', { front: 'Depan kartu', behind: 'Belakang kartu' }, it.layer, (v) => { it.layer = v }),
      toggle('Huruf besar semua', it.caps, (v) => { it.caps = v })),
    more('Penghitung foto di samping',
      seg('Bentuk', { off: 'Tidak ada', garis: 'Garis', titik: 'Titik' }, s.dial, (v) => { s.dial = v }),
      seg('Sisi', { left: 'Kiri', right: 'Kanan' }, s.dialSide, (v) => { s.dialSide = v }),
      swatches('Warna penghitung', COLORS, s.dialColor, (c) => { s.dialColor = c })),
  ]
}

const PACES = { santai: ['Santai', 1.3, 0.8], pas: ['Pas', 0.55, 1], cepat: ['Cepat', 0.2, 1.4] }
function motionStep() {
  const s = S(), cards = state.mode !== 'video'
  const pace = Object.keys(PACES).find((k) => PACES[k][2] === s.speed && (!cards || PACES[k][1] === s.hold))
  const paces = el('div', { className: 'paces', role: 'group', 'aria-label': 'Tempo' })
  for (const [k, [label, hold, speed]] of Object.entries(PACES)) {
    const b = el('button', { type: 'button', 'aria-pressed': k === pace }, label)
    b.onclick = () => { s.hold = hold; s.speed = speed; reschedule(); touch(); setAuto(true); renderPanel() }
    paces.append(b)
  }
  const chooseMusic = () => pick('audio/*', false, async ([f]) => {
    try { await sound.loadMusic(f); if (auto) sound.startMusic(); say('Musik masuk.') }
    catch { say('Berkas musik ini tidak bisa dibaca. Coba MP3 atau WAV.', true) }
    renderPanel()
  })
  return [
    section('Tempo', paces),
    section('Suara',
      toggle('Bunyi kartu tiap berganti', sound.flick, (v) => { sound.flick = v; if (v) sound.play() }),
      sound.music ? el('p', { className: 'song' }, sound.music.name) : null,
      el('div', { className: 'actions' }, action(sound.music ? 'Ganti musik' : 'Pasang musik', chooseMusic), sound.music ? action('Lepas musik', () => { sound.stopMusic(); sound.music = null; renderPanel() }) : null),
      sound.music ? range('Volume', ['Pelan', 'Keras'], 0, 1, 0.05, sound.volume, (v) => sound.setVolume(v)) : null,
      el('p', { className: 'note' }, 'Suara ikut masuk ke video yang disimpan.')),
    more('Atur gerak lebih detail',
      cards ? range('Jeda foto', ['Sebentar', 'Lama'], 0.15, 2.5, 0.05, s.hold, (v) => { s.hold = v; reschedule() }) : null,
      range('Kecepatan', ['Pelan', 'Cepat'], 0.4, 2, 0.05, s.speed, (v) => { s.speed = v; reschedule() }),
      range('Blur gerak', ['Tajam', 'Kabur'], 0, 1, 0.05, s.blur, (v) => { s.blur = v }),
      range('Efek 3D', ['Datar', 'Dalam'], 0.3, 1.8, 0.05, s.depth, (v) => { s.depth = v }),
      cards ? seg('Di akhir', { rewind: 'Mundur cepat', loop: 'Lanjut terus' }, s.ending, (v) => { s.ending = v; reschedule() }) : null),
  ]
}

const STEPS = {
  template: { label: 'Tema', title: 'Pilih tema', lead: 'Ketuk satu untuk langsung mencobanya.', build: templateStep },
  foto: { label: 'Foto', title: 'Masukkan fotomu', lead: 'Foto tetap di perangkatmu, tidak dikirim ke mana pun.', build: photoStep },
  latar: { label: 'Latar', title: 'Pasang latar', lead: 'Kertas, kain, warna, atau foto sendiri.', build: backdropStep },
  gaya: { label: 'Gaya', title: 'Atur gaya kartu', lead: 'Filter foto, bentuk bingkai, dan warna kertas.', build: styleStep },
  teks: { label: 'Teks', title: 'Tambah tulisan', lead: 'Seret tulisan langsung di pratinjau untuk memindahkannya.', build: textStep },
  gerak: { label: 'Gerak', title: 'Atur gerak dan suara', lead: 'Tempo, bunyi kartu, dan musik.', build: motionStep },
}
const ORDER = Object.keys(STEPS)

function renderPanel() {
  const body = $('body'), y = body.scrollTop, step = STEPS[state.tab]
  const video = state.mode === 'video' && state.tab === 'foto'
  $('panel-title').textContent = video ? 'Masukkan klipmu' : step.title
  $('panel-lead').textContent = video ? 'Klip tetap di perangkatmu, tidak dikirim ke mana pun.' : step.lead
  const held = body.contains(document.activeElement) ? document.activeElement.dataset.k : null
  body.replaceChildren(...step.build().filter(Boolean))
  body.scrollTop = y
  const chip = body.querySelector('.filters [aria-pressed="true"]')
  if (chip) chip.parentNode.scrollLeft = chip.offsetLeft - (chip.parentNode.clientWidth - chip.offsetWidth) / 2
  if (held) body.querySelector(`[data-k="${held}"]`)?.focus({ preventScroll: true })
  const after = ORDER[ORDER.indexOf(state.tab) + 1]
  const name = after === 'foto' && state.mode === 'video' ? 'Klip' : STEPS[after]?.label
  $('next').textContent = after ? `Lanjut: ${name}` : 'Selesai, simpan hasilnya'
  $('next').onclick = () => (after ? openStep(after) : openSaver())
}
function syncRail() {
  for (const b of $('rail').children) {
    const on = b.dataset.k === state.tab
    on ? b.setAttribute('aria-current', 'step') : b.removeAttribute('aria-current')
    if (b.dataset.k === 'foto') b.lastChild.textContent = state.mode === 'video' ? 'Klip' : 'Foto'
  }
}
function openStep(k) {
  state.tab = k
  if (k !== 'teks') state.textSel = null
  textsDirty = dirty = true
  renderPanel(); syncRail(); $('body').scrollTop = 0
  if (!reduced) gsap.fromTo($('body').children, { opacity: 0, y: 10 }, { opacity: 1, y: 0, duration: 0.25, stagger: 0.03, ease: 'power2.out', clearProps: 'all' })
}
function openTemplate(k) {
  if (k === state.mode) return
  state.mode = k; state.textSel = null
  if (track) track = new ManualTrack(0)
  reschedule(false); refreshCaptions(); updateBackdrop(); touch(); syncUpload(); renderPanel()
  if (!reduced) setAuto(true)
}
function buildRail() {
  $('rail').replaceChildren(...ORDER.map((k) => {
    const b = el('button', { type: 'button', onclick: () => openStep(k) }, icon(k), el('span', {}, STEPS[k].label))
    b.dataset.k = k
    return b
  }))
}

const ASPECT_NAMES = { '4:5': 'Feed', '9:16': 'Story', '1:1': 'Kotak', '4:3': 'Album', '16:9': 'Lebar' }
function syncAspects() {
  $('aspects').replaceChildren(...Object.entries(ASPECT_NAMES).map(([k, label]) => {
    const [a, b] = ASPECTS[k], shape = el('i', { 'aria-hidden': 'true' }), s = 18 / Math.max(a, b)
    shape.style.width = `${a * s}px`; shape.style.height = `${b * s}px`
    return el('button', { type: 'button', 'aria-pressed': k === state.aspect, title: `${label}, ${k}`, onclick: (e) => { state.aspect = k; press($('aspects'), e.currentTarget); updateBackdrop(); fitStage(); commitSoon() } }, shape, label)
  }))
}
function syncPlay() {
  $('play').replaceChildren(icon(auto ? 'pause' : 'play'))
  $('play').setAttribute('aria-label', auto ? 'Jeda' : 'Putar')
}
const setButton = (id, name, label) => {
  $(id).replaceChildren(icon(name), ...(label ? [el('span', {}, label)] : []))
  if (label) { $(id).setAttribute('aria-label', label); $(id).title = label }
}

let lastLook = null
$('shuffle').onclick = () => {
  const pool = Object.keys(LOOKS).filter((k) => k !== lastLook && k !== activeLook())
  lastLook = pool[Math.floor(Math.random() * pool.length)]
  const formats = ['mini', 'square']
  S().format = formats[Math.floor(Math.random() * formats.length)]
  applyLook(lastLook); renderPanel()
  say(`Gaya: ${LOOKS[lastLook].label}. Tekan lagi untuk yang lain.`)
}
$('undo').onclick = undo
$('prev').onclick = () => step(-1)
$('forward').onclick = () => step(1)
$('play').onclick = () => setAuto(!auto)

/* ---------- stage input ---------- */

let drag = null
const norm = (e) => { const r = view.getBoundingClientRect(); return [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height] }
const textAt = (x, y) => [...S().texts].reverse().find(({ box: b, text: t }) => b && t.trim() && x > b[0] && x < b[0] + b[2] && y > b[1] && y < b[1] + b[3])
view.onpointerdown = (e) => {
  if (exporting) return
  const [x, y] = norm(e), hit = textAt(x, y)
  view.setPointerCapture(e.pointerId)
  if (hit) {
    drag = { text: hit, dx: hit.x - x, dy: hit.y - y }
    state.textSel = hit.id
    if (state.tab !== 'teks') openStep('teks'); else renderPanel()
    textsDirty = dirty = true
  } else drag = { x, y, moved: false, p: 0 }
}
view.onpointermove = (e) => {
  const [x, y] = norm(e)
  if (!drag) { view.style.cursor = textAt(x, y) ? 'move' : ''; return }
  if (drag.text) {
    // snaps to the middle so titles are easy to centre
    let nx = Math.max(0, Math.min(1, x + drag.dx))
    if (drag.text.align === 'center' && Math.abs(nx - 0.5) < 0.02) nx = 0.5
    drag.text.x = nx; drag.text.y = Math.max(0, Math.min(1, y + drag.dy))
    return touch()
  }
  if (!drag.moved) {
    if (Math.hypot(x - drag.x, y - drag.y) < 0.012) return
    setAuto(false); drag.moved = true; drag.p = P(time); drag.x = x
  }
  const gain = state.mode === 'video' ? 22 : 3.2
  track.push(time, limit(drag.p + (state.mode === 'deck' ? 1 : -1) * (x - drag.x) * gain), 0.05, state.mode)
}
view.onpointerup = view.onpointercancel = (e) => {
  if (!drag) return
  if (!drag.text) {
    if (drag.moved) track.push(time, state.mode === 'video' ? track.target : Math.round(track.target), 0.45, state.mode)
    else if (e.type === 'pointerup') step(1)
  }
  drag = null
}
let wheelLock = 0
view.addEventListener('wheel', (e) => {
  e.preventDefault()
  if (exporting || performance.now() < wheelLock) return
  wheelLock = performance.now() + (state.mode === 'video' ? 40 : 240)
  step(Math.sign(e.deltaY || e.deltaX) || 1)
}, { passive: false })
addEventListener('keydown', (e) => {
  if (exporting || $('saver').open) return
  const typing = e.target.matches?.('input:not([type=range]):not([type=checkbox]), textarea')
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z' && !e.shiftKey && !typing) { e.preventDefault(); undo(); return }
  if (e.target !== view && e.target !== document.body) return
  if (e.key === 'ArrowRight') step(1)
  else if (e.key === 'ArrowLeft') step(-1)
  else if (e.key === ' ') { e.preventDefault(); setAuto(!auto) }
})
$('full').onclick = () => {
  const failed = () => say('Layar penuh tidak didukung di browser ini.', true)
  $('stage').requestFullscreen ? $('stage').requestFullscreen().catch(failed) : failed()
}

const isFiles = (e) => e.dataTransfer?.types.includes('Files')
addEventListener('dragover', (e) => { if (isFiles(e) && dragFrom === null) { e.preventDefault(); document.body.classList.add('dragging') } })
addEventListener('dragleave', (e) => { if (!e.relatedTarget) document.body.classList.remove('dragging') })
addEventListener('drop', (e) => {
  if (!isFiles(e)) return
  e.preventDefault(); document.body.classList.remove('dragging')
  if (exporting) return
  const files = [...e.dataTransfer.files]
  const vid = files.find((f) => f.type.startsWith('video/')), pics = files.filter((f) => f.type.startsWith('image/'))
  if (vid && (state.mode === 'video' || !pics.length)) { openTemplate('video'); importClip(vid) }
  else if (pics.length) { if (state.mode === 'video') openTemplate('deck'); importPhotos(pics) }
  else say('Yang bisa dilepas di sini: foto atau klip video.', true)
})
addEventListener('beforeunload', (e) => { if (!isSample || !clip.sample) e.preventDefault() })

/* ---------- saving ---------- */

let kind = 'video', result = null
function outputSize() {
  const [a, b] = ASPECTS[state.aspect], k = state.quality / Math.min(a, b)
  return [Math.round(a * k / 2) * 2, Math.round(b * k / 2) * 2]
}
const fileName = (ext) => `momenku-${state.mode}-${state.aspect.replace(':', 'x')}.${ext}`
function forget() { if (result) URL.revokeObjectURL(result.url); result = null }
function saverView(title, ...kids) { $('saver-title').textContent = title; $('saver-body').replaceChildren(...kids.filter(Boolean)) }
function openSaver() {
  state.textSel = null; textsDirty = dirty = true
  forget(); chooseView()
  if (!$('saver').open) $('saver').showModal()
}
const close = () => $('saver').close()

function chooseView() {
  const [w, h] = outputSize(), video = kind === 'video'
  const kinds = el('div', { className: 'kinds', role: 'group', 'aria-label': 'Jenis hasil' },
    ...[['video', 'Video', 'Bergerak, siap diunggah'], ['gambar', 'Gambar', 'Satu bidikan dari pratinjau']].map(([k, label, hint]) =>
      el('button', { type: 'button', 'aria-pressed': k === kind, onclick: () => { kind = k; chooseView() } }, el('strong', {}, label), el('span', {}, hint))))
  const rows = el('div', { className: 'rows' },
    seg('Kualitas', { 720: 'Ringan', 1080: 'Bagus', 1440: 'Tajam' }, state.quality, (v) => { state.quality = +v; chooseView() }),
    video ? seg('Kehalusan', { 30: '30 fps', 60: '60 fps' }, state.fps, (v) => { state.fps = +v }) : null)
  saverView('Simpan hasil',
    usingSample() ? el('p', { className: 'warn' }, state.mode === 'video' ? 'Klipnya masih contoh. ' : 'Fotonya masih contoh. ', action(state.mode === 'video' ? 'Pakai klipku' : 'Pakai fotoku', () => { close(); openStep('foto'); pickMedia() }, 'link')) : null,
    kinds, rows,
    el('p', { className: 'note' }, `${ASPECT_NAMES[state.aspect]} ${state.aspect}, ${w} x ${h} piksel${video ? `, ${schedule.dur.toFixed(1)} detik. Awal dan akhirnya menyambung.` : '.'}`),
    el('div', { className: 'actions end' }, action('Batal', close), action(video ? 'Buat video' : 'Simpan gambar', video ? makeVideo : makeImage, 'main')))
}

function doneView(title, art, blob, name, note) {
  forget(); result = { url: URL.createObjectURL(blob) }
  art.src = result.url
  download(blob, name)
  saverView(title, art, el('p', { className: 'note' }, note),
    el('div', { className: 'actions end' }, action('Unduh lagi', () => download(blob, name)), action('Tutup', close, 'main')))
}

function makeImage() {
  saverView('Menyimpan gambar', el('p', { className: 'note', role: 'status' }, 'Sebentar, gambarnya sedang dibuat.'))
  const [w, h] = outputSize()
  state.textSel = null
  engine.setSize(w, h); textsDirty = true; dialKey = ''
  drawOverlays(P(time)); engine.render(P, time, config(), { samples: 32 })
  view.toBlob((b) => doneView('Gambar tersimpan', el('img', { alt: 'Hasil gambar', width: w, height: h }), b, fileName('png'), 'Cek folder Unduhan.'), 'image/png')
  dialKey = ''
  fitStage()
}

async function makeVideo() {
  const run = exporting = new AbortController(), wasTrack = track
  const bar = el('progress', { max: 1, value: 0, 'aria-label': 'Kemajuan video' }), left = el('p', { className: 'note', role: 'status' }, 'Menyiapkan...')
  saverView('Membuat videomu', bar, left, el('p', { className: 'note' }, 'Biarkan halaman ini tetap terbuka.'), el('div', { className: 'actions end' }, action('Batalkan', (e) => { e.currentTarget.disabled = true; left.textContent = 'Membatalkan...'; run.abort() })))
  sound.stopMusic()
  track = null; textsDirty = true; dialKey = ''
  const [width, height] = outputSize(), { dur } = schedule, cfg = config()
  engine.setSize(width, height)
  const began = performance.now()
  let finish
  try {
    const steps = []
    for (let t = 0.01, q = Math.round(schedule.P(0)); t < dur; t += 0.01) { const n = Math.round(schedule.P(t)); if (n !== q) { steps.push(t); q = n } }
    const audio = await sound.mix(dur, steps)
    const out = await renderVideo({
      canvas: view, width, height, fps: state.fps, duration: dur, audio, signal: run.signal,
      draw: (t) => { drawOverlays(schedule.P(t)); engine.render(schedule.P, t, cfg, { samples: 32 }) },
      onProgress: (f) => {
        if (run.signal.aborted) return
        bar.value = f
        const s = f > 0.04 ? Math.ceil((performance.now() - began) / f * (1 - f) / 1000) : 0
        left.textContent = `${Math.round(f * 100)}%${s ? `, sekitar ${s} detik lagi` : ''}`
      },
    })
    finish = () => doneView('Video tersimpan', el('video', { controls: true, loop: true, autoplay: !reduced, playsInline: true, width, height }), out.blob, fileName(out.ext),
      `${(out.blob.size / 1048576).toFixed(1)} MB, cek folder Unduhan.${out.silent ? ' Tanpa suara: encoder audio tidak ada di browser ini.' : ''}`)
  } catch (e) {
    finish = e.name === 'AbortError' ? chooseView
      : () => saverView('Video gagal dibuat', el('p', { className: 'warn' }, e.message), el('div', { className: 'actions end' }, action('Coba lagi', chooseView, 'main')))
  }
  exporting = null; track = wasTrack; dialKey = ''
  fitStage(); finish()
}
$('save').onclick = openSaver
$('saver').oncancel = (e) => { if (exporting) { e.preventDefault(); exporting.abort() } }
$('saver').onclose = () => {
  if ($('saver').open) return // reopened before this late event arrived
  forget(); $('saver-body').replaceChildren(); if (auto) sound.startMusic() }
$('saver').onclick = (e) => { if (e.target === $('saver') && !exporting) close() }

/* ---------- start ---------- */

async function start() {
  document.body.inert = true
  say('Menyiapkan...'); busy(0)
  buildRail(); syncAspects()
  setButton('undo', 'undo', 'Urungkan'); setButton('save', 'save', 'Simpan'); setButton('shuffle', 'dice', 'Acak gaya'); setButton('full', 'full', 'Layar penuh')
  setButton('prev', 'prev'); setButton('forward', 'forward'); syncPlay()
  await loadFonts()
  for (let i = 0; i < SAMPLE_COUNT; i++) {
    const s = samplePhoto(i)
    addPhoto(s.source, s.caption)
    busy((i + 1) / SAMPLE_COUNT)
    await new Promise((r) => setTimeout(r))
  }
  busy(null)
  useClip([sampleClipFrame(0)], true)
  refreshCaptions()
  if (!auto) track = new ManualTrack(0)
  reschedule(false); updateBackdrop(); fitStage(); renderPanel(); syncUpload(); commit()
  document.body.inert = false
  new ResizeObserver(fitStage).observe($('stage'))
  requestAnimationFrame(frame)
  buildSampleClip()
}

/* The sample clip is drawn in small batches after the page is already usable. */
async function buildSampleClip() {
  const n = TRAIL * DENSE, frames = []
  for (let i = 0; i < n; i++) {
    frames.push(sampleClipFrame(i / (n - 1)))
    if (i % 6 === 5) await new Promise((r) => setTimeout(r))
  }
  if (clip.sample) { useClip(frames, true); if (state.mode === 'video') reschedule(false) }
  sampleReady = true
  if (state.tab === 'template') renderPanel()
}

if (location.hash === '#uji') {
  // Frame-exact preview for visual checks: open index.html#uji, then call __app.seek(seconds).
  window.__app = {
    engine, state, schedule: () => schedule, photos: () => photos,
    seek(t) { exporting = { abort() {} }; textsDirty = true; drawOverlays(schedule.P(t)); return engine.render(schedule.P, t, config(), { samples: 24 }) },
    resume() { exporting = null; fitStage() },
  }
}
start()
