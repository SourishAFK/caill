// node timeline.mjs prep  -> voice-lines.json for voice.ps1 (dialogue voices)
// node timeline.mjs       -> narrates Part 2 with Kokoro (free, local) and writes src/timeline.json: when every beat starts and ends
import fs from 'node:fs'
import path from 'node:path'
import { createRequire } from 'node:module'
import { pathToFileURL } from 'node:url'
import { BEATS, VOICES, NARRATOR } from './script.mjs'

const FPS = 30
const file = i => `public/vo/line-${String(i + 1).padStart(2, '0')}.wav`

if (process.argv[2] === 'prep') {
  const lines = BEATS.map((b, i) => (b.who && b.who !== 'narr' ? { file: file(i), say: b.say, ...VOICES[b.who] } : null)).filter(Boolean)
  fs.writeFileSync('voice-lines.json', JSON.stringify(lines, null, 1))
  process.exit(0)
}

// Kokoro, exactly as in the ebiv pipeline (kokoro-js and its cached fp32 model live in the unvibe project)
const RATE = 24000
const wav = pcm => {
  const h = Buffer.alloc(44), n = pcm.length * 2
  h.write('RIFF', 0); h.writeUInt32LE(36 + n, 4); h.write('WAVEfmt ', 8); h.writeUInt32LE(16, 16)
  h.writeUInt16LE(1, 20); h.writeUInt16LE(1, 22); h.writeUInt32LE(RATE, 24); h.writeUInt32LE(RATE * 2, 28)
  h.writeUInt16LE(2, 32); h.writeUInt16LE(16, 34); h.write('data', 36); h.writeUInt32LE(n, 40)
  return Buffer.concat([h, Buffer.from(pcm.buffer, pcm.byteOffset, n)])
}
const trim = a => {
  const loud = i => Math.abs(a[i]) > 0.02
  let s = 0, e = a.length - 1
  while (s < e && !loud(s)) s++
  while (e > s && !loud(e)) e--
  return a.subarray(Math.max(0, s - RATE * 0.05), Math.min(a.length, e + RATE * 0.08))
}
if (BEATS.some(b => b.who === 'narr')) {
  const req = createRequire(path.join('C:/Users/souri/OneDrive/Documents/Projects/unvibe', 'package.json'))
  const { KokoroTTS } = await import(pathToFileURL(req.resolve('kokoro-js')).href)
  const tts = await KokoroTTS.from_pretrained('onnx-community/Kokoro-82M-v1.0-ONNX', { dtype: 'fp32', device: 'cpu' })
  for (const [i, b] of BEATS.entries()) {
    if (b.who !== 'narr') continue
    const a = await tts.generate(b.say, { voice: NARRATOR.voice, speed: NARRATOR.speed })
    const pcm = Int16Array.from(trim(a.audio), v => Math.max(-1, Math.min(1, v)) * 32767)
    fs.writeFileSync(file(i), wav(pcm))
    console.log('narr', file(i))
  }
}

// Windows voices pad each clip with silence: trim 16-bit PCM in place (keep 60 ms)
function trimWav(f) {
  const b = fs.readFileSync(f)
  let o = 12, fmt = null
  while (o < b.length - 8) {
    const id = b.toString('ascii', o, o + 4), size = b.readUInt32LE(o + 4)
    if (id === 'fmt ') fmt = { ch: b.readUInt16LE(o + 10), rate: b.readUInt32LE(o + 12), bits: b.readUInt16LE(o + 22) }
    if (id === 'data') {
      const frame = fmt.ch * 2, n = Math.floor(size / frame), at = k => Math.abs(b.readInt16LE(o + 8 + k * frame))
      let s = 0, e = n - 1
      while (s < e && at(s) < 600) s++
      while (e > s && at(e) < 600) e--
      const pad = Math.round(fmt.rate * 0.06); s = Math.max(0, s - pad); e = Math.min(n - 1, e + pad)
      const data = b.subarray(o + 8 + s * frame, o + 8 + (e + 1) * frame), h = Buffer.from(b.subarray(0, o + 8))
      h.writeUInt32LE(data.length, o + 4); h.writeUInt32LE(h.length - 8 + data.length, 4)
      return fs.writeFileSync(f, Buffer.concat([h, data]))
    }
    o += 8 + size + (size % 2)
  }
}
BEATS.forEach((b, i) => { if (b.who && b.who !== 'narr') trimWav(file(i)) })

// length of any PCM wav (Windows voices write their own rates)
function seconds(f) {
  const b = fs.readFileSync(f)
  let o = 12, rate = 0, bytesPerSec = 0
  while (o < b.length - 8) {
    const id = b.toString('ascii', o, o + 4), size = b.readUInt32LE(o + 4)
    if (id === 'fmt ') { rate = b.readUInt32LE(o + 12); bytesPerSec = b.readUInt32LE(o + 16) }
    if (id === 'data') return size / bytesPerSec
    o += 8 + size + (size % 2)
  }
  throw new Error('no data chunk in ' + f + ' ' + rate)
}

let t = Math.round(0.5 * FPS)
const beats = BEATS.map((b, i) => {
  const voice = b.who ? file(i).replace('public/', '') : null
  const vdur = voice ? Math.ceil(seconds('public/' + voice) * FPS) : 0
  const dur = Math.max(Math.round((b.hold || 0) * FPS), vdur + Math.round((b.gap ?? 0.3) * FPS))
  const beat = { ...b, i, start: t, dur, voice, vdur }
  t += dur
  return beat
})
const total = t + Math.round(0.5 * FPS)
fs.writeFileSync('src/timeline.json', JSON.stringify({ fps: FPS, total, beats }, null, 1))
console.log(`total ${(total / FPS).toFixed(1)} s, ${beats.length} beats`)
