// The long table, from the player's own chair at the foot of it: the old ones down the left side, the young ones down the right, the eldest and
// the one who wants his chair at the head under the lamp. Somebody who has got up has left a napkin over the back of a chair. The kitchen
// door has a round window, and the passage has the telephone. When it's over there's only the table.
import type { ReactNode } from 'react';
import { Cut, type Drawing } from '../Vigil';
import './supper.css';

type Sides = Record<'eldest' | 'young' | 'olda' | 'oldb' | 'newa' | 'newb', number>;
/** Where each of them sits: x and y of the face, and how big it is from here. */
const HEAD = { eldest: [372, 196, 96], young: [476, 202, 88] } as const, NEAR = [[96, 262, 158], [628, 262, 158]] as const, FAR = [[252, 222, 112], [530, 222, 112]] as const;

const Chair = ({ x, y, s, empty }: { x: number; y: number; s: number; empty?: boolean }) => <g transform={`translate(${x} ${y}) scale(${s / 100})`}>
  <path className="chair" d="M8 112V22Q50 4 92 22V112H80V40H20V112Z" /><path className="slat" d="M30 40V110M50 40V110M70 40V110" />
  {empty && <g className="left"><path className="nap" d="M22 18L78 14L84 66L66 58L58 82L44 60L26 70Z" /><path className="fold" d="M40 18L44 60M60 17L58 80" /></g>}
</g>;

/** What's in the middle of the table in that course: full when it has just come, and half gone after. */
const Dish = ({ at, half }: { at: number; half: boolean }) => <g className="dish">
  <ellipse className="shade" cx="450" cy="470" rx="150" ry="30" />
  {at === 0 && <><path className="bottle" d="M432 462V388Q432 374 442 366V336H458V366Q468 374 468 388V462Z" /><rect className="label" x="435" y="404" width="30" height="32" /><path className="straw" d="M432 430H468M432 444H468M432 456H468" /></>}
  {at === 1 && <><ellipse className="plate" cx="450" cy="454" rx="132" ry="34" />{Array.from({ length: half ? 5 : 11 }, (_, i) => <path key={i} className={i % 3 ? 'pepper' : 'olive'} d={`M${350 + i * 19} ${452 + ((i * 7) % 12)}q10 -16 22 -3q-10 10 -22 3Z`} />)}</>}
  {at === 2 && <><path className="tureen" d="M334 420Q340 484 450 486Q560 484 566 420Z" /><ellipse className="rim" cx="450" cy="420" rx="116" ry="24" /><ellipse className="soup" cx="450" cy={half ? 426 : 421} rx={half ? 84 : 102} ry={half ? 13 : 18} /><path className="ladle" d="M500 420Q540 390 552 330" /></>}
  {at === 3 && <><path className="bowl" d="M326 432Q350 482 450 484Q550 482 574 432Z" /><path className="pasta" d={half ? 'M356 434Q400 414 450 424Q500 414 544 434Q450 452 356 434Z' : 'M340 434Q372 380 450 372Q528 380 560 434Q450 456 340 434Z'} /><path className="twist" d="M372 424Q420 390 470 418M410 432Q460 396 520 424M392 404Q450 376 506 402" /></>}
  {(at === 4 || at === 5) && <><ellipse className="plate" cx="450" cy="456" rx="178" ry="36" /><path className="fish" d="M296 452Q360 398 500 416Q558 424 580 444L624 416Q616 452 626 484L580 458Q540 488 430 484Q338 482 296 452Z" /><circle className="eye" cx="334" cy="446" r="6" /><path className="gill" d="M370 424Q386 450 368 474" /><path className="scale" d="M396 432q10 10 0 20M420 426q12 14 0 28M446 424q12 16 0 32M474 424q12 16 0 32M502 428q10 14 0 26M528 434q8 10 0 20" /><path className="lemon" d="M286 446q14 -12 24 0q-10 14 -24 0Z" /></>}
  {at >= 6 && Array.from({ length: 7 }, (_, i) => <g key={i} transform={`translate(${322 + (i % 4) * 74 + (i > 3 ? 36 : 0)} ${i > 3 ? 462 : 430})`}><ellipse className="plate" cx="16" cy="24" rx="28" ry="8" /><path className="cup" d="M0 0H32Q32 22 16 23Q0 22 0 0Z" /><path className="ear" d="M32 5q12 1 0 12" /></g>)}
</g>;

/** The room, up to the edge of the table. */
const Room = ({ children, glow }: { children?: ReactNode; glow: boolean }) => <>
  <rect className="wall" width="900" height="700" />{Array.from({ length: 19 }, (_, i) => <path key={i} className="board" d={`M${i * 50} 0V420`} />)}<path className="dado" d="M0 402H900V420H0Z" />
  <rect className="floor" y="420" width="900" height="280" />
  <g className="picture"><rect x="330" y="74" width="92" height="66" /><path d="M334 118Q356 96 376 112T418 106V136H334Z" /></g>
  <path className={`cone${glow ? '' : ' out'}`} d="M430 96L120 700H780L470 96Z" />
  <path className="cord" d="M450 0V62" />{children}
</>;

export const supper: Drawing | undefined = ({ v, d, met, spot }) => {
  const sides = d.sides as Sides, at = Number(d.at), here = String(d.spot), over = !!v.end, gone = (id: number) => v.people.find((q) => q.id === id)?.gone === true, dark = d.dark === true;
  // who is nearest isn't the same on every night, so that nobody can be known by the chair
  const turn = (sides.olda + sides.newb) % 2, left = turn ? ['oldb', 'olda'] as const : ['olda', 'oldb'] as const, right = turn ? ['newb', 'newa'] as const : ['newa', 'newb'] as const;
  const seat = (k: keyof Sides, [x, y, s]: readonly [number, number, number]) => { const id = sides[k], p = v.refs[id], q = v.people.find((o) => o.id === id), away = gone(id) || over; return <g key={k}><Chair x={x - s * 0.06} y={y + s * 0.2} s={s * 1.12} empty={away} />{!away && p && <g {...spot(`seat${k}`)}><Cut p={p} x={x} y={y} size={s} mood={q?.mood} /></g>}</g>; };
  const table = here === 'table' || over || v.beat?.key === 'raw';
  return <div className={`sp-set${dark ? ' dark' : ''}${over ? ' over' : ''}`}>
    <svg className="vg-set sp-back" viewBox="0 0 900 700" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
      {table && <Room glow={!dark}>
        <g className="door" {...spot('door')}><rect className="jamb" x="22" y="168" width="124" height="252" /><rect className="leaf" x="32" y="178" width="104" height="242" /><circle className="ring" cx="84" cy="248" r="34" /><circle className="port" cx="84" cy="248" r="27" /><path className="who" d="M70 274V256Q70 236 84 236T98 256V274Z" /><rect className="push" x="112" y="308" width="14" height="42" /></g>
        <g className="passage"><path className="jamb" d="M754 420V168H878V420H866V180H766V420Z" /><rect className="black" x="766" y="180" width="100" height="240" /><rect className="phone" x="800" y="236" width="34" height="54" /><circle className="bell" cx="810" cy="248" r="5" /><circle className="bell" cx="824" cy="248" r="5" /><path className="horn" d="M817 262l-14 12h28Z" /><path className="wire" d="M834 270q20 26 4 58" /></g>
        {seat('eldest', HEAD.eldest)}{seat('young', HEAD.young)}{seat(left[1], FAR[0])}{seat(right[1], FAR[1])}
      </Room>}
      {!table && here === 'kitchen' && <g className="kit"><rect className="tiles" width="900" height="700" />{Array.from({ length: 9 }, (_, i) => <path key={i} className="grout" d={`M0 ${i * 52}H900`} />)}{Array.from({ length: 16 }, (_, i) => <path key={i} className="grout" d={`M${i * 60} 0V430`} />)}
        <rect className="range" x="60" y="250" width="330" height="330" /><rect className="oven" x="96" y="340" width="150" height="120" /><rect className="warm" x="268" y="340" width="90" height="54" /><path className="fire" d="M110 452q18 -40 36 0q16 -52 38 0q18 -34 36 0Z" /><path className="pipe" d="M120 250V0H164V250Z" /><path className="pot" d="M190 250V196H290V250Z" /><path className="steam" d="M214 184q-14 -28 4 -52M242 180q-14 -30 4 -60M268 184q-12 -26 4 -48" />
        <rect className="bench" x="430" y="400" width="430" height="26" /><rect className="benchleg" x="452" y="426" width="24" height="200" /><rect className="benchleg" x="812" y="426" width="24" height="200" />
        <g {...spot('tray')}><path className="tray" d="M640 400L660 376H838L856 400Z" />{[0, 1, 2].map((i) => <g key={i} transform={`translate(${676 + i * 52} 356)`}><path className="cup" d="M0 0H32Q32 22 16 23Q0 22 0 0Z" /><path className="ear" d="M32 5q12 1 0 12" /></g>)}</g></g>}
      {!table && v.beat?.key === 'street' && <g className="kerb"><rect className="black" width="900" height="700" /><rect className="floor" y="470" width="900" height="230" />
        <g {...spot('window')}><rect className="jamb" x="120" y="130" width="330" height="320" /><rect className="glowpane" x="140" y="150" width="290" height="280" /><path className="blind" d="M140 150H430V392H140Z" /><path className="hem" d="M140 392H430" /></g>
        <g {...spot('car')}><path className="motor" d="M500 500V420h56l34-62h160l40 62h70v80Z" /><path className="pane" d="M598 372h60v48h-84ZM672 372h68l30 48h-98Z" /><circle className="wheel" cx="580" cy="502" r="38" /><circle className="wheel" cx="790" cy="502" r="38" /></g></g>}
      {!table && v.beat?.key !== 'street' && here === 'passage' && <g className="pas"><rect className="wall" width="900" height="700" />{Array.from({ length: 19 }, (_, i) => <path key={i} className="board" d={`M${i * 50} 0V700`} />)}<rect className="floor" y="560" width="900" height="140" />
        <rect className="rail" x="60" y="216" width="500" height="14" /><g {...spot('coat')}>{[0, 1, 2, 3, 4, 5, 6].map((i) => <g key={i} transform={`translate(${86 + i * 68} 0)`}><path className={i === 2 ? 'coat long' : 'coat'} d={`M-24 262Q0 236 24 262L34 ${i === 2 ? 520 : 440}H-34Z`} /><path className="hat" d="M-30 214Q0 222 30 214Q18 206 16 190Q0 182 -16 190Q-18 206 -30 214Z" /></g>)}</g>
        <g {...spot('phone')}><rect className="phone" x="618" y="230" width="86" height="130" /><circle className="bell" cx="644" cy="256" r="12" /><circle className="bell" cx="678" cy="256" r="12" /><path className="horn" d="M661 288l-28 24h56Z" /><path className="wire" d="M704 300q50 60 8 140" /></g>
        <g {...spot('street')}><rect className="jamb" x="752" y="170" width="132" height="390" /><rect className="leaf" x="764" y="182" width="108" height="378" /><rect className="pane" x="780" y="200" width="76" height="120" /></g></g>}
      {!table && here !== 'kitchen' && here !== 'passage' && <rect className="black" width="900" height="700" />}
    </svg>
    {met}
    {table && <svg className="vg-set sp-front" viewBox="0 0 900 700" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
      <g {...spot('lamp')}><path className="shade-l" d="M376 100Q386 62 450 60Q514 62 524 100Z" /><ellipse className="bulb" cx="450" cy="101" rx="58" ry="9" /></g>
      <path className="cloth" d="M330 352H570L846 700H54Z" /><path className="hem" d="M330 352L54 700M570 352L846 700" />{Array.from({ length: 13 }, (_, i) => <path key={i} className="crease" d={`M${344 + i * 18} 356L${96 + i * 59} 700`} />)}
      {!met && seat(left[0], NEAR[0])}{!met && seat(right[0], NEAR[1])}
      {[[300, 408], [250, 472], [186, 556], [600, 408], [650, 472], [714, 556], [450, 610]].map(([x, y], i) => { const s = 0.5 + (y - 400) / 260; return <g key={i} transform={`translate(${x} ${y}) scale(${s})`}><ellipse className="plate" rx="50" ry="17" /><ellipse className="well" rx="34" ry="10" /><path className="glass" d="M58 -44H82Q82 -18 70 -14V6M60 8H80" /><path className="wine" d="M60 -34H80Q79 -18 70 -16Q61 -18 60 -34Z" /></g>; })}
      {!over || ['coffees', 'fish', 'bread'].includes(v.end!.key) ? <g {...spot('dish')}><Dish at={v.end?.key === 'coffees' ? 6 : at} half={d.half === true} /></g> : null}
      {d.loaf === true && !over && <g className="loaf" transform="translate(604 502)"><ellipse className="crust" rx="54" ry="27" /><path className="cuts" d="M-26 -8L-6 -22M-4 -4L18 -21M20 2L38 -13" /></g>}
    </svg>}
  </div>;
};
