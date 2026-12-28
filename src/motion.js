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

export const MOVE = {
  deck: 0.5, wheel: 0.62, karusel: 0.7, sampul: 0.6, pita: 0.6, tebar: 0.55, jemur: 0.7,
  lorong: 0.75, balik: 0.7, spiral: 0.7, dinding: 0.7, rolodeks: 0.6,
  kocok: 0.65, buku: 0.8, hujan: 0.7, slot: 1.1, globe: 0.8, kubus: 0.7, orbit: 0.8,
  ledak: 0.9, angin: 0.9, zoom: 0.9, cetak: 1.3, mozaik: 0.8,
}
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
  exposure: 1, glare: 0, glarePos: 0, bend: 0, shadow: 1, lift: 0.1, defocus: 0, main: false, peg: false,
  size: 1, develop: 1, clip: -1e3,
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

/* The styles below place every card from its distance d to the current position, and take
   any per-card variation from the photo number, so a loop always closes without a jump.
   o.w and o.h are the card's size, o.half is half the visible width, all in stage units. */

function around(P, t, n, reach, place) {
  const p = P(t), out = []
  for (let i = Math.ceil(p - reach); i <= p + reach; i++) {
    const c = base(), d = i - p
    c.key = i; c.photo = mod(i, n)
    place(c, d, Math.abs(d))
    out.push(c)
  }
  return out
}
const focus = (ad) => 1 - smooth(0, 0.8, ad)
const sweep = (c, d, ad) => { c.glare = 0.7 * smooth(0, 0.25, ad) * smooth(1, 0.4, ad); c.glarePos = clamp(d * 2, -1.2, 1.2) }

function karuselPoses(P, t, n, o) {
  const R = 4.1
  return around(P, t, n, 4, (c, d, ad) => {
    const th = d * 45 * RAD, near = (Math.cos(th) + 1) / 2
    c.x = Math.sin(th) * R; c.y = (1 - near) * 1.5; c.z = (near - 1) * 2 * R * o.depth
    c.ry = Math.sin(th) * 38 * RAD
    c.order = 100 + near * 20
    c.exposure = 0.5 + 0.5 * near
    c.defocus = 0.03 * (1 - near)
    c.alpha = 1 - smooth(3.4, 3.95, ad)
    c.lift = 0.3
    sweep(c, d, ad)
  })
}

function sampulPoses(P, t, n, o) {
  return around(P, t, n, 7, (c, d, ad) => {
    const a = clamp(d, -1, 1)
    c.x = a * o.w * 0.72 + (d - a) * o.w * 0.3
    c.z = -Math.abs(a) * 1.8 * o.depth - ad * 0.15
    c.ry = -a * 58 * RAD
    c.order = 100 - ad
    c.exposure = 1 - 0.3 * Math.abs(a)
    c.alpha = 1 - smooth(5.6, 6.8, ad)
    c.lift = 0.2
    sweep(c, d, ad)
  })
}

function pitaPoses(P, t, n, o) {
  const tilt = -8 * RAD, pitch = o.w + 0.16
  const v = clamp(P(t) - P(t - 0.14), -1, 1)
  return around(P, t, n, Math.min(9, o.half / pitch + 1.5), (c, d, ad) => {
    const L = focus(ad)
    c.x = d * pitch * Math.cos(tilt); c.y = d * pitch * Math.sin(tilt)
    c.z = L * 1.3 * o.depth
    c.rz = tilt; c.ry = -v * 16 * RAD * o.depth
    c.order = 100 + L * 20 - ad
    c.exposure = 0.78 + 0.22 * L
    c.lift = 0.1 + L * 0.7
    sweep(c, d, ad)
  })
}

function tebarPoses(P, t, n, o) {
  const p = P(t), out = [], reachX = Math.min(o.half * 0.62, 4.6)
  for (let i = Math.ceil(p - 9); i < p + 1; i++) {
    const d = i - p, c = base()
    c.key = i; c.photo = mod(i, n)
    const h1 = hash(c.photo + 1) - 0.5, h2 = hash(c.photo + 40) - 0.5
    // golden-angle spread, so neighbours never land on the same spot
    const a = c.photo * 2.4, push = lerp(0.12, 1, smooth(0, 1, -d))
    c.x = (Math.cos(a) * 0.85 + h1 * 0.4) * reachX * push
    c.y = (Math.sin(a) * 0.85 + h2 * 0.4) * 1.9 * push
    c.rz = (h1 + h2) * 34 * RAD
    c.order = 100 + d
    c.alpha = 1 - smooth(7.8, 8.9, -d)
    c.exposure = 1 - 0.16 * smooth(0, 1, -d)
    if (d > 0) {
      c.z = 9 * d * Math.min(1.3, o.depth); c.y += 2.4 * d
      c.rz += d * 38 * RAD * (h1 < 0 ? -1 : 1); c.rx = -34 * d * o.depth * RAD
      c.lift = 0.1 + d * 2.2; c.shadow = 1 - d * 0.7
      c.defocus = d * 0.05
      c.alpha = clamp((1 - d) * 4)
    }
    out.push(c)
  }
  return out
}

export const ropeY = (x) => 2.75 + 0.022 * x * x

function jemurPoses(P, t, n, o) {
  const pitch = o.w + 0.65, hang = o.h / 2 - 0.12
  // the prints lag behind the line, then swing past upright once it stops
  const swing = (P(t - 0.03) - P(t - 0.2)) * 0.55 - (P(t - 0.24) - P(t - 0.44)) * 0.4 + (P(t - 0.48) - P(t - 0.68)) * 0.16
  return around(P, t, n, Math.min(9, o.half / pitch + 1.5), (c, d, ad) => {
    const x = d * pitch, a = clamp(swing, -0.4, 0.4) + (hash(c.photo) - 0.5) * 5 * RAD
    c.x = x + Math.sin(a) * hang; c.y = ropeY(x) - Math.cos(a) * hang
    c.rz = a; c.ry = -clamp(swing, -0.4, 0.4) * 0.5 * o.depth
    c.order = 100 - ad
    c.exposure = 0.88 + 0.12 * focus(ad)
    c.lift = 0.55; c.peg = true
    sweep(c, d, ad)
  })
}

function lorongPoses(P, t, n, o) {
  const p = P(t), out = []
  for (let i = Math.ceil(p - 0.999); i < p + 8; i++) {
    const d = i - p, c = base()
    c.key = i; c.photo = mod(i, n)
    const a = c.photo * 2.4 + 0.6, r = smooth(0, 1, Math.abs(d))
    c.order = 100 - d
    c.rz = (hash(c.photo) - 0.5) * 16 * RAD * r
    if (d >= 0) {
      c.x = Math.cos(a) * r * Math.min(o.half * 0.85, 5); c.y = Math.sin(a) * r * 3.6
      c.z = -5 * d * o.depth
      c.ry = -Math.cos(a) * r * 24 * RAD; c.rx = Math.sin(a) * r * 16 * RAD
      c.exposure = 1 / (1 + 0.15 * d)
      c.alpha = 1 - smooth(6.4, 7.9, d)
      c.defocus = 0.012 * d
    } else {
      const e = -d
      c.x = -Math.cos(a) * e * e * 6; c.y = -Math.sin(a) * e * e * 5
      c.z = 11 * e * e * Math.min(1.2, o.depth)
      c.alpha = 1 - smooth(0.45, 0.95, e)
      c.defocus = 0.12 * e
    }
    c.lift = 0.5
    out.push(c)
  }
  return out
}

function balikPoses(P, t, n, o) {
  return around(P, t, n, 1, (c, d, ad) => {
    // both prints share one turn; each is only there for its own half
    const turn = Math.sin(Math.PI * Math.min(1, ad))
    c.ry = -d * Math.PI
    c.z = turn * 1.6 * o.depth
    c.rz = -2 * RAD
    c.rx = turn * 7 * RAD
    c.alpha = ad < 0.5 ? 1 : 0
    c.lift = 0.5 + turn * 0.6
    sweep(c, d * 1.6, ad * 1.6)
  })
}

function spiralPoses(P, t, n, o) {
  const R = Math.min(3.3, o.half * 0.8)
  return around(P, t, n, 7, (c, d, ad) => {
    const th = d * 52 * RAD, near = (Math.cos(th) + 1) / 2
    c.x = Math.sin(th) * R; c.y = -d * 1.15; c.z = ((near - 1) * 2.4 * R + focus(ad) * 1.2) * o.depth
    c.ry = Math.sin(th) * 40 * RAD; c.rz = -Math.sin(th) * 6 * RAD
    c.order = 100 + near * 20 - ad * 0.3
    c.exposure = 0.55 + 0.45 * near
    c.defocus = 0.03 * (1 - near)
    // cards fade before they climb into the title
    c.alpha = (1 - smooth(5.8, 6.9, ad)) * (1 - smooth(1.8, 3, -d))
    c.lift = 0.35
    sweep(c, d, ad)
  })
}

function dindingPoses(P, t, n, o) {
  const p = P(t), out = [], tilt = -5 * RAD, px = o.w + 0.24, py = o.h + 0.24
  const reach = Math.min(6, o.half / px + 1.2)
  for (const r of [0, -1, 1]) {
    // the outer rows slide against the middle one
    const at = r ? -p - 0.5 : p
    for (let i = Math.ceil(at - reach); i <= at + reach; i++) {
      const d = i - at, c = base(), L = r ? 0 : focus(Math.abs(d))
      c.key = `${r}:${i}`; c.photo = mod(r ? r * 4 - i : i, n)
      const x = d * px, y = r * py
      c.x = x * Math.cos(tilt) - y * Math.sin(tilt); c.y = x * Math.sin(tilt) + y * Math.cos(tilt)
      c.z = L * 3 * o.depth; c.rz = tilt * (1 - L)
      c.order = 100 + L * 30 - Math.abs(d) * 0.5
      c.exposure = 0.74 + 0.26 * L
      c.lift = 0.08 + L * 1.2
      if (!r) sweep(c, d, Math.abs(d))
      out.push(c)
    }
  }
  return out
}

function rolodeksPoses(P, t, n, o) {
  const p = P(t), out = [], arm = o.h / 2 + 0.35, hub = 0.5 - arm
  for (let i = Math.ceil(p - 0.999); i < p + 6; i++) {
    const d = i - p, e = -d, c = base()
    c.key = i; c.photo = mod(i, n)
    const th = d >= 0 ? -d * 9 * RAD : e * 125 * RAD
    c.y = hub + Math.cos(th) * arm + Math.max(0, d) * 0.5
    c.z = (Math.sin(th) * arm - Math.max(0, d) * 0.5) * Math.min(1.3, o.depth)
    c.rx = th
    c.rz = (hash(c.photo) - 0.5) * 2 * RAD
    c.order = 100 - d
    c.exposure = d >= 0 ? 1 - 0.07 * d : 1
    c.alpha = d >= 0 ? clamp(6 - d) : 1 - smooth(0.6, 0.98, e)
    c.bend = d < 0 ? 0.04 * Math.sin(Math.PI * clamp(e)) : 0
    c.lift = d < 0 ? 0.3 + 0.8 * Math.sin(Math.PI * clamp(e)) : 0.15
    out.push(c)
  }
  return out
}

function kocokPoses(P, t, n, o) {
  const p = P(t), out = []
  for (let i = Math.ceil(p - 0.999); i < p + 5; i++) {
    const d = i - p, c = base()
    c.key = i; c.photo = mod(i, n)
    const wob = (hash(c.photo) - 0.5) * 5 * RAD
    // the top print slides out to one side, then tucks in under the pile
    const e = Math.max(0, -d), out1 = Math.sin(Math.PI * e), depth = d >= 0 ? d : e * 4
    c.x = out1 * o.w * 1.12 * (c.photo % 2 ? -1 : 1)
    c.y = depth * 0.2; c.z = -depth * 0.2 * o.depth + out1 * 0.8
    c.rz = wob + out1 * 12 * RAD * (c.photo % 2 ? 1 : -1)
    c.ry = out1 * 16 * RAD * (c.photo % 2 ? 1 : -1) * o.depth
    c.order = d >= 0 ? 100 - d : e < 0.5 ? 110 : 90
    c.alpha = d >= 0 ? clamp(5 - d) : 1
    c.exposure = 1 - 0.05 * depth
    c.lift = 0.12 + out1 * 0.9
    out.push(c)
  }
  return out
}

function bukuPoses(P, t, n, o) {
  const p = P(t), out = []
  for (let i = Math.ceil(p - 4); i < p + 4; i++) {
    const d = i - p, e = clamp(-d), th = e * Math.PI
    // one print per side of the page, so neither is ever seen mirrored
    for (const back of [false, true]) {
      const c = base()
      c.key = `${back}${i}`; c.photo = mod(i, n)
      c.alpha = back === e > 0.5 ? (d >= 0 ? clamp(4 - d) : clamp(4 + d)) : 0
      const under = d >= 0 ? d : Math.max(0, -d - 1)
      c.x = Math.cos(th) * (o.w / 2 + 0.06) + (d >= 0 ? 1 : -1) * under * 0.07
      c.y = -under * 0.05
      c.z = Math.sin(th) * o.w / 2
      c.ry = back ? Math.PI - th : -th
      c.bend = 0.05 * Math.sin(th) * o.depth * (back ? -1 : 1)
      c.order = d >= 0 ? 100 - d : d > -1 ? 120 : 110 + d
      c.exposure = 1 - 0.06 * under
      c.lift = 0.12 + Math.sin(th) * 0.7
      out.push(c)
    }
  }
  return out
}

function hujanPoses(P, t, n, o) {
  return around(P, t, n, 5, (c, d, ad) => {
    const L = focus(ad), F = 1 - L, a = c.photo * 2.4, side = c.photo % 2 ? 1 : -1
    c.x = side * (0.45 + 0.5 * hash(c.photo + 7)) * Math.min(o.half, 6) * F
    c.y = d * 2.1; c.z = (-1 - 5 * hash(c.photo + 3)) * F * o.depth + L * 0.8
    c.rz = Math.sin(a) * 26 * RAD * F + d * 8 * RAD * F
    c.rx = Math.sin(d * 1.7 + a) * 28 * RAD * F * o.depth; c.ry = Math.cos(d * 1.3 + a) * 30 * RAD * F * o.depth
    c.size = lerp(0.56, 1, L)
    c.order = 100 + L * 40 + c.z
    c.exposure = 0.8 + 0.2 * L
    c.defocus = 0.03 * F
    c.alpha = 1 - smooth(4.2, 5, ad)
    c.lift = 0.4 + L * 0.4
  })
}

function slotPoses(P, t, n, o) {
  const out = [], a = 36 * RAD, R = (o.h + 0.2) / 2 / Math.sin(a / 2)
  // the side reels turn more often per step, but always whole photos, so every stop lines up
  for (const [col, turns, late] of [[0, 1, 0], [-1, 3, 0.06], [1, -2, 0.12]]) {
    const q = P(t - late) * turns
    for (let i = Math.ceil(q - 2.4); i <= q + 2.4; i++) {
      const d = i - q, th = d * a, c = base()
      c.key = `${col}:${i}`; c.photo = mod(i + col * 5, n)
      c.x = col * (o.w + 0.22); c.y = Math.sin(th) * R; c.z = (Math.cos(th) - 1) * R
      c.rx = -th
      c.order = 100 + Math.cos(th) * 20 + (col ? 0 : 1)
      c.exposure = (0.35 + 0.65 * Math.cos(th)) * (col ? 0.82 : 1)
      c.alpha = 1 - smooth(1.9, 2.4, Math.abs(d))
      c.lift = 0.15
      if (!col) sweep(c, d, Math.abs(d))
      out.push(c)
    }
  }
  return out
}

function globePoses(P, t, n, o) {
  const out = [], R = 3.5
  for (const r of [0, 1, -1]) {
    const lat = r * 44 * RAD
    out.push(...around((u) => P(u) - r * r * 0.5, t, n, 4.5, (c, d, ad) => {
      const th = d * 40 * RAD, L = r ? 0 : focus(ad), z = Math.cos(lat) * Math.cos(th), near = (z + 1) / 2
      c.key = `${r}:${c.key}`; c.photo = mod(c.photo + r * 4, n)
      c.x = Math.cos(lat) * Math.sin(th) * R; c.y = Math.sin(lat) * R; c.z = (z - 1) * R * o.depth + L * 2
      c.ry = th; c.rx = -lat
      c.size = 1 + L * 0.75
      c.order = 100 + near * 30 + L * 20
      c.exposure = 0.3 + 0.7 * near
      c.alpha = 1 - smooth(4.1, 4.5, ad)
      c.lift = 0.2 + L * 0.6
      if (!r) sweep(c, d, ad)
    }))
  }
  return out
}

function kubusPoses(P, t, n, o) {
  // at rest the cube is turned a little, so its next side already shows
  return around(P, t, n, 1.6, (c, d, ad) => {
    const th = d * 90 * RAD - 24 * RAD, half = o.w / 2, turn = Math.sin(Math.PI * mod(d, 1))
    c.x = Math.sin(th) * half; c.z = (Math.cos(th) - 1) * half - turn * 1.6 * o.depth
    c.y = turn * 0.35; c.ry = th
    c.order = 100 + Math.cos(th) * 10
    c.exposure = 0.72 + 0.34 * Math.max(0, Math.cos(th))
    c.alpha = Math.cos(th) > -0.1 ? 1 : 0
    c.shadow = Math.max(0, Math.cos(th)); c.lift = 0.5
    c.glare = 0.6 * turn; c.glarePos = clamp(d * 1.5, -1.2, 1.2)
  })
}

function orbitPoses(P, t, n, o) {
  const Rx = Math.min(4.1, o.half * 0.86)
  return around(P, t, n, 4.5, (c, d, ad) => {
    const L = smooth(1, 0, ad), F = 1 - L, th = d * 40 * RAD, near = (Math.cos(th) + 1) / 2
    c.x = Math.sin(th) * Rx * F; c.y = (-2.9 * Math.cos(th) + Math.sin(th) * 0.8) * F
    c.z = (Math.cos(th) * 2.4 - 1) * F * o.depth
    c.rz = -Math.sin(th) * 12 * RAD * F; c.ry = Math.sin(th) * 30 * RAD * F
    c.size = lerp(0.34, 1, L)
    c.order = 100 + near * 10 + L * 30
    c.exposure = lerp(0.55 + 0.45 * near, 1, L)
    c.alpha = 1 - smooth(4.1, 4.5, ad)
    c.lift = 0.3 + L * 0.4
    c.glare = 0.7 * Math.sin(Math.PI * L); c.glarePos = clamp(d * 2, -1.2, 1.2)
  })
}

function ledakPoses(P, t, n, o) {
  const p = P(t), burst = Math.sin(Math.PI * mod(p, 1))
  return around(P, t, n, 5, (c, d, ad) => {
    const a = c.photo * 2.4 + 0.4, far = 0.6 + 0.4 * hash(c.photo + 9), wob = hash(c.photo) - 0.5
    c.x = Math.cos(a) * far * burst * Math.min(o.half, 6.5) * 0.95 + wob * 0.5
    c.y = Math.sin(a) * far * burst * 4 - wob * 0.3
    c.z = burst * (hash(c.photo + 21) * 7 - 3) * o.depth
    c.rz = wob * 14 * RAD * Math.min(1, ad) + burst * wob * 130 * RAD
    c.rx = burst * Math.sin(a) * 34 * RAD * o.depth; c.ry = -burst * Math.cos(a) * 34 * RAD * o.depth
    c.size = 1 - burst * 0.4
    c.order = 100 - ad
    c.exposure = 1 + burst * 0.18
    c.alpha = 1 - smooth(4, 4.9, ad)
    c.lift = 0.12 + burst * 1.2
  })
}

function anginPoses(P, t, n, o) {
  return around(P, t, n, Math.min(9, o.half / 1.9 + 2), (c, d, ad) => {
    const L = focus(ad), F = 1 - L, h = hash(c.photo + 5), a = c.photo * 1.9
    c.x = -d * 1.9 - clamp(d, -1, 1) * 1.3
    c.y = ((h - 0.55) * 6.4 + Math.sin(d * 1.4 + a) * 0.9) * F
    c.z = (-2 - 5 * hash(c.photo + 31)) * F * o.depth + Math.sin(Math.PI * L) * 1.5
    c.ry = Math.sin(d * 1.9 + a) * 52 * RAD * F; c.rx = Math.sin(d * 1.8 + a) * 40 * RAD * F; c.rz = (d * 24 + (h - 0.5) * 50) * RAD * F
    c.bend = 0.07 * F * Math.sin(d * 2 + a)
    c.size = lerp(0.6, 1, L)
    c.order = 100 + L * 40 + c.z
    c.defocus = 0.03 * F
    c.lift = 0.5 + F * 0.5
  })
}

function zoomPoses(P, t, n, o) {
  // each print sits inside the photo of the one before it; the view falls through them all
  const q = 0.34, shift = o.wy / (1 - q)
  const p = P(t), out = []
  for (let i = Math.ceil(p - 0.999); i < p + 4; i++) {
    const d = i - p, c = base()
    c.key = i; c.photo = mod(i, n)
    c.size = Math.pow(q, d); c.y = shift * (1 - c.size)
    c.order = 100 + d
    c.alpha = d < 0 ? 1 - smooth(0.55, 0.98, -d) : clamp((4 - d) * 2)
    c.lift = 0.35
    out.push(c)
  }
  return out
}

export const SLOT_Y = -2.2 // where prints leave the instant camera

function cetakPoses(P, t, n, o) {
  const p = P(t), out = [], rest = SLOT_Y - 0.1 + o.h / 2
  for (let i = Math.ceil(p - 0.999); i < p + 1; i++) {
    const d = i - p, c = base()
    c.key = i; c.photo = mod(i, n)
    const wob = hash(c.photo) - 0.5
    if (d >= 0) {
      // out of the slot first, then the picture slowly appears
      const slide = smooth(0.3, 1, d)
      c.y = rest - slide * o.h * 1.02
      c.clip = SLOT_Y - c.y
      c.develop = 1 - smooth(0, 0.42, d)
      c.order = 90
    } else {
      const e = smooth(0, 0.75, -d)
      c.x = (wob < 0 ? -1 : 1) * e * (o.half + o.w * 0.8); c.y = rest + e * 3.4; c.z = e * 3 * o.depth
      c.rz = (wob < 0 ? 1 : -1) * e * 38 * RAD; c.ry = (wob < 0 ? -1 : 1) * e * 30 * RAD * o.depth
      c.alpha = 1 - smooth(0.7, 1, e)
      c.order = 95; c.lift = 0.1 + e // both stay behind the camera front
    }
    out.push(c)
  }
  return out
}

function mozaikPoses(P, t, n, o) {
  // every photo owns one cell; a few photos are repeated so the wall never looks empty
  const total = n * Math.ceil(12 / n), W = Math.min(o.half * 1.88, 15), H = 7.6
  let cols = 1, cell = 0
  for (let k = 1; k <= total; k++) {
    const s = Math.min(W / k / (o.w + 0.3), H / Math.ceil(total / k) / (o.h + 0.3))
    if (s > cell) { cell = s; cols = k }
  }
  const rows = Math.ceil(total / cols), p = P(t), out = []
  for (let i = 0; i < Math.min(total, 40); i++) {
    const c = base(), row = Math.floor(i / cols), inRow = Math.min(cols, total - row * cols)
    const d = mod(i - p + n / 2, n) - n / 2, L = i < n ? smooth(0.95, 0, Math.abs(d)) : 0, F = 1 - L
    c.key = i; c.photo = i % n
    c.x = (i - row * cols - (inRow - 1) / 2) * cell * (o.w + 0.3) * F
    c.y = ((rows - 1) / 2 - row) * cell * (o.h + 0.3) * F
    c.z = Math.sin(Math.PI * L) * 1.5 * o.depth
    c.rz = (hash(c.photo) - 0.5) * 5 * RAD * F; c.ry = Math.sin(Math.PI * L) * 24 * RAD * o.depth * (d < 0 ? 1 : -1)
    c.size = lerp(cell, 1, L)
    c.order = 100 + L * 40 + (i % 7) * 0.1
    c.exposure = 0.8 + 0.2 * L
    c.lift = 0.12 + L * 0.9
    out.push(c)
  }
  return out
}

const POSES = {
  kocok: kocokPoses, buku: bukuPoses, hujan: hujanPoses, slot: slotPoses, globe: globePoses, kubus: kubusPoses,
  orbit: orbitPoses, ledak: ledakPoses, angin: anginPoses, zoom: zoomPoses, cetak: cetakPoses, mozaik: mozaikPoses,
  deck: deckPoses, wheel: wheelPoses, video: videoPoses,
  karusel: karuselPoses, sampul: sampulPoses, pita: pitaPoses, tebar: tebarPoses, jemur: jemurPoses,
  lorong: lorongPoses, balik: balikPoses, spiral: spiralPoses, dinding: dindingPoses, rolodeks: rolodeksPoses,
}
export const poses = (mode, P, t, n, o) => POSES[mode](P, t, n, o)
