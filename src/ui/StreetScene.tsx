// The player's street, drawn from the state of it: what is lit, what is boarded up, who is out, which doors are his, what is parked
// at the kerb. The same street comes out the same way every time, and a year from the past is drawn from what was written down then.
// Everything is flat ink and lamplight: no gradients. Every place on the street is drawn, so a busy street is a longer one, and
// one too long for the page is walked along sideways. Nothing is written on it but the signs over the shops: what goes on is drawn (Back,
// Notes, Letter, Beat), and pointing at a door says the rest (DoorCard.tsx).
import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import type { Door } from '../sim/corner/doors';
import { Hover, noHover } from './components';
import { DoorCard, DoorTip } from './DoorCard';

export interface SceneProps {
  hood: number; name: string; year: number; month?: number; look: number[]; heat?: number; nick?: string; table?: boolean;
  places: { id: number; name: string; kind: string; yours: boolean; raid: boolean; shut: boolean }[]; on?: number; onPick?: (id: number) => void;
  /** What is behind each door, by place. Without it there is only the street as it looks. */
  doors?: Record<number, Door>;
}
const INK = '#15130f', DEEP = '#0d0c0a', LAMP = '#e3b75a', STONE = '#7d7465', RIM = '#57503f', PALE = '#ebe3d1';
const WALLS = ['#2f2a22', '#3a332a', '#2b3038', '#37322a', '#332b2b', '#2e2833', '#2a2f2b', '#38302e'], AWN = ['#7b1e1e', '#3d4b70', '#3e6b4b', '#a5731c', '#6e3f6e', '#2f7777'];
const SHOPS = ['BAKERY', 'CHEMIST', 'TAILOR', 'FISH', 'HATS', 'BARBER', 'SHOES', 'FRUIT'];
const rnd = (s: number) => { let r = (s * 7919 + 11) % 2147483647; return () => (r = (r * 16807) % 2147483647) / 2147483647; };
/** `VIEW` is how much street fills the page, and `DOOR` the narrowest a building gets before
 *  the street grows instead. Up to `FITS` a longer street is drawn smaller, and is all there at once. */
const G = 318, VIEW = 1180, DOOR = 145, FITS = 1500;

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

/** What is behind the shop window: a lamp over a table, and whoever is at it. */
const Back = ({ x, w }: { x: number; w: number }) => { const m = x + w / 2; return <g><rect x={x} y={G - 48} width={w} height={38} fill="#5a2320" stroke={LAMP} strokeWidth={2} /><path d={`M${m} ${G - 48}v7M${m - 9} ${G - 38}l9-6 9 6z`} stroke={LAMP} strokeWidth={1.5} fill={LAMP} /><path d={`M${m - 21} ${G - 20}h42v3h-42zM${m - 14} ${G - 17}v7h3v-7zM${m + 11} ${G - 17}v7h3v-7z`} fill={DEEP} />{[-25, 25].map((d) => <g key={d} fill={DEEP}><circle cx={m + d} cy={G - 31} r={4} /><path d={`M${m + d - 6} ${G - 11}v-10q0-5 6-5t6 5v10z`} /></g>)}</g>; };
/** Notes by the door, piled as high as the best place on the street. */
const Notes = ({ x, n }: { x: number; n: number }) => <g>{Array.from({ length: n }, (_, k) => <g key={k}><rect x={x - 11 + (k % 2)} y={G + 7 - k * 5} width={22} height={5} fill="#8fa57f" stroke={INK} /><rect x={x - 2 + (k % 2)} y={G + 7 - k * 5} width={4} height={5} fill={PALE} /></g>)}</g>;

/** Something for him, in the window of a shop. A red one has nothing in it. */
const Letter = ({ x, bad }: { x: number; bad: boolean }) => <g transform={`translate(${x} ${G - 32}) rotate(-6)`}><rect x={-9} y={-6} width={18} height={12} fill={bad ? '#a8443a' : PALE} stroke={INK} /><path d="M-9-6 0 1 9-6" fill="none" stroke={INK} /></g>;
/** A policeman, who has taken a liking to this door. */
const Beat = ({ x }: { x: number }) => <g><Man x={x} hat={false} c="#4a5a72" /><path d={`M${x - 8} ${G - 36}q8-9 16 0l3 3h-20z`} fill="#4a5a72" /><circle cx={x + 2.5} cy={G - 21} r={1.8} fill={LAMP} /></g>;

export function StreetScene({ hood, name, year, month, look, heat = 0, nick, table, places, on, onPick, doors }: SceneProps) {
  const drawn = useMemo(() => {
    const r = rnd(hood + 3), [lights, shops, people, fear] = look, f = 0.08 + lights * 0.085;
    // every place is on it, his and theirs, in the order they came; the church is always there, and shops open as it does well
    const slots: ({ p?: SceneProps['places'][number]; church?: boolean; lot?: boolean; shop?: string })[] = [], mid = [...places].sort((a, b) => a.id - b.id);
    mid.forEach((p, i) => { slots.push({ p }); if (i === 1) slots.push({ church: true }); if (mid.length < 6 && (i === 0 || i === 3)) slots.push(shops >= (i ? 6 : 3) ? { shop: SHOPS[(hood * 3 + i) % SHOPS.length] } : { lot: shops < 5 && i > 0, shop: i > 0 && shops < 5 ? undefined : SHOPS[(hood * 3 + i) % SHOPS.length] }); });
    if (!slots.some((s) => s.church)) slots.push({ church: true });
    const n = slots.length, W = Math.max(VIEW, n * (DOOR + 2) + 30), bw = Math.floor((W - 30) / n) - 2; let x = 16;
    const winter = month === undefined ? false : month === 11 || month <= 1;
    return { W, f, slots: slots.map((s, i) => { const w = Math.round(bw * (s.church ? 0.86 : 1)), h = 122 + Math.floor(r() * 96), o = { ...s, x, w, h, i }; x += w + 2; return o; }), crowd: Math.round((Math.min(18, Math.round(people * 1.5) + 1) * W) / VIEW), fear, winter, lights };
  }, [hood, year, month, look, places]);
  const { W } = drawn, q = rnd(hood * 31 + year), hats = year < 1964, lampN = Math.round(((1 + drawn.lights / 1.6) * W) / VIEW);
  // the lamps stand between the buildings, where they hide nobody's sign, and come on from the middle outwards
  const posts = drawn.slots.slice(1).map((s) => s.x - 1).sort((a, b) => Math.abs(a - W / 2) - Math.abs(b - W / 2));
  const his = drawn.slots.find((s) => s.p?.yours && s.p.id === on) ?? drawn.slots.find((s) => s.p?.yours);
  const pan = useRef<HTMLDivElement>(null), [at, setAt] = useState<number>(), [more, setMore] = useState({ l: false, r: false });
  const edges = useCallback(() => { const el = pan.current; if (!el) return; const l = el.scrollLeft > 4, r = el.scrollLeft + el.clientWidth < el.scrollWidth - 4; setMore((m) => (m.l === l && m.r === r ? m : { l, r })); }, []);
  const walk = (x: number, smooth?: boolean) => { const el = pan.current; el?.scrollTo({ left: (x / W) * el.scrollWidth - el.clientWidth / 2, behavior: smooth ? 'smooth' : 'auto' }); };
  const step = (d: number) => pan.current?.scrollBy({ left: d * pan.current.clientWidth * 0.7, behavior: 'smooth' });
  // it opens on his own door, and goes to whichever place he is reading about
  useEffect(() => { setAt(undefined); walk(his ? his.x + his.w / 2 : W / 2); edges(); }, [hood, on]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { const el = pan.current; if (!el) return; edges(); const o = new ResizeObserver(edges); o.observe(el); return () => o.disconnect(); }, [W, edges]);
  const mark = at ?? on;
  const [over, setOver] = useState<number>(), eye = over ?? at;
  const best = Math.max(1, ...Object.values(doors ?? {}).map((d) => d.took ?? 0));
  const spot = (id: number) => { const s = drawn.slots.find((x) => x.p?.id === id); return s && s.x + s.w / 2; };
  // point at a shop, or at the place that it pays, and the envelopes are seen going from one to the other
  const runs = eye === undefined || !doors ? [] : drawn.slots.flatMap((s) => (s.p && doors[s.p.id]?.pays || []).flatMap((e) => { const to = spot(e.to); return to === undefined || (e.to !== eye && s.p!.id !== eye) ? [] : [{ ...e, a: s.x + s.w * 0.3, b: to, key: `${s.p!.id}-${e.to}-${e.who}` }]; }));
  const picked = places.find((p) => p.id === at);
  return (
    <>
    <div className="scene-box">
    <div className="scene-pan" ref={pan} onScroll={edges}>
    <svg className="scene" style={{ '--long': Math.max(1, W / FITS), aspectRatio: `${W} / 384` } as CSSProperties} viewBox={`0 0 ${W} 384`} preserveAspectRatio="xMidYMax slice" role="group" aria-label={`${name} in ${year}`}>
      <defs><pattern id="hatch" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(38)"><path d="M0 0V5" stroke={INK} strokeWidth="1.3" /></pattern></defs>
      <rect width={W} height={384} fill="#1c2028" /><circle cx={W - 175} cy={50} r={20} fill="#d9cfba" /><circle cx={W - 183} cy={45} r={18} fill="#1c2028" />
      {Array.from({ length: Math.ceil(W / 62) }, (_, i) => { const h = (year > 1955 ? 95 : 60) + q() * (year > 1955 ? 130 : 100); return <rect key={i} x={i * 62} y={G - 110 - h} width={64} height={h + 130} fill="#22252b" />; })}
      {drawn.slots.map((s) => {
        const t = G - s.h, wall = WALLS[(s.i * 3 + hood) % WALLS.length], p = s.p, open = p ? !p.shut : !!s.shop, rr = rnd(hood * 97 + s.i * 13 + 5), door = p && doors?.[p.id];
        if (s.lot) return <g key={s.i}>{Array.from({ length: Math.floor(s.w / 10) }, (_, k) => <rect key={k} x={s.x + k * 10} y={G - 44 - (k % 3)} width={8} height={46} fill={RIM} />)}<path d={`M${s.x + 30} ${G - 44}v-60h70`} stroke="#a99f88" strokeWidth={3} fill="none" /></g>;
        if (s.church) { const m = s.x + s.w / 2; return (
          <g key={s.i}><path d={`M${s.x} ${G}V${G - 128}L${m} ${G - 178} ${s.x + s.w} ${G - 128}V${G}Z`} fill={wall} /><path d={`M${m - 15} ${G - 164}v-54L${m} ${G - 262}l15 44v54z`} fill={wall} /><path d={`M${m} ${G - 286}v26M${m - 8} ${G - 277}h16`} stroke="#d9cfba" strokeWidth={3} />
            <circle cx={m} cy={G - 114} r={19} fill={drawn.lights > 3 ? LAMP : INK} /><path d={`M${m} ${G - 133}v38M${m - 19} ${G - 114}h38`} stroke={wall} strokeWidth={3} /><path d={`M${m - 20} ${G}v-46q20-28 40 0v46z`} fill={INK} stroke="#a99f88" strokeWidth={2} /></g>); }
        const cols = Math.max(2, Math.floor(s.w / 36)), rows = Math.max(1, Math.floor((s.h - 86) / 42)), sign = (p ? p.name.replace(/^the /i, '') : s.shop ?? '').toUpperCase(), awn = AWN[(s.i + hood) % AWN.length], fit = Math.min(17, (s.w - 20) / Math.max(1, sign.length) * 1.75);
        const body = (
          <>
            <rect x={s.x} y={t} width={s.w} height={s.h} fill={wall} /><rect x={s.x + s.w - 26} y={t} width={26} height={s.h} fill="url(#hatch)" /><rect x={s.x - 4} y={t - 9} width={s.w + 8} height={12} fill={drawn.winter ? '#cfd3d2' : RIM} />
            {year >= 1950 && year < 1995 && s.i % 2 === 0 && <path d={`M${s.x + 24} ${t - 9}v-34m-12 4h24m-20 8h16`} stroke={STONE} strokeWidth={2} fill="none" />}
            {Array.from({ length: rows * cols }, (_, k) => { const c = k % cols, w = Math.floor(k / cols), wx = s.x + 14 + (c * (s.w - 28)) / cols + 3, wy = t + 14 + w * 42, l = rr() < drawn.f, bd = !l && drawn.lights < 3 && rr() < 0.4; return <g key={k}><rect x={wx} y={wy} width={18} height={27} fill={l ? LAMP : INK} stroke={STONE} className={l ? 'lit' : undefined} style={l ? { animationDelay: `${(k * 0.13 + s.i * 0.2).toFixed(2)}s` } : undefined} />{l ? <path d={`M${wx} ${wy + 13}h18M${wx + 9} ${wy}v27`} stroke="#7d5b1c" /> : bd ? <path d={`M${wx - 2} ${wy + 4}l22 18m-22 0 22-18`} stroke="#8e846f" strokeWidth={4} /> : null}</g>; })}
            <rect x={s.x + 10} y={G - 48} width={s.w - 58} height={38} fill={open ? LAMP : INK} stroke={STONE} strokeWidth={2} /><rect x={s.x + s.w - 40} y={G - 54} width={28} height={54} fill={INK} stroke={STONE} strokeWidth={2} />
            {open ? Array.from({ length: 8 }, (_, k) => { const b = (s.w - 8) / 8; return <path key={k} d={`M${s.x + 4 + k * b} ${G - 68}h${b}v16q${-b / 2} 8 ${-b} 0z`} fill={k % 2 ? PALE : awn} />; }) : <path d={`M${s.x + 10} ${G - 48}l${s.w - 58} 38m0-38-${s.w - 58} 38`} stroke="#8e846f" strokeWidth={5} />}
            <rect x={s.x + 6} y={G - 89} width={s.w - 12} height={22} fill={open ? DEEP : '#2a261f'} stroke={p?.yours ? LAMP : 'none'} strokeWidth={2} /><text x={s.x + s.w / 2} y={G - 72.5} textAnchor="middle" fontFamily="Barlow Condensed" fontWeight={600} fontSize={fit} letterSpacing={0.6} fill={p?.yours ? LAMP : open ? PALE : '#6b6252'}>{sign}</text>
            {door && p!.yours && !p!.shut && <Back x={s.x + 10} w={s.w - 58} />}
            {door?.asks && <g><rect x={s.x + s.w - 40} y={G - 54} width={28} height={54} fill={LAMP} stroke={STONE} strokeWidth={2} /><Man x={s.x + s.w - 26} s={0.9} hat={false} /></g>}
            {door?.owner && !p!.yours && !p!.shut && <Man x={s.x + s.w - 26} s={1.08} hat={hats} c={door.ours ? '#3b3227' : '#57503f'} />}
            {door?.pays.map((e, k) => <Letter key={k} x={s.x + 44 + k * 22} bad={e.late > 0 || e.off} />)}
            {!!door?.took && !p!.shut && <Notes x={s.x + s.w - 54} n={Math.max(1, Math.round((door.took / best) * 7))} />}
            {door?.hot && <Beat x={s.x + 12} />}
            {p && p.id === mark && <path d={`M${s.x + s.w / 2 - 9} ${t - 30}h18l-9 13z`} fill={LAMP} />}
          </>
        );
        if (!p) return <g key={s.i}>{body}</g>;
        // where nothing can be pointed at, the first tap says what it is, and the card has the way in
        const go = () => { if (p.yours && onPick && !(doors && noHover())) onPick(p.id); else if (doors) setAt(at === p.id ? undefined : p.id); };
        if (!doors && !(p.yours && onPick)) return <g key={s.i}>{body}</g>;
        const el = <g key={s.i} className="door" onMouseEnter={() => setOver(p.id)} onMouseLeave={() => setOver(undefined)} role="button" tabIndex={0} aria-label={`${p.name}${p.raid ? ', somebody is looking at it' : ''}`} onClick={go} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } }}>{body}</g>;
        return door && !noHover() ? <Hover key={s.i} as="g" tip={<DoorTip name={p.name} yours={p.yours} raid={p.raid} shut={p.shut} door={door} />}>{el}</Hover> : el;
      })}
      <rect y={G} width={W} height={13} fill={drawn.winter ? '#b9bdbc' : STONE} /><rect y={G + 13} width={W} height={60} fill="#23201b" /><path d={`M0 ${G + 46}H${W}`} stroke={RIM} strokeWidth={3} strokeDasharray="26 22" />
      {posts.map((l, i) => <g key={l}>{i < lampN && <path d={`M${l} ${G - 96}L${l - 38} ${G + 13}H${l + 38}Z`} fill={LAMP} opacity={0.15} />}<path d={`M${l} ${G + 10}V${G - 90}`} stroke={DEEP} strokeWidth={5} /><circle cx={l} cy={G - 96} r={8} fill={i < lampN ? '#f3d58b' : '#3d372e'} /></g>)}
      {Array.from({ length: drawn.crowd }, (_, i) => { const px = 40 + q() * (W - 80), k = q(); return k < 0.38 ? <Woman key={i} x={px} year={year} /> : <Man key={i} x={px} s={k > 0.85 ? 0.68 : 1} hat={hats && k < 0.8} />; })}
      {runs.map((e, i) => { const y = G + 20 + (i % 7) * 5, bad = e.late > 0 || e.off; return <g key={e.key}><path d={`M${e.a} ${G + 4}V${y}H${e.b}V${G + 4}`} fill="none" stroke={bad ? '#c4574c' : LAMP} strokeWidth={2} strokeDasharray={bad ? '3 7' : undefined} opacity={0.9} />{!bad && <rect className="envelope" x={-5} y={-3.5} width={10} height={7} fill={PALE} stroke={INK} style={{ offsetPath: `path('M${e.a} ${G + 4}V${y}H${e.b}V${G + 4}')`, animationDelay: `${-i * 1.3}s` } as CSSProperties} />}</g>; })}
      {/* stood still, on the other side of the road, in a coat */}
      {places.some((p) => p.raid) && his && <g><Man x={Math.min(W - 30, his.x + his.w + 26)} hat c="#8e9299" /><circle cx={Math.min(W - 30, his.x + his.w + 26) + 8} cy={G - 33} r={2} fill="#e0673a" className="ember" /></g>}
      {his && <g><Man x={his.x + his.w - 58} s={1.12} hat={hats} c="#3b3227" tie />{nick && <text x={his.x + his.w - 58} y={G - 56} textAnchor="middle" fontFamily="EB Garamond" fontStyle="italic" fontSize={17} fill={PALE} stroke="#1c2028" strokeWidth={4} paintOrder="stroke">{nick}</text>}{table && <path d={`M${his.x + 18} ${G + 11}v-15h34v15m-40-15h46`} stroke={PALE} strokeWidth={2.4} fill="none" />}</g>}
      {(look[5] ?? 0) >= 3 && <Car x={(his?.x ?? 300) - 4} year={year} c={(look[5] ?? 0) >= 7 ? DEEP : '#7b1e1e'} />}{heat > 30 && <Car x={W - 190} year={year} c="#5f6872" law />}
      {drawn.winter && Array.from({ length: 46 }, (_, i) => <circle key={i} className="flake" cx={q() * W} cy={q() * G} r={1 + q() * 1.5} fill="#e8e6de" style={{ animationDelay: `${(-q() * 9).toFixed(1)}s` }} />)}
    </svg>
    </div>
    {more.l && <button type="button" className="scene-step l" aria-label="Walk left along the street" onClick={() => step(-1)}>‹</button>}
    {more.r && <button type="button" className="scene-step r" aria-label="Walk right along the street" onClick={() => step(1)}>›</button>}
    </div>
    {picked && doors?.[picked.id] && <DoorCard id={picked.id} door={doors[picked.id]} onRun={onPick && picked.yours ? () => onPick(picked.id) : undefined} onShut={() => setAt(undefined)} />}
    </>
  );
}
