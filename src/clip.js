import { ALL_FORMATS, BlobSource, CanvasSink, Input } from 'mediabunny'
import { canvas } from './art.js'

const SIDE = 720, MAX_SECONDS = 10
const copy = (src, w, h) => { const c = canvas(w, h); c.getContext('2d').drawImage(src, 0, 0, w, h); return c }

/* Decodes the clip directly: a few seconds instead of one slow seek per frame. */
async function decode(file, n, onProgress) {
  const input = new Input({ source: new BlobSource(file), formats: ALL_FORMATS })
  const track = await input.getPrimaryVideoTrack()
  if (!track || !(await track.canDecode())) throw new Error('codec')
  const from = Math.max(0, await track.getFirstTimestamp()), length = (await track.computeDuration()) - from
  const span = Math.min(length, MAX_SECONDS)
  const times = Array.from({ length: n }, (_, i) => from + span * i / n)
  const sink = new CanvasSink(track, { poolSize: 2 })
  const frames = []
  for await (const f of sink.canvasesAtTimestamps(times)) {
    const src = f?.canvas
    if (src) { const k = Math.min(1, SIDE / Math.max(src.width, src.height)); frames.push(copy(src, Math.round(src.width * k), Math.round(src.height * k))) }
    else if (frames.length) frames.push(frames[frames.length - 1])
    onProgress((frames.length) / n)
  }
  if (frames.length < 2) throw new Error('empty')
  return { frames, cut: length > MAX_SECONDS }
}

/* Slower path for files only the browser's own player can open. */
async function seek(file, n, onProgress) {
  const v = document.createElement('video'), url = URL.createObjectURL(file)
  v.muted = true; v.playsInline = true; v.preload = 'auto'; v.src = url
  try {
    await new Promise((ok, no) => { v.onloadeddata = ok; v.onerror = () => no(new Error('load')) })
    const span = Math.min(v.duration, MAX_SECONDS), k = Math.min(1, SIDE / Math.max(v.videoWidth, v.videoHeight)), frames = []
    for (let i = 0; i < n; i++) {
      await new Promise((ok, no) => {
        const stop = setTimeout(() => no(new Error('seek')), 8000)
        v.onseeked = () => { clearTimeout(stop); ok() }
        v.currentTime = Math.max(0, Math.min(span * i / n + 0.001, v.duration - 0.01))
      })
      frames.push(copy(v, Math.round(v.videoWidth * k), Math.round(v.videoHeight * k)))
      onProgress(i / n)
    }
    return { frames, cut: v.duration > MAX_SECONDS }
  } finally { URL.revokeObjectURL(url) }
}

export async function readClip(file, n, onProgress) {
  try { return await decode(file, n, onProgress) } catch { return seek(file, n, onProgress) }
}
