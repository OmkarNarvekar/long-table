// The man in the good suit. The boss loves photographers, and the street loves him, and everybody around him is going to prison because of
// it. Four people come to see the player in one week, and each of them talks about the weather. One of them has been sent. It can be worked
// out: the card in the drawer and the label on the jar were written by the same hand, with the S the wrong way round.
// If the player is the boss himself he sees it from the other side: it has got very quiet on Sundays.
import { Bond, both, Dread, Esteem, Heat, Health, Learns, Name, OutfitHeat, Owes, Result, Slight, Written, type Does } from '../../../cards/results';
import { addWords } from '../../../cards/say';
import type { Stage, When } from '../../../cards/stage';
// the family's cards say what 'an outfit' and the rest of the facts mean
import '../../../cards/family/card';
import { dateOf, yearOf } from '../../../calendar';
import type { Cast } from '../../../director';
import { Close, RING } from '../../../directors/close';
import { Later, NotePart, PersonPart } from '../../../directors/parts';
import { stepAside } from '../../../family';
import { die } from '../../../life';
import { members } from '../../../outfits';
import { rankName } from '../../../text';
import { makeThing } from '../../../things';
import type { Person } from '../../../types';
import { closeKin, has, loyalty } from '../../../world';
import { free, isAlive, isInside, me, mine, P, type Ctx, type World } from '../../kit';
import { arrival, by, kinFeel, notIn, Only, sum } from '../cast';
import { Deed, Marks, runOf, Story, Then } from '../kit';
import { Forgotten, Jailed, Noise, Talk } from '../results';

// ---------------------------------------------------------------- who they are

const TOP = ['underboss', 'consigliere', 'capo'];
const over = (w: World) => { const o = mine(w), b = o && P(w, o.boss); return isAlive(b) ? b : undefined; };
const matters = (w: World, p: Person) => p.outfitId === me(w).outfitId && p.outfitId !== null && p.id !== over(w)?.id && (TOP.includes(p.rank) || (p.rank === 'soldier' && p.standing >= 22));
const of = (p: Person, ...traits: string[]) => traits.filter((t) => has(p, t)).length;
/** One of the four people who matter most, by what he'd come for. The one whom it suits best has it, and never the boss's own blood. */
class Caller extends PersonPart {
  constructor(private readonly suits_: (p: Person, w: World) => number) { super({ age: [26, 88], also: (p, { w }) => matters(w, p) && !closeKin(w, me(w)).includes(p) && !(over(w) && closeKin(w, over(w)!).includes(p)) }); }
  protected weigh({ w }: Ctx, p: Person) { return Math.pow(3, (TOP.includes(p.rank) ? 2.5 : 0) + p.standing / 40 + this.suits_(p, w)); }
}
/** He may be the boss, or he may have one, but he has to be somebody whom four people would come to see. */
const able = new Only(({ w }) => { const p = me(w); return !!mine(w) && (p.rank === 'boss' || (!!over(w) && (TOP.includes(p.rank) || (p.rank === 'soldier' && p.standing >= 40)))); });
/** "the underboss", "a capo", in the outfit's own words. */
addWords({ suitpost: (s, form) => { const p = s.p(form)!, name = rankName(s.w, p); return p.rank === 'underboss' || p.rank === 'consigliere' || p.rank === 'boss' ? `the ${name}` : `${/^[aeiou]/i.test(name) ? 'an' : 'a'} ${name}`; } });

/** The head of a chapter that comes years later: how long it has been, and who has the chair. */
addWords({ suithead: (s) => {
  const o = mine(s.w), b = o && P(s.w, o.boss), n = Math.max(2, Math.round((s.w.day - s.n('since')) / 365.25));
  const on = `${['Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight'][Math.min(n, 8) - 2]} years on.`;
  return !isAlive(b) ? on : b.id === s.you.id ? `${on} You have the chair.` : `${on} ${b.first} ${b.last} has the chair.`;
} });

// ---------------------------------------------------------------- what can be done

/** The next chapter, on that day of the week (0 is Sunday), so many days from now at the soonest. */
class Next extends Result {
  constructor(readonly chapter: string, readonly wd: number, readonly from = 1) { super(); }
  run(s: Stage) { const r = runOf(s.w, s.x.run); if (!r) return; r.next = this.chapter; r.day = s.w.day + this.from; while (dateOf(r.day).wd !== this.wd) r.day++; }
}
/** One more photograph. How close to him the player stands is what the government counts, and what he counts too. */
const KEEN = new Marks('keen', (s) => s.n('keen') + 1);
const nearer = new Marks('near', (s) => s.n('near') + 1);
const close = (k: 'presence' | 'cunning' | 'acumen', base: number) => (s: Stage) => Math.min(0.85, by(k, base)(s) + 0.08 * s.n('near') + (s.x.spoke ? 0.1 : 0));
/** He has named the wrong one, and {four} was rung with the others. */
const WRONG: Does[] = [new Marks('said', 'yes'), new Marks('how', 'caught'), new Then('car')];
/** They gave him a month, and it didn't work. */
const LATE: Does[] = [new Marks('said', 'late'), new Marks('how', 'late'), new Next('sunday', 0, 14)];
const saved = (way: string): Does[] => [new Marks('said', 'retired'), new Marks('fate', 'retired'), new Marks('way', way), new Bond(both('one', 'three'), 'v2_suit_month', 10), new Name('honour', 6), new Name('cunning', 4), new Then('retired', [50, 90])];
const shot = (s: Stage) => { const b = s.p('boss'), t = s.p('two'); if (!isAlive(b)) return; if (s.x.said !== 'late') kinFeel(s.w, b, s.you, 'slight', 'v2_suit_knew', 14); die(s.c, b, 'murder', isAlive(t) ? t.id : undefined, { place: 'outside a paper shop' }); };
/** He has it done, if he's still in a position to. */
const gone = (...keys: string[]) => (s: Stage) => { const b = s.p('boss'); if (!isAlive(b)) return; for (const k of keys) { const p = s.p(k); if (isAlive(p)) { kinFeel(s.w, p, s.you, 'slight', 'v2_suit_named', 12); die(s.c, p, 'murder', b.id, { place: k === 'two' ? 'outside a restaurant' : k === 'three' ? 'in a parked car' : 'outside a bakery' }); } } };
/** Whoever is in the chair gets up, and somebody else sits down. */
const seats = (who: string) => (s: Stage) => { const o = mine(s.w), b = o && P(s.w, o.boss), p = s.p(who); if (o && b && isAlive(p) && p.outfitId === o.id && b.id !== p.id) { stepAside(s.c, o, b, p); p.capo = undefined; } };
const sitting = (s: Stage) => s.n('now') === s.you.id;
const here = (k: string): When => (s) => { const p = s.p(k); return !!p && free(s.w, p) && p.outfitId === s.you.outfitId && p.id !== s.n('now'); };
const inChair = (c: Ctx): Cast => { const b = over(c.w); return b ? { now: b.id } : {}; };
/** The same, and the day is kept, so that the chapter can say how long it has been. */
class Long extends Then {
  run(s: Stage) { new Marks('since', (q) => q.w.day).run(s); super.run(s); }
}
const years: Does = new Long('card', [1500, 2300]);
const print: Does = new Long('print', [1300, 2000]);

const cast = {
  able,
  boss: new PersonPart({ optional: true, also: (p, { w }) => over(w)?.id === p.id }),
  tail: new Close([RING.men, RING.friends, RING.mates], { age: [18, 60], never: [], also: (p, { w }) => p.outfitId === me(w).outfitId && p.id !== over(w)?.id && !TOP.includes(p.rank) && p.standing < 40 }),
  /** He'd be good at it, and he thinks that you would. */
  one: new Caller((p, w) => loyalty(w, p.id, me(w).id) / 20 + of(p, 'just', 'standup', 'honest', 'oldschool', 'merciful')),
  /** He wants somebody whom he can walk about. */
  two: new Caller((p) => 1.5 * of(p, 'ambitious', 'greedy', 'twofaced', 'smooth', 'proud', 'sharp') - of(p, 'humble', 'slow', 'content')),
  /** He's frightened. */
  three: new Caller((p) => 1.5 * of(p, 'coward', 'paranoid', 'shy', 'familyman', 'didtime') - 2 * of(p, 'fearless')),
  /** He's fond of the boss, and has been sent. */
  four: new Caller((p, w) => (over(w) ? loyalty(w, p.id, over(w)!.id) / 12 : 0) + of(p, 'content', 'smooth', 'trusting', 'generous', 'patient')),
  ill: new Close([RING.mate, RING.parents, RING.siblings, RING.children], { age: [18, 95], optional: true, never: [], also: (p, c, so) => p.outfitId === null && notIn('boss')(p, c, so) }),
};

export const GOODSUIT = new Story('v2_goodsuit', {
  name: 'The man in the good suit', about: 'The boss loves photographers, and everybody around him is going to prison because of it. If you\'re the boss, it\'s you.',
  years: [1985, 1993], rests: 60, first: 'start', needs: ['an outfit', 'over twenty-five'], cast,
  later: {
    fam: new Close([RING.mate, RING.parents, RING.children, RING.siblings], { to: 'boss', age: [18, 105], optional: true, never: [], also: notIn('one', 'two', 'three', 'four', 'ill', 'tail') }),
    judge: new PersonPart({ roles: ['judge'], life: false, optional: true, age: [30, 95] }), snap: new PersonPart({ roles: ['reporter'], life: false, optional: true, age: [21, 60] }),
    now: new Later(), price: sum(600),
    far: new NotePart(({ w }) => Math.max(yearOf(w.day) + 16, yearOf(me(w).born) + 88)), less: new NotePart(({ w }) => Math.max(yearOf(w.day) + 7, yearOf(me(w).born) + 78)),
  },
  // somebody who isn't anybody yet is made one of the two whom it could happen to. Whoever is somebody already stays what he is
  arranges: (c) => {
    const { w } = c, p = me(w), o = mine(w), b = over(w); if (!o || !b) return;
    for (const q of members(w, o).sort((x, y) => y.standing - x.standing).slice(0, 14)) if (q.id !== p.id) { q.inside = undefined; q.prisonUntil = undefined; }
    if (p.born > w.day - 27 * 365.25) p.born = w.day - Math.round(31 * 365.25);
    if (p.id === b.id || TOP.includes(p.rank)) return;
    if (c.rng.chance(0.6)) { p.rank = 'capo'; p.standing = Math.max(p.standing, 55); p.capo = undefined; } else stepAside(c, o, b, p);
  },
  doors: {
    start: (s) => (s.you.rank === 'boss' ? 'wave' : s.there('boss') ? 'dinner' : ''),
    // whatever {four} is told goes straight back
    saturday: (s) => (!s.there('boss') ? '' : s.x.w4 === 'warm' ? 'car' : 'asked'),
    // nobody to bring the plums: it goes straight to the answer
    plums: (s) => (s.there('four') && s.there('boss') ? 'plums' : !s.there('boss') ? '' : 'asked'),
    // he has to be there to be shot: he might have been arrested on the Friday, for something else
    sunday: (s) => (free(s.w, s.p('boss')) ? 'day' : isAlive(s.p('boss')) ? '' : 'chair'),
    after: (s) => { const o = mine(s.w); return o && s.p('boss')?.outfitId === o.id ? 'chair' : ''; },
  },
  deeds: { all: gone('one', 'two', 'three'), two: gone('two') },
  fades: 'Nobody has mentioned the weather for some time.',
  chapters: {
    dinner: {
      stamp: 'THIRTY TABLES', art: 'table', mood: 'warm', size: 0.5, with: ['boss', 'tail'], title: '[ill? {boss.He} asks about the stairs|{boss.He} asks about your back]',
      words: [
        ['ill', `There are thirty tables, and {boss.name} goes round all of them. {boss.He} puts a hand on your shoulder and asks how your {ill.kin}, {ill}, is managing the stairs. When {ill.he} was in hospital {boss.he} sent yellow roses, and wrote the card {boss.self}. It's in a drawer at home. It says GET WELL SOON in capitals, like a child's, with the S facing the wrong way.\n\n{tail} drove {boss.him} here. {boss.He} waves to the cameras out of the back window, and on Thursday somebody with a notebook followed {tail} home. {boss} would like some air now. There are six photographers on the front step, and {boss.he} has one arm out for you.`],
        `There are thirty tables, and {boss.name} goes round all of them. {boss.He} puts a hand on your shoulder and asks about your back. When you were in hospital with it {boss.he} sent yellow roses, and wrote the card {boss.self}. It's in a drawer at home. It says GET WELL SOON in capitals, like a child's, with the S facing the wrong way.\n\n{tail} drove {boss.him} here. {boss.He} waves to the cameras out of the back window, and on Thursday somebody with a notebook followed {tail} home. {boss} would like some air now. There are six photographers on the front step, and {boss.he} has one arm out for you.`,
      ],
      answers: {
        under: { say: `Go out under {boss.his} arm.`, hint: `You'd be in the Clarion, and on a wall downtown. {boss} remembers who stands next to {boss.him}.`, does: [nearer, new Heat(6), new Bond('boss', 'v2_suit_arm', 8), new Next('roof', 1, 3)], ends: `It's on page three. {boss} looks like somebody who owns a theatre. You look like somebody who has been asked the way to it.` },
        behind: { say: `Go out behind {boss.him}, and hold the door.`, hint: `There'd be a good deal of door between you and the cameras.`, does: [new Heat(2), new Next('roof', 1, 3)], ends: `The Clarion has printed your ear. Somebody downtown has had it made larger.` },
        kitchen: { say: `Go home through the kitchen.`, hint: `{boss.He}'d look round for you. {boss.He} always does.`, does: [new Slight('boss', 'v2_suit_kitchen', 3), new Learns('you', 'discretion', 0.4), new Next('roof', 1, 3)], ends: `There's a photographer by the bins as well, eating veal. {boss} has had a plate sent out to every one of them. "I won't if you won't," says the photographer.` },
        front: { say: `"Does it have to be the front?"`, hint: `Other people have asked {boss.him} that. They've got worse tables now.`, does: [nearer, new Heat(4), new Next('roof', 1, 3)], ends: `"They've been out there since six," says {boss}. "One of them's got a cold." {boss.He} walks you out past all of them with a hand on your back, and stops to ask about the cold.` },
      },
    },

    // -------------------------------------------------------------- one week, and the weather
    roof: {
      stamp: 'MONDAY, EIGHT IN THE MORNING', art: 'door', mood: 'plain', size: 0.4, with: ['one'], broken: 'umbrella', title: 'A loaf, and your ceiling',
      words: `{one.name} is on your step with a loaf. {one.He}'s {suitpost.one}, and nobody has ever known {one.him} to buy bread. {one.He} stands in your kitchen and looks at the ceiling.\n\n"Dry," {one.he} says. "My father always said that you mend a roof in the dry." You say that there's nothing the matter with the roof. "It's a lovely roof," says {one}. "I was at the party when they put it on. I'm only thinking that there are a lot of people asleep under it." {one.He} looks at you. "They'd go up a ladder after somebody they trusted. I would, and I've got bad knees."`,
      answers: {
        warm: { say: `"I've got a ladder."`, hint: `{one} would know what you meant. So would anybody whom {one.he} told.`, does: [new Marks('w1', 'warm'), KEEN, new Bond('one', 'v2_suit_ladder', 10), new Next('umbrella', 2)], ends: `{one} cuts the loaf {one.self}, four slices, and butters yours. "There's no hurry," {one.he} says. "It isn't raining yet."` },
        dry: { say: `"Do you take sugar?"`, hint: `You'd have said nothing at all about the roof, and {one} would have noticed.`, does: [new Marks('w1', 'dry'), new Learns('you', 'discretion', 0.4), new Next('umbrella', 2)], ends: `{one.He} takes three. You talk about gutters for twenty minutes, and {one.he} goes away quite pleased.` },
        cool: { say: `"I was at that party as well."`, hint: `You'd be saying that you like the roof that you've got.`, does: [new Marks('w1', 'cool'), new Slight('one', 'v2_suit_party', 2), new Name('honour', 2), new Next('umbrella', 2)], ends: `"I know you were," says {one}. "You carried the beer." {one.He} stops at the door and looks up once more, and touches {one.his} hat to it.` },
      },
    },
    umbrella: {
      stamp: 'TUESDAY, LUNCH', art: 'table', mood: 'light', size: 0.4, with: ['two'], broken: 'ring', title: '{two.He} has ordered for you',
      words: `{two.name}, {suitpost.two}, is buying you lunch. {two.He} ordered before you came. It's sole, and they've taken the bones out of yours. "It's going to come down in buckets," {two.he} says. "Everybody says so. What I ask myself is, who's got an umbrella?"\n\n{two.He} fills your glass. "It needn't be anybody tall. That's where people go wrong. You want somebody with a nice steady hand, who'll hold it up, and look straight in front, and not worry about where we're all walking." {two.He} has always thought of you as very steady. Twice before the coffee {two.he} goes to use the telephone, and both times {two.he} comes back in a better mood.`,
      answers: {
        warm: { say: `"I've got a very steady hand."`, hint: `{two.He}'d think that you hadn't understood. That might be useful.`, does: [new Marks('w2', 'warm'), KEEN, new Esteem('two', 'v2_suit_steady', 6), new Learns('you', 'cunning', 0.4), new Next('ring', 3)], ends: `"That's what I told them," says {two}, and doesn't say whom. {two.He} leaves a tip as big as the bill. By some accident, you've paid the bill.` },
        wet: { say: `"And which of us gets wet?"`, hint: `{two.He}'d see that you can manage your own bones.`, does: [new Marks('w2', 'dry'), new Dread('two', 'v2_suit_bones', 7), new Name('cunning', 3), new Next('ring', 3)], ends: `{two} laughs, and stops, and looks at the sole. "Eat," {two.he} says. "It's getting cold." {two.He} doesn't fill your glass again.` },
        cool: { say: `"I don't mind the rain."`, hint: `It'd be a no, and {two} doesn't hear many.`, does: [new Marks('w2', 'cool'), new Slight('two', 'v2_suit_rain', 6), new Next('ring', 3)], ends: `"No," says {two}. "Well. Some people don't." {two.He} looks round the room for somebody else to have had lunch with. You finish the fish. It's very good fish.` },
      },
    },
    ring: {
      stamp: 'WEDNESDAY', art: 'street', mood: 'light', size: 0.5, with: ['boss'], broken: '', title: 'A ring for the boys\' club',
      opens: [new Jailed('tail', 3, 'lending money')],
      words: `They came for {tail} at six this morning. It's about some loans, and what they've got is a photograph: {tail}, the car, and {boss} waving. The lawyer says three years. {boss} was at the house by seven. {boss.He} sat with {tail}'s people and cried, and {boss.he}'s paying the lawyer {boss.self}.\n\nBy noon {boss.he}'s at the boys' club, where {boss.he} has bought them a boxing ring. There are forty boys, five photographers and the television. {boss} sees you by the door, and tells all of them. "That's who found me the ropes!" You've never found anybody any ropes. {boss.He} has an arm out.`,
      answers: {
        under: { say: `Get into the ring.`, hint: `It'd be on at six o'clock, and again at eleven, and it'd be on a wall for years.`, does: [nearer, new Heat(8), new Bond('boss', 'v2_suit_arm', 10), new Next('heat', 4)], ends: `{boss} holds your arm up, and a boy of nine counts you both out. It's on at six, and again at eleven. Downtown they've stopped the tape at your face.` },
        clap: { say: `Clap, from the door.`, hint: `Somebody clapping at a door could be anybody.`, does: [new Heat(2), new Next('heat', 4)], ends: `On the news you're eight seconds of somebody's hands. {boss} comes across afterwards with a towel round {boss.his} neck. {boss.He} hasn't boxed anybody.` },
        waved: { say: `"They took {tail} because you waved."`, hint: `Nobody tells {boss.him} that sort of thing. {boss.He} might even listen.`, does: [nearer, new Marks('spoke', 'yes'), new Name('honour', 4), new Next('heat', 4)], ends: `{boss.He} puts the arm down. "Then I'll walk," {boss.he} says. "Nobody can get followed home if I walk." And {boss.he} does. The next morning {boss.he} walks thirty blocks to the club, and five photographers walk backwards in front of {boss.him}.` },
      },
    },
    heat: {
      stamp: 'THURSDAY, ELEVEN AT NIGHT', art: 'car', mood: 'dark', size: 0.4, with: ['three'], broken: 'plums', title: 'With the windows up',
      words: `{three.name} wants you to sit in the car for a minute. {three.He}'s {suitpost.three}, and {three.his} collar is wet through. The heater's on. "It can't go on being this hot," {three.he} says. "Can it? I'm not built for it."\n\n{three.He} knows somebody who dusts the offices downtown. There's a wall there with photographs on it, and {three}'s in nineteen of them. In eighteen {three.he}'s behind {boss}, smiling, and in one {three.he}'s sneezing. "Speak up," says {three}, though you haven't spoken. "I've got a bad ear. All I want is somebody to turn it down. I don't mind who. You'd do."`,
      answers: {
        warm: { say: `"It'll break. Give it a few days."`, hint: `{three.He}'d sleep tonight. People say that {three.he} talks in {three.his} sleep.`, does: [new Marks('w3', 'warm'), KEEN, new Bond('three', 'v2_suit_break', 10), new Next('plums', 5)], ends: `{three} takes your hand and holds on to it with both of {three.his} own. {three.He} drives off with the indicator going, and it's still going at the corner, and at the corner after that.` },
        off: { say: `Turn the heater off.`, hint: `It'd be kind, and it wouldn't be an answer.`, does: [new Marks('w3', 'dry'), new Bond('three', 'v2_suit_heater', 5), new Next('plums', 5)], ends: `{three} looks at the switch. "How long has that been on?" {three.he} says.` },
        who: { say: `"Who else has said that it's hot?"`, hint: `{three.He}'s frightened enough to tell you, and to tell somebody else that you'd asked.`, does: [new Marks('w3', 'dry'), new Marks('counts', 'yes'), new Slight('two', 'v2_suit_counting', 4), new Next('plums', 5)], ends: `{three.He} counts on {three.his} fingers. [one? {one}, about a roof.|] [two? {two}, about umbrellas.|] "I said to {four} that it was close," {three.he} says, "and {four} said that {four.he} hadn't noticed." {three.He} wipes {three.his} neck. "Wouldn't you love to be like that?"` },
      },
    },
    plums: {
      stamp: 'FRIDAY EVENING', art: 'door', mood: 'warm', size: 0.4, with: ['four', 'boss'], broken: 'asked', title: 'Two hours, and a jar',
      words: `{four.name} only came to bring you these. It's a jar of plums in brandy, from a friend, and some child has done the label for it: PLUMS, in capitals, with the S back to front. {four}'s {suitpost.four}. {four.He} sits down, and {four.he}'s there for two hours.\n\n{four.He}'s the easiest of them all. {four.He} asks after [ill? {ill}|your back], and notices the new curtains. {four.He} hears that you've had company this week. "It's the weather," {four.he} says. "It brings them out. I don't follow it myself." {four.He} opens the jar for you. "What do you think it's going to do?"`,
      answers: {
        warm: { say: `"I think that it's going to break."`, hint: `You'd be saying it to the best listener of the week.`, does: [new Marks('w4', 'warm'), new Marks('how', 'caught'), new Next('saturday', 6)], ends: `"Do you?" says {four}. {four.He} has a plum out of your jar, with your fork. "And I came without a coat."` },
        plum: { say: `"I think that I'll have a plum."`, hint: `Nobody ever got into trouble over a plum.`, does: [new Marks('w4', 'dry'), new Learns('you', 'discretion', 0.4), new Next('saturday', 6)], ends: `You have two each. They're too sweet, and much too strong, and {four} washes up both forks before {four.he} goes.` },
        sun: { say: `"I like the sun. I like {boss}, too."`, hint: `It'd be true, as far as it goes.`, does: [new Marks('w4', 'cool'), new Bond('four', 'v2_suit_sun', 8), new Next('saturday', 6)], ends: `"So do I," says {four}. "I always have." {four.He} looks at the clock, and finds that {four.he} has to be somewhere, and has gone before you can offer {four.him} a plum.` },
      },
    },

    // -------------------------------------------------------------- the answer
    asked: {
      stamp: 'SATURDAY', art: 'telephone', mood: 'tense', size: 0.6, with: ['one', 'boss'], broken: '', title: 'The forecast for Sunday',
      words: `{one} is ringing from a box with a lot of traffic in it. "They're giving one heavy shower," {one.he} says. "Tomorrow, about ten. Just outside the paper shop." {boss} walks there every Sunday for the Clarion. {boss.He} buys four copies if {boss.he}'s in it.\n\n"It'd be over by lunch," says {one}. "And then there'd be a chair, and it'd be yours. [keen:1,2,3? You were very nice to us all.|You hardly said a word all week, and they've all come away thinking that you agreed with them.] I said I'd ask whether you minded the rain." The drawer under your telephone won't quite shut. It's the card. It has always stuck.`,
      answers: {
        yes: { say: `"Then it had better rain."`, hint: `You'd only ever have talked about the weather. You'd like {boss} just as much on Monday.`, does: [new Then('list')], ends: `"Right," says {one}. "There's one more thing." Then the telephone wants another quarter.` },
        no: { say: `"Don't tell me any more. I'm not coming."`, hint: `They might do it without you, the more so if you've been encouraging. They might not. Either way they'd all know that you'd known.`, goes: [
          { odds: (s) => 0.25 + 0.17 * s.n('keen'), does: [new Marks('said', 'no'), new Marks('how', 'without'), new Slight(both('one', 'two', 'three'), 'v2_suit_no', 5), new Next('sunday', 0)], ends: `There's only the traffic for a while. "Well," says {one}, "wear a hat."` },
          { does: [new Marks('said', 'no'), new Slight(both('one', 'two', 'three'), 'v2_suit_no', 5), new Then('law', [110, 220])], ends: `There's only the traffic for a while. "Well," says {one}, "wear a hat." On Sunday it's fine all day. Nobody else had wanted to be the one with the ladder.` },
        ] },
        tell: { say: `Hang up, and go and see {boss}.`, hint: `{boss.He}'d be grateful. {boss.He}'d want to know who.`, does: [new Marks('how', 'told'), new Then('car')], ends: `You don't take the car. Somebody would photograph it.` },
        out: { say: `"Give me a month. I'll get {boss.him} in out of it."`, hint: `Alive, you mean. Somebody would have to make {boss.him} stop, and nobody ever has.`, does: [new Bond('one', 'v2_suit_month', 8), new Then('out', [2, 4])], ends: `"It's a nice thought," says {one}. {one.He} sounds as if {one.he} means it. "A month. After that I can't keep them dry."` },
      },
    },
    list: {
      stamp: 'ANOTHER QUARTER', art: 'telephone', mood: 'tense', size: 0.5, with: ['one', 'two', 'three', 'four', 'boss'], broken: 'day', title: 'Is there anybody I shouldn\'t ring?',
      words: `"I've got to ring round tonight," says {one}. "Is there anybody I shouldn't ring? It only wants one who'd mind it. {boss} would stay indoors, and the rest of us would get very wet."\n\nYou go back over the week. {two} went to the telephone twice at lunch. {three} asked you to speak up[counts:yes?, and counted everybody on {three.his} fingers|]. {four} stayed for two hours over a jar of plums. You can't say that any of them did anything wrong.`,
      answers: {
        two: { say: `"Don't ring {two}."`, hint: `{two.He} never said whom {two.he} was talking to.`, does: WRONG, ends: `"I'd have said the same," says {one}, and rings the other two.` },
        three: { say: `"Don't ring {three}."`, hint: `{three.He}'d tell anybody anything.`, does: WRONG, ends: `"No," says {one}. "Poor {three}." {one.He} rings the other two.` },
        four: { say: `"Don't ring {four}."`, hint: `{four.He} was very pleasant.`, does: [new Marks('said', 'yes'), new Marks('how', 'yes'), new Learns('you', 'cunning', 1), new Name('cunning', 5), new Esteem('one', 'v2_suit_jar', 14), new Next('sunday', 0)], ends: `"{four}," says {one}, and then there's a whole bus. "Where did {four.he} say that the plums came from?" You've got the jar in front of you, and the card beside it. You tell {one.him} where the plums came from.` },
        nobody: { say: `"Ring everybody."`, hint: `They've all been to see you. They've all got as much to lose.`, does: WRONG, ends: `"That's what I like about you," says {one}. It's a short list, and {one.he}'s through it by seven o'clock.` },
      },
    },
    car: {
      stamp: 'SATURDAY NIGHT', art: 'table', mood: 'dark', size: 0.6, with: ['boss'], broken: '', meets: ['fam'], title: '[how:told? Forty jars|No photographers]',
      words: [
        ['how:told', `{boss}'s in the kitchen in an old cardigan, with forty jars on the table and a pot of glue. {boss.He}'s doing the labels {boss.self}. They all say PLUMS, and in every one of them the S is facing the wrong way.\n\nYou start to tell {boss.him}, and {boss.he} lets you get as far as the paper shop. There are tears running down {boss.his} face, and they're real. "I was hoping that you'd come," {boss.he} says. "I sent {four} round last night to see how you were. {four.He} thought you looked tired." {boss.He} puts on a label, and smooths it with {boss.his} thumb. "So who's been to see you?"`],
        `{boss} has walked here, in an old cardigan. You've never seen {boss.him} without a photographer before, and {boss.he}'s shorter. {boss.He} has brought you another jar. It says PLUMS, with the S facing the wrong way, and there's glue on {boss.his} thumb.\n\n"I do them myself," says {boss}. "I gave one to {four} to bring you. And {four} tells me that it's going to rain." There are tears in {boss.his} eyes, and they're real. "You could have said that you weren't happy. I'd have come round. Who else has been to see you?"`,
      ],
      answers: {
        all: { say: `"{one}, {two} and {three}."`, if: ['one', 'two', 'three'], hint: `{boss.He}'d thank you for it, and mean it. You know what {boss.he}'d do then.`, does: [new Marks('said', 'told'), new Marks('names', 'all'), new Deed('all', 3), new Bond('boss', 'v2_suit_told', 30), new Bond('four', 'v2_suit_told', 8), new Dread('tail', 'v2_suit_melon', 8), new Name('honour', -12), new Name('menace', 8), new OutfitHeat(12), new Then('law', [110, 220])], ends: `{boss.He} holds your face in both hands, and thanks you. {one} goes on the Monday, and {two} and {three} on the Tuesday, inside an hour. {boss}'s on page one that day. {boss.He}'s at the market, choosing a melon. It's the best picture that they ever took of {boss.him}.` },
        just: { say: `"{two}. The rest of them only talked about the weather."`, if: 'two', hint: `You'd be choosing. The ones whom you left out would know it for the rest of their lives.`, does: [new Marks('said', 'told'), new Marks('names', 'one'), new Deed('two', 3), new Owes('one', 'v2_suit_left_out', 26), new Owes('three', 'v2_suit_left_out', 26), new Slight('boss', 'v2_suit_only', 5), new Name('honour', -4), new Name('cunning', 4), new Then('law', [110, 220])], ends: `"Only {two}?" says {boss}. "You had a lot of cups out." But {boss.he} lets it lie, because it's you. {two} goes on the Tuesday, after a very good lunch.[one? From then on there's a loaf on your step every Monday, and {one} never says what it's for.|]` },
        stop: { say: `"I haven't got any names. Stop waving at them, {boss}."`, hint: `It'd go by how close to {boss.him} you've stood, and whether you can look {boss.him} in the eye.`, goes: [
          { odds: close('presence', -0.05), does: [new Marks('said', 'retired'), new Marks('way', 'himself'), new Marks('fate', 'retired'), new Bond('boss', 'v2_suit_stop', 24), new Slight('two', 'v2_suit_stopped_it', 14), new Name('honour', 8), new Then('retired', [50, 90])], ends: `{boss.He} looks at {boss.his} right hand. "One of them's just had twins," {boss.he} says. "Did you know that? I know all their names." {boss.He} sits there until two in the morning, and doesn't say another word. Then {boss.he} takes off the good watch and winds it, and says that {boss.he}'s going to be very bad at gardening.[two? {two} had been counting on a vacancy, and knows by breakfast who talked {boss.him} out of making one.|]` },
          { does: [new Marks('said', 'told'), nearer, new Bond('boss', 'v2_suit_stop', 12), new Slight('two', 'v2_suit_stopped_it', 14), new Slight('one', 'v2_suit_stopped_it', 8), new Heat(12), new Then('law', [110, 220])], ends: `"I can't," says {boss}. "I've tried. I see the little red light, and up it goes." {boss.He} kisses you on both cheeks. On Sunday {boss.he} brings the papers round and reads them in your kitchen, and leaves by the front with an arm round you. It's a very good one of you both. [one? {one} sees it, and so does everybody else who came about the weather, and they think better of it.|Everybody who came about the weather sees it, and thinks better of it.]` },
        ] },
        only: { say: `"We were talking about the weather."`, if: 'how:caught', hint: `{boss.He}'d like to believe you. It goes by your cunning.`, goes: [
          { odds: by('cunning', 0.2), does: [new Marks('said', 'no'), new Learns('you', 'cunning', 1), new Then('law', [110, 220])], ends: `{boss.He} looks at you, and then out of the window, where it has started to rain. {boss.He} laughs so much that {boss.he} has to hold on to the table. "I've got no coat," {boss.he} says. You lend {boss.him} yours.` },
          { does: [new Marks('said', 'no'), new Marks('names', 'one'), new Deed('two', 3), new Slight('boss', 'v2_suit_lied', 14), new Dread('one', 'v2_suit_melon', 8), new Then('law', [110, 220])], ends: `"All right," says {boss}, and leaves you the jar.[two? On the Tuesday {two} comes out of a restaurant and doesn't get as far as the car. It might have been a guess.|] {boss} still asks after everybody, when you meet. {boss.He} has stopped putting {boss.his} arm out.` },
        ] },
      },
    },

    // -------------------------------------------------------------- or get him out of it alive
    out: {
      stamp: 'YOUR KITCHEN', art: 'paper', mood: 'tense', size: 0.5, with: ['boss'], broken: '', meets: ['fam', 'judge'], title: 'Whom does {boss.he} listen to?',
      words: `A priest has asked {boss} to stop, and two lawyers, and the barber. You write down everybody whom {boss.he} has ever listened to, and you don't need a second sheet.\n\n[fam? On the table you've got thirty-one pictures out of the Clarion, each of {boss} and whoever was behind {boss.him} at the time.\n\nThere's {fam.name}, {boss.his} {fam.kin}, who still tells {boss.him} when to put a scarf on. |]There's any doctor at all, because {boss} takes {boss.his} own pulse at dinner. And in the glove box of that car there are four hundred and six parking tickets, since {boss.he} only leaves it where the photographers can get round it. A judge might have views about that.`,
      answers: {
        kin: { say: `Show {fam} the photographs.`, if: 'fam', hint: `{fam.He} has only seen them one at a time. It goes by your presence, and by how near to {boss} you've stood.`, goes: [
          { odds: close('presence', 0.15), does: saved('kin'), ends: `You lay them out on the table. "Who's that behind {boss.him}?" says {fam}. You tell {fam.him}, and how long they got. "And that one?" There are thirty-one. When you've done the last of them {fam.he} goes to get {fam.his} coat.` },
          { does: LATE, ends: `{fam} goes through all of them twice, very slowly, and asks if {fam.he} could have three for the album. {fam.He} isn't going to make {boss.him} stop.` },
        ] },
        doctor: { say: `Find a doctor who'd say that it's the heart.`, cost: 'price', hint: `{boss} reads up on things. It goes by your cunning.`, goes: [
          { odds: close('cunning', 0.15), does: saved('doctor'), ends: `The doctor listens for a long time, and then puts the thing in {boss}'s ears and lets {boss.him} listen. "Do you hear that?" {boss} does. There's nothing there, but {boss.he} hears it for the rest of {boss.his} life.` },
          { does: LATE, ends: `{boss} believes every word of it. {boss.He} has {boss.self} photographed in the hospital bed, with nine nurses, waving. {boss.He}'s out by the end of the week, to show how well {boss.he} is, and nothing has been stopped.` },
        ] },
        judge: { say: `See that {judge.name} gets the parking tickets.`, if: 'judge', hint: `{judge.He}'s a judge, and drives to work, and can never find a space. {boss} would be somewhere with a wall and no cameras.`, goes: [
          { odds: by('acumen', 0.25, 0.75), does: [new Slight('boss', 'v2_suit_tickets', 6), ...saved('judge')], ends: `{judge} reads them out, one at a time. It takes two days. {boss} waves to the gallery for the first hundred, and then {boss.he} sits down. It's nineteen months, for contempt, and {boss.he}'s to have a bus map when {boss.he} comes out.` },
          { does: LATE, ends: `{judge} gives {boss} a fine and a talking-to. {boss.He} pays it in quarters, on the courthouse steps, to camera.` },
        ] },
      },
    },
    retired: {
      stamp: 'SOME WEEKS LATER', art: 'door', mood: 'light', size: 0.5, with: [], title: 'Somebody has a camera',
      opens: [(s) => { const b = s.p('boss'); if (s.x.way === 'judge' && isAlive(b) && !isInside(s.w, b)) new Jailed('boss', 1.6, 'four hundred and six parking tickets').run(s); }],
      words: [
        ['way:judge', `You take the bus out to see {boss}, because there's nowhere to park. {boss.He}'s brown, and has the only pressed shirt in the visiting room. They've put {boss.him} in the kitchen garden. Nobody has wanted anything of {boss.him} for seven weeks, and {boss.he} says that it makes you hungry.\n\nOn visiting days there's an old guard who takes people's pictures, one dollar, by a painted beach. {boss}'s arm goes up by itself. {boss.He} looks at it. Then {boss.he} holds it out, for you to come and stand under.`],
        ['way:kin', `{boss} lives at {fam}'s now, in the room over the garage. {boss.He}'s up at seven, because {fam} is, and {boss.he}'s not allowed on the front step. {boss.He} told all of them at dinner, standing up, that {boss.he} was tired. {fam} was behind {boss.him} the whole time with {fam.his} coat on.\n\nToday there's a cake, and a child has a camera, a little cardboard one. {boss}'s arm goes up by itself. {boss.He} looks at it. Then {boss.he} holds it out, for you to come and stand under.`],
        ['way:doctor', `{boss} walks to the end of the garden and back, twice a day, with two fingers on {boss.his} wrist. The good suits have gone to the church, and there are three men asleep on the steps there who look like bankers.\n\nThere's a cake today, without any egg in it, and a child has a camera, a little cardboard one. {boss}'s arm goes up by itself. {boss.He} takes its pulse. Then {boss.he} holds it out, for you to come and stand under.`],
        `{boss} told all of them at dinner, standing up, that {boss.he} was tired. {boss.He} has got a house by the water now, with nobody opposite, and {boss.he} was right about the gardening. There's one tomato.\n\n{boss.He} has had it on a plate since you came. Then a child who has come with somebody finds a camera in a bag, a little cardboard one, and {boss}'s arm goes up by itself. {boss.He} looks at it, and holds it out, for you to come and stand under.`,
      ],
      answers: {
        under: { say: `Go and stand under it.`, hint: `It wouldn't be on anybody's wall.`, does: [new Bond('boss', 'v2_suit_cake', 16), new Then('after', [4, 9])], ends: `You're both looking the wrong way, and there's a thumb in it. {boss} asks for six copies.` },
        take: { say: `Take the camera, and take one of {boss.him}.`, hint: `There can't be many of {boss.him} with nobody behind {boss.him}.`, does: [new Bond('boss', 'v2_suit_alone', 14), new Then('after', [4, 9])], ends: `"Left a bit," you say, and {boss} goes left before you've finished saying it. {boss.He} knows where the light is without looking.` },
        joke: { say: `"I've seen what happens to people in your photographs."`, hint: `{boss.He} can take a joke now.`, does: [new Learns('you', 'nerve', 0.3), new Then('after', [4, 9])], ends: `{boss} laughs until {boss.he} coughs. Then {boss.he} starts counting on {boss.his} fingers, and gets to the second hand, and isn't laughing. {boss.He} has it taken by {boss.self}, sitting down.` },
      },
    },

    // -------------------------------------------------------------- the day
    day: {
      stamp: 'SUNDAY', art: 'table', mood: 'dark', size: 0.7, meets: ['fam'], title: 'With the fish',
      opens: [new Marks('fate', 'shot'), shot],
      words: [
        ['how:without', `You'd said that you didn't want to know, so you've gone to somebody's christening, on the far side of the city, with ninety people and no telephone. The waiter bends down with your fish. "They've shot {boss.name}," says the waiter, very low. "Outside the paper shop. {boss.He} had just bought four."\n\nIt goes from table to table, a plate at a time. You can see it go. At every table they put down their forks, and look for you.`],
        ['how:late', `They'd given you a month, and it's up. You've gone to somebody's christening, because you couldn't think what else to do with a Sunday. There are ninety people. The waiter bends down with your fish. "They've shot {boss.name}," says the waiter, very low. "Outside the paper shop. {boss.He} had just bought four."\n\nIt goes from table to table, a plate at a time. You can see it go. At every table they put down their forks, and look for you.`],
        `You're at somebody's christening, at a table in the window, with ninety people. You've spilt wine on the godmother, so that she'll remember what time you were there. The waiter bends down with your fish. "They've shot {boss.name}," says the waiter, very low. "Outside the paper shop. {boss.He} had just bought four."\n\nIt goes from table to table, a plate at a time. You can see it go. At every table they put down their forks, and look for you.`,
      ],
      answers: {
        fish: { say: `Eat the fish.`, hint: `Ninety people would say that you'd known. Some of them would think more of you.`, does: [new Name('menace', 8), new Talk(5, -4), new Heat(8), new Dread('three', 'v2_suit_fish', 14), new Then('after', [8, 11])], ends: `You leave the bones in a row at the side. By Tuesday it's all over the city, and in most of the versions you had seconds.` },
        go: { say: `Put your fork down, and go to {boss.his} family.`, if: 'fam', hint: `They'd open the door to you. They might ask.`, does: [new Bond('fam', 'v2_suit_came_round', 16), new Name('honour', 4), new Then('after', [8, 11])], ends: `You're there before the police are. {fam} opens the door with a tea towel over {fam.his} shoulder. "{boss.He} talked about you," {fam.he} says. "{boss.He} said that you'd found {boss.him} some ropes."` },
        loud: { say: `"Say that again," you tell the waiter. "Louder."`, hint: `Everybody would see how you took it. It goes by your presence.`, goes: [
          { odds: by('presence', 0.3), does: [new Forgotten(0.75), new Talk(3, 4), new Then('after', [8, 11])], ends: `The waiter says it to the whole room, and you get up so fast that your chair goes over. The godmother holds your hand for an hour. She tells two detectives that you'd gone quite white, and that it was twenty past one.` },
          { does: [new Heat(10), new Talk(4, -3), new Then('after', [8, 11])], ends: `The waiter says it to the whole room. You'd got the face ready a second too soon, and the godmother saw you put it on.` },
        ] },
      },
    },
    law: {
      stamp: 'THE COURTHOUSE', art: 'court', mood: 'tense', size: 0.6, with: ['boss'], broken: 'chair', meets: ['fam'], title: 'By the front steps',
      opens: [new Marks('fate', 'law'), new Jailed('three', 4, 'a conspiracy'), new Jailed('boss', 30, 'a conspiracy'), new OutfitHeat(14)],
      words: `It's some months later. They'd had a microphone in the club for a year. It got two hundred hours, and {boss} is talking in all of them, nine about a tailor. This morning {boss.he} was given thirty years.[spoke:yes? {boss.He} gave up the car after {tail}, and they got {boss.him} just the same, on foot.|] [three? {three} got four. They used the photographs, and there were nineteen of those.|Everybody else who was in the photographs is waiting to hear.]\n\nThey're bringing {boss.him} down the front steps, because {boss.he} asked for the front. There must be fifty cameras. {boss.He}'s in the good suit. {boss.He} sees you behind the rope, and {boss.he} can't put an arm out to you, on account of the handcuffs. So {boss.he} looks at you, and then at the place next to {boss.him}.`,
      answers: {
        go: { say: `Go and stand there.`, hint: `It'd be in every paper in the country. They'd know you anywhere after that.`, does: [new Heat(16), new Bond('boss', 'v2_suit_steps', 26), new Bond('fam', 'v2_suit_steps', 12), new Name('honour', 6), new Talk(6, 4), new Then('after', [8, 12])], ends: `You go down fourteen steps together. "Left a bit," says {boss}, out of the side of {boss.his} mouth. "You're in my light."` },
        wave: { say: `Wave.`, hint: `Somebody waving in a crowd could be anybody.`, does: [new Heat(3), new Bond('boss', 'v2_suit_waved', 12), new Then('after', [8, 12])], ends: `{boss} waves back, and the marshal's arm goes up with it. That's the one that they all print.` },
        rope: { say: `Stay behind the rope, and look at your shoes.`, hint: `Fifty cameras, and you'd be in none of them.`, does: [new Forgotten(0.85), new Slight('boss', 'v2_suit_shoes', 8), new Then('after', [8, 12])], ends: `When you look up, {boss} has found somebody's grandmother, further along, and is smiling at her instead. She has brought a flask.` },
      },
    },

    // -------------------------------------------------------------- the chair
    chair: {
      stamp: 'THE BACK ROOM', art: 'table', mood: 'tense', size: 0.7, brings: inChair, title: [[sitting, 'It\'s you'], 'It\'s only a chair'],
      words: [
        [(s) => sitting(s) && s.x.fate !== 'shot', `It was all settled while you were at the florist's. They counted, and it came to you, and nobody had thought to ask. Somebody has already moved your coat to the good peg.\n\nNobody here will ever believe that you didn't want this. You can see them not believing it, one after another, all round the table.`],
        [sitting, `It was all settled while you were at the florist's. They counted, and it came to you, and nobody had thought to ask. Somebody has already moved your coat to the good peg.\n\nYou'd sent yellow roses to {boss}'s funeral, and written the card yourself. The ribbons at the service said all sorts of things, and most of them had been paid for by people in this room. Nobody here will ever believe that you didn't want this. You can see them not believing it, one after another, all round the table.`],
        ['fate:shot', `You sent yellow roses to the funeral, and wrote the card yourself. {now.name} has had the chair since then, and hasn't once taken {now.his} coat off in it. "I'm only keeping it warm," {now.he} says to you, in front of everybody, and gets up.\n\nSo it's empty, and they're all looking at you. Somebody at the back is looking at the ceiling. You never asked for it. It's all over the city that you did, and that you'd picked out the cushion.`],
        ['fate:law', `There's a cushion on it, and nobody. {boss} has sent word from Coldwater that somebody had better sit down before the money goes cold, and that {boss.he} doesn't mind who, as long as they've got a decent tailor.\n\nSo they're all looking at you. [names:all? There are three fewer of them than there were, and nobody has moved up to fill the gaps.|You never asked for it. It's all over the city that you did.]`],
        `There's a good coat over the back of it, and nobody in it. {boss} has sent it round with a note. FOR WHOEVER SITS HERE, it says, with both of the Ss facing the wrong way. It's been altered twice, and it wouldn't fit any of them.\n\nThey're all looking at you. You never asked for the chair. It's all over the city that you did, and that you had to put {boss} out of it by the shoulders.`,
      ],
      answers: {
        take: { say: [[sitting, `Stay sitting down.`], `Sit down.`], hint: `They'd get up when you came in. People would talk to you about the weather.`, does: [seats('you'), new Marks('sat', 'you'), new Name('menace', 3), new Written('{you.name} has the chair, and never asked for it. That\'s how {you.he} tells it.', () => [], { weight: 2, public: true }), years], ends: `It's lower than you'd have thought. Somebody brings you a coffee, and they all watch to see how much sugar you take, so as to know. It's quiet on the first Sunday. Then the bell goes, and it's somebody with a cake.` },
        one: { say: `Point at {one}.`, if: here('one'), hint: `{one.He} came to you because {one.he} thought that you'd be good at it. {one.He} might be, too.`, does: [seats('one'), new Marks('sat', 'one'), new Owes('one', 'v2_suit_pointed', 20), new Name('honour', 5), years], ends: `{one} sits down with {one.his} hands on {one.his} bad knees. "Well," {one.he} says, "somebody get a ladder." {one.He} is careful not to look at you while {one.he} says it.` },
        two: { say: `Point at {two}.`, if: here('two'), hint: `{two.He} only wanted somebody to hold the umbrella. {two.He}'d be paying you to forget that.`, does: [seats('two'), new Marks('sat', 'two'), new Owes('two', 'v2_suit_pointed', 14), new Dread('two', 'v2_suit_pointed', 8), new Name('cunning', 5), years], ends: `{two} looks behind {two.him}, to see who you mean. It's the first time that anybody has seen {two.him} without anything to say. For a year afterwards {two.he} sends the car for you whenever it's wet.` },
        four: { say: `Point at {four}.`, if: here('four'), hint: `{four.He} was fond of {boss}. That's worth more in a chair than people think.`, does: [seats('four'), new Marks('sat', 'four'), new Owes('four', 'v2_suit_pointed', 18), new Name('honour', 3), years], ends: `{four} looks behind the chair, and then under it. {four.He} won't use the cushion. On the first Monday everybody who works for {four.him} gets a jar of plums, and the ones who'd rather not have had it say thank you very quickly.` },
        stay: { say: `"It suits {now}."`, if: (s) => !sitting(s) && s.x.fate === 'shot' && !!s.p('now') && free(s.w, s.p('now')), hint: `{now.He}'d stop looking at the door. You'd be the reason, and {now.he}'d know it.`, does: [new Marks('sat', 'now'), new Owes('now', 'v2_suit_pointed', 14), years], ends: `{now} looks round at all of them, and sits, and takes {now.his} coat off, one arm at a time.` },
      },
    },

    // -------------------------------------------------------------- years on
    card: {
      stamp: 'A DRAWER', art: 'door', mood: 'plain', size: 0.4, title: [['boss', 'A jar, as usual'], 'Get well soon'],
      opens: [(s) => { if (s.x.card === undefined) new Marks('card', (q) => makeThing(q.w, 'goodsuit_card', 'A card that says GET WELL SOON', { owner: q.you, text: `${q.p('boss')?.first ?? 'Somebody'} wrote it, with the S the wrong way round.` }).id).run(s); },
        (s) => { const b = s.p('boss'); new Marks('inside', isAlive(b) && isInside(s.w, b) ? 'yes' : 'no').run(s); }],
      words: [
        [(s) => isAlive(s.p('boss')) && isInside(s.w, s.p('boss')!), `{suithead.me}\n\nA guard whom you've never seen before is on your step with a jar of plums. {boss} runs the kitchen garden at Coldwater now, and they won't let {boss.him} have the brandy, so it's only plums. There's a camera on every wall there, the guard says, and {boss} waves to all of them.\n\nYou read the label. PLUMS, it says, in capitals. The S faces the way that an S should. You get out the card, from the drawer that sticks, where it faces the other way, and stand the two side by side.`],
        ['boss', `{suithead.me}\n\nThere's a jar of plums on the step, wrapped in newspaper. There has been one every year, and they've always got there, whatever sort of year it was. This one's a bit smaller. {boss} is {boss.age}.\n\nYou take off the newspaper. PLUMS, it says, in capitals. The S faces the way that an S should. You get out the card, from the drawer that sticks, where it faces the other way, and stand the two side by side.`],
        ['ill', `{suithead.me}\n\n{ill} is looking for the scissors, and comes in with the card. It had fallen down behind the drawer that sticks. GET WELL SOON.\n\n"This was when I was ill," {ill.he} says. "There were roses. Who was it who sent them? It must have been one of the children, look, they've done the S back to front." {ill.He} has {ill.his} glasses on, and {ill.he}'s holding it up to the window.`],
        `{suithead.me}\n\nThe drawer that sticks has finally come out altogether, and the card has been behind it all this time. GET WELL SOON, with the S facing the wrong way.\n\nYou'd forgotten that there was anything on the back. "I HAD MINE OUT TOO," it says. "IT IS NOTHING. EAT SOUP." There are two more of them there, and they're the wrong way round as well.`,
      ],
      answers: {
        friend: { say: `"A friend of mine."`, if: ['!boss', 'ill'], hint: `{ill.He} might ask what became of them.`, does: [new Bond('ill', 'v2_suit_card', 6)], ends: `"What a nice thing to do," says {ill}. "We ought to have written back." {ill.He} finds the scissors. They were under it.` },
        child: { say: `"One of the children's, I expect."`, if: ['!boss', 'ill'], hint: `{ill.He} doesn't have to know.`, does: [new Learns('you', 'discretion', 0.4)], ends: `{ill} puts it with the other children's things, between a potato print and a drawing of a horse. It looks quite at home there.` },
        soup: { say: `Put it back, and mend the drawer.`, if: '!boss', hint: `It has always stuck. You could plane a bit off.`, does: [new Learns('you', 'discretion', 0.3)], ends: `You plane it down, and rub it with a candle. The card goes in flat at the bottom. It sticks.` },
        back: { say: `Write {boss.him} a card, with all the Ss the wrong way round.`, if: 'boss', hint: `It's harder than it looks.`, does: [new Bond('boss', 'v2_suit_wrote_back', 14)], ends: `THANKS FOR THE PLUMS. It takes you four goes, and it looks as if somebody has been holding your arm. The next jar is a big one, and on the label {boss.he} has turned the S back to front again.` },
        eat: { say: `Open the jar.`, if: 'boss', hint: `You've got six of them in the cupboard. Nobody can ever finish one.`, does: [new Health('you', 2)], ends: `[inside:yes?They're nothing but plums and sugar.|They're too sweet, and much too strong.] You have two, standing up, and wash the fork.` },
      },
    },

    // -------------------------------------------------------------- if it's him
    wave: {
      stamp: 'YOUR FRONT STEP', art: 'street', mood: 'light', size: 0.4, with: ['snap', 'tail'], title: 'Would you mind moving to the left?',
      brings: (c, x): Cast => (x.snap !== undefined ? {} : { snap: arrival(c, { role: 'reporter', ages: [24, 45] }) }),
      words: `{snap.name} of the Clarion has been on the pavement since eight o'clock, and takes {snap.his} hat off to you. {snap.He} says that people like a face. Would you mind moving to the left, out of the shadow? It's only for the one.\n\nThere are some children across the road, and they've started to wave. {tail} has the car door open, and has turned {tail.his} own face to the wall. You've got your good coat on.`,
      answers: {
        wave: { say: `Wave to the children.`, hint: `Nobody ever went to prison for waving. Somebody might, for holding the door.`, does: [new Marks('vain', 'yes'), new Heat(6), new Talk(6, 2), new Then('quiet', [70, 120])], ends: `It's on page three, and it's a very good one of you. They've got most of the car in as well, and the number. The next morning there are two photographers, and you think that you might wear the grey.` },
        hat: { say: `Put your hat in front of your face, and get in.`, hint: `{snap.He}'d still be there tomorrow.`, does: [new Marks('vain', 'no'), new Then('quiet', [70, 120])], ends: `It's on page three. It's a very good one of your hat. "Who died?" somebody says to you at lunch.` },
        story: { say: `"What's the story?"`, hint: `{snap.He} has nice manners. {snap.He} might tell you.`, does: [new Marks('vain', 'no'), new Marks('ready', 'yes'), new Learns('you', 'cunning', 0.5), new Then('quiet', [70, 120])], ends: `"There isn't one yet," says {snap}. "My editor likes to have the pictures ready." {snap.He} thinks that over, and doesn't care for it, and puts {snap.his} hat back on.` },
      },
    },
    quiet: {
      stamp: 'A SUNDAY', art: 'table', mood: 'plain', size: 0.5, with: ['one', 'two', 'three', 'four', 'snap'], title: 'Nobody to pass the bread to',
      opens: [(s) => { if (s.x.vain === 'yes') new Jailed('tail', 2, 'a car, and who was in it').run(s); }],
      words: `People used to come by on a Sunday. {two} would bring a cake, and {three} would bring a complaint. Nobody has been for five weeks. It's very peaceful. They don't like to bother you, that's what it is. [vain:yes? You've had a lot on your mind, with {tail} going to prison over that photograph.|You've had a lot on your mind.]\n\n{one} did come. {one.He} stood in the hall and talked about your roof. It was a lovely roof, {one.he} said, but would it last, with all this sun? There's nothing the matter with your roof. And {snap}'s still across the road every morning, as polite as ever. {snap.He} doesn't take you any more. {snap.He} takes {two}, and asks {two.him} to move to the left.`,
      answers: {
        ladder: { say: `Get a ladder, and have a look at the roof.`, hint: `It might want something doing to it.`, does: [new Marks('saw', 'yes'), new Learns('you', 'cunning', 0.5), new Next('lilies', 5, 9)], ends: `There's nothing the matter with it. You can see a long way from up there. You can see {two}'s car, and {three}'s, and {four}'s, all three of them outside {one}'s house, and it isn't anybody's birthday.` },
        ask: { say: `Ring {one}. "Who else has been worrying about my roof?"`, hint: `{one.He}'d come to say something, and gone away without saying it.`, does: [new Marks('saw', 'yes'), new Bond('one', 'v2_suit_rang', 8), new Next('lilies', 5, 9)], ends: `"Everybody," says {one}. "I'm only the one who told you." {one.He} breathes for a bit. "I like you," {one.he} says. "We all do. That's what makes it so awkward."` },
        nap: { say: `Have a nap.`, hint: `You've been meaning to for years.`, does: [new Health('you', 4), new Next('lilies', 5, 9)], ends: `You sleep until six with the paper over your face. There's a very good picture of {two} in it.` },
      },
    },
    lilies: {
      stamp: 'FRIDAY', art: 'door', mood: 'tense', size: 0.7, with: ['one', 'two', 'three', 'four'], title: 'The lilies are early',
      words: `The florist's boy is on your step with four feet of white lilies on a stand. The ribbon says WITH DEEPEST REGRET, FROM ALL OF US. He looks in his book, and goes red. They're for Sunday, he says. He's got the wrong day. Could he have them back?\n\nYou read the book over his arm. {two} has paid. {three} has gone halves, and asked for a receipt. {four} has put {four.self} down for a basket of plums, to come here on the Monday, for whoever's in. You can't find {one}'s name. On Sundays at ten you walk round to the paper shop. Everybody knows that.`,
      answers: {
        hand: { say: `Give a lunch tomorrow for everybody, and hand it on to {one}.`, hint: `On a good day, with your own hand, before anybody does it for you.`, does: [seats('one'), new Bond('one', 'v2_suit_handed', 26), new Owes('two', 'v2_suit_lunch', 10), new Name('honour', 10), new Marks('fate', 'handed'), print], ends: `There are sixty of them, and they've come to look at you. After the cheese you get up, and hold the chair, and say {one}'s name. {three} is the first to clap, and can't stop. On Sunday you walk round for the paper at ten. {two}'s in there, buying stamps. {two.He} holds the door.` },
        round: { say: `Take the lilies round to {two} yourself.`, hint: `{two.He}'d see that you can read. It goes by your presence.`, goes: [
          { odds: by('presence', 0.3), does: [new Dread('two', 'v2_suit_lilies', 30), new Dread('three', 'v2_suit_lilies', 22), new Dread('four', 'v2_suit_lilies', 14), new Name('menace', 10), new Name('cunning', 5), new Marks('fate', 'kept'), print], ends: `You put them down in the hall between the two of you. "They came early," you say. "I thought that you'd want to check the ribbon." {two} reads it out loud, because you ask {two.him} to, and then once more, because you couldn't hear. On Sunday there are nine people at your table. {three} has brought a cake, and {four} has brought plums.` },
          { does: [new Slight('two', 'v2_suit_lilies', 8), new Next('shop', 0)], ends: `{two} thanks you for bringing them, and finds a vase. {two.He}'s quite calm about it. It's only when you've got home that you think about the vase. It was the right size. {two.He} had had it out already.` },
        ] },
        first: { say: `See to it that {two} needs them first.`, hint: `It'd be quick. The others would come to see you again after that. They wouldn't stay long.`, does: [(s) => { const p = s.p('two'); if (isAlive(p)) { s.you.kills++; kinFeel(s.w, p, s.you, 'wound', 'v2_suit_first', 26); die(s.c, p, 'murder', s.you.id, { place: 'outside a restaurant' }); } }, new Dread('three', 'v2_suit_first', 30), new Dread('four', 'v2_suit_first', 24), new Dread('one', 'v2_suit_first', 12), new Name('menace', 14), new Noise('jobs', 8), new Marks('fate', 'kept'), print], ends: `It rains on the Sunday, and they use the same lilies. {three} cries more than the family does. Everybody comes back to your house, and sits up very straight. It's not quiet at all now. They all talk at once, and they stop when you pick up your glass.` },
        sea: { say: `Give the boy a tip, and go to the seaside for a month.`, hint: `You'd miss Sunday. You'd come back to whatever there was.`, does: [new Health('you', 8), seats('two'), new Slight('one', 'v2_suit_sea', 5), new Marks('fate', 'sea'), print], ends: `You send them all a card with a donkey on it. When you come home, {two} is in the chair, and gets up to kiss you. "We tried to ring," {two.he} says. {two.He} has kept your cup for you. It's on a shelf, quite high up.` },
        back: { say: `Give him his lilies back. It's a mistake.`, hint: `You'd want your paper on Sunday, whatever happened.`, does: [new Next('shop', 0)], ends: `He thanks you about nine times. You give him a dollar, and he looks at it all the way to the van.` },
      },
    },
    shop: {
      stamp: 'SUNDAY, TEN O\'CLOCK', art: 'street', mood: 'dark', size: 0.7, with: ['two', 'one'], title: 'You\'d got as far as the crossword',
      opens: [(s) => { s.you.health = Math.min(s.you.health, Math.max(25, s.you.health - 45)); }],
      words: `There were three of them, and one of them said good morning. What saved you was the Sunday paper. It's four inches thick with the magazine in, and you'd got two, and you were holding them against your chest. You were on the pavement for eleven minutes. [ready:yes? {snap} was across the road already. The editor likes to have the pictures ready.|The Clarion was across the road already.]\n\nNow you're in a bed with rails. There are white lilies next to it, and somebody has cut the ribbon off. {two} is outside in the corridor with {two.his} hat in {two.his} hands, asking a nurse how you are. {two.He} has asked four times. {one} is sitting by the window. "I did say about the roof," says {one}.`,
      answers: {
        one: { say: `"Then you mend it."`, hint: `You'd be giving {one} the chair, and you'd get old.`, does: [seats('one'), new Bond('one', 'v2_suit_handed', 22), new Name('honour', 6), new Marks('fate', 'handed'), print], ends: `{one} looks at the ceiling of the hospital for a long while. "I'll have to get my knees done," {one.he} says. Then {one.he} goes out into the corridor to tell {two} how you are.` },
        in: { say: `"Send {two} in."`, hint: `You can't lift your arm. {two} doesn't know that.`, does: [new Dread('two', 'v2_suit_bed', 32), new Dread('three', 'v2_suit_bed', 16), new Name('menace', 12), new Marks('fate', 'kept'), print], ends: `{two} sits where you tell {two.him} to. You have {two.him} read you the crossword, all of it, and fill it in. It takes two hours, and {two.his} writing gets worse and worse. Nobody has ever been so glad to be asked to leave.` },
      },
    },
    print: {
      stamp: 'THE POST', art: 'paper', mood: 'light', size: 0.4, brings: inChair, title: 'It\'s a good one of you',
      words: [
        ['snap', `{suithead.me}\n\n{snap.name} has left the Clarion, and has been going through the cupboards. There's a big flat envelope, with cardboard in it, and a note. "We never used this, in the end," it says. "I thought that you might like it."\n\nIt's you, on your front step, in the good coat, that first morning. [vain:yes? You're waving. {tail} is behind you, with the car door open and {tail.his} face to the wall.|You're just coming out. {tail} is behind you, with the car door open.] On the back somebody has typed your name, and the year that you were born, and a dash, and then they've left a gap.`],
        `{suithead.me}\n\nThere's a big flat envelope from the Clarion, with cardboard in it. They're clearing out the cupboards. It's you, on your front step, in the good coat, that first morning.\n\nIt's never been used. On the back somebody has typed your name, and the year that you were born, and a dash, and then they've left a gap.`,
      ],
      answers: {
        hang: { say: `Hang it in the hall.`, hint: `People would see it as they came in. They'd see you, too, under it.`, does: [new Name('honour', 2), new Talk(1, 1)], ends: `Everybody says how like you it is. You've hung it a bit to the left, out of the shadow.` },
        send: { say: `Send it on to {now}, with nothing in the envelope to explain it.`, if: (s) => !sitting(s) && !!s.p('now') && isAlive(s.p('now')), hint: `{now.He}'s in the chair now. {now.He}'d find the back of it interesting.`, does: [new Dread('now', 'v2_suit_print', 10), new Name('cunning', 4)], ends: `{now} rings you on the Sunday, before nine. {now.He} has read the back of it several times. "Do they do one of these," {now.he} says, "for everybody who's had the chair?" You say that you expect so. {now.He} sends a boy out for {now.his} paper.` },
        fill: { say: `Get a pencil, and fill in the gap.`, hint: `You could put anything. They'd only have to rub it out.`, does: [new Health('you', 3), new Learns('you', 'nerve', 0.3)], ends: `You put {far}, and look at it, and it seems a lot to ask. You put {less}. Then you rub that out, and put {far} back.` },
      },
    },
  },
  memories: {
    v2_suit_arm: '{who} came and stood under {your} arm in {yr}, with everybody looking.',
    v2_suit_kitchen: '{who} went home through the kitchen in {yr}, when {you} had an arm out.',
    v2_suit_ladder: '{you} went to see {who} about a roof in {yr}, and {who} had a ladder.',
    v2_suit_party: '{who} liked the roof as it was, in {yr}.',
    v2_suit_steady: '{you} had lunch with {who} in {yr}, and thought {who} very steady.',
    v2_suit_bones: '{you} had the bones taken out of {who}\'s fish in {yr}, and needn\'t have.',
    v2_suit_rain: '{who} didn\'t mind the rain, in {yr}, and said so to {you}.',
    v2_suit_break: '{who} told {you} in {yr} that it would break, and {you} slept.',
    v2_suit_heater: '{who} turned the heater off for {you} in {yr}.',
    v2_suit_counting: 'Somebody told {you} in {yr} that {who} was counting up who\'d been to call.',
    v2_suit_sun: '{who} told {you} in {yr} that {who} liked the sun, and liked the boss.',
    v2_suit_month: '{who} asked {you} for a month in {yr}, to get somebody in out of the rain.',
    v2_suit_no: '{who} wouldn\'t come out in the rain in {yr}, and knew who would.',
    v2_suit_jar: '{who} looked at a jar of plums in {yr}, and told {you} whom not to ring.',
    v2_suit_told: '{who} came to {you} in {yr} and said what was going to happen at the paper shop.',
    v2_suit_only: '{who} gave {you} one name in {yr}, and there had been more cups out than that.',
    v2_suit_left_out: '{who} was asked for names in {yr}, and left {your} name out.',
    v2_suit_melon: '{you} saw the picture with the melon in {yr}, and knew who had been to see {who}.',
    v2_suit_named: '{who} was asked who had been to call, in {yr}, and one of {your} own was dead by the Tuesday.',
    v2_suit_knew: '{who} was eating fish in {yr} when {you} lost somebody outside a paper shop. {you} thinks that {who} had known.',
    v2_suit_stop: '{who} told {you} to stop waving, in {yr}. Nobody else ever had.',
    v2_suit_stopped_it: '{who} went and spoke to the boss in {yr}, and it didn\'t rain after all.',
    v2_suit_lied: '{who} told {you} in {yr} that it had only been about the weather.',
    v2_suit_tickets: '{you} got nineteen months for parking in {yr}, and thinks that {who} might have been in the gallery.',
    v2_suit_saved: '{who} got {you} in out of the rain in {yr}.',
    v2_suit_cake: '{who} came and stood under {your} arm in {yr}, and there was a thumb in the picture.',
    v2_suit_alone: '{who} took a picture of {you} in {yr}, with nobody behind {you}.',
    v2_suit_fish: '{who} finished the fish, in {yr}. {you} heard about it four times.',
    v2_suit_came_round: '{who} was at {your} door in {yr} before the police were.',
    v2_suit_steps: '{who} went down the courthouse steps beside {you} in {yr}, in front of fifty cameras.',
    v2_suit_waved: '{who} waved to {you} from behind a rope in {yr}.',
    v2_suit_shoes: '{who} was behind the rope in {yr}, and looked at the ground.',
    v2_suit_pointed: 'There was an empty chair in {yr}, and {who} pointed at {you}.',
    v2_suit_card: '{who} kept a card in a drawer from when {you} were ill.',
    v2_suit_wrote_back: '{who} wrote to {you} about the plums in {yr}, with every S the wrong way round.',
    v2_suit_rang: '{who} rang {you} up about a roof in {yr}, and listened.',
    v2_suit_handed: '{who} got up in {yr}, and held the chair for {you}.',
    v2_suit_lunch: '{who} gave a lunch in {yr}, the day before {you} would have been sorry.',
    v2_suit_lilies: '{who} brought {you} some lilies in {yr} that weren\'t due until the Sunday.',
    v2_suit_first: 'The lilies were for {who} in {yr}, and somebody else needed them first.',
    v2_suit_sea: '{who} went to the seaside in {yr}, and sent {you} a donkey.',
    v2_suit_bed: '{you} filled in a crossword for {who} in {yr}, in a hospital.',
    v2_suit_print: '{who} sent {you} an old photograph in {yr}. The back of it was the interesting side.',
  },
  after: (s) => {
    if (s.x.fate === 'handed') return 'There were lilies at {you}\'s door on the wrong day, and {you} gave a lunch, and got up, and held the chair for somebody else.';
    if (s.x.fate === 'sea') return '{you} went to the seaside for a month, and somebody else was in the chair when {you.he} came back.';
    if (s.x.fate === 'kept') return 'Some lilies came to {you}\'s door two days early, and {you.he} knew what to do about them.';
    if (s.x.said === 'retired') return 'Nobody could make the boss stop waving at the cameras, until {you} thought of a way.';
    if (s.x.fate === 'shot') return s.x.said === 'yes' ? 'There was a boss whom everybody loved, and {you} was at a christening on the day that it rained.' : undefined;
    return s.x.fate === 'law' ? '{you} was in the crowd when they brought the boss down the courthouse steps, in the good suit, by the front.' : undefined;
  },
});
