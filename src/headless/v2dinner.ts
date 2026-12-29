// Dinners, played by hosts of different sorts. Whoever pays attention has to do better than whoever doesn't, there has to be a way through
// every one of them, and the page never says who has the gun.
//   npx tsx src/headless/v2dinner.ts [seed=4242] [dinners=60]
import { installV2 } from '../sim/v2';
import { cityIn } from './aged';
import { isAlive, P } from '../sim/world';
import { me, type Ctx } from '../sim/v2/kit';
import { allOutfits } from '../sim/family';
import { bySense, dinnerOf, sit } from '../sim/v2/dinner/kit';
import * as peace from '../sim/v2/dinner/peace';
import * as mountain from '../sim/v2/dinner/mountain';
import { dinnerView } from '../sim/v2/dinner/view';
import { lint, report, type Slips } from './slips';

installV2();
const [seed, many] = [4242, 60].map((d, i) => Number(process.argv[2 + i] ?? d)), slips: Slips = new Map(); let bad = 0; const no = (t: string) => { bad++; if (bad < 20) console.log(`  NO  ${t}`); };
const h = cityIn(1929, seed, 'godson', 'italian'), w = h.w!, c = (h as unknown as { c: Ctx }).c, rng = c.rng;
const words = (x: unknown): void => { if (typeof x === 'string') { if (x.length > 12) lint(slips, 'dinner', x); } else if (Array.isArray(x)) x.forEach(words); else if (x && typeof x === 'object') Object.values(x).forEach(words); };
const bosses = allOutfits(w).map((o) => P(w, o.boss)).filter((p) => isAlive(p) && p!.id !== me(w).id).map((p) => p!.id);
const HOSTS = { asleep: () => {}, sensible: () => bySense(w, dinnerOf(w)!), careful: () => bySense(w, dinnerOf(w)!) };
for (const [who, seat] of Object.entries(HOSTS)) {
  const ends: Record<string, number> = {};
  for (let i = 0; i < many; i++) {
    const ids = rng.shuffle([...bosses]).slice(0, 7), [gun, target] = peace.grudge(w, ids); peace.openPeace(c, ids, gun, target, who === 'careful'); const d = dinnerOf(w)!;
    if (new Set(d.guests.map((g) => g.habit)).size < 6) no('too many of them are alike');
    seat(); if (who === 'asleep') ids.forEach((id, k) => sit(d, id, k)); words(dinnerView(c)); peace.sitDownToEat(c); if (d.stage !== 'evening') no('it never began');
    const had = new Set<number>(); let least = 9; for (let k = 0; k < 7 && d.stage === 'evening'; k++) { const v = dinnerView(c)!; words(v); if (/"gun"|target/.test(JSON.stringify(v))) no('the page says who has the gun'); for (const s of peace.seen(d)) if (!s.who.includes(gun)) no('a sign that the gun didn\'t show'); const left = ids.filter((id) => d.peace!.cleared[id] === undefined && peace.seen(d).every((s) => s.who.includes(id))); least = left.length; const pick = left.filter((id) => had.has(id)); if (who === 'asleep') peace.course(c, 'wait'); else if (pick.length) peace.course(c, 'spill', pick[0]); else if (left.length === 1) peace.course(c, 'spill', left[0]); else if (d.calm < 40) peace.course(c, 'toast'); else if (left.length < 5) { const one = rng.pick(left); if (!d.peace!.cleared[one]) had.add(one); peace.course(c, 'watch', one); if (d.peace!.cleared[one] !== undefined) had.delete(one); } else peace.course(c, 'wait'); }
    void least; words(dinnerView(c)); peace.leave(c); ends[d.end ?? 'open'] = (ends[d.end ?? 'open'] ?? 0) + 1;
  }
  console.log(`  ${who.padEnd(9)} ${Object.entries(ends).map(([k, v]) => `${k} ${v}`).join(', ')}`);
}
const how: Record<string, number> = {}; let carry = 0, first = 0;
for (let i = 0; i < many; i++) {
  const ids = rng.shuffle([...bosses]).slice(0, 6); mountain.openMountain(c, ids); const d = dinnerOf(w)!, m = d.mountain!;
  // left as they came: how many carry by just asking, and how many could have been carried by somebody who thought about it
  ids.slice(1).forEach((id, k) => sit(d, id, k)); mountain.shutDoor(c); words(dinnerView(c)); if (m.out !== ids[0]) no('nobody was left out');
  for (const x of m.matters) { if (mountain.carried(mountain.round(w, d, x, me(w).id, true))) first++; if (mountain.bestWay(w, d, x)) carry++; }
  mountain.byItself(c); words(dinnerView(c)); how[d.end ?? 'open'] = (how[d.end ?? 'open'] ?? 0) + 1;
}
console.log(`  the mountains: ${Object.entries(how).sort().map(([k, v]) => `${k} agreed ${v}`).join(', ')}. Just asking carries ${Math.round(first / many / 0.03)}%, asking well ${Math.round(carry / many / 0.03)}%`);
bad += Number(report(slips)) || 0; console.log(bad ? 'NOT ALL RIGHT' : 'all right'); process.exit(bad ? 1 : 0);
