// The Law: ways to keep your head down that you can pay for and leave running. Each one has a monthly price, gets dearer as
// you get grander, and does something you can measure: heat fades faster, less of it sticks, a friend on the beat covers your
// street, a lawyer is already on the books when they come for you. When you cannot pay, they lapse, and say so.
// Usage: npx tsx src/headless/precautions.ts [seed=4242]
import { newWorld } from '../sim/gen';
import { ctxOf } from '../sim/world';
import { advanceDay } from '../sim/tick';
import { addHeat, lawMonthly } from '../sim/law';
import { raise } from '../sim/events';
import { lawView } from '../sim/view3';
import * as pre from '../sim/precautions';
import { wire } from '../sim/wire';
import type { World } from '../sim/types';

const seed = Number(process.argv[2] ?? 4242);
wire();
let failures = 0;
const say = (ok: boolean, what: string, detail = '') => {
  console.log(`${ok ? '  ok  ' : '  FAIL'} ${what}${detail ? ` (${detail})` : ''}`);
  if (!ok) failures++;
};
const clone = (w: World): World => JSON.parse(JSON.stringify(w, (k, v) => (k === 'idx' ? undefined : v)));

const w0: World = newWorld({ seed });
const c0 = ctxOf(w0);
w0.player.auto = true;
for (let i = 0; i < 45; i++) advanceDay(c0);
w0.player.auto = false;
w0.pending = [];
w0.people[w0.player.charId].wealth = 3000;
w0.people[w0.player.charId].rank = 'soldier';

type PV = { key: string; label: string; blurb: string; effect: string; price: number; on: boolean; enabled: boolean; reason?: string };
const listing = (w: World): PV[] => ((lawView(w) as { precautions?: PV[] }).precautions) ?? [];

// ---- 1. the panel lists them, with prices that grow with station
{
  const w = clone(w0);
  const list = listing(w);
  say(list.length >= 5, 'the Law lists at least five precautions', `${list.length}: ${list.map((x) => x.key).join(', ')}`);
  say(list.length > 0 && list.every((x) => x.price > 0 && !!x.effect && !!x.blurb), 'each has a price and says plainly what it does');
  const p0 = Object.fromEntries(list.map((x) => [x.key, x.price]));
  w.people[w.player.charId].standing = 70;
  const p1 = Object.fromEntries(listing(w).map((x) => [x.key, x.price]));
  say(list.length > 0 && list.every((x) => p1[x.key] > p0[x.key]), 'the grander you are the more they ask', `${list[0]?.key}: $${p0[list[0]?.key]} then $${p1[list[0]?.key]}`);
}

// ---- 2. taking one on and letting it go; what you cannot have
{
  const w = clone(w0); const c = ctxOf(w);
  const pl = w.people[w.player.charId];
  pl.rank = 'associate';
  const acc = listing(w).find((x) => x.key === 'accountant');
  say(!!acc && !acc.enabled && !!acc.reason, 'an associate cannot keep an accountant', acc?.reason ?? 'not listed');
  pl.rank = 'soldier';
  const r = pre.setPrecaution(c, 'quiet', true);
  say(listing(w).find((x) => x.key === 'quiet')?.on === true, 'a precaution can be taken on', r);
  say(/already/i.test(pre.setPrecaution(c, 'quiet', true)), 'but not twice');
  pre.setPrecaution(c, 'quiet', false);
  say(listing(w).find((x) => x.key === 'quiet')?.on === false, 'and let go');
  pl.wealth = 5;
  say(/afford|have it/i.test(pre.setPrecaution(c, 'lawyer', true)) && !listing(w).find((x) => x.key === 'lawyer')?.on, 'one you cannot pay the first month of is refused');
}

// ---- 3. it costs what it says, every month, and lapses when you cannot pay
{
  const w = clone(w0); const c = ctxOf(w);
  const pl = w.people[w.player.charId];
  pre.setPrecaution(c, 'lawyer', true); pre.setPrecaution(c, 'beat', true);
  const bill = listing(w).filter((x) => x.on).reduce((n, x) => n + x.price, 0);
  const before = pl.wealth;
  pre.precautionsMonthly(c);
  say(bill > 0 && before - pl.wealth === bill, 'the month\'s bill is paid, no more and no less', `$${before - pl.wealth} of $${bill}`);
  say((w.ledger ?? []).some((l) => /retainer|precaution/i.test(l.line) && l.amount < 0), 'and it shows in the ledger');
  const onBefore = listing(w).filter((x) => x.on).length;
  pl.wealth = 10;
  pre.precautionsMonthly(c);
  const left = listing(w).filter((x) => x.on).length;
  say(onBefore === 2 && left < 2, 'when the money runs out they let you go', `${onBefore} on, then ${left}`);
  say(w.chronicle.some((e) => /could not pay|let you go|found another/i.test(e.text)), 'and the paper trail says so');
}

// ---- 4. heat fades faster, and less of it sticks
{
  const run = (keys: string[]) => {
    const w = clone(w0); const c = ctxOf(w);
    const pl = w.people[w.player.charId];
    pl.wealth = 100000; pl.rank = 'soldier';
    for (const k of keys) pre.setPrecaution(c, k, true);
    pl.heat = 60;
    for (let m = 0; m < 12; m++) { pl.wealth = 100000; lawMonthly(c); pre.precautionsMonthly(c); }
    const left = pl.heat ?? 0;
    const w2 = clone(w0); const c2 = ctxOf(w2); const p2 = w2.people[w2.player.charId];
    p2.wealth = 100000; p2.rank = 'soldier';
    for (const k of keys) pre.setPrecaution(c2, k, true);
    p2.heat = 0; addHeat(p2, 20);
    return { left, stuck: p2.heat ?? 0 };
  };
  const bare = run([]), kept = run(['quiet', 'lawyer', 'accountant', 'guns']);
  say(kept.left <= bare.left * 0.7, 'a year of precautions and heat is a good third lower', `${kept.left.toFixed(1)} against ${bare.left.toFixed(1)}`);
  say(kept.stuck <= bare.stuck * 0.8, 'and of twenty points of new heat, a fifth fewer stick', `${kept.stuck.toFixed(1)} of ${bare.stuck.toFixed(1)}`);
  say(bare.stuck === 20, 'with none, all of it sticks');
}

// ---- 5. a friend on the beat covers your own street, and nobody else's
{
  const w = clone(w0); const c = ctxOf(w);
  const pl = w.people[w.player.charId];
  const other = Object.keys(w.hoods).map(Number).find((h) => h !== pl.hood)!;
  const none = pre.beatCover(w, pl.hood);
  pre.setPrecaution(c, 'beat', true);
  say(none === 0 && pre.beatCover(w, pl.hood) >= 0.25, 'the friend on the beat covers your own district', `${none} then ${pre.beatCover(w, pl.hood)}`);
  say(pre.beatCover(w, other) === 0, 'and not the next one over');
}

// ---- 6. a lawyer on retainer is already on the books when they come for you
{
  const ask = (w: World) => {
    const c = ctxOf(w);
    w.pending = [];
    raise(c, 'trial_lawyer', { inv: 0 }, true);
    return w.pending[w.pending.length - 1]?.options.find((o) => o.key === 'local');
  };
  const w = clone(w0); const c = ctxOf(w);
  const bare = ask(w);
  pre.setPrecaution(c, 'lawyer', true);
  const kept = ask(w);
  say(!!bare && /\$800/.test(bare.hint ?? ''), 'without one, the neighbourhood lawyer is $800', bare?.hint ?? 'no option');
  say(!!kept && /retainer/i.test(kept.hint ?? '') && !/\$800/.test(kept.hint ?? ''), 'with one, he is the man you already pay', kept?.hint ?? 'no option');
}

if (failures) { console.log(`\nprecautions: ${failures} FAILED`); process.exit(1); }
console.log('\nprecautions: all well');
