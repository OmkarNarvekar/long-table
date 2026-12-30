// The expressway on the street map: a dashed line while it's only in pencil, and two ruled lines from the day of the ribbon. It lies over the
// neighbourhoods and under their names, and says what it is when somebody stops on it.
import { useMemo } from 'react';
import type { RoadView } from '../../../sim/v2/road/road';
import { Hover } from '../../components';
import { onLand, type Pt } from '../../map';
import { usePage } from '../bits';
import './road.css';

const f1 = (n: number) => n.toFixed(1);
/** A line through these with its corners taken off, as a road has them. */
function bend(pts: readonly Pt[], round = 13): string {
  let d = `M${f1(pts[0][0])},${f1(pts[0][1])}`;
  for (let i = 1; i < pts.length - 1; i++) {
    const p = pts[i], to = (q: Pt): Pt => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, k = Math.min(round, l / 2) / l; return [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k]; }, a = to(pts[i - 1]), b = to(pts[i + 1]);
    d += `L${f1(a[0])},${f1(a[1])}Q${f1(p[0])},${f1(p[1])} ${f1(b[0])},${f1(b[1])}`;
  }
  const end = pts[pts.length - 1]; return `${d}L${f1(end[0])},${f1(end[1])}`;
}
/** From one to the other round by the water: the cheapest way over a grid on which land costs a great deal, and the open bay a bit more than the shore. */
function afloat(a: Pt, b: Pt): Pt[] {
  const G = 7, M = 90, x0 = Math.min(a[0], b[0]) - M, y0 = Math.min(a[1], b[1]) - M, W = Math.ceil((Math.abs(a[0] - b[0]) + 2 * M) / G) + 1, H = Math.ceil((Math.abs(a[1] - b[1]) + 2 * M) / G) + 1, n = W * H;
  const at = (i: number): Pt => [x0 + (i % W) * G, y0 + Math.floor(i / W) * G], of = (p: Pt) => Math.round((p[1] - y0) / G) * W + Math.round((p[0] - x0) / G), land = Array.from({ length: n }, (_, i) => onLand(at(i)));
  const from = of(a), to = of(b), far = new Float64Array(n).fill(Infinity), back = new Int32Array(n).fill(-1), done = new Uint8Array(n), open = new Set([from]); far[from] = 0;
  while (open.size) {
    let i = -1; for (const k of open) if (i < 0 || far[k] < far[i]) i = k;
    if (i === to) break; open.delete(i); done[i] = 1;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      const x = (i % W) + dx, y = Math.floor(i / W) + dy, k = y * W + x; if (x < 0 || y < 0 || x >= W || y >= H || done[k]) continue;
      const d = far[i] + Math.hypot(dx, dy) * (land[k] ? 9 : 1); if (d < far[k]) { far[k] = d; back[k] = i; open.add(k); }
    }
  }
  const all: Pt[] = []; for (let i = to; i >= 0; i = back[i]) all.unshift(at(i));
  return [a, ...all.slice(1, -1).filter((_, i) => i % 3 === 2), b];
}

export function RoadLine({ v }: { v: RoadView }) {
  const d = useMemo(() => { const pts = v.way as Pt[]; return v.kind === 'water' ? bend(afloat(pts[0], pts[pts.length - 1]), 20) : bend(pts); }, [v.kind, v.way.join()]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <Hover as="g" tip={<><h5>{v.head}</h5>{v.lines.map((l) => <div key={l} className="small">{l}</div>)}{v.open && <div className="small muted" style={{ marginTop: 4 }}>{v.what}</div>}</>}>
      <g className={`xway${v.open ? ' open' : ''}${v.kind === 'water' ? ' legs' : ''}`} role="img" aria-label={`${v.head}. ${v.lines.join(' ')}`}>
        <path d={d} className="xway-hit" />
        {v.open ? <>{v.kind === 'water' && <path d={d} className="xway-legs" />}<path d={d} className="xway-ink" /><path d={d} className="xway-bed" /></> : <path d={d} className="xway-pencil" />}
      </g>
    </Hover>
  );
}
export function OnMap() { const v = usePage<RoadView>('road') as RoadView | null | undefined; return v ? <RoadLine v={v} /> : null; }
