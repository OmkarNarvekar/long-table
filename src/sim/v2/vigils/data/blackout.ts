// Twenty-five hours. The lights go out on the 13th of July 1977, at 9.34 in the evening, and he has three places to be in three
// neighbourhoods: a shop, somebody young who was told that he'd be outside at ten, and a cellar with a man in it whom nobody else knows about.
// It's half an hour to one and an hour between the other two. `hour` is the machine: who's at the shutter, how red it is over the cellar, and
// where the captain has got to, who has a candle, and will be along. What the streets are like tips all of it, so somebody who stops to help
// strangers may find that a place he never went to has looked after itself.
//
// `knew` is what the captain has been told about the two dinners, `wants` is what the man in the cellar was given (a radio, the bolt left
// off, or nothing), and both of them are paid back here. The flat wooden spoon in the captain's pocket is from the ice-cream van.
import '../../../cards/family/card';
import { Bond, Dread, Esteem, Health, Heat, Learns, Name, Owes, Slight, Wound } from '../../../cards/results';
import { addWords } from '../../../cards/say';
import type { Stage } from '../../../cards/stage';
import { HOODS } from '../../../data/places';
import type { Cast, Ref } from '../../../director';
import { Close, RING } from '../../../directors/close';
import { NotePart, PersonPart, PlacePart } from '../../../directors/parts';
import { rankValue } from '../../../outfits';
import { jail } from '../../../prison';
import { SHOP_KINDS } from '../../../proprietors';
import { moveSentiment, sentiment } from '../../../street';
import { age, feel, isAlive, kinWord, P, remember } from '../../../world';
import { free, isInside, me, orgOf, type Ctx, type Person, type World } from '../../kit';
import { arrival, by, notIn, stranger, sum } from '../../scenes/cast';
import { lived } from '../../scenes/kit';
import { Dies } from '../../scenes/results';
import { Ends, Gets, Keeps, Logs, Moves, Passes, Tally, To, Uses, Vigil, type Play, type VigilAnswer } from '../kit';

// ---------------------------------------------------------------- who, and where

const ours = (w: World, p: Person) => p.outfitId !== null && p.outfitId === me(w).outfitId && stranger(w, p);
const place = (w: World, id: unknown) => w.venues.find((v) => v.id === Number(id));
const shut = (w: World, v: { closedUntil?: number }) => (v.closedUntil ?? 0) > w.day;
const gap = (a: number, b: number) => Math.hypot(HOODS[a].x - HOODS[b].x, HOODS[a].y - HOODS[b].y);
const hoods = (w: World, so: Cast, ...keys: string[]) => [me(w).hood, ...keys.map((k) => place(w, so[k])?.hood ?? -1)];
/** The nearest young person to him who is real, and if there's nobody at all, one of the children of his street. */
class Nearest extends Close {
  fits(c: Ctx, so: Cast): [Ref, number][] { const near = super.fits(c, so); return near.length ? near : Object.values(c.w.people).filter((p) => free(c.w, p) && p.hood === me(c.w).hood && p.outfitId === null && stranger(c.w, p) && age(c.w, p) >= 12 && age(c.w, p) < 19 && !Object.values(so).includes(p.id)).map((p): [Ref, number] => [p.id, 1]); }
  holds(c: Ctx, who: Ref) { return isAlive(P(c.w, Number(who))); }
}
/** The Palisade Bridge begins there: it's the only way off the island and out of the city that isn't a tunnel. */
const FORT = Math.max(0, HOODS.findIndex((h) => h.name === 'Fort Ashe'));
const hoodOf = (s: Play, at: unknown): number => ({ home: s.you.hood, shop: place(s.w, s.x.shop)?.hood, young: place(s.w, s.x.spot)?.hood, cellar: place(s.w, s.x.cellar)?.hood, mother: s.p('mourner')?.hood, van: Number(s.x.vanhood ?? s.you.hood), bridge: FORT } as Record<string, number | undefined>)[String(at)] ?? s.you.hood;
/** Half hours from here to there: by car, or on foot, or on foot with nothing to see by. */
const far = (s: Play, to: string) => { const d = gap(hoodOf(s, s.x.at), hoodOf(s, to)); return (s.has('car') ? (d > 330 ? 2 : 1) : d < 110 ? 1 : d < 240 ? 2 : 3) + (s.g('light') < 8 ? 1 : 0); };
const SPAN = ['', 'Half an hour', 'An hour', 'An hour and a half', 'Two hours'];
const span = (s: Play, to: string) => `${SPAN[Math.min(4, far(s, to))]}, ${s.has('car') ? 'in the car' : s.g('light') < 8 ? 'in the dark, with your hands out' : 'on foot'}.`;
const riot = (s: Play) => s.g('street') > 62;
/** Somebody else knows now. It's on the page from then on. */
const tells = (s: Play, key: string) => { const p = s.p(key), had = String(s.x.who ?? '').split(',').filter(Boolean); if (p && !had.includes(String(p.id))) { s.x.who = [...had, p.id].join(','); s.note(`{one.name} knows who's in {cellar.hood}.`, p.id); } };
const fond = (s: Play) => feel(s.w, s.n('captain'), s.you.id).affection;

// ---------------------------------------------------------------- the night, by itself

/** What the streets are doing at each half hour, when they're being nice and when they aren't. Nobody is told the same one twice. */
const HOURS: readonly (readonly [string, string])[] = [
  ['Everybody has come out to look at it.', 'Everybody has come out to look at it.'],
  ['They\'ve opened a hydrant. There are children in it up to about sixty.', 'They\'ve opened a hydrant, and two men are fighting over who\'s going to stand in it.'],
  ['A barber has carried his chair out to the pavement. He\'d done one side of a man when it went, and he\'s doing the other by a candle, with six people giving him advice.', 'A barber\'s out on the pavement with the razor still in his hand. He\'d done one side of a man when it went, and the man has walked off without paying.'],
  ['There are forty people round a parked car, listening to its radio. It was lightning, the radio says, and it\'s everywhere, and it\'s under control.', 'There are forty people round a parked car, listening to its radio. It says that there\'s no trouble. Somebody puts a brick through the window of it.'],
  ['Everybody has brought their meat down, because it won\'t last until the morning. You\'ve been given three chops by people you don\'t know.', 'You can hear the first windows. They\'re a long way off, and then they\'re one street over.'],
  ['On a roof up there they\'ve got candles and a trumpet. He only knows the one tune, and somebody has just asked him for it.', 'A man goes by you with a television set on his head. There isn\'t anywhere to plug it in for sixty miles.'],
  ['An old man has put his bed out on the pavement and got into it, in pyjamas, and he says good night to everybody who goes past.', 'Two boys are pulling a safe up the middle of the road on a bedspread. They\'ve been at it for an hour, and they\'ve got as far as the corner.'],
  ['There\'s a game of dominoes on a crate, under a candle in a bottle. They\'d sooner that it didn\'t come back on until they\'ve finished.', 'The whole avenue\'s lit up, by a shoe shop.'],
  ['A woman in her nightdress is walking in front of a fire engine to show it the way. It\'s from the other side of the city, and it can\'t read the signs.', 'There\'s a fire engine at the corner. It can\'t get by for sofas.'],
  ['Most of them have gone to sleep where they were, on mattresses, along both sides of the street. You walk down the middle with your light on the ground.', 'Somebody has started robbing the robbers. They wait at the corner, and have it carried to them.'],
  ['There\'s one window lit in the hospital. The generator stopped at one, and they\'ve been squeezing a bag by hand ever since, in turns. There\'s a line of people on the stairs who\'d like a turn.', 'There\'s a line down the steps of the hospital, of people who\'ve cut themselves on glass. Nobody asks them whose.'],
  ['There\'s a moon at last, and it\'s about as much of one as you\'d cut off your thumb.', 'There\'s a moon at last, thin as a fingernail, and it\'s red.'],
  ['It\'s so quiet that you can hear the river from here. You never have before.', 'It has gone quiet. They\'ve got everything that there was.'],
  ['The bakers are at work. They\'ve got gas, and they know where everything is.', 'The alarms have all run down. You\'d stopped hearing them until they stopped.'],
  ['The birds have started, though there isn\'t anything to start about.', 'You can see what you\'re walking on now, and it\'s shoes. They\'re all left ones. It\'s only the left ones that they put in the window.'],
  ['It\'s grey.', 'It\'s grey.'],
];
const HEAT = ['ninety-four', 'ninety-four', 'ninety-four', 'ninety-five', 'ninety-five', 'ninety-five', 'ninety-six', 'ninety-six', 'ninety-six', 'ninety-seven', 'ninety-seven', 'ninety-seven', 'ninety-three', 'ninety', 'eighty-seven', 'eighty-five'];
const LOOT: Record<string, string> = { bar: 'a jukebox', restaurant: 'a table that\'s still laid for four', bakery: 'a wedding cake with both of the people still on it', candy_store: 'the marble top of a soda fountain', laundromat: 'a washing machine with somebody\'s washing in it', garage: 'an engine, on a pram', storefront: 'a sofa' };

const HERE: Record<string, (s: Play) => string> = {
  home: () => 'You\'re at your own door.',
  shop: (s) => ({ captain: '{captain} is in front of {shop.name} on a kitchen chair, with a bat across {captain.his} knees.', people: 'There are eleven people on kitchen chairs in front of {shop.name}, and a candle in a jar, and somebody has made coffee.', lamps: 'The lamps of the car are on the shutter of {shop.name}. Everybody who walks through them looks guilty.', boys: '{lad} and the other four are leaning on {shop.name} with their arms folded. It looks very safe.', given: 'The door of {shop.name} is wide open. There isn\'t anything in there to take.', open: 'The shutter of {shop.name} is lying in the road like the lid of a tin.', burnt: 'What there is of {shop.name} is about a foot high, and you can feel it from across the street.' } as Record<string, string>)[String(s.x.shopis === 'held' ? s.x.guard : s.x.shopis)] ?? '{shop.name} has its shutter down, and nobody has touched it yet.',
  young: (s) => (s.x.kid === 'corner' ? '{young} is still outside {spot.name} with the cigar box.' : 'There\'s nobody outside {spot.name}. There\'s a row of wax along the kerb, where {young} had the stock.'),
  cellar: (s) => (s.x.him === 'in' ? 'You\'re on the pavement outside {cellar.name}, by the grating.' : 'You\'re on the pavement outside {cellar.name}. There\'s nobody under it now.'),
  mother: () => 'You\'re outside {mourner}\'s, and there\'s a candle in the window.',
  van: () => 'There\'s a wet place at the kerb where the van was, and it smells of vanilla.',
  bridge: () => 'You\'re at the foot of the Palisade Bridge, and people are walking home over it.',
};
const WITH = ['{prisoner} hasn\'t been out of doors for weeks. He keeps looking up. "Were there always that many?" he says.', '{prisoner} walks on the outside, the way that he was taught to.', '{prisoner} has said "excuse me" to a hydrant.', '{prisoner} has stopped to let somebody past with a refrigerator.', '"I was going to paint it," says {prisoner}. "The cellar. I\'d got as far as thinking about yellow."'];
const BESIDE = ['{captain} walks in the middle of the road with the bat on {captain.his} shoulder, saying good evening.', '"You keep looking over there," says {captain}. "Who\'s over there?"', '{captain} has bought a candle from somebody. {captain.He} won\'t say what {captain.he} gave for it.'];
const P_ = (s: Stage) => s as Play;
addWords({
  bo_hour: (s) => HOURS[P_(s).at]?.[riot(P_(s)) ? 1 : 0] ?? '',
  bo_heat: (s) => HEAT[P_(s).at] ?? 'ninety',
  bo_here: (s) => P_(s).say((HERE[String(s.x.at)] ?? HERE.home)(P_(s))),
  bo_sky: (s) => { const n = P_(s).g('sky'); return n < 8 ? '' : P_(s).say(n < 30 ? 'There\'s a thin red edge along the roofs of {cellar.hood}.' : n < 60 ? 'It\'s red over {cellar.hood}, and it goes up and down.' : n < 88 ? 'You could read a street sign by {cellar.hood}.' : 'There are sparks coming down, and they\'re coming from {cellar.hood}.'); },
  bo_with: (s) => (s.x.him === 'with' ? P_(s).say(WITH[P_(s).at % WITH.length]) : s.x.cap === 'with' ? P_(s).say(BESIDE[P_(s).at % BESIDE.length]) : ''),
  bo_loot: (s) => LOOT[place(s.w, s.x.shop)?.kind ?? ''] ?? 'a sofa',
  bo_who: (s) => { const all = String(s.x.who ?? '').split(',').filter(Boolean).map((id) => s.w.people[Number(id)]).filter((p): p is Person => !!p).map((p) => p.first), crowd = s.x.crowd === 'yes' ? ['thirty people with candles'] : [], us = [...all, ...crowd]; return us.length ? `Who knows about it: you, ${us.length > 1 ? `${us.slice(0, -1).join(', ')} and ` : 'and '}${us[us.length - 1]}.` : 'Nobody knows about it but you.'; },
});

/** Half an hour of it, wherever he is. */
function hour(s: Play) {
  const { x } = s, h = s.at;
  s.add('street', h <= 11 ? (x.loved === 'yes' ? 3 : 5) : -4); if (s.g('light') > 0 && !s.has('car')) s.add('light', -5);
  if (h >= 4 && x.him !== 'out') s.add('sky', riot(s) ? 15 : s.g('street') > 42 ? 9 : 4);
  // the shop: they come at about eleven, and it takes them half an hour
  if (x.shopis === 'boys') x.shopis = 'open'; else if (x.shopis === 'quiet' && h >= 3) x.shopis = 'boys'; else if (x.shopis === 'open' && h >= 10 && riot(s)) x.shopis = 'burnt';
  if (x.shopis === 'held' && x.guard === 'lamps' && h >= 11 && riot(s)) x.shopis = 'open';
  if (x.kid === 'corner' && h >= 10) x.kid = 'step';
  // the captain goes where he's been sent, and after that where he likes
  if (!['with', 'met', 'found', 'coming'].includes(String(x.cap)) && h >= s.n('capat')) {
    const to = String(x.capto);
    if (to === 'cellar') { x.cap = 'found'; x.capat = h + 2; if (x.him === 'in') { x.him = 'found'; } else x.cot = 'yes'; tells(s, 'captain'); }
    else if (to === 'mother') { x.cap = 'mother'; x.capto = 'coming'; x.capat = h + 5; }
    else if (to === 'coming') x.cap = x.him === 'with' || x.him === 'line' ? 'coming' : 'home';
    else { x.cap = to; x.capto = x.knew === 'done' ? 'mother' : 'cellar'; x.capat = h + 4; if (to === 'shop' && (x.shopis === 'quiet' || x.shopis === 'boys')) { x.shopis = 'held'; x.guard = 'captain'; } if (to === 'young' && x.kid === 'corner') x.kid = 'home'; }
  } else if (x.cap === 'found' && h >= s.n('capat')) x.cap = 'coming';
  // the man in the cellar
  if (x.him === 'in' && x.wants === 'word' && x.told !== 'stay' && h >= 8) x.him = 'line';
  if (x.him === 'in' && s.g('sky') >= 100) { if (x.wants === 'radio') { x.him = 'crowd'; x.crowd = 'yes'; } else if (x.wants === 'word') x.him = 'line'; else x.him = 'gone'; }
}
/** On the road: what's in the way. */
function road(s: Play) {
  if (s.v.end || s.left < 2 || s.x.cap === 'coming') return;
  const h = s.at, all: [string, number][] = ([['train', h <= 7 ? 2 : 0], ['crossing', h <= 9 ? 2 : 0], ['ninth', s.there('rival') && s.there('mum') && h <= 10 ? 2 : 0], ['window', h <= 10 ? 5 : 0], ['plate', s.x.loved === 'yes' && s.x.at === 'cellar' && s.x.cap !== 'with' ? 6 : 0]] as [string, number][]).filter(([k, n]) => n > 0 && !s.seen(k));
  if (all.length && s.rng.chance(0.72)) s.to((s.rng.weighted(all, ([, n]) => n) ?? all[0])[0]);
}
const go = (to: string) => [(q: Stage) => { const s = P_(q), n = far(s, to); s.x.at = to; s.x.walked = `${s.x.walked ?? ''},${hoodOf(s, to)}`; s.pass(n); road(s); }];
/** Whatever is left of the night, for somebody who has finished with it early: he's back in his own street by first light. */
function rest(s: Play) { s.x.him = 'out'; if (s.x.cap !== 'with' && s.x.cap !== 'met') s.x.cap = s.x.cot === 'yes' ? 'home' : s.x.cap; for (let i = s.at; i < s.clock.length - 1; i++) { s.v.at++; hour(s); } }
/** What came of it, on the last page, and in the city. */
function morning(s: Play) {
  const { w, x } = s, v = place(w, s.x.shop), kid = s.p('young'); if (x.him !== 'dead') rest(s);
  if (x.shopis === 'boys' || x.shopis === 'quiet') x.shopis = x.shopis === 'boys' ? 'open' : 'held'; x.guard ??= 'people';
  if (v) {
    if (x.shopis === 'open') { v.closedUntil = w.day + 120; if (x.loot !== 'back') x.loot = 'gone'; s.mark(x.loot === 'back' ? `{shop.name} will be shut for a few weeks, and there's a refrigerator in it that nobody has ever seen before.` : `{shop.name} will be shut until the winter. {neighbour} has got {bo_loot}.`); if (x.loot === 'back') v.closedUntil = w.day + 24; }
    else if (x.shopis === 'burnt') { v.closedUntil = w.day + 260; s.mark(`There won't be anything on that corner of {shop.street} until next year.`); }
    else if (x.shopis === 'given') { v.closedUntil = w.day + 12; s.mark(`{shop.name} hasn't lost a window. It hasn't got anything in it, either.`); }
    else s.mark(x.guard === 'boys' ? `{shop.name} hasn't lost a window. {lad} would like to know about next time.` : x.guard === 'captain' ? `{shop.name} hasn't lost a window. {captain} sat in front of it.` : `{shop.name} hasn't lost a window. {neighbour} and ten others sat in front of it until it got light.`);
  }
  if (kid) s.mark(x.kid === 'step' ? `{young} was asleep on your step with $212 in a cigar box. {young.He} had walked home.` : x.kid === 'gave' ? `{young} gave away a hundred and ninety candles, and could tell you the name of everybody who had one.` : x.kid === 'staff' ? `{young} has $340, two people working for {young.him}, and a cold.` : `{young} got home, with $61.`);
  const o = s.you.outfitId, mood = Math.round((50 - s.g('street')) / 8); for (const h of new Set(String(x.walked ?? '').split(',').filter(Boolean).map(Number))) moveSentiment(w, h, o, mood, 0);
  if (kid) kid.skills.acumen = Math.min(20, kid.skills.acumen + (x.kid === 'staff' ? 2 : 0.6));
  s.mark(`{bo_who}`);
}
/** He's over the bridge, and he won't be back for a very long time. */
const across = (s: Stage) => { const p = s.p('prisoner'); if (isAlive(p)) p.away = { since: s.w.day, until: s.w.day + 3650, why: 'hiding', where: 'the other side of the river' }; };
const met = new Keeps('met', 'yes');
/** Kept, and the captain looks at it: who has the candle, and where. */
const scene = (s: Play): string => (s.x.at === 'mother' ? 'kitchen' : s.x.how === 'fire' ? 'fire' : s.x.at === 'cellar' ? 'cellar' : 'road');

export const BLACKOUT = new Vigil('blackout', {
  name: 'Twenty-five hours', about: 'The lights go out. You\'ve got a shop, somebody young, and a man in a cellar, in three neighbourhoods, and time for two of them.',
  cast: {
    captain: new PersonPart({ life: true, age: [26, 84], also: (p, { w }) => ours(w, p), better: (p, { w }) => (me(w).capo === p.id ? 9000 : 1) * (rankValue(p.rank) >= rankValue('capo') ? 40 : rankValue(p.rank) >= rankValue('soldier') ? 6 : 1) * (1 + Math.max(0, feel(w, p.id, me(w).id).affection) / 12) }),
    prisoner: new Close([RING.nephews, RING.siblingsMates, RING.matesSiblings, RING.cousins, RING.men, RING.mates], { to: 'captain', sex: 'm', life: true, age: [18, 48], never: [], also: (p, c, so) => ours(c.w, p) && notIn('captain')(p, c, so) && me(c.w).capo !== p.id && rankValue(p.rank) < rankValue('capo'), better: (p) => (p.kills === 0 ? 12 : 1) }),
    accused: new Close([RING.children, RING.siblings, RING.nephews, RING.cousins, RING.men, RING.mates], { to: 'captain', life: true, anywhere: true, age: [19, 70], never: [], also: (p, c, so) => ours(c.w, p) && notIn('captain', 'prisoner')(p, c, so) && rankValue(p.rank) < rankValue('capo') }),
    witness: new PersonPart({ life: false, age: [36, 72], roles: ['shopkeeper', 'clerk', 'idle', 'dockworker', 'retired'], also: (p, { w }) => stranger(w, p) && !w.venues.some((v) => v.proprietor === p.id) }),
    shop: new PlacePart({ also: (v, { w }) => SHOP_KINDS.has(v.kind) && isAlive(P(w, v.proprietor)) && !shut(w, v), better: (v, { w }) => (v.manager === me(w).id ? 9000 : v.owner !== undefined && v.owner === me(w).outfitId ? (v.hood === me(w).hood ? 400 : 12) : v.hood === me(w).hood ? 3 : 0.001) }),
    keeper: new PersonPart({ anywhere: true, age: [18, 100], also: (p, { w }, so) => place(w, so.shop)?.proprietor === p.id }),
    cellar: new PlacePart({ also: (v, { w }, so) => !hoods(w, so, 'shop').includes(v.hood) && ['bar', 'bakery', 'laundromat', 'storefront', 'restaurant', 'candy_store', 'garage', 'warehouse'].includes(v.kind) && !shut(w, v), better: (v, { w }) => { const d = gap(v.hood, me(w).hood); return (v.owner === undefined ? 8 : v.owner === me(w).outfitId ? 3 : 0.2) * (HOODS[v.hood].wealth <= 1 ? 6 : HOODS[v.hood].wealth === 2 ? 2 : 0.1) * (d > 50 && d < 260 ? 5 : 0.4); } }),
    spot: new PlacePart({ also: (v, { w }, so) => !hoods(w, so, 'shop', 'cellar').includes(v.hood), better: (v) => (HOODS[v.hood].night ? 100 : 0.01) * (v.kind === 'nightclub' ? 6 : v.kind === 'restaurant' || v.kind === 'candy_store' ? 4 : v.kind === 'bar' ? 2 : 0.2) }),
    young: new Nearest([RING.children, RING.nephews, RING.siblings, RING.grandchildren, RING.cousins, RING.matesSiblings, RING.matesNephews], { age: [11, 26], never: [], also: (p, c, so) => notIn('captain', 'prisoner', 'accused', 'keeper')(p, c, so) }),
    neighbour: new PersonPart({ life: false, age: [32, 82], also: (p, c, so) => p.hood === me(c.w).hood && stranger(c.w, p) && notIn('keeper', 'witness', 'young')(p, c, so) }),
    mourner: new Close([RING.parents, RING.mate, RING.siblings], { to: 'prisoner', optional: true, age: [18, 100], life: false, never: [], also: (p, c, so) => stranger(c.w, p) && notIn('captain', 'accused', 'young', 'keeper', 'neighbour', 'witness')(p, c, so), better: (p) => (p.sex === 'f' ? 5 : 1) }),
    mum: new PersonPart({ optional: true, age: [56, 99], also: (p, c, so) => notIn('mourner', 'neighbour', 'keeper', 'witness')(p, c, so) && p.children.some((k) => { const q = P(c.w, k); return free(c.w, q) && q.outfitId !== null && q.outfitId !== me(c.w).outfitId && age(c.w, q) >= 24; }) }),
    rival: new Close([RING.children], { to: 'mum', optional: true, life: true, age: [24, 78], never: [], also: (p, { w }) => p.outfitId !== me(w).outfitId }),
    cop: new PersonPart({ optional: true, roles: ['patrolman', 'sergeant'], age: [21, 70] }),
    lad: new PersonPart({ optional: true, life: true, age: [18, 30], also: (p, c, so) => p.outfitId !== me(c.w).outfitId && notIn('rival')(p, c, so), better: (p, { w }) => (p.outfitId !== null && orgOf(w, w.outfits[p.outfitId]).tier >= 3 ? 20 : 1) }),
    hire: sum(110), back: sum(90), fare: sum(70),
  },
  later: {
    tie: new NotePart(({ w }, so) => { const p = P(w, Number(so.young ?? -1)); return p && kinWord(w, me(w), p) ? 'kin' : 'none'; }),
    ownscar: new NotePart(({ w }) => (['runabout', 'fast', 'hidden', 'truck'].includes(String(w.player.spend?.car)) ? 'yes' : 'no')),
  },
  title: 'Twenty-five hours', where: `{now}, and {bo_heat} degrees`,
  clock: ['9.34', '10.00', '10.30', '11.00', '11.30', '12.00', '12.30', '1.00', '1.30', '2.00', '2.30', '3.00', '3.30', '4.00', '4.30', '5.00'], clockTip: 'Half hours, from when it went until it gets light. Getting anywhere takes at least one of them, and nearly everything that you stop for takes another. At five people can see one another\'s faces.',
  gauges: {
    street: { label: 'The street', tip: 'How the city is taking it. It gets worse with the heat until three in the morning, and then people get tired. Whatever you do in one street is all over the next one before you are: stop and help somebody, and it\'s quieter where you haven\'t been.', start: (s) => (s.x.loved === 'yes' ? 34 : 42), words: [[22, 'it\'s a party'], [42, 'everybody\'s being nice'], [62, 'it could go either way'], [80, 'it\'s turning'], [100, 'they\'re taking the doors off']], red: ['above', 62] },
    sky: { label: 'The sky', tip: 'Something\'s burning, and it\'s in the neighbourhood that has your cellar in it. Where people are being nice, a fire engine can get through.', start: 0, words: [[7, 'black, and full of stars'], [30, 'a red edge to it'], [60, 'red over there'], [88, 'you could read by it'], [100, 'it\'s in the next house']], red: ['above', 58] },
    light: { label: 'Your light', tip: 'What you\'ve got to see by. It goes down by itself, and it goes faster if you lend it to people. With none, everywhere is half an hour further. On the other hand, nobody can see who\'s with you.', start: 6, words: [[8, 'a box of matches'], [30, 'going yellow'], [65, 'enough to walk by'], [100, 'plenty']], red: ['below', 9] },
  },
  things: {
    torch: { label: 'A torch', tip: 'It works if you hit it.' },
    candles: { label: 'A box of candles', tip: 'There are a dozen in it. People will do a great deal for one of these tonight.' },
    car: { label: 'The car', tip: 'It\'s the quickest thing there is, with every traffic light in the city out. It has two good lamps on the front, and they\'ll light up a shutter as well as a road.' },
    tub: { label: 'A strawberry, in a tub', tip: 'It\'s for somebody. It won\'t wait.' },
  },
  sets: (s) => {
    const { w, x, rng, you } = s; x.knew ??= rng.pick(['love', 'love', 'hungry', 'done', 'truth']); x.wants ??= rng.pick(['radio', 'word', 'nothing', 'nothing']); if (x.knew === 'done') x.last ??= rng.pick(s.there('mourner') ? ['sorry', 'who', 'nothing', 'straw'] : ['sorry', 'nothing', 'straw']);
    x.lad ??= arrival(s.c, { role: 'idle', ages: [19, 25], sex: 'm' }); x.cop ??= arrival(s.c, { role: 'patrolman', ages: [28, 52], sex: 'm' });
    x.at = ['shop', 'cellar'].includes(String(x.start)) ? x.start : 'home'; x.loved ??= you.outfitId !== null && (sentiment(w, you.hood, you.outfitId).respect > 22 || you.rep.generosity > 34) ? 'yes' : 'no';
    x.him = 'in'; x.kid = 'corner'; x.shopis = 'quiet'; x.cap = 'home'; x.capto = x.knew === 'done' && s.there('mourner') ? 'mother' : x.knew === 'done' ? 'coming' : 'cellar'; x.capat = x.knew === 'truth' ? 2 : x.knew === 'done' ? 8 : 7;
    if (x.knew === 'truth') tells(s, 'captain');
    if (x.loved === 'yes') { x.shopis = 'held'; x.guard = 'people'; x.kid = 'home'; x.capat = x.knew === 'truth' ? 2 : 6; }
    const night = w.hoods.filter((h) => HOODS[h.id]?.night && h.id !== hoodOf(s, 'cellar')); x.vanhood = (night.length ? rng.pick(night).id : you.hood);
  },
  first: 'roof', hour,
  hub: (s) => {
    const { x } = s;
    if (x.at === 'shop') { if (x.shopis === 'boys') return 'chain'; if (x.loved === 'yes' && !s.seen('chairs')) return 'chairs'; if (x.shopis === 'open' && !s.seen('sofa')) return 'sofa'; if (x.shopis === 'quiet' && !s.seen('shutter')) return 'shutter'; }
    if (x.at === 'young' && x.kid === 'corner' && !s.seen('candles')) return 'candles';
    if (x.at === 'cellar' && x.him === 'found') { x.cap = 'met'; return 'candle'; }
    if (x.at === 'cellar' && x.him === 'in') { if (x.cap === 'with') { x.cap = 'met'; tells(s, 'captain'); return 'candle'; } if (!s.seen('bolt')) return 'bolt'; return 'smell'; }
    if (x.at === 'mother' && x.him === 'with') { if (x.cap === 'mother') { x.cap = 'met'; tells(s, 'captain'); return 'candle'; } if (!s.seen('kitchen')) return 'kitchen'; }
    if (x.at === 'van' && x.him === 'with' && !s.seen('again')) return 'again';
    if (x.at === 'bridge' && x.him === 'with') return 'bridge';
    return 'street';
  },
  done: (s) => {
    if (s.goes || s.v.end) return undefined; const { x } = s;
    if (x.him === 'gone' && (x.at === 'cellar' || !s.left)) return 'smoke';
    if (!s.left && x.him === 'found') { x.cap = 'coming'; return undefined; }
    if (s.left || (x.cap === 'coming' && ['with', 'found', 'line'].includes(String(x.him)))) return undefined;
    x.stood = x.him; return x.him === 'in' ? 'counted' : 'stood';
  },
  beats: {
    roof: {
      words: `Half past nine at night, and it's ninety-four degrees, and you've gone up on the roof [start:cellar? of {cellar.name}, while he has his dinner,|][start:shop? of {shop.name}|] to look for some air. At {now} the lights go out. It begins in the north and comes towards you a neighbourhood at a time, like somebody going round a house before bed. Over the river, in the next state, they've still got theirs on.\n\nYou ought to be able to see all three of them from here. {shop.name} is in {shop.hood}. {young} is at the pictures in {spot.hood}, and you said that you'd be outside at ten. And in {cellar.hood} there's a man in a cellar, and nobody knows that but you.`,
      says: { who: 'neighbour', t: [[lived('v2_lift'), `It's 1965 again.`], `Is it just us?`] }, noise: 'shut',
      answers: {
        torch: { say: `Find the torch.`, hint: `It's under the sink, and it works if you hit it. It'd last you until about two.`, does: [new Gets('torch'), new Moves('light', 62), new To('phone')], ends: `It takes you nine minutes and most of the plates. Everybody in {you.hood} is calling somebody's name, and all of the names are different.` },
        candles: { say: `Take the box of candles.`, hint: `They're the long ones, from the church. You can't see far with one, but you can give them to people.`, does: [new Gets('candles'), new Moves('light', 44), new To('phone')], ends: `There are a dozen, and you've got one alight before you're down the stairs. By the second floor there are four people walking behind you.` },
        car: { say: `[ownscar:yes? Get the car out.|Borrow {neighbour}'s car.]`, hint: `[ownscar:yes? It has a full tank and two good lamps.|{neighbour.He} never locks it. {neighbour.He} says that nobody would want it.] It's the quickest thing there is.`, does: [new Gets('car'), new Moves('light', 90), new Keeps('drove', 'yes'), new To('phone')], ends: `[ownscar:yes? It starts, and the whole street turns round and puts its hands up against the light.|"Mind the clutch," says {neighbour}, from the other roof, who can't have seen you.]` },
      },
    },
    phone: {
      words: [
        ['knew:truth', `The telephones have batteries of their own, and they work. You ring {captain}, and it rings eleven times. {captain.He} isn't out. {captain.He}'s never out, in this heat: {captain.he} sits in the bath with a newspaper. {captain.He}'s the only other person alive who knows about {cellar.hood}, and {captain.he} told you that {captain.he} hadn't heard you say it.`],
        ['loved:yes', `The telephones have batteries of their own, and yours is ringing. It's {captain}. [start:cellar? {captain.He} has rung every number that {captain.he} has for you.|] You needn't worry about {shop.name}, {captain.he} says: {neighbour} went round the whole street with a saucepan, and they've all come down with their chairs. And {captain.he} has been over to {spot.hood} already, on a bicycle, and brought {young} home on the handlebars.`],
        ['knew:done', `The telephones have batteries of their own, and yours is ringing. It's {captain}, in {captain.hood}, in the dark, wanting to know who else has got a light. {captain.He} wants to be useful. "There's one that we needn't worry about, at least," {captain.he} says, and then {captain.he} says that {captain.he}'s sorry, that wasn't nice. [mourner? It's Wednesday. {captain.He}'d be at {mourner}'s by now, if {captain.he} could see the road.|]`],
        ['knew:hungry', `The telephones have batteries of their own, and yours is ringing. It's {captain}, in {captain.hood}, in {captain.his} vest. {captain.He} wants to know what you need, and then {captain.he} wants to know where you'll be. You say everywhere. "I'll find you, then," says {captain}.`],
        `The telephones have batteries of their own, and yours is ringing. It's {captain}, in {captain.hood}, in {captain.his} vest. {captain.He} wants to know where you want {captain.him}. "And your friend?" {captain.he} says. "The one who eats? I don't like to think of anybody sitting by themselves in this."`,
      ],
      says: { who: 'captain', t: [[(s) => s.x.knew === 'truth', `(It goes on ringing.)`], ['loved:yes', `That's everybody, isn't it?`], `Is it you as well, or is it just me? I thought it was the bill.`] }, who: (s) => (s.x.knew === 'truth' ? undefined : s.p('captain')?.id), mood: 'easy', noise: 'phone',
      answers: {
        shop: { say: `"Go to {shop.name}, and stand in front of it."`, if: ['!knew:truth', '!loved:yes'], hint: `{captain.He}'s good at standing in front of things. After an hour or two of it {captain.he} gets restless.`, does: [new Keeps('capto', 'shop'), new Keeps('capat', 2)], ends: `"Who from?" says {captain}. "Everybody," you say, and {captain.he} says that {captain.he}'ll bring the bat.` },
        fetch: { say: `"Get {young} out of {spot.hood} for me."`, if: ['!knew:truth', '!loved:yes'], hint: `{captain.He}'d be quick about it. Then {captain.he}'d have nothing to do.`, does: [new Keeps('capto', 'young'), new Keeps('capat', 2)], ends: `"How will I know {young.him}, in the dark?" says {captain}. You tell {captain.him} to listen for somebody complaining.` },
        with: { say: `"Come over here. We'll go round together."`, if: '!knew:truth', hint: `You'd have somebody beside you all night. There's one place that you couldn't go to.`, does: [new Keeps('cap', 'with'), new Keeps('capat', 99), new Passes()], ends: `{captain.He}'s there by ten, in {captain.his} vest and {captain.his} good hat, with a baseball bat that belongs to {accused}.` },
        tell: { say: [['knew:done', `"He isn't dead. He's in {cellar.hood}."`], `"There's somebody in {cellar.hood} whom I haven't told you about."`], if: '!knew:truth', hint: `{captain.He}'d go straight there. You'd want to be there first.`, hard: true, sure: 'You can\'t say it and then not have said it. Say it?', does: [new Keeps('capto', 'cellar'), new Keeps('capat', 2), new Keeps('said', 'yes'), (s) => tells(P_(s), 'captain')], ends: `{captain} puts the telephone down so gently that you go on talking for some time.` },
        nothing: { say: `"Stay where you are. Lock the door."`, if: '!knew:truth', hint: `{captain.He} never has yet.`, ends: `"All right," says {captain}. You know what that's worth.` },
        keeper: { say: `Ring {shop.name} instead.`, if: ['knew:truth', '!loved:yes'], hint: `You'd get one more call. After that there's no line: the whole city is ringing up to ask if it's just them.`, does: [(s) => { if (s.rng.chance(0.7)) { s.x.shopis = 'held'; s.x.guard = 'people'; } }], ends: `{keeper} answers in the dark, and says the name of the shop. You tell {keeper.him} to knock on every door in the street and get them all to bring a chair. "What for?" says {keeper}. "Company," you say.` },
        spot: { say: `Ring {spot.name}, and ask them to hold on to {young}.`, if: ['knew:truth', '!loved:yes'], hint: `You'd get one more call, and then there wouldn't be a line.`, does: [new Keeps('kid', 'home')], ends: `They've got two hundred people in there and one candle. "What does {young.he} look like?" they say. Then somebody at the other end laughs. "Oh, {young.him}," they say. {young.He}'ll be put in the first car that's going your way.` },
        leave: { say: `Put it down, and go.`, if: 'knew:truth', hint: `You know where {captain.he} is. You don't know what {captain.he} went there for.`, ends: `You let it ring twice more first. It's surprising how long you can stand in the dark with a telephone.` },
      },
    },
    street: {
      words: `{now}. {bo_here} {bo_hour} {bo_sky}\n\n{bo_with}`,
      who: (s) => (s.x.cap === 'with' ? s.p('captain')?.id : s.x.him === 'with' ? s.p('prisoner')?.id : undefined), mood: 'calm',
      answers: (s) => {
        const { x } = s, out: Record<string, VigilAnswer> = {}, him = x.him === 'with', to = (key: string, at: string, say: string, hint: string) => { if (x.at !== at) out[key] = { say, hint: `${span(s, at)} ${hint}`, does: go(at), spot: at }; };
        const seen = s.seen('shutter') || s.seen('chain') || s.seen('sofa') || s.seen('chairs');
        to('toshop', 'shop', him ? `Take him to {shop.name}, and stand him in the line.` : `Go to {shop.name}, in {shop.hood}.`, him ? `One more in the dark. Nobody'd ask who it was, until it got light.` : x.loved === 'yes' && !s.seen('chairs') ? `They're all there, and they've put a chair out for you.` : !seen ? `You don't know what you'd find.` : x.shopis === 'held' ? `It was all right when you left it.` : `You know what you'd find.`);
        if (x.kid === 'corner') to('toyoung', 'young', `Go to {spot.hood}, for {young}.`, s.at > 1 ? `You said ten.` : `You'd be there by ten, or not long after.`);
        if (!him && ['in', 'found', 'gone', 'crowd'].includes(String(x.him))) to('tocellar', 'cellar', x.cap === 'with' ? `Go to {cellar.hood}, with {captain}.` : `Go to {cellar.hood}.`, x.cap === 'with' ? `{captain.He}'d be standing behind you when you opened the door.` : s.g('sky') > 58 ? `You can see it from here.` : s.seen('bolt') ? `You said that you'd be back.` : `He's by himself. He might think that it's only his bulb.`);
        if (him) {
          if (x.van === 'yes' && s.at <= 12) to('tovan', 'van', `Find the ice-cream van.`, `It goes home over the bridge with nothing in the back but the smell.`);
          to('tobridge', 'bridge', `Take him to the Palisade Bridge.`, `The tunnels are shut, because there's no air in them. It's the only way out that you can walk.`);
          if (s.there('mourner')) to('tomother', 'mother', `Take him home for ten minutes.`, `{mourner} is {mourner.age}. [knew:done? {mourner.He} has been in black since you said that it was done.|{mourner.He} hasn't heard anything since the spring.]`);
        }
        if (x.cap === 'with') out.lose = { say: `"{captain}. Go and sit with {keeper}."`, hint: `{captain.He}'d go. {captain.He}'d wonder where you were going without {captain.him}.`, once: true, does: [new Keeps('capto', 'shop'), new Keeps('cap', 'going'), (q) => { q.x.capat = P_(q).at + 1; }], ends: `"By yourself?" says {captain}. {captain.He} gives you the bat, and then {captain.he} takes it back, because it isn't {captain.his} to give.` };
        out.stay = { say: him ? `Sit down on the kerb with him for half an hour.` : x.at === 'shop' ? `Pull up a chair for half an hour.` : `Stay where you are for half an hour.`, hint: him ? `He'd like that. It won't always be dark.` : `It'd be cooler to keep still. You'd hear things.`, does: [new Passes(), new Moves('street', -4)] };
        return out;
      },
    },

    // -------------------------------------------------------------- the shop
    shutter: {
      words: `{keeper} is sitting on a kitchen chair in front of {shop.name} with a bread knife across {keeper.his} knees. {keeper.He}'s {keeper.age}. The shutter's down behind {keeper.him}, and it has a padlock on it that {keeper.he} bought for a bicycle.\n\nNothing has happened. People go by and say what a night it is.`,
      says: { who: 'keeper', t: `They've all been very nice so far.` }, who: 'keeper', mood: 'wary',
      answers: {
        lamps: { say: `Leave the car here, with its lamps on the shutter.`, needs: 'car', hint: `The battery would last until about three. You'd be on foot.`, noise: 'engine', does: [new Uses('car'), new Moves('light', -80), new Keeps('shopis', 'held'), new Keeps('guard', 'lamps')], ends: `It's as bright as a stage. {keeper} moves {keeper.his} chair out of the middle of it, and combs {keeper.his} hair.` },
        doors: { say: `Knock on every door in the street.`, hint: `You'd ask them to bring a chair down. It goes by what they think of you, and it'd take half an hour.`, why: 'Your presence, and what the neighbourhood thinks of you and yours.', noise: 'knock', goes: [
          { odds: (s) => Math.min(0.94, by('presence', 0.36)(s) + (s.you.outfitId === null ? 0 : sentiment(s.w, hoodOf(P_(s), 'shop'), s.you.outfitId).respect * 0.006)), does: [new Passes(), new Keeps('shopis', 'held'), new Keeps('guard', 'people'), new Moves('street', -14), new Esteem('neighbour', 'v2_dark_chairs', 6)], ends: `They come down one at a time, with a chair in one hand and something to eat in the other. By the half hour there are eleven of them in a row, and an argument about a cousin's wedding that has been going on for nine years.` },
          { does: [new Passes(), new Moves('street', -4)], ends: `Two people open. One of them gives you a chair, and shuts the door again.` },
        ] },
        give: { say: `"Open up, {keeper}. Give it all away."`, hint: `Nobody breaks into a shop that's open. It'd be off by the morning anyway, in this.`, does: [new Passes(), new Keeps('shopis', 'given'), new Moves('street', -24), new Name('generosity', 6), new Slight('keeper', 'v2_dark_gave', 5)], ends: `{keeper} says a word that you didn't know {keeper.he} knew. Then {keeper.he} puts the shutter up. There's a line, and it goes round the corner, and everybody in it says thank you to {keeper.him} and nobody says it to you.` },
        go: { say: `"Go up to bed. It's only a shop."`, hint: `{keeper} would be safe. {shop.name} would be on its own.`, does: [new Bond('keeper', 'v2_dark_bed', 6)], ends: `{keeper.He} takes the chair up with {keeper.him}, and leaves the knife on the step for whoever might need it.` },
      },
    },
    chairs: {
      words: `You hear them before you see them. The whole of {shop.street} is sitting in the road in front of {shop.name}, on kitchen chairs, with candles in jars. Everybody has emptied the icebox, and there's veal, and nine sorts of sausage, and a birthday cake for somebody whose birthday isn't until August.\n\nThey've kept you a chair. It's in the middle. When you come round the corner they all stand up. {captain} did this, {neighbour} says. [knew:truth? {captain.He} was here until ten, and then {captain.he} went off with a candle.|{captain.He} hasn't sat down once.] {young} has counted everybody, twice.`,
      says: { who: 'neighbour', t: `Sit, sit. Where would you be going?` }, who: 'neighbour', mood: 'easy', noise: 'crowd',
      answers: {
        sit: { say: `Sit down, and eat.`, hint: `They came out for you. It'd be half an hour, and they'd remember it for twenty years.`, does: [new Passes(), new Moves('street', -20), new Bond('neighbour', 'v2_dark_sat', 10), (s) => moveSentiment(s.w, s.you.hood, s.you.outfitId, 6, 0)], ends: `You have the veal, and some of everything else, because they're watching. Somebody's grandmother asks when you're getting your hair cut. Nobody has broken so much as a glass, and there's a man in {cellar.hood} who had cold chicken at six.` },
        yard: { say: `Go in through the shop, and out by the yard.`, hint: `There are forty of them, and they're all looking at you.`, why: 'How good you are at not being noticed.', goes: [
          { odds: by('discretion', 0.4), does: [new Logs(`Forty people think that you were in the back of {shop.name} until morning.`)], ends: `You say that you're going to look for more candles. From the wall at the back you can hear {neighbour} telling them all to save you some of the cake.` },
          { does: [new Keeps('followed', 'yes')], ends: `You say that you're going to look for more candles, and nine people give you one.` },
        ] },
        truth: { say: `Take {captain} aside, and tell {captain.him}.`, if: ['!knew:truth', (s) => ['home', 'shop', 'with'].includes(String(s.x.cap))], hint: `{captain.He} has just done the nicest thing that anybody ever did for you.`, does: [(s) => tells(P_(s), 'captain'), new Keeps('capto', 'cellar'), new Keeps('cap', 'going'), (s) => { s.x.capat = P_(s).at + 1; }], ends: `{captain} listens to it with a piece of cake in {captain.his} hand. "In a cellar," {captain.he} says. "Since the spring." {captain.He} gives you the cake, and walks off up the middle of the street, and {captain.he} has the only bicycle.` },
      },
    },
    chain: {
      words: `There's a flat truck backed up to {shop.name} with a chain on it, and the other end of the chain is through the shutter. There are five of them. The one who's telling the others what to do is {lad.name}, who's {lad.age}, and is doing it very quietly, so as not to wake anybody. {keeper} is on the inside, holding the shutter down with both hands.`,
      says: { who: 'lad', t: `Evening. Is this one yours?` }, who: 'lad', mood: 'wary', noise: 'engine',
      answers: {
        yes: { say: `"Yes. This one's mine."`, hint: `There are plenty of others in the street. They'd take it off this one and put it on the next.`, why: 'Your presence, and whether they\'ve heard of you.', goes: [
          { odds: (s) => Math.min(0.93, by('presence', 0.42)(s) + s.you.rep.menace * 0.004), does: [new Keeps('shopis', 'held'), new Keeps('guard', 'people'), new Moves('street', 9)], ends: `"No offence," says {lad}. They take the chain off, and wipe the place where it was, and put it on the shop next door.` },
          { does: [new Keeps('shopis', 'open'), new Moves('street', 12)], ends: `{lad} thinks about it. "It was," {lad.he} says, and somebody lets the clutch in. {keeper} lets go just in time.` },
        ] },
        hire: { say: `"I'll give you {hire} to stand in front of it."`, cost: 'hire', booked: 'five boys and a truck, to look after a shop', hint: `They'd be good at it. They know everything that could happen to a shop.`, does: [new Keeps('shopis', 'held'), new Keeps('guard', 'boys'), new Moves('street', -5), new Owes('lad', 'v2_dark_hired', 12), new Name('cunning', 3)], ends: `{lad} asks if that's each. Then {lad.he} has them park the truck across the door. By midnight they've moved on two other crews, and one of them has told somebody that he ought to be ashamed of himself.` },
        lamps: { say: `Put the headlamps on their faces, and say their names.`, needs: 'car', hint: `You only know one of the names. They won't know that.`, noise: 'flash', why: 'Your nerve. People feel different about things with a light on them.', goes: [
          { odds: by('nerve', 0.55), does: [new Uses('car'), new Moves('light', -80), new Keeps('shopis', 'held'), new Keeps('guard', 'lamps'), new Moves('street', -6)], ends: `"{lad.name}," you say, and you wait, and you say it again as though you were writing it down. They go home by five different ways. You leave the lamps where they are.` },
          { does: [new Uses('car'), new Moves('light', -80), new Keeps('shopis', 'open')], ends: `They put their hands up to their eyes. Then one of them finds that he can see what he's doing a great deal better.` },
        ] },
        leave: { say: `"Help yourselves."`, hint: `It's a shop. There's somebody else tonight who's behind a door that he can't lift.`, does: [new Keeps('shopis', 'open'), new Slight('keeper', 'v2_dark_left', 12), new Moves('street', 6)], ends: `They're so surprised that they stop. Then {lad} asks if there's anything that you'd like kept back.` },
      },
    },
    sofa: {
      words: `The shutter of {shop.name} is lying in the road like the lid of a tin. There's one line of people going in and another coming out, and they're keeping to the right. You hold the door for somebody who's coming out backwards with one end of {bo_loot}, and it's {neighbour.name}. You've lived over the road from {neighbour.him} since before you could reach the bell.`,
      says: { who: 'neighbour', t: `Mind your back.` }, who: 'neighbour', mood: 'easy',
      answers: {
        hold: { say: `Hold the door for {neighbour.him}.`, hint: `You could talk about it when it's light.`, does: [new Keeps('loot', 'neighbour'), new Owes('neighbour', 'v2_dark_door', 8)], ends: `"Much obliged," says {neighbour}, and gets it round the corner, and stops. You can hear {neighbour.him} thinking about whose voice that was. Then you hear it moving again, rather faster.` },
        evening: { say: `"Good evening, {neighbour}."`, hint: `{neighbour.He} has got both hands full, and nowhere to put it down.`, why: 'Your presence. It isn\'t much of a thing to have to be brave about.', goes: [
          { odds: by('presence', 0.45), does: [new Keeps('loot', 'shame'), new Passes(), new Moves('street', -12), new Slight('neighbour', 'v2_dark_caught', 6)], ends: `{neighbour.He} looks at you, and at what's in {neighbour.his} arms, as though somebody had handed it to {neighbour.him} at a party. "I was only getting it out of the way," {neighbour.he} says. {neighbour.He} takes it back in. The three behind {neighbour.him} turn round as well, and it takes them half an hour to get everything through the door in the other direction.` },
          { does: [new Keeps('loot', 'neighbour'), new Moves('street', 4)], ends: `"Evening," says {neighbour}, and goes straight on. {neighbour.He} says it so naturally that you say it again.` },
        ] },
        dollar: { say: `"A dollar for anything that comes back in."`, cost: 'back', booked: 'one shop, bought back a piece at a time', hint: `It'd be cheaper than buying it again.`, does: [new Passes(), new Keeps('loot', 'back'), new Moves('street', -16), new Name('cunning', 5)], ends: `There's a silence, and then there's a line. It goes the other way. By the half hour you've bought most of your own shop, two of the same chair, and a refrigerator that was never in it.` },
        go: { say: `Leave them to it.`, hint: `You've got two hands, and there are sixty of them.`, does: [new Moves('street', 5)], ends: `Somebody holds the door for you, on the way out.` },
      },
    },

    // -------------------------------------------------------------- the corner
    candles: {
      words: `There are three hundred people outside {spot.name} who'll never know how the picture ended. In the middle of them there's a light, and a voice that you know.\n\n{young} has been round every church and hardware shop between here and the river, and bought every candle there was, at ten cents. {young.He} has them standing up in a cigar box. "It's a dollar," {young.he}'s saying, "because it's dark." There's a line.`,
      says: { who: 'young', t: [[(s) => P_(s).at > 1, `You said ten. Do you want one or not?`], `You're early. Do you want one or not?`] }, who: 'young', mood: 'easy', noise: 'coin',
      answers: {
        home: { say: `"Home. Now."`, hint: `You'd have to take {young.him}. {young.He}'d be safe, and {young.he}'d be furious.`, does: [new Keeps('kid', 'home'), new Moves('light', 20), (s) => { const p = P_(s), n = far(p, 'home'); p.x.at = 'home'; p.pass(n); }], ends: `{young.He} counts it all the way there. It's sixty-one dollars. {young.He} tells you what it would have been by midnight, and by one, and {young.he}'s right, too, you do it in your own head.` },
        away: { say: `"Give them away."`, hint: `There are three hundred people here, and it'd be all over the city in an hour what sort of night it was.`, does: [new Keeps('kid', 'gave'), new Moves('street', -22), new Moves('light', 10), new Name('generosity', 3), new Slight('young', 'v2_dark_gave_away', 4)], ends: `{young} gives them away one at a time, as slowly as teeth. {young.He} asks everybody's name, so as to know who's had one. By the end of it there are a hundred and ninety lights going off down {spot.street} in every direction.` },
        staff: { say: `"You want somebody at the other end of the line."`, hint: `{young.He} has a gift. You could see where it goes.`, does: [new Keeps('kid', 'staff'), new Moves('street', 7), new Learns('young', 'acumen', 1), new Bond('young', 'v2_dark_staff', 12)], ends: `{young} looks at you the way that you'd look at somebody who had spoken to you in your own language. By the time that you've crossed the road {young.he} has hired two people, and they're both older than {young.he} is.` },
        bring: { say: `"Bring the box. You're coming with me."`, if: (s) => s.x.him === 'in' && s.x.cap !== 'with', hint: `You'd have all the light that you could want. {young.He}'d see where you were going.`, does: [new Keeps('kid', 'with'), new Moves('light', 60), (s) => { const p = P_(s), n = far(p, 'cellar'); p.x.at = 'cellar'; p.pass(n); tells(p, 'young'); }], ends: `{young.He} carries it in front of {young.him} in both hands with three of them lit, and people get out of the way, as they would for a priest. "Who lives there?" says {young}, when you stop. You say that it's a friend. {young.He} looks at the bolt.` },
        buy: { say: `Buy one.`, hint: `You'd go to the back of the line, like anybody.`, does: [new Moves('light', 34), new Keeps('kid', 'staff')], ends: `"That's a dollar," says {young}. You say that you're [tie:kin? family|a friend]. {young.He} thinks about it. "It's still dark," {young.he} says.` },
      },
    },

    // -------------------------------------------------------------- what's in the way
    train: {
      words: `There's a train on the viaduct, between two stations, with all of its doors shut. You can see matches going on and off in the windows. There are four hundred people up there. At the bottom of the ladder there's a guard with no lamp, who was told that it'd be a minute. That was at 9.34.`,
      noise: 'crowd',
      answers: {
        lead: { say: `Go up with your light, and walk them down.`, if: (s) => P_(s).g('light') >= 20 || s.x.him === 'with', hint: `It'd take half an hour, and most of what you've got to see by. [him:with? He's good with a line of people.|]`, does: [new Passes(), new Moves('light', -26), new Moves('street', -20), new Name('honour', 4), new Logs(`Four hundred people walked home along a viaduct behind you.`)], ends: `[him:with? {prisoner} gets them into a line. He won't have any pushing. He goes back for a woman's shoe, and at the bottom he counts them, and it's four hundred and six.|They come down backwards, one hand each on the next one's shoulder, and nobody says anything until they're on the ground, and then all four hundred of them say it at once. A man kisses you. He still has his ticket in his mouth.]` },
        shout: { say: `Shout up which end the ladder is.`, hint: `Somebody up there will have some sense.`, why: 'Your presence, and how far your voice carries.', goes: [
          { odds: by('presence', 0.4), does: [new Moves('street', -9)], ends: `"WHICH END?" shouts somebody. "THE OTHER END," you shout. You can see the matches begin to go along the train, from window to window, the right way.` },
          { does: [new Moves('street', 3)], ends: `They shout something back. You think that it was thank you.` },
        ] },
        on: { say: `Somebody will come for them.`, hint: `That's what they've been told as well.`, does: [new Moves('street', 5)], ends: `You can hear them for three streets. They've started singing, and it isn't a hymn.` },
      },
    },
    crossing: {
      words: `Six streets come together here, and there isn't a light on any of them. {cop.name} is standing in the middle with a torch in each hand. {cop.He} has been doing it since it went, and there's a bus on one side of {cop.him} and a hearse on the other. [him:with? {cop.He} swings one of the torches round, and it goes across your knees and {prisoner}'s.|{cop.He} swings one of the torches round, and stops it on you.]`,
      says: { who: 'cop', t: `You. Do the other corner.` }, who: 'cop', mood: 'wary', noise: 'horn',
      answers: {
        do: { say: `Take one of the torches.`, hint: `Half an hour. {cop.He}'d know you again, and {cop.he}'d be looking the other way when {cop.he} did.`, does: [new Passes(), new Gets('torch'), new Moves('light', 36), new Moves('street', -8), new Heat(-5), new Keeps('copis', 'friend'), new Esteem('cop', 'v2_dark_corner', 9)], ends: `You find that you're good at it. You put your hand up, and a bus stops. [him:with? {prisoner} does the third corner, with a rolled-up newspaper, and thanks every car.|Nobody has done what you told them to so fast in your life.] When you go, {cop} tells you to keep the torch, and doesn't look at [him:with? {prisoner}|anybody].` },
        busy: { say: `"I've got somewhere to be."`, hint: `{cop.He}'d remember that you said it. [him:with? {cop.He}'d have a look at who was with you.|]`, does: [new Heat(3), new Moves('street', 3)], ends: `"At this hour?" says {cop}. {cop.He} puts the light in your face, and holds it there for as long as it takes a truck to go by.` },
      },
    },
    ninth: {
      words: `There's a building with nine floors, and somebody's sitting on the bottom step with {rival.his} head in {rival.his} hands. {rival.His} mother's on the ninth. She's {mum.age}, she doesn't do stairs, and the lift's between the sixth and the seventh. {rival.He} has been up twice. It takes two, and a chair.\n\nThen {rival.he} looks up, and it's {rival.name}, of {rival.outfit}, and {rival.he} sees that it's you.`,
      says: { who: 'rival', t: `It would have to be.` }, who: 'rival', mood: 'wary',
      answers: {
        carry: { say: `Take the other end of the chair.`, hint: `It's an hour, and eighteen flights. Neither of you would ever be able to mention it.`, does: [new Passes(2), new Owes('rival', 'v2_dark_ninth', 26), new Esteem('mum', 'v2_dark_ninth_mum', 16), new Moves('street', -10), new Name('honour', 3), new Health('you', -3), new Logs(`You carried {rival}'s mother down nine floors.`)], ends: `She has put her hat on. She tells you about {rival} on every landing: the bicycle, the nuns, the time with the paste. {rival} doesn't say one word from the ninth floor to the street. "What a nice [a man? man|woman]," she says, at the bottom. "Is this the one you're always talking about?"` },
        please: { say: `"Say please."`, hint: `You'd do it, too. You'd just like to hear it first.`, does: [new Passes(2), new Owes('rival', 'v2_dark_ninth', 14), new Slight('rival', 'v2_dark_please', 12), new Moves('street', -8), new Name('cunning', 2)], ends: `It takes {rival.him} as long as it would have taken to get her down to the seventh. {mum} has heard it from up there. The stairs carry. "I should think so," she says.` },
        past: { say: `"Good night, {rival}."`, hint: `{rival.He}'d do the same. {rival.He} knows that {rival.he} would.`, does: [new Slight('rival', 'v2_dark_past', 14)], ends: `{rival.He} doesn't say anything. When you look back from the corner {rival.he} has got up, and is taking {rival.his} jacket off to go up again.` },
      },
    },
    plate: {
      words: `Somebody has been behind you for four streets, and it's {neighbour}, out of breath, with a plate in both hands and a cloth over it. You went without eating. Your chair's empty and everybody has noticed. {neighbour.He} isn't going back without the plate, and {neighbour.he} isn't letting you walk about {cellar.hood} by yourself in this, either.`,
      says: { who: 'neighbour', t: `It's the veal. Who do you know around here?` }, who: 'neighbour', mood: 'easy',
      answers: {
        eat: { say: `Sit down on the kerb and eat it. All of it.`, hint: `Half an hour, and then {neighbour.he}'d go home happy.`, does: [new Passes(), new Bond('neighbour', 'v2_dark_plate', 8)], ends: `{neighbour.He} watches every mouthful. When you've done {neighbour.he} takes the plate back, and tells you to be careful, and goes off down the middle of the street to tell everybody that you've eaten.` },
        two: { say: `"Leave me the plate. It's for a friend."`, hint: `{neighbour.He}'d understand that. {neighbour.He}'d understand it all over {you.hood} by breakfast.`, does: [new Keeps('plate', 'yes'), (s) => moveSentiment(s.w, s.you.hood, s.you.outfitId, 2, 0)], ends: `"A friend," says {neighbour}. {neighbour.He} goes the colour that people go, even in the dark you can tell. "There's two forks," {neighbour.he} says. "I always bring two."` },
        come: { say: `"Come on, then. You'd better see."`, hint: `{neighbour.He}'s somebody who has known you all your life. {neighbour.He} talks.`, does: [(s) => tells(P_(s), 'neighbour'), new Bond('neighbour', 'v2_dark_trusted', 14), new Keeps('plate', 'yes')], ends: `You tell {neighbour.him} on the way. {neighbour.He} only asks one question, which is what he's been having for breakfast.` },
      },
    },
    window: {
      words: `There's one light in the whole street, and it's a bulb in the hatch of an ice-cream van, running off the battery. The line goes round the corner. It'll all be soup by two o'clock, so nobody's being charged. You've got to the front before you see who it is.\n\nIt's {witness.name}. You've seen {witness.him} once before, in a clean shirt, across a courtroom. {witness.He} has seen you, too. You were sitting with {captain}'s people. {witness.He} looks at your hands, to see where they are, and then {witness.he} says what {witness.he} always says.`,
      says: { who: 'witness', t: `What'll it be?` }, who: 'witness', mood: 'wary',
      answers: {
        straw: { say: `"Strawberry."`, hint: `Somebody said that to {witness.him} once.`, does: [new Gets('tub'), new To('scoop')], ends: `The scoop stops. {witness.He} looks at you for so long that a child behind you says "excuse me". "That's what the other one had," says {witness}.` },
        two: { say: `"Two. One's for a friend."`, hint: `You could carry it across the city. It wouldn't thank you for it.`, does: [new Gets('tub'), new Moves('street', -3)], ends: `{witness.He} doesn't ask what sort of friend. {witness.He} gives you two tubs and one spoon. Yours is gone before the corner. You go quite fast after that, with the other one held out in front of you.` },
        on: { say: `Put your hands where they can be seen, and go.`, hint: `{witness.He} has had enough of people like you to last {witness.him}.`, does: [new Moves('street', -2)], ends: `You hold them up, both of them, open. {witness} nods. {witness.He} waits until you've crossed the road before {witness.he} asks the next one what it'll be.` },
      },
    },
    scoop: {
      words: [
        [(s) => P_(s).seen('scoop:else') || P_(s).seen('scoop:where'), `{witness.He} does eleven children and a policeman, and comes back to you. There's about an inch left in the strawberry.`],
        `"In the spring," says {witness}. "He stood in the line behind six children. He had his hand in his coat. I've been looking at people through this window for twenty-two years, and I knew what he was, and I'd got the scoop in my hand, and what do you say? I said what'll it be." {witness.He} wipes the counter. "And he said strawberry. He paid. He said thank you. I went and told them everything that afternoon, because I thought, there'll be another one, and he might not like ice cream."`,
      ],
      says: { who: 'witness', t: [[(s) => P_(s).seen('scoop:else') || P_(s).seen('scoop:where'), `Anything else?`], `Is he all right?`] }, who: 'witness', mood: 'uneasy',
      answers: {
        else: { say: `"And was there another one?"`, once: true, hint: `There's a line. You'd have to wait while {witness.he} did some of it.`, does: [new Passes(), new Keeps('second', 'yes'), new To('scoop'), (s) => { P_(s).note(`Somebody else went to the van, after the trial, with a hand in {captain.his} coat. {captain.He} had a vanilla, in a tub, and sat in the car and ate it.`); }], ends: `"The week after," says {witness}. "Older. {captain.His} coat done up, in that heat, and a hand in it. {captain.He} stood there while a girl in front couldn't make up her mind. I said what'll it be. {captain.He} looked at me for I don't know how long." {witness.He} shakes {witness.his} head. "Vanilla. In a tub. {captain.He} sat over there in the car and ate it, and went off with the spoon."` },
        where: { say: `"Where do you go from here?"`, once: true, hint: `It's only a question. {witness.He} might think that it was another sort.`, does: [new Keeps('van', 'yes'), new To('scoop'), (s) => { P_(s).note(`{witness.name} keeps the van on the other side of the river, and goes home over the Palisade Bridge at about half past three.`); }], ends: `{witness.He} thinks about whether to tell you. "Over the Palisade," {witness.he} says. "I've a yard on the other side. They've got their lights on, over there. I'll go when it's empty, half past three. There'll be nothing in the back by then but the smell."` },
        right: { say: `"He's all right."`, hint: `{witness.He} has been wondering since the spring.`, does: [new Moves('street', -4), new Bond('witness', 'v2_dark_right', 8)], ends: `"Good," says {witness}. {witness.He} finds that the counter wants wiping again. "Tell him it's from the bottom. The bottom's the best." And then, to somebody about three feet high: "What'll it be?"` },
      },
    },

    // -------------------------------------------------------------- the cellar
    bolt: {
      words: [
        ['wants:radio', `There are thirty people sitting on the pavement outside {cellar.name}, with candles, round a grating. It's the only radio in the street that runs on batteries, and whoever's down there has turned it up so that they can all hear. They call him the Professor. When there's music he tells them the bits that they've missed. The tunnels are shut, he says, because there's no air in them, and it's only the Palisade Bridge. Nobody has asked what he's doing in there.\n\nThen he sees your shoes.`],
        ['wants:word', `The door isn't bolted. You'd taken his word for it. You push it, and hold up your light, and he's sitting on the cot with his shoes on and his hat on his knees, facing you, four steps from the street. He's been there since 9.34. He could have gone anywhere.`],
        `You draw the bolt, and it's louder than you'd remembered. There's nothing in there at all, and you can't hear anybody breathe. He's right at the back, against the wall. He had his hands over his eyes for some reason, and he takes them down.\n\nHe thinks that he knows why you've come in the middle of the night, without a light on anywhere.`,
      ],
      says: { who: 'prisoner', t: [['wants:radio', `It's everybody! It's as far as Canada!`], ['wants:word', `I thought it was the bulb.`], `Is it now? Only, could it be outside?`] }, who: 'prisoner', mood: (s) => (s.x.wants === 'nothing' ? 'afraid' : 'easy'), noise: 'knock',
      answers: {
        out: { say: `"Get your hat. You're coming with me."`, hint: `He'd be out in the dark with everybody else. It's the one night that he could be.`, does: [new Keeps('him', 'with'), new Moves('street', -2), (s) => { if (s.x.wants === 'radio') s.x.crowd = 'yes'; }], ends: `[wants:radio? He hands the radio up through the grating, and somebody's grandmother takes it in her lap. They give him a round of applause when he comes out. He doesn't know where to look.|He folds the blanket first. On the top step he stops, and you think that he has changed his mind, and he's only looking up.]` },
        tub: { say: `Give him the ice cream.`, needs: 'tub', hint: `It's still got a shape. He'd want to know where you found one.`, does: [new Uses('tub'), new Keeps('him', 'with'), new Keeps('ate', 'yes'), new Bond('prisoner', 'v2_dark_tub', 22), new Learns('prisoner', 'nerve', 1)], ends: `He holds it up to the light. He looks at the colour. "Where is he?" says {prisoner}. You say that {witness.he}'s giving it away, two miles from here, and that {witness.he} asked if he was all right. He eats it standing up, with his back to you. It takes him some time, for a small one. Then he gets his hat.` },
        stay: { say: `"Stay there. I'll be back before it's light."`, hint: `He'd believe you. [wants:word? He'd stay, too, whatever happened.|There's a bolt on the door.]`, does: [new Keeps('told', 'stay'), new Moves('light', -10), new Logs(`You told {prisoner} that you'd be back before it was light.`)], ends: `You leave him a candle. "Take your time," he says. He says it so nicely that you've gone two streets before you think of what he meant.` },
      },
    },
    smell: {
      words: `[wants:word? He's where you left him, with his hat on his knees.|You draw the bolt.] There's a smell that wasn't there before, and it's coming from the other side of the wall. He's put the wet towel along the bottom of the door, folded, with the edges straight.`,
      says: { who: 'prisoner', t: `You did say before it was light.` }, who: 'prisoner', mood: 'easy',
      answers: {
        out: { say: `"Out. Now. Leave the blanket."`, hint: `He'd want to fold it.`, does: [new Keeps('him', 'with')], ends: `He leaves it. It's the first thing that you've seen him leave. He asks you, on the steps, if you think that they'll mind about the wall.` },
        tub: { say: `Give him what's left of the ice cream.`, needs: 'tub', hint: `You could drink it, by now.`, does: [new Uses('tub'), new Keeps('him', 'with'), new Keeps('ate', 'yes'), new Bond('prisoner', 'v2_dark_tub', 18)], ends: `He drinks it on the steps, in one. "Strawberry," he says. He has some on his chin. He wants to know if {witness} is keeping well.` },
      },
    },

    // -------------------------------------------------------------- outside, with him beside you
    kitchen: {
      words: `{mourner} has a candle in one hand and the door in the other. [knew:done? {mourner.He}'s in black. {mourner.He} looks at you first, to see who's come at this hour, and then {mourner.he} holds the candle up to who's behind you.|{mourner.He} looks at him for as long as it takes the wax to get to {mourner.his} thumb.] Then {mourner.he} hits him. It's an open hand, and {mourner.he} has to reach up. Then {mourner.he} does what {mourner.he} has always done, which is to tell him that he's thin.\n\nThere are two plates out already. He can't take his eyes off the table.`,
      says: { who: 'mourner', t: `Wipe your feet, the both of you.` }, who: 'mourner', mood: 'grief',
      answers: {
        leave: { say: `Leave him there.`, hint: `{captain} has looked here. {captain.He} looked under the bed. Nobody looks in the same place twice.`, does: [new Ends('mother')] },
        eat: { say: `"Ten minutes."`, hint: `It'd be half an hour. You've got a mother of your own, or you had.`, does: [new Passes(), new Bond('mourner', 'v2_dark_ten', 20), new Bond('prisoner', 'v2_dark_ten', 14), (s) => tells(P_(s), 'mourner')], ends: `He has two plates of it, and what's left on yours. {mourner} doesn't ask where he's been. {mourner.He} asks who's been doing his collars. When he gets up {mourner.he} puts something in his pocket, wrapped in a napkin, and does the button up over it.` },
      },
    },
    again: {
      words: `The bulb has nearly gone. {witness} has pulled the hatch halfway down, and {witness.he}'s wiping the counter, and {witness.he} hears two people stop at the window. {witness.He} says it without looking up, the way that {witness.he} has said it for twenty-two years.\n\nNobody answers. {prisoner} has taken his hat off. He has got his hand in his coat, because that's where it goes when he's nervous, and he sees it there, and takes it out, and doesn't know what to do with it.`,
      says: { who: 'witness', t: `What'll it be?` }, who: 'prisoner', mood: 'afraid',
      answers: {
        say: { say: `"Go on. Tell {witness.him}."`, hint: `He knows what to say. He's said it before.`, does: [new Ends('van')] },
        lift: { say: `"He'd like a lift."`, hint: `It's a long way of not saying something.`, does: [new Keeps('lift', 'yes'), new Ends('van')] },
      },
    },
    bridge: {
      words: `They're walking home over the Palisade Bridge, eleven across, with their shoes in their hands. Nobody's in charge of it, and everybody's keeping to the right. There isn't a light on the whole length of it. At the other end there's another state, and every window's lit, all the way up the cliff, like a shop.\n\n{prisoner} has never been over there. He's {prisoner.age}, and he's never had any reason. He stands and lets eighty people go by, because he doesn't like to push in.`,
      says: { who: 'prisoner', t: `What do they eat?` }, who: 'prisoner', mood: 'uneasy', noise: 'water',
      answers: {
        go: { say: `"Same as here. Keep to the right."`, hint: `He'd be over by the time that it was light.`, does: [new Ends('bridge')] },
        fare: { say: `Give him {fare}, and your hat.`, cost: 'fare', booked: 'somebody\'s fare, one way', hint: `He's got a cellar's worth of beard and no luggage.`, does: [new Keeps('hat', 'yes'), new Bond('prisoner', 'v2_dark_fare', 12), new Ends('bridge')] },
        push: { say: `Get in front of somebody, and hold a place for him.`, hint: `Somebody has to, or he'd be there until it got light.`, does: [new Keeps('push', 'yes'), new Ends('bridge')] },
      },
    },

    // -------------------------------------------------------------- the captain, with the candle
    candle: {
      at: [0, 15], now: true, again: true, if: (s) => s.x.cap === 'coming' && ['with', 'found', 'line'].includes(String(s.x.him)), noise: 'match',
      words: [
        ['asked:yes', `The candle's an inch shorter. {captain} has heard all of it: the six children, and the window, and what he'd asked for. {captain.He} doesn't laugh. {captain.He} says "strawberry" to {captain.self}, and then {captain.he} says "nine years", and it's plain that {captain.he} can't get the one to go into the other.`],
        [(s) => scene(P_(s)) === 'kitchen', `There's a candle on the kitchen table, and a cake, and {captain} with a fork. It's Wednesday. {captain.He} has come every Wednesday since you told {captain.him} that it was done, with an envelope, and stopped for something to eat. {mourner} has {mourner.his} back to the door. {captain} hasn't.\n\nThe fork stays where it is. "Good evening," says {prisoner}, who was properly brought up.`],
        [(s) => scene(P_(s)) === 'cellar' && s.x.him === 'in', `You tell {captain} that there's somebody whom {captain.he} ought to see, and you open the door, and stand out of the way. {captain} holds up {captain.his} candle. {prisoner} gets to his feet. He'd have offered {captain.him} the chair, if there'd been one.`],
        [(s) => scene(P_(s)) === 'cellar', `There's a light under the door, and it isn't yours. {captain}'s sitting on the cot and {prisoner}'s on the box, with a candle on the floor between them. They aren't saying anything. They might be waiting for the same dentist. [knew:love? {captain} has put a tie on, and there's a peach on the blanket, in a paper bag.|{captain} has got {captain.his} coat on, and it's done up to the neck.]`],
        [(s) => s.x.him === 'found' && P_(s).g('sky') > 45, `The first that you see of them is the candle. {captain}'s holding it, and with the other hand {captain.he}'s got {prisoner} by the collar, and they're both black from head to foot. There was smoke coming under the door, {captain} says. {captain.He} couldn't leave him in there. He'd have burned.\n\nYou say that {captain.he} was going to kill him. "That's different," says {captain}.`],
        ['him:found', `The first that you see of them is the candle. {captain}'s holding it, and with the other hand {captain.he}'s got {prisoner} by the sleeve, the way that you'd bring a child home who had been at your apples. {captain.He}'d only looked in to see that your friend was all right. [knew:love? {captain.He} has put a tie on for it.|]`],
        ['him:line', `One of the people in the row in front of {shop.name} hasn't got a candle. He walked here from {cellar.hood}, because he'd heard that they were breaking shops, and he thought that you'd be short. {captain} is going along the row with a match, giving everybody a light. {captain.He} gets to the end of it. {captain.He} holds the match there until it burns {captain.him}.`],
        `Somebody's coming up the middle of the street with a candle, saying good evening to people. It's {captain}. {captain.He} has been looking for you since midnight. {captain.He} thought that something might have happened to you. {captain.He} holds the candle up, to see that you're in one piece, and then {captain.he} moves it about a foot to the left.`,
      ],
      says: { who: 'captain', t: [
        ['asked:yes', `So what do I tell {accused}?`],
        [(s) => s.x.knew === 'done' && s.x.last === 'sorry', `You said that he was sorry. I had it put on a card.`],
        [(s) => s.x.knew === 'done' && s.x.last === 'who', `He's put on weight. Everybody's cried over him, and he's put on weight.`],
        [(s) => s.x.knew === 'done', `You sat there and told me that it was done. That's two of you who've told me that.`],
        ['knew:truth', `I didn't hear you, that time. I've been not hearing it for weeks.`],
        ['knew:hungry', `I said to myself, nobody's as hungry as that.`],
        `I brought your friend a peach. Why didn't you tell me?`,
      ] }, who: 'captain', mood: 'grief',
      answers: {
        flavour: { say: `"What flavour did you have?"`, if: 'second:yes', hint: `There's a flat little wooden spoon sticking out of {captain.his} top pocket. It's been there since the spring.`, noise: 'heart', does: [met, new Keeps('cap', 'met'), new To('spoon')], ends: `{captain} has been saying something, and {captain.he} stops in the middle of it.` },
        queue: { say: `"Ask him what he said at the window."`, once: true, hint: `{captain} has never heard that part. It might make it better, and it might make it worse.`, why: 'How fond of you {captain} is, and what sort of night it has been.', goes: [
          { odds: (s) => Math.max(0.15, Math.min(0.88, 0.34 + fond(P_(s)) * 0.006 + (s.x.ate === 'yes' ? 0.14 : 0) + (P_(s).g('street') < 40 ? 0.12 : 0) + (scene(P_(s)) === 'kitchen' ? 0.15 : 0))), does: [met, new Keeps('how', 'fingers'), new Keeps('cap', 'met'), new Ends((s) => (s.x.at === 'mother' ? 'mother' : 'dark'))] },
          { does: [met, new Keeps('asked', 'yes'), new To('candle')] },
        ] },
        blow: { say: `Blow the candle out.`, hint: `It's the only one there is.`, noise: 'match', does: [met, new Keeps('cap', 'met'), new To('matches')] },
        front: { say: `Stand in front of him.`, hint: `{captain.He}'d have to move you. {captain.He} has moved bigger people.`, why: 'Your nerve.', goes: [
          { odds: by('nerve', 0.36), does: [met, new Keeps('cap', 'met'), new Keeps('him', 'with'), new Slight('captain', 'v2_dark_front', 14), new Dread('captain', 'v2_dark_front', 6)], ends: `{captain} looks at you until the wax runs over {captain.his} fingers. Then {captain.he} gives you the candle, and turns round, and goes off up the street without one. You can hear {captain.him} walk into something, and not say anything about it.` },
          { does: [met, new Keeps('cap', 'met'), new Health('you', -8), new To('matches')], ends: `{captain.He} moves you. It isn't difficult: {captain.he} has been moving people all {captain.his} life. The candle goes over, and that's the end of the light.` },
        ] },
        given: { say: `"Do what you said, then."`, hint: `{captain.He} was right in the spring, and {captain.he}'s right now.`, hard: true, sure: 'He\'d hear you say it. Say it?', does: [met, new Keeps('cap', 'met'), new Ends('given')] },
      },
    },
    matches: {
      words: `It's as dark as the inside of a hat. Nobody moves. Then you can hear {captain} feeling for {captain.his} matches. They're in {captain.his} left-hand pocket. They've been in {captain.his} left-hand pocket for as long as you've known {captain.him}, and {captain.he}'s going through the right one, slowly, and then {captain.he} goes through it again.\n\n{prisoner} hasn't understood. You can hear him not understanding.`,
      says: { who: 'prisoner', t: `Is everybody all right?` },
      answers: {
        door: { say: `"{prisoner}. Go for a walk."`, hint: `He can take a hint, if it's given to him slowly.`, does: [new Keeps('how', 'walk'), new Ends('dark')] },
        push: { say: `Find him, and push.`, hint: `You'd want to be sure that you'd got the right one.`, noise: 'shut', does: [new Keeps('how', 'other'), new Ends('dark')] },
        cough: { say: `Start talking about the weather, loudly.`, hint: `Somebody would have to be deaf not to use it.`, does: [new Keeps('how', 'weather'), new Ends('dark')] },
      },
    },
    spoon: {
      words: `{captain} puts {captain.his} hand up to {captain.his} top pocket, and feels what's in it, and leaves the hand there. "It was hot," {captain.he} says. "There was a line. There was a girl in front of me who couldn't make up her mind. I had it in my hand the whole time. And then she'd gone, and {witness.he} looked at me and said, what'll it be?"\n\nYou ask what {captain.he} said.`,
      says: { who: 'captain', t: `Vanilla.` }, who: 'captain', mood: 'grief',
      answers: {
        nobody: { say: `"Nobody's ever going to hear that from me."`, hint: `{captain.He}'d never forget it, and {captain.he}'d never mention it.`, does: [new Keeps('deal', 'kept'), new Bond('captain', 'v2_dark_vanilla', 30), new Ends('vanilla')] },
        tell: { say: `"You'll have to tell {accused}."`, hint: `{accused} has got nine years for it. {accused.He} might like to know what it was over.`, does: [new Keeps('deal', 'tell'), new Esteem('captain', 'v2_dark_vanilla', 18), new Name('honour', 6), new Ends('vanilla')] },
        two: { say: `"That makes two of you, then."`, hint: `Somebody might laugh. It'd be a risk.`, does: [new Keeps('deal', 'joke'), new Bond('captain', 'v2_dark_vanilla', 22), new Bond('prisoner', 'v2_dark_vanilla', 16), new Ends('vanilla')] },
      },
    },
  },
  ends: {
    van: { word: 'Strawberry', good: true, home: 'Go and see what\'s left', words: `[lift:yes? {witness} holds the bulb out as far as the wire goes. "I know what he'd like," {witness.he} says.|"Strawberry," says {prisoner}.]\n\nThere isn't any. There's the empty freezer, and it's big enough if he keeps his knees up, and it still smells of all of them. {witness} shuts the lid on him as gently as you'd shut a piano. At half past three an ice-cream van goes over the Palisade Bridge in the pitch dark with its bell going, because {witness} has forgotten how you turn it off, and eleven hundred people get out of the way for it.`,
      does: [across, (s) => { for (const [a, b] of [['witness', 'prisoner'], ['prisoner', 'witness']]) if (s.p(a) && s.p(b)) remember(s.w, s.n(a), s.n(b), { kind: 'debt', act: 'v2_dark_strawberry', w: 34 }); }, new Owes('prisoner', 'v2_dark_out', 34), new Name('honour', 5), (s) => tells(P_(s), 'witness'), (s) => morning(P_(s))] },
    vanilla: { word: 'Vanilla', good: true, home: 'Go home', words: `"Vanilla?" says {prisoner}. He can't help it. "In a tub?"\n\n[deal:joke? It's {captain} who starts. It's a terrible noise, like somebody moving a wardrobe, and it's some time before you can tell that it's laughing.|{captain} looks at him for a while, and then {captain.he} takes the spoon out, and looks at that, and puts it back.] {captain.He} drives him to the bridge {captain.self}, with the lamps off, and stops for every single person who's crossing. "I never saw him," {captain.he} says, when {captain.he} gets back. "It was dark."`,
      does: [across, new Owes('prisoner', 'v2_dark_out', 30), new Name('cunning', 6), (s) => tells(P_(s), 'captain'), (s) => morning(P_(s))] },
    bridge: { word: 'Over the bridge', good: true, home: 'Go home', words: `[push:yes? You go in front of a man with a pram, and stand there with your arms out. "This one's with me," you say. He says "thank you" to the pram.|He gets in at last, behind a woman with a birdcage.] [hat:yes? He has got your hat on. It comes down over his ears, and he says that it's a very good fit.|] You can follow him by the way that he stops to let people past. About halfway over he turns round and waves, to somebody else, by mistake. Then the lit-up side has got him.`,
      does: [across, new Owes('prisoner', 'v2_dark_out', 28), new Name('honour', 3), (s) => morning(P_(s))] },
    dark: { word: 'It was dark', good: true, home: 'Go home', words: [
      ['how:fingers', `"Strawberry," says {captain}. {captain.He} doesn't say anything else for so long that you can hear the wick. Then {captain.he} licks two fingers and puts the candle out {captain.self}. "I can't see a thing in here," says {captain}. "Anybody could be in here.\n\nIt takes {captain.him} four matches to get it lit again. {captain.He} breaks the first two. By the fourth there are only two of you, and {captain.he} looks at the place where there'd been three. "It was dark," {captain.he} says. {captain.He}'s trying it, to see how it'll sound.`],
      ['how:other', `You find somebody, and push. "Other one," says {captain}.\n\nIt takes {captain} four matches. {captain.He} breaks the first two. By the fourth there are only two of you, and {captain.he} looks at the place where there'd been three. "It was dark," {captain.he} says. {captain.He}'s trying it, to see how it'll sound.`],
      ['how:weather', `You've never had so much to say about the humidity. Somebody goes past you on tiptoe, and says "excuse me".\n\nIt takes {captain} four matches. {captain.He} breaks the first two. By the fourth there are only two of you, and {captain.he} looks at the place where there'd been three. "It was dark," {captain.he} says. {captain.He}'s trying it, to see how it'll sound.`],
      `"At this time of night?" says {prisoner}. Then he says "Oh." Then he says good night to everybody, one at a time, and shuts the door behind him so as not to let the heat in.\n\nIt takes {captain} four matches. {captain.He} breaks the first two. By the fourth there are only two of you, and {captain.he} looks at the place where there'd been three. "It was dark," {captain.he} says. {captain.He}'s trying it, to see how it'll sound.`,
    ],
      does: [across, new Bond('captain', 'v2_dark_matches', 16), new Owes('prisoner', 'v2_dark_out', 28), new Name('cunning', 3), (s) => tells(P_(s), 'captain'), (s) => morning(P_(s))] },
    mother: { word: 'Ten minutes', good: true, home: 'Go home', words: `[met:yes? {mourner} has turned round. {mourner.He} looks at him, and at {captain}, and at the cake. Then {mourner.he} goes to the drawer, and takes out every one of the envelopes, and puts them down in front of {captain} one at a time. They've never been opened. "There's your money," {mourner.he} says. {captain.He} can't do it in somebody's kitchen. {captain.He} finishes what's on the plate, because it would be rude not to, and goes home.|He's asleep at the table before you've got to the door, with his cheek on his hand. {mourner} puts a coat round him. {mourner.He}'s going to say that he's a lodger. {mourner.He} has already thought of a name for him, and it's worse than his own.]`,
      does: [(s) => { const p = s.p('prisoner'); if (isAlive(p)) p.away = { since: s.w.day, until: s.w.day + 900, why: 'hiding', where: 'the back bedroom' }; }, new Owes('mourner', 'v2_dark_home', 30), new Owes('prisoner', 'v2_dark_out', 24), (s) => tells(P_(s), 'mourner'), (s) => morning(P_(s))] },
    stood: { word: 'First light', home: 'Go home', words: `[stood:crowd? They had the door off in about a minute, when the smoke came. It's grey now, and he's on a chair in the middle of the street with the radio on his knees, and thirty people have just found out what the Professor looks like.|At five it gets grey. You can see your own hands, and then you can see everybody else's, and there's a row of forty people who've been next to one another all night without knowing who they were. {prisoner} is one of them. {captain} is the one next to him. They've had their arms linked since about three.]\n\n{captain} looks at him, in front of everybody, for what must be a minute. Then {captain.he} takes off {captain.his} own hat, and puts it on him, and pulls it down. "Go home," says {captain}. "Whoever you are."`,
      does: [met, (s) => { const p = s.p('prisoner'); if (isAlive(p)) p.away = { since: s.w.day, until: s.w.day + 3650, why: 'hiding', where: 'the other side of the river' }; }, new Esteem('captain', 'v2_dark_hat', 12), new Owes('prisoner', 'v2_dark_out', 26), (s) => { s.x.crowd = 'yes'; tells(P_(s), 'captain'); }, (s) => morning(P_(s))] },
    counted: { word: 'Twenty-six thousand', home: 'Take him home', words: `Nobody came. It wasn't the captain, or the fire, or you.\n\nIt's grey when you draw the bolt. He's sitting on the cot with his hands on his knees. [wants:radio? The batteries went at about two, and after that he'd counted.|He'd counted.] He got to twenty-six thousand seven hundred, he says, and he only lost his place the once, when somebody went by up there singing. "I knew it'd be you," says {prisoner}. "When it was somebody." He'd like to go now, if it's all the same to you. You take him to the end of the bridge, and he doesn't look back to see if you're waving.`,
      does: [across, new Wound('prisoner', 'v2_dark_counted', 14), (s) => morning(P_(s))] },
    smoke: { word: 'The bolt', good: false, home: 'Go home', words: `There's a wall left, and the steps. The firemen got through at about four. One of them has the door against the railings, and he's looking at it, and he slides the bolt across, and back, and across. It works perfectly well.\n\nThere are some lines on the wall, he says, in chalk. Somebody had been keeping count. And there was a towel along the bottom of the door, folded, with the edges straight.`,
      does: [(s) => { s.x.him = 'dead'; }, new Dies('prisoner', 'the smoke', undefined, { place: 'in a cellar' }), new Wound('mourner', 'v2_dark_bolt', 20), new Name('honour', -12), new Heat(8), (s) => { const v = place(s.w, s.x.cellar); if (v) v.closedUntil = s.w.day + 300; }, (s) => morning(P_(s))] },
    given: { word: 'What he said', good: false, home: 'Go home', words: `{prisoner} nods. He says that it's all right. He asks if you'd mind telling [mourner? {mourner}|somebody], and he does up his top button, and he holds the candle for {captain}, because {captain.he} needs both hands.\n\nYou wait at the corner. It isn't as loud as you'd have thought. {captain} comes back by {captain.self} with the candle, still lit, and gives it to you, and you walk along together for some time before either of you says that it's ninety degrees.`,
      does: [(s) => { s.x.him = 'dead'; }, new Dies('prisoner', 'shot', 'captain', { place: 'in the dark' }), new Esteem('captain', 'v2_dark_word', 14), new Name('menace', 5), new Name('honour', -8), new Wound('mourner', 'v2_dark_word', 26), (s) => tells(P_(s), 'captain'), (s) => morning(P_(s))] },
  },
  seats: () => [],
  drawn: (s) => ({
    at: s.x.at, here: hoodOf(s, s.x.at), home: s.you.hood, shophood: hoodOf(s, 'shop'), spothood: hoodOf(s, 'young'), cellarhood: hoodOf(s, 'cellar'), shopkind: place(s.w, s.x.shop)?.kind ?? 'storefront',
    // only what he has seen for himself
    shop: s.seen('shutter') || s.seen('chain') || s.seen('sofa') || s.seen('chairs') || !!s.v.end ? s.x.shopis : 'dark', guard: s.x.guard, him: s.x.him === 'with', cap: s.x.cap === 'with', hour: s.at, street: s.g('street'), sky: s.g('sky'), light: s.has('car') ? 'car' : s.g('light') < 8 ? 'match' : s.has('torch') ? 'torch' : 'candle', wants: s.x.wants, how: s.x.how,
    captain: { id: s.n('captain') }, prisoner: s.x.him === 'with' || s.seen('bolt') || s.seen('candle') || s.v.end ? { id: s.n('prisoner') } : undefined, young: { id: s.n('young') }, neighbour: { id: s.n('neighbour') }, keeper: { id: s.n('keeper') },
  }),
  sense: (s, open) => {
    const take = (...ks: string[]) => ks.find((k) => open.includes(k)) ?? open[open.length - 1], { x } = s;
    if (s.v.beat === 'street') { if (x.him === 'with') return take(...(x.van === 'yes' ? ['tovan'] : []), ...(s.at % 3 === 0 ? ['tomother'] : []), 'tobridge', 'stay'); return take(...(x.shopis === 'quiet' && s.at < 3 && !s.seen('shutter') ? ['toshop'] : []), ...(s.at < 5 ? ['toyoung'] : []), 'tocellar', 'toyoung', 'toshop', 'stay'); }
    return take('car', 'shop', 'doors', 'hire', 'away', 'sit', 'do', 'carry', 'lead', 'straw', ...(x.second === 'yes' ? [] : ['else']), ...(x.van === 'yes' ? [] : ['where']), 'right', 'two', 'tub', 'out', 'evening', 'eat', 'flavour', 'queue', 'blow', 'door', 'nobody', 'say', 'go', 'leave', 'keeper');
  },
  leave: 'Somebody sensible plays the rest of it: the shop first, then the one who\'s waiting, and then the cellar, with a stop for whoever can\'t get past by themselves.',
  arranges: (c) => {
    const { w, rng } = c, you = me(w), mates = Object.values(w.people).filter((p) => ours(w, p) && isAlive(p) && rankValue(p.rank) < rankValue('capo'));
    if (you.outfitId !== null && rng.chance(0.4)) sentiment(w, you.hood, you.outfitId).respect = 40;
    if (!mates.some((p) => isInside(w, p))) { const p = mates.length > 4 ? rng.pick(mates) : undefined; if (p) jail(c, p, 9, 'a truck that wasn\'t theirs'); }
  },
  tune: 'heat', gives: ['met', 'how', 'shopis', 'guard', 'loot', 'kid', 'second', 'deal', 'cot', 'who', 'ate', 'van', 'crowd', 'lad', 'cop'],
  memories: {
    v2_dark_chairs: '{who} knocked on {your} door in the blackout of {yr}, and {you} came down with a chair.',
    v2_dark_gave: '{who} had {you} give away a whole shop in one night, in {yr}.',
    v2_dark_bed: '{who} sent {you} up to bed in the blackout of {yr}. It was only a shop, {who} said.',
    v2_dark_sat: '{who} sat down and ate with everybody in the blackout of {yr}.',
    v2_dark_hired: '{you} came to take {who}\'s shop in {yr}, and got paid for looking after it.',
    v2_dark_left: '{you} held a shutter down with both hands in {yr}, and heard {who} say "Help yourselves".',
    v2_dark_door: '{who} held a door open for {you} in the dark, in {yr}. {you} had something of {who}\'s in both hands.',
    v2_dark_caught: '{who} said good evening to {you} in the doorway of a shop, in {yr}.',
    v2_dark_gave_away: '{who} made {you} give away a hundred and ninety candles, in {yr}, at a dollar each.',
    v2_dark_staff: '{who} told {you} in {yr} that {you} wanted somebody at the other end of the line.',
    v2_dark_corner: '{who} did the other corner for {you}, the night that the lights went out in {yr}.',
    v2_dark_ninth: '{who} had the other end of the chair in {yr}. It was nine floors.',
    v2_dark_ninth_mum: '{who} carried {you} down nine floors in a chair, in {yr}, and was told about the paste.',
    v2_dark_please: '{who} made {you} say please, on the stairs, in {yr}.',
    v2_dark_past: '{who} said good night to {you} in {yr}, and left {you} sitting on the step.',
    v2_dark_plate: '{who} ate all of the veal, on a kerb, in {yr}, while {you} watched.',
    v2_dark_trusted: '{who} told {you} something in the dark in {yr}, on the way to a cellar.',
    v2_dark_right: '{who} told {you} in {yr} that he was all right.',
    v2_dark_tub: '{who} brought {you} a strawberry ice cream across the whole of the city in {yr}.',
    v2_dark_ten: '{who} gave {you} ten minutes, in {yr}, and it was half an hour.',
    v2_dark_fare: '{who} gave {you} a hat and the fare, at the end of a bridge, in {yr}.',
    v2_dark_front: '{who} stood in front of him in {yr}, and {you} would have had to move {who}.',
    v2_dark_vanilla: '{who} asked {you} what flavour {you} had, in the dark, in {yr}.',
    v2_dark_strawberry: '{you} and {who} met at a window, twice.',
    v2_dark_out: '{who} got {you} out of the city on the night that the lights went out, in {yr}.',
    v2_dark_matches: 'It took {you} four matches, once, in {yr}. {who} was there.',
    v2_dark_home: '{who} brought him home in the dark in {yr}, and {you} put another plate out.',
    v2_dark_hat: '{you} pulled {your} own hat down over somebody\'s ears in {yr}, for {who}.',
    v2_dark_counted: '{you} counted to twenty-six thousand in the dark, in {yr}, and {who} didn\'t come.',
    v2_dark_bolt: '{who} knew whose hand had shut the bolt, in {yr}.',
    v2_dark_word: '{who} said "Do what you said, then," in {yr}.',
  },
});
