// The front window of a trade: its own premises at night, in the Corner's hand and out of the same lamplight. Everything in it is one of the
// page's figures (somebody at the counter is somebody at the counter), nothing is written on it but the sign, and pointing says what is what.
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Hover, typo } from '../../components';

/** The street: how tall the picture is, and where the pavement begins. */
export const H = 300, G = 254;
export const INK = 'var(--pic-soot)', DEEP = 'var(--pic-black)', NIGHT = 'var(--pic-dusk)', LAMP = 'var(--pic-lamp)', RIM = 'var(--pic-line)', STONE = 'var(--pic-stone)', PALE = 'var(--pic-cloth)', WOOD = 'var(--pic-wood)', WOOD2 = 'var(--pic-wood-2)', RED = 'var(--pic-red)', SAND = 'var(--pic-sand)', COAL = 'var(--pic-coal)', ROOF = 'var(--pic-roof)', SHADE = 'var(--pic-shadow)';
export const rnd = (s: number) => { let r = (s * 7919 + 11) % 2147483647; return () => (r = (r * 16807) % 2147483647) / 2147483647; };
export const many = <T,>(n: number, f: (i: number) => T) => Array.from({ length: Math.max(0, Math.round(n)) }, (_, i) => f(i));
export const lim = (n: number, a: number, b: number) => Math.max(a, Math.min(b, n));

/** Somebody standing. `y` is the floor he stands on. The hat is off indoors, and there are no hats after 1963. */
export function Man({ x, y = G + 8, s = 1, hat, c = DEEP }: { x: number; y?: number; s?: number; hat?: boolean; c?: string }) {
  return <g transform={`translate(${x} ${y}) scale(${s})`} fill={c}><path d="M-7 0-6-24Q-8-40 0-41 8-40 6-24L7 0H2L0-18-2 0Z" /><circle cy={-46} r={5} />{hat && <path d="M-9-48H9L7-50H5L4-56H-4L-5-50H-7Z" />}</g>;
}
export const Woman = ({ x, y = G + 8, s = 1, c = DEEP }: { x: number; y?: number; s?: number; c?: string }) => <g transform={`translate(${x} ${y}) scale(${s})`} fill={c}><path d="M-4 0V-11M4 0V-11" stroke={c} strokeWidth={3} /><path d="M-10-11Q-6-30-5-40q5-3 10 0 1 10 5 29z" /><circle cy={-45} r={5} /><path d="M-6-45q0-8 6-8t6 8q1 4-2 5 1-7-4-7t-4 7q-3-1-2-5z" /></g>;
/** Whoever: one in three is a woman, and the same one stands in the same place every time. */
export const Who = ({ i, ...p }: { i: number; x: number; y?: number; s?: number; hat?: boolean; c?: string }) => (i % 3 === 1 ? <Woman x={p.x} y={p.y} s={p.s} c={p.c} /> : <Man {...p} />);
/** Somebody in a chair, seen from the side, facing right unless he is turned. */
export const Sitting = ({ x, y, s = 1, turn, c = DEEP }: { x: number; y: number; s?: number; turn?: boolean; c?: string }) => <g transform={`translate(${x} ${y}) scale(${turn ? -s : s} ${s})`}><Seat /><g fill={c}><circle cx={-1} cy={-37} r={5} /><path d="M-7-13q-2-19 6-19 7 0 6 11l9 1v20H9V-14H-7z" /></g></g>;
const Seat = () => <path d="M-9-30V0M-9-13H7V0" fill="none" stroke={WOOD} strokeWidth={2.4} />;
export const Chair = ({ x, y, s = 1 }: { x: number; y: number; s?: number }) => <g transform={`translate(${x} ${y}) scale(${s})`}><Seat /></g>;
/** Somebody at a desk, with a lamp on it. */
export const Desk = ({ x, y, w = 58, me, empty, children }: { x: number; y: number; w?: number; me?: boolean; empty?: boolean; children?: ReactNode }) => <g>
  {!empty && <Sitting x={x + 6} y={y} s={me ? 1.12 : 1} c={me ? INK : DEEP} />}
  <path d={`M${x + 12} ${y - 24}h${w}v4h-${w}zM${x + 16} ${y - 20}v20h4v-20zM${x + w + 4} ${y - 20}v20h4v-20z`} fill={WOOD} />
  <path d={`M${x + w - 2} ${y - 24}v-15l-8-4`} stroke={DEEP} strokeWidth={2} fill="none" /><path d={`M${x + w - 19} ${y - 38}l10-10 6 8z`} fill={RED} />{children}
</g>;
export const Post = ({ x, on = true }: { x: number; on?: boolean }) => <g>{on && <path d={`M${x} ${G - 88}L${x - 36} ${G + 10}h72Z`} fill={LAMP} opacity={0.15} />}<path d={`M${x} ${G + 8}V${G - 84}`} stroke={DEEP} strokeWidth={5} /><circle cx={x} cy={G - 90} r={8} fill={on ? 'var(--pic-glow)' : SHADE} /></g>;
/** A room seen through its window. */
export const Room = ({ x, y, w, h, off, children }: { x: number; y: number; w: number; h: number; off?: boolean; children?: ReactNode }) => <g><rect x={x} y={y} width={w} height={h} fill={off ? INK : LAMP} stroke={STONE} strokeWidth={2} /><rect x={x + 1} y={y + h - 6} width={w - 2} height={5} fill={off ? COAL : WOOD2} />{off ? <path d={`M${x} ${y}l${w} ${h}m0-${h}l-${w} ${h}`} stroke={STONE} strokeWidth={5} /> : children}</g>;
/** A wall with a roof on it, windows upstairs, and a sign. */
export function Front({ x, w, h, sign, seed = 1, wall = ROOF, up = true, low = G - 122, mine, children }: { x: number; w: number; h: number; sign?: string; seed?: number; wall?: string; up?: boolean; /** where the sign hangs */ low?: number; mine?: boolean; children?: ReactNode }) {
  const t = G - h, r = rnd(seed), cols = Math.floor((w - 20) / 40), rows = up ? Math.floor((low - 24 - t) / 38) : 0;
  return <g>
    <rect x={x} y={t} width={w} height={h} fill={wall} /><rect x={x + w - 20} y={t} width={20} height={h} fill={DEEP} opacity={0.35} /><rect x={x - 4} y={t - 8} width={w + 8} height={11} fill={RIM} />
    {many(rows * cols, (k) => { const l = r() < 0.34, wx = x + 14 + (k % cols) * ((w - 28) / cols) + 6, wy = t + 13 + Math.floor(k / cols) * 38; return <g key={k}><rect x={wx} y={wy} width={17} height={24} fill={l ? LAMP : INK} stroke={STONE} />{l && <path d={`M${wx} ${wy + 12}h17M${wx + 8.5} ${wy}v24`} stroke={WOOD2} />}</g>; })}
    {sign && <><rect x={x + 6} y={low - 11} width={w - 12} height={22} fill={DEEP} stroke={mine ? LAMP : 'none'} strokeWidth={2} /><text x={x + w / 2} y={low + 5.5} textAnchor="middle" fontFamily="Barlow Condensed" fontWeight={600} fontSize={Math.min(17, ((w - 24) / Math.max(1, sign.length)) * 1.9)} letterSpacing={0.6} fill={mine ? LAMP : PALE}>{sign.toUpperCase()}</text></>}
    {children}
  </g>;
}
export const Door = ({ x, y = G, h = 56, lit }: { x: number; y?: number; h?: number; lit?: boolean }) => <g><rect x={x} y={y - h} width={30} height={h} fill={lit ? LAMP : INK} stroke={STONE} strokeWidth={2} /><circle cx={x + 24} cy={y - h / 2} r={1.8} fill={LAMP} /></g>;
export const Notes = ({ x, y, n }: { x: number; y: number; n: number }) => <g>{many(n, (k) => <g key={k}><rect x={x - 11 + (k % 2)} y={y - 5 - k * 5} width={22} height={5} fill="var(--pic-green)" stroke={INK} /><rect x={x - 2 + (k % 2)} y={y - 5 - k * 5} width={4} height={5} fill={PALE} /></g>)}</g>;

/** A thing in the picture that says what it is when it is pointed at, and leads to where it is dealt with. */
export function Spot({ head, tip, go, on, children }: { head: string; tip?: ReactNode; go?: () => void; on?: boolean; children: ReactNode }) {
  const say = <><h5>{typo(head)}</h5>{tip && <div>{typeof tip === 'string' ? typo(tip) : tip}</div>}</>;
  return <Hover as="g" tip={say}><g className={go ? 'spot go' : 'spot'} role={go ? 'button' : undefined} tabIndex={go ? 0 : undefined} aria-label={go ? head : undefined} aria-pressed={on} onClick={go} onKeyDown={go && ((e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } })}>{children}</g></Hover>;
}

/** The picture itself: the sky, the city behind, the road, and whatever the trade puts between them. `W` is how much street there is room for. */
export function Window({ label, seed = 1, year = 1930, draw }: { label: string; seed?: number; year?: number; draw: (W: number) => ReactNode }) {
  const box = useRef<HTMLElement>(null), [wide, setWide] = useState(860);
  useEffect(() => { const el = box.current; if (!el) return; const o = new ResizeObserver(() => setWide(el.clientWidth)); o.observe(el); return () => o.disconnect(); }, []);
  const W = wide < 560 ? 500 : Math.round(lim(wide * 1.13, 760, 1240)), q = rnd(seed + 5);
  return (
    <figure className="tr-window" ref={box}>
      <svg viewBox={`0 0 ${W} ${H}`} role="group" aria-label={label}>
        <rect width={W} height={H} fill={NIGHT} />{W > 700 ? <><circle cx={W - 62} cy={36} r={17} fill={SAND} /><circle cx={W - 69} cy={32} r={15} fill={NIGHT} /></> : <><circle cx={W - 24} cy={19} r={11} fill={SAND} /><circle cx={W - 29} cy={16} r={10} fill={NIGHT} /></>}
        {many(W / 62 + 1, (i) => { const h = 70 + q() * (year > 1955 ? 120 : 80); return <rect key={i} x={i * 62} y={G - h - 60} width={64} height={h + 60} fill={COAL} opacity={0.55} />; })}
        <rect y={G} width={W} height={11} fill={STONE} /><rect y={G + 11} width={W} height={H - G} fill={INK} /><path d={`M0 ${G + 31}H${W}`} stroke={RIM} strokeWidth={3} strokeDasharray="26 22" />
        {draw(W)}
      </svg>
    </figure>
  );
}
