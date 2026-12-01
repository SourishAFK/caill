// Soundtrack synthesised from scratch (no samples, nothing to license), following src/timeline.json:
// a soft felt-piano theme that warms up across the three parts, phone rings, a notification chime, hang-up beeps,
// and ducking under every voice line.
import fs from 'node:fs'

const TL = JSON.parse(fs.readFileSync('src/timeline.json', 'utf8'))
const SR = 44100, FPS = TL.fps, N = Math.ceil((TL.total / FPS + 1) * SR)
const M = new Float32Array(N), FX = new Float32Array(N)
const hz = n => 440 * 2 ** ((n - 69) / 12)
const sec = f => f / FPS

function note(buf, t0, midi, dur, gain) { // felt piano: a few harmonics, soft attack, exponential decay
  const s = Math.floor(t0 * SR), n = Math.floor((dur + 1.2) * SR), f = hz(midi)
  for (let i = 0; i < n && s + i < N; i++) {
    const t = i / SR, env = Math.min(1, t / 0.012) * Math.exp(-t * (2.2 + midi / 60)) * (t > dur ? Math.exp(-(t - dur) * 6) : 1)
    buf[s + i] += gain * env * (Math.sin(2 * Math.PI * f * t) + 0.35 * Math.sin(4 * Math.PI * f * t) + 0.12 * Math.sin(6 * Math.PI * f * t))
  }
}
function tone(t0, dur, freqs, gain) {
  const s = Math.floor(t0 * SR), n = Math.floor(dur * SR)
  for (let i = 0; i < n && s + i < N; i++) {
    const t = i / SR, env = Math.min(1, t / 0.01, (dur - t) / 0.02)
    FX[s + i] += gain * env * freqs.reduce((a, f) => a + Math.sin(2 * Math.PI * f * t), 0) / freqs.length
  }
}

// chords: C  Am  F  G  (root, then arpeggio notes)
const CH = [[48, 60, 64, 67, 72], [45, 57, 60, 64, 69], [41, 57, 60, 65, 69], [43, 55, 59, 62, 67]]
const beatsOf = scenes => TL.beats.filter(b => scenes(b.scene))
const p2Start = sec(beatsOf(s => s === 'p2title')[0].start), p3Start = sec(beatsOf(s => s === 'crowd')[0].start)
const BEAT = 60 / 76
for (let t = 0.3, k = 0; t < TL.total / FPS - 1; t += BEAT * 4, k++) {
  const [root, ...up] = CH[k % 4], part = t < p2Start ? 1 : t < p3Start ? 2 : 3
  note(M, t, root, BEAT * 3.5, 0.22)
  const pattern = part === 1 ? [0, 2, 1, 3] : part === 2 ? [0, 1, 2, 3, 2, 1, 0, 2] : [0, 2, 3, 1, 3, 2, 1, 3]
  const step = (BEAT * 4) / pattern.length
  pattern.forEach((p, j) => note(M, t + j * step, up[p] + (part === 3 && j % 2 ? 12 : 0), step * 1.6, part === 1 ? 0.11 : 0.09))
  if (part === 3) note(M, t, up[3] + 12, BEAT * 4, 0.05)
}
for (const b of TL.beats) { // sound effects
  const t = sec(b.start)
  if (b.sfx === 'ring') for (let r = 0; r < (b.scene === 'montage' ? 1 : 2); r++) { tone(t + r * 1.0, 0.4, [440, 480], 0.32); tone(t + r * 1.0 + 0.5, 0.4, [440, 480], 0.32) }
  if (b.sfx === 'ding') { tone(t + 0.1, 0.18, [1318.5], 0.3); tone(t + 0.28, 0.5, [1975.5], 0.25) }
  if (b.sfx === 'hangup') for (let r = 0; r < 3; r++) tone(t + sec(b.vdur) + 0.15 + r * 0.32, 0.18, [480, 620], 0.25)
}
// duck the music under every voice line, with smooth ramps
const duck = new Float32Array(N).fill(1)
for (const b of TL.beats) if (b.voice) {
  const s = Math.floor(sec(b.start) * SR), e = Math.floor(sec(b.start + b.vdur) * SR), ramp = SR * 0.25
  for (let i = Math.max(0, s - ramp); i < Math.min(N, e + ramp); i++) {
    const d = i < s ? (s - i) / ramp : i > e ? (i - e) / ramp : 0
    duck[i] = Math.min(duck[i], 0.38 + 0.62 * d)
  }
}
// gentle fade in/out, stereo with a touch of width, 16-bit WAV
const out = Buffer.alloc(44 + N * 4)
out.write('RIFF', 0); out.writeUInt32LE(36 + N * 4, 4); out.write('WAVEfmt ', 8); out.writeUInt32LE(16, 16); out.writeUInt16LE(1, 20); out.writeUInt16LE(2, 22)
out.writeUInt32LE(SR, 24); out.writeUInt32LE(SR * 4, 28); out.writeUInt16LE(4, 32); out.writeUInt16LE(16, 34); out.write('data', 36); out.writeUInt32LE(N * 4, 40)
const delay = Math.floor(SR * 0.013)
for (let i = 0; i < N; i++) {
  const fade = Math.min(1, i / (SR * 1.5), (N - i) / (SR * 2.5))
  const m = M[i] * duck[i] * fade * 0.55, md = (i >= delay ? M[i - delay] * duck[i] : 0) * fade * 0.55
  out.writeInt16LE(Math.round(Math.max(-1, Math.min(1, m + FX[i])) * 32767), 44 + i * 4)
  out.writeInt16LE(Math.round(Math.max(-1, Math.min(1, md + FX[i])) * 32767), 46 + i * 4)
}
fs.writeFileSync('public/music.wav', out)
console.log(`music ${(N / SR).toFixed(1)} s`)
