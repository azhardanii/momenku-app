import {
  Output, Mp4OutputFormat, WebMOutputFormat, BufferTarget, CanvasSource, AudioBufferSource,
  getFirstEncodableVideoCodec, getFirstEncodableAudioCodec,
} from 'mediabunny'

export function download(blob, name) {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob); a.download = name
  document.body.append(a); a.click(); a.remove()
  setTimeout(() => URL.revokeObjectURL(a.href), 60000)
}

/* Renders frame by frame, so the file stays smooth even on a slow computer. */
export async function renderVideo({ canvas, width, height, fps, duration, draw, audio, onProgress, signal }) {
  if (!('VideoEncoder' in window)) throw new Error('Browser ini belum bisa membuat video. Pakai Chrome atau Edge versi terbaru.')
  const bitrate = Math.round(width * height * fps * 0.16)
  let format = new Mp4OutputFormat({ fastStart: 'in-memory' }), ext = 'mp4'
  let codec = await getFirstEncodableVideoCodec(['avc', 'hevc'], { width, height, bitrate })
  if (!codec) {
    format = new WebMOutputFormat(); ext = 'webm'
    codec = await getFirstEncodableVideoCodec(['vp9', 'vp8'], { width, height, bitrate })
  }
  if (!codec) throw new Error('Ukuran ini tidak didukung encoder video di perangkatmu. Coba 1080p.')
  const target = new BufferTarget(), output = new Output({ format, target })
  const video = new CanvasSource(canvas, { codec, bitrate, keyFrameInterval: 2 })
  output.addVideoTrack(video, { frameRate: fps })
  let sound = null
  if (audio) {
    const ac = await getFirstEncodableAudioCodec(ext === 'mp4' ? ['aac', 'opus'] : ['opus'], { numberOfChannels: 2, sampleRate: 48000, bitrate: 160000 })
    if (ac) { sound = new AudioBufferSource({ codec: ac, bitrate: 160000 }); output.addAudioTrack(sound) }
  }
  await output.start()
  if (sound) { await sound.add(audio); sound.close() }
  const total = Math.max(1, Math.round(duration * fps))
  try {
    for (let i = 0; i < total; i++) {
      if (signal.aborted) throw new DOMException('Dibatalkan', 'AbortError')
      draw(i / fps)
      await video.add(i / fps, 1 / fps)
      if (i % 6 === 0) { onProgress(i / total); await new Promise((r) => setTimeout(r)) }
    }
    video.close()
    await output.finalize()
  } catch (e) { await output.cancel().catch(() => {}); throw e }
  return { blob: new Blob([target.buffer], { type: ext === 'mp4' ? 'video/mp4' : 'video/webm' }), ext, silent: !!audio && !sound }
}
