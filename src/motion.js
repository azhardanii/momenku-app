import { gsap } from 'gsap'
import { CustomEase } from 'gsap/CustomEase'

gsap.registerPlugin(CustomEase)

const deckEase = CustomEase.create('deck', 'M0,0 C0.5,0 0.3,1 1,1')
const wheelEase = CustomEase.create('wheel', 'M0,0 C0.42,0 0.38,1 1,1')
const sineInOut = gsap.parseEase('sine.inOut')

export const mod = (a, n) => ((a % n) + n) % n
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x))
const lerp = (a, b, t) => a + (b - a) * t
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t) }
const RAD = Math.PI / 180
const hash = (i) => { const s = Math.sin(i * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s) }

/* Every motion is a pure function of time: position P(t) counts cards.
   Motion blur and export both sample it at arbitrary moments. */

const MOVE = { deck: 0.5, wheel: 0.62 }
const REWIND_PER_CARD = 0.24

export function buildSchedule({ mode, count, hold, speed, ending }) {
  const n = Math.max(1, count)
  if (mode === 'video') {
    const run = (n - 1) / (9.5 * speed)
    const rest = 0.25
    const dur = 2 * (run + rest)
    return {
      dur,
      P(t) {
        const u = mod(t, dur)
        if (u < rest) return 0
        if (u < rest + run) return (n - 1) * sineInOut((u - rest) / run)
        if (u < 2 * rest + run) return n - 1
        return (n - 1) * (1 - sineInOut((u - 2 * rest - run) / run))
      },
      timeOf: () => 0,
    }
  }
  const mv = MOVE[mode] / speed
  const step = hold + mv
  const ease = mode === 'deck' ? deckEase : wheelEase
  const walk = (u) => {
    const k = Math.floor(u / step)
    return k + ease(clamp((u - k * step - hold) / mv))
  }
  if (ending === 'rewind' && n > 1) {
    const fwd = (n - 1) * step + hold
    const back = Math.max(0.6, (n - 1) * REWIND_PER_CARD / speed)
    const dur = fwd + back
    return {
      dur,
      P(t) {
        const u = mod(t, dur)
        return u < fwd ? Math.min(n - 1, walk(u)) : (n - 1) * (1 - sineInOut((u - fwd) / back))
      },
      timeOf: (p) => mod(Math.round(p), n) * step,
    }
  }
  const dur = n * step
  return {
    dur,
    P: (t) => Math.floor(t / dur) * n + walk(mod(t, dur)),
    timeOf: (p) => mod(Math.round(p), n) * step,
  }
}

/* Manual control: a short history of eased segments, readable at past times. */
export class ManualTrack {
  constructor(p) { this.segs = [{ t0: -1e9, dur: 0, a: p, b: p, ease: (x) => x }] }
  P(t) {
    for (let i = this.segs.length - 1; i >= 0; i--) {
      const s = this.segs[i]
      if (t >= s.t0) return s.dur ? lerp(s.a, s.b, s.ease(clamp((t - s.t0) / s.dur))) : s.b
    }
    return this.segs[0].a
  }
  get target() { return this.segs[this.segs.length - 1].b }
  push(t, to, dur, mode) {
    const ease = dur < 0.1 ? (x) => x : mode === 'deck' ? deckEase : wheelEase
    this.segs.push({ t0: t, dur, a: this.P(t), b: to, ease })
    if (this.segs.length > 90) this.segs.shift()
  }
  moving(t) { const s = this.segs[this.segs.length - 1]; return t < s.t0 + s.dur + 0.9 }
}

const base = () => ({
  key: 0, photo: 0, x: 0, y: 0, z: 0, rx: 0, ry: 0, rz: 0, alpha: 1, order: 0,
  exposure: 1, glare: 0, glarePos: 0, bend: 0, shadow: 1, lift: 0.1, defocus: 0, main: false,
})

function deckPoses(P, t, n, o) {
  const p = P(t)
  const p1 = P(t - 0.16), p2 = P(t - 0.34)
  const q = clamp(p - p2, -1, 1)
  const fwd = Math.max(0, q), rev = Math.max(0, -q)
  const out = []
  for (let i = Math.ceil(p - 1); i < p + 4; i++) {
    const d = i - p
    if (d <= -0.999) continue
    const c = base()
    c.key = i; c.photo = mod(i, n)
    const wob = (hash(c.photo) - 0.5) * 2
    c.order = 100 - d
    if (d >= 0) {
      c.x = -0.4 * d; c.y = 0.31 * d; c.z = -0.28 * d * o.depth
      c.rz = wob * 1.1 * RAD - fwd * 1.6 * RAD
      c.ry = -fwd * 9 * o.depth * RAD + rev * 7 * o.depth * RAD
      c.rx = fwd * 3 * o.depth * RAD
      c.alpha = clamp(4 - d)
      c.exposure = 1 + 0.62 * fwd - 0.36 * rev
      c.glare = 1.15 * Math.sqrt(fwd) * smooth(1.6, 0.2, d)
      c.glarePos = lerp(0.6, -0.85, clamp((p1 - p2) / Math.max(1e-4, p - p2)))
    } else {
      const e = -d
      c.x = 7.2 * e; c.y = -8 * Math.pow(e, 1.25); c.z = 5.6 * e * o.depth
      c.rz = wob * 1.1 * RAD * (1 - e) - 13 * e * RAD
      c.ry = -26 * Math.sin(Math.PI * Math.min(1, e * 1.1)) * o.depth * RAD
      c.rx = -16 * Math.sin(Math.PI * e) * o.depth * RAD
      c.bend = 0.05 * Math.sin(Math.PI * clamp(e * 1.6)) * o.depth
      c.lift = 0.1 + e * 1.6
      c.shadow = clamp(1 - e * 0.9)
      c.exposure = 1 + 0.22 * clamp(e * 5)
      c.defocus = e * 0.05
    }
    out.push(c)
  }
  return out
}

const PIVOT_Y = -6.94, RADIUS = 4.3, FACE_Y = 0.82

function wheelPoses(P, t, n, o) {
  const p0 = P(t)
  const out = []
  for (let i = Math.floor(p0 - 11); i <= p0 + 11; i++) {
    // Neighbours answer later than the centre, so the move ripples outward.
    const near = Math.max(0, Math.abs(i - p0) - 1)
    const d = i - P(t - near * 0.032)
    const ad = Math.abs(d)
    if (ad > 9.6) continue
    const c = base()
    c.key = i; c.photo = mod(i, n)
    const L = 1 - smooth(0, 0.56, ad)
    const side = clamp(d / 0.5, -1, 1)
    const th = (d * 5.5 + side * 13.5) * RAD, R = RADIUS + 0.07 * ad
    const F = 1 - L
    c.x = lerp(0, Math.sin(th) * R, F)
    c.y = lerp(FACE_Y, PIVOT_Y + Math.cos(th) * R, F)
    c.z = lerp(0.6, -0.1 * ad, F) * o.depth
    c.rz = -th * F
    c.ry = -side * 70 * RAD * Math.pow(F, 0.6)
    c.bend = 0.035 * Math.sin(Math.PI * F) * o.depth
    c.alpha = 1 - smooth(8.2, 9.5, ad)
    c.order = 100 + (L > 0.02 ? 50 + L : 0) - ad
    c.lift = 0.12 + L * 0.7
    c.glare = 0.55 * smooth(0, 0.2, ad) * L * 2
    c.glarePos = clamp(d * 4, -1.2, 1.2)
    out.push(c)
  }
  return out
}

function videoPoses(P, t, n) {
  const p = P(t)
  const v = clamp(Math.abs(p - P(t - 0.1)))
  const out = []
  for (let i = Math.max(0, Math.ceil(p - 5)); i < p + 6; i++) {
    const d = i - p
    const c = base()
    c.key = i; c.photo = Math.min(n - 1, i)
    c.exposure = 1 + 0.16 * v
    c.order = 100 - d
    if (d >= 0) {
      c.x = -0.9 * Math.pow(d, 0.72); c.y = 1.04 * Math.pow(d, 0.76); c.z = -0.3 * d - 0.1
      c.alpha = clamp(6 - d)
      c.lift = 0.25
    } else {
      const e = -d
      c.x = 2.15 * e; c.y = -2.1 * Math.pow(e, 1.08); c.z = 0.95 * e - 0.1
      c.rz = -7 * Math.min(1.6, e * 0.8) * RAD
      c.ry = -7 * Math.min(1, e) * RAD
      c.defocus = 0.035 * e
      c.lift = 0.25 + e * 0.35
      c.alpha = clamp((5 - e) * 2)
    }
    out.push(c)
  }
  const m = base()
  m.key = 'main'; m.main = true; m.photo = p; m.order = 1000; m.lift = 0.4
  out.push(m)
  return out
}

export function poses(mode, P, t, n, o) {
  if (mode === 'deck') return deckPoses(P, t, n, o)
  if (mode === 'wheel') return wheelPoses(P, t, n, o)
  return videoPoses(P, t, n)
}
