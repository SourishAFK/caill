// Marker-on-ruled-paper primitives. Every stroke draws itself on; the whole page "boils" like hand-drawn animation.
import { Easing, Img, interpolate, staticFile, useCurrentFrame } from 'remotion'
import { loadFont } from '@remotion/google-fonts/Kalam'
import { loadFont as loadInter } from '@remotion/google-fonts/Inter'

export const HAND = loadFont('normal', { weights: ['400', '700'], subsets: ['latin', 'devanagari'] }).fontFamily
export const SANS = loadInter('normal', { weights: ['500', '700'], subsets: ['latin'] }).fontFamily
export const INK = '#151515', RED = '#e0383e', GREEN = '#1e9e57', AMBER = '#f0a202', VIOLET = '#6d4aff', HIL = 'rgba(255,226,64,.55)'

export const p = (f, at, d = 18, ease = Easing.out(Easing.cubic)) => interpolate(f, [at, at + d], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: ease })
export const rr = (x, y, w, h, r) => `M${x + r} ${y}H${x + w - r}Q${x + w} ${y} ${x + w} ${y + r}V${y + h - r}Q${x + w} ${y + h} ${x + w - r} ${y + h}H${x + r}Q${x} ${y + h} ${x} ${y + h - r}V${y + r}Q${x} ${y} ${x + r} ${y}Z`
export const circ = (cx, cy, r) => `M${cx - r} ${cy}a${r} ${r} 0 1 0 ${r * 2} 0a${r} ${r} 0 1 0 ${-r * 2} 0`

export function Paper({ children }) {
  const f = useCurrentFrame(), seed = Math.floor(f / 4)
  return (
    <div style={{ position: 'absolute', inset: 0, background: '#fdfcf6', overflow: 'hidden' }}>
      <div style={{ position: 'absolute', inset: 0, backgroundImage: 'repeating-linear-gradient(180deg, transparent 0 56px, #bcd4ee 56px 58px)', backgroundPosition: '0 30px' }} />
      <div style={{ position: 'absolute', top: 0, bottom: 0, left: 70, width: 3, background: '#f3a7a7' }} />
      <div style={{ position: 'absolute', inset: 0, background: 'radial-gradient(120% 90% at 50% 45%, transparent 60%, rgba(120,100,60,.13))' }} />
      <svg width="0" height="0" style={{ position: 'absolute' }}>
        <filter id="boil"><feTurbulence type="fractalNoise" baseFrequency="0.03" numOctaves="2" seed={seed} /><feDisplacementMap in="SourceGraphic" scale="3.4" /></filter>
      </svg>
      <div style={{ position: 'absolute', inset: 0, filter: 'url(#boil)' }}>{children}</div>
    </div>
  )
}

// A marker stroke that draws itself from `at` over `dur` frames.
export function Ink({ d, at = 0, dur = 18, w = 6, color = INK, fill = 'none', fillAt }) {
  const f = useCurrentFrame(), k = p(f, at, dur, Easing.inOut(Easing.quad))
  if (k <= 0) return null
  return <>
    {fill !== 'none' && <path d={d} fill={fill} opacity={p(f, fillAt ?? at + dur * 0.7, 10)} />}
    <path d={d} pathLength={1} fill="none" stroke={color} strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" strokeDasharray="1 1" strokeDashoffset={1 - k} />
  </>
}

// Handwritten text, written on character by character. "\n" breaks lines.
export function Hand({ x, y, at = 0, size = 64, color = INK, anchor = 'start', cps = 2, weight = 400, lh = 1.25, children, font = HAND }) {
  const f = useCurrentFrame()
  let left = Math.floor((f - at) * cps)
  if (left <= 0) return null
  return <text x={x} y={y} fontFamily={font} fontSize={size} fontWeight={weight} fill={color} textAnchor={anchor}>
    {String(children).split('\n').map((ln, i) => {
      const s = ln.slice(0, Math.max(0, left)); left -= ln.length
      return <tspan key={i} x={x} dy={i ? size * lh : 0}>{s || ' '}</tspan>
    })}
  </text>
}

// Speech bubble with a tail; text inside writes on.
export function Bubble({ x, y, w, h, at = 0, text, size = 34, tail = 'left', fill = '#fff', stroke = INK, label, labelColor = INK }) {
  const tx = tail === 'left' ? x + 40 : tail === 'right' ? x + w - 40 : x + w / 2
  const tailD = tail === 'none' ? '' : `M${tx - 18} ${y + h - 2}L${tx + (tail === 'left' ? -26 : 26)} ${y + h + 34}L${tx + 18} ${y + h - 2}`
  return <g>
    <Ink d={rr(x, y, w, h, 26)} at={at} dur={14} w={5} color={stroke} fill={fill} />
    {tailD && <Ink d={tailD} at={at + 10} dur={6} w={5} color={stroke} fill={fill} />}
    {label && <Hand x={x + 24} y={y - 14} at={at + 4} size={26} color={labelColor} weight={700}>{label}</Hand>}
    <Hand x={x + 26} y={y + size + 18} at={at + 12} size={size} lh={1.2}>{wrap(text, Math.floor((w - 40) / (size * 0.47)))}</Hand>
  </g>
}
export const wrap = (s, n) => String(s).split(' ').reduce((a, wd) => { const l = a.at(-1); if ((l + ' ' + wd).trim().length > n) a.push(wd); else a[a.length - 1] = (l + ' ' + wd).trim(); return a }, ['']).join('\n')

// A marker-drawn phone; children are drawn in screen coordinates (0..W, 0..H) at (x, y).
export function Phone({ x, y, w = 330, h = 660, at = 0, shake = 0, children }) {
  const f = useCurrentFrame(), dx = shake ? Math.sin(f * 2.2) * shake : 0
  return <g transform={`translate(${x + dx} ${y}) rotate(${dx * 0.4} ${w / 2} ${h / 2})`}>
    <Ink d={rr(0, 0, w, h, 46)} at={at} dur={20} w={7} fill="#fff" />
    <Ink d={rr(w / 2 - 50, 18, 100, 22, 11)} at={at + 14} dur={8} w={5} fill={INK} />
    <g transform="translate(18 56)">{children}</g>
  </g>
}

export function Dadu({ x, y, w = 330, at = 0, tilt = 0, nod = 0 }) {
  const f = useCurrentFrame(), k = p(f, at, 26)
  return <div style={{ position: 'absolute', left: x, top: y, width: w, transformOrigin: '50% 92%', transform: `rotate(${tilt + Math.sin(f / 23) * 1.4 + (nod ? Math.sin(f / 5) * nod : 0)}deg)`, clipPath: `inset(0 0 ${100 - k * 100}% 0)` }}>
    <Img src={staticFile('dadu-ink.png')} style={{ width: '100%', display: 'block' }} />
  </div>
}
// shoulders + kurta under Dadu's head. The drawing is 637x500: chin at ~0.70w below the top, neck centred.
export function DaduBody({ x, y, w = 330, at = 0 }) {
  const cx = x + w * 0.5, ny = y + w * 0.68, n = w * 0.07, S = w * 0.36, H = w * 0.44
  return <g>
    <Ink d={`M${cx - n} ${ny}L${cx - n} ${ny + n * 1.2}M${cx + n} ${ny}L${cx + n} ${ny + n * 1.2}`} at={at} dur={8} w={6} />
    <Ink d={`M${cx - n} ${ny + n * 1.2}C${cx - S * 0.8} ${ny + n * 1.5} ${cx - S} ${ny + H * 0.45} ${cx - S * 1.02} ${ny + H}M${cx + n} ${ny + n * 1.2}C${cx + S * 0.8} ${ny + n * 1.5} ${cx + S} ${ny + H * 0.45} ${cx + S * 1.02} ${ny + H}`} at={at + 6} dur={16} w={6} />
    <Ink d={`M${cx - n} ${ny + n * 1.2}L${cx} ${ny + n * 3.4}L${cx + n} ${ny + n * 1.2}M${cx} ${ny + n * 3.4}V${ny + H}`} at={at + 14} dur={12} w={5} />
    <Ink d={`${circ(cx + n * 0.5, ny + n * 4.4, 4)}${circ(cx + n * 0.5, ny + n * 5.6, 4)}`} at={at + 22} dur={8} w={4} fill={INK} />
  </g>
}

export function Scammer({ x, y, at = 0 }) { // hooded caller with dark glasses
  return <g>
    <Ink d={`M${x - 120} ${y + 330}C${x - 120} ${y + 210} ${x - 110} ${y + 40} ${x} ${y + 30}C${x + 110} ${y + 40} ${x + 120} ${y + 210} ${x + 120} ${y + 330}`} at={at} dur={20} w={7} fill="#e9e9e9" />
    <Ink d={circ(x, y + 160, 78)} at={at + 8} dur={14} w={6} fill="#cfcfcf" />
    <Ink d={`M${x - 66} ${y + 140}H${x + 66}M${x - 62} ${y + 140}q4 34 46 30q14-2 16-30M${x + 62} ${y + 140}q-4 34-46 30q-14-2-16-30`} at={at + 16} dur={12} w={6} fill={INK} />
    <Ink d={`M${x - 26} ${y + 206}q26 -12 52 0`} at={at + 24} dur={8} w={5} />
    <Ink d={`M${x - 190} ${y + 330}C${x - 170} ${y + 260} ${x + 170} ${y + 260} ${x + 190} ${y + 330}`} at={at + 4} dur={16} w={7} />
  </g>
}

const FACES = [ // five different people for the finale
  { hair: 'M-80 -10C-90 -110 90 -110 80 -10M-80 -10C-96 60 -84 120 -70 150M80 -10C96 60 84 120 70 150', extra: `${circ(-86, 30, 7)}` }, // young woman, long hair
  { hair: 'M-82 -40C-70 -120 70 -120 82 -40H-82M82 -40H130', extra: '' }, // young man, cap
  { hair: 'M-78 -20C-80 -100 80 -100 78 -20M-30 -96C-40 -150 40 -150 30 -96', extra: '', bindi: true }, // auntie with bun
  { hair: 'M-80 -30C-70 -95 70 -95 80 -30', extra: 'M-58 10h40v26h-40zM18 10h40v26h-40zM-18 22h36M-30 62q30 16 60 0', glasses: true }, // uncle, glasses + moustache
  { hair: 'M-78 -10C-82 -96 82 -96 78 -10M-26 -88C-34 -136 34 -136 26 -88', extra: `${circ(-36, 22, 22)}${circ(36, 22, 22)}M-14 22h28`, wrinkle: true }, // nani with glasses
]
export function Person({ kind, x, y, s = 1, at = 0 }) {
  const P = FACES[kind]
  return <g transform={`translate(${x} ${y}) scale(${s})`}>
    <Ink d={circ(0, 10, 86)} at={at} dur={16} w={6} fill="#fff" />
    <Ink d={P.hair} at={at + 8} dur={16} w={6} />
    {P.extra && <Ink d={P.extra} at={at + 16} dur={12} w={5} />}
    {!P.glasses && !P.wrinkle && <Ink d={`${circ(-30, 20, 7)}${circ(30, 20, 7)}`} at={at + 16} dur={6} w={5} fill={INK} />}
    {P.wrinkle && <Ink d={`${circ(-36, 22, 5)}${circ(36, 22, 5)}`} at={at + 18} dur={6} w={5} fill={INK} />}
    {P.bindi && <Ink d={circ(0, -18, 7)} at={at + 18} dur={6} w={4} color={RED} fill={RED} />}
    <Ink d="M-34 58q34 30 68 0" at={at + 22} dur={8} w={6} />
    <Ink d="M-120 230C-110 150 110 150 120 230" at={at + 6} dur={14} w={6} />
  </g>
}

export const ICON = {
  shield: (x, y, s = 1) => `M${x} ${y - 60 * s}L${x + 52 * s} ${y - 40 * s}V${y + 4 * s}C${x + 52 * s} ${y + 40 * s} ${x + 26 * s} ${y + 62 * s} ${x} ${y + 72 * s}C${x - 26 * s} ${y + 62 * s} ${x - 52 * s} ${y + 40 * s} ${x - 52 * s} ${y + 4 * s}V${y - 40 * s}Z`,
  heart: (x, y, s = 1) => `M${x} ${y + 30 * s}C${x - 70 * s} ${y - 20 * s} ${x - 40 * s} ${y - 70 * s} ${x} ${y - 30 * s}C${x + 40 * s} ${y - 70 * s} ${x + 70 * s} ${y - 20 * s} ${x} ${y + 30 * s}Z`,
  check: (x, y, s = 1) => `M${x - 30 * s} ${y}L${x - 8 * s} ${y + 24 * s}L${x + 34 * s} ${y - 26 * s}`,
  cross: (x, y, s = 1) => `M${x - 28 * s} ${y - 28 * s}L${x + 28 * s} ${y + 28 * s}M${x + 28 * s} ${y - 28 * s}L${x - 28 * s} ${y + 28 * s}`,
  arrow: (x1, y1, x2, y2) => `M${x1} ${y1}Q${(x1 + x2) / 2} ${Math.min(y1, y2) - 40} ${x2} ${y2}M${x2 - 22} ${y2 - 14}L${x2} ${y2}L${x2 - 26} ${y2 + 8}`,
  waves: (x, y, s = 1) => `M${x} ${y - 30 * s}q${24 * s} ${30 * s} 0 ${60 * s}M${x + 22 * s} ${y - 52 * s}q${40 * s} ${52 * s} 0 ${104 * s}`,
}
