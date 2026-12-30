// His own street, from his own front window, over nine days. It begins neat. Somebody should be able to say from the picture alone which day it
// is and how it's going: how high the bags are, what's sitting on the sofa, whose blind is down, what a clothes peg costs, and the tape.
import type { CSSProperties } from 'react';
import { Cut, type Drawing } from '../Vigil';
import './ninedays.css';

/** One bag, tied at the neck. x and y are the middle of the bottom of it. */
const bag = (x: number, y: number, s: number) => `M${x} ${y}q${-s * 0.62} 0 ${-s * 0.52} ${-s * 0.46}q${s * 0.06} ${-s * 0.32} ${s * 0.44} ${-s * 0.38}l${-s * 0.08} ${-s * 0.16}l${s * 0.15} ${s * 0.07}l${s * 0.12} ${-s * 0.09}l${-s * 0.02} ${s * 0.18}q${s * 0.42} ${s * 0.04} ${s * 0.47} ${s * 0.4}q${s * 0.04} ${s * 0.44} ${-s * 0.56} ${s * 0.44}Z`;
/** How many there are by which day: over the way, and against his own window. */
const FAR = [2, 13, 26, 44, 64, 88, 104, 134, 162], NEAR = [0, 0, 0, 0, 4, 9, 13, 22, 32];
const far = Array.from({ length: 220 }, (_, i) => ({ x: 74 + ((i * 7) % 22) * 36 + ((i * 13) % 17) - 8, y: 414 - Math.floor(i / 22) * 25 + ((i * 5) % 9), s: 40 + ((i * 11) % 13), k: i % 7, i }));
const near = Array.from({ length: 34 }, (_, i) => ({ x: 34 + ((i * 7) % 12) * 76 + ((i * 17) % 23), y: 712 - Math.floor(i / 12) * 52 + ((i * 5) % 13), s: 92 + ((i * 19) % 24), k: i % 7, i }));
const Pile = ({ of }: { of: typeof far }) => <g>{[...of].sort((a, b) => a.y - b.y).map((b) => <g key={b.i} className={`nd-b k${b.k}`}><path d={bag(b.x, b.y, b.s)} /><path className="crease" d={`M${b.x - b.s * 0.24} ${b.y - b.s * 0.5}q${b.s * 0.06} ${b.s * 0.2} ${-b.s * 0.04} ${b.s * 0.34}M${b.x + b.s * 0.16} ${b.y - b.s * 0.56}q${b.s * 0.12} ${b.s * 0.16} ${b.s * 0.08} ${b.s * 0.3}`} /></g>)}</g>;
const Rat = ({ x, y, f = 1 }: { x: number; y: number; f?: 1 | -1 }) => <g className="nd-rat" transform={`translate(${x} ${y}) scale(${f} 1)`}><path d="M0 0q-3-15 13-17 11-1 14 6l8 5-8 3q-1 4-6 3Z" /><path className="tail" d="M1-2q-13 1-17-9" /><circle cx="26" cy="-9" r="1.4" /></g>;
/** One of the four hundred. It says on the door whose it is, or it's been painted over. */
const Truck = ({ x, y, door, blank }: { x: number; y: number; door: string; blank: boolean }) => (
  <g className="nd-truck" transform={`translate(${x} ${y})`}>
    <path className="body" d="M0 0V-118L34-140H236V0Z" /><path className="hop" d="M0 0V-118L34-140V0Z" /><path className="rib" d="M70-136V-6M112-136V-6M154-136V-6M196-136V-6" />
    <path className="cab" d="M240 0V-112H302L334-62V0Z" /><path className="pane" d="M262-100H298L320-62H262Z" /><rect className={blank ? 'blank' : 'plate'} x="246" y="-54" width="84" height="32" />{!blank && door && <text x="288" y="-32" textLength={door.length > 8 ? 78 : undefined} lengthAdjust="spacingAndGlyphs">{door}</text>}
    {[48, 98, 288].map((w) => <g key={w}><circle className="tyre" cx={w} cy="2" r="23" /><circle className="hub" cx={w} cy="2" r="9" /></g>)}
  </g>
);
const House = ({ x, w, k, dusk, lit }: { x: number; w: number; k: number; dusk: boolean; lit: number }) => (
  <g className={`nd-house h${k}`}><rect x={x} y="58" width={w} height="352" /><path className="corn" d={`M${x - 8} 58h${w + 16}v14h${-w - 16}Z`} />
    {[0, 1, 2].map((c) => [0, 1].map((r) => { const wx = x + 22 + c * ((w - 44 - 56) / 2), wy = r ? 282 : 132, mid = k === 1 && c === 1 && r === 0; return mid || (r === 1 && c === 2) ? null : <g key={`${c}${r}`}><rect className={dusk && (c + r + lit) % 2 ? 'lit' : 'dark'} x={wx} y={wy} width="56" height="86" /><path className="bar" d={`M${wx} ${wy + 43}h56M${wx + 28} ${wy}v86`} /><rect className="sill" x={wx - 5} y={wy + 86} width="66" height="8" /></g>; }))}
    <g><rect className="door" x={x + w - 80} y="272" width="58" height="112" /><path className="stoop" d={`M${x + w - 94} 410v-12h84v12ZM${x + w - 88} 398v-12h72v12Z`} /></g></g>
);

export const ninedays: Drawing | undefined = ({ v, d, met }) => {
  const day = Number(d.day ?? 0), dusk = d.dusk === true, end = String(d.end ?? ''), clear = end === 'clean' || end === 'own', gone = end !== '' && !clear, some = clear ? 0 : Math.round(FAR[day] * (d.heap ? 1.4 : 1) * (gone ? 0.45 : 1));
  const old = v.refs[Number((d.old as { id?: number } | 0) && (d.old as { id: number }).id)], child = v.refs[Number((d.child as { id?: number } | 0) && (d.child as { id: number }).id)], blind = String(d.blind), sign = String(d.sign ?? ''), shut = d.window !== 'open';
  const over = far.slice(0, some).filter((b) => !(d.swept === true && Math.abs(b.x - 450) < 150));
  return <div className={`nd-set${dusk ? ' dusk' : ''}${d.rain ? ' wet' : ''}${end ? ' over' : ''}`}>
    <svg className="vg-set nd-back" viewBox="0 0 900 700" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <rect className="sky" width="900" height="420" />{!dusk && !d.rain && <circle className="sun" cx="786" cy="42" r="30" />}
      <House x={-20} w={292} k={0} dusk={dusk} lit={day} /><House x={292} w={316} k={1} dusk={dusk} lit={day + 1} /><House x={628} w={300} k={2} dusk={dusk} lit={day} />
      {/* whoever lives opposite, at the window, until they aren't */}
      <g className="nd-old"><rect className={dusk && blind === 'up' ? 'lit' : 'dark'} x="398" y="118" width="104" height="112" />{blind === 'up' && old && !end && (old.face ? <Cut p={old} x={408} y={132} size={98} /> : <g className="nd-man"><path className="coat" d="M416 230q0-44 34-44t34 44Z" /><circle cx="450" cy="166" r="22" /><path className="hair" d="M428 168q-6-18 6-20M472 168q6-18-6-20" /><path className="specs" d="M434 164a7 7 0 1 0 14 0 7 7 0 1 0-14 0M452 164a7 7 0 1 0 14 0 7 7 0 1 0-14 0M448 164h4M441 178q9-5 18 0" /></g>)}{blind === 'down' && <><rect className="blind" x="398" y="118" width="104" height="110" /><path className="slat" d="M398 140h104M398 162h104M398 184h104M398 206h104M450 228v12" /></>}{blind === 'away' && <path className="chair" d="M430 230v-48h40v48M430 206h40" />}{blind === 'gone' && <path className="bow" d="M450 238q-22-14-22 2t22 0q22-14 22 2t-22 0l-9 20M450 240l9 20" />}<rect className="rim" x="392" y="112" width="116" height="122" /><rect className="sill" x="386" y="230" width="128" height="9" /></g>
      <rect className="walk" y="404" width="900" height="24" /><rect className="road" y="428" width="900" height="272" /><path className="kerb" d="M0 428H900" /><path className="line" d="M0 540H900" />
      <g className="nd-lamp"><path d="M128 410V150q0-26 30-26h12" /><circle cx="176" cy="130" r="13" /></g><path className="nd-hyd" d="M246 412v-30q0-14 13-14t13 14v30ZM238 390h42v9h-42Z" />
      {/* somebody keeps count, on the wall */}
      {day >= 2 && !clear && <g className="nd-chalk" transform="translate(670 0)">{Array.from({ length: day + 1 }, (_, i) => <path key={i} d={i % 5 === 4 ? `M${20 + Math.floor(i / 5) * 48} 262l34-26` : `M${22 + Math.floor(i / 5) * 48 + (i % 5) * 9} 236v26`} />)}{d.name ? <text x="20" y="226">{String(d.name)}</text> : null}</g>}
      <Pile of={over} />
      {/* his one bag, with a bow in the string */}
      {day <= 1 && !end && <g className="nd-one"><path className="sack" d={bag(450, 470, 78)} /><path className="bow" d="M447 404q-30-20-30 0t30 0q30-20 30 0t-30 0l-12 24M447 404l13 24" /></g>}
      {clear && <g className="nd-cat"><ellipse className="wet" cx="450" cy="566" rx="280" ry="24" /><path d="M430 548q-6-34 14-44l-2-22 12 10h12l12-10-2 22q20 10 14 44Z" /><path className="tail" d="M480 546q34 4 30-28" /><path className="eyes" d="M452 500h6M466 500h6" /></g>}
      {d.sofa === true && !clear && !gone && <g className="nd-sofa"><path d="M548 432v-46q0-14 14-14h112q14 0 14 14v46Z" /><path className="arm" d="M536 436v-34q0-11 12-11t12 11v34ZM676 436v-34q0-11 12-11t12 11v34Z" /><path className="seam" d="M560 408h116M618 374v34" /></g>}
      {d.rats === true && !clear && !gone && <g><Rat x={552} y={391} /><Rat x={610} y={374} />{day > 4 && <><Rat x={668} y={390} f={-1} /><Rat x={330} y={436} f={-1} /><Rat x={206} y={440} /></>}{day > 6 && <><Rat x={432} y={452} /><Rat x={760} y={444} f={-1} /></>}</g>}
      {sign && !clear && <g className="nd-stall"><path className="box" d="M736 470h126v-44H736Z" />{child && <Cut p={child} x={760} y={336} size={92} />}<g className={d.cheap ? 'cheap' : ''}><rect className="card" x="722" y="432" width="154" height="58" /><text x="799" y="455">PEGS</text><text className="n" x="799" y="482">{sign}</text></g></g>}
      {d.suit === true && <g className="nd-suit"><path d="M452 560l6-62q-14-4-13-26l4-30q3-12 18-12t18 12l4 30q1 22-13 26l6 62h-13l-3-50-3 50Z" /><circle cx="467" cy="416" r="12" /><path className="case" d="M438 392h58v-22h-58ZM458 370v-8h18v8" /><path className="arms" d="M452 440l-6-48M482 440l8-48" /></g>}
      {d.bride === true && <g className="nd-bride"><path className="men" d="M352 560l6-70h20l6 70ZM476 560l6-70h20l6 70Z" /><circle className="men" cx="368" cy="478" r="11" /><circle className="men" cx="492" cy="478" r="11" /><path className="pole" d="M340 470H520" /><path className="gown" d="M402 468l14-46q14-12 28 0l14 46q20 40-28 40t-28-40Z" /><circle className="face" cx="430" cy="404" r="12" /><path className="veil" d="M416 404q14-28 28 0l12 40q-10-6-14-24-12-12-24 0-4 18-14 24Z" /></g>}
      {d.ambulance === true && <g className="nd-amb"><path d="M716 540v-86h112l26 38v48Z" /><path className="cross" d="M758 474h10v-10h12v10h10v12h-10v10h-12v-10h-10Z" /><rect className="light" x="742" y="442" width="22" height="12" /><circle cx="742" cy="542" r="16" /><circle cx="826" cy="542" r="16" /></g>}
      {d.fire === true && <g className="nd-fire"><path className="smoke" d="M20 400q-30-70 14-120t0-130q-10-50 40-90h60q-44 50-20 96t-22 118 24 126Z" /><path className="f1" d="M10 424q-10-52 28-92 4 26 20 34 0-30 22-54 30 50 14 112Z" /><path className="f2" d="M34 424q-6-30 16-54 8 14 16 18 12 18 4 36Z" /></g>}
      {gone && <Truck x={250} y={590} door={String(d.door || '')} blank={end === 'late'} />}
      {d.gulls === true && !dusk && <g className="nd-gulls">{[[210, 96], [330, 70], [570, 88], [700, 112]].map(([x, y], i) => <path key={i} style={{ '--n': i } as CSSProperties} d={`M${x} ${y}q14-16 26 0 12-16 26 0-12-8-26 6-14-14-26-6Z`} />)}</g>}
      {d.rain === true && <g className="nd-rain">{Array.from({ length: 46 }, (_, i) => <path key={i} d={`M${10 + i * 20} ${((i * 71) % 260) - 40}l-22 ${90 + ((i * 29) % 70)}M${20 + i * 20} ${240 + ((i * 53) % 220)}l-22 ${90 + ((i * 29) % 70)}`} />)}</g>}
      {!clear && <Pile of={near.slice(0, gone ? 0 : NEAR[day])} />}
    </svg>
    <svg className="vg-set nd-glass" viewBox="0 0 900 700" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      {shut && !end && <><path className="shine" d="M150 640L330 40H372L192 640ZM214 640L394 40H406L226 640Z" /><path className="sash" d="M30 366H870" /></>}
      <path className="frame" d="M0 0H900V700H0ZM34 34V668H866V34Z" fillRule="evenodd" />{!shut && <path className="curtain" d="M34 34h64q-10 150 6 300t-14 334H34ZM866 34h-64q12 160-4 310t14 324h54Z" />}
      {d.window === 'taped' && !end && <g className="tape"><path d="M20 24H880V46H20ZM20 656H880V680H20ZM22 20H46V684H22ZM854 20H878V684H854Z" />{day > 6 && <path className="more" d="M24 356H876V376H24ZM34 34l74 0-74 78ZM866 34h-76l76 80Z" />}</g>}
      {sign && <g className="peg" transform="translate(120 652)"><path d="M0 0l10-44h9l-3 44ZM22 0l-3-44h9l10 44Z" /><path className="wire" d="M8-24h22" /></g>}
    </svg>
    {met && <div className="nd-met">{met}</div>}
  </div>;
};
