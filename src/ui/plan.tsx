// The plan of a place, drawn the way a careful man would ink it from memory: walls, doors, what is locked and what is worth
// having. On the file it is paper by daylight. On the night it is dark, and only the rooms the crew can see into are lit.
import { memo, type CSSProperties, type MouseEvent, type ReactNode } from 'react';
import type { FolkDot, ManDot, MapDoor, MapFix, MapRoom, MapView, NightView, OrderTarget } from '../sim/heist/view';

export interface PlanProps {
  map: MapView;
  /** Given, it is the night, and the men are on it. */
  night?: NightView;
  /** Nobody knows yet what is kept where. */
  blind?: boolean;
  /** What the man who has been picked could be sent to do. */
  targets?: OrderTarget[];
  picked?: number;
  onMan?: (id: number) => void;
  onTarget?: (t: OrderTarget, e: MouseEvent) => void;
  onSay?: (s?: string) => void;
  /** How long a step of the clock lasts, so that a man walks and does not jump. */
  ms?: number;
}

const LOCK = ['', 'a light lock', 'a good lock', 'a heavy lock'];
const FOLK_ST: Record<string, string> = { look: 'looking about', asleep: 'asleep', busy: 'busy', bought: 'one of ours tonight', held: 'hands up', tied: 'tied', down: 'hurt', dead: 'dead', alarmed: 'frightened' };
const cap = (s: string) => s[0].toUpperCase() + s.slice(1);

// ---------------------------------------------------------------- what stands about in a room

const box = (w: number, h: number) => <rect x={0} y={0} width={w} height={h} />;
const rows = (w: number, h: number, step: number, along = false) => { let d = ''; if (along) for (let x = step; x < w; x += step) d += `M${x} 0V${h}`; else for (let y = step; y < h; y += step) d += `M0 ${y}H${w}`; return <path d={d} />; };
function deco(k: string, w = 6, h = 6): ReactNode {
  switch (k) {
    case 'stairs': return <>{box(w, h)}{rows(w, h, 1.6, w > h)}</>;
    case 'bench': case 'counter': case 'desk': case 'stand': return <>{box(w, h)}<path d={`M.8 ${h - 1}H${w - 0.8}`} /></>;
    case 'table': return <>{box(w, h)}{[0.22, 0.5, 0.78].map((q) => <path key={q} d={w >= h ? `M${w * q - 1} -1.2h2M${w * q - 1} ${h + 1.2}h2` : `M-1.2 ${h * q - 1}v2M${w + 1.2} ${h * q - 1}v2`} />)}</>;
    case 'crates': return <>{box(w, h)}<path d={`M0 0L${w} ${h}M${w} 0L0 ${h}`} /></>;
    case 'shelves': return <>{box(w, h)}{rows(w, h, 2.2, w > h)}</>;
    case 'case': return <>{box(w, h)}<path d={w > h ? `M0 ${h / 2}H${w}` : `M${w / 2} 0V${h}`} /></>;
    case 'machine': return <>{box(w, h)}<circle cx={w / 2} cy={h / 2} r={Math.min(w, h) * 0.3} /><path d={`M${w * 0.1} ${h * 0.5}H${w * 0.3}`} /></>;
    case 'rug': return <rect x={0} y={0} width={w} height={h} strokeDasharray=".8 .8" />;
    case 'van': case 'car': return <><rect x={0} y={0} width={w} height={h} rx={1.4} />{w > h ? <path d={`M${w * 0.68} .6V${h - 0.6}M${w * 0.9} .9V${h - 0.9}`} /> : <path d={`M.6 ${h * 0.3}H${w - 0.6}M.9 ${h * 0.1}H${w - 0.9}`} />}</>;
    case 'forklift': return <><rect x={0} y={0} width={w * 0.6} height={h} /><path d={`M${w * 0.6} ${h * 0.25}H${w}M${w * 0.6} ${h * 0.75}H${w}`} /></>;
    case 'plane': return <path d={`M0 ${h * 0.5}L${w * 0.1} ${h * 0.4}H${w * 0.42}L${w * 0.5} 0H${w * 0.58}L${w * 0.56} ${h * 0.4}H${w * 0.88}L${w * 0.95} ${h * 0.2}H${w}L${w * 0.97} ${h * 0.5}L${w} ${h * 0.8}H${w * 0.95}L${w * 0.88} ${h * 0.6}H${w * 0.56}L${w * 0.58} ${h}H${w * 0.5}L${w * 0.42} ${h * 0.6}H${w * 0.1}Z`} />;
    case 'rails': { let d = ''; for (const y of [h * 0.2, h * 0.36, h * 0.66, h * 0.82]) d += `M0 ${y}H${w}`; for (let x = 1.5; x < w; x += 3) d += `M${x} ${h * 0.14}V${h * 0.42}M${x} ${h * 0.6}V${h * 0.88}`; return <path d={d} />; }
    case 'levers': { let d = ''; for (let x = 1; x < w; x += 1.7) d += `M${x} ${h}V${(x * 7) % 2 > 1 ? 0 : 1}`; return <>{<rect x={0} y={h * 0.6} width={w} height={h * 0.4} />}<path d={d} /></>; }
    case 'booths': { let d = ''; for (let x = 0; x <= w; x += w / 6) d += `M${x} 0V${h}`; return <path d={`M0 0H${w}${d}`} />; }
    case 'piano': return <><path d={`M0 0H${w}V${h * 0.45}Q${w * 0.6} ${h * 0.5} ${w * 0.55} ${h}H0Z`} /><path d={`M1.2 0V${h}`} /></>;
    case 'stove': return <>{box(w, h)}{[[0.3, 0.3], [0.7, 0.3], [0.3, 0.7], [0.7, 0.7]].map(([x, y]) => <circle key={`${x}${y}`} cx={w * x} cy={h * y} r={1} />)}</>;
    case 'trees': { const n = Math.max(3, Math.round(w / 8)); return <>{Array.from({ length: n }, (_, i) => <circle key={i} cx={(w / n) * (i + 0.5)} cy={h / 2 + (i % 2 ? 1 : -1)} r={3.1} />)}</>; }
    case 'tree': return <><circle cx={0} cy={0} r={3.6} /><path d="M-1.2 -.8q1.2 -1 2.4 0M-1.6 .9q1.6 1 3 -.2" /></>;
    case 'lamp': return <><circle cx={0} cy={0} r={0.9} /><path d="M0 -1.7V-2.6M0 1.7V2.6M-1.7 0H-2.6M1.7 0H2.6" /></>;
    case 'bin': return <circle cx={w / 2} cy={h / 2} r={Math.min(w, h) / 2} />;
    case 'dash': return <path d={`M0 0H${w}`} strokeDasharray="4 3.4" />;
    default: return box(w, h);
  }
}

// ---------------------------------------------------------------- what is worth having, and what is in the way of it

function fixMark(k: string, open: boolean): ReactNode {
  switch (k) {
    case 'safe': return <><rect x={-2.7} y={-2.7} width={5.4} height={5.4} />{open ? <><rect className="ink" x={-1.8} y={-1.8} width={3.6} height={3.6} /><path d="M2.7 -2.7L5 -4.4V1L2.7 2.7" /></> : <><rect x={-1.9} y={-1.9} width={3.8} height={3.8} /><circle r={0.95} /><path d="M0 -.95V-1.5M0 .95V1.5M-.95 0H-1.5M.95 0H1.5" /></>}</>;
    case 'rack': return <><path d="M-6 -1.6H6M-6 -2.4V2.4M6 -2.4V2.4" />{[-4.6, -2.8, -1, 0.8, 2.6, 4.4].map((x) => <path key={x} d={`M${x} -1.6l-.7 3.2h1.6z`} />)}</>;
    case 'case': return <><rect x={-4} y={-1.7} width={8} height={3.4} /><path d="M-3 1L-1.4 -1M-.4 1L1.2 -1" /></>;
    case 'till': return <><rect x={-2.2} y={-1.8} width={4.4} height={3.6} /><path d="M-2.2 .4H2.2M-1.2 -.7h.6M.3 -.7h.6" /></>;
    case 'table': return <><rect x={-3.6} y={-2} width={7.2} height={4} />{[-2.4, -0.6, 1.2].map((x) => <rect key={x} x={x} y={-1} width={1.3} height={2} />)}</>;
    case 'sack': return <><path d="M-1 -2L1 -2L.6 -1.2Q3 .6 2 2.4Q0 3.2 -2 2.4Q-3 .6 -.6 -1.2Z" /><path d="M-.7 -1.2H.7" /></>;
    case 'crate': return <><rect x={-2.8} y={-2.4} width={5.6} height={4.8} /><path d="M-2.8 -2.4L2.8 2.4M2.8 -2.4L-2.8 2.4" /></>;
    case 'shelf': return <><rect x={-4.2} y={-1.8} width={8.4} height={3.6} /><path d="M-4.2 0H4.2M-1.4 -1.8V1.8M1.4 -1.8V1.8" /></>;
    case 'boxes': return <><rect x={-4} y={-2.2} width={8} height={4.4} /><path d="M-4 -.75H4M-4 .75H4M-2 -2.2V2.2M0 -2.2V2.2M2 -2.2V2.2" /></>;
    case 'paint': return <><rect x={-3.2} y={-1.4} width={6.4} height={2.8} /><rect x={-2.4} y={-0.7} width={4.8} height={1.4} /></>;
    case 'truck': return <><rect x={-6} y={-3} width={8.4} height={6} /><path d="M2.4 -2.4H5L6 -1V1L5 2.4H2.4" /></>;
    case 'cabinet': return <><rect x={-2} y={-2.4} width={4} height={4.8} /><path d="M-2 0H2M-.5 -1.2H.5M-.5 1.2H.5" /></>;
    case 'alarm': return <><circle r={1.7} /><path d="M-1.7 1.5Q0 2.6 1.7 1.5M0 -1.7V-2.6" /><circle className="ink" r={0.5} /></>;
    case 'button': return <><circle r={1.4} /><circle className="ink" r={0.55} /></>;
    case 'phone': return <><path d="M-1.9 -.9Q0 -2.6 1.9 -.9L1.2 -.2L.6 -.7Q0 -1.1 -.6 -.7L-1.2 -.2Z" /><path d="M-1.3 1.8L-.8 0H.8L1.3 1.8Z" /></>;
    case 'clock': return <><circle r={1.7} /><path d="M0 -1.1V0L.8 .6" /></>;
    case 'look': return <><circle className="ink" cy={1.2} r={0.75} /><path d="M-.7 .4L-2.2 -2M.7 .4L2.2 -2M-1.2 -1.7Q0 -2.4 1.2 -1.7" /></>;
    default: return <rect x={-2} y={-2} width={4} height={4} />;
  }
}

const DOOR_W: Record<string, number> = { door: 5, double: 8, arch: 7, grille: 8, window: 9, gate: 8, shutter: 13, vault: 7, hole: 6 };
function doorMark(k: string, w: number, open: boolean): ReactNode {
  const h = w / 2;
  switch (k) {
    case 'arch': return null;
    case 'window': return open ? <path d={`M${-h} 0l1.1 -.9l.5 1.2l1 -1.4M${h} 0l-1 -1.1l-.6 1.3l-1.1 -.9`} /> : <path d={`M${-h} -.5H${h}M${-h} .5H${h}`} />;
    case 'grille': return open ? <path className="leaf" strokeDasharray=".5 .7" d={`M${-h} 0H${-h + 2}`} /> : <path className="bars" d={`M${-h} 0H${h}`} />;
    case 'gate': case 'shutter': return open ? <path className="leaf" d={`M${-h} 0h1.4M${h} 0h-1.4`} /> : <><path className="leaf" d={`M${-h} -.55H${h}`} /><path className="leaf" strokeDasharray="1.1 .8" d={`M${-h} .55H${h}`} /></>;
    case 'vault': return <g transform={open ? `translate(${-h} -3)` : undefined}><circle className="wheel" r={2.7} /><circle r={1} /><path d="M0 -2.7V-1M0 2.7V1M-2.7 0H-1M2.7 0H1M-1.9 -1.9L-.7 -.7M1.9 1.9L.7 .7M-1.9 1.9L-.7 .7M1.9 -1.9L.7 -.7" /></g>;
    case 'hole': return open ? <path d={`M${-h} -1l1 .7l-.5 .8l.8 .6M${h} -1l-.9 .6l.6 .8l-1 .7`} /> : <path strokeDasharray=".7 .6" d={`M${-h} -1.4H${h}V1.4H${-h}Z`} />;
    case 'double': return open ? <><path className="leaf" d={`M${-h} 0V${-h * 0.9}M${h} 0V${-h * 0.9}`} /><path d={`M${-h} ${-h * 0.9}A${h} ${h} 0 0 1 0 0A${h} ${h} 0 0 1 ${h} ${-h * 0.9}`} /></> : <path className="leaf" d={`M${-h} 0H-.3M.3 0H${h}`} />;
    default: return open ? <><path className="leaf" d={`M${-h} 0V${-w * 0.86}`} /><path d={`M${-h} ${-w * 0.86}A${w} ${w} 0 0 1 ${h} 0`} /></> : <path className="leaf" d={`M${-h} 0H${h}`} />;
  }
}
/** One end of a way up or down: a stair, a skylight, the freight lift. */
const farEnd = (k: string, x: number, y: number) => (
  <g transform={`translate(${x} ${y})`}>
    {k === 'lift' ? <><rect className="gap" x={-2.6} y={-2.6} width={5.2} height={5.2} /><path d="M-2.6 -2.6L2.6 2.6M2.6 -2.6L-2.6 2.6" /></>
      : k === 'hatch' ? <><rect className="gap" x={-2.6} y={-2} width={5.2} height={4} /><path d="M-2.6 0H2.6M0 -2V2" /></>
        : <><rect className="gap" x={-2.6} y={-2} width={5.2} height={4} /><path d="M-1.3 -2V2M0 -2V2M1.3 -2V2" /></>}
  </g>
);
const pips = (n: number, x = 0, y = 0) => Array.from({ length: n }, (_, i) => <circle key={i} className="pip" cx={x + (i - (n - 1) / 2) * 1.35} cy={y} r={0.46} />);
const bolt = (x: number, y: number) => <path className="bolt" d={`M${x + 0.5} ${y - 1.3}L${x - 0.6} ${y + 0.2}H${x + 0.5}L${x - 0.4} ${y + 1.4}`} />;

function DoorDraw({ d, open, lit }: { d: MapDoor; open: boolean; lit: boolean }) {
  if (d.k === 'step') return null;
  if (d.x2 !== undefined && d.y2 !== undefined) return (
    <g className={`dr far${lit ? ' lit' : ''}`}>
      <path className="link" d={`M${d.x} ${d.y}L${d.x2} ${d.y2}`} />{farEnd(d.k, d.x, d.y)}{farEnd(d.k, d.x2, d.y2)}
      {!open && d.lock ? pips(d.lock, d.x, d.y + 3.4) : null}
    </g>
  );
  const w = DOOR_W[d.k] ?? 5;
  return (
    <g className={`dr ${open ? 'open' : 'shut'}${lit ? ' lit' : ''}`} transform={`translate(${d.x} ${d.y})${d.v ? ' rotate(90)' : ''}`}>
      <rect className="gap" x={-w / 2} y={-1.05} width={w} height={2.1} />
      <path className="jamb" d={`M${-w / 2} -1.05V1.05M${w / 2} -1.05V1.05`} />
      {doorMark(d.k, w, open)}
      {!open && d.lock ? pips(d.lock, 0, 2.3) : null}
      {!open && d.wired ? bolt(w / 2 + 1.4, 2.1) : null}
    </g>
  );
}

// ---------------------------------------------------------------- the building itself, which only changes when a lamp does

const inRoom = (r: MapRoom, x: number, y: number) => x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
const roomAt = (map: MapView, x: number, y: number) => map.rooms.find((r) => !r.out && inRoom(r, x, y)) ?? map.rooms.find((r) => inRoom(r, x, y));

const Building = memo(function Building({ map, litKey, blind }: { map: MapView; litKey: string; blind?: boolean }) {
  const lit = new Set(litKey.split(' ')), inside = map.rooms.filter((r) => !r.out);
  const order = [...map.rooms].sort((a, b) => Number(lit.has(a.id)) - Number(lit.has(b.id)));
  return (
    <g className="building">
      {map.rooms.filter((r) => r.out).map((r) => (
        <g key={r.id} className={`rm out${lit.has(r.id) ? ' lit' : ''}`}><rect className="fl" x={r.x} y={r.y} width={r.w} height={r.h} /><rect fill={`url(#hf-${r.floor ?? 'stone'})`} x={r.x} y={r.y} width={r.w} height={r.h} /></g>
      ))}
      {map.solid?.map((q, i) => <g key={i} className="solid"><rect x={q.x} y={q.y} width={q.w} height={q.h} /><rect fill="url(#hf-solid)" x={q.x} y={q.y} width={q.w} height={q.h} />{q.n && <text transform={`translate(${q.x + q.w / 2} ${q.y + q.h / 2}) rotate(-90)`} textAnchor="middle">{q.n.toUpperCase()}</text>}</g>)}
      {inside.map((r) => <rect key={r.id} className="outer" x={r.x} y={r.y} width={r.w} height={r.h} />)}
      {order.filter((r) => !r.out).map((r) => (
        <g key={r.id} className={`rm${lit.has(r.id) ? ' lit' : ''}`}>
          <rect className="fl" x={r.x} y={r.y} width={r.w} height={r.h} /><rect fill={`url(#hf-${r.floor ?? 'board'})`} x={r.x} y={r.y} width={r.w} height={r.h} />
          {blind && <rect className="blind" fill="url(#lt-hatch)" x={r.x} y={r.y} width={r.w} height={r.h} />}
          <rect className="wall" x={r.x} y={r.y} width={r.w} height={r.h} />
        </g>
      ))}
      {map.deco?.map((q, i) => { const r = roomAt(map, q.x + (q.w ?? 0) / 2, q.y + (q.h ?? 0) / 2); return <g key={i} className={`deco${r && lit.has(r.id) ? ' lit' : ''}`} transform={`translate(${q.x} ${q.y})`}>{deco(q.k, q.w, q.h)}</g>; })}
      {map.rooms.map((r) => {
        const s = r.n.toUpperCase(), up = r.w < s.length * 1.15 + 2 && r.h > r.w;
        const size = Math.min(2.35, ((up ? r.h : r.w) - 2) / (s.length * 0.52));
        if (size < 1.3) return null;
        // whichever corner has nothing standing in it
        const w = s.length * size * 0.56, corners: [number, number, 'start' | 'end'][] = [[r.x + 1.6, r.y + 3, 'start'], [r.x + r.w - 1.6, r.y + 3, 'end'], [r.x + 1.6, r.y + r.h - 1.5, 'start'], [r.x + r.w - 1.6, r.y + r.h - 1.5, 'end']];
        const clear = (gap: number) => ([x, y, a]: [number, number, string]) => { const l = a === 'start' ? x : x - w; return ![...map.fixes, ...map.doors].some((f) => f.x > l - 2.6 && f.x < l + w + 2.6 && Math.abs(f.y - y + 0.8) < gap); };
        const [x, y, a] = corners.find(clear(5.4)) ?? corners.find(clear(3.4)) ?? corners[0];
        return <text key={r.id} className={`rname${lit.has(r.id) ? ' lit' : ''}`} fontSize={size} textAnchor={up ? undefined : a} transform={up ? `translate(${r.x + 3} ${r.y + r.h - 1.6}) rotate(-90)` : `translate(${x} ${y})`}>{s}</text>;
      })}
    </g>
  );
});

export function PlanPatterns() {
  return (
    <defs>
      <pattern id="hf-board" width="14" height="2.6" patternUnits="userSpaceOnUse"><path className="tex" d="M0 0H14M5 0V2.6" /></pattern>
      <pattern id="hf-tile" width="3" height="3" patternUnits="userSpaceOnUse"><path className="tex" d="M0 0H3M0 0V3" /></pattern>
      <pattern id="hf-stone" width="9" height="5" patternUnits="userSpaceOnUse"><path className="tex" d="M0 0H9M0 2.5H9M3 0V2.5M7.5 2.5V5" /></pattern>
      <pattern id="hf-cobble" width="3.4" height="2.8" patternUnits="userSpaceOnUse"><path className="tex" d="M.3 1.1q.7 -.7 1.4 0M2 2.4q.7 -.7 1.4 0" /></pattern>
      <pattern id="hf-grass" width="5" height="4" patternUnits="userSpaceOnUse"><path className="tex" d="M1 2l.4 -1M1.4 2l.5 -.8M3.6 3.8l.3 -1M4 3.8l.6 -.8" /></pattern>
      <pattern id="hf-solid" width="2" height="2" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><path className="tex" d="M0 0V2" /></pattern>
    </defs>
  );
}

// ---------------------------------------------------------------- people

/** A stranger, as an architect draws one: the shoulders and the hat, from above. */
function figure(f: FolkDot): ReactNode {
  if (f.k === 'car') return <><rect x={-5.5} y={-2.6} width={11} height={5.2} rx={1.3} /><path d="M2 -2V2M4.4 -1.7V1.7" /></>;
  if (f.k === 'dog') return <><ellipse rx={2} ry={0.9} /><circle cx={2.2} cy={-0.3} r={0.8} /></>;
  const flat = f.st === 'dead' || f.st === 'down';
  return (
    <g transform={flat ? 'rotate(62)' : undefined}>
      <ellipse className="sh" rx={2.5} ry={1.35} />
      {f.st === 'held' && <path d="M-2.3 -.4L-2.9 -2.6M2.3 -.4L2.9 -2.6" />}
      {f.st === 'tied' && <path className="rope" d="M-2.5 -.2H2.5M-2.3 .5H2.3" />}
      {f.armed && !flat && f.st !== 'tied' && f.st !== 'held' && <path className="arm" d="M1.9 -.6L2.6 -2.9" />}
      <circle className="hat" r={1.12} />
      {flat && <path d="M-1.6 -1.6L1.6 1.6M1.6 -1.6L-1.6 1.6" />}
      {f.st === 'asleep' && <path d="M2.4 -3.4h1.2l-1.2 1.3h1.2" />}
      {f.st === 'bought' && <path d="M2.2 -2.4l.6 .7l1.2 -1.5" />}
      {f.ghost && <text y={0.75} textAnchor="middle" fontSize={2}>?</text>}
    </g>
  );
}
/** Men who stand on each other's feet are drawn side by side. */
function apart(dots: { key: string; x: number; y: number }[], min = 4.6): Record<string, [number, number]> {
  const p = dots.map((d) => ({ ...d }));
  for (let k = 0; k < 6; k++) for (let i = 0; i < p.length; i++) for (let j = i + 1; j < p.length; j++) {
    const a = p[i], b = p[j]; let dx = b.x - a.x, dy = b.y - a.y; const d = Math.hypot(dx, dy);
    if (d >= min) continue;
    if (d < 0.05) { dx = 1; dy = 0.35; }
    const q = Math.hypot(dx, dy), push = (min - d) / 2;
    a.x -= (dx / q) * push; a.y -= (dy / q) * push; b.x += (dx / q) * push; b.y += (dy / q) * push;
  }
  return Object.fromEntries(p.map((d) => [d.key, [d.x, d.y] as [number, number]]));
}
const arc = (r: number, q: number) => { const a = Math.min(0.999, Math.max(0, q)) * Math.PI * 2; return `M0 ${-r}A${r} ${r} 0 ${a > Math.PI ? 1 : 0} 1 ${r * Math.sin(a)} ${-r * Math.cos(a)}`; };
const at = (x: number, y: number, ms?: number): CSSProperties => ({ transform: `translate(${x.toFixed(2)}px, ${y.toFixed(2)}px)`, ...(ms ? { transition: `transform ${ms}ms linear` } : {}) });

function CrewMark({ m, on }: { m: ManDot; on: boolean }) {
  const down = m.hurt >= 2 || m.st === 'dead';
  return (
    <>
      {on && <circle className="ring" r={3.7} />}
      {m.pct !== undefined && !down && <path className="prog" d={arc(3.05, m.pct)} />}
      <circle className="body" r={2.35} />
      {m.calm < 28 && !down && <circle className="nerve" r={2.35} />}
      <text y={0.82} textAnchor="middle" fontSize={m.mark.length > 2 ? 1.75 : 2.3}>{m.mark}</text>
      {down && <path className="cross" d="M-2 -2L2 2M2 -2L-2 2" />}
      {m.hurt === 1 && <circle className="hurt" cx={1.9} cy={-1.9} r={0.85} />}
      {m.load > 0.04 && <path className="sack" d="M-3.6 .8L-2.4 .8L-2.7 1.5Q-1.5 2.6 -2 3.8Q-3 4.4 -4 3.8Q-4.5 2.6 -3.3 1.5Z" />}
    </>
  );
}

// ---------------------------------------------------------------- the whole drawing

export function PlanDrawing({ map, night, blind, targets, picked, onMan, onTarget, onSay, ms }: PlanProps) {
  const lit = new Set(night ? night.light : map.rooms.map((r) => r.id));
  const isLit = (x: number, y: number) => { const r = roomAt(map, x, y); return !r || lit.has(r.id); };
  const say = (s?: string) => ({ onMouseEnter: () => onSay?.(s), onMouseLeave: () => onSay?.(undefined) });
  const target = (id: string) => targets?.find((t) => t.id === id);
  const hit = (id: string) => { const t = target(id); return t ? { className: 'hit can', onClick: (e: MouseEvent) => { e.stopPropagation(); onTarget?.(t, e); } } : { className: 'hit' }; };
  const doorOpen = (d: MapDoor) => (night ? !!night.doors[d.id] : d.k === 'arch');
  const doorSay = (d: MapDoor) => `${cap(d.say)}${doorOpen(d) ? ', open' : d.lock ? `, ${LOCK[d.lock]}` : ''}${d.wired && !doorOpen(d) ? ', on the wire' : ''}.`;
  const fixSay = (f: MapFix) => { const q = night?.fix[f.id]; return `${cap(f.say)}${q && q.of ? (q.u ? `, ${q.u} ${q.u === 1 ? 'load' : 'loads'} left` : ', empty') : ''}${q?.off ? ', out of it' : f.lock && !q?.open ? `, ${LOCK[f.lock]}` : ''}.`; };
  const men = night?.men.filter((m) => m.st !== 'gone') ?? [], folk = night?.folk ?? [];
  const inCar = men.filter((m) => m.st === 'car'), onFoot = men.filter((m) => m.st !== 'car');
  const spots = apart([...onFoot.map((m) => ({ key: `m${m.id}`, x: m.x, y: m.y })), ...folk.filter((f) => f.k !== 'car').map((f) => ({ key: f.id, x: f.x, y: f.y }))]);
  const car = night ? night.car : map.car ? { ...map.car, load: 0, v: 0, r: '' } : undefined;
  return (
    <svg className={`pln ${night ? 'night' : 'day'}`} viewBox={`-1.6 -1.6 103.2 ${map.h + 3.2}`} role="img" aria-label={night ? 'The plan, with the men on it' : 'The plan'} onClick={() => onMan?.(-1)}>
      <PlanPatterns />
      <Building map={map} litKey={[...lit].sort().join(' ')} blind={blind} />
      {targets && map.rooms.map((r) => { const t = target(r.id); return t && <rect key={r.id} className="rtgt" x={r.x + 0.5} y={r.y + 0.5} width={r.w - 1} height={r.h - 1} {...say(`${cap(r.n)}. Go there.`)} onClick={(e) => { e.stopPropagation(); onTarget?.(t, e); }} />; })}

      {map.beat && map.beat.length > 1 && <path className="walk law" d={`M${map.beat.map((q) => q.join(' ')).join('L')}`} />}
      {map.folk?.map((f, i) => f.round && f.round.length > 1 && <path key={i} className="walk" d={`M${f.round.map((q) => q.join(' ')).join('L')}Z`} />)}

      {map.doors.filter((d) => !night || d.id in night.doors).map((d) => (
        <g key={d.id} {...say(doorSay(d))}>
          <DoorDraw d={d} open={doorOpen(d)} lit={isLit(d.x - (d.v ? 1.5 : 0), d.y - (d.v ? 0 : 1.5)) || isLit(d.x + (d.v ? 1.5 : 0), d.y + (d.v ? 0 : 1.5))} />
          {target(d.id) && <circle className="tgt" cx={d.x} cy={d.y} r={3.7} />}
          <circle cx={d.x} cy={d.y} r={3.8} {...hit(d.id)} />
        </g>
      ))}
      {map.fixes.filter((f) => !night || night.show.includes(f.id)).map((f) => {
        const q = night?.fix[f.id], n = q?.of ?? 0, w = n * 1.5 - 0.4;
        return (
          <g key={f.id} className={`fx${f.goods ? ' goods' : ''}${q?.off || (n > 0 && !q!.u) ? ' spent' : ''}${isLit(f.x, f.y) ? ' lit' : ''}`} {...say(fixSay(f))}>
            <g transform={`translate(${f.x} ${f.y})`}>
              {fixMark(f.k, !!q?.open)}
              {f.goods && n > 0 && Array.from({ length: n }, (_, i) => <rect key={i} className={`u${i < q!.u ? ' on' : ''}`} x={-w / 2 + i * 1.5} y={4} width={1.1} height={1.1} />)}
              {!q?.open && f.lock && f.goods && !night ? pips(f.lock, 0, 4.4) : null}
              {f.wired && !q?.open ? bolt(4.4, -2.6) : null}
              {q?.pct !== undefined && <path className="prog" d={arc(4.3, q.pct)} />}
            </g>
            {target(f.id) && <circle className="tgt" cx={f.x} cy={f.y} r={4.6} />}
            <circle cx={f.x} cy={f.y} r={4.8} {...hit(f.id)} />
          </g>
        );
      })}

      {car && !night?.car.gone && (
        <g className={`car${night?.car.away ? ' away' : ''}`} style={at(car.x, car.y)} {...say(night ? `The car, ${night.car.away ? 'going round the block' : car.load > 0.98 ? 'full' : car.load > 0.04 ? `about ${Math.round(car.load * 10) || 1} tenths full` : 'empty'}.` : 'Where the car waits.')}>
          <rect x={-6.4} y={-2.9} width={12.8} height={5.8} rx={1.6} /><path d="M2.6 -2.2V2.2M5 -1.9V1.9M-4.8 -2.4V2.4" />
          {car.load > 0.02 && <rect className="full" x={-4.6} y={-1.9} width={6.9 * car.load} height={3.8} />}
          {inCar.map((m, i) => <g key={m.id} className={`mn in${m.you ? ' you' : ''}`} transform={`translate(${3.6 - i * 3.3} ${-4.7})`} onClick={(e) => { e.stopPropagation(); onMan?.(m.id); }}><circle className="body" r={1.5} /><text y={0.55} textAnchor="middle" fontSize={1.5}>{m.mark[0]}</text></g>)}
          {target('car') && <rect className="tgt" x={-7.4} y={-3.9} width={14.8} height={7.8} />}
          <rect x={-7.4} y={-3.9} width={14.8} height={7.8} {...hit('car')} />
        </g>
      )}
      {!night && map.enter && <g className="enter" transform={`translate(${map.enter.x} ${map.enter.y})`}><path d="M0 -5V2M-2 0L0 2.4L2 0" /><text y={-6} textAnchor="middle" fontSize={2.5}>IN HERE</text></g>}

      {!night && map.folk?.map((f, i) => <g key={i} className="fk day" transform={`translate(${f.x} ${f.y})`} {...say(`${cap(f.n)}.`)}>{figure({ id: '', k: f.k, n: f.n, x: 0, y: 0, r: '', st: 'calm', sex: 'm' })}</g>)}
      {folk.map((f) => {
        const [x, y] = spots[f.id] ?? [f.x, f.y];
        return (
          <g key={f.id} className={`fk ${f.k === 'cop' ? 'cop' : ''} ${f.st}${f.ghost ? ' ghost' : ''}${isLit(f.x, f.y) ? ' lit' : ''}`} style={at(x, y, f.ghost ? undefined : ms)} {...say(`${cap(f.n)}${f.ghost ? ', the last time anybody saw' : FOLK_ST[f.st] ? `, ${FOLK_ST[f.st]}` : ''}.`)}>
            {figure(f)}{target(f.id) && <circle className="tgt" r={3.9} />}<circle r={3.6} {...hit(f.id)} />
          </g>
        );
      })}
      {onFoot.map((m) => {
        const [x, y] = spots[`m${m.id}`] ?? [m.x, m.y];
        return <g key={m.id} className={`mn${m.you ? ' you' : ''}${m.st === 'dead' || m.hurt >= 2 ? ' down' : ''}`} style={at(x, y, ms)} {...say(`${m.n}. ${m.doing}.`)} onClick={(e) => { e.stopPropagation(); onMan?.(m.id); }}><CrewMark m={m} on={picked === m.id} /></g>;
      })}
      {night?.spot && <g className="spot" transform={`translate(${night.spot[0]} ${night.spot[1]})`}><circle r={6.4} /></g>}
    </svg>
  );
}
