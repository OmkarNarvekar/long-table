import { useMemo } from 'react';
// The frontispiece: the long table itself, at night, before anybody has sat down. Drawn the way an engraver would cut it, in
// parallel lines that swell where the lamp reaches and thin to nothing where it does not. No image file and no gradient: every
// line is worked out here from one small room in perspective.

const W = 1440, H = 470;
const CX = 1030, HY = 205, F = 520, CAM = 1.55;   // where the room vanishes, and the eye that sees it
const TABLE = { half: 0.78, y: 0.75, near: 1.25, far: 7 };
const WALL = 9;

const px = (x: number, z: number) => CX + (F * x) / z;
const py = (y: number, z: number) => HY + (F * (CAM - y)) / z;
const n = (v: number) => v.toFixed(1);
const quad = (ps: [number, number, number][]) => `M${ps.map(([x, y, z]) => `${n(px(x, z))} ${n(py(y, z))}`).join('L')}Z`;

/** One engraved line across the page: a sliver whose thickness follows the light. */
function sliver(y: number, x0: number, x1: number, step: number, thick: (x: number) => number): string {
  let out = '', top: string[] = [], bot: string[] = [];
  const flush = () => { if (top.length > 1) out += `M${top.join('L')}L${bot.reverse().join('L')}Z`; top = []; bot = []; };
  for (let x = x0; x <= x1 + 0.01; x += step) {
    const t = thick(x) / 2;
    if (t < 0.08) { flush(); continue; }
    top.push(`${n(x)} ${(y - t).toFixed(2)}`); bot.push(`${n(x)} ${(y + t).toFixed(2)}`);
  }
  flush();
  return out;
}

/** The lamplight on the wall and in the air of the room. */
function glow(): string {
  let d = '';
  for (let y = 4; y < H; y += 4.5) {
    d += sliver(y, 420, W, 15, (x) => {
      const r = Math.hypot((x - CX) / 1.45, y - 165) / 250;
      return Math.max(0, 1 - r) ** 1.5 * 2.5;
    });
  }
  return d;
}

/** The shade on the tablecloth: heaviest at the two ends, none at all under the lamp. */
function clothShade(): string {
  let d = '';
  const y0 = py(TABLE.y, TABLE.far);
  for (let y = y0 + 2, gap = 2.6; y < H; y += gap, gap += 0.05) {
    const z = (F * (CAM - TABLE.y)) / (y - HY), half = (F * TABLE.half) / z;
    d += sliver(y, CX - half, CX + half, (half * 2) / 26, (x) => {
      const r = Math.hypot((x - CX) / half / 1.25, (y - 292) / 150);
      return Math.min(gap * 0.8, Math.max(0, r - 0.34) * 2.5);
    });
  }
  return d;
}

/** The city outside the two windows. It gets taller as the century goes on. */
function skyline(year: number, left: boolean) {
  const x0 = left ? -3.5 : 1.35, w = 2.15, tall = year < 1940 ? 0.85 : year < 1960 ? 1.15 : 1.6;
  let seed = left ? 11 : 29;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 5; i++) rnd();
  let roofs = '', lights = '';
  for (let i = 0; i < 9; i++) {
    const bw = w / 9, x = x0 + i * bw, top = 1.12 + (0.25 + rnd() * 0.95) * tall;
    roofs += quad([[x, 1.05, WALL], [x, top, WALL], [x + bw * 0.92, top, WALL], [x + bw * 0.92, 1.05, WALL]]);
    for (let y = 1.2; y < top - 0.1; y += 0.14) for (let k = 0; k < 3; k++) {
      if (rnd() > 0.42) continue;
      const lx = px(x + bw * (0.16 + k * 0.25), WALL), ly = py(y, WALL);
      lights += `M${n(lx)} ${n(ly)}h1.8v-3h-1.8Z`;
    }
  }
  return { roofs, lights };
}

function Window({ year, left }: { year: number; left: boolean }) {
  const x0 = left ? -3.5 : 1.35, x1 = x0 + 2.15, y0 = 1.05, y1 = 3.2;
  const { roofs, lights } = useMemo(() => skyline(year, left), [year, left]);
  const bars = [1, 2].map((i) => x0 + (2.15 * i) / 3);
  return (
    <g>
      <path d={quad([[x0, y0, WALL], [x0, y1, WALL], [x1, y1, WALL], [x1, y0, WALL]])} className="f-night" />
      <path d={roofs} className="f-roof" />
      <path d={lights} className="f-lit" />
      <path d={quad([[x0, y0, WALL], [x0, y1, WALL], [x1, y1, WALL], [x1, y0, WALL]]) + bars.map((x) => `M${n(px(x, WALL))} ${n(py(y0, WALL))}V${n(py(y1, WALL))}`).join('') + `M${n(px(x0, WALL))} ${n(py(2.3, WALL))}H${n(px(x1, WALL))}`} className="f-line" />
      <path d={quad([[x0 - 0.1, y0 - 0.1, WALL], [x0 - 0.1, y0, WALL], [x1 + 0.1, y0, WALL], [x1 + 0.1, y0 - 0.1, WALL]])} className="f-solid" />
    </g>
  );
}

/** A chair at the side of the table, its back to the wall. */
function Chair({ z, side }: { z: number; side: 1 | -1 }) {
  const x = 1.22 * side, xi = 0.86 * side, a = z - 0.25, b = z + 0.25;
  const rail = (y: number, h: number) => quad([[x, y, a], [x, y + h, a], [x, y + h, b], [x, y, b]]);
  const post = (zz: number) => `M${n(px(x, zz))} ${n(py(0, zz))}L${n(px(x, zz))} ${n(py(1.12, zz))}`;
  return (
    <g>
      <path d={quad([[x, 0.46, a], [x, 1.08, a], [x, 1.08, b], [x, 0.46, b]])} className="f-dark" />
      <path d={quad([[x, 0.46, a], [xi, 0.46, a], [xi, 0.46, b], [x, 0.46, b]])} className="f-seat" />
      <path d={[0.2, 0.4, 0.6, 0.8].map((t) => { const zz = a + (b - a) * t; return `M${n(px(x, zz))} ${n(py(0.5, zz))}V${n(py(0.96, zz))}`; }).join('')} className="f-thin" />
      <path d={rail(0.94, 0.14)} className="f-solid" />
      <path d={post(a) + post(b) + `M${n(px(xi, a))} ${n(py(0.46, a))}V${n(py(0, a))}`} className="f-line" />
    </g>
  );
}

/** A plate and a glass. */
function Setting({ z, side }: { z: number; side: 1 | -1 }) {
  const s = F / z, x = px(0.55 * side, z), y = py(TABLE.y, z), gz = z + 0.16, g = F / gz, gx = px(0.32 * side, gz), gy = py(TABLE.y, gz);
  return (
    <g>
      <ellipse cx={x} cy={y} rx={0.13 * s} ry={(0.13 * s * (CAM - TABLE.y)) / z} className="f-plate" />
      <ellipse cx={x} cy={y} rx={0.085 * s} ry={(0.085 * s * (CAM - TABLE.y)) / z} className="f-plate" />
      <path d={`M${n(gx - 0.035 * g)} ${n(gy - 0.17 * g)}L${n(gx - 0.026 * g)} ${n(gy)}H${n(gx + 0.026 * g)}L${n(gx + 0.035 * g)} ${n(gy - 0.17 * g)}Z`} className="f-glass" />
      <path d={`M${n(gx - 0.032 * g)} ${n(gy - 0.11 * g)}L${n(gx - 0.026 * g)} ${n(gy)}H${n(gx + 0.026 * g)}L${n(gx + 0.032 * g)} ${n(gy - 0.11 * g)}Z`} className="f-wine" />
    </g>
  );
}

const SEATS = [6.4, 5.5, 4.6, 3.7, 2.8, 2.0];

export function Frontispiece({ year }: { year: number }) {
  const air = useMemo(glow, []), shade = useMemo(clothShade, []);
  const t = TABLE, lz = 4.2, ls = F / lz, lx = CX, ly = py(2.42, lz);
  const head = (hw: number, y0: number, y1: number) => quad([[-hw, y0, 7.6], [-hw, y1, 7.6], [hw, y1, 7.6], [hw, y0, 7.6]]);
  return (
    <svg className="frontispiece" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMaxYMax meet" aria-hidden="true">
      <Window year={year} left /><Window year={year} left={false} />
      <path d={air} className="f-air f-lamp-on" />
      {/* the chair at the head, which is the whole of the game */}
      <path d={head(0.36, 0.3, 1.62)} className="f-dark" />
      <path d={head(0.36, 0.3, 1.62)} className="f-line" />
      <path d={`M${n(px(-0.26, 7.6))} ${n(py(0.7, 7.6))}V${n(py(1.42, 7.6))}Q${CX} ${n(py(1.72, 7.6))} ${n(px(0.26, 7.6))} ${n(py(1.42, 7.6))}V${n(py(0.7, 7.6))}Z`} className="f-blood" />
      <path d={[-0.13, 0, 0.13].flatMap((x) => [1.0, 1.2, 1.4].map((y) => `M${n(px(x, 7.6) - 0.9)} ${n(py(y, 7.6))}h1.8`)).join('')} className="f-line" />
      <path d={`M${n(px(-0.36, 7.6))} ${n(py(1.58, 7.6))}Q${CX} ${n(py(2.06, 7.6))} ${n(px(0.36, 7.6))} ${n(py(1.58, 7.6))}Q${CX} ${n(py(1.84, 7.6))} ${n(px(-0.36, 7.6))} ${n(py(1.58, 7.6))}Z`} className="f-solid" />
      {[-0.36, 0.36].map((x) => <circle key={x} cx={px(x, 7.6)} cy={py(1.68, 7.6)} r="3.4" className="f-solid" />)}
      {/* its arms */}
      <path d={quad([[-0.5, 1.0, 7.4], [-0.5, 1.07, 7.4], [-0.34, 1.07, 7.4], [-0.34, 1.0, 7.4]]) + quad([[0.5, 1.0, 7.4], [0.5, 1.07, 7.4], [0.34, 1.07, 7.4], [0.34, 1.0, 7.4]])} className="f-solid" />
      {SEATS.map((z) => <g key={z}><Chair z={z} side={-1} /><Chair z={z} side={1} /></g>)}
      {/* the cloth, and what falls over its edge */}
      <path d={quad([[-t.half, t.y, t.near], [-t.half, t.y, t.far], [-t.half, t.y - 0.24, t.far], [-t.half, t.y - 0.24, t.near]])} className="f-fall" />
      <path d={quad([[t.half, t.y, t.near], [t.half, t.y, t.far], [t.half, t.y - 0.24, t.far], [t.half, t.y - 0.24, t.near]])} className="f-fall" />
      <path d={quad([[-t.half, t.y, t.near], [-t.half, t.y, t.far], [t.half, t.y, t.far], [t.half, t.y, t.near]])} className="f-cloth" />
      <path d={shade} className="f-shade" />
      {SEATS.map((z) => <g key={z}><Setting z={z} side={-1} /><Setting z={z} side={1} /></g>)}
      <path d={`M${lx} 0V${n(ly - 0.3 * ls)}`} className="f-line" />
      <path d={`M${n(lx - 0.09 * ls)} ${n(ly - 0.3 * ls)}H${n(lx + 0.09 * ls)}L${n(lx + 0.52 * ls)} ${n(ly)}H${n(lx - 0.52 * ls)}Z`} className="f-shadecap" />
      <ellipse cx={lx} cy={ly} rx={0.52 * ls} ry={0.07 * ls} className="f-bulb f-lamp-on" />
    </svg>
  );
}
