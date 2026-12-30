// The kitchen table, over his own shoulder: the page that he's at, large, with its real words on it, and whatever the pencil has done to them. What
// he crossed out is black, what he wrote is in the margin, and where he rang up there's a question mark. The pages that he has been through lie
// where he left them, with their marks on, so that by the morning anybody can see from the table alone what sort of night it was.
import type { ReactNode } from 'react';
import type { PersonRef } from '../../../../sim/viewtypes';
import { Cut, type Drawing } from '../Vigil';
import './memoir.css';

interface Page { n: number; typed: string; how: string; margin: string; rung?: boolean; cuts?: [number, number][]; goose?: boolean; alone?: boolean }
interface D { at: number; on: string; of: number; left: number; pile: Page[]; sheet?: Page; lost?: Page; foot?: string; see: number; ring: boolean; photos: string; call?: { id: number; worse?: boolean }; dead: boolean; door: boolean; house?: { id: number }; wrote?: string; index?: { you: string; list: { t: string; done: boolean; spot?: string }[]; lost: string; barbers: string }; title: string }
type Spot = (name: string) => object | undefined;

const LEFT = 30, TOP = 74;
/** How large it's typed. A long entry has to be smaller to go on the page. */
const fits = (t: string) => (t.length > 262 ? { cols: 30, cw: 11.4, lh: 26, fs: 19 } : { cols: 25, cw: 13.5, lh: 31, fs: 22.5 });
/** What's above it and below it on the page, about other people: only lines, from here. */
const OTHERS = 'It was the winter that they took up the tracks on Quay Street and nobody could sleep for the quiet. My mother had a cousin who kept pigeons, and that was how I came to be on the roof with a bag of corn and a man from the gas company. He said that he had never seen the like of it. I told him to come back on the Sunday. He did come back, and he brought his sister, and she had a cough that you could hear from the ferry. We gave her the good chair, and nobody sat in it again for a year.';
/** The page as it was typed: lines of so many letters, and where each of them begins. */
const wrap = (t: string, cols: number) => { const out: { t: string; at: number }[] = []; let at = 0, line = '', from = 0; for (const word of t.split(' ')) { if (line && line.length + 1 + word.length > cols) { out.push({ t: line, at: from }); line = ''; } if (!line) from = at; line = line ? `${line} ${word}` : word; at += word.length + 1; } if (line) out.push({ t: line, at: from }); return out; };
const Tick = ({ x, y }: { x: number; y: number }) => <path className="mm-pencil" d={`M${x} ${y}l7 9l15-23`} />;
/** What he drew while he listened to the one about the goose. */
const Goose = () => <path className="mm-pencil" d="M250 566q-8-40 38-44q46-2 58-22q8-20-4-40q-12-24 8-34q22-8 28 12l22 8-22 8q2 38-6 62q-16 48-66 56q-44 6-56-6ZM366 440h1M298 572l-4 22M322 572l2 22M276 540q24 16 50 2" />;

/** One sheet, 460 by 600. `far` is one that's lying further off, where the words are only lines. `bare` has nothing else on it, and `black` hasn't a word left. */
function Leaf({ p, far, fresh, ring, foot, spot, bare: b_, black }: { p: Page; far?: boolean; fresh?: boolean; ring?: boolean; foot?: string; spot?: Spot; bare?: boolean; black?: boolean }) {
  const bare = b_ || p.alone, { cols, cw, lh, fs } = fits(p.typed), lines = wrap(p.typed, cols), over = bare ? 0 : lines.length * lh > 380 ? 1 : 2, top = TOP + over * lh + (bare ? 40 : 14), y = (i: number) => top + i * lh, end = y(lines.length) + 14, right = LEFT + cols * cw;
  const rest = bare ? [] : wrap(OTHERS.slice((p.n * 37) % 160), cols), under = Math.max(0, Math.min(rest.length - over, Math.floor(((foot ? 462 : 590) - end) / lh))), dashes = (t: string) => t.split(' ').map((w) => `${w.length * cw} ${cw}`).join(' ');
  const bars = [...(p.cuts ?? []), ...(black ? [[0, 999] as [number, number]] : [])].flatMap(([a, b]) => lines.flatMap((l, i) => { const x = Math.max(a, l.at), z = Math.min(b, l.at + l.t.length); return z > x ? [[i, x - l.at, z - x] as const] : []; }));
  const by = bars.length ? bars[Math.floor(bars.length / 2)][0] : lines.length - 1, note = wrap(p.margin, far ? 11 : 8), nh = far ? 40 : 29, ny = Math.max(top + 10, y(by) - (note.length - 1) * nh / 2), nx = far ? 434 : Math.min(right + 6, 372), year = p.how === 'dated' ? Number(p.typed[3]) : -1;
  const others = [...rest.slice(0, over).map((l, i) => [l.t, TOP + i * lh] as const), ...rest.slice(over, over + under).map((l, i) => [l.t, end + i * lh] as const)];
  return <g className={`mm-leaf${far ? ' off' : ''}${fresh ? ' fresh' : ''}`}>
    <path className="mm-shade" d="M10 12L470 8 474 612 12 610Z" /><path className="mm-paper" d="M0 2L458 0 461 599 230 602 2 600Z" /><path className="mm-fibre" d="M446 60V8M452 580V410" />
    <text className="mm-no" x="230" y="38">{p.n}</text>
    {others.map(([t, at], i) => <path key={`o${i}`} className="mm-pale" d={`M${LEFT} ${at - 6}h${t.length * cw}`} strokeDasharray={dashes(t)} />)}
    {lines.map((l, i) => (far ? <path key={i} className="mm-far" d={`M${LEFT} ${y(i) - 6}h${l.t.length * cw}`} strokeDasharray={dashes(l.t)} /> : <text key={i} className="mm-type" style={{ fontSize: fs }} x={LEFT} y={y(i)}>{l.t}</text>))}
    {foot && !far && <text className="mm-type see" x={LEFT} y={Math.max(498, end + 12)}>{foot}</text>}
    {ring && <><path className="mm-ring" d="M54 462a62 60 0 1 1 6 44" /><path className="mm-ring thin" d="M64 458a53 52 0 1 0 40-36" /></>}
    {spot && <><g {...spot('line')}><rect className="mm-hit" x="16" y={top - 28} width={right - 8} height={lines.length * lh + 12} /></g><g {...spot('margin')}><rect className="mm-hit" x={right + 6} y={top - 28} width={450 - right} height={Math.max(120, lines.length * lh)} /></g></>}
    {black && others.map(([t, at], i) => <path key={`b${i}`} className="mm-bar" pathLength={1} d={`M${LEFT - 5} ${at - 6}h${t.length * cw + 8}`} />)}
    {bars.map(([i, c, n], j) => <path key={j} className={p.how === 'mine' ? 'mm-bar thin' : 'mm-bar'} pathLength={1} style={{ animationDelay: `${Math.min(j, 9) * 0.09}s` }} d={`M${LEFT + c * cw - 4} ${y(i) - 7 + (j % 3) - 1}L${LEFT + (c + n) * cw + 3} ${y(i) - 6 - (j % 2) * 2}`} />)}
    {year >= 0 && <><path className="mm-pencil" d={`M${LEFT - 9} ${top - 7}q4-22 38-21t34 20q-3 21-38 20t-32-22`} /><text className="mm-hand big" x={LEFT + 3 * cw - 1} y={top + 4}>{(year + 5) % 10}</text></>}
    {p.margin && <g className="mm-note"><g transform={`rotate(-5 ${nx} ${ny})`}>{note.map((l, i) => <text key={i} className="mm-hand" x={nx} y={ny + i * nh}>{l.t}</text>)}<path className="mm-pencil" d={`M${far ? nx - 96 : nx} ${ny + (note.length - 1) * nh + (far ? 14 : 10)}q34-6 ${far ? 96 : 72} 1`} /></g></g>}
    {p.rung && <g className="mm-ask"><text className="mm-hand q" x="414" y="66">?</text><path className="mm-pencil" d="M340 38q8-20 21-6t-10 19-17-11 14-23 28 7-2 32" /></g>}
    {p.goose && <Goose />}
  </g>;
}
/** The index is by hand, and he has it in his own order. A tick is one that's done. */
const Index = ({ x, spot }: { x: NonNullable<D['index']>; spot: Spot }) => <g className="mm-leaf">
  <path className="mm-shade" d="M10 12L470 8 474 612 12 610Z" /><path className="mm-paper" d="M0 2L458 0 461 599 230 602 2 600Z" /><path className="mm-rule" d={Array.from({ length: 15 }, (_, i) => `M0 ${66 + i * 36}h460`).join('')} /><path className="mm-red" d="M58 0V600" />
  <text className="mm-hand big" x="70" y="58">{x.you}</text>
  {x.list.map((l, i) => { const w = l.t.length > 38 ? { textLength: 360, lengthAdjust: 'spacingAndGlyphs' as const } : {}, y = 95 + i * 36; return <g key={i} className={l.done ? 'mm-did' : ''} {...(l.spot ? spot(l.spot) : {})}><rect className="mm-hit" x="60" y={y - 26} width="396" height="34" /><text className="mm-hand" x="88" y={y} {...w}>{l.t}</text>{l.done && <Tick x={30} y={y - 8} />}</g>; })}
  <g {...spot('index')}><rect className="mm-hit" x="60" y={95 + (x.list.length + 1) * 36 - 28} width="396" height="74" /><text className="mm-hand big" x="70" y={95 + (x.list.length + 1) * 36}>{x.lost}</text><text className="mm-hand" x="88" y={95 + (x.list.length + 2) * 36}>3, 11, 19, 40, 58</text></g>
  <text className="mm-hand" x="70" y={95 + (x.list.length + 3) * 36}>{`${x.barbers}, see ${x.lost.split(',')[0]}`}</text>
</g>;

/** The street through the window: whoever is still up, and then the milk, and then the morning. */
const Outside = ({ at, car }: { at: number; car?: boolean }) => { const up = [9, 8, 6, 4, 3, 2, 1, 1, 2, 4][at] ?? 1, lit = [[372, 128], [512, 150], [446, 116], [396, 160], [482, 128], [540, 128], [350, 160], [446, 150], [512, 118]]; return <g>
  <rect className={`mm-sky${at >= 9 ? ' day' : at >= 8 ? ' grey' : at >= 7 ? ' blue' : ''}`} x="330" y="16" width="240" height="190" />{at < 7 && <circle className="mm-moon" cx={352 + at * 30} cy={62 - at * 4} r="11" />}{at >= 9 && <circle className="mm-sun" cx="352" cy="112" r="17" />}
  <path className="mm-roofs" d="M330 206V104h34v-14h14v14h44V86l24-16 24 16v24h26V96h52v18h22v92Z" />{lit.map(([x, y], i) => <rect key={i} className={i < up ? 'mm-lit' : 'mm-unlit'} x={x} y={y} width="12" height="17" />)}
  {car && <g className="mm-car" transform="translate(-148 -42) scale(1.2)"><path d="M404 204v-15q0-7 9-8l20-3 15-17q3-4 9-4h36q7 0 11 5l12 16q18 2 18 13v13Z" /><path className="mm-lit" d="M447 178l11-14h16v14ZM480 178v-14h16l10 14Z" /><circle cx="430" cy="204" r="11" /><circle cx="508" cy="204" r="11" /><path className="mm-puff" d="M536 200q16-2 13-14t13-13" /></g>}
  <path className="mm-frame" d="M330 16H570V206H330ZM450 16V206M330 104H570" /><path className="mm-sill" d="M314 206H586L592 224H308Z" /><path className="mm-curtain" d="M306 4H352Q356 92 318 172H302ZM594 4H548Q544 92 582 172H598Z" /><path className="mm-fold" d="M318 10Q322 92 308 160M334 10Q338 80 320 150M582 10Q578 92 592 160M566 10Q562 80 580 150" />
</g>; };
const Lamp = ({ out }: { out: boolean }) => <g className={out ? 'mm-lamp out' : 'mm-lamp'}><path className="mm-foot" d="M66 300q0-20 48-20t48 20v10H66Z" /><path className="mm-stem" d="M114 284V196" /><ellipse className="mm-bulb" cx="114" cy="202" rx="62" ry="11" /><path className="mm-hood" d="M44 202Q56 122 92 118h44q36 4 48 84Q114 184 44 202Z" /><path className="mm-fold" d="M70 184Q80 140 98 130M158 184Q150 144 134 130" /></g>;
const Telephone = ({ off }: { off: boolean }) => <g><path className="mm-black" d="M704 316q2-22 20-34l14-30h70l14 30q18 12 20 34Z" /><circle className="mm-dial" cx="773" cy="288" r="21" />{Array.from({ length: 9 }, (_, i) => <circle key={i} className="mm-black" cx={773 + Math.cos(i * 0.62 - 2.3) * 14} cy={288 + Math.sin(i * 0.62 - 2.3) * 14} r="2.6" />)}
  {off ? <path className="mm-black" d="M640 334q-10-22 14-24 8 10 44 8t42-16q24-4 20 20-4 16-20 12-8-8-40-6t-40 12q-16 6-20-6Z" /> : <path className="mm-black" d="M706 254q-8-28 18-28h98q26 0 18 28l-24 2-8-12h-70l-8 12Z" />}<path className="mm-cord" d={off ? 'M700 318q-10 22 12 22t6-18 16-4 10 14' : 'M704 312q-20 4-16 16t18 2 16 8'} /></g>;
/** The other end of the line, as anybody would draw it who had been there: the chair, the typewriter, and what there is of supper. */
const FrontRoom = ({ p, worse, his }: { p?: PersonRef; worse?: boolean; his: boolean }) => <g className={`mm-inset${worse ? ' worse' : ''}`} transform="translate(640 100) rotate(2) scale(.79)">
  <path className="mm-shade" d="M10 10L334 14 330 246 8 240Z" /><path className="mm-edge" d="M0 4L326 0 324 232 3 236Z" /><path className="mm-room" d="M9 12L317 9 315 224 12 227Z" /><path className="mm-paperstripe" d={Array.from({ length: 12 }, (_, i) => `M${26 + i * 25} 12V170`).join('')} />
  <path className="mm-lampish" d="M262 40h36l12 34h-60ZM280 74v66" /><path className="mm-wing" d="M64 226V84q0-42 50-44h86q48 2 48 44v142Z" /><path className="mm-fold" d="M84 220V96q2-34 34-36M228 220V96q-2-34-34-36" />
  <Cut p={p} x={88} y={42} size={150} mood={worse ? 'uneasy' : 'warm'} />
  <path className="mm-black" d="M94 118q-14-4-12 14l8 40q4 16 18 10l2-10-10-6-6-30 8-8Z" />{his ? <path className="mm-blanket" d="M58 226q8-44 40-44h118q34 2 40 44Z" /> : <path className="mm-wing" d="M18 226v-40q2-26 28-26t26 26v40Z" />}
  <g className="mm-machine"><path d="M232 226v-34h12v-12h60v12h12v34Z" /><path className="mm-paper" d="M250 180v-34h46v34Z" /><path className="mm-far" d="M256 156h34M256 164h22" /></g><path className="mm-pan" d="M20 206h34v20H20ZM54 210h16M24 186h26v20H24ZM50 190h14" />
  <path className="mm-hatch" d="M9 12L60 12 12 100ZM315 224L240 226 316 150Z" />
</g>;
/** Unread, with the string off: as many as there are. */
const Unread = ({ n, tied }: { n: number; tied?: boolean }) => { const h = 26 + n * 15, y = 566; return <g><path className="mm-shade" d={`M712 ${y + 8}H894V${y - h + 4}H884Z`} /><path className="mm-paper" d={`M704 ${y}V${y - h}H882V${y}Z`} /><path className="mm-edges" d={Array.from({ length: Math.floor(h / 6) }, (_, i) => `M${704 + (i % 3) * 2} ${y - 4 - i * 6}H${882 - (i % 4) * 2}`).join('')} /><path className="mm-paper" d={`M704 ${y - h}L724 ${y - h - 74}H866L882 ${y - h}Z`} /><path className="mm-far" d={[0, 1, 2, 3].map((i) => `M${732 - i * 4} ${y - h - 58 + i * 14}h${116 + i * 6 - (i % 2) * 30}`).join('')} strokeDasharray="22 6 40 6 14 6" />{tied ? <path className="mm-string" d={`M793 ${y}V${y - h}L795 ${y - h - 74}M704 ${y - h + 2}L874 ${y - h - 40}`} /> : <path className="mm-string" d="M700 586q30-18 60 0t52-4 40 14 36-8" />}</g>; };
const Cup = ({ cold }: { cold: boolean }) => <g><ellipse className="mm-saucer" cx="790" cy="650" rx="74" ry="22" /><path className="mm-china" d="M746 606h88q-2 40-28 44h-32q-26-4-28-44ZM834 614q26-2 22 16t-30 12" /><ellipse className="mm-coffee" cx="790" cy="607" rx="43" ry="10" />{!cold && <path className="mm-steam" d="M776 594q-10-14 0-28t0-26M802 594q-10-14 0-28t0-26" />}</g>;
/** It gets shorter as he uses it, and it lies where nobody has typed. */
const Pencil = ({ used, spot, at }: { used: number; spot: Spot; at: string }) => { const n = Math.max(56, 210 - used * 26); return <g {...spot('pencil')}><g transform="translate(5 8)"><path className="mm-shade" transform={at} d={`M0 0L26-9H${n + 26}V9H26Z`} /></g><g transform={at}><path className="mm-black" d="M0 0l26-9v18Z" /><path className="mm-wooden" d="M9-3L26-9V9L9 3Z" /><path className="mm-stick" d={`M26-9H${n}V9H26Z`} /><path className="mm-tin" d={`M${n}-10h12V10h-12Z`} /><path className="mm-rub" d={`M${n + 12}-9h13q6 9 0 18h-13Z`} /></g></g>; };
const HEAP = [[4, 312, -9], [62, 330, 6], [-8, 392, 4], [58, 420, -7], [2, 474, 7], [60, 498, -4], [18, 540, -10], [40, 352, 11]] as const;
/** Everything that he has been through, where he left it. The top one is the last. */
const Heap = ({ pile, spot }: { pile: Page[]; spot: Spot }) => <g {...spot('pile')}>{pile.map((p, i) => { const [x, y, r] = HEAP[i % HEAP.length]; return <g key={p.n} transform={`translate(${x} ${y}) rotate(${r}) scale(.35)`}><Leaf p={p} far /></g>; })}{!pile.length && <path className="mm-hit" d="M10 330H190V600H10Z" />}</g>;
/** What came in the envelope: hats, and hats, and the one of the car, that isn't very good. */
const Hats = () => <><path className="mm-snap" d="M0 0H60V48H0Z" /><path className="mm-grey" d="M5 5H55V43H5Z" /><path className="mm-black" d="M10 43q2-16 10-16t10 16ZM30 43q2-18 11-18t11 18ZM13 25h14l-2-5h-9ZM33 23h15l-2-6h-10Z" /></>;
const TheCar = () => <><path className="mm-snap" d="M0 0H180V144H0Z" /><path className="mm-grey" d="M12 12H168V122H12Z" /><path className="mm-snap" d="M24 22H96V84H24Z" /><path className="mm-stripes" d="M108 22V84M114 22V84" /><path className="mm-black" d="M40 84V70q0-9 9-9h22q9 0 9 9v14Z" /><path className="mm-snap" d="M44 84q2-18 16-18t16 18Z" /><circle className="mm-snap" cx="60" cy="56" r="8" /><path className="mm-black" d="M46 116v-16l20-5 13-16h36l15 16 28 4v17Z" /><path className="mm-snap" d="M76 94l9-10h12v10ZM103 94V84h9l9 10Z" /><path className="mm-black" d="M80 93l14 7-3 5-15-7Z" /><circle className="mm-tyre" cx="68" cy="116" r="9" /><circle className="mm-tyre" cx="138" cy="116" r="9" /><path className="mm-fold" d="M12 116H168" /></>;
const Photos = ({ car, open, y, spot }: { car: boolean; open: boolean; y: number; spot: Spot }) => <g {...spot('photos')}>{[[-16, 0, 6], [-3, 34, 0], [8, 70, 2], [19, 106, 12]].slice(0, open ? 3 : 4).map(([r, x, z], i) => <g key={i} transform={`translate(${716 + x} ${y + z}) rotate(${r})`}>{i === 3 && car ? <g transform="scale(.33)"><TheCar /></g> : <Hats />}</g>)}{open && <g transform="translate(300 446) rotate(-4) scale(1.34)"><path className="mm-shade" d="M6 8H188V152H6Z" /><TheCar /></g>}</g>;
const Coat = ({ s }: { s: number }) => <path className="mm-coat" d={`M${s * 0.2} ${s * 1.07}Q${s * 0.5} ${s * 0.97} ${s * 0.8} ${s * 1.07}Q${s * 1.02} ${s * 1.12} ${s * 1.08} ${s * 1.5}L${s * 1.12} ${s * 2.4}H-${s * 0.12}L-${s * 0.08} ${s * 1.5}Q-${s * 0.02} ${s * 1.12} ${s * 0.2} ${s * 1.07}Z`} />;
/** Come down for a glass of water, and stopped where the light stops. */
const Down = ({ p }: { p?: PersonRef }) => <g transform="translate(662 70)"><path className="mm-gown" d="M34 236Q110 206 186 236Q246 254 250 380V640H-22V400Q-20 254 34 236Z" /><path className="mm-fold" d="M60 262q-10 120 2 330M150 262q14 120 4 330M106 250v80" /><Cut p={p} x={0} y={0} size={220} /><path className="mm-gown" d="M-10 372q-34-10-40-54l24-8q8 22 34 24Z" /><path className="mm-glass" d="M-66 268h40l-5 54h-30Z" /><path className="mm-water" d="M-63 288h34l-3 32h-28Z" /><path className="mm-skin" d="M-60 300q24-10 34 4t-6 18-28-6Z" /><path className="mm-dark" d="M104-30Q150 90 128 250Q116 420 150 640H270V-60Z" /><path className="mm-hatch" d="M70-20Q124 90 102 250Q90 420 118 640H270V-60Z" /></g>;

/** His own front step, with the light from the hall on it. */
const Step = ({ p, mood, hat, at }: { p?: PersonRef; mood?: Parameters<typeof Cut>[0]['mood']; hat: boolean; at: number }) => <svg className="vg-set mm-set" viewBox="0 0 900 700" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
  <Hatch /><rect className="mm-sky" width="900" height="700" /><circle className="mm-moon" cx={250 + at * 40} cy="128" r="20" /><path className="mm-roofs" d="M150 430V236h70v-34h24v34h70v-62l44-30 44 30v90h60V214h96v46h64V190h50v240Z" />{[[196, 270], [240, 300], [336, 236], [368, 280], [480, 262], [532, 300], [608, 246], [640, 300]].map(([x, y], i) => <rect key={i} className={(i * 3 + at) % 4 < 2 ? 'mm-lit' : 'mm-unlit'} x={x} y={y} width="18" height="26" />)}
  <path className="mm-waterline" d="M150 430H750V470H150ZM170 442h90M300 456h120M470 444h80M590 458h120" /><path className="mm-street" d="M150 470H750V700H150Z" /><path className="mm-post" d="M690 470V214q0-22-26-22" /><path className="mm-glow" d="M640 188h36l-6 28h-24Z" /><path className="mm-cone" d="M646 216L560 520H790L670 216Z" /><path className="mm-rail" d="M196 430V640M196 440L320 520V660M258 480V650" /><path className="mm-cone" d="M150 640H750L690 540H230Z" />
  <g transform="translate(296 112)"><Coat s={300} /><Cut p={p} x={0} y={0} size={300} mood={mood} hat={hat} /><path className="mm-black" d="M118 330l32 60 32-60 14 10-30 130h-34L104 340Z" />{hat && <g><path className="mm-hat" d="M66 82Q66 8 92-18Q118-34 150-16Q184-34 210-18Q234 8 236 82Z" /><path className="mm-band" d="M65 82Q150 112 236 82L234 46Q150 74 67 46Z" /><path className="mm-hat" d="M14 90Q20 62 66 72Q150 98 236 72Q282 62 288 90Q240 118 150 116Q60 118 14 90Z" /></g>}</g>
  <path className="mm-step" d="M120 640H780L840 700H60Z" />
  {hat ? <g transform="translate(486 470) rotate(-7)"><path className="mm-envelope" d="M0 0H150V96H0ZM0 0L75 54 150 0" /><path className="mm-skin" d="M-20 62q34-20 58-6 16 12-2 20-26 14-56 6ZM168 50q-34-16-54 0-14 12 4 20 24 10 52 2Z" /></g>
    : <g transform="translate(452 520)"><path className="mm-hat" d="M-132 22Q0 60 132 22Q112 4 84 0Q82-58 52-62Q0-46-52-62Q-82-58-84 0Q-112 4-132 22Z" /><path className="mm-band" d="M-84 0Q0 22 84 0V-18Q0 4-84-18Z" /><path className="mm-skin" d="M-140 30q14-30 44-22 20 8 6 24-22 18-50-2ZM140 30q-14-30-44-22-20 8-6 24 22 18 50-2Z" /><path className="mm-envelope" d="M66 30H176V92H66ZM66 30L121 66 176 30" /></g>}
  <path className="mm-jamb" d="M0 0H150V700H0ZM750 0H900V700H750ZM150 0H750V74H150Z" /><path className="mm-warm" d="M118 0H150V700H118ZM750 0H782V700H750ZM150 56H750V74H150Z" /><path className="mm-leafdoor" d="M0 60L96 26V700H0Z" /><path className="mm-fold" d="M14 110L80 90V330L14 344ZM14 390L80 380V640L14 660Z" /><circle className="mm-brass" cx="82" cy="398" r="9" /><path className="mm-hatch" d="M782 0H900V700H782Z" />
</svg>;
/** Lines cut with a knife, for wherever the light doesn't go. */
const Hatch = () => <defs><pattern id="mm-cut" width="9" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(38)"><path className="mm-cutline" d="M0 0V9" /></pattern></defs>;

const blank = (n: number, typed = ''): Page => ({ n, typed, how: '', margin: '' });
export const memoir: Drawing | undefined = ({ v, d: raw, spot }) => {
  const d = raw as unknown as D, end = v.end?.key, dawn = d.on === 'dawn' || !!end, at = dawn ? 9 : d.at; if (!d.pile) return null;
  if (d.door) return <Step p={v.beat?.who && v.refs[v.beat.who.id]} mood={v.beat?.who?.mood} hat={v.beat?.key === 'bell'} at={at} />;
  const used = d.pile.filter((p) => p.how !== 'left').length + (d.lost?.how ? 1 : 0), here = d.on === 'page' || d.on === 'done' || d.on === 'lost', top = d.sheet && here ? d.sheet.n : -1, done = [...d.pile, ...(d.lost ? [d.lost] : [])], heap = done.filter((p) => p.n !== top || d.on === 'page');
  const marked = done.filter((p) => p.how === 'struck' || p.how === 'mine'), last = (how: string) => done.filter((p) => p.how === how).pop(), shown = end === 'black' ? last('struck') : end === 'hand' ? last('mine') : end === 'truth' ? marked[marked.length - 1] : end === 'slept' ? done[done.length - 1] : undefined;
  // how much is typed on the page in front of you, which says how far a phone can bring it up
  const typed = d.on === 'title' || !d.sheet || d.on === 'lost' || d.sheet.alone ? 'title' : d.sheet.typed.length > 262 ? 'long' : wrap(d.sheet.typed, fits(d.sheet.typed).cols).length > 9 ? 'mid' : '';
  const centre = (): ReactNode => {
    if (end === 'burnt') return <g className="mm-clips">{[[60, 340, 20], [150, 400, -40], [250, 330, 70], [310, 420, 10], [120, 470, -15], [370, 350, 120]].map(([x, y, r], i) => <path key={i} transform={`translate(${x} ${y}) rotate(${r})`} d="M0 0h34a8 8 0 0 1 0 16H6a6 6 0 0 1 0-12h26" />)}</g>;
    if (end === 'wrote') return <Leaf p={blank(d.of)} bare />;
    if (end === 'shave') return <><g transform="translate(14 12) rotate(1.5)"><Leaf p={blank(2, OTHERS.slice(0, 200))} far /></g><Leaf p={blank(1, d.wrote ?? '')} bare /><path className="mm-pin" d="M220 10l10-16 10 16-6 6v22l-4 6-4-6V16Z" /></>;
    if (end === 'guest') return <Leaf p={blank(d.of - 1, d.wrote ?? '')} bare />;
    if (end) return shown ? <Leaf p={shown} black={end === 'black'} /> : <Leaf p={blank(1, d.title)} bare />;
    if (d.on === 'index' && d.index) return <Index x={d.index} spot={spot} />;
    if (d.on === 'last') return <Leaf p={blank(d.of)} bare />;
    if (d.on === 'title' || !d.sheet) return <Leaf p={blank(1, d.title)} ring bare />;
    return <Leaf p={d.sheet} fresh={d.on !== 'page'} ring={d.ring} spot={d.on === 'page' || d.on === 'lost' ? spot : undefined} foot={d.foot === 'see' ? `See also page ${d.see}.` : undefined} bare={d.on === 'lost'} />;
  };
  const spread = dawn && !end;
  return <div className={`mm-set${dawn ? ' dawn' : ''}`}><svg className="vg-set" viewBox="0 0 900 700" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <Hatch /><rect className="mm-wall" width="900" height="260" /><path className="mm-paperstripe" d={Array.from({ length: 23 }, (_, i) => `M${i * 40 + 6} 0V244`).join('')} />{!dawn && <ellipse className="mm-warmth" cx="130" cy="190" rx="210" ry="150" />}{!dawn && <path className="mm-hatch" d="M640 0H900V240H690ZM0 0H60L0 120Z" />}
    <Outside at={at} car={end === 'shave'} />
    <g className="mm-clock"><circle cx="748" cy="150" r="34" />{[[0, -23, 0], [23, 0, 0], [0, 23, 0], [-23, 0, 0]].map(([x, y], i) => <circle key={i} className="mm-black" cx={748 + x} cy={150 + y} r="2.5" />)}<path d="M748 150V126" /><path className="mm-hour" transform={`rotate(${((9 + at) % 12) * 30} 748 150)`} d="M748 150V133" /></g>
    <path className="mm-table" d="M40 240H860L960 700H-60Z" />
    {dawn ? <path className="mm-day" d="M334 240H566L690 700H250Z" /> : <><path className="mm-pool" d="M114 240Q470 226 700 300Q800 420 706 600Q640 690 420 700H20Q-10 560 10 400Q30 260 114 240Z" /><path className="mm-hatch" fillRule="evenodd" d="M0 240H900V700H0ZM114 240Q470 226 700 300Q800 420 706 600Q640 690 420 700H20Q-10 560 10 400Q30 260 114 240Z" /></>}
    <path className="mm-plank" d="M196 240L120 700M352 240L330 700M508 240L540 700M664 240L752 700" /><path className="mm-grain" d="M60 330q50 14 84 0M20 470q50-12 90 4M44 486q30-6 50 2M10 610q70-16 100 6M30 626q30-6 60 2M690 380q60 16 120 0M640 640q80-16 180 6M240 270q60 8 100-2" />
    <Lamp out={dawn && !!end} />
    {end === 'burnt' ? <g className="mm-stove"><path d="M664 60H884V566H664Z" /><path className="mm-black" d="M690 280H858V452H690Z" /><path className="mm-fire" d="M700 446q8-60 34-46 0-54 38-84 4 46 30 52 10-20 6-34 40 40 40 112Z" /><path className="mm-ash" d="M696 452q40-26 80-12t78-6v18Z" /><path d="M690 280L620 312V470L690 452ZM700 100h148v110H700Z" /><path className="mm-pan" d="M724 60V22h100v38Z" /></g>
      : <><g {...spot('phone')}><Telephone off={!!d.call} /></g><Unread n={end ? 0 : dawn ? 0 : d.left} tied={end !== undefined && end !== 'slept'} /></>}
    
    {spread ? null : <Heap pile={end === 'burnt' || end === 'novel' ? [] : heap.filter((p) => p !== shown)} spot={spot} />}
    {spread ? <g>{done.map((p, i) => { const n = done.length, row = n > 4 ? Math.ceil(n / 2) : n, r = Math.floor(i / row), c = i % row; return <g key={p.n} transform={`translate(${190 + (c - (row - 1) / 2) * (n > 4 ? 172 : 176) + 168 + (r ? 30 : 0)} ${r ? 432 : n > 4 ? 248 : 300}) rotate(${((i * 5) % 9) - 4}) scale(${n > 4 ? 0.36 : 0.4})`}><Leaf p={p} far /></g>; })}</g>
      : <g className={!end && d.on !== 'index' ? `mm-zoom ${typed}` : undefined}><g className="mm-front" transform={end === 'shave' ? 'translate(214 246) rotate(-2.5)' : d.on === 'done' || end ? 'translate(214 150) rotate(-2.5)' : 'translate(226 132) rotate(-.8)'}>{d.foot === 'stuck' && <g transform="translate(22 14) rotate(2)"><Leaf p={blank(d.see, OTHERS.slice(0, 180))} far /></g>}{centre()}
        {(end === 'wrote' || end === 'hand') && d.wrote && <g>{wrap(d.wrote, 19).map((l, i) => <text key={i} className="mm-hand last" x="44" y={170 + i * 54}>{l.t}</text>)}</g>}
        {end === 'novel' && <path className="mm-string" d="M228 0V600M0 300H460M228 300q-44-46-52-10t52 10q44-46 54-8t-54 8l-22 44M228 300l30 40" />}</g></g>}
    {d.photos && !dawn && !d.house && <Photos car={d.photos === 'car'} open={d.photos === 'car' && d.on === 'lost' && !d.call} y={566 - 26 - d.left * 15 - 66} spot={spot} />}
    {d.foot === 'spoon' && <path className="mm-spoon" d="M560 420q34-26 52 2t-22 42q-16 6-24 0L470 566l-10-10 96-104q-8-18 4-32Z" />}{d.foot === 'stuck' && <path className="mm-knife" d="M700 330L540 402q-14 8-6 18l182-56ZM700 328l96-44q18-2 14 18l-94 60Z" />}
    {d.foot === 'floor' && <g>{[[560, 560, 24, 1], [90, 600, -30, 2], [420, 610, 12, 3]].map(([x, y, r, n]) => <g key={n} transform={`translate(${x} ${y}) rotate(${r}) scale(.3)`}><Leaf p={blank(n * 31, OTHERS.slice(n * 9, n * 9 + 150))} far /></g>)}</g>}
    {end === 'slept' && <g className="mm-asleep"><path className="mm-cushion" d="M300 520q-20-70 40-78h220q70 4 50 80 0 70-60 74H350q-54-8-50-76Z" /><path className="mm-fold" d="M330 470q120 24 250 0M330 566q120-20 250 4" /><g transform="translate(332 596) rotate(-84)"><Cut p={v.refs[v.self.id]} x={0} y={0} size={250} mood="calm" /></g><path className="mm-coat" d="M604 420Q760 430 900 520V700H640Q560 560 604 420Z" /></g>}
    {!end && <g className={`mm-pen ${typed}`}><Pencil used={used} spot={spot} at={dawn ? 'translate(24 566) rotate(-14)' : d.foot === 'see' ? 'translate(240 226) rotate(-7)' : d.sheet?.margin && d.on === 'done' ? 'translate(262 676) rotate(-4)' : d.on === 'index' ? 'translate(652 640) rotate(-177)' : d.on === 'last' ? 'translate(676 676) rotate(-160)' : 'translate(664 690) rotate(-98)'} /></g>}{!d.house && <Cup cold={d.at >= 2} />}
    {d.call && <><path className="mm-cord wire" d="M742 334q34 6 30-14" /><FrontRoom p={v.refs[d.call.id]} worse={d.call.worse} his={d.call.id === v.beat?.who?.id && v.beat?.key !== 'sleepy'} /></>}
    {d.house && <Down p={v.refs[d.house.id]} />}
  </svg></div>;
};
