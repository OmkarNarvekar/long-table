// The player is one person. A new game is started the way the title page starts it: with a given name and a family
// name typed in, a path, a people and a year. On every start, nobody else alive may carry the player's full name, and
// on every start but the soldier's son of 1920 the house the city was built with must not be named for the player.
// Usage: npx tsx src/headless/names.ts [seed=4242]
import { SimHost } from '../sim/host';
import { age, isAlive } from '../sim/world';
import { BOOKMARKS, heritagesFor, PATHS } from '../sim/paths';
import { wire } from '../sim/wire';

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
process.exit(failures ? 1 : 0);
