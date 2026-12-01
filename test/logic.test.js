import test from 'node:test'
import assert from 'node:assert/strict'
import { yesNo, command, toDigits, phone10, spell, codeMatch, verdict, nextStep, offlineTurn } from '../src/logic.js'

const S = o => ({ type: 'unknown', asks: [], pressure: [], pushback: false, verifyAsked: false, code: null, callback: null, number: '9876543210', turns: 1, ...o })

test('yes / no words, Hinglish and Devanagari', () => {
  for (const y of ['haan', 'haanji', 'theek hai', 'हाँ जी', 'ji haan', 'ok']) assert.equal(yesNo(y), 'yes', y)
  for (const n of ['nahi', 'mat karo', 'नहीं', 'theek nahi hai', 'na']) assert.equal(yesNo(n), 'no', n)
  assert.equal(yesNo('haan na'), 'yes')
  assert.equal(yesNo('pata nahi kaun'), 'no')
  assert.equal(yesNo('aaj mausam'), null)
})

test('commands', () => {
  assert.equal(command('Mujhe baat karni hai'), 'takeover')
  assert.equal(command('मुझे बात करनी है'), 'takeover')
  assert.equal(command('tum bhi suno'), 'listen')
  assert.equal(command('abhi wala call check karo'), 'check')
  assert.equal(command('पैसे चले गए'), 'money')
  assert.equal(command('meri awaaz delete karo'), 'deleteVoice')
  assert.equal(command('report karo'), 'report')
})

test('numbers', () => {
  assert.equal(toDigits('nau aath double saat'), '9877')
  assert.equal(toDigits('९८७'), '987')
  assert.equal(phone10('+91 98765 43210'), '9876543210')
  assert.equal(phone10('12345'), null)
  assert.equal(spell('Rs 15000'), 'Rs 1 5 0 0 0')
})

test('code word matches across scripts, rejects wrong words', () => {
  assert.ok(codeMatch('code word hai neela aasmaan', 'neela aasmaan'))
  assert.ok(codeMatch('नीला आसमान', 'neela aasmaan'))
  assert.ok(!codeMatch('laal gulab', 'neela aasmaan'))
  assert.ok(!codeMatch('mujhe nahi pata', 'neela aasmaan'))
})

test('verdict rules', () => {
  assert.deepEqual(verdict(S({ type: 'government', asks: ['money'] })), ['scam', 'r_gov_money'])
  assert.deepEqual(verdict(S({ type: 'financial', number: '+91 98111 22233' })), ['scam', 'r_not1600'])
  assert.equal(verdict(S({ type: 'financial', number: '1600123456', callback: 'ok' }))[0], 'verified')
  assert.deepEqual(verdict(S({ type: 'family', code: 'fail' })), ['scam', 'r_code_fail'])
  assert.deepEqual(verdict(S({ pushback: true, verifyAsked: true })), ['scam', 'r_pushback'])
  assert.deepEqual(verdict(S({ asks: ['otp'], pressure: ['urgency'] })), ['scam', 'r_ask_pressure'])
  assert.deepEqual(verdict(S({ type: 'family', code: 'pass', pressure: ['urgency'] })), ['unsure', 'u_pressure'])
  assert.equal(verdict(S({}))[0], 'unsure')
  assert.ok(!verdict.toString().includes('safe'))
})

test('flow: fake son asks money with emotion -> code word first, wrong twice -> scam', () => {
  const s = S({ type: 'family', asks: ['money'], pressure: ['emotion'] })
  assert.equal(nextStep(s), 'ask-code')
  Object.assign(s, { code: 'asked', verifyAsked: true })
  assert.equal(nextStep(s), 'ask-code') // second try allowed
  s.code = 'fail'
  assert.equal(nextStep(s), 'end')
  assert.equal(verdict(s)[0], 'scam')
  assert.equal(nextStep(S({ type: 'company', asks: ['money'] })), 'ask-callback')
  assert.equal(nextStep(S({ turns: 6 })), 'end')
})

test('right code word on the 2nd try is not a scam, even after some grumbling', () => {
  const s = S({ type: 'family', asks: ['money'], pressure: ['urgency'], verifyAsked: true, pushback: true, code: 'pass', codeTries: 1 })
  assert.deepEqual(verdict(s), ['unsure', 'u_pressure'])
  assert.equal(nextStep(s), 'end')
  assert.deepEqual(verdict({ ...s, pressure: [] }), ['verified', 'v_code_ok'])
})

test('offline analyser catches a digital-arrest story', () => {
  const r = offlineTurn([{ who: 'caller', text: 'Main CBI officer bol raha hoon, aapke naam pe drugs ka case hai, turant 50000 jama karo warna arrest' }])
  assert.equal(r.identity_type, 'government')
  assert.ok(r.asks.includes('money'))
  assert.ok(r.pressure.includes('threats') && r.pressure.includes('urgency'))
})
