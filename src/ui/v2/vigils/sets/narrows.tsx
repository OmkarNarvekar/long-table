// The Narrows, from the stern of an open boat: whoever has the bow, with an arm out; the cases that he took, in the way; and past them the water,
// the light that goes round, the schooner, the mud. The more she's carrying, the lower she sits in the picture and the less he can see over her.
import type { CSSProperties } from 'react';
import { Cut, type Drawing } from '../Vigil';
import './narrows.css';

const ROOFS = [0, 44, 74, 130, 162, 214, 250, 300, 338, 388, 430, 474, 520, 560, 612, 650, 706, 744, 800, 846];
/** The city, a long way off, with a line of light coming up behind it. */
const City = ({ dawn }: { dawn: number }) => <g className="city"><rect className="dawn" x="0" y="188" width="900" height="142" style={{ opacity: dawn }} />{ROOFS.map((x, i) => { const h = 22 + ((i * 37) % 58); return <g key={x}><rect className="roof" x={x} y={330 - h} width={i % 3 ? 46 : 34} height={h} />{i % 3 === 0 && <rect className="win" x={x + 12} y={338 - h} width="5" height="7" />}</g>; })}<path className="roof" d="M452 330V236l9-20 9 20v94Z" /><circle className="clock" cx="461" cy="250" r="6" /></g>;
const Waves = ({ y, n }: { y: number; n: number }) => <path className={`wave w${n % 3}`} d={`M-60 ${y}${Array.from({ length: 13 }, (_, i) => `q${20 + ((i * 7 + n * 5) % 9)} ${-7 - n} 44 0t44 0`).join('')}`} />;
/** Oilskins under a face that has been cut out, so that nobody in the boat is only a head. */
const Oils = ({ x, y, s }: { x: number; y: number; s: number }) => <path className="oils" d={`M${x + s * 0.22} ${y + s * 1.08}Q${x + s * 0.5} ${y + s * 0.99} ${x + s * 0.78} ${y + s * 1.08}L${x + s * 0.98} ${y + s * 2}H${x + s * 0.02}ZM${x + s * 0.5} ${y + s * 1.1}V${y + s * 2}`} />;
/** What he's carrying: every little box is ten or so. */
const Cases = ({ n }: { n: number }) => <g className="cases">{Array.from({ length: n / 10 }, (_, i) => { const row = Math.floor(i / 5), k = i % 5, x = 318 + k * 54 - (row % 2) * 8, y = 556 - row * 34; return <g key={i}><rect x={x} y={y} width="52" height="33" /><path d={`M${x + 8} ${y + 11}h36M${x + 14} ${y + 21}h24`} /></g>; })}</g>;

export const narrows: Drawing | undefined = ({ v, d, met, spot }) => {
  const n = Number(d.load ?? 0), hour = Number(d.hour ?? 0), sea = Number(d.boat ?? 0), lamp = Number(d.lamp ?? 0), place = String(d.place ?? 'harbour'), sink = n * 0.16 + sea * 0.18, home = hour >= 6, who = v.beat?.who?.id;
  const at = (k: string) => v.refs[Number(d[k])], here = (k: string) => (d[k] !== undefined && Number(d[k]) !== who ? at(k) : undefined), bow = d.bow === 'pilot' ? 'pilot' : 'hand';
  return <div className={`nw-set at-${place}${d.lit ? ' lit' : ''}${home ? ' home' : ''}`}>
    <svg className="vg-set nw-back" viewBox="0 0 900 700" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
      <rect className="sky" width="900" height="340" />
      {home ? <City dawn={Math.max(0, Math.min(1, (hour - 7) / 5))} /> : <g className="stars">{Array.from({ length: 16 }, (_, i) => <circle key={i} cx={40 + ((i * 163) % 830)} cy={60 + ((i * 71) % 190)} r="1.6" />)}</g>}
      {!home && ['harbour', 'channel', 'flats'].includes(place) && <g className="shore"><path d="M0 330V262l70-14 60 22 90 18 60 26 40 16ZM900 330v-86l-84 10-62 26-90 20-54 30Z" />{[36, 118, 826, 872].map((x) => <rect key={x} className="win" x={x} y="290" width="6" height="8" />)}</g>}
      <g className="beam" style={{ '--near': 0.5 + lamp / 90 } as CSSProperties}><path d="M668 318 20 236V400Z" /></g>
      <g className="cutter"><path d="M622 330h104l-12 20h-82ZM652 330v-20h30v20" /><circle cx="668" cy="318" r="7" /></g>
      {d.lit === true && <g className="glare"><circle cx="450" cy="250" r="230" /><circle cx="450" cy="250" r="150" />{Array.from({ length: 14 }, (_, i) => <path key={i} d={`M${450 + Math.cos(i * 0.449) * 240} ${250 + Math.sin(i * 0.449) * 240}L${450 + Math.cos(i * 0.449) * 560} ${250 + Math.sin(i * 0.449) * 560}`} />)}</g>}
      {place === 'liner' && <g className="liner"><path d="M250 352V84L900 40V352Z" />{Array.from({ length: 9 }, (_, r) => Array.from({ length: 17 }, (_, k) => <rect key={`${r}-${k}`} className="win" x={276 + k * 37} y={104 + r * 26 - k * 2} width="13" height="11" />))}<path className="rail" d="M250 84 900 40" /><path className="deck" d="M640 58v-14a7 7 0 0 1 14 0v13" /></g>}
      <rect className="sea" y="330" width="900" height="370" />
      <g className="waves">{[352, 376, 404, 438, 478, 522].map((y, i) => <Waves key={y} y={y} n={i} />)}</g>
      {d.other === true && <g className="schooner"><path className="hull" d="M96 392h420l-34 62H142Z" /><path className="mast" d="M212 392V96M398 392V122M212 150l98 220M398 176l84 200" /><circle className="glow" cx="212" cy="132" r="26" /><circle className="spark" cx="212" cy="132" r="7" /><path className="ropes" d="M300 392v84M330 392v84" /><g className="cab"><path d="M596 444h190l-24 38H626Z" /><rect x="640" y="410" width="92" height="34" /><path className="hat" d="M664 410v-28h30v28M654 384h50M668 384v-16h22v16" /></g></g>}
      {place === 'flats' && <g className="flats">{d.low === true && <path className="mud" d="M0 404q170-26 330-4 60 12-40 26-150 20-290 12ZM900 388q-180-10-262 10-40 14 60 24 110 10 202 4Z" />}<g className="post"><rect x="708" y="296" width="17" height="152" />{[0, 1, 2, 3].map((k) => <rect key={k} className="ring" x="704" y={318 + k * 27} width="25" height="6" />)}</g>{[128, 172, 238, 270].map((x, i) => <path key={x} className="gull" d={`M${x} ${398 + i % 2 * 6}q8-12 20-5l9-3-7 8q-10 8-22 0${d.low === true ? 'm7 4v11m7-11v11' : ''}`} />)}</g>}
      {place === 'wreck' && <g className="ribs">{[0, 1, 2, 3, 4].map((k) => <g key={k}><path d={`M${40 + k * 62} 470Q${20 + k * 74} ${230 + k * 26} ${130 + k * 60} ${190 + k * 34}l10 10Q${54 + k * 74} ${262 + k * 26} ${64 + k * 62} 470Z`} /><path d={`M${860 - k * 62} 470Q${880 - k * 74} ${230 + k * 26} ${770 - k * 60} ${190 + k * 34}l-10 10Q${846 - k * 74} ${262 + k * 26} ${836 - k * 62} 470Z`} /></g>)}</g>}
      {['harbour', 'channel', 'bar'].includes(place) && <g className="buoy"><path d="M168 412h48l-8 18h-32ZM178 412l8-50h12l8 50" /><circle className="spark" cx="192" cy="354" r="6" /></g>}
    </svg>
    {met}
    <svg className="vg-set nw-boat" viewBox="0 0 900 700" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><g className="rock"><g style={{ transform: `translateY(${sink}px)` }}>
      <path className="inside" d="M450 414 700 520 806 720H94L200 520Z" /><path className="ribs2" d="M236 520h428M190 590h520M150 660h600" />
      {sea > 6 && <path className="bilge" d={`M${250 - sea} ${640 - sea}q200-14 ${400 + sea * 2} 0L800 720H100Z`} />}
      {d.bow !== 'none' && who === undefined && <g className="back"><path d="M424 430l4-74q2-22 22-24 20 2 22 24l4 74ZM437 326a13 15 0 1 1 26 0 13 15 0 0 1-26 0Z" /><path className="cap" d="M434 320q16-18 32 0l6 3h-42Z" /><path className={`arm ${v.beat?.n && v.beat.n % 2 ? 'l' : 'r'}`} d="M450 352 366 340l-4 9 84 18Z" /></g>}
      {here('sender') && <g className="sender"><Oils x={214} y={438} s={116} /><Cut p={here('sender')} x={214} y={438} size={116} hat /><path className="brolly" d="M192 442q80-72 164 0-20-10-41 0-20-10-41 0-20-10-41 0-20-10-41 0Z" /><path className="stick" d="M274 398v96q0 12 10 10" /></g>}
      {bow === 'pilot' && here('hand') && <g><Oils x={566} y={446} s={112} /><Cut p={here('hand')} x={566} y={446} size={112} hat /></g>}
      {here('rival') && <g><Cut p={here('rival')} x={470} y={470} size={118} /><path className="coat" d="M470 626q8-40 58-42 52 2 62 42l8 40H460Z" /></g>}
      <Cases n={n} />
      <path className="side" d="M450 404 196 512 84 720H60L176 502ZM450 404l254 108 112 208h24L724 502Z" /><path className="stem" d="M440 398h20l5 28h-30Z" />
      <g className="tiller"><path d="M438 700 446 622h12l10 78Z" /><path className="hand" d="M428 640q22-14 46 0 8 12-2 22l-6 38h-34l-4-36q-8-10 0-24Z" /></g>
    </g></g>
      <g className="chart"><path className="paper" d="M612 604 822 592l10 112H606Z" /><path className="coast" d="M620 620q40 24 38 80M820 610q-44 30-34 90" />
        <g {...spot('channel')}><path className="hit" d="M700 602h34v98h-34Z" /><path className="way" d="M718 606v90" /></g><g {...spot('flats')}><path className="hit" d="M662 604h34v96h-34Z" /><path className="way dots" d="M680 612q-8 40 4 82" /></g><g {...spot('wreck')}><path className="hit" d="M740 600h36v98h-36Z" /><path className="way" d="M752 640l14 14M766 640l-14 14" /></g></g>
    </svg>
  </div>;
};
