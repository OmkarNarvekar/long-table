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
  <rect className="wall" y="-60" width="900" height="760" />{Array.from({ length: 19 }, (_, i) => <path key={i} className="board" d={`M${i * 50} -60V420`} />)}<path className="dado" d="M0 402H900V420H0Z" />
  <rect className="floor" y="420" width="900" height="280" />
  <g className="picture"><rect x="330" y="74" width="92" height="66" /><path d="M334 118Q356 96 376 112T418 106V136H334Z" /></g>
  <path className={`cone${glow ? '' : ' out'}`} d="M430 96L120 700H780L470 96Z" />
  <path className="cord" d="M450 -60V62" />{children}
</>;

/** The street, from the pavement across: the restaurant with its blind nearly down (a hand's breadth of it shows the table's legs and
 *  everybody's shoes), one lamp, and the car with its engine going. */
const Kerb = ({ name, spot }: { name: string; spot: (n: string) => object | undefined }) => <g className="kerb">
  <rect className="night" y="-60" width="900" height="760" />
  <path className="far" d="M0 250V60h70v40h56V20h96v110h40V250ZM560 250V90h60V40h44v50h70v-70h90v120h76v120Z" />
  {[[24, 96], [150, 56], [186, 130], [596, 130], [760, 60], [846, 180]].map(([x, y], i) => <rect key={i} className="lit" x={x} y={y} width="14" height="20" />)}
  <rect className="front" x="40" y="130" width="470" height="350" /><rect className="fascia" x="56" y="148" width="438" height="56" /><text className="name" x="275" y="186" textLength={name.length > 20 ? 410 : undefined} lengthAdjust="spacingAndGlyphs">{name.toUpperCase()}</text>
  <g {...spot('window')}><rect className="glowpane" x="70" y="226" width="290" height="216" /><path className="blind" d="M70 226H360V376H70Z" /><path className="slats" d="M70 254H360M70 284H360M70 314H360M70 344H360" /><path className="hem" d="M70 376H360" /><path className="ring" d="M215 376v14m-7 7a7 7 0 1 0 14 0a7 7 0 1 0-14 0" />
    <path className="shins" d="M70 396H360V412H70ZM100 412v30M118 412v30M164 412v30M180 412v30M246 412v30M262 412v30M312 412v30M332 412v30" /><path className="shoes" d="M90 442q4-12 20-4v4ZM166 442q2-12 24-2v2ZM240 442q8-12 24-4v4ZM314 442q8-12 30 0Z" /><path className="bars" d="M70 226H360V442H70ZM215 226v150" /></g>
  <rect className="door" x="388" y="236" width="92" height="244" /><rect className="doorpane" x="402" y="252" width="64" height="100" /><circle className="knob" cx="398" cy="372" r="6" />
  <path className="spill" d="M70 480H360L400 560H30Z" />
  <path className="pave" d="M0 480H900V540H0Z" /><rect className="road" y="540" width="900" height="160" />
  <path className="cobble" d={Array.from({ length: 60 }, (_, i) => `M${(i % 15) * 66 + (Math.floor(i / 15) % 2) * 33} ${568 + Math.floor(i / 15) * 30}q14-10 28 0`).join('')} />
  <path className="pool" d="M858 160L690 540H900V250Z" /><path className="post" d="M874 540V150q0-18-22-18" /><path className="lantern" d="M834 132h36l-8 30h-20Z" />
  <g {...spot('car')}><g className="car">
    <path className="body" d="M452 496v-58l24-8h94v-150q0-14 16-14h150q16 0 18 14l10 150 84 10q26 6 26 34v22H452Z" />
    <path className="pane" d="M588 290h66v96h-66ZM668 290h70l7 96h-77Z" /><path className="trim" d="M570 430H750M482 438v50M498 436v52M514 436v52M660 396h22" /><circle className="head" cx="458" cy="438" r="15" />
    {[520, 806].map((x) => <g key={x}><path className="guard" d={`M${x - 66} 500q4-66 66-66t66 66`} /><circle className="tyre" cx={x} cy="500" r="46" /><path className="spokes" d={`M${x - 36} 500h72M${x} 464v72M${x - 25} 475l50 50M${x + 25} 475l-50 50`} /><circle className="hub" cx={x} cy="500" r="10" /></g>)}
    <path className="board" d="M584 506h158v12H584Z" /></g>
    {[0, 1, 2].map((i) => <circle key={i} className="puff" style={{ animationDelay: `${-i * 0.8}s` }} cx="884" cy="512" r="13" />)}
  </g>
</g>;

export const supper: Drawing | undefined = ({ v, d, met, spot }) => {
  const sides = d.sides as Sides, at = Number(d.at), here = String(d.spot), over = !!v.end, gone = (id: number) => v.people.find((q) => q.id === id)?.gone === true, dark = d.dark === true;
  // who is nearest isn't the same on every night, so that nobody can be known by the chair
  const turn = (sides.olda + sides.newb) % 2, left = turn ? ['oldb', 'olda'] as const : ['olda', 'oldb'] as const, right = turn ? ['newb', 'newa'] as const : ['newa', 'newb'] as const;
  const speaker = v.beat?.who?.id, standing = speaker !== undefined && !Object.values(sides).includes(speaker) ? v.refs[speaker] : undefined;
  const seat = (k: keyof Sides, [x, y, s]: readonly [number, number, number]) => { const id = sides[k], talks = id === speaker, p = v.refs[id], q = v.people.find((o) => o.id === id), away = gone(id) || over; return <g key={k}><Chair x={x - s * 0.06} y={y + s * 0.2} s={s * 1.12} empty={away} />{!away && p && <g {...spot(`seat${k}`)}><Cut p={p} x={talks ? x - s * 0.2 : x} y={talks ? y - s * 0.3 : y} size={talks ? s * 1.4 : s} mood={talks ? v.beat!.who!.mood : q?.mood} /></g>}</g>; };
  const table = here === 'table' || over || v.beat?.key === 'raw';
  return <div className={`sp-set${dark ? ' dark' : ''}${over ? ' over' : ''}`}>
    <svg className="vg-set sp-back" viewBox="0 -40 900 700" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      {table && <Room glow={!dark}>
        <g className="door" {...spot('door')}><rect className="jamb" x="22" y="168" width="124" height="252" /><rect className="leaf" x="32" y="178" width="104" height="242" /><circle className="ring" cx="84" cy="248" r="34" /><circle className="port" cx="84" cy="248" r="27" /><path className="who" d="M70 274V256Q70 236 84 236T98 256V274Z" /><rect className="push" x="112" y="308" width="14" height="42" /></g>
        <g className="passage"><path className="jamb" d="M754 420V168H878V420H866V180H766V420Z" /><rect className="black" x="766" y="180" width="100" height="240" /><rect className="phone" x="800" y="236" width="34" height="54" /><circle className="bell" cx="810" cy="248" r="5" /><circle className="bell" cx="824" cy="248" r="5" /><path className="horn" d="M817 262l-14 12h28Z" /><path className="wire" d="M834 270q20 26 4 58" /></g>
        {seat('eldest', HEAD.eldest)}{seat('young', HEAD.young)}{seat(left[1], FAR[0])}{seat(right[1], FAR[1])}
        {standing && <g className="up"><Cut p={standing} x={118} y={150} size={170} mood={v.beat!.who!.mood} /></g>}
      </Room>}
      {!table && here === 'kitchen' && <g className="kit"><rect className="tiles" y="-60" width="900" height="760" />{Array.from({ length: 9 }, (_, i) => <path key={i} className="grout" d={`M0 ${i * 52}H900`} />)}{Array.from({ length: 16 }, (_, i) => <path key={i} className="grout" d={`M${i * 60} 0V430`} />)}
        <rect className="range" x="60" y="250" width="330" height="330" /><rect className="oven" x="96" y="340" width="150" height="120" /><rect className="warm" x="268" y="340" width="90" height="54" /><path className="fire" d="M110 452q18 -40 36 0q16 -52 38 0q18 -34 36 0Z" /><path className="pipe" d="M120 250V0H164V250Z" /><path className="pot" d="M190 250V196H290V250Z" /><path className="steam" d="M214 184q-14 -28 4 -52M242 180q-14 -30 4 -60M268 184q-12 -26 4 -48" />
        <rect className="bench" x="430" y="400" width="430" height="26" /><rect className="benchleg" x="452" y="426" width="24" height="200" /><rect className="benchleg" x="812" y="426" width="24" height="200" />
        <g {...spot('tray')}><path className="tray" d="M640 400L660 376H838L856 400Z" />{[0, 1, 2].map((i) => <g key={i} transform={`translate(${676 + i * 52} 356)`}><path className="cup" d="M0 0H32Q32 22 16 23Q0 22 0 0Z" /><path className="ear" d="M32 5q12 1 0 12" /></g>)}</g></g>}
      {!table && v.beat?.key === 'street' && <Kerb name={String(v.where).split(',')[0]} spot={spot} />}
      {!table && v.beat?.key !== 'street' && here === 'passage' && <g className="pas"><rect className="wall" y="-60" width="900" height="760" />{Array.from({ length: 19 }, (_, i) => <path key={i} className="board" d={`M${i * 50} 0V700`} />)}<rect className="floor" y="560" width="900" height="140" /><path className="cone" d="M310 40L40 640H600L330 40Z" /><path className="cord" d="M320-60V40" /><path className="shade-l" d="M290 76q6-36 30-36t30 36Z" /><ellipse className="bulb" cx="320" cy="78" rx="30" ry="7" /><path className="runner" d="M240 560H640L760 700H80Z" />
        <rect className="rail" x="60" y="216" width="500" height="14" /><g {...spot('coat')}>{[0, 1, 2, 3, 4, 5, 6].map((i) => <g key={i} transform={`translate(${86 + i * 68} 0)`}><path className={i === 2 ? 'coat long' : 'coat'} d={`M-24 262Q0 236 24 262L34 ${i === 2 ? 520 : 440}H-34Z`} /><path className="hat" d="M-30 214Q0 222 30 214Q18 206 16 190Q0 182 -16 190Q-18 206 -30 214Z" /></g>)}</g>
        <g {...spot('phone')}><rect className="phone" x="618" y="230" width="86" height="130" /><circle className="bell" cx="644" cy="256" r="12" /><circle className="bell" cx="678" cy="256" r="12" /><path className="horn" d="M661 288l-28 24h56Z" /><path className="wire" d="M704 300q50 60 8 140" /></g>
        <g {...spot('street')}><rect className="jamb" x="752" y="170" width="132" height="390" /><rect className="leaf" x="764" y="182" width="108" height="378" /><rect className="pane" x="780" y="200" width="76" height="120" /></g></g>}
      {!table && here !== 'kitchen' && here !== 'passage' && <rect className="black" y="-60" width="900" height="760" />}
    </svg>
    {!table && met}
    {table && <svg className="vg-set sp-front" viewBox="0 -40 900 700" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <g {...spot('lamp')}><path className="shade-l" d="M376 100Q386 62 450 60Q514 62 524 100Z" /><ellipse className="bulb" cx="450" cy="101" rx="58" ry="9" /></g>
      <path className="cloth" d="M330 352H570L846 700H54Z" /><path className="hem" d="M330 352L54 700M570 352L846 700" />{Array.from({ length: 13 }, (_, i) => <path key={i} className="crease" d={`M${344 + i * 18} 356L${96 + i * 59} 700`} />)}
      {seat(left[0], NEAR[0])}{seat(right[0], NEAR[1])}
      {[[300, 408], [250, 472], [186, 556], [600, 408], [650, 472], [714, 556], [450, 610]].map(([x, y], i) => { const s = 0.5 + (y - 400) / 260; return <g key={i} transform={`translate(${x} ${y}) scale(${s})`}><ellipse className="plate" rx="50" ry="17" /><ellipse className="well" rx="34" ry="10" /><path className="glass" d="M58 -44H82Q82 -18 70 -14V6M60 8H80" /><path className="wine" d="M60 -34H80Q79 -18 70 -16Q61 -18 60 -34Z" /></g>; })}
      {!over || ['coffees', 'fish', 'bread'].includes(v.end!.key) ? <g {...spot('dish')}><Dish at={v.end?.key === 'coffees' ? 6 : at} half={d.half === true} /></g> : null}
      {d.loaf === true && !over && <g className="loaf" transform="translate(604 502)"><ellipse className="crust" rx="54" ry="27" /><path className="cuts" d="M-26 -8L-6 -22M-4 -4L18 -21M20 2L38 -13" /></g>}
    </svg>}
  </div>;
};
