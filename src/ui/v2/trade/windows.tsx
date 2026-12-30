// The seven front windows. Each one is drawn from what the page knows, and from nothing else.
import { money } from '../../components';
import { count } from '../bits';
import type { TradeTab } from './Trade';
import { Chair, COAL, DEEP, Desk, Door, Front, G, INK, LAMP, lim, Man, many, NIGHT, PALE, Post, RED, rnd, ROOF, Room, SAND, SHADE, Sitting, Spot, STONE, Who, WOOD, WOOD2, Window } from './scene';

type Go = (t: TradeTab) => void;
/** Houses on either side of the one that matters, where there is room for them. */
const Beside = ({ x, w, seed }: { x: number; w: number; seed: number }) => (w < 40 ? null : <Front x={x} w={w} h={120 + (seed % 5) * 9} seed={seed} wall={COAL} low={G - 40} />);

// ---------------------------------------------------------------- a shop

export interface ShopWindow { name: string; seed: number; year: number; shut: boolean; custom: number; seats: number; heading: string; hands: number; need: number; mine: boolean; keeper: boolean; stock: number; stockWord: string; good: string; rival?: string; rivalWord?: string; back?: string; backLine?: string; collector?: string; ending?: boolean }
export function ShopFront({ s, go }: { s: ShopWindow; go: Go }) {
  return <Window label={s.name} seed={s.seed} year={s.year} draw={(W) => {
    const big = W > 700, w = big ? Math.round(W * 0.6) : W - 62, x = big ? Math.round(W * 0.09) : 14, rx = x + w + (big ? 34 : 40), gx = x + 14, gy = G - 104, back = s.back !== undefined ? 86 : 0, gw = w - 62 - back, cx = gx + gw * 0.6, most = big ? 9 : 5, full = s.custom / Math.max(1, s.seats), n = s.shut ? 0 : lim(Math.ceil(full * most), s.custom ? 1 : 0, most), hands = s.hands + (s.mine || s.keeper ? 1 : 0);
    return <>
      <Beside x={-10} w={x - 4} seed={s.seed + 2} />
      <Front x={x} w={w} h={206} sign={s.name} seed={s.seed} mine>
        <Room x={gx} y={gy} w={gw} h={104 - 10} off={s.shut}>
          <Spot head={s.good} tip={s.stockWord} go={() => go('money')}><rect x={cx + 6} y={gy + 6} width={gx + gw - cx - 14} height={36} fill={LAMP} />{[0, 1].map((r) => <g key={r}><rect x={cx + 6} y={gy + 16 + r * 16} width={gx + gw - cx - 14} height={3} fill={WOOD} />{many(Math.floor((gx + gw - cx - 18) / 11), (i) => (i + r * 20) / (2 * Math.floor((gx + gw - cx - 18) / 11)) < s.stock || (i * 5 + r) % 7 === 0 ? <rect key={i} x={cx + 9 + i * 11} y={gy + 5 + r * 16 + (i % 3)} width={8} height={11 - (i % 3)} fill={[WOOD, RED, SHADE, WOOD2][(i + r) % 4]} /> : null)}</g>)}</Spot>
          <Spot head={hands ? count(hands, 'pair', 'pairs') + ' of hands' : 'Nobody behind the counter'} tip={hands < s.need ? `It needs ${s.need}.` : 'As many as it needs.'} go={() => go('people')}><rect x={cx} y={gy + 40} width={gx + gw - cx - 4} height={50} fill={LAMP} opacity={0} />{many(Math.min(hands, big ? 6 : 3), (i) => <Who key={i} i={i + 3} x={cx + 26 + i * 27} y={G - 15} s={i ? 0.96 : 1.08} c={i ? DEEP : INK} />)}<rect x={cx} y={G - 42} width={gx + gw - cx - 6} height={26} fill={WOOD} /><rect x={cx - 3} y={G - 45} width={gx + gw - cx} height={4} fill={WOOD2} /></Spot>
          <Spot head="Who buys here" tip={`${s.custom} households, of ${s.seats} who could. ${s.heading}.`} go={() => go('people')}><rect x={gx + 2} y={gy + 4} width={cx - gx - 8} height={84} fill={LAMP} opacity={0} />{many(n, (i) => <Who key={i} i={i} x={cx - 16 - i * ((cx - gx - 26) / most)} y={G - 15 - (i % 2)} s={0.92 + ((i * 7) % 3) * 0.06} hat={s.year < 1964 && i % 3 === 0} />)}</Spot>
        </Room>
        {s.back !== undefined && <Spot head={s.back} tip={s.backLine} go={() => go('back')}><rect x={gx + gw + 6} y={gy} width={back - 12} height={94} fill="var(--pic-wood)" stroke={LAMP} strokeWidth={1.5} /><path d={`M${gx + gw + back / 2} ${gy}v12m-10 8l10-8 10 8z`} stroke={LAMP} fill={LAMP} /><path d={`M${gx + gw + 18} ${G - 34}h${back - 36}v3h-${back - 36}z`} fill={DEEP} /><Sitting x={gx + gw + 20} y={G - 12} s={0.86} /><Sitting x={gx + gw + back - 20} y={G - 12} s={0.86} turn /></Spot>}
        <Door x={x + w - 44} lit={!s.shut} />
        {!s.shut && many(Math.floor((w - 60) / 24), (k) => <path key={k} d={`M${x + 8 + k * 24} ${gy - 8}h24v12q-12 8-24 0z`} fill={k % 2 ? PALE : [RED, 'var(--pic-blue)', 'var(--pic-green)'][s.seed % 3]} />)}
      </Front>
      {s.rival && big ? <Spot head={s.rival} tip={s.rivalWord} go={() => go('today')}><Front x={rx} w={Math.min(200, W - rx - 14)} h={158} sign={s.rival} seed={s.seed + 9} wall={SHADE}><Room x={rx + 12} y={G - 100} w={Math.min(200, W - rx - 14) - 60} h={90}>{many(3, (i) => <Who key={i} i={i + 1} x={rx + 32 + i * 30} y={G - 15} s={0.94} />)}</Room><Door x={rx + Math.min(200, W - rx - 14) - 40} lit /></Front></Spot> : <Beside x={rx} w={W - rx + 8} seed={s.seed + 4} />}
      <Post x={rx - 16} />{big && <Post x={x - 14} on={false} />}
      {s.collector !== undefined && <Spot head="Comes on Fridays" tip={s.collector} go={() => go('today')}><Man x={x + w + 6} y={G + 9} s={1.08} hat={s.year < 1964} c="var(--pic-line)" /></Spot>}
    </>;
  }} />;
}

// ---------------------------------------------------------------- a set of books

export interface BooksWindow { sign: string; year: number; room: number; clients: { firm: string; odd?: string }[]; clerks: number; doubt: number; doubtWord: string; bag?: number }
export function BooksFront({ b, go }: { b: BooksWindow; go: Go }) {
  return <Window label="Your office" seed={11} year={b.year} draw={(W) => {
    const big = W > 700, w = big ? Math.round(W * 0.66) : W - 76, x = big ? Math.round(W * 0.1) : 16, gx = x + 14, gw = w - 58, gy = G - 110, cols = big ? 8 : 4, bw = big ? 25 : 27, slots = Math.min(big ? 32 : 16, Math.max(b.room, b.clients.length)), rows = Math.max(2, Math.ceil(slots / cols)), sh = Math.min(26, 92 / rows), sx = gx + 12, dx = sx + cols * bw + (big ? 40 : 18), dw = big ? 118 : 74, desks = Math.min(b.clerks, Math.max(0, Math.floor((gx + gw - dx - dw) / dw)));
    return <>
      <Beside x={-10} w={x - 4} seed={3} /><Beside x={x + w + 24} w={W - x - w - 12} seed={8} />
      <Front x={x} w={w} h={206} sign={b.sign} seed={21} mine low={G - 126}>
        <Room x={gx} y={gy} w={gw} h={100}>
          <rect x={sx - 5} y={gy + 7} width={cols * bw + 7} height={rows * sh + 3} fill={WOOD} />
          {many(rows * cols, (i) => { const k = b.clients[i], bx = sx + (i % cols) * bw, by = gy + 10 + Math.floor(i / cols) * sh, hole = i >= slots; return k ? <Spot key={i} head={k.firm} tip={k.odd ?? 'It adds up, as far as anybody knows.'} go={() => go(k.odd ? 'today' : 'people')}><rect x={bx} y={by} width={bw - 3} height={sh - 3} fill={DEEP} /><rect x={bx + 2} y={by + 3} width={bw - 7} height={sh - 6} fill={k.odd ? RED : SAND} /><rect x={bx + bw / 2 - 5} y={by + sh / 2 - 3} width={7} height={4} fill={k.odd ? PALE : SHADE} /></Spot> : <rect key={i} x={bx} y={by} width={bw - 3} height={sh - 3} fill={hole ? WOOD2 : DEEP} />; })}
          <Desk x={dx} y={G - 16} w={dw - 40} me><path d={`M${dx + 26} ${G - 41}h22v2h-22z`} fill={PALE} /></Desk>
          {b.bag !== undefined && <Spot head="A laundry bag" tip={`There’s ${money(b.bag)} in it, and it has to be in somebody’s name.`} go={() => go('money')}><path d={`M${dx + 34} ${G - 16}q-7-15 4-18l-3-5h12l-3 5q11 3 4 18z`} fill={PALE} stroke={INK} /></Spot>}
          {many(desks, (i) => <Spot key={i} head="A clerk" go={() => go('people')}><Desk x={dx + dw * (i + 1)} y={G - 16} w={dw - 48} /></Spot>)}
        </Room><Door x={x + w - 38} lit />
      </Front>
      <Post x={x + w + 24} />
      {b.doubt > 15 && <Spot head="The tax man" tip={b.doubtWord} go={() => go('kept')}><Man x={x + w + 24 + (b.doubt > 50 ? -14 : 18)} y={G + 9} s={1.1} hat c="var(--pic-line)" /></Spot>}
    </>;
  }} />;
}

// ---------------------------------------------------------------- a practice

export interface PracticeWindow { year: number; room: number; waiting: { who: string; about: string }[]; deals: number; phone?: string; clerks: number; shut: boolean; grand: boolean }
export function PracticeFront({ p, go }: { p: PracticeWindow; go: Go }) {
  return <Window label="Your office, and the stairs" seed={31} year={p.year} draw={(W) => {
    const big = W > 700, w = big ? Math.round(W * 0.72) : W - 30, x = big ? Math.round(W * 0.12) : 15, t = G - 214, steps = lim(Math.max(p.room, p.waiting.length), 3, big ? 8 : 5), sw = steps * (big ? 34 : 30) + 22, st = 84 / steps, ox = x + sw + 14, ow = w - sw - 26, fy = G - 86, oy = fy - 100;
    return <>
      <Beside x={-10} w={x - 4} seed={7} /><Beside x={x + w + 6} w={W - x - w + 4} seed={12} />
      <rect x={x} y={t} width={w} height={214} fill={ROOF} /><rect x={x - 4} y={t - 8} width={w + 8} height={11} fill="var(--pic-line)" />
      {/* the stairs, with the wall taken off */}
      <rect x={x + 8} y={oy} width={sw} height={G - oy - 2} fill={LAMP} stroke={STONE} strokeWidth={2} />
      <path d={`M${x + 9} ${G - 2}${many(steps, (i) => `V${G - 2 - (i + 1) * st}H${x + 9 + (i + 1) * ((sw - 4) / steps)}`).join('')}V${G - 2}z`} fill={WOOD} />
      {many(steps, (i) => { const k = steps - 1 - i, q = p.waiting[i], fx = x + 9 + (k + 0.5) * ((sw - 4) / steps), fy2 = G - 3 - (k + 1) * st; return q ? <Spot key={i} head={q.who} tip={q.about} go={() => go('today')}><rect x={fx - 14} y={fy2 - 60} width={28} height={60} fill={LAMP} opacity={0} /><Who i={i} x={fx} y={fy2} hat={p.year < 1964} /></Spot> : null; })}
      {/* the room at the top of them */}
      <Room x={ox} y={oy} w={ow} h={100} off={p.shut}>
        <Spot head="The drawer" tip={p.deals ? `${count(p.deals, 'paper')} that somebody could still come back about.` : 'There’s nothing in it yet.'} go={() => go('kept')}><rect x={ox + ow - 62} y={fy - 78} width={50} height={72} fill={WOOD} />{many(12, (i) => <g key={i}><rect x={ox + ow - 59 + (i % 3) * 15.500} y={fy - 75 + Math.floor(i / 3) * 17} width={13} height={14} fill={i < p.deals ? SAND : DEEP} /><rect x={ox + ow - 55 + (i % 3) * 15.500} y={fy - 69 + Math.floor(i / 3) * 17} width={5} height={2} fill={WOOD2} /></g>)}</Spot>
        <Desk x={ox + 18} y={fy - 6} w={big ? 84 : 58} me>{null}</Desk>
        <Spot head={p.phone ? 'The telephone' : 'A telephone'} tip={p.phone ?? 'It doesn’t ring at night.'} go={p.phone ? () => go('people') : undefined}><path d={`M${ox + 44} ${fy - 30}q0-8 8-8h6q8 0 8 8zM${ox + 42} ${fy - 41}h26v4h-26z`} fill={p.phone ? RED : DEEP} /></Spot>
        {many(Math.min(p.clerks, Math.max(0, Math.floor((ow - (big ? 230 : 170)) / 92))), (i) => <Spot key={i} head="A clerk" go={() => go('people')}><Desk x={ox + 140 + i * 92} y={fy - 6} w={48} /></Spot>)}
        {many(big ? 3 : 1, (i) => <rect key={i} x={ox + 40 + i * 44} y={oy + 14} width={24} height={18} fill={PALE} stroke={WOOD} strokeWidth={3} />)}
      </Room>
      {/* and what is underneath it */}
      <rect x={ox} y={fy + 10} width={ow} height={20} fill={DEEP} /><text x={ox + ow / 2} y={fy + 25.500} textAnchor="middle" fontFamily="Barlow Condensed" fontWeight={600} fontSize={16} letterSpacing={0.6} fill={PALE}>{p.grand ? 'BANK' : 'BAKERY'}</text>
      <rect x={ox + 6} y={fy + 38} width={ow - 52} height={40} fill="var(--pic-glow)" stroke={STONE} strokeWidth={2} />{many((ow - 70) / 26, (i) => <path key={i} d={`M${ox + 16 + i * 26} ${G - 14}q0-11 9-11t9 11z`} fill={WOOD} />)}<Door x={ox + ow - 38} h={50} />
      <Post x={x + w + 16} />
    </>;
  }} />;
}

// ---------------------------------------------------------------- a bank

export interface BankWindow { name: string; year: number; vault: number; owed: number; waiting: { who: string; about: string }[]; nerves: number; nervesWord: string; suitcase?: string }
export function BankFront({ b, go }: { b: BankWindow; go: Go }) {
  return <Window label={b.name} seed={41} year={b.year} draw={(W) => {
    const big = W > 700, w = big ? Math.round(W * 0.6) : W - 90, x = big ? Math.round(W * 0.2) : 60, gx = x + 34, gw = w - 68, gy = G - 116, r = big ? 40 : 34, vx = gx + gw - r - 16, vy = gy + 50, full = lim(b.vault / Math.max(1, b.owed), 0, 1), out = b.nerves > 25 ? lim(Math.round((b.nerves - 15) / 8), 1, big ? 9 : 4) : 0, seat = big ? 34 : 29, room = Math.floor((vx - r - gx - 78) / seat), top = G - 158;
    return <>
      <Beside x={-10} w={x - 24} seed={5} /><Beside x={x + w + 34} w={W - x - w - 24} seed={9} />
      <path d={`M${x - 10} ${top}L${x + w / 2} ${top - 46}L${x + w + 10} ${top}z`} fill={STONE} /><path d={`M${x + 24} ${top - 6}L${x + w / 2} ${top - 38}L${x + w - 24} ${top - 6}z`} fill={SHADE} />
      <rect x={x} y={top} width={w} height={158} fill={SHADE} /><rect x={x - 8} y={top} width={w + 16} height={8} fill={STONE} />
      <rect x={x + 4} y={top + 12} width={w - 8} height={22} fill={DEEP} stroke={LAMP} strokeWidth={2} /><text x={x + w / 2} y={top + 28.500} textAnchor="middle" fontFamily="Barlow Condensed" fontWeight={600} fontSize={16} letterSpacing={1} fill={LAMP}>{b.name.toUpperCase()}</text>
      <Room x={gx} y={gy} w={gw} h={106}>
        <Spot head={`${money(b.vault)} in the safe`} tip={`People have put in ${money(b.owed)}.`} go={() => go('money')}>
          <clipPath id="tr-vault"><rect x={vx - r} y={vy + r - 2 * r * full} width={r * 2} height={2 * r * full} /></clipPath>
          <circle cx={vx} cy={vy} r={r + 6} fill={STONE} stroke={DEEP} strokeWidth={2} /><circle cx={vx} cy={vy} r={r} fill={DEEP} />
          <g clipPath="url(#tr-vault)">{many(10, (row) => many(5, (c) => <g key={`${row}.${c}`}>{Math.hypot(-r + 8 + c * ((r * 2 - 4) / 5) + 2, r - 6 - row * 9) < r - 4 && <><rect x={vx - r + 3 + c * ((r * 2 - 4) / 5)} y={vy + r - 10 - row * 9} width={(r * 2 - 4) / 5 - 2} height={7.500} fill="var(--pic-green)" /><rect x={vx - r + 3 + c * ((r * 2 - 4) / 5) + (r * 2 - 4) / 10 - 2.500} y={vy + r - 10 - row * 9} width={3} height={7.500} fill={PALE} /></>}</g>))}</g>
          {many(8, (i) => <circle key={i} cx={vx + Math.cos(i * 0.785) * (r + 3)} cy={vy + Math.sin(i * 0.785) * (r + 3)} r={1.600} fill={DEEP} />)}
        </Spot>
        {b.suitcase !== undefined && <Spot head="A suitcase" tip={b.suitcase} go={() => go('today')}><path d={`M${vx - 12} ${G - 28}h24v13h-24zM${vx - 4} ${G - 28}v-4h8v4`} fill={RED} stroke={DEEP} /></Spot>}
        {/* two windows, and who is behind them */}
        <Man x={gx + 22} y={G - 18} s={1.05} c={INK} /><rect x={gx + 2} y={G - 48} width={62} height={33} fill={WOOD} />{many(9, (i) => <path key={i} d={`M${gx + 5 + i * 7} ${G - 48}v-36`} stroke={WOOD2} strokeWidth={1.500} />)}<rect x={gx + 2} y={G - 87} width={62} height={4} fill={WOOD2} />
        {many(room, (i) => { const q = b.waiting[i], px = gx + 88 + i * seat; return q ? <Spot key={i} head={q.who} tip={q.about} go={() => go('today')}><rect x={px - 14} y={G - 62} width={28} height={46} fill={LAMP} opacity={0} /><Sitting x={px} y={G - 16} /></Spot> : i < 6 ? <Chair key={i} x={px} y={G - 16} /> : null; })}
      </Room>
      {[x + 8, x + w - 22].map((c) => <g key={c}><rect x={c} y={top + 40} width={14} height={G - top - 40} fill={STONE} /><rect x={c - 3} y={top + 38} width={20} height={5} fill={SAND} /><rect x={c - 3} y={G - 7} width={20} height={7} fill={SAND} /></g>)}
      <Post x={x - 22} />{big && <Post x={x + w + 24} />}
      {out > 0 && <Spot head="Standing about outside" tip={b.nervesWord} go={() => go('today')}>{many(out, (i) => <Who key={i} i={i} x={x + (big ? -40 : -28) - (i > 3 ? -(w + 40) - (i - 4) * 22 : i * (big ? 24 : 14))} y={G + 9} hat={b.year < 1964} />)}</Spot>}
    </>;
  }} />;
}

// ---------------------------------------------------------------- the yard

export interface Plot { i: number; no: number; who: string; sold: boolean; heard: number; sore: boolean; round?: boolean; tip: string }
export interface YardWindow { year: number; street?: string; kind?: string; plots: Plot[]; building?: { done: number; storeys: number; stopped: boolean; line: string } }
const TALL = [0, 12, -6, 7, -2, 9], BRICK = ['var(--pic-shadow)', 'var(--pic-roof)', 'var(--pic-wood)', 'var(--pic-line)'];
export function YardFront({ y, on, pick }: { y: YardWindow; on?: number; pick: (i: number) => void }) {
  return <Window label={y.street ?? 'The yard'} seed={51} year={y.year} draw={(W) => {
    const big = W > 700, x0 = big ? 40 : 10, w = (W - x0 * 2) / 6, up = y.building;
    if (!y.plots.length) return <><Beside x={-10} w={W * 0.2} seed={6} /><Beside x={W * 0.84} w={W * 0.2} seed={10} />{many((W * 0.58) / 11, (k) => <rect key={k} x={W * 0.22 + k * 11} y={G - 40 - (k % 3)} width={8} height={42} fill="var(--pic-line)" />)}<path d={`M${W * 0.36} ${G - 2}v-58l60-14 46 14v58z`} fill={WOOD} /><path d={`M${W * 0.36 - 6} ${G - 58}l66-18 52 18z`} fill="var(--pic-line)" /><rect x={W * 0.36 + 12} y={G - 44} width={24} height={20} fill={LAMP} stroke={DEEP} strokeWidth={2} /><path d={`M${W * 0.36 + 90} ${G - 70}v-22h7v20`} fill={DEEP} /><Post x={W * 0.7} /></>;
    const base = up && (() => { const n = Math.min(up.storeys, big ? 9 : 8), top = Math.max(1, Math.round(n * up.done)), u = 196 / n, bx = x0 + 8, bw = W - x0 * 2 - 16; return <Spot head={y.kind ?? 'Going up'} tip={up.line}>
      {many(top, (i) => <g key={i}><rect x={bx} y={G - (i + 1) * u} width={bw} height={u} fill={i === top - 1 ? SHADE : ROOF} stroke={DEEP} />{i < top - 1 && many(bw / 40, (k) => <rect key={k} x={bx + 14 + k * 40} y={G - (i + 1) * u + u * 0.24} width={18} height={u * 0.52} fill={(i * 5 + k * 3) % 7 === 0 ? LAMP : INK} />)}</g>)}
      {many(bw / 58 + 1, (k) => <path key={k} d={`M${bx + k * 58} ${G}V${Math.max(16, G - (top + 1) * u)}`} stroke={STONE} strokeWidth={2.500} />)}<path d={`M${bx - 6} ${G - top * u}h${bw + 12}`} stroke={STONE} strokeWidth={3} />
      {!up.stopped && many(big ? 6 : 3, (k) => <Man key={k} x={bx + 60 + k * (bw / (big ? 6.500 : 3.500))} y={G - top * u} s={0.72} />)}</Spot>; })();
    return <>
      {base}
      {y.plots.map((p) => { if (up && !p.round) return null; const h = 140 + TALL[(p.no + p.i) % 6], x = x0 + p.i * w + 3, hw = w - 6, t = G - h, lit = !p.sold, m = x + hw / 2; return (
        <Spot key={p.i} head={`Number ${p.no}. ${p.who}`} tip={p.tip} on={on === p.i} go={up ? undefined : () => pick(p.i)}>
          <path d={`M${x - 3} ${t + 16}L${m} ${t - 14 - (p.i % 2) * 6}L${x + hw + 3} ${t + 16}z`} fill="var(--pic-line)" /><rect x={x} y={t + 16} width={hw} height={h - 16} fill={p.sold ? COAL : BRICK[p.i % 4]} />
          {[0.14, 0.58].map((c, k) => <g key={c}><rect x={x + hw * c} y={t + 30} width={hw * 0.28} height={30} fill={lit && (k === 0 || p.heard > 0) ? LAMP : INK} stroke={STONE} />{lit && (k === 0 || p.heard > 0) && <path d={`M${x + hw * c} ${t + 45}h${hw * 0.28}M${x + hw * (c + 0.14)} ${t + 30}v30`} stroke={WOOD2} />}</g>)}
          <rect x={x + hw * 0.12} y={G - 58} width={hw * 0.34} height={32} fill={lit ? LAMP : INK} stroke={STONE} strokeWidth={2} /><Door x={x + hw - 38} />
          {p.sold && <path d={`M${x + hw * 0.12 - 4} ${G - 58}l${hw * 0.34 + 8} 32m0-32l-${hw * 0.34 + 8} 32M${x + hw - 42} ${G - 48}l38 40m0-40l-38 40`} stroke={STONE} strokeWidth={4} />}
          {lit && <path d={`M${x + hw * 0.29 - 9} ${G - 27}q0-13 9-13t9 13z`} fill={DEEP} />}{lit && <circle cx={x + hw * 0.29} cy={G - 45} r={5} fill={DEEP} />}
          <text x={x + hw - 23} y={G - 62} textAnchor="middle" fontFamily="Barlow Condensed" fontWeight={600} fontSize={13} fill={PALE}>{p.no}</text>
          {lit && many(Math.max(0, p.heard - 1), (k) => <Who key={k} i={k + p.i} x={x + hw - 46 - k * 17} y={G + 8} s={0.95} />)}
          {p.sore && <rect x={x + hw - 38} y={G - 56} width={30} height={56} fill={RED} stroke={STONE} strokeWidth={2} />}
          {on === p.i && <path d={`M${m - 9} ${t - 38}h18l-9 13z`} fill={LAMP} />}
        </Spot>); })}
      {big && <Post x={x0 + w * 3} />}
    </>;
  }} />;
}

// ---------------------------------------------------------------- the hall

export interface HallWindow { name: string; year: number; members: number; tin: number; weeks: number; works: { name: string; sore: number; shut: boolean; signed: boolean; line: string }[] }
export function HallFront({ h, go }: { h: HallWindow; go: Go }) {
  return <Window label={h.name} seed={61} year={h.year} draw={(W) => {
    const big = W > 700, w = big ? Math.round(W * 0.54) : 300, x = big ? 44 : 12, gx = x + 14, gw = w - 62, gy = G - 112, cols = Math.floor((gw - 92) / 27), all = cols * 2, sat = h.members ? lim(Math.ceil(h.members / 12), 1, all) : 0, fx = x + w + 24, room = W - fx - 10, ww = Math.min(150, room / Math.max(1, Math.min(h.works.length, big ? 5 : 3))), coins = h.tin > 0 ? lim(Math.ceil(Math.sqrt(h.weeks) * 2), 1, 8) : 0;
    return <>
      <Beside x={-10} w={x - 4} seed={4} />
      {h.works.slice(0, big ? 5 : 3).map((k, i) => { const wx = fx + i * ww, hot = k.sore > 60 && !k.shut; return <Spot key={i} head={k.name} tip={k.line} go={() => go('today')}>
        <path d={`M${wx + 6} ${G}v-78l${(ww - 14) / 3}-20v20l${(ww - 14) / 3}-20v20l${(ww - 14) / 3}-20v98z`} fill={k.shut ? COAL : SHADE} /><path d={`M${wx + ww - 30} ${G - 84}l3-76h12l3 76z`} fill={k.shut ? COAL : ROOF} />
        {!k.shut && many(4, (s) => <circle key={s} cx={wx + ww - 21 + s * 7} cy={G - 170 - s * 13} r={6 + s * 3} fill={hot ? RED : 'var(--pic-line)'} opacity={0.75 - s * 0.14} />)}
        {many(Math.max(2, Math.floor((ww - 20) / 24)), (c) => <rect key={c} x={wx + 13 + c * 24} y={G - 62} width={15} height={20} fill={k.shut ? INK : hot ? 'var(--pic-hot)' : LAMP} stroke={DEEP} />)}<rect x={wx + ww / 2 - 13} y={G - 32} width={24} height={32} fill={INK} />
        {k.signed && <path d={`M${wx + 14} ${G - 92}v-30h22l-6 7 6 7h-20`} fill={LAMP} stroke={LAMP} strokeWidth={1.500} />}
        {hot && many(3, (c) => <Who key={c} i={c} x={wx + 20 + c * 17} y={G + 9} hat={h.year < 1964} s={0.95} />)}</Spot>; })}
      <Front x={x} w={w} h={200} sign={h.name} seed={13} mine>
        <Room x={gx} y={gy} w={gw} h={102}>
          <rect x={gx + 1} y={G - 28} width={74} height={13} fill={WOOD2} />
          <Man x={gx + 20} y={G - 28} s={1.12} c={INK} />
          <Spot head={`${money(h.tin)} in the tin`} tip={h.tin > 0 ? `It would feed everybody for about ${count(h.weeks, 'week')}.` : 'If anybody came out on Monday, there’d be nothing to give them on Friday.'} go={() => go('money')}><path d={`M${gx + 36} ${G - 48}h36v3h-36zM${gx + 40} ${G - 45}v17h3v-17zM${gx + 65} ${G - 45}v17h3v-17z`} fill={WOOD} /><rect x={gx + 45} y={G - 64} width={19} height={16} fill={STONE} stroke={DEEP} />{many(coins, (i) => <ellipse key={i} cx={gx + 54.500 + (i % 3) - 1} cy={G - 66 - i * 2.600} rx={7} ry={2} fill="var(--pic-gold)" stroke={DEEP} strokeWidth={0.700} />)}</Spot>
          <Spot head={h.members ? count(h.members, 'person', 'people') : 'Empty chairs'} tip={h.members ? 'They pay their dues.' : 'Nobody has signed anything yet.'} go={() => go('money')}><rect x={gx + 80} y={gy + 6} width={gw - 84} height={86} fill={LAMP} opacity={0} />{[1, 0].map((row) => many(cols, (c) => { const i = (1 - row) * cols + c, px = gx + 98 + c * 27 + row * 9, py = G - 16 - row * 27; return (row ? c : c + cols) < sat ? <Sitting key={i} x={px} y={py} s={row ? 0.88 : 1} turn /> : <g key={i} transform={`translate(${px} ${py}) scale(${row ? -0.88 : -1} ${row ? 0.88 : 1})`}><Chair x={0} y={0} /></g>; }))}</Spot>
        </Room><Door x={x + w - 40} lit />
      </Front>
      <Post x={x + w + 14} />
    </>;
  }} />;
}

// ---------------------------------------------------------------- the paper

export interface PaperWindow { name: string; year: number; sold: number; tips: { label: string; line: string }[]; pages: { head: string; year: number; wrong: boolean }[]; editor?: string }
export function PaperFront({ p, go }: { p: PaperWindow; go: Go }) {
  return <Window label={p.name} seed={71} year={p.year} draw={(W) => {
    const big = W > 700, w = big ? Math.round(W * 0.68) : W - 86, x = big ? Math.round(W * 0.07) : 14, gx = x + 14, gw = w - 58, gy = G - 114, ew = big ? 120 : 0, wall = Math.floor((gw - ew - 20) / 34), piles = lim(Math.round(Math.sqrt(p.sold / 4500)), 1, big ? 10 : 5), mx = big ? gx + 110 : gx + 40, r = rnd(5);
    return <>
      <Beside x={-10} w={x - 4} seed={2} /><Beside x={x + w + 60} w={W - x - w - 50} seed={14} />
      <Front x={x} w={w} h={208} sign={p.name} seed={23} mine low={G - 130}>
        <Room x={gx} y={gy} w={gw} h={104}>
          {many(Math.min(wall, big ? 14 : 8), (i) => { const f = p.pages[i], px = gx + 10 + i * 34; return f ? <Spot key={i} head={f.head} tip={`${f.year}.${f.wrong ? ' It wasn’t true.' : ''}`} go={() => go('kept')}><rect x={px} y={gy + 7} width={25} height={31} fill="var(--pic-white)" stroke={WOOD} /><rect x={px + 3} y={gy + 10} width={19} height={2} fill={SHADE} /><rect x={px + 3} y={gy + 14} width={19} height={6} fill={INK} />{many(4, (k) => <path key={k} d={`M${px + 3} ${gy + 24 + k * 3}h8m3 0h8`} stroke={STONE} />)}{f.wrong && <path d={`M${px + 1} ${gy + 8}l23 29m0-29l-23 29`} stroke={RED} strokeWidth={2.500} />}</Spot> : <rect key={i} x={px} y={gy + 7} width={25} height={31} fill="none" stroke={WOOD2} strokeDasharray="3 3" />; })}
          {big && <Desk x={gx + 20} y={G - 16} w={44} />}
          <Desk x={mx} y={G - 16} w={big ? 96 : 76} me><path d={`M${mx + 24} ${G - 40}h20l4-9h-28zM${mx + 24} ${G - 49}v-7h16v7`} fill={DEEP} /></Desk>
          <Spot head="The spike" tip={p.tips.length ? p.tips.map((t) => t.label).join('. ') + '.' : 'There’s nothing on it.'} go={() => go('today')}><path d={`M${mx + 60} ${G - 40}h18M${mx + 69} ${G - 40}v-34`} stroke={DEEP} strokeWidth={2.500} />{many(Math.min(p.tips.length, 6), (i) => <rect key={i} x={mx + 58 + ((i * 3) % 4)} y={G - 47 - i * 5} width={20} height={4} fill="var(--pic-white)" stroke={INK} strokeWidth={0.700} transform={`rotate(${Math.round(r() * 14 - 7)} ${mx + 69} ${G - 46 - i * 5})`} />)}</Spot>
          {big && many(Math.floor((gw - ew - 250) / 96), (i) => <Desk key={i} x={mx + 130 + i * 96} y={G - 16} w={50} empty={i % 3 === 2} />)}
          {big && <Spot head={p.editor ?? 'The editor'} tip="The editor." go={() => go('people')}><rect x={gx + gw - ew} y={gy + 2} width={ew - 2} height={96} fill="var(--pic-glow)" stroke={WOOD} strokeWidth={4} /><Desk x={gx + gw - ew + 18} y={G - 16} w={54} /></Spot>}
        </Room><Door x={x + w - 40} lit />
      </Front>
      <Post x={x + w + 20} />
      <Spot head={`${p.sold.toLocaleString('en-US')} sold`} tip="Tied up and waiting for the van." go={() => go('money')}><rect x={x + w + 4} y={G - 40} width={56} height={52} fill={NIGHT} opacity={0} />{many(piles, (i) => <g key={i}><rect x={x + w + 6 + (i % 3) * 18 + Math.floor(i / 3) * 2} y={G + 1 - Math.floor(i / 3) * 9} width={17} height={8} fill="var(--pic-white)" stroke={INK} /><path d={`M${x + w + 14 + (i % 3) * 18 + Math.floor(i / 3) * 2} ${G + 1 - Math.floor(i / 3) * 9}v8`} stroke={RED} /></g>)}</Spot>
      <Man x={x + w + (big ? 74 : 54)} y={G + 9} s={0.72} hat={p.year < 1964} />
    </>;
  }} />;
}
