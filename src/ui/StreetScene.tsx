// The player's street, drawn from the state of it: what is lit, what is boarded up, who is out, which doors are his, what is parked
// at the kerb. The same street comes out the same way every time, and a year from the past is drawn from what was written down then.
// Everything is flat ink and lamplight: no gradients.
import { useEffect, useMemo, useRef } from 'react';

export interface SceneProps {
  hood: number; name: string; year: number; month?: number; look: number[]; heat?: number; nick?: string; table?: boolean;
  places: { id: number; name: string; kind: string; yours: boolean; raid: boolean; shut: boolean }[]; on?: number; onPick?: (id: number) => void;
}
const INK = '#15130f', DEEP = '#0d0c0a', LAMP = '#e3b75a', STONE = '#7d7465', RIM = '#57503f', PALE = '#ebe3d1';
const WALLS = ['#2f2a22', '#3a332a', '#2b3038', '#37322a', '#332b2b', '#2e2833', '#2a2f2b', '#38302e'], AWN = ['#7b1e1e', '#3d4b70', '#3e6b4b', '#a5731c', '#6e3f6e', '#2f7777'];
const SHOPS = ['BAKERY', 'CHEMIST', 'TAILOR', 'FISH', 'HATS', 'BARBER', 'SHOES', 'FRUIT'];
const rnd = (s: number) => { let r = (s * 7919 + 11) % 2147483647; return () => (r = (r * 16807) % 2147483647) / 2147483647; };
const G = 318, W = 1180;

function Man({ x, s = 1, hat, c = DEEP, tie }: { x: number; s?: number; hat: boolean; c?: string; tie?: boolean }) {
  return (
    <g transform={`translate(${x} ${G + 11}) scale(${s})`} fill={c}>
      <path d="M-7 0-6-24Q-8-40 0-41 8-40 6-24L7 0H2L0-18-2 0Z" /><circle cy={-46} r={5} />
      {hat && <path d="M-9-48H9L7-50H5L4-56H-4L-5-50H-7Z" />}{tie && <path d="M-1.6-40h3.2l1.2 13-2.8 4-2.8-4z" fill="#b8433a" />}
    </g>
  );
}
function Woman({ x, s = 1, year }: { x: number; s?: number; year: number }) {
  const long = year < 1924 ? 4 : year < 1964 ? 11 : 18;
  return <g transform={`translate(${x} ${G + 11}) scale(${s})`} fill={DEEP}><path d={`M-4 0V-${long}M4 0V-${long}`} stroke={DEEP} strokeWidth={3} /><path d={`M-10-${long}Q-6-30-5-40q5-3 10 0 1 10 5 ${40 - long}z`} /><circle cy={-45} r={5} /><path d="M-6-45q0-8 6-8t6 8q1 4-2 5 1-7-4-7t-4 7q-3-1-2-5z" /></g>;
}
/** What is parked at the kerb. The shape goes with the year. */
function Car({ x, year, c, law }: { x: number; year: number; c: string; law?: boolean }) {
  const y = G + 44;
  const body = year < 1935 ? <><path d={`M0 ${y}v-17h26v-20h42v20h26v17z`} fill={c} /><path d={`M31 ${y - 19}v-13h14v13zM49 ${y - 19}v-13h14v13z`} fill="#d9cfba" /></>
    : year < 1955 ? <><path d={`M-4 ${y}q-2-18 16-20 12-20 30-20t30 20q26 0 28 20z`} fill={c} /><path d={`M22 ${y - 21}q8-13 20-13v13zM47 ${y - 34}q12 0 18 13h-18z`} fill="#d9cfba" /></>
      : year < 1978 ? <><path d={`M-10 ${y}v-15l-4-8 34-1 14-14h34l14 14 28 2v22z`} fill={c} /><path d={`M26 ${y - 24}l10-10h12v10zM52 ${y - 24}v-10h14l9 10z`} fill="#d9cfba" /></>
        : <><path d={`M-6 ${y}v-18l22-3 16-17h34l16 17 18 4v17z`} fill={c} /><path d={`M22 ${y - 21}l13-13h12v13zM51 ${y - 21}v-13h13l12 13z`} fill="#c3c9cc" /></>;
  return <g transform={`translate(${x} 0)`}>{body}{law && <rect x={40} y={y - 44} width={12} height={5} fill="#7b1e1e" />}{[18, 78].map((q) => <circle key={q} cx={q} cy={y + 2} r={10} fill={DEEP} stroke="#a99f88" strokeWidth={3} />)}</g>;
}

export function StreetScene({ hood, name, year, month, look, heat = 0, nick, table, places, on, onPick }: SceneProps) {
  const drawn = useMemo(() => {
    const r = rnd(hood + 3), [lights, shops, people, fear] = look, f = 0.08 + lights * 0.085;
    const mine = places.filter((p) => p.yours), rest = places.filter((p) => !p.yours), slots: ({ p?: SceneProps['places'][number]; church?: boolean; lot?: boolean; shop?: string })[] = [];
    // his places are spread along the street, the church is always on it, and shops open as it does well
    const mid = [...mine.slice(0, 5), ...rest.slice(0, Math.max(1, 5 - mine.length))].slice(0, 5).sort((a, b) => a.id - b.id);
    mid.forEach((p, i) => { slots.push({ p }); if (i === 1) slots.push({ church: true }); if (i === 0 || i === 3) slots.push(shops >= (i ? 6 : 3) ? { shop: SHOPS[(hood * 3 + i) % SHOPS.length] } : { lot: shops < 5 && i > 0, shop: i > 0 && shops < 5 ? undefined : SHOPS[(hood * 3 + i) % SHOPS.length] }); });
    if (!slots.some((s) => s.church)) slots.push({ church: true });
    const n = slots.length, bw = Math.floor((W - 30) / n) - 2; let x = 16;
    const winter = month === undefined ? false : month === 11 || month <= 1;
    return { r, f, slots: slots.map((s, i) => { const w = Math.round(bw * (s.church ? 0.86 : 1)), h = 122 + Math.floor(r() * 96), o = { ...s, x, w, h, i }; x += w + 2; return o; }), crowd: Math.min(18, Math.round(people * 1.5) + 1), fear, winter, lights };
  }, [hood, year, month, look, places]);
  const q = rnd(hood * 31 + year), hats = year < 1964, lampN = 1 + Math.round(drawn.lights / 1.6);
  // the lamps stand between the buildings, where they hide nobody's sign, and come on from the middle outwards
  const posts = drawn.slots.slice(1).map((s) => s.x - 1).sort((a, b) => Math.abs(a - W / 2) - Math.abs(b - W / 2));
  const his = drawn.slots.find((s) => s.p?.yours && s.p.id === on) ?? drawn.slots.find((s) => s.p?.yours);
  // on a phone the street is wider than the screen: it pans, and opens on his door (or the middle) so nothing is cut off for good
  const pan = useRef<HTMLDivElement>(null), at = his ? his.x + his.w / 2 : W / 2;
  useEffect(() => { const el = pan.current, sv = el?.firstElementChild as SVGElement | null | undefined; if (el && sv && el.scrollWidth > el.clientWidth + 1) el.scrollLeft = at * (sv.getBoundingClientRect().width / W) - el.clientWidth / 2; }, [hood, on, at]);
  return (
    <div className="scene-pan" ref={pan}>
    <svg className="scene" viewBox={`0 0 ${W} 384`} preserveAspectRatio="xMidYMax slice" role="group" aria-label={`${name} in ${year}`}>
      <defs><pattern id="hatch" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(38)"><path d="M0 0V5" stroke={INK} strokeWidth="1.3" /></pattern></defs>
      <rect width={W} height={384} fill="#1c2028" /><circle cx={W - 175} cy={50} r={20} fill="#d9cfba" /><circle cx={W - 183} cy={45} r={18} fill="#1c2028" />
      {Array.from({ length: 20 }, (_, i) => { const h = (year > 1955 ? 95 : 60) + q() * (year > 1955 ? 130 : 100); return <rect key={i} x={i * 62} y={G - 110 - h} width={64} height={h + 130} fill="#22252b" />; })}
      {drawn.slots.map((s) => {
        const t = G - s.h, wall = WALLS[(s.i * 3 + hood) % WALLS.length], p = s.p, open = p ? !p.shut : !!s.shop, rr = rnd(hood * 97 + s.i * 13 + 5);
        if (s.lot) return <g key={s.i}>{Array.from({ length: Math.floor(s.w / 10) }, (_, k) => <rect key={k} x={s.x + k * 10} y={G - 44 - (k % 3)} width={8} height={46} fill={RIM} />)}<path d={`M${s.x + 30} ${G - 44}v-60h70`} stroke="#a99f88" strokeWidth={3} fill="none" /></g>;
        if (s.church) { const m = s.x + s.w / 2; return (
          <g key={s.i}><path d={`M${s.x} ${G}V${G - 128}L${m} ${G - 178} ${s.x + s.w} ${G - 128}V${G}Z`} fill={wall} /><path d={`M${m - 15} ${G - 164}v-54L${m} ${G - 262}l15 44v54z`} fill={wall} /><path d={`M${m} ${G - 286}v26M${m - 8} ${G - 277}h16`} stroke="#d9cfba" strokeWidth={3} />
            <circle cx={m} cy={G - 114} r={19} fill={drawn.lights > 3 ? LAMP : INK} /><path d={`M${m} ${G - 133}v38M${m - 19} ${G - 114}h38`} stroke={wall} strokeWidth={3} /><path d={`M${m - 20} ${G}v-46q20-28 40 0v46z`} fill={INK} stroke="#a99f88" strokeWidth={2} /></g>); }
        const cols = Math.max(2, Math.floor(s.w / 36)), rows = Math.max(1, Math.floor((s.h - 86) / 42)), sign = (p ? p.name.replace(/^the /i, '') : s.shop ?? '').toUpperCase(), awn = AWN[(s.i + hood) % AWN.length], fit = Math.min(17, (s.w - 20) / Math.max(1, sign.length) * 2.15);
        const body = (
          <>
            <rect x={s.x} y={t} width={s.w} height={s.h} fill={wall} /><rect x={s.x + s.w - 26} y={t} width={26} height={s.h} fill="url(#hatch)" /><rect x={s.x - 4} y={t - 9} width={s.w + 8} height={12} fill={drawn.winter ? '#cfd3d2' : RIM} />
            {year >= 1950 && year < 1995 && s.i % 2 === 0 && <path d={`M${s.x + 24} ${t - 9}v-34m-12 4h24m-20 8h16`} stroke={STONE} strokeWidth={2} fill="none" />}
            {Array.from({ length: rows * cols }, (_, k) => { const c = k % cols, w = Math.floor(k / cols), wx = s.x + 14 + (c * (s.w - 28)) / cols + 3, wy = t + 14 + w * 42, l = rr() < drawn.f, bd = !l && drawn.lights < 3 && rr() < 0.4; return <g key={k}><rect x={wx} y={wy} width={18} height={27} fill={l ? LAMP : INK} stroke={STONE} className={l ? 'lit' : undefined} style={l ? { animationDelay: `${(k * 0.13 + s.i * 0.2).toFixed(2)}s` } : undefined} />{l ? <path d={`M${wx} ${wy + 13}h18M${wx + 9} ${wy}v27`} stroke="#7d5b1c" /> : bd ? <path d={`M${wx - 2} ${wy + 4}l22 18m-22 0 22-18`} stroke="#8e846f" strokeWidth={4} /> : null}</g>; })}
            <rect x={s.x + 10} y={G - 48} width={s.w - 58} height={38} fill={open ? LAMP : INK} stroke={STONE} strokeWidth={2} /><rect x={s.x + s.w - 40} y={G - 54} width={28} height={54} fill={INK} stroke={STONE} strokeWidth={2} />
            {open ? Array.from({ length: 8 }, (_, k) => { const b = (s.w - 8) / 8; return <path key={k} d={`M${s.x + 4 + k * b} ${G - 68}h${b}v16q${-b / 2} 8 ${-b} 0z`} fill={k % 2 ? PALE : awn} />; }) : <path d={`M${s.x + 10} ${G - 48}l${s.w - 58} 38m0-38-${s.w - 58} 38`} stroke="#8e846f" strokeWidth={5} />}
            <rect x={s.x + 6} y={G - 89} width={s.w - 12} height={22} fill={open ? DEEP : '#2a261f'} stroke={p?.yours ? LAMP : 'none'} strokeWidth={2} /><text x={s.x + s.w / 2} y={G - 72.5} textAnchor="middle" fontFamily="Barlow Condensed" fontWeight={600} fontSize={fit} letterSpacing={0.6} fill={p?.yours ? LAMP : open ? PALE : '#6b6252'}>{sign}</text>
            {p && p.id === on && <path d={`M${s.x + s.w / 2 - 9} ${t - 30}h18l-9 13z`} fill={LAMP} />}
          </>
        );
        if (!p?.yours || !onPick) return <g key={s.i}>{body}</g>;
        return <g key={s.i} className="door" role="button" tabIndex={0} aria-label={`${p.name}${p.raid ? ', somebody is looking at it' : ''}`} onClick={() => onPick(p.id)} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onPick(p.id); } }}>{body}</g>;
      })}
      <rect y={G} width={W} height={13} fill={drawn.winter ? '#b9bdbc' : STONE} /><rect y={G + 13} width={W} height={60} fill="#23201b" /><path d={`M0 ${G + 46}H${W}`} stroke={RIM} strokeWidth={3} strokeDasharray="26 22" />
      {posts.map((l, i) => <g key={l}>{i < lampN && <path d={`M${l} ${G - 96}L${l - 38} ${G + 13}H${l + 38}Z`} fill={LAMP} opacity={0.15} />}<path d={`M${l} ${G + 10}V${G - 90}`} stroke={DEEP} strokeWidth={5} /><circle cx={l} cy={G - 96} r={8} fill={i < lampN ? '#f3d58b' : '#3d372e'} /></g>)}
      {Array.from({ length: drawn.crowd }, (_, i) => { const px = 40 + q() * (W - 80), k = q(); return k < 0.38 ? <Woman key={i} x={px} year={year} /> : <Man key={i} x={px} s={k > 0.85 ? 0.68 : 1} hat={hats && k < 0.8} />; })}
      {/* stood still, on the other side of the road, in a coat */}
      {places.some((p) => p.raid) && his && <g><Man x={Math.min(W - 30, his.x + his.w + 26)} hat c="#8e9299" /><circle cx={Math.min(W - 30, his.x + his.w + 26) + 8} cy={G - 33} r={2} fill="#e0673a" className="ember" /></g>}
      {his && <g><Man x={his.x + his.w - 58} s={1.12} hat={hats} c="#3b3227" tie />{nick && <text x={his.x + his.w - 58} y={G - 56} textAnchor="middle" fontFamily="EB Garamond" fontStyle="italic" fontSize={17} fill={PALE} stroke="#1c2028" strokeWidth={4} paintOrder="stroke">{nick}</text>}{table && <path d={`M${his.x + 18} ${G + 11}v-15h34v15m-40-15h46`} stroke={PALE} strokeWidth={2.4} fill="none" />}</g>}
      {(look[5] ?? 0) >= 3 && <Car x={(his?.x ?? 300) - 4} year={year} c={(look[5] ?? 0) >= 7 ? DEEP : '#7b1e1e'} />}{heat > 30 && <Car x={W - 190} year={year} c="#5f6872" law />}
      {drawn.winter && Array.from({ length: 46 }, (_, i) => <circle key={i} className="flake" cx={q() * W} cy={q() * G} r={1 + q() * 1.5} fill="#e8e6de" style={{ animationDelay: `${(-q() * 9).toFixed(1)}s` }} />)}
    </svg>
    </div>
  );
}
