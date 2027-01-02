// The city as a hub: click a neighbourhood and see who matters there. The law and whose pocket it is in, every outfit with a
// stake and the men based on the spot (as much of them as the player could know), the people who mean him harm, the shops and
// the families that keep them, and the families of note in three groups. Written before the views it tests.
// Usage: npx tsx src/headless/city.ts [seed=4242]
import { newWorld } from '../sim/gen';
import { age, ctxOf, isAlive, P } from '../sim/world';
import { advanceDay } from '../sim/tick';
import { members } from '../sim/outfits';
import { wire } from '../sim/wire';
import { hoodView } from '../sim/hoodview';
import { ensureProprietors } from '../sim/proprietors';
import { cityView, intelOn } from '../sim/view';
import { patternOf, HUES } from '../sim/view2';
import { reach } from '../sim/orgview';
import { holderOf, seatOpen } from '../sim/seats';
import { grudgeLevel, remember } from '../sim/world';
import type { Person, World } from '../sim/types';

const seed = Number(process.argv[2] ?? 4242);
wire();
let failures = 0;
const say = (ok: boolean, what: string, detail = '') => {
  console.log(`${ok ? '  ok  ' : '  FAIL'} ${what}${detail ? ` (${detail})` : ''}`);
  if (!ok) failures++;
};
const BAD = /undefined|NaN|\[object|—|\s{2,}|\bnull\b/;

const w: World = newWorld({ seed });
const c = ctxOf(w);
w.player.auto = true;
for (let i = 0; i < 200; i++) advanceDay(c);
w.player.auto = false;
const pl = w.people[w.player.charId];
const mine = w.outfits[pl.outfitId!];

// ---------------------------------------------------------------- colours

const pat = patternOf(w);
const live = Object.values(w.outfits).filter((o) => !o.dissolved);
const hues = live.map((o) => pat.get(o.id)!);
say(pat.get(mine.id) === 0, 'your own outfit is always drawn in oxblood');
say(new Set(hues).size === hues.length, 'every living outfit has a colour of its own', `${live.length} outfits, ${new Set(hues).size} colours`);
say(hues.every((h) => h >= 0 && h <= HUES), `and all of them are among the ${HUES + 1} on the palette`);
const before = new Map(live.map((o) => [o.id, pat.get(o.id)]));
const gone = live.find((o) => o.id !== mine.id)!;
gone.dissolved = w.day;
const after = patternOf(w);
say(live.filter((o) => o.id !== gone.id).every((o) => after.get(o.id) === before.get(o.id)), 'a colour stays with its outfit when another is broken up');
gone.dissolved = undefined;
say(patternOf(w).get(gone.id) === before.get(gone.id), 'and comes back to it if it is not');

// ---------------------------------------------------------------- the shops and their families

ensureProprietors(w);
const SHOPS = new Set(['bakery', 'candy_store', 'bar', 'restaurant', 'storefront', 'garage', 'laundromat']);
const shops = w.venues.filter((v) => SHOPS.has(v.kind));
const run = shops.filter((v) => v.proprietor !== undefined);
console.log(`${run.length} of ${shops.length} shops have a family behind the counter`);
say(run.length >= shops.length * 0.6, 'most of the shops have a real person who keeps them', `${run.length} of ${shops.length}`);
say(run.every((v) => { const p = P(w, v.proprietor); return !!p && isAlive(p); }), 'and every one of them is alive');
say(run.every((v) => P(w, v.proprietor)!.hood === v.hood), 'who lives in the same neighbourhood');
say(run.every((v) => w.houses[P(w, v.proprietor)!.houseId]?.civilian && P(w, v.proprietor)!.outfitId === null), 'and is not in the life');
say(new Set(run.map((v) => v.proprietor)).size === run.length, 'nobody keeps two shops');
say(run.every((v) => ['baker', 'shopkeeper'].includes(P(w, v.proprietor)!.role)), 'and shopkeeping is their trade');
say(w.venues.filter((v) => !SHOPS.has(v.kind)).every((v) => v.proprietor === undefined), 'clubs, piers and yards have no shopkeeper');
// "Doyle's bakery" is the Doyles'. A shop that passes to another family keeps the name it has (a keeper who marries and moves away
// leaves the bakery to a neighbour and takes only her new name with her), so the rule is looked at on a fresh city, where every shop
// has just been given its first keeper.
const fresh: World = newWorld({ seed });
ensureProprietors(fresh);
const named = fresh.venues.filter((v) => v.proprietor !== undefined && /'s (bakery|candy store)$/.test(v.name));
say(named.length > 0 && named.every((v) => v.name.startsWith(`${P(fresh, v.proprietor)!.last}'s`)), 'the bakery bears the name of the family that bakes', `${named.length} checked`);
const snap = JSON.stringify(w.venues.map((v) => [v.id, v.proprietor, v.name]));
ensureProprietors(w);
say(JSON.stringify(w.venues.map((v) => [v.id, v.proprietor, v.name])) === snap, 'asking again changes nothing');
const keeper = run[0];
const dead = P(w, keeper.proprietor)!;
dead.died = w.day - 1;
ensureProprietors(w);
const heir = P(w, keeper.proprietor);
say(!!heir && isAlive(heir) && heir.id !== dead.id, 'when the shopkeeper dies someone else keeps the shop', heir ? `${heir.first} ${heir.last}` : 'nobody');
dead.died = undefined;

// ---------------------------------------------------------------- one neighbourhood, in full

const pick = (pred: (h: number) => boolean) => w.hoods.map((h) => h.id).find(pred)!;
const hot = pick((h) => w.venues.some((v) => v.hood === h && v.owner === mine.id) && members(w, mine).some((p) => p.hood === h));
const hub = hoodView(w, hot)!;
say(!!hub && hub.id === hot && hub.name === w.hoods[hot].name, 'a neighbourhood has a hub', hub?.name);
say(hoodView(w, 9999) === undefined, 'one that is not there does not');

// the law
const seats = (w.seats ?? []).filter((s) => s.hoods.includes(hot));
say(hub.law.seats.length === seats.filter((s) => seatOpen(w, s) && !!holderOf(w, s)).length, 'the officials whose seats cover it are listed', `${hub.law.seats.length} of ${seats.length}`);
say(hub.law.seats.every((s) => !!s.title && !BAD.test(s.title + (s.by ?? ''))), 'each with a title that reads cleanly');
const taken = seats.find((s) => seatOpen(w, s) && !!holderOf(w, s));
if (taken) {
  const keep = taken.payroll[mine.id];
  taken.payroll[mine.id] = 150;
  const row = hoodView(w, hot)!.law.seats.find((s) => s.id === taken.id);
  say(row?.take === 'yours', 'an official you pay is marked as yours', row?.take);
  delete taken.payroll[mine.id];
  const other = live.find((o) => o.id !== mine.id)!;
  taken.payroll[other.id] = 200;
  const row2 = hoodView(w, hot)!.law.seats.find((s) => s.id === taken.id);
  say(row2?.take === 'theirs' && !!row2.by, 'one another outfit pays is marked theirs, and says whose', `${row2?.take} ${row2?.by}`);
  taken.payroll = {};
  const row3 = hoodView(w, hot)!.law.seats.find((s) => s.id === taken.id);
  say(row3?.take === 'nobody', 'one nobody pays is marked so');
  if (keep !== undefined) taken.payroll[mine.id] = keep;
}
const beat = Object.values(w.people).filter((p) => isAlive(p) && p.hood === hot && p.role === 'patrolman');
say(hub.law.beat.count === beat.length, 'the patrolmen who walk the beat are counted', `${beat.length}`);
say(hub.law.beat.named.every((r) => beat.some((p) => p.id === r.id)) && hub.law.beat.named.length <= 4, 'and a few are named, all of them patrolmen of this beat');

// the outfits
const here = new Map(live.map((o) => [o.id, members(w, o).filter((p) => p.hood === hot)]));
const row = hub.outfits.find((o) => o.id === mine.id)!;
say(!!row && row.mine && row.based === here.get(mine.id)!.length, 'your own outfit is listed with the men based here counted', `${row?.based}`);
say(hub.outfits.every((o) => o.based === here.get(o.id)!.length), 'every outfit\'s men based here are counted truly');
say(hub.outfits.every((o) => o.leaders.length + o.men.length + o.hidden === o.based), 'and the names and the hidden add up to no more than the count');
say(row.hidden === 0 && row.men.length + row.leaders.length === row.based, 'in your own outfit every man here is named');
// a rival's men, in a neighbourhood that is not yours: his leaders are always named; his rank and file only if you could know them
{
  const farHood = w.hoods.map((h) => h.id).find((h) => h !== pl.hood && h !== hot)!;
  const rivalOutfit = live.find((o) => o.id !== mine.id && members(w, o).filter((p) => !['boss', 'underboss', 'consigliere', 'capo'].includes(p.rank)).length >= 4)!;
  const crowd = members(w, rivalOutfit).filter((p) => !['boss', 'underboss', 'consigliere', 'capo'].includes(p.rank)).slice(0, 4);
  const boss = P(w, rivalOutfit.boss)!;
  const capo = members(w, rivalOutfit).find((p) => p.rank === 'capo');
  for (const p of crowd) { p.hood = farHood; p.standing = 5; }
  boss.hood = farHood;
  if (capo) capo.hood = farHood;
  const total = members(w, rivalOutfit).filter((p) => p.hood === farHood).length;
  const strangers = crowd.filter((p) => intelOn(w, p.id).level < 1 && p.standing < reach(pl.rank));
  const rowF = hoodView(w, farHood)!.outfits.find((o) => o.id === rivalOutfit.id)!;
  say(!!rowF && rowF.based === total, 'a rival\'s men based in a far neighbourhood are counted truly', `${rowF?.based}`);
  say(rowF.leaders.some((r) => r.id === boss.id) && (!capo || rowF.leaders.some((r) => r.id === capo.id)), 'his boss and his capo are named even where you have no eyes', rowF.leaders.map((r) => r.rank).join(', '));
  say(rowF.leaders.every((r) => ['boss', 'underboss', 'consigliere', 'capo'].includes(P(w, r.id)!.rank)), 'and only leaders are in that list');
  say(rowF.men.every((r) => !['boss', 'underboss', 'consigliere', 'capo'].includes(P(w, r.id)!.rank)), 'the rank and file are listed apart from them');
  say(strangers.length > 0 ? rowF.hidden >= strangers.length && strangers.every((p) => !rowF.men.some((r) => r.id === p.id)) : true, 'men with no name and no connection to you are counted, not named', `${strangers.length} strangers, ${rowF.hidden} hidden`);
  say(rowF.leaders.length + rowF.men.length + rowF.hidden === rowF.based, 'the named and the hidden add up to the count');
  w.player.fog = false;
  const open = hoodView(w, farHood)!.outfits.find((o) => o.id === rivalOutfit.id)!;
  say(open.hidden === 0 && open.men.length + open.leaders.length === open.based, 'with the fog off every one of them is named');
  w.player.fog = true;
}
say(hub.outfits.every((o) => o.pattern >= 0 && o.pattern <= HUES), 'each outfit carries its colour');
say(hub.outfits.filter((o) => o.venues > 0).every((o) => w.venues.filter((v) => v.hood === hot && v.owner === o.id).length === o.venues), 'and the places it holds here are counted truly');

// the people who mean you harm
const foe = Object.values(w.people).find((p) => isAlive(p) && p.hood === hot && p.id !== pl.id && p.tier === 'full' && grudgeLevel(w, p.id, pl.id) === 'none')
  ?? Object.values(w.people).find((p) => isAlive(p) && p.id !== pl.id && p.tier === 'full' && p.outfitId !== pl.outfitId)!;
foe.hood = hot;
remember(w, foe.id, pl.id, { kind: 'humiliation', act: 'insulted', w: 40 });
remember(w, foe.id, pl.id, { kind: 'wound', act: 'beat', w: 40 });
const opps = hoodView(w, hot)!.opps;
say(grudgeLevel(w, foe.id, pl.id) !== 'none', 'a man with something against you is made');
say(opps.some((o) => o.ref.id === foe.id), 'and is listed among those based here who mean you harm', `${opps.length}`);
say(opps.every((o) => P(w, o.ref.id)!.hood === hot && grudgeLevel(w, o.ref.id, pl.id) !== 'none'), 'and nobody else is');
say(opps.every((o) => ['nemesis', 'rival', 'grudge'].includes(o.level)), 'each with how bad it is');
const quiet = w.hoods.map((h) => h.id).find((h) => h !== hot && !w.people[foe.id] || h !== hot)!;
say(hoodView(w, quiet)!.opps.every((o) => P(w, o.ref.id)!.hood === quiet), 'another neighbourhood lists only its own');

// the shops of this neighbourhood
const venues = w.venues.filter((v) => v.hood === hot && SHOPS.has(v.kind));
say(hub.shops.length === venues.length, 'every shop here is listed', `${hub.shops.length}`);
say(hub.shops.every((s) => !!s.name && !!s.street && !BAD.test(s.name + s.street + s.kindLabel)), 'each with a name, a street and a trade');
say(hub.shops.filter((s) => s.proprietor).every((s) => P(w, s.proprietor!.id)!.hood === hot), 'the family behind each counter lives here');
say(hub.shops.filter((s) => s.proprietor).every((s) => !!s.family && w.houses[s.family.id]?.name === s.family.name), 'and is a family in the book of houses');
say(hub.shops.filter((s) => s.pays).every((s) => !!live.find((o) => o.name === s.pays)), 'a shop that pays someone says whom');

// ---------------------------------------------------------------- every hood, once

let broken = 0, empty = 0;
for (const h of w.hoods) {
  const v = hoodView(w, h.id);
  if (!v) { broken++; continue; }
  const text = [v.name, v.borough, ...v.law.seats.map((s) => s.title), ...v.shops.map((s) => s.name)].join(' ');
  if (BAD.test(text)) broken++;
  if (!v.outfits.length && !v.shops.length) empty++;
}
say(broken === 0, 'all 42 neighbourhoods have a hub that reads cleanly', `${broken} broken`);
say(empty < 6, 'and almost none is empty', `${empty} empty`);
say(JSON.stringify(hoodView(w, hot)).length < 60000, 'and the hub stays small enough to send', `${JSON.stringify(hoodView(w, hot)).length} bytes`);

// ---------------------------------------------------------------- the families of note

const cv = cityView(w);
const h0 = cv.houses;
say(h0.length > 40, 'there are families of note across the city', `${h0.length}`);
say(h0.every((h) => ['heads', 'tied', 'civilian'].includes(h.group)), 'each in one of three groups');
const bossHouses = new Set(live.map((o) => P(w, o.boss)?.houseId).filter((x): x is number => x !== undefined));
say(h0.filter((h) => bossHouses.has(h.id)).every((h) => h.group === 'heads'), 'the house of an outfit\'s boss is a head of an outfit');
say(h0.filter((h) => h.group === 'heads').every((h) => bossHouses.has(h.id)), 'and only such a house is');
const tied = h0.filter((h) => h.group === 'tied');
say(tied.length > 0 && tied.every((h) => h.outfits.length > 0), 'a family with men in an outfit is tied to it, and says which', `${tied.length}`);
const civ = h0.filter((h) => h.group === 'civilian');
say(civ.length >= 10 && civ.every((h) => h.outfits.length === 0), 'and the rest are civilians, with nobody in an outfit', `${civ.length}`);
say(civ.some((h) => h.shops.length > 0), 'some of them keep shops, and the shops are named', civ.find((h) => h.shops.length)?.shops.join(', '));
say(h0.every((h) => h.hoods.length > 0 && h.hoods.every((x) => x >= 0 && x < w.hoods.length)), 'each says where its people live');
const there = h0.filter((h) => h.hoods.includes(hot));
const truth = h0.filter((h) => Object.values(w.people).some((p) => isAlive(p) && p.houseId === h.id && p.hood === hot));
say(there.length === truth.length && there.every((h) => truth.some((t) => t.id === h.id)), 'asking for one neighbourhood\'s families is exact', `${there.length}`);
say(h0.every((h) => !BAD.test(h.name + h.shops.join('') + h.outfits.join(''))), 'and reads cleanly');
say(new Set(h0.map((h) => h.id)).size === h0.length, 'no family is listed twice');

// ---------------------------------------------------------------- the model of a neighbourhood: who lives where

const own = hoodView(w, pl.hood)!.block;
say(own.homes.filter((x) => x.tone === 'you').length === 1 && own.homes[0].tone === 'you' && own.homes[0].people[0].id === pl.id, 'his own door is on the model of his own neighbourhood, and comes first', own.homes[0]?.at);
const blocks = w.hoods.map((h) => ({ h, b: hoodView(w, h.id)!.block }));
say(blocks.every(({ h, b }) => b.homes.every((x) => x.people.length > 0 && x.people.every((p) => w.people[p.id].hood === h.id))), 'everybody behind a door lives in that neighbourhood');
say(blocks.every(({ b }) => b.homes.every((x) => b.streets.includes(x.street) && x.at.includes(x.street) && x.grade >= 0 && x.grade <= 3)), 'every door is on one of its streets, and is a room, a flat, a house or a big house');
say(blocks.every(({ b }) => new Set(b.homes.map((x) => x.key)).size === b.homes.length && new Set(b.homes.flatMap((x) => x.people.map((p) => p.id))).size === b.homes.flatMap((x) => x.people).length), 'no door and nobody is there twice');
say(blocks.every(({ b }) => b.homes.length <= 44) && blocks.some(({ b }) => b.others > 0), 'the doors he knows nothing about are counted, not shown', `${blocks.reduce((n, { b }) => n + b.homes.length, 0)} shown, ${blocks.reduce((n, { b }) => n + b.others, 0)} counted`);
const strangers = blocks.flatMap(({ b }) => b.homes.filter((x) => x.tone === 'theirs').map((x) => w.people[x.people[0].id]));
say(strangers.every((p) => p.outfitId !== null && p.outfitId !== pl.outfitId && (['boss', 'underboss', 'consigliere', 'capo'].includes(p.rank) || p.standing >= reach(pl.rank) || intelOn(w, p.id).level >= 1)), 'another outfit\'s man has a door only if the player could know him', `${strangers.length}`);
say(blocks.every(({ b }) => b.homes.every((x) => !BAD.test(x.at))), 'and every address reads cleanly');
void age;
void ({} as Person);

console.log(failures ? `\ncity: ${failures} FAILED` : '\ncity: all well');
process.exit(failures ? 1 : 0);
