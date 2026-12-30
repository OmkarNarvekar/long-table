// The man who sat beside you. A funny supper, with everything in it: the soup, the arm, the goat that nobody did, and a polite question about
// somebody's child. There are three things that the question could have meant (`why`), and it was put a little differently for each, so that
// somebody who was listening can say which it was without asking anybody (`think`). If nobody was, he's in the paper a month later, with a
// drawing of the table. The arm and the goat are how it can be answered: he tells both of them in court as the player's.
import { Bond, Block, Dread, Esteem, Heat, Learns, Name, OutfitHeat, Pay, Rises, Shame, Slight, Standing, Wound, Written, type Does } from '../../../cards/results';
import '../../../cards/family/card';
import type { Stage } from '../../../cards/stage';
import type { Cast } from '../../../director';
import { dateOf } from '../../../calendar';
import { murder } from '../../../acts';
import { Close, RING } from '../../../directors/close';
import { NotePart, PersonPart, ReasonPart } from '../../../directors/parts';
import { addEvidence, casesAgainst, closeCase, openCase, witnessProtection } from '../../../law';
import { rankValue } from '../../../outfits';
import { jail } from '../../../prison';
import { bossOf, capoOf, leaveLife } from '../../../scenekit';
import type { Investigation, Person } from '../../../types';
import { age, isAlive, kinWord, P, remember, type Ctx } from '../../../world';
import { free, me, members, mine } from '../../kit';
import { by, notIn, Only, sum } from '../cast';
import { Deed, Marks, said, Story, Then } from '../kit';
import { Jailed, Noise, Talk } from '../results';

// ---------------------------------------------------------------- who is at the table

const ours = (w: Ctx['w'], p: Person) => p.outfitId !== null && p.outfitId === me(w).outfitId, blood = (w: Ctx['w'], p: Person) => !!kinWord(w, me(w), p) || p.houseId === me(w).houseId;
const pupil = (w: Ctx['w'], p: Person | undefined): p is Person => isAlive(p) && age(w, p) >= 6 && age(w, p) < 16 && p.outfitId === null && free(w, p);
const small = (w: Ctx['w'], p: Person) => p.children.map((id) => w.people[id]).filter((q) => isAlive(q) && age(w, q) < 18);
const school = (c: Ctx) => { const m = dateOf(c.w.day).m; return m >= 8 || m <= 4; };
/** Whoever's at the head of it: the one over him, or if there's nobody over him, the first of the ones under. */
const head = (c: Ctx): Person | undefined => { const { w } = c, y = me(w), o = mine(w); return capoOf(w, y) ?? bossOf(w, y) ?? (o && members(w, o).filter((p) => p.id !== y.id && free(w, p)).sort((a, b) => rankValue(b.rank) - rankValue(a.rank) || b.standing - a.standing)[0]); };
const mate = (...not: string[]) => (p: Person, c: Ctx, so: Cast) => ours(c.w, p) && notIn(...not)(p, c, so);
const never = (what: string) => (s: Stage) => !s.holds(said(what));

// ---------------------------------------------------------------- what he tells them

const theirs = (s: Stage): Investigation | undefined => { const o = mine(s.w); return o && casesAgainst(s.w, o.id).find((q) => q.agency === 'federal'); };
/** He's gone, with two marshals, and it's all been written down. */
function talks(s: Stage) {
  const { w, c } = s, f = s.p('friend'), o = mine(w), y = s.you; if (!isAlive(f) || !o) return;
  const inv = theirs(s) ?? openCase(c, 'federal', o, `what ${f.first} ${f.last} has said`);
  if (inv) {
    addEvidence(inv, 'informant', y.id, 9, w.day, 'what was said about the night of the ice house', f.id); addEvidence(inv, 'informant', y.id, 1, w.day, 'what was said about a goat', f.id); if (!inv.targets.includes(y.id)) inv.targets.push(y.id);
    for (const [k, n] of [['top', 5], ['payer', 3], ['teller', 3]] as const) { const p = s.p(k); if (isAlive(p)) addEvidence(inv, 'informant', p.id, n, w.day, 'what was said over eleven years of suppers', f.id); }
  }
  for (const q of members(w, o)) if (q.id !== f.id && q.id !== y.id && q.tier === 'full') remember(w, q.id, f.id, { kind: 'betrayal', act: 'informed', w: q.rank === 'boss' ? 30 : 14 });
  f.away = { since: w.day, until: w.day + 400, why: 'the marshals' };
}
/** How much of what he said is worth anything now. */
const worth = (keeps: number) => (s: Stage) => { const inv = theirs(s), f = s.p('friend'); for (const e of inv?.evidence ?? []) if (e.source === f?.id) { e.w = Math.round(e.w * keeps); if (!e.w) e.lost = true; } if (inv && !keeps && !inv.evidence.some((e) => !e.lost)) closeCase(s.c, inv, 'The only witness turned out to be the one who did it.', false); };
/** Everybody at home goes with him, a long way, and for good. */
function leaves(s: Stage) {
  const { w } = s, f = s.p('friend'); if (!isAlive(f)) return; leaveLife(s.c, f);
  for (const p of [f, P(w, f.spouse), ...small(w, f)]) if (isAlive(p) && free(w, p)) p.away = { since: w.day, until: w.day + 40 * 365, why: 'a long way away' };
}
const gone: Does[] = [new Deed('marshals', 12), new Then('phone', [330, 380])];

/** The court has finished with him, one way or another: what was said against him isn't held over for another day. */
function tried(s: Stage) {
  const inv = theirs(s), f = s.p('friend'); if (!inv) return;
  for (const e of inv.evidence) if (e.source === f?.id && e.against === s.you.id) e.lost = true;
  inv.targets = inv.targets.filter((id) => id !== s.you.id);
}
/** Eight months, and `served`, so that the chapter a year on knows where he has been. */
const time: Does[] = [tried, new Marks('served', 'yes'), (s) => jail(s.c, s.you, 0.65, 'the fire at the ice house')];
/** What he did about the front page is some use to him in the courtroom: a lawyer, a light in a window, or two people in the row behind. */
const helped = (s: Stage) => s.x.lawyer === 'yes' || s.x.hotel === 'yes' || s.x.front === 'go';
const HELP = `[lawyer:yes? Your lawyer takes the jury through the can of paraffin with the ruler.|][hotel:yes? {friend.He} saw you under that window, and on the stand {friend.he} isn't sure who held the can.|][front:go? {teller} and {payer} have sat behind you every day, and the jury has had to look at them.|]`;

// ---------------------------------------------------------------- the words that are the same whichever way he comes to it

const PROMISED = `A house, says {friend}. A name. There's a school in the next street, if {friend.his} people ever come. Your lawyer asks if {friend.he} has seen the school, and gets a laugh. {friend.He} has. {friend.He} went round it with the principal. {friend.He} had wanted to know which room it'd be.`;
const SAT = `"Sat beside {friend.him} where?" says the judge. "On Thursdays," says {friend}, before you can, and you're both told to wait for the question. {friend.He} does all nineteen by the Friday. When {friend.he} gets to the end {friend.he} looks round for {friend.his} hat, on the side that you'd have been sitting.`;

/** What the other one says over the soup. It's all there, for each of the three. */
const ASKS = `{other.name} asks {friend.him} how {friend.his} {kid.son} {kid} is getting on at school. {other.He} has even got the room right, which is nine [why:kind? , and wants to know if the cough's gone|] [why:told? , and then {other.he} looks across at {top}|] [why:saw? . It must be handy, {other.he} says, for anybody going downtown of a Tuesday|].`;
const LEAVE = {
  friend: { say: `Walk out with {friend}, who left the soup.`, hint: `"It was the salt," {friend.he} says.`, does: [new Marks('noticed', 'yes'), new Marks('came', 'early'), new Learns('you', 'cunning', 0.4), new Then('kitchen', [2, 3])], ends: `{friend.He} doesn't want to be walked. You say that you wanted the air. {friend.He} talks about a boiler as far as the corner, and at the corner {friend.he} looks up at {friend.his} own window before {friend.he} looks for {friend.his} key. You're told not to come up. You go home. On the Saturday you go round.` },
  payer: { say: `Walk out with {payer}, who paid.`, hint: `{payer.He} has never paid for anything. It might be good news.`, does: [new Marks('noticed', 'yes'), new Marks('came', 'late'), new Then('kitchen', [9, 14])], ends: `It wasn't {payer.his} money. You've got that out of {payer.him} by the second lamp post. {friend} gave it to {payer.him} in the passage, folded small, and said to say that it was {payer.theirs}. "{friend.He} wanted to stand everybody a supper, and no fuss," says {payer}. "Is somebody dying?" You think about it for a week. Then you go round.` },
  teller: { say: `Walk out with {teller}, who told the one about the goat.`, hint: `{teller.He} has told it forty times, and it has never gone like that.`, does: [new Marks('noticed', 'yes'), new Marks('came', 'late'), new Then('kitchen', [9, 14])], ends: `"That wasn't me," says {teller}. "I left the gap. I always leave the gap. I counted three, and {friend.he} was looking at {other}'s hands." {teller.He} does the goat again, there on the pavement, to show that it can be done, and somebody opens a window. You think about it for a week. Then you go round to {friend}'s.` },
  other: { say: `Walk out with {other}, who asks after everybody.`, hint: `You've known {other.him} for years, and {other.he}'s only lately taken it up.`, does: [new Marks('noticed', 'yes'), new Marks('came', 'seen'), new Then('kitchen', [2, 4])], goes: [
    { when: 'why:kind', does: [new Marks('knows', 'yes')], ends: `"You told us to," says {other}. "Last winter. You stood up." {other.He} has a list in {other.his} wallet of everybody's children, because {other.he} can't keep them straight, and {friend}'s has a room and a cough on it. {other.He}'s pleased that somebody has asked. Behind you {friend} has come out, seen the two of you with your heads together, and gone home the other way.` },
    { when: 'why:told', ends: `"I was only asking," says {other}. {other.He} says it past you, to where {top} is being helped into a coat. You talk about the fights. When you look round, {friend} has come out, seen the two of you with your heads together, and gone home the other way.` },
    { ends: `"Ask {friend.him} about pie," says {other}, and thinks that it's funny, and won't say why. {other.He} talks about the fights as far as the corner. When you look round, {friend} has come out, seen the two of you with your heads together, and gone home the other way.` } ] },
  home: { say: `Go home. It was a good evening.`, hint: `You've had the veal, and it's late.`, does: [new Marks('noticed', 'no'), new Then('page', [26, 45])], ends: `{friend} holds the door for everybody. {friend.He} holds it for so long that the waiter has to ask if {friend.he}'s coming or going.` },
};
const WHAT = `The arm that nobody talks about is as smooth as a candle. "I went back for the can," {friend.he} says, when {friend.he} sees you looking. [many:yes? There are small coats on the backs of the chairs, buttoned up, with the shoes underneath.|There's a small coat on the back of a chair, buttoned up, with the shoes underneath.]\n\n"It isn't prison," says {friend}. "I've done prison. It's {other}." Four times in a month. How's {kid}? How's {kid} getting on? "Room nine, {other.he} says. I had to go and ask {kid}. I didn't know it was room nine." [why:kind? And had the cough gone, {other.he} wants to know. "What's it to {other} if {kid.he} coughs?"|] [why:told? {friend.He} looks at the window. "And then {other.he} turned round to {top}. Did you see that?"|] [why:saw? {friend.He} moves the salt. "Handy of a Tuesday, {other.he} says," and {friend.he} doesn't go on.|]\n\nIn the sugar tin there's a card with a telephone number on it. Somebody in a very good overcoat gave it to {friend.him}. {friend.He} hasn't rung it. [came:late? {friend.He} has been as far as the box on the corner, with the nickel.|You're told that twice.]`;
/** What was in the drawer at home, for somebody who's been decent. */
const BOOK = `On the Saturday there's a school exercise book under your door. It says "Room nine" on the front. Halfway through the sums {friend} has written it all down in pencil, the way that {friend.he} told it before anybody helped {friend.him}. The ice house is {friend.theirs}. So is the goat.`;
/** Where everybody is by the next year, on account of what was done about it. */
const NOW = `[now:calm? {other} is across the table, asking {payer} about a tooth.|][now:supper? {other} is on {friend.his} other side with the list, which goes over the page now.|][now:name? {top} asks you every week how {friend} is, with {friend} sitting there.|][now:chair? {friend} has the seat by the kitchen door, and gets hit by it. {other} has the wall, and the view.|][now:hat? {other} sits at the far end these days, and only talks about the weather, and is careful what {other.he} says about that.|][now:city? {other} has sent a card from the lake, with a fish on it. It's to everybody. Nobody has put it up.|][now:dead? There's a gap across the table, where people put their hats. {friend} makes sure that you're served first. {friend.He} has never said a word about it.|][now:cant? {other} is across the table, as always. {friend.He} passes {other.him} the salt before {other.he} has asked.|][now:gap? There's a gap across the table where {other} used to sit, and {friend} has never asked about it.|]`;

export const BESIDE = new Story('v2_beside', {
  name: 'The man who sat beside you', about: 'The first one to talk was at your table for eleven years, and had stopped finishing the soup.',
  years: [1959, 1970], rests: 60, weight: 1.2, first: 'supper', needs: ['an outfit'],
  cast: {
    term: new Only(school),
    friend: new PersonPart({ life: true, age: [30, 64], also: (p, { w }) => ours(w, p) && !blood(w, p) && p.rank !== 'boss' && p.rank !== 'underboss' && isAlive(P(w, p.spouse)) && free(w, P(w, p.spouse)) && P(w, p.spouse)!.outfitId === null && !blood(w, P(w, p.spouse)!) && small(w, p).some((q) => pupil(w, q)), better: (p) => (p.rank === 'associate' ? 1 : 2) }),
    wife: new Close([RING.mate], { to: 'friend', never: [] }),
    kid: new Close([RING.children], { to: 'friend', age: [6, 15], never: [], also: (p, { w }) => pupil(w, p) }),
    top: new PersonPart({ life: true, also: (p, c, so) => p.id === head(c)?.id && notIn('friend')(p, c, so) }),
    // somebody that he could send away, if he had to
    other: new PersonPart({ life: true, age: [24, 66], also: (p, c, so) => mate('friend', 'top')(p, c, so) && !blood(c.w, p) && rankValue(p.rank) <= Math.max(rankValue(me(c.w).rank), rankValue('soldier')) && !kinWord(c.w, c.w.people[Number(so.friend)], p) }),
    payer: new PersonPart({ life: true, also: (p, c, so) => !blood(c.w, p) && mate('friend', 'top', 'other')(p, c, so), better: (p) => (p.traits.includes('greedy') ? 6 : p.traits.includes('generous') ? 0.1 : 1) }),
    teller: new PersonPart({ life: true, also: (p, c, so) => !blood(c.w, p) && mate('friend', 'top', 'other', 'payer')(p, c, so) }),
    why: new ReasonPart(['kind', 'told', 'saw']),
  },
  later: {
    shop: new PersonPart({ life: false, age: [28, 78], roles: ['baker', 'shopkeeper'], optional: true }), teacher: new PersonPart({ life: false, age: [24, 66], roles: ['teacher'], optional: true }),
    sitter: new PersonPart({ life: true, age: [18, 40], optional: true, also: (p, c, so) => mate('friend', 'top', 'other', 'payer', 'teller')(p, c, so) && p.first !== c.w.people[Number(so.friend)].first }),
    mine: new Close([RING.children], { age: [6, 15], optional: true, never: [], also: (p, { w }) => pupil(w, p) }),
    car: sum(420), law: sum(700), fine: sum(150),
    long: new NotePart(({ w }) => (age(w, me(w)) >= 31 ? 'yes' : 'no')), many: new NotePart(({ w }, so) => (small(w, w.people[Number(so.friend)]).length > 1 ? 'yes' : 'no')),
    now: new NotePart((c, so) => (so.how === 'dead' || so.how === 'city' ? so.how : free(c.w, c.w.people[Number(so.other)]) ? so.how ?? 'calm' : 'gap')), asks: new NotePart((c, so) => (so.mine !== undefined && isAlive(c.w.people[Number(so.mine)]) && school(c) ? 'child' : 'window')),
    friend_man: new NotePart(({ w }, so) => (w.people[Number(so.friend)]?.sex === 'm' ? 'yes' : 'no')),
    seat: new NotePart(({ w }) => ({ boss: 'one', underboss: 'two', consigliere: 'three' } as Record<string, string>)[me(w).rank] ?? 'five'), knew: new ReasonPart(['yes', 'no']),
  },
  doors: {
    ask: (s) => (s.x.knows === 'yes' ? 'proof' : 'ask'),
    page: (s) => (free(s.w, s.p('friend')) ? 'page' : ''),
    queue: (s) => (isAlive(s.p('friend')) ? 'queue' : ''), hall: (s) => (isAlive(s.p('friend')) ? 'hall' : ''),
  },
  deeds: { marshals: (s) => { const f = s.p('friend'); if (isAlive(f)) { f.away = undefined; witnessProtection(s.c, f); } } },
  chapters: {
    supper: {
      stamp: 'THE USUAL TABLE', art: 'table', mood: 'warm', size: 0.5, with: ['friend', 'other'],
      title: 'The goat',
      words: [
        `It's Thursday, and {teller.name} is telling the one about the goat. {teller.He} wasn't there. Nobody was, except {friend.name}, who took a truck from behind the rail yard for the radios, and there weren't any radios. {friend.He} had to walk it home. At four in the morning a patrolman asked if it was {friend.his} goat. "I never saw him before in my life," said {friend}.\n\nThat's where the goat comes in, and {friend} always does the goat. Tonight there's a hole where it ought to be, so {teller} does it, and it sounds like a door. {top.name}, at the head of the table, laughs anyway.\n\n{friend} has sat [long:yes? beside you for eleven years|in that chair for eleven years, and beside you since they gave you one], with {friend.his} jacket on in all weathers, because of what the ice house did to {friend.his} left arm. {friend.He} sent back for more bread to go with the bean soup, and hasn't touched either. ${ASKS} You're glad to hear it. You'd made a speech about that, last winter: all these Thursdays, you'd said, and nobody knows the names of each other's children.\n\nThen the bill comes, and {payer.name}, who's been in the washroom for every bill since the war, puts a hand flat on top of it.`,
        `"So the patrolman says, 'Is that your goat?'" says {teller.name}, and stops, and waits.\n\nEverybody at the table knows it. {friend.name} once took a truck that was supposed to be full of radios, and walked home with what was in it. "I never saw him before in my life," {friend.he} told the patrolman, and then the goat spoke up. {friend} always does the goat. {friend.He} has done it on Thursdays for eleven years[long:yes? , in the chair beside yours|]. Tonight {friend.he}'s looking at {friend.his} soup, so {payer.name} does it, and people are kind about it.\n\nIt's hot. {top.name} has {top.his} collar undone, and {friend}'s the only one with a jacket on, on account of the left arm and the ice house, which nobody brings up. ${ASKS} You told them all last winter that they ought to take more interest in each other's families, and here they are, taking it.\n\nThe bean soup goes back as it came. The waiter asks if it was the salt. And when somebody calls for the bill it's been paid, and {payer}, who once borrowed the money for a tip, says that it's nothing, it's nothing.`,
      ],
      answers: { soup: LEAVE.friend, bill: LEAVE.payer, goat: LEAVE.teller, asked: LEAVE.other, home: LEAVE.home },
    },

    // -------------------------------------------------------------- he was looking
    kitchen: {
      stamp: 'A KITCHEN', art: 'door', mood: 'dark', size: 0.8, title: 'Room nine', with: ['friend', 'other', 'kid'],
      words: [
        ['came:seen', `{friend} opens it on the chain. "You went off with {other}," {friend.he} says, and you can hear {friend.him} breathing while {friend.he} thinks about it. Then the chain comes off. There's no light on in the kitchen, and {friend.he}'s in {friend.his} shirt. ${WHAT}`],
        `{friend} is sitting in the kitchen with the light off, in {friend.his} shirt. ${WHAT}`,
      ],
      answers: {
        week: { say: `"Give me a week."`, hint: `You'd have to find out why {other} asks. {friend} would have to sit still that long.`, does: [new Then('ask', [1, 3])], ends: `"A week," says {friend}. {friend.He} undoes the top button of a very small coat, and then {friend.he} does it up again.` },
        tuesday: { say: `"What happens on a Tuesday?"`, if: 'why:saw', hint: `{friend.He} hoped that you hadn't been listening.`, does: [new Marks('knows', 'yes'), new Then('ask', [1, 2])], ends: `{friend} gets up and runs the tap for a while, though {friend.he} hasn't got a glass. "Come back tomorrow," {friend.he} says. "Let me think how to put it."` },
        calm: { say: `"Nobody at that table would hurt a child."`, hint: `It's what {friend.he} wants to hear. You'd better be right.`, goes: [
          { when: 'why:kind', does: [new Marks('how', 'calm'), new Bond('friend', 'v2_beside_calm', 18), new Name('honour', 3), new Then('thursday', [210, 300])], ends: `{friend.He} looks at you until you'd like to look somewhere else. Then {friend.he} gets up and puts the light on, and the two of you hang everything back up in the hall. The card stays in the sugar tin. {friend.He} says that it keeps the ants off.` },
          { when: 'why:told', does: [new Then('page', [16, 30])], ends: `{friend.He} puts the shoes away, to please you. On the Monday {other} asks {friend.him} how {kid} likes the new seat by the window. {friend} hadn't heard about any new seat.` },
          { does: [new Then('page', [16, 30])], ends: `"You don't know what {other.he}'s seen," says {friend}. You ask what there was to see. "Nothing," {friend.he} says. "Nothing. It's late." {friend.He} thanks you for coming, twice, and puts the chain on behind you.` } ] },
        card: { say: `Ask {friend.him} for the card.`, hint: `{friend.He}'d give it to you. {friend.He} has had it out so often that it's gone soft.`, does: [new Marks('card', 'yes'), new Dread('friend', 'v2_beside_card', 6), new Then('ask', [1, 3])], ends: `{friend.He} blows the sugar off it and hands it over, and you put it in your pocket. "It's a very easy number," says {friend}. "I wish it wasn't." You say that you'll find out about {other}, and you hear the chain go on again.` },
      },
    },
    ask: {
      stamp: 'THE BACK OF THE CLUB', art: 'table', mood: 'tense', size: 0.5, with: ['friend', 'other', 'top'], meets: ['teacher'],
      title: [[said('ask:top'), '{top} would like to know as well'], 'The other end of a polite question'],
      words: [
        [said('ask:top'), `It wasn't {top}. {top.He} has asked you twice since what made you think that it might have been, and has started looking down the table on Thursdays, one face at a time, the way that people look at melons.\n\n{other} still hasn't done anything but ask how a child is. {friend} still has [many:yes? the coats|the coat] out.`],
        `{other} is at the card table, and winning. The door to the back is open, and {top}'s in there with the paper. Nobody has done anything to anybody. Somebody has asked four times how a child is getting on.\n\nThere's more than one way to find out why, and most of them have a person at the other end who'd know afterwards that you'd been worrying.`,
      ],
      answers: {
        other: { say: `Sit down, and ask {other} why.`, if: never('supper:asked'), hint: `{other.He}'d know by the end of the sentence whose kitchen you'd been in.`, does: [new Marks('knows', 'yes')], goes: [
          { when: 'why:kind', does: [new Then('proof', [1, 2])], ends: `"You told us to," says {other}. "Last winter. You stood up." {other.He} puts down three queens to get at {other.his} wallet. There's a list in it of everybody's children, in very small writing, because {other.he} can't keep them straight. {friend}'s says "nine", and "cough", and the cough has been crossed out.` },
          { when: 'why:told', does: [new Marks('warned', 'yes'), new Then('proof', [1, 2])], ends: `"I was told to take an interest," says {other}. You ask who by. {other} deals you a hand that you hadn't asked for. Through the open door {top} has got to the end of a page of the newspaper, and hasn't turned it.` },
          { does: [new Then('proof', [1, 2])], ends: `"There's a place does pie, opposite the federal building," says {other}. "I have it Tuesdays. Five weeks ago I look up, and who's coming down those steps but {friend}, with a hat pulled over {friend.his} ears?" {other.He} hasn't told a soul. {other.He} only wanted {friend} to know that somebody had been eating pie.` } ] },
        school: { say: `Go and stand outside the school at three.`, hint: `You'd see who comes. You'd also be somebody standing outside a school.`, does: [new Marks('knows', 'yes'), new Marks('seen', 'yes'), new Slight('teacher', 'v2_beside_railings', 4), new Learns('you', 'cunning', 0.4)], goes: [
          { when: 'why:kind', does: [new Then('proof', [1, 2])], ends: `{other} is there, on the other side of the road, by accident, with a bag of oranges. {kid} coughs, and is given one. {other.He} sees you and goes red. "You said," says {other}. [teacher? {teacher.name}, who has room nine, has been watching you both through the glass, and has written something down.|A person with a whistle has been watching you both, and has written something down.]` },
          { when: 'why:told', does: [new Then('proof', [1, 2])], ends: `{other} is parked across the road with the engine running. When the bell goes {other.he} writes the time on a pad, and then looks up {other.his} own sleeve at {other.his} watch, and corrects it. It's {top}'s car. [teacher? {teacher.name}, who has room nine, comes out and asks if {teacher.he} can help you.|A person with a whistle comes over and asks if you're anybody's uncle.]` },
          { does: [new Then('proof', [1, 2])], ends: `Nobody comes. [teacher? {teacher.name}, who has room nine, asks if {teacher.he} can help you.|A person with a whistle asks if you're anybody's uncle.] You go downtown for your tram, and pass the federal building, and there's {other} in the window opposite, with a slice of pie. It's Tuesday. From that stool you can count the steps.` } ] },
        top: { say: `Ask {top} if it came from {top.him}.`, if: never('ask:top'), hint: `If it didn't, {top.he}'d want to know what you were worrying about.`, does: [new Marks('warned', 'yes')], goes: [
          { when: 'why:told', does: [new Marks('knows', 'yes'), new Then('proof', [1, 2])], ends: `"Somebody wasn't eating," says {top}. "I like to know why people aren't eating." {top.He} folds the paper into four. {other} had only been asked to mention the family, that was all, so that {friend} would remember having one. "Is there a reason that you ask?" says {top}.` },
          { does: [new Then('ask', [1, 2])], ends: `"No," says {top}. "Should it have?" It's said very pleasantly. {top.He} tears the edge off the newspaper, and you don't see what {top.he} writes on it, only that it isn't long.` } ] },
        think: { say: `Go home, and go over the supper again.`, hint: `You were there. Nobody need ever know that you'd wondered.`, does: [new Then('think', [0, 1])], ends: `You take off your shoes on the landing, and lie down in the dark with the whole table and a goat.` },
      },
    },
    think: {
      stamp: 'FOUR IN THE MORNING', art: 'door', mood: 'dark', size: 0.4, title: 'What was it that {other} said?', with: ['friend', 'other', 'top'],
      words: `You can do the whole of it if you lie still: the bread, the bill, the arm, whoever it was that did the goat. {other} asked how {kid} was getting on, and there was a room in it, and there was something else. It was only a few words. Everybody was laughing.\n\n{other.He} meant one of three things by it. You could be round at {friend}'s by breakfast and say which.`,
      answers: {
        kind: { say: `{other} was only being kind.`, hint: `You'd told them all to be. Was there anything in it that wasn't about {kid}?`, goes: [
          { when: 'why:kind', does: [new Marks('knows', 'yes'), new Learns('you', 'cunning', 1), new Then('proof', [0, 1])], ends: `It was the cough. Nobody who wanted to frighten a person would ask if the cough had gone. You get up and have some milk.` },
          { does: [new Then('page', [16, 28])], ends: `You tell {friend} that it was only good manners. {friend.He} wants to believe it, and hangs up [many:yes? the coats|the coat] while you're there. On the Monday {other} asks how {kid} likes room nine. On the Tuesday somebody looks in the sugar tin, and it's all sugar.` } ] },
        told: { say: `Somebody had told {other.him} to ask.`, hint: `There was a look that went across the table. Or there wasn't.`, goes: [
          { when: 'why:told', does: [new Marks('knows', 'yes'), new Learns('you', 'cunning', 1), new Then('proof', [0, 1])], ends: `It was the look. {other} had asked the question, and then turned to {top} like a child who has said a poem. You lie there until it's light.` },
          { does: [new Then('page', [14, 24])], ends: `You go to {top}, and ask {top.him} to call it off. {top} says that {top.he}'d be glad to, and what is it? You've seldom seen anybody so interested. By dark there are two people in a car outside {friend}'s who weren't there the night before, and in the morning {wife} is on your step to say that {friend}'s side of the bed is cold, and the good coat has gone.` } ] },
        saw: { say: `{other} had seen {friend} somewhere.`, hint: `Was there a day of the week in it?`, goes: [
          { when: 'why:saw', does: [new Marks('knows', 'yes'), new Learns('you', 'cunning', 1), new Then('proof', [0, 1])], ends: `It was the Tuesday. Nobody's child goes downtown of a Tuesday. You think of what there is downtown, and you've got as far as the steps when the milk comes.` },
          { does: [new Then('page', [14, 24])], ends: `You ask {friend} where it is that {other} might have seen {friend.him}. {friend} puts down the cup. "So it's you as well," {friend.he} says.` } ] },
      },
    },
    proof: {
      stamp: 'THE SAME KITCHEN', art: 'door', mood: 'tense', size: 0.8, with: ['friend', 'other', 'top', 'kid', 'wife'],
      title: [['why:kind', 'It was only manners'], ['why:told', 'Somebody wasn\'t eating'], 'Number forty-one'],
      words: [
        ['why:kind', `There's nothing in it. {other} asked because you'd told everybody to. You've said so to {friend}, with the light on this time, and {friend.he} has listened to all of it.\n\n"That's just what somebody would say," says {friend}. [seen:yes? The school has telephoned {wife}, about a person who was standing outside. "That was you," {friend.he} says.|"What would you say, if you were {other}?"] [warned:yes? And {top} has asked {friend.him}, out of nowhere, if everything's all right.|]\n\n{friend.He} can't sleep. {friend.He} knows that it's stupid. As long as {other} is at that table, asking, the card stays in {friend.his} head where nobody can take it away. "Do something about {other}," {friend.he} says. "Then I'll know."`],
        ['why:told', `{top} saw that somebody wasn't eating, and told {other} to mention the children. It was only to be mentioned. You've told {friend} that much, and watched {friend.him} go and see that the window was shut.\n\n"Mentioned," {friend.he} says. [seen:yes? {wife} has come in, and says that the school has telephoned, about a person who was standing outside. It was you. Nobody can think of anything to add to that.|{wife} has come in, and stands behind {friend.his} chair with her coat on.]\n\n{friend.He} can't do anything about {top}, and nor can you. But it was {other} who said it, and {other.he} said it smiling. "I can't sit across from that," says {friend}. "You choose. It's {other} at that table, or me."`],
        `{friend.He} tells you with {friend.his} back to you. Five weeks ago, on a Tuesday, {friend.he} went up the steps of the federal building and took a number. It was forty-one. {friend.He} sat under the clock with it. At thirty-eight {friend.he} put on {friend.his} hat and went home, and never said a word to anybody.\n\n{other} was across the street with a piece of pie. {other.He} has been asking after {kid} ever since, so that {friend} should know that somebody knew.\n\n"I never said a word," {friend} says again. [seen:yes? "And then you go and stand outside the school."|"But {other.he}'s only got to say Tuesday."] [warned:yes? {top} has asked {friend.him} how {friend.he} is, too, and never has before.|] The card's on the table. "Which of us do you want to keep?"`,
      ],
      answers: {
        supper: { say: `Ask them both to your own table, with the children.`, if: 'why:kind', hint: `{friend} would have to sit across from {other} and eat. It goes by how well people behave in front of you.`, goes: [
          { odds: by('presence', 0.35), does: [new Marks('how', 'supper'), new Bond('friend', 'v2_beside_supper', 24), new Bond('other', 'v2_beside_supper', 12), new Name('generosity', 4), new Then('thursday', [210, 300])], ends: `{other} has brought the list, and reads from it. {kid} says that it isn't nine, it's nine A. {other} writes that down. Nobody speaks for a time, and then {kid} asks if it's true about the goat, and does it, very badly, and {friend}'s head comes up. "From the chest," says {friend}. "From the chest."` },
          { does: [new Slight('friend', 'v2_beside_river', 10), new Then('page', [10, 20])], ends: `It goes well until the chicken. Then {other}, who's been trying to think of something nice, asks {kid} if {kid.he} walks home by the river. {friend} gets up and does {kid}'s coat, and does it up wrong, and they go down the stairs without waiting for {wife}.` } ] },
        name: { say: `Go to {top}, and put your own name on {friend}.`, if: 'why:told', hint: `If {friend.he} ever talked, it'd be you that they came to. {top} doesn't write those down, and doesn't lose them.`, does: [new Marks('how', 'name'), new Bond('friend', 'v2_beside_name', 30), new Esteem('top', 'v2_beside_answer', 8), new Slight('other', 'v2_beside_turned', 5), new Standing(-4), new Name('honour', 8), new Then('thursday', [210, 300])], ends: `{top} hears you out with a napkin on. "Yours," says {top}. "All right. Then you're the one who asks after the child." {other} was told that evening to take up something else, and took up pigeons.` },
        chair: { say: `Ask {other} what it'd take to forget a Tuesday.`, if: 'why:saw', hint: `{other.He} knows what {other.he}'s got. {other.He}'d want something that people could see.`, does: [new Marks('how', 'chair'), new Rises('other', 6), new Esteem('other', 'v2_beside_wall', 8), new Bond('friend', 'v2_beside_tuesday', 20), new Name('honour', -3), new Then('thursday', [210, 300])], ends: `It isn't money. It's {friend}'s chair, the one with its back to the wall, where you can see who comes in. {friend} has the one by the kitchen door now, and gets hit by it. The soup's hotter there, {friend.he} says. {friend.He} says it every week.` },
        hat: { say: `Have {other} come to this door and say sorry.`, if: '!why:told', hint: `With {other.his} hat off, in front of {kid}. {kid} would forget it in a week. {other} wouldn't.`, does: [new Marks('how', 'hat'), new Bond('friend', 'v2_beside_hat', 18), new Shame('other', 'v2_beside_hat', 13), new Name('menace', 3), new Then('thursday', [210, 300])], ends: [['why:kind', `{other} stands on the mat with {other.his} hat in {other.his} hands and says that {other.he}'s sorry, and does it well, for somebody who hasn't done anything. {kid} says that it's all right, and asks {other.him} what for. {other} looks at you. On the way down {other.he} drops a piece of paper into the ash bin, with a great many names on it.`], `{other} stands on the mat with {other.his} hat in {other.his} hands and says that {other.he}'s sorry for being so curious. {kid} says that it's all right. {friend} waits until {kid}'s out of the room. "And Tuesday?" {friend.he} says. "What Tuesday?" says {other}. "I was at home." That's the bargain, and they both keep to it.`] },
        city: { say: `Get {other} sent to another city.`, if: 'why:told', hint: `{top} would have to agree to it, and would know who'd asked, and for whom.`, does: [new Marks('how', 'city'), new Bond('friend', 'v2_beside_city', 20), new Slight('top', 'v2_beside_whose', 10), new Slight('other', 'v2_beside_sent', 16), new Standing(-3), (s) => { const p = s.p('other'); if (isAlive(p)) p.away = { since: s.w.day, until: s.w.day + 900, why: 'looking after things by the lake' }; }, new Then('thursday', [210, 300])], ends: `They've found {other.him} something by the lake, counting trucks. {other.He} shakes hands with everybody, and gives {friend} a bag of oranges for {kid}. {friend} carries it home at arm's length, and {wife} cuts one open to see. It's an orange.` },
        dead: { say: `See to it that {other} never asks anybody anything.`, hint: `{friend} would be safe. {friend.He}'d also know, every Thursday, what you do about things.`, does: [new Marks('how', 'dead'), new Marks('pocket', 'yes'), (s) => { const p = s.p('other'); if (isAlive(p)) murder(s.c, s.you, p, { place: 'on the stairs at home' }); }, new Bond('friend', 'v2_beside_dead', 10), new Dread('friend', 'v2_beside_dead', 34), new Name('honour', -10), new Then('thursday', [210, 300])], ends: [['why:kind', `It was on the stairs, on the Wednesday. There was a pencil box in {other}'s coat, done up in shop paper. It had {kid}'s name on it, and the room.`], ['why:told', `It was on the stairs, on the Wednesday. In {other}'s coat there was a pad with nothing on it but times: ten to nine, five past three, ten to nine. Yours was the last thing that {other.he} said. {other.He} said it like a question.`], `It was on the stairs, on the Wednesday. In {other}'s coat there was a card from the place that does the pie. They punch a hole in it for every slice, and the next one would have been free.`] },
        cant: { say: `"I can't give you {other}."`, hint: `It'd be the truth. {friend.He} has been told a good many other things this month.`, goes: [
          { odds: (s) => by('presence', 0.3)(s) + Math.max(0, s.you.rep.honour) * 0.004 - (s.x.seen === 'yes' ? 0.15 : 0) - (s.x.warned === 'yes' ? 0.12 : 0) - (s.x.card === 'yes' ? 0.08 : 0), does: [new Marks('how', 'cant'), new Bond('friend', 'v2_beside_straight', 24), new Name('honour', 8), new Then('thursday', [210, 300])], ends: `"No," says {friend}. {friend.He} thinks about it with {friend.his} hand flat on the sugar tin. "That's the first thing that anybody's told me in a month that I haven't had to hold up to the light." Then {friend.he} asks {wife} if there's any of the soup, and eats it standing up.` },
          { does: [new Marks('straight', 'yes'), new Name('honour', 6), new Then('page', [8, 16])], ends: `"No," says {friend}. "I didn't think that you could." {friend.He} shakes hands with you at the door, which {friend.he} has never done, and holds on to it, and straightens your collar with the other one.` } ] },
        car: { say: `Give them a car, and until the morning.`, cost: 'car', booked: 'a car, and what was in the glove box', hint: `{top} would ask if you'd seen them. You'd be saying no to that for some time.`, does: [new Marks('how', 'car'), new Bond('friend', 'v2_beside_car', 34), new Bond('wife', 'v2_beside_car', 20), new Slight('top', 'v2_beside_asked', 8), new Name('honour', 4), leaves, new Written('{friend.name} has left the city, and took the children and the good saucepan.', 'friend', { public: true }), new Then('phone', [340, 380])], ends: `They're ready before the engine's warm. {kid} has a birdcage with no bird in it. {friend} puts the card in your hand and shuts your fingers on it. In the morning there's a bowl in the sink, washed, and by noon {top} has asked you if you know anything about that. You say what {friend} told the patrolman.` },
      },
    },
    // ten months later: he's quite safe, and he takes an interest
    thursday: {
      stamp: 'THE USUAL TABLE', art: 'table', mood: 'warm', size: 0.6, with: ['friend'], meets: ['mine'],
      title: [['asks:child', 'Room eleven'], 'The window at the back'],
      words: `{friend} finishes {friend.his} soup now. {friend.He} goes round the bowl with the bread, and tips it to show you.\n\n${NOW}\n\n{teller} has got as far as the patrolman, and leaves the gap, and {friend} does the goat. It's so good that a woman at the next table looks under her chair. {payer} goes to the washroom, and comes back when the bill's been paid.\n\nThen, while people are finding their hats, {friend} leans over. [asks:child? "How's {mine} getting on?" {friend.he} says. "Room eleven, isn't it?"|"Did you ever get that window seen to?" {friend.he} says. "The one at the back, that doesn't shut?"]\n\nYou hadn't told {friend.him} [asks:child? which room|about any window]. You hadn't told anybody.`,
      answers: {
        well: { say: [['asks:child', `"{mine.He}'s getting on very well."`], `"I'll see to it."`], hint: `It's a kind thing to ask.`, does: [new Bond('friend', 'v2_beside_asked_after', 8), new Learns('you', 'discretion', 0.5)], ends: `"Good," says {friend}. "That's good." {friend.He} squeezes your arm and goes for {friend.his} coat. The waiter has come for the plates. He wants to know if there was something the matter with your soup.` },
        how: { say: `"Who told you that?"`, hint: `It would come out sharper than you meant it to.`, does: [new Slight('friend', 'v2_beside_who', 6), new Learns('you', 'cunning', 0.5)], ends: `"Nobody," says {friend}. "[asks:child?I asked about.|I went round the back and looked.]" {friend.He}'s pleased with it. "You said that we ought to." Then {friend.he} has another look at your face, and at what you've left in the bowl, and stops smiling, and sits down again. "Oh," {friend.he} says. "No. No, listen."` },
        home: { say: `Say that it's late, and get your coat.`, hint: `You'd want to see for yourself that everything's all right.`, does: [new Learns('you', 'discretion', 0.5), new Written('{you.name} was seen running for a tram on a Thursday, with half of a supper left behind.', 'friend')], ends: [['asks:child', `You're home in nine minutes. {mine}'s asleep, with one foot out. You sit down on the chair, on top of whatever's on it, and you've still got your hat on when it gets light.`], `You're home in nine minutes, and go round to the back in the dark, through the ash cans. It's an ordinary window. Somebody has put a new catch on it, and swept up afterwards.`] },
      },
    },

    // -------------------------------------------------------------- he wasn't, or it came to nothing
    page: {
      stamp: 'THE FRONT PAGE', art: 'paper', mood: 'tense', size: 1, title: 'Number eleven', with: ['friend'], opens: [talks, new Heat(10), new OutfitHeat(10), new Noise('rackets', 6)],
      words: [
        ['noticed:yes', `They've had an artist draw the table. Every chair has a number, with a key down the side. You're number {seat}. {friend}'s has a cross on it. They've drawn you on {friend.his} left. You've always sat on {friend.his} right.\n\n{friend.He} went to them on the morning after [straight:yes? you shook hands|you'd last seen {friend.him}]. {friend.He} has given them nineteen things, numbered. Number four is the ice house. You've seen what the ice house did to {friend.his} arm, and it says there that you went in with the can, while {friend.he} sat in the car.\n\nNumber eleven is that you stole a goat.\n\nIt doesn't say anywhere why {friend.he} went. [straight:yes? It doesn't mention your visit, either. Somebody must have asked {friend.him} if that was everything.|There's nothing in it about a room, or a cough, or who asked.]`],
        `{friend.name} had been away from the table with a bad chest. You'd sent grapes. It's the other papers that ring first.\n\nThe Evening Clarion has had an artist draw the table. Every chair has a number, with a key down the side. You're number {seat}. {friend}'s has a cross on it. {friend.He} has given them nineteen things, numbered, right back to the beginning, and some of what {friend.he} did {friend.self} {friend.he} has told as yours. It was you who took the can into the ice house, it says at number four, while {friend.he} sat in the car. You weren't there. You'd heard about it the way that everybody had, from {friend}, who couldn't lift {friend.his} left arm to tell it.\n\nNumber eleven is that you stole a goat.\n\nThe waiter has told a reporter that {friend.he}'d stopped finishing the soup. He'd thought that it was the salt.`,
      ],
      answers: {
        goat: { say: `Ring everybody up, and tell them that it wasn't your goat.`, hint: `There are eighteen other things on the list.`, does: [new Marks('front', 'goat'), new Esteem('teller', 'v2_beside_whose_goat', 6), new Learns('you', 'presence', 0.4), new Then('queue', [18, 32])], ends: `Everybody knows whose goat it was. {teller} wants to talk about how {teller.he} has been drawn, which is from behind. {payer} isn't in the picture at all, and is taking it hard. You're on the telephone until midnight, and somebody at the exchange has written it all down, and asks you to spell "patrolman".` },
        lawyer: { say: `Get the best lawyer there is, before {top} does.`, cost: 'law', booked: 'a lawyer, for a list of nineteen', hint: `{top} would have to have the second best.`, does: [new Marks('front', 'lawyer'), new Marks('lawyer', 'yes'), new Slight('top', 'v2_beside_second', 5), new Heat(-3), new Then('queue', [18, 32])], ends: `The lawyer goes down the list with a ruler, twice. "The trouble with this is that it's true," says the lawyer. "Somebody was in that ice house. You can smell it. A person doesn't make up the colour that the paint went." The ruler stops at number four. "I'd like to have met whoever it was."` },
        find: { say: `Find out where they're keeping {friend.him}.`, hint: `It goes by your cunning. You'd be looked for yourself while you were looking.`, goes: [
          { odds: by('cunning', 0.3), does: [new Marks('front', 'find'), new Marks('hotel', 'yes'), new Learns('you', 'cunning', 1), new Then('queue', [18, 32])], ends: `It's a hotel by the station, on the top floor. You stand across the street until a light goes on. {friend} comes to the window in a new jacket, holding a bowl, and looks down, and sees you. {friend.He} eats three spoonfuls, so that you can see {friend.him} do it. Then somebody pulls the blind.` },
          { does: [new Heat(8), new Then('queue', [18, 32])], ends: `You try four hotels. In the lobby of the fifth there are two people behind newspapers, and one of the newspapers is open at the drawing. "Number {seat}," says one of them to the other, and they both stand up, and see you to a cab.` } ] },
        go: { say: `Go to supper. It's Thursday.`, hint: `Somebody would have to sit beside that chair.`, does: [new Marks('front', 'go'), new Standing(4), new Esteem('payer', 'v2_beside_sat', 8), new Esteem('teller', 'v2_beside_sat', 8), new Heat(3), new Then('queue', [18, 32])], ends: `Four come. Everybody sits as they were drawn, and then sees it, and nobody likes to be the first to move. The waiter brings {friend}'s soup out of habit, and puts it down where {friend.he} isn't. It's a long time before anybody tells a story, and then it's about a bus.` },
      },
    },
    queue: {
      stamp: 'THE BAKER\'S', art: 'street', mood: 'plain', size: 0.6, title: 'The one behind you', with: ['wife'], broken: 'hall', meets: ['shop'],
      words: `There are nine people in the baker's, and a space. In the space is {wife.name}, with {wife.his} money ready in {wife.his} glove. {wife.He}'s just behind you.\n\n{wife.He} still lives round the corner. The marshals had a house for all of them, a long way off, with a porch. {friend} went, and {wife} wouldn't. Nobody in the street has spoken to {wife.him} since the drawing. They haven't been rude. Somebody comes out when {wife.he} goes in. [shop? {shop.name}|The girl behind the counter] has served two people who came after {wife.him}, and {wife.he} let them go by, and looked at the rolls.\n\n[kid? {kid} is there as well, reading the back of a flour bag. {kid.He} knows you, and starts to say so, and doesn't.|{wife.He} has seen you. {wife.He}'s being careful not to have.] It's your turn. Everybody has stopped talking, to hear what you'll have.`,
      answers: {
        first: { say: `"After you."`, hint: `Nine people would see it, and they've all got supper tables to tell.`, does: [new Marks('book', 'yes'), new Bond('wife', 'v2_beside_after', 22), new Block(-2), new Slight('payer', 'v2_beside_queue', 6), new Name('honour', 6), new Then('hall', [24, 45])], ends: `{wife.He} asks for a small rye, in a voice that hasn't been used all day, and thanks you, and goes. ${BOOK}` },
        tell: { say: `Tell {wife.him} that you've seen {friend}, and {friend.he}'s eating.`, if: 'hotel:yes', hint: `You'd be telling nine other people where you'd been looking.`, does: [new Marks('book', 'yes'), new Bond('wife', 'v2_beside_seen', 24), new Heat(4), new Slight('payer', 'v2_beside_queue', 6), new Then('hall', [24, 45])], ends: `"All of it?" says {wife}. Three spoonfuls, you say. "That was for you," says {wife}. {wife.He} buys a rye, and at the door {wife.he} has to come back for it. ${BOOK}` },
        loaf: { say: `Buy two loaves, and leave one on the counter.`, hint: `You wouldn't have to say whom it was for. {wife.He} wouldn't have to take it.`, does: [new Esteem('wife', 'v2_beside_loaf', 7), new Then('hall', [24, 45])], ends: `Nobody picks it up. {wife} pays for {wife.his} own, and walks round yours. It sits there all afternoon with people reaching past it, and at closing time [shop? {shop.first} doesn't care to put it back on the shelf, or in the bin,|the girl doesn't care to put it back on the shelf, or in the bin,] and gives it to a dog, who looks round first.` },
        ask: { say: `Ask {wife.him}, in front of all of them, if {wife.he} knew.`, hint: `Everybody in there wants to know. {wife.He} might ask you the same.`, does: [new Slight('wife', 'v2_beside_knew', 10), new Name('menace', 3), new Block(0, 2)], goes: [
          { when: 'noticed:yes', does: [new Then('hall', [24, 45])], ends: `"Did you?" says {wife}. You'd sat in {wife.his} kitchen. {wife.He} had stood in the passage in {wife.his} stockings the whole time, and heard you being sensible. {wife.He} waits for quite a while, in case there's an answer, and then {wife.he} asks for a small rye.` },
          { when: 'knew:yes', does: [new Then('hall', [24, 45])], ends: `"For weeks," says {wife}. "I told {friend.him} to go and talk to you. {friend.He} said that you looked happy." {wife.He} puts {wife.his} glove down on the counter with the money still in it, and goes out, and comes back for the glove.` },
          { does: [new Then('hall', [24, 45])], ends: `"I was ironing," says {wife}. "Somebody came to the door with a hat on, and told me who I was married to. I had to finish the shirt. {friend.He}'d need it." There are nine people there, and every one of them starts to look for change.` } ] },
        bread: { say: `Ask for your bread.`, hint: `It's what you came in for.`, does: [new Standing(2), new Block(1), new Slight('wife', 'v2_beside_bread', 8), new Then('hall', [24, 45])], ends: `You get it, with a roll thrown in, and you're thanked louder than usual. The street's pleased with you. {wife} moves up one, and the space moves up with {wife.him}.` },
      },
    },
    hall: {
      stamp: 'COURTROOM FOUR', art: 'court', mood: 'tense', size: 1, title: 'It\'s eighty degrees in there',
      opens: [(s) => { const f = s.p('friend'); if (isAlive(f)) f.away = { since: s.w.day, until: s.w.day + 400, why: 'the marshals' }; }],
      words: `The radiators are on and won't turn off, and the windows have been painted shut since the war. Everybody has their jacket over the back of a chair, and the judge has undone what a judge can.\n\n{friend} has a new jacket, that they've bought {friend.him}, buttoned up to the neck. {friend.He} tells it well. You lifted the can out, {friend.he} says, and went in by the side door of the ice house. {friend.He} never left the car. {friend.He}'d got the radio on. Then {friend.he} tells them about your goat, and how a patrolman stopped you, and {friend.he} leaves the gap in the right place, and nobody in that room knows what it's for except the two of you.\n\n[front:goat? Half the gallery has had you on the telephone about that goat, and they've come to hear.|][lawyer:yes? Your lawyer has brought the ruler.|][hotel:yes? {friend.He} looked for you before {friend.he} looked at the judge.|][front:go? {teller} and {payer} have the seats behind yours.|] The judge looks over at you. "Do you know this [friend_man:yes? man|woman]?"`,
      answers: {
        line: { say: `"I never saw {friend.him} before in my life."`, hint: `You'd be under oath. It isn't even your line.`, does: [worth(0.4), tried, new Pay('fine'), new Noise('jobs', -4), new Heat(-8), new Bond('friend', 'v2_beside_goat', 20), new Talk(4, 1), new Name('cunning', 4), new Written('Somebody made a noise like a goat in Courtroom Four, and was asked by the judge to explain it.', 'friend', { weight: 2, public: true }), ...gone], ends: `It's out before {friend.he} can stop it. It comes up from the chest, eleven years of Thursdays, and it's the best that {friend.he} has ever done. The stenographer's hands stop. A marshal looks under the table. "Whose goat did you say it was?" asks the judge. {friend} has gone red to the ears, and {friend.his} shoulders are shaking, and so are yours. "Mine," {friend.he} says. Then somebody thinks of asking about the other eighteen, and nobody can keep a straight face for them. On Friday you're found not guilty. The judge fines you {fine} for laughing.` },
        jacket: { say: `Have the lawyer ask {friend.him} to take off {friend.his} jacket.`, hint: [['lawyer:yes', `"Whoever was in there, it'd show," the lawyer says in your ear.`], `Everybody else has. It'd only be polite.`], does: [worth(0), new Noise('jobs', -8), new Heat(-14), new Name('cunning', 6), new Wound('friend', 'v2_beside_arm', 30), new Slight('wife', 'v2_beside_arm', 14), (s) => { const f = s.p('friend'); if (isAlive(f)) { f.away = undefined; jail(s.c, f, 7, 'the fire at the ice house'); } }, tried], ends: `{friend.He} says that {friend.he}'s comfortable. The judge says that nobody's comfortable. The right arm comes out, and then nothing happens for some time. "What did you say that you were doing," asks your lawyer, "while the ice house burned?" The radio, says {friend}. They fetch a doctor from across the road. By four o'clock you're in the street, putting your hat on, and {friend} has stopped being a witness. On Monday the charge against you is dropped. You don't pay the court anything, and you don't go anywhere.` },
        book: { say: `Hand up the exercise book.`, if: 'book:yes', hint: `It's {friend.his} own writing. {friend.He}'d see where it had come from.`, does: [worth(0), new Heat(-14), new Noise('jobs', -6), new Name('cunning', 3), new Wound('friend', 'v2_beside_pencil', 10, 'wife'), new Slight('wife', 'v2_beside_lent', 12), tried, ...gone], ends: `The judge reads it through, and the sums. "Nine sevens aren't sixty-one," says the judge, and asks if anybody helped the witness with the statement as well. A person in a very good overcoat finds that it's too warm to remember. {friend} isn't looking at any of you. {friend.He}'s looking at the front, where it says "Room nine", and has two goes at the word "nine". {friend.He} asks if {friend.he} could have it back. On Monday the charge against you is dropped, and you go home.` },
        promise: { say: `Have the lawyer ask what they've promised {friend.him}.`, hint: `It's always worth asking. It makes people sound bought.`, goes: [
          { when: helped, does: [worth(0.75), tried, new Pay('fine'), new Heat(-4), ...gone], ends: `${PROMISED} ${HELP} The jury believes about half. They don't find that you burned anything. They find that you took a goat, and it costs you {fine}.` },
          { does: [worth(0.75), new Heat(-4), ...time, ...gone], ends: `${PROMISED} [front:goat? You'd told half the city that it wasn't your goat, and that's the part that the jury believes least.|] On Friday it's the ice house. You get eight months in Halloran, and go down with your jacket over your arm.` },
        ] },
        yes: { say: [['long:yes', `"I sat beside {friend.him} for eleven years."`], `"I've sat beside {friend.him} since they gave me a chair."`], hint: `It's the truth, and {friend.he}'d go on to number twelve.`, goes: [
          { when: helped, does: [new Name('honour', 8), new Esteem('friend', 'v2_beside_yes', 16), new Talk(1, 4), tried, new Pay('fine'), ...gone], ends: `${SAT} ${HELP} On Friday they don't find that you burned anything. They find that you took a goat, and it costs you {fine}.` },
          { does: [new Heat(8), new Name('honour', 8), new Esteem('friend', 'v2_beside_yes', 16), new Talk(1, 4), ...time, ...gone], ends: `${SAT} [front:goat? You'd told half the city that it wasn't your goat, and that's the part that the jury believes least.|] Then it's the ice house. You get eight months in Halloran, and go down with your jacket over your arm.` },
        ] },
      },
    },
    phone: {
      stamp: 'THE USUAL TABLE', art: 'telephone', mood: 'dark', size: 0.5, title: 'It rings at nine', meets: ['sitter'],
      words: `It's a year now. [served:yes? You've been home a few months.|] [sitter? There's somebody in the chair, {sitter.name}, who's {sitter.age}, and doesn't know that it was ever anybody's, and always has the soup.|Nobody has the chair. Coats go on it.] [how:car? {top} still asks you now and then if you ever heard what became of {friend}.|The drawing's up behind the bar. {payer} has inked {payer.self} in.] Nobody tells the one about the goat.\n\nAt nine o'clock the telephone behind the bar rings. The waiter holds it out over the glasses. "It's for the table," he says. "There's nobody on it."\n\nYou take it. He's right. It's nobody, a long way off, and there's something frying.`,
      answers: {
        line: { say: `"I never saw {friend.him} before in my life."`, hint: `If it's a wrong number, you'd look a fool.`, does: [new Learns('you', 'presence', 0.5), new Written('A telephone rang for the table on a Thursday, and {you.name} was a long time giving it back.')], ends: `Something is put down on a stove. You count three. Then it comes, from the chest, down eight hundred miles of wire, and at the table behind you {teller} stops with a fork in the air, and holds up a hand for everybody to be quiet.` },
        soup: { say: `Say what the soup is tonight.`, hint: `It's bean.`, does: [new Learns('you', 'discretion', 0.5)], ends: `You tell it that it's bean. You tell it about the bread, and that there's a new waiter on Sundays. Nobody says anything. You go through the whole of the menu, down to the pears, and when you've got to the coffee nobody says, "Is it salty?" You say that it isn't. Nobody rings off first.` },
        wife: { say: `Send somebody round the corner for {wife}.`, if: (s) => s.x.how !== 'car' && free(s.w, s.p('wife')), hint: `It's four minutes there, and four back. Nobody would have to hold on.`, does: [new Bond('wife', 'v2_beside_nine', 18), new Name('generosity', 3)], ends: `{wife.He} comes in {wife.his} apron, and the whole table looks at the soup. {wife.He} listens. "They've mended the boiler," {wife.he} says to it. "No. No, room ten." {wife.He} has {wife.his} back to you, and you can see {wife.his} hand going round and round on the bar with a cloth that belongs to the waiter.` },
        trace: { say: `Have the exchange find out where it's from, for {top}.`, if: (s) => free(s.w, s.p('top')), hint: `{top.He}'d remember who gave it to {top.him}. So would you.`, does: [new Esteem('top', 'v2_beside_town', 14), new Rises('you', 4), new Name('honour', -12)], ends: `It's a town with one street and a grain elevator. {top} sends two people, by train. The house has a porch, and nobody in it. There's a pan on the stove, still warm, and a bowl on the table that somebody has finished. It doesn't ring the next year.` },
      },
    },
  },
  memories: {
    v2_beside_calm: '{who} came to {your} kitchen in {yr}, and put the light on, and hung up the coats.',
    v2_beside_card: '{who} took a card out of {your} sugar tin in {yr}.',
    v2_beside_railings: '{who} stood outside {your} school at three in {yr}, and wasn\'t anybody\'s uncle.',
    v2_beside_supper: '{who} sat {you} down across from somebody in {yr}, with the children there, and it was all right.',
    v2_beside_river: '{who} asked {you} to supper in {yr}, and {you} left before the fruit.',
    v2_beside_name: '{who} went to the head of the table in {yr}, and vouched for {you}.',
    v2_beside_answer: '{who} said in {yr} that if somebody talked, it was {who} who\'d answer for it.',
    v2_beside_turned: '{you} took up pigeons in {yr}, on account of {who}.',
    v2_beside_wall: '{who} saw to it in {yr} that {you} had the chair by the wall.',
    v2_beside_tuesday: '{who} knows where {you} went on a Tuesday, and saw to it in {yr} that nobody else would.',
    v2_beside_hat: '{who} had somebody stand on a doormat in {yr}, with a hat off, and say sorry to a child.',
    v2_beside_city: '{who} had somebody sent to the lake in {yr}, so that {you} could finish {your} soup.',
    v2_beside_whose: '{who} asked {you} to send a good earner away in {yr}, and wouldn\'t say whose idea it was.',
    v2_beside_sent: '{you} spent two years by the lake counting trucks, and in {yr} it was {who} who arranged it.',
    v2_beside_dead: '{who} did something for {you} in {yr}, on a staircase. {you} had only asked for something to be done.',
    v2_beside_straight: '{who} told {you} in {yr} what couldn\'t be done, and it was the first straight word in a month.',
    v2_beside_car: '{who} gave {you} a car in {yr}, and until the morning.',
    v2_beside_asked: '{you} asked {who} in {yr} if anybody had seen a family of people with a birdcage. {who} hadn\'t.',
    v2_beside_asked_after: '{who} asks after {your} family.',
    v2_beside_who: '{you} asked {who} a kind question in {yr}, and saw {who} go white.',
    v2_beside_whose_goat: '{who} rang {you} at midnight in {yr}, about a goat.',
    v2_beside_second: '{who} got to the best lawyer in {yr}, an hour before {you} did.',
    v2_beside_sat: '{who} sat down beside an empty chair in {yr}, on the first Thursday.',
    v2_beside_after: '{who} said "After you" to {you} in {yr}, in front of the whole of the baker\'s.',
    v2_beside_seen: '{who} told {you} in the baker\'s in {yr} how much soup had been eaten, in a window, on a top floor.',
    v2_beside_queue: '{who} let somebody go first at the baker\'s in {yr}, and {you} heard about it nine times.',
    v2_beside_loaf: '{who} left a loaf on a counter for {you} in {yr}. {you} walked round it.',
    v2_beside_knew: '{who} asked {you} in {yr}, in front of nine people, what {you} had known.',
    v2_beside_bread: '{you} stood behind {who} in the baker\'s in {yr}, and {who} bought bread.',
    v2_beside_goat: '{who} said that {who} had never seen {you} before, in {yr}, under oath, and it was the last time that {you} laughed for a year.',
    v2_beside_arm: '{who} had a jacket taken off in a courtroom in {yr}, on a warm day.',
    v2_beside_pencil: '{you} had written it all down in pencil once, and in {yr} {who} let it out of the house.',
    v2_beside_lent: '{you} lent {who} an exercise book in {yr}, and {who} gave it to a judge.',
    v2_beside_yes: '{who} was asked in {yr} if {who} knew {you}, and said for how long.',
    v2_beside_nine: '{who} sent somebody round for {you} in {yr}, because the telephone had rung.',
    v2_beside_town: '{who} found out in {yr} where a telephone had been ringing from, and told {you}.',
  },
  after: (s) => {
    const h = (k: string) => s.holds(said(k));
    if (h('hall:line')) return `{friend.name} was telling a judge everything about {you}, and did the goat in the middle of it, out of habit, and that was the end of being believed.`;
    if (h('hall:jacket')) return `{friend.name} swore that it was {you} who burned the ice house, and was asked to take off {friend.his} jacket.`;
    if (h('hall')) return `{friend.name} sat beside {you} for years, and then told a courtroom about it, and it came to nineteen things and a drawing.`;
    if (h('proof:car')) return `{friend.name} was gone one morning with the children and the birdcage, and {you} had never seen anybody.`;
    if (h('thursday')) return `{friend.name} had stopped finishing the soup. {you} went round to see {friend.him}, and {friend.he} finished it for years after that.`;
    return undefined;
  },
});
