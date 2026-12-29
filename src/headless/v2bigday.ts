// Big days, in every trade: each is played by somebody careful, by the shop left to itself, and by somebody who presses anything. Everything
// said is linted. Being careful has to be worth it.
//   npx tsx src/headless/v2bigday.ts [seed=77] [rounds=3]
import { installV2 } from '../sim/v2';
import { SimHost } from '../sim/host';
import { ctxOf } from '../sim/world';
import { SHOPS } from '../sim/data/shops';
import { answer, byThemselves, CHECK, close, dayOn, DOOR, good, hour, jobsOf, moreOf, openDay, place, plan, REST } from '../sim/v2/bigday/day';
import { bigDayView } from '../sim/v2/bigday/view';
import { honestOf } from '../sim/v2/honest/state';
import { open } from '../sim/v2/honest/shop';
import { lint, report, type Slips } from './slips';

installV2();
const [seed, rounds] = [77, 3].map((d, i) => Number(process.argv[2 + i] ?? d)), slips: Slips = new Map(), ends: Record<string, Record<string, number>> = {}, snags: Record<string, number> = {};
const comb = (x: unknown): void => { if (typeof x === 'string') { if (/^[A-Z"$]/.test(x) && x.includes(' ')) lint(slips, 'big day', x); } else if (Array.isArray(x)) x.forEach(comb); else if (x && typeof x === 'object') Object.values(x).forEach(comb); };
let bad = 0;
for (let r = 0; r < rounds; r++) {
  const h = new SimHost(); h.command({ c: 'new', opts: { seed: seed + r, path: 'shop' } } as never); const w = h.w!, c = ctxOf(w); w.pending = [];
  for (const [n, key] of Object.keys(SHOPS).entries()) for (const who of ['careful', 'themselves', 'anything'] as const) {
    w.day = Math.round(((SHOPS[key].from ?? 1920) + 1 - 1900) * 365.25); const s = open(c, key, w.player.charId ? w.people[w.player.charId].hood : 0);
    for (const x of s.hands) x.craft = 50; if (n % 2) s.stock = { left: 3, at: 1 };
    if (!openDay(c, s, SHOPS[key].day.orders[(r + n) % SHOPS[key].day.orders.length], s.regulars[0]?.id ?? s.hands[0].id)) { bad++; console.log(`  NO  ${key} couldn't open a day`); continue; }
    comb(SHOPS[key].day);
    if (who === 'themselves') byThemselves(c);
    for (let i = 0; i < 40 && dayOn(w) && !dayOn(w)!.end; i++) {
      const d = dayOn(w)!, v = bigDayView(c)!, jobs = jobsOf(w, d); comb([v.what, v.line, v.snag, v.moodWord]);
      if (v.snag) { snags[d.snag!.k] = (snags[d.snag!.k] ?? 0) + 1; const l = v.snag.opts.filter((o) => !o.block); comb(answer(c, (c.rng.pick(l)).key)); continue; }
      if (v.more) { const behind = d.done.reduce((a, q, k) => a + q / d.need[k], 0) / 4; comb(moreOf(c, who === 'anything' ? c.rng.chance(0.5) : behind > 0.75)); continue; }
      const up = d.team.filter((m) => (m.away ?? 0) <= d.hour);
      if (who === 'anything') for (const m of up) place(c, m.id, c.rng.pick([...jobs.map((j) => j.key), DOOR, CHECK, REST]));
      else {
        // he leaves people where the rhythm is, rests the tired, minds the door when it needs it, and hurries when there's no other way
        plan(w, d, true); const left = d.hours - d.hour, at = d.done.reduce((a, q, k) => a + q / d.need[k], 0) / 4; d.hurry = left <= 2 && at < 1 - left * 0.18;
        if (d.flaws > 2 && at > d.hour / d.hours) { const m = [...up].sort((a, b) => good(w, d, b.id, 'acumen') - good(w, d, a.id, 'acumen'))[0]; if (m) place(c, m.id, CHECK); }

      }
      comb(hour(c));
    }
    const d = dayOn(w)!; comb([d.log, d.end?.marks]); (ends[who] ??= {})[d.end?.k ?? 'none'] = (ends[who][d.end?.k ?? 'none'] ?? 0) + 1; if (!d.end) { bad++; console.log(`  NO  ${key} never ended`); }
    close(c); honestOf(w)!.shops = honestOf(w)!.shops.filter((x) => x !== s);
  }
}
const done = (k: string) => { const e = ends[k], all = Object.values(e).reduce((a, b) => a + b, 0); return ((e.perfect ?? 0) + (e.good ?? 0) + (e.rough ?? 0)) / all; };
for (const k of Object.keys(ends)) console.log(`${k}: ${Math.round(done(k) * 100)}% got it all out of the door`, JSON.stringify(ends[k]));
console.log('what went wrong:', JSON.stringify(snags));
if (done('careful') < 0.5 || done('careful') - done('anything') < 0.25) { bad++; console.log('  NO  being careful isn\'t worth it'); }
process.exit(report(slips) || bad ? 1 : 0);
