/* Card flick made from filtered noise, plus an optional music file. */
export function flickBuffer(ctx) {
  const sr = ctx.sampleRate, n = Math.floor(sr * 0.16), b = ctx.createBuffer(1, n, sr), d = b.getChannelData(0)
  let lp = 0, prev = 0
  for (let i = 0; i < n; i++) {
    const t = i / sr
    const swish = Math.exp(-Math.pow((t - 0.045) / 0.03, 2)) * 0.5
    const tap = t > 0.085 ? Math.exp(-(t - 0.085) * 95) * 0.9 : 0
    const white = Math.random() * 2 - 1
    const k = 0.18 + 0.5 * Math.min(1, t / 0.09)
    lp += (white - lp) * k
    d[i] = (lp - prev * 0.72) * (swish + tap)
    prev = lp
  }
  return b
}

export class Sound {
  constructor() { this.flick = false; this.music = null; this.volume = 0.7; this.last = 0 }
  ctx() { this.ac ||= new AudioContext(); if (this.ac.state === 'suspended') this.ac.resume(); return this.ac }
  play() {
    const ac = this.ctx()
    if (ac.currentTime - this.last < 0.05 && this.last) return
    this.last = ac.currentTime
    this.buf ||= flickBuffer(ac)
    const s = ac.createBufferSource(), g = ac.createGain()
    s.buffer = this.buf; s.playbackRate.value = 0.9 + Math.random() * 0.25; g.gain.value = 0.7
    s.connect(g).connect(ac.destination); s.start()
  }
  async loadMusic(file) { this.music = { name: file.name, buffer: await this.ctx().decodeAudioData(await file.arrayBuffer()) } }
  startMusic() {
    this.stopMusic()
    if (!this.music) return
    const ac = this.ctx(), s = ac.createBufferSource(), g = ac.createGain()
    s.buffer = this.music.buffer; s.loop = true; g.gain.value = this.volume
    s.connect(g).connect(ac.destination); s.start(); this.node = s; this.gain = g
  }
  stopMusic() { try { this.node?.stop() } catch { /* already stopped */ } this.node = null }
  setVolume(v) { this.volume = v; if (this.gain) this.gain.gain.value = v }

  /* Mixes the soundtrack for an exported video. */
  async mix(duration, stepTimes) {
    if (!this.music && !this.flick) return null
    const off = new OfflineAudioContext(2, Math.ceil(duration * 48000), 48000)
    if (this.music) {
      const s = off.createBufferSource(), g = off.createGain()
      s.buffer = this.music.buffer; s.loop = true
      g.gain.setValueAtTime(this.volume, 0)
      g.gain.setValueAtTime(this.volume, Math.max(0, duration - 0.6)); g.gain.linearRampToValueAtTime(0, duration)
      s.connect(g).connect(off.destination); s.start()
    }
    if (this.flick) {
      const b = flickBuffer(off)
      stepTimes.forEach((t, i) => { const s = off.createBufferSource(), g = off.createGain(); s.buffer = b; s.playbackRate.value = 0.92 + (i % 5) * 0.05; g.gain.value = 0.7; s.connect(g).connect(off.destination); s.start(Math.max(0, t - 0.08)) })
    }
    return off.startRendering()
  }
}
