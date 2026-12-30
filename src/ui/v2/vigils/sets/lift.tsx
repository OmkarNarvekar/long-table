// The inside of a lift between two floors, from the player's own corner of it: the gate with bricks behind it, a foot of somebody's door over
// the bricks, the brass arrow that has stopped halfway, and whatever a candle can reach. The candle gets shorter by the hour and the shadows
// get longer. Then somebody puts the lights on, and it's a small ugly box with crumbs in it.
import type { CSSProperties } from 'react';
import type { PersonRef } from '../../../../sim/viewtypes';
import { Cut, type Drawing } from '../Vigil';
import './lift.css';

const ring = (x: number, y: number, r: number) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`;
/** Everything that the light doesn't reach: the whole of the lift, with a hole in it. */
const Dark = ({ x, y, r, c }: { x: number; y: number; r: number; c: string }) => <path className={c} fillRule="evenodd" d={`M-40-40H940V740H-40Z${r ? ring(x, y, r) : ''}`} />;
const Flame = ({ x, y, s = 1 }: { x: number; y: number; s?: number }) => <g transform={`translate(${x} ${y}) scale(${s})`}><g className="flame"><path className="f1" d="M0 0q-15-14-7-33 6-10 7-26 3 15 10 25 9 20-10 34Z" /><path className="f2" d="M0-2q-7-8-2-19 2-5 3-12 6 14 5 21-1 7-6 10Z" /></g></g>;
/** What can be seen of a wedding through a gap of twelve inches. */
const FEET = [[214, 'm'], [286, 'f'], [372, 'w'], [452, 'm'], [540, 'f'], [620, 'm']] as const;
const Pair = ({ x, k }: { x: number; k: string }) => <g transform={`translate(${x} 0)`} className={`pair ${k}`}>{k === 'm' ? <><path className="leg" d="M-15 118h16v40h-16ZM9 118h16v40H9Z" /><path className="shoe" d="M-24 174q0-18 16-18h9v18ZM2 174v-18h12q16 0 19 18Z" /></> : <><path className="hem" d={k === 'w' ? 'M-34 118h72l10 32h-92Z' : 'M-24 118h50l5 18h-60Z'} /><path className="shoe" d="M-18 174l2-16q9-9 13 2l7 14h-6l-8-7-2 7ZM8 174l2-16q9-9 13 2l7 14h-6l-8-7-2 7Z" /></>}</g>;

/** The twentieth floor, in the first of the morning, seen through the gate: a tall window with the sun coming up over the roofs, the stairs
 *  that he goes down by, and a man who only wants to get on with his mopping. */
const Landing = () => (
  <g className="landing">
    <rect className="lwall" x="182" y="178" width="536" height="450" /><rect className="dado" x="182" y="470" width="536" height="158" />
    <g><rect className="dawn" x="300" y="206" width="170" height="236" /><circle className="sun" cx="385" cy="392" r="36" /><path className="roofs" d="M300 442v-52h30v-26h14v26h34v18h26v-40h12v-18h8v18h16v52h30v-34z" /><path className="sash" d="M300 206h170v236H300ZM385 206v236M300 300h170" /></g>
    <path className="beam" d="M306 442L250 628H470L464 442Z" />
    <path className="stair" d="M718 420L566 570V628M718 500L620 596M606 530v62M646 490v70M686 452v70" />
    <g className="man"><path className="apron" d="M520 628l8-92q2-40 30-40t30 40l8 92Z" /><circle cx="558" cy="476" r="22" /><path className="cap" d="M534 468q2-24 24-24t24 24l14 4h-62Z" /><path className="mop" d="M590 520L520 612" /><path className="head" d="M522 608q-30 4-34 20h52q0-14-18-20Z" /></g>
    <path className="bucket" d="M614 582h52l-8 46h-36ZM616 582q24-34 48 0" />
  </g>
);
/** Over the edge of the hatch: your arm, his wrist, his face, the candle that he hasn't let go of, and nineteen floors. */
const Shaft = ({ him }: { him?: PersonRef }) => (
  <svg className="vg-set lf-shaft" viewBox="0 0 900 700" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <rect className="pit" width="900" height="700" />
    <path className="wl" d="M0 0L370 620V700H0ZM900 0L530 620V700H900Z" />
    <path className="course" d={Array.from({ length: 13 }, (_, i) => { const y = 24 + i * 52 - i * i, l = Math.min(370, y * 0.597); return `M0 ${y * 1.12}L${l} ${y}M900 ${y * 1.12}L${900 - l} ${y}`; }).join('')} />
    {[0, 1, 2].map((i) => <g key={i} transform={`translate(${96 + i * 92} ${300 + i * 128}) scale(${1 - i * 0.26})`}><path className="door" d="M0 0l64 100v96L0 112Z" /><path className="slit" d="M2 4l60 94" /></g>)}
    <path className="cable" d="M690 0L520 700M722 0L540 700" />
    <circle className="glow g2" cx="246" cy="276" r="250" /><circle className="glow" cx="246" cy="276" r="150" />
    <g transform="translate(0 -38)"><g className="hang">
      <path className="trouser" d="M392 470h124l-6 66-16 84h-34l-4-78-22 70-36-8 8-72Z" /><path className="sock" d="M458 620h36l8 30q2 18-18 16l-22-4ZM398 604l36 8-14 36q-12 18-28 6t-2-22Z" /><circle className="hole" cx="404" cy="645" r="5" />
      <path className="sleeve" d="M486 408q40-6 56-60l20-160-34-6-32 142-30 34Z" />
      <path className="sleeve" d="M398 410q-50 10-96-14l-42-46 24-24 44 36 80 8Z" />
      <Cut p={him} x={322} y={222} size={262} mood="uneasy" />
    </g></g>
    <g transform="translate(0 -38)"><path className="skin" d="M258 350q-22-4-22-24l12-14 30 8 6 20q-8 14-26 10Z" />
    <path className="wax" d="M238 318v-52q12-6 24 0v54Z" /><Flame x={250} y={262} s={1.5} />
    <g className="grip">
      <path className="skin" d="M528 190l4-44q6-22 26-18l18 8-10 52Z" />
      <path className="arm" d="M700-10L566 112l-30 26 34 40 34-28L790 40V-10Z" /><path className="cuff" d="M566 112l38 38-18 16-40-44Z" />
      <path className="skin" d="M548 122q-22 8-30 28-6 18 6 20t18-16q-2 22 8 26t14-18q2 18 12 16t8-24l-4-22Z" />
    </g>
    </g>
    <path className="lip" d="M0 0H900V34L640 52 260 52 0 34Z" />
  </svg>
);

export const lift: Drawing | undefined = ({ v, d, met }) => {
  const on = d.on === true, lit = d.lit === true && !on, burning = d.burning === true, hour = Number(d.hour ?? 0), left = Number(d.candle ?? 100), x = 640, tall = 16 + left * 0.95, y = 618 - tall;
  const reach = burning ? 330 : 170 + left * 1.7, lady = v.refs[Number((d.lady as { id?: number } | undefined)?.id)], cut = d.cake === 'cut', near = v.beat?.who?.id === (d.lady as { id?: number } | undefined)?.id;
  const out = on && !!v.end, dim = !lit && !on && !burning;
  if (v.beat?.key === 'wrist') return <div className="lf-set lit"><Shaft him={v.refs[Number((d.him as { id?: number } | undefined)?.id)]} /></div>;
  return <div className={`lf-set${on ? ' on' : lit ? ' lit' : ' out'}${d.feet ? ' feet' : ''}`} style={{ '--h': hour } as CSSProperties}>
    <svg className="vg-set lf-back" viewBox="0 0 900 700" preserveAspectRatio={d.feet ? 'xMidYMin slice' : 'xMidYMax slice'} aria-hidden="true">
      <defs><clipPath id="lf-gate"><rect x="176" y="178" width="548" height="450" /></clipPath><clipPath id="lf-gap"><rect x="176" y="118" width="548" height="60" /></clipPath></defs>
      <rect className="wall" width="900" height="700" />
      <path className="side" d="M0 0 150 92V640L0 700ZM900 0 750 92V640L900 700Z" /><path className="roof" d="M0 0H900L750 92H150Z" />
      {[0, 1, 2].map((i) => <path key={i} className="panel" d={`M${22 + i * 44} ${40 + i * 26}V${676 - i * 18}M${878 - i * 44} ${40 + i * 26}V${676 - i * 18}`} />)}
      <g className={d.open ? 'hatch gone' : 'hatch'}><path d="M392 26H508L520 66H380Z" /><path className="bolt" d="M404 46h22M474 46h22" /></g>
      <g className="bricks" clipPath="url(#lf-gate)"><rect x="176" y="178" width="548" height="450" />{Array.from({ length: 16 }, (_, r) => <path key={r} d={`M176 ${178 + r * 29}h548${Array.from({ length: 9 }, (_q, k) => `M${176 + k * 68 + (r % 2) * 34} ${178 + r * 29}v29`).join('')}`} />)}</g>
      <g className="gap" clipPath="url(#lf-gap)"><rect className="moon" x="176" y="118" width="548" height="60" /><path className="door" d="M176 118h548v26H176Z" /><path className="split" d="M450 118v26" />{d.feet === true && <><rect className="cloth" x="176" y="118" width="548" height="60" />{FEET.map(([fx, k]) => <Pair key={fx} x={fx} k={k} />)}</>}<rect className="sill" x="176" y="172" width="548" height="8" /></g>
      {out ? <><Landing /><path className="folded" d="M184 178v450M196 178v450M208 178v450M184 250l24 60-24 60 24 60-24 60 24 60-24 60" /></> : <g className="gate" clipPath="url(#lf-gate)">{Array.from({ length: 15 }, (_, i) => <path key={i} d={`M${-60 + i * 72} 178l240 450M${180 + i * 72} 178l-240 450`} />)}{Array.from({ length: 8 }, (_, i) => <path key={i} className="bar" d={`M${182 + i * 77} 178v450`} />)}</g>}
      <path className="frame" d="M176 640V110H724V640" /><rect className="floor" x="0" y="628" width="900" height="72" />
      <g className="dial"><path className="plate" d="M340 108q0-88 110-88t110 88Z" /><text x="372" y="88">19</text><text x="528" y="88">20</text><path className="ticks" d="M392 58l7 7M450 34v10M508 58l-7 7" /><path className="arrow" d="M450 104l-5-44 5-14 5 14Z" /><circle cx="450" cy="104" r="7" /></g>
      <g className="phone"><rect x="784" y="300" width="70" height="104" /><path className="ear" d="M806 322q-8 32 0 62h12v-14h-4q-4-18 0-34h4v-14Z" /><path className="wire" d="M812 384q2 40 24 32t10 34" /></g>
      <g className="notice"><rect x="772" y="212" width="96" height="58" /><text x="820" y="236">NOT MORE THAN</text><text x="820" y="256">12 PERSONS</text></g>
      {met && !d.feet && <g className="cast"><path d="M330 640V430q0-60 46-76-18-26-14-72h-34q6-22 40-26 4-56 82-58t84 58q36 4 40 26h-34q4 46-14 72 46 16 46 76V640Z" /></g>}
      {lady && !near && <g className="lady"><Cut p={lady} x={10} y={338} size={250} mood={hour >= 8 && !on ? 'calm' : 'easy'} hat={hour < 8} />{(d.coat === true || d.mink === true) && <path className={d.mink ? 'over mink' : 'over'} d="M4 700q-8-134 74-154 54 36 116 0 78 18 74 154Z" />}</g>}
      <g className="cake" transform="translate(40 578)">{cut ? <><path className="board" d="M8 108h184v10H8Z" /><path className="crumb" d="M36 104h8M70 106h6M112 103h10M150 106h5" /><g className="figure"><path d="M96 104l8-26q4-10 8 0l8 26Z" /><circle cx="108" cy="68" r="6" /></g><path className="string" d="M160 108q22-18 34-4t24-2" /></> : <><path className="box" d="M0 18h196v100H0Z" /><path className="lid" d="M-6 6h208v20H-6Z" /><path className="string" d="M98 6v112M-6 66h208M98 6q-26-26-32-4 10 12 32 4 22 8 34-4-8-24-34 4" /></>}</g>
    </svg>
    {!d.feet && met}
    <svg className="vg-set lf-front" viewBox="0 0 900 700" preserveAspectRatio={d.feet ? 'xMidYMin slice' : 'xMidYMax slice'} aria-hidden="true">
      {!on && <><Dark c="d1" x={x} y={y - 30} r={lit ? reach * 1.75 : 0} /><Dark c="d2" x={x} y={y - 30} r={lit ? reach * 1.2 : 0} />{lit && <Dark c="d3" x={x} y={y - 30} r={reach * 2.4} />}</>}
      {!on && <g className="slot"><path className={d.feet ? 'warm' : ''} d="M178 171H722" /></g>}
      {(lit || on) && !burning && <g className="candle"><ellipse className="saucer" cx={x} cy="624" rx="44" ry="9" /><path className="wax" d={`M${x - 11} 622V${y}q11-6 22 0V622Z`} /><path className="drip" d={`M${x - 11} ${y + 6}q-7 12-4 ${Math.min(30, tall * 0.4)}q4 6 6-4ZM${x + 11} ${y + 3}q6 10 3 ${Math.min(22, tall * 0.3)}q-4 5-5-3Z`} /><path className="wick" d={`M${x} ${y}v-8`} />{lit && <Flame x={x} y={y - 5} />}</g>}
      {dim && <g className="eyes">{[[134, 432, 'a'], ...(near ? [] : [[566, 372, 'b']])].map(([ex, ey, k]) => <g key={k} className={`pairof ${k}`} transform={`translate(${ex} ${ey}) scale(1.45)`}>{[-21, 21].map((o) => <g key={o}><path d={`M${o - 13} 0q13-12 26 0q-13 10-26 0Z`} /><circle cx={o + (k === 'a' ? 4 : -5)} cy="-1" r="4.5" /></g>)}</g>)}</g>}
      {burning && <g className="page" transform="translate(0 -64)"><path className="leaf" d="M560 640l118-26 26 106-120 22Z" /><path className="char" d="M560 640l118-26 5 20q-30 2-44 16-20-2-34 8-22-4-40 2Z" /><path className="ink" d="M592 688l92-18M596 704l70-14" /><Flame x={590} y={636} s={1.5} /><Flame x={640} y={626} s={1.9} /><Flame x={676} y={618} s={1.2} /><path className="thumb" d="M690 700q-20-20-4-34 14-6 24 12l18 32Z" /></g>}
      {on && <g className="mess"><path className="crumb" d="M250 668h7M300 684h9M362 676h6M560 688h8M716 672h7M770 686h9" />{[0, 1, 2].map((i) => <g key={i} transform={`translate(${716 + i * 26} ${640 + (i % 2) * 12})`}><path className="wax" d="M-7 0v-9q7-4 14 0V0Z" /></g>)}{d.hatgone ? <g className="ruin" transform="translate(790 640)"><path d="M-54 18q54 18 108 0-8-12-22-12l-4-30q-28-14-56 0l-4 30q-14 0-22 12Z" /><path className="band" d="M-31-2q31 10 62 0" /></g> : null}</g>}
    </svg>
  </div>;
};
