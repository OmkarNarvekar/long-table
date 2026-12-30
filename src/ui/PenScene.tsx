// The two pictures of the Yard page while the player is inside: the prison cut open so that you can see into every room, and the
// yard itself with everybody standing where they stand. Flat colour and no portraits. Both keep their own colours, day or night.
import type { ReactElement } from 'react';
import type { HourView, PenView } from '../sim/pen/view';
import type { PlaceView } from '../sim/view3';
import type { Role } from '../sim/pen/people';
import type { CrewKey, Spot } from '../sim/pen/types';

export const CREW: Record<CrewKey, string> = { me: '#f4ecd8', a: '#8c3b2f', b: '#2f5470', c: '#4c6138' };
const HAIR = ['#33241a', '#1d1a18', '#6b4a2b', '#7c4a2a', '#8b8478', '#2a2220'], SKIN = ['#d2a27c', '#c7946c', '#dcb08c'];
interface Look { b: string; l: string; h: string; cap?: boolean; hat?: boolean; robe?: boolean; chef?: boolean; glass?: boolean; fat?: boolean; coat?: boolean }

/** One man, standing with his feet at the origin, about 55 units high. */
function Man({ k: L, s = SKIN[0] }: { k: Look; s?: string }) {
  const w = L.fat ? 11 : 8.5, ink = '#1b1512';
  return (
    <>
      {L.robe ? <path d={`M${-w} -38L${w} -38L${w + 4} 0L${-w - 4} 0Z`} fill={L.b} /> : <>
        <path d={`M${-w + 1} -20H-1V0H${-w - 1}Z M1 -20H${w - 1}L${w + 1} 0H2Z`} fill={L.l} />
        <path d={`M${-w} -36Q0 -41 ${w} -36L${w} ${L.coat ? -10 : -17}H${-w}Z`} fill={L.b} stroke={ink} strokeWidth=".8" /></>}
      <path d={`M${w - 1} -35L${w + 4} -24L${w + 5} -18M${-w + 1} -35L${-w - 3} -19`} stroke={L.b} strokeWidth="4.5" fill="none" />
      <circle cx={w + 5.5} cy="-17" r="2.3" fill={s} /><circle cx={-w - 3} cy="-17" r="2.3" fill={s} />
      {L.chef && <path d={`M${-w + 2} -32H${w - 2}V-10H${-w + 2}Z`} fill="#d9d2c0" />}
      {L.robe && <rect x="-2" y="-40" width="5" height="2.5" fill="#fff" />}
      <ellipse cx="1" cy="-46" rx={L.fat ? 6.8 : 5.6} ry="7" fill={s} /><path d="M6 -47L8.6 -44.5L6 -44Z" fill={s} /><circle cx="3.6" cy="-47.2" r=".8" fill={ink} />
      {L.chef ? <path d="M-6 -50H7V-55Q11 -61 4 -62Q0 -66 -4 -62Q-10 -61 -6 -55Z" fill="#f7f3ea" />
        : L.cap ? <path d="M-6 -49H11V-51H7V-56H-7Z" fill={L.h} />
          : L.hat ? <path d="M-11 -49H13V-51.5H8L7 -58H-6L-7 -51.5H-11Z" fill="#1f1b17" />
            : <path d="M-6 -45Q-8 -55 1 -54.5Q7 -54 6.5 -49.5Q0 -50 -2.5 -45Z" fill={L.h} />}
      {L.glass && <circle cx="3.8" cy="-47" r="2.4" fill="none" stroke="#111" strokeWidth=".8" />}
    </>
  );
}

// ---------------------------------------------------------------- the prison, cut open

export type Where = Role | 'cell' | 'showers' | 'visiting' | 'wall';
/** Which picture is which of the prison's own places. The yard has a drawing to itself. */
export const ROOM_OF: Record<string, Where> = { yard: 'wall', block: 'cell', chapel: 'priest', library: 'clerk', infirmary: 'medic', mess: 'cook', commissary: 'store', laundry: 'laundry', shop: 'guard', showers: 'showers', visiting: 'visiting' };
type Room = Exclude<Where, 'wall'>;
const ROOMS: [Room, string, string][] = [
  ['cell', 'Your cell', '#5a5140'], ['priest', 'The chapel', '#4b4c5c'], ['clerk', 'The library', '#59452f'], ['medic', 'The infirmary', '#53625c'],
  ['cook', 'The kitchen', '#6b5334'], ['store', 'The commissary', '#4d4a3a'], ['laundry', 'The laundry', '#445a5b'], ['guard', 'The dock', '#3e474c'],
  ['showers', 'The showers', '#4f6264'], ['visiting', 'The visiting room', '#5f5747'],
];
const N = (n: number) => Array.from({ length: n }, (_, i) => i);
const PROPS: Record<Room, ReactElement> = {
  showers: <>{N(7).map((i) => <path key={i} d={`M${i * 27} 19V95`} stroke="#42534f" strokeWidth="1" />)}{N(3).map((i) => <path key={`r${i}`} d={`M0 ${38 + i * 19}H189`} stroke="#42534f" strokeWidth="1" />)}{[34, 78, 122].map((x) => <g key={x}><path d={`M${x} 19V34H${x + 10}V40`} stroke="#c9d0cb" strokeWidth="3" fill="none" /><path d={`M${x + 5} 40H${x + 15}`} stroke="#c9d0cb" strokeWidth="4" /><path d={`M${x + 6} 46l-3 40M${x + 10} 46v42M${x + 14} 46l3 40`} stroke="#9fb6bb" strokeWidth="1" strokeDasharray="5 4" /></g>)}</>,
  visiting: <><path d="M8 70H182V77H8Z" fill="#8a6b45" /><path d="M94 26V70" stroke="#2b2a27" strokeWidth="3" /><path d="M10 28H182M10 28V70M182 28V70M10 42H182M10 56H182" stroke="#2b2a27" strokeWidth="1.2" />{[30, 52, 74, 116, 138, 160].map((x) => <path key={x} d={`M${x} 28V70`} stroke="#2b2a27" strokeWidth="1.2" />)}<path d="M22 95V84H44V95M146 95V84H168V95" stroke="#2f2318" strokeWidth="4" fill="none" /></>,
  cell: <><path d="M8 66H64V72H8Z M8 36H64V41H8Z" fill="#c8bfa7" /><path d="M10 30V98M62 30V98" stroke="#2b2a27" strokeWidth="4" /><rect x="84" y="28" width="30" height="24" fill="#16202b" /><path d="M94 28V52M104 28V52" stroke="#2b2a27" strokeWidth="3" /></>,
  priest: <><path d="M22 28H36V78H22Z" fill="#2c2d38" /><path d="M146 26V60M133 37H159" stroke="#d9b765" strokeWidth="5" /><rect x="126" y="70" width="42" height="28" fill="#c9c2b0" /><rect x="122" y="66" width="50" height="6" fill="#efe9da" /><rect x="46" y="88" width="18" height="10" fill="#7c868c" /><path d="M55 26V34M55 46V54M55 70V78" stroke="#9fb6c4" strokeWidth="2" /></>,
  clerk: <>{N(3).map((i) => <g key={i}><rect x="8" y={24 + i * 25} width="70" height="23" fill="#2f2318" />{N(8).map((j) => <rect key={j} x={11 + j * 8.2} y={27 + i * 25 + ((j * 7) % 4)} width="6" height={19 - ((j * 7) % 4)} fill={['#9a4636', '#c1a36b', '#5a7566', '#7b6a94'][(i + j * 3) % 4]} />)}</g>)}<rect x="134" y="72" width="42" height="5" fill="#2b1d12" /><path d="M138 77V98M172 77V98" stroke="#2b1d12" strokeWidth="4" /><path d="M144 72V63H166V72ZM148 63V54H162V63Z" fill="#ddd5c2" /></>,
  medic: <><path d="M8 74H78V80H8Z" fill="#e9e4d6" /><path d="M10 58V98M76 70V98" stroke="#cfc9b9" strokeWidth="3" /><rect x="12" y="66" width="18" height="8" fill="#fbf8ef" /><rect x="136" y="30" width="38" height="44" fill="#d8d3c4" /><path d="M136 52H174M155 34V48M148 41H162" stroke="#7b1e1e" strokeWidth="3" />{N(4).map((i) => <rect key={i} x={140 + i * 8} y="58" width="5" height="12" fill="#6f8b86" />)}</>,
  cook: <><rect x="52" y="62" width="38" height="36" fill="#26221f" /><rect x="58" y="76" width="26" height="13" fill="#e08a3a" /><path d="M58 62V48H84V62Z" fill="#9aa09e" /><path d="M12 26H92" stroke="#26221f" strokeWidth="3" />{[20, 38].map((x) => <g key={x}><path d={`M${x} 26V38`} stroke="#cfd2cc" strokeWidth="2" /><circle cx={x} cy="42" r="5" fill="#cfd2cc" /></g>)}<rect x="152" y="32" width="24" height="66" fill="#dcd6c6" /><path d="M157 60V70" stroke="#26221f" strokeWidth="3" /></>,
  store: <>{N(3).map((i) => <g key={i}><path d={`M8 ${46 + i * 18}H74`} stroke="#241f16" strokeWidth="3" />{N(6).map((j) => (i + j) % 5 !== 2 && <rect key={j} x={12 + j * 10} y={34 + i * 18} width="7" height="10.5" fill={['#a24b38', '#c9b27a', '#6d8490'][(i * 2 + j) % 3]} />)}</g>)}<path d="M122 66H180V98H122Z" fill="#8a6b45" /><path d="M120 62H182V67H120Z" fill="#b18a55" /><path d="M156 62V52M146 52H166M148 52V56M164 52V56" stroke="#d9b765" strokeWidth="2.5" /></>,
  laundry: <>{[26, 66].map((x) => <g key={x}><rect x={x - 17} y="52" width="34" height="46" fill="#26343a" /><circle cx={x} cy="74" r="12" fill="#a9bcbd" /><circle cx={x} cy="74" r="7" fill="#e8eee9" /></g>)}<path d="M8 24Q90 34 182 23" stroke="#1c2628" strokeWidth="2" fill="none" />{[100, 128].map((x) => <rect key={x} x={x} y="29" width="22" height="18" fill="#dfe3da" />)}<path d="M144 74H180L175 98H149Z" fill="#b18a55" /></>,
  guard: <><rect x="92" y="26" width="90" height="60" fill="#8b3f33" /><rect x="98" y="32" width="56" height="44" fill="#231a18" /><circle cx="110" cy="89" r="9" fill="#15171a" /><circle cx="166" cy="89" r="9" fill="#15171a" /><path d="M10 80H32V98H10ZM13 62H31V79H13Z" fill="#b18a55" /></>,
};
const KEEP: Record<Role, Look> = {
  guard: { b: '#2d3f56', l: '#223044', h: '#223044', cap: true }, laundry: { b: '#8b8f8c', l: '#50565a', h: '#7c4a2a', fat: true }, cook: { b: '#f3eee2', l: '#6d6a62', h: '#2a2220', chef: true }, clerk: { b: '#a69a83', l: '#4e4c46', h: '#6b4a2b', glass: true },
  priest: { b: '#17181b', l: '#17181b', h: '#c9c3b6', robe: true }, medic: { b: '#dfe3da', l: '#4e4c46', h: '#1d1a18', coat: true }, store: { b: '#7f7357', l: '#3b382f', h: '#8b8478', fat: true, glass: true },
};
const AT: Record<Room, number> = { showers: 150, visiting: 64, cell: 144, priest: 94, clerk: 108, medic: 108, cook: 122, store: 98, laundry: 114, guard: 62 };
const TONE = { owes: '#bcd8b8', friend: '#bcd8b8', paid: '#e6c37a', scared: '#f0a194', sore: '#f0a194' };

/** The prison from the side. A room with a gold edge is one that this has to go through; at night, only the room it has reached is lit. */
export function PrisonCut({ v, pl, sel, onPick }: { v: PenView; pl?: PlaceView; sel?: Where; onPick: (r: Where) => void }) {
  const night = v.fix?.phase === 'night', at = night ? v.fix!.at : undefined, you = pl?.sections.find((s) => s.you)?.key;
  return (
    <svg className="pen-cut" viewBox="0 0 400 530" role="group" aria-label="The prison, cut open so that you can see into every room">
      <rect width="400" height="530" fill="#15181a" />
      {ROOMS.map(([k, name, fill], i) => {
        const x = 7 + (i % 2) * 197, y = 6 + Math.floor(i / 2) * 104, q = v.keepers.find((z) => z.role === k), dark = night && at !== k && k !== 'cell', here = night ? at === k || (at === 'stairs' && k === 'cell') : sel === k, tag = q?.st, sec = pl?.sections.find((s) => ROOM_OF[s.key] === k), open = !!q || !!sec, in_ = night ? k === 'cell' : pl ? !!you && ROOM_OF[you] === k : k === 'cell', shut = !night && !!sec?.shut;
        return (
          <g key={k} transform={`translate(${x} ${y})`} className={open ? 'pen-room' : undefined} role={open ? 'button' : undefined} tabIndex={open ? 0 : undefined} aria-label={open ? [name, q && `${q.n} runs it`, tag, sec?.holder && `held by ${sec.holder}`, in_ && 'you are here', shut && 'shut'].filter(Boolean).join('. ') : undefined} aria-pressed={open ? here : undefined}
            onClick={open ? () => onPick(k) : undefined} onKeyDown={open ? (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); onPick(k); } } : undefined}>
            <rect width="189" height="98" fill={fill} />
            {PROPS[k]}
            <rect y="95" width="189" height="3" fill="#15181a" />
            {q && <g transform={`translate(${AT[k]} 96)`}><g className="pen-bob" style={{ animationDelay: `-${(i * 7) % 30 / 10}s` }}><g transform={AT[k] > 100 ? 'scale(-1 1)' : undefined}><Man k={KEEP[q.role]} /></g></g></g>}
            {in_ && <g transform={`translate(${q ? AT[k] - 34 : AT[k]} 97)`}><g className="pen-bob"><Man k={{ b: CREW.me, l: '#3c4146', h: '#33241a', hat: true }} /></g></g>}
            {(dark || shut) && <rect width="189" height="98" fill="#080a0c" opacity=".7" />}
            <rect width="189" height="19" fill="#15181a" opacity=".78" />
            <text x="6" y="14.5" className="pen-lab" fill="#fffaf0">{name}</text>
            {!tag && !dark && (sec?.mine || shut) && <text x="183" y="14.5" textAnchor="end" className="pen-lab small" fill={shut ? '#f0a194' : '#e6c37a'}>{shut ? 'shut' : 'yours'}</text>}
            {tag && !dark && <text x="183" y="14.5" textAnchor="end" className="pen-lab small" fill={TONE[q!.stk!]}>{q!.stk === 'owes' ? 'with you' : q!.stk === 'paid' ? 'paid' : q!.stk === 'scared' ? 'hates you' : q!.stk === 'friend' ? 'a friend' : 'sore'}</text>}
            {q?.need && !dark && <rect x="1.5" y="1.5" width="186" height="95" fill="none" stroke="#d9a441" strokeWidth="3" />}
            <rect className="edge" x="1.5" y="1.5" width="186" height="95" fill="none" stroke={here ? '#fffaf0' : 'transparent'} strokeWidth="3" />
          </g>
        );
      })}
    </svg>
  );
}

// ---------------------------------------------------------------- the yard

const ZONE: Record<Spot, [number, number, number, number]> = { weights: [10, 58, 184, 106], steps: [206, 58, 184, 106], bench: [10, 172, 121, 120], court: [139, 172, 122, 120], dice: [269, 172, 121, 120], tap: [104, 300, 192, 106] };
const THING: Record<Spot, ReactElement> = {
  weights: <><path d="M20 34H92" stroke="#2c2a26" strokeWidth="3" />{[26, 33, 79, 86].map((x) => <rect key={x} x={x - 2.5} y={x === 26 || x === 86 ? 26 : 22} width="5" height={x === 26 || x === 86 ? 16 : 24} fill="#2c2a26" />)}<path d="M112 44V30H166V44M104 30H174" stroke="#4b4034" strokeWidth="4" fill="none" /></>,
  steps: <path d="M98 24H176V48H98Z M110 24V32H176M122 32V40H176" fill="#8d8674" stroke="#4b4639" strokeWidth="1.5" />,
  bench: <><path d="M18 34H102" stroke="#5d4229" strokeWidth="7" /><path d="M26 38V48M94 38V48" stroke="#2c2a26" strokeWidth="4" /></>,
  court: <><path d="M10 24H112V112H10Z M10 68H112" fill="none" stroke="#e6dcc3" strokeWidth="2" /><circle cx="61" cy="68" r="15" fill="none" stroke="#e6dcc3" strokeWidth="2" /></>,
  dice: <><path d="M26 28L96 26L100 46L22 48Z" fill="#5a6470" /><rect x="50" y="32" width="7" height="7" fill="#f6f2e8" /><rect x="64" y="36" width="7" height="7" fill="#f6f2e8" /><path d="M53.5 35.5h.1M66 38h.1M69 41h.1" stroke="#1b1512" strokeWidth="2" strokeLinecap="round" /></>,
  tap: <><path d="M150 46V24H164V30" stroke="#5b6a6e" strokeWidth="5" fill="none" /><ellipse cx="162" cy="48" rx="20" ry="5" fill="#7f969b" /></>,
};
export interface YardMan { id: number; n: string; c: CrewKey; at: Spot | 'gone'; boss: boolean; hurt: boolean }
const ORDER: CrewKey[] = ['a', 'b', 'c', 'me'];

/** Where everybody stands, and an arrow for each thing that they mean to do about it. */
export function YardMap({ men, spots, names, intents = [], hurtNext = [], sel, rush, strikes = 0, blind, onMan, onSpot }: {
  men: YardMan[]; spots: { k: Spot; name: string; held: CrewKey | null; after?: CrewKey | null }[]; names: Record<CrewKey, string>; intents?: HourView['intents']; hurtNext?: number[]; sel?: number; rush?: boolean; strikes?: number; blind?: boolean;
  onMan?: (id: number) => void; onSpot?: (k: Spot) => void;
}) {
  const pos = new Map<number, [number, number]>();
  for (const k of Object.keys(ZONE) as Spot[]) {
    const [x, y, w, h] = ZONE[k], up = men.filter((m) => m.at === k && !m.hurt).sort((p, q) => ORDER.indexOf(p.c) - ORDER.indexOf(q.c)), per = Math.max(4, Math.min(w > 150 ? 8 : 5, Math.ceil(up.length / 2))), rows = Math.ceil(up.length / per);
    up.forEach((m, i) => { const r = Math.floor(i / per), n = Math.min(per, up.length - r * per), gap = Math.min(24, (w - 18) / per); pos.set(m.id, [x + w / 2 + (i - r * per - (n - 1) / 2) * gap, y + h - 6 - (rows - 1 - r) * 24]); });
    men.filter((m) => m.at === k && m.hurt).forEach((m, i) => pos.set(m.id, [x + 14 + i * 40, y + h - 3]));
  }
  const mid = (k: Spot): [number, number] => [ZONE[k][0] + ZONE[k][2] / 2, ZONE[k][1] + ZONE[k][3] / 2 + 14];
  const known = intents.filter((i) => i.known);
  const target = (i: HourView['intents'][number]): [number, number] => { const p = i.t !== undefined ? pos.get(i.t) : undefined; return p ? [p[0], p[1] - 14] : mid(i.to); };
  const rushing = new Map<number, [number, number]>(); if (rush) for (const i of intents) i.men.forEach((id, j) => { const [x, y] = target(i); rushing.set(id, [x + (j - (i.men.length - 1) / 2) * 13, y + 12]); });
  return (
    <svg className={`pen-yard${rush ? ' rush' : ''}`} viewBox="0 0 400 414" role="group" aria-label="The yard from above">
      <rect width="400" height="414" fill="#b5a685" /><rect width="400" height="50" fill="#6f6859" />
      {N(5).map((r) => N(12).map((i) => <path key={`${r}-${i}`} d={`M${i * 36 + (r % 2) * 18 - 8} ${r * 10 + 10}h34`} stroke="#5f594c" strokeWidth="1" />))}
      <path d="M0 6Q10 0 20 6T40 6T60 6T80 6T100 6T120 6T140 6T160 6T180 6T200 6T220 6T240 6T260 6T280 6T300 6" fill="none" stroke="#2c2a26" strokeWidth="1.5" />
      {/* the tower, and the man in it */}
      <path d="M322 50V22H380V50Z" fill="#403c34" /><path d="M314 22L351 4L388 22Z" fill="#2c2a26" />
      <rect x="332" y="25" width="38" height="17" fill={blind ? '#15181a' : '#e9d28d'} />
      <g transform={`translate(351 52) scale(${blind ? -0.5 : 0.5} .5)`}><Man k={{ b: '#2d3f56', l: '#223044', h: '#223044', cap: true }} /></g>
      <rect x="322" y="42" width="58" height="8" fill="#403c34" />
      {N(3).map((i) => <circle key={i} cx={264 + i * 15} cy="34" r="5" fill={i < strikes ? '#b3261e' : 'none'} stroke="#e9dfc8" strokeWidth="1.5" />)}
      {spots.map((s) => {
        const [x, y, w, h] = ZONE[s.k], c = s.held, turn = s.after !== undefined && s.after !== s.held;
        return (
          <g key={s.k} transform={`translate(${x} ${y})`} className={onSpot ? 'pen-spot' : undefined} role={onSpot ? 'button' : undefined} tabIndex={onSpot ? 0 : undefined} aria-label={`${s.name}, ${c ? names[c] : 'nobody'}`}
            onClick={onSpot ? () => onSpot(s.k) : undefined} onKeyDown={onSpot ? (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); onSpot(s.k); } } : undefined}>
            <rect className="edge" width={w} height={h} fill={sel !== undefined ? '#d8caa6' : '#c1b391'} stroke={sel !== undefined ? '#fffaf0' : c ? CREW[c] : '#8f8368'} strokeWidth={sel !== undefined ? 3 : c ? 2.5 : 1} />
            {THING[s.k]}
            <rect width={w} height="17" fill={c ? CREW[c] : '#8f8368'} />
            <text x="5" y="13" className="pen-lab" fill={c === 'me' ? '#1c1915' : '#fffaf0'}>{s.name.replace(/^the /, '').replace(/^./, (q) => q.toUpperCase())}</text>
            {turn && <g><rect x={w - 56} y="1.5" width="54" height="14" fill={s.after ? CREW[s.after] : '#8f8368'} stroke="#fffaf0" /><text x={w - 29} y="12.5" textAnchor="middle" className="pen-lab small" fill={s.after === 'me' ? '#1c1915' : '#fffaf0'}>{s.after === 'me' ? 'yours next' : s.held === 'me' ? 'lost next' : s.after ? 'taken next' : 'empty next'}</text></g>}
          </g>
        );
      })}
      {men.filter((m) => m.at !== 'gone').map((m) => {
        const p = rushing.get(m.id) ?? pos.get(m.id); if (!p) return null; const mine = m.c === 'me' && !m.hurt && !!onMan;
        return (
          <g key={m.id} className={`pen-man${mine ? ' mine' : ''}`} style={{ transform: `translate(${p[0]}px, ${p[1]}px)` }} onClick={mine ? (e) => { e.stopPropagation(); onMan!(m.id); } : undefined}>
            {sel === m.id && <ellipse cy="-1" rx="13" ry="5" fill="none" stroke="#7b1e1e" strokeWidth="2.5" />}
            <g transform={m.hurt ? 'rotate(-90) scale(.5)' : `scale(${m.c === 'me' ? 0.62 : -0.62} .62)`} opacity={m.hurt ? 0.75 : 1}><Man k={{ b: CREW[m.c], l: m.c === 'me' ? '#3c4146' : '#33312c', h: HAIR[m.id % HAIR.length], hat: m.boss }} s={SKIN[m.id % SKIN.length]} /></g>
            {hurtNext.includes(m.id) && <path d="M-6 -46L6 -34M6 -46L-6 -34" stroke="#b3261e" strokeWidth="3.5" />}
            {mine && <rect x="-11" y="-38" width="22" height="40" fill="transparent" />}
          </g>
        );
      })}
      {!rush && known.map((i, j) => {
        const w = i.men.map((id) => pos.get(id)).filter((p): p is [number, number] => !!p), a: [number, number] = w.length ? [w.reduce((n, p) => n + p[0], 0) / w.length, Math.max(...w.map((p) => p[1])) - 22] : mid(i.from), b = target(i), sx = a[0], sy = a[1], mx = (sx + b[0]) / 2 + (b[1] - sy) * 0.16, my = (sy + b[1]) / 2 - (b[0] - sx) * 0.16, an = Math.atan2(b[1] - my, b[0] - mx), tip = [b[0] - Math.cos(an) * 5, b[1] - Math.sin(an) * 5], col = i.bad ? '#b3261e' : CREW[i.c];
        const head = `M${b[0]} ${b[1]}L${b[0] - Math.cos(an - 0.45) * 14} ${b[1] - Math.sin(an - 0.45) * 14}L${b[0] - Math.cos(an + 0.45) * 14} ${b[1] - Math.sin(an + 0.45) * 14}Z`;
        return <g key={j} className="pen-arrow"><path d={`M${sx} ${sy}Q${mx} ${my} ${tip[0]} ${tip[1]}`} fill="none" stroke="#fffaf0" strokeWidth={5.5 + i.n} /><path d={`M${sx} ${sy}Q${mx} ${my} ${tip[0]} ${tip[1]}`} fill="none" stroke={col} strokeWidth={2 + i.n} strokeDasharray="9 4" /><path d={head} fill={col} stroke="#fffaf0" strokeWidth="1.5" /></g>;
      })}
    </svg>
  );
}
