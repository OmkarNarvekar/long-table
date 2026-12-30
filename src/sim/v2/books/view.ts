// The books as the player sees them: his own page, an evening with somebody's box, and a month that he's making up. What is wrong with a box,
// who did it and why never leave the sim until he has said a name.
import { era, isAlive, me, offers, P, yearOf, $, type Ctx, type World, type Z } from '../kit';
import { rowOf } from './kit';
import { chainOf, found, LAMP, suspects } from './evening';
import { usesFor } from './data/uses';
import { COVERS, coverPrice, madeUp } from './data/checks';
import { asks, looksLeft, offered, steps, waste } from './forge';
import { month, rent, room, smallRoom, wages } from './firms';
import { familyOf, KEEPS, total } from './names';
import { aloneWithBooks, booksOf, clientOf, keepsBooks, LADDER, rung } from './state';
import type { ClientV2 } from './types';

export const inBooks = (w: World) => keepsBooks(w) && !!(booksOf(w)?.open || booksOf(w)?.forge);
const jobOf = (k: ClientV2, id: number) => { const ch = chainOf(k), at = k.staff.find((x) => x.id === id)?.job; return id === k.owner ? 'It\'s their shop' : id === k.sender ? ch.def.sender : ch.def.jobs.find((j) => ch.at(j.at) === at)?.what ?? 'Works there'; };

export function eveningView(z: Z) {
  const { w, c } = z, b = booksOf(w); return b?.open ? desk(c) : b?.forge ? forged(w) : null;
}
function desk(c: Ctx) {
  const { w } = c, b = booksOf(w)!, e = b.open!, k = clientOf(w, e.client); if (!k) return null; const ch = chainOf(k), y = yearOf(w.day), seen = new Set(e.looks.flatMap((l) => [`${l.a}:${l.w}`, `${l.b}:${l.w}`])), over = e.stage === 'use' || e.stage === 'over';
  const rows = [...Array(ch.size).keys()].map((r) => ({ r, ...rowOf(ch, r, y), pair: ch.tail(r) === 'paid' || ch.tail(r) === 'card', wage: ch.tail(r) === 'wage', figs: e.figs[r], by: e.by[r].map((id, i) => (r > 0 && ch.tail(r) !== 'wage' && (over || seen.has(`${r}:${i}`)) ? { id } : null)) }));
  // what he has against each of them: the papers that were short by the time that they'd signed them
  const near = e.looks.filter((l) => l.how === 'near'), later = (l: (typeof near)[number]) => { const pay = ch.row('paid'); return l.a === pay || l.b === pay ? pay : ch.line.indexOf(l.a) > ch.line.indexOf(l.b) ? l.a : l.b; };
  const against = (id: number) => near.flatMap((l) => { const r = later(l), n = `${rowOf(ch, r, y).label}, ${e.weeks[l.w]}`; return e.by[r][l.w] === id ? [`Signed: ${n}`] : id === k.sender && r === 1 ? [`Sent it: ${e.weeks[l.w]}`] : []; });
  return {
    kind: 'evening' as const, id: e.id, stage: e.stage, firm: k.name, what: ch.def.what, hood: w.hoods[k.hood]?.name, year: y, weeks: e.weeks, rows, notes: e.notes, looks: e.looks, left: e.left, lamp: Math.max(LAMP + 2, e.left + e.looks.length), all: e.left + e.looks.length, first: e.first, quote: k.odd?.t,
    line: ch.line, hours: [ch.row('paid'), ch.row('card')], wage: ch.row('wage'), rate: e.rate.toFixed(2), price: e.price < 1 ? `${Math.round(e.price * 100)}¢` : `$${e.price.toFixed(2)}`,
    people: suspects(k).map((id) => ({ id, job: jobOf(k, id), against: against(id) })), named: e.named || undefined, right: e.right, culprit: over && e.right && e.culprit !== undefined ? { id: e.culprit } : undefined, says: e.says ?? [], ends: e.ends, gains: e.gains ?? [], run: b.run, best: b.best,
    uses: e.stage === 'use' ? usesFor(found(c, e, k)).map((u) => ({ key: u.key, label: u.label, hint: u.hint, hard: !!u.hard })) : [], inRoom: [...suspects(k), me(w).id, e.motive?.o],
    makes: ch.def.rows.slice(1).filter((r) => (r.per ?? 1) !== 1).map((r, i) => `${r.per} ${r.unit} to every one of the ${i === 0 ? 'step' : 'line'} before`),
  };
}
const nice = (n: number) => Math.round(n).toLocaleString('en-US');
function forged(w: World) {
  const b = booksOf(w)!, f = b.forge!, k = clientOf(w, f.client); if (!k) return null; const ch = chainOf(k), d = ch.def, st = steps(f), last = d.rows[d.rows.length - 1], u = f.base.units + f.plan.units, goods = f.base.goods + f.plan.buy, eye = P(w, f.eye);
  return {
    kind: 'forge' as const, id: f.id, stage: f.stage, firm: k.name, what: d.what, year: yearOf(w.day), want: f.want, made: Math.round(madeUp(f)), fee: f.fee, waste: waste(w, f), hint: f.hint, tries: looksLeft(w, f), eye: { id: f.eye }, inRoom: [f.eye, k.owner], reads: b.eye.reads, asks: asks(w, f).map((x) => x.label),
    sheet: [{ k: `${d.rows[0].label}`.includes(',') ? 'Bought' : 'Bought', v: `${nice(goods)} ${d.rows[0].unit}`, up: f.plan.buy > 0 }, { k: 'Made', v: `${nice(u)} ${last.unit}`, up: f.plan.units > 0 }, { k: 'On the cards', v: `${nice(f.base.hours + f.plan.ghosts)} hours`, up: f.plan.ghosts > 0 }, { k: 'Big orders', v: `${f.plan.big}`, up: f.plan.big > 0 }, { k: 'Takings', v: $(f.base.units * f.base.price + madeUp(f)), up: madeUp(f) > 0 }],
    levers: [
      { key: 'units', label: `More ${last.unit} than there were`, hint: `They're ${f.base.price < 1 ? `${Math.round(f.base.price * 100)}¢` : $(f.base.price)} each. Somebody had to make them, out of something.`, n: nice(f.plan.units), worth: `+${$(f.plan.units * f.base.price)}`, zero: f.plan.units === 0, step: nice(st.units) },
      { key: 'big', label: d.big.many.charAt(0).toUpperCase() + d.big.many.slice(1), hint: `${$(f.base.bigPrice)} each, and no trouble. But there's another list of them, in ${d.big.where}.`, n: `${f.plan.big}`, worth: `+${$(f.plan.big * f.base.bigPrice)}`, zero: f.plan.big === 0, step: '1' },
      { key: 'buy', label: `Extra ${d.rows[0].unit} on the bill`, hint: `That's ${d.spare}. It has to be paid for, and then it has to go somewhere.`, n: nice(f.plan.buy), worth: `costs ${$(f.plan.buy * f.base.cost)}`, zero: f.plan.buy === 0, step: nice(st.buy) },
      { key: 'ghosts', label: 'Hours for somebody', hint: `That's ${d.ghost}. The wages are real.`, n: nice(f.plan.ghosts), worth: `costs ${$(f.plan.ghosts * f.base.rate)}`, zero: f.plan.ghosts === 0, step: nice(st.ghosts) },
    ],
    covers: offered(w).map((x) => ({ key: x, label: COVERS[x].label, hint: COVERS[x].hint, price: coverPrice(w, x), on: f.plan.covers.includes(x) })), found: f.found ?? [], ends: f.ends, says: eye ? undefined : 'Somebody new',
  };
}

export function booksView(z: Z) {
  const { w } = z, b = booksOf(w); if (!b || !keepsBooks(w)) return null; const r = rung(w), f = familyOf(w), next = LADDER[r + 1];
  return {
    year: yearOf(w.day), alone: aloneWithBooks(w), inRoom: [...b.clients.map((k) => k.owner), ...b.clerks.map((x) => x.id), ...b.known.map((x) => x.who), ...(f ? [f.boss, ...f.pots.map((x) => x.who)] : [])], since: yearOf(b.since), rung: { label: LADDER[r].label, line: LADDER[r].line, next: next?.label }, name: Math.round(b.name), run: b.run, best: b.best, nights: b.nights,
    clients: b.clients.map((k) => { const ch = chainOf(k); return { k: k.id, firm: k.name, what: ch.def.what.replace(/^an? /, ''), hood: w.hoods[k.hood]?.name, owner: { id: k.owner }, since: yearOf(k.since), fee: k.fee, trust: Math.round(k.trust), odd: k.odd ? { t: k.odd.t, left: Math.max(1, Math.ceil((130 - (w.day - k.odd.since)) / 30.4)) } : undefined, family: f?.client === k.id, staff: k.staff.map((x) => ({ id: x.id, job: jobOf(k, x.id) })), acts: offers(z, k.id, 'bk.sit', 'bk.drop') }; }),
    room: room(w), money: { fees: b.clients.reduce((a, k) => a + k.fee, 0), small: b.small, smallRoom: smallRoom(w), smallPay: b.small * era(w, 4), rent: rent(w), wages: wages(w), board: b.had.board ? era(w, 75) : 0, net: month(w) + (b.had.board ? era(w, 75) : 0) },
    clerks: b.clerks.filter((x) => isAlive(P(w, x.id))).map((x) => ({ id: x.id, craft: ['Can add', 'Checks it twice', 'Sees things', 'Nearly as good as you'][Math.min(3, Math.floor(x.craft / 25))] })), deskActs: offers(z, 0, 'bk.lunch', 'bk.hire', 'bk.part'),
    known: b.known.filter((x) => x.used === undefined).slice(-14).reverse().map((x) => ({ id: x.who, t: x.t, firm: x.client, y: yearOf(x.d), dead: !isAlive(P(w, x.who)), acts: isAlive(P(w, x.who)) ? offers(z, x.id, 'bk.lean') : [] })),
    signed: b.signed.filter((x) => x.false).slice(-14).reverse().map((x) => ({ y: yearOf(x.d), firm: x.client, n: x.n, read: !!x.read })), signedActs: offers(z, 0, 'bk.right'), doubt: Math.round(b.eye.doubt), reads: b.eye.reads, tricks: Object.entries(b.eye.seen).filter(([, n]) => n >= 2).map(([k]) => ({ units: 'more made than was made', big: 'big orders', buy: 'things bought and never used', ghosts: 'hours for nobody' })[k]!),
    family: f ? { boss: { id: f.boss }, name: w.outfits[f.outfit]?.name, trust: Math.round(f.trust), total: total(w), kept: f.kept, drop: f.drop, pots: f.pots.map((x) => ({ id: x.who, what: KEEPS[x.what].label, n: x.n, y: yearOf(x.d) })), acts: offers(z, 0, 'bn.put', 'bn.skim') } : undefined, log: [...b.log].reverse().slice(0, 12),
  };
}
