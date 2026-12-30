// The inside of a lift between two floors, from the player's own corner of it: the gate with bricks behind it, a foot of somebody's door over
// the bricks, the brass arrow that has stopped halfway, and whatever a candle can reach. The candle gets shorter by the hour and the shadows
// get longer. Then somebody puts the lights on, and it's a small ugly box with crumbs in it.
import type { CSSProperties } from 'react';
import { Cut, type Drawing } from '../Vigil';
import './lift.css';

const ring = (x: number, y: number, r: number) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`;
/** Everything that the light doesn't reach: the whole of the lift, with a hole in it. */
const Dark = ({ x, y, r, c }: { x: number; y: number; r: number; c: string }) => <path className={c} fillRule="evenodd" d={`M-40-40H940V740H-40Z${r ? ring(x, y, r) : ''}`} />;
const Flame = ({ x, y, s = 1 }: { x: number; y: number; s?: number }) => <g transform={`translate(${x} ${y}) scale(${s})`}><g className="flame"><path className="f1" d="M0 0q-15-14-7-33 6-10 7-26 3 15 10 25 9 20-10 34Z" /><path className="f2" d="M0-2q-7-8-2-19 2-5 3-12 6 14 5 21-1 7-6 10Z" /></g></g>;
/** What can be seen of a wedding through a gap of twelve inches. */
const FEET = [[214, 'm'], [286, 'f'], [372, 'w'], [452, 'm'], [540, 'f'], [620, 'm']] as const;
const Pair = ({ x, k }: { x: number; k: string }) => <g transform={`translate(${x} 0)`} className={`pair ${k}`}>{k === 'm' ? <><path className="leg" d="M-15 118h16v40h-16ZM9 118h16v40H9Z" /><path className="shoe" d="M-24 174q0-18 16-18h9v18ZM2 174v-18h12q16 0 19 18Z" /></> : <><path className="hem" d={k === 'w' ? 'M-34 118h72l10 32h-92Z' : 'M-24 118h50l5 18h-60Z'} /><path className="shoe" d="M-18 174l2-16q9-9 13 2l7 14h-6l-8-7-2 7ZM8 174l2-16q9-9 13 2l7 14h-6l-8-7-2 7Z" /></>}</g>;

export const lift: Drawing | undefined = ({ v, d, met }) => {
  const on = d.on === true, lit = d.lit === true && !on, burning = d.burning === true, hour = Number(d.hour ?? 0), left = Number(d.candle ?? 100), x = 640, tall = 16 + left * 0.95, y = 618 - tall;
  const reach = burning ? 330 : 170 + left * 1.7, lady = v.refs[Number((d.lady as { id?: number } | undefined)?.id)], cut = d.cake === 'cut', near = v.beat?.who?.id === (d.lady as { id?: number } | undefined)?.id;
  return <div className={`lf${on ? ' on' : lit ? ' lit' : ' out'}${d.feet ? ' feet' : ''}`} style={{ '--h': hour } as CSSProperties}>
    <svg className="vg-set lf-back" viewBox="0 0 900 700" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
      <defs><clipPath id="lf-gate"><rect x="176" y="178" width="548" height="450" /></clipPath><clipPath id="lf-gap"><rect x="176" y="118" width="548" height="60" /></clipPath></defs>
      <rect className="wall" width="900" height="700" />
      <path className="side" d="M0 0 150 92V640L0 700ZM900 0 750 92V640L900 700Z" /><path className="roof" d="M0 0H900L750 92H150Z" />
      {[0, 1, 2].map((i) => <path key={i} className="panel" d={`M${22 + i * 44} ${40 + i * 26}V${676 - i * 18}M${878 - i * 44} ${40 + i * 26}V${676 - i * 18}`} />)}
      <g className={d.open ? 'hatch gone' : 'hatch'}><path d="M392 26H508L520 66H380Z" /><path className="bolt" d="M404 46h22M474 46h22" /></g>
      <g className="bricks" clipPath="url(#lf-gate)"><rect x="176" y="178" width="548" height="450" />{Array.from({ length: 16 }, (_, r) => <path key={r} d={`M176 ${178 + r * 29}h548${Array.from({ length: 9 }, (_q, k) => `M${176 + k * 68 + (r % 2) * 34} ${178 + r * 29}v29`).join('')}`} />)}</g>
      <g className="gap" clipPath="url(#lf-gap)"><rect className="moon" x="176" y="118" width="548" height="60" /><path className="door" d="M176 118h548v26H176Z" /><path className="split" d="M450 118v26" />{d.feet === true && <><rect className="cloth" x="176" y="118" width="548" height="60" />{FEET.map(([fx, k]) => <Pair key={fx} x={fx} k={k} />)}</>}<rect className="sill" x="176" y="172" width="548" height="8" /></g>
      <g className="gate" clipPath="url(#lf-gate)">{Array.from({ length: 15 }, (_, i) => <path key={i} d={`M${-60 + i * 72} 178l240 450M${180 + i * 72} 178l-240 450`} />)}{Array.from({ length: 8 }, (_, i) => <path key={i} className="bar" d={`M${182 + i * 77} 178v450`} />)}</g>
      <path className="frame" d="M176 640V110H724V640" /><rect className="floor" x="0" y="628" width="900" height="72" />
      <g className="dial"><path className="plate" d="M340 108q0-88 110-88t110 88Z" /><text x="372" y="88">19</text><text x="528" y="88">20</text><path className="ticks" d="M392 58l7 7M450 34v10M508 58l-7 7" /><path className="arrow" d="M450 104l-5-44 5-14 5 14Z" /><circle cx="450" cy="104" r="7" /></g>
      <g className="phone"><rect x="784" y="300" width="70" height="104" /><path className="ear" d="M806 322q-8 32 0 62h12v-14h-4q-4-18 0-34h4v-14Z" /><path className="wire" d="M812 384q2 40 24 32t10 34" /></g>
      <g className="notice"><rect x="772" y="212" width="96" height="58" /><text x="820" y="236">NOT MORE THAN</text><text x="820" y="256">12 PERSONS</text></g>
      {met && !d.feet && <g className="cast"><path d="M330 640V430q0-60 46-76-18-26-14-72h-34q6-22 40-26 4-56 82-58t84 58q36 4 40 26h-34q4 46-14 72 46 16 46 76V640Z" /></g>}
      {lady && !near && <g className="lady"><Cut p={lady} x={16} y={300} size={236} mood={hour >= 8 && !on ? 'calm' : 'easy'} hat={hour < 8} />{(d.coat === true || d.mink === true) && <path className={d.mink ? 'over mink' : 'over'} d="M14 640q-8-110 66-128 52 34 108 0 74 18 70 128Z" />}</g>}
      <g className="cake" transform="translate(40 548)">{cut ? <><path className="board" d="M8 108h184v10H8Z" /><path className="crumb" d="M36 104h8M70 106h6M112 103h10M150 106h5" /><g className="figure"><path d="M96 104l8-26q4-10 8 0l8 26Z" /><circle cx="108" cy="68" r="6" /></g><path className="string" d="M160 108q22-18 34-4t24-2" /></> : <><path className="box" d="M0 18h196v100H0Z" /><path className="lid" d="M-6 6h208v20H-6Z" /><path className="string" d="M98 6v112M-6 66h208M98 6q-26-26-32-4 10 12 32 4 22 8 34-4-8-24-34 4" /></>}</g>
    </svg>
    {!d.feet && met}
    <svg className="vg-set lf-front" viewBox="0 0 900 700" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
      {!d.feet && met && v.beat?.who?.id === (d.him as { id: number }).id && <g className="soles"><path d="M352 700q-6-58 26-62 34 0 32 62ZM492 700q-4-60 30-62 32 4 28 62Z" /><path className="hole" d="M372 668q10-8 16 4-4 12-14 8ZM512 662h20M510 676h24" /></g>}
      {!on && <><Dark c="d1" x={x} y={y - 30} r={lit ? reach * 1.75 : 0} /><Dark c="d2" x={x} y={y - 30} r={lit ? reach * 1.2 : 0} />{lit && <Dark c="d3" x={x} y={y - 30} r={reach * 2.4} />}</>}
      {!on && <g className="slot"><path className={d.feet ? 'warm' : ''} d="M178 171H722" /></g>}
      {(lit || on) && !burning && <g className="candle"><ellipse className="saucer" cx={x} cy="624" rx="44" ry="9" /><path className="wax" d={`M${x - 11} 622V${y}q11-6 22 0V622Z`} /><path className="drip" d={`M${x - 11} ${y + 6}q-7 12-4 ${Math.min(30, tall * 0.4)}q4 6 6-4ZM${x + 11} ${y + 3}q6 10 3 ${Math.min(22, tall * 0.3)}q-4 5-5-3Z`} /><path className="wick" d={`M${x} ${y}v-8`} />{lit && <Flame x={x} y={y - 5} />}</g>}
      {burning && <g className="page"><path className="leaf" d="M560 640l118-26 26 106-120 22Z" /><path className="char" d="M560 640l118-26 5 20q-30 2-44 16-20-2-34 8-22-4-40 2Z" /><path className="ink" d="M592 688l92-18M596 704l70-14" /><Flame x={590} y={636} s={1.5} /><Flame x={640} y={626} s={1.9} /><Flame x={676} y={618} s={1.2} /><path className="thumb" d="M690 700q-20-20-4-34 14-6 24 12l18 32Z" /></g>}
      {on && <g className="mess"><path className="crumb" d="M250 668h7M300 684h9M362 676h6M560 688h8M716 672h7M770 686h9" />{[0, 1, 2].map((i) => <g key={i} transform={`translate(${716 + i * 26} ${640 + (i % 2) * 12})`}><path className="wax" d="M-7 0v-9q7-4 14 0V0Z" /></g>)}{d.hatgone ? <g className="ruin" transform="translate(790 640)"><path d="M-54 18q54 18 108 0-8-12-22-12l-4-30q-28-14-56 0l-4 30q-14 0-22 12Z" /><path className="band" d="M-31-2q31 10 62 0" /></g> : null}</g>}
    </svg>
  </div>;
};
