// What the page about his own things shows.
import { fmtMonth, yearOf } from '../../calendar';
import { houseMembers } from '../../world';
import { payOf } from '../openly';
import { cap, era, free, me, offer, offers, P, type World, type Z } from '../kit';
import { DEALERS } from './data/dealers';
import { BOARD, EXTRAS, LAY, PLACES, SPOTS, USE } from './data/homes';
import { SORTS, THING } from './data/things';
import { boardCost, guests, SPOT_KEYS } from './home';
import { STORIES } from './data/stories';
import { corner, due, LOUD, loudness, over, seenOf, show, SHOW, showOf, shows, wordAt } from './show';
import { standWord, worth } from './dealers';
import { def, fits, ownOf, place, sortOf } from './state';
import { looksOf } from './wears';
import { addressOf, homesOf } from '../homes/where';
import type { Item, ThingRow } from './types';

const SEEN = (n: number) => (n > 60 ? 'Somebody has drawn a picture of it' : n > 25 ? 'Somebody could describe it' : 'Somebody might know it again');
/** Who has had it, with the year that each of them got it. */
const line = (w: World, x: Item) => x.had.map((id) => ({ n: w.people[id] ? `${w.people[id].first} ${w.people[id].last}` : 'Somebody' }));
const row = (z: Z, x: Item): ThingRow => {
  const { w } = z, d = def(x);
  return { id: x.id, k: x.k, fits: fits(w, x.k), sex: d.sex, sort: d.sort, n: cap(d.n), line: d.line, on: !!x.on, state: x.pawn ? 'At the pawnbroker\'s' : x.on ? sortOf(x).out ?? 'You\'ve got it on' : sortOf(x).most?.(place(w)) === 0 ? 'In its paper' : 'Put away', fake: x.fake === 2, show: shows(x), worth: worth(w, x), quals: (d.quals ?? []).filter((q) => q !== 'rises' || x.fake !== 2), past: x.log.map((l) => ({ y: yearOf(l.d), t: l.t })), owners: line(w, x), hot: x.whose !== undefined, seen: x.seen ? SEEN(x.seen) : undefined, pawn: x.pawn && { owed: x.pawn.owed, due: fmtMonth(x.pawn.due) },
    acts: offers(z, x.id, 'os.open', 'os.go', 'os.use', 'os.sit', 'os.unsit', 'os.off', 'os.back', 'os.give', 'os.pass', 'os.name', 'os.paint', 'os.sell', 'os.pawn', 'os.sink') };
};
export function ownView(z: Z) {
  const { w } = z, o = ownOf(w), p = me(w), s = show(w), l = loudness(w), at = place(w), d = PLACES[at], up = over(w), all = Object.values(o.dealers);
  return {
    me: p.id, self: { id: p.id }, looks: (({ done, near }) => ({ done: done.map((l) => ({ label: l.label, tip: l.tip })), near: near.slice(0, 2).map(({ l, want }) => ({ label: l.label, want: THING[want].n })) }))(looksOf(o, (k) => fits(w, k))), free: free(w, p), wealth: Math.round(p.wealth),
    show: { n: s, word: wordAt(SHOW, s), due: due(w, p), seen: seenOf(w).slice(0, 9), over: up && { who: up.id, n: Math.round(showOf(w, up)), more: s > showOf(w, up) } },
    say: { n: l, word: wordAt(LOUD, l), loud: Math.round(o.loud), can: Math.round(o.can), pays: payOf(w).map((x) => ({ t: x.t, n: Math.round(x.n) })), acts: STORIES.map((x, i) => (x.who ? offer(z, 'oe.sign', 0) : { ...offer(z, 'oe.say', i), tip: x.tip })).filter((a) => a.block !== ''), name: o.name && { who: o.name.who, n: Math.round(o.name.n) } },
    corner: corner(w), talk: o.talk.map((t) => ({ id: t.id, t: t.t, good: t.good, d: fmtMonth(t.d) })),
    sorts: (Object.keys(SORTS) as (keyof typeof SORTS)[]).map((k) => ({ key: k, label: SORTS[k].label, tip: SORTS[k].tip, one: SORTS[k].one, things: o.things.filter((x) => def(x).sort === k).sort((a, b) => Number(!!b.on) - Number(!!a.on) || def(b).show - def(a).show).map((x) => row(z, x)) })), lost: [...o.lost].reverse().slice(0, 6).map((x) => ({ y: yearOf(x.d), t: x.t })),
    home: {
      at, label: d.label, line: d.line, address: addressOf(w, p), hood: w.hoods[p.hood].name, bunk: homesOf(w).bunk.map((id) => ({ id })), spots: SPOT_KEYS.map((k, i) => ({ k, i })).filter(({ k }) => d.spots.includes(k)).map(({ k, i }) => { const r = o.rooms[k], u = r ? USE[r] : undefined; return { key: k, label: SPOTS[k].label, tip: SPOTS[k].tip, use: u && { key: u.key, label: u.label, line: u.line, does: u.does }, who: u?.key === 'bed' ? o.hid : undefined, acts: offers(z, i, 'oh.room') }; }),
      extras: EXTRAS.filter((e) => w.player.spend?.home?.includes(e.base)).map((e) => ({ label: e.label, does: e.does })), acts: offers(z, 0, 'oh.move').concat(EXTRAS.flatMap((_e, i) => offers(z, i, 'oh.extra'))),
      board: { label: BOARD[o.board].label, line: BOARD[o.board].line, cost: boardCost(w) }, lay: LAY[o.lay].label, table: offers(z, 0, 'oh.dinner', 'oh.lay', 'oh.board'), coming: guests(w).map(([q]) => q.id),
    },
    shops: DEALERS.flatMap((x) => { const q = o.dealers[x.key], who = q && P(w, q.who); return !q || !who ? [] : [{ key: x.key, label: x.label, place: x.place, line: x.line, tip: x.tip, who: q.who, word: standWord(q), good: Math.round(q.good), owes: q.tick && { n: q.tick.owed, due: fmtMonth(q.tick.due), what: q.tick.what }, settle: offers(z, all.indexOf(q), 'ob.settle'), sold: (q.sold ?? []).map((s) => ({ who: s.who, n: THING[s.k].n, k: s.k, sort: THING[s.k].sort, price: s.price, d: fmtMonth(s.d) })),
      stock: q.stock.map((f) => ({ id: f.id, k: f.k, n: cap(THING[f.k].n), sort: THING[f.k].sort, line: THING[f.k].line, price: f.price, show: THING[f.k].show, quals: THING[f.k].quals ?? [], log: f.log, best: !!f.best, fits: fits(w, f.k), sex: THING[f.k].sex, his: THING[f.k].sex && THING[f.k].sex !== p.sex, acts: offers(z, f.id, 'ob.buy', 'ob.haggle', 'ob.tick') })) }]; }),
    kin: houseMembers(w, p.houseId).filter((q) => q.id !== p.id && free(w, q)).slice(0, 5).map((q) => ({ id: q.id })),
    poor: p.wealth < era(w, 20),
  };
}
export type OwnView = ReturnType<typeof ownView>;
