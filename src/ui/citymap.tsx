// The street map: the engraved plate with the neighbourhoods laid over it, hatched for whoever holds each.
import { useMemo } from 'react';
import type { MapHood, MapView, OutfitRow } from '../sim/viewtypes';
import { Hover } from './components';
import { hoodCells, VIEW } from './map';
import { PlateDefs, PlateFrame, PlateOver, PlateUnder } from './engraving';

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
    </defs>
  );
}

export function Swatch({ pattern, size = 18 }: { pattern: number; size?: number }) {
  return (
    <svg width={size} height={size} className="swatch" aria-hidden><HatchDefs /><rect width={size} height={size} className={`wash w${pattern}`} /><rect width={size} height={size} fill={`url(#hp${pattern})`} className="swatch-box" /></svg>
  );
}

/** The engraved plate with the neighbourhoods laid over it: hatching for who holds each, and the names. */
export function CityMap({ m, byId, sel, onSel }: { m: MapView; byId: Map<number, OutfitRow>; sel?: number; onSel: (id: number) => void }) {
  const cells = useMemo(() => hoodCells(), []);
  return (
    <svg viewBox={`${VIEW.x} ${VIEW.y} ${VIEW.w} ${VIEW.h}`} className="citymap" role="img" aria-label={`Map of New Harrow in ${m.year}`}>
      <HatchDefs />
      <PlateDefs />
      <g clipPath="url(#plate-inside)">
        <PlateUnder year={m.year} />
        {cells.map((cell) => {
          const h = m.hoods[cell.id];
          if (!h) return null;
          const top = h.control[0];
          return (
            <Hover key={cell.id} as="g" tip={() => <HoodTip h={h} byId={byId} />}>
              <g className={`cell${sel === cell.id ? ' sel' : ''}${h.heat > 55 ? ' hot' : ''}${m.playerHood === cell.id ? ' home' : ''}`} onClick={() => onSel(cell.id)} role="button" aria-label={h.name}>
                <path d={cell.path} className="cell-bg" />
                {top && <path d={cell.path} className={`wash w${top.pattern}`} style={{ opacity: 0.06 + (LEVEL_OPACITY[top.level] ?? 0.3) * 0.2 }} />}
                {top && <path d={cell.path} fill={`url(#hp${top.pattern})`} style={{ opacity: LEVEL_OPACITY[top.level] ?? 0.3 }} />}
                {h.control[1] && h.control[1].share >= 0.25 && <path d={cell.path} fill={`url(#hp${h.control[1].pattern})`} style={{ opacity: 0.22 }} />}
                <path d={cell.path} className="cell-line" />
              </g>
            </Hover>
          );
        })}
        <PlateOver year={m.year} />
        {cells.map((cell) => {
          const h = m.hoods[cell.id];
          if (!h) return null;
          return <text key={cell.id} x={cell.label[0]} y={cell.label[1]} className={`hood-label${m.playerHood === cell.id ? ' home' : ''}`}>{h.name}</text>;
        })}
      </g>
      <PlateFrame />
    </svg>
  );
}

export function HoodTip({ h, byId }: { h: MapHood; byId: Map<number, OutfitRow> }) {
  return (
    <>
      <h5>{h.name}</h5>
      <div className="small muted">{h.borough} · {WEALTH[h.wealth]}{h.docks ? ' · the docks' : ''}{h.night ? ' · nightlife' : ''}</div>
      {h.control.length === 0 && <div className="small" style={{ marginTop: 4 }}>Nobody's. {h.venues} places of business, all paying nobody.</div>}
      {h.control.slice(0, 4).map((x) => <div key={x.outfit} className="row"><span>{byId.get(x.outfit)?.name ?? 'an outfit'}</span><span>{LEVEL_WORD[x.level]}</span></div>)}
      {h.heat > 30 && <div className="small blood" style={{ marginTop: 4 }}>{h.heat > 55 ? 'The precinct is under pressure to be seen doing something.' : 'The precinct is paying attention.'}</div>}
    </>
  );
}

