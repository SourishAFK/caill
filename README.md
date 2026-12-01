# Chaukas · a voice-first AI that picks up scam calls for you

> Anjaan number hai, main baat kar loon?

Chaukas is a personal voice assistant for anyone with a phone and a SIM. Its first skill: **it answers unknown calls for you, talks to the caller, and catches the scam** by doing what a scammer can't survive: verification. It asks for the family code word, checks the number on a saved or official line, and tells you in one sentence what it found.

It is built for people like my grandfather, who doesn't trust technology and doesn't know how to cut a call. Everything works **by voice alone**, in **Hindi, English and Hinglish**, with big Haan / Nahi buttons as a backup.

**Pitch deck:** [docs/Chaukas-pitch-deck.pdf](docs/Chaukas-pitch-deck.pdf) · **Demo film source:** [video/](video/) (Remotion: marker-on-paper story, Kokoro voices in Hindi and English, synthesised score)

## Run it (one command)

```bash
docker compose up --build
```

Open **http://localhost:3000** in **Chrome or Edge** (Web Speech API) and allow the microphone.

No keys are needed. Without keys the app starts and works fully, with an offline scam detector (known patterns) and the browser voice. The left panel says which keys are not set.

| Optional key | What it adds |
|---|---|
| `ANTHROPIC_API_KEY` | Claude reads every caller turn and returns strict JSON (claimed identity, asks, pressure tactics, pushback, next line). It catches new, creative scams, not just known ones. |
| `ELEVENLABS_API_KEY` | Clones the user's voice from a 30 s sample, so a takeover is seamless. The assistant still says it is an AI. |

Copy `.env.example` to `.env` to set them. Without Docker: `npm install && npm run dev` (port 3000), tests: `npm test`.

## Try this 60-second demo

The tester plays both people into one mic. The **"Speaking as caller / user"** toggle (or keys `C` / `U`) sets whose voice the mic is capturing. In a noisy room, type into the box under it instead.

1. Tap **Demo profile → Save** (family numbers are optional) (or **Bolkar setup karein** to set up entirely by voice).
2. Type any number, tap **Simulate unknown call**. The assistant asks *"Anjaan number hai, main baat kar loon?"*. Say **"haan"**.
3. It greets the caller: *"Namaste, main Ramesh ji ka AI assistant hoon, aap kaun bol rahe hain aur kyun?"*
4. As the **caller**: *"Papa, main Rahul bol raha hoon, accident ho gaya, jaldi 20,000 bhejo, kisi ko mat batana."*
5. It asks for the **family code word** (demo: *neela aasmaan*). Say a wrong one twice, or push back (*"time nahi hai, jaldi karo"*).
6. Red card, spoken first: *"Scam ke nishaan mile. Yeh banda verify nahi hone de raha…"*. Then the **family alert** screen and the **1930 complaint** flow.

More to try: a fake *"SBI se bol raha hoon, KYC update, OTP bataiye"* from a normal mobile number (banks call from 1600 numbers); a *"CBI officer"* asking for money; *"tum bhi suno"* to keep the AI listening silently with whispered warnings; on Home, *"abhi wala call check karo"*, *"paise chale gaye"*, *"meri awaaz delete karo"*, *"report karo"*.

## How it decides

```
mic (hi-IN / en-IN) ──► caller turn ──► 1 LLM call → fixed JSON ──► CODE decides ──► spoken verdict + glass card
                                       (identity, asks, pressure,     (rules below)      (one reason, one next step)
                                        pushback, next line)
```

The LLM only extracts and talks. **Code makes the call** (`src/logic.js`, unit-tested):

| Signal | Verdict |
|---|---|
| An ask (money, OTP, access, details, secrecy) plus pressure (urgency, threats, fear, rewards, emotion) from an unverified caller | 🔴 Scam ke nishaan mile |
| A "bank" not calling from a 1600 number · a "government official" asking for money · a failed family check · any pushback against verification | 🔴 Scam ke nishaan mile |
| Verified identity (code word or callback) and no pressure | 🟢 Verified |
| Anything else | 🟠 Pakka nahi, abhi paise mat bhejiye |

It never says "safe". Verification comes before the verdict: family claims get the code word (two tries, matched across Devanagari and Latin script by consonant skeleton), other callers get a simulated callback on the official number (Haan / Nahi prompt).

## Voice-first details

- Speaks first, shows second. Every card has a big verdict, one reason and at most two buttons.
- Misheard or silence: *"Maaf kijiye, phir se boliye?"* once, then big **Haan / Nahi** buttons are shown and spoken.
- Accepts haan, haanji, theek hai, ji, nahi, mat and more; *"haan na"* still means yes.
- Every number is read back digit by digit and waits for a yes.
- Unclear claim: asks the caller once to repeat.
- Only the user's channel can trigger takeover or *"tum bhi suno"*. A caller saying "mujhe baat karni hai" is treated as caller speech.
- Replies always come in the user's chosen language. Hinglish is shown in Latin script but spoken from Devanagari, so the Hindi voice sounds natural.

## Privacy

- Nothing about a call is stored unless the user says **"report karo"** (then only on the phone, in localStorage).
- The family code word never leaves the phone: it is matched locally and redacted before any LLM call.
- The voice sample is encrypted with AES-GCM (a non-extractable WebCrypto key) in IndexedDB, used only on the user's calls, and deleted (with the ElevenLabs clone) on **"meri awaaz delete karo"**.
- API keys stay on the server, never in the browser.

## Code map

| File | What |
|---|---|
| `src/App.jsx` | Screens (Setup, Home orb, Incoming, Live call, Verdict, Complaint, Family alert) and voice flows |
| `src/logic.js` | Verdict rules, call flow, yes/no and number parsing, code-word matching, offline detector |
| `src/speech.js` | Speech recognition and synthesis, cloned-voice playback, recording, encrypted vault |
| `src/i18n.js` | Every line in Hinglish, Hindi and English |
| `server/api.js` | `/api/turn` (Claude, structured JSON output, offline fallback), voice clone, TTS |
| `server/index.js` | Zero-dependency production server on port 3000 |
| `test/logic.test.js` | `node --test` checks for the rules and parsers |
