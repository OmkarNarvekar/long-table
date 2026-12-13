// A debt is called in by the man it is owed to. When he is dead it passes to his house, and the letter says so. It never says
// a living man is dead: a captain's wife does not come and collect for a captain who is sitting at his desk.
// Part A builds the letter by hand for a living captain and for a dead one. Part B lets eight years run with the player in debt to
// every official and boss in town, and looks at every letter the sim really sends.
// Usage: npx tsx src/headless/debts.ts [seed=4242]
import { newWorld } from '../sim/gen';
import { ctxOf, isAlive, P } from '../sim/world';
import { advanceDay } from '../sim/tick';
import { raise } from '../sim/events';
import { grantFavour } from '../sim/favours';
import { die } from '../sim/life';
import { members } from '../sim/outfits';
import { nm } from '../sim/text';
import { wire } from '../sim/wire';
import type { Favour, Person, World } from '../sim/types';

const seed = Number(process.argv[2] ?? 4242);
wire();
let failures = 0;
const say = (ok: boolean, what: string, detail = '') => {
  console.log(`${ok ? '  ok  ' : '  FAIL'} ${what}${detail ? ` (${detail})` : ''}`);
  if (!ok) failures++;
};

function fresh(): World {
  const w = newWorld({ seed });
  const c = ctxOf(w);
  w.player.auto = true;
  for (let i = 0; i < 45; i++) advanceDay(c);
  w.player.auto = false;
  w.pending = [];
  return w;
}

// ---------------------------------------------------------------- A. the letter
console.log('A. the letter');
{
  const w = fresh();
  const c = ctxOf(w);
  const pl = w.people[w.player.charId];
  const seat = (w.seats ?? []).find((s) => s.kind === 'captain' && isAlive(P(w, s.holder)) && isAlive(P(w, P(w, s.holder)!.spouse)) && P(w, s.holder)!.houseId !== pl.houseId);
  if (!seat) { say(false, 'a captain with a living wife to test with'); } else {
    const cap = P(w, seat.holder)!, wife = P(w, cap.spouse)!;
    const f = grantFavour(c, cap, pl, 'large', 'kept your brother out of the lockup');
    raise(c, 'favour_called', { favour: f.id, creditor: wife.id }, true);
    const alive = w.pending[w.pending.length - 1];
    say(!!alive && !/\bis dead\b/.test(alive.text), 'his wife comes while he lives: the letter does not say he is dead', `${nm(cap)} is alive; "${alive?.text.split('\n')[0].replace(/^[A-Za-z]+ \d{4}\. /, '')}"`);
    say(!!alive && alive.text.includes(cap.first) && alive.text.includes(wife.first), 'it names both of them');
    w.pending = [];
    die(c, cap, 'illness');
    raise(c, 'favour_called', { favour: f.id, creditor: wife.id }, true);
    const dead = w.pending[w.pending.length - 1];
    say(!!dead && /\bis dead\b/.test(dead.text), 'his widow comes after the funeral: the letter says he is dead', `"${dead?.text.split('\n')[0].replace(/^[A-Za-z]+ \d{4}\. /, '')}"`);
  }
}

// ---------------------------------------------------------------- B. who really comes
console.log('B. eight years of letters');
{
  const w = fresh();
  const c = ctxOf(w);
  const pl = w.people[w.player.charId];
  const creditors = new Map<number, Person>();
  for (const s of w.seats ?? []) { const h = P(w, s.holder); if (h && isAlive(h) && h.houseId !== pl.houseId) creditors.set(h.id, h); }
  for (const o of Object.values(w.outfits)) {
    if (o.dissolved || o.id === pl.outfitId) continue;
    for (const m of members(w, o)) if (['boss', 'underboss', 'capo', 'consigliere'].includes(m.rank as string) && m.houseId !== pl.houseId) creditors.set(m.id, m);
  }
  const owed: Favour[] = [];
  for (const g of creditors.values()) owed.push(grantFavour(c, g, pl, 'large', 'kept your brother out of the lockup'));
  // a third of them are dead before anybody comes: the debt has passed to the house
  let n = 0;
  for (const g of creditors.values()) if (n++ % 3 === 0 && isAlive(g)) die(c, g, 'illness');
  const dead0 = [...creditors.values()].filter((g) => !isAlive(g)).length;
  console.log(`  the player owes ${creditors.size} people (${dead0} of them dead already)`);

  let calls = 0, byHimself = 0, byHouse = 0, wrongCaller = 0, wrongText = 0;
  const examples: string[] = [];
  const end = w.day + 8 * 365;
  while (w.day < end) {
    advanceDay(c);
    for (const d of w.pending) {
      if (d.kind !== 'favour_called') continue;
      calls++;
      const f = w.favours.find((x) => x.id === Number(d.ctx.favour));
      const caller = P(w, Number(d.ctx.creditor));
      const orig = f ? P(w, f.creditor) : undefined;
      if (!f || !caller || !orig) continue;
      if (isAlive(orig)) {
        if (caller.id === orig.id) byHimself++;
        else { wrongCaller++; if (examples.length < 3) examples.push(`${nm(caller)} came for ${nm(orig)}, who is alive`); }
        if (/\bis dead\b/.test(d.text) && isAlive(orig)) wrongText++;
      } else if (caller.houseId === f.creditorHouse) byHouse++;
      else { wrongCaller++; if (examples.length < 3) examples.push(`${nm(caller)} is not of the house of the dead ${nm(orig)}`); }
    }
    w.pending = [];
  }
  console.log(`  ${calls} debts called in: ${byHimself} by the man himself, ${byHouse} by the house of a dead one, ${wrongCaller} by someone with no business`);
  for (const e of examples) console.log('    e.g.', e);
  say(calls >= 8, 'enough debts were called to mean something', `${calls}`);
  say(wrongCaller === 0, 'a living man collects his own debts; only a dead man\'s house collects for him', `${wrongCaller} wrong`);
  say(wrongText === 0, 'no letter says a living man is dead', `${wrongText} did`);
  say(byHouse >= 1, 'the dead do leave debts to their houses', `${byHouse}`);
}

if (failures) { console.log(`\ndebts: ${failures} FAILED`); process.exit(1); }
console.log('\ndebts: all well');
