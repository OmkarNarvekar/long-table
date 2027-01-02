// The parts the model of a neighbourhood is drawn from: a box with three faces, a pitched roof, windows, a shopfront, smoke, a tree, a figure,
// and one drawing for each kind of place and each size of home. Everything is in tile coordinates (x across, y toward the viewer, z up in pixels).
import type { ReactNode } from 'react';
import type { BlockHome, VenueView } from '../../sim/viewtypes';
import { rand01 } from '../map';
import type { Fill, Lot } from './plan';

export const U = 32;
export const pt = (x: number, y: number, z = 0): [number, number] => [+((x - y) * U).toFixed(1), +(((x + y) * U) / 2 - z).toFixed(1)];
type P3 = [number, number, number?];
export const P = (...ps: P3[]) => ps.map(([x, y, z]) => pt(x, y, z).join(',')).join(' ');
/** The face toward the viewer's left (it runs along x), the face toward his right (it runs along y), and flat on the ground. */
const ML = (x: number, y: number, z = 0) => `matrix(1 .5 0 1 ${pt(x, y, z).join(' ')})`, MR = (x: number, y: number, z = 0) => `matrix(1 -.5 0 1 ${pt(x, y, z).join(' ')})`;
export const MG = (x: number, y: number) => `matrix(1 .5 -1 .5 ${pt(x, y).join(' ')})`;

interface BoxP { x: number; y: number; w: number; d: number; h: number; z?: number; c?: string; l?: ReactNode; r?: ReactNode; t?: ReactNode; open?: boolean }
export function Box({ x, y, w, d, h, z = 0, c = '', l, r, t, open }: BoxP) {
  return (
    <g className={`bx ${c}`}>
      <g transform={ML(x, y + d, z)}><rect className="f l" x={0} y={-h} width={w * U} height={h} />{l}</g>
      <g transform={MR(x + w, y + d, z)}><rect className="f r" x={0} y={-h} width={d * U} height={h} />{r}</g>
      {!open && <polygon className="f t" points={P([x, y, z + h], [x + w, y, z + h], [x + w, y + d, z + h], [x, y + d, z + h])} />}
      {t}
    </g>
  );
}
/** A pitched roof on a box of that size. The ridge runs along x, or along y. */
function Gable({ x, y, w, d, h, r, along = 'x' }: { x: number; y: number; w: number; d: number; h: number; r: number; along?: 'x' | 'y' }) {
  if (along === 'x') return <g className="bx"><polygon className="f t" points={P([x, y, h], [x + w, y, h], [x + w, y + d / 2, h + r], [x, y + d / 2, h + r])} /><polygon className="f roof" points={P([x, y + d, h], [x + w, y + d, h], [x + w, y + d / 2, h + r], [x, y + d / 2, h + r])} /><polygon className="f r" points={P([x + w, y + d, h], [x + w, y, h], [x + w, y + d / 2, h + r])} /></g>;
  return <g className="bx"><polygon className="f t" points={P([x, y, h], [x, y + d, h], [x + w / 2, y + d, h + r], [x + w / 2, y, h + r])} /><polygon className="f roof r" points={P([x + w, y, h], [x + w, y + d, h], [x + w / 2, y + d, h + r], [x + w / 2, y, h + r])} /><polygon className="f l" points={P([x, y + d, h], [x + w, y + d, h], [x + w / 2, y + d, h + r])} /></g>;
}
/** Rows of windows on a face `W` wide, above `base`. `lit` is how many in ten have a lamp on. */
function Wins({ W, h, floors, base = 0, seed, lit, dark }: { W: number; h: number; floors: number; base?: number; seed: number; lit: number; dark?: boolean }) {
  const fh = (h - base - 3) / floors, cols = Math.max(1, Math.floor((W - 5) / 8.5)), gap = (W - 6) / cols, out: ReactNode[] = [];
  for (let f = 0; f < floors; f++) for (let c = 0; c < cols; c++) {
    const k = rand01(seed * 3 + f * 11, c * 7 + 1), on = !dark && k < lit;
    out.push(<rect key={`${f}.${c}`} className={`win${on ? ' on' : ''}${on && k < lit * 0.22 ? ' fl' : ''}`} style={on && k < lit * 0.22 ? { animationDelay: `${-Math.round(k * 90)}s` } : undefined} x={3 + c * gap + (gap - 4.4) / 2} y={-(base + (f + 1) * fh) + 2} width={4.4} height={Math.max(4, fh - 5)} />);
  }
  return <>{out}</>;
}
/** A shopfront on a face `W` wide: the window, the door, the board over them and the awning, in the colour of whoever it pays. */
function Front({ W, side, col, shut, wide, lamp }: { W: number; side: 'l' | 'r'; col?: number; shut?: boolean; wide?: boolean; lamp?: boolean }) {
  const o = side === 'l' ? -5 : 5, a = 2, b = W - 2;
  return (
    <g className={`front${shut ? ' shut' : ''}`}>
      {wide ? <rect className="gate" x={4} y={-13} width={W - 8} height={13} /> : <><rect className={`glass${shut ? '' : ' on'}`} x={4} y={-12} width={W - 15} height={8} /><rect className="door" x={W - 9} y={-12} width={5} height={12} /></>}
      <rect className={`board${col !== undefined ? ` oc${col}` : ''}`} x={a} y={-17.5} width={b - a} height={3.4} />
      {!wide && !shut && <polygon className={`awn${col !== undefined ? ` oc${col}` : ''}`} points={`${a},-14 ${b},-14 ${b + o},-8.5 ${a + o},-8.5`} />}
      {shut && <path className="x" d={`M4,-12L${W - 4},0M${W - 4},-12L4,0`} />}
      {lamp && !shut && <circle className="lamp" cx={W - 6.5} cy={-14.5} r={1.5} />}
    </g>
  );
}
export const Smoke = ({ x, y, z, seed = 0, big }: { x: number; y: number; z: number; seed?: number; big?: boolean }) => <g transform={`translate(${pt(x, y, z).join(' ')})`} className="smk">{[0, 1, 2].map((i) => <circle key={i} r={big ? 3.4 : 2.3} style={{ animationDelay: `${-(i * 1.5 + (seed % 7) * 0.4)}s` }} />)}</g>;
export const Tree = ({ x, y, seed }: { x: number; y: number; seed: number }) => { const [sx, sy] = pt(x, y), r = 5 + (seed % 4); return <g className="tree"><path d={`M${sx},${sy}v${-7}`} /><circle cx={sx} cy={sy - 8 - r * 0.6} r={r} /><circle cx={sx + 2.5} cy={sy - 6 - r * 0.4} r={r * 0.6} /></g>; };
/** Somebody standing there. `c` says whose he is: `mine`, `law`, or nobody's. */
export const Man = ({ x, y, c = '' }: { x: number; y: number; c?: string }) => { const [sx, sy] = pt(x, y); return <g className={`man ${c}`}><path d={`M${sx},${sy - 1}v-5.4`} /><circle cx={sx} cy={sy - 8} r={1.7} /></g>; };
const Flag = ({ x, y, z, col }: { x: number; y: number; z: number; col?: number }) => { const [sx, sy] = pt(x, y, z); return <g className="flag"><path d={`M${sx},${sy}v-13`} /><polygon className={col !== undefined ? `oc${col}` : 'plain'} points={`${sx},${sy - 13} ${sx + 9},${sy - 10.5} ${sx},${sy - 8}`} /></g>; };
const Chimney = ({ x, y, z, seed, smoke }: { x: number; y: number; z: number; seed: number; smoke?: boolean }) => <><Box x={x} y={y} w={0.1} d={0.1} h={7} z={z} c="dim" />{smoke && <Smoke x={x + 0.05} y={y + 0.05} z={z + 9} seed={seed} />}</>;
const Tank = ({ x, y, z }: { x: number; y: number; z: number }) => { const [sx, sy] = pt(x, y, z); return <g className="tank"><path d={`M${sx - 4},${sy}v-5M${sx + 4},${sy}v-5`} /><rect x={sx - 4.5} y={sy - 13} width={9} height={8} /><path d={`M${sx - 5.5},${sy - 13}L${sx},${sy - 17}L${sx + 5.5},${sy - 13}Z`} /></g>; };
/** A low fence round a lot. */
const Fence = ({ x, y, w = 1, d = 1 }: { x: number; y: number; w?: number; d?: number }) => <g className="fence"><polygon points={P([x, y, 4], [x + w, y, 4], [x + w, y + d, 4], [x, y + d, 4])} /><path d={[[x, y], [x + w, y], [x + w, y + d], [x, y + d]].map(([a, b]) => `M${pt(a, b).join(',')}L${pt(a, b, 4).join(',')}`).join('')} /></g>;

export interface Ctx { year: number; lit: number; col: (owner?: number) => number | undefined }
export interface Built { el: ReactNode; top: number; /** Where its name hangs from. */ cx: number; cy: number }
const I = 0.09;

// ---------------------------------------------------------------- places of business

const FLOORS: Record<string, number> = { candy_store: 1, storefront: 1, laundromat: 1, garage: 1, bar: 2, bakery: 2, restaurant: 2, social_club: 2, nightclub: 2, union_hall: 2 };
export function venue(v: VenueView, lot: Lot, c: Ctx): Built {
  const { x, y, w } = lot, col = c.col(v.owner), side = lot.face === 's' ? 'l' : lot.face === 'e' ? 'r' : undefined, shut = v.closed, seed = v.id, cx = x + w / 2, cy = y + 0.5;
  const guard = v.ours && !shut ? <Man x={side === 'r' ? x + 1.04 : x + 0.72} y={side === 'r' ? y + 0.7 : y + 1.05} c="mine" /> : null;
  const hot = v.heat > 30 ? <circle className="hot" cx={pt(cx, cy).at(0)} cy={pt(cx, y + 1)[1] - 3} r={3} /> : null;
  const wrap = (el: ReactNode, top: number): Built => ({ el: <>{el}{guard}{hot}</>, top, cx, cy });
  switch (v.kind) {
    case 'pier': {
      // a deck out over the water, a shed on it, and a boat tied up alongside
      const boat = rand01(seed, 4) < 0.75;
      return wrap(<>
        <Box x={x + 0.25} y={y - 0.15} w={1.1} d={2.5} h={4} c="deck" />
        <Box x={x + 0.35} y={y + 0.1} w={0.9} d={1.1} h={15} c={shut ? 'dim' : ''} l={<Front W={0.9 * U} side="l" col={col} shut={shut} wide />} r={<Wins W={1.1 * U} h={15} floors={1} seed={seed} lit={c.lit} dark={shut} />} /><Gable x={x + 0.35} y={y + 0.1} w={0.9} d={1.1} h={15} r={7} along="y" />
        <Box x={x + 0.45} y={y + 1.5} w={0.3} d={0.3} h={5} c="dim" /><Box x={x + 0.85} y={y + 1.7} w={0.3} d={0.3} h={8} c="dim" />
        <Flag x={x + 0.8} y={y + 0.65} z={22} col={col} />
        {boat && <g className="boat"><Box x={x + 1.45} y={y + 0.5} w={0.42} d={1.7} h={6} c="hull" /><Box x={x + 1.5} y={y + 1.0} w={0.32} d={0.6} h={6} z={6} /><Box x={x + 1.6} y={y + 1.2} w={0.12} d={0.12} h={9} z={12} c="dim" />{!shut && <Smoke x={x + 1.66} y={y + 1.26} z={23} seed={seed} big />}</g>}
      </>, 30);
    }
    case 'warehouse': {
      const ww = w - 0.14;
      return wrap(<>
        <Box x={x + 0.07} y={y + 0.1} w={ww} d={0.8} h={24} l={side === 'l' ? <><rect className="gate" x={6} y={-15} width={15} height={15} /><rect className="gate" x={ww * U - 22} y={-15} width={15} height={15} /><rect className={`board${col !== undefined ? ` oc${col}` : ''}`} x={3} y={-21} width={ww * U - 6} height={3.4} />{shut && <path className="x" d={`M6,-15L21,0M21,-15L6,0`} />}</> : <Wins W={ww * U} h={24} floors={1} base={12} seed={seed} lit={c.lit} dark={shut} />} r={<Wins W={0.8 * U} h={24} floors={1} base={12} seed={seed + 1} lit={c.lit} dark={shut} />} />
        <Gable x={x + 0.07} y={y + 0.1} w={ww} d={0.8} h={24} r={8} />
        {side === 'l' && !shut && <><Box x={x + 0.3} y={y + 0.93} w={0.16} d={0.12} h={5} c="dim" /><Box x={x + 0.5} y={y + 0.95} w={0.12} d={0.1} h={3.5} c="dim" /></>}
        <Flag x={x + 0.2} y={y + 0.5} z={32} col={col} />
      </>, 36);
    }
    case 'yard': return wrap(<>
      <Fence x={x + 0.05} y={y + 0.08} w={w - 0.1} d={0.86} />
      <Box x={x + 0.12} y={y + 0.15} w={0.34} d={0.3} h={11} l={<Wins W={0.34 * U} h={11} floors={1} seed={seed} lit={c.lit} dark={shut} />} /><Box x={x + 0.6} y={y + 0.2} w={0.3} d={0.26} h={6} c="dim" /><Box x={x + 0.66} y={y + 0.24} w={0.2} d={0.18} h={4} z={6} c="dim" />
      {w > 1 && <><Box x={x + 1.1} y={y + 0.2} w={0.5} d={0.2} h={5} c="dim" /><Box x={x + 1.2} y={y + 0.55} w={0.44} d={0.24} h={7} c="truck" /><Box x={x + 1.64} y={y + 0.57} w={0.16} d={0.2} h={5} c="truck" /></>}
      <g className="crane"><path d={`M${pt(x + 0.75, y + 0.68).join(',')}L${pt(x + 0.75, y + 0.68, 30).join(',')}L${pt(x + 0.3, y + 0.68, 24).join(',')}M${pt(x + 0.75, y + 0.68, 30).join(',')}L${pt(x + 0.95, y + 0.68, 22).join(',')}M${pt(x + 0.36, y + 0.68, 25).join(',')}v9`} /></g>
      <Flag x={x + 0.29} y={y + 0.3} z={11} col={col} />{shut && <path className="x" d={`M${pt(x + 0.1, y + 0.94, 4).join(',')}L${pt(x + w - 0.1, y + 0.94, 0).join(',')}`} />}
    </>, 32);
    case 'track': return wrap(<>
      <g transform={MG(x + 0.08, y + 0.1)} className="trk"><rect x={0} y={0} width={(w - 0.16) * U} height={0.8 * U} rx={0.38 * U} /><rect x={5} y={5} width={(w - 0.16) * U - 10} height={0.8 * U - 10} rx={0.3 * U} /></g>
      <Box x={x + 0.25} y={y - 0.02} w={w - 0.5} d={0.2} h={13} l={<Wins W={(w - 0.5) * U} h={13} floors={1} seed={seed} lit={c.lit} dark={shut} />} /><polygon className="f roof" points={P([x + 0.25, y - 0.02, 13], [x + w - 0.25, y - 0.02, 13], [x + w - 0.25, y + 0.3, 18], [x + 0.25, y + 0.3, 18])} />
      <Flag x={x + 0.3} y={y} z={14} col={col} /><Flag x={x + w - 0.3} y={y} z={14} col={col} />
    </>, 30);
    case 'garage': {
      const l = <Front W={0.82 * U} side="l" col={col} shut={shut} wide />, r = <Front W={0.78 * U} side="r" col={col} shut={shut} wide />;
      return wrap(<>
        <Box x={x + I} y={y + 0.12} w={0.82} d={0.78} h={17} c={shut ? 'dim' : ''} l={side === 'l' ? l : <Wins W={0.82 * U} h={17} floors={1} seed={seed} lit={c.lit} dark={shut} />} r={side === 'r' ? r : <Wins W={0.78 * U} h={17} floors={1} seed={seed + 2} lit={c.lit} dark={shut} />} />
        {c.year >= 1912 && side && <Box x={side === 'l' ? x + 0.18 : x + 0.96} y={side === 'l' ? y + 0.95 : y + 0.2} w={0.07} d={0.07} h={8} c="pump" />}
        <Flag x={x + 0.2} y={y + 0.2} z={17} col={col} />
      </>, 22);
    }
    default: {
      const club = v.kind === 'nightclub', hall = v.kind === 'union_hall', social = v.kind === 'social_club', floors = Math.min(lot.near ? 2 : 4, (FLOORS[v.kind] ?? 1) + Math.max(0, v.tier - 1)), h = 19 + (floors - 1) * 12.5, bw = 1 - 2 * I, lit = social ? c.lit * 0.5 : club ? 1 : c.lit;
      const face = (W: number, s: 'l' | 'r', front: boolean) => <>{front ? <Front W={W} side={s} col={col} shut={shut} lamp={v.kind === 'bar' || club} /> : <Wins W={W} h={19} floors={1} seed={seed + 5} lit={lit} dark={shut} />}{floors > 1 && <Wins W={W} h={h} floors={floors - 1} base={19} seed={seed + (s === 'l' ? 0 : 9)} lit={lit} dark={shut} />}{hall && front && <path className="ped" d={`M2,${-h + 1}L${W / 2},${-h - 8}L${W - 2},${-h + 1}`} />}</>;
      return wrap(<>
        <Box x={x + I} y={y + I} w={bw} d={bw} h={h} c={shut ? 'dim' : ''} l={face(bw * U, 'l', side === 'l')} r={face(bw * U, 'r', side === 'r')} t={<polygon className="cornice" points={P([x + I + 0.05, y + I + 0.05, h], [x + 1 - I - 0.05, y + I + 0.05, h], [x + 1 - I - 0.05, y + 1 - I - 0.05, h], [x + I + 0.05, y + 1 - I - 0.05, h])} />} />
        {v.kind === 'bakery' && <Chimney x={x + 0.25} y={y + 0.25} z={h} seed={seed} smoke={!shut} />}
        {v.kind === 'laundromat' && !shut && <Smoke x={x + 0.7} y={y + 0.3} z={h + 2} seed={seed} />}
        {v.kind === 'restaurant' && <Chimney x={x + 0.6} y={y + 0.22} z={h} seed={seed} smoke={!shut} />}
        {club && <g className={`marq${shut ? ' off' : ''}`}>{side === 'r' ? <g transform={MR(x + 1 - I, y + 0.55, h - 2)}><rect x={0} y={-17} width={5} height={17} />{[0, 1, 2, 3].map((i) => <circle key={i} cx={2.5} cy={-14.5 + i * 4} r={1.1} style={{ animationDelay: `${i * 0.25}s` }} />)}</g> : <g transform={ML(x + 0.28, y + 1 - I, h - 2)}><rect x={0} y={-17} width={5} height={17} />{[0, 1, 2, 3].map((i) => <circle key={i} cx={2.5} cy={-14.5 + i * 4} r={1.1} style={{ animationDelay: `${i * 0.25}s` }} />)}</g>}</g>}
        {(hall || social || v.ours || !side) && <Flag x={x + 0.5} y={y + 0.5} z={h} col={col} />}
        {v.racket && !shut && <circle className="back" cx={pt(x + 1 - I, y + 0.2, 6)[0]} cy={pt(x + 1 - I, y + 0.2, 6)[1]} r={1.6} />}
      </>, h + (club ? 16 : 6));
    }
  }
}

// ---------------------------------------------------------------- homes

/** A room is one lit window in a tenement; a flat is a floor of a smaller building; a house has a roof and a chimney; a big house has a wing, a wall and trees. */
export function home(hm: BlockHome, lot: Lot, c: Ctx, seed: number): Built {
  const { x, y } = lot, you = hm.tone === 'you', cls = `hm t-${hm.tone}`, cx = x + 0.5, cy = y + 0.5, lit = Math.max(0.15, c.lit);
  const mark = (z: number) => (hm.pattern !== undefined || you ? <Flag x={x + 0.5} y={y + 0.45} z={z} col={you ? 0 : hm.pattern} /> : null);
  if (hm.grade === 3) {
    const car = c.year >= 1915;
    return { cx, cy, top: 44, el: <g className={cls}>
      <Fence x={x + 0.02} y={y + 0.02} w={0.96} d={0.96} />
      <Box x={x + 0.12} y={y + 0.16} w={0.24} d={0.5} h={17} l={<Wins W={0.24 * U} h={17} floors={2} seed={seed + 3} lit={lit} />} />
      <Box x={x + 0.36} y={y + 0.12} w={0.5} d={0.62} h={25} l={<><Wins W={0.5 * U} h={25} floors={2} seed={seed} lit={lit + 0.3} /><rect className="door own" x={6} y={-9} width={4.5} height={9} /><path className="col" d="M3,-11V0M13.5,-11V0M2,-11H14.5" /></>} r={<Wins W={0.62 * U} h={25} floors={2} seed={seed + 1} lit={lit + 0.3} />} />
      <Gable x={x + 0.36} y={y + 0.12} w={0.5} d={0.62} h={25} r={11} /><Chimney x={x + 0.72} y={y + 0.24} z={31} seed={seed} smoke /><Chimney x={x + 0.44} y={y + 0.24} z={31} seed={seed + 3} />
      <Tree x={x + 0.16} y={y + 0.86} seed={seed} /><Tree x={x + 0.9} y={y + 0.12} seed={seed + 1} />
      {car && <><Box x={x + 0.56} y={y + 0.8} w={0.3} d={0.13} h={3.5} c="truck" /><Box x={x + 0.62} y={y + 0.81} w={0.15} d={0.11} h={3} z={3.5} c="truck" /></>}
      {mark(36)}
    </g> };
  }
  if (hm.grade === 2) return { cx, cy, top: 34, el: <g className={cls}>
    <Box x={x + 0.2} y={y + 0.2} w={0.6} d={0.56} h={19} l={<><Wins W={0.6 * U} h={19} floors={2} seed={seed} lit={lit + 0.3} /><rect className="door own" x={13} y={-8.5} width={4} height={8.5} /></>} r={<Wins W={0.56 * U} h={19} floors={2} seed={seed + 1} lit={lit + 0.3} />} />
    <Gable x={x + 0.2} y={y + 0.2} w={0.6} d={0.56} h={19} r={10} along={seed % 2 ? 'x' : 'y'} /><Chimney x={x + 0.3} y={y + 0.3} z={24} seed={seed} smoke />
    <Fence x={x + 0.06} y={y + 0.06} w={0.88} d={0.88} />{seed % 3 === 0 && <Tree x={x + 0.88} y={y + 0.85} seed={seed} />}
    {mark(29)}
  </g> };
  // a room or a flat: the building is everybody's, and one floor of it is theirs
  const floors = hm.grade === 1 ? 3 : lot.near ? 3 : 4 + (seed % 2), fh = hm.grade === 1 ? 13 : 11.5, h = floors * fh + 5, w = hm.grade === 1 ? 0.8 : 0.72, i = (1 - w) / 2, mine = 1 + (seed % (floors - 1));
  const face = (W: number, s: number) => <><Wins W={W} h={h} floors={floors} seed={seed + s} lit={lit * 0.8} /><rect className="theirs" x={1.5} y={-(mine + 1) * fh - 1} width={hm.grade === 1 ? W - 3 : W / 2} height={fh - 1} /></>;
  return { cx, cy, top: h + 8, el: <g className={cls}>
    <Box x={x + i} y={y + i} w={w} d={w} h={h} l={<>{face(w * U, 0)}<rect className="door" x={w * U - 8} y={-8} width={4} height={8} />{hm.grade === 0 && <path className="esc" d={`M${w * U * 0.3},${-h + fh}v${h - fh - 9}M${w * U * 0.3 - 4},${-h + 2 * fh}h8M${w * U * 0.3 - 4},${-h + 3 * fh}h8`} />}</>} r={face(w * U, 7)} t={<polygon className="cornice" points={P([x + i + 0.05, y + i + 0.05, h], [x + 1 - i - 0.05, y + i + 0.05, h], [x + 1 - i - 0.05, y + 1 - i - 0.05, h], [x + i + 0.05, y + 1 - i - 0.05, h])} />} />
    {hm.grade === 0 && seed % 3 !== 0 ? <Tank x={x + 0.45} y={y + 0.4} z={h} /> : <Chimney x={x + 0.3} y={y + 0.3} z={h} seed={seed} smoke />}
    {mark(h)}
  </g> };
}

// ---------------------------------------------------------------- the rest of the block

export function fill(kind: Fill, lot: Lot, c: Ctx, seed: number): ReactNode {
  const { x, y } = lot, k = rand01(seed, 2), lit = c.lit * 0.75;
  switch (kind) {
    case 'tenement': { const fl = lot.y <= 1 ? 4 + (seed % 3) : 3 + (seed % 2), h = fl * 11.5 + 4, w = 0.76 + k * 0.1, i = (1 - w) / 2; return <g className="bg"><Box x={x + i} y={y + i} w={w} d={w} h={h} l={<Wins W={w * U} h={h} floors={fl} seed={seed} lit={lit} />} r={<Wins W={w * U} h={h} floors={fl} seed={seed + 4} lit={lit} />} />{seed % 2 ? <Tank x={x + 0.5} y={y + 0.42} z={h} /> : <Chimney x={x + 0.3} y={y + 0.3} z={h} seed={seed} smoke={seed % 3 === 0} />}</g>; }
    case 'row': { const h = 24 + (seed % 2) * 11; return <g className="bg"><Box x={x + 0.06} y={y + 0.14} w={0.88} d={0.72} h={h} l={<><Wins W={0.88 * U} h={h} floors={h > 30 ? 3 : 2} seed={seed} lit={lit} /><rect className="door" x={5} y={-7.5} width={3.6} height={7.5} /></>} r={<Wins W={0.72 * U} h={h} floors={h > 30 ? 3 : 2} seed={seed + 4} lit={lit} />} /><Chimney x={x + 0.7} y={y + 0.3} z={h} seed={seed} smoke={seed % 4 === 0} /></g>; }
    case 'cottage': return <g className="bg"><Box x={x + 0.24} y={y + 0.24} w={0.52} d={0.5} h={11} l={<Wins W={0.52 * U} h={11} floors={1} seed={seed} lit={lit} />} r={<Wins W={0.5 * U} h={11} floors={1} seed={seed + 4} lit={lit} />} /><Gable x={x + 0.24} y={y + 0.24} w={0.52} d={0.5} h={11} r={7} along={seed % 2 ? 'x' : 'y'} />{seed % 2 === 0 && <Tree x={x + 0.86} y={y + 0.84} seed={seed} />}</g>;
    case 'works': { const h = 20; return <g className="bg"><Box x={x + 0.05} y={y + 0.12} w={0.9} d={0.76} h={h} l={<Wins W={0.9 * U} h={h} floors={1} base={7} seed={seed} lit={lit * 1.3} />} r={<Wins W={0.76 * U} h={h} floors={1} base={7} seed={seed + 4} lit={lit * 1.3} />} /><Box x={x + 0.2} y={y + 0.25} w={0.13} d={0.13} h={30 + (seed % 3) * 6} z={h} c="dim" /><Smoke x={x + 0.27} y={y + 0.31} z={h + 33 + (seed % 3) * 6} seed={seed} big /></g>; }
    case 'church': return <g className="bg"><Box x={x + 0.16} y={y + 0.2} w={0.7} d={0.5} h={20} l={<Wins W={0.7 * U} h={20} floors={1} base={6} seed={seed} lit={lit} />} r={<rect className="win on" x={5} y={-15} width={5} height={10} />} /><Gable x={x + 0.16} y={y + 0.2} w={0.7} d={0.5} h={20} r={11} /><Box x={x + 0.1} y={y + 0.52} w={0.2} d={0.2} h={40} /><polygon className="f roof" points={P([x + 0.1, y + 0.72, 40], [x + 0.3, y + 0.72, 40], [x + 0.2, y + 0.62, 56])} /><polygon className="f r" points={P([x + 0.3, y + 0.72, 40], [x + 0.3, y + 0.52, 40], [x + 0.2, y + 0.62, 56])} /><path className="cross" d={`M${pt(x + 0.2, y + 0.62, 56).join(',')}v-8m-2.5,2.6h5`} /></g>;
    case 'yard': return <g className="bg"><Fence x={x + 0.08} y={y + 0.08} w={0.84} d={0.84} />{k < 0.6 && <Box x={x + 0.2} y={y + 0.2} w={0.26} d={0.22} h={7} c="dim" />}{k > 0.3 && <path className="line" d={`M${pt(x + 0.15, y + 0.75, 9).join(',')}L${pt(x + 0.85, y + 0.75, 9).join(',')}M${pt(x + 0.15, y + 0.75).join(',')}v-9M${pt(x + 0.85, y + 0.75).join(',')}v-9M${pt(x + 0.3, y + 0.75, 9).join(',')}v4h4v-4M${pt(x + 0.55, y + 0.75, 9).join(',')}v5h3v-5`} />}</g>;
    case 'sheds': return <g className="bg"><Box x={x + 0.12} y={y + 0.3} w={0.36} d={0.4} h={8} c="dim" /><Box x={x + 0.56} y={y + 0.2} w={0.3} d={0.3} h={6} c="dim" />{k > 0.5 && <Tree x={x + 0.8} y={y + 0.8} seed={seed} />}</g>;
    case 'trees': return <g className="bg"><Tree x={x + 0.3} y={y + 0.3} seed={seed} /><Tree x={x + 0.72} y={y + 0.55} seed={seed + 1} />{k > 0.4 && <Tree x={x + 0.35} y={y + 0.8} seed={seed + 2} />}</g>;
    default: return <g className="bg">{k > 0.5 && <Tree x={x + 0.5} y={y + 0.5} seed={seed} />}</g>;
  }
}
