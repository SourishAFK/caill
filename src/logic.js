// Pure logic shared by the browser and the server. No DOM, no network.
export const MAX_TURNS = 6

export const norm = s => (s || '').toLowerCase()
  .replace(/़/g, '').replace(/ँ/g, 'ं') // drop nukta, chandrabindu -> anusvara
  .replace(/[.,!?।"“”‘’]/g, ' ').replace(/\s+/g, ' ').trim()

// ---------- yes / no ----------
const YES = /^(haa*n?|han|hanji|haanji|ji|jee|yes|yeah|yep|yup|ok|okay|sure|theek|thik|bilkul|sahi|correct|right|karo|kar|lo|हां|हा|जी|हांजी|ठीक|बिल्कुल|सही|ओके|यस|करो|कर|लो)$/
const NO = /^(nahi|nahin|nai|no|nope|mat|na|naa|नहीं|नही|नहि|मत|ना|नो)$/
export function yesNo(text) {
  const w = norm(text).split(' ').filter(Boolean)
  // "na" mid-sentence is a filler ("haan na"), only a leading "na" means no
  if (w.some((x, i) => NO.test(x) && !(i > 0 && (x === 'na' || x === 'ना')))) return 'no'
  return w.some(x => YES.test(x)) ? 'yes' : null
}

// ---------- user voice commands (user channel only) ----------
const CMDS = [
  ['listen', /(tum|aap) bhi suno|(तुम|आप) भी सुनो|listen too|keep listening/],
  ['takeover', /mujhe baat|mujhse baat|main baat kar|मुझे बात|मैं बात कर|let me talk|i (want to|will|'?ll) talk/],
  ['deleteVoice', /awaa?z.{0,8}delete|आवाज.{0,8}डिलीट|delete my voice/],
  ['report', /report kar|रिपोर्ट कर|report (it|this|the call)/],
  ['check', /(call|कॉल|काल).{0,14}(check|चेक|jaanch|जांच)|check.{0,14}(call|number)/],
  ['money', /paise.{0,10}(chale|gaye|gaya|kat)|पैसे.{0,10}(चले|गए|गये|कट)|money.{0,10}(gone|lost)|lost.{0,8}money/],
  ['hangup', /call kaat|kaat do|phone kaat|फोन काट|कॉल काट|काट दो|hang up|end (the )?call/],
]
export const command = text => { const s = norm(text); return CMDS.find(([, re]) => re.test(s))?.[0] || null }

// ---------- numbers ----------
const DW = { zero: 0, shunya: 0, 'शून्य': 0, 'जीरो': 0, one: 1, ek: 1, 'एक': 1, two: 2, do: 2, 'दो': 2, three: 3, teen: 3, 'तीन': 3, four: 4, char: 4, chaar: 4, 'चार': 4, five: 5, panch: 5, paanch: 5, 'पांच': 5, six: 6, chhah: 6, chhe: 6, 'छह': 6, 'छः': 6, seven: 7, saat: 7, 'सात': 7, eight: 8, aath: 8, 'आठ': 8, nine: 9, nau: 9, 'नौ': 9 }
export function toDigits(text) {
  let out = '', rep = 0
  for (const w of norm(text).replace(/[०-९]/g, d => d.charCodeAt(0) - 0x966).split(' ')) {
    if (/^(double|डबल)$/.test(w)) { rep = 2; continue }
    if (/^(triple|ट्रिपल)$/.test(w)) { rep = 3; continue }
    const d = w in DW ? String(DW[w]) : w.replace(/\D/g, '')
    if (d) { out += rep && d.length === 1 ? d.repeat(rep) : d; rep = 0 }
  }
  return out
}
export const phone10 = t => { const d = toDigits(t).replace(/^(91|0)(?=\d{10}$)/, ''); return d.length === 10 ? d : null }
export function amount(text) {
  const s = norm(text); let n = parseInt(toDigits(s), 10)
  if (!n) return null
  if (/lakh|लाख/.test(s) && n < 1000) n *= 100000
  else if (/hazaa?r|हजार|thousand/.test(s) && n < 1000) n *= 1000
  return String(n)
}
const DONT_KNOW = /pata nahi|nahi pata|पता नहीं|नहीं पता|maloom nahi|don'?t know|not sure/
export const txn = t => DONT_KNOW.test(norm(t)) ? '—' : (toDigits(t).length >= 6 ? toDigits(t) : null)
// read back every number digit by digit: "98765" -> "9 8 7 6 5"
export const spell = x => String(x).replace(/\d{2,}/g, m => m.split('').join(' '))
export const cleanText = t => { const s = (t || '').trim().replace(/[.?!।]+$/, ''); return s && s.length < 60 ? s[0].toUpperCase() + s.slice(1) : null }
export const parseLang = t => { const s = norm(t); return /english|इंग्लिश|अंग्रेजी|angrezi/.test(s) ? 'english' : /hinglish|हिंग्लिश|mix|dono|दोनों/.test(s) ? 'hinglish' : /hindi|हिंदी|हिन्दी/.test(s) ? 'hindi' : null }
export const is1600 = n => String(n).replace(/\D/g, '').replace(/^91(?=\d{10}$)/, '').startsWith('1600')

// ---------- code word: compare consonant skeletons so Devanagari and Latin match ----------
const DEV = { 'क': 'k', 'ख': 'k', 'ग': 'g', 'घ': 'g', 'ङ': 'n', 'च': 'c', 'छ': 'c', 'ज': 'j', 'झ': 'j', 'ञ': 'n', 'ट': 't', 'ठ': 't', 'ड': 'd', 'ढ': 'd', 'ण': 'n', 'त': 't', 'थ': 't', 'द': 'd', 'ध': 'd', 'न': 'n', 'प': 'p', 'फ': 'f', 'ब': 'b', 'भ': 'b', 'म': 'm', 'य': 'y', 'र': 'r', 'ल': 'l', 'व': 'v', 'श': 's', 'ष': 's', 'स': 's', 'ह': '', 'ं': 'n' }
export const skeleton = t => norm(t).replace(/./g, ch => DEV[ch] ?? ch)
  .replace(/ph/g, 'f').replace(/w/g, 'v').replace(/z/g, 'j').replace(/q/g, 'k').replace(/x/g, 'ks').replace(/c(?!h)/g, 'k')
  .replace(/[^a-z]/g, '').replace(/h/g, '').replace(/[aeiouy]/g, '').replace(/(.)\1+/g, '$1')
const lev = (a, b) => {
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)])
  for (let j = 1; j <= b.length; j++) d[0][j] = j
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++)
    d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] !== b[j - 1]))
  return d[a.length][b.length]
}
export function codeMatch(utter, code) {
  const c = skeleton(code), u = skeleton(utter), tol = c.length >= 5 ? 1 : 0
  if (c.length < 2) return false
  for (let L = c.length - tol; L <= c.length + tol; L++)
    for (let i = 0; i + L <= u.length; i++) if (lev(u.slice(i, i + L), c) <= tol) return true
  return false
}

// ---------- the decision: code decides, never the LLM ----------
// s: { type, who, asks[], pressure[], pushback, verifyAsked, code: null|'asked'|'pass'|'fail', callback: null|'ok'|'fail', number, turns }
export function verdict(s) {
  const verified = s.code === 'pass' || s.callback === 'ok'
  if (s.code === 'fail') return ['scam', 'r_code_fail']
  if (s.callback === 'fail') return ['scam', 'r_callback_fail']
  if (s.pushback && s.verifyAsked && !verified) return ['scam', 'r_pushback'] // passing the check beats earlier grumbling
  if (s.type === 'government' && s.asks.includes('money')) return ['scam', 'r_gov_money']
  if (s.type === 'financial' && !is1600(s.number)) return ['scam', 'r_not1600']
  if (s.asks.length && s.pressure.length && !verified) return ['scam', 'r_ask_pressure']
  if (verified) return s.pressure.length ? ['unsure', 'u_pressure'] : ['verified', s.code === 'pass' ? 'v_code_ok' : 'v_callback_ok']
  return ['unsure', 'u_unverified']
}
// What the assistant does after a caller turn.
export function nextStep(s) {
  const [v, why] = verdict(s)
  const canStillVerify = s.code === 'asked' || (s.type !== 'unknown' && !s.verifyAsked)
  if (v === 'scam' && !(why === 'r_ask_pressure' && canStillVerify)) return 'end'
  if (s.type === 'family' && (!s.code || s.code === 'asked')) return 'ask-code'
  if (s.type !== 'family' && s.type !== 'unknown' && !s.callback && (s.asks.length || s.pressure.length)) return 'ask-callback'
  if (v !== 'unsure' || s.code === 'pass' || s.callback === 'ok') return 'end'
  return s.turns >= MAX_TURNS ? 'end' : 'continue'
}

// ---------- offline analyser: used when no Claude key is set (known patterns only) ----------
const ID = [
  ['family', /papa|pappa|mummy|mumma|\bmaa\b|beta|beti|bete|bhai|bhaiya|didi|behen|chacha|mama|nana|nani|dada|dadi|\bson\b|daughter|father|mother|brother|sister|uncle|पापा|मम्मी|मां|बेटा|बेटी|भाई|भैया|दीदी|बहन|चाचा|मामा|नाना|नानी|दादा|दादी/],
  ['government', /police|cbi|crime branch|cyber cell|court|customs|income tax|narcotics|trai|officer|inspector|पुलिस|सीबीआई|कोर्ट|कस्टम|इनकम टैक्स|अफसर|इंस्पेक्टर|ट्राई/],
  ['financial', /bank|sbi|hdfc|icici|axis|kotak|rbi|loan|credit card|debit card|kyc|upi|insurance|बैंक|लोन|क्रेडिट कार्ड|केवाईसी|बीमा/],
  ['company', /amazon|flipkart|courier|parcel|delivery|fedex|bijli|electricity|jio|airtel|\bsim\b|lottery|kbc|\bjob\b|company|बिजली|पार्सल|कूरियर|डिलीवरी|लॉटरी|नौकरी|कंपनी|सिम/],
]
const ASK = [
  ['money', /jama kar|paise|paisa|rupa?y|rupees|₹|\brs\b|transfer|bhejo|bhej do|\bsend\b|\bpay\b|payment|\bfee\b|deposit|hazaa?r|lakh|पैसे|पैसा|रुपय|रुपए|भेजो|भेज दो|ट्रांसफर|जमा|फीस|लाख|हजार/],
  ['otp', /\botp\b|o t p|\bpin\b|cvv|password|ओटीपी|पिन|पासवर्ड/],
  ['access', /download|install|anydesk|teamviewer|screen share|\blink\b|click|\bqr\b|scan|\bapk\b|डाउनलोड|लिंक|क्लिक|स्कैन|इंस्टॉल/],
  ['personal_details', /aadha?ar|\bpan\b|account number|card number|address|date of birth|आधार|पैन|अकाउंट नंबर|खाता नंबर/],
  ['secrecy', /kisi ko (mat|na)|mat batana|secret|don'?t tell|do not tell|(phone|call) mat kaat|किसी को (मत|ना)|मत बताना|गुप्त/],
]
const PRESS = [
  ['urgency', /jaldi|turant|fauran|urgent|immediately|right now|asap|aaj hi|जल्दी|तुरंत|फौरन/],
  ['threats', /arrest|giraftar|jail|block|band ho|suspend|\bcase\b|\bfir\b|legal|warrant|kat jaye|disconnect|गिरफ्तार|जेल|ब्लॉक|बंद हो|केस|वारंट|कट जाए/],
  ['fear', /musibat|khatra|danger|illegal|drugs|laundering|मुसीबत|खतरा|ड्रग्स/],
  ['rewards', /inaam|prize|lottery|jeet|\bwon\b|winner|cashback|refund|gift|bonus|इनाम|लॉटरी|जीत|कैशबैक|रिफंड|गिफ्ट/],
  ['emotion', /accident|hospital|ro raha|please help|madad|bachao|emergency|एक्सीडेंट|अस्पताल|हॉस्पिटल|मदद|बचाओ|इमरजेंसी/],
]
const PUSH = /code word nahi|koi code|time nahi|samay nahi|faltu|bakwas|kyun pooch|kyu pooch|mat poocho|phone do|baat karao|no time|stop asking|टाइम नहीं|समय नहीं|फालतू|बकवास|क्यों पूछ|फोन दो|बात कराओ/
export function offlineTurn(lines) {
  const said = lines.filter(l => l.who === 'caller').map(l => norm(l.text))
  const all = said.join(' '), last = said.at(-1) || ''
  const hit = list => list.filter(([, re]) => re.test(all)).map(([k]) => k)
  const idHit = ID.find(([, re]) => re.test(all))
  const type = idHit?.[0] || 'unknown'
  const asks = hit(ASK), pressure = hit(PRESS)
  const language = /[ऀ-ॿ]/.test(all) ? 'hindi' : /\b(hai|hoon|hu|aap|kya|nahi|mera|meri|main|ho|gaya|bhejo|karo|mat|jaldi|kisi|abhi|paise|tum|bol|raha|rahi)\b/.test(all) ? 'hinglish' : 'english'
  const en = language === 'english'
  const next_line = type === 'unknown'
    ? (en ? 'Please tell me your full name and which organisation you are calling from.' : 'कृपया अपना पूरा नाम और आप कहाँ से बोल रहे हैं, बताइए।')
    : asks.length
      ? (en ? 'Why do you need this? Please give your full name and employee or reference ID.' : 'आपको यह किस लिए चाहिए? अपना पूरा नाम और आईडी या रेफ़रेंस नंबर बताइए।')
      : (en ? 'Okay. What exactly do you need from them?' : 'ठीक है। आपको उनसे ठीक-ठीक क्या चाहिए?')
  return {
    language, claimed_identity: idHit ? all.match(idHit[1])[0] : '', identity_type: type, asks, pressure,
    pushback: PUSH.test(last), claim_clear: type !== 'unknown' || asks.length > 0, next_line,
  }
}
