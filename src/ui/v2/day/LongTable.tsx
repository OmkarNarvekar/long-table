// The long table, from above: the player at the head, and a chair for everybody who is waiting for him, the soonest to run out nearest to
// his hand. A boy has the step outside his own door. Nothing is written on it: a face says who, an envelope says that he wants something
// (a red one can't wait), and pointing at him says the rest. The drawing is in the page's own pixels, and stands on its end on a phone.
import { useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import type { tableView } from '../../../sim/v2/day/table';
import type { PersonRef } from '../../../sim/viewtypes';
import { cap1, Hover, Portrait, typo } from '../../components';

export type TableView = NonNullable<ReturnType<typeof tableView>>;
export type Chair = TableView['chairs'][number];
/** Who is in each chair. `null` is one that somebody has just got up from. */
export type Seats = (Chair | null | undefined)[];
export type Refs = Record<number, PersonRef>;

const rnd = (s: number) => { let r = (s * 7919 + 11) % 2147483647; return () => (r = (r * 16807) % 2147483647) / 2147483647; };
/** The fewest chairs that a table of his size has round it. */
const LEAST = [4, 4, 8, 12] as const;
const FACE = { w: 56, h: 67 }, HEAD = { w: 76, h: 91 };

interface Spot { u: number; v: number; side: -1 | 1 }
interface Plan { U: number; V: number; tall: boolean; head: { u: number; v: number }; spots: Spot[]; a: number; b: number; half: number; over: number }
/** `u` runs down the table from his chair and `v` across it. On a phone the room is turned, so that it runs down the page. */
function plan(w: number, n: number, size: number): Plan {
  const tall = w < 820, V = tall ? Math.min(w, 460) : 404, places = Math.max(LEAST[size], n), v0 = V / 2, half = size === 3 ? 58 : size === 2 ? 62 : 66;
  if (size === 0) {
    // the step: rows of them, down towards the road
    const wide = tall ? V : Math.min(w, 820), each = tall ? 4 : 6, rows = Math.max(1, Math.ceil(places / each)), pitch = Math.min(112, (wide - 24) / each), U = 236 + rows * 100 + (tall ? 40 : 66);
    const spots = Array.from({ length: Math.max(places, rows * each) }, (_, i): Spot => { const row = Math.floor(i / each), k = i % each, out = Math.floor(k / 2) + 0.5, side = k % 2 ? 1 : -1; return { u: 208 + row * 100, v: (tall ? V : w) / 2 + side * out * pitch, side }; }).slice(0, places);
    return { U, V: tall ? V : w, tall: true, head: { u: 92, v: (tall ? V : w) / 2 }, spots, a: 0, b: 0, half: wide / 2, over: 0 };
  }
  const margin = tall ? 60 : 96, first = tall ? 190 : 214, least = tall ? 84 : 76, room = tall ? Infinity : w - first - margin, most = Math.max(1, Math.floor(room / least)), cols = Math.min(most, Math.ceil(places / 2));
  const pitch = tall ? 88 : Math.min(size === 3 ? 138 : 118, room / cols), long = 78 + cols * pitch, U = tall ? first + cols * pitch + margin - 20 : w, off = tall ? 0 : Math.max(0, (w - (first - 60 + cols * pitch + 60)) / 2 - 24);
  const reach = tall ? Math.min(half + 66, V / 2 - 34) : half + 62, spots = Array.from({ length: cols * 2 }, (_, i): Spot => ({ u: off + first + (Math.floor(i / 2) + 0.12) * pitch, v: v0 + (i % 2 ? 1 : -1) * reach, side: i % 2 ? 1 : -1 }));
  return { U, V, tall, head: { u: off + 62, v: v0 }, spots, a: off + 118, b: off + 118 + long, half: tall ? Math.min(half, V / 2 - 96) : half, over: Math.max(0, n - cols * 2) };
}

const Hat = ({ u, v, r = 0, c = 'var(--pic-soot)', s = 1 }: { u: number; v: number; r?: number; c?: string; s?: number }) => (
  <g transform={`translate(${u} ${v}) rotate(${r}) scale(${s})`}><ellipse rx={23} ry={19} fill={c} stroke="var(--pic-line)" /><ellipse rx={13} ry={11} fill={c} stroke="var(--pic-line)" /><path d="M-13-2q13 6 26 0" fill="none" stroke="var(--pic-line)" strokeWidth={5} opacity={0.6} /><path d="M-8 0H8" stroke="var(--pic-line)" strokeWidth={2} /></g>
);
/** From above: a seat, and the rail of the back behind it. One that has been left is pushed out from the table. */
const Seat = ({ s, big, gone }: { s: { u: number; v: number; side: number; turn?: number }; big?: boolean; gone?: boolean }) => (
  <g transform={`translate(${s.u} ${s.v + (gone ? s.side * 5 : 0)}) rotate(${(s.turn ?? (s.side < 0 ? 0 : 180)) + (gone ? 9 * s.side : 0)}) scale(${big ? 1.36 : 1})`}>
    <rect x={-31} y={-26} width={62} height={56} rx={9} fill="var(--pic-black)" opacity={0.5} transform="translate(4 6)" />
    <rect x={-31} y={-26} width={62} height={56} rx={9} fill={big ? 'var(--pic-red)' : 'var(--pic-wood)'} stroke="var(--pic-black)" strokeWidth={2} />
    {!big && <path d="M-22-14H22M-22-4H22M-22 6H22M-22 16H22" stroke="var(--pic-black)" opacity={0.28} strokeWidth={2} />}
    <path d="M-36-20Q0-50 36-20" fill="none" stroke="var(--pic-black)" strokeWidth={13} strokeLinecap="round" /><path d="M-36-20Q0-50 36-20" fill="none" stroke={big ? 'var(--pic-gold)' : 'var(--pic-wood-2)'} strokeWidth={8} strokeLinecap="round" />
  </g>
);
const Letter = ({ u, v, r, soon }: { u: number; v: number; r: number; soon: boolean }) => <g transform={`translate(${u} ${v}) rotate(${r})`}><rect x={-14} y={-9} width={28} height={18} fill="var(--pic-black)" opacity={0.4} transform="translate(2 3)" /><rect x={-14} y={-9} width={28} height={18} fill={soon ? 'var(--pic-hot)' : 'var(--pic-cloth)'} stroke="var(--pic-black)" /><path d="M-14-9 0 2 14-9" fill="none" stroke="var(--pic-black)" /></g>;
const Glass = ({ u, v, c = 'var(--pic-gold)' }: { u: number; v: number; c?: string }) => <g transform={`translate(${u} ${v})`}><circle r={8} fill="var(--pic-black)" opacity={0.4} cx={2} cy={3} /><circle r={7.5} fill={c} stroke="var(--pic-sand)" strokeWidth={1.6} /><path d="M-3-3q2-2 5-1" stroke="var(--pic-white)" fill="none" /></g>;
const Tray = ({ u, v }: { u: number; v: number }) => <g transform={`translate(${u} ${v})`}><circle r={13} fill="var(--pic-coal)" stroke="var(--pic-ash)" strokeWidth={2} /><circle r={7} fill="var(--pic-shadow)" /><path d="M2 1 22-9" stroke="var(--pic-brick)" strokeWidth={5} strokeLinecap="round" /><circle cx={2} cy={1} r={2.6} fill="var(--pic-hot)" className="ember" /></g>;
const Notes = ({ u, v }: { u: number; v: number }) => <g transform={`translate(${u} ${v}) rotate(-14)`}>{[0, 1, 2].map((k) => <g key={k} transform={`translate(${k} ${-k * 3})`}><rect x={-17} y={-9} width={34} height={18} fill="var(--pic-green)" stroke="var(--pic-black)" /><circle r={4} fill="none" stroke="var(--pic-black)" /></g>)}<rect x={-4} y={-15} width={7} height={18} fill="var(--pic-cloth)" stroke="var(--pic-black)" /></g>;
const Cards = ({ u, v, r }: { u: number; v: number; r: number }) => <g transform={`translate(${u} ${v}) rotate(${r})`}>{[-18, -4, 10].map((k, i) => <rect key={k} x={-6} y={-9} width={12} height={18} rx={1.5} fill={i === 1 ? 'var(--pic-red)' : 'var(--pic-cloth)'} stroke="var(--pic-black)" transform={`translate(${k * 0.7} 0) rotate(${k})`} />)}</g>;
/** The lamp over the table, seen from the ceiling. */
const Lamp = ({ u, v }: { u: number; v: number }) => <g transform={`translate(${u} ${v})`}><circle r={24} fill="var(--pic-green)" stroke="var(--pic-black)" strokeWidth={2} /><circle r={24} fill="none" stroke="var(--pic-lamp)" strokeWidth={1.5} strokeDasharray="1 7" /><circle r={13} fill="var(--pic-coal)" /><circle r={5} fill="var(--pic-lamp)" /></g>;

/** A room at night: boards, a cloth on the floor, a table with a lamp over it, and a door that is a long way off. */
function Room({ p, size, chairs, year, inside }: { p: Plan; size: number; chairs: Seats; year: number; inside: boolean }) {
  const q = rnd(size * 31 + 5), { U, V, a, b, half, head, spots } = p, v0 = V / 2, mid = (a + b) / 2, lamps = size === 3 && b - a > 520 ? [a + (b - a) * 0.24, a + (b - a) * 0.76] : [mid], hats = year < 1964;
  const boards = Math.ceil(V / 34);
  return (
    <>
      <rect width={U} height={V} fill={inside ? 'var(--pic-roof)' : 'var(--pic-soot)'} />
      {Array.from({ length: boards }, (_, i) => <g key={i}><path d={`M0 ${i * 34}H${U}`} stroke="var(--pic-coal)" strokeWidth={2} />{Array.from({ length: Math.ceil(U / 260) }, (_, k) => <path key={k} d={`M${k * 260 + q() * 220} ${i * 34}v34`} stroke="var(--pic-coal)" strokeWidth={2} />)}</g>)}
      {/* the door at the far end, and what comes in under it */}
      <path d={`M${U} ${v0 - 40}L${U - 74} ${v0 - 62}V${v0 + 62}L${U} ${v0 + 40}Z`} fill="var(--pic-lamp)" opacity={0.12} /><rect x={U - 9} y={v0 - 44} width={9} height={88} fill="var(--pic-lamp)" opacity={0.85} /><path d={`M${U - 6} ${v0 - 44}V${v0 + 44}`} stroke="var(--pic-wood)" strokeWidth={5} strokeDasharray="38 12" />
      {size >= 2 && <g><rect x={a - 74} y={v0 - half - 86} width={b - a + 122} height={half * 2 + 172} fill="var(--pic-red)" opacity={0.42} /><rect x={a - 64} y={v0 - half - 76} width={b - a + 102} height={half * 2 + 152} fill="none" stroke="var(--pic-gold)" opacity={0.4} strokeWidth={2} /><rect x={a - 57} y={v0 - half - 69} width={b - a + 88} height={half * 2 + 138} fill="none" stroke="var(--pic-gold)" opacity={0.25} strokeDasharray="7 7" /></g>}
      {lamps.map((u) => <g key={u}><ellipse cx={u} cy={v0} rx={(b - a) / (lamps.length * 1.55) + 96} ry={V * 0.49} fill="var(--pic-lamp)" opacity={0.09} /><ellipse cx={u} cy={v0} rx={(b - a) / (lamps.length * 2) + 40} ry={half + 74} fill="var(--pic-lamp)" opacity={0.1} /></g>)}
      <Seat s={{ u: head.u, v: v0, side: -1, turn: -90 }} big />
      {spots.map((s, i) => <Seat key={i} s={s} gone={chairs[i] === null} />)}
      {/* the table */}
      <rect x={a + 5} y={v0 - half + 9} width={b - a} height={half * 2} rx={size === 1 ? 30 : 14} fill="var(--pic-black)" opacity={0.6} />
      <rect x={a} y={v0 - half} width={b - a} height={half * 2} rx={size === 1 ? 30 : 14} fill="var(--pic-wood)" stroke="var(--pic-black)" strokeWidth={2} />
      {size === 1 ? <g><rect x={a + 9} y={v0 - half + 9} width={b - a - 18} height={half * 2 - 18} rx={22} fill="var(--pic-sand)" /><g stroke="var(--pic-red)" opacity={0.5} strokeWidth={5}>{Array.from({ length: Math.floor((b - a - 40) / 26) + 1 }, (_, i) => <path key={i} d={`M${a + 20 + i * 26} ${v0 - half + 9}V${v0 + half - 9}`} />)}{Array.from({ length: Math.floor((half * 2 - 36) / 26) + 1 }, (_, i) => <path key={i} d={`M${a + 9} ${v0 - half + 18 + i * 26}H${b - 9}`} />)}</g></g>
        : <g><rect x={a + 8} y={v0 - half + 8} width={b - a - 16} height={half * 2 - 16} rx={8} fill="none" stroke="var(--pic-wood-2)" strokeWidth={2} />{Array.from({ length: Math.round((b - a) / 26) }, (_, i) => { const u = a + 24 + q() * (b - a - 130), v = v0 - half + 16 + q() * (half * 2 - 32); return <path key={i} d={`M${u} ${v}q${20 + q() * 20} ${q() * 6 - 3} ${50 + q() * 44} 0`} fill="none" stroke="var(--pic-black)" opacity={0.3} strokeWidth={1.5} />; })}</g>}
      {lamps.map((u) => <ellipse key={u} cx={u} cy={v0} rx={(b - a) / (lamps.length * 2.4)} ry={half - 6} fill="var(--pic-glow)" opacity={0.13} />)}
      {/* his end of it */}
      <Tray u={a + 26} v={v0 - half + 26} /><Glass u={a + 28} v={v0 + half - 24} />{size >= 2 && <Notes u={a + 58} v={v0 + half - 30} />}{hats && size >= 2 && <Hat u={a + 66} v={v0 - half + 30} r={24} s={0.86} />}
      {chairs.map((c, i) => { const s = spots[i]; if (!s) return null; const v = v0 + s.side * (half - 20); return <g key={i}>{c ? <Letter u={s.u + 3} v={v} r={s.side * (i % 3 ? -6 : 5)} soon={c.soon} /> : i % 3 === 0 && size !== 1 && <Glass u={s.u} v={v} c="var(--pic-shadow)" />}</g>; })}
      {size === 3 && chairs.length < 5 && <Cards u={b - 74} v={v0 + 6} r={12} />}
      {lamps.map((u) => <Lamp key={u} u={u} v={v0} />)}
      {/* the ones who stand by the door */}
      {Array.from({ length: Math.min(p.over || (size === 3 ? 2 : size === 2 ? 1 : 0), 6) }, (_, i) => <g key={i} transform={`translate(${U - 32 - (i > 1 ? 34 : 0)} ${v0 + (i % 2 ? 1 : -1) * (66 + (i > 3 ? 40 : 0))})`}><ellipse rx={15} ry={24} fill="var(--pic-black)" />{hats ? <Hat u={0} v={0} r={90} s={0.8} c="var(--pic-coal)" /> : <circle r={11} fill="var(--pic-shadow)" />}</g>)}
    </>
  );
}

/** His own front step, from the window over it: the door, the steps, the pavement and the road. */
function Step({ p, chairs, year }: { p: Plan; chairs: Seats; year: number }) {
  const { U, V: W, spots, half } = p, c = W / 2, l = c - half, r = c + half, q = rnd(9), rows = Math.max(...spots.map((s) => s.u)) + 58, road = U - 34;
  return (
    <>
      <rect width={W} height={U} fill="var(--pic-roof)" />
      {/* the pavement, in slabs */}
      {Array.from({ length: Math.ceil(W / 92) + 1 }, (_, i) => Array.from({ length: Math.ceil(U / 70) }, (_, k) => <rect key={`${i}.${k}`} x={i * 92 - (k % 2) * 46 + 1} y={40 + k * 70} width={90} height={68} fill={q() < 0.2 ? 'var(--pic-coal)' : 'var(--pic-shadow)'} opacity={0.5} />))}
      {/* the light from the lamp, and from the hall */}
      <ellipse cx={c} cy={rows - 40} rx={Math.min(W * 0.5, half + 90)} ry={rows * 0.52} fill="var(--pic-lamp)" opacity={0.1} />
      {/* the wall of the house, and the door standing open */}
      <rect width={W} height={40} fill="var(--pic-brick)" /><rect width={W} height={40} fill="var(--pic-black)" opacity={0.45} />
      {Array.from({ length: Math.ceil(W / 30) }, (_, i) => <path key={i} d={`M${i * 30} 0V20M${i * 30 + 15} 20V40`} stroke="var(--pic-soot)" strokeWidth={2} />)}<path d={`M0 20H${W}M0 40H${W}`} stroke="var(--pic-soot)" strokeWidth={2} />
      <rect x={c - 54} y={0} width={108} height={42} fill="var(--pic-lamp)" /><path d={`M${c - 54} 42L${c - 92} 150H${c + 92}L${c + 54} 42Z`} fill="var(--pic-lamp)" opacity={0.16} /><rect x={c - 60} y={0} width={7} height={44} fill="var(--pic-wood-2)" /><path d={`M${c + 54} 40l30 44 7-5-30-44z`} fill="var(--pic-wood-2)" stroke="var(--pic-black)" />
      {/* the steps, wider as they come down */}
      <rect x={c - 104} y={42} width={208} height={106} fill="var(--pic-stone)" opacity={0.55} stroke="var(--pic-black)" strokeWidth={2} />
      {Array.from({ length: Math.ceil((rows - 148) / 100) }, (_, i) => { const y = 148 + i * 100, e = i * 10; return <g key={i}><rect x={Math.max(4, l + 6 - e)} y={y} width={Math.min(W - 8, r - l - 12 + e * 2)} height={100} fill="var(--pic-ash)" opacity={0.42 - i * 0.07} stroke="var(--pic-black)" strokeWidth={2} /><path d={`M${Math.max(4, l + 6 - e)} ${y + 94}H${Math.min(W - 4, r - 6 + e)}`} stroke="var(--pic-black)" strokeWidth={6} opacity={0.4} /></g>; })}
      <path d={`M${c - 98} 62L${c - 98} 142M${c + 98} 62V142`} stroke="var(--pic-black)" strokeWidth={7} strokeLinecap="round" />{[-98, 98].map((x) => [62, 88, 114, 140].map((y) => <circle key={`${x}${y}`} cx={c + x} cy={y} r={5} fill="var(--pic-line)" stroke="var(--pic-black)" />))}
      {/* the road */}
      <rect y={road - 9} width={W} height={9} fill="var(--pic-stone)" /><rect y={road} width={W} height={60} fill="var(--pic-black)" />
      {year < 1970 && W - half * 2 > 180 && <g stroke="var(--pic-cloth)" strokeWidth={2} fill="none" opacity={0.4} transform={`translate(${c + half + 26} ${rows - 170}) rotate(7)`}><path d="M0 0h34v34H0zM0 34h34v34H0zM-17 68h34v34h-34zM17 68h34v34H17zM0 102h34v34H0z" /></g>}
      {[0, 1, 2].map((k) => <g key={k}><circle cx={c - 74 + (k % 2) * 8} cy={62 + k * 17} r={7} fill="var(--pic-cloth)" stroke="var(--pic-black)" /><circle cx={c - 74 + (k % 2) * 8} cy={62 + k * 17} r={3} fill="var(--pic-ash)" /></g>)}
      <Cards u={c + 74} v={122} r={-18} />
      {W - half * 2 > 180 && <g transform={`translate(${c - half - 60} ${rows - 60})`}><circle r={26} fill="var(--pic-black)" /><circle r={21} fill="var(--pic-shadow)" /><circle r={21} fill="none" stroke="var(--pic-line)" strokeWidth={3} strokeDasharray="4 5" /><path d="M-26 6q-20 16-34 8t-16 10" fill="none" stroke="var(--pic-line)" strokeWidth={3} /></g>}
      {spots.map((s, i) => <g key={i}>{!chairs[i] && <g transform={`translate(${s.v} ${s.u}) rotate(${chairs[i] === null ? 16 : -7})`} opacity={0.75}><rect x={-21} y={-15} width={42} height={30} fill="var(--pic-sand)" stroke="var(--pic-black)" /><path d="M-15-8H15M-15-1H-2M-15 5H-2M4-1H15V9H4z" stroke="var(--pic-shadow)" strokeWidth={2} fill="none" /></g>}{chairs[i] && <><rect x={s.v - 27} y={s.u - 28} width={62} height={70} fill="var(--pic-black)" opacity={0.4} /><Letter u={s.v + 20} v={s.u + 42} r={-8} soon={chairs[i]!.soon} /></>}</g>)}
    </>
  );
}

/** Somebody who isn't one person: the city, the street, a stranger. */
const Nobody = ({ c }: { c: Chair }) => (
  <svg viewBox="0 0 56 67" width={56} height={67} aria-hidden="true"><rect width={56} height={67} fill="var(--pic-sand)" />
    {c.desk === 'town' || c.key === 'robbed' ? <g fill="none" stroke="var(--pic-black)"><path d="M9 12h38v44H9z" fill="var(--pic-cloth)" strokeWidth={2} /><path d="M14 18h28M14 23h28" strokeWidth={3} /><path d="M14 30h12M14 35h12M14 40h12M14 45h28M14 50h20M31 30h11v10H31z" strokeWidth={1.6} /></g>
      : <g fill="var(--pic-black)"><path d="M5 67q2-22 15-26l8 5 8-5q13 4 15 26z" /><ellipse cx={28} cy={29} rx={10} ry={13} /><path d="M10 24q18-7 36 0l-7-4-2-11q-9-4-18 0l-2 11z" /></g>}
  </svg>
);

export function LongTable({ v, refs, chairs, on, onPick }: { v: TableView; refs: Refs; chairs: Seats; on?: string; onPick: (c: Chair) => void }) {
  const box = useRef<HTMLDivElement>(null), [w, setW] = useState(0);
  useLayoutEffect(() => { const el = box.current!; const see = () => setW(Math.round(el.clientWidth)); see(); const o = new ResizeObserver(see); o.observe(el); return () => o.disconnect(); }, []);
  const p = plan(w || 1100, chairs.length, v.size), step = v.size === 0, W = p.tall ? p.V : p.U, H = p.tall ? p.U : p.V;
  const at = (s: { u: number; v: number }) => ({ left: p.tall ? s.v : s.u, top: p.tall ? s.u : s.v });
  const you = refs[v.you.who], late = chairs.slice(p.spots.length).filter((c): c is Chair => !!c), n = chairs.filter(Boolean).length;
  const face = (c: Chair): ReactNode => { const r = c.who === undefined ? undefined : refs[c.who]; return r ? <Portrait p={r} size={FACE.w} /> : <Nobody c={c} />; };
  return (
    <div className={`lt-room night${step ? ' step' : ''}`} ref={box} role="group" aria-label={n ? `${n} waiting on you` : 'Nobody is waiting on you'}>
      <div className="lt-floor" style={{ width: W, height: H }}>
        {w > 0 && <>
          <svg viewBox={`0 0 ${W} ${H}`} width={W} height={H} aria-hidden="true">{step ? <Step p={p} chairs={chairs} year={v.year} /> : <g transform={p.tall ? `translate(${W} 0) rotate(90)` : undefined}><Room p={p} size={v.size} chairs={chairs} year={v.year} inside={v.inside} /></g>}</svg>
          {you && <span className="lt-face you" style={{ ...at(p.head), width: HEAD.w, height: HEAD.h }}><Portrait p={you} size={HEAD.w} /></span>}
          {chairs.map((c, i) => c && p.spots[i] && (
            <span key={c.key} className="lt-face" style={{ ...at(p.spots[i]), width: FACE.w, height: FACE.h }}>
              <Hover className="lt-tip" tip={<><h5>{typo(c.name)}</h5><div>{typo(c.text)}</div>{(c.when || c.tie) && <div className={c.soon ? 'blood' : 'muted'}>{[c.when, c.tie && cap1(c.tie)].filter(Boolean).join('. ')}.</div>}</>}>
                <button type="button" className={`${c.soon ? 'soon' : ''}${on === c.key ? ' on' : ''}`} aria-pressed={on === c.key} aria-label={`${c.name}. ${c.text}${c.when ? `. ${c.when}` : ''}`} onClick={() => onPick(c)}>{face(c)}</button>
              </Hover>
            </span>
          ))}
          {late.length > 0 && <span className="lt-face door" style={{ left: W - 84, top: H / 2 - 66, width: 76, height: 132 }}><Hover className="lt-tip" tip={<div>{late.length === 1 ? 'One more' : `${late.length} more`} by the door. There isn’t a chair.</div>}><button type="button" aria-label={`${late.length} more by the door`} onClick={() => onPick(late[0])} /></Hover></span>}
        </>}
      </div>
    </div>
  );
}
