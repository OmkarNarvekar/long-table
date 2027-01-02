// The model of one neighbourhood: its streets on a table, every place of business and every door the player knows standing on them, and the life
// of the street going on between. What he has done there shows: his colours on what is his, boards on what the law has shut, bunting where they
// like him, empty pavements where they are afraid of him.
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import type { BlockHome, HoodHub, MapHood, MapMark, OutfitRow, VenueView } from '../../sim/viewtypes';
import { Hover, money, typo } from '../components';
import { Glyph, KIND_LABEL, MarkTip } from '../citymap';
import { rand01 } from '../map';
import { Box, fill, home, Man, MG, P, pt, Smoke, U, venue, type Built, type Ctx } from './iso';
import { H, planOf, ROAD_A, ROAD_C, ROAD_V, W, type Piece } from './plan';

export const HOME_WORD = ['Two rooms', 'A flat', 'A house', 'A big house'];
const TONE: Record<BlockHome['tone'], string> = { you: 'Yours', kin: 'Your family', ours: 'One of yours', friend: 'A friend', rival: 'No friend of yours', theirs: 'Another outfit’s', law: 'The law', shop: 'Keeps a place here', known: 'Somebody you know of' };
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

export interface SceneProps {
  h: MapHood; hub?: HoodHub; venues: VenueView[]; marks: MapMark[]; byId: Map<number, OutfitRow>; year: number;
  /** Every name is written on the model, not only his own and the one under the pointer. */
  all: boolean; picked?: string; onPick: (id: string) => void;
}

function VenueTip({ v }: { v: VenueView }) {
  return <><h5>{typo(cap(v.name))}</h5><div className="muted">{typo(cap(v.kindLabel))} on {typo(v.street)}{v.front ? ', a front' : ''}</div>
    <div>{v.ours ? 'Yours' : v.ownerName ? typo(cap(v.ownerName)) : 'Pays nobody'}{v.racketLabel ? `: ${v.racketLabel}` : ''}{v.manager ? `, run by ${v.manager.name}` : ''}.</div>
    {v.earned !== undefined && v.earned > 0 && <div>{money(v.earned)} last month.</div>}
    {v.closed && <div className="blood">Padlocked.</div>}{v.heat > 30 && <div className="blood">Hot.</div>}
    {!!v.notes?.length && <div>{typo(cap(v.notes.join('. ')))}.</div>}</>;
}
function HomeTip({ x }: { x: BlockHome }) {
  return <><h5>{x.tone === 'you' ? `Your ${HOME_WORD[x.grade].replace(/^A /, '').toLowerCase()}` : x.people[0].name}</h5><div className="muted">{typo(x.at)}</div>
    {x.tone !== 'you' && <div>{TONE[x.tone]}{x.outfit && x.tone !== 'ours' ? `, ${x.outfit}` : ''}.</div>}
    {x.people.slice(x.tone === 'you' ? 0 : 1).map((p) => <div key={p.id}>{p.name}{p.kin ? `, ${p.kin}` : ''}</div>)}
    {x.more > 0 && <div className="muted">And {x.more} more.</div>}</>;
}

export function Scene({ h, hub, venues, marks, byId, year, all, picked, onPick }: SceneProps) {
  const block = hub?.block, depth = h.docks ? H + 3 : H;
  const plan = useMemo(() => planOf(h.id, venues, block?.homes ?? [], block?.streets ?? [], h.wealth, h.docks), [h.id, venues, block, h.wealth, h.docks]);
  const fear = h.sentiment?.fear ?? 0, respect = h.sentiment?.respect ?? 0;
  const ctx: Ctx = useMemo(() => ({ year, lit: fear > 60 ? 0.22 : h.night ? 0.62 : 0.42, col: (o) => (o === undefined ? undefined : byId.get(o)?.pattern) }), [year, fear, h.night, byId]);
  const built = useMemo(() => plan.pieces.map((p): { p: Piece; id?: string; b?: Built; el: ReactNode } => {
    if (p.t === 'venue') { const b = venue(p.v, p.lot, ctx); return { p, id: `v${p.v.id}`, b, el: b.el }; }
    if (p.t === 'home') { const b = home(p.h, p.lot, ctx, p.seed); return { p, id: `h${p.h.key}`, b, el: b.el }; }
    return { p, el: fill(p.kind, p.lot, ctx, p.seed) };
  }), [plan, ctx]);

  // ---- the window onto it: drag to move, scroll or pinch to come closer
  const X0 = -depth * U - 30, Y0 = -120, VW = (W + depth) * U + 60, VH = ((W + depth) * U) / 2 + 160;
  // lamps down both sides of every street
  const lamps = [ROAD_A, ROAD_C].flatMap((r) => [1, 3, 5, 10, 12, 14].map((x, i): [number, number] => [x + 0.5, r + (i % 2 ? 1.93 : 0.07)]));
  const box = useRef<HTMLDivElement>(null), [cam, setCam] = useState({ x: 0, y: 0, k: all ? 1.12 : 1.34 }), camRef = useRef(cam), moved = useRef(false);
  camRef.current = cam;
  useEffect(() => { setCam({ x: 0, y: 0, k: (box.current?.clientWidth ?? 900) < 600 ? 2.2 : all ? 1.05 : 1.34 }); }, [all]);
  const clamp = (c: { x: number; y: number; k: number }) => { const k = Math.max(1, Math.min(3.6, c.k)), mx = (VW * (1 - 1 / k)) / 2, my = (VH * (1 - 1 / k)) / 2; return { k, x: Math.max(-mx, Math.min(mx, c.x)), y: Math.max(-my, Math.min(my, c.y)) }; };
  useEffect(() => {
    const el = box.current; if (!el) return;
    const wheel = (e: WheelEvent) => { e.preventDefault(); setCam((c) => clamp({ ...c, k: c.k * Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0016)) })); };
    el.addEventListener('wheel', wheel, { passive: false }); return () => el.removeEventListener('wheel', wheel);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const down = (e: React.PointerEvent) => {
    if ((e.target as Element).closest('.nb-ui')) return;
    const el = box.current!, from = { x: e.clientX, y: e.clientY, cam: camRef.current }, per = VW / camRef.current.k / el.clientWidth; moved.current = false;
    const move = (ev: PointerEvent) => { const dx = ev.clientX - from.x, dy = ev.clientY - from.y; if (!moved.current && Math.hypot(dx, dy) < 5) return; moved.current = true; setCam(clamp({ k: from.cam.k, x: from.cam.x - dx * per, y: from.cam.y - dy * per })); };
    const up = () => { window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up); window.removeEventListener('pointercancel', up); setTimeout(() => { moved.current = false; }, 0); };
    window.addEventListener('pointermove', move); window.addEventListener('pointerup', up); window.addEventListener('pointercancel', up);
  };
  const pick = (id: string) => { if (!moved.current) onPick(id); };
  const vw = VW / cam.k, vh = VH / cam.k;

  // ---- the life of the street
  const life = useMemo(() => {
    const beat = Math.min(3, hub?.law.beat.count ?? 0), folk = Math.max(2, Math.round(Math.min(10, (block?.pop ?? 50) / 11) * (fear > 60 ? 0.35 : fear > 25 ? 0.7 : 1)));
    const cars = year < 1908 ? 0 : year < 1925 ? 1 : h.wealth >= 3 ? 3 : 2, out: Record<number, ReactNode[]> = { [ROAD_A]: [], [ROAD_C]: [] };
    const go = (road: number, lane: number, secs: number, i: number, el: ReactNode, back: boolean) => { const [sx, sy] = pt(0, road + lane); out[road].push(<g key={`${road}.${i}`} transform={`translate(${sx} ${sy})`}><g className={`nb-go${back ? ' back' : ''}`} style={{ animationDuration: `${secs}s`, animationDelay: `${-rand01(h.id + i, 9) * secs}s` }}>{el}</g></g>); };
    for (let i = 0; i < folk + beat; i++) { const road = i % 2 ? ROAD_C : ROAD_A, near = rand01(i, h.id) < 0.5; go(road, near ? 1.78 : 0.2, 70 + rand01(i, 3) * 60, i, <Man x={0} y={0} c={i < beat ? 'law' : ''} />, rand01(i, 5) < 0.5); }
    for (let i = 0; i < cars; i++) { const back = i % 2 === 1, low = year >= 1936; go(i === 1 ? ROAD_C : ROAD_A, back ? 0.62 : 1.18, 19 + rand01(i, 8) * 12, 40 + i, <g className="car"><Box x={-0.2} y={-0.09} w={low ? 0.44 : 0.36} d={0.18} h={low ? 3.5 : 4.5} c="truck" /><Box x={-0.14} y={-0.08} w={0.2} d={0.16} h={low ? 3 : 4} z={low ? 3.5 : 4.5} c="truck" /></g>, back); }
    return out;
  }, [hub, block, fear, year, h.id, h.wealth]);

  const roadPoly = (x: number, y: number, w: number, d: number, c: string) => <polygon className={c} points={P([x, y], [x + w, y], [x + w, y + d], [x, y + d])} />;
  const streets = block?.streets ?? [], byPiece = new Map(built.filter((x) => x.id).map((x) => [x.id!, x]));
  // a sign hangs over the place it is about, when it names one, and over the crossing when it doesn't
  const pins = marks.map((mk, i) => { const v = venues.find((x) => mk.text.includes(x.name)), at = v && byPiece.get(`v${v.id}`)?.b; return at ? { mk, x: at.cx, y: at.cy, z: at.top + 22 } : { mk, x: ROAD_V + 0.5 + (i % 2), y: ROAD_A + 0.5 + Math.floor(i / 2) * 1.7, z: 30 }; });
  // every name hangs over its own roof, and steps up out of the way of the ones already written
  const tags = useMemo(() => {
    const rows = built.flatMap((x) => {
      if (!x.b || !x.id) return [];
      const p = x.p, mine = (p.t === 'venue' && p.v.ours) || (p.t === 'home' && p.h.tone === 'you');
      if (!all && !mine && picked !== x.id) return [];
      const [sx, sy] = pt(x.b.cx, x.b.cy, x.b.top);
      const name = p.t === 'venue' ? cap(p.v.name) : p.t === 'home' ? (p.h.tone === 'you' ? `Your ${HOME_WORD[p.h.grade].replace(/^A /, '').toLowerCase()}` : `${p.h.people[0].name}${p.h.people.length + p.h.more > 1 ? ` +${p.h.people.length + p.h.more - 1}` : ''}`) : '';
      const sub = p.t === 'venue' ? (p.v.closed ? 'padlocked' : p.v.ours ? (p.v.earned ? money(p.v.earned) : '') : p.v.ownerName ?? 'pays nobody') : '';
      return [{ x, sx, sy, name, sub, mine, w: name.length * 5.1 + (sub ? sub.length * 4.6 + 6 : 0) + 8 }];
    }).sort((a, b) => Number(b.mine) - Number(a.mine) || a.sy - b.sy);
    const placed: [number, number, number][] = [];
    return rows.map((r) => {
      let up = 10;
      for (; up < 96; up += 11) { const y = r.sy - up; if (!placed.some(([px, py, pw]) => Math.abs(py - y) < 10.5 && r.sx + 5 < px + pw && px < r.sx + 5 + r.w)) break; }
      placed.push([r.sx + 5, r.sy - up, r.w]);
      return { ...r, up };
    });
  }, [built, all, picked]);

  return (
    <div className="nb-stage" ref={box} onPointerDown={down}>
      <svg viewBox={`${X0 + VW / 2 + cam.x - vw / 2} ${Y0 + VH / 2 + cam.y - vh / 2} ${vw} ${vh}`} className={`nb-scene${all ? ' all' : ''}${fear > 60 ? ' afraid' : ''}`} role="img" aria-label={`${h.name}, as it stands in ${year}`}>
        {/* the table it stands on */}
        <g className="nb-slab">
          <polygon className="side" points={P([0, depth], [W, depth], [W, depth, -12], [0, depth, -12])} /><polygon className="side r" points={P([W, depth], [W, 0], [W, 0, -12], [W, depth, -12])} />
          <polygon className="top" points={P([0, 0], [W, 0], [W, depth], [0, depth])} />
          {h.docks && <><polygon className="sea" points={P([0, H + 0.45], [W, H + 0.45], [W, depth], [0, depth])} />{[0.9, 1.5, 2.1, 2.7].map((d, i) => <path key={d} className="wave" style={{ animationDelay: `${-i * 1.3}s` }} d={`M${pt(0.4, H + d).join(',')}L${pt(W - 0.4, H + d).join(',')}`} />)}</>}
          {Array.from({ length: W + 1 }, (_, i) => <path key={`gx${i}`} className="grid" d={`M${pt(i, 0).join(',')}L${pt(i, h.docks ? H + 0.45 : depth).join(',')}`} />)}
          {Array.from({ length: H + 1 }, (_, i) => <path key={`gy${i}`} className="grid" d={`M${pt(0, i).join(',')}L${pt(W, i).join(',')}`} />)}
          {roadPoly(0, ROAD_A, W, 2, 'road')}{roadPoly(0, ROAD_C, W, 2, 'road')}{roadPoly(ROAD_V, 0, 2, H + (h.docks ? 0.45 : 0), 'road')}
          {[ROAD_A, ROAD_C].map((r) => <path key={r} className="mid" d={`M${pt(0, r + 1).join(',')}L${pt(W, r + 1).join(',')}`} />)}<path className="mid" d={`M${pt(ROAD_V + 1, 0).join(',')}L${pt(ROAD_V + 1, H).join(',')}`} />
          {streets[0] && <text className="nb-street" transform={MG(0.4, ROAD_A + 1.55)}>{streets[0].toUpperCase()}</text>}
          {streets[2] && <text className="nb-street" transform={MG(0.4, ROAD_C + 1.55)}>{streets[2].toUpperCase()}</text>}
          {streets[1] && <text className="nb-street" transform={`${MG(ROAD_V + 0.45, 0.3)} rotate(90)`}>{streets[1].toUpperCase()}</text>}
          {h.blood && <g transform={MG(ROAD_V + 1.2, ROAD_C + 0.9)} className="nb-blood"><circle r={7} /><circle cx={9} cy={5} r={3} /><circle cx={-6} cy={8} r={2} /></g>}
          <text className="nb-plate" x={pt(0, depth, -9)[0] + 14} y={pt(0, depth, -9)[1] + 15} transform={`rotate(26.57 ${pt(0, depth, -9).join(' ')})`}>{`NEW HARROW SURVEY  ·  ${h.name.toUpperCase()}  ·  ${year}`}</text>
        </g>
        {/* everything that stands on it, from the back row to the front */}
        {Array.from({ length: depth + 1 }, (_, row) => <g key={row}>
          {built.filter((x) => x.p.lot.y === row).map((x, i) => {
            const delay = { animationDelay: `${(x.p.lot.x + row) * 22}ms` };
            if (!x.id) return <g key={`f${i}`} className="nb-rise" style={delay}>{x.el}</g>;
            const p = x.p, tone = p.t === 'venue' ? (p.v.ours ? ' mine' : p.v.owner !== undefined ? ' held' : '') : p.t === 'home' && p.h.tone === 'you' ? ' mine' : '';
            const [gx, gy] = pt(p.lot.x, p.lot.y), c = p.t === 'venue' ? ctx.col(p.v.owner) : p.t === 'home' ? (p.h.tone === 'you' ? 0 : p.h.pattern) : undefined;
            return (
              <Hover key={x.id} as="g" tip={() => (p.t === 'venue' ? <VenueTip v={p.v} /> : p.t === 'home' ? <HomeTip x={p.h} /> : null)}>
                <g className={`nb-piece nb-rise${tone}${picked === x.id ? ' picked' : ''}`} style={delay} onClick={() => pick(x.id!)} role="button" aria-label={p.t === 'venue' ? p.v.name : p.t === 'home' ? p.h.at : ''}>
                  {p.lot.y < H && <polygon className={`lot${c !== undefined ? ` oc${c}` : ''}`} points={`${gx},${gy} ${gx + p.lot.w * U},${gy + (p.lot.w * U) / 2} ${gx + (p.lot.w - 1) * U},${gy + ((p.lot.w + 1) * U) / 2} ${gx - U},${gy + U / 2}`} />}
                  {x.el}
                </g>
              </Hover>
            );
          })}
          {(row === ROAD_A + 1 || row === ROAD_C + 1) && lamps.filter(([, y]) => Math.floor(y) === row || Math.floor(y) === row - 1).map(([x, y]) => { const [sx, sy] = pt(x, y); return <g key={`lp${x}.${y}`} className={`nb-lamp${fear > 60 ? ' out' : ''}`}><ellipse cx={sx} cy={sy} rx={15} ry={7.5} /><path d={`M${sx},${sy}v-13`} /><circle cx={sx} cy={sy - 14} r={1.7} /></g>; })}
          {row === ROAD_A + 1 && <>{life[ROAD_A]}{respect >= 35 && [2, 5, 10, 13].map((bx) => <Bunting key={bx} x={bx + 0.5} y={ROAD_A} />)}</>}
          {row === ROAD_C + 1 && <>{life[ROAD_C]}{respect >= 60 && [3.5, 11.5].map((bx) => <Bunting key={bx} x={bx} y={ROAD_C} />)}{h.heat > 30 && <g className="nb-wagon"><Box x={ROAD_V + 2.3} y={ROAD_C + 0.25} w={0.5} d={0.22} h={7} c="law" /><circle cx={pt(ROAD_V + 2.55, ROAD_C + 0.36, 10)[0]} cy={pt(ROAD_V + 2.55, ROAD_C + 0.36, 10)[1]} r={2} className={h.heat > 55 ? 'lamp on' : 'lamp'} /><Man x={ROAD_V + 2.2} y={ROAD_C + 0.6} c="law" /></g>}</>}
        </g>)}
        {/* names and signs float over all of it */}
        <g className="nb-tags">{tags.map(({ x, sx, sy, up, name, sub, mine }) => { const p = x.p; return (
          <g key={`l${x.id}`} className={`nb-tag${mine ? ' mine' : ''}${p.t === 'home' ? ` home t-${p.h.tone}` : ''}${p.t === 'venue' && p.v.closed ? ' shut' : ''}${picked === x.id ? ' picked' : ''}`} onClick={() => pick(x.id!)}>
            <path d={`M${sx},${sy}v${-up}h5`} /><text x={sx + 7} y={sy - up + 3.4}>{typo(name)}{sub && <tspan className="nb-sub" dx={5}>{typo(sub)}</tspan>}</text></g>); })}</g>
        {pins.map(({ mk, x, y, z }) => { const [sx, sy] = pt(x, y, z); return (
          <Hover key={mk.id} as="g" tip={() => <MarkTip mk={mk} />}>
            <g className={`nb-pin${mk.sure ? '' : ' talk'}${mk.against ? ' against' : ''}${mk.fresh ? ' fresh' : ''}${picked === mk.id ? ' picked' : ''}`} onClick={() => pick(mk.id)} role="button" aria-label={KIND_LABEL[mk.kind]}>
              <path className="drop" d={`M${sx},${sy + 10}V${pt(x, y)[1]}`} /><g transform={`translate(${sx} ${sy})`}><g className="bob"><circle r={10} className="roundel" /><g className="glyph"><Glyph kind={mk.kind} /></g>{!mk.sure && <text y={4} className="q">?</text>}</g></g>
              {all && <text className="nb-pin-say" x={sx + 14} y={sy + 3}>{typo(KIND_LABEL[mk.kind])}{mk.against ? ', against you' : ''}</text>}
            </g>
          </Hover>); })}
      </svg>
      <div className="nb-ui nb-zoom" role="group" aria-label="Zoom">
        <button type="button" className="btn" onClick={() => setCam((c) => clamp({ ...c, k: c.k * 1.5 }))} aria-label="Come closer">+</button>
        <button type="button" className="btn" onClick={() => setCam((c) => clamp({ ...c, k: c.k / 1.5 }))} aria-label="Step back">−</button>
      </div>
    </div>
  );
}
/** A string of pennants across the street, where they think well of him. */
function Bunting({ x, y }: { x: number; y: number }) {
  const a = pt(x, y - 0.1, 26), b = pt(x, y + 2.1, 15), n = 6;
  return <g className="nb-bunt"><path d={`M${a.join(',')}Q${(a[0] + b[0]) / 2},${(a[1] + b[1]) / 2 + 7} ${b.join(',')}`} />{Array.from({ length: n }, (_, i) => { const t = (i + 0.5) / n, px = a[0] + (b[0] - a[0]) * t, py = a[1] + (b[1] - a[1]) * t + 7 * 2 * t * (1 - t) * 2 * 0.5; return <polygon key={i} points={`${px - 2.2},${py} ${px + 2.2},${py} ${px},${py + 5}`} />; })}</g>;
}
export { Smoke };
