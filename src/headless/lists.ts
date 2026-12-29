// The people who pay (sim/lists). The player is given a round of shopkeepers, and then a book of people who owe, and each is run in more than
// one way: left alone, asked for little, asked for everything, and minded by somebody else. Every word on the page and every answer is read.
// Usage: npx tsx src/headless/lists.ts [seed=4242] [protection|loansharking]
import { SimHost } from '../sim/host';
import { houseAct, inHandView } from '../sim/house';
import { peopleOf, type People } from '../sim/lists';
import { claimVenue } from '../sim/street';
import { ensureIndex, P } from '../sim/world';
import { lint, report, type Slips } from './slips';

const seed = Number(process.argv[2] ?? 4242);
let failures = 0;
const slips: Slips = new Map();
const say = (ok: boolean, what: string, detail = '') => { console.log(`${ok ? '  ok  ' : '  FAIL'} ${what}${detail ? ` (${detail})` : ''}`); if (!ok) failures++; };
const read = (where: string, x: unknown): void => { if (typeof x === 'string') { if (x.includes(' ')) lint(slips, where, x); } else if (x && typeof x === 'object') Object.values(x).forEach((y) => read(where, y)); };

for (const racket of ['protection', 'loansharking'] as const) {
  if (process.argv[3] && process.argv[3] !== racket) continue;
  console.log(`\n${racket}`);
  const set = (years: number) => {
    const h = new SimHost(); h.command({ c: 'new', opts: { seed } } as never); const w = h.w!, c = h.c!;
    const run = (days: number, each?: () => void) => { const to = w.day + days; while (w.day < to && !w.ended) { w.pending = []; w.player.room = undefined; w.player.talk = undefined; each?.(); h.step(15); } };
    w.player.auto = true; run(years * 365); w.player.auto = false;
    const p = w.people[w.player.charId], o = Object.values(w.outfits).find((x) => !x.dissolved && x.kind === 'family')!;
    const v = w.venues.filter((x) => x.kind === (racket === 'protection' ? 'restaurant' : 'bar') || x.kind === 'storefront').sort((a, b) => b.tier - a.tier)[0];
    const hold = () => { if (v.owner !== o.id) claimVenue(c, v, o, true); v.manager = p.id; v.closedUntil = undefined; p.prisonUntil = undefined; p.inside = undefined; p.outfitId = o.id; p.rank = 'capo'; if (v.racket !== racket) { v.racket = racket; v.turning = undefined; } if (!v.book?.on) houseAct(c, v.id, 'take'); };
    p.wealth = 9000; v.names = undefined; hold(); return { h, w, c, p, v, run, hold, l: (): People => peopleOf(w, v)!, act: (key: string) => { w.player.ap = 60; const t = houseAct(c, v.id, 'name', key); read(key.split(':')[0], t); return t; } };
  };
  const a = set(2), page = () => { const x = inHandView(a.w, a.v.id)!; read('its page', x.names); return x; };
  const first = page().names!;
  say(a.l().xs.length >= 3, 'there are people on it from the first day', first.xs.map((x) => `${P(a.w, x.id)!.first}: ${x.about}, $${x.pays}, ${x.will}%`).join('; '));
  say(a.l().factor > 0.8 && a.l().factor < 1.2, 'and an ordinary list is worth about what the place took before', `x${a.l().factor.toFixed(2)}`);
  say(first.could.length > 0, 'there is somebody else to ask', first.could.map((x) => `${x.about} $${x.price}`).join('; '));
  const x0 = a.l().xs[0], likes = x0.like, fears = x0.fear;
  a.act(`call:${x0.who}`); say(x0.like > likes, 'a visit warms them'); say(/weeks?/.test(a.act(`call:${x0.who}`)), 'and can\'t be done again the next day');
  const x1 = a.l().xs[1]; const f1 = x1.fear, l1 = x1.like; a.act(`lean:${x1.who}`); say(x1.fear > f1 && x1.like < l1, 'leaning on them frightens them, and they like it no better');
  a.act(`off:${a.l().xs[2].who}`); say(a.l().will(a.l().xs[2]) === 0, 'somebody who is let off pays nothing for a while'); void fears;
  const cash = a.p.wealth, add = page().names!.could[0]; a.act(`add:${add.id}`); say(!!a.l().of(add.id) && (racket === 'loansharking' ? a.p.wealth < cash : a.p.wealth === cash), 'a new name goes on it', `$${Math.round(cash - a.p.wealth)}`);
  a.act(`drop:${add.id}`); say(!a.l().of(add.id) && !a.l().could().some((q) => q.who === add.id), 'and comes off it, and can\'t be asked again the same day');
  { const had = a.l().xs.map((q) => q.who).join(), n = a.p.wealth; houseAct(a.c, a.v.id, 'leave'); a.w.day += 40; houseAct(a.c, a.v.id, 'take'); say(a.l().xs.map((q) => q.who).join() === had && a.p.wealth <= n, 'letting the place go and taking it back changes nobody'); }
  for (const y of a.l().xs) for (const n of [0, 1, 2]) a.act(`ask:${y.who}:${n}`);

  // three ways to run it for three years, on the same city
  const way = (name: string, each: (s: ReturnType<typeof set>) => void) => { const s = set(2); let sum = 0, n = 0, ok = 0, all = 0; s.run(1095, () => { s.hold(); each(s); if (s.w.day % 30 < 15) { sum += s.l().factor; n++; for (const x of s.l().xs) { all++; if (!x.late) ok++; } } }); s.hold(); const xs = s.l().xs, avg = (k: 'like' | 'fear') => Math.round(xs.reduce((t, x) => t + x[k], 0) / Math.max(1, xs.length)); const r = { name, pays: ok / Math.max(1, all), factor: sum / n, left: xs.length, like: avg('like'), fear: avg('fear'), talks: xs.filter((x) => x.talks !== undefined).length }; console.log(`      ${name}: x${r.factor.toFixed(2)}, ${Math.round(r.pays * 100)}% paid up, ${r.left} left, like ${r.like}, fear ${r.fear}, ${r.talks} talking | ${(s.v.names?.log ?? []).map((q) => q.t).slice(-3).join(' | ')}`); read('its log', s.v.names?.log); read('its page', inHandView(s.w, s.v.id)?.names); return r; };
  const fill = (s: ReturnType<typeof set>) => { while (s.l().xs.length < s.l().plain) { const y = s.l().could()[0]; if (!y) break; s.p.wealth += 500; if (!/\./.test(s.act(`add:${y.who}`)) || !s.l().of(y.who)) break; } };
  const alone = way('left alone', () => {}), soft = way('kind', (s) => { fill(s); for (const y of s.l().xs) { y.ask = 0; if (!s.l().bar(y)) s.act(`call:${y.who}`); } });
  const good = way('looked after', (s) => { fill(s); for (const y of s.l().xs) { y.ask = 1; if (!s.l().bar(y)) s.act(`${y.late > 1 && y.like > 40 ? 'lean' : 'call'}:${y.who}`); } });
  const hard = way('squeezed', (s) => { fill(s); for (const y of s.l().xs) { y.ask = 2; if (!s.l().bar(y)) s.act(`lean:${y.who}`); } });
  const mind = way('minded', (s) => { s.v.book!.auto ??= 'earn'; }); say(mind.left >= 3 && mind.factor > 0.8, 'a minder keeps it going');
  say(good.pays > alone.pays && good.pays > hard.pays, 'the ones who are looked after pay more often than the rest'); say(soft.like > hard.like, 'and they know the difference'); say(hard.factor < 1.5 && soft.factor > 0.7, 'no way of doing it is a mint or a ruin');
  if (racket === 'protection') {
    const s = set(2), l = s.l(), y = l.xs.find((q) => q.spot !== undefined); if (y) { s.w.people[y.who].died = s.w.day; ensureIndex(s.w); s.run(45, s.hold); say(!l.of(y.who), 'when a shopkeeper dies the envelope goes with the shop', s.v.names?.log?.map((q) => q.t).join(' | ')); }
  }
  say(!/null|NaN/.test(JSON.stringify(a.v.names)), 'the save is plain');
}
if (report(slips)) failures++;
console.log(failures ? `\n${failures} failures` : '\nall good');
process.exit(failures ? 1 : 0);
