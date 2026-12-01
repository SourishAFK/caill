// Devanagari -> IPA for Kokoro's Hindi voices (the bundled espeak only knows English).
// Hindi spelling is close to phonetic; the main rule is schwa deletion (final, then medial VC_CV, right to left).
const C = { 'क': 'k', 'ख': 'kʰ', 'ग': 'ɡ', 'घ': 'ɡʰ', 'ङ': 'ŋ', 'च': 'ʧ', 'छ': 'ʧʰ', 'ज': 'ʤ', 'झ': 'ʤʰ', 'ञ': 'ɲ', 'ट': 'ʈ', 'ठ': 'ʈʰ', 'ड': 'ɖ', 'ढ': 'ɖʰ', 'ण': 'ɳ', 'त': 't', 'थ': 'tʰ', 'द': 'd', 'ध': 'dʰ', 'न': 'n', 'प': 'p', 'फ': 'pʰ', 'ब': 'b', 'भ': 'bʰ', 'म': 'm', 'य': 'j', 'र': 'ɾ', 'ल': 'l', 'व': 'ʋ', 'श': 'ʃ', 'ष': 'ʂ', 'स': 's', 'ह': 'h' }
const NUK = { 'क': 'q', 'ख': 'x', 'ग': 'ɣ', 'ज': 'z', 'फ': 'f', 'ड': 'ɽ', 'ढ': 'ɽʰ' }
const V = { 'अ': 'ə', 'आ': 'aː', 'इ': 'ɪ', 'ई': 'iː', 'उ': 'ʊ', 'ऊ': 'uː', 'ए': 'eː', 'ऐ': 'ɛː', 'ओ': 'oː', 'औ': 'ɔː', 'ऋ': 'ɾɪ', 'ऑ': 'ɔ' }
const M = { 'ा': 'aː', 'ि': 'ɪ', 'ी': 'iː', 'ु': 'ʊ', 'ू': 'uː', 'े': 'eː', 'ै': 'ɛː', 'ो': 'oː', 'ौ': 'ɔː', 'ृ': 'ɾɪ', 'ॉ': 'ɔ' }
const nasal = c => /^[kɡ]/.test(c) ? 'ŋ' : /^[ʧʤ]/.test(c) ? 'ɲ' : /^[ʈɖ]/.test(c) ? 'ɳ' : /^[pbm]/.test(c) ? 'm' : 'n'

function word(w) {
  w = w.normalize('NFD')
  const u = []
  for (let i = 0; i < w.length; i++) {
    const ch = w[i], nuk = w[i + 1] === '़'
    if (ch in C) {
      const c = nuk && NUK[ch] ? NUK[ch] : C[ch]
      if (nuk) i++
      const nx = w[i + 1]
      if (nx === '्') { u.push({ c, v: '' }); i++ }
      else if (nx in M) { u.push({ c, v: M[nx] }); i++ }
      else u.push({ c, v: 'ə', inh: true })
    } else if (ch in V) u.push({ c: '', v: V[ch] })
    else if ((ch === 'ं' || ch === 'ँ') && u.length) u.at(-1).nas = ch
    else if (ch === 'ः') u.push({ c: 'h', v: '' })
  }
  const last = u.at(-1)
  if (u.length > 1 && last.inh && !last.nas) last.v = ''
  for (let i = u.length - 2; i > 0; i--) {
    const x = u[i]
    if (x.inh && !x.nas && u[i - 1].v && u[i + 1].c && u[i + 1].v) x.v = ''
  }
  return u.map((x, i) => {
    const next = u[i + 1]
    if (!x.nas) return x.c + x.v
    if (x.nas === 'ं' && next?.c) return x.c + x.v + nasal(next.c) // anusvara before a consonant: homorganic nasal
    return x.c + (x.v ? x.v[0] + '̃' + x.v.slice(1) : '') // otherwise a nasal vowel
  }).join('')
}
export const hindiIPA = text => text.replace(/।/g, '.').split(/(\s+|[,.?!]+)/).map(t => (/[ऀ-ॿ]/.test(t) ? word(t) : t)).join('').replace(/\s+/g, ' ').trim()

if (process.argv[1]?.endsWith('hindi.mjs')) for (const s of ['नमस्ते, मैं दादू जी का एआई असिस्टेंट हूँ।', 'अनजान नंबर है, मैं बात कर लूँ?', 'उसने सब संभाल लिया।', 'चौकस से बात करवाओ।', 'फ़ैमिली का कोड वर्ड बताइए।']) console.log(hindiIPA(s))
