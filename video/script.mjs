// The film, beat by beat. A beat lasts max(hold, its voice line + gap).
// who: chaukas (Microsoft Heera, en-IN) · dadu / scam (Microsoft Ravi, en-IN) · narr (Kokoro, Part 2 explainer)
// `say` is what the voice reads (spelled so an Indian-English voice pronounces Hinglish right); `show` is what is written.
export const BEATS = [
  // ---------------- PART 1 · DADU ----------------
  { scene: 'title', hold: 3.6, cap: 'This is my Dadu.' },
  { scene: 'title', hold: 4.4, cap: "He can't cut a call.\nHe doesn't trust phones.\nHe still picks up every single one." },
  { scene: 'driver', hold: 4.6, cap: 'Last month, our driver paid a stranger\nwho was pretending to be his father.' },
  { scene: 'worry', hold: 3.5, cap: 'What if the next call is for Dadu?' },
  { scene: 'worry', hold: 3.6, cap: 'So I built him a friend\nwho picks up first.' },
  { scene: 'ring', hold: 1.8, sfx: 'ring' },
  { scene: 'ring', who: 'chaukas', say: 'Unjaan number hai. Mai baat kar loon?', show: 'Anjaan number hai, main baat kar loon?' },
  { scene: 'ring', who: 'dadu', say: 'Haan. Tum baat karo.', show: 'Haan, tum baat karo.', gap: 0.6 },
  { scene: 'call', who: 'chaukas', say: 'Namaste. Mai Dadu ji ka AI assistant hoon. Aap kaun bol rahe hain, aur kyun?', show: 'Namaste, main Dadu ji ka AI assistant hoon. Aap kaun bol rahe hain aur kyun?' },
  { scene: 'call', who: 'scam', say: 'Dadu! Mera accident ho gaya hai! Jaldi bees hazaar bhejo, kisi ko mat batana!', show: 'Dadu! Mera accident ho gaya, jaldi ₹20,000 bhejo, kisi ko mat batana!' },
  { scene: 'call', who: 'chaukas', say: 'Agar aap sach mein family se hain, toh family ka code word bataiye.', show: 'Agar aap sach mein family se hain, toh family ka code word bataiye.' },
  { scene: 'call', who: 'scam', say: 'Code word? Arre time nahi hai! Jaldi paise bhejo!', show: 'Code word?! Arre time nahi hai, jaldi paise bhejo!', gap: 0.5 },
  { scene: 'verdict', who: 'chaukas', say: 'Dadu, scam ke nishaan mile. Yeh banda verify nahi hone de raha. Paise mat bhejiye.', show: 'Scam ke nishaan mile. Yeh banda verify nahi hone de raha. Paise mat bhejiye.', gap: 0.8 },
  { scene: 'family', hold: 3.8, sfx: 'ding', cap: 'And my phone lit up\nbefore anything could go wrong.' },
  { scene: 'family', who: 'dadu', say: 'Main bilkul theek hoon. Usne sab sambhaal liya.', show: 'Main bilkul theek hoon. Usne sab sambhaal liya.', gap: 0.9 },
  { scene: 'moral', hold: 5.0, cap: "Dadu didn't have to learn technology.\nThis time, technology learned Dadu." },
  // ---------------- PART 2 · THE BUILD ----------------
  { scene: 'p2title', hold: 2.6, cap: 'Part 2 · What I built' },
  { scene: 'f-intro', who: 'narr', say: 'This is Chaukas: a voice-first assistant for anyone with a phone and a SIM. Hindi, English or Hinglish.' },
  { scene: 'f-setup', who: 'narr', say: 'Setup is a conversation: name, language, three family numbers and a secret code word. Numbers are read back, digit by digit.' },
  { scene: 'f-voice', who: 'narr', say: 'It can learn your voice from thirty seconds. Encrypted, used only on your calls, deleted when you say: meri awaaz delete karo.' },
  { scene: 'f-incoming', who: 'narr', say: 'Unknown number? It asks you first, and picks up only if you say haan.' },
  { scene: 'f-live', who: 'narr', say: 'You hear both sides with a live transcript, muted to the caller.' },
  { scene: 'f-brain', who: 'narr', say: 'Each caller turn, one AI call returns strict JSON: who they claim to be, what they want, how they pressure you. So it catches new scams, not just known scripts.' },
  { scene: 'f-verify', who: 'narr', say: 'Then it verifies: the family code word, or a check on the saved or official number.' },
  { scene: 'f-rules', who: 'narr', say: "Code, not AI, decides. Red: scam signs. Amber: not sure, don't send money yet. Green: verified. It never says safe." },
  { scene: 'f-takeover', who: 'narr', say: 'Say, mujhe baat karni hai, and it warns you, then hands over. Say, tum bhi suno, and it stays, whispering warnings only you hear.' },
  { scene: 'f-after', who: 'narr', say: 'Abhi wala call check karo, calls the number back to screen it. Paise chale gaye, builds your 1930 complaint, one question at a time, and alerts family.' },
  { scene: 'f-everyone', who: 'narr', say: "Didn't catch you? It asks again, then shows giant yes and no buttons. Nothing is stored unless you say, report karo. One command runs it all." },
  // ---------------- PART 3 · THE NEW HABIT ----------------
  { scene: 'crowd', hold: 3.0, cap: 'Everyone gets these calls.' },
  { scene: 'montage', hold: 2.1, sfx: 'ring', person: 0 },
  { scene: 'montage', hold: 2.1, sfx: 'ring', person: 1 },
  { scene: 'montage', hold: 2.1, sfx: 'ring', person: 2 },
  { scene: 'montage', hold: 2.1, sfx: 'ring', person: 3 },
  { scene: 'montage', who: 'chaukas', say: 'Pehle, family ka code word bataiye.', show: 'Pehle, family ka code word bataiye.', person: 4, sfx: 'hangup', gap: 0.9 },
  { scene: 'tag', hold: 3.2, cap: "Don't hang up on unknown calls.\nHand them over." },
  { scene: 'tag', hold: 3.4, cap: 'Tonight, set a family code word.' },
  { scene: 'end', who: 'narr', say: 'Chaukas. Anjaan call? Chaukas se baat karwao.', gap: 2.2 },
]
export const VOICES = {
  chaukas: { voice: 'Microsoft Heera', rate: '+6%', pitch: '+0%' },
  dadu: { voice: 'Microsoft Ravi', rate: '-6%', pitch: '-18%' },
  scam: { voice: 'Microsoft Ravi', rate: '+20%', pitch: '+6%' },
}
export const NARRATOR = { voice: 'af_heart', speed: 1.15 }
