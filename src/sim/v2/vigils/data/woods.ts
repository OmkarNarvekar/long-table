// The woods at Alder Falls. Sixty of the most feared people in the country have come to a house upstate to eat steak, and at twenty to one
// somebody at the window sees a trooper writing down the numbers of their cars. It's four hours until dark. There's a real map: nine places,
// each next to a few of the others, and a line of troopers that goes through them by the clock (`LINE`). Where they've already looked they
// don't look again, and that's the thing to work out. A step alone is ten minutes, and a step with an old man on your arm is twenty.
//
// Or he can sit down again and finish his lunch, because nobody has a paper that says they may come in. That's an afternoon too (`fork` to `last`).
// Whoever gets away without his coat hasn't got away: it has his name in it (`x.coat`, and `settle`).
//
// Who is with him is in `oldAt`, `firstAt` and `treeAt`: the old man, whoever would have been king today, and somebody up a tree.
import '../../../cards/family/card';
import { Bond, Dread, Esteem, Health, Heat, Marker, Name, Owes, Shame, Slight, Standing } from '../../../cards/results';
import type { Stage } from '../../../cards/stage';
import type { Cast } from '../../../director';
import { atOdds, Close, RING } from '../../../directors/close';
import { Later, PersonPart } from '../../../directors/parts';
import { FIRST } from '../../../data/names';
import { isTaken } from '../../../data/realnames';
import { marry } from '../../../gen';
import { age, hatred, type Ctx } from '../../../world';
import { ensureEras } from '../../../eras';
import { me, mine, type Person, type World } from '../../kit';
import { arrival, by } from '../../scenes/cast';
import { Dies } from '../../scenes/results';
import { Ends, Gets, Keeps, Moves, Passes, Tally, To, Uses, Vigil, type Play, type VigilAnswer } from '../kit';

// ---------------------------------------------------------------- who was asked to lunch

const big = (w: World, p: Person) => { const o = p.outfitId === null ? undefined : w.outfits[p.outfitId]; return !!o && o.dissolved === undefined && !o.small; };
const ranking = (p: Person) => ['boss', 'underboss', 'consigliere', 'capo'].includes(p.rank);
const same = (p: Person, q: Person | undefined) => !!q && p.outfitId === q.outfitId;
const has = (p: Person, ...t: string[]) => t.some((k) => p.traits.includes(k));
/** What there is between that one's outfit and the player's, and between the two of them. */
const sore = (w: World, p: Person) => hatred(w, p.id, me(w).id) + ((mine(w)?.grudges?.[p.outfitId ?? -1] ?? 0) + (w.outfits[p.outfitId ?? -1]?.grudges?.[me(w).outfitId ?? -1] ?? 0)) / 4;
/** Four real people with chairs of their own at that table. The story casts them, and brings them here by the same names. */
export const GUESTS = {
  first: new PersonPart({ life: true, age: [30, 92], also: (p, { w }) => big(w, p) && p.rank === 'boss' && !same(p, me(w)), better: (p, { w }) => 1 + sore(w, p) ** 2 / 10 }),
  host: new PersonPart({ life: true, age: [34, 88], also: (p, { w }, so) => big(w, p) && ranking(p) && !same(p, me(w)) && !same(p, w.people[Number(so.first)]), better: (p, { w }) => (p.rank === 'boss' || p.rank === 'underboss' ? 6 : 1) * (has(p, 'proud', 'goodhost') ? 3 : 1) * (1 + sore(w, p) / 40) }),
  old: new PersonPart({ life: true, sex: 'm', age: [52, 94], also: (p, { w }, so) => big(w, p) && ranking(p) && !same(p, w.people[Number(so.first)]) && !same(p, w.people[Number(so.host)]), better: (p, { w }) => (same(p, me(w)) ? (p.rank === 'boss' ? 1e9 : 1e5) : 1) * age(w, p) }),
  tree: new PersonPart({ life: true, age: [28, 76], also: (p, { w }, so) => big(w, p) && ranking(p) && !same(p, me(w)) && !['first', 'host', 'old'].some((k) => same(p, w.people[Number(so[k])])), better: (p) => (has(p, 'hotblooded') ? 30 : 1) * (has(p, 'proud') ? 4 : 1) }),
} as const;
/** The state police sergeant at Alder Falls, and his wife, who buys her meat where everybody does. */
/** Somebody who's new, and has no first name that anybody else in it answers to, or the player. The casting office sees to the ones it finds for itself. */
export function unlike(c: Ctx, id: number, x: Cast): number {
  const { people } = c.w, p = people[id], taken = new Set([me(c.w), ...Object.values(x).map((v) => people[Number(v)])].filter((q) => q && q.id !== id).map((q) => q.first)), names = FIRST[p.heritage][p.sex], from = names.indexOf(p.first) + 1;
  if (taken.has(p.first)) p.first = [...names.slice(from), ...names.slice(0, from)].find((n) => !taken.has(n) && n !== p.last && !isTaken(n, p.last)) ?? p.first;
  return id;
}
export function couple(c: Ctx, x: Cast): Cast {
  const him = arrival(c, { role: 'sergeant', heritage: 'anglo', ages: [40, 51], sex: 'm' }), her = arrival(c, { role: 'homemaker', heritage: 'anglo', ages: [38, 49], sex: 'f' }), { people, day } = c.w;
  unlike(c, him, x); unlike(c, her, x); marry(c, people[him], people[her]); for (const id of [him, her]) people[id].away = { since: day, until: day + 420, why: 'lives upstate', where: 'Alder Falls' };
  return { sergeant: him, wife: her };
}

// ---------------------------------------------------------------- the ground

const NEXT: Record<string, readonly string[]> = {
  house: ['barn', 'brook', 'road'], barn: ['house', 'wood', 'field'], brook: ['house', 'wood', 'rail'], wood: ['barn', 'brook', 'field', 'lane'], field: ['barn', 'wood', 'kitchen', 'road'],
  kitchen: ['field', 'lane'], lane: ['wood', 'kitchen', 'rail', 'road'], rail: ['brook', 'lane'], road: ['house', 'field', 'lane'],
};
/** Where the troopers are, by the step. They go over the ground once, in a line, and they're thorough. They're at the halt just before the train is. */
export const LINE = (at: number) => (at < 3 ? 'road' : at < 6 ? 'house' : at < 9 ? 'barn' : at < 13 ? 'wood' : at < 16 ? 'field' : at < 18 ? 'lane' : at < 20 ? 'rail' : at < 22 ? 'brook' : 'road');
const far = (a: string, b: string) => { let ring = [a]; const seen = new Set(ring); for (let n = 0; n < 6; n++) { if (ring.includes(b)) return n; ring = ring.flatMap((k) => NEXT[k]).filter((k) => !seen.has(k)); for (const k of ring) seen.add(k); } return 6; };
const CLOCK = Array.from({ length: 25 }, (_, i) => { const m = 760 + i * 10, h = Math.floor(m / 60); return `${h > 12 ? h - 12 : h}:${String(m % 60).padStart(2, '0')}`; });
const is = (key: string, as: string) => (s: Stage) => s.x[key] === as, isnt = (key: string, as: string) => (s: Stage) => s.x[key] !== as;
const withOld = is('oldAt', 'with'), withFirst = is('firstAt', 'with'), withTree = is('treeAt', 'with');
const at = (from: number, to = 99) => (s: Stage) => (s as Play).at >= from && (s as Play).at <= to;
/** He did something here, and he's still here. */
const still = (s: Stage) => { const { v } = s as Play; return v.seen[v.seen.length - 3] === v.beat; };
/** Still here, and it's an even time: so that three things in the same place aren't three times the same page. */
const still2 = (s: Stage) => still(s) && (s as Play).times((s as Play).v.beat) % 2 === 1;
/** He has been here before, and gone, and come back. */
const back = (s: Stage) => (s as Play).times((s as Play).v.beat) > 1;

/** He goes there, and whoever is with him goes as well. */
function walk(s: Play, to: string) {
  s.x.place = to; if (to === 'brook') { s.add('cold', s.x.boots === 'yes' ? 6 : 14); s.add('near', -20); } if (withOld(s)) s.add('breath', s.x.lean === 'yes' ? -8 : -14);
  s.pass(withOld(s) ? 2 : 1);
}
const go = (to: string, say: string, hint: string, extra: Partial<VigilAnswer> = {}): VigilAnswer => ({ say, hint, spot: to, does: [(s) => walk(s as Play, to)], ...extra });
/** To the farmhouse, where there's somebody on the step the first time. */
const calls = (say: string, hint: string) => go('kitchen', say, hint, { does: [(q) => walk(q as Play, 'kitchen'), (q) => { if (!(q as Play).seen('gun')) (q as Play).to('gun'); }] });
/** They've been past, and they won't look in this place again. */
const passed = (q: Stage) => { q.x.passed = String(q.x.place); };
/** The ways that he can say who he is, wherever they've found him. */
const caught = (name: string, wrong: string): Record<string, VigilAnswer> => ({
  name: { say: name, hint: `There's no law against lunch. They'd have you in the book, spelled right, for good.`, noise: 'page', does: [new Ends('name')] },
  wrong: { say: wrong, hint: `{tree.He} wouldn't mind, if {tree.he} hasn't used it already.`, if: isnt('treeAt', 'with'), noise: 'page', does: [new Ends('wrong')] },
});
const listed = (s: Stage) => { s.x.list = 'yes'; };
/** How it ended for everybody he wasn't with, and for his coat. */
const settle = (s: Stage) => {
  const { x } = s, p = s as Play;
  if (x.oldAt === 'house') { x.oldAt = 'caught'; p.mark('{old.name} walked down the drive by himself, when he\'d found his hat, and gave them his name.'); }
  if (x.oldAt === 'left') { x.oldAt = 'caught'; p.mark('They found {old.name} at a quarter past four, sitting up. They sent for the doctor, and then for a pencil.'); }
  if (x.firstAt === 'barn') x.firstAt = 'caught';
  if (x.treeAt === 'up' && p.seen('wood:ask')) p.mark('{tree.name} was up that tree until eleven at night.');
  if (x.coat === 'bed' || x.coat === 'left') { if (x.list !== 'yes') p.mark(x.coat === 'left' ? 'Nobody saw you. {old.first} was wearing your coat, with your name in it.' : 'Nobody saw you. Your coat was on the bed, with your name in it.'); x.list = 'yes'; }
  // the base game's paper prints the names the next morning (eras.ts), so it has to have the right ones
  if (x.run !== undefined) { const st = ensureEras(s.w); for (const k of ['old', 'first', 'tree']) if (x[`${k}At`] === 'caught' && !st.summit?.includes(s.n(k))) (st.summit ??= []).push(s.n(k)); }
};
/** Whoever is still with him gets away as he does, and doesn't forget it. */
const brought = (s: Stage) => { for (const [k, act] of [['old', 'v2_woods_old'], ['first', 'v2_woods_first'], ['tree', 'v2_woods_tree']] as const) if (s.x[`${k}At`] === 'with') { s.x[`${k}At`] = 'home'; new Owes(k, act, 34).run(s); new Marker(k, 'large', 'the way out of the woods at Alder Falls').run(s); } settle(s); };
/** Whoever is still with him goes in the book next to him. */
const taken = (s: Stage) => { listed(s); for (const k of ['old', 'first', 'tree']) if (s.x[`${k}At`] === 'with') s.x[`${k}At`] = 'caught'; settle(s); };

export const WOODS = new Vigil('woods', {
  name: 'The woods at Alder Falls', about: 'Sixty people in silk socks, one cow, and state troopers on both roads.',
  cast: { ...GUESTS },
  later: { sergeant: new Later(), wife: new Later(), other: new Later(), dry: new Close([RING.men, RING.friends, RING.siblings, RING.mates], { optional: true, life: true, age: [18, 80], never: [atOdds] }) },
  title: `The house at Alder Falls`,
  where: [[at(0, 15), `{now}, and there's a white sky`], [at(16, 20), `{now}, and the light's going`], [at(21), `{now}, and it's dark under the trees`]],
  clock: CLOCK, clockTip: 'Ten minutes at a time, until it\'s dark. From one place to the next takes you ten minutes by yourself, and twenty with an old man on your arm.',
  gauges: {
    near: { label: 'Near', tip: 'How near the troopers are. They\'re going over the ground in a line, one place after another, and they don\'t go back to where they\'ve looked. Noise brings them on, and water doesn\'t.', start: 20, words: [[24, 'far off'], [49, 'voices'], [74, 'boots'], [100, 'tobacco']], red: ['above', 70] },
    cold: { label: 'Cold', tip: 'Wet leaves, and town shoes. A coat slows it, and so do a cow, a cat and a kitchen. If it gets all the way, you\'ll sit down for a minute and not get up.', start: 6, words: [[24, 'bearable'], [49, 'wet feet'], [74, 'numb hands'], [100, 'sitting']], red: ['above', 65] },
    breath: { label: 'Breath', tip: 'The old man\'s. He has a bad heart, and he won\'t mention it. Walking takes it out of him, and so does the cold. A rest puts some back, and he goes easier in a good coat.', start: 58, words: [[24, 'stopped'], [49, 'stops'], [74, 'slowing'], [100, 'chatting']], red: ['below', 30] },
  },
  things: {
    boots: { label: 'Stout boots', tip: 'Under your good trousers. Your feet are dry, and nobody else\'s are. Somebody will notice that, sooner or later.' },
    coat: { label: 'Your coat', tip: 'The tailor has sewn your name into it, so it\'s as well that you\'ve got it. It keeps the cold off, and it\'d keep it off somebody else.' },
    steak: { label: 'A steak in a napkin', tip: 'It\'s a pound and a half, and raw in the middle. There are people in this town who haven\'t seen one for ten days.' },
    menu: { label: 'The menu', tip: 'STEAK, it says, in copperplate, and under that "Luncheon for sixty". There\'s a map of the walk to the brook on the back.' },
    cat: { label: 'A grey cat', tip: 'She was in the hay. She\'s inside your jacket now, and she\'s the warmest thing in the county. She has a name on her collar.' },
    pin: { label: 'A diamond stickpin', tip: 'It was in a hawthorn. Somebody has gone home without it, and won\'t like to say where they had it last.' },
    pages: { label: 'Four pages of a speech', tip: 'It\'s what would have been said after the coffee. They were folded into the soles of somebody\'s shoes, to keep the wet out. You might like to read out page three, one day.' },
    labels: { label: 'Sixty labels', tip: 'Names, all of them, cut out of the linings of coats with a pair of nail scissors. Nobody else has got a list like it.' },
  },
  sets: (s) => {
    const { x, w, rng } = s; if (x.sergeant === undefined) Object.assign(x, couple(s.c, x));
    x.other = s.n('first'); x.place = 'house'; x.oldAt = 'house'; x.firstAt = 'barn'; x.treeAt = 'up'; x.coat = 'bed'; for (const k of ['ill', 'list', 'rang', 'chops', 'cut', 'read', 'pair', 'stayed']) x[k] = 'no';
    // by itself, as in the Back Room, it's sometimes somebody who had read the paper
    if (x.run === undefined) { x.boots ??= rng.chance(0.4) ? 'yes' : 'no'; x.car ??= x.boots; x.walked ??= rng.chance(0.4) ? 'yes' : 'no'; x.seat ??= rng.pick(['door', 'hat', 'no']); }
    for (const k of ['boots', 'car', 'walked', 'told', 'seat']) x[k] ??= 'no';
    if (x.boots === 'yes') s.gets('boots'); if (x.seat === 'door') { s.gets('coat'); x.coat = 'mine'; } if (x.seat === 'hat') x.oldAt = 'with';
    const f = w.people[s.n('first')]; x.able = f && f.skills.nerve + f.skills.cunning >= 24 ? 'yes' : 'no'; s.comes(s.n('old')); s.comes(s.n('first')); s.comes(s.n('host'));
  },
  first: 'window', hub: (s) => String(s.x.place),
  hour: (s) => {
    const { x } = s, here = String(x.place), n = far(here, LINE(s.at)), inside = here === 'kitchen' || here === 'house';
    s.v.g.near = Math.round(s.g('near') * 0.45 + [80, 60, 32, 12][Math.min(n, 3)] * 0.55 * (inside ? 0.6 : 1));
    s.add('cold', inside ? -14 : here === 'barn' ? 1 : (s.has('coat') ? 2 : 4) + (s.at > 16 ? 1 : 0) - (s.has('cat') ? 2 : 0) - (s.has('boots') ? 1 : 0));
    if (withOld(s)) s.add('breath', inside ? 3 : here === 'barn' ? 0 : x.lean === 'yes' ? -2 : -4);
    if (LINE(s.at) !== x.passed) x.passed = 'no';
    if (s.at === 9 && x.firstAt === 'barn' && here !== 'barn') { x.firstAt = 'caught'; s.log('Somebody was shouting over by the barn, and then somebody stopped shouting.'); }
    if (s.at === 18 && x.car === 'yes' && here !== 'lane') { x.car = 'found'; s.log('A trooper has found a car in the lane, with the key in it, and he\'s wondering whose it is.'); }
  },
  done: (s) => (s.g('cold') >= 100 ? 'torches' : s.left > 0 ? undefined : s.x.place === 'house' ? 'lunch' : s.x.place === 'kitchen' ? 'eggs' : s.x.place === 'barn' ? 'cars' : 'torches'),
  beats: {
    window: {
      title: `The window`, noise: 'glass',
      words: [
        ['boots:yes', `Sixty people, one long table, and {first.name} at the top of it with four pages in {first.his} pocket. You've had your back to the wall and your eye on the drive since you sat down.\n\n{tree.name} has got up to open a window, because of the smoke. {tree.He} stays there. "There's a car at the gate," {tree.he} says, "and there's a fella writing down the numbers."`],
        `Sixty people, one long table, and {first.name} at the top of it with four pages in {first.his} pocket. The steaks have just gone on. You've got a plate in your hand.\n\n{tree.name} has got up to open a window, because of the smoke. {tree.He} stays there. "There's a car at the gate," {tree.he} says, "and there's a fella writing down the numbers."`,
      ],
      says: { who: 'host', t: `That's only {sergeant}. He's next door.` }, who: 'host', mood: 'uneasy',
      answers: {
        up: { say: `Go upstairs, before everybody thinks of it.`, hint: [[(s) => s.x.coat === 'bed' && s.x.oldAt === 'house', `Sixty coats are on one bed. Yours has your name in it, and so has {old.first}'s hat.`], [is('coat', 'bed'), `Sixty coats are on one bed, and yours has your name in it.`], `Fifty-nine coats are on one bed, and they've all got a name in them.`], does: [new Passes(), new To('bed')] },
        ill: { say: `"{host.first}, you're ill. Go to bed."`, hint: `Sixty people can't have come for no reason. They can have come to see how {host.he} is.`, does: [new Passes(), new To('ill')], ends: `{host.first} looks at the window, and at you, and loosens {host.his} collar. "What have I got?" {host.he} says.` },
        sit: { say: `Sit down, and pick up your fork.`, hint: `You've done nothing today except come to lunch.`, does: [new Passes(), new To('fork')], ends: `Fifty-odd chairs go over. In about a minute and a half there's you at the table, and a great many napkins on the floor.` },
        run: { say: [[withOld, `Out through the kitchen, now, with {old.first}.`], `Out through the kitchen, now, by yourself.`], hint: [[is('coat', 'mine'), `It's four steps from your chair. You'd be the first into the trees.`], `You'd be the first into the trees. You'd be in your jacket.`], noise: 'slam', does: [(s) => { if (s.x.oldAt === 'house') new Slight('old', 'v2_woods_ran', 8).run(s); walk(s as Play, 'brook'); }], ends: `You go past the cook and down the garden. Behind you somebody has found the back door, by opening the pantry first.` },
      },
    },
    ill: {
      words: `{host.first} is on the edge of the bed, on top of the coats, with {host.his} shoes on. There's a good deal of noise from downstairs. It's mostly chairs.`,
      says: { who: 'host', t: `They'll ask. What do I say I've got?` }, who: 'host', mood: 'afraid',
      answers: {
        heart: { say: `"It's your heart."`, hint: `Everybody comes for a heart. A doctor can listen to one, too.`, does: [new Keeps('ill', 'heart'), new To('bed')], ends: `{host.He} lies down under the coats, and puts a hand on the wrong side of {host.his} chest.` },
        chill: { say: `"You've had a chill, and it's turned."`, hint: `It isn't much to bring people from Ohio. Nobody could ever prove that you hadn't had one.`, does: [new Keeps('ill', 'chill'), new To('bed')], ends: `{host.He} lies down under the coats. In ten minutes {host.he}'ll have a temperature, if nothing else.` },
        self: { say: `"Whatever you like. Only tell the others."`, hint: `There are sixty of them, and half are in the trees.`, does: [new Keeps('ill', 'many'), new To('bed')], ends: `{host.He} thinks about it. "My back," {host.he} says. Then {host.he} shouts something else out of the window, to whoever is under it.` },
      },
    },
    bed: {
      words: [
        [(s) => still(s) && is('oldAt', 'house')(s), `Out of the window they're going up the hill in their waistcoats. {old.first} hasn't moved from the doorway. "It's a grey one," he says. "It was my father's shape."`],
        [still, `Out of the window they're going up the hill in their waistcoats, and falling down in turns. The coats that are left don't look like much. There's a pair of nail scissors on the washstand.`],
        [(s) => is('oldAt', 'house')(s) && s.x.ill !== 'no', `The coats are all black, and they're all on top of {host.first}, who's groaning in case it's needed. {old.first} is in the doorway, not hurrying. "My hat's under there," he says. "It's got my name in it. In gold. They do that."`],
        [is('oldAt', 'house'), `A heap of coats on one bed, all of them black. {old.first} is in the doorway, not hurrying. "My hat's under there," he says. "It's got my name in it. In gold. They do that." You'd taken him for vain.`],
        `A heap of coats on one bed, all of them black. {old.first} waits in the doorway with his hat on. "They'll read those," he says. "It's what I'd do. I wouldn't chase anybody. I'd sit down here with a pencil."`,
      ],
      who: 'old', mood: 'calm',
      answers: {
        hat: { say: `Find {old.first}'s hat.`, if: is('oldAt', 'house'), hint: `He won't go without it, and he'll go with whoever finds it.`, noise: 'shut', does: [new Keeps('oldAt', 'with'), new Bond('old', 'v2_woods_hat', 10), new Passes(), new To('bed')], ends: `It's at the bottom. He looks inside it first, and then he puts it on, in the glass, and gives you his arm.` },
        coat: { say: `Find your own coat.`, if: is('coat', 'bed'), hint: `Your tailor writes your name in them. You asked him to.`, noise: 'shut', does: [new Gets('coat'), new Keeps('coat', 'mine'), new Passes(), new To('bed')], ends: `The fifth one's yours. The third was mink.` },
        labels: { say: `Take the nail scissors, and cut out the names.`, if: isnt('cut', 'yes'), hint: `All of them? You'd be here for an hour, and he'd be at the front door.`, does: [(s) => { s.x.sewn = s.x.coat === 'bed' ? 'yes' : 'no'; }, new Gets('labels'), new Keeps('cut', 'yes'), (s) => { if (s.x.coat === 'bed') { (s as Play).gets('coat'); s.x.coat = 'mine'; } (s as Play).pass(5); }, new To('fork')], ends: `[sewn:yes? Sixty|Fifty-nine] tailors, and they all sew better than you'd like. [sewn:yes? You find your own on the way.|] By the end you've got a blister, and an envelope that you can hardly shut.` },
        down: { say: `Go down again.`, hint: `The house has a front and a back, and he's at the front.`, does: [new To('house')] },
      },
    },
    house: {
      words: [
        [(s) => still(s) && at(0, 5)(s), `Somebody has taken the pudding. {host.first} is going round the table straightening the knives. There are three cars at the gate now, and the man with the notebook has turned over a page.`],
        [(s) => still2(s), `The clock on the mantelpiece plays a tune at the half hour, all of it. {host.first} winds it on Sundays. You hear about that.`],
        [still, `{sergeant.name}'s hat goes past the front window, from left to right. You wait, and it comes back.`],
        [at(0, 5), `The table's still laid. The smoke has gone blue. Through the front window there are two cars at the gate now, and a man with a notebook who's in no hurry at all. The back door's open, and they're going out of it four at a time.`],
        [back, `It's warm, and it smells of burnt steak. {host.first} has shut the curtains on the drive side, and opened them, and shut them. "They went up to the barn," {host.he} says. "They wiped their feet first."`],
        `There's nobody here but the furniture and {host.first}. The steaks have gone black on one side, in six rows. On the drive there are a great many marks where people turned round.`,
      ],
      who: 'host', mood: 'uneasy',
      answers: (s) => ({
        up: { say: `Go up to the coats.`, if: (q) => at(0, 12)(q) && (q.x.coat === 'bed' || q.x.oldAt === 'house' || q.x.cut !== 'yes') && !s.seen('bed:down'), hint: `It's a big pile, and somebody has been through it from the top.`, spot: 'stairs', does: [new Passes(), new To('bed')] },
        steak: { say: `Put a steak in a napkin.`, if: () => !s.has('steak') && !s.seen('house:steak'), hint: `You haven't eaten since six. You aren't the only one.`, spot: 'table', does: [new Gets('steak'), new Passes()], ends: `It's the size of a shoe. There are a hundred and ninety-nine more.` },
        menu: { say: `Pick up the menu.`, if: () => !s.seen('house:menu'), hint: `There's a map on the back, for guests who'd like to see the brook.`, spot: 'menu', noise: 'page', does: [new Gets('menu')], ends: `{host.first} drew it. {host.He} has put in the barn and the cow. The house next door says {sergeant.last}, and a telephone.` },
        fork: { say: `Sit down, and pick up your fork.`, if: at(0, 9), hint: `He can't come in without a paper that says so. You could be here when he found that out.`, does: [new Passes(), new To('fork')] },
        wait: { say: `Sit on the stairs, where nobody can see you from the drive.`, if: at(6), hint: `It's warm. It's also the first place that anybody would think of.`, does: [new Moves('breath', 8), new Passes(2)], ends: [[withOld, `{old.first} takes the third stair and you take the fourth. "I proposed to my wife on a staircase," he says. "She was going up."`], `There's a barometer, and a picture of a stag. You look at the stag.`] },
        barn: go('barn', `Up to the barn.`, `[passed:barn? They've been up there.|Everybody's going to the barn.]`), brook: go('brook', `Down the garden to the brook.`, `It's cold, and it's low, and you can't be seen from anywhere.`),
        road: go('road', `Down the drive, to the man with the notebook.`, `He'd ask you what your name was. You could always tell him.`, { if: at(0, 21) }),
      }),
    },

    // ------------------------------------------------------------ the ones who stayed for lunch
    fork: {
      words: [[withOld, `There are two of you at a table for sixty. {old.first} has tucked his napkin in. "I ran once," he says. "I was nineteen. I was so pleased to get away that I never went back for my brother. Is there any mustard?"\n\nAt the front door {sergeant.name} is wiping his feet.`], `There's one of you at a table for sixty. {host.first} is upstairs or in the cellar, and it's hard to say which, from the sounds.\n\nAt the front door {sergeant.name} is wiping his feet.`],
      says: { who: 'sergeant', t: `I haven't got a paper, so I can't come in. I only wondered if I could.` }, who: 'sergeant', mood: 'calm',
      answers: {
        no: { say: `"Then I'd stay out there. It's a nice porch."`, hint: `He'd have to. He'd be there until dark, and so would you.`, noise: 'shut', does: [new Keeps('stayed', 'yes'), new Keeps('place', 'house'), new Passes(2), new To('porch')], ends: `He looks at the porch. "It is," he says. He gets his pipe out. The door shuts, and there's one plate in sixty with somebody sitting at it.` },
        yes: { say: `"Come in. Have you eaten?"`, hint: `You'd be giving him two hundred reasons to stay. He'd be able to count the plates.`, does: [new Keeps('place', 'house'), new Passes(), new To('guest')], ends: `He hangs his hat on the end of the banisters. He takes a long time to choose a chair.` },
        back: { say: `Go out by the back while he's wiping them.`, hint: `He wipes them very thoroughly.`, does: [(s) => walk(s as Play, 'brook')] },
      },
    },
    guest: {
      words: `{sergeant.name} has his steak rare. Then he has another. He doesn't say anything at all until he's mopped the plate with some bread. "She went in for four chops," he says, "and there weren't any. I've had fish for ten days. I said to myself, who's had my chops?"\n\nHe looks down the table, one side and then the other, with his lips moving. He has got as far as sixty. He takes out his pencil.`,
      says: { who: 'sergeant', t: `And which was yours?` }, who: 'sergeant', mood: 'warm',
      answers: {
        mine: { say: `"This one. It's getting cold."`, hint: `He'd write you down. You'd be the only one on his list who had stayed to be asked.`, noise: 'page', does: [new Keeps('chops', 'yes'), new Keeps('stayed', 'yes'), new Ends('name')] },
        cook: { say: `"None of them. I'm the cook."`, hint: `He's just had two of your steaks. He'd have a question.`, why: 'Your cunning. He\'s a man who thinks about his dinner.', goes: [
          { odds: by('cunning', 0.3), does: [new Keeps('chops', 'yes'), new Keeps('cook', 'yes'), new Ends('lunch')] },
          { does: [new Keeps('chops', 'yes'), new Moves('near', 40), new To('asked')], ends: `"How do you do your onions?" he says. You tell him. You can see from his face that nobody has ever done that to an onion.` },
        ] },
        old: { say: `Let {old.first} tell him.`, if: withOld, hint: `He'd start at the beginning. He's never been known to get to the end of it.`, why: 'How much breath he\'s got. He has talked a priest off a doorstep.', goes: [
          { odds: (s) => Math.min(0.8, 0.25 + (s as Play).g('breath') / 200), does: [new Keeps('chops', 'yes'), new Keeps('talked', 'yes'), new Passes(8), new Ends('lunch')] },
          { does: [new Keeps('chops', 'yes'), new Moves('near', 40), new To('asked')], ends: `He begins with the ship. He's just got it out of the harbour when somebody shouts from the hill, and {sergeant.first} puts his hat back on, and then remembers his pencil.` },
        ] },
      },
    },
    porch: {
      words: [[is('ill', 'no'), `You've cleared a space and had half a steak. {sergeant.name} walks up and down out there. You can see his hat go past one window, and then the next.\n\n{host.name} comes out of the pantry with flour on {host.his} knees. {host.He} has had an idea. {host.He} looks terrible.`], `You've cleared a space and had half a steak. {sergeant.name} walks up and down out there. You can see his hat go past one window, and then the next.\n\n{host.name} comes down in {host.his} socks, with somebody's coat round {host.him}. {host.He} says that being ill is worse than {host.he}'d thought. {host.He} has had an idea.`],
      says: { who: 'host', t: `I'll go out there and explain it to him.` }, who: 'host', mood: 'afraid',
      answers: {
        eat: { say: `"Sit down, {host.first}. Your lunch is getting cold."`, hint: `{host.He}'d have to sit still. {host.He} has never been good at it.`, why: 'Your presence. Somebody in this room has to be calm.', goes: [
          { odds: by('presence', 0.4), does: [new Passes(3), (s) => (s as Play).to((s as Play).x.firstAt === 'barn' ? 'pantry' : 'paper')], ends: `{host.He} sits, and cuts a steak into very small squares, and then cuts those. After a while {host.he} says that the beef's good. It is, you say. It ought to be, {host.he} says.` },
          { does: [new Keeps('hostOut', 'yes'), new Moves('near', 25), new Passes(3), (s) => (s as Play).to((s as Play).x.firstAt === 'barn' ? 'pantry' : 'paper')], ends: `{host.He} sits for a minute and a half. Then {host.he}'s out there, with {host.his} napkin still in, explaining. You can't hear it. You can see {sergeant.first} turn to a clean page.` },
        ] },
        tour: { say: `"Show him the porch. All of it."`, hint: `{host.He} had four photographs taken. People have missed trains.`, does: [new Keeps('hostOut', 'yes'), new Moves('near', -15), new Passes(4), (s) => (s as Play).to((s as Play).x.firstAt === 'barn' ? 'pantry' : 'paper')], ends: `It comes to you through the door in pieces: the boards, the man who did the boards, what he'd wanted for the boards. At one point {sergeant.first} says that he really ought to be getting on.` },
        bed: { say: `"You're ill. Go back up, and groan."`, hint: `Somebody is going to be asked in court what was the matter with {host.him}.`, does: [(s) => { if (s.x.ill === 'no') s.x.ill = 'chill'; }, new Passes(3), (s) => (s as Play).to((s as Play).x.firstAt === 'barn' ? 'pantry' : 'paper')], ends: `{host.He} goes. {host.He}'s good at it by now. {sergeant.first} stops walking, and listens, and takes his hat off for a moment.` },
      },
    },
    pantry: {
      noise: 'knock',
      words: `Something's scratching at the pantry window. It's {first.name}. {first.He} has one shoe on, and hay in {first.his} hair, and {first.he} has come back from the barn on {first.his} stomach, by the kitchen garden, through the sprouts.\n\n{first.He} was at the top of this table an hour ago. {first.He} points at the catch. {first.He} mouths something, and it might be "please".`,
      who: 'first', mood: 'afraid',
      answers: {
        in: { say: `Open the window.`, hint: `It's stuck. {sergeant.first} would hear it from the porch.`, noise: 'slam', does: [new Keeps('firstAt', 'with'), (s) => (s as Play).comes(s.n('first')), new Moves('near', 30), new Passes(2), new To('paper')], ends: `{first.He} comes in head first, on to a shelf of plums. The footsteps on the porch stop. You all look at each other, you and {first.first} and the plums. The footsteps go on.` },
        apron: { say: `Pass {first.him} an apron, and send {first.him} round to the kitchen door.`, hint: `There's a cook, and there might as well be somebody washing up. {first.He} won't ever tell anybody.`, does: [new Keeps('firstAt', 'with'), new Keeps('apron', 'yes'), (s) => (s as Play).comes(s.n('first')), new Shame('first', 'v2_woods_apron', 8), new Passes(2), new To('paper')], ends: `The cook looks {first.him} over, and gives {first.him} a brush. There are a hundred and twenty plates. When {sergeant.first} puts his nose round the back door {first.he} says, "Mind the floor."` },
        blind: { say: `Pull the blind down.`, hint: `{first.He}'d see whose hand it was.`, does: [new Keeps('firstAt', 'caught'), new Slight('first', 'v2_woods_blind', 26), new Name('honour', -5), new Passes(2), new To('paper')], ends: `It's a green blind, with a tassel. The scratching goes on for about as long as you could hold your breath. Then somebody by the water butt says good afternoon.` },
      },
    },
    paper: {
      words: [[withOld, `{old.first} has had cheese, and is asleep in the big chair with his hat over his eyes. It's twenty minutes since anybody ran past the window.\n\nThere's a knock on the glass. All afternoon you've had nothing to look at but the drive, and those three cars, and not one of them has moved.`], `You've had cheese. You've read the label on the mustard. It's twenty minutes since anybody ran past the window.\n\nThere's a knock on the glass. All afternoon you've had nothing to look at but the drive, and those three cars, and not one of them has moved.`],
      says: { who: 'sergeant', t: `I've sent down to the judge. I'll have a paper by four. You could save us both the wait.` }, who: 'sergeant', mood: 'calm',
      answers: {
        wait: { say: `"Then I'll have some pudding while you're waiting."`, hint: `He says that he's sent somebody. Which car did they go in?`, does: [new Passes(4), new To('last')], ends: `He looks at you through the glass, and you look at him. Then he laughs, once, down his nose, and it makes a patch on the pane. "It was worth a try," he says.` },
        coats: { say: `Go up, and see to the coats before he gets it.`, if: isnt('cut', 'yes'), hint: `If there is a paper, there are [coat:mine? fifty-nine|sixty] names on that bed. There's a pair of nail scissors.`, does: [(s) => { s.x.sewn = s.x.coat === 'bed' ? 'yes' : 'no'; }, new Gets('labels'), new Keeps('cut', 'yes'), (s) => { if (s.x.coat === 'bed') { (s as Play).gets('coat'); s.x.coat = 'mine'; } }, new Passes(5), new To('last')], ends: `It takes until the light goes, and it gives you a blister. [sewn:yes? Sixty|Fifty-nine] tailors. There's one that's been darned by somebody's wife, and you do that one last.` },
        out: { say: `Open the door, and give him your name.`, hint: `It'd be over. There's no law against lunch, and you'd have had it.`, noise: 'page', does: [new Ends('name')] },
        go: { say: `Go out by the back, while they're all up in the wood.`, hint: `It's a long way round from here to anywhere, and you'd be running like everybody else.`, does: [new Keeps('stayed', 'no'), (s) => walk(s as Play, 'brook')] },
      },
    },
    last: {
      words: [[withOld, `They're coming down off the hill with lamps, and people in between the lamps. {old.first} has woken up. He's looking at {sergeant.name}'s back, out there on the step, with the collar turned up.\n\n"That man hasn't sat down since one o'clock," he says.`], `They're coming down off the hill with lamps, and people in between the lamps. You could put a name to most of them by the way they walk. {sergeant.name} is on the step with his collar turned up. He hasn't sat down since one o'clock.\n\n"I can't feel my feet," he says, to the door.`],
      who: 'sergeant', mood: 'uneasy',
      answers: {
        chair: { say: `Pass him out a chair, and a steak.`, hint: `It'd be a kindness. He'd also know, when he'd tasted it, whose butcher it came from.`, does: [new Keeps('chops', 'yes'), new Esteem('sergeant', 'v2_woods_chair', 14), new Keeps('fed', 'yes'), new Ends('lunch')] },
        lamp: { say: `Draw the curtains, and light one lamp.`, hint: `It'd look as if you had all night. He's been out there since one.`, noise: 'match', does: [new Passes(3), new Ends('lunch')] },
        walk: { say: `Put your coat on, and walk out past him.`, if: is('coat', 'mine'), hint: `Lunch is over. He's got a pencil, and he hasn't got a paper.`, why: 'Your nerve. It\'s eleven yards.', goes: [
          { odds: by('nerve', 0.35), does: [new Dread('sergeant', 'v2_woods_past', 6), new Keeps('past', 'yes'), new Name('menace', 4), new Ends('lunch')] },
          { does: [new Moves('near', 40), new To('asked')], ends: `You say good evening to him and get as far as the gate. There are two of them at the gate. "Good evening," one of them says.` },
        ] },
      },
    },

    // ------------------------------------------------------------ the ground
    barn: {
      words: [
        [(q) => still2(q) && at(9)(q), `It gets dark in here first. A mouse is doing something in the rafters. Outside somebody shouts a number, and somebody else shouts the next one, and it goes away over the hill.`],
        [(q) => still(q) && at(9)(q), `The cars tick, when it's as quiet as this. It comes through the hay how warm the day must have been in August. Nobody has looked in at the door.`],
        [at(9), `They've been through here. The hay's all over the floor, and somebody has chalked a tick on the door. The cars are still nose to tail. They'll have to be moved some time, and somebody has left the keys in every one, for whoever it is.`],
        [still, `Three pairs of silk socks are sticking out of the hay. "Is it Thursday?" one of them says. The one next to him says that it was when he came in.`],
        [isnt('firstAt', 'barn'), `Thirty-one black cars, nose to tail, and not one of them can get out. In the hay there are three pairs of silk socks, with people in them. They all shut their eyes when you look.`],
        `Thirty-one black cars, nose to tail, and not one of them can get out. {first.name} is standing behind the last of them on one leg, putting four sheets of paper into {first.his} shoe. An hour ago {first.he} was going to be the first of all of you.`,
      ],
      who: (s) => (s.x.firstAt === 'barn' ? s.n('first') : withOld(s) ? s.n('old') : undefined), mood: 'uneasy',
      answers: (s) => ({
        first: { say: `"Are you coming?"`, if: is('firstAt', 'barn'), hint: `{first.He} doesn't like you, and {first.he} has two good arms.`, does: [new Keeps('firstAt', 'with'), (q) => (q as Play).comes(q.n('first')), new Passes()], ends: [['boots:yes', `{first.He} looks at your boots for longer than you'd like. "Sensible," {first.he} says, and comes.`], ['able:yes', `{first.He}'s already moving. {first.He} goes along the wall, not across the floor, and doesn't tread on anything. {first.He} has done this before, and it wasn't in a barn.`], `{first.He} takes hold of your sleeve. {first.He} doesn't let go of it until the trees.`] },
        cat: { say: `See what's moving in the hay.`, if: () => !s.seen('barn:cat'), hint: `It's either a rat or a man from Cleveland.`, spot: 'hay', does: [new Gets('cat'), new Moves('cold', -12), new Passes()], ends: `It's a grey cat, and she's furious. The collar says {wife.last}. She goes inside your jacket, turns round twice, and stays.` },
        rest: { say: [[withOld, `Sit {old.first} down in the straw.`], `Get into the hay, and lie still.`], hint: [[withOld, `It'd put some breath back into him. He'd talk.`], [at(9), `It's dry, and there's a tick on the door.`], `Three people have had the same idea. So will the police.`], does: [new Moves('breath', 24), new Moves('cold', -4), (q) => (q as Play).pass((q as Play).at >= 9 ? 3 : 1)], ends: [
          [(q) => withOld(q) && s.times('barn:rest') < 2, `"I hid in an icebox for two days, once," he says. "They went by it nine times. You know where they never looked? Where they'd been." He's quite pleased with the straw.`],
          [(q) => withOld(q) && s.times('barn:rest') > 2, `He sleeps with his mouth open. You sit where you can see the door.`],
          [withOld, `He goes to sleep in the middle of a sentence about a horse. You put your hand in front of his mouth, twice, to see.`],
          [() => s.has('cat'), `The cat goes to sleep first. You lie there and listen to somebody's stomach, and it's yours.`], `You lie there with straw in your collar. Somebody near your feet is saying the rosary, very fast, and has lost count.`] },
        rug: { say: `Get down under a rug, in the back of one of the cars.`, if: at(18), hint: `They'll want to move them, and they've looked in here. You'd be going wherever they took you.`, spot: 'cars', noise: 'shut', does: [new Ends('cars')] },
        house: go('house', `Back down to the house.`, `It's the one place that nobody's running to.`), wood: go('wood', `Up into the wood.`, `It's thick, and it goes a long way back. They'll think of that.`), field: go('field', `Along the hedge to the field.`, `It's open. There's one cow in it, and a low wall, and nothing else to stand behind.`),
      }),
    },
    brook: {
      words: [
        [at(17), `You can hear the brook and you can't see it. There's ice at the edges. Two torches are working along the far bank, and one of them has stopped to light a cigarette.`],
        [(q) => still2(q), `You've picked out a stone on the other side to look at. It has moss on it in the shape of Florida. Something swims into your trouser leg, and thinks better of it.`],
        [(q) => still(q) && withOld(q), `{old.first} has gone the colour of the water. "Go on talking," he says. "I like to hear somebody." You weren't talking.`],
        [still, `Your feet have stopped hurting, and you know what that means. A whole apple goes by, and then a glove.`],
        [(q) => back(q) && withOld(q), `The brook again. {old.first} stands on the bank and looks at it for some time. He doesn't say anything. He takes his shoes off.`],
        [back, `The brook again. It's no warmer. There's a shoe in it that wasn't there before, a good one, going round and round.`],
        [withOld, `Black water, up to the shin, with leaves going round in it. {old.first} takes his shoes off, and his socks, and rolls the socks up, and puts them in his hat. "A dog can't follow you up water," he says. He has never said how he knows that.\n\nIn the hawthorn there's a diamond stickpin, at about the height of a tie.`],
        `Black water, up to the shin, with leaves going round in it. The bank's over your head on both sides. You can't see anybody, and nobody can see you.\n\nIn the hawthorn there's a diamond stickpin, at about the height of a tie.`,
      ],
      who: (s) => (withOld(s) ? s.n('old') : withFirst(s) ? s.n('first') : undefined), mood: 'calm',
      answers: (s) => ({
        still: { say: `Stand still in it.`, hint: `Nobody would look for you in there. You'd find out why.`, noise: 'water', does: [new Moves('near', -30), new Moves('cold', 9), new Moves('breath', -4), new Passes()], ends: [[() => s.times('brook:still') > 1, `A dog barks, a long way up, and somebody tells it to shut up, and it does. You move your toes, one after another. You've got nine.`], `Up on the bank a pair of boots goes by. You could count the nails. A leaf comes down, and goes round your leg, and goes on.`] },
        pin: { say: `Get the stickpin out of the hawthorn.`, if: () => !s.seen('brook:pin'), hint: `It's got thorns all round it. Somebody must have been going very fast.`, spot: 'pin', does: [new Gets('pin'), new Moves('cold', 5), new Passes()], ends: `It's four carats, on a gold stalk, and there's a bit of tie still on it. You put it in your hatband, and then you think, and put it in your sock.` },
        coat: { say: `Put your coat round {old.first}.`, needs: 'coat', if: withOld, hint: `He'd be better for it, and you'd be worse.`, does: [new Uses('coat'), new Keeps('coat', 'cut'), new Keeps('lean', 'yes'), new Moves('breath', 26), new Bond('old', 'v2_woods_coat', 20), new Passes()], ends: `He lets you do up the buttons. "It's got your name in it," he says. He gets a small knife out and sees to that himself.` },
        house: go('house', `Back up to the house.`, `There's a light on, and it's warm, and they know about it.`), wood: go('wood', `Up through the wood.`, `There's cover. There are people in it already, by the sound.`), rail: go('rail', `Down the water to the railway.`, `There's a halt for the milk. The train comes at twenty past four.`),
      }),
    },
    wood: {
      words: [
        [(q) => q.x.treeAt === 'up' && !(q as Play).seen('wood:ask') && !still(q), `Wet black trunks, and leaves to the ankle. A long way off, between them, people are running badly. One has a cigar. One has stopped to look at his shoe.\n\nSomebody says a short word, over your head. It's {tree.name}, twenty feet up, with both arms round the trunk.`],
        [(q) => at(17)(q) && !still(q), `You can only tell the trees from the gaps by walking into them. Every so often there's a small red light, a long way off, about as high as a mouth. Then somebody puts it out.`],
        [(q) => still2(q) && withOld(q), `{old.first} has dusted a log. He says that he used to know a man who could tell the time from a mushroom, and that he was always late.`],
        [(q) => still(q) && q.x.treeAt === 'up', `A shoe comes down through the branches, and lands by your foot. "That's mine," says {tree.first}, from the top of the tree.`],
        [still, `Something's coming, and you stop breathing. It's a man from Kansas City with a branch in each hand. He looks at you, and turns slowly into a bush.`],
        [withOld, `Wet black trunks, and leaves to the ankle. {old.first} stops at each one, and pats it, and goes on to the next. Behind you there's a whistle, and then another whistle answers it from the wrong side.`],
        [back, `You know this bit. That's the log, and that's where somebody lost a cuff. The leaves are all kicked up, and it looks like there's been a dance.`],
        `Wet black trunks, and leaves to the ankle. It's very quiet, for a wood with thirty people in it. Every so often one of them coughs, and thirty people hold their breath.`,
      ],
      who: (s) => (s.x.treeAt === 'up' ? s.n('tree') : withOld(s) ? s.n('old') : withFirst(s) ? s.n('first') : undefined), mood: 'afraid',
      answers: (s) => ({
        ask: { say: `"What can you see from up there?"`, if: is('treeAt', 'up'), once: true, hint: `{tree.He} has the best view in the county, and a famous temper.`, does: [new Passes(), (q) => { const p = q as Play, on = LINE(p.at), then = LINE(Math.min(24, p.at + 4)), W: Record<string, string> = { road: 'on the road', house: 'at the house', barn: 'in the barn', wood: 'in the wood', field: 'in the field', lane: 'in the lane', rail: 'along the railway', brook: 'along the brook' }; p.note(`{one.first} can see it all from the tree. At {now} they're ${W[on]}, and they'll be ${W[then] === W[on] ? 'there for a while' : `${W[then]} next`}. They don't go back. The road's shut both ways, and there's washing out at {sergeant.last}'s.`, p.n('tree')); }], ends: `{tree.He} tells you, in a whisper that you could hear in Canada. {tree.He} also says what'll happen to anybody who ever mentions it.` },
        down: { say: `Get {tree.first} down.`, if: (q) => q.x.treeAt === 'up' && (q as Play).seen('wood:ask'), hint: `{tree.He} went up very fast. It's the other way that's slow.`, why: 'Your presence. Somebody has to sound as though it\'s easy.', noise: 'fall', goes: [
          { odds: by('presence', 0.4), does: [new Keeps('treeAt', 'with'), (q) => (q as Play).comes(q.n('tree')), new Moves('near', 8), new Passes()], ends: `{tree.He} comes down with your hands under {tree.his} heels, one branch at a time, swearing at each. At the bottom {tree.he} puts {tree.his} tie straight. "I was having a look round," {tree.he} says.` },
          { does: [new Moves('near', 34), new Passes()], ends: `There's a long tearing noise. {tree.He} hasn't moved, but the seat of {tree.his} trousers has, and somebody down the hill says, "Hello?"` },
        ] },
        rest: { say: `Let {old.first} sit on his log.`, if: withOld, hint: `Ten minutes. He'd tell you something, he always does.`, does: [new Moves('breath', 26), new Passes()], ends: [
          [(q) => withFirst(q) && s.times('wood:rest') < 2, `He pats the log, and {first.first} sits down next to him. "You were going to make a speech," {old.first} says. "Was I in it?" {first.first} looks at {first.his} shoes. "You were," {first.he} says.`],
          [() => s.times('wood:rest') > 1, `He shuts his eyes and turns his face up to where the sun would be. "Don't tell them that I sat down," he says.`], `"I've been to a great many of these," he says. "Somebody's always made king of something. Then you look round for your coat."`] },
        pages: { say: `Ask {first.first} what's in {first.his} shoe.`, if: (q) => withFirst(q) && !(q as Play).seen('wood:pages'), hint: `{first.He} has stopped to empty it, and four sheets of paper have come out.`, noise: 'page', does: [new Gets('pages'), new Keeps('read', 'yes'), new Passes()], ends: [[withOld, `You read it standing up. It's a good speech. On page three it comes to {old.name}, and that part's in the past tense. {old.first} reads it over your arm, right to the end. "I was sorry to hear about it," he says.`], `You read it standing up. It's a good speech. On page three it comes to {old.name}, who was a great man and will be missed. As far as you know he's in the best of health.`] },
        leaves: { say: `Lie down, and pull the leaves over.`, hint: `They're wet, and there are a great many of them.`, if: (q) => !withOld(q), does: [new Keeps('passed', 'wood'), new Moves('near', -26), new Moves('cold', 11), new Passes()], ends: [[() => s.times('wood:leaves') > 1, `You know the smell by now. A trouser leg stops by your ear, and there's a sound of water on leaves, and it isn't rain, and it goes on for some time.`], `Something with a lot of legs goes over your hand, about its business. You let it.`] },
        barn: go('barn', `Down to the barn.`, `It's dry, whoever has been in it.`), brook: go('brook', `Down to the brook.`, `Water's cold, and nobody walks in it who doesn't have to.`), field: go('field', `Out into the field.`, `Beyond it there's a farmhouse, with smoke going up.`), lane: go('lane', `Through to the back lane.`, `[car:yes? It's where you left the car.|It goes somewhere. You can hear a truck.]`),
      }),
    },
    field: {
      words: [
        [at(17), `It's getting dark from the ground up. The cow hasn't moved. There were two scarecrows in this field at lunchtime, and now there's one.`],
        [(q) => ['wood', 'field'].includes(LINE((q as Play).at)) && q.x.passed !== 'field', `One field, one cow, and two scarecrows. One of the scarecrows has a watch on. The cow is looking hard at the far wall, and she's been looking at it since you came. There's a trooper's hat on top of it. There's a trooper under the hat.`],
        [still, `The cow has come over to see what you're doing. She breathes on you. It's the best thing that's happened since lunch.`],
        [back, `The field again. The scarecrow with the watch has moved about four yards, to get out of the wind. He sees you looking, and puts his arms out.`],
        `One field, one cow, and two scarecrows. One of the scarecrows has a watch on, and is trying not to look at it. On the other side there's a white farmhouse with smoke going up.`,
      ],
      who: (s) => (withOld(s) ? s.n('old') : withFirst(s) ? s.n('first') : undefined), mood: 'calm',
      answers: () => ({
        cow: { say: `Walk behind the cow.`, hint: `She'd have to be going your way. She's very warm.`, spot: 'cow', why: 'Your discretion, and hers.', goes: [
          { odds: by('discretion', 0.44), does: [(q) => { q.x.passed = 'field'; }, new Moves('cold', -8), new Moves('near', -20), (q) => walk(q as Play, 'kitchen'), (q) => { if (!(q as Play).seen('gun')) (q as Play).to('gun'); }], ends: [[withOld, `You go across the field on one side of a cow, the two of you, in step with her. {old.first} has his hand on her back. "I had one of these," he says. She leaves you at the gate.`], `You go across the field on one side of a cow, in step with her, with your head down. It turns out that she only wanted to be asked. She leaves you at the gate.`] },
          { does: [new Moves('near', 30), new Passes()], ends: `She stops to think. You're standing in the middle of nine acres, holding on to a cow. It isn't somewhere that you can be for long.` },
        ] },
        crow: { say: `Ask the scarecrow the time.`, if: at(0, 16), once: true, hint: `He's been standing here since one. He'll have seen everything.`, spot: 'crow', does: [new Passes(), (q) => (q as Play).note(`The scarecrow says that they've been over the house and the barn already, and chalked a tick on them. The one place that they haven't looked, and won't, is the sergeant's own kitchen.`)], ends: `His lips hardly move. "Ten past," he says, "and go away, you're spoiling it."` },
        kitchen: calls(`Straight across, to the farmhouse.`, `There's a telephone wire going to it. There's a woman on the step, too.`),
        barn: go('barn', `Back along the hedge to the barn.`, `If they've finished with it, it's the best roof here.`), wood: go('wood', `Back into the wood.`, `There's more to stand behind.`), road: go('road', `Down to the road.`, `They've got a table there now, and a lamp, and a book.`),
      }),
    },
    gun: {
      title: `Next door`, noise: 'knock',
      words: [['walked:yes', `It's the same step, and the same apron, and the same shotgun, held the way that other people hold a broom. {wife.name} looks at your shoes, and [oldAt:with? at {old.first}'s hat,|at your tie,] and at the wood. "I said that there'd be company," she says.`], `She's on the step in an apron and a man's boots, and she's holding a shotgun the way that other people hold a broom. She has looked at your shoes, and [oldAt:with? at {old.first}'s hat,|at your tie,] and at the wood.`],
      says: { who: 'wife', t: `That's far enough. Which of them are you?` }, who: 'wife', mood: 'wary',
      answers: {
        cat: { say: `Undo your jacket, and give her the cat.`, needs: 'cat', hint: `It's the only thing you've got that's hers.`, does: [new Uses('cat'), new Esteem('wife', 'v2_woods_cat', 20), new Keeps('knows', 'yes'), new Keeps('catHome', 'yes'), new To('kitchen')], ends: `She puts the gun down on the step to do it. "Ten days," she says, to the cat. Then she says to you, "Wipe your feet."` },
        steak: { say: `"I believe that this is yours."`, needs: 'steak', hint: `It's a steak in a napkin. She'd know a good one.`, does: [new Uses('steak'), new Keeps('chops', 'yes'), new Esteem('wife', 'v2_woods_steak', 16), new Keeps('knows', 'yes'), new To('kitchen')], ends: `She unwraps it, there on the step. "I went in for four chops," she says, "and there weren't any. He's done nothing for ten days but wonder who'd had them." She looks up at the big house for some time. She holds the door open with her foot.` },
        lunch: { say: `"We came for lunch, and it hasn't gone well."`, hint: `It's true. She'd have heard the other kind already today.`, why: 'Your presence, and whether she\'s seen you before. She knows what a liar looks like, she\'s married to a policeman.', goes: [
          { odds: (q) => Math.min(0.95, by('presence', 0.4)(q) + (q.x.walked === 'yes' ? 0.2 : 0) + (withOld(q) ? 0.1 : 0)), does: [new Esteem('wife', 'v2_woods_said', 8), new Keeps('knows', 'yes'), new To('kitchen')], ends: `Her mouth moves, at one side. "No," she says. "I've been watching it." She lets you go in past her, and has a last look at the hill.` },
          { does: [new Moves('near', 30), new Moves('cold', 8), new Keeps('knows', 'yes'), new Passes()], ends: `"I'm sure," she says. She doesn't lift the gun and she doesn't put it down. You stand in her yard, and a wind gets up, and after ten minutes she says, "Oh, come in, then."` },
        ] },
        away: { say: `Lift your hat, and go round by the lane.`, hint: `She'd have something to tell her husband at supper.`, does: [new Moves('near', 14), (q) => walk(q as Play, 'lane')], ends: `She turns to watch you go, and the gun turns with her. "Mind the tank," she says. You wonder about that as far as the gate.` },
      },
    },
    kitchen: {
      words: [
        [(q) => (q as Play).at >= 21, `It's dark outside the window. There are fourteen paper masks on the table with the paint still wet, and four with nobody to wear them. There's a car turning in at the gate, and she knows the sound of it. "That'll be {sergeant.first}," she says. "He'll want his eggs."`],
        [(q) => still2(q), `She has moved the lamp nearer. "He was a farmer when I married him," she says. "Then he found out that he liked finding things out." [catHome:yes? The cat's on the range, with her back to all of you.|There's an empty saucer by the range, with a clean edge.]`],
        [(q) => still(q) && withOld(q), `{old.first} has taken off his jacket and is drying the cups. Nobody asked him to. He holds each one up to the window, and you can see men going past in it, very small.`],
        [still, `The window's steamed up, and you've rubbed a hole in it. They've got somebody down from a haystack. He's shaking hands with all of them.`],
        `There's a range, and a clock, and [oldAt:with? {old.first} has the good chair.|you've got the good chair.] She has put coffee in front of you, and gone back to painting whiskers on a paper mask. There's a telephone on the wall. The window looks out on the whole of the hill, and from here it's like watching ants.`,
      ],
      who: 'wife', mood: 'calm',
      answers: (s) => ({
        chops: { say: `"How did he come to be at the gate?"`, if: '!chops:yes', hint: `He's her husband. She'd know what he had for breakfast.`, does: [new Keeps('chops', 'yes'), new Passes()], ends: `"I went in for four chops," she says, "and there weren't any. There weren't any on the Friday, either. So he got to wondering who'd had them." She holds the mask away from her to look at it. "He does like a chop."` },
        ring: { say: `Use the telephone. Ring {dry.first}.`, if: (q) => q.there('dry') && q.x.rang !== 'yes' && (q as Play).at < 12, hint: `It's two hours by car, if {dry.he} starts now. The bill comes to this house.`, noise: 'phone', does: [new Keeps('rang', 'yes'), new Keeps('coming', (q) => q.at + 11), new Moves('near', 6), new Passes()], ends: `"Where are you?" says {dry.first}, who's got a cold. You say that you're in a policeman's kitchen. {dry.He} doesn't ask anything else. You can hear {dry.him} looking for {dry.his} keys.` },
        coffee: { say: `Drink your coffee.`, hint: `It's warm in here, and nobody has looked for you in it.`, if: () => s.times('kitchen:coffee') < 2, does: [new Moves('breath', 14), new Passes(2)], ends: [[(q) => withOld(q) && s.times('kitchen:coffee') < 2, `{old.first} asks her for the recipe for the cake, and writes it down. He's never boiled an egg in his life.`], [() => s.times('kitchen:coffee') > 1, `She fills it up again without asking. There's a photograph on the dresser of a thin young man with a pumpkin. "First prize," she says.`], `A line of men goes across the hill with sticks, poking at things. One of them goes in up to the waist. "That's the septic tank," she says.`] },
        mask: { say: `Take the brush, and do the whiskers.`, if: at(0, 20), once: true, hint: `They're for the school. They walk down through the village at half past four.`, does: [new Bond('wife', 'v2_woods_mask', 8), new Passes(2)], ends: `You do three cats and a pirate. There's measles, so there are four too many. "You've got a steady hand," she says. You've been told that before.` },
        wait: { say: `Sit by the range, and look at the clock.`, if: (q) => at(0, 20)(q) && s.seen('kitchen:mask') && s.times('kitchen:coffee') > 1, hint: `It's her husband's clock. It's four minutes fast, so that he's never late.`, does: [new Passes(3)], ends: `You must have shut your eyes. There's a blanket on your knees that wasn't there.` },
        walk: { say: [[(q) => withOld(q) || withFirst(q) || withTree(q), `Put the masks on, all of you, and walk down with the school.`], `Put a mask on, and walk down with the school.`], if: at(21), hint: `The road goes through the road block. So does the school.`, spot: 'masks', does: [new Ends('masks')] },
        eggs: { say: `Stay where you are, and pass him the salt.`, if: at(21), hint: `It's his chair, and his supper, and he's been looking for you since one.`, does: [new Ends('eggs')] },
        field: go('field', `Go back out by the field.`, `She won't mind. The cow will be pleased.`, { if: at(0, 20) }), lane: go('lane', `Go out by the lane.`, `It's twenty yards from her back door.`),
      }),
    },
    lane: {
      words: [
        [(q) => q.x.car === 'yes' && still(q), `The engine's warm. You've found a bag of humbugs in the glove box, and a glove. Something moves in the hedge, and it's a wren.`],
        ['car:yes', `It's where you left it on the Sunday, under the hawthorn, with the key in it and a rug on the back seat. There's room for you and three more. You can hear them coming through the wood, and they don't sound far off, and they don't sound near.`],
        [(q) => q.x.rang === 'yes' && (q as Play).at >= Number(q.x.coming), `There's a car with its lamps off, and {dry.first} is at the wheel in a scarf, blowing {dry.his} nose. {dry.He} has done two hours in an hour and fifty minutes. "Don't tell me," {dry.he} says. "I don't want to know."`],
        [(q) => at(18)(q), `Mud, and a wall, and two sets of tyre marks where the milk truck used to be. It's down at the halt. You can hear somebody rolling cans.`],
        [still, `The truck's engine coughs, and goes on. The driver's still up there with his chin on the wall. "There goes another," he says, to nobody.`],
        `Mud, and a wall, and a milk truck with nobody in it and the engine running. The driver has gone up to look over the wall with everybody else. The lane goes down to the halt one way, and to the road the other.`,
      ],
      who: (q) => (q.x.rang === 'yes' && q.at >= Number(q.x.coming) ? q.p('dry')?.id : withOld(q) ? q.n('old') : undefined), mood: 'warm',
      answers: () => ({
        drive: { say: `Get in, and drive.`, if: (q) => q.x.car === 'yes' || (q.x.rang === 'yes' && (q as Play).at >= Number(q.x.coming)), hint: [[(q) => withOld(q) || withFirst(q) || withTree(q), `With everybody who's here. It goes over the hill, and not by the road.`], `There are three empty seats, and you know who's still up there.`], spot: 'car', noise: 'engine', does: [new Ends('away')] },
        wait: { say: `Wait, and keep the engine warm.`, if: 'car:yes', hint: `People are still coming through the trees. So is somebody else.`, does: [new Moves('near', 10), new Passes(), (q) => { if (q.x.firstAt === 'barn') { q.x.firstAt = 'with'; (q as Play).comes(q.n('first')); (q as Play).log('{first.name} came out of the hedge at {now} with one shoe on.'); } }], ends: `You sit there with your hand on the key, and count to six hundred.` },
        buy: { say: `Show the milkman the stickpin.`, needs: 'pin', if: (q) => q.x.car !== 'yes' && at(0, 17)(q), hint: `It'd buy forty trucks. You only want the one, and for him not to have seen who took it.`, does: [new Uses('pin'), new Keeps('milk', 'yes'), new Ends('away')] },
        truck: { say: `Get in under the milk.`, if: (q) => q.x.car !== 'yes' && at(6, 17)(q), hint: `It goes to the halt. It doesn't matter who's driving, as long as he doesn't look.`, noise: 'engine', does: [new Keeps('passed', 'lane'), new Moves('cold', 6), new Moves('near', -30), (q) => { q.x.place = 'rail'; (q as Play).pass(); }], ends: `It's a mile, over stones, among forty cans. You know what's in all of them by the end, and one's cream.` },
        kitchen: calls(`Up to the back door of the farmhouse.`, `There's a light in the kitchen, and a smell of coffee.`),
        wood: go('wood', `Back up into the wood.`, `[car:yes? There's room for three, and there are thirty up there.|You've only just got out of it.]`), rail: go('rail', `Down to the halt.`, `One train stops there, for the milk.`), road: go('road', `Down to the road.`, `There's a lamp, and a table, and a queue.`),
      }),
    },
    rail: {
      words: [
        [at(22), `There's a lamp on the platform now. The milk train's in, and it breathes. The guard is up at the other end, counting cans, and the last door's open.`],
        [still2, `The rails have started to hum, and then they stop. The timetable has one train on it. Somebody has drawn a cow next to it, and it's good.`],
        [(q) => still(q) && withOld(q), `{old.first} is reading the timetable aloud, with his finger. There's one train on it. He gets to the bottom, and begins again.`],
        [still, `You've counted the cans, and there are forty. A heron has come down on the line, and is standing on one leg, and looks better dressed than you do.`],
        `One platform, one bench, forty cans of milk. It says ALDER FALLS on a board, in case anybody wonders where they are. There's nothing here to stand behind except milk. The train's at twenty past four.`,
      ],
      who: (q) => (withFirst(q) ? q.n('first') : withOld(q) ? q.n('old') : undefined), mood: 'uneasy',
      answers: () => ({
        train: { say: `Get in with the milk.`, if: at(22), hint: `It gets to New Harrow at seven. Nobody has ever checked a ticket on it.`, spot: 'train', noise: 'engine', does: [new Ends('train')] },
        wait: { say: `Sit down behind the cans, and wait.`, if: at(0, 21), hint: `It's a long time to look at milk, and the wind comes straight down the line.`, does: [new Moves('breath', 8), (q) => (q as Play).pass(LINE((q as Play).at + 1) === 'rail' && q.x.passed !== 'rail' ? 1 : 2)], ends: [[(q) => withFirst(q) && (q as Play).times('rail:wait') < 2, `{first.first} sits down as well. You've each tried to have the other one ruined. It turns out that {first.he} plays the harmonica.`], [(q) => (q as Play).times('rail:wait') > 1, `You move round the cans as the wind does. There's a skin of ice on the bucket by the pump, and you watch it get to the other side.`], `A farm dog comes along the platform, and smells you, and each can, and you again. It goes home.`] },
        brook: go('brook', `Back up the water.`, `You know what it's like in there.`), lane: go('lane', `Up the lane.`, `It's a hard hill, in those shoes.`),
      }),
    },
    road: {
      words: [[at(20), `They've put a lamp on the table, and there's a book on it. Everybody they've found is standing in a row with their hands in their armpits. A trooper's taking names. He has got to fifty-nine, and he has asked every one of them how it's spelled.`], `There are two cars across the road, and a trooper with a book. Four people that you know are standing by the ditch, looking at their feet. "A sick friend," one of them's saying. The trooper has written that down four times.`],
      says: { who: 'sergeant', t: `Good afternoon. Were you visiting the sick as well?` }, who: 'sergeant', mood: 'calm',
      answers: () => ({
        ...caught(`"No. I came for lunch." And give your right name.`, `Give {tree.name}'s name.`),
        back: { say: `"I'm only out for a walk." Go back the way you came.`, hint: `He'd look at your shoes. Then he'd look at you going.`, if: at(0, 19), does: [new Moves('near', 34), (q) => walk(q as Play, 'field')], ends: `He watches you as far as the hedge. "Mind the cow," he says.` },
      }),
    },

    // ------------------------------------------------------------ what comes by itself
    stopped: {
      at: [3, 24], now: true, again: true, if: (q) => !['house', 'kitchen', 'road'].includes(String(q.x.place)) && LINE((q as Play).at) === q.x.place && q.x.passed !== q.x.place, noise: 'heart',
      words: [
        ['place:barn', `The door goes back. Three of them come in with sticks, and start at the far end with the hay. They're working along it. A stick goes in, and somebody says "Ow", very quietly, and gets up with his hands in the air.`],
        ['place:wood', `There's a hat over the wall, and then another, and then there's a line of them, ten feet apart, coming through the trees with sticks. They're looking down. They aren't in a hurry. The nearest is whistling through his teeth.`],
        ['place:field', `A trooper has come over the wall. He has got one leg on each side of it, and he's looking straight at the field. He says good afternoon to the cow.`],
        ['place:lane', `A car comes up the lane in low gear, with a man on each running board. They're shining a torch along the wall, a yard at a time.`],
        ['place:rail', `Two of them are coming along the platform with a stick. They hit each can as they go by. It says milk, milk, milk. There are eleven more cans, and then there's you.`],
        `They're on the bank, over your head. A torch comes down through the leaves, and goes along the water, and stops at something. It's a sock.`,
      ],
      who: (q) => (withOld(q) ? q.n('old') : withFirst(q) ? q.n('first') : undefined), mood: 'afraid',
      answers: () => ({
        still: { say: `Keep still. Don't breathe.`, hint: `It's harder than it sounds, and it's harder with more of you.`, why: 'Your nerve, and who\'s with you. An old man who\'s out of breath coughs.', goes: [
          { odds: (q) => Math.max(0.15, by('nerve', 0.55, 0.94)(q) - (withOld(q) ? ((q as Play).g('breath') < 40 ? 0.2 : 0.06) : 0) - (withTree(q) ? 0.08 : 0) + (q.x.able === 'yes' && withFirst(q) ? 0.08 : 0)), does: [passed, new Moves('near', -30), new Moves('cold', 5), new Passes()], ends: [
            [(q) => (q as Play).has('cat') && !(q as Play).seen('mewed'), `The cat says something, from inside your jacket. "Puss," says a trooper. "Here, puss." You feel her think about it. She puts all her claws into you, and stays. They go by.`],
            [withOld, `{old.first} has shut his eyes and got hold of your thumb. They go by. When you look at him he's asleep, or he's being polite.`],
            ['place:rail', `Milk, milk, milk. They stop one can short of you, because there's a bench. "I'd give a week's pay for a hot dinner," one of them says.`],
            ['place:field', `He looks at the scarecrows, and there are three. He counts them again. Then his friend shouts something about soup, and he takes his leg back.`],
            `They go by. One of them's so near that you could have done up his bootlace. "I'd give a week's pay for a hot dinner," he says, and the next one laughs.`] },
          { does: [new Moves('near', 40), new To('asked')], ends: [[withOld, `{old.first} coughs. He does it into his hat, and it's a good hat, but it isn't that good.`], ['place:rail', `Milk, milk, "Ow".`], `You've stood on the only dry stick in the county.`] },
        ] },
        send: { say: `Push {first.first} out in front of them.`, if: withFirst, hint: `They'd stop to write {first.him} down. {first.He} wouldn't ever stop writing you down.`, hard: true, sure: 'They\'ll have the king. Do it?', noise: 'shut', does: [new Keeps('firstAt', 'caught'), (q) => { (q as Play).leaves(q.n('first')); passed(q); q.x.sold = 'yes'; }, new Dread('first', 'v2_woods_sold', 40), new Name('honour', -10), new Moves('near', -34), new Passes()], ends: `{first.He} goes down on {first.his} hands and knees in front of the torch. {first.He} gets up, and dusts them, and says {first.he} has been looking for a cat. {first.He} doesn't turn round. You'd have felt better if {first.he} had.` },
        stand: { say: `Stand up, and say good afternoon.`, hint: `You wouldn't be found, then. You'd have introduced yourself.`, does: [new To('asked')] },
      }),
    },
    asked: {
      words: [[(q) => q.x.boy === 'kind' && !(q as Play).seen('asked:boy'), `He's got the pencil out before he looks up. Then he looks up. It's the boy from the wood, with your directions still on the back of his hand in ink.\n\nThere are two more behind him, thirty yards off, hitting a bush.`], `"Well, now," he says. He's about twenty-four, and he's as cold as you are. He gets a pencil out from under his hat, and a book, and he licks the pencil. "Name? And if it's a sick friend, I've run out of room for them."`],
      answers: () => ({
        boy: { say: `"Did you find the road?"`, if: is('boy', 'kind'), once: true, hint: `He owes you a road. He's got a sergeant, too.`, does: [passed, new Moves('near', -40), new Passes()], ends: `He goes red. "Yes, thank you," he says. He puts the pencil back under his hat, and turns round, and shouts that there's nothing here but a farmer.` },
        ...caught(`Give him your right name, and spell it for him.`, `Give {tree.name}'s name.`),
        steak: { say: `"Have you had your lunch?" Give him the steak.`, needs: 'steak', if: (q) => q.x.place !== 'house', hint: `He's been out since one with an apple. There's nobody watching him but you.`, does: [new Uses('steak'), passed, new Moves('near', -36), new Passes()], ends: `He looks behind him, and he smells it. He puts the pencil away to have both hands. "I never saw you," he says, with his mouth full. "I never saw this, either."` },
        talk: { say: `Let {old.first} talk to him.`, if: (q) => withOld(q) && !(q as Play).seen('asked:talk'), hint: `He'd ask the boy about his mother. He'd want to know, too.`, why: 'How much breath he\'s got.', goes: [
          { odds: (q) => Math.min(0.75, 0.1 + (q as Play).g('breath') / 130), does: [passed, new Moves('near', -30), new Moves('breath', -6), new Passes()], ends: `It turns out that she's got a leg. {old.first} knows about legs. When the whistle goes the boy says that he'd better be off, and has gone forty yards before he looks at his book.` },
          { does: [new Moves('breath', -10), new To('asked')], ends: `{old.first} gets as far as "Young man", and has to stop, and hold on to you. The boy waits. He was nicely brought up. He's still got the pencil.` },
        ] },
        off: { say: `Run.`, hint: `He's twenty-four. He's got boots on.`, why: 'Your nerve, and what\'s on your feet.', if: (q) => !withOld(q) && q.x.place !== 'house', goes: [
          { odds: (q) => by('nerve', 0.12, 0.7)(q) + (q.x.boots === 'yes' ? 0.25 : 0), does: [new Moves('near', -20), new Moves('cold', 6), (q) => { passed(q); walk(q as Play, NEXT[String(q.x.place)].find((k) => k !== 'road' && LINE((q as Play).at + 1) !== k) ?? 'brook'); }], ends: `You go through a hedge that you'd have gone round this morning. He comes as far as the hedge. "Sir," he shouts, "you've dropped something." You don't go back to see what.` },
          { does: [new Ends('torches')] },
        ] },
      }),
    },
    lost: {
      at: [7, 17], if: (q) => ['wood', 'brook', 'field', 'lane'].includes(String(q.x.place)) && LINE((q as Play).at) !== q.x.place, noise: 'fall',
      title: `Somebody else who's lost`,
      words: `Somebody comes through the hedge backwards. It's a trooper, a big fair boy of about twenty, by himself, and wet to the waist. He has lost his whistle, and his hat, and the rest of them.\n\nHe looks at you. You've got leaves in your hair, and mud to the knee. You can see him decide what you are.`,
      answers: {
        kind: { say: `"Down there, and left at the oak."`, hint: `He thinks that you live here. He'd remember who was nice to him.`, does: [new Keeps('boy', 'kind'), new Moves('near', 6), new Passes()], ends: `He writes it on the back of his hand. "Thank you very much," he says. "I'm looking for sixty people," he says. You say that you'll shout.` },
        map: { say: `Give him the menu. There's a map on the back.`, needs: 'menu', hint: `It'd be one thing less to be found with. He might turn it over.`, does: [new Uses('menu'), new Keeps('boy', 'kind'), new Moves('near', -14)], ends: `He holds it the right way up, and then the other way up, and thanks you. He's nearly at the gate when he turns it over. You see him read it. "Steak," he says, to himself, and walks into the gate.` },
        wrong: { say: `"Through there. Straight on. You can't miss it."`, hint: `It's the septic tank. They'd all have to come and help, and you'd have the hill to yourself.`, does: [new Keeps('boy', 'tank'), new Moves('near', -45), new Name('cunning', 3), new Passes()], ends: `There's a shout, and then there are a lot of whistles, all going the same way. It takes nine of them and a gate to get him out. He'll live. He won't be let in anywhere.` },
      },
    },
    offer: {
      at: [6, 21], if: (q) => withOld(q) && withFirst(q) && ['wood', 'brook', 'field', 'lane'].includes(String(q.x.place)) && (q as Play).g('breath') < 62, weight: 3,
      title: `Arithmetic`,
      words: `{first.name} waits until {old.first} has stopped to do up a shoe. {first.He} takes you by the elbow, and turns you round, so that you've both got your backs to him.\n\n"Three of us won't get out of here," {first.he} says. "Two would. Put him behind a wall in his hat, and they'll find him in an hour, and give him cocoa. You know that I'm right."`,
      who: 'first', mood: 'wary',
      answers: {
        no: { say: `"You go, then."`, hint: `{first.He}'d go. You'd be two, and it'd be the wrong two.`, does: [(q) => { q.x.firstAt = q.x.able === 'yes' ? 'gone' : 'caught'; (q as Play).leaves(q.n('first')); }, new Slight('first', 'v2_woods_go', 8), new Esteem('old', 'v2_woods_stayed', 14)], ends: [['able:yes', `{first.He} looks at you, and at the wall. {first.He} goes over it like somebody half {first.his} age. You never hear a sound from the other side. "Has {first.he} gone?" says {old.first}, doing up the other shoe. "Good. {first.He} breathes through {first.his} mouth."`], `{first.He} goes over the wall. You hear {first.him} for a long time. Then you hear a whistle, and then you don't hear {first.him}. {old.first} is doing up the other shoe.`] },
        ask: { say: `"Ask him."`, hint: `He'd want to be asked. He might say yes.`, blind: true, goes: [
          { odds: 0.6, does: [new Keeps('lean', 'yes'), new Moves('breath', 18), new Bond('old', 'v2_woods_carried', 12), new Shame('first', 'v2_woods_asked', 6), new Passes()], ends: `"It's my heart that's bad," says {old.first}. "There's nothing wrong with my ears." He holds out an arm, and it isn't to you. {first.first} looks at it. Then {first.he} takes it, and they go on ahead, not talking, like people at a wedding.` },
          { does: [new Keeps('oldAt', 'left'), (q) => (q as Play).leaves(q.n('old')), new Bond('old', 'v2_woods_asked_him', 10), new Passes()], ends: `"I've been thinking the same thing since the gate," says {old.first}. He goes and sits down behind the wall, and arranges his coat. "I'm visiting a sick friend," he says, to see how it sounds. He won't get up again, and he won't discuss it.` },
        ] },
        leave: { say: `Put him behind the wall.`, hint: `{first.He} is right. That's what's wrong with it.`, hard: true, sure: 'He\'ll be by himself. Do it?', does: [new Keeps('oldAt', 'left'), (q) => (q as Play).leaves(q.n('old')), new Slight('old', 'v2_woods_left', 22), new Bond('first', 'v2_woods_sums', 14), new Name('honour', -10), new Passes()], ends: `He lets the two of you do it. He's very light. "Is it far?" he says, when he's sitting down, and {first.first} says that it isn't, and that you'll be back in a minute. "Of course you will," says {old.first}.` },
      },
    },
    temper: {
      at: [8, 21], if: (q) => withTree(q) && !['kitchen'].includes(String(q.x.place)), weight: 2, noise: 'slam',
      title: `It's a new car`,
      words: `{tree.name} has stopped dead. {tree.He} has remembered {tree.his} car. It's in the barn, it's nine days old, and some farm boy in a hat is going to be sitting in it.\n\n{tree.He}'s going back. {tree.He} says so, and it can't be the first time today that they've heard {tree.him} in the next county.`,
      who: 'tree', mood: 'angry',
      answers: {
        colour: { say: `"What colour is it?"`, hint: `You'd hear about it. You'd hear about the seats. {tree.He}'d be walking while {tree.he} told you.`, does: [new Moves('near', 6), new Moves('breath', -4), new Passes()], ends: `"Midnight blue," says {tree.first}. That's ten minutes, and the seats are another five. {tree.He} has been going the right way the whole time, with {tree.his} trousers held together at the back.` },
        shut: { say: `"Then go and get it."`, hint: `{tree.He} would. They'd all go and look, and you'd be somewhere else.`, does: [new Keeps('treeAt', 'caught'), (q) => (q as Play).leaves(q.n('tree')), new Moves('near', -40), new Slight('tree', 'v2_woods_car', 12), new Passes()], ends: `{tree.He} does. You can follow it all by ear: the barn door, the horn, and then a great many people telling {tree.him} to get out of it. {tree.He} asks them if they know who {tree.he} is. They say that they'd like to.` },
        sit: { say: `Trip {tree.him} up, and sit on {tree.him}.`, hint: `{tree.He}'s bigger than {tree.he} looks. {tree.He}'d thank you for it, in about a year.`, why: 'Your nerve.', goes: [
          { odds: by('nerve', 0.45), does: [new Moves('cold', 6), new Esteem('tree', 'v2_woods_sat', 10), new Passes()], ends: `It's like sitting on a pony. After a while {tree.he} stops, and there's just breathing. "It's only a car," {tree.he} says, into the leaves. You get up. Neither of you brushes the other one down.` },
          { does: [new Moves('near', 36), new Moves('cold', 10), new Passes()], ends: `{tree.He} gets you by the lapels, and you both go down the bank, and there's nothing at the bottom of it but more bank. When you stop, {tree.he} says that it's only a car. Somebody has heard you.` },
        ] },
      },
    },
    phone: {
      at: [10, 20], if: (q) => q.x.place === 'kitchen', noise: 'phone',
      words: `The telephone rings, and she looks at you, and picks it up. "{wife.last}," she says. She listens. It's a man's voice, a long way off and out of breath.\n\nShe puts her hand over the mouthpiece. "He's at the road," she says. "He wants to know if I've seen anybody." She waits. "What have I seen?"`,
      who: 'wife', mood: 'wary',
      answers: {
        cat: { say: `"Only the cat."`, hint: [[is('catHome', 'yes'), `It's true, and she's a bad liar.`], `She hasn't, not for ten days. He'd know that, if he was listening.`], goes: [
          { when: is('catHome', 'yes'), does: [new Moves('near', -20), new Passes()], ends: `"Only the cat," she says. There's a silence, and then you can all hear him, right across the kitchen. "She's come home?" says {sergeant.name}. "Is she all right?"` },
          { odds: 0.55, does: [new Moves('near', -10), new Passes()], ends: `"Only the cat," she says, and hangs up, and looks at the receiver. "Now I'll have to find one," she says.` },
          { does: [new Moves('near', 45), new Passes()], ends: `"Only the cat," she says. You hear him stop breathing. "What cat?" he says. She says that somebody's at the door, and hangs up. "He'll be coming home for his supper early," she says.` },
        ] },
        barn: { say: `"Somebody in the barn."`, hint: `They'd all go back to it. There's somebody in it.`, does: [new Moves('near', -35), new Name('honour', -4), (q) => { if (q.x.firstAt === 'gone') q.x.firstAt = 'caught'; }, new Passes()], ends: `She looks at you while she says it. From the window you can see them all turn round on the hill, like a flock. In a while they come out with three pairs of silk socks. She doesn't fill your cup.` },
        truth: { say: `"Tell him that I'm here."`, hint: `She'd like you for it. He's her husband, and she's never lied to him yet.`, does: [new Esteem('wife', 'v2_woods_truth', 18), new Moves('near', 12), new Passes()], ends: `"There's one of them in the kitchen," she says. "[oldAt:with? Two of them. They're|{you.He}'s] having coffee." It makes him laugh so much that he has to pass it on. You can hear it going down the line of cars. He says that he hasn't got time for jokes.` },
      },
    },
    heart: {
      at: [0, 24], now: true, again: true, if: (q) => withOld(q) && (q as Play).g('breath') <= 12 && !['house', 'kitchen'].includes(String(q.x.place)), noise: 'heart',
      title: `One moment`,
      words: [[(q) => (q as Play).seen('heart:king'), `{old.first} says, "One moment," again. He sits down where he is. He has got his hat on his knees. This time he shuts his eyes, and he's listening to something, and it isn't you.\n\nThere's one doctor for ten miles, and he's at the road block with the police.`], `{old.first} says, "One moment," and sits down where he is, on the ground, in his good trousers. He's the colour of the sky. He has got his hat on his knees, and he's holding it by the brim with both hands.\n\nThere's one doctor for ten miles, and he's standing at the road block with the police, in case anybody falls over.`],
      who: 'old', mood: 'grief',
      answers: {
        carry: { say: `Get him on your back, and go down to the road.`, hint: `It's the only doctor there is. They'd write both of you down.`, does: [new Ends('carried')] },
        king: { say: `"{first.first}. Take his other arm."`, if: (q) => withFirst(q) && !(q as Play).seen('heart:king'), hint: `{first.He} was going to say a few words about him, after the coffee. {first.He}'d be carrying him instead.`, does: [new Moves('breath', 34), new Keeps('lean', 'yes'), new Bond('old', 'v2_woods_carried', 16), new Moves('near', 10), new Passes()], ends: `{first.He} looks at you, and then {first.he} does it. For a quarter of a mile the two of you carry him in a chair made of your hands. "I never thought I'd live to see this," says {old.first}, who may not.` },
        stay: { say: `Sit down next to him.`, hint: `He isn't asking you to go for anybody.`, does: [new Ends('brook')] },
        on: { say: `Leave him your coat, and go on.`, needs: 'coat', hint: `They'd find him. They'd be here in half an hour. It's got your name in it.`, hard: true, sure: 'He\'ll be by himself. Go?', does: [new Uses('coat'), new Keeps('coat', 'left'), new Keeps('oldAt', 'left'), (q) => (q as Play).leaves(q.n('old')), new Slight('old', 'v2_woods_left', 20), new Name('honour', -8), new Passes()], ends: `"That's right," he says. "Go on." He's looking for the armhole. When you look back from the wall he has got his hat on again, and he's sitting up very straight, for whoever comes.` },
      },
    },
  },
  ends: {
    masks: { word: 'Trick or treat', good: true, home: 'Take the mask off', words: [
      [withFirst, `Eleven children, a teacher with a lantern, and the rest of you, in paper faces with whiskers. The trooper holds the lamp up, and asks each of them what they've come as.\n\n"A gangster," you say. He says that's very good, and gives you an apple.\n\n"And you?" he says to {first.first}.\n\nIt's a while before anything comes out of the mask. "I was going to be the king," {first.first} says.\n\n"There's always one," says the trooper.`],
      [withOld, `Eleven children, a teacher with a lantern, and the two of you, in paper faces with whiskers. The trooper holds the lamp up, and asks each of them what they've come as.\n\n"A gangster," you say. He says that's very good, and gives you an apple.\n\nHe has to bend down for {old.first}, who's out of breath, and has hold of a small pirate's hand. "And what are you?"\n\n"Tired," says {old.first}. He gets two apples.`],
      `Eleven children, a teacher with a lantern, and you, in a paper face with whiskers. The trooper holds the lamp up. He asks each of them what they've come as, and each of them tells him.\n\n"And what have you come as?" he says to you.\n\n"A gangster."\n\n"That's very good," he says, and he gives you an apple.`],
      does: [brought, new Name('cunning', 8), new Tally(`You've still got the apple.`)] },
    away: { word: 'Over the hill', good: true, home: 'Turn the lamps on', words: [
      ['milk:yes', `He holds it up to the light, and he looks at you, and he looks at his truck. "It pulls to the left," he says, and gets down.\n\nYou go over the top with the lamps off and forty cans of milk in the back, all talking at once. It does pull to the left. By the time that you get to New Harrow there's butter in some of them.`],
      [(s) => withOld(s) || withFirst(s) || withTree(s), `You go over the top with the lamps off, in low gear, with people lying on the floor in the back with their feet in each other's faces. Nobody says a word for fourteen miles. Then somebody starts to laugh, and it goes all round the car, and nobody can stop.`],
      `You go over the top with the lamps off, in low gear. There are three empty seats. In the mirror there's a line of torches going down the hill, and from here it's rather pretty. You drive for eleven miles before you turn the heater on.`],
      does: [(s) => { s.x.full = withOld(s) || withFirst(s) || withTree(s) ? 'yes' : 'no'; }, brought, new Name('cunning', 5), (s) => { if (s.x.full === 'yes') new Standing(6).run(s); }, (s) => (s as Play).mark(s.x.milk === 'yes' ? 'There\'s a milkman upstate with a diamond in his tie. He says that he found it in a hedge.' : s.x.full === 'yes' ? 'There are people alive who\'ll never forget the floor of that car.' : 'There was room for three.')] },
    cars: { word: 'Delivered', good: true, home: 'Shut the door quietly', words: [
      [(s) => withOld(s) || withFirst(s), `At ten past five they come for the cars. They've got a list, and a boy for each. Yours sings. He's a careful driver, and he takes you down the hill, past the lamp and the table and the row of people with their hands in their armpits, and through the gates of the barracks, and parks.\n\nYou give him a minute. Then two rugs sit up and look at each other. It's midnight before you've walked to a bus.`],
      `At ten past five they come for the cars. They've got a list, and a boy for each. Yours sings. He's a careful driver, and he takes you down the hill, past the lamp and the table and the row of people with their hands in their armpits, and through the gates of the barracks, and parks.\n\nYou give him a minute. Then you get out on the other side, and wish good night to the man on the gate. He says mind how you go.`],
      does: [brought, new Name('cunning', 9), new Standing(3), new Tally(`They looked in every place at Alder Falls once.`)] },
    train: { word: 'The milk train', good: true, home: 'Get down', words: [
      [withFirst, `It takes two hours and forty minutes, and it stops for every cow. {first.name} finds half a cheese. {first.He} cuts it in two, and gives you the bigger piece, and looks at it, and says nothing. At New Harrow you get down on different sides. You'll never be able to tell anybody, and neither will {first.he}, and there's nobody else who'd know.`],
      [withOld, `It takes two hours and forty minutes, and it stops for every cow. {old.first} sits on a can with his hat on his knees, and holds the lantern for you, and tells you about a train that he was on in the old country with a goat. The goat had a ticket. When you get to New Harrow he asks you not to tell his doctor about the cream.`],
      `It takes two hours and forty minutes, and it stops for every cow. You're home by seven, smelling of cream. Somebody asks you how lunch was.`],
      does: [(s) => { s.x.pair = withFirst(s) ? 'yes' : 'no'; }, brought, new Tally(`[pair:yes? Two people know where you were today. The other one's {first.name}.|The guard counted forty cans, and one passenger, and wrote down the cans.]`)] },
    eggs: { word: 'His own kitchen', good: true, home: 'Say good night', words: [
      [withOld, `{sergeant.name} hangs his hat up, and turns round, and there you both are. {old.first} has got up, to give him his chair back. He looks at the two of you, and at his wife, and at the clock. Then he sits down, and she puts four eggs in front of him.\n\n"I've been looking for you all day," he says.\n\nHe eats them. "I'm going to wash my hands," he says. "It takes me ten minutes. I do it at the front."`],
      `{sergeant.name} hangs his hat up, and turns round, and there you are. He looks at you, and at his wife, and at the clock. Then he sits down, and she puts four eggs in front of him.\n\n"I've been looking for you all day," he says.\n\nHe eats them. "I'm going to wash my hands," he says. "It takes me ten minutes. I do it at the front."`],
      does: [brought, new Esteem('sergeant', 'v2_woods_eggs', 10), new Keeps('seen', 'yes'), new Tally(`{sergeant.name} knows your face. He never wrote it down.`)] },
    lunch: { word: 'Second helping', good: true, home: 'Fold your napkin', words: [
      ['cook:yes', `He wants to know how you get the fat to go like that. You tell him something about butter. He writes it down, under sixty numbers and no names, and shakes your hand, and says that he's sorry about your afternoon.\n\nAt five you walk down the drive in the cook's hat, with the cook. He asks you if you've ever thought of doing it for a living.`],
      ['talked:yes', `It's dark when {old.first} gets to his wedding. {sergeant.name} has had pudding, and he has his chin on his hand. Twice somebody has come to the door with a lamp to ask him something, and he's told them to wait. "And did you ever see her again?" he says.\n\nIt's ten to five. He looks at his pencil. He's never taken the top off it. "I'd better go and see what they've got," he says.`],
      ['past:yes', `You say good evening. He says good evening. You do your gloves up, on the top step, one button at a time, and he watches you do it, and there isn't anything that he's allowed to say. Everybody else ran, and he's got every one of their names.\n\n"I don't know what I'd have done," says {sergeant.name} to your back, "if you'd all just stayed in there."`],
      ['fed:yes', `He eats it sitting down, with the plate on his knees. He eats it all, and then he looks at the plate. "I know that butcher," he says. "She went in for four chops, and there weren't any." He thinks about it, and you watch him get there. "Well, I'm damned," says {sergeant.name}.\n\nEverybody else ran, and he's got their names. He gives you back the chair. "I don't know what I'd have done," he says, "if you'd all just stayed in there."`],
      [isnt('stayed', 'yes'), `You come in by the pantry, and it's nearly dark, and there's a place laid. {host.first} looks at your trousers and says nothing. {sergeant.name} has been on the porch since one, and he hasn't got a paper, and at ten to five he goes home for his eggs.\n\nThe pudding was plums. You have it with a rug round you, next to the stove.`],
      `They were on the porch until ten to five, and nobody came with a paper. Everybody else ran, and he has got every one of their names. "I don't know what I'd have done," {sergeant.name} says to you from the step, "if you'd all just stayed in there."\n\nYou had two steaks, in the end. They were very good.`],
      does: [(s) => { if (withOld(s)) { s.x.oldAt = 'home'; new Esteem('old', 'v2_woods_lunch', 14).run(s); } if (withFirst(s)) { s.x.firstAt = 'home'; new Owes('first', s.x.apron === 'yes' ? 'v2_woods_plates' : 'v2_woods_first', s.x.apron === 'yes' ? 20 : 30).run(s); } if (withTree(s)) { s.x.treeAt = 'home'; new Owes('tree', 'v2_woods_tree', 34).run(s); } s.x.coat = 'mine'; s.x.ate = 'yes'; }, settle, new Name('cunning', 6), (s) => (s as Play).mark(s.x.oldAt === 'home' ? '{old.name} asked for the end piece, and got it.' : 'Your shoes are cleaner than anybody else\'s.'), (s) => { if (s.x.apron === 'yes') (s as Play).mark('{first.name} washed a hundred and twenty plates, and broke two.'); }, (s) => { if (s.x.cut === 'yes') (s as Play).mark('You\'ve got everybody\'s name in an envelope, and nobody else knows it.'); }] },
    name: { word: 'Spelled right', words: [
      ['stayed:yes', `He writes it down, and reads it back to you. "And what were you doing here?" he says. "Eating," you say. He looks at your plate, and he can't say that you weren't. He has sixty numbers in that book and one name.\n\nIt was perfectly legal. They'll have the rest of the names by dark, off the hill, and it'll be on the front page tomorrow with yours at the top. It won't ever come off.`],
      `He writes it down, and reads it back to you. "And what were you doing up there?" he says. "Eating," you say. He waits for the rest of it, and there isn't any. He says that in that case you'd better go home, and he gets somebody to drive you to the station with a blanket round you.\n\nIt was perfectly legal. It'll be on the front page tomorrow, with sixty others, and it won't ever come off.`],
      does: [taken, new Heat(18), new Name('honour', 6), new Tally(`They've got your name, and it's the right one.`)] },
    wrong: { word: 'Two of them', good: false, words: `He writes it down. He looks at it for some time, and turns back a page. "That's funny," he says. "I've got one of those." He holds up the lamp, and at the end of the row there's {tree.name}, with a leaf in {tree.his} hair, giving you a look that you could've lit a stove with.`,
      does: [(s) => { s.x.treeAt = 'caught'; s.x.lied = 'yes'; }, taken, new Heat(28), new Dread('tree', 'v2_woods_name', 18), new Tally(`A right name is legal. A wrong one's thirty days, or a fine, and you paid the fine.`)] },
    carried: { word: 'On your back', good: true, words: `He weighs nothing. He tells you to mind the wall. You come out on to the road with both hands full, and everybody stops talking, and a trooper takes his own coat off and puts it on the ground.\n\nThe doctor listens to him for some time. "Who brought him down?" he says. They want it for the book. You spell it for them.`,
      does: [(s) => { s.x.oldAt = 'saved'; if (withFirst(s)) { s.x.firstAt = 'home'; new Owes('first', 'v2_woods_first', 14).run(s); } if (withTree(s)) s.x.treeAt = 'home'; }, listed, settle, new Owes('old', 'v2_woods_back', 60), new Marker('old', 'life', 'half a mile, on your back'), new Heat(18), new Name('honour', 14), new Standing(5), new Tally(`{old.name} is alive.`), new Tally(`You're both on the list. His is the only name on it with "carried" written after it.`)] },
    brook: { word: 'Twenty minutes', good: false, words: `He asks what time it is, and you tell him. He asks if it's stopped raining. It hasn't rained all day. After a while you see that he's put the hat on your knees, and not on his own.\n\nThey find you there. They take their own hats off. Nobody asks you for your name until you've stood up.`,
      does: [(s) => { s.x.oldAt = 'dead'; if (withFirst(s)) s.x.firstAt = 'home'; if (withTree(s)) s.x.treeAt = 'home'; }, listed, settle, new Dies('old', 'a bad heart', undefined, { place: 'in the woods at Alder Falls' }), new Heat(12), new Name('honour', 10), new Tally(`{old.name} died with somebody next to him.`)] },
    torches: { word: 'Sixty-one', good: false, words: `First it's one torch and then it's six, and they're all looking at you. Somebody puts a blanket round you that smells of dog. You try to say your name, and your mouth won't do it, so they take your wallet out for you and copy it down.\n\n"That's sixty-one," somebody says. "Can we go home?"`,
      does: [taken, new Heat(20), new Health('you', -14), new Tally(`You were the last one that they found.`)] },
  },
  seats: (s) => [
    ...(withOld(s) || (s.x.oldAt === 'house' && s.x.place === 'house') ? [{ id: s.n('old'), note: s.g('breath') < 40 ? 'out of breath' : 'in no hurry', mood: s.g('breath') < 40 ? 'uneasy' as const : 'calm' as const }] : []),
    ...(withFirst(s) ? [{ id: s.n('first'), note: s.x.apron === 'yes' ? 'washing up' : s.x.able === 'yes' ? 'good at this' : 'holding your sleeve', mood: s.x.able === 'yes' ? 'wary' as const : 'afraid' as const }] : []),
    ...(withTree(s) ? [{ id: s.n('tree'), note: 'swearing', mood: 'angry' as const }] : []),
    ...(s.x.place === 'house' && s.at < 3 ? [{ id: s.n('host'), note: 'the host', mood: 'uneasy' as const }] : []),
  ],
  // only what he can see from there, or has been told: never where the line is, unless they're in front of him or somebody up a tree has said so
  drawn: (s) => {
    const b = s.v.beat, view = s.v.end ?? (['bed', 'ill'].includes(b) ? 'bed' : b === 'gun' ? 'step' : ['fork', 'porch', 'paper', 'last', 'guest', 'pantry'].includes(b) ? 'porch' : ['asked', 'lost'].includes(b) ? b : String(s.x.place));
    return { place: s.x.place, view, map: (s.has('menu') || s.x.walked === 'yes') && !s.v.end && !['house', 'kitchen'].includes(String(s.x.place)), step: s.at, dark: s.at >= 20 || (!!s.v.end && !['name', 'wrong'].includes(s.v.end)), dusk: s.at >= 16, hat: b === 'stopped', up: s.x.treeAt === 'up' && s.x.place === 'wood' ? { id: s.n('tree') } : undefined, car: s.x.place === 'lane' && (s.x.car === 'yes' || (s.x.rang === 'yes' && s.at >= Number(s.x.coming))), gone: s.at >= 18, train: s.x.place === 'rail' && s.at >= 22, crows: s.at < 17 ? 2 : 1, pin: !s.seen('brook:pin'), cat: !s.seen('barn:cat'), back: s.x.catHome === 'yes', line: s.seen('wood:ask') ? LINE(s.at) : undefined };
  },
  sense: (s, open) => {
    const take = (...ks: string[]) => ks.find((k) => open.includes(k)) ?? open[open.length - 1], b = s.v.beat, tired = withOld(s) && s.g('breath') < 45, plain: Record<string, readonly string[]> = {
      window: ['up'], bed: ['hat', 'coat', 'down'], heart: ['king', 'carry'], gun: ['steak', 'cat', 'lunch'], stopped: ['still'], asked: ['boy', 'steak', 'talk', 'name'], ill: ['chill'], lost: ['map', 'kind'], offer: ['ask'], temper: ['colour'], phone: s.x.catHome === 'yes' ? ['cat'] : ['truth'],
      fork: ['no'], porch: ['tour'], pantry: ['in'], paper: ['wait'], last: ['lamp'], guest: ['mine'], kitchen: [tired ? 'eggs' : 'walk', 'chops', 'mask', 'coffee', 'wait'], rail: ['train', 'wait'], road: ['name'],
    };
    if (plain[b]) return take(...plain[b]);
    // to where they've already looked, and then to wherever there's a kitchen. Two old enemies go down the water to the train, if the old man can
    const both = withFirst(s);
    if (b === 'house') return s.at < 3 ? take('menu', s.x.seat === 'door' ? 'barn' : 'steak', 'brook') : s.at < 6 ? take('steak', 'brook') : s.at < 9 ? take('steak', 'wait') : both && !tired ? 'brook' : 'barn';
    if (b === 'brook') return s.at < 6 ? take('coat', 'still') : both ? (s.at < 13 ? take('pin', 'wood') : 'rail') : s.at < 13 ? 'house' : 'wood';
    if (b === 'barn') return s.at < 9 ? take('first', 'cat', 'house') : s.at >= 18 ? 'rug' : s.at < 12 ? take('cat', 'rest') : s.x.car === 'yes' ? 'wood' : !tired && s.at >= 14 ? 'field' : take('cat', 'rest');
    if (b === 'wood') return s.x.car === 'yes' && s.seen('wood:ask') ? 'lane' : take('ask', 'pages', s.at >= 13 && s.g('near') < 50 ? 'down' : 'ask', tired ? 'rest' : 'ask', both ? 'brook' : s.at >= 16 || s.at < 9 ? 'field' : 'barn');
    if (b === 'field') return 'kitchen'; return take('drive', 'kitchen');
  },
  leave: 'Somebody sensible plays the rest of it: they go to where the troopers have already looked, and then to wherever there\'s a kitchen.',
  tune: 'hush', gives: ['list', 'oldAt', 'firstAt', 'treeAt', 'ill', 'chops', 'rang', 'knows', 'seen', 'stayed', 'ate', 'lied', 'sold', 'cut', 'read', 'pair', 'apron', 'boy', 'sergeant', 'wife', 'other', 'dry'],
  memories: {
    v2_woods_said: '{who} told {you} the truth on {your} own back step, in {yr}, and it was about lunch.',
    v2_woods_truth: '{who} wouldn\'t let {you} tell a lie down the telephone, in {yr}.',
    v2_woods_chair: '{who} passed {you} a chair and a steak out of a window, in {yr}.',
    v2_woods_past: '{who} walked out past {you} in {yr}, doing up {who}\'s gloves.',
    v2_woods_apron: '{who} gave {you} an apron in {yr}, on the day that {you} was going to be king.',
    v2_woods_plates: '{you} did the washing up in {yr}, and nobody ever knew except {who}.',
    v2_woods_blind: '{who} looked at {you} through a pantry window in {yr}, and pulled the blind down.',
    v2_woods_go: '{you} did some arithmetic for {who} in the woods in {yr}, and was told to go, then.',
    v2_woods_stayed: '{who} could have left {you} behind a wall in {yr}. {you} heard all of it.',
    v2_woods_asked: '{who} made {you} say it to the old man\'s face, in {yr}.',
    v2_woods_asked_him: '{who} asked {you} in {yr}, and didn\'t decide it for him.',
    v2_woods_sums: '{you} and {who} put an old man behind a wall in {yr}, and agreed that it was only sense.',
    v2_woods_car: '{who} told {you} to go back for the car, then, in {yr}.',
    v2_woods_sat: '{who} sat on {you} in a wood in {yr}, until it passed.',
    v2_woods_hat: '{who} went back for {your} hat, at Alder Falls, in {yr}, with the police at the gate.',
    v2_woods_ran: '{who} went out through the kitchen at Alder Falls in {yr}, and didn\'t look round for {you}.',
    v2_woods_coat: '{who} took off {who}\'s coat for {you}, standing in a brook, in {yr}.',
    v2_woods_carried: '{who} made a chair out of hands for {you} in {yr}, and carried him in it.',
    v2_woods_back: '{who} carried {you} half a mile to a doctor in {yr}, and the police wrote it down.',
    v2_woods_left: '{who} left {you} sitting on the ground at Alder Falls in {yr}. It was a good coat.',
    v2_woods_old: '{who} got {you} home from Alder Falls in {yr}, hat and all.',
    v2_woods_first: '{who} got {you} out of the woods in {yr}, on the day that {you} was going to be king.',
    v2_woods_tree: '{who} got {you} down out of a tree in {yr}, and has never mentioned it.',
    v2_woods_sold: '{who} pushed {you} out in front of a trooper\'s torch in {yr}.',
    v2_woods_name: '{who} gave the state police {your} name in {yr}, with {you} standing there.',
    v2_woods_lunch: '{who} sat down and finished lunch in {yr}, when everybody else ran.',
    v2_woods_cat: '{who} came to {your} back door in {yr} with the police after {who}, and the cat inside {who}\'s jacket.',
    v2_woods_steak: '{who} brought {you} a steak in {yr}, in a napkin. It had been hers in the first place.',
    v2_woods_mask: '{who} painted three cats and a pirate at {your} kitchen table, in {yr}.',
    v2_woods_eggs: '{you} came home in {yr}, and {who} was in his kitchen. He went to wash his hands.',
  },
});
