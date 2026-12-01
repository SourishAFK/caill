import { useEffect, useReducer, useRef, useState } from 'react'
import * as V from './speech.js'
import { t, tSpeak, ord, voiceLang } from './i18n.js'
import { yesNo, command, phone10, amount, txn, spell, cleanText, parseLang, skeleton, codeMatch, verdict, nextStep } from './logic.js'

const CANCEL = Symbol('cancel')
const LOW_CONF = 0.45 // ASR confidence below this counts as "didn't hear you" (calibration knob)
const sleep = ms => new Promise(r => setTimeout(r, ms))
const run = fn => fn().catch(e => { if (e !== CANCEL) console.error(e) })
const store = { get: k => JSON.parse(localStorage.getItem('chaukas.' + k) || 'null'), set: (k, v) => localStorage.setItem('chaukas.' + k, JSON.stringify(v)) }
const digits = n => String(n || '').replace(/\D/g, '')
const fmt = n => { const d = digits(n).replace(/^91(?=\d{10}$)/, ''); return d.length === 10 && !d.startsWith('1600') ? `+91 ${d.slice(0, 5)} ${d.slice(5)}` : n }
const ago = ts => { const m = Math.round((Date.now() - ts) / 60000); return m < 1 ? 'now' : m < 60 ? `${m}m` : m < 1440 ? `${Math.round(m / 60)}h` : `${Math.round(m / 1440)}d` }
const EMPTY = { name: '', lang: 'hinglish', contacts: [0, 1, 2].map(() => ({ name: '', number: '' })), code: '', voice: false, voiceId: null }
const DEMO = { name: 'Ramesh', lang: 'hinglish', contacts: [{ name: 'Rahul', number: '9876543210' }, { name: 'Priya', number: '9123456780' }, { name: 'Sunil', number: '9988776655' }], code: 'neela aasmaan', voice: false, voiceId: null }
// family numbers are optional; a row is either empty or complete
const valid = p => p.name && p.code && skeleton(p.code).length >= 3 && p.contacts.every(c => (!c.name.trim() && !c.number.trim()) || (c.name.trim() && phone10(c.number)))
const hasFamily = p => !!p?.contacts?.some(c => c.name && c.number)
const PARSE = { yesno: yesNo, text: cleanText, phone: phone10, amount, txn, code: x => (skeleton(x).length >= 3 ? cleanText(x) : null) }
const newCall = (number, outgoing, mode, lang) => ({
  number, outgoing, mode, lang, active: true, paused: false, connected: !outgoing, loopId: 0, lines: [], turns: 0, start: Date.now(), whispered: new Set(), source: '', prompt: false,
  s: { type: 'unknown', who: '', asks: [], pressure: [], pushback: false, verifyAsked: false, code: null, codeTries: 0, callback: null, number, turns: 0, repeatAsked: false },
})

export default function App() {
  const saved = store.get('profile')
  const [profile, setProfile] = useState(saved)
  const [draft, setDraft] = useState(saved || EMPTY)
  const [screen, setScreenS] = useState(saved ? 'home' : 'setup')
  const [speaker, setSpeakerS] = useState('user')
  const [status, setStatus] = useState('idle')
  const [interim, setInterim] = useState('')
  const [caption, setCaption] = useState('')
  const [yn, setYN] = useState(null)
  const [rec, setRec] = useState(null)
  const [focus, setFocus] = useState(null)
  const [inc, setInc] = useState(null)
  const [result, setResult] = useState(null)
  const [complaint, setComplaint] = useState(null)
  const [fam, setFam] = useState(null)
  const [famCalling, setFamCalling] = useState(false)
  const [health, setHealth] = useState({ llm: false, voice: false, model: '' })
  const [simNum, setSimNum] = useState('+91 70119 48215')
  const [typed, setTyped] = useState('')
  const [log, setLog] = useState(() => [
    { number: '+91 70119 48215', ts: Date.now() - 12 * 6e4, kind: 'missed' },
    { number: saved?.contacts[0].number || '9876543210', name: saved?.contacts[0].name || 'Rahul', ts: Date.now() - 95 * 6e4, kind: 'in' },
    { number: '1600 123 456', name: 'Bank (1600)', ts: Date.now() - 26 * 36e5, kind: 'in' },
  ])
  const [, force] = useReducer(x => x + 1, 0)
  const token = useRef(0), callRef = useRef(null), askRef = useRef(null), speakerRef = useRef('user')
  const complaintRef = useRef(null), healthRef = useRef(health), screenRef = useRef(screen)
  const lang = (screen === 'setup' ? draft.lang : profile?.lang) || 'hinglish'
  const langRef = useRef(lang), profileRef = useRef(profile), logRef = useRef(log)
  langRef.current = lang; profileRef.current = profile; logRef.current = log
  const L = () => langRef.current, P = () => profileRef.current || DEMO
  const T = (k, v) => t(lang, k, v)

  useEffect(() => { fetch('/api/health').then(r => r.json()).then(h => { healthRef.current = h; setHealth(h) }).catch(() => {}) }, [])
  useEffect(() => { // call timer + keyboard shortcuts for the demo toggle
    const tick = setInterval(() => callRef.current?.active && force(), 1000)
    const key = e => { if (e.target.tagName !== 'INPUT' && (e.key === 'c' || e.key === 'u')) setSpeaker(e.key === 'c' ? 'caller' : 'user') }
    addEventListener('keydown', key)
    return () => { clearInterval(tick); removeEventListener('keydown', key) }
  }, [])

  // ---------- primitives ----------
  const setScreen = s => { screenRef.current = s; setScreenS(s) }
  const setSpeaker = v => { speakerRef.current = v; setSpeakerS(v) }
  const guard = tok => { if (tok !== token.current) throw CANCEL }
  function cancelFlows() { token.current++; V.hush(); V.stopListening(); askRef.current = null; setYN(null); setStatus('idle'); setInterim('') }
  function addLine(who, text) { const c = callRef.current; if (c) { c.lines.push({ who, text, muted: who === 'user' && c.mode === 'ai' }); force() } }
  async function say(show, spoken, { lang: lg = voiceLang(L()), volume, audio, line } = {}) {
    setCaption(show); setStatus('speaking')
    const inCall = callRef.current?.active && screenRef.current === 'call'
    if (line !== null && inCall) addLine(line || 'aiu', show)
    await V.speak(spoken || show, { lang: lg, volume, audio })
    setStatus('idle')
  }
  const sayKey = (k, v, o) => say(t(L(), k, v), tSpeak(L(), k, v), o)
  async function hear(timeout = 8000) {
    await V.quiet(); setStatus('listening')
    const r = await V.listen({ lang: voiceLang(L()), timeout, onInterim: setInterim })
    setStatus('idle'); return r
  }
  // Ask the USER something by voice. Misheard twice -> big Haan/Nahi buttons (or a text box) are shown and spoken.
  function ask(key, kind = 'yesno', vars) {
    const tok = token.current
    return new Promise((resolve, reject) => {
      let done = false
      const finish = v => { if (done) return; done = true; askRef.current = null; setYN(null); V.stopListening(); resolve(v) }
      askRef.current = { kind, finish }
      ;(async () => {
        setSpeaker('user')
        for (let i = 0; !done; i++) {
          if (i === 0) await sayKey(key, vars)
          else if (i === 1) await sayKey('sorry')
          else if (i === 2) { setYN({ kind }); await sayKey(kind === 'yesno' ? 'pressButtons' : 'typeIt') }
          if (done) return
          if (tok !== token.current) return reject(CANCEL)
          const r = await hear(i >= 2 ? 20000 : 8000)
          if (done) return
          if (tok !== token.current) return reject(CANCEL)
          const v = r && !(r.conf > 0 && r.conf < LOW_CONF) ? PARSE[kind](r.text) : null
          if (v != null) finish(v)
        }
      })().catch(reject)
    })
  }
  // Ask, read the answer back (numbers digit by digit), and wait for a yes.
  async function askSure(key, kind, vars, readback = v => ['heard', { x: spell(v) }]) {
    for (;;) {
      const v = await ask(key, kind, vars)
      const [k, rv] = readback(v)
      if (await ask(k, 'yesno', rv) === 'yes') return v
    }
  }
  function reasonOf(s, why, lg = L()) {
    const vars = fn => ({ a: s.asks.map(k => fn(lg, 'a_' + k)).join(', '), p: s.pressure.map(k => fn(lg, 'p_' + k)).join(', ') })
    return { show: t(lg, why, vars(t)), speak: tSpeak(lg, why, vars(tSpeak)) }
  }
  function saveProfile(p) { store.set('profile', p); profileRef.current = p; setProfile(p); setDraft(p) }

  // ---------- setup ----------
  const setupByVoice = () => run(async () => {
    cancelFlows(); const tok = token.current
    setFocus('lang'); langRef.current = 'hinglish'
    let lg = null
    for (let i = 0; i < 2 && !lg; i++) {
      await say(t('hinglish', i ? 'sorry' : 'sLang'), tSpeak('hindi', i ? 'sorry' : 'sLang')); guard(tok)
      const r = await hear(8000); guard(tok)
      lg = r && parseLang(r.text)
    }
    lg = lg || 'hinglish'; langRef.current = lg
    setDraft(d => ({ ...d, lang: lg })); setFocus('name')
    const name = await askSure('sName', 'text', {}, v => ['sNameOk', { x: v }])
    setDraft(d => ({ ...d, name }))
    const contacts = EMPTY.contacts.map(c => ({ ...c }))
    setFocus('c0')
    const addFamily = (await ask('sFamilyAsk')) === 'yes'
    for (let k = 0; addFamily && k < 3; k++) {
      if (k > 0 && (await ask('sMore')) !== 'yes') break
      setFocus('c' + k)
      const cn = await askSure('sCName', 'text', { n: ord(lg, k) }, v => ['sNameOk', { x: v }])
      const number = await askSure('sCNum', 'phone', { x: cn }, v => ['sNumOk', { d: spell(v) }])
      contacts[k] = { name: cn, number }
      setDraft(d => ({ ...d, contacts: d.contacts.map((c, i) => (i === k ? { name: cn, number } : c)) }))
    }
    setFocus('code')
    const code = await askSure('sCode', 'code', {}, v => ['sCodeOk', { x: v }])
    setDraft(d => ({ ...d, code })); setFocus('voice')
    const voice = (await ask('sVoice')) === 'yes' ? await recordVoice() : { voice: false, voiceId: null }
    setFocus(null)
    saveProfile({ name, lang: lg, contacts, code, ...voice })
    await sayKey('sDone'); setScreen('home')
  })
  async function recordVoice() {
    await sayKey('sRec')
    const blob = await V.record(30, setRec); setRec(null)
    await V.vaultVoice(blob) // encrypted at rest, deleted on "meri awaaz delete karo"
    const voiceId = healthRef.current.voice
      ? await fetch('/api/voice', { method: 'POST', headers: { 'content-type': blob.type }, body: blob }).then(r => (r.ok ? r.json() : {})).then(j => j.voice_id || null).catch(() => null)
      : null
    await sayKey('sRecDone')
    return { voice: true, voiceId }
  }
  const recordFromForm = () => run(async () => { cancelFlows(); const v = await recordVoice(); setDraft(d => ({ ...d, ...v })); if (profileRef.current) saveProfile({ ...profileRef.current, ...v }) })
  const saveForm = () => { if (!valid(draft)) return run(() => sayKey('needAll')); cancelFlows(); saveProfile({ ...draft, contacts: draft.contacts.map(c => ({ name: c.name.trim(), number: phone10(c.number) || '' })) }); setScreen('home') }
  const deleteVoice = () => run(async () => {
    const p = profileRef.current
    if (p?.voiceId) await fetch('/api/voice/' + p.voiceId, { method: 'DELETE' }).catch(() => {})
    await V.wipeVoice().catch(() => {})
    if (p) saveProfile({ ...p, voice: false, voiceId: null }); else setDraft(d => ({ ...d, voice: false, voiceId: null }))
    await sayKey('voiceDeleted')
  })

  // ---------- home commands ----------
  const homeListen = () => run(async () => {
    cancelFlows(); const tok = token.current; setSpeaker('user')
    await sayKey('hHello', { name: P().name }); guard(tok)
    for (let i = 0; i < 2; i++) {
      const r = await hear(8000); guard(tok)
      const cmd = r && command(r.text)
      if (cmd) return doCommand(cmd)
      await sayKey(i ? 'hHelp' : 'sorry'); guard(tok)
    }
  })
  function doCommand(cmd) {
    if (cmd === 'check') return checkLast()
    if (cmd === 'money') return complaintFlow()
    if (cmd === 'deleteVoice') return deleteVoice()
    if (cmd === 'report') return report()
    return run(() => sayKey('noCall'))
  }
  function report() {
    const c = callRef.current, comp = complaintRef.current
    if (!c && !comp) return run(() => sayKey('nothingReport'))
    const list = store.get('reports') || [] // the ONLY call data ever stored, and only on "report karo"
    list.unshift({ at: new Date().toISOString(), number: c?.number, verdict: c && verdict(c.s)[0], transcript: c?.lines.map(l => `${l.who}: ${l.text}`), complaint: comp?.data })
    store.set('reports', list.slice(0, 50))
    run(() => sayKey('reportSaved'))
  }
  const checkLast = () => run(async () => {
    cancelFlows(); const tok = token.current
    const number = logRef.current[0].number
    await sayKey('callingBack', { num: spell(digits(number)) }); guard(tok)
    startCall(number, { outgoing: true })
  })

  // ---------- incoming call ----------
  const simulate = () => run(async () => {
    cancelFlows(); const tok = token.current
    const number = simNum.trim() || '+91 70119 48215'
    setLog(l => [{ number, ts: Date.now(), kind: 'in' }, ...l])
    setInc({ number, card: true }); setScreen('incoming')
    const v = await ask('askTake'); guard(tok)
    if (v === 'yes') return startCall(number)
    setInc(i => ({ ...i, card: false })); await sayKey('okRing')
  })

  // ---------- live call ----------
  function startCall(number, { outgoing = false, mode = 'ai' } = {}) {
    cancelFlows()
    const c = newCall(number, outgoing, mode, L())
    callRef.current = c; setResult(null); setScreen('call'); force()
    if (outgoing) setLog(l => [{ number, ts: Date.now(), kind: 'out' }, ...l])
    run(async () => {
      const tok = token.current
      if (outgoing) { await sleep(1800); guard(tok); c.connected = true; force() }
      if (mode === 'ai') await sayCaller(c, outgoing ? 'greetBack' : 'greet'); else setSpeaker('user')
      loop(c)
    })
  }
  async function sayCaller(c, key, text) {
    const lg = c.lang, v = { name: P().name }
    const show = text || t(lg, key, v), spoken = text || tSpeak(lg, key, v)
    const vid = P().voiceId
    const audio = vid && healthRef.current.voice
      ? await fetch('/api/tts', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ voice_id: vid, text: spoken }) })
        .then(r => (r.ok ? r.blob() : null)).then(b => b && URL.createObjectURL(b)).catch(() => null)
      : null
    await say(show, spoken, { lang: voiceLang(lg), audio, line: 'ai' })
    setSpeaker('caller')
  }
  async function loop(c) {
    const id = ++c.loopId
    while (c.active && c.loopId === id) {
      const r = await hear(25000)
      if (!c.active || c.loopId !== id) break
      if (!r?.text) continue
      try { if (speakerRef.current === 'user') await onUser(c, r.text); else await onCaller(c, r) }
      catch (e) { if (e !== CANCEL) console.error(e) }
    }
  }
  // Only the USER channel can run commands. The caller saying "mujhe baat karni hai" is just caller speech.
  async function onUser(c, text) {
    addLine('user', text)
    const cmd = command(text)
    if (cmd === 'takeover' || cmd === 'listen') return takeover(c, cmd === 'listen')
    if (cmd === 'hangup') return hangUp()
    if (cmd === 'report') return report()
  }
  async function onCaller(c, r) {
    addLine('caller', r.text)
    if (c.mode === 'user') return
    const tok = token.current, s = c.s
    s.turns = ++c.turns
    const hit = s.code === 'asked' && codeMatch(r.text, P().code)
    const lines = c.lines.filter(l => l.who === 'ai' || l.who === 'caller').map(({ who, text }) => ({ who, text }))
    if (hit) lines.at(-1).text = '[caller said the correct family code word]' // the code word never leaves the phone
    setStatus('thinking')
    const res = await fetch('/api/turn', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ lines, name: P().name, number: c.number }) })
      .then(x => (x.ok ? x.json() : null)).catch(() => null)
    setStatus('idle')
    if (tok !== token.current || !c.active) return
    if (res) {
      c.source = res.source; c.lang = res.language || c.lang
      if (res.identity_type !== 'unknown') s.type = res.identity_type
      s.who = res.claimed_identity || s.who
      s.asks = [...new Set([...s.asks, ...res.asks])]
      s.pressure = [...new Set([...s.pressure, ...res.pressure])]
      s.pushback ||= res.pushback && s.verifyAsked // only pushback against a check we actually asked for counts
    }
    if (s.code === 'asked') { if (hit) s.code = 'pass'; else if (++s.codeTries >= 2) s.code = 'fail' }
    force()
    if (c.mode === 'listen') return whisper(c)
    await act(c, res)
  }
  async function act(c, res) {
    const s = c.s, tok = token.current, step = nextStep(s)
    if (step === 'end') return finish(c)
    if (step === 'ask-code') { const again = s.code === 'asked'; s.code = 'asked'; s.verifyAsked = true; force(); return sayCaller(c, again ? 'askCodeAgain' : 'askCode') }
    if (step === 'ask-callback') {
      s.verifyAsked = true
      await sayCaller(c, 'cbHold'); guard(tok)
      c.prompt = true; force()
      const v = await ask('cbPrompt', 'yesno', { who: s.who || fmt(c.number) })
      c.prompt = false; s.callback = v === 'yes' ? 'ok' : 'fail'; force()
      return act(c, null)
    }
    if (!res) return sayCaller(c, 'probe')
    if (!res.claim_clear && !s.repeatAsked) { s.repeatAsked = true; return sayCaller(c, 'askRepeat') }
    return sayCaller(c, null, res.next_line)
  }
  function warnLine(s) {
    const lg = L(), parts = []
    if (s.asks.length) parts.push(['warnAsk', 'a_' + s.asks[0]])
    if (s.pressure.length) parts.push(['warnPress', 'p_' + s.pressure[0]])
    const make = fn => parts.map(([k, lab]) => fn(lg, k, { a: fn(lg, lab), p: fn(lg, lab) })).concat(fn(lg, 'noShare')).join(' ')
    return { show: make(t), speak: make(tSpeak) }
  }
  async function whisper(c) {
    const s = c.s, lg = L(), out = { show: [], speak: [] }
    for (const k of [...s.asks.map(a => 'a_' + a), ...s.pressure.map(p => 'p_' + p)]) {
      if (c.whispered.has(k)) continue
      c.whispered.add(k)
      const key = k[0] === 'a' ? 'warnAsk' : 'warnPress'
      out.show.push(t(lg, key, { a: t(lg, k), p: t(lg, k) })); out.speak.push(tSpeak(lg, key, { a: tSpeak(lg, k), p: tSpeak(lg, k) }))
    }
    const [v, why] = verdict(s)
    if (v === 'scam' && !c.whispered.has('scam')) {
      c.whispered.add('scam'); const r = reasonOf(s, why)
      out.show.push(t(lg, 'whisperScam', { r: r.show })); out.speak.push(tSpeak(lg, 'whisperScam', { r: r.speak }))
    }
    if (out.show.length) await say(out.show.join(' '), out.speak.join(' '), { volume: 0.35, line: 'whisper' })
  }
  // Takeover: warn first if a red flag came up, tell the caller, unmute the user, leave (or stay silent on "tum bhi suno").
  const takeover = (c, listenToo) => run(async () => {
    cancelFlows(); const tok = token.current
    if (c.mode === 'ai') {
      const s = c.s
      if (s.asks.length || s.pressure.length || verdict(s)[0] === 'scam') { const w = warnLine(s); await say(w.show, w.speak); guard(tok) }
      await sayCaller(c, 'handover'); guard(tok)
    }
    c.mode = listenToo ? 'listen' : 'user'; force()
    if (listenToo) await sayKey('listenAck', {}, { volume: 0.4 })
    setSpeaker('user')
  })
  async function finish(c) {
    const tok = token.current, [v, why] = verdict(c.s)
    await sayCaller(c, v === 'verified' ? 'holdVerified' : 'close'); guard(tok)
    if (v === 'verified') c.loopId++; else endCall(c) // verified: caller waits on hold
    showVerdict(c, v, why)
  }
  function endCall(c) { c.active = false; c.loopId++; V.stopListening() }
  function hangUp() {
    const c = callRef.current
    cancelFlows()
    if (!c?.active) return setScreen('home')
    endCall(c)
    if (c.turns > 0) { const [v, why] = verdict(c.s); showVerdict(c, v, why) } else setScreen('home')
  }
  function resume(listenToo) {
    const c = callRef.current
    if (!c?.active) return setScreen('home')
    setScreen('call'); takeover(c, listenToo); loop(c)
  }
  // Speaks first, shows second.
  function showVerdict(c, v, why) {
    const lg = L(), reason = reasonOf(c.s, why)
    const nk = v === 'scam' && !hasFamily(P()) ? 'n_scamSolo' : 'n_' + v
    const r = { v, reason, next: { show: t(lg, nk), speak: tSpeak(lg, nk) }, number: c.number, live: v === 'verified' && c.active }
    setResult(r)
    if (v === 'scam' && hasFamily(P())) { setFam({ number: c.number, reason: reason.show, at: Date.now() }); setFamCalling(false) }
    run(async () => {
      const tok = token.current
      const spoken = say(`${t(lg, 'v_' + v)}. ${reason.show} ${r.next.show}`, `${tSpeak(lg, 'v_' + v)}। ${reason.speak} ${r.next.speak}`, { line: null })
      await sleep(450); guard(tok); setScreen('verdict')
      await spoken; guard(tok)
      setSpeaker('user')
      const h = await hear(9000); guard(tok)
      const cmd = h && (command(h.text) || (r.live && yesNo(h.text) === 'yes' ? 'takeover' : null))
      if (cmd === 'takeover' || cmd === 'listen') return resume(cmd === 'listen')
      if (cmd) doCommand(cmd)
    })
  }

  // ---------- money lost -> 1930 complaint ----------
  const complaintFlow = () => run(async () => {
    cancelFlows()
    const data = {}; complaintRef.current = { data }
    const show = done => setComplaint({ data: { ...data }, done })
    show(false); setScreen('complaint')
    data.number = logRef.current.find(x => x.kind !== 'out' && !x.name)?.number
    data.amount = await askSure('cAmount', 'amount', {}, v => ['heard', { x: '₹ ' + spell(v) }]); show(false)
    data.time = await askSure('cTime', 'text', {}, v => ['heard', { x: spell(v) }]); show(false)
    data.app = await askSure('cApp', 'text', {}, v => ['heard', { x: v }]); show(false)
    data.txn = await askSure('cTxn', 'txn', {}, v => ['heard', { x: v === '—' ? t(L(), 'dontKnow') : spell(v) }]); show(true)
    await sayKey('cDone')
  })

  // ---------- typed input (demo in a noisy room): counts as speech on the current channel ----------
  function submitTyped(e) {
    e.preventDefault()
    const text = typed.trim(); if (!text) return
    setTyped('')
    if (V.inject(text)) return
    const cmd = speakerRef.current === 'user' && command(text)
    if (cmd && screenRef.current !== 'call') doCommand(cmd)
  }
  const pick = v => askRef.current?.finish(v)
  const goHome = () => { const c = callRef.current; if (c?.active) endCall(c); cancelFlows(); setScreen('home') }

  // ---------- render ----------
  const c = callRef.current
  const P_ = profile || draft
  return (
    <div className="stage">
      <aside className="demo">
        <div className="brand"><Icon n="shield" /> cAIll <span>voice-first scam call guard</span></div>
        <div className="seg" role="radiogroup" aria-label="Mic captures">
          <span>Mic is</span>
          <button className={speaker === 'caller' ? 'on caller' : ''} onClick={() => setSpeaker('caller')}>Speaking as caller <kbd>C</kbd></button>
          <button className={speaker === 'user' ? 'on' : ''} onClick={() => setSpeaker('user')}>Speaking as user <kbd>U</kbd></button>
        </div>
        <form className="typed" onSubmit={submitTyped}>
          <input value={typed} onChange={e => setTyped(e.target.value)} placeholder={`Noisy room? Type as ${speaker} and press Enter`} />
        </form>
        <div className={`mic ${status}`}><i />{status === 'listening' ? `Listening (${speaker})… ${interim}` : status === 'speaking' ? 'Speaking…' : status === 'thinking' ? 'Analysing caller…' : 'Idle'}</div>
        <ul className="keys">
          <li className={health.llm ? 'ok' : 'warn'}>{health.llm ? `Claude: ${health.model}` : 'ANTHROPIC_API_KEY not set: offline detector (known patterns only)'}</li>
          <li className={health.voice ? 'ok' : 'warn'}>{health.voice ? 'Voice clone: ElevenLabs on' : 'ELEVENLABS_API_KEY not set: voice clone off, browser voice used'}</li>
          {!V.asrSupported && <li className="warn">This browser has no speech recognition. Use Chrome or Edge, or type above.</li>}
        </ul>
        <details className="howto"><summary>Demo script</summary><ol>
          <li>Type any number, tap <b>Simulate unknown call</b>, say <b>“haan”</b>.</li>
          <li>Switch to <b>caller</b> and play a scammer: “Papa, main Rahul, accident ho gaya, jaldi 20,000 bhejo.”</li>
          <li>Give a wrong code word, or push back. Watch the verdict.</li>
          <li>Switch to <b>user</b> anytime: “mujhe baat karni hai” or “tum bhi suno”.</li>
          <li>On home: “abhi wala call check karo”, “paise chale gaye”, “meri awaaz delete karo”.</li>
        </ol></details>
      </aside>

      <div className="phone">
        <div className="island" />
        <div className="statusbar"><b>{new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</b><span>5G ▮▮▮ 🔋</span></div>
        <main className={`screen s-${screen}`} key={screen}>
          {screen === 'setup' && (
            <div className="pad scroll">
              <h1 className="title">cAIll</h1>
              <p className="sub">{T('tagline')}</p>
              <button className={`hero-mic ${status}`} onClick={setupByVoice}><Icon n="mic" /> {T('b_voiceSetup')}</button>
              {caption && <p className="caption">“{caption}”</p>}
              <div className="glass form">
                <Field label={T('f_name')} on={focus === 'name'}><input value={draft.name} onChange={e => setDraft({ ...draft, name: e.target.value })} /></Field>
                <Field label={T('f_lang')} on={focus === 'lang'}>
                  <div className="pills">{[['hinglish', 'Hinglish'], ['hindi', 'हिंदी'], ['english', 'English']].map(([k, n]) => <button key={k} className={draft.lang === k ? 'on' : ''} onClick={() => setDraft({ ...draft, lang: k })}>{n}</button>)}</div>
                </Field>
                <Field label={T('f_contacts')} on={/^c\d/.test(focus || '')}>
                  {draft.contacts.map((ct, i) => (
                    <div className={`contact ${focus === 'c' + i ? 'hot' : ''}`} key={i}>
                      <input placeholder={ord(lang, i)} value={ct.name} onChange={e => setDraft({ ...draft, contacts: draft.contacts.map((x, j) => (j === i ? { ...x, name: e.target.value } : x)) })} />
                      <input inputMode="tel" placeholder="98765 43210" value={ct.number} onChange={e => setDraft({ ...draft, contacts: draft.contacts.map((x, j) => (j === i ? { ...x, number: e.target.value } : x)) })} />
                    </div>))}
                </Field>
                <Field label={T('f_code')} on={focus === 'code'}><input type="password" value={draft.code} onChange={e => setDraft({ ...draft, code: e.target.value })} /></Field>
                <Field label={T('f_voice')} on={focus === 'voice'}>
                  {draft.voice
                    ? <div className="row"><span className="okchip"><Icon n="lock" /> {T('voiceSaved')}{draft.voiceId ? ' · clone ✓' : ''}</span><button className="link danger" onClick={deleteVoice}>{T('b_delVoice')}</button></div>
                    : <button className="ghost" onClick={recordFromForm}><Icon n="mic" /> {T('b_rec')}</button>}
                </Field>
              </div>
              <button className="primary" onClick={saveForm}>{T('b_save')}</button>
              <button className="link" onClick={() => setDraft({ ...DEMO, voice: draft.voice, voiceId: draft.voiceId })}>Demo profile</button>
            </div>
          )}

          {screen === 'home' && (
            <div className="pad home">
              <div className="top"><div><p className="hello">Namaste, {P_.name} ji</p><p className="sub">{T('tagline')}</p></div>
                <button className="icon-btn" aria-label="Settings" onClick={() => { cancelFlows(); setScreen('setup') }}><Icon n="gear" /></button></div>
              <button className={`orb ${status}`} onClick={homeListen} aria-label={T('hTap')}><span /><span /><span /></button>
              <p className="caption big">{status === 'listening' && interim ? interim : caption || T('hTap')}</p>
              <div className="chips">
                <button onClick={checkLast}><Icon n="phone" /> {T('b_check')}</button>
                <button onClick={complaintFlow}><Icon n="alert" /> {T('b_lost')}</button>
              </div>
              <div className="glass sim">
                <input aria-label="Caller number" value={simNum} onChange={e => setSimNum(e.target.value)} />
                <button className="primary sm" onClick={simulate}>{T('b_sim')}</button>
              </div>
              <div className="glass log"><h3>{T('recent')}</h3>
                {log.slice(0, 4).map((x, i) => (
                  <div className="logrow" key={i}><span className={`dot ${x.kind}`} /><div><b>{x.name || T('unknownNum')}</b><small>{fmt(x.number)}</small></div><small>{x.kind === 'out' ? '↗' : x.kind === 'missed' ? '✕' : '↙'} {ago(x.ts)}</small></div>))}
              </div>
            </div>
          )}

          {screen === 'incoming' && inc && (
            <div className="incoming">
              <p className="muted">{T('unknownNum')}</p>
              <h1 className="num">{fmt(inc.number)}</h1>
              <p className="muted">mobile · India</p>
              <div className="ring"><span /><span /></div>
              {inc.card && (
                <div className="glass askcard">
                  <div className="who"><Icon n="shield" /> cAIll</div>
                  <p className="q">{T('askTake')}</p>
                  <div className="yn"><button className="yes" onClick={() => pick('yes')}>{T('yes')}</button><button className="no" onClick={() => pick('no')}>{T('no')}</button></div>
                </div>)}
              <div className="callbtns">
                <button className="round red" aria-label="Decline" onClick={goHome}><Icon n="phoneOff" /></button>
                <button className="round green" aria-label="Accept" onClick={() => startCall(inc.number, { mode: 'user' })}><Icon n="phone" /></button>
              </div>
            </div>
          )}

          {screen === 'call' && c && (
            <div className="call">
              <header>
                <div><h2>{fmt(c.number)}</h2><p className="muted">{c.connected ? new Date(Date.now() - c.start).toISOString().slice(14, 19) : T('calling')}</p></div>
                <span className={`mode m-${c.mode}`}>{T('st_' + c.mode)}</span>
              </header>
              <div className={`glass live ${verdict(c.s)[0] === 'scam' ? 'red' : c.s.asks.length || c.s.pressure.length ? 'amber' : ''}`} role="button" tabIndex={0}
                onClick={() => !c.prompt && c.mode === 'ai' && takeover(c, false)}>
                {c.prompt ? (<>
                  <p className="q">{T('cbPrompt', { who: c.s.who || fmt(c.number) })}</p>
                  <div className="yn"><button className="yes" onClick={e => { e.stopPropagation(); pick('yes') }}>{T('yes')}</button><button className="no" onClick={e => { e.stopPropagation(); pick('no') }}>{T('no')}</button></div>
                </>) : (<>
                  <p className="claim">{T('claims')}: <b>{c.s.who || '…'}</b></p>
                  <div className="flags">
                    {c.s.asks.map(a => <span key={a} className="flag red">{T('a_' + a)}</span>)}
                    {c.s.pressure.map(p => <span key={p} className="flag amber">{T('p_' + p)}</span>)}
                    {c.s.code && <span className="flag">code word: {c.s.code}</span>}
                    {c.s.callback && <span className="flag">check: {c.s.callback}</span>}
                    {c.source && <span className="flag src">{c.source}</span>}
                  </div>
                  {c.mode === 'ai' && <small>{T('tapCard')}</small>}
                </>)}
              </div>
              <div className="transcript" aria-live="polite" ref={el => { if (el) el.scrollTop = el.scrollHeight }}>
                {c.lines.map((l, i) => (
                  <div key={i} className={`bubble ${l.who}`}>
                    {l.who === 'aiu' && <em><Icon n="lock" /> {T('onlyYou')}</em>}
                    {l.who === 'whisper' && <em>🤫 {T('onlyYou')}</em>}
                    {l.who === 'user' && l.muted && <em>muted</em>}
                    {l.text}
                  </div>))}
                {status === 'thinking' && <div className="bubble ai typing">{T('thinking')}</div>}
                {status === 'listening' && interim && <div className={`bubble ${speaker} ghost`}>{interim}</div>}
              </div>
              <div className="callbar">
                {c.mode === 'ai'
                  ? <button className="talk" onClick={() => takeover(c, false)}><Icon n="mic" /> {T('b_talk')}</button>
                  : c.mode === 'user' ? <button className="talk soft" onClick={() => takeover(c, true)}><Icon n="ear" /> {T('b_listen')}</button> : <span className="muted">{T('st_listen')}</span>}
                <button className="round red sm" aria-label={T('b_hang')} onClick={hangUp}><Icon n="phoneOff" /></button>
              </div>
            </div>
          )}

          {screen === 'verdict' && result && (
            <div className="pad center">
              <div className={`glass verdict v-${result.v}`}>
                <button className="x" aria-label="Close" onClick={goHome}><Icon n="x" /></button>
                <div className="vicon"><Icon n={result.v === 'scam' ? 'alert' : result.v === 'verified' ? 'check' : 'help'} /></div>
                <h1>{T('v_' + result.v)}</h1>
                <p className="reason">{result.reason.show}</p>
                <p className="next">{result.next.show}</p>
                <div className="actions">
                  {result.v === 'scam' && <>{hasFamily(P_) && <button className="primary" onClick={() => run(async () => { cancelFlows(); const p = sayKey('famTitle', { name: P_.name }); await sleep(400); setScreen('family'); await p })}>{T('b_family')}</button>}<button className={hasFamily(P_) ? 'ghost' : 'primary'} onClick={complaintFlow}>{T('b_lost')}</button></>}
                  {result.v === 'unsure' && <><button className="primary" onClick={checkLast}>{T('b_check')}</button><button className="ghost" onClick={goHome}>{T('b_home')}</button></>}
                  {result.v === 'verified' && <><button className="primary" onClick={() => resume(false)}>{T('b_talk')}</button><button className="ghost" onClick={goHome}>{T('b_hang')}</button></>}
                </div>
              </div>
            </div>
          )}

          {screen === 'complaint' && complaint && (
            <div className="pad scroll">
              <h2 className="title sm">{T('cTitle')}</h2>
              <p className="caption">{caption}</p>
              <div className="glass form">
                {[['f_num', fmt(complaint.data.number || '—')], ['f_amount', complaint.data.amount && '₹ ' + Number(complaint.data.amount).toLocaleString('en-IN')], ['f_time', complaint.data.time], ['f_app', complaint.data.app], ['f_txn', complaint.data.txn]].map(([k, v]) => (
                  <div className={`kv ${v ? 'done' : ''}`} key={k}><span>{T(k)}</span><b>{v || '…'}</b></div>))}
              </div>
              {complaint.done && <>
                <a className="primary big1930" href="tel:1930"><Icon n="phone" /> {T('b_1930')}</a>
                <a className="link" href="https://cybercrime.gov.in" target="_blank" rel="noreferrer">cybercrime.gov.in</a>
              </>}
              <button className="link" onClick={goHome}>{T('b_home')}</button>
            </div>
          )}

          {screen === 'family' && (
            <div className="family">
              <p className="muted">{T('famPhone')}{P_.contacts[0]?.name ? ' · ' + P_.contacts[0].name : ''}</p>
              <h1 className="clock">{new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</h1>
              {fam && <div className="glass notif">
                <div className="who"><Icon n="shield" /> cAIll · {ago(fam.at)}</div>
                <h2>{T('famTitle', { name: P_.name })}</h2>
                <p>{fmt(fam.number)} · {fam.reason}</p>
                <small>{T('famSent', { names: P_.contacts.filter(x => x.name).map(x => x.name).join(', ') })}</small>
                <button className={`primary ${famCalling ? 'pulse' : ''}`} onClick={() => setFamCalling(true)}><Icon n="phone" /> {famCalling ? T('calling') : T('b_callName', { name: P_.name })}</button>
              </div>}
              <button className="link light" onClick={goHome}>{T('b_home')}</button>
            </div>
          )}
        </main>

        {yn && (
          <div className="overlay">
            {yn.kind === 'yesno'
              ? <div className="yn huge"><button className="yes" onClick={() => pick('yes')}>{T('yes')}</button><button className="no" onClick={() => pick('no')}>{T('no')}</button></div>
              : <form className="glass typebox" onSubmit={e => { e.preventDefault(); const v = e.target.v.value; pick(PARSE[yn.kind](v) ?? v.trim()) }}>
                <p>{T('typeIt')}</p><input name="v" autoFocus /><button className="primary">{T('ok')}</button></form>}
          </div>)}
        {rec != null && (
          <div className="overlay rec">
            <div className="countdown">{rec}</div>
            <p className="script">{T('script')}</p>
          </div>)}
      </div>
    </div>
  )
}

function Field({ label, on, children }) { return <label className={`field ${on ? 'hot' : ''}`}><span>{label}</span>{children}</label> }

const PATHS = {
  shield: 'M12 2l8 3v6c0 5-3.4 9.4-8 11-4.6-1.6-8-6-8-11V5z',
  mic: 'M12 14a3 3 0 0 0 3-3V5a3 3 0 0 0-6 0v6a3 3 0 0 0 3 3zm5-3a5 5 0 0 1-10 0H5a7 7 0 0 0 6 6.9V21h2v-3.1A7 7 0 0 0 19 11z',
  phone: 'M6.6 10.8a15.1 15.1 0 0 0 6.6 6.6l2.2-2.2a1 1 0 0 1 1-.25 11.4 11.4 0 0 0 3.6.57 1 1 0 0 1 1 1V20a1 1 0 0 1-1 1A17 17 0 0 1 3 4a1 1 0 0 1 1-1h3.5a1 1 0 0 1 1 1c0 1.25.2 2.45.57 3.57a1 1 0 0 1-.25 1z',
  phoneOff: 'M12 9c-1.6 0-3.15.25-4.6.72v3.1c0 .4-.23.74-.56.9-.98.49-1.87 1.12-2.66 1.85a1 1 0 0 1-1.41-.02L.29 13.08a1 1 0 0 1 0-1.41A16.9 16.9 0 0 1 12 7c4.56 0 8.7 1.8 11.71 4.67a1 1 0 0 1 0 1.41l-2.48 2.48a1 1 0 0 1-1.41.02 11.5 11.5 0 0 0-2.66-1.85 1 1 0 0 1-.56-.9v-3.1A15 15 0 0 0 12 9z',
  alert: 'M12 2 1 21h22zm0 6 1 7h-2zm-1 9h2v2h-2z',
  check: 'M9 16.2 4.8 12l-1.4 1.4L9 19 21 7l-1.4-1.4z',
  help: 'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm1 17h-2v-2h2zm2.1-7.7-.9.9c-.7.7-1.2 1.3-1.2 2.8h-2v-.5c0-1.1.5-2.1 1.2-2.8l1.2-1.3A2 2 0 1 0 10 9H8a4 4 0 1 1 7.1 2.3z',
  x: 'M19 6.4 17.6 5 12 10.6 6.4 5 5 6.4l5.6 5.6L5 17.6 6.4 19l5.6-5.6 5.6 5.6 1.4-1.4-5.6-5.6z',
  lock: 'M17 9V7A5 5 0 0 0 7 7v2H5v13h14V9zm-8-2a3 3 0 0 1 6 0v2H9z',
  gear: 'M19.4 13a7.5 7.5 0 0 0 0-2l2.1-1.6-2-3.5-2.5 1a7.4 7.4 0 0 0-1.7-1L15 3h-4l-.4 2.9a7.4 7.4 0 0 0-1.7 1l-2.5-1-2 3.5L6.6 11a7.5 7.5 0 0 0 0 2l-2.1 1.6 2 3.5 2.5-1a7.4 7.4 0 0 0 1.7 1L11 21h4l.4-2.9a7.4 7.4 0 0 0 1.7-1l2.5 1 2-3.5zM13 15.5a3.5 3.5 0 1 1 0-7 3.5 3.5 0 0 1 0 7z',
  ear: 'M17 20c-.3 0-.6-.1-.8-.2-.7-.4-1.2-.9-1.7-2.4-.5-1.5-1.4-2.2-2.3-2.9-.8-.6-1.6-1.2-2.3-2.4A6.4 6.4 0 0 1 9 9a6 6 0 0 1 12 0h-2a4 4 0 0 0-8 0c0 1 .3 1.8.7 2.6.5.9 1.1 1.3 1.8 1.9 1 .8 2.2 1.7 2.9 3.6.4 1.2.6 1.4 1 1.6A2 2 0 0 0 19 17h2a4 4 0 0 1-4 3z',
}
function Icon({ n }) { return <svg className="ico" viewBox="0 0 24 24" aria-hidden="true"><path d={PATHS[n]} /></svg> }
