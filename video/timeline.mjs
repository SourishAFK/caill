// node timeline.mjs -> voices every line with Kokoro (free, local) and writes src/timeline.json:
// when every beat starts and ends. Hindi goes through hindi.mjs (Devanagari -> IPA) into Kokoro's Hindi voices.
import fs from 'node:fs'
import path from 'node:path'
import { createRequire } from 'node:module'
import { pathToFileURL, fileURLToPath } from 'node:url'
import { BEATS, VOICES, NARRATOR } from './script.mjs'
import { hindiIPA } from './hindi.mjs'

const FPS = 30, RATE = 24000
const file = i => `public/vo/line-${String(i + 1).padStart(2, '0')}.wav`
const req = createRequire(path.join('C:/Users/souri/OneDrive/Documents/Projects/unvibe', 'package.json')) // kokoro-js + cached fp32 model (ebiv pipeline)
const { KokoroTTS } = await import(pathToFileURL(req.resolve('kokoro-js')).href)
const tts = await KokoroTTS.from_pretrained('onnx-community/Kokoro-82M-v1.0-ONNX', { dtype: 'fp32', device: 'cpu' })
// kokoro-js reads <kokoro-js>/voices/<name>.bin; a relative name points it at ./voices without touching that folder
const kokoroVoices = path.join(path.dirname(req.resolve('kokoro-js')), '../voices')
const hiVoice = v => path.relative(kokoroVoices, path.join(path.dirname(fileURLToPath(import.meta.url)), 'voices', v)).replace(/\\/g, '/')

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
const hindi = async (text, voice, speed) => trim((await tts.generate_from_ids(tts.tokenizer(hindiIPA(text), { truncation: true }).input_ids, { voice: hiVoice(voice), speed })).audio)
const english = async (text, voice, speed) => trim((await tts.generate(text, { voice, speed })).audio)
const gap = s => new Float32Array(Math.round(RATE * s))
const concat = parts => { const out = new Float32Array(parts.reduce((n, p) => n + p.length, 0)); let o = 0; for (const p of parts) { out.set(p, o); o += p.length } return out }

fs.mkdirSync('public/vo', { recursive: true })
for (const [i, b] of BEATS.entries()) {
  if (!b.who || (process.argv.includes('--reuse') && fs.existsSync(file(i)))) continue
  let audio
  if (b.who === 'narr') {
    const parts = []
    for (const [j, seg] of b.say.split(/\[\[(.+?)\]\]/).entries()) {
      if (!seg.trim()) continue
      if (j % 2) parts.push(gap(0.08), await hindi(seg.split('|')[0], NARRATOR.hindi, NARRATOR.hindiSpeed), gap(0.1))
      else parts.push(await english(seg.trim(), NARRATOR.voice, NARRATOR.speed))
    }
    audio = concat(parts)
  } else audio = await hindi(b.say, VOICES[b.who].voice, VOICES[b.who].speed)
  fs.writeFileSync(file(i), wav(Int16Array.from(audio, v => Math.max(-1, Math.min(1, v)) * 32767)))
}

let t = Math.round(0.5 * FPS)
const beats = BEATS.map((b, i) => {
  const voice = b.who ? file(i).replace('public/', '') : null
  const vdur = voice ? Math.ceil(((fs.statSync(file(i)).size - 44) / 2 / RATE) * FPS) : 0
  const dur = Math.max(Math.round((b.hold || 0) * FPS), vdur + Math.round((b.gap ?? 0.4) * FPS))
  const sub = b.subText ?? (b.who !== 'narr' ? undefined : b.say.replace(/\[\[[^|\]]*\|([^\]]+)\]\]/g, '$1'))
  const beat = { ...b, i, start: t, dur, voice, vdur, sub }
  t += dur
  return beat
})
const total = t + Math.round(0.4 * FPS)
fs.writeFileSync('src/timeline.json', JSON.stringify({ fps: FPS, total, beats }, null, 1))
console.log(`total ${(total / FPS).toFixed(1)} s, ${beats.length} beats`)
