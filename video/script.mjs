// The film, beat by beat. A beat lasts max(hold, its voice line + gap).
// Hindi lines: Kokoro's native Hindi voices, fed IPA from hindi.mjs. Narration: Kokoro af_heart, with [[हिंदी|roman]]
// phrases spoken by the Hindi voice and shown in roman in the subtitles. `show` is what is written on screen.
export const BEATS = [
  // ---------------- PART 1 · DADU ----------------
  { scene: 'title', hold: 3.5, cap: 'This is my Dadu.' },
  { scene: 'title', hold: 4.6, cap: "He can't cut a call.\nHe doesn't trust phones.\nHe still picks up every single one." },
  { scene: 'driver', hold: 4.8, cap: 'Last month, our driver paid a stranger\nwho was pretending to be his father.' },
  { scene: 'worry', hold: 3.5, cap: 'What if the next call is for Dadu?' },
  { scene: 'worry', hold: 3.7, cap: 'So I built him a friend\nwho picks up first.' },
  { scene: 'ring', hold: 2.0, sfx: 'ring' },
  { scene: 'ring', who: 'chaukas', say: 'अनजान नंबर है, मैं बात कर लूँ?', show: 'Anjaan number hai, main baat kar loon?', gap: 0.5 },
  { scene: 'ring', who: 'dadu', say: 'हाँ, तुम बात करो।', show: 'Haan, tum baat karo.', gap: 0.8 },
  { scene: 'call', who: 'chaukas', say: 'नमस्ते, मैं दादू जी का एआई असिस्टेंट हूँ। आप कौन बोल रहे हैं, और क्यों?', show: 'Namaste, main Dadu ji ka AI assistant hoon. Aap kaun bol rahe hain aur kyun?', gap: 0.6 },
  { scene: 'call', who: 'scam', say: 'दादू! मेरा एक्सीडेंट हो गया है! जल्दी बीस हज़ार भेजो, किसी को मत बताना!', show: 'Dadu! Mera accident ho gaya, jaldi ₹20,000 bhejo, kisi ko mat batana!', gap: 0.6 },
  { scene: 'call', who: 'chaukas', say: 'अगर आप सच में फ़ैमिली से हैं, तो फ़ैमिली का कोड वर्ड बताइए।', show: 'Agar aap sach mein family se hain, toh family ka code word bataiye.', gap: 0.6 },
  { scene: 'call', who: 'scam', say: 'कोड वर्ड? अरे टाइम नहीं है! जल्दी पैसे भेजो!', show: 'Code word?! Arre time nahi hai, jaldi paise bhejo!', gap: 0.8 },
  { scene: 'verdict', who: 'chaukas', say: 'दादू, स्कैम के निशान मिले। ये बंदा वेरिफ़ाई नहीं होने दे रहा। पैसे मत भेजिए।', show: 'Scam ke nishaan mile. Yeh banda verify nahi hone de raha. Paise mat bhejiye.', gap: 1.0 },
  { scene: 'family', hold: 4.2, sfx: 'ding', cap: 'And my phone lit up\nbefore anything could go wrong.' },
  { scene: 'family', who: 'dadu', say: 'मैं बिल्कुल ठीक हूँ। उसने सब संभाल लिया।', show: 'Main bilkul theek hoon. Usne sab sambhaal liya.', gap: 1.1 },
  { scene: 'moral', hold: 5.4, cap: "Dadu didn't have to learn technology.\nThis time, technology learned Dadu." },
  // ---------------- PART 2 · THE BUILD ----------------
  { scene: 'p2title', hold: 1.8, cap: 'Part 2 · What I built' },
  { scene: 'f-intro', who: 'narr', subText: 'This is cAIll: a voice-first assistant for anyone with a phone and a SIM. Hindi, English or Hinglish.', say: 'This is call, with A.I. inside: a voice-first assistant for anyone with a phone and a SIM. Hindi, English or Hinglish.' },
  { scene: 'f-setup', who: 'narr', say: 'Setup is a conversation: name, language, three family numbers, and a secret code word. Numbers are read back, digit by digit.' },
  { scene: 'f-voice', who: 'narr', say: 'It can learn your voice in thirty seconds. Encrypted, used only on your calls, and deleted when you say, [[मेरी आवाज़ डिलीट करो|meri awaaz delete karo]].' },
  { scene: 'f-incoming', who: 'narr', say: 'Unknown number? It asks first, and picks up only on [[हाँ|haan]]. You hear both sides, live, muted to the caller.' },
  { scene: 'f-brain', who: 'narr', say: 'Each caller turn, one AI call returns strict JSON: who they claim to be, what they want, how they pressure you. So it catches new scams, not just known scripts.' },
  { scene: 'f-verify', who: 'narr', say: 'Then it verifies: the family code word, or a check on the saved or official number.' },
  { scene: 'f-rules', who: 'narr', say: "Code, not AI, decides. Red: scam signs. Amber: not sure, don't send money yet. Green: verified. It never says safe." },
  { scene: 'f-takeover', who: 'narr', say: 'Say [[मुझे बात करनी है|mujhe baat karni hai]], and it warns you, then hands over. Say [[तुम भी सुनो|tum bhi suno]], and it stays, whispering warnings only you hear.' },
  { scene: 'f-after', who: 'narr', say: '[[अभी वाला कॉल चेक करो|Abhi wala call check karo]] calls the number back. [[पैसे चले गए|Paise chale gaye]] builds your 1930 complaint, step by step, and alerts family.' },
  { scene: 'f-everyone', who: 'narr', say: "Didn't catch you? It asks again, then shows giant yes and no buttons. Nothing is stored unless you say [[रिपोर्ट करो|report karo]]. One command runs it all." },
  // ---------------- PART 3 · THE NEW HABIT ----------------
  { scene: 'crowd', hold: 2.4, cap: 'Everyone gets these calls.' },
  { scene: 'montage', hold: 1.8, sfx: 'ring', person: 0 },
  { scene: 'montage', hold: 1.8, sfx: 'ring', person: 1 },
  { scene: 'montage', hold: 1.8, sfx: 'ring', person: 2 },
  { scene: 'montage', hold: 1.8, sfx: 'ring', person: 3 },
  { scene: 'montage', who: 'chaukas', say: 'पहले, फ़ैमिली का कोड वर्ड बताइए।', show: 'Pehle, family ka code word bataiye.', person: 4, sfx: 'hangup', gap: 1.0 },
  { scene: 'tag', hold: 3.2, cap: "Don't hang up on unknown calls.\nHand them over." },
  { scene: 'tag', hold: 3.4, cap: 'Tonight, set a family code word.' },
  { scene: 'end', who: 'chaukas', say: 'अनजान कॉल? पहले एआई से बात करवाओ।', show: 'Anjaan call? Pehle AI se baat karwao.', gap: 1.7 },
]
// Kokoro voices: the Hindi ones are loaded from ./voices (downloaded from the official Kokoro-82M ONNX repo)
export const VOICES = {
  chaukas: { voice: 'hf_alpha', speed: 0.95 },
  dadu: { voice: 'hm_omega', speed: 0.86 },
  scam: { voice: 'hm_psi', speed: 1.08 },
}
export const NARRATOR = { voice: 'af_heart', speed: 1.1, hindi: 'hf_alpha', hindiSpeed: 0.95 }
