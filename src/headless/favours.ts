// "Do them a favour": not everyone needs help with a landlord, a boss does not, and the same good turn cannot be
// done again and again. Checks who is offered what, that a favour has to be earned a reason for, and the cooldown.
// Usage: npx tsx src/headless/favours.ts [seed=4242]
import { newWorld } from '../sim/gen';
import { age, ctxOf, ensureIndex, isAlive } from '../sim/world';
import { advanceDay } from '../sim/tick';
import { performAction, playerActions } from '../sim/player';
import { wire } from '../sim/wire';
import type { Person, World } from '../sim/types';

const seed = Number(process.argv[2] ?? 4242);
wire();
let failures = 0;
const say = (ok: boolean, what: string, detail = '') => {
  console.log(`${ok ? '  ok  ' : '  FAIL'} ${what}${detail ? ` (${detail})` : ''}`);
  if (!ok) failures++;
};

const w: World = newWorld({ seed });
const c = ctxOf(w);
w.player.auto = true;
for (let i = 0; i < 150; i++) advanceDay(c);
w.player.auto = false;
w.people[w.player.charId].wealth = 20000;
w.player.ap = 6;
const pl = w.people[w.player.charId];

/** The favour options on offer for this person, enabled or not. */
const offered = (t: Person): string[] => {
  const v = playerActions(w, pl, t).find((a) => a.key === 'favour');
  return v?.opts?.map((o) => o.key) ?? [];
};

const strangers = [...ensureIndex(w).full].map((id) => w.people[id])
  .filter((p) => isAlive(p) && p.houseId !== pl.houseId && age(w, p) >= 16 && p.id !== pl.id);
const TOP = new Set(['boss', 'underboss', 'consigliere', 'capo']);
const top = strangers.filter((p) => TOP.has(p.rank));
const rest = strangers.filter((p) => !TOP.has(p.rank));
console.log(`${strangers.length} adults to be asked about: ${top.length} bosses and capos, ${rest.length} others`);

// who is offered what
const seen = new Map<string, number>();
let any = 0, topAny = 0;
const topLandlord: string[] = [];
const topMoney: string[] = [];
for (const t of strangers) {
  const o = offered(t);
  if (o.length) any++;
  for (const k of o) seen.set(k, (seen.get(k) ?? 0) + 1);
  if (TOP.has(t.rank) && o.length) topAny++;
  if (TOP.has(t.rank)) {
    if (o.includes('landlord')) topLandlord.push(`${t.first} ${t.last}`);
    if (o.includes('loan') || o.includes('work') || o.includes('papers')) topMoney.push(`${t.first} ${t.last} (${t.rank})`);
  }
}
const share = any / Math.max(1, strangers.length);
console.log(`  favours offered: ${[...seen.entries()].sort((a, b) => b[1] - a[1]).map(([k, n]) => `${k} ${n}`).join(', ') || 'none'}`);
say(topLandlord.length === 0, 'no boss or capo needs help with a landlord', `${topLandlord.length} do: ${topLandlord.slice(0, 3).join(', ')}`);
say(topMoney.length === 0, 'no boss or capo is lent money, found work, or given papers', `${topMoney.length} are: ${topMoney.slice(0, 3).join(', ')}`);
say(share >= 0.1 && share <= 0.6, 'not everyone needs help: between one in ten and six in ten are offered a favour', `${(share * 100).toFixed(0)}%`);
say(seen.size >= 9, 'there is variety: at least nine different kinds of favour are on offer somewhere', `${seen.size} kinds`);
say(topAny / Math.max(1, top.length) <= 0.5, 'most bosses and capos need nothing from you', `${((topAny / Math.max(1, top.length)) * 100).toFixed(0)}% do`);

// a good turn is not done twice in a row
const target = rest.find((t) => offered(t).length > 0);
if (!target) { say(false, 'someone can be helped at all'); }
else {
  const first = playerActions(w, pl, target).find((a) => a.key === 'favour')!;
  const opt = first.opts!.find((o) => o.enabled)?.key;
  say(!!opt, 'a person with a need can be helped', `${target.first} ${target.last}: ${opt}`);
  w.player.ap = 6;
  const r = performAction(c, 'favour', target.id, opt);
  say(r.ok, 'the favour is done', r.text.slice(0, 70));
  w.player.ap = 6;
  const again = playerActions(w, pl, target).find((a) => a.key === 'favour');
  say(!again || !again.enabled, 'the same man cannot be done a good turn the next day', again ? (again.reason ?? 'still on offer') : 'not listed at all');
  for (let i = 0; i < 60; i++) { w.player.auto = true; advanceDay(c); w.player.auto = false; }
  w.player.ap = 6;
  const later = playerActions(w, pl, target).find((a) => a.key === 'favour');
  say(!later || !later.enabled, 'nor two months on: it would look like charity, or a hook', later ? (later.reason ?? 'still on offer') : 'not listed at all');
}

// a house that already owes three favours is owed, not added to
{
  const t = rest.find((p) => offered(p).length > 0 && p !== target);
  if (t) {
    for (let i = 0; i < 3; i++) w.favours.push({ id: 900000 + i, creditor: pl.id, creditorHouse: pl.houseId, debtor: t.id, debtorHouse: t.houseId, size: 'small', what: 'a favour', day: w.day, status: 'open' } as never);
    const v = playerActions(w, pl, t).find((a) => a.key === 'favour');
    say(!v || !v.enabled, 'a house that owes you three times over is owed, not added to', v ? (v.reason ?? 'still on offer') : 'not listed at all');
  }
}

console.log(failures ? `FAILURES: ${failures}` : 'favours: all well');
process.exit(failures ? 1 : 0);
