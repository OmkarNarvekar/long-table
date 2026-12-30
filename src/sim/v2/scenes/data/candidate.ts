// The honest candidate. The Local is electing a president, three families have each fixed it for a different man, and the one whom nobody
// bothered with is winning. He grew up in the player's street, and he has asked for one thing: his word that he won't help.
// What runs through it is two marbles. He shouted about them once, when the player was nine, because there was a policeman. Whoever remembers
// that on the pier, years later, knows what to do.
import { Bond, both, Dread, Esteem, Heat, Learns, Name, Secret, Slight, Standing, Wound, type Does } from '../../../cards/results';
import '../../../cards/family/card';
import type { Stage } from '../../../cards/stage';
import type { Cast } from '../../../director';
import { Close, RING } from '../../../directors/close';
import { NotePart, PersonPart, SumPart } from '../../../directors/parts';
import { dayOf, yearOf } from '../../../calendar';
import { fillSeat, holderOf, payFor, seatOfPerson, seatOpen, seatsOf, touchHolds, vacate } from '../../../seats';
import { asked, askedOf } from '../../../scenekit';
import type { Person, Seat, World } from '../../../types';
import { age, bumpGen, closeKin, has, hatred, isAlive, type Ctx } from '../../../world';
import { free, me, mine, orgOf, P, pay } from '../../kit';
import { by, notIn, stranger } from '../cast';
import { Marks, runOf, Story, Then } from '../kit';
import { Earns, Jailed, Talk } from '../results';

// ---------------------------------------------------------------- the Local

const local = (w: World): Seat | undefined => seatsOf(w).find((s) => s.kind === 'union' && s.key === 'longshore' && seatOpen(w, s));
/** This is the election, so nobody else holds one, and the next is a long way off. */
function calls({ w }: Stage) { const s = local(w); if (!s) return; s.nextElection = dayOf(yearOf(w.day) + 8, 5, 1); for (const e of w.elections ?? []) if (e.seat === s.id && e.winner === -1) e.winner = -2; }
/** Whoever has won it really sits there afterwards. If it isn't him, it's the one that somebody has always paid for. */
function sits(s: Stage, won: boolean) {
  const { w, c } = s, seat = local(w), man = s.p('man'), chair = s.p('chair'), owner = s.p('one')?.outfitId, r = runOf(w, s.x.run);
  new Marks('won', won ? 'yes' : 'no').run(s); if (r) { r.said = r.said.filter((x) => x !== 'won' && x !== 'lost'); r.said.push(won ? 'won' : 'lost'); }
  if (won && s.n('got') > 0) { new Slight((q) => (q.x.shoebox === 'yes' ? [q.p('two'), q.p('three')] : [q.p('one')]), 'v2_cand_took', 10).run(s); new Marks('owed', 'yes').run(s); }
  if (!seat) return;
  if (won && isAlive(man) && seat.holder !== man.id) { if (seat.holder !== undefined) vacate(c, seat, 'lost'); fillSeat(c, seat, 'elected', false, man, true); }
  if (!won) { if (seat.holder === man?.id) { vacate(c, seat, 'resigned'); if (man) man.role = 'dockworker'; if (isAlive(chair)) fillSeat(c, seat, 'elected', false, chair); } if (owner !== undefined && owner !== null && seat.holder !== undefined) { seat.payroll = { [owner]: Math.round(payFor(w, seat)) }; touchHolds(); } }
}
const wins: Does = (s) => sits(s, true), loses: Does = (s) => sits(s, false);
/** He lost, and now he's said to your face what you are: the Local has found its man. */
const elects: Does = (s) => { const seat = local(s.w), man = s.p('man'); if (s.x.won !== 'no' || !seat || !isAlive(man) || seat.holder === man.id || seatOfPerson(s.w, man.id)) return; if (seat.holder !== undefined) vacate(s.c, seat, 'lost'); fillSeat(s.c, seat, 'elected', false, man, true); };

// ---------------------------------------------------------------- who they are

const big = (w: World, p: Person) => p.outfitId !== null && !w.outfits[p.outfitId].dissolved && orgOf(w, w.outfits[p.outfitId]).tier <= 2;
/** The one who runs his own family, if somebody does. */
const over = (w: World) => { const o = mine(w), b = o && P(w, o.boss); return o && b && b.id !== me(w).id && free(w, b) && big(w, b) ? b : undefined; };
const elsewhere = (...keys: string[]) => (p: Person, c: Ctx, so: Cast) => big(c.w, p) && p.outfitId !== me(c.w).outfitId && stranger(c.w, p) && hatred(c.w, p.id, me(c.w).id) < 20 && !keys.some((k) => c.w.people[Number(so[k])]?.outfitId === p.outfitId);
const TOP = ['boss', 'underboss', 'consigliere', 'capo'];
const pays = (n: number) => new SumPart(({ w }) => asked(w, me(w), n));

// ---------------------------------------------------------------- what he has taken, and how the pier talks

/** So many envelopes, and how much was in them, in fees. */
const takes = (envelopes: number, times: number): Does => (s) => { pay(s.w, s.n('fee') * times, 'to call somebody off'); new Marks('paid', String(s.n('paid') + envelopes)).run(s); new Marks('got', String(s.n('got') + times)).run(s); new Marks('took', 'yes').run(s); };
const givesBack: Does = (s) => { pay(s.w, -s.n('fee') * s.n('got'), 'given back'); new Marks('got', '0').run(s); new Marks('took', 'no').run(s); };
/** If he had given it. A word that he never gave can't be broken. */
const breaks: Does = (s) => { if (s.x.word === 'given') new Marks('word', 'broken').run(s); };
/** How Pier Fourteen would vote: it's in what they say there (`mood`), and that is all that anybody has to go on. */
const pull = (s: Stage) => (({ warm: 0.8, even: 0.5, cold: 0.2 }) as Record<string, number>)[String(s.x.mood)] ?? 0.5;
const mood = new NotePart((_c, so) => (so.table === 'claimed' ? 'cold' : so.table === 'gave' || so.table === 'hurt' || so.warned === 'yes' ? 'warm' : 'even'));
const hurts = (n: number): Does => (s) => { const p = s.p('man'); if (isAlive(p)) p.health = Math.max(25, p.health - n); };
/** Whoever has to be on a boat tonight is out of the city for a year or two. */
const sails: Does = (s) => { const p = s.p('fled'); if (isAlive(p)) { p.away = { since: s.w.day, until: s.w.day + s.rng.int(300, 700), why: 'a warrant', where: 'a boat' }; bumpGen(s.w); } new Marks('boat', 'yes').run(s); new Bond('fled', 'v2_cand_boat', 12).run(s); };
const taken: Does[] = [new Jailed('fled', 2, 'an old warrant'), new Marks('boat', 'no')];
const both23 = both('two', 'three'), three_ = both('one', 'two', 'three');
/** Whoever put the box in the car is the one who has to leave the city, if they're still about. Otherwise it's somebody else of his. */
const runs = ({ w }: Ctx, x: Cast): Cast => { const p = P(w, Number(x.pal ?? -1)); return x.fled === undefined && p && free(w, p) ? { fled: p.id, same: 'yes' } : {}; };
/** From now on he's somebody who can be asked. */
const turns: Does = (s) => { const p = s.p('man'); if (!p) return; p.traits = p.traits.filter((t) => t !== 'honest'); if (!has(p, 'crooked')) p.traits.push('crooked'); touchHolds(); };
const next = new Then('after', [9, 18]), years = new Then('dawn', [1050, 1120]);

const HERRINGS = 'When you were nine you had four herrings up your jersey, and he came across the road, knocked you flat, shouted that you owed him two marbles, and chased you all the way to the river. You\'d never had any marbles. It was from the corner that you saw the policeman. As far as you know he has never told another lie.';

export const CANDIDATE = new Story('v2_candidate', {
  name: 'The honest candidate', about: 'The Local is electing a president. The one whom nobody bothered to fix is winning, and you grew up together.',
  years: [1934, 1941], rests: 80, first: 'word', needs: ['in the life'],
  cast: {
    chair: new PersonPart({ age: [25, 80], also: (p, { w }) => { const s = local(w); return !!s && holderOf(w, s)?.id === p.id && stranger(w, p); } }),
    man: new PersonPart({ sex: 'm', life: false, age: [21, 60], roles: ['dockworker', 'unionman'],
      also: (p, { w }, so) => stranger(w, p) && notIn('chair')(p, { w } as Ctx, so) && !seatOfPerson(w, p.id) && age(w, p) - age(w, me(w)) > -2.5 && age(w, p) - age(w, me(w)) < 7 && !has(p, 'crooked') && !has(p, 'offtheboat') && p.career?.by === undefined && !closeKin(w, me(w)).includes(p) && hatred(w, p.id, me(w).id) < 10 && hatred(w, me(w).id, p.id) < 10,
      better: (p, { w }) => (p.heritage === me(w).heritage ? 12 : 1) * (age(w, p) >= 24 ? 3 : 1) }),
    one: new PersonPart({ life: true, age: [25, 90], also: (p, c, so) => { const b = over(c.w); return b ? p.id === b.id : p.rank === 'boss' && elsewhere()(p, c, so); } }),
    two: new PersonPart({ life: true, age: [25, 90], also: (p, c, so) => TOP.includes(p.rank) && elsewhere('one')(p, c, so) }),
    three: new PersonPart({ life: true, age: [25, 90], also: (p, c, so) => TOP.includes(p.rank) && elsewhere('one', 'two')(p, c, so) }),
  },
  later: {
    pal: new Close([RING.men, RING.friends, RING.siblings, RING.siblingsMates, RING.nephews, RING.cousins, RING.mates], { age: [16, 62], also: notIn('man', 'one', 'two', 'three', 'chair') }),
    fled: new Close([RING.men, RING.friends, RING.siblings, RING.siblingsMates, RING.nephews, RING.cousins, RING.mates], { age: [18, 62], also: notIn('man', 'one', 'two', 'three', 'chair') }),
    tec: new PersonPart({ roles: ['detective', 'sergeant'], optional: true }),
    fee: pays(360), bill: new SumPart(({ w }) => askedOf(w, me(w), 240)), fare: new SumPart(({ w }) => Math.max(20, Math.round(askedOf(w, me(w), 500) / 20) * 20)), mood,
    own: new NotePart(({ w }, so) => (P(w, Number(so.one))?.outfitId === me(w).outfitId ? 'yes' : 'no')),
    young: new NotePart(({ w }, so) => { const p = P(w, Number(so.man)); return p && age(w, p) < 31 ? 'yes' : 'no'; }),
    seat: new NotePart(({ w }, so) => (seatOfPerson(w, Number(so.man)) ? 'yes' : 'no')),
  },
  doors: {
    // somebody whose word isn't thought much of isn't asked for it
    word: (s) => (s.you.rep.honour < -5 || s.rng.chance(0.25) ? 'heard' : 'kitchen'),
    after: (s) => (!isAlive(s.p('man')) ? 'buried' : s.x.sunk === 'yes' ? 'pine' : s.x.table === 'claimed' || s.x.table === 'gave' ? 'told' : s.x.won === 'yes' ? 'chairs' : 'line'),
    dawn: (s) => (!isAlive(s.p('man')) ? 'buried' : s.x.path === 'yes' ? 'yes' : s.x.path === 'cold' ? 'cold' : 'pier'),
  },
  chapters: {
    kitchen: {
      stamp: 'YOUR KITCHEN', art: 'door', mood: 'warm', size: 0.5, with: ['man'], opens: [calls],
      title: 'He won\'t sit down',
      words: `{man.name} works on the water, and the two of you grew up in the same street. He's got his hat in his hand, and he won't sit down until he's said it. He's standing for president of Local 791. [young:yes? He's {man.age}, and he has borrowed a tie.] He doesn't want your help. What he wants is your word that he won't get it. "Not a dollar," he says, "and nobody driving the old men to the hall."\n\nHe has never asked you for anything. ${HERRINGS}`,
      answers: {
        give: { say: `"You have my word."`, hint: `Everybody would think that you were helping him anyway. You'd have to do nothing, and be seen doing it.`, does: [new Marks('word', 'given'), new Bond('man', 'v2_cand_word', 14), new Then('monday', [10, 18])], ends: `He shakes your hand on it, and then he sits down. He eats two plates of beans, and tells you what's wrong with the hiring on Pier Nine for an hour and a quarter. Either he's going to win or it's going to be the most boring election that there's ever been.` },
        warn: { say: `Give it, and tell him who he's up against.`, hint: `He ought to know who has the Local now, and what they take out of it.`, does: [new Marks('word', 'given'), new Marks('warned', 'yes'), new Bond('man', 'v2_cand_word', 14), new Then('monday', [10, 18])], ends: `You tell him who has the Local and what they get out of it, down to the coffee. He finds a pencil. "Say that last one again," he says.\n\nOn the Thursday he reads it out to two hundred men on Pier Nine. He says that he had it from a friend.` },
        no: { say: `"I can't promise that. Let me pay for the handbills, at least."`, hint: `It'd be the truth. He came for something else.`, does: [new Marks('word', 'refused'), new Esteem('man', 'v2_cand_straight', 6), new Then('monday', [10, 18])], ends: `"That's it," he says. "That's the thing that I came about." He's laughing by the time that he does sit down, but he watches your hands all through the coffee. On the step he stops and goes through his own pockets, to be sure.` },
      },
    },
    heard: {
      stamp: 'THE STREET', art: 'street', mood: 'light', size: 0.4, with: ['man'], opens: [calls],
      title: 'You\'re the last to know',
      words: `{man.name} is standing for president of Local 791. The barber told you. The barber had it from everybody. The two of you grew up in the same street, and people see you go by and say well done. He's been past your door twice this week, and walked faster.\n\n${HERRINGS}`,
      answers: {
        ask: { say: `Go down to the pier and ask why he hasn't told you.`, hint: `He'll have a reason. You might not care for it.`, does: [new Marks('word', 'given'), new Bond('man', 'v2_cand_word', 10), new Then('monday', [10, 18])], ends: `"I was coming to ask for your word that you wouldn't help," he says. "Then I thought that it might give you the idea." You give it to him there and then, next to a heap of wet rope. He looks at you the way you'd look at change from a twenty. He takes it, though.` },
        posters: { say: `Have the other men's posters taken down. Don't mention it.`, hint: `It'd take one night. He'd have the whole waterfront to himself.`, does: [new Marks('word', 'refused'), new Slight('man', 'v2_cand_posters', 5), new Then('monday', [10, 18])], ends: `In the morning his is the only name left on the water. By dinner time he's been round with a bucket of paste and put the others back up himself. He has got one of them upside down.` },
        leave: { say: `Leave him to it.`, hint: `You haven't promised anybody anything.`, does: [new Marks('word', 'refused'), new Then('monday', [10, 18])], ends: `He speaks at the gate of Pier Nine that evening, from a fish box. You can hear him from the tram. He turns out to have a voice.` },
      },
    },
    monday: {
      stamp: 'MONDAY', art: 'envelope', mood: 'light', size: 0.5, with: ['man', 'one', 'chair'], broken: 'friday',
      title: 'Somebody very clever',
      words: [
        ['own:yes', `{one.name} sends for you, shuts the door {one.self}, and tells you that you've been very clever.\n\nThe Local votes in three weeks. {one} has paid for {chair.name} to go on being president, because {chair.name} has always been so reasonable. It should have been as good as done. But somebody with fifty handbills is getting all the cheering, and nobody will say who's behind him. "So I asked myself," says {one}, "who do we know from that street?" {one.He}'s proud of you. {one.He} only wishes that you'd told {one.him}. Now {one.he}'d like you to call {man} off, and there's {fee} in it, because {one.he} isn't an ungrateful person.`],
        `Somebody sits down across from you at the lunch counter and moves your plate to one side. It's {one.name}, who runs {one.outfit}, and {one.he} thinks that you're very clever.\n\nThe Local votes in three weeks. {one} has paid for {chair.name} to go on being president, because {chair.name} has always been so reasonable. It should have been as good as done. But somebody with fifty handbills is getting all the cheering, and nobody will say who's behind him. "So I asked myself," says {one}, "who comes from that street?" {one.He} takes one of your potatoes. {one.He}'d like you to call {man} off, and there's {fee} under the plate.`,
      ],
      answers: {
        take: { say: `"I'll see what I can do."`, hint: `It's true as far as it goes. There isn't anything that you can do.`, does: [takes(1, 1), new Then('friday', [3, 5])], ends: `{one} pats your cheek. It's {fee}, to stop somebody whom you couldn't stop with a truck. You promised that you wouldn't help him. You can't remember anything being said about this.` },
        dear: { say: `"He won't be cheap."`, hint: `Nobody has told {one.him} that he's free. It goes by your presence.`, goes: [
          { odds: by('presence', 0.35), does: [takes(1, 2), new Name('cunning', 2), new Then('friday', [3, 5])], ends: `"I didn't think that he would be," says {one}, and doubles it. {one.He}'s delighted with him. {one.He} wants to know where you found him, and if there are any more.` },
          { does: [new Slight('one', 'v2_cand_dear', 6), new Then('friday', [3, 5])], ends: `{one} puts it back in {one.his} pocket to think about. "I had the last one for sixty," {one.he} says. [own:yes? You're shown out by the back, past the bins.|You're left with the bill for both lunches, and no potatoes.]` },
        ] },
        no: { say: `"He isn't mine. He isn't anybody's."`, hint: `It's the truth, and it's free. See how {one.he} likes it.`, does: [new Esteem('one', 'v2_cand_admired', 5), new Then('friday', [3, 5])], ends: `{one} looks at you with real admiration. "That's good," {one.he} says. "That's exactly how I'd say it." You hear {one.him} trying it over to {one.self}, twice, to get the voice right. "He isn't anybody's."` },
      },
    },
    friday: {
      stamp: 'FRIDAY', art: 'door', mood: 'light', size: 0.6, with: ['man', 'two', 'three'], broken: 'count',
      title: 'Two doors',
      words: `{two.name}, of {two.outfit}, is in your front room with a shoebox. It's {fee} in nickels, out of the machines, and {two.he}'d like a receipt. {two.He} has bought the Local's election for a man of {two.his} own, and somebody from your street is spoiling it. {two.He} worked out all by {two.self} whose he must be. {two.He} hasn't told a soul, because there are people who'd steal the idea.\n\nNow there's a knock at the back. It's {three.name}, of {three.outfit}, with a cake. {three.He} has bought it too, for somebody else, and there's twice as much under the icing. "I don't suppose that it's occurred to anyone but me," {three.he} whispers.`,
      answers: {
        both: { say: `Take the shoebox at the front and the cake at the back.`, hint: `There's one thin door between them. It goes by your cunning.`, goes: [
          { odds: by('cunning', 0.35), does: [takes(2, 3), new Marks('shoebox', 'yes'), new Name('cunning', 3), new Then('table', [5, 8])], ends: `You write {two} a receipt for a piano. You tell {three} that the voices are the wireless, and {three.he} says that it's a very dull programme. By nine they've gone, by different streets. You've got nickels in every saucepan, and a cake that has to be cut from underneath.` },
          { does: [new Learns('you', 'cunning', 0.4), new Then('table', [3, 6])], ends: `They meet in the passage. "I've come about the piano," says {two}. "So have I," says {three}. You haven't got a piano. Each of them asks for the money back, separately, in a whisper, and then they go off down the street side by side, looking straight ahead.` },
        ] },
        bid: { say: `Tell each of them that there's somebody next door offering more.`, hint: `It's even true. It goes by your presence, and they've both got tempers.`, goes: [
          { odds: by('presence', 0.2), does: [takes(2, 5), new Marks('shoebox', 'yes'), new Name('cunning', 5), new Then('table', [4, 7])], ends: `You go to and fro for forty minutes, with a face like a doctor. The shoebox goes up by a roll of fives. The cake goes up by a ring that belonged to {three}'s aunt. At the end each of them asks who the other one was, and you say that you couldn't possibly.` },
          { does: [new Slight(both23, 'v2_cand_bid', 7), new Then('table', [2, 4])], ends: `{two} opens the door to have a look at this person. {two.He} and {three} have hated each other for years, and they've never agreed on anything until now. They both look at you.` },
        ] },
        meet: { say: `Open the door between them.`, hint: `There'd be no money in it. You might never see anything like it again.`, does: [new Learns('you', 'presence', 0.5), new Then('table', [2, 4])], ends: `"I was only passing," says {two}, with a shoebox. "With a cake," says {three}. You sit them both down and give them coffee, and you cut the cake. {three} watches the knife. It's the quietest slice that anybody has ever eaten.` },
        no: { say: `"He isn't mine." Say it twice, at two doors.`, hint: `You'd be turning down a good deal of money. They'd wonder why.`, does: [new Name('honour', 2), new Then('table', [4, 7])], ends: `They go away very thoughtful. If you've said no to that, then somebody is paying you more, and that's a thing that can be looked into. {three} leaves you the cake, without the filling.` },
      },
    },
    table: {
      stamp: 'THE BACK ROOM', art: 'table', mood: 'tense', size: 0.8, with: ['man', 'one', 'two', 'three', 'chair'], broken: 'count',
      title: 'Something about marbles',
      words: `They've found each other. It was the printer: he'd had three orders for posters with "President" on them, and three different faces. The other two candidates have since given up, for want of anybody cheering. So {one}, {two} and {three} are in the back of a restaurant with the chairs up, and you're the one standing.[took:yes? There's a menu in the middle of the table with a sum added up on the back of it, and the sum is what you've had off them.|]\n\nThey've been into it thoroughly. {man} paid for his own handbills, and nobody does that unless he wants to be seen doing it. [warned:yes? He has read all their names out on Pier Nine, off a paper, and got every one.] A policeman remembers the two of you when you were nine. "There was something about marbles," {three} says. "He's owed two. We think that it's diamonds."\n\n"We only want to know who's paying for him," says {one}.`,
      answers: {
        nobody: { say: `"Nobody."`, hint: `It has never been said in that room before. It goes by your presence, and by what your word's worth.[took:yes?  It'd be easier to believe if you hadn't had their money.|]`, goes: [
          { odds: (s) => Math.min(0.85, by('presence', 0.2)(s) + Math.max(0, s.you.rep.honour) * 0.004) * (s.x.took === 'yes' ? 0.5 : 1), does: [new Marks('table', 'book'), new Esteem(three_, 'v2_cand_nobody', 10), new Name('honour', 5), new Standing(2), new Then('count', [8, 12])], ends: `You say it again, because they ask you to. "Then who's going to win?" says {two}. Nobody at that table has ever had to wonder. They look at one another. Then {three} says that {three.he}'ll have a hundred on {chair}, and {two} gets a pencil out, and they've forgotten that you're there.` },
          { does: [new Marks('table', 'hurt'), hurts(20), new Bond('man', 'v2_cand_asked_me', 6), new Then('count', [8, 12])], ends: `"All right," says {one}, very politely. "Don't tell us." So they send somebody to ask {man}, on the coal stairs, and he says the same as you did, nine or ten times. On the Sunday he has his arm in a sling. He puts the other one up when he wants to speak.` },
        ] },
        cash: { say: `Put their money back on the table, every cent.`, if: (s) => s.n('got') > 0, hint: `You'd lose all of it. They'd each have to look at it.`, does: [givesBack, new Marks('table', 'book'), new Esteem(three_, 'v2_cand_gave_back', 16), new Name('honour', 8), new Standing(4), new Talk(2, 6), new Then('count', [8, 12])], ends: [
          ['shoebox:yes', `"If he was mine," you say, "I'd have kept it." {two} knows {two.his} own nickels. {three} is looking at {three.his} own cake. You can see it get to them one at a time, and nobody knows which side to pick it up from. Then {two} asks who's going to win, and they all turn out to want a bet on it.`],
          `"If he was mine," you say, "I'd have kept it." You count it out in front of {one}, who wets a thumb and counts it again. {two} and {three} watch every note go across. Then {two} asks who's going to win, and they all turn out to want a bet on it.`,
        ] },
        mine: { say: `"He's mine. Nobody touches him."`, hint: `He'd be safe tonight, and he'd be yours for as long as anybody remembers it. [word:given? You've given him your word.]`, does: [new Marks('table', 'claimed'), breaks, new Name('honour', -4), new Standing(3), new Then('count', [8, 12])], ends: `Everybody breathes out. It was all that they'd wanted. {one} says that you might have told them so and saved {three} a cake. Then they settle what {man} is going to give to each of them when he's in, to the nickel. Nobody asks if he'd like to.` },
        drop: { say: `"He's nothing to do with me. Do what you like."`, hint: `[word:given? You'd be keeping your word, to the letter.|You wouldn't be helping him. That's what he asked for.] They'd do it by Thursday.`, does: [new Marks('table', 'gave'), hurts(35), new Name('honour', -8), new Then('count', [8, 12])], ends: `It's three of them, on the coal stairs, on the Wednesday. It's his arm and two of his ribs, and they tell him who'd said that they could. His name can't come off the ballot. It's been printed. He makes his mark for himself with the other hand.` },
      },
    },
    count: {
      stamp: 'THE NIGHT OF THE COUNT', art: 'car', mood: 'tense', size: 0.7, meets: ['pal'], with: ['man', 'pal', 'chair'], broken: 'buried',
      title: 'Box fourteen',
      words: `Thirteen boxes have been counted in the hall, and {man} is ahead by ninety. Everybody's looking for Pier Fourteen's. It's outside your door, in the back of {pal}'s car, under a rug. {pal.He}'s your {pal.kin}, and {pal.he}'s so pleased with {pal.self} that {pal.he} can't stand still.\n\n"Three hundred votes," says {pal}. "And that's where {chair.name} does the hiring. I thought, what do you give a {you.man} who's got everything?" It's only a pine box, with a wire round it. [table:hurt,gave? {man} went up to the hall with his arm in a sling.|] [mood:warm? All week on Fourteen they've been calling {man} by his first name, and somebody has chalked it on the crane.|][mood:even? All week on Fourteen some of them have shaken {man}'s hand, and some of them have looked at it.|][mood:cold? They've heard on Fourteen that {man} is yours. All week they've turned their backs when he spoke.|]`,
      answers: {
        back: { say: `"Put it back where you got it."`, hint: `Somebody would have to find it behind a door. Then it'd be counted.`, does: [new Slight('pal', 'v2_cand_present', 4), next], goes: [
          { odds: pull, does: [wins], ends: `It's found at ten to midnight in the washroom, where four people swear that they'd looked. Pier Fourteen gives him a hundred and thirty. He's president of Local 791 by fifty votes, and he asks them to count it again, in case.` },
          { does: [loses], ends: `It's found at ten to midnight in the washroom, where four people swear that they'd looked. Pier Fourteen gives him eighty-eight. {chair.name} is president by thirty-four votes, and {man} goes over to shake hands, and has to wait, because there's a queue.` },
        ] },
        ring: { say: `Telephone the hall, and tell {man} what's in the car.`, hint: `He'd be the only person in the city who wouldn't say thank you.`, does: [new Bond('man', 'v2_cand_rang', 18), new Marks('carried', 'yes'), new Name('honour', 4), next], goes: [
          { odds: pull, does: [wins], ends: `He comes in his good suit, looks under the rug, and doesn't ask whose car it is. Then he gets it up on his [table:hurt,gave? good |]shoulder and carries it in himself, through six hundred men, and puts it on the table. It takes an hour. It gives him a hundred and thirty, and he's president by fifty votes.` },
          { does: [loses], ends: `He comes in his good suit, looks under the rug, and doesn't ask whose car it is. Then he gets it up on his [table:hurt,gave? good |]shoulder and carries it in himself, through six hundred men, and puts it on the table. It takes an hour. It gives him eighty-eight, and he's lost by thirty-four. They stand up all the same. The only one still sitting is {chair.name}.` },
        ] },
        cut: { say: `Cut the wire, and see what's in it.`, hint: `Then you'd know. You couldn't stop knowing.`, does: [new Marks('fate', (s) => (s.rng.chance(pull(s)) ? 'win' : 'lose')), new Then('pliers', [0, 0])], ends: `{pal} has pliers. {pal.He} has everything in that car. It takes two of you an hour on the kitchen table, in two heaps, with a saucepan for the spoiled ones.` },
        gone: { say: `"What box?"`, hint: `He'd win by ninety, and he'd never know why. [word:given? You gave him your word.|][word:refused? You never said that you wouldn't.|]`, does: [new Marks('sunk', 'yes'), breaks, wins, new Bond('pal', 'v2_cand_liked_it', 10), new Then('after', [16, 26])], ends: `{pal} drops it off the end of the coal pier. {pal.He}'s gone for an hour, and comes back wet to the elbows. {pal.He} says that you'd be surprised how long it takes for a thing like that to go down. At midnight they stop looking. {man} is president by ninety votes, and they carry him round the hall on a door.` },
      },
    },
    pliers: {
      stamp: 'ELEVEN O\'CLOCK', art: 'paper', mood: 'dark', size: 0.6, with: ['man', 'pal', 'chair'], broken: 'buried',
      title: 'Two heaps',
      words: `[fate:win? There's a hundred and thirty for {man}. {pal} counts it again, because of how the other heap looks, and it's still a hundred and thirty. With these he'd be in by fifty votes. He never needed anybody to do him a kindness.|There's eighty-eight for {man}, and two hundred and twelve in the other heap. {pal} counts it again. With these he's lost, by thirty-four votes, and without them he's president.]\n\nThere's a card tacked inside the lid. It says that a box with a cut wire can't be counted. {pal} reads it out to you, and then turns it over to see if there's anything on the other side.`,
      answers: {
        own: { say: `Take it to the hall, and say that you cut it.`, hint: `Fourteen would have to vote again. He'd know all about it by midnight, and so would everybody.`, does: [new Heat(4), new Name('honour', 6), new Bond('man', 'v2_cand_owned_up', 12), next], goes: [
          { when: (s) => s.x.fate === 'win' || s.rng.chance(0.35), does: [wins], ends: `You say it from the platform, with the pliers in your hand. Fourteen votes again on the Thursday, in front of two priests and a fire marshal. He's in by [fate:win? fifty-two|six]. {man} won't look at you all evening, and then he does.` },
          { does: [loses], ends: `You say it from the platform, with the pliers in your hand. Fourteen votes again on the Thursday, in front of two priests and a fire marshal, and it comes out within three of what you'd counted. He's lost. You're the only one there who isn't surprised, and he notices that.` },
        ] },
        mend: { say: `Put a new wire on, and have it found.`, hint: `{pal} says that nobody could tell. It goes by your cunning.`, does: [next], goes: [
          { odds: by('cunning', 0.4), does: [new Learns('you', 'cunning', 0.5), (s) => sits(s, s.x.fate === 'win')], ends: `It's found in the washroom at ten to twelve, behind a mop. An old man at the table puts his thumb on the wire, and looks at it, and says that they're making them better these days. Everybody waits an hour to hear it. You try to look as if you're waiting too. [fate:win? He's in by fifty.|He's out by thirty-four.]` },
          { does: [new Slight('chair', 'v2_cand_wire', 8), new Heat(6), new Talk(2, -5), (s) => sits(s, s.x.fate === 'win')], ends: `An old man at the table holds the wire up to the light. "This is off a piano," he says. Fourteen votes again on the Thursday. Nobody can say who did it, and they all look at you while they're not saying it. [fate:win? {man} gets in, and doesn't smile.|{man} is out by thirty-one.]` },
        ] },
        sink: { say: `Put them all back in, and lose it.`, hint: `He'd be president by ninety. [word:given? You'd have broken your word, and you'd know by how much.]`, does: [new Marks('sunk', 'yes'), breaks, wins, new Then('after', [16, 26])], ends: `{pal} drops it off the end of the coal pier. {pal.He}'s gone for an hour, and comes back wet to the elbows, and says that you'd be surprised how long it takes for a thing like that to go down. {man} is president by ninety votes. They carry him round the hall on a door.` },
      },
    },

    // -------------------------------------------------------------- afterwards
    chairs: {
      stamp: 'YOUR KITCHEN', art: 'door', mood: 'warm', size: 0.4, with: ['man'], broken: 'buried',
      title: 'He sits down',
      words: `{man} hangs his hat up and sits down, all without saying anything. He's president of Local 791, and nobody has paid for it. [owed:yes? The people who paid you to call him off have stopped nodding to you.|] [table:hurt? He has only got the one arm to eat with. The other went on the coal stairs, to men that {one}, {two} and {three} sent.|] He's got eleven letters from people who always knew that he'd win.\n\nHe'd like to ask you something, and he looks at the door first. He has heard that they came to see you about him, some of them, with money. "How much?" he says. "I'm only curious."`,
      answers: {
        tell: { say: `Tell him, to the nickel.`, hint: `He might not care for it. He might.`, does: [new Bond('man', 'v2_cand_price', 8), years], ends: `He's quiet for a while. "For me?" he says. He has you go through it again, with the shoebox. By Sunday he's told everybody on Pier Nine.` },
        fund: { say: `Give it to him, for the burial fund.`, if: (s) => s.n('got') > 0, shut: (s) => (s.you.wealth < s.n('fee') * s.n('got') ? 'You\'ve spent it.' : undefined), hint: `The election's over. It wouldn't be helping.`, does: [givesBack, new Bond('man', 'v2_cand_fund', 16), new Name('generosity', 6), new Esteem('two', 'v2_cand_plate', 6), years], ends: `He won't take it without a receipt, and he won't write a receipt without the names. There's a brass plate in the hall now, that says who gave what to the widows of Local 791. [shoebox:yes? {two} has been twice to look at it, and the second time {two.he} brought a photographer.|{one} has been twice to look at it, and the second time {one.he} brought a photographer.]` },
        less: { say: `"Nobody offered me anything."`, hint: `He'd sleep better. Or you would.`, does: [new Name('cunning', 1), years], ends: `"No," he says. "No, why would they?" He stirs his coffee. "Nothing at all?" he says, some time later.` },
        ask: { say: `Ask him to find {pal} something on Pier Nine.`, if: 'pal', hint: `It's only a small thing. It'd be as well to know.`, does: [new Esteem('man', 'v2_cand_first_no', 6), years], ends: `"No," he says, and he's so pleased with how it sounds that he says it again. You're the first person that he has said it to. He says that he'd been wondering who it would be.` },
      },
    },
    line: {
      stamp: 'TEN TO EIGHT', art: 'piers', mood: 'plain', size: 0.5, with: ['man', 'chair'], broken: 'buried',
      title: 'They still ask him',
      words: `{chair.name} is president of Local 791. {man} is in the line on Pier Nine every morning with everybody else, and every morning the hiring boss looks at his hat and goes on to the next one. It's been two weeks.[table:hurt? His arm's still in the sling from the coal stairs, so the boss has a reason, for once. He knows that it was {one}, {two} and {three} who sent those men.|] He won't take a cent from you. [word:given? He has asked if your word's still running, and says that he hopes so.]\n\nThere's this, though. If the sling's frayed, or there's something leaking in the hold, nobody picks up a hook until they've looked along the line. "What does {man.last} say?" they ask. He isn't even working.`,
      answers: {
        fix: { say: `Have a word with the hiring boss.`, hint: `He'd be working by Thursday, and he'd know why by Friday.`, does: [new Slight('man', 'v2_cand_brass', 6), new Dread('chair', 'v2_cand_word_had', 6), years], ends: `On the Thursday he's called first, before anybody. He looks at the brass check in his [table:hurt? good |]hand, and he looks down the pier for you. Then he gives it to the man next to him. They have to call him again on the Friday, and in the end he's hungry.` },
        keep: { say: `[word:given? Keep away. You said that you would.|Keep away. It's what he asked for.]`, hint: `He's had two weeks without a day's pay.`, does: [new Bond('man', 'v2_cand_kept_away', 14), years], ends: `On the sixteenth morning the hiring boss calls forty names, and nobody moves. It lasts a whole minute. Then he calls {man}'s, and they all bend down together and pick up their hooks.` },
        rain: { say: `Go down there, and ask him if it's going to rain.`, hint: `In front of everybody. It needn't matter what you ask.`, does: [new Bond('man', 'v2_cand_rain', 12), new Learns('you', 'presence', 0.4), years], ends: `He looks at the sky for some time. Two hundred men wait to hear. "After dinner," he says. The hiring boss has been looking at you, and at him, and now he looks at his list again. It rains at ten past one.` },
      },
    },
    pine: {
      stamp: 'YOUR KITCHEN', art: 'door', mood: 'dark', size: 0.7, with: ['man', 'chair'], broken: 'buried',
      title: 'It was only pine',
      words: `{man} won't sit down. He has got something under his [table:hurt? good |]arm, in a wet sack, and he puts it on the kitchen table. It's a box with a 14 on it. It came up on Tuesday beside Pier Nine, he says, and knocked on the steps all night until somebody went down to it with a hook. That's pine for you.\n\nHe hasn't opened it and he hasn't told anybody. He's been president for a fortnight. He's got them a second tap, for four thousand men, and they've been asking for it for eleven years. "I thought that you might know how it came to be in the water," he says.[table:hurt? His other arm's still strapped up. He knows who sent the men to the coal stairs, and he hasn't asked you what you told them.|]`,
      answers: {
        open: { say: `"I let it go in. Open it."`, hint: `He'd do the counting himself, and he'd do as it said.`, does: [new Bond('man', 'v2_cand_opened', 8), new Wound('man', 'v2_cand_sank', 8), new Name('honour', 5), new Marks('path', ''), years], goes: [
          { when: (s) => s.x.fate === 'win' || (s.x.fate === undefined && s.rng.chance(pull(s))), ends: `He dries them along the stove rail, and does it in fives. [fate:win,lose? You could tell him how it comes out, and you don't.|] It takes until two in the morning[table:hurt?, with the one hand|]. A hundred and thirty. He'd have been in by fifty, by himself. He does it once more, and then he looks at you, and you'd rather that he had shouted. "You could have had that for nothing," he says.` },
          { does: [loses], ends: `He dries them along the stove rail, and does it in fives. [fate:win,lose? You could tell him how it comes out, and you don't.|] It takes until two in the morning[table:hurt?, with the one hand|]. Eighty-eight. He puts them back in the box in order. At eight o'clock he carries it up to the hall, and gives {chair.name} the keys, and shows {chair.him} how the new tap works.` },
        ] },
        burn: { say: `Open the stove door.`, hint: `He'd be able to keep the tap. He might even hold the box.`, does: [new Marks('path', 'yes'), new Marks('burnt', 'yes'), new Secret('man', { kind: 'record', severity: 2 }), turns, new Name('honour', -5), years], ends: `He stands there until the kettle boils. Then he holds the box[table:hurt? against his chest|] while you do it, and hands them to you a few at a time, so that they'll catch. On the way out he asks what he owes you.` },
        lie: { say: `"I've no idea."`, hint: `He'd know. He'd have to decide what to do about knowing.`, does: [new Marks('path', 'cold'), new Wound('man', 'v2_cand_sank', 14), years], ends: `"No," he says. He pulls the sack up round it again, quite carefully, because of your floor. He has it under his [table:hurt? good |]arm all the way down the street, and people say good morning to it.` },
      },
    },
    told: {
      stamp: 'YOUR KITCHEN', art: 'door', mood: 'dark', size: 0.6, with: ['man', 'two', 'chair'], broken: 'buried',
      title: 'What he\'d heard',
      words: [
        ['table:gave', `[won:yes? {man} is president of Local 791, with his arm in plaster.|{chair.name} is president of Local 791. {man} has his arm in plaster, and can't work until it's off.] He's come up your stairs one at a time, because of the ribs, and he won't sit down.\n\n"They were very civil," he says. "They told me who'd said that they could." He isn't loud about it. He isn't even angry, as far as you can see. He'd just like to know if it's so.`],
        `{two.name} has been to see {man}. [won:yes? {two.He} wanted to shake the hand of the new president of Local 791, and to know when the coffee money starts.|{two.He} wanted to say that there were no hard feelings about the election.] {two.He} was very friendly, and said that {man} couldn't have a better owner than you.\n\n{man} tells you this standing up in your kitchen, with his hat on. [won:no? He's thought about why Pier Fourteen turned round, and now he knows.] "Is that what you told them?" he says.`,
      ],
      answers: {
        river: { say: `"You'd have been in the river by the Friday."`, if: '!table:gave', hint: `It's true. He might have thought of it himself.`, does: [new Slight('man', 'v2_cand_claimed', 8), years], ends: `"I know," he says. "I'd allowed for that." He had, too. He'd paid up his burial club to the end of the year. It's a long time before he takes the hat off, and he keeps it on his knee.` },
        unsay: { say: `Go back to the three of them, and say that he isn't.`, if: '!table:gave', hint: `You'd be telling them that you'd lied, and they might stop being careful of him.`, does: [new Bond('man', 'v2_cand_unsaid', 16), new Slight(three_, 'v2_cand_lied', 8), new Standing(-4), new Name('honour', 5), years], ends: `They're polite about it. "So you lied to us," {two} says, "about an honest man." Your chair's in a draught the next time that you're asked anywhere. But they leave him alone. {one} says that anybody who'll make a person go through that must be somebody's.` },
        little: { say: `"Then be mine, a little. Who does it hurt?"`, if: ['table:claimed', 'won:yes'], hint: `He's got four thousand men now, and three people waiting for the coffee money. It goes by your presence.`, goes: [
          { odds: by('presence', 0.15), does: [new Marks('path', 'yes'), new Secret('man', { kind: 'record', severity: 2 }), turns, years], ends: `He looks at the chair for a while, and then he pulls it out. "How little?" he says.` },
          { does: [new Marks('path', 'cold'), new Wound('man', 'v2_cand_claimed', 14), years], ends: `"That's what I came to hear," he says. He puts the chair straight, though he hadn't moved it.` },
        ] },
        letter: { say: `"I gave you my word that I wouldn't help. I didn't."`, if: 'table:gave', hint: `Nobody could say that you hadn't kept it.`, does: [new Marks('path', 'cold'), new Wound('man', 'v2_cand_gave_up', 16), years], ends: `"No," he says. "Nobody could say that." He goes to put his hat on with the one hand, and it falls, and he won't be helped with that either.` },
        afraid: { say: `"It's so. I was afraid of them."`, if: 'table:gave', hint: `You've never told anybody that you were.`, does: [new Slight('man', 'v2_cand_gave_up', 8), new Bond('man', 'v2_cand_afraid', 8), years], ends: `He sits down then, with the plaster on the table between you like something that he's brought to sell. "So was I," he says. He stays to supper. You have to cut up his bread.` },
        doctor: { say: `Offer to pay for the doctor.`, if: 'table:gave', cost: 'bill', booked: 'a doctor, for somebody else\'s arm', hint: `It'd be help. But the election's over.`, does: [new Marks('path', 'cold'), new Wound('man', 'v2_cand_gave_up', 10), years], ends: `"Whose is it?" he says, looking at the money. You have to think about that, and he waits while you do. In the end he takes it, because the doctor's got children too, and he writes down what it comes to.` },
      },
    },

    // -------------------------------------------------------------- years later
    pier: {
      stamp: 'THREE YEARS ON', art: 'piers', mood: 'tense', size: 0.8, with: ['man', 'fled'], broken: 'buried', meets: ['fled', 'tec'], brings: runs,
      title: 'Not on his pier',
      words: `There's a warrant out for {fled.name}. [same:yes? It's for another of {fled.his} presents.|{fled.He}'s your {fled.kin}, and it's for something that {fled.he} did for you.] {fled.He} has to be on a boat tonight, and every pier on the water is shut or watched except {man}'s. [seat:yes? He's still president.|He isn't president of anything, but nothing moves on Nine unless he nods.] [table:hurt,gave? His arm set crooked after the coal stairs, and he hasn't forgotten who sent the men.|] You find him at the coffee stall, at the shape-up, with sixty men in the line, and you ask him with your back to all of them.\n\n"No," says {man}. He says it so that they can hear it on Ten. "You're a thief, and so's everybody that you ever ate with, and you've never done a day's work on this water. Get off my pier. And you owe me two marbles."`,
      answers: {
        run: { say: `Run.`, hint: `You're {you.age}, and there are sixty men watching. It'd be all over the waterfront by dinner time.`, does: [sails, new Talk(1, 0), new Standing(-2), new Then('stall', [3, 6])], ends: `You run. He comes after you with a hook in his [table:hurt,gave? good |]hand, shouting about marbles, past the whole of the line, and they cheer him all the way to the gate. You look round from the corner. There are two men behind the coffee stall, with one cup between them, and they're laughing so much that one of them has had to put his notebook down.` },
        back: { say: `Tell him what he is, just as loudly.`, hint: `You'd have to mean it, or sound as if you did. It goes by your presence.`, goes: [
          { odds: by('presence', 0.25), does: [sails, new Then('stall', [3, 6])], ends: `You tell him about his handbills, his hat and his fish box, and what sort of a person can't take a kindness. It's all true, which helps. He gives you some of it back. It's only when you've both run out of breath that you see the two men behind the coffee stall, with one cup between them, writing nothing down.` },
          { does: [...taken, new Heat(6), new Then('stall', [3, 6])], ends: `"After everything that I've done for you," you say, and you hear yourself, and you go on, "and all I want is a boat." {man} shuts his eyes. Somebody behind the coffee stall has turned over a page.` },
        ] },
        quiet: { say: `Step closer, and ask him again, quietly.`, hint: `He's never refused you anything without a reason.`, does: [...taken, new Heat(8), new Then('stall', [3, 6])], ends: `"{fled} has to be away by midnight," you say. He puts his whole [table:hurt,gave? good |]hand on your chest, and pushes. "Two," he says, with his teeth shut. "Marbles." You look round then. There are two men behind the coffee stall, with one cup between them, and one of them's asking the other how to spell it.` },
        look: { say: `Look behind you.`, hint: `Whoever's there would see you do it.`, does: [sails, new Heat(5), new Then('stall', [3, 6])], ends: `There are two men behind the coffee stall, with one cup between them and one notebook. They see you see them. They haven't got anything to write down yet, so they put their hats straight, and the three of you go for a walk to the precinct. You're there until six. {fled}'s name is chalked up on the wall there with the others that they want, and nobody has thought to ask you about it.` },
      },
    },
    stall: {
      stamp: 'THE END OF THE WEEK', art: 'street', mood: 'plain', size: 0.6, with: ['man'], broken: 'buried',
      title: 'Behind the coffee stall',
      words: `They were detectives[tec? , and one of them was {tec.name}]. They'd been there since the Sunday. [boat:yes? At ten past eleven that night a barge went out on the tide with a load of ashes, and {fled} went with it, under a tarpaulin, holding a cheese sandwich. The bargeman had shown {fled.him} where to lie down, and wouldn't say who'd asked him to.|They'd picked up {fled} by six o'clock. A barge had gone out that night with a load of ashes, and it had waited for ten minutes, with a space under the tarpaulin.]\n\nEverybody on the water knows that {man} has never told a lie. So they all believe what he said about you, every word. He can't take it back without telling them why. He can't come to your kitchen any more, either.[table:hurt,gave? He carries that arm a little out from his side, and will now for good.|]`,
      answers: {
        marbles: { say: `Send him two marbles.`, hint: `No name on them. He'd know who from.`, does: [new Bond('man', 'v2_cand_marbles', 22), new Name('honour', 2)], ends: `You have to buy a whole bag. A boy takes them down to Pier Nine in an envelope, and in the afternoon the same boy brings them back. He says that he's been told to tell you they're the wrong ones, and that you still owe two.` },
        door: { say: `Go to his door, after dark.`, hint: `If anybody saw you there, it'd all have been for nothing.`, does: [new Bond('man', 'v2_cand_marbles', 16), new Heat(1)], ends: `He opens it four inches, on the chain. He's got a napkin in his collar. He looks past you, at the street. "You owe me two marbles," he says, very low, and he shuts it.\n\nYou go home over the roofs. There's somebody in the doorway across the road, lighting a cigarette.` },
        right: { say: `Tell everybody that he's right about you.`, hint: `For once, they'd believe you, and so might somebody at the precinct. [won:no? Down on the water they might think again about who they want.|It'd do him no harm on the water.]`, does: [new Bond('man', 'v2_cand_he_was_right', 18), new Talk(2, -4), new Heat(8), new Esteem('man', 'v2_cand_he_was_right', 8), elects], ends: [
          ['won:no', `You say it at the barber's, and it's on the piers before your hair's dry. A man who'd say that to your face, and be right, is the man for them. They turn {chair.name} out inside the month and put {man} in. You get a folder to yourself at the precinct. There's a notice at the coffee stall that says you're not to be served, and the new president has signed it.`],
          `You say it at the barber's, and it's on the piers before your hair's dry. They're proud of him down there. At the precinct they start a folder with your name on it, and it's thick by Friday. There's a notice up at the coffee stall now, that says you're not to be served. He wrote it out himself, and he's got the spelling of your name right.`,
        ] },
      },
    },
    yes: {
      stamp: 'THREE YEARS ON', art: 'piers', mood: 'plain', size: 0.7, with: ['man', 'fled'], broken: 'buried', meets: ['fled'], brings: runs,
      title: '"Of course," he says',
      words: `There's a warrant out for {fled.name}. [same:yes? It's for another of {fled.his} presents.|{fled.He}'s your {fled.kin}, and it's for something that {fled.he} did for you.] {fled.He} has to be on a boat tonight, and {man} has the only pier that isn't watched. [seat:yes? He's got an office now, with a carpet in it.|He isn't president now. He's kept the office, and the carpet.] [table:hurt,gave? The arm from the coal stairs set crooked. He pours your coffee with the other one.|]\n\n"Of course," says {man}. He doesn't lower his voice. "Pier Nine, at ten. Bring {fled.him} in by the front." There are two detectives at the coffee stall outside, and he lifts a finger to them through the window, and they lift their cups. "It's {fare}, for anybody," he says kindly. "Call it half, for you."`,
      answers: {
        half: { say: `Pay him the half.`, hint: `It's a good price. He's doing you a kindness.`, does: [sails, (s) => pay(s.w, -s.n('fare') / 2, 'a place on a boat')], ends: `He counts it, and gives you back a five that had been sticking to another one. "You want to watch that," he says. "Not everybody's honest."` },
        full: { say: `Pay him what anybody pays.`, hint: `He'd see what you meant by it.`, does: [sails, (s) => pay(s.w, -s.n('fare'), 'a place on a boat'), new Esteem('man', 'v2_cand_paid_full', 4)], ends: `He looks at it, and squares up the edges, and it goes in the drawer with the rest. There's a good deal of the rest. Then he writes you out a receipt, and signs it with all his names.` },
        what: { say: `Ask him about the marbles.`, hint: `He'd charge you the half all the same.`, does: [sails, (s) => pay(s.w, -s.n('fare') / 2, 'a place on a boat')], ends: `"What marbles?" he says. He'd really like to help. {fled} is on the water by half past ten, in a cabin, with a basin and a clean towel.` },
      },
    },
    cold: {
      stamp: 'THREE YEARS ON', art: 'piers', mood: 'dark', size: 0.7, with: ['man', 'fled'], broken: 'buried', meets: ['fled'], brings: runs,
      title: 'He has a list to read',
      words: `There's a warrant out for {fled.name}. [same:yes? It's for another of {fled.his} presents.|{fled.He}'s your {fled.kin}, and it's for something that {fled.he} did for you.] {fled.He} has to be on a boat tonight, and every pier on the water is shut or watched except {man}'s. He hasn't been in your kitchen since the election. [table:hurt,gave? His arm set crooked after the coal stairs, and he knows who sent the men.|] You find him at the coffee stall, at the shape-up, with sixty men waiting, and you ask him with your back to them.\n\n"No," says {man}. He doesn't raise his voice at all. He looks over your shoulder for a moment, and then at you. Then he goes back to his list.`,
      answers: {
        ask: { say: `Ask him again. Tell him that it's for {fled}.`, hint: `He's a kind man. He might do it for somebody else.`, does: [...taken, new Heat(8)], ends: `"I heard you," he says. "So did they." There are two men behind the coffee stall, with one cup between them and a notebook. "They've been there since Sunday," says {man}, and he turns over the page of his list. "You didn't ask." They have {fled.first} by six o'clock.` },
        look: { say: `See what he was looking at.`, hint: `He looked for a good second and a half.`, does: [new Heat(3)], goes: [
          { odds: by('cunning', 0.35), does: [sails, new Learns('you', 'cunning', 0.5)], ends: `There are two men behind the coffee stall, with one cup between them. You ask them the way to the ferry. {fled} goes out of the city that night in the back of a hearse, by road, lying very still. You never find out if {man} meant you to see them. You've been over it often enough: it was a second and a half.` },
          { does: taken, ends: `There are two men behind the coffee stall, with one cup between them. You ask them the way to the ferry, and they tell you, and they come with you. They've had {fled} since seven o'clock. {man} is reading out names, and when he gets to the end he folds the paper in four and looks at the water.` },
        ] },
        other: { say: `Leave him to his list, and find some other way.`, hint: `There isn't one, or you wouldn't be here. It goes by your nerve.`, goes: [
          { odds: by('nerve', 0.2), does: [sails], ends: `You take a rowing boat that belongs to the yacht club, and you do the rowing. {fled} is sick twice before the breakwater. A freighter lets a ladder down. When you've got the boat back it's light, and there's a figure standing on the end of Pier Nine with his hands in his pockets. He watches until you've tied up.` },
          { does: taken, ends: `You take a rowing boat that belongs to the yacht club. You're sixty yards out when they put the lamp on, and {fled} stands up, which nobody should do in a rowing boat. They pull you both out. They're only interested in the one of you.` },
        ] },
        sorry: { say: `Tell him that you're sorry about the box.`, if: 'sunk:yes', hint: `In front of sixty men, and three years late.`, does: [new Bond('man', 'v2_cand_afraid', 10), ...taken], ends: `He stops reading. "It's in my cellar," he says. "I keep potatoes in it." Then he takes you by the sleeve and turns you round, the way that you'd turn a child, so that you can see the two men behind the coffee stall. They've heard about the box now. They've written it down.` },
      },
    },
    buried: {
      stamp: 'PIER NINE', art: 'church', mood: 'warm', size: 0.4,
      title: 'What does he say?',
      words: [
        ['man', `{man} has gone away for a while. Nobody on Pier Nine will say where, or they all say somewhere different. [table:hurt,gave? His arm never did set right.|] His hook's still on its nail. When there's something leaking in the hold they look along the line for him, and then they look at the hook.`],
        `{man.name} is dead. They've stopped work on eleven piers, and there are men walking behind him who've never been seen in a collar. The line goes past him for two hours. Somebody's put his hook in with him[table:hurt,gave?, on the side of the good arm|]. Everybody has got something to say about him, and it's all the same thing.`,
      ],
      answers: {
        marbles: { say: `Go down there, and leave two marbles.`, hint: `Nobody would know what it meant.`, does: [new Name('honour', 2)], ends: `You have to buy a whole bag. You put two of them where he'd find them, and give the rest to a boy, who wants to know what's the matter with those two.` },
        still: { say: `Stand at the back.`, hint: `He never did want any help from you.`, does: [new Learns('you', 'discretion', 0.3)], ends: `[won:yes,no? An old docker next to you says that he voted for him, on Fourteen. He says it twice. You've never met anybody from Fourteen who didn't.|An old docker next to you says that he'd have won. He still has one of the fifty handbills. He's had it folded up in his hat, to keep the rain out.]` },
      },
    },
  },
  memories: {
    v2_cand_word: '{who} gave {you} {who}\'s word in {yr} that {you} wouldn\'t be helped.',
    v2_cand_straight: '{you} asked for a promise in {yr}, and {who} said no, which was honest.',
    v2_cand_posters: '{who} had a whole waterfront of posters taken down for {you} in {yr}, and {you} had to put them back.',
    v2_cand_dear: '{who} told {you} in {yr} that an honest docker would come expensive.',
    v2_cand_took: '{who} took {your} money in {yr} to call somebody off, and he won.',
    v2_cand_boat: 'There was a warrant out for {you} in {yr}, and {who} found a way out of the city.',
    v2_cand_admired: '{who} told {you} in {yr} that somebody was nobody\'s, and {you} has never heard it done better.',
    v2_cand_bid: '{who} had {you} bidding against a cake in {yr}.',
    v2_cand_nobody: '{who} told {you} in {yr} that nobody was paying for a candidate. It turned out to be so.',
    v2_cand_gave_back: '{who} counted the money back onto the table in front of {you} in {yr}, every cent.',
    v2_cand_asked_me: '{you} was asked on the coal stairs in {yr} who was paying, and {who} had told them the same.',
    v2_cand_present: '{you} brought {who} a ballot box in {yr}, and was told to put it back.',
    v2_cand_liked_it: '{you} brought {who} a ballot box in {yr}. {who} liked it.',
    v2_cand_rang: '{who} rang {you} up in {yr} on the night of the count, and said where the box was.',
    v2_cand_owned_up: '{who} stood on a platform in {yr} with a pair of pliers, and told everybody.',
    v2_cand_wire: 'Somebody mended a ballot box in {yr} with a piano wire, and {you} has always thought that it was {who}.',
    v2_cand_price: '{who} told {you} in {yr} what {you} had been worth, to the nickel.',
    v2_cand_fund: '{who} gave the burial fund a shoebox and a cake in {yr}.',
    v2_cand_plate: '{you} is on a brass plate in the hall of Local 791, for something that {who} did in {yr}.',
    v2_cand_first_no: '{who} was the first person that {you} ever said no to as president, in {yr}.',
    v2_cand_brass: '{who} had {you} called first in {yr}, before the whole line.',
    v2_cand_word_had: '{who} had a word with {your} hiring boss in {yr}.',
    v2_cand_kept_away: '{who} had promised to keep out of it in {yr}, and kept out of it.',
    v2_cand_rain: '{who} came down to the line in {yr}, in front of everybody, and asked {you} if it would rain.',
    v2_cand_opened: '{who} owned up in {yr} about a box, and sat there while {you} counted it.',
    v2_cand_sank: '{who} let three hundred votes go into the river in {yr}, so that {you} would win.',
    v2_cand_claimed: '{who} told three families in {yr} that {you} was bought and paid for.',
    v2_cand_unsaid: '{who} went back to three families in {yr} and said that {you} wasn\'t anybody\'s.',
    v2_cand_lied: '{who} told {you} in {yr} that a docker was spoken for, and then came back and said that he wasn\'t.',
    v2_cand_gave_up: '{who} told them in {yr} that they could do what they liked with {you}.',
    v2_cand_afraid: '{who} said a thing to {you} in {yr} that it would have been easier not to say.',
    v2_cand_marbles: '{who} owes {you} two marbles.',
    v2_cand_he_was_right: '{you} said what {who} was, in front of sixty men, and {who} went round telling everybody that it was true.',
    v2_cand_paid_full: '{who} paid {you} the full price in {yr}, and wanted a receipt.',
  },
  after: (s) => (s.x.won === undefined ? undefined : s.x.table === 'book' && s.x.word === 'given' ? 'When Local 791 elected an honest man, three families offered {you} money to call him off, and nobody would believe that he wasn\'t for sale.' : s.x.boat !== undefined && s.x.path === undefined ? 'An honest man once told sixty dockers what {you} was, at the top of his voice, on Pier Nine.' : 'The year that an honest man stood for president of Local 791, he came to {you} and asked not to be helped.'),
});
