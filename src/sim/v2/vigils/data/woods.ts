// The woods at Alder Falls. Sixty of the most feared people in the country have come to a house upstate to eat steak, and at twenty to one
// somebody at the window sees a trooper writing down the numbers of their cars. It's four hours until dark. There's a real map: nine places,
// each next to a few of the others, and a line of troopers that goes through them by the clock (`LINE`). Where they've already looked they
// don't look again. A step alone is ten minutes, and a step with an old man on your arm is twenty.
//
// Who is with him is in `oldAt`, `firstAt` and `treeAt`: the old man, whoever would have been king today, and somebody up a tree.
import '../../../cards/family/card';
import { Bond, Dread, Esteem, Health, Heat, Marker, Name, Owes, Slight, Standing } from '../../../cards/results';
import type { Stage } from '../../../cards/stage';
import type { Cast } from '../../../director';
import { atOdds, Close, RING } from '../../../directors/close';
import { Later, PersonPart } from '../../../directors/parts';
import { marry } from '../../../gen';
import { age, hatred, type Ctx } from '../../../world';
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
export function couple(c: Ctx): Cast {
  const him = arrival(c, { role: 'sergeant', heritage: 'anglo', ages: [40, 51], sex: 'm' }), her = arrival(c, { role: 'homemaker', heritage: 'anglo', ages: [38, 49], sex: 'f' }), { people, day } = c.w;
  marry(c, people[him], people[her]); for (const id of [him, her]) people[id].away = { since: day, until: day + 420, why: 'lives upstate', where: 'Alder Falls' };
  return { sergeant: him, wife: her };
}

// ---------------------------------------------------------------- the ground

const NEXT: Record<string, readonly string[]> = {
  house: ['barn', 'brook', 'road'], barn: ['house', 'wood', 'field'], brook: ['house', 'wood', 'rail'], wood: ['barn', 'brook', 'field', 'lane'], field: ['barn', 'wood', 'kitchen', 'road'],
  kitchen: ['field', 'lane'], lane: ['wood', 'kitchen', 'rail', 'road'], rail: ['brook', 'lane'], road: ['house', 'field', 'lane'],
};
/** Where the troopers are, by the step. They go over the ground once, in a line, and they're thorough. */
export const LINE = (at: number) => (at < 3 ? 'road' : at < 6 ? 'house' : at < 9 ? 'barn' : at < 13 ? 'wood' : at < 16 ? 'field' : at < 19 ? 'lane' : at < 22 ? 'brook' : 'road');
const far = (a: string, b: string) => { let ring = [a]; const seen = new Set(ring); for (let n = 0; n < 6; n++) { if (ring.includes(b)) return n; ring = ring.flatMap((k) => NEXT[k]).filter((k) => !seen.has(k)); for (const k of ring) seen.add(k); } return 6; };
const CLOCK = Array.from({ length: 25 }, (_, i) => { const m = 760 + i * 10, h = Math.floor(m / 60); return `${h > 12 ? h - 12 : h}:${String(m % 60).padStart(2, '0')}`; });
const is = (key: string, as: string) => (s: Stage) => s.x[key] === as, isnt = (key: string, as: string) => (s: Stage) => s.x[key] !== as;
const withOld = is('oldAt', 'with'), withFirst = is('firstAt', 'with');
const at = (from: number, to = 99) => (s: Stage) => (s as Play).at >= from && (s as Play).at <= to;

/** He goes there, and whoever is with him goes as well. */
function walk(s: Play, to: string) {
  s.x.place = to; if (to === 'brook') { s.add('cold', s.x.boots === 'yes' ? 6 : 16); s.add('near', -20); } if (withOld(s)) s.add('breath', s.x.lean === 'yes' ? -7 : -13);
  s.pass(withOld(s) ? 2 : 1);
}
const go = (to: string, say: string, hint: string, extra: Partial<VigilAnswer> = {}): VigilAnswer => ({ say, hint, spot: to, does: [(s) => walk(s as Play, to)], ...extra });
/** The ways that he can say who he is, wherever they've found him. */
const caught = (name: string, wrong: string): Record<string, VigilAnswer> => ({
  name: { say: name, hint: `There's no law against lunch. They'd have you in the book, spelled right, for good.`, noise: 'page', does: [new Ends('name')] },
  wrong: { say: wrong, hint: `{tree.He} wouldn't mind. {tree.He} isn't here to ask.`, if: isnt('treeAt', 'with'), noise: 'page', does: [new Ends('wrong')] },
});
const listed = (s: Stage) => { s.x.list = 'yes'; };
/** Whoever is still with him gets away as he does, and doesn't forget it. */
const brought = (s: Stage) => { for (const [k, act] of [['old', 'v2_woods_old'], ['first', 'v2_woods_first'], ['tree', 'v2_woods_tree']] as const) if (s.x[`${k}At`] === 'with' || s.x[`${k}At`] === 'car') { s.x[`${k}At`] = 'home'; new Owes(k, act, 34).run(s); new Marker(k, 'large', 'the way out of the woods at Alder Falls').run(s); } };

export const WOODS = new Vigil('woods', {
  name: 'The woods at Alder Falls', about: 'Sixty people in silk socks, one cow, and state troopers on both roads.',
  cast: { ...GUESTS },
  later: { sergeant: new Later(), wife: new Later(), other: new Later(), dry: new Close([RING.men, RING.friends, RING.siblings, RING.mates], { optional: true, life: true, age: [18, 80], never: [atOdds] }) },
  title: `The house at Alder Falls`,
  where: [[at(0, 13), `{now}, and there's a white sky`], [at(14, 20), `{now}, and the light's going`], [at(21), `{now}, and it's dark under the trees`]],
  clock: CLOCK, clockTip: 'Ten minutes at a time, until it\'s dark. From one place to the next takes you ten minutes by yourself, and twenty with an old man on your arm.',
  gauges: {
    near: { label: 'How near they are', tip: 'A line of state troopers is going over the ground, one place after another. They don\'t go back to where they\'ve looked. Noise brings them on, and water doesn\'t.', start: 20, words: [[24, 'a whistle, a long way off'], [49, 'you can hear them talking'], [74, 'you can hear their boots'], [100, 'you can smell the tobacco']], red: ['above', 70] },
    cold: { label: 'The cold', tip: 'Wet leaves, and town shoes. A coat slows it, and so do a cow, a cat and a kitchen. If it gets all the way, you\'ll sit down for a minute and not get up.', start: 6, words: [[24, 'you\'ve been colder'], [49, 'your feet are wet'], [74, 'you can\'t feel your hands'], [100, 'you\'re thinking of sitting down']], red: ['above', 65] },
    breath: { label: 'The old man\'s breath', tip: 'He has a bad heart and he won\'t mention it. Walking takes it out of him, and hills, and hurrying. A rest puts some back, and so does your arm.', start: 78, words: [[24, 'he\'s stopped talking'], [49, 'he stops at every gate'], [74, 'he\'d like you to slow down'], [100, 'he\'s telling you a story']], red: ['below', 30] },
  },
  things: {
    boots: { label: 'Stout boots', tip: 'Under your good trousers. Your feet are dry, and nobody else\'s are. Somebody will notice that, sooner or later.' },
    coat: { label: 'Your coat', tip: 'It was under fifty-nine others. The tailor has sewn your name into it, so it\'s as well that you\'ve got it.' },
    steak: { label: 'A steak in a napkin', tip: 'It\'s a pound and a half, and raw in the middle. There are people in this town who haven\'t seen one for ten days.' },
    menu: { label: 'The menu', tip: 'STEAK, it says, in copperplate, and under that "Luncheon for sixty". There\'s a map of the walk to the brook on the back. If it\'s found on you, nobody was visiting a sick friend.' },
    cat: { label: 'A grey cat', tip: 'She was in the hay. She\'s inside your jacket now, and she\'s the warmest thing in the county. She has a name on her collar.' },
    pages: { label: 'Four pages of a speech', tip: 'It\'s what would have been said after the coffee. They were folded into the soles of somebody\'s shoes, to keep the wet out.' },
    labels: { label: 'Fifty-eight labels', tip: 'Names, all of them, cut out of the linings of coats with a pair of nail scissors.' },
  },
  sets: (s) => {
    const { x, w, rng } = s; if (x.sergeant === undefined) Object.assign(x, couple(s.c));
    x.other = s.n('first'); x.place = 'house'; x.oldAt = 'house'; x.firstAt = 'barn'; x.treeAt = 'up'; x.ill = 'no'; x.list = 'no'; x.rang = 'no'; x.chops = 'no'; x.seat = 0;
    // by itself, as in the Back Room, it's sometimes somebody who had read the paper
    if (x.run === undefined) { x.boots ??= rng.chance(0.4) ? 'yes' : 'no'; x.car ??= x.boots; x.walked ??= rng.chance(0.4) ? 'yes' : 'no'; }
    for (const k of ['boots', 'car', 'walked', 'told']) x[k] ??= 'no';
    if (x.boots === 'yes') s.gets('boots'); const f = w.people[s.n('first')]; x.able = f && f.skills.nerve + f.skills.cunning >= 24 ? 'yes' : 'no'; s.comes(s.n('old')); s.comes(s.n('first')); s.comes(s.n('host'));
  },
  first: 'window', hub: (s) => String(s.x.place),
  hour: (s) => {
    const { x } = s, here = String(x.place), n = far(here, LINE(s.at)), inside = here === 'kitchen' || here === 'house';
    s.v.g.near = Math.round(s.g('near') * 0.45 + [80, 60, 32, 12][Math.min(n, 3)] * 0.55 * (inside ? 0.6 : 1));
    s.add('cold', inside ? -16 : here === 'barn' ? 0 : (s.has('coat') ? 2 : 4) + (s.at > 16 ? 2 : 0) - (s.has('cat') ? 2 : 0) - (s.has('boots') ? 1 : 0));
    if (withOld(s)) s.add('breath', inside ? 6 : -4);
    if (LINE(s.at) !== x.passed) x.passed = 'no';
    if (s.at === 13 && x.firstAt === 'barn') { x.firstAt = 'caught'; s.log('Somebody was shouting over by the barn, and then somebody stopped shouting.'); }
    if (s.at === 17 && x.car === 'yes' && here !== 'lane') { x.car = 'found'; s.log('A trooper has found a car in the lane, with the key in it, and he\'s wondering whose it is.'); }
  },
  done: (s) => (s.g('cold') >= 100 ? 'torches' : s.left > 0 ? undefined : s.x.place === 'house' ? 'lunch' : s.x.place === 'kitchen' ? 'eggs' : 'torches'),
  beats: {
    window: {
      title: `The window`, noise: 'glass',
      words: [
        ['boots:yes', `Sixty people, one long table, and {first.name} at the top of it with four pages in {first.his} pocket. You've had your back to the wall and your eye on the drive since you sat down.\n\n{tree.name} has got up to open a window, because of the smoke. {tree.He} stays there. "There's a car at the gate," {tree.he} says, "and there's a fella writing down the numbers."`],
        `Sixty people, one long table, and {first.name} at the top of it with four pages in {first.his} pocket. The steaks have just gone on. You've got a plate in your hand.\n\n{tree.name} has got up to open a window, because of the smoke. {tree.He} stays there. "There's a car at the gate," {tree.he} says, "and there's a fella writing down the numbers."`,
      ],
      says: { who: 'host', t: `That's only {sergeant}. He's next door.` }, who: 'host', mood: 'uneasy',
      answers: {
        up: { say: `Go upstairs, before everybody thinks of it.`, hint: `Sixty coats are on one bed. Yours has your name in it, and so does {old.first}'s hat.`, does: [new Passes(), new To('bed')] },
        ill: { say: `"{host.first}, you're ill. Go to bed."`, hint: `Sixty people can't have come for no reason. They can have come to see how {host.he} is.`, does: [new Passes(), new To('ill')], ends: `{host.first} looks at the window, and at you, and loosens {host.his} collar. "What have I got?" {host.he} says.` },
        sit: { say: `Sit down, and pick up your fork.`, hint: `You've done nothing today except come to lunch.`, does: [new Passes(), new To('fork')], ends: `Fifty-odd chairs go over. In about a minute and a half there's you at the table, and a great many napkins on the floor.` },
        run: { say: `Out through the kitchen, now, by yourself.`, hint: `You'd be the first into the trees. You'd be in your jacket.`, noise: 'slam', does: [(s) => walk(s as Play, 'brook'), new Slight('old', 'v2_woods_ran', 8)], ends: `You go past the cook and down the garden. Behind you somebody has found the back door by opening the pantry first.` },
      },
    },
    ill: {
      words: `{host.first} is on the edge of the bed, on top of sixty coats, with {host.his} shoes on. There's a good deal of noise from downstairs. It's mostly chairs.`,
      says: { who: 'host', t: `They'll ask. What do I say I've got?` }, who: 'host', mood: 'afraid',
      answers: {
        heart: { say: `"It's your heart."`, hint: `Everybody comes for a heart. A doctor can listen to one, too.`, does: [new Keeps('ill', 'heart'), new To('bed')], ends: `{host.He} lies down under the coats and puts a hand on the wrong side of {host.his} chest.` },
        chill: { say: `"You've had a chill, and it's turned."`, hint: `It isn't much to bring people from Ohio. Nobody could ever prove that you hadn't had one.`, does: [new Keeps('ill', 'chill'), new To('bed')], ends: `{host.He} lies down under the coats. In ten minutes {host.he}'ll have a temperature, if nothing else.` },
        self: { say: `"Whatever you like. Only tell the others."`, hint: `There are sixty of them, and half are in the trees.`, does: [new Keeps('ill', 'many'), new To('bed')], ends: `{host.He} thinks about it. "My back," {host.he} says. Then {host.he} shouts something else out of the window, to whoever is under it.` },
      },
    },
    bed: {
      words: [[isnt('ill', 'no'), `The coats are all black, and they're all on top of {host.first}, who's groaning in case it's needed. {old.first} is in the doorway, not hurrying. "My hat's under there," he says. "It's got my name in it. In gold. They do that."`], `Sixty coats on one bed, all of them black. {old.first} is in the doorway, not hurrying. "My hat's under there," he says. "It's got my name in it. In gold. They do that." You'd taken him for vain.`],
      who: 'old', mood: 'calm',
      answers: {
        hat: { say: `Find {old.first}'s hat.`, if: is('oldAt', 'house'), hint: `He won't go without it, and he'll go with whoever finds it.`, noise: 'shut', does: [new Keeps('oldAt', 'with'), new Bond('old', 'v2_woods_hat', 10), new Passes(), new To('bed')], ends: `It's at the bottom. He looks inside it first, and then he puts it on, in the glass, and gives you his arm.` },
        coat: { say: `Find your own coat.`, if: (s) => !(s as Play).has('coat'), hint: `Your tailor writes your name in them. You asked him to.`, noise: 'shut', does: [new Gets('coat'), new Passes(), new To('bed')], ends: `The fifth one's yours. The third was mink, and nobody's going to say so.` },
        labels: { say: `Take the nail scissors, and cut out the names.`, if: (s) => !(s as Play).has('labels'), hint: `All of them? You'd be here for an hour, and you'd be here when he came up the stairs.`, does: [new Gets('labels'), new Gets('coat'), new Keeps('place', 'house'), (s) => (s as Play).pass(5), new To('fork')], ends: `Fifty-eight tailors, and they all sew better than you'd like. From the window you can see people going up the hill in their waistcoats, falling down in turns.` },
        down: { say: `Go down again.`, hint: `The house has a front and a back, and he's at the front.`, does: [new To('house')] },
      },
    },
    house: {
      words: [
        [at(0, 5), `The table's still laid. The smoke has gone blue. Through the front window there are two cars at the gate now, and a man with a notebook who's in no hurry at all. The back door's open, and they're going out of it four at a time.`],
        `There's nobody here but the furniture and {host.first}. The steaks have gone black on one side, in six rows. On the drive there are a great many marks where people turned round.`,
      ],
      who: 'host', mood: 'uneasy',
      answers: (s) => ({
        up: { say: `Go up to the coats.`, if: at(0, 6), hint: `It's a big pile, and somebody has been through it from the top.`, spot: 'stairs', does: [new Passes(), new To('bed')] },
        steak: { say: `Put a steak in a napkin.`, if: () => !s.has('steak') && !s.seen('house:steak'), hint: `You haven't eaten since six. You aren't the only one.`, spot: 'table', does: [new Gets('steak'), new Passes()], ends: `It's the size of a shoe. There are a hundred and ninety-nine more.` },
        menu: { say: `Pick up the menu.`, if: () => !s.has('menu'), hint: `There's a map on the back, for guests who'd like to see the brook.`, spot: 'menu', noise: 'page', does: [new Gets('menu')], ends: `{host.first} drew it. {host.He} has put in the barn and the cow. The house next door says {sergeant.last}, and a telephone.` },
        fork: { say: `Sit down, and pick up your fork.`, hint: `He can't come in without a paper that says so. You could be here when he found that out.`, does: [new Passes(), new To('fork')] },
        barn: go('barn', `Up to the barn.`, `Everybody's going to the barn.`), brook: go('brook', `Down the garden to the brook.`, `It's cold, and it's low, and you can't be seen from anywhere.`),
        road: go('road', `Down the drive, to the man with the notebook.`, `He'd ask you what your name was. You could always tell him.`),
      }),
    },
    fork: {
      words: [[withOld, `There are two of you at a table for sixty. {old.first} has tucked his napkin in. "I ran once," he says. "I was nineteen. I was so pleased to get away that I never went back for my brother. Is there any mustard?"\n\nAt the front door {sergeant.name} is wiping his feet.`], `There's one of you at a table for sixty. {host.first} is upstairs or in the cellar, and it's hard to say which, from the sounds.\n\nAt the front door {sergeant.name} is wiping his feet.`],
      says: { who: 'sergeant', t: `I haven't got a paper, so I can't come in. I only wondered if I could.` }, who: 'sergeant', mood: 'calm',
      answers: {
        no: { say: `"Then I'd stay out there. It's a nice porch."`, hint: `He'd have to stay out there. He'd be there until dark.`, why: 'Your nerve. It\'s a long afternoon to sit still in.', noise: 'shut', goes: [
          { odds: by('nerve', 0.42, 0.95), does: [new Ends('lunch')] },
          { does: [new Keeps('place', 'house'), new Moves('near', 30), new Passes(3)], ends: `He stays on it. After half an hour you find that you're counting his footsteps, and that you've got up.` },
        ] },
        yes: { say: `"Come in. Have you eaten?"`, hint: `You'd be giving him two hundred reasons to stay.`, does: [new Ends('lunch')] },
        back: { say: `Go out by the back while he's wiping them.`, hint: `He wipes them very thoroughly.`, does: [(s) => walk(s as Play, 'brook')] },
      },
    },
    barn: {
      words: [
        [at(9), `They've been through here. The hay's all over the floor, and somebody has chalked a tick on the door. It's dry, and nobody's going to look in it again today.`],
        [isnt('firstAt', 'barn'), `Thirty-one black cars, nose to tail, and not one of them can get out. In the hay there are three pairs of silk socks, with people in them. They all shut their eyes when you look.`],
        `Thirty-one black cars, nose to tail, and not one of them can get out. {first.name} is standing behind the last of them on one leg, putting four sheets of paper into {first.his} shoe. An hour ago {first.he} was going to be the first of all of you.`,
      ],
      who: (s) => (s.x.firstAt === 'barn' ? s.n('first') : undefined), mood: 'uneasy',
      answers: (s) => ({
        first: { say: `"Are you coming?"`, if: is('firstAt', 'barn'), hint: `{first.He} doesn't like you, and {first.he} has two good arms.`, does: [new Keeps('firstAt', 'with'), new Passes()], ends: [['boots:yes', `{first.He} looks at your boots for longer than you'd like. "Sensible," {first.he} says, and comes.`], ['able:yes', `{first.He} is already moving. {first.He} goes along the wall, not across the floor, and doesn't tread on anything. {first.He} has done this before, and not in a barn.`], `{first.He} takes hold of your sleeve. {first.He} doesn't let go of it until the trees.`] },
        cat: { say: `See what's moving in the hay.`, if: () => !s.seen('barn:cat'), hint: `It's either a rat or a man from Cleveland.`, spot: 'hay', does: [new Gets('cat'), new Moves('cold', -12), new Passes()], ends: `It's a grey cat, and she's furious. The collar says {wife.last}. She goes inside your jacket, turns round twice, and stays.` },
        rest: { say: `Sit {old.first} down in the straw.`, if: withOld, hint: `It'd put some breath back into him. He'd talk.`, does: [new Moves('breath', 24), new Passes()], ends: `"I hid in an icebox for two days, once," he says. "They went by it nine times. You know where they never looked? Where they'd been." He's quite pleased with the straw.` },
        house: go('house', `Back down to the house.`, `It's the one place that nobody's running to.`), wood: go('wood', `Up into the wood.`, `It's thick, and it goes a long way back. They'll think of that.`), field: go('field', `Along the hedge to the field.`, `It's open. There's one cow in it, and nothing else to stand behind.`),
      }),
    },
    brook: {
      words: [
        [at(17), `You can hear the brook and you can't see it. There's ice at the edges. Two torches are working along the far bank, and one of them has stopped to light a cigarette.`],
        [withOld, `Black water, up to the shin, with leaves going round in it. {old.first} takes his shoes off, and his socks, and rolls the socks up, and puts them in his hat. "A dog can't follow you up water," he says. He has never said how he knows that.`],
        `Black water, up to the shin, with leaves going round in it. The bank's over your head on both sides. You can't see anybody, and nobody can see you. In the hawthorn there's a diamond stickpin, at about the height of a tie.`,
      ],
      who: (s) => (withOld(s) ? s.n('old') : undefined), mood: 'calm',
      answers: (s) => ({
        stay: { say: `Stand still in it.`, hint: `Nobody would look for you in there. You'd find out why.`, noise: 'water', does: [new Moves('near', -30), new Moves('cold', 12), new Passes()], ends: `Up on the bank a pair of boots goes by. You could count the nails. A leaf comes down, and goes round your leg, and goes on.` },
        coat: { say: `Put your coat round {old.first}.`, needs: 'coat', if: withOld, hint: `He'd be better for it, and you'd be worse.`, does: [new Uses('coat'), new Keeps('lean', 'yes'), new Moves('breath', 26), new Bond('old', 'v2_woods_coat', 20), new Passes()], ends: `He lets you do up the buttons. "It's got your name in it," he says. He gets a small knife out and sees to that himself.` },
        house: go('house', `Back up to the house.`, `There's a light on, and it's warm, and they know about it.`), wood: go('wood', `Up through the wood.`, `There's cover. There are people in it already, by the sound.`), rail: go('rail', `Down the water to the railway.`, `There's a halt for the milk. The train comes at twenty past four.`),
      }),
    },
    wood: {
      words: [
        [(q) => q.x.treeAt === 'up' && !(q as Play).seen('wood:ask'), `Wet black trunks, and leaves to the ankle. A long way off, between them, people are running badly. One has a cigar. One has stopped to look at his shoe.\n\nSomebody says a short word, over your head. It's {tree.name}, twenty feet up, with both arms round the trunk.`],
        [withOld, `Wet black trunks, and leaves to the ankle. {old.first} has found a log, and dusted it. Behind you there's a whistle, and then another whistle answers it from the wrong side.`],
        `Wet black trunks, and leaves to the ankle. It's very quiet, for a wood with thirty people in it. Every so often one of them coughs, and thirty people hold their breath.`,
      ],
      who: (s) => (s.x.treeAt === 'up' ? s.n('tree') : withOld(s) ? s.n('old') : undefined), mood: 'afraid',
      answers: (s) => ({
        ask: { say: `"What can you see from up there?"`, if: is('treeAt', 'up'), once: true, hint: `{tree.He} has the best view in the county, and a famous temper.`, does: [new Passes(), (q) => { const p = q as Play, on = LINE(p.at), then = LINE(Math.min(24, p.at + 4)), W: Record<string, string> = { road: 'on the road', house: 'at the house', barn: 'in the barn', wood: 'in here, down at the bottom', field: 'in the field', lane: 'in the lane', brook: 'along the brook' }; p.note(`{one.first} can see it all from the tree. At {now} they're ${W[on]}. They'll be ${W[then] === W[on] ? 'there for a while' : `${W[then].replace(', down at the bottom', '')} next`}. The road's shut both ways, and there's washing out at {sergeant.last}'s.`, p.n('tree')); }], ends: `{tree.He} tells you, in a whisper that you could hear in Canada. {tree.He} also says what'll happen to anybody who ever mentions it.` },
        down: { say: `Get {tree.first} down.`, if: (q) => q.x.treeAt === 'up' && (q as Play).seen('wood:ask'), hint: `{tree.He} went up very fast. It's the other way that's slow.`, why: 'Your presence. Somebody has to sound as though it\'s easy.', noise: 'fall', goes: [
          { odds: by('presence', 0.4), does: [new Keeps('treeAt', 'with'), (q) => (q as Play).comes(q.n('tree')), new Moves('near', 8), new Passes()], ends: `{tree.He} comes down with your hands under {tree.his} heels, one branch at a time, swearing at each. At the bottom {tree.he} puts {tree.his} tie straight. "I was having a look round," {tree.he} says.` },
          { does: [new Moves('near', 34), new Passes()], ends: `There's a long tearing noise. {tree.He} hasn't moved, but the seat of {tree.his} trousers has, and somebody down the hill says, "Hello?"` },
        ] },
        rest: { say: `Let {old.first} sit on his log.`, if: withOld, hint: `Ten minutes. He'd tell you something, he always does.`, does: [new Moves('breath', 26), new Passes()], ends: [[withFirst, `He pats the log, and {first.first} sits down next to him. "You were going to make a speech," {old.first} says. "Was I in it?" {first.first} looks at {first.his} shoes. "You were," {first.he} says.`], `"I've been to a great many of these," he says. "Somebody's always made king of something. Then you look round for your coat."`] },
        pages: { say: `Ask {first.first} what's in {first.his} shoe.`, if: (q) => withFirst(q) && !(q as Play).has('pages') && !(q as Play).seen('wood:pages'), hint: `{first.He} has stopped to empty it, and four sheets of paper have come out.`, noise: 'page', does: [new Gets('pages'), new Passes()], ends: [[withOld, `You read it standing up. It's a good speech. On page three it comes to {old.name}, and that part's in the past tense. {old.first} reads it over your arm, right to the end. "I was sorry to hear about it," he says.`], `You read it standing up. It's a good speech. On page three it comes to {old.name}, who's a great man and will be missed. As far as you know he's in the best of health.`] },
        leaves: { say: `Lie down, and pull the leaves over.`, hint: `They're wet, and there are a great many of them.`, does: [new Keeps('passed', 'wood'), new Moves('near', -26), new Moves('cold', 13), new Passes()], ends: `Something with a lot of legs goes over your hand, about its business. You let it.` },
        barn: go('barn', `Down to the barn.`, `It's dry, whoever has been in it.`), brook: go('brook', `Down to the brook.`, `Water's cold, and nobody walks in it who doesn't have to.`), field: go('field', `Out into the field.`, `Beyond it there's a farmhouse, with smoke going up.`), lane: go('lane', `Through to the back lane.`, `[car:yes? It's where you left the car.|It goes somewhere. You can hear a truck.]`),
      }),
    },
    field: {
      words: [
        [at(16), `It's getting dark from the ground up. The cow hasn't moved. There were two scarecrows in this field at lunchtime, and now there's one.`],
        [(q) => LINE((q as Play).at) === 'wood' || LINE((q as Play).at) === 'field', `One field, one cow, and two scarecrows. One of the scarecrows has a watch on. The cow is looking hard at the far wall, and she's been looking at it since you came. There's a trooper's hat on top of it. There's a trooper under the hat.`],
        `One field, one cow, and two scarecrows. One of the scarecrows has a watch on, and is trying not to look at it. On the other side there's a white farmhouse with smoke going up.`,
      ],
      who: (s) => (withOld(s) ? s.n('old') : undefined), mood: 'calm',
      answers: () => ({
        cow: { say: `Walk behind the cow.`, hint: `She'd have to be going your way. She's very warm.`, spot: 'cow', why: 'Your discretion, and hers.', goes: [
          { odds: by('discretion', 0.44), does: [(q) => { q.x.passed = 'field'; }, new Moves('cold', -8), new Moves('near', -20), (q) => walk(q as Play, 'kitchen'), new To('gun')], ends: `You go across the field one side of a cow, in step with her. {old.first}'s right about most animals, she only wanted to be asked. She leaves you at the gate.` },
          { does: [new Moves('near', 30), new Passes()], ends: `She stops to think. You're standing in the middle of nine acres, holding on to a cow. It isn't somewhere that you can be for long.` },
        ] },
        crow: { say: `Ask the scarecrow the time.`, if: at(0, 15), once: true, hint: `He's been standing here since one. He'll have seen everything.`, does: [new Passes(), (q) => (q as Play).note(`There's a trooper who comes by this wall every twenty minutes, the scarecrow says. The only place that they haven't looked, and won't, is the sergeant's own kitchen.`)], ends: `His lips hardly move. "Ten past," he says, "and go away, you're spoiling it."` },
        kitchen: go('kitchen', `Straight across, to the farmhouse.`, `There's a telephone wire going to it. There's a woman on the step, too.`, { does: [(q) => walk(q as Play, 'kitchen'), (q) => { if (!(q as Play).seen('gun')) (q as Play).to('gun'); }] }),
        barn: go('barn', `Back along the hedge to the barn.`, `If they've finished with it, it's the best roof here.`), wood: go('wood', `Back into the wood.`, `There's more to stand behind.`), road: go('road', `Down to the road.`, `They've got a table there now, and a lamp, and a book.`),
      }),
    },
    gun: {
      title: `Next door`, noise: 'knock',
      words: `She's on the step in an apron and a man's boots, and she's holding a shotgun the way that other people hold a broom. She has looked at your shoes, and [oldAt:with? at {old.first}'s hat,|at your tie,] and at the wood.`,
      says: { who: 'wife', t: `That's far enough. Which of them are you?` }, who: 'wife', mood: 'wary',
      answers: {
        cat: { say: `Undo your jacket, and give her the cat.`, needs: 'cat', hint: `It's the only thing you've got that's hers.`, does: [new Uses('cat'), new Esteem('wife', 'v2_woods_cat', 20), new Keeps('knows', 'yes'), new To('kitchen')], ends: `She puts the gun down on the step to do it. "Ten days," she says, to the cat. Then she says to you, "Wipe your feet."` },
        steak: { say: `"I believe that this is yours."`, needs: 'steak', hint: `It's a steak in a napkin. She'd know a good one.`, does: [new Uses('steak'), new Keeps('chops', 'yes'), new Esteem('wife', 'v2_woods_steak', 16), new Keeps('knows', 'yes'), new To('kitchen')], ends: `She unwraps it, there on the step. "Well," she says. She looks up at the big house for some time. "So that's where they went." She holds the door open with her foot.` },
        lunch: { say: `"We came for lunch, and it hasn't gone well."`, hint: `It's true. She'd have heard the other kind already today.`, why: 'Your presence. She knows what a liar looks like, she\'s married to a policeman.', goes: [
          { odds: by('presence', 0.5), does: [new Esteem('wife', 'v2_woods_lunch', 8), new To('kitchen')], ends: `Her mouth moves, at one side. "No," she says. "I've been watching it." She lets you go in past her, and has a last look at the hill.` },
          { does: [new Moves('near', 30), new Moves('cold', 8), new Passes()], ends: `"I'm sure," she says. She doesn't lift the gun and she doesn't put it down. You stand in her yard, and it starts to rain a bit, and after ten minutes she says, "Oh, come in, then."` },
        ] },
        away: { say: `Lift your hat, and go round by the lane.`, hint: `She'd have something to tell her husband at supper.`, does: [new Moves('near', 14), (q) => walk(q as Play, 'lane')] },
      },
    },
    kitchen: {
      words: [
        [(q) => (q as Play).at >= 21, `It's dark outside the window. There are eleven paper masks on the table with the paint still wet, and four with nobody to wear them. There's a car turning in at the gate, and she knows the sound of it. "That'll be {sergeant.first}," she says. "He'll want his eggs."`],
        ['chops:yes', `There's a range, and a clock, and [oldAt:with? {old.first} has the good chair.|you've got the good chair.] She's painting whiskers on a paper mask. The telephone rings, and she looks at you, and picks it up. "No," she says. "Nobody. Only the cat." She puts it down again. "He's looking for you up at the brook," she says.`],
        `There's a range, and a clock, and [oldAt:with? {old.first} has the good chair.|you've got the good chair.] She has put coffee in front of you, and gone back to painting whiskers on a paper mask. There's a telephone on the wall. The window looks out on the whole of the hill, and from here it's like watching ants.`,
      ],
      who: 'wife', mood: 'calm',
      answers: () => ({
        chops: { say: `"How did he come to be at the gate?"`, if: '!chops:yes', hint: `He's her husband. She'd know what he had for breakfast.`, does: [new Keeps('chops', 'yes'), new Passes()], ends: `"I went in for four chops," she says, "and there weren't any. There weren't any on the Friday, either. So he got to wondering who'd had them." She holds the mask away from her to look at it. "He does like a chop."` },
        ring: { say: `Use the telephone. Ring {dry.first}.`, if: (q) => q.there('dry') && q.x.rang !== 'yes' && (q as Play).at < 12, hint: `It's two hours by car, if {dry.he} starts now. The bill comes to this house.`, noise: 'phone', does: [new Keeps('rang', 'yes'), new Keeps('coming', (q) => q.at + 11), new Moves('near', 6), new Passes()], ends: `"Where are you?" says {dry.first}, who's got a cold. You say that you're in a policeman's kitchen. {dry.He} doesn't ask anything else. You can hear {dry.him} looking for {dry.his} keys.` },
        coffee: { say: `Drink your coffee.`, hint: `It's warm in here, and nobody has looked for you in it.`, does: [new Moves('breath', 14), new Passes(2)], ends: [[withOld, `{old.first} asks her for the recipe for the cake, and writes it down. He's never boiled an egg in his life.`], `A line of men goes across the hill with sticks, poking at things. One of them goes in up to the waist. "That's the septic tank," she says.`] },
        mask: { say: `Take the brush, and do the whiskers.`, if: at(0, 20), hint: `They're for the school. They walk down through the village at half past four.`, does: [new Keeps('masks', 'yes'), new Bond('wife', 'v2_woods_mask', 8), new Passes(2)], ends: `You do three cats and a pirate. There's measles, so there are four too many. "You've got a steady hand," she says. You've been told that before.` },
        walk: { say: `Put a mask on, and walk down with the school.`, if: at(21), hint: `The road goes through the road block. So does the school.`, does: [new Ends('masks')] },
        eggs: { say: `Stay where you are, and pass him the salt.`, if: at(21), hint: `It's his chair, and his supper, and he's been looking for you since one.`, does: [new Ends('eggs')] },
        field: go('field', `Go back out by the field.`, `She won't mind. The cow will be pleased.`, { if: at(0, 20) }), lane: go('lane', `Go out by the lane.`, `It's twenty yards from her back door.`),
      }),
    },
    lane: {
      words: [
        ['car:yes', `It's where you left it this morning, under the hawthorn, with the key in it and a rug on the back seat. There's room for you and three more. You can hear them coming through the wood, and they don't sound far off, and they don't sound near.`],
        [(q) => q.x.rang === 'yes' && (q as Play).at >= Number(q.x.coming), `There's a car with its lamps off, and {dry.first} is at the wheel in a scarf, blowing {dry.his} nose. {dry.He} has done two hours in an hour and fifty minutes. "Don't tell me," {dry.he} says. "I don't want to know."`],
        `Mud, and a wall, and a milk truck with nobody in it and the engine running. The driver has gone up to look over the wall with everybody else. The lane goes down to the halt one way, and to the road the other.`,
      ],
      who: (q) => (q.x.rang === 'yes' && q.at >= Number(q.x.coming) ? q.p('dry')?.id : undefined), mood: 'warm',
      answers: (s) => ({
        drive: { say: `Get in, and drive.`, if: (q) => q.x.car === 'yes' || (q.x.rang === 'yes' && (q as Play).at >= Number(q.x.coming)), hint: [[(q) => withOld(q) || withFirst(q) || q.x.treeAt === 'with', `With everybody who's here. It goes over the hill, and not by the road.`], `There are three empty seats, and you know who's still up there.`], noise: 'engine', does: [new Ends('away')] },
        wait: { say: `Wait, and keep the engine warm.`, if: 'car:yes', hint: `People are still coming through the trees. So is somebody else.`, does: [new Moves('near', 10), new Passes(), (q) => { if (q.x.firstAt === 'barn') { q.x.firstAt = 'with'; (q as Play).log('{first.name} came out of the hedge at {now} with one shoe on.'); } }], ends: `You sit there with your hand on the key, and count to six hundred.` },
        truck: { say: `Get in under the milk.`, if: (q) => q.x.car !== 'yes' && at(6, 18)(q), hint: `It goes to the halt. It doesn't matter who's driving, as long as he doesn't look.`, noise: 'engine', does: [new Keeps('passed', 'lane'), new Moves('cold', 8), (q) => { q.x.place = 'rail'; (q as Play).pass(); }], ends: `It's a mile, over stones, among forty cans. You know what's in all of them by the end, and one's cream.` },
        kitchen: go('kitchen', `Up to the back door of the farmhouse.`, `There's a light in the kitchen, and a smell of coffee.`, { does: [(q) => walk(q as Play, 'kitchen'), (q) => { if (!(q as Play).seen('gun')) (q as Play).to('gun'); }] }),
        wood: go('wood', `Back up into the wood.`, `[car:yes? There's room for three, and there are thirty up there.|You've only just got out of it.]`), rail: go('rail', `Down to the halt.`, `One train stops there, for the milk.`), road: go('road', `Down to the road.`, `There's a lamp, and a table, and a queue.`),
      }),
    },
    rail: {
      words: [[(q) => (q as Play).at >= 21, `There's a lamp on the platform now. The milk train's in, and it breathes. The guard is up at the other end, counting cans, and the last door's open.`], `One platform, one bench, forty cans of milk. It says ALDER FALLS on a board, in case anybody wonders where they are. There's nothing here to stand behind except milk. The train's at twenty past four.`],
      who: (q) => (withFirst(q) ? q.n('first') : undefined), mood: 'uneasy',
      answers: () => ({
        train: { say: `Get in with the milk.`, if: at(21), hint: `It gets to New Harrow at seven. Nobody has ever checked a ticket on it.`, noise: 'engine', does: [new Ends('train')] },
        wait: { say: `Sit down behind the cans, and wait.`, if: at(0, 20), hint: `It's a long time to look at milk, and the wind comes straight down the line.`, does: [new Passes(2)], ends: [[withFirst, `{first.first} sits down as well. You've each tried to have the other one ruined. It turns out that {first.he} plays the harmonica.`], `A trooper comes along the line with a stick, and hits each can as he goes by. He only counts as far as thirty.`] },
        brook: go('brook', `Back up the water.`, `You know what it's like in there.`), lane: go('lane', `Back up the lane.`, `It's a hard hill, in those shoes.`),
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
    stopped: {
      at: [3, 24], now: true, again: true, if: (q) => !['house', 'kitchen', 'road'].includes(String(q.x.place)) && LINE((q as Play).at) === q.x.place && q.x.passed !== q.x.place, noise: 'heart',
      words: [
        ['place:barn', `The door goes back. Three of them come in with sticks, and start at the far end with the hay. They're working along it. A stick goes in, and somebody says "Ow", very quietly, and gets up with his hands in the air.`],
        ['place:wood', `There's a hat over the wall, and then another, and then there's a line of them, ten feet apart, coming through the trees with sticks. They're looking down. They aren't in a hurry. The nearest is whistling through his teeth.`],
        ['place:field', `A trooper has come over the wall. He has got one leg on each side of it, and he's looking straight at the field. He says good afternoon to the cow.`],
        ['place:lane', `A car comes up the lane in low gear, with a man on each running board. They're shining a torch along the wall, a yard at a time.`],
        `They're on the bank, over your head. A torch comes down through the leaves, and goes along the water, and stops at something. It's a sock.`,
      ],
      who: (q) => (withOld(q) ? q.n('old') : withFirst(q) ? q.n('first') : undefined), mood: 'afraid',
      answers: () => ({
        still: { say: `Keep still. Don't breathe.`, hint: `It's harder than it sounds, and it's harder with more of you.`, why: 'Your nerve, how near they are, and who\'s with you. An old man coughs.', goes: [
          { odds: (q) => Math.max(0.15, by('nerve', 0.52, 0.94)(q) - (withOld(q) ? ((q as Play).g('breath') < 40 ? 0.22 : 0.08) : 0) - (q.x.treeAt === 'with' ? 0.1 : 0) + (q.x.able === 'yes' && withFirst(q) ? 0.08 : 0)), does: [(q) => { q.x.passed = String(q.x.place); }, new Moves('near', -30), new Moves('cold', 5), new Passes()], ends: [[withOld, `{old.first} has shut his eyes and got hold of your thumb. They go by. When you look at him he's asleep, or he's being polite.`], `They go by. One of them's so near that you could have done up his bootlace. "I'd give a week's pay for a hot dinner," he says, and the next one laughs.`] },
          { does: [new Moves('near', 40), new To('asked')], ends: [[withOld, `{old.first} coughs. He does it into his hat, and it's a good hat, but it isn't that good.`], `You've stood on the only dry stick in the county.`] },
        ] },
        send: { say: `Push {first.first} out in front of them.`, if: withFirst, hint: `They'd stop to write {first.him} down. {first.He} wouldn't ever stop writing you down.`, hard: true, sure: 'They\'ll have the king. Do it?', noise: 'shut', does: [new Keeps('firstAt', 'caught'), (q) => { (q as Play).leaves(q.n('first')); q.x.passed = String(q.x.place); q.x.sold = 'yes'; }, new Dread('first', 'v2_woods_sold', 40), new Name('honour', -10), new Moves('near', -34), new Passes()], ends: `{first.He} goes down on {first.his} hands and knees in front of the torch. {first.He} gets up, and dusts them, and says {first.he} has been looking for a cat. {first.He} doesn't turn round. You'd have felt better if {first.he} had.` },
        stand: { say: `Stand up, and say good afternoon.`, hint: `You wouldn't be found, then. You'd have introduced yourself.`, does: [new To('asked')] },
      }),
    },
    asked: {
      words: `"Well, now," he says. He's about twenty-four, and he's as cold as you are. He gets a pencil out from under his hat, and a book, and he licks the pencil. "Name? And if it's a sick friend, I've run out of room for them."`,
      answers: () => ({
        ...caught(`Give him your right name, and spell it for him.`, `Give {tree.name}'s name.`),
        off: { say: `Run.`, hint: `He's twenty-four. He's got boots on.`, why: 'Your nerve, and what\'s on your feet.', if: (q) => !withOld(q), goes: [
          { odds: (q) => by('nerve', 0.12, 0.8)(q) + (q.x.boots === 'yes' ? 0.25 : 0), does: [new Moves('near', -20), new Moves('cold', 6), (q) => { q.x.passed = String(q.x.place); walk(q as Play, NEXT[String(q.x.place)].find((k) => k !== 'road' && LINE((q as Play).at + 1) !== k) ?? 'brook'); }], ends: `You go through a hedge that you'd have gone round this morning. He comes as far as the hedge. "Sir," he shouts, "you've dropped your hat."` },
          { does: [new Ends('torches')] },
        ] },
      }),
    },
    heart: {
      at: [0, 24], now: true, if: (q) => withOld(q) && (q as Play).g('breath') <= 4, noise: 'heart',
      words: `{old.first} says, "One moment," and sits down where he is, on the ground, in his good trousers. He's the colour of the sky. He has got his hat on his knees, and he's holding it by the brim with both hands.\n\nThere's one doctor for eleven miles, and he's standing at the road block with the police, in case anybody falls over.`,
      who: 'old', mood: 'grief',
      answers: {
        carry: { say: `Get him on your back, and go down to the road.`, hint: `It's the only doctor there is. They'd write both of you down.`, does: [new Ends('carried')] },
        king: { say: `"{first.first}. Take his other arm."`, if: withFirst, hint: `{first.He} has page three of that speech in {first.his} shoe. {first.He}'d have to carry both.`, does: [new Moves('breath', 34), new Keeps('lean', 'yes'), new Bond('old', 'v2_woods_carried', 16), new Moves('near', 10), new Passes()], ends: `{first.He} looks at you, and then {first.he} does it. For a quarter of a mile the two of you carry him in a chair made of your hands. "I never thought I'd live to see this," says {old.first}, who may not.` },
        stay: { say: `Sit down next to him.`, hint: `He isn't asking you to go for anybody.`, does: [new Ends('brook')] },
        on: { say: `Leave him your coat, and go on.`, needs: 'coat', hint: `They'd find him. They'd be here in half an hour.`, hard: true, sure: 'He\'ll be by himself. Go?', does: [new Uses('coat'), new Keeps('oldAt', 'left'), (q) => (q as Play).leaves(q.n('old')), new Slight('old', 'v2_woods_left', 20), new Name('honour', -8), new Passes()], ends: `"That's right," he says. "Go on." He's looking for the armhole. When you look back from the wall he has got his hat on again, and he's sitting up very straight, for whoever comes.` },
      },
    },
  },
  ends: {
    masks: { word: 'Trick or treat', good: true, home: 'Take the mask off', words: `Eleven children, a teacher with a lantern, and you, in a paper face with whiskers. The trooper holds the lamp up. He asks each of them what they've come as, and each of them tells him.\n\n"And what have you come as?" he says to you.\n\n"A gangster."\n\n"That's very good," he says, and he gives you an apple.`,
      does: [brought, new Name('cunning', 8), new Keeps('list', (s) => (s.has('coat') || s.seen('brook:coat') ? 'no' : 'yes')), new Tally(`Nobody at Alder Falls ever saw you.[list:yes? Except that your coat was on the bed, with your name in it.|]`), new Tally(`You've still got the apple.`)] },
    away: { word: 'Over the hill', good: true, home: 'Turn the lamps on', words: [[(s) => withOld(s) || withFirst(s) || s.x.treeAt === 'with', `You go over the top with the lamps off, in low gear, with people lying on the floor in the back with their feet in each other's faces. Nobody says a word for eleven miles. Then somebody starts to laugh, and it goes all round the car, and nobody can stop.`], `You go over the top with the lamps off, in low gear. There are three empty seats. In the mirror there's a line of torches going down the hill, and from here it's rather pretty. You drive for eleven miles before you turn the heater on.`],
      does: [(s) => { s.x.full = withOld(s) || withFirst(s) || s.x.treeAt === 'with' ? 'yes' : 'no'; }, brought, new Name('cunning', 5), (s) => { if (s.x.full === 'yes') new Standing(6).run(s); }, new Tally(`[full:yes? There are people alive who'll never forget the floor of that car.|There was room for three.]`)] },
    train: { word: 'The milk train', good: true, home: 'Get down', words: [[withFirst, `It takes two hours and forty minutes, and it stops for every cow. {first.name} finds half a cheese. {first.He} cuts it in two, and gives you the bigger piece, and looks at it, and says nothing. At New Harrow you get down on different sides. You'll never be able to tell anybody, and neither will {first.he}, and there's nobody else who'd know.`], `It takes two hours and forty minutes, and it stops for every cow. You're home by seven, smelling of cream. Somebody asks you how lunch was.`],
      does: [(s) => { s.x.pair = withFirst(s) ? 'yes' : 'no'; }, brought, new Tally(`[pair:yes? Two people know where you were today. The other one's {first.name}.|The guard counted forty cans, and one passenger, and wrote down the cans.]`)] },
    eggs: { word: 'His own kitchen', good: true, home: 'Say good night', words: `{sergeant.name} hangs his hat up, and turns round, and there you are. He looks at you, and at his wife, and at the clock. Then he sits down, and she puts four eggs in front of him.\n\n"I've been looking for you all day," he says.\n\nHe eats them. "I'm going to wash my hands," he says. "It takes me ten minutes. I do it at the front."`,
      does: [brought, new Esteem('sergeant', 'v2_woods_eggs', 10), new Keeps('seen', 'yes'), new Tally(`{sergeant.name} knows your face. He never wrote it down.`)] },
    lunch: { word: 'Second helping', good: true, home: 'Fold your napkin', words: `They were on the porch until ten to five, and nobody came with a paper. Sixty people ran, and he has got every one of their names. "I don't know what I'd have done," {sergeant.name} says to you from the step, "if you'd all just stayed in there."\n\nYou had two steaks, in the end. They were very good.`,
      does: [(s) => { if (withOld(s)) s.x.oldAt = 'home'; s.x.stayed = 'yes'; }, new Name('cunning', 6), new Esteem('old', 'v2_woods_lunch', 14), new Tally(`Your shoes are dry. They're the only ones that are.`), new Tally(`[oldAt:home? {old.name} asked for the end piece, and got it.|{old.first} went home by the front door.]`), (s) => { if ((s as Play).has('labels')) (s as Play).mark(`You've got fifty-eight names in an envelope, and nobody else knows it.`); }] },
    name: { word: 'Spelled right', words: `He writes it down, and reads it back to you. "And what were you doing up there?" he says. "Eating," you say. He waits for the rest of it, and there isn't any. He says that in that case you'd better go home, and he gets somebody to drive you to the station with a blanket round you.\n\nIt was perfectly legal. It'll be on the front page tomorrow, with sixty others, and it won't ever come off.`,
      does: [listed, (s) => { for (const k of ['old', 'first', 'tree']) if (s.x[`${k}At`] === 'with') s.x[`${k}At`] = 'caught'; }, new Heat(18), new Name('honour', 6), new Tally(`They've got your name, and it's the right one.`)] },
    wrong: { word: 'Two of them', good: false, words: `He writes it down. He looks at it for some time, and turns back a page. "That's funny," he says. "I've got one of those." He holds up the lamp, and at the end of the row there's {tree.name}, with a leaf in {tree.his} hair, giving you a look that you could've lit a stove with.`,
      does: [listed, (s) => { s.x.treeAt = 'caught'; s.x.lied = 'yes'; }, new Heat(28), new Dread('tree', 'v2_woods_name', 18), new Tally(`A right name is legal. A wrong one's thirty days.`)] },
    carried: { word: 'On your back', good: true, words: `He weighs nothing. He tells you to mind the wall. You come out on to the road with both hands full, and everybody stops talking, and a trooper takes his own coat off and puts it on the ground.\n\nThe doctor listens for a long time. "Who brought him down?" he says. They want it for the book. You spell it for them.`,
      does: [listed, (s) => { s.x.oldAt = 'saved'; if (withFirst(s)) s.x.firstAt = 'home'; }, new Owes('old', 'v2_woods_back', 60), new Marker('old', 'life', 'half a mile, on your back'), new Heat(18), new Name('honour', 14), new Standing(5), new Tally(`{old.name} is alive.`), new Tally(`You're both on the list. His is the only name on it with "carried" written after it.`)] },
    brook: { word: 'Twenty minutes', good: false, words: `He asks what time it is, and you tell him. He asks if it's stopped raining. It hasn't rained all day. After a while you see that he's put the hat on your knees, and not on his own.\n\nThey find you there with the lamp. They take their own hats off. Nobody asks you for your name until you've stood up.`,
      does: [(s) => { listed(s); s.x.oldAt = 'dead'; if (withFirst(s)) s.x.firstAt = 'home'; }, new Dies('old', 'a bad heart', undefined, { place: 'in the woods at Alder Falls' }), new Heat(12), new Name('honour', 10), new Tally(`{old.name} died with somebody next to him.`)] },
    torches: { word: 'Sixty-one', good: false, words: `First it's one torch and then it's six, and they're all looking at you. Somebody puts a blanket round you that smells of dog. You try to say your name, and your mouth won't do it, so they take your wallet out for you and copy it down.\n\n"That's sixty-one," somebody says. "Can we go home?"`,
      does: [listed, (s) => { for (const k of ['old', 'first', 'tree']) if (s.x[`${k}At`] === 'with') s.x[`${k}At`] = 'caught'; }, new Heat(20), new Health('you', -14), new Tally(`You were the last one that they found.`)] },
  },
  seats: (s) => [
    ...(withOld(s) || (s.x.oldAt === 'house' && s.x.place === 'house') ? [{ id: s.n('old'), note: s.g('breath') < 40 ? 'out of breath' : 'in no hurry', mood: s.g('breath') < 40 ? 'uneasy' as const : 'calm' as const }] : []),
    ...(withFirst(s) ? [{ id: s.n('first'), note: s.x.able === 'yes' ? 'good at this' : 'holding your sleeve', mood: s.x.able === 'yes' ? 'wary' as const : 'afraid' as const }] : []),
    ...(s.x.treeAt === 'with' ? [{ id: s.n('tree'), note: 'swearing', mood: 'angry' as const }] : []),
    ...(s.x.place === 'house' && s.at < 3 ? [{ id: s.n('host'), note: 'the host', mood: 'uneasy' as const }] : []),
  ],
  // only what he can see from there, or has been told: never where the line is, unless they're in front of him
  drawn: (s) => ({ place: s.x.place, map: s.has('menu') || s.x.walked === 'yes', been: Object.keys(NEXT).filter((k) => s.v.seen.includes(k)), step: s.at, dark: s.at >= 20, dusk: s.at >= 14, hat: LINE(s.at) === s.x.place && s.x.place !== 'house', up: s.x.treeAt === 'up' && s.x.place === 'wood' ? { id: s.n('tree') } : undefined, car: s.x.place === 'lane' && s.x.car === 'yes', train: s.x.place === 'rail' && s.at >= 21, crows: s.at < 16 ? 2 : 1, line: s.seen('wood:ask') ? LINE(s.at) : undefined }),
  sense: (s, open) => {
    const take = (...ks: string[]) => ks.find((k) => open.includes(k)) ?? open[open.length - 1], b = s.v.beat;
    if (b === 'window') return 'up'; if (b === 'bed') return take('hat', 'coat', 'down'); if (b === 'heart') return take('king', 'carry'); if (b === 'gun') return take('cat', 'steak', 'lunch');
    if (b === 'house') return take('steak', 'menu', s.at < 5 ? 'brook' : 'barn'); if (b === 'stopped') return 'still'; if (b === 'asked') return 'name'; if (b === 'fork') return 'no'; if (b === 'ill') return 'chill';
    if (b === 'brook') return s.at < 9 ? take('coat', 'stay') : 'wood'; if (b === 'barn') return take('first', 'cat', s.at < 9 ? 'house' : 'rest', 'field'); if (b === 'wood') return s.x.car === 'yes' && s.seen('wood:ask') ? 'lane' : s.at >= 13 ? 'field' : take('ask', 'rest', 'barn');
    if (b === 'field') return 'kitchen'; if (b === 'kitchen') return take('walk', 'chops', 'mask', 'coffee'); if (b === 'lane') return take('drive', 'kitchen'); if (b === 'rail') return take('train', 'wait'); return take('name');
  },
  leave: 'Somebody sensible plays the rest of it: they go to where the troopers have already looked, and then to wherever there\'s a kitchen.',
  tune: 'hush', gives: ['list', 'oldAt', 'firstAt', 'treeAt', 'ill', 'chops', 'rang', 'knows', 'seen', 'stayed', 'lied', 'sold', 'sergeant', 'wife', 'other', 'dry'],
  memories: {
    v2_woods_hat: '{you} went back for {who}\'s hat, at Alder Falls, in {yr}, with the police at the gate.',
    v2_woods_ran: '{you} went out through the kitchen at Alder Falls in {yr}, and didn\'t look round for {who}.',
    v2_woods_coat: '{you} took off {your} coat for {who}, standing in a brook, in {yr}.',
    v2_woods_carried: '{you} made a chair out of hands for {who} in {yr}, and carried him in it.',
    v2_woods_back: '{you} carried {who} half a mile to a doctor in {yr}, and was written down for it.',
    v2_woods_left: '{you} left {who} sitting on the ground at Alder Falls in {yr}. It was a good coat.',
    v2_woods_old: '{you} got {who} home from Alder Falls in {yr}, hat and all.',
    v2_woods_first: '{you} got {who} out of the woods in {yr}, on the day that {who} was going to be king.',
    v2_woods_tree: '{you} got {who} down out of a tree in {yr}, and has never mentioned it.',
    v2_woods_sold: '{you} pushed {who} out in front of a trooper\'s torch in {yr}.',
    v2_woods_name: '{you} told the state police in {yr} that {you} was {who}. {who} was standing there.',
    v2_woods_lunch: '{you} sat down and finished lunch in {yr}, when everybody else ran.',
    v2_woods_cat: '{you} came to {who}\'s back door in {yr} with the police after {you}, and the cat inside {your} jacket.',
    v2_woods_steak: '{you} brought {who} a steak in {yr}, in a napkin. It had been hers in the first place.',
    v2_woods_mask: '{you} painted three cats and a pirate at {who}\'s kitchen table, in {yr}.',
    v2_woods_eggs: '{who} came home in {yr}, and {you} was in his kitchen. He went to wash his hands.',
  },
});
