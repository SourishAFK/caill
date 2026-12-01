import { AbsoluteFill, Audio, Sequence, interpolate, staticFile, useCurrentFrame } from 'remotion'
import TL from './timeline.json'
import { Paper, Ink, Hand, Bubble, Phone, Dadu, DaduBody, Scammer, Person, ICON, INK, RED, GREEN, AMBER, VIOLET, HIL, SANS, rr, circ, p, wrap } from './ink.jsx'

const Svg = ({ children }) => <svg viewBox="0 0 1080 1920" width={1080} height={1920} style={{ position: 'absolute', inset: 0, overflow: 'visible' }}>{children}</svg>
const Btn = ({ x, y, w, h, label, color, at, size = 30, text = '#fff' }) => <g><Ink d={rr(x, y, w, h, h / 2.6)} at={at} dur={10} w={5} color={color} fill={color} /><Hand x={x + w / 2} y={y + h / 2 + size * 0.35} anchor="middle" at={at + 8} size={size} weight={700} color={text}>{label}</Hand></g>
const Card = ({ x, y, w, h, color, title, sub, at, size = 40 }) => <g><Ink d={rr(x, y, w, h, 22)} at={at} dur={14} w={6} color={color} fill={color + '22'} /><Hand x={x + 24} y={y + size + 16} at={at + 10} size={size} weight={700} color={color}>{wrap(title, Math.floor((w - 40) / (size * 0.5)))}</Hand>{sub && <Hand x={x + 24} y={y + h - 26} at={at + 22} size={26}>{sub}</Hand>}</g>
const Shield = ({ x, y, s = 1, at, color = VIOLET }) => <><Ink d={ICON.shield(x, y, s)} at={at} dur={16} w={6 * Math.min(1, s + 0.3)} color={color} fill={color + '26'} /><Ink d={ICON.check(x, y + 4 * s, s * 0.9)} at={at + 14} dur={8} w={6} color={color} /></>
const Head = ({ n, title, sub, at = 4 }) => <g>
  <Ink d={circ(116, 196, 32)} at={at} dur={10} w={5} fill={HIL} />
  <Hand x={116} y={211} anchor="middle" at={at + 6} size={38} weight={700}>{n}</Hand>
  <Hand x={166} y={220} at={at + 6} size={60} weight={700}>{title}</Hand>
  {sub && <Hand x={90} y={310} at={at + 22} size={40} lh={1.35}>{sub}</Hand>}
</g>
const Ticks = ({ x, y, items, at, size = 40, gap = 66 }) => items.map((t, i) => <g key={i}><Ink d={ICON.check(x, y + i * gap - 12, 0.6)} at={at + i * 12} dur={8} w={6} color={GREEN} /><Hand x={x + 40} y={y + i * gap} at={at + i * 12 + 4} size={size}>{t}</Hand></g>)
const Screen = ({ lines, at }) => lines.map(([t, y, o = {}], i) => <Hand key={i} x={o.x ?? 16} y={y} at={at + i * 6} size={o.size ?? 26} weight={o.b ? 700 : 400} color={o.c ?? INK} anchor={o.a}>{t}</Hand>)
const CallCard = ({ at, q = 'Anjaan number hai, main baat kar loon?', buttons = true }) => <g>
  <Ink d={rr(8, 250, 278, 250, 26)} at={at} dur={12} w={5} color={VIOLET} fill="#f1edff" />
  <Ink d={ICON.shield(40, 286, 0.32)} at={at + 6} dur={8} w={4} color={VIOLET} />
  <Hand x={64} y={298} at={at + 8} size={24} weight={700} color={VIOLET}>Chaukas</Hand>
  <Hand x={26} y={346} at={at + 12} size={28} weight={700}>{wrap(q, 18)}</Hand>
  {buttons && <><Btn x={22} y={430} w={118} h={52} label="Haan" color={GREEN} at={at + 22} /><Btn x={154} y={430} w={118} h={52} label="Nahi" color={RED} at={at + 26} /></>}
</g>

// 1080x1920 Shorts layout. Safe zone for key content: x 60-930, y 140-1480 (YouTube UI sits right and bottom).
const SCENES = {
  title: ({ b }) => <>
    <Dadu x={190} y={170} w={700} at={4} />
    <Svg>
      <DaduBody x={190} y={170} w={700} at={22} />
      <Hand x={540} y={1110} anchor="middle" at={b[0].at + 10} size={100} weight={700}>This is my Dadu.</Hand>
      <Ink d={ICON.heart(900, 1000, 0.6)} at={b[0].at + 40} dur={16} color={RED} fill={RED} />
      {b[1] && <><Hand x={540} y={1250} anchor="middle" at={b[1].at} size={54} lh={1.4}>{b[1].cap}</Hand>
        <Hand x={110} y={300} at={b[1].at + 20} size={120} weight={700} color={RED}>?</Hand><Hand x={890} y={260} at={b[1].at + 30} size={96} weight={700} color={RED}>?</Hand></>}
    </Svg>
  </>,
  driver: ({ b }) => {
    const f = useCurrentFrame()
    return <Svg>
      <Phone x={90} y={170} w={300} h={580} at={4}><Screen at={24} lines={[['Incoming call', 60, { a: 'middle', x: 132, size: 24 }], ['"Papa"', 140, { a: 'middle', x: 132, size: 52, b: 1 }]]} /></Phone>
      <Bubble x={430} y={220} w={500} h={160} at={34} text="Beta, main papa… jaldi paise bhejo!" />
      {[0, 1, 2, 3].map(i => { const k = Math.max(0, f - 60 - i * 10); return <g key={i} transform={`translate(${450 + k * (1.6 + i * 0.5)} ${600 - k * (1.2 + i * 0.3)}) rotate(${k * (2 + i)})`}><Ink d={rr(0, 0, 150, 80, 8)} at={50 + i * 6} dur={10} w={5} color={GREEN} fill="#e7f6ec" /><Hand x={75} y={56} anchor="middle" at={56 + i * 6} size={40} weight={700} color={GREEN}>₹</Hand></g> })}
      <Hand x={540} y={1000} anchor="middle" at={b[0].at + 14} size={60} lh={1.4}>{'Last month, our driver\npaid a stranger who was\npretending to be his father.'}</Hand>
    </Svg>
  },
  worry: ({ b }) => <>
    <Dadu x={240} y={170} w={600} at={4} tilt={-3} />
    <Svg>
      <DaduBody x={240} y={170} w={600} at={18} />
      <Hand x={540} y={1060} anchor="middle" at={b[0].at + 6} size={66} weight={700} lh={1.3}>{'What if the next call\nis for Dadu?'}</Hand>
      {b[1] && <><Hand x={540} y={1300} anchor="middle" at={b[1].at} size={58} lh={1.35}>{b[1].cap}</Hand><Shield x={540} y={1520} s={0.9} at={b[1].at + 36} /></>}
    </Svg>
  </>,
  ring: ({ b, f }) => <>
    <Dadu x={60} y={170} w={430} at={2} />
    <Svg>
      <DaduBody x={60} y={170} w={430} at={10} />
      {b[2] && <Bubble x={520} y={210} w={460} h={110} at={b[2].at} text={b[2].show} label="Dadu" tail="left" />}
      {b[1] && <Bubble x={520} y={400} w={470} h={190} at={b[1].at + 4} size={32} text={b[1].show} label="Chaukas → Dadu" labelColor={VIOLET} stroke={VIOLET} fill="#f6f3ff" />}
      <Phone x={375} y={740} at={4} shake={f < (b[2]?.at ?? 999) ? 7 : 0}>
        <Screen at={14} lines={[['Anjaan number', 60, { a: 'middle', x: 147, size: 26 }], ['+91 70119 48215', 112, { a: 'middle', x: 147, size: 34, b: 1 }]]} />
        {f > 14 && <><Ink d={circ(147, 190, 22)} at={20} dur={10} w={4} /><Ink d={circ(147, 190, 42)} at={26} dur={12} w={3} /></>}
        {b[1] && <CallCard at={b[1].at} />}
      </Phone>
    </Svg>
  </>,
  call: ({ b }) => <>
    <Dadu x={50} y={150} w={330} at={2} />
    <Svg>
      <DaduBody x={50} y={150} w={330} at={8} />
      <Scammer x={760} y={110} at={10} />
      <Hand x={60} y={590} at={20} size={30} color={VIOLET} weight={700}>🔇 muted to the caller · hears both sides</Hand>
      {b.map((x, i) => <Bubble key={i} x={x.who === 'scam' ? 120 : 60} y={[650, 840, 1050, 1240][i]} w={880} h={[130, 140, 130, 110][i]} at={x.at} size={32} text={x.show}
        tail={x.who === 'scam' ? 'right' : 'left'} label={x.who === 'scam' ? 'Caller' : 'Chaukas'} labelColor={x.who === 'scam' ? RED : VIOLET} stroke={x.who === 'scam' ? INK : VIOLET} fill={x.who === 'scam' ? '#fff' : '#f6f3ff'} />)}
      {b[1] && <><Btn x={60} y={1410} w={110} h={46} label="paise" color={RED} at={b[1].at + 30} size={24} /><Btn x={180} y={1410} w={160} h={46} label="jaldbaazi" color={AMBER} at={b[1].at + 40} size={24} /><Btn x={350} y={1410} w={210} h={46} label="baat chhupana" color={RED} at={b[1].at + 50} size={24} /></>}
      {b[2] && <Btn x={570} y={1410} w={200} h={46} label="code word?" color={VIOLET} at={b[2].at + 10} size={24} />}
      {b[3] && <Btn x={60} y={1466} w={170} h={46} label="pushback!" color={RED} at={b[3].at + 20} size={24} />}
    </Svg>
  </>,
  verdict: ({ b }) => <>
    <Dadu x={50} y={170} w={380} at={2} nod={1.6} />
    <Svg>
      <DaduBody x={50} y={170} w={380} at={6} />
      <Scammer x={760} y={140} at={2} />
      <Ink d={ICON.cross(760, 330, 2.6)} at={60} dur={16} w={11} color={RED} />
      <Hand x={760} y={560} anchor="middle" at={80} size={42} weight={700} color={RED}>call ended</Hand>
      <Phone x={375} y={680} w={330} h={700} at={2}>
        <Card x={8} y={70} w={278} h={430} color={RED} title="Scam ke nishaan mile" at={12} size={42} />
        <Hand x={28} y={300} at={50} size={26}>{wrap('Yeh banda verify nahi hone de raha.', 20)}</Hand>
        <Hand x={28} y={420} at={80} size={24} color={RED} weight={700}>{wrap('Paise mat bhejiye.', 20)}</Hand>
      </Phone>
    </Svg>
  </>,
  family: ({ b }) => <>{b[1] && <Dadu x={60} y={1150} w={300} at={b[1].at} />}<Svg>
    <Hand x={540} y={250} anchor="middle" at={b[0].at + 4} size={58} lh={1.35}>{b[0].cap}</Hand>
    <Phone x={375} y={420} w={330} h={700} at={2}>
      <Screen at={10} lines={[['My phone', 40, { size: 22, c: '#777' }]]} />
      <Ink d={rr(8, 90, 278, 330, 24)} at={14} dur={12} w={6} color={RED} fill="#fff1f1" />
      <Ink d={ICON.shield(44, 132, 0.3)} at={20} dur={8} w={4} color={VIOLET} />
      <Hand x={68} y={142} at={22} size={22} weight={700} color={VIOLET}>Chaukas · now</Hand>
      <Hand x={26} y={200} at={26} size={34} weight={700}>{'Dadu ko\nfraud call aaya'}</Hand>
      <Hand x={26} y={300} at={40} size={22}>{'+91 70119 48215\nverify nahi hone de raha'}</Hand>
      <Btn x={26} y={440} w={240} h={64} label="Call Dadu" color={GREEN} at={54} size={30} />
    </Phone>
    <Ink d={ICON.waves(750, 520, 1.1)} at={14} dur={12} w={6} color={RED} />
    {b[1] && <><Bubble x={390} y={1190} w={600} h={130} at={b[1].at + 4} text={b[1].show} label="Dadu (on the call)" />
      {[0, 1, 2].map(i => <Ink key={i} d={ICON.heart(560 + i * 90, 1430 - i * 30, 0.35 + i * 0.08)} at={b[1].at + 40 + i * 10} dur={10} color={RED} fill={RED} />)}</>}
  </Svg></>,
  moral: ({ b }) => <>
    <Dadu x={290} y={880} w={500} at={30} />
    <Svg>
      <Hand x={540} y={360} anchor="middle" at={b[0].at + 4} size={72} lh={1.32} weight={700}>{"Dadu didn't have to\nlearn technology.\nThis time, technology\nlearned Dadu."}</Hand>
      <Ink d="M250 670 C 450 690, 650 686, 830 664" at={b[0].at + 90} dur={20} w={24} color={HIL} />
      <Ink d={ICON.heart(540, 790, 0.6)} at={b[0].at + 100} dur={14} color={RED} fill={RED} />
    </Svg>
  </>,
  p2title: () => <Svg>
    <Hand x={540} y={560} anchor="middle" at={4} size={54} color="#666">Part 2</Hand>
    <Shield x={540} y={790} s={2.2} at={10} />
    <Hand x={540} y={1060} anchor="middle" at={24} size={84} weight={700}>What I built:</Hand>
    <Hand x={540} y={1190} anchor="middle" at={34} size={124} weight={700} color={VIOLET}>Chaukas</Hand>
    <Ink d="M300 1220 C 450 1236, 640 1232, 790 1214" at={56} dur={16} w={24} color={HIL} />
  </Svg>,
  'f-intro': () => <Svg>
    <Head n="1" title="Chaukas" sub={'A voice-first assistant for\nanyone with a phone + SIM'} />
    {['हिंदी', 'English', 'Hinglish'].map((l, i) => <g key={l}><Ink d={rr(90 + i * 285, 440, 250, 90, 20)} at={40 + i * 8} dur={10} w={5} fill={HIL} /><Hand x={215 + i * 285} y={500} anchor="middle" at={46 + i * 8} size={44} weight={700}>{l}</Hand></g>)}
    <Phone x={375} y={590} at={8}>
      <Screen at={20} lines={[['Namaste, Dadu ji', 50, { size: 32, b: 1 }]]} />
      <Ink d={circ(147, 230, 100)} at={26} dur={16} w={6} color={VIOLET} fill="#efeaff" /><Ink d={circ(147, 230, 66)} at={34} dur={14} w={4} color={VIOLET} /><Ink d={circ(147, 230, 30)} at={40} dur={10} w={4} color={VIOLET} fill={VIOLET + '55'} />
      <Hand x={147} y={380} anchor="middle" at={46} size={24}>Dabaiye aur boliye</Hand>
      <Btn x={10} y={420} w={274} h={56} label="Abhi wala call check karo" color={INK} at={54} size={22} />
      <Btn x={10} y={490} w={274} h={56} label="Paise chale gaye" color={INK} at={60} size={22} />
    </Phone>
  </Svg>,
  'f-setup': () => <Svg>
    <Head n="2" title="Setup is a conversation" />
    <Ticks x={110} y={330} at={24} size={38} gap={58} items={['Name and language', 'Three family numbers', 'A secret family code word', '30 s voice sample (optional)']} />
    <Phone x={375} y={600} h={620} at={8}>
      <Screen at={22} lines={[['Naam', 40, { size: 22, c: '#777' }], ['Dadu', 76, { size: 32, b: 1 }], ['Bhasha', 124, { size: 22, c: '#777' }], ['Hinglish', 160, { size: 32, b: 1 }], ['Family ke 3 number', 208, { size: 22, c: '#777' }], ['Rahul  98765 43210', 246, { size: 26 }], ['Priya  91234 56780', 284, { size: 26 }], ['Sunil  99887 76655', 322, { size: 26 }], ['Family code word', 370, { size: 22, c: '#777' }], ['● ● ● ● ●', 408, { size: 30, b: 1 }]]} />
      <Btn x={10} y={470} w={274} h={60} label="Bolkar setup karein" color={VIOLET} at={70} size={26} />
    </Phone>
    <Bubble x={60} y={1270} w={680} h={110} at={90} size={32} text="Number hai 9 8 7 6 5 4 3 2 1 0. Sahi?" label="Chaukas" labelColor={VIOLET} stroke={VIOLET} fill="#f6f3ff" />
    <Bubble x={760} y={1290} w={170} h={90} at={130} size={34} text="Haan" label="Dadu" tail="right" />
  </Svg>,
  'f-voice': () => <Svg>
    <Head n="3" title="Sounds like you" sub="(optional)" />
    <Ticks x={110} y={420} at={24} size={38} gap={58} items={['Learns your voice in 30 seconds', 'AES-GCM encrypted on the phone', 'Used only on your calls', 'Still says it is an AI']} />
    <Phone x={375} y={680} h={560} at={8}>
      <Ink d={circ(147, 120, 60)} at={20} dur={12} w={6} color={RED} fill="#ffe3e3" /><Hand x={147} y={138} anchor="middle" at={26} size={52} weight={700} color={RED}>30</Hand>
      <Hand x={20} y={250} at={34} size={24} lh={1.4}>{wrap('Namaste, main apne parivaar ke saath rehta hoon. Subah chai peeta hoon aur akhbaar padhta hoon…', 21)}</Hand>
    </Phone>
    <Bubble x={60} y={1300} w={480} h={100} at={120} size={34} text="Meri awaaz delete karo" label="Dadu" />
    <Ink d={`${rr(640, 1300, 80, 110, 10)}M626 1300H734M660 1282H700V1300`} at={150} dur={14} w={6} color={RED} />
    <Ink d={ICON.check(800, 1350, 0.9)} at={170} dur={8} w={8} color={GREEN} />
  </Svg>,
  'f-incoming': () => <Svg>
    <Head n="4" title="It asks first" sub={"Picks up only if you say 'haan'.\nOtherwise it just rings, as always."} />
    <Phone x={375} y={500} at={6} shake={3}>
      <Screen at={12} lines={[['Anjaan number', 60, { a: 'middle', x: 147, size: 26 }], ['+91 70119 48215', 112, { a: 'middle', x: 147, size: 34, b: 1 }]]} />
      <CallCard at={30} />
    </Phone>
    <Bubble x={120} y={1260} w={300} h={100} at={70} size={40} text="Haan" label="Dadu" />
  </Svg>,
  'f-live': () => <Svg>
    <Head n="5" title="Both sides, live" sub={'Live transcript on speaker.\nYou stay muted to the caller.'} />
    <Phone x={375} y={500} at={6}>
      <Btn x={10} y={20} w={274} h={44} label="Aap mute hain" color={INK} at={20} size={22} />
      <Bubble x={0} y={100} w={210} h={84} at={30} size={22} text="Main bank se bol raha hoon" tail="none" />
      <Bubble x={70} y={210} w={214} h={84} at={46} size={22} text="Aapka employee ID kya hai?" tail="none" stroke={VIOLET} fill="#f1edff" />
      <Bubble x={0} y={320} w={210} h={84} at={62} size={22} text="Woh… zaroori nahi hai" tail="none" />
      <Btn x={10} y={500} w={274} h={60} label="Mujhe baat karni hai" color={GREEN} at={76} size={24} />
    </Phone>
    <Ink d={`M120 1290h40l50-40v130l-50-40h-40z${ICON.waves(240, 1315, 1)}`} at={60} dur={16} w={6} />
  </Svg>,
  'f-brain': () => <Svg>
    <Head n="6" title="One AI call per turn" sub="Strict JSON, so new scams are caught too." />
    {[['🎤', 'voice'], ['hi-IN · en-IN', 'speech to text'], ['Claude', '1 call / turn'], ['{ JSON }', 'extract'], ['rules', 'code decides'], ['🔊', 'speaks']].map(([a, s], i) => {
      const x = 80 + (i % 3) * 315, y = 420 + Math.floor(i / 3) * 200
      return <g key={i}>
        <Ink d={rr(x, y, 250, 130, 20)} at={30 + i * 10} dur={10} w={5} fill={i === 4 ? HIL : '#fff'} />
        <Hand x={x + 125} y={y + 62} anchor="middle" at={36 + i * 10} size={i === 1 ? 32 : 42} weight={700}>{a}</Hand>
        <Hand x={x + 125} y={y + 106} anchor="middle" at={40 + i * 10} size={28} color="#555">{s}</Hand>
        {i % 3 < 2 && <Ink d={`M${x + 256} ${y + 65}h52M${x + 292} ${y + 51}l16 14-16 14`} at={40 + i * 10} dur={6} w={5} />}
      </g>
    })}
    <Ink d="M860 556 C 880 600, 300 580, 205 612" at={60} dur={10} w={5} />
    <Ink d={rr(80, 820, 900, 460, 24)} at={100} dur={16} w={5} fill="#fbfbf3" />
    <Hand x={110} y={890} at={110} size={36} lh={1.32} cps={3}>{'{ "claimed_identity": "beta",\n  "identity_type": "family",\n  "asks": ["money", "secrecy"],\n  "pressure": ["urgency", "emotion"],\n  "pushback": true,\n  "next_line": "Aapka poora naam?" }'}</Hand>
  </Svg>,
  'f-verify': () => <Svg>
    <Head n="7" title="Verify like family would" />
    <Bubble x={60} y={320} w={700} h={110} at={20} size={34} text="Family ka code word bataiye." label="Chaukas" labelColor={VIOLET} stroke={VIOLET} fill="#f6f3ff" />
    <Bubble x={420} y={500} w={420} h={100} at={46} size={34} text="Uh… mango?" label="Caller" tail="right" />
    <Ink d={ICON.cross(300, 550, 1.2)} at={70} dur={10} w={9} color={RED} />
    <Phone x={375} y={690} h={520} at={10}>
      <Screen at={24} lines={[['Checking official number', 60, { size: 24 }], ['1600 123 456', 110, { size: 38, b: 1 }]]} />
      <Hand x={20} y={220} at={60} size={28} lh={1.3}>{'Did they confirm\nthis call?'}</Hand>
      <Btn x={22} y={320} w={118} h={56} label="Haan" color={GREEN} at={72} />
      <Btn x={154} y={320} w={118} h={56} label="Nahi" color={RED} at={76} />
    </Phone>
    <Hand x={540} y={1290} anchor="middle" at={90} size={36} lh={1.4}>{'Matched on the phone, across scripts.\nThe code word never goes to the AI.'}</Hand>
  </Svg>,
  'f-rules': () => <Svg>
    <Head n="8" title="Code decides. Not the AI." />
    <Card x={90} y={310} w={840} h={130} color={RED} title="Scam ke nishaan mile" at={20} />
    <Card x={90} y={470} w={840} h={130} color={AMBER} title="Pakka nahi, abhi paise mat bhejiye" at={36} size={38} />
    <Card x={90} y={630} w={840} h={130} color={GREEN} title="Verified" at={52} />
    <Hand x={100} y={850} at={80} size={36} lh={1.42} cps={2.6}>{'Red if:  ask + pressure, unverified\n  · a "bank" not calling from 1600\n  · an "officer" asking for money\n  · a failed family check · pushback\nGreen only if verified, no pressure.\nEverything else: amber.'}</Hand>
    <Hand x={300} y={1370} at={150} size={72} weight={700}>"safe"</Hand>
    <Ink d="M280 1350 L560 1320" at={166} dur={10} w={9} color={RED} />
    <Hand x={590} y={1350} at={176} size={34} color={RED}>it never says this</Hand>
  </Svg>,
  'f-takeover': () => <Svg>
    <Head n="9" title="You're always in charge" />
    <Bubble x={60} y={320} w={560} h={100} at={20} size={36} text="Mujhe baat karni hai" label="Dadu" />
    <Bubble x={60} y={490} w={880} h={140} at={50} size={32} text="Dhyan dijiye: yeh paise maang raha hai. OTP ya paise mat dijiye." label="Chaukas → only Dadu" labelColor={VIOLET} stroke={VIOLET} fill="#f6f3ff" />
    <Phone x={375} y={720} h={540} at={8}>
      <Screen at={18} lines={[['Aap line pe hain', 50, { size: 28, b: 1, c: GREEN }]]} />
      <Btn x={10} y={320} w={274} h={70} label="Mujhe baat karni hai" color={GREEN} at={30} size={26} />
      <Btn x={10} y={405} w={274} h={60} label="Tum bhi suno" color={VIOLET} at={40} size={24} />
    </Phone>
    <Hand x={540} y={1330} anchor="middle" at={110} size={38} lh={1.4}>{"'tum bhi suno': it stays silent,\nwhispering warnings only you hear."}</Hand>
  </Svg>,
  'f-after': () => <Svg>
    <Head n="10" title="After the call" />
    {["'abhi wala call check karo'\n   → calls back, screens again", "'paise chale gaye'\n   → 1930 complaint, step by step", 'scam signs → instant family alert'].map((t, i) => <Hand key={i} x={90} y={330 + i * 120} at={20 + i * 34} size={38} lh={1.25}>{t}</Hand>)}
    <Phone x={375} y={700} h={560} at={8}>
      <Screen at={60} lines={[['1930 complaint', 46, { size: 30, b: 1 }], ['Rakam      ₹ 20,000', 110, { size: 26 }], ['Kab           aaj 3 baje', 160, { size: 26 }], ['App          PhonePe', 210, { size: 26 }], ['Txn ID     4 1 2 9 8 7 …', 260, { size: 26 }]]} />
      <Btn x={10} y={400} w={274} h={76} label="1930 pe call karein" color={RED} at={120} size={28} />
    </Phone>
  </Svg>,
  'f-everyone': () => <Svg>
    <Head n="11" title="Built for Dadu" />
    <Bubble x={60} y={320} w={700} h={100} at={20} size={36} text="Maaf kijiye, phir se boliye?" label="Chaukas" labelColor={VIOLET} stroke={VIOLET} fill="#f6f3ff" />
    <Btn x={90} y={500} w={400} h={190} label="Haan" color={GREEN} at={50} size={72} />
    <Btn x={530} y={500} w={400} h={190} label="Nahi" color={RED} at={58} size={72} />
    <Hand x={90} y={790} at={80} size={36} lh={1.4}>{'haan, haanji, theek hai, nahi, mat…\nnumbers read back digit by digit'}</Hand>
    <Ink d={rr(90, 930, 840, 110, 18)} at={110} dur={12} w={5} fill="#1d1d1d" />
    <Hand x={120} y={1000} at={120} size={44} color="#7CFC9A" font="monospace">$ docker compose up</Hand>
    <Hand x={90} y={1140} at={140} size={36} lh={1.4}>{"Runs without any API key.\nNothing stored unless 'report karo'."}</Hand>
  </Svg>,
  crowd: () => <Svg>
    <Hand x={540} y={300} anchor="middle" at={4} size={86} weight={700} lh={1.25}>{'Everyone gets\nthese calls.'}</Hand>
    {[0, 1, 2, 3, 4].map(i => <Person key={i} kind={i} x={i < 3 ? 220 + i * 320 : 380 + (i - 3) * 320} y={i < 3 ? 700 : 1120} s={0.82} at={20 + i * 8} />)}
  </Svg>,
  montage: ({ b, f }) => {
    const cur = b.findLast(x => f >= x.at) || b[0], at = cur.at, last = cur === b.at(-1)
    const say = ['Chaukas, tum utha lo!', 'Haan, tum baat karo.', 'Pehle tum poocho!', 'Code word poochna!', 'Haan, tum baat karo.'][cur.person]
    return <Svg key={cur.person}>
      <Bubble x={140} y={150} w={800} h={100} at={at + 10} size={42} text={say} />
      <Person kind={cur.person} x={540} y={490} s={1.35} at={at} />
      <Phone x={375} y={900} h={560} at={at} shake={f - at < 40 ? 6 : 0}>
        <Screen at={at + 8} lines={[['Anjaan number', 60, { a: 'middle', x: 147, size: 26 }]]} />
        <CallCard at={at + 14} q={last ? 'Pehle, family ka code word bataiye.' : 'Anjaan number hai, main baat kar loon?'} buttons={!last} />
      </Phone>
      {last && <><Ink d={ICON.cross(190, 1120, 1.3)} at={at + cur.vdur} dur={10} w={9} color={RED} /><Hand x={190} y={1220} anchor="middle" at={at + cur.vdur + 6} size={34} weight={700} color={RED}>caller hung up</Hand></>}
    </Svg>
  },
  tag: ({ b }) => <Svg>
    <Hand x={540} y={560} anchor="middle" at={b[0].at + 4} size={78} weight={700} lh={1.3}>{"Don't hang up on\nunknown calls.\nHand them over."}</Hand>
    {b[1] && <><Hand x={540} y={1120} anchor="middle" at={b[1].at} size={72} weight={700} color={VIOLET} lh={1.3}>{'Tonight, set a\nfamily code word.'}</Hand>
      <Ink d="M230 1240 C 450 1256, 650 1252, 850 1232" at={b[1].at + 40} dur={16} w={26} color={HIL} /></>}
  </Svg>,
  end: () => <>
    <Dadu x={330} y={1150} w={420} at={30} />
    <Svg>
      <Shield x={540} y={380} s={2} at={4} />
      <Hand x={540} y={660} anchor="middle" at={16} size={140} weight={700}>Chaukas</Hand>
      <Hand x={540} y={780} anchor="middle" at={36} size={56} color={VIOLET} weight={700} lh={1.3}>{'Anjaan call?\nChaukas se baat karwao.'}</Hand>
      <Hand x={540} y={980} anchor="middle" at={56} size={38} lh={1.4}>{'Voice-first scam call guard\nहिंदी · English · Hinglish'}</Hand>
      <Hand x={540} y={1110} anchor="middle" at={70} size={38} color="#1d4ed8">github.com/SourishAFK/chaukas</Hand>
      <Ink d={ICON.heart(820, 1230, 0.5)} at={60} dur={12} color={RED} fill={RED} />
    </Svg>
  </>,
}

// group consecutive beats into scenes
const SEGS = TL.beats.reduce((a, bt) => { const l = a.at(-1); if (l && l.scene === bt.scene) { l.beats.push(bt); l.dur += bt.dur } else a.push({ scene: bt.scene, from: bt.start, dur: bt.dur, beats: [bt] }); return a }, [])

function SceneView({ seg }) {
  const f = useCurrentFrame(), Comp = SCENES[seg.scene]
  const b = seg.beats.map(x => ({ ...x, at: x.start - seg.from }))
  const zoom = interpolate(f, [0, seg.dur], [1, 1.035])
  return <AbsoluteFill style={{ opacity: interpolate(f, [0, 8], [0, 1], { extrapolateRight: 'clamp' }), transform: `scale(${zoom})` }}><Comp b={b} f={f} D={seg.dur} /></AbsoluteFill>
}
function Subtitle({ text, dur }) {
  const f = useCurrentFrame(), o = interpolate(f, [0, 6, dur - 6, dur], [0, 1, 1, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })
  return <AbsoluteFill style={{ justifyContent: 'flex-end', alignItems: 'center', paddingBottom: 330, opacity: o }}>
    <div style={{ fontFamily: SANS, fontSize: 34, fontWeight: 500, color: '#fff', background: 'rgba(20,20,20,.78)', padding: '10px 22px', borderRadius: 14, maxWidth: 900, textAlign: 'center', lineHeight: 1.35 }}>{text}</div>
  </AbsoluteFill>
}

export function Film() {
  return <AbsoluteFill>
    <Paper>{SEGS.map((s, i) => <Sequence key={i} from={s.from} durationInFrames={s.dur} layout="none"><SceneView seg={s} /></Sequence>)}</Paper>
    {TL.beats.filter(bt => bt.who === 'narr').map(bt => <Sequence key={'s' + bt.i} from={bt.start} durationInFrames={bt.dur}><Subtitle text={bt.sub || bt.say} dur={bt.dur} /></Sequence>)}
    <Audio src={staticFile('music.wav')} />
    {TL.beats.filter(bt => bt.voice).map(bt => <Sequence key={bt.i} from={bt.start} durationInFrames={bt.dur}><Audio src={staticFile(bt.voice)} /></Sequence>)}
  </AbsoluteFill>
}
export const TOTAL = TL.total
