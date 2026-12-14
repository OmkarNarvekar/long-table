// The player is one person. A new game is started the way the title page starts it: with a given name and a family
// name typed in, a path, a people and a year. On every start, nobody else alive may carry the player's full name, and
// on every start but the soldier's son of 1920 the house the city was built with must not be named for the player.
// Nobody is called by their own surname for a first name either ("Leka Leka"): checked on every person a start makes,
// and on four thousand people made for every people and sex.
// Usage: npx tsx src/headless/names.ts [seed=4242]
import { SimHost } from '../sim/host';
import { age, isAlive } from '../sim/world';
import { BOOKMARKS, heritagesFor, PATHS } from '../sim/paths';
import { wire } from '../sim/wire';
import { ctxOf, ensureIndex } from '../sim/world';
import { makePerson } from '../sim/gen';
import { FIRST, LAST } from '../sim/data/names';
import type { Heritage } from '../sim/types';

const seed = Number(process.argv[2] ?? 4242);
wire();
let failures = 0;
let runs = 0;

function start(path: string, heritage: string, year: number): string[] {
  const host = new SimHost();
  host.command({ c: 'new', opts: { seed, houseName: 'Crane', firstName: 'Vincent', path, heritage, startYear: year } as never });
  if (year > 1920) { let guard = 0; for (let r = host.history(); r && !r.done && guard++ < 200; r = host.history()); }
  const w = host.w!;
  const pl = w.people[w.player.charId];
  const bad: string[] = [];
  if (!pl) return ['no player'];
  if (pl.first !== 'Vincent' || pl.last !== 'Crane') bad.push(`the player is ${pl.first} ${pl.last}, not the name typed`);
  const twins = Object.values(w.people).filter((p) => p.id !== pl.id && isAlive(p) && p.first === pl.first && p.last === pl.last);
  for (const t of twins) bad.push(`${t.first} ${t.last}, ${age(w, t)}, of house ${t.houseId} is also alive`);
  const kin = Object.values(w.houses).filter((h) => h.name === pl.last && h.id !== pl.houseId && !h.civilian);
  for (const h of kin) bad.push(`another family in the life is called ${h.name} (house ${h.id})`);
  const doubled = Object.values(w.people).filter((p) => p.first === p.last);
  for (const t of doubled.slice(0, 3)) bad.push(`${t.first} ${t.last} is called by the surname for a first name`);
  return bad;
}

const picks: [string, string, number][] = [];
for (const pd of PATHS) picks.push([pd.key, heritagesFor(1920).includes('italian') ? 'italian' : heritagesFor(1920)[0], 1920]);
picks.push(['soldier', 'italian', BOOKMARKS[1].year], ['street', 'italian', BOOKMARKS[1].year], ['street', 'italian', BOOKMARKS[2].year]);
for (const [path, heritage, year] of picks) {
  runs++;
  const bad = start(path, heritage, year);
  console.log(`  ${bad.length ? 'FAIL' : 'ok  '} ${path.padEnd(13)} ${heritage.padEnd(8)} ${year}${bad.length ? ` · ${bad.join('; ')}` : ''}`);
  if (bad.length) failures++;
}
console.log(`\n${failures ? `${failures} of ${runs} starts have a twin` : `every start has one of the player (${runs} starts)`}`);

// B. People made one after another, for every people and both sexes: nobody is named for their own surname.
{
  const host = new SimHost();
  host.command({ c: 'new', opts: { seed, houseName: 'Crane', firstName: 'Vincent', path: 'soldier', heritage: 'italian', startYear: 1920 } as never });
  const w = host.w!;
  const c = ctxOf(w);
  const idx = ensureIndex(w);
  const house = Object.values(w.houses)[0];
  let made = 0, doubled = 0;
  const seen: string[] = [];
  for (const h of Object.keys(FIRST) as Heritage[]) for (const sex of ['m', 'f'] as const) {
    for (let i = 0; i < 4000; i++) {
      // half of them take a surname off the people's own list, as a stranger does; half take a house's name, as a son does
      const last = i % 2 ? c.rng.pick(LAST[h]) : undefined;
      const p = makePerson(c, { sex, age: 30, heritage: h, houseId: house.id, hood: 0, tier: 'light', last });
      made++;
      if (p.first === p.last) { doubled++; if (seen.length < 3 && !seen.includes(`${p.first} ${p.last}`)) seen.push(`${p.first} ${p.last}`); }
      // take the stranger out again: a first name is picked against everyone alive in the house, so a growing crowd would slow every draw
      delete w.people[p.id]; idx.alive.delete(p.id);
    }
  }
  const bad = doubled > 0;
  console.log(`  ${bad ? 'FAIL' : 'ok  '} ${made} people made: ${doubled} are called by their surname for a first name${seen.length ? ` (${seen.join(', ')})` : ''}`);
  if (bad) failures++;
}
console.log(`\n${failures ? `${failures} problem(s)` : 'every name is its own'}`);
process.exit(failures ? 1 : 0);
