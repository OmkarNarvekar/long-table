// Orders from above. A man in the life is asked for things: money for the family, a night behind a chair, an alibi, an envelope
// carried across town, a gift at a christening, a ride with the old man. Most come by way of the capo, some from the old man
// himself. Checks that they come often enough to be part of the life, that they are all different, and that what is asked of a man is read out in his capo's name.
// Usage: npx tsx src/headless/orders.ts [seed=4242] [years=5]
import { newWorld } from '../sim/gen';
import { ctxOf, P } from '../sim/world';
import { advanceDay } from '../sim/tick';
import { director } from '../sim/director';
import { wire } from '../sim/wire';
import type { Decision, World } from '../sim/types';

const seed = Number(process.argv[2] ?? 4242);
const years = Number(process.argv[3] ?? 5);
wire();
let failures = 0;
const say = (ok: boolean, what: string, detail = '') => {
  console.log(`${ok ? '  ok  ' : '  FAIL'} ${what}${detail ? ` (${detail})` : ''}`);
  if (!ok) failures++;
};
const clone = (w: World): World => JSON.parse(JSON.stringify(w, (k, v) => (k === 'idx' ? undefined : v)));

const ORDERS = ['kick_up', 'sit_down', 'alibi', 'nephew', 'envelope_run', 'christening', 'legal_fund', 'drive_the_old_man'];
const kindOf = (d: Decision) => d.kind.replace(/^st_/, '');

const w: World = newWorld({ seed });
const c = ctxOf(w);
w.player.auto = true;
for (let i = 0; i < 45; i++) advanceDay(c);
w.player.auto = false;
w.pending = [];
const pl = w.people[w.player.charId];
console.log(`you: ${pl.first} ${pl.last}, ${pl.rank}; capo ${P(w, pl.capo)?.first ?? 'none'}`);

// ---- 1. they are all there. That each reads well and can be answered in every way is for `npm run check:cards 4242 8 st_kick_up` and the rest
say(ORDERS.every((k) => director.scene(`st_${k}`)), 'all eight scenes are written', ORDERS.filter((k) => !director.scene(`st_${k}`)).join(', ') || 'all there');

// ---- 2. the capo asks: a man in the life gets orders often enough to feel them, and not so often it is all he does
{
  const x = clone(w); const cx = ctxOf(x);
  const seen: Record<string, number> = {};
  const lines: string[] = [];
  let namedCapo = 0, total = 0;
  const end = x.day + years * 365;
  while (x.day < end) {
    advanceDay(cx);
    for (const d of x.pending) {
      const k = kindOf(d);
      if (!ORDERS.includes(k)) continue;
      total++;
      seen[k] = (seen[k] ?? 0) + 1;
      const up = P(x, Number(d.ctx.capo));
      if (up && d.text.includes(up.first)) namedCapo++;
      if (lines.length < 3) lines.push(`${k}: ${d.text.slice(0, 110).replace(/\n/g, ' ')}`);
    }
    x.pending = [];
  }
  const perYear = total / years;
  console.log(`  ${total} orders in ${years} years: ${Object.entries(seen).map(([k, n]) => `${k} ${n}`).join(', ')}`);
  for (const l of lines) console.log('   e.g.', l);
  say(perYear >= 3 && perYear <= 9, 'somewhere between three and nine orders a year, for a man at the bottom', `${perYear.toFixed(1)} a year`);
  say(Object.keys(seen).length >= 5, 'and they are not all the same one', `${Object.keys(seen).length} kinds`);
  say(total > 0 && namedCapo === total, 'each is read out in the name of the man who asks', `${namedCapo} of ${total}`);
}

if (failures) { console.log(`\norders: ${failures} FAILED`); process.exit(1); }
console.log('\norders: all well');
