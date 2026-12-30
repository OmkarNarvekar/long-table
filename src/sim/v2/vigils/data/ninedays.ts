// Nine days of rubbish. The carters are out, eleven hundred keys are in a pillowcase on the player's kitchen table, and nobody can say when they
// go back except him. Each day that he holds, City Hall would pay the men more (`hall` is that price, and is said as one) and somebody else is
// paying for it: the men's kitchens, the hospital, whoever lives opposite, his own name. On one of the last mornings it'll be broken. `d` is
// which, counted from the first Monday, and `truth` is who sold it: City Hall by itself, or his own boss behind his back. He can work it out.
// The baker has an order for that morning, the mayor stops covering his face, the names have been painted over on forty trucks, and the child
// who sells pegs sells the last of them the evening before. Her sign says so, in the picture and on the page, and nobody ever believes a sign.
import '../../../cards/family/card';
import { Bond, Dread, Esteem, Health, Heat, HoodHeat, Learns, Name, Owes, Shame, Slight, Standing, Wound } from '../../../cards/results';
import { addWords } from '../../../cards/say';
import type { Stage } from '../../../cards/stage';
import type { Cast, Ref } from '../../../director';
import { Close, RING } from '../../../directors/close';
import { Later, NotePart, PersonPart, ReasonPart, SumPart } from '../../../directors/parts';
import { askedOf, bossOf } from '../../../scenekit';
import { fillSeat, holderOf, seatsOf, vacate } from '../../../seats';
import { closeKin, P } from '../../../world';
import { era, isAlive, me, type Ctx, type Person, type World } from '../../kit';
import { arrival, by, notIn } from '../../scenes/cast';
import { pastOf } from '../../scenes/kit';
import { Dies, Talk } from '../../scenes/results';
import { unlike } from './woods';
import { Ends, Gets, Keeps, Moves, Passes, Play, To, Uses, Vigil, type VigilAnswer } from '../kit';

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'], dayName = (n: number) => DAYS[((n % 7) + 7) % 7];
/** What City Hall would pay the men tonight, by how badly it wants it over. */
const PRICES: readonly (readonly [number, string])[] = [[17, 'ten cents'], [32, 'a quarter'], [47, 'forty cents'], [62, 'fifty-five cents'], [77, 'seventy cents'], [91, 'ninety cents'], [100, 'a dollar, and boots']];
export const priceOf = (hall: number) => (PRICES.find(([top]) => hall <= top) ?? PRICES[PRICES.length - 1])[1];
const at = (s: Stage) => (s instanceof Play ? s.at : 0), hall = (s: Stage) => (s instanceof Play ? s.g('hall') : 0);
/** Nights that have gone by, and the morning that it's to be broken: on the eve of it there's one evening left. */
const eve = (s: Stage) => s.n('nights') >= s.n('d') - 1, near = (s: Stage) => s.n('nights') >= s.n('d') - 2, plural = (n: string) => (/(s|x|z|ch|sh)$/.test(n) ? `${n}es` : `${n}s`);
addWords({
  nineday: (s) => dayName(at(s)), ninebreak: (s) => dayName(s.n('d')), ninelast: (s) => dayName(s.n('d') - 1), nineafter: (s) => dayName(s.n('d') + 1),
  // what a clothes peg costs is the best news there is, and it's on her sign
  pegs: (s) => (eve(s) ? 'The pegs have gone down to a nickel' : `Pegs are ${['', '', 'a nickel', 'a dime', 'a quarter', 'fifty cents', 'a dollar', 'a dollar', 'two dollars'][at(s)]}`),
  // once it's over, what was on the table stays what it was, whether or not an answer wrote it down
  offer: (s) => (s instanceof Play ? String((s.v.end ? s.x.offer : undefined) ?? priceOf(s.g('hall'))) : String(s.x.offer ?? 'a dollar, and boots')),
  // what the street has begun to call a bag of it
  heap: (s) => `${/^[AEIOU]/i.test(s.you.last) ? 'an' : 'a'} ${s.you.last}`, heaps: (s) => plural(s.you.last),
  // what there is on a Sunday, by whose table it is
  sunday: (s, form) => (({ italian: 'macaroni', irish: 'a leg of lamb', jewish: 'a brisket', black: 'a chicken and greens', puertorican: 'rice with pigeon peas', dominican: 'rice with pigeon peas', chinese: 'a whole fish', russian: 'dumplings' } as Record<string, string>)[(form ? s.p(form) : s.you)?.heritage ?? ''] ?? 'a roast'),
});
const seatOf = (w: World, kind: string, key?: string) => seatsOf(w).find((s) => s.kind === kind && (key === undefined || s.key === key)), sits = (w: World, p: Person, kind: string, key?: string) => { const s = seatOf(w, kind, key); return !!s && holderOf(w, s)?.id === p.id; };
const apart = (p: Person, { w }: Ctx) => p.houseId !== me(w).houseId;
/** A child of his own, if there's one of the age for it. If there isn't, one from his street. */
class Child extends Close {
  private readonly street = new PersonPart({ age: [7, 13], life: false });
  constructor() { super([RING.children, RING.grandchildren, RING.nephews, RING.siblings], { age: [7, 13], never: [] }); }
  fits(c: Ctx, so: Cast): [Ref, number][] { const own = super.fits(c, so); return own.length ? own : this.street.fits(c, so); }
  holds(c: Ctx, who: Ref) { return isAlive(P(c.w, Number(who))); }
}
const yes = (k: string) => new Keeps(k, 'yes'), sooner = (n: number) => (s: Stage) => { s.x.d = s.x.rented === 'yes' && n < 0 ? s.n('d') : Math.max(s.n('nights') + 2, Math.min(9, s.n('d') + n)); };
/** What can only be done on the last night waits for it, and nobody does anything on the evening before. */
const lastNight = (s: Stage) => { if (!eve(s)) (s as Play).pass(); };
const night = new Passes();
/** An evening is long enough to choose between seven things. What matters most tonight stays, and going to bed always does. */
const RANK = ['peg', 'gate', 'veal', 'paper', 'table', 'feed', 'across', 'dark', 'shovel', 'yard', 'send', 'burn', 'own', 'round'];
const seven = (all: Record<string, VigilAnswer>): Record<string, VigilAnswer> => { const keep = RANK.filter((k) => all[k]).slice(0, 6); return Object.fromEntries(Object.entries(all).filter(([k]) => k === 'hold' || keep.includes(k))); };

export const NINEDAYS = new Vigil('ninedays', {
  name: 'Nine days of rubbish', about: 'The carters are out, their keys are on your kitchen table, and you can say when they go back.',
  cast: {
    mayor: new PersonPart({ age: [25, 99], also: (p, { w }) => sits(w, p, 'mayor') }),
    boss: new PersonPart({ optional: true, age: [18, 99], also: (p, { w }) => bossOf(w, me(w))?.id === p.id }),
    steward: new PersonPart({ sex: 'm', life: false, age: [27, 62], roles: ['unionman', 'dockworker', 'idle', 'clerk'], also: (p, c) => apart(p, c) && !sits(c.w, p, 'union', 'carters'), better: (p) => (p.children.length ? 4 : 1) * (p.role === 'unionman' ? 3 : 1) }),
    child: new Child(),
    old: new PersonPart({ life: false, age: [66, 95], also: (p, c) => apart(p, c) && !p.traits.includes('blind') }),
    rival: new PersonPart({ life: true, age: [24, 84], also: (p, c) => apart(p, c) && p.outfitId !== me(c.w).outfitId && ['boss', 'underboss', 'consigliere', 'capo'].includes(p.rank), better: (p, { w }) => (w.venues.some((v) => v.owner === p.outfitId && v.racket === 'carting') ? 30 : 1) }),
    baker: new PersonPart({ life: false, age: [22, 80], roles: ['baker', 'shopkeeper'], also: apart, better: (p) => (p.role === 'baker' ? 6 : 1) }),
    man: new PersonPart({ optional: true, sex: 'm', life: false, age: [21, 60], roles: ['dockworker', 'idle', 'unionman', 'clerk'], also: (p, c) => apart(p, c) && isAlive(P(c.w, p.spouse)) }),
    reporter: new PersonPart({ optional: true, age: [21, 70], roles: ['reporter'], also: apart }),
    president: new PersonPart({ optional: true, age: [21, 99], also: (p, { w }) => sits(w, p, 'union', 'carters') }),
    elder: new Close([RING.parents, RING.grandparents, RING.mate, RING.uncles, RING.siblings, RING.children], { optional: true, age: [17, 99], never: [], also: (p, { w }, so) => p.last === me(w).last && p.id !== Number(so.boss ?? -1) && p.id !== Number(so.child ?? -1), better: (p) => (p.sex === 'f' ? 40 : 1) }),
    truth: new ReasonPart({ hall: () => 3, boss: (_c, so) => (so.boss === undefined ? 0 : 2) }),
    food: new SumPart(({ w }) => askedOf(w, me(w), 60)), hire: new SumPart(({ w }) => askedOf(w, me(w), 260)), few: new SumPart(({ w }) => era(w, 6)),
  },
  later: {
    doctor: new Later(), wife: new Close([RING.mate], { to: 'man', optional: true, never: [] }), kid: new Close([RING.children], { to: 'steward', age: [3, 17], optional: true, never: [] }), stwife: new Close([RING.mate], { to: 'steward', optional: true, never: [] }),
    ours: new NotePart(({ w }, so) => (closeKin(w, me(w)).some((p) => p.id === Number(so.child)) || w.people[Number(so.child)]?.houseId === me(w).houseId ? 'yes' : 'no')),
    kinof: new NotePart(({ w }, so) => { const y = me(w), k = Number(so.elder ?? -1); return k === y.mother ? 'mother' : k === y.father ? 'father' : k === y.spouse ? (w.people[k]?.sex === 'f' ? 'mate' : 'other') : 'other'; }),
    dark: new NotePart(({ w }) => (pastOf(w, 'v2_dark', true) ? 'yes' : 'no')), empty: new NotePart(({ w }) => (pastOf(w, 'v2_empty', true) ? 'yes' : 'no')),
  },
  title: `Nine days of rubbish`, where: `Your own front window, on {nineday}`,
  clock: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun', 'Mon', 'Tue'], clockTip: 'The days that they\'ve been out. Somebody comes in the morning, and then there\'s an evening, which is long enough to do one thing.',
  gauges: {
    hall: { label: 'City Hall', tip: 'What City Hall would pay the men tonight, for every hour, on top of what they get. They want a dollar, and boots. It goes up while nobody collects, and faster if you make it.', start: 13, words: PRICES, red: ['above', 101] },
    kitchens: { label: 'Kitchens', tip: 'Four thousand families with nothing coming in. When there\'s nothing left in the kitchens they\'ll go back by themselves, whatever you say.', start: (s) => (s.x.tinned === 'yes' ? 82 : 56), words: [[12, 'one more day'], [30, 'soup'], [52, 'bread and dripping'], [76, 'getting by'], [100, 'plenty']], red: ['below', 30] },
    street: { label: 'Street', tip: 'What the people under your window say about you. When they\'ve had enough of you, they know where you live.', start: 78, words: [[12, 'they know where you live'], [32, 'nobody says good morning'], [54, 'they cross over'], [78, 'they make jokes'], [100, 'proud of you']], red: ['below', 30] },
  },
  things: {
    keys: { label: 'Eleven hundred keys', tip: 'One for every truck in the city, in somebody\'s best pillowcase. Nothing moves until you\'ve given them back.' },
    boot: { label: 'A boot', tip: 'It was new eleven weeks ago. You can read through the sole.' },
    cloth: { label: 'A handkerchief', tip: 'Linen, with initials in the corner. It was over the mayor\'s face, and it was left on your kitchen table on the second day.' },
    slip: { label: 'The baker\'s slip', tip: 'Six hundred rolls, for five in the morning. It has been paid for in cash, and nobody has put down who by.' },
  },
  sets: (s) => {
    s.x.doctor ??= unlike(s.c, arrival(s.c, { role: 'clerk', ages: [41, 58], sex: 'f' }), s.x);
    s.x.nights = 0; s.x.d = s.rng.weighted([7, 8, 9], (n) => (n === 8 ? 5 : 3))!; s.x.blind = 'up'; if (s.x.bins === 'yes') s.x.through = 'yes';
    if (s.x.run === undefined && s.rng.chance(0.4)) s.x.floor = 'yes';   // it can be played without the story, and then it's as if he had asked, or hadn't
    s.x.bent = s.rng.pick(['settle', 'slip', 'sweep']);                  // what a sensible person would hold out for: there's more than one of those
    s.gets('keys'); s.gets('boot');
  },
  first: 'keys', hub: 'dusk',
  // a night has gone by: they're a day hungrier, and it's a day higher
  hour: (s) => { s.x.nights = s.n('nights') + 1; s.add('hall', 7); s.add('kitchens', s.at > 4 ? -10 : -8); s.add('street', s.at > 5 ? -8 : -5); if (s.at >= 5 && s.x.blind === 'up') s.x.blind = 'down'; if (s.x.extra === 'new') { s.x.extra = 'old'; s.add('street', -12); } },
  done: (s) => { if (s.g('kitchens') <= 0) { s.x.offer = priceOf(s.g('hall')); return 'back'; } return undefined; },
  beats: {
    keys: {
      title: 'Nothing goes past',
      words: [
        ['dark:yes', `It hasn't been this quiet since the night that the lights went out. At five in the morning nothing goes past.\n\nThere are eleven hundred keys on your kitchen table, in a pillowcase, and the table has taken a lean. Across the street {old.name}, who's {old.age}, has put {old.his} one bag out on the kerb with a bow in the string, because it's Monday, and has sat down at the window to see it go.\n\n{steward.first} has waited on the stairs until you were up.`],
        ['dark:no', `At five in the morning nothing goes past. You'd never known that you could hear them.\n\nThere are eleven hundred keys on your kitchen table, in a pillowcase, and the table has taken a lean. Across the street {old.name}, who's {old.age}, has put {old.his} one bag out on the kerb with a bow in the string, because it's Monday, and has sat down at the window to see it go.\n\n{steward.first} has waited on the stairs until you were up.`],
      ],
      says: { who: 'steward', t: `If anybody asks me who's got the keys, what do I say?` }, who: 'steward', mood: 'easy',
      answers: {
        me: { say: `"Say that it's me."`, hint: `They'd know whose door to knock on. So would everybody else, each time that they opened a window.`, does: [new Keeps('fame', 'you'), new Moves('hall', 6), new Moves('kitchens', 6), new Moves('street', -5)], ends: `He goes down the stairs whistling. By noon there are four people on the other side of the road who've never stood there before, and they're all looking up.` },
        nobody: { say: `"Say that you don't know."`, hint: `It'd hold until about Wednesday.`, does: [new Keeps('fame', 'late'), new Moves('street', 6)], ends: `"I don't know," says {steward}, to try it. He isn't good at it. You can hear him trying it again on the stairs.` },
        other: { say: `"Say that it's {president.name}."`, if: 'president', hint: `{president.He}'s the president of the Association. It's what {president.he} gets paid for.`, does: [new Keeps('fame', 'late'), new Moves('street', 9), new Moves('hall', -3), new Slight('president', 'v2_nine_lawn', 10), new Name('cunning', 2)], ends: `By noon there's a television truck on {president.first}'s lawn. {president.He} tells them that {president.he} has no idea who's got the keys, and they write down that {president.he} wouldn't say.` },
      },
    },
    dusk: {
      words: [
        [(s) => at(s) === 0, `Nobody has noticed, apart from the dogs. The bags have got as far as the hydrant, and {old.first}'s is still there with its bow on. {old.He} looks up the street, and down it, and pulls the blind to exactly where it was.\n\nCity Hall has said that it has no comment. For the men, that comes to {offer}.`],
        [(s) => at(s) === 1, `Somebody has put out a sofa. It has taken people one day to see that whatever they put out tonight, nobody will ask them about it. There's a bath, and a stuffed owl, and a wedding dress in its box.\n\nThe evening paper has it on page twelve, over the tides. City Hall would pay {offer}.`],
        [(s) => at(s) === 2, `[ours:yes? {child}, who's yours, and {child.age},|{child.name}, from the next stoop, who's {child.age},] has a box of clothes pegs and a sign. They're a nickel each. You put one on your nose. {child.He} has counted the bags for you as well, for nothing. "There's forty-one {heaps} between here and the corner," {child.he} says, and {child.he} means the bags.\n\nCity Hall's at {offer}.`],
        [(s) => at(s) === 3, `You've had to shut the window. It's July, and there's no air in here, and there wasn't any out there. The bags are on the second step of the stoops. Two men stop to talk about it, and cross over to get away from it, and find that it's the same on that side.\n\n{pegs}. City Hall's at {offer}.`],
        [(s) => at(s) === 4, `They're on the sofa in a row, five of them, watching the street. A man in a very good suit is walking home down the middle of the road, because there isn't anywhere else, with his briefcase held over his head. A woman across the way says, "Mind the {heaps}." She says it quite kindly.\n\n{pegs}. City Hall's at {offer}.`],
        [(s) => at(s) === 5, `There was a wedding at noon. They carried the bride over it to the church door in a kitchen chair, four of them, with somebody going ahead with a stick. Your window's shut, and you've put tape round it.\n\n[blind:down? {old.first}'s blind hasn't been up all day. |]{pegs}. City Hall's at {offer}.`],
        [(s) => at(s) === 6, `It has stopped raining, and it's all one thing now. The paper bags have gone. What was in them hasn't. Somebody has written on the wall by the hydrant in chalk, very neatly, how many days it's been, and under that they've written your name.\n\n{pegs}. City Hall's at {offer}.`],
        [(s) => at(s) === 7, `Nobody carries it down any more. They open the window, and let go. It's over the first-floor sills across the way, and a family over there has moved its table to the back. You've been round your own window again, with the other sort of tape.\n\n{pegs}. City Hall's at {offer}.`],
        [(s) => at(s) === 8, `It's the ninth day. A boy has walked out of a first-floor window on to it, to see if you could, and stood there with his arms out. You'd only have to say a word. The pillowcase has worn a mark on the table.\n\n{pegs}. City Hall's at {offer}.`],
      ],
      answers: (s) => seven({
        // the last evening: the sign is in the picture as well
        ...(eve(s) ? { peg: { say: `[ours:yes? Ask {child} about {child.his} sign.|Go down and ask {child} about the sign.] It says LAST DAY.`, hint: `They always say that. {child.He}'d want paying for telling you, and the pegs have gone down to a nickel.`, once: true, cost: 'few', booked: 'a clothes peg, and some advice', does: [yes('knows'), new Learns('child', 'acumen', 0.5), (q) => (q as Play).note(`{child} has sold the last of the pegs tonight, at a nickel. The policeman on the corner used to buy four at a time, and he told {child.him} that he won't be wanting any on {ninebreak}.`, q.p('child')?.id)], ends: `"It's the policeman," {child.he} says. "He's my best customer. I asked him how many for {ninebreak}, and he said that he wouldn't need one on {ninebreak}." {child.He} gives you the last peg, and folds up the sign. "So I'm getting out," {child.he} says.` } } : {}),
        ...((s.has('slip') || s.x.knows === 'yes') && near(s) ? { gate: { say: `Send for {steward}, and tell him what you think is happening on {ninebreak}.`, hint: `He'd have to decide tonight whether he believed you. So would four thousand others.`, does: [new To('gate')] } } : {}),
        ...(s.at >= 1 ? { table: { say: `Ring the number that {mayor.last} left.`, hint: `{mayor.He}'d come up by the back. You could finish it tonight.`, noise: 'phone', does: [new To('table')] } } : {}),
        ...(s.x.truth === 'boss' && s.x.saw === 'yes' && !s.seen('veal') ? { veal: { say: `Go and see {boss.name}, and don't telephone first.`, hint: `One of {boss.his} people was on the gate, by those trucks. {boss.He} doesn't lend people out for nothing.`, does: [new To('veal')] } } : {}),
        ...(s.g('kitchens') < 82 ? { feed: { say: `[seen:yes? Order it again, from {baker.name}.|Order bread and beans for four thousand, from {baker.name}.]`, hint: `[kid? {kid} has stopped asking if there's any more.|They've stopped asking each other what they had for dinner.] It'd do them for three days.`, cost: 'food', booked: 'bread, for four thousand', does: [new Moves('kitchens', 27), new Bond('steward', 'v2_nine_bread', 6), yes('seen'), (q) => { if (near(q) || q.n('nights') >= q.n('d') - 3) { (q as Play).gets('slip'); (q as Play).note(`{baker} can bake for the men any morning except for {ninebreak}. Somebody has ordered six hundred rolls, for five o'clock.`, q.p('baker')?.id); q.x.rolls = 'yes'; } }, night], ends: [['rolls:yes', `"Any day but {ninebreak}," says {baker.first}. {baker.He}'s got six hundred rolls to do for {ninebreak}, for five in the morning, with ham in. {baker.He} doesn't know who for. A policeman paid, in cash, and didn't want a receipt. You ask if you could keep the slip.`], ['!rolls:yes', `{baker.first} counts the money twice and then puts in all the loaves that didn't rise, for nothing. By nine there's a line at the gate with pillowcases. It turns out that everybody's got a pillowcase.`]] } } : {}),
        ...(s.at <= 2 ? { own: { say: `Have one truck come down your own street, after midnight.`, hint: `There'd be one clean street in New Harrow. You'd have to wonder how long it'd be before anybody noticed which.`, once: true, noise: 'engine', does: [new Keeps('extra', 'new'), new Moves('street', 16), new Moves('hall', -3), night], ends: `It comes at two with its lights off, and takes everything, bow and all. {old.first} is up, and salutes it. By seven there's twice what there was. It has got round that this is the street where they collect, and people have been carrying it here since four from as far away as the avenue.` } } : {}),
        ...(s.at <= 5 ? { round: { say: `Stand at the gate with them until it's dark.`, hint: `They'd go home and say that you'd been.`, once: true, does: [new Moves('kitchens', 9), new Bond('steward', 'v2_nine_gate', 6), new Standing(1), night], ends: `They've got a fire in an oil drum, in July, because it wouldn't be a strike without one. Somebody gives you half of a sandwich. When you look at it, it's the bigger half.` } } : {}),
        ...(s.at >= 2 && s.at <= 5 && !s.seen('trucks') ? { send: { say: `Move some of it. There are other streets.`, hint: `Four trucks, no lights. They could be anywhere by four in the morning.`, does: [new To('trucks')] } } : {}),
        ...(s.at >= 3 && s.at <= 6 ? { burn: { say: `Burn it, on the empty lots.`, hint: `There'd be half as much. Whatever has been living in it would want somewhere else to live.`, once: true, noise: 'match', does: [new Moves('hall', 9), new Moves('street', -9), yes('fire'), new HoodHeat(4), new Name('menace', 3), night], ends: `[empty:yes? They're the lots where the houses used to be. You know some of the numbers.|There are four lots on the avenue where there used to be houses.] It burns green, and then blue, and for some minutes a very beautiful pink. You can see it from the bridge. What had been living in it comes up the street ahead of the smoke, and goes in wherever there's a door open.` } } : {}),
        ...(s.at >= 4 && s.x.blind !== 'seen' && !s.seen('rain') ? { across: { say: `Go across, and see how {old.first} is.`, hint: `[blind:down? The blind hasn't been up all day.|{old.He}'s been at that window for four days, waiting to see it go.]`, does: [new Keeps('blind', 'seen'), new Moves('street', 6), new Bond('old', 'v2_nine_across', 16), night], ends: `{old.He}'s sitting in the kitchen with the door shut and a wet towel along the bottom, and {old.he} can't get to the end of a sentence. "It's still there," {old.he} says. "I put it out on Monday." You find a cab that'll come as far as the corner. {old.He} thinks that they must be short of men.` } } : {}),
        ...(s.at >= 4 ? { shovel: { say: `Go down with a shovel.`, hint: `It'd make no difference to anything, except to who saw you.`, once: true, does: [new Moves('street', 18), new Moves('hall', -4), new Health('you', -2), new Name('honour', 2), night], ends: `You do from the hydrant to the lamp, in your shirt. It takes until ten. There's one person in New Harrow who could have it moved with a telephone call, and people bring chairs out to watch {you.him} move it. {child} goes round with a hat.` } } : {}),
        ...(s.at >= 5 && s.x.through !== 'yes' && s.seen('doctor') ? { dark: { say: `Let the hospital's trucks out tonight, with no lights.`, hint: `She'd never say so. Neither would the men who drove them.`, does: [yes('through'), new Bond('doctor', 'v2_nine_dark', 18), new Moves('kitchens', -4), new Moves('hall', -6), new Moves('street', 5), night], ends: `Four men and two trucks, at a quarter past two, by the back. Nobody puts a light on. In the morning the yard has been hosed down, and there's a jar of boiled sweets on the gatepost, with four in it.` } } : {}),
        ...(s.at >= 3 && !s.holds('saw:yes') && s.seen('forty') ? { yard: { say: `Walk down to the river, and look at {rival.first}'s trucks through the fence.`, hint: `You'd only like to see if they were still clean.`, does: [(q) => { if (near(q) || q.n('nights') >= q.n('d') - 3) { q.x.saw = 'yes'; (q as Play).note(q.x.truth === 'boss' ? `Somebody has painted over the names on the forty trucks by the river. The man on the gate works for {boss.name}, and was sorry that he'd said good evening.` : `Somebody has painted over the names on the forty trucks by the river. You can still read {rival.last} under it, if you get the light on it.`, q.p(q.x.truth === 'boss' ? 'boss' : 'rival')?.id); } }, night], ends: [['saw:yes', `[truth:boss? There's a new man on the gate. "Evening, {you.last}," he says, and then he looks sorry that he has. He's one of {boss.first}'s.|There's nobody on the gate but a dog.] The trucks are where they were, in two rows. They haven't got any names on now. You put your hand on a door, through the wire, and it comes away green.`], ['!saw:yes', `They're clean. They've got {rival.last} on every door, in gold, with a line under it. A boy is going down the row with a leather, doing the mirrors.`]] } } : {}),
        ...(s.has('cloth') && s.x.pen === 'yes' && s.at >= 4 ? { paper: { say: `Give {reporter.name} the handkerchief.`, hint: `It has got {mayor.his} initials in the corner, and you know what day {mayor.he} left it. Nobody from City Hall would come up your back stairs again.`, hard: true, sure: 'You can\'t have it back.', does: [(q) => { q.x.offer = priceOf(100); }, new Uses('cloth'), new Ends('fell')] } } : {}),
        hold: { say: s.at < 3 ? `Leave the window open, and go to bed.` : s.at < 5 ? `Put a towel along the sill, and go to bed.` : `Tape round the window again, and go to bed.`, hint: s.at < 3 ? `It'll be worth more in the morning.` : s.at < 5 ? `It'll be worth more, and they'll be thinner.` : `Somebody's running out of something. It mightn't be City Hall.`, does: [night] },
      }),
    },
    stairs: {
      at: 1, title: 'By the back', noise: 'knock',
      words: `Somebody's coming up your back stairs, and stopping at every landing. It's {mayor.name}, the mayor. {mayor.He}'s got a handkerchief over {mayor.his} face, tied behind, and {mayor.he} leaves it there after {mayor.he} has sat down. It's like being held up by a person with very good manners.\n\nThe city could give somebody a contract, {mayor.he} says. All of it, every can in New Harrow, for ten years. Not today. On a Tuesday they'd laugh at {mayor.him}. By Friday they'd sign anything.`,
      says: { who: 'mayor', t: `So what I'm asking you to do is nothing. Could you do nothing until Friday?` }, who: 'mayor', mood: 'uneasy',
      answers: {
        boot: { say: `Put the boot in front of {mayor.him}.`, hint: `{mayor.He} hasn't mentioned them. {mayor.He} might not have noticed.`, does: [new Moves('hall', 10), new Esteem('mayor', 'v2_nine_boot', 5)], ends: `{mayor.He} looks at it, and then through it. "What is it that they want?" {mayor.he} says. You tell {mayor.him}. {mayor.He} gets out a card and a pencil and writes it down. Nobody had told {mayor.him}. {mayor.He} tears the card, and leaves you the half with a telephone number on it.` },
        coffee: { say: `Give {mayor.him} a cup of coffee.`, hint: `{mayor.He}'d have to take that thing off to drink it.`, does: [new Gets('cloth'), yes('his')], ends: `{mayor.He} unties it, and puts it down by the sugar, and drinks with {mayor.his} eyes shut. {mayor.He} takes it that you've said yes. It isn't until you're washing up the cup that you see it's still there. It's linen. It has got {mayor.his} initials in the corner.` },
        nothing: { say: `"I can do nothing until Friday."`, hint: `You'd be as good as shaking hands on it.`, does: [yes('his'), new Moves('hall', 3), new Standing(1), new Esteem('mayor', 'v2_nine_nothing', 8)], ends: `You shake hands on it. Then {mayor.he} wipes {mayor.his} hand, and says that it isn't you. All the way down you can hear {mayor.him} trying not to breathe in.` },
        floor: { say: `"Seventy cents and the boots, and you can have them back tomorrow."`, if: 'floor:yes', hint: `It's what they'd really take. You're the only one who ever asked them.`, does: [yes('asked'), new Moves('hall', 8), (q) => (q as Play).note(`On the second day {mayor.name} could have had it finished for seventy cents, and asked you to wait.`, q.p('mayor')?.id)], ends: `{mayor.He} thinks about it for so long that the handkerchief stops going in and out. "If it's over tomorrow," {mayor.he} says, "then there wasn't anything the matter, was there?" {mayor.He}'d sooner have it on Friday, with a bit of a smell.` },
      },
    },
    car: {
      at: 2, if: 'boss', title: 'Veal',
      words: `{boss.name} has sent a car, so that you won't have to walk through it. {boss.He}'s at the back table with a napkin in {boss.his} collar, and {boss.he} asks after everybody at home, by name. Then {boss.he} cuts up all of the veal at once, the way that you would for a child, and puts the knife down.`,
      says: { who: 'boss', t: `Ten years. That's a long time to have the city for a friend.` }, who: 'boss', mood: 'calm',
      answers: {
        yours: { say: `"If I can get it, it's yours."`, hint: `You haven't told anybody about the ten years. {boss.He} has got that from somewhere.`, does: [new Keeps('told', 'his'), new Standing(4), new Esteem('boss', 'v2_nine_yours', 8)], ends: `"If," says {boss.first}, and pushes the bread across to you. It's the good bread. {boss.He} has never told anybody that there were two sorts.` },
        men: { say: `"They want a dollar an hour, and boots."`, hint: `{boss.He} knows about the ten years, and you'd told nobody. {boss.He} doesn't know about the boots.`, does: [new Keeps('told', 'men'), new Standing(-2), new Moves('kitchens', 5), new Name('honour', 3)], ends: `"Who does?" says {boss.first}. You tell {boss.him} again. {boss.He} listens to it very politely, as you would to somebody else's dream.` },
        feed: { say: `"Then it wants feeding."`, hint: `There are four thousand kitchens. {boss.He}'s never been known to give money away, but {boss.he} does sometimes put it somewhere.`, does: [new Keeps('told', 'paid'), new Moves('kitchens', 24), new Name('cunning', 2)], ends: `{boss.He} writes a number on the corner of the tablecloth, and tears it off, and gives it to the waiter. In the morning there are sacks of potatoes at the gate, and nobody knows who sent them. {boss.first} does. {boss.He}'s kept the tablecloth.` },
      },
    },
    alone: {
      at: 2, if: '!boss', title: 'How long is ten years?',
      words: `There's a man on your stoop with a tape measure. He's from City Hall, from the office of works, and he has come to see where the trucks would turn. He's measured the gate already. Nobody has told him not to talk about it, so he does. The city would pay by the ton, he says, and it'd weigh the ton itself. Whoever had the contract would have the four thousand men with it. They'd be yours to pay.\n\n{child} is holding the other end of the tape.`,
      answers: {
        what: { say: `"What do they get paid now?"`, hint: `If you were ever going to be the one who paid them, you'd want to know.`, does: [yes('sums'), new Learns('you', 'acumen', 0.4)], ends: `He tells you. Then he works out on the back of his hand what another dollar would come to, over ten years, and whistles, and licks his thumb and rubs it out.` },
        gate: { say: `"It isn't my gate."`, hint: `It'd be back at City Hall by lunchtime that you weren't sure.`, does: [new Moves('hall', 7), new Keeps('his', 'no')], ends: `He writes that down. "They said that it was," he says. He looks at the gate, and at you, and winds {child} in.` },
        coffee: { say: `Ask him who else he has measured.`, hint: `Somebody at City Hall always has two pencils.`, does: [new Learns('you', 'cunning', 0.4), (q) => (q as Play).note(`City Hall has been round with a tape measure to {rival.name}'s yard as well as yours.`, q.p('rival')?.id)], ends: `"Only the one by the river," he says. "{rival.last}'s. It's a much better gate." He's sorry as soon as he's said it. He says that yours has more character.` },
      },
    },
    forty: {
      at: 3, title: 'Forty trucks', noise: 'engine',
      words: `{rival.name} has trucks of {rival.his} own, and takes you to see them: forty, that could carry what yours won't. They're in a yard down by the river, in two rows, washed, with the keys in. {rival.He} walks you down the middle, and pats one on the nose. {rival.He} could have your street clean by breakfast, {rival.he} says, and then the rest would come in by themselves. They always do. They only have to see one go past.`,
      says: { who: 'rival', t: `So they can be for you, or they can be for City Hall. I'm easy.` }, who: 'rival', mood: 'easy',
      answers: {
        rent: { say: `Take all forty, until midnight on Monday.`, cost: 'hire', booked: 'forty trucks, to stand still', hint: `You'd be paying for forty trucks not to go anywhere.`, does: [yes('rented'), new Esteem('rival', 'v2_nine_rent', 8), (q) => { q.x.d = 8; (q as Play).note(`You've got {rival.name}'s forty trucks until midnight on Monday. {rival.He} gave you a receipt, and a calendar.`, q.p('rival')?.id); }], ends: `{rival.He} writes you out a receipt, with the hour on it, and gives you a calendar from the yard. "You know what you've bought there?" {rival.he} says. "You've bought Monday."` },
        sick: { say: `"Give them to the hospitals."`, hint: `Nobody could call that breaking a strike. {steward} might.`, does: [yes('through'), new Moves('hall', -6), new Moves('kitchens', -8), new Moves('street', 9), new Slight('steward', 'v2_nine_scabs', 6), new Esteem('rival', 'v2_nine_sick', 6)], ends: `{rival.He} thinks that it's a joke, and then {rival.he} sees what it'd look like in the paper. By the evening there are four trucks at the back of the hospital with {rival.last} on the doors, and a man there with a camera. {steward} rings to ask you who they are.` },
        go: { say: `"Go on, then. Drive one past my door."`, hint: `Either {rival.he} would, or everybody would hear that {rival.he} hadn't.`, why: 'Your presence, and what {rival} has heard about you.', goes: [
          { odds: by('presence', 0.28, 0.85), does: [sooner(1), new Dread('rival', 'v2_nine_past', 14), new Moves('kitchens', 6)], ends: `{rival.He} stops patting the truck. "Well," {rival.he} says. "It isn't my strike." Nothing comes past your door on Thursday night. On Friday the whole gate has heard what you said, with some things added.` },
          { does: [sooner(-1), new Moves('street', 4), new Moves('hall', -5), new Slight('rival', 'v2_nine_past', 8)], ends: `One comes past at ten that night, very slowly, with all its lights on. {rival.first}'s driving it. It doesn't pick anything up. {rival.He} takes {rival.his} hat off to your window, and people on the stoops clap.` },
        ] },
        dogs: { say: `Say that you'll think about it, and count the dogs.`, hint: `There are two. {steward} knows somebody who could climb that fence.`, noise: 'knock', does: [sooner(1), new Wound('rival', 'v2_nine_tyres', 12), new Heat(3), new Moves('kitchens', 4), new Name('menace', 3)], ends: `Two, and they both turn out to like sausage. On Friday morning there are two hundred and forty flat tyres down by the river, and {rival.first} is standing in the middle of them in {rival.his} good shoes, counting.` },
      },
    },
    rats: {
      at: 4, title: 'One on the arm of the sofa',
      words: `They used to wait until it was dark. This morning there's one on the arm of the sofa, washing its face, and it goes on looking at you while it does behind its ears.\n\n[reporter? {reporter.name} has come from the paper to take its picture. {reporter.He} wants one of you as well.|There's somebody from the paper down there, taking its picture.] {child} says that {child.he} could get rid of them for you, if you'd make it worth {child.his} while. It'd be a nickel for every tail.`,
      says: { who: 'child', t: `I'd do you a price for a hundred.` }, who: 'child', mood: 'calm',
      answers: {
        tails: { say: `"A nickel a tail."`, cost: 'few', booked: 'rats, by the tail', hint: `You'd like to see {child.him} catch one.`, does: [new Moves('street', 9), new Learns('child', 'acumen', 1), new Esteem('child', 'v2_nine_tails', 8), yes('tails')], ends: `By dark there are two hundred and twelve on your step, laid out in tens on a length of string. You pay up. It isn't until Saturday that you hear {child} hasn't touched a rat. {child.He} has been buying them in, from the other streets, at three cents.` },
        pen: { say: `Ask {reporter.name} up, and turn the boot over.`, if: 'reporter', hint: `They'd get their boots talked about. It'd be your name over them.`, does: [yes('pen'), new Keeps('fame', 'you'), new Moves('hall', 12), new Moves('street', -4), new Esteem('reporter', 'v2_nine_story', 8), new Talk(4, 0)], ends: `{reporter.He} looks at {reporter.his} own page through it. In the morning it's on the front, actual size, with a hole in the paper where the hole is. Somebody at City Hall rings to ask if it's all true. Under the picture it says that you've got the keys. It gives your address.` },
        pen2: { say: `"No picture. Leave me your number."`, if: 'reporter', hint: `There might be something better than a rat, by and by.`, does: [yes('pen'), new Learns('you', 'discretion', 0.4)], ends: `{reporter.He} writes it on the back of a rat. It's a very good one, sharp in the whiskers, and you put it by the telephone, where it looks at people.` },
        shut: { say: `Shut the window.`, hint: `They can't get up here. They can't have got up here yet.`, does: [new Moves('street', -8)], ends: `There's a noise behind the stove at about four o'clock. It might be the pipes.` },
      },
    },
    crack: {
      at: [3, 5], if: ['man', 'wife'], title: 'Double time',
      words: `{man.name} is outside your door at six in the morning with his cap in his hands. He's one of the men. It's {wife.first} who has sent him. She isn't shouting, he says. She's sold the iron, and yesterday she sold the board. And last night somebody offered him double for one morning's work, driving. He'd told them that he'd have to ask you.`,
      says: { who: 'man', t: `I'm not to touch the doors, they said. On account of they'd be wet.` }, who: 'man', mood: 'grief',
      answers: {
        iron: { say: `Give him enough for the iron, and the board.`, cost: 'few', booked: 'an iron', hint: `He'd stay out. He hasn't said that he wouldn't.`, does: [new Bond('man', 'v2_nine_iron', 14), new Bond('wife', 'v2_nine_iron', 10), new Moves('kitchens', 3), (q) => (q as Play).note(`Somebody offered {man.name} double to drive a truck, for one morning. He wasn't to touch the doors, because they'd be wet.`, q.p('man')?.id)], ends: `He won't take it, and then he does. At seven she comes round herself with the iron, still in its box, to show you that it was the iron. She's pressed his cap.` },
        go: { say: `"Say yes to them. Then ring me when you know which morning."`, hint: `He'd have to drive past everybody that he works with. You couldn't tell them why.`, hard: true, sure: 'They\'d never speak to him again.', does: [yes('inside'), new Owes('man', 'v2_nine_scab', 4), new Name('cunning', 3), (q) => (q as Play).note(`{man.name} has said that he'll drive for whoever it is. He's going to ring you when they tell him which morning.`, q.p('man')?.id)], ends: `He looks at his cap. "What do I tell {steward}?" he says. You say that he can't tell {steward} anything. By the afternoon somebody has written a word on his door, and spelt it right, and {wife.first} is out there with a brush.` },
        no: { say: `"Tell them no. And tell me where the yard was."`, hint: `He'd have it to live with, and nothing in the house to press his shirt with.`, does: [new Moves('kitchens', -3), new Slight('wife', 'v2_nine_no', 8), (q) => (q as Play).note(`Somebody wants drivers, at double, for one morning. It's a yard down by the river, with a lot of trucks in it, and the doors are wet.`, q.p('man')?.id)], ends: `It was by the river, he says. It was dark, and they'd told him not to look. He puts his cap on, and takes it off again, because he's still in your hall. "She'll ask me what you said," he says.` },
      },
    },
    doctor: {
      at: 5, title: 'She walked here', noise: 'knock',
      words: [
        ['through:yes', `The doctor walked here. There isn't another way now. Her name's {doctor.name}. Somebody has been doing the bins at her hospital all week, at night, and she'd like to thank whoever it is, and she isn't going to ask. That isn't why she's come. She's got thirty-one people in from these streets, all of them over seventy, and all of them with the same chest. There are nine more in the corridor. She has to know how many beds to find.`],
        ['!through:yes', `The doctor walked here. There isn't another way now. Her name's {doctor.name}, and she won't sit down, on account of what's on her skirt. She has two hundred and six beds, and six days of it in the yard behind the kitchens. "And what comes down from the theatre," she says. "I've been burning that myself." She thinks that they ought to have their dollar. That isn't what she's come about.`],
      ],
      says: { who: 'doctor', t: `I'm told that you're the one who can say what day.` }, who: 'doctor', mood: 'uneasy',
      answers: {
        dark: { say: `"We'll shift it for nothing. At night, by the back, with no lights."`, if: '!through:yes', hint: `{steward} would have to find somebody to do it for nothing, and never say so.`, noise: 'engine', does: [yes('through'), new Bond('doctor', 'v2_nine_dark', 20), new Moves('hall', -7), new Moves('kitchens', -4), new Moves('street', 5)], ends: `She looks at the keys for some time. "Nobody puts a light on," she says. At a quarter past two there are two trucks at the back of the hospital with four men in them, and they take their caps off to go in, though nobody has told them to.` },
        soon: { say: `"Monday. It'll be over by Monday."`, if: 'through:yes', hint: `She'd hold you to it. She'd be telling thirty-one people.`, does: [yes('vow'), new Esteem('doctor', 'v2_nine_monday', 8)], ends: `She writes MONDAY on the back of her hand, and goes down the stairs quite fast, to tell somebody.` },
        tell: { say: `"Tell City Hall what you've just told me."`, hint: `It'd be worth twenty cents to the men. She'd know that you'd thought of that.`, does: [new Moves('hall', 16), new Slight('doctor', 'v2_nine_twenty', 9), new Name('cunning', 2)], ends: `"I went there first," she says. "They gave me your address." By the evening she's on the radio. It doesn't take her as long to say as it took her to climb your stairs, and in the middle of it somebody at the station forgets to turn off the music.` },
        keys: { say: `Pick up the pillowcase, and give it to her.`, hint: `She'd know what to do with it. Nobody would get anything for it. It'd only be over.`, hard: true, sure: 'That\'s all of them. The men haven\'t got their dollar.', does: [(q) => { q.x.offer = priceOf((q as Play).g('hall')); }, new Ends('hospital')] },
      },
    },
    rain: {
      at: 6, title: 'It comes down warm',
      words: [
        ['blind:down', `It hasn't rained since they went out, and now it does, all at once, and it's warm. The paper bags go first. By eleven the whole street has begun to move, very slowly, towards a drain that's under a sofa.\n\nThere's an ambulance at the corner with its light going round. It can't get any nearer than that. It has come for {old.name}, across the way, and there are two men in white coats standing up to their shins and looking at your street.`],
        ['blind:seen', `It hasn't rained since they went out, and now it does, all at once, and it's warm. The paper bags go first. By eleven the whole street has begun to move, very slowly, towards a drain that's under a sofa. {old.first}'s in a bed on a clean ward, with a window. The two families in the cellar across the way are putting their mattresses out through the grating. Everybody has come to the front to look at it, and then, one after another, they've looked up.`],
      ],
      answers: (s) => ({
        ...(s.x.blind === 'down' ? {
          carry: { say: `Go down, and carry {old.him}.`, hint: `It's a hundred and forty yards, over the top of it.`, does: [new Keeps('blind', 'safe'), new Health('you', -5), new Moves('street', 20), new Bond('old', 'v2_nine_carried', 30), new Name('honour', 5)], ends: `{old.He} weighs about what a coat does. You go in up to the knee twice, and somebody's chair breaks under you. "Did they come for my bag?" {old.he} says, when you're halfway. {old.He}'d tied it properly. You say that they had.` },
          chain: { say: `Send for {steward}, and forty of them.`, shut: () => (s.g('kitchens') < 25 ? 'They haven\'t eaten. They couldn\'t lift it.' : undefined), hint: `It'd be the first thing that they'd moved since Monday.`, does: [new Keeps('blind', 'safe'), new Moves('street', 14), new Moves('kitchens', -6), new Moves('hall', 5), new Bond('old', 'v2_nine_chain', 20), new Bond('steward', 'v2_nine_chain', 10)], ends: `They stand in two lines in the rain, from the ambulance to {old.first}'s door, and it goes from hand to hand over their heads and into the next street. The stretcher goes down the middle without a wheel getting wet. It takes nineteen minutes. Then they put it all back.` },
          truck: { say: `Take one key out of the pillowcase.`, hint: `One truck, in daylight, with everybody watching which way you looked.`, noise: 'engine', does: [new Keeps('blind', 'safe'), new Moves('street', 14), new Moves('hall', -15), new Moves('kitchens', -5), new Esteem('old', 'v2_nine_chain', 14)], ends: `It does the one side of the one street, and stops. {old.first} goes off with the siren on. On the stoops they're looking at the clean side, and then at the truck, and you can see each of them thinking of a street that somebody they know lives in. By one there are sixty people at your door, and each of them has got a reason.` },
          watch: { say: `They'll find a way through.`, hint: `They're used to it. They'd be some time.`, hard: true, sure: `The blind hasn't been up since Friday.`, does: [new Keeps('blind', 'gone'), new Moves('hall', 8), new Moves('street', -20), new Dies('old', 'a bad chest', undefined, { place: 'at home' }), new Name('honour', -8)], ends: `They do. It takes them until ten to twelve. You hear them come out again, across the way, and they come out at a walk.` },
        } : {
          drain: { say: `Go down, and put your arm in the drain.`, hint: `It's under the sofa, and you'd have to ask them to get off it.`, does: [new Moves('street', 18), new Health('you', -3), new Bond('child', 'v2_nine_drain', 6)], ends: `You get it as far as the shoulder. It's a wedding dress. It comes, and comes, and when the last of it's out the whole street goes down six inches with a noise that you can hear on the avenue, and somebody claps.` },
          lend: { say: `Have the cellar families up, into your front room.`, hint: `There are seven of them, and they've been living under it.`, does: [new Moves('street', 14), new Moves('hall', 4), new Name('generosity', 5)], ends: `They wipe their feet for some time. There's a grandmother, and a canary, and a boy who's never seen the street from above. He looks at it with his nose against the tape. "Which one's ours?" he says.` },
          stay: { say: `Stay behind the glass.`, hint: `They can't be sure that it's you. It's only what it says on the wall.`, does: [new Moves('street', -14), new Moves('hall', 5)], ends: `Nobody shouts. After a bit they go in, one at a time, and the last of them shuts the front door so gently that you have to look to be sure.` },
        }),
      }),
    },
    elder: {
      at: 6, if: ['elder', (s) => at(s) === 6 && (s as Play).seen('rain')], title: 'Sunday',
      words: [
        ['kinof:mother', `You're at your mother's table by one, because it's Sunday. It's {sunday.elder}. It's ninety degrees out there, and there's tape round her kitchen window, all four sides, very straight. She doesn't say anything about it. She gives you the end piece.`],
        ['kinof:father', `You're at your father's table by one, because it's Sunday. It's {sunday.elder}. There's tape round his kitchen window, all four sides, and he has used a ruler. He doesn't say anything about it. He passes you the salt before you've looked for it.`],
        ['kinof:mate', `{elder.first} has made {sunday.elder}, because it's Sunday, in ninety degrees, with tape round all four sides of the window. {elder.He} hasn't said one word to you about it in seven days. {elder.He} gives you the end piece.`],
        ['kinof:other', `You're at {elder.first}'s table by one, because it's Sunday. It's {sunday.elder}. There's tape round the kitchen window, all four sides, very straight. {elder.He} doesn't say anything about it. {elder.He} gives you the end piece.`],
      ],
      says: { who: 'elder', t: [['kinof:mother', `They've got a word for them, downstairs. The bags. {you.first}, that was the name that I got married for.`], ['kinof:father', `They've got a word for them, downstairs. The bags. I've had that name for {elder.age} years.`], ['kinof:mate', `They've got a word for them, downstairs. The bags. I took that name in front of two hundred people.`], ['kinof:other', `They've got a word for them, downstairs. The bags. It's my name as well, {you.first}.`]] }, who: 'elder', mood: 'calm',
      answers: {
        boots: { say: `"They haven't got boots."`, hint: `{elder.He}'d know about boots.`, does: [new Moves('kitchens', 3), new Esteem('elder', 'v2_nine_sunday', 4)], ends: `"No," {elder.he} says. "I've seen them." {elder.He} cuts some more of it up. "And what is it that {mayor.last} hasn't got," {elder.he} says, "that {mayor.he} has to come up by the back?"` },
        eat: { say: `Eat it.`, hint: `There's nothing that you could say that'd go with it.`, does: [new Bond('elder', 'v2_nine_sunday', 5)], ends: `You have two helpings. {elder.He} doesn't say anything else until you've got your coat on, and then {elder.he} asks if you'd mind taking the bag down with you.` },
        soon: { say: `"It'll be over tomorrow."`, hint: `{elder.He}'d believe you. {elder.He}'d tell them, downstairs.`, does: [yes('swore'), new Moves('street', 8), new Bond('elder', 'v2_nine_sunday', 8)], ends: `"Good," {elder.he} says, and {elder.he} goes round the window, there and then, and takes off all of the tape, and rolls it up into a ball to use again.` },
      },
    },
    boots: {
      at: 7, title: 'They\'ve had a collection', noise: 'knock',
      words: [
        ['his:yes', `{mayor.name} is in your kitchen, with the contract, and the top off {mayor.his} pen. There's a knock at the front. It's {steward}, with a shoe box. They've had a collection, he says. There are four thousand families living on soup, and they've bought you a pair of boots. They're brown. They're your size.\n\nHe says that he can smell coffee.`],
        ['!his:yes', `It's {steward} at the front door, with a shoe box. They've had a collection, he says. There are four thousand families living on soup, and they've bought you a pair of boots. They're brown. They're your size, and he won't say how they knew.\n\nHe stands there, waiting to see you try them.`],
      ],
      says: { who: 'steward', t: `I told them, there's not a thing that {you.first} wouldn't do for us.` }, who: 'steward', mood: 'warm',
      answers: {
        wear: { say: `Put them on.`, hint: `You'd have them on for whatever you did next.`, does: [yes('worn'), new Moves('kitchens', 14), new Bond('steward', 'v2_nine_worn', 14)], ends: `You walk up and down the hall in them. They squeak. He listens to it all the way down and all the way back, and he goes off to tell them that they fit. [his:yes? In the kitchen {mayor.last} is looking at your feet.|You can hear yourself in the kitchen, afterwards, every time that you go for a glass of water.]` },
        back: { say: `"Take them back to the shop, and buy bread."`, hint: `He'd have to tell them. It'd be the right thing, and he'd have to carry it home.`, does: [new Moves('kitchens', 9), new Esteem('steward', 'v2_nine_back', 12), new Name('honour', 4)], ends: `He looks into the box. "They won't take them," he says. "They've got your name in." They have, in ink, inside the tongue, both of them, so that they shouldn't get mixed up with anybody's.` },
        both: { say: `Open the kitchen door.`, if: 'his:yes', hint: `Each of them thinks that you're theirs. They'd have to sit down.`, why: 'Your presence. It\'s a small kitchen.', goes: [
          { odds: by('presence', 0.34, 0.9), does: [new Moves('hall', 22), new Esteem('steward', 'v2_nine_door', 14), new Dread('mayor', 'v2_nine_door', 10), yes('met')], ends: `There are two chairs. Nobody says anything for as long as it takes to pour it. Then {steward} opens the shoe box, and puts one of the boots down on the contract, to keep it flat for {mayor.him}, and {mayor.last} looks at it, and at him, and moves over so that he can have some of the table.` },
          { does: [new Keeps('his', 'no'), new Moves('kitchens', -18), new Moves('hall', 6), new Slight('steward', 'v2_nine_pen', 14)], ends: `{steward} looks at {mayor.last}, and at the pen, and at the coffee. "Oh," he says. He puts the box down on a chair, very carefully. He's gone by the time that you've got to the stairs, and {mayor.he} has gone down the other ones.` },
        ] },
      },
    },
    door: {
      at: [2, 8], now: true, if: (s) => (s instanceof Play) && (s.g('street') <= 12 || (s.at === 8 && s.n('nights') < s.n('d'))), title: 'It gives an inch',
      words: `You can't open your own front door. It gives an inch, and something on the other side gives it back. In the night they've carried it over from the whole of the street, very quietly, and put it where they thought that it belonged. It must have taken a hundred people.\n\nYou go out by the window. It's only a step. They're all on the stoops to see you do it, and nobody says a word. {child} isn't charging.`,
      who: 'child', mood: 'wary',
      answers: {
        shovel: { say: `Ask if anybody has a shovel.`, hint: `You'd start at your own door. You don't know where you'd be allowed to stop.`, does: [(q) => { q.x.offer = priceOf(hall(q)); }, new Ends('own')] },
        walk: { say: `Say good morning, and walk down the middle of it.`, hint: `You've got a good suit on. It wouldn't be one by the corner.`, does: [new Moves('street', 8), new Moves('hall', 6), new Name('menace', 4)], ends: `You go in at the hydrant, up to the thigh. You go on. Somebody laughs, and somebody else tells them to hush. At the corner you turn round and raise your hat to them, and one old man, who can't help himself, raises his.` },
      },
    },
    late: {
      at: [2, 8], now: true, if: (s) => s.n('nights') >= s.n('d'), title: 'Five in the morning', noise: 'engine',
      words: [
        ['truth:boss', `You hear it before you see it. It's the first thing that has gone past for {ninelast}, and eight days. There's a policeman on every corner, eating a ham roll. Then they come round by the hydrant, one behind another, forty of them, with the doors all painted green and no names on.\n\nThe man who's waving them in has a clean hat on. He works for {boss.name}. So do you.`],
        ['truth:hall', `You hear it before you see it. Nothing has gone past here for more than a week. There's a policeman on every corner, eating a ham roll. Then they come round by the hydrant, one behind another, forty of them, with the doors all painted green and no names on. A boy is hanging off the back of the first. He's got new boots.\n\nThey're starting with your street.`],
      ],
      says: { who: 'steward', t: `They're at the gate now, asking me. What do I tell them?` }, who: 'steward', mood: 'grief',
      answers: {
        stand: { say: `Go down, and stand in front of the first one.`, hint: `It's nine tons. It'd depend who was driving, and who came and stood next to you.`, why: 'Your nerve, and what your own street thinks of you.', hard: true, sure: 'It might not stop.', goes: [
          { odds: (q) => Math.max(0.08, Math.min(0.75, by('nerve', 0.02)(q) + ((q as Play).g('street') - 40) * 0.006 + (q.x.inside === 'yes' ? 0.2 : 0))), does: [(q) => { q.x.offer = priceOf(100); }, yes('stood'), new Ends('dollar')] },
          { does: [new Health('you', -22), yes('hurt'), new Ends('late')] },
        ] },
        back: { say: `"Tell them to go in. Now, before it's a list."`, hint: `They'd get nothing for it. They'd still have somewhere to go in the morning.`, does: [yes('kept'), new Bond('steward', 'v2_nine_goin', 8), new Ends('late')] },
        hold: { say: `"Tell them to stay out."`, hint: `Four thousand can't be replaced. It'd be found out by noon which ones could.`, does: [new Ends('late')] },
      },
    },
    trucks: {
      title: 'Four trucks',
      words: `{steward} has got four of them behind the gate with the lamps out, and a crew for each. They'd do it for nothing. They'd do it for the pleasure of it. He has a map of the city out on the hood, and a pencil, and he's waiting for you to say where.`, who: 'steward', mood: 'easy',
      answers: {
        mayor: { say: `"{mayor.hood}. {mayor.first}'s street."`, if: (s) => s.p('mayor')?.hood !== s.you.hood, hint: `{mayor.He}'d pay more. {mayor.He}'d also stop asking nicely.`, does: [new Moves('hall', 17), new Moves('street', 8), sooner(-1), new Slight('mayor', 'v2_nine_step', 12), yes('sent'), new Name('menace', 2), night], ends: `They do it from end to end, on both sides, and shut the gates after them. At ten past seven {mayor.last} comes out in {mayor.his} good shoes, with {mayor.his} face already on for the day, and goes in up to the knee. Somebody had got a photographer out of bed.` },
        rival: { say: `"{rival.first}'s. And all round the yard."`, hint: `{rival.He} has got forty trucks. {rival.He}'d need them.`, does: [sooner(1), new Slight('rival', 'v2_nine_gate2', 12), new Moves('street', 6), new Name('cunning', 3), night], ends: `It's up to the top of the fence by morning. {rival.first} has forty trucks, and for the whole of the next day they've got something to do.` },
        none: { say: `"Leave it where it is."`, hint: `It's worth something where it is.`, does: [new Moves('kitchens', -2)], ends: `He folds the map up. He'd got as far as sharpening the pencil.` },
      },
    },
    kind: {
      at: [5, 8], if: ['boss', 'truth:boss', (s) => eve(s)], now: true, title: 'You look tired', noise: 'knock',
      words: `{boss.name} has sent a man round with a ham, and the keys of a house at the shore. It's {boss.his} own, and nobody has ever been asked to it. You've been working too hard, the note says. You should take {ninebreak}, and bring whoever you like, and not telephone anybody. There's a boat.`,
      answers: {
        thank: { say: `Say thank you.`, hint: `It's the kindest thing that {boss.he} has ever done.`, does: [new Esteem('boss', 'v2_nine_shore', 3)], ends: `The man waits to see if there's an answer. He has a look round your kitchen while he does it, at the pillowcase mostly.` },
        why: { say: `"Why {ninebreak}?"`, hint: `It's a funny day for the shore.`, does: [yes('saw'), new Learns('you', 'cunning', 0.4), (q) => (q as Play).note(`{boss.name} would like you to be at the shore on {ninebreak}, and not to telephone anybody.`, q.p('boss')?.id)], ends: `The man hasn't been told what to say if you asked that. "It's a nice day," he says. "{ninebreak}." It hasn't happened yet.` },
      },
    },
    rings: {
      at: [4, 8], now: true, if: ['inside:yes', 'man', (s) => eve(s)], title: 'He\'s in a call box', noise: 'phone',
      words: `It's {man.name}, and he's in a call box, with the street going by behind him. They've told him. It's tomorrow, at five. There'll be a man with a list on the gate, and a policeman to every truck, and rolls. He says it all very fast, and then he doesn't hang up.`,
      says: { who: 'man', t: `Do I still have to drive it?` }, answers: {
        no: { say: `"No. Go home, and stay in."`, hint: `They'd be one short. He'd have been one of them for nothing.`, does: [yes('knows'), new Bond('man', 'v2_nine_home', 12), (q) => (q as Play).note(`It's tomorrow, at five in the morning. {man.name} has had it from the man with the list.`, q.p('man')?.id)], ends: `He says thank you, and then he says that he's sorry, and then his nickel runs out.` },
        yes: { say: `"Drive it. Drive the first one, and stall it."`, if: (q) => q.n('d') < 9, hint: `There's a corner by the hydrant where nothing could get past. It'd be his name on the summons.`, does: [yes('knows'), sooner(1), new Owes('man', 'v2_nine_stall', 16), new Moves('hall', 6), (q) => (q as Play).note(`They came at five, and couldn't get round {man.name}. They'll try it again on {ninebreak}.`, q.p('man')?.id), night], ends: `At five he brings the first of forty round by the hydrant, and stalls it across the corner, and drops the key down the drain. It takes them until noon to get a tow. The other thirty-nine back out one at a time, beeping.` },
      },
    },
    gate: {
      title: 'Six hundred rolls',
      words: [
        [(s) => (s as Play).has('slip'), `{steward} reads the slip twice, and turns it over in case there's any more on the back. He's been in strikes before. He knows who has their breakfast at five in the morning, and how many of them it takes to eat six hundred rolls. It's six hundred policemen, he says. They'd be on your street first, with somebody there to film it.`],
        [(s) => !(s as Play).has('slip'), `{steward} listens to it standing up. You've got it from {child}, who's {child.age}, and sells pegs. He doesn't laugh. He's got [kid? a child of his own|a child in the next house] who knew that he'd be out of work before the yard did. It'd be on your street first, he says, with somebody there to film it.`],
      ],
      says: { who: 'steward', t: `So that's {ninebreak}. What do we do?` }, who: 'steward', mood: 'wary',
      answers: {
        clean: { say: [[eve, `"We clean it. All of it, tonight."`], `"We clean it. All of it, on {ninelast} night."`], if: '!half:yes', hint: `Four thousand people, in the dark, for nothing, on your word. In the morning there wouldn't be anything to break.`, why: 'How much there is left in the kitchens, and what the men think of you.', goes: [
          { odds: (q) => Math.max(0.12, Math.min(0.92, 0.08 + (q as Play).g('kitchens') * 0.008 + (q.x.worn === 'yes' ? 0.18 : 0) + ((q as Play).seen('dusk:round') ? 0.12 : 0) + (q.x.through === 'yes' ? 0 : 0.05))), does: [lastNight, (q) => { q.x.offer = priceOf(100); }, new Ends('clean')] },
          { does: [lastNight, new Moves('street', 20), new Moves('hall', -20), new Moves('kitchens', -12), yes('half'), night], ends: `They start. They do the river end, and the avenue, and then at about two they begin to sit down on the kerbs, and it isn't that they won't. There's a man of fifty asleep on a shovel. You've got half of a clean city, and half of nothing to bargain with.` },
        ] },
        now: { say: `"Get what we can for it, tonight."`, hint: `You'd have to get {mayor.last} up here. {mayor.He} mightn't be in a hurry.`, does: [new To('table')] },
        sit: { say: `"We sit down in front of that yard."`, if: (q) => q.n('d') < 9, hint: `They'd have to be carried off, one at a time, with somebody watching. Some of them wouldn't be carried gently.`, does: [lastNight, new Moves('hall', 14), new Moves('street', 4), new Moves('kitchens', -8), sooner(1), new Heat(4), new Health('steward', -12), yes('sat'), night], ends: `They're there by midnight, three hundred of them, with their backs against the gate, singing. It takes the police until nine in the morning to carry them away, and by then nobody could have driven anywhere. {steward} comes home with his arm in somebody's scarf. It has bought you a day.` },
      },
    },
    table: {
      title: 'Up the back again',
      words: [
        [(s) => s.x.corner === 'yes', `{mayor.last} has lined it up with the edge of the table. {mayor.He} asks if there's any water. {mayor.He} asks who else has seen it, and then {mayor.he} says that {mayor.he} doesn't want to know. [truth:boss? "It wasn't my idea," {mayor.he} says. "You might like to ask at home." |]{mayor.He}'s got {mayor.his} pen out. {mayor.He} has had it out for some time.`],
        [(s) => s.x.corner !== 'yes' && near(s), `{mayor.last} comes up the back stairs without stopping, and there's nothing over {mayor.his} face tonight. {mayor.He} sits down and crosses {mayor.his} legs, and wonders if there's any coffee. {mayor.He} seems very well.`],
        [(s) => s.x.corner !== 'yes' && !near(s) && at(s) < 4, `{mayor.last} is up the back stairs in twenty minutes, in a scarf, with a clothes peg under it. {mayor.He} can't pronounce {mayor.his} own office. {mayor.He} puts a paper on the table and holds it down with both hands, because of the fan.`],
        [(s) => s.x.corner !== 'yes' && !near(s) && at(s) >= 4, `{mayor.last} is up the back stairs in ten minutes. {mayor.He}'s got a mask on, from a hospital. {mayor.He} hasn't slept, and {mayor.he} has had {mayor.his} own street's bags in the hall since Thursday. There's a line on the paper for a name. {mayor.He}'d like it to be tonight.`],
      ],
      says: { who: 'mayor', t: [[(s) => s.x.corner === 'yes', `A dollar. And their boots. What else is it that you want?`], [(s) => s.x.corner !== 'yes' && near(s), `There's no hurry, is there? Come to my office on {nineafter}. We'll do it properly, with a photographer.`], [(s) => s.x.corner !== 'yes' && !near(s), `For the men it's {offer}. I can't go back to them with any more than that.`]] },
      who: 'mayor', mood: (s) => (s.x.corner === 'yes' ? 'afraid' : near(s) ? 'easy' : 'uneasy'),
      answers: (s) => {
        const calm = near(s) && s.x.corner !== 'yes', corner = s.x.corner === 'yes', settle = (to: string) => (q: Stage) => { q.x.offer = priceOf(hall(q)); (q as Play).end(to); };
        const caught = [new Moves('hall', 100), yes('corner'), new Dread('mayor', 'v2_nine_rolls', 16), new Name('cunning', 4), new To('table')];
        return {
          ...(calm ? {} : { take: { say: `"{offer}. Where do I sign?"`, hint: corner ? `It's what they asked for, to the last bootlace.` : hall(s) >= 63 ? `They wanted a dollar. They'd be back at work tomorrow, and nobody else would have paid for it.` : `They wanted a dollar. They'd go home and tell people that you'd got them this.`, noise: 'page', does: [settle(hall(s) > 91 ? 'dollar' : 'cents')] } }),
          ...(!calm && !corner && s.x.floor === 'yes' && hall(s) > 47 && hall(s) <= 91 ? { floor: { say: `"Seventy, and find the boots out of some other drawer."`, hint: `It's what they told you that they'd really take. {mayor.last} has never asked them.`, does: [(q) => { (q as Play).v.g.hall = 76; q.x.shod = 'yes'; }, settle('cents')] } } : {}),
          ...(!calm && (s.at >= 4 || corner) ? { ten: { say: `"Leave the men at ten cents. I'll have the ten years."`, hint: `It'd be your yard, and your name on the doors. {steward} would be working for you.`, hard: true, sure: 'They\'ve been out for nothing.', noise: 'page', does: [settle('contract')] } } : {}),
          ...(!calm && (corner || hall(s) > 62) && s.at >= 4 ? { both: { say: `"The dollar, and the ten years."`, hint: corner ? `{mayor.He}'d sign anything. It'd be you who paid the men, then, out of what the city paid you.` : `You'd have to look like somebody who didn't mind the smell. And it'd be you who paid the men.`, why: 'Your presence, and how badly they want it over.', goes: [
            { when: 'corner:yes', does: [(q) => { q.x.offer = priceOf(100); (q as Play).end('both'); }] },
            { odds: (q) => Math.max(0.1, Math.min(0.85, by('presence', -0.1)(q) + (hall(q) - 60) * 0.008)), does: [(q) => { q.x.offer = priceOf(100); (q as Play).end('both'); }] },
            { does: [new Moves('hall', -8), new Moves('street', -3), night], ends: `{mayor.last} folds the paper up, in half, and in half again. "I came up here for one of you," {mayor.he} says. {mayor.He} goes down without {mayor.his} peg.` },
          ] } } : {}),
          ...(calm && s.has('slip') ? { slip: { say: `Put the baker's slip in front of {mayor.him}.`, hint: `Six hundred rolls. {mayor.He} says that there's no hurry.`, noise: 'slam', does: caught, ends: `{mayor.He} reads it. It's only four lines. You watch {mayor.him} get to the day, and then the hour, and then how many. {mayor.He} uncrosses {mayor.his} legs.` } } : {}),
          ...(calm && s.x.saw === 'yes' && !s.has('slip') ? { paint: { say: `Show {mayor.him} your hand. It's still green.`, hint: `{mayor.He} hasn't asked you where you got it.`, noise: 'slam', does: caught, ends: `"It doesn't come off," you say. "I expect it does if you leave it until {ninebreak}." {mayor.He} looks at your hand, and then, for some reason, at {mayor.his} own.` } } : {}),
          ...(s.has('cloth') && !corner ? { cloth: { say: `Put {mayor.his} handkerchief on the table.`, hint: `{mayor.He} left it here on the second day. {mayor.He}'d want it back.`, noise: 'gasp', does: [new Uses('cloth'), new Moves('hall', calm ? 0 : 18), new Dread('mayor', 'v2_nine_cloth', 12), (q) => { if (calm) { q.x.corner = 'yes'; (q as Play).add('hall', 100); } }, new To('table')], ends: `It's been washed, and ironed. {mayor.He} looks at the corner of it for a while, as if the letters might have turned into somebody else's. Then {mayor.he} puts it away in an inside pocket, and does up the button.` } } : {}),
          ...(calm ? { less: { say: `"Do it now. What would you give me tonight?"`, hint: `{mayor.He}'d only be being polite. It'd be something, though, and they'd be back at work.`, does: [(q) => { (q as Play).v.g.hall = Math.max(20, Math.round(hall(q) / 2)); }, settle('cents')] } } : {}),
          no: { say: calm ? `"{nineafter}, then."` : `"Not tonight."`, hint: calm ? `It isn't long. There'd be a photographer.` : `It'd be more tomorrow.`, does: [new Moves('street', -2), night], ends: calm ? `{mayor.He} shakes your hand. {mayor.He} says that it has been a pleasure, and that {mayor.he} had always heard that you were difficult. On the way down {mayor.he}'s humming.` : `{mayor.He} puts the top back on the pen. "What is it that you're waiting for?" {mayor.he} says. {mayor.He} isn't being clever. {mayor.He}'d really like to know.` },
        };
      },
    },
    veal: {
      title: 'The same table',
      words: `{boss.name} is at the same table, with the same veal. {boss.He} doesn't look surprised, and {boss.he} doesn't ask you to sit. "It was a good job," {boss.he} says. "You held it until it was worth something. Somebody had to sell it." {boss.He} goes on cutting. It's been arranged for {ninebreak}. The contract's to be in {boss.his} name, and {rival.last}'s for the trucks. {boss.He}'d meant for you to be at the shore.`,
      says: { who: 'boss', t: `Who told you? I'd like to know who to send the ham to.` }, who: 'boss', mood: 'calm',
      answers: {
        half: { say: `"I want the yard to run. And they get seventy cents, and their boots."`, hint: `{boss.He}'d be getting it done with nobody hurt. {boss.He} likes that, if it isn't dear.`, does: [(q) => { (q as Play).v.g.hall = 76; q.x.offer = 'seventy cents'; q.x.shod = 'yes'; }, new Standing(5), yes('split'), new Ends('contract')] },
        call: { say: `"Call it off. I gave them my word."`, hint: `Nobody says that to {boss.him}. That's why {boss.he} might listen to it.`, why: 'Your presence, and your name at that table.', goes: [
          { odds: (q) => Math.max(0.1, Math.min(0.85, by('presence', 0.05)(q) + q.you.standing * 0.004)), does: [(q) => { q.x.d = 9; q.x.truth = 'hall'; }, new Standing(-4), new Moves('hall', 10), new Dread('boss', 'v2_nine_word', 6), night], ends: `{boss.first} chews for a while. "Until Wednesday," {boss.he} says. "I'll tell them that somebody's got a cold." When you've got as far as the door {boss.he} says, "You gave them what?"` },
          { does: [new Standing(-7), new Slight('boss', 'v2_nine_word', 10), night], ends: `"Your word," says {boss.first}. {boss.He} asks the waiter to bring you a chair, and some bread, and sees that you eat it. When you get up to go it's midnight, and there's a man at the door who's been told to walk you home, by the long way.` },
        ] },
        eat: { say: `"It was a baker."`, hint: `You'd have said nothing, and {boss.he}'d know that you hadn't.`, does: [new Learns('you', 'cunning', 0.6), new Esteem('boss', 'v2_nine_baker', 6), yes('knows'), night], ends: `{boss.He} puts the knife down. It's the first time that you've ever seen {boss.him} laugh with {boss.his} mouth full. "A baker," {boss.he} says. {boss.He} has a roll in {boss.his} other hand, and {boss.he} looks at it.` },
      },
    },
  },
  ends: {
    dollar: {
      word: 'BOOTS', good: true, home: 'Shut the door on them', words: [
        ['stood:yes', `It stops. There's about a foot in it. You can feel how hot it is. Somebody comes down off a stoop and stands next to you, and it's the woman from the cellar, in her slippers. Then there's {child}. Then you can't see to the corner for people. By noon {mayor.name} has rung four times, and at the fifth you let {mayor.him} say it: a dollar, and boots.`],
        ['!stood:yes', `{mayor.last} signs it on the pillowcase, because there's nowhere else to lean. A dollar an hour, and two pairs a year. {steward} reads it out at the gate from the roof of a truck, and has to read the last part again, because nobody believes the boots. You throw the keys down to them out of the window, a handful at a time. It takes an hour, and the table comes up level.`],
      ],
      does: [new Bond('steward', 'v2_nine_dollar', 30), new Name('honour', 8), new Talk(8, 8), (s) => ripples(s as Play, 'dollar')],
    },
    cents: {
      word: 'FAIR ENOUGH', home: 'Go to bed', words: [
        ['shod:yes', `{offer} an hour, and boots. It's what they'd have settled for on the first day, and nobody but you and {steward} will ever know it. He comes up for the keys himself. He's going to tell them that he shouted at you. "They'll want it to have been hard," he says.`],
        ['!shod:yes', `{offer} an hour. It isn't a dollar, and nobody said boots. {steward} comes up for the keys himself. He signs for them, and you hadn't asked him to. In the morning the first one goes past at five, and somebody on the back of it looks up at your window, and goes on looking until it's round the corner. He doesn't wave, and he doesn't do anything else.`],
      ],
      does: [new Esteem('steward', 'v2_nine_cents', 8), (s) => ripples(s as Play, 'cents')],
    },
    contract: {
      word: 'TEN YEARS', home: 'Sleep on it', words: [
        ['split:yes', `It's {boss.first}'s name on the paper, and it's you who'll have the yard. The men get seventy cents and their boots, and they think that you got it for them. {rival.last}'s trucks go back to the river. {boss.first} has the baker's rolls sent round to the gate, since they're paid for, and {steward} stands there with ham on his chin, and says that you can always tell who your friends are.`],
        ['!split:yes', `You sign it in two places. It says that the city of New Harrow will pay you by the ton, for ten years, and it doesn't mention a boot. {steward} comes for the keys. He's heard; it's in the way that he wipes his feet. "What do I tell them we got?" he says. You tell him. He picks up the pillowcase, and he has to stop on every landing. After he's gone the boot's still on the table.`],
      ],
      does: [new Standing(5), new Talk(6, -4), (s) => { if (s.x.split !== 'yes') s.x.offer = 'ten cents'; ripples(s as Play, 'contract'); }],
    },
    both: {
      word: 'BOTH', good: true, home: 'Do the arithmetic', words: `They get their dollar, with the boots to follow, and you get the ten years. {mayor.last} signs so hard that it's on the table underneath. Down at the gate they carry {steward} round on their shoulders, and he shouts your name, and they all shout it. It's about four in the morning when you find a pencil. The city pays you by the ton. You pay them by the hour. You do it twice, and it comes out the same.`,
      does: [new Bond('steward', 'v2_nine_dollar', 26), new Standing(6), new Name('cunning', 5), new Talk(9, 4), (s) => ripples(s as Play, 'both')],
    },
    late: {
      word: 'ONE DAY', good: false, home: 'Take the tape down', words: [
        ['hurt:yes', `It doesn't stop. It's going at about four miles an hour, and you've a cracked hip, and somebody's hat. From where you're lying you can see right along the kerb. It's a very clean kerb. On {ninelast} it'd have been {offer}. By six they've done the street, and by nine the others are going in at the gate one at a time, with their caps down, so as not to be seen by each other.`],
        ['kept:yes', `They go in with their caps down, and nobody takes a name. They've been out since a Monday, and they've got what they had. On {ninelast} it'd have been {offer}. {steward} brings you up the pillowcase. It's empty, and it's got a hole in it. By noon you can hear them going past, and you find that you're listening for how many.`],
        ['!hurt:yes,kept:yes', `There's a list by noon. There are forty names on it, in alphabetical order, apart from {steward.last}, who's at the top. The rest go in. On {ninelast} it'd have been {offer}. Your street's done by six, and hosed, and you can see where the sofa was. {child} is sitting on the kerb with an empty box, and {child.his} hands in {child.his} pockets. {child.He} got out yesterday.`],
      ],
      does: [new Standing(-6), new Talk(4, -8), (s) => ripples(s as Play, 'late')],
    },
    clean: {
      word: 'SWEPT', good: true, home: 'Go down and look at it', words: `They do it in the dark, with their hands and their shovels, all four thousand, and their wives. At five in the morning forty trucks with no names on come round by the hydrant, with a policeman to every one. There's nothing there. There's a wet road, and a cat. They drive about until eight, looking for some, with a film camera going along behind. In the whole of New Harrow there's one street that hasn't been touched. It's {mayor.last}'s. By noon they've got their dollar.`,
      does: [new Bond('steward', 'v2_nine_swept', 34), new Shame('mayor', 'v2_nine_swept', 16), new Slight('rival', 'v2_nine_swept', 10), new Name('cunning', 8), new Name('honour', 6), new Talk(12, 8), (s) => ripples(s as Play, 'clean')],
    },
    fell: {
      word: 'INITIALS', good: true, home: 'Turn the page', words: `It's on the front page in the morning, life size. They've ironed it. {reporter.first} has put in the day, and which stairs, and what it was that {mayor.last} had asked you to do until Friday. [asked:yes? {reporter.He} has put in the seventy cents. |]By four {mayor.he} has resigned, because of {mayor.his} health. Whoever has {mayor.his} chair by five signs the first thing that they're given, and it's a dollar, and boots. Nobody at City Hall will ever sit down in your kitchen again.`,
      does: [new Bond('steward', 'v2_nine_dollar', 24), new Wound('mayor', 'v2_nine_fell', 18), new Esteem('reporter', 'v2_nine_story', 12), new Name('menace', 5), new Talk(12, -6), (s) => { const q = seatOf(s.w, 'mayor'), p = s.p('mayor'); if (q && p && q.holder === p.id) { vacate(s.c, q, 'resigned'); fillSeat(s.c, q, 'appointed'); } ripples(s as Play, 'fell'); }],
    },
    hospital: {
      word: 'THE DOCTOR', good: true, home: 'Listen to it go', words: `She doesn't say thank you. She gets it up on her shoulder, the way that you'd carry a child, and you can hear eleven hundred keys going down three flights of stairs, and stopping, and going on. By six there's a truck at the hospital, and by midnight they've been all over the city. {steward} finds out from the noise. The men get {offer}, because it's what was on the table when the table was empty. Nobody ever finds out what you got for it, which was nothing.`,
      does: [new Bond('doctor', 'v2_nine_keys', 34), new Slight('steward', 'v2_nine_gave', 12), new Name('honour', 10), new Standing(-3), (s) => { s.x.through = 'yes'; ripples(s as Play, 'hospital'); }],
    },
    back: {
      word: 'THEY WENT BACK', good: false, home: 'Give him the keys', words: `Nobody tells you. You hear it, at five in the morning: the first one goes past with its lights on, and then there's another. {steward} comes up at seven for the keys. He started his with a screwdriver. [kid? {kid} fainted in the line for bread, he says, on the Thursday, and he hadn't liked to mention it.|There was nothing left in the tin, he says, but the raffle ticket, and he hadn't liked to mention it.] He says that he hopes you don't mind. On the table that night it'd have been {offer}.`,
      does: [new Slight('steward', 'v2_nine_hungry', 14), new Standing(-4), new Talk(2, -4), (s) => ripples(s as Play, 'back')],
    },
    own: {
      word: 'YOUR OWN', home: 'Wash your hands', words: `Nobody has one. Then somebody has. You start at your own door, and you've done about a yard when a woman comes down with a dustpan. By noon it's both sides of the street, and by dark there's nobody in it who hasn't got a blister. You carry it to the river yourselves, in prams. You can't have a strike with a street that does that, and it's in the paper, and there's another by the morning. The men go back for {offer}. {steward} says that he'd have lent you his shovel.`,
      does: [new Name('honour', 6), new Health('you', -4), new Moves('street', 60), (s) => ripples(s as Play, 'own')],
    },
  },
  seats: () => [],
  drawn: (s) => {
    const n = s.at, dusk = s.v.beat === 'dusk' || s.v.beat === 'trucks' || s.v.beat === 'table' || s.v.beat === 'gate' || s.v.beat === 'veal', { end } = s.v;
    return {
      day: n, dusk: dusk && !end, end: end ?? '', window: n < 3 ? 'open' : n < 5 ? 'shut' : 'taped', rain: n === 6 && !dusk && !end, sofa: n >= 1, rats: n >= 4, gulls: n >= 3, suit: n === 4 && dusk, bride: n === 5 && dusk, fire: s.x.fire === 'yes' && dusk && n < 8 && s.v.seen.filter((k) => k === 'dusk').length > 0,
      swept: s.x.extra === 'new', heap: s.x.extra === 'old', blind: s.x.blind === 'gone' ? 'gone' : s.x.blind === 'seen' || s.x.blind === 'safe' ? 'away' : s.x.blind === 'down' ? 'down' : 'up', old: s.p('old') ? { id: s.n('old') } : 0, child: s.p('child') ? { id: s.n('child') } : 0,
      // she has done the sum that he hasn't, and it's there for anybody to read
      sign: n < 2 ? '' : eve(s) && !end ? 'LAST DAY' : ['5c', '10c', '25c', '50c', '$1', '$1', '$2'][Math.min(6, n - 2)], cheap: eve(s) && !end, door: end === 'contract' || end === 'both' ? s.you.last.toUpperCase() : '', name: s.x.fame === 'you' || n >= 3 ? s.you.last : '', blocked: s.seen('door') && !end,
      ambulance: s.v.beat === 'rain' && s.x.blind === 'down',
    };
  },
  leave: 'Let somebody sensible sit by the window.', tune: 'heat',
  gives: ['mayor', 'steward', 'rival', 'boss', 'baker', 'doctor', 'child', 'old', 'man', 'wife', 'kid', 'stwife', 'reporter', 'president', 'elder', 'ours', 'kinof', 'truth', 'offer', 'through', 'blind', 'his', 'worn', 'split', 'shod', 'vow', 'asked', 'inside', 'told', 'kept', 'stood', 'tails', 'sent', 'fame'],
  memories: {
    v2_nine_lawn: '{who} told the reporters in {yr} that {you} had the keys. They stayed on the lawn for a week.',
    v2_nine_bread: '{who} bought bread for four thousand in {yr}, when {you} and the others were out.',
    v2_nine_gate: '{who} stood at the gate with {you} in {yr}, by a fire in an oil drum, in July.',
    v2_nine_across: '{who} came across the street in {yr} to see why {your} blind was down.',
    v2_nine_dark: '{who} sent two trucks to the back of {your} hospital in {yr}, at night, and nobody put a light on.',
    v2_nine_boot: '{who} put a boot on the table in front of {you} in {yr}, and let {you} look through it.',
    v2_nine_nothing: '{you} asked {who} in {yr} to do nothing until Friday, and {who} was very good at it.',
    v2_nine_yours: '{who} said to {you} in {yr}: if I can get it, it\'s yours.',
    v2_nine_rent: '{who} paid {you} in {yr} for forty trucks to stand still.',
    v2_nine_scabs: '{who} let somebody else\'s trucks do the hospitals in {yr}, and {you} had to ring up to find out whose.',
    v2_nine_sick: '{who} gave {you} the hospitals in {yr}, and it was in the paper.',
    v2_nine_past: '{who} told {you} in {yr} to go on, then, and drive one past the door.',
    v2_nine_tyres: '{who} came to look at {your} forty trucks in {yr}, and counted the dogs.',
    v2_nine_tails: '{who} bought two hundred and twelve rats\' tails from {you} in {yr}, and didn\'t ask where they\'d come from.',
    v2_nine_story: '{who} gave {you} the best thing that {you} had all year, in {yr}.',
    v2_nine_iron: '{who} bought back the iron in {yr}.',
    v2_nine_scab: '{who} asked {you} to drive for the other side in {yr}, and {you} couldn\'t say why to anybody.',
    v2_nine_no: '{who} sent {your} husband home with a no in {yr}, and the iron had been sold.',
    v2_nine_monday: '{who} told {you} in {yr} what day it\'d be over, and {you} wrote it on the back of {your} hand.',
    v2_nine_twenty: '{who} told {you} in {yr} to go on the radio about the hospital. It was worth twenty cents.',
    v2_nine_carried: '{who} carried {you} over the top of it to an ambulance in {yr}, and said that they\'d come for the bag.',
    v2_nine_chain: '{who} had a way cleared for an ambulance in {yr}, by hand, in the rain.',
    v2_nine_drain: '{who} pulled a wedding dress out of a drain in {yr}, with {you} watching.',
    v2_nine_sunday: '{who} came to dinner at {your} table in {yr}, with the window taped up.',
    v2_nine_worn: '{who} put on the boots in {yr}, and walked up and down in them so that {you} could hear.',
    v2_nine_back: '{who} told {you} in {yr} to take the boots back and buy bread.',
    v2_nine_door: '{who} sat {you} down at a kitchen table in {yr} with somebody who had come up by the other stairs.',
    v2_nine_pen: '{you} brought {who} a pair of boots in {yr}, and there was a pen on the table.',
    v2_nine_goin: '{who} had {you} all go in, in {yr}, before there was a list.',
    v2_nine_step: '{who} knew who had been down {your} street with four trucks in {yr}, and which way up.',
    v2_nine_gate2: '{who} had it piled to the top of {your} fence in {yr}.',
    v2_nine_shore: '{you} lent {who} the house at the shore in {yr}. It wasn\'t used.',
    v2_nine_home: '{who} told {you} in {yr} that {you} didn\'t have to drive it.',
    v2_nine_stall: '{you} stalled a truck on a corner for {who} in {yr}, and dropped the key down the drain.',
    v2_nine_rolls: '{who} put a baker\'s slip in front of {you} in {yr}. It was for six hundred rolls.',
    v2_nine_cloth: '{who} gave {you} back a handkerchief in {yr}. It had been ironed.',
    v2_nine_word: '{who} came to {your} table in {yr} to say: I gave them my word.',
    v2_nine_baker: '{who} worked it out in {yr} from a baker, and only said so when {you} asked.',
    v2_nine_dollar: '{who} got them the dollar in {yr}, and the boots.',
    v2_nine_cents: '{who} got them some of it in {yr}, and gave {you} back the keys.',
    v2_nine_swept: '{who} had the whole of New Harrow swept in one night in {yr}, apart from one street.',
    v2_nine_fell: '{who} gave {your} handkerchief to the papers in {yr}, and they printed it life size.',
    v2_nine_keys: '{who} gave {you} the keys of every truck in the city in {yr}, in a pillowcase.',
    v2_nine_gave: '{who} gave {your} keys away in {yr}, to a doctor, and {you} heard it from the noise.',
    v2_nine_hungry: '{you} went back in {yr} with nothing, because there was nothing in the house. {who} hadn\'t noticed.',
  },
  // by what a careful person could see: it's fed when it's hungry, it ends when it's worth ending, and nobody waits for the last cent
  sense: (s, open) => {
    const first = (...ks: (string | false)[]) => ks.find((k): k is string => !!k && open.includes(k)) ?? open[open.length - 1], hungry = s.g('kitchens') < 36, b = s.v.beat;
    if (b === 'dusk') return first(s.x.bent === 'sweep' && s.x.half !== 'yes' && 'gate', near(s) && (s.has('slip') || s.x.saw === 'yes') && 'table', s.x.knows === 'yes' && s.x.half !== 'yes' && 'gate', eve(s) && 'peg', s.x.truth === 'boss' && s.x.saw === 'yes' && 'veal', hungry && 'feed', hungry && 'round', (s.g('hall') > 77 || (s.x.bent === 'settle' && s.g('hall') > 62)) && 'table', s.at >= 7 && 'table', s.at >= 5 && 'dark', s.at >= 4 && 'across', s.at >= 5 && 'feed', s.at === 4 && 'yard', s.at === 3 && s.x.bent !== 'settle' && 'send', s.g('street') < 40 && 'shovel', s.at === 0 && 'round', 'hold');
    if (b === 'table') return first(s.x.corner === 'yes' && (s.x.bent === 'settle' ? 'both' : 'take'), 'slip', 'paint', 'cloth', s.g('hall') > 60 && 'floor', (s.g('hall') > 62 || s.at >= 7) && 'take', 'less', 'no');
    return first(({ keys: 'me', stairs: s.x.floor === 'yes' ? 'floor' : 'boot', car: 'men', alone: 'what', forty: s.x.bent === 'settle' ? 'go' : 'sick', rats: s.x.bent === 'slip' ? 'pen' : 'tails', crack: 'iron', doctor: s.x.through === 'yes' ? 'soon' : 'dark', rain: s.x.blind === 'down' ? 'carry' : 'drain', elder: 'eat', boots: 'wear', door: 'shovel', late: 'back', trucks: s.x.bent === 'slip' ? 'mayor' : 'rival', kind: 'why', rings: 'no', gate: s.g('kitchens') > 30 && s.x.half !== 'yes' ? 'clean' : 'now', veal: 'half' } as Record<string, string>)[b] ?? '');
  },
});

/** What it comes to, for everybody who had to live in it: the last page says it, and the city keeps it. */
function ripples(s: Play, end: string) {
  // the chapters afterwards name the sum too
  s.x.offer ??= priceOf(s.g('hall'));
  const { w } = s, o = s.you.outfitId;
  const kind = ['dollar', 'both', 'clean', 'fell'].includes(end) ? 'dollar' : end === 'contract' ? 'door' : 'bag';
  s.x.meant = kind;
  if (kind === 'dollar') s.mark(`On Fridays there's a dollar more on the slip for every hour, and at the gate they call that the {you.last}.`);
  else if (kind === 'door') s.mark(s.x.split === 'yes' ? `They're painting the trucks. It's to be {boss.last} on the doors, and your number underneath.` : `They're painting the trucks. It's to be {you.last} on every door, in gold.`);
  else s.mark(`In {you.hood} a bag with a split in it is called {heap}. They don't mean anything by it now.`);
  if (s.x.blind === 'gone') s.mark(`{old.name} was {old.age}. Somebody has taken the bow off the bag, and tied it to the railing.`);
  else if (s.x.blind === 'safe' || s.x.blind === 'seen') s.mark(`{old.name} came home in a cab.`);
  else if (s.x.blind === 'down') s.mark(`{old.name} hasn't had the blind up. {old.He} has had the doctor twice.`);
  if (s.p('stwife') && isAlive(s.p('stwife')) && s.rng.chance(0.4)) s.mark(`The pillowcase went back to {stwife}, washed. She says that it isn't the same.`);
  if (s.x.inside === 'yes' && isAlive(s.p('man'))) s.mark(`Nobody at the gate will stand next to {man.name}. You could tell them why.`);
  if (s.x.vow === 'yes') { const kept = s.at <= 7 && end !== 'late'; s.mark(kept ? `The doctor had written MONDAY on the back of her hand, and it was.` : `The doctor had written MONDAY on the back of her hand. She's washed it since.`); }
  if (s.x.worn === 'yes' && end === 'contract' && s.x.split !== 'yes') s.mark(`You were wearing their boots.`);
  // every neighbourhood lived in it for as long as he did
  if (o !== null) for (const h of w.hoods) { const st = w.hoodState?.[h.id]?.sent; if (!st) continue; const v = (st[o] ??= { respect: 0, fear: 0 }), by = end === 'clean' ? 6 : kind === 'dollar' ? 2 - s.at * 0.5 : -1 - s.at * 0.5; v.respect = Math.max(-100, Math.min(100, v.respect + by)); v.fear = Math.min(100, v.fear + 2); }
}
