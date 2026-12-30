// Money between people: lending it, borrowing it, and looking after somebody else's.   npx tsx src/headless/v2owed.ts [seed=4242] [years=60]
import { owed, asks, brings, now, owedView } from '../sim/v2/owed/owed';
import { owedNow } from '../sim/v2/owed/kit';
import { owedLevers } from '../sim/v2/owed/levers';
import { KINDNESSES } from '../sim/v2/owed/data/kinds';
import { me, offer, P, raise, zOf } from '../sim/v2/kit';
import { die } from '../sim/life';
import { rig } from './rig';
const [seed, years] = [4242, 60].map((d, i) => Number(process.argv[2 + i] ?? d));
for (const path of ['godson'] as const) {
  const r = rig(1929, seed, path, 'v2_d_'), { w, c, rng, act, answer } = r; let lent = 0, back = 0, none = 0;
  for (let y = 0; y < years; y++) {
    r.fresh(y % 5 === 4 ? 20 : 5000); const o = owedNow(w); if (!now(c, asks(c))) none++; answer((k, keys) => (k === 'v2_d_ask' && keys.includes('look') ? 'look' : r.least(k, keys))); if (y % 2 === 0) { if (!now(c, brings(c))) none++; answer(); }
    if (y % 3 === 0) { const b = offer(zOf(c), 'od.borrow', 0); if (b.subs?.length) act('od.borrow', 0, r.least('od.borrow', b.subs.map((s) => s.key))); }
    r.words('page', owedView(zOf(c))); for (const l of o.lent) if (!P(w, l.id)) r.no('nobody owes it');
    for (let m = 0; m < 8; m++) { w.day += 31; const was = o.lent.reduce((a, l) => a + l.left, 0); owed.month!(c, m); lent += was; back += o.lent.reduce((a, l) => a + l.left, 0); answer(); if (y % 5 === 4) r.fresh(5); }
    r.words('page', owedView(zOf(c))); r.fresh(5000);
    const l = o.lent[0], k = ['od.work', 'od.wait', 'od.press', 'od.forget', 'od.sell'][(y * 3) % 5]; if (l) { l.late ||= 1; act(k, l.id, k === 'od.work' ? 'yes' : ''); }
    const t = o.tins[0]; if (t) { if (y % 3 === 0) act('od.dip', t.id, '0.5'); if (y % 6 === 0) act('od.mend', t.id); if (y % 4 === 1) { const p = P(w, t.id); if (p && p.died === undefined) { die(c, p, 'his heart'); raise(c, 'v2_d_theirs', { dead: t.id }, true); answer(); } } else if (y % 4 === 3) { raise(c, 'v2_d_back', { who: t.id }, true); answer(); } }
    if (o.owes[0] && y % 6 === 2) { o.owes[0].was = me(w).mother ?? 1; raise(c, 'v2_d_sold', { who: o.owes[0].id }, true); answer(); }
    if (o.owes[0] && y % 7 === 6) act('od.clear', o.owes[0].id); if (y < 4) for (const [n, x] of Object.entries(owedLevers.cheats)) if (x.can?.(zOf(c)) === undefined) { r.words(`lever ${n}`, x.run(zOf(c), '')); answer(); }
  }
  // what anybody could do for him, said by somebody who does it
  const some = Object.values(w.people).filter((p) => p.died === undefined).slice(0, 40); for (const k of KINDNESSES) for (let i = 0; i < 2; i++) r.words('kindness', k.does(c, rng.pick(some)));
  console.log(`  ${none} years when nobody came. ${Math.round((1 - back / Math.max(1, lent)) * 100)}% of what's owed comes back in a month`); if (none > years / 2) r.no('hardly anybody comes'); r.done('who owes what');
}
