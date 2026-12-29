// The rackets (sim/data/rackets): is each sheet whole, is everything about a racket on its sheet and nowhere else, and can a new one be
// added without touching the rest of the game? For the last, a racket nobody has heard of is put on the list and the city is played.
// Usage: npx tsx src/headless/rackets.ts [seed=4242]
import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { RacketKind } from '../sim/types';
import { ALL, RACKET_KEYS, RACKETS, VENUE_KINDS } from '../sim/data/rackets';
import { Counter, type Racket } from '../sim/data/rackets/kit';
import { lint, report, type Slips } from './slips';

const seed = Number(process.argv[2] ?? 4242);
let failures = 0;
const slips: Slips = new Map();
const say = (ok: boolean, what: string, detail = '') => { console.log(`${ok ? '  ok  ' : '  FAIL'} ${what}${detail ? ` (${detail})` : ''}`); if (!ok) failures++; };
const read = (where: string, s: string | undefined) => { if (s) lint(slips, where, s); };

console.log('A. every sheet is whole');
{
  const holes: string[] = [], hole = (r: Racket, what: string) => holes.push(`${r.key}: ${what}`);
  for (const r of ALL as readonly Racket[]) {
    if (!r.label || !r.blurb) hole(r, 'no name or no line about it');
    if (r.from > r.to) hole(r, 'its years are the wrong way round');
    if (!r.hosts.length || r.hosts.some((h) => !VENUE_KINDS[h])) hole(r, 'nowhere to run it from');
    if (!(r.income > 0) || !(r.heat > 0)) hole(r, 'no money or no heat');
    if (r.terms.length !== 2 || new Set(r.terms.map((t) => t.key)).size !== 2 || r.terms.some((t) => t.key === 'usual')) hole(r, 'it wants two other ways to be worked');
    if (r.ladder.length !== 3 || r.ladder.some((s) => !Object.keys(s.good).length || !Object.keys(s.bad).length)) hole(r, 'it wants three things to become, each with a good end and a bad one');
    if (r.season && (r.season.up.some((m) => r.season!.down.includes(m)) || [...r.season.up, ...r.season.down].some((m) => m < 0 || m > 11))) hole(r, 'a month that is good and bad, or no month at all');
    for (const s of [r.blurb, r.season?.line, ...r.terms.flatMap((t) => [t.label, t.desc]), ...r.ladder.flatMap((x) => [x.label, x.desc, x.act, x.won, x.lost])]) read(r.key, s);
    for (const next of ['the numbers', undefined]) read(r.key, r.over?.({ place: 'the Anchor', street: 'Water Street', next }));
  }
  say(!holes.length, `${ALL.length} rackets, nothing left out`, holes.slice(0, 6).join('; '));
  say(new Set(RACKET_KEYS).size === ALL.length, 'no two of the same name');
  for (const s of ['counter', 'goods', 'paper'] as const) say(ALL.some((r) => r.sort === s), `${ALL.filter((r) => r.sort === s).length} ${s}`);
}

console.log('B. nobody else keeps a table of them');
{
  const root = join(dirname(fileURLToPath(import.meta.url)), '..', 'sim');
  /** What an era does to each trade is about the era, and is written with it. */
  const MAY = ['data/eras.ts'];
  /** Rules that go by a racket's name. They are to ask what it is like instead, so this number may only go down. */
  const NAMED = 18;
  const keyed = new RegExp(`(?:^|[{,\\s])(${RACKET_KEYS.join('|')}):`, 'g'), tables: string[] = [], rules: string[] = [];
  const files = (readdirSync(root, { recursive: true }) as string[]).map((x) => x.split(sep).join('/'));
  for (const f of files.filter((x) => x.endsWith('.ts') && !x.startsWith('data/rackets/') && !MAY.includes(x))) {
    const code = readFileSync(join(root, f), 'utf8').replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, '');
    if (/Record<RacketKind\b/.test(code)) tables.push(`${f} has a Record<RacketKind, …>`);
    for (const part of code.split(/^(?=(?:export )?(?:const|function|let) )/m)) {
      const n = new Set([...part.matchAll(keyed)].map((m) => m[1])).size;
      if (n > 4) tables.push(`${f}: ${part.slice(0, 50).split('\n')[0]}… names ${n}`);
    }
    code.split('\n').forEach((l) => { if (/racket\)? ?(?:===|!==) ?'/.test(l)) rules.push(`${f}: ${l.trim().slice(0, 60)}`); });
  }
  say(!tables.length, 'no other table of rackets', tables.join('; '));
  say(rules.length <= NAMED, `${rules.length} lines go by a racket's name, and no more than ${NAMED} may`, rules.length > NAMED ? rules.join('; ') : '');
}

console.log('C. a racket nobody has heard of');
{
  const key = 'tickets' as RacketKind;
  const made = new Counter({
    key, label: 'theatre tickets', from: 1920, to: 2019, blurb: 'Two on the aisle, at four times the price.', hosts: ['bar', 'restaurant', 'storefront', 'social_club', 'candy_store', 'bakery'],
    income: 900, heat: 0.8, street: 0, standing: 0.5, season: null, sporting: true,
    terms: [{ key: 'fair', label: 'Real tickets', desc: 'They get in.', take: -0.04, gain: 1 }, { key: 'false', label: 'Printed tickets', desc: 'They nearly get in.', take: 0.12, loss: 1 }],
    steps: [
      ['An usher', 200, 'He has a torch.', 'Fill the boxes', 'presence', '$.5', 'r-1', 'It was full.', 'It was empty.'],
      ['A printer', 400, 'He has a press.', 'Print a row', 'cunning', '$.7', 'h3', 'Row Z did well.', 'There is no row Z.'],
      ['A show', 800, 'It has a horse in it.', 'Put it on', 'nerve', '$1', '$-.5', 'They stood up for the horse.', 'The horse sat down.'],
    ],
  });
  (ALL as unknown as Racket[]).push(made); RACKET_KEYS.push(key); (RACKETS as Record<string, Racket>)[key] = made;
  // everything else is read in only now, so that it finds the new one on the list as it would if somebody had written it there
  const { SimHost } = await import('../sim/host'), { inHandView, houseAct } = await import('../sim/house');
  const { claimVenue } = await import('../sim/street'), { racketsAt } = await import('../sim/ground');
  const host = new SimHost(); host.command({ c: 'new', opts: { seed } as never });
  const run = (days: number) => { const w = host.w!, to = w.day + days; while (w.day < to) { w.pending = []; w.player.room = undefined; w.player.talk = undefined; host.step(30); } };
  const w = host.w!, c = host.c!; w.player.auto = true; run(4 * 365);
  const theirs = w.venues.filter((v) => v.racket === key);
  say(theirs.length > 0, 'outfits take it up by themselves', `${theirs.length} places`);
  say(theirs.some((v) => (v.earned ?? 0) > 0), 'and it pays', `$${Math.round(theirs.reduce((n, v) => n + (v.earned ?? 0), 0))} last month`);
  const pl = w.people[w.player.charId], o = Object.values(w.outfits).find((x) => !x.dissolved && x.kind === 'family')!, v = w.venues.find((x) => made.hosts.includes(x.kind) && !(x.closedUntil && x.closedUntil > w.day))!;
  w.player.auto = false; pl.outfitId = o.id; pl.rank = 'capo'; pl.wealth = 1e6; pl.prisonUntil = undefined; pl.inside = undefined; w.player.ap = 60;
  if (v.owner !== o.id) claimVenue(c, v, o, true);
  v.manager = pl.id; v.racket = key; v.turning = undefined;
  say(racketsAt(w, v, o).includes(key), 'the player can run it');
  read('take', houseAct(c, v.id, 'take')); read('term', houseAct(c, v.id, 'term', 'false'));
  for (const i of [1, 2, 3]) read('fit', houseAct(c, v.id, 'fit', `up_${key}${i}`));
  const h = inHandView(w, v.id);
  say(!!h && h.terms.length === 3 && h.crowd.some((x) => x.label === 'The sporting crowd') && !h.time, 'its page has its ways and its customers');
  say(v.book?.term === 'false' && v.book.fit.filter((k) => k.startsWith(`up_${key}`)).length === 3, 'and all it can become', v.book?.fit.join(', '));
  for (const x of [...(h?.terms ?? []), ...(h?.crowd ?? [])]) { read('page', x.label); read('page', x.hint); }
  for (const x of h?.lines ?? []) { read('page', x.label); read('page', x.tip); }
  for (const x of h?.fits ?? []) { read('page', x.label); read('page', x.desc); }
  const was = w.day; w.player.auto = true; run(365);
  say(w.day >= was + 365, 'and the city goes on');
}

if (report(slips)) failures++;
console.log(failures ? `\n${failures} failures` : '\nall good');
process.exit(failures ? 1 : 0);
