// The bar from his own side of the table, cut like a block in an old newspaper: the stove, whose light goes as far as the coal does, the snow
// coming up the window with the shovel outside in it, the one bed over the ceiling, the ham getting smaller, and whoever is in there, each
// where they'd be. The cellar has a picture of its own, and so has the street, once there's a street.
import type { ReactNode } from 'react';
import { Cut, type Drawing } from '../Vigil';
import './snow.css';

const range = (n: number) => Array.from({ length: n }, (_, i) => i);
/** The light of a fire, the way that somebody cuts it in wood: a ring of long and short points. */
const burst = (x: number, y: number, rx: number, ry: number, n: number, deep: number) => `M${range(n * 2).map((i) => { const a = (i * Math.PI) / n, k = i % 2 ? 1 - deep : 1 + ((i * 7) % 5) / 60; return `${(x + Math.cos(a) * rx * k).toFixed(0)} ${(y + Math.sin(a) * ry * k).toFixed(0)}`; }).join('L')}Z`;
/** Lines that go out from it, thin at the far end. */
const rays = (x: number, y: number, from: number, to: number, n: number) => range(n).map((i) => { const a = (i * 2 * Math.PI) / n + 0.05, r = to * (0.8 + ((i * 11) % 7) / 20), w = 0.009; return `M${(x + Math.cos(a - w) * from).toFixed(0)} ${(y + Math.sin(a - w) * from * 0.8).toFixed(0)}L${(x + Math.cos(a) * r).toFixed(0)} ${(y + Math.sin(a) * r * 0.8).toFixed(0)}L${(x + Math.cos(a + w) * from).toFixed(0)} ${(y + Math.sin(a + w) * from * 0.8).toFixed(0)}Z`; }).join('');
/** The top of a drift between two places: it never lies level. */
const drift = (x: number, w: number, y: number, foot: number, k: number) => `M${x} ${y + 6}Q${x + w * 0.2} ${y - 10 - k} ${x + w * 0.42} ${y + 2}T${x + w * 0.76} ${y - 4}T${x + w} ${y - 14}V${foot}H${x}Z`;

/** The ham, on its plate: what's left of it, from eight down to the bone. */
const Ham = ({ n }: { n: number }) => { const w = 22 + n * 19; return <g className="sw-ham" transform="translate(84 448) scale(.9)">
  <ellipse className="plate" cx="104" cy="68" rx="142" ry="19" /><ellipse className="rim" cx="104" cy="65" rx="112" ry="12" />
  <path className="bone" d="M176 26h44q3-13 14-9 11 4 5 13 8 7-1 15-11 7-18-5h-44Z" />
  {n > 0 && <><path className="skin" d={`M198 34Q${194 - w * 0.12} -4 ${186 - w * 0.46} -8 ${186 - w * 0.86} -10 ${188 - w} 12L${184 - w} 58Q${186 - w * 0.5} 74 ${198 - w * 0.2} 60 198 54 198 34Z`} /><path className="score" d={range(Math.max(1, n)).map((i) => `M${190 - i * 17} ${10 - Math.min(14, i * 5)}l-13 ${50 - (i % 2) * 5}`).join('')} />
    <path className="fat" d={`M${188 - w} 10q-19 8-19 26t17 24q17-3 17-25t-15-25Z`} /><path className="meat" d={`M${187 - w} 17q-12 6-12 19t11 18q11-3 11-19t-10-18Z`} /><circle className="eye" cx={186 - w} cy="36" r="4.5" /></>}
  {n === 0 && <path className="bone" d="M176 26H86q-6-12-16-6-8 5-3 13-8 8 1 14 11 5 18-7h90Z" />}
  <g className="knife"><path className="blade" d="M96 104l98-9 4 9-100 12Z" /><path className="grip" d="M192 92l52-6q8 9 1 18l-49 4Z" /></g></g>; };

export const snow: Drawing | undefined = ({ v, d, met }) => {
  const n = (k: string) => Number(d[k] ?? 0), at = n('at'), coal = n('coal'), night = d.night === 'yes', end = v.end?.key, big = met ? v.beat?.who?.id : undefined, here = v.people.filter((p) => !p.gone).map((p) => p.id);
  const wears = (id: number) => (id === n('foe') ? 'scarf' : id === n('host') ? 'towel' : id === n('fall') ? 'sack' : id === n('young') ? 'collar' : '');
  /** Somebody small: a coat with the shade cut into it, whatever it is that you'd know them by, and their face. */
  const Fig = ({ id, x, y, s, foot, sat }: { id: number; x: number; y: number; s: number; foot: number; sat?: boolean }) => (v.refs[id] && id !== big ? <g transform={`translate(${x} ${y})`}>
    <path className="sw-coat" d={sat ? `M${s * 0.16} ${s * 1.06}Q${s * 0.5} ${s * 0.94} ${s * 0.84} ${s * 1.06}L${s * 1.02} ${s * 1.72}H${s * 1.02}V${foot - y}H${s * 0.74}V${s * 1.96}H${s * 0.28}V${foot - y}H0V${s * 1.72}Z` : `M${s * 0.16} ${s * 1.06}Q${s * 0.5} ${s * 0.94} ${s * 0.84} ${s * 1.06}L${s * 0.98} ${s * 1.98}H${s * 0.8}V${foot - y}H${s * 0.56}V${s * 2.1}H${s * 0.44}V${foot - y}H${s * 0.2}V${s * 1.98}H${s * 0.02}Z`} />
    <path className="sw-cut" d={range(6).map((i) => `M${s * (0.7 + (i % 2) * 0.03)} ${s * (1.16 + i * 0.12)}l${s * 0.16} ${s * 0.05}`).join('') + `M${s * 0.5} ${s * 1.1}V${s * 1.9}`} />
    {wears(id) === 'sack' && <path className="sw-sack" d={`M${s * 0.02} ${s * 1.2}Q${s * 0.5} ${s * 0.9} ${s * 0.98} ${s * 1.2}L${s * 0.92} ${s * 1.52}Q${s * 0.5} ${s * 1.36} ${s * 0.08} ${s * 1.52}Z`} />}
    <Cut p={v.refs[id]} x={0} y={0} size={s} />
    {wears(id) === 'scarf' && <path className="sw-scarf" d={`M${s * 0.2} ${s * 0.92}Q${s * 0.5} ${s * 1.08} ${s * 0.8} ${s * 0.92}v${s * 0.2}Q${s * 0.5} ${s * 1.26} ${s * 0.2} ${s * 1.12}ZM${s * 0.6} ${s * 1.12}l${s * 0.18} ${s * 0.5}h-${s * 0.2}l-${s * 0.12}-${s * 0.46}Z`} />}
    {wears(id) === 'towel' && <path className="sw-towel" d={`M${s * 0.06} ${s * 1.02}h${s * 0.24}v${s * 0.62}h-${s * 0.24}Z`} />}
    {wears(id) === 'collar' && <path className="sw-towel" d={`M${s * 0.3} ${s * 0.94}l${s * 0.2} ${s * 0.13} ${s * 0.2}-${s * 0.13} ${s * 0.04} ${s * 0.16}-${s * 0.2} ${s * 0.03}h-${s * 0.08}l-${s * 0.2}-${s * 0.03}Z`} />}
  </g> : null);
  const frame = (cls: string, all: ReactNode) => <><svg className={`vg-set sw ${cls}`} viewBox="0 0 900 700" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
    <defs><pattern id="sw-h1" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(38)"><path className="sw-line" d="M0 0V7" /></pattern><pattern id="sw-h2" width="5" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(-52)"><path className="sw-line b" d="M0 0V9" /></pattern></defs>{all}
  </svg>{met}</>;

  // ------------------------------------------------------------ the street
  if (end && !['eye', 'heap'].includes(end)) return frame('sw-out', <>
    <rect className="sky" width="900" height="700" /><path className="sky-l" d={range(9).map((i) => `M0 ${26 + i * 24 + (i % 3) * 5}H${900}`).join('')} />
    {range(7).map((i) => { const x = -40 + i * 146, y = 150 + ((i * 61) % 74); return i === 3 ? null : <g key={i}><rect className="house" x={x} y={y} width="140" height={500 - y} /><rect className="house-h" x={x + 84} y={y} width="56" height={500 - y} /><path className="lie" d={`M${x - 6} ${y + 5}q30-22 72-16t80 12v10H${x - 6}Z`} /><rect className="house" x={x + 22} y={y - 52} width="24" height="44" /><path className="lie" d={`M${x + 18} ${y - 50}q16-16 32 0Z`} />{range(4).map((k) => <g key={k}><rect className="pane" x={x + 20 + (k % 2) * 58} y={y + 34 + Math.floor(k / 2) * 74} width="32" height="42" /><path className="lie" d={`M${x + 16 + (k % 2) * 58} ${y + 78 + Math.floor(k / 2) * 74}q20-12 40 0v5h-40Z`} /></g>)}</g>; })}
    <g className="front"><rect className="house" x="296" y="130" width="308" height="370" /><rect className="house-h" x="296" y="130" width="60" height="370" /><path className="lie" d="M286 134q60-36 150-26t176 14v20H286Z" /><rect className="sign" x="330" y="168" width="240" height="46" /><text x="450" y="199">{String(v.where).split(', in ').pop()?.replace(/^the /i, '').slice(0, 24)}</text><path className="lie" d="M326 170q60-18 120-10t128 4v8H326Z" />
      <rect className="hole" x="392" y="240" width="116" height="200" /><path className="glow" d="M404 252h92v188h-92Z" /><path className="glow-l" d={range(6).map((i) => `M${412 + i * 15} 252v188`).join('')} /><path className="lamp" d="M536 236h26l7 26h-40Z" /></g>
    {here.map((id, i) => <Fig key={id} id={id} x={222 + i * 78} y={360 + (i % 2) * 14} s={74} foot={560} />)}
    <path className="lie big" d="M0 440q90-40 176-12t150 34l74 14-44 224H0Z" /><path className="lie big" d="M900 424q-100-30-190 6t-128 30l-64 16 58 224h324Z" /><path className="trench" d="M400 476h118l58 224H356Z" /><path className="shade" d="M400 476l-44 224h52l22-224ZM518 476l58 224h-44l-34-224Z" /><path className="cuts" d={range(9).map((i) => `M${40 + i * 38} ${500 + (i % 3) * 34}q24-9 52 2M${620 + i * 28} ${506 + (i % 4) * 34}q26-10 50 1`).join('')} />
    <g className="spade"><path className="stick" d="M622 372v150" /><path className="grip" d="M606 366h32v10h-32Z" /><path className="blade" d="M604 512h36v44q-18 14-36 0Z" /></g>
    {end === 'fetched' && range(5).map((i) => <g key={i} className="men" transform={`translate(${96 + i * 40 + (i > 2 ? 450 : 0)} ${520 + (i % 2) * 22})`}><path d="M0 180V56q2-22 22-26v-8q-10-6-9-20h34q1 14-9 20v8q20 4 22 26v124Z" /><path d="M8 2h44l-6-14H14Z" /><path className="stick" d="M66 -40V170" /></g>)}
  </>);

  // ------------------------------------------------------------ the cellar
  if (d.cellar === 'yes') return frame('sw-low', <>
    <rect className="dark" width="900" height="700" /><path className="glim" d={burst(640, 330, 430, 340, 26, 0.14)} /><path className="glim b" d={burst(640, 340, 240, 210, 22, 0.16)} /><path className="bricks" d={range(11).flatMap((r) => [`M0 ${40 + r * 42}H900`, ...range(10).map((c) => `M${c * 96 + (r % 2) * 48} ${40 + r * 42}v42`)]).join('')} />
    <g className="grating"><rect x="96" y="60" width="150" height="70" />{range(6).map((i) => <path key={i} d={`M${116 + i * 22} 60v70`} />)}</g><g className="steps">{range(6).map((i) => <path key={i} d={`M${734 + i * 24} ${624 - i * 82}h${200 - i * 24}v82H${734 + i * 24}Z`} />)}</g>
    <path className="heap" d="M0 700V420q60-52 120-58t104 62q70 20 108 70t118 72q80 30 120 134Z" />{range(46).map((i) => { const x = 14 + ((i * 83) % 500), y = 400 + x * 0.34 + ((i * 59) % 210); return y < 690 ? <path key={i} className={i % 3 ? 'lump' : 'lump l'} d={`M${x} ${y}l${14 + (i % 4) * 4}-${12 + (i % 3) * 3} 20 7 5 17-18 13-22-6Z`} /> : null; })}
    <g className="tin" transform="translate(94 0)"><path className="box" d="M484 560h150v82H484Z" /><path className="lid" d="M476 540h166v24H476Z" /><path className="ship" d="M524 618h72l-12 14h-48ZM558 616v-40l24 32ZM552 616v-34l-18 30Z" />{d.tin === 'yes' && range(5).map((i) => <path key={i} className="twist" d={`M${492 + i * 29} 540l4-20 10 6 10-7 3 21Z`} />)}</g>
    <g className="lantern" transform="translate(190 0)"><path className="wire" d="M414 246q36-60 72 0" /><path className="tinny" d="M418 246h64v14h-64ZM412 360h76v16h-76Z" /><path className="glass" d="M424 260h52l6 100h-64Z" /><path className="flame" d="M450 346q-18-24 0-56 18 32 0 56Z" /></g>
  </>);

  // ------------------------------------------------------------ the bar
  const SX = 742, SY = 430, reach = 70 + coal * 4.2, white = at >= 8 ? 346 : Math.max(150, 268 - at * 17), last = at >= 11, open = d.open === 'yes', warm = d.warm === 'yes', upstairs = end === 'heap' ? undefined : d.bed === 'snore' && !last ? n('snore') : d.bed === 'cap' && [3, 4, 10].includes(at) ? n('cap') : d.bed === 'fall' && at < 6 ? n('fall') : undefined, top = white;
  const PLACE: [string, number, number, number, boolean][] = [['host', 112, 366, 80, false], ['young', 226, 372, 74, false], ['fall', warm ? 800 : 322, 414, 78, true], ['snore', 540, 340, 94, false], ['foe', 596, 368, 82, false], ['cap', 640, 402, 88, true]];
  return frame(`${night ? 'night' : 'day'}${coal <= 0 ? ' out' : ''}`, <>
    <rect className="wall" width="900" height="700" />{coal > 0 && <><path className="lit" d={burst(SX, SY, reach * 1.35, reach, 30, 0.12)} /><path className="lit b" d={burst(SX, SY, reach * 0.86, reach * 0.68, 26, 0.16)} /><path className="lit c" d={burst(SX, SY, reach * 0.46, reach * 0.4, 20, 0.2)} /><path className="rays" d={rays(SX, SY, 90, reach * 1.6, 54)} /></>}
    <path className="planks" d={range(16).map((i) => `M${i * 62 + 8} 112V556`).join('') + range(20).map((i) => `M${(i * 137) % 900} ${150 + ((i * 71) % 360)}v${20 + (i % 4) * 12}`).join('')} />
    <path className="nicks" d={range(64).map((i) => `M${(i * 151) % 890} ${130 + ((i * 97) % 400)}l${10 + (i % 5) * 3}-${3 + (i % 3)}`).join('')} />
    <g className="window" transform="translate(-20 0)"><rect className="sill-f" x="150" y="142" width="196" height="212" /><rect className="air" x="162" y="154" width="172" height="188" />
      <g className="flakes">{at < 10 && range(14).map((i) => <circle key={i} cx={172 + ((i * 47) % 156)} cy={160 + ((i * 31) % 90)} r={2 + (i % 3)} />)}</g>
      {!open && <g className="spade"><path className="stick" d="M292 176V330" /><path className="grip" d="M278 170h28v9h-28Z" /></g>}
      <clipPath id="sw-win"><rect x="162" y="154" width="172" height="188" /></clipPath><g clipPath="url(#sw-win)"><path className="bank" d={drift(162, 172, at >= 8 ? 150 : top, 344, at % 4)} /><path className="bank-l" d={range(7).map((i) => `M${166 + (i % 2) * 12} ${(at >= 8 ? 176 : top + 24) + i * 24}q40-9 74 0t84-3`).join('')} />{at >= 8 && <path className="gap" d={last ? 'M162 154h172v16q-80 14-172 4Z' : 'M162 154h172v5h-172Z'} />}</g>
      <path className="bars" d="M248 154V342M162 216H334M162 279H334" /><rect className="ledge" x="138" y="350" width="220" height="13" /></g>
    <g className="door" transform="translate(-262 0)"><rect className="jamb" x="664" y="150" width="152" height="404" />
      {open ? <><rect className="blue" x="676" y="162" width="128" height="392" /><path className="blue-l" d={range(8).map((i) => `M676 ${180 + i * 18}h128`).join('')} /><path className="bank" d={drift(676, 128, 372, 554, 2)} /><path className="walk" d="M716 554l14-176h22l20 176Z" /><path className="leaf" d="M816 162l46-26v440l-46-22Z" /></>
        : <><rect className="leaf" x="676" y="162" width="128" height="392" /><path className="panel" d="M692 182h96v130h-96ZM692 334h96v196h-96Z" /><circle className="knob" cx="694" cy="360" r="7" />{!last && <path className="under" d="M676 554q30-16 64-7t64 7Z" />}</>}
      {last && !open && <><path className="crack" d="M671 556V157H809V556" /><path className="beams" d="M671 556l-90 74h40l78-72ZM809 556l96 74h-40l-86-72ZM700 556l-44 96h36l34-96ZM736 556l-8 110h32l-6-110ZM770 556l30 96h36l-46-96ZM668 176l-84-40v18ZM668 250l-96-22v18ZM668 330l-104-8v18ZM668 420l-96 8v18ZM812 176l78-40v18ZM812 250l90-22v18ZM812 330l96-8v18ZM812 420l90 8v18Z" /></>}</g>
    <rect className="floor" y="554" width="900" height="146" /><path className="boards" d="M0 554H900M0 576H900M0 602H900" /><path className="nicks" d={range(40).map((i) => `M${(i * 113) % 880} ${612 + ((i * 31) % 84)}h${16 + (i % 6) * 7}`).join('')} />{coal > 0 && <path className="pool" d={`M${SX - 40} 560h80l${40 + coal * 2.2} 66H${SX - 80 - coal * 2.2}Z`} />}
    <g className="stove" transform="translate(272 0)"><path className="pipe" d="M452 300V210h-6V112h48v98h-6v90Z" /><path className="hoop" d="M442 206h56v12h-56ZM444 268h52v9h-52Z" /><path className="iron" d="M400 300h140l-10 22h8v196h-136V322h8ZM410 518h24l-6 40h-18ZM508 518h24v40h-18Z" /><path className="iron-h" d="M500 322h38v196h-38Z" /><rect className="mouth" x="424" y="352" width="92" height="76" />
      {coal > 0 && <g className="fire"><path className="f1" d={`M428 426V${412 - coal * 0.4}l14 10 8-${8 + coal * 0.24} 14 ${8 + coal * 0.2} 10-${12 + coal * 0.3} 12 ${10 + coal * 0.3} 12-${6 + coal * 0.2} 14 12v${10 + coal * 0.3}Z`} /><path className="f2" d={`M440 426l8-${6 + coal * 0.22} 12 8 10-${10 + coal * 0.3} 12 ${12 + coal * 0.1} 10-${4 + coal * 0.14} 10 14Z`} /></g>}
      <path className="grate" d="M436 352v76M454 352v76M472 352v76M490 352v76M506 352v76" /><path className="ash" d="M424 444h92v30h-92Z" /></g>
    {d.burnt !== 'chair' && <path className="chair" transform="translate(342 8)" d="M292 400q-14-34 14-38h76q22 4 12 38l-4 90h18v24h-10v46h-14v-46h-74v46h-14v-46h-14v-24h14Z" />}
    <g className="crate" transform={`translate(${warm ? 90 : -388} 0)`}><path d="M704 506h92v50h-92Z" /><path className="slat" d="M704 522h92M704 539h92M722 506v50M778 506v50" /></g>
    {PLACE.map(([k, x, y, s, sat]) => (here.includes(n(k)) && n(k) !== upstairs && end !== 'heap' ? <Fig key={k} id={n(k)} x={x} y={y} s={s} foot={566} sat={sat} /> : null))}
    <g className="scuttle" transform="translate(110 40)"><path d="M556 512l12 46h50l16-52-30 8Z" />{coal > 12 && <path className="lumps" d={`M562 514l8-${coal > 40 ? 20 : 10} 14 4 10-${coal > 60 ? 16 : 7} 14 8 20 4-26 10Z`} />}<path className="wire" d="M560 512q34-44 72-8" /></g>
    {end === 'heap' && <g className="pile" ><path className="quilt" d="M236 580q14-82 96-92t150-26 140 24 156 94Z" /><path className="stitch" d={range(10).map((i) => `M${276 + i * 46} ${506 + (i % 3) * 8}v60M${250 + i * 48} 546l48-8`).join('')} />{here.map((id, i) => v.refs[id] && <g key={id} transform={`rotate(${[-24, 12, -8, 18, -14, 26][i % 6]} ${302 + i * 74} 470)`}><Cut p={v.refs[id]} x={264 + i * 74} y={424 - (i % 2) * 14} size={78} /></g>)}{range(5).map((i) => <path key={i} className="boots" transform={`translate(${270 + i * 84} ${574 + (i % 2) * 6})`} d="M0 0V-26h15v10q12 0 16 9v7ZM22 4v-24h15v9q12 0 16 8v7Z" />)}</g>}
    <g className="counter"><path d="M0 524h302l26 24v152H0Z" /><path className="top" d="M0 508h300l30 40H0Z" /><path className="slat" d="M0 566h328M46 566V700M118 566V700M190 566V700M262 566V700" /><path className="glasses" d="M282 508l-4-32h26l-4 32Z" /></g>
    {at >= 1 && <Ham n={n('ham')} />}
    <g className={upstairs !== undefined ? 'attic up' : 'attic'}><rect className="roof" width="900" height="104" /><path className="slope" d="M0 0H900V14L760 0H140L0 60Z" /><path className="planks" d={range(12).map((i) => `M${140 + i * 56} 0V88`).join('')} />
      <g className="bed"><path className="post" d="M322 28h10v72h-10ZM548 52h9v48h-9Z" />{end !== 'heap' && <path className="quilt" d={upstairs !== undefined ? 'M356 92V66q30-34 82-28t108 32v22Z' : 'M332 92V74h216v18Z'} />}<path className="stitch" d={range(6).map((i) => `M${372 + i * 30} ${upstairs !== undefined ? 60 : 76}v30`).join('')} />{end !== 'heap' && <path className="pillow" d="M334 60h38q6 14 0 26h-38Z" />}{upstairs !== undefined && v.refs[upstairs] && <g transform="rotate(-78 352 62)"><Cut p={v.refs[upstairs]} x={326} y={36} size={46} /></g>}{upstairs === n('snore') && upstairs !== undefined && <path className="zz" d="M412 34h12l-12 13h12M438 24h14l-14 15h14M468 15h17l-17 17h17" />}</g>
      <rect className="beam" y="98" width="900" height="16" /><path className="grain" d="M0 104H900M40 109H380M460 109H870" /></g>
  </>);
};
