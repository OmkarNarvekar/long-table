// The street map: the engraved plate with the neighbourhoods laid over it, hatched for whoever holds each.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { MapHood, MapMark, MapView, OutfitRow } from '../sim/viewtypes';
import { edition } from '#edition/ui';
import { Hover } from './components';
import { boroughPaths, hoodCells, inside, rand01, VIEW, type Cell, type Pt } from './map';
import { PlateDefs, PlateFrame, PlateOver, PlateUnder } from './engraving';

export type MapMode = 'control' | 'heat' | 'money' | 'activity' | 'relations';
export const MODES: { key: MapMode; label: string; hint: string }[] = [
  { key: 'control', label: 'Control', hint: 'Who holds each neighbourhood, and how hard.' },
  { key: 'heat', label: 'Heat', hint: 'Where the precinct is looking. Darker means closer to a raid.' },
  { key: 'money', label: 'Money', hint: 'What the places pay. Yours in green, the others\' where you hold enough ground to hear it.' },
  { key: 'activity', label: 'Activity', hint: 'Where things are happening: operations, jobs, raids and killings.' },
  { key: 'relations', label: 'Relations', hint: 'Where your friends and your rivals live and keep their places.' },
];

export const LEVEL_OPACITY: Record<string, number> = { presence: 0.28, foothold: 0.5, control: 0.78, dominion: 1 };
export const LEVEL_WORD: Record<string, string> = { presence: 'a presence', foothold: 'a foothold', control: 'control', dominion: 'dominion' };
export const WEALTH = ['', 'poor', 'working', 'decent', 'comfortable', 'rich'];

/** Hatching and a colour, one pair per outfit, the way a hand-coloured period map would show holdings. Pattern 0 is always yours. */
export function HatchDefs() {
  const line = (d: string, c: number, extra = '') => <path d={d} className={`h c${c}${extra}`} />;
  const dot = (cx: number, cy: number, r: number, c: number) => <circle cx={cx} cy={cy} r={r} className={`dotf c${c}`} />;
  return (
    <defs>
      <pattern id="hp0" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="5" height="5" className="mine-bg" />{line('M0,0V5', 0, ' mine')}</pattern>
      <pattern id="hp1" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">{line('M0,0V6', 1)}</pattern>
      <pattern id="hp2" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(-45)">{line('M0,0V6', 2)}</pattern>
      <pattern id="hp3" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">{line('M0,0V7', 3)}{line('M0,0H7', 3)}</pattern>
      <pattern id="hp4" width="6" height="6" patternUnits="userSpaceOnUse">{line('M0,3H6', 4)}</pattern>
      <pattern id="hp5" width="6" height="6" patternUnits="userSpaceOnUse">{line('M3,0V6', 5)}</pattern>
      <pattern id="hp6" width="5" height="5" patternUnits="userSpaceOnUse">{dot(2.5, 2.5, 1.1, 6)}</pattern>
      <pattern id="hp7" width="9" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(30)">{line('M0,0V9', 7)}{dot(5, 4.5, 1, 7)}</pattern>
      <pattern id="hp8" width="9" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(60)">{line('M0,0V9', 8)}</pattern>
      <pattern id="hp9" width="4" height="4" patternUnits="userSpaceOnUse">{line('M0,2H4', 9, ' heavy')}</pattern>
      <pattern id="hp10" width="4" height="4" patternUnits="userSpaceOnUse">{dot(2, 2, 0.8, 10)}</pattern>
      <pattern id="hp11" width="8" height="8" patternUnits="userSpaceOnUse">{line('M0,0H8', 11)}{line('M0,0V8', 11)}</pattern>
      <pattern id="hp12" width="8" height="8" patternUnits="userSpaceOnUse">{dot(4, 4, 0.8, 12)}</pattern>
    </defs>
  );
}

export function Swatch({ pattern, size = 18 }: { pattern: number; size?: number }) {
  return (
    <svg width={size} height={size} className="swatch" aria-hidden><HatchDefs /><rect width={size} height={size} className={`wash w${pattern}`} /><rect width={size} height={size} fill={`url(#hp${pattern})`} className="swatch-box" /></svg>
  );
}


const KIND_LABEL: Record<MapMark['kind'], string> = { takeover: 'A takeover', shakedown: 'A shakedown', hit: 'A contract', hijack: 'A hijacking', bombing: 'A bombing', job: 'Your work', raid: 'The law', blood: 'Blood', spoiled: 'Spoiled', retaliation: 'Reprisal' };

/** A small drawing for each kind of marker, in a box about 20 across and centred on zero. Plain strokes, like a surveyor's signs. */
function Glyph({ kind }: { kind: MapMark['kind'] }) {
  switch (kind) {
    case 'takeover': return <path d="M-3,-6V6M-3,-6H5L2.5,-2.5L5,1H-3" />;
    case 'shakedown': return <path d="M-4,-1H4M-4,2H4M0,-6V6M-3,-4C-3,-6 3,-6 3,-3C3,0 -3,0 -3,3C-3,6 3,6 3,4" />;
    case 'hit': return <><circle r="3.4" /><path d="M0,-7V-2M0,2V7M-7,0H-2M2,0H7" /></>;
    case 'hijack': return <><path d="M-7,-4H1V3H-7ZM1,-2H5L7,1V3H1" /><circle cx="-4" cy="4" r="1.3" /><circle cx="4" cy="4" r="1.3" /></>;
    case 'bombing': return <path d="M0,-7L1.8,-2.6L6.6,-3.4L3.2,0L6.6,3.4L1.8,2.6L0,7L-1.8,2.6L-6.6,3.4L-3.2,0L-6.6,-3.4L-1.8,-2.6Z" />;
    case 'job': return <path d="M-6,-2H6V5H-6ZM-2.5,-2V-5H2.5V-2M-6,1.5H6" />;
    case 'raid': return <path d="M0,-7L2,-2.2L7,-2L3,1.4L4.4,6.4L0,3.6L-4.4,6.4L-3,1.4L-7,-2L-2,-2.2Z" />;
    case 'blood': return <path d="M0,-7C4,-1 5,1 5,3C5,5.5 2.8,7 0,7C-2.8,7 -5,5.5 -5,3C-5,1 -4,-1 0,-7Z" />;
    default: return <circle r="3" />;
  }
}

/** Where on a neighbourhood's cell a place of business stands: a fixed, believable spot (not the same two places on one corner). */
const spotCache = new Map<string, Pt>();
function spotFor(cell: Cell, key: number): Pt {
  const id = `${cell.id}:${key}`;
  const hit = spotCache.get(id);
  if (hit) return hit;
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
  for (const [x, y] of cell.poly) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
  let spot: Pt = cell.label;
  for (let i = 0; i < 14; i++) {
    const p: Pt = [x0 + (x1 - x0) * (0.12 + 0.76 * rand01(key * 7 + 3, i * 2)), y0 + (y1 - y0) * (0.12 + 0.76 * rand01(key * 7 + 3, i * 2 + 1))];
    if (inside(cell.poly, p)) { spot = p; break; }
  }
  spotCache.set(id, spot);
  return spot;
}

interface Cam { x: number; y: number; k: number }
const K_MIN = 1, K_MAX = 7;
const clampCam = (c: Cam): Cam => ({ k: Math.max(K_MIN, Math.min(K_MAX, c.k)), x: Math.max(VIEW.x, Math.min(VIEW.x + VIEW.w, c.x)), y: Math.max(VIEW.y, Math.min(VIEW.y + VIEW.h, c.y)) });

export interface MapProps {
  m: MapView; byId: Map<number, OutfitRow>; sel?: number; onSel: (id: number | undefined) => void;
  mode: MapMode; onMode: (m: MapMode) => void;
  /** Ask the map to fly to a neighbourhood. Change `n` to ask again. */
  focus?: { hood: number; n: number; venue?: number };
  marked?: string; onMark: (id: string, hood: number) => void;
}

/** The street map: the engraved plate, now a window onto the city that pans and zooms, with the neighbourhoods shaded for the chosen map mode,
 *  markers for what is going on, and more detail the closer you come. */
export function CityMap({ m, byId, sel, onSel, mode, onMode, focus, marked, onMark }: MapProps) {
  const cells = useMemo(() => hoodCells(), []);
  const boroughs = useMemo(() => boroughPaths(), []);
  const box = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ w: 800, h: 600 });
  const [cam, setCam] = useState<Cam>({ x: VIEW.x + VIEW.w / 2, y: VIEW.y + VIEW.h / 2, k: 1 });
  const camRef = useRef(cam);
  camRef.current = cam;
  const sizeRef = useRef(size);
  sizeRef.current = size;
  const moved = useRef(false);
  const fly = useRef(0);

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setSize({ w: Math.max(200, el.clientWidth), h: Math.max(200, el.clientHeight) }));
    ro.observe(el);
    setSize({ w: Math.max(200, el.clientWidth), h: Math.max(200, el.clientHeight) });
    return () => ro.disconnect();
  }, []);

  const fit = Math.min(size.w / VIEW.w, size.h / VIEW.h);
  const s = fit * cam.k;
  const px = 1 / s; // one screen pixel, in map units
  const vw = size.w / s, vh = size.h / s;

  const flyTo = useCallback((to: Cam, ms = 450) => {
    cancelAnimationFrame(fly.current);
    const from = camRef.current, t0 = performance.now();
    const target = clampCam(to);
    const step = (t: number) => {
      const u = Math.min(1, (t - t0) / ms), e = u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;
      setCam({ x: from.x + (target.x - from.x) * e, y: from.y + (target.y - from.y) * e, k: from.k * Math.pow(target.k / from.k, e) });
      if (u < 1) fly.current = requestAnimationFrame(step);
    };
    fly.current = requestAnimationFrame(step);
  }, []);

  const home = cells[m.playerHood];
  const homeCam = useCallback((): Cam => ({ x: home?.label[0] ?? VIEW.x + VIEW.w / 2, y: home?.label[1] ?? VIEW.y + VIEW.h / 2, k: 2.1 }), [home]);
  const started = useRef(false);
  useEffect(() => { if (!started.current && box.current && box.current.clientWidth > 0) { started.current = true; setCam(clampCam(homeCam())); } }, [size, homeCam]);
  useEffect(() => {
    if (!focus) return;
    const c = cells[focus.hood];
    if (!c) return;
    if (focus.venue !== undefined) { const [x, y] = spotFor(c, focus.venue); flyTo({ x, y, k: Math.max(camRef.current.k, 5) }); return; }
    flyTo({ x: c.label[0], y: c.label[1], k: Math.max(camRef.current.k, 3.2) });
  }, [focus?.n]); // eslint-disable-line react-hooks/exhaustive-deps

  // wheel zooms about the pointer; it has to be a native listener to be allowed to stop the page scrolling
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      cancelAnimationFrame(fly.current);
      const c = camRef.current, sz = sizeRef.current, r = el.getBoundingClientRect();
      const sc = Math.min(sz.w / VIEW.w, sz.h / VIEW.h) * c.k;
      const wx = c.x + (e.clientX - r.left - sz.w / 2) / sc, wy = c.y + (e.clientY - r.top - sz.h / 2) / sc;
      const k = Math.max(K_MIN, Math.min(K_MAX, c.k * Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0016))));
      const s2 = Math.min(sz.w / VIEW.w, sz.h / VIEW.h) * k;
      setCam(clampCam({ k, x: wx - (e.clientX - r.left - sz.w / 2) / s2, y: wy - (e.clientY - r.top - sz.h / 2) / s2 }));
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, []);

  // drag to pan, two fingers to pinch
  const ptrs = useRef(new Map<number, { x: number; y: number }>());
  const gesture = useRef<{ x: number; y: number; cam: Cam; d: number } | null>(null);
  const onDown = (e: React.PointerEvent) => {
    if ((e.target as Element).closest('.map-ui')) return;
    cancelAnimationFrame(fly.current);
    ptrs.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    moved.current = false;
    const pts = [...ptrs.current.values()];
    gesture.current = { x: pts[0].x, y: pts[0].y, cam: camRef.current, d: pts.length > 1 ? Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y) : 0 };
    const move = (ev: PointerEvent) => {
      if (!ptrs.current.has(ev.pointerId)) return;
      ptrs.current.set(ev.pointerId, { x: ev.clientX, y: ev.clientY });
      const g = gesture.current;
      if (!g) return;
      const ps = [...ptrs.current.values()];
      const sz = sizeRef.current;
      if (ps.length > 1 && g.d > 0) {
        const d = Math.hypot(ps[0].x - ps[1].x, ps[0].y - ps[1].y);
        moved.current = true;
        const k = Math.max(K_MIN, Math.min(K_MAX, g.cam.k * (d / g.d)));
        const cx = (ps[0].x + ps[1].x) / 2, cy = (ps[0].y + ps[1].y) / 2;
        const s0 = Math.min(sz.w / VIEW.w, sz.h / VIEW.h) * g.cam.k;
        setCam(clampCam({ k, x: g.cam.x - (cx - g.x) / s0, y: g.cam.y - (cy - g.y) / s0 }));
        return;
      }
      const dx = ev.clientX - g.x, dy = ev.clientY - g.y;
      if (!moved.current && Math.hypot(dx, dy) < 5) return;
      moved.current = true;
      const sc = Math.min(sz.w / VIEW.w, sz.h / VIEW.h) * g.cam.k;
      setCam(clampCam({ k: g.cam.k, x: g.cam.x - dx / sc, y: g.cam.y - dy / sc }));
    };
    const up = (ev: PointerEvent) => {
      ptrs.current.delete(ev.pointerId);
      if (ptrs.current.size === 0) { gesture.current = null; window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up); window.removeEventListener('pointercancel', up); setTimeout(() => { moved.current = false; }, 0); }
      else { const pts = [...ptrs.current.values()]; gesture.current = { x: pts[0].x, y: pts[0].y, cam: camRef.current, d: 0 }; }
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
  };
  const zoomBy = (f: number) => flyTo({ ...camRef.current, k: camRef.current.k * f }, 220);

  const click = (id: number) => { if (!moved.current) onSel(id); };

  // what to shade, by mode
  const maxIncome = useMemo(() => Math.max(1, ...m.hoods.map((h) => h.income ?? 0)), [m]);
  const maxRival = useMemo(() => Math.max(1, ...m.hoods.map((h) => h.rivalIncome ?? 0)), [m]);
  const marksBy = useMemo(() => { const r = new Map<number, MapMark[]>(); for (const k of m.marks) { const l = r.get(k.hood); if (l) l.push(k); else r.set(k.hood, [k]); } return r; }, [m]);

  const layer = useMemo(() => cells.map((cell) => {
    const h = m.hoods[cell.id];
    if (!h) return null;
    const top = h.control[0];
    const nm = (marksBy.get(cell.id) ?? []).length;
    return (
      <Hover key={cell.id} as="g" tip={() => <HoodTip h={h} byId={byId} marks={marksBy.get(cell.id) ?? []} />}>
        <g className={`cell${sel === cell.id ? ' sel' : ''}${h.heat > 55 ? ' hot' : ''}${m.playerHood === cell.id ? ' home' : ''}`} onClick={() => click(cell.id)} role="button" aria-label={h.name}>
          <path d={cell.path} className="cell-bg" />
          {mode === 'control' && <>
            {top && <path d={cell.path} className={`wash w${top.pattern}`} style={{ opacity: 0.06 + (LEVEL_OPACITY[top.level] ?? 0.3) * 0.2 }} />}
            {top && <path d={cell.path} fill={`url(#hp${top.pattern})`} style={{ opacity: LEVEL_OPACITY[top.level] ?? 0.3 }} />}
            {h.control[1] && h.control[1].share >= 0.25 && <path d={cell.path} fill={`url(#hp${h.control[1].pattern})`} style={{ opacity: 0.22 }} />}
          </>}
          {top && mode !== 'control' && <path d={cell.path} fill={`url(#hp${top.pattern})`} style={{ opacity: 0.09 }} />}
          {mode === 'heat' && <path d={cell.path} className="m-heat" style={{ opacity: Math.min(0.85, h.heat / 100) }} />}
          {mode === 'money' && h.income !== undefined && <path d={cell.path} className="m-own" style={{ opacity: 0.12 + 0.6 * Math.sqrt(h.income / maxIncome) }} />}
          {mode === 'money' && h.rivalIncome !== undefined && <path d={cell.path} className="m-their" style={{ opacity: 0.08 + 0.4 * Math.sqrt(h.rivalIncome / maxRival) }} />}
          {mode === 'activity' && nm > 0 && <path d={cell.path} className="m-act" style={{ opacity: Math.min(0.55, 0.1 + nm * 0.12) }} />}
          {mode === 'relations' && h.friends && <path d={cell.path} className="m-friend" style={{ opacity: Math.min(0.6, 0.2 + h.friends.length * 0.15) }} />}
          {mode === 'relations' && h.rivals && <path d={cell.path} className="m-rival" style={{ opacity: Math.min(0.6, 0.2 + h.rivals.length * 0.15) }} />}
          <path d={cell.path} className="cell-line" />
        </g>
      </Hover>
    );
  }), [cells, m, mode, sel, byId, marksBy, maxIncome, maxRival]); // eslint-disable-line react-hooks/exhaustive-deps

  const showHoods = cam.k >= 1.45, showVenues = cam.k >= 2.5, showNames = cam.k >= 4;
  // markers stand on their neighbourhood in a small ring
  const pins = useMemo(() => {
    const out: { mk: MapMark; x: number; y: number }[] = [];
    for (const [hid, list] of marksBy) {
      const c = cells[hid];
      if (!c) continue;
      list.forEach((mk, i) => {
        const a = (i / Math.max(1, list.length)) * Math.PI * 2 - Math.PI / 2;
        const r = list.length > 1 ? 1 : 0;
        out.push({ mk, x: c.label[0] + Math.cos(a) * r * 12 * (list.length > 3 ? 1.4 : 1), y: c.label[1] + Math.sin(a) * r * 12 * (list.length > 3 ? 1.4 : 1) - 8 });
      });
    }
    return out;
  }, [marksBy, cells]);

  return (
    <div className="map-stage" ref={box} onPointerDown={onDown}>
      <svg viewBox={`${cam.x - vw / 2} ${cam.y - vh / 2} ${vw} ${vh}`} className={`citymap mode-${mode}`} role="img" aria-label={`Map of New Harrow in ${m.year}`}>
        <HatchDefs />
        <PlateDefs />
        <g clipPath="url(#plate-inside)">
          <PlateUnder year={m.year} />
          {layer}
          {edition.OnMap && <edition.OnMap />}
          <PlateOver year={m.year} />
        </g>
        {cam.k < 1.25 && <PlateFrame />}
        {/* borough names while the city is small; neighbourhood names once there is room for them */}
        {!showHoods && boroughs.map((b) => <text key={b.name} x={b.label[0]} y={b.label[1]} className="borough-label" style={{ fontSize: 17 * px }}>{b.name}</text>)}
        {showHoods && cells.map((cell) => { const h = m.hoods[cell.id]; return h ? <text key={cell.id} x={cell.label[0]} y={cell.label[1]} className={`hood-label${m.playerHood === cell.id ? ' home' : ''}${sel === cell.id ? ' sel' : ''}`} style={{ fontSize: (cam.k > 3.4 ? 13 : 11) * px, strokeWidth: 3 * px }}>{h.name}</text> : null; })}
        {showHoods && mode === 'money' && cells.map((cell) => { const h = m.hoods[cell.id]; return h?.income ? <text key={cell.id} x={cell.label[0]} y={cell.label[1] + 12 * px} className="money-label" style={{ fontSize: 10.5 * px, strokeWidth: 3 * px }}>${h.income.toLocaleString()}</text> : null; })}
        {showHoods && mode === 'heat' && cells.map((cell) => { const h = m.hoods[cell.id]; return h && h.heat > 30 ? <text key={cell.id} x={cell.label[0]} y={cell.label[1] + 12 * px} className="heat-label" style={{ fontSize: 10 * px, strokeWidth: 3 * px }}>{h.heat > 55 ? 'raids coming' : 'watched'}</text> : null; })}
        {showHoods && mode === 'relations' && cells.map((cell) => { const h = m.hoods[cell.id]; return h && (h.friends || h.rivals) ? <text key={cell.id} x={cell.label[0]} y={cell.label[1] + 12 * px} className={h.rivals ? 'rival-label' : 'friend-label'} style={{ fontSize: 10 * px, strokeWidth: 3 * px }}>{h.friends ? `${h.friends.length} friend${h.friends.length > 1 ? 's' : ''}` : ''}{h.friends && h.rivals ? ', ' : ''}{h.rivals ? `${h.rivals.length} rival${h.rivals.length > 1 ? 's' : ''}` : ''}</text> : null; })}
        {showVenues && cells.map((cell) => (m.venuesByHood[cell.id] ?? []).map((v) => {
          const [x, y] = spotFor(cell, v.id);
          const o = v.owner !== undefined ? byId.get(v.owner) : undefined;
          const r = 3.2 * px * 1.7;
          return (
            <g key={v.id} className={`venue-icon${v.ours ? ' ours' : ''}${v.closed ? ' closed' : ''}${marked === `v${v.id}` ? ' picked' : ''}`} onClick={() => click(cell.id)}>
              <title>{`${v.name}, ${v.street}${o ? ` (${o.name})` : ''}${v.closed ? ', padlocked' : ''}`}</title>
              {v.front ? <rect x={x - r} y={y - r} width={r * 2} height={r * 2} className={`vi front c${o?.pattern ?? 'n'}`} /> : <path d={`M${x},${y - r * 1.2}L${x + r * 1.2},${y}L${x},${y + r * 1.2}L${x - r * 1.2},${y}Z`} className={`vi c${o?.pattern ?? 'n'}`} />}
              {(showNames || marked === `v${v.id}`) && <text x={x} y={y + r + 8 * px} className="venue-name" style={{ fontSize: 8.5 * px, strokeWidth: 2.4 * px }}>{v.name}</text>}
            </g>
          );
        }))}
        {pins.map(({ mk, x, y }) => {
          const R = 10 * px;
          const live = mk.stage === 'planned' || mk.stage === 'underway';
          return (
            <Hover key={mk.id} as="g" tip={() => <MarkTip mk={mk} />}>
              <g transform={`translate(${x} ${y})`} className={`pin k-${mk.kind}${mk.sure ? ' sure' : ' rumour'}${mk.fresh ? ' fresh' : ''}${mk.against ? ' against' : ''}${marked === mk.id ? ' picked' : ''}${live ? ' live' : ''}`}
                onClick={(e) => { e.stopPropagation(); if (!moved.current) onMark(mk.id, mk.hood); }} role="button" aria-label={`${KIND_LABEL[mk.kind]} in ${m.hoods[mk.hood]?.name}`}>
                {mk.fresh && <circle r={R} className="ping" />}
                {mk.against && <circle r={R * 1.35} className="against-ring" />}
                <circle r={R} className="roundel" />
                <g transform={`scale(${R / 10})`} className="glyph"><Glyph kind={mk.kind} /></g>
                {!mk.sure && <text y={R * 0.42} className="qmark" style={{ fontSize: R * 1.1 }}>?</text>}
              </g>
            </Hover>
          );
        })}
      </svg>
      <div className="map-ui map-modes" role="toolbar" aria-label="Map modes">
        {MODES.map((x) => <button key={x.key} type="button" className={`btn mode${mode === x.key ? ' on' : ''}`} onClick={() => onMode(x.key)} title={x.hint}>{x.label}</button>)}
      </div>
      <div className="map-ui map-zoom" role="group" aria-label="Zoom">
        <button type="button" className="btn" onClick={() => zoomBy(1.6)} aria-label="Zoom in">+</button>
        <button type="button" className="btn" onClick={() => zoomBy(1 / 1.6)} aria-label="Zoom out">−</button>
        <button type="button" className="btn" onClick={() => flyTo(homeCam())} title="Back to your own streets" aria-label="Home">⌂</button>
        <button type="button" className="btn" onClick={() => flyTo({ x: VIEW.x + VIEW.w / 2, y: VIEW.y + VIEW.h / 2, k: 1 })} title="The whole city" aria-label="Whole city">▢</button>
      </div>
      <div className="map-ui map-key"><ModeKey mode={mode} /></div>
    </div>
  );
}

function ModeKey({ mode }: { mode: MapMode }) {
  const tip = MODES.find((x) => x.key === mode)?.hint ?? '';
  return (
    <>
      <span className="small muted">{tip}</span>
      <span className="key-row">
        {mode === 'heat' && <><i className="kswatch m-heat" /> <span className="small">hot</span></>}
        {mode === 'money' && <><i className="kswatch m-own" /> <span className="small">yours</span> <i className="kswatch m-their" /> <span className="small">theirs</span></>}
        {mode === 'activity' && <><i className="kswatch m-act" /> <span className="small">busy</span></>}
        {mode === 'relations' && <><i className="kswatch m-friend" /> <span className="small">friends</span> <i className="kswatch m-rival" /> <span className="small">rivals</span></>}
        <span className="small muted">solid sign: known. dotted sign with a ?: talk.</span>
      </span>
    </>
  );
}

export function MarkTip({ mk }: { mk: MapMark }) {
  return (
    <>
      <h5>{KIND_LABEL[mk.kind]}{mk.sure ? '' : ', as the talk goes'}</h5>
      <div className="small">{mk.text}</div>
      {mk.op !== undefined && <div className="small muted" style={{ marginTop: 4 }}>Click to see what you can do about it.</div>}
    </>
  );
}

export function HoodTip({ h, byId, marks = [] }: { h: MapHood; byId: Map<number, OutfitRow>; marks?: MapMark[] }) {
  return (
    <>
      <h5>{h.name}</h5>
      <div className="small muted">{h.borough} · {WEALTH[h.wealth]}{h.docks ? ' · the docks' : ''}{h.night ? ' · nightlife' : ''}</div>
      {h.control.length === 0 && <div className="small" style={{ marginTop: 4 }}>Nobody's. {h.venues} places of business, all paying nobody.</div>}
      {h.control.slice(0, 4).map((x) => <div key={x.outfit} className="row"><span>{byId.get(x.outfit)?.name ?? 'an outfit'}</span><span>{LEVEL_WORD[x.level]}</span></div>)}
      {h.ears && <div className="small" style={{ marginTop: 4 }}>You hold {h.ears.word} here.{h.ears.grade === 'dominion' ? ' Nothing is planned here that you will not hear of.' : h.ears.grade === 'medium' ? ' You hear most of it while it happens.' : h.ears.grade === 'foothold' ? ' You hear of it after, and not always right.' : ' Only the big things reach you.'}</div>}
      {h.income !== undefined && <div className="small">Your places took ${h.income.toLocaleString()} last month.</div>}
      {h.heat > 30 && <div className="small blood" style={{ marginTop: 4 }}>{h.heat > 55 ? 'The precinct is under pressure to be seen doing something.' : 'The precinct is paying attention.'}</div>}
      {marks.slice(0, 3).map((k) => <div key={k.id} className={`small${k.sure ? '' : ' muted'}`} style={{ marginTop: 4 }}>{k.sure ? '' : '? '}{k.text}</div>)}
      {marks.length > 3 && <div className="small muted">and {marks.length - 3} more</div>}
      {h.friends && <div className="small" style={{ marginTop: 4 }}>Friends here: {h.friends.map((f) => f.first).join(', ')}.</div>}
      {h.rivals && <div className="small blood">Rivals here: {h.rivals.map((f) => f.first).join(', ')}.</div>}
    </>
  );
}
