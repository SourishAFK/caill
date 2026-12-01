// Browser voice I/O: Web Speech recognition + synthesis, cloned-voice playback, 30 s sample recording, encrypted vault.
const SR = window.SpeechRecognition || window.webkitSpeechRecognition
export const asrSupported = !!SR
const synth = window.speechSynthesis

// ---------- speaking (half duplex: the mic is off while we talk, so we never transcribe ourselves) ----------
let queue = Promise.resolve(), stopAudio = null, voices = []
const loadVoices = () => { voices = synth?.getVoices() || [] }
loadVoices(); if (synth) synth.onvoiceschanged = loadVoices
function pickVoice(lang) {
  const base = lang.slice(0, 2), mine = voices.filter(v => v.lang.replace('_', '-').startsWith(base))
  const exact = mine.filter(v => v.lang.replace('_', '-') === lang)
  const pool = exact.length ? exact : mine
  return pool.find(v => /natural|neural|google|online/i.test(v.name)) || pool[0] || null
}
function speakNow(text, { lang = 'hi-IN', volume = 1, rate = 0.92, audio }) {
  return new Promise(resolve => {
    let done = false
    const end = () => { if (!done) { done = true; clearTimeout(guard); stopAudio = null; resolve() } }
    const guard = setTimeout(end, 4000 + text.length * 120) // Chrome sometimes never fires onend
    if (audio) { // cloned voice mp3
      const a = new Audio(audio); a.volume = volume
      a.onended = a.onerror = end; stopAudio = () => { a.pause(); end() }
      a.play().catch(end); return
    }
    if (!synth) return end()
    const u = new SpeechSynthesisUtterance(text)
    u.lang = lang; u.voice = pickVoice(lang); u.volume = volume; u.rate = rate
    u.onend = u.onerror = end; stopAudio = () => { synth.cancel(); end() }
    synth.speak(u)
  })
}
export function speak(text, opts = {}) {
  stopListening()
  return (queue = queue.then(() => speakNow(text, opts)))
}
export const quiet = () => queue
export function hush() { synth?.cancel(); stopAudio?.(); queue = Promise.resolve() }

// ---------- listening ----------
let rec = null, pending = null
export function stopListening() { const r = rec; rec = null; try { r?.abort() } catch { /* already stopped */ } }
// Resolves { text, conf } or null (silence). continuous + 1.4 s of silence = end of turn.
export async function listen({ lang = 'hi-IN', timeout = 8000, onInterim } = {}) {
  await queue
  return new Promise(resolve => {
    let final = '', conf = 1, done = false, silence
    const finish = v => {
      if (done) return; done = true
      clearTimeout(timer); clearTimeout(silence); pending = null
      if (rec === r) stopListening()
      onInterim?.('')
      resolve(v)
    }
    pending = finish
    const timer = setTimeout(() => finish(final ? { text: final, conf } : null), timeout)
    if (!SR) return // typed input only
    const r = new SR(); rec = r
    r.lang = lang; r.continuous = true; r.interimResults = true
    r.onresult = e => {
      let interim = ''
      final = ''
      for (const res of e.results) {
        if (res.isFinal) { final += res[0].transcript + ' '; if (res[0].confidence) conf = Math.min(conf, res[0].confidence) }
        else interim += res[0].transcript
      }
      final = final.trim()
      onInterim?.((final + ' ' + interim).trim())
      clearTimeout(silence)
      if (final && !interim) silence = setTimeout(() => finish({ text: final, conf }), 1400)
    }
    r.onerror = e => { if (e.error === 'not-allowed' || e.error === 'service-not-allowed') finish(null) }
    r.onend = () => { if (!done) finish(final ? { text: final, conf } : null) }
    try { r.start() } catch { finish(null) }
  })
}
// Demo / noisy room: typed text counts as heard speech.
export function inject(text) { if (pending) { pending({ text, conf: 1 }); return true } return false }

// ---------- 30 s voice sample ----------
export async function record(seconds, onTick) {
  stopListening()
  const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } })
  const mr = new MediaRecorder(stream), chunks = []
  mr.ondataavailable = e => chunks.push(e.data)
  const stopped = new Promise(r => { mr.onstop = r })
  mr.start()
  for (let left = seconds; left > 0; left--) { onTick(left); await new Promise(r => setTimeout(r, 1000)) }
  mr.stop(); await stopped
  stream.getTracks().forEach(tr => tr.stop())
  return new Blob(chunks, { type: mr.mimeType || 'audio/webm' })
}

// ---------- encrypted vault: AES-GCM with a non-extractable key, both kept in IndexedDB ----------
const idb = (mode, fn) => new Promise((resolve, reject) => {
  const open = indexedDB.open('chaukas', 1)
  open.onupgradeneeded = () => open.result.createObjectStore('vault')
  open.onerror = () => reject(open.error)
  open.onsuccess = () => {
    const tx = open.result.transaction('vault', mode), req = fn(tx.objectStore('vault'))
    tx.oncomplete = () => resolve(req.result); tx.onerror = () => reject(tx.error)
  }
})
export async function vaultVoice(blob) {
  const key = await crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt'])
  const iv = crypto.getRandomValues(new Uint8Array(12))
  const data = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, await blob.arrayBuffer())
  await idb('readwrite', s => s.put({ key, iv, data, type: blob.type }, 'voice'))
}
export const wipeVoice = () => idb('readwrite', s => s.delete('voice'))
