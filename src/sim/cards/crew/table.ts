// What is said at the table: a capo's complaint and the player's own, a hand that is offered, the news of a friend, the hat that goes
// round, and the turnings that change a man.
import { askBoss, asker, askOdds, mine, mineText } from '../../gripeletters';
import { bossWould, crewsOf, doFix, drugSide, fixesFor, gripeLine, rateOf, type FixKey } from '../../gripes';
import { settleHat } from '../../coolheat';
import { members } from '../../outfits';
import { dateOf, yearOf } from '../../calendar';
import { CELL, friendBar, friendsOf, isFriend, makeFriends, recall, tieAnswered, toldSo, turnOf } from '../../ties';
import { leanWay, turn, TURNING, wayOpen } from '../../turnings';
import { dollars, Later, ReasonPart, SumPart } from '../../directors/parts';
import { has } from '../../scenekit';
import { first, He, memoryLine, nm, numberWord } from '../../text';
import type { Person } from '../../types';
import { age, getRel, isAlive, loyalty, P, remember } from '../../world';
import type { Answer } from '../card';
import { EVENT, Order } from '../formula';
import { Esteem, Slight } from '../results';
import { addWords, type Line } from '../say';
import type { Stage, When } from '../stage';
import { closed, CrewCard, deadOrAlive, not, note, them } from './kit';

// ---------------------------------------------------------------- a capo has something to say

const SETTLED = 'It had settled itself before the letter was opened.';
const askerOf = (s: Stage) => asker(s.c, s.x);
const heard: When = (s) => !!askerOf(s);
const pct = (n: number) => `${Math.round(n * 100)}%`;
addWords({
  crewrate: (s) => { const a = askerOf(s)!; return pct(rateOf(a.o, a.k.id)); },
  crewgripe: (s) => { const a = askerOf(s)!; return gripeLine(s.w, a.o, a.k, a.key); },
});
const gripeOf = (s: Stage) => { const a = askerOf(s); return a ? a.k.gripes?.[a.key] ?? 0 : 0; };
const fond = (s: Stage) => loyalty(s.w, askerOf(s)!.k.id, s.you.id) >= 45;
const bitter: When = (s) => gripeOf(s) >= 32, warm: When = (s) => gripeOf(s) < 32 && fond(s), about: When = (s) => gripeOf(s) < 32 && !fond(s);
const hates: When = ['key:drugs', (s) => !!drugSide(s.w, s.p('who')!).hates], wants: When = ['key:drugs', (s) => !drugSide(s.w, s.p('who')!).hates];
const many: When = (s) => { const a = askerOf(s); return !!a && (crewsOf(s.w, a.o).get(a.k.id)?.men.length ?? 0) >= 5; };
/** What he says when the others have gone, for each thing that a capo can have against the house. {crewgripe} is the same with the numbers in. */
const SAYS: readonly (readonly [When, string])[] = [
  ['key:cut', `{who.full} waits until the others have gone and then doesn't go. “I send {crewrate} up those stairs every month,” {who.he} says. “I been trying to think what comes back down.” {crewgripe}`],
  ['key:cut', `{who.full} has a pencil behind one ear and a sum on a paper bag. {crewgripe} {who.He} has done it three ways, and it comes out the same each time. “Maybe I added wrong,” {who.he} says, and turns the bag round. “You look.”`],
  ['key:cut', `{who.full} cut up {who.his} steak, counted the pieces, and moved your share of them over to your plate. {crewgripe} “I do that every month,” {who.he} says. “I wanted you to see me do it.” You had eaten already. {who.He} watched until you picked up a fork.`],
  ['key:cut', `“That one's mine,” says {who.full}, about the chair {who.he} has carried in from the car. {who.He} has paid for all the others in here twice over, {who.he} says, so {who.he} thought {who.he} would like to sit in one that {who.he} owns. {crewgripe}`],
  ['key:outgrown', `The door shuts behind the last of them, and {who.full} is still in {who.his} seat. “My guys ask me things,” {who.he} says. “They used to ask you. I'm just telling you, so you hear it from me.” {crewgripe}`],
  [['key:outgrown', many], `{who.full} was late, because there was nowhere to put the car. {who.His} own men had taken the whole street. {crewgripe} “I don't tell them to come,” {who.he} says. “They just come.” {who.He} looked out at them, and one of them waved.`],
  ['key:outgrown', `Somebody stood up when {who.full} came in, and then the whole room did, and you were sitting in it. {crewgripe} {who.He} told them all to sit down. “You see how it is,” {who.he} says to you, when the two of you are alone. “I got to have something to tell them.”`],
  [['key:outgrown', many], `“They sat me with the capos,” says {who.full}, who has been to a wedding. “There was one there with two men. He told me about the both of them.” {crewgripe} {who.He} wants to know what it says beside {who.his} name in your head, because {who.he} wouldn't mind seeing it on a card.`],
  ['key:war', `“I go to the funerals,” says {who.full}, once the room is empty. “I stand there. The mother looks at me. What do I tell her it was for? You tell me and I'll tell her.” {crewgripe}`],
  ['key:war', `{who.full} keeps the black coat in the car now. It's quicker. {crewgripe} {who.He} would like somebody to tell {who.him} what the war is about. {who.He} would like it to be you, {who.he} says, and {who.he} would like it to be before the next one.`],
  ['key:war', `{who.full} spread a map of the city over your lunch. “Which street did we get?” {who.he} says. “I can't find it.” {crewgripe} You still had the salt in your hand, and {who.he} asked you not to put it down on {who.his} corner.`],
  ['key:war', `{who.full} wouldn't sit, because there was glass in the hem of {who.his} coat, off {who.his} own street, and {who.he} didn't want it in your carpet. {crewgripe} “I'm not saying we shouldn't have,” {who.he} says. “I'm saying I read about it in the paper.”`],
  [hates, `“My father shook your hand,” says {who.full}, which isn't true, but you know what {who.he} means. “We had one rule in this house. One.” {crewgripe}`],
  [hates, `{who.full} put a small paper packet on your table and took {who.his} hand away from it fast. {who.He} had it off a boy outside the school. {crewgripe} “I took it off him like a nun,” {who.he} says. “Then I'm standing there. I didn't know who I give it to.”`],
  [hates, `{who.full} didn't touch the veal. {who.He} asked who had paid for it. {crewgripe} “I'm only asking,” {who.he} says. “A person likes to know what they're chewing.” After that nobody else at the table was hungry either.`],
  [wants, `“There's a kid on my corner, nineteen, he's got a car I can't afford,” says {who.full}. “I looked in the window of it. It's got a little bar in it.” {crewgripe}`],
  [wants, `“Guess what that cost,” says {who.full}, and shows you a photograph of a house with a pool. It belongs to somebody who used to hold {who.his} coat. {crewgripe} You guessed. {who.He} pointed at the ceiling, and you guessed again.`],
  [wants, `{who.full} had three offers last month, and said no to three offers, and thinks you should know what no costs. {who.He} has it written down. {crewgripe} You looked at the paper, and then you counted the noughts with your finger.`],
  ['key:inside', `“{Crewshe} came to my house,” says {who.full}. “With the kids. I gave {crewher} what I had on me. I had eleven dollars on me.” {crewgripe}`],
  ['key:inside', `{who.full} has been upstate, on the bus, with a bag of oranges. “The guy looks at the oranges,” {who.he} says. “Then he looks at me.” {crewgripe} {who.He} brought the oranges back. They're on your table, in the bag.`],
  ['key:inside', `{who.full} took a gas bill out of a shoebox and put it on your table. Then a dentist's bill, and one from a school, and none of them had {who.his} name on. {crewgripe} “I'm not asking,” {who.he} says, squaring them up. “I just ran out of places to keep them.”`],
];
/** How long he has been carrying it, and who has heard it already. */
const TAILS: readonly (readonly [When, readonly string[]])[] = [
  [bitter, [`It has been like this a long time, and {who.he} is past being polite about it.`, `{who.He} said all of it with {who.his} coat on.`, `It isn't the first time that {who.he} has said it, and there was a time when {who.he} smiled.`]],
  [warm, [`{who} is fond of you, and it took {who.him} a month to bring it up.`, `{who.He} said twice that it was nothing against you, and asked if you'd been sleeping.`, `{who.He} would sooner have had a tooth out than say so to you, and {who.he} said that too.`]],
  [about, [`{who} has said it to other people first.`, `You had it from the barber on Monday, nearly word for word.`, `It came out very smooth, for something that {who.he} was saying for the first time.`]],
];
const gripeAsk = new CrewCard('gripe_ask', {
  formula: EVENT, stamp: 'YOUR TABLE', art: 'door', waits: null, domain: 'table', gone: SETTLED,
  cast: { who: them(), key: new ReasonPart(['cut', 'outgrown', 'war', 'drugs', 'inside']) },
  title: [
    '{who} has something to say', '{who}, after the others have gone', ['key:cut', 'What {who} pays'], ['key:cut', '{who} has done a sum'], ['key:outgrown', 'How big {who} has got'], ['key:outgrown', 'So many men, {who}'],
    ['key:war', '{who} would like to know what it\'s for'], ['key:war', 'What the war has cost {who}'], ['key:drugs', '{who} and the powder'], ['key:inside', 'What {who} gave out of {who.his} own pocket'],
  ],
  words: [
    ...SAYS.flatMap(([key, said], i) => TAILS.map(([tail, after]) => [[heard, key, tail], `{crewmonth}. ${said} ${after[i % after.length]}`] as const)),
    [not((s) => !!askerOf(s)), SETTLED],
  ],
  answers: { no: { say: 'Leave it', ends: SETTLED } },
  auto: (s) => { const a = askerOf(s); return a ? bossWould(s.c, a.o, s.you, a.k, a.key) : 'no'; },
}, {
  answers: (s) => {
    const a = askerOf(s);
    if (!a) return gripeAsk.def.answers;
    return Object.fromEntries(fixesFor(s.w, a.o, a.k, a.key).map((f): [string, Answer] => [f.key, {
      say: f.label, hint: f.hint, if: () => !f.bar,
      does: [(t) => { const m = askerOf(t); t.x.out = m ? doFix(t.c, m.o, m.k, m.key, f.key as FixKey) : SETTLED; }], ends: '{crewout}',
    }]));
  },
});

// ---------------------------------------------------------------- his own complaint

const mineOf = (s: Stage) => mine(s.c, s.x);
const aggrieved: When = (s) => !!mineOf(s);
addWords({
  crewmine: (s) => {
    const m = mineOf(s)!, said = mineText(s.w, m.o, m.k, m.b, m.key);
    return s.holds('a nephew') ? said : said.replace('what your nephew was carrying', 'what one of your own was carrying');
  },
  crewaskodds: (s) => { const m = mineOf(s)!; return pct(askOdds(s.w, m.b, m.k)); },
});
const talk = (s: Stage) => {
  const m = mineOf(s)!;
  s.x.out = talkItOver(s, m);
};
/** Said to the other capos, over cards. */
function talkItOver(s: Stage, m: NonNullable<ReturnType<typeof mine>>): string {
  const { w } = s;
  const same = members(w, m.o).filter((y) => y.rank === 'capo' && y.id !== m.k.id && (y.gripes?.[m.key] ?? 0) >= 4);
  for (const y of same) { y.gripes![m.key] = Math.min(60, y.gripes![m.key]! + 9); remember(w, y.id, m.k.id, { kind: 'esteem', act: 'listened', w: 6 }); }
  const back = s.rng.chance(0.3);
  if (back) remember(w, m.b.id, m.k.id, { kind: 'slight', act: 'made_demands', w: 9 });
  return `${same.length ? `You said it over cards, as a joke. ${same.length === 1 ? `${nm(same[0])} didn't laugh, and stayed behind to help you put the chairs up.` : `${numberWord(same.length).replace(/^./, (q) => q.toUpperCase())} of the others didn't laugh.`}` : 'You said it over cards, as a joke. They laughed. It turned out they thought it was a joke.'}${back ? ` ${first(m.b)} has heard about it. ${first(m.b)} told you the joke back.` : ''}`;
}
const gripeMine = new CrewCard('gripe_mine', {
  formula: EVENT, stamp: 'YOUR CREW', art: 'table', waits: null, gone: SETTLED,
  cast: { key: new ReasonPart(['cut', 'outgrown', 'war', 'drugs', 'inside']), boss: new Later() },
  title: [['key:cut', 'What goes up the stairs'], ['key:cut', 'Your share of it'], ['key:outgrown', 'The front room'], ['key:outgrown', 'Big enough'], ['key:war', 'Somebody else\'s war'], ['key:drugs', 'The one rule'], ['key:inside', 'The envelopes']],
  words: [
    [aggrieved, `{crewmonth}. {crewmine} Your men have started bringing it up. They bring it up when they think you're not listening, a little louder than they need to.`],
    [aggrieved, `{crewmonth}. {crewmine} You said so out loud in the car last night, and the boy who was driving said, “That's what everybody says.” Then he watched the road very hard.`],
    [aggrieved, `{crewmonth}. {crewmine} You have a speech about it. You've given it to the shaving mirror so often that you know where you're going to pause, and the mirror has come round to your way of thinking.`],
    [aggrieved, `{crewmonth}. {crewmine} You were asked at dinner what was the matter, and you said nothing was the matter, and somebody moved the knives.`],
    [not((s) => !!mineOf(s)), SETTLED],
  ],
  answers: {
    ask: {
      if: aggrieved, say: 'Take it to {boss}', hint: 'About {crewaskodds} that {boss.he} listens. What {boss.he} does about it is up to {boss.him}.',
      goes: [{ when: aggrieved, does: [(s) => { s.x.out = askBoss(s.c, mineOf(s)!); }], ends: '{crewout}' }, { ends: SETTLED }],
    },
    talk: {
      if: [aggrieved, 'capos in his outfit'], say: 'Say it to the other capos', hint: 'The ones who feel the same will feel it more. It may get back to {boss}.',
      goes: [{ when: aggrieved, does: [talk], ends: '{crewout}' }, { ends: SETTLED }],
    },
    quiet: {
      say: [[aggrieved, 'Say nothing'], [not((s) => !!mineOf(s)), 'Leave it']], hint: [[aggrieved, 'It costs nothing, and it doesn\'t go away.']],
      goes: [{ when: aggrieved, ends: ['You said nothing. You paid for the coffee, and left too big a tip.', 'You let it go by. It went by slowly, and looked at you.', 'You said nothing about it, and you were short with the man who came about the drains.', 'You kept it to yourself. You keep a good many things there, and there\'s still room.'] }, { ends: SETTLED }],
    },
  },
  auto: 'ask',
}, {
  derive: (c) => { const p = c.w.people[c.w.player.charId], o = p.outfitId === null ? undefined : c.w.outfits[p.outfitId]; return { boss: o?.boss ?? '' }; },
});

// ---------------------------------------------------------------- a hand is offered

// What he says comes out of what the two of them have been through (ties.ts), what he is like and what he does all day. Of the ones that are true, one is told
const them1 = (s: Stage) => s.p('who')!;
const barOf = (s: Stage) => friendBar(s.w, s.you, them1(s), true);
const shy: When = (s) => !!barOf(s);
/** What he is like, and what he does for a living. */
const is = (...t: string[]): When => (s) => t.some((k) => has(them1(s), k));
const does = (...r: string[]): When => (s) => r.includes(them1(s).role);
const either = (...acts: string[]): When => (s) => recall(s.w, them1(s).id, s.you.id, acts) || recall(s.w, s.you.id, them1(s).id, acts);
const old = (s: Stage) => age(s.w, them1(s));
const jobsWith = (s: Stage) => s.w.player.set?.[them1(s).id] ?? 0;
/** The last piece of work that they were both on, and whether it paid. */
const lastJob = (s: Stage) => (s.w.jobs ?? []).filter((j) => j.done && [j.leader, ...j.crew].includes(s.you.id) && [j.leader, ...j.crew].includes(them1(s).id)).pop();
/** A favour has one line in text.ts, and it is the commonest thing between two people: how it ends goes by the person, so that two of them don't quote the same words. */
const BOOKS = 'It is on the books, and so is the interest.', STILL = [BOOKS, 'There was never a receipt.', 'It still comes up.', 'Nobody has mentioned paying it back.'];
const from = (s: Stage, holder: Person, doer: Person) => { const m = turnOf(s.w, holder.id, doer.id); return m ? memoryLine(s.w, holder, m, holder.id === s.you.id).replace(BOOKS, STILL[(holder.id + doer.id) % STILL.length]) : ''; };
const did = (s: Stage) => from(s, them1(s), s.you), owed = (s: Stage) => from(s, s.you, them1(s));
/** The year of the first evening that the two of them still remember. */
const since = (s: Stage) => Math.min(...(getRel(s.w, them1(s).id, s.you.id)?.mems ?? []).filter((m) => m.act === 'friends').map((m) => yearOf(m.day)));
const now = (s: Stage) => yearOf(s.w.day), month = (s: Stage) => dateOf(s.w.day).m;
const refused = (s: Stage) => toldSo(s.w, them1(s).id, 'no'), putOff = (s: Stage) => toldSo(s.w, them1(s).id, 'later');
const again: When = (s) => refused(s) !== undefined || putOff(s) !== undefined;
const before = (k: 'no' | 'later'): When => (s) => (k === 'no') === ((refused(s) ?? -Infinity) > (putOff(s) ?? -Infinity));
const cell = either(...CELL), stoop: When = (s) => s.holds(either('grew_up_together')) && Math.abs(old(s) - age(s.w, s.you)) < 5, wake: When = (s) => recall(s.w, them1(s).id, s.you.id, ['paid_respects', 'paid_funeral']);
const house = (s: Stage) => them1(s).outfitId, ours: When = (s) => house(s) !== null && house(s) === s.you.outfitId;
const hisMan: When = (s) => them1(s).capo === s.you.id, over: When = (s) => s.you.capo === them1(s).id || (s.holds(ours) && them1(s).rank === 'boss');
const CATHOLIC = ['italian', 'irish', 'puertorican', 'dominican', 'colombian', 'albanian'];
/** Nothing between them but the evenings. */
const plain: When = (s) => jobsWith(s) < 2 && !did(s) && !owed(s) && ![cell, stoop, wake, hisMan, over].some((k) => s.holds(k));
addWords({
  crewjobs: (s) => numberWord(jobsWith(s)), crewjobhood: (s) => s.w.hoods[lastJob(s)!.hood].name.replace(/^The /, 'the '),
  crewdid: did, crewowed: owed,
  /** What is behind it, in one sentence, for a telling that is about the man himself. */
  crewpast: (s) => (s.holds(cell) ? 'The two of you did your time in the same place.' : jobsWith(s) >= 2 ? `That's ${numberWord(jobsWith(s))} jobs you've been on together.` : did(s) || owed(s).replace(nm(them1(s)), He(them1(s))) || (s.holds(stoop) ? 'You come off the same stoop.' : '')),
  crewsince: (s) => String(since(s)), crewfriends: (s) => numberWord(friendsOf(s.w, s.you).length),
  crewrefused: (s) => String(yearOf(refused(s)!)), crewmonths: (s) => numberWord(Math.max(2, Math.round((s.w.day - putOff(s)!) / 30))),
});
/** The ones for a man who hasn't asked before. */
const first1 = (when: When | undefined, line: string): Line => [when === undefined ? not((s) => s.holds(again)) : [not((s) => s.holds(again)), when], `{crewmonth}. ${line}`];
const OFFERS: readonly Line[] = [
  // what they have been through
  first1((s) => jobsWith(s) >= 2 && jobsWith(s) <= 10, `“{Crewjobs},” says {who.full}, and holds up the fingers. That's how many jobs the two of you have been on. {who.He} has worked with people who run, people who talk and one who sang, and {who.he} never once had to look round for you. {who.He} thought about it with the engine off. {who.He} would like you for a friend as well, and not only for the five minutes when somebody has to watch the wall.`),
  first1((s) => lastJob(s)?.result === 'clean', `{who.full} took you back to {crewjobhood} to look at it in daylight. You stood across the street like two people waiting for a third. {who.He} likes to see the front of a place, {who.he} says, once {who.he} has been in by the back. With anybody else {who.he} would have come alone, and that's what got {who.him} thinking. {who.He} wants to be your friend, and {who.he} felt that you should be told at the scene of it.`),
  first1((s) => lastJob(s)?.result === 'failed', `Nobody got rich in {crewjobhood}. {who.full} says that's where {who.he} found out about you, because anybody is good company with a full bag. You came away from it with wet feet and nothing else, and you never asked whose fault it was. {who.He} knows whose fault it was. {who.He} has been trying to say so for weeks, and what comes out is that {who.he} would like to be your friend.`),
  first1(cell, `{who.full} still eats with one arm round {who.his} plate. Tonight {who.he} pointed across the table with a fork: so do you. Nobody else there knew what it was. In there you learn who shares the soap and who counts it, and {who.he} says that you never counted. Out here it takes longer to tell about people, and {who.he} hasn't the patience. {who.He} would sooner have the one friend that {who.he} is sure of. {who.He} went on eating while you thought about it.`),
  first1(cell, `{who.full} says a cell is eight feet long, and you know everything about a person by the third foot. {who.He} has been out in the wide world since, and hasn't met many that {who.he} would share a wall with. {who.He} would share one with you. {who.He} said it standing in the doorway, because {who.he} still doesn't like a shut door behind {who.him}, and {who.he} has asked you to be {who.his} friend in the same voice that {who.he} uses to ask for the salt.`),
  first1(stoop, `{who.full} is the only one left who calls you by your name from the stoop, which was about your ears. Anybody else would lose teeth over it. {who.He} used it tonight, and this time {who.he} didn't laugh. You've known each other so long that nobody ever thought to ask. So {who.he} is asking. It's what {who.he} used to shout up at your window, can you come out, only {who.he} has a good coat on and {who.he} means for the rest of your lives.`),
  first1([stoop, (s) => old(s) >= 21], `{who.full} says that you two swore to something once, in a coal cellar, with a pin and a candle end. You remember the pin. {who.He} remembers the words, all of them, and one of them was about a dragon. It was supposed to be for ever, and then everybody had to go to work. {who.He} would like to do it over, now that you both know what you'd be promising. {who.He} brought a pin, but {who.he} says a handshake would do.`),
  first1(wake, `{who.full} has the book from the wake, the one by the door that people sign, and {who.he} has been through it with a pencil. Some of them came for the ham, {who.he} says, and some came to be seen. {who.He} put a mark beside the ones who would come again if it was {who.him}. There weren't many, and yours has two. {who.He} is telling you so that you know what you are to {who.him}, and so that you can say if {who.he} has it wrong.`),
  first1((s) => !!did(s), `{who.full} has a debt, and can't get rid of it. {crewdid} {who.He} thought of sending bread. {who.He} thought of sending a cousin to do your gutters. Then {who.he} asked about it, and it turns out that you can't get square with a friend and aren't meant to try. {who.He} would like that very much. {who.He} would like to stop owing and start coming to dinner.`),
  first1((s) => !!did(s), `{who.full} has been waiting for the bill. {crewdid} {who.He} knows how these things go: one night there's a knock, and somebody says, remember that time? {who.He} had a clean shirt ready for it. You've come round often enough since, and you never said it. So {who.he} has had to come and ask you straight out if you're {who.his} friend. {who.He} hopes that's what it is. {who.He} has been telling people that it is.`),
  first1((s) => !!owed(s), `{crewowed} {who.He} never said a word about it afterwards. {who.He} said one tonight, down into {who.his} coffee. {who.He} would do that for a friend, {who.he} says, and it has bothered {who.him} ever since that you aren't one, not officially, because {who.he} doesn't go about doing things like that for just anybody. {who.He} would like to have been right.`),
  // where they stand
  first1(hisMan, `{who.full} waited until the money had been counted and put away, so that it wouldn't get into the conversation. {who.He} works for you, and {who.he} knows how it sounds when somebody who works for you says that {who.he} likes you. This isn't about {who.his} cut. {who.He} put that on the table first, before {who.he} sat down. {crewpast} {who.He} would like to be your friend, and {who.he} will be in at eight tomorrow either way.`),
  first1(over, `{who.full} sent everybody else down for coffee and shut the door, and you went back through your whole week, looking for what you'd done. You hadn't done anything. {who.He} is tired of people who laugh when {who.he} laughs, and you didn't laugh at the one about the goat. {who.He} could use a friend, {who.he} says, and this isn't an order. Then you could see {who.him} hunting for a way to say the rest of it that wasn't one.`),
  first1([ours, (s) => them1(s).capo !== undefined && them1(s).capo === s.you.capo], `You and {who.full} take the same envelopes up the same stairs, and both of you know to miss the fifth step. Tonight {who.he} stood on it, so that the noise would cover what {who.he} was saying. Up there you're two names on one list. {crewpast} {who.He} would like to be your friend on the way down, and to go on being it, whatever gets said upstairs about either one of you.`),
  first1([ours, not((s) => s.holds(over)), not((s) => s.holds(hisMan))], `{who.full} found you after the others had gone, and said it plainly. You have been through enough together that {who.he} doesn't think of you as one of the crowd. {who.He} wants it understood, by the two of you and by anyone who asks, that {who.he} is your friend. A {you.man} can keep only a few. {who.He} is asking to be one of yours, and offering you a place among {who.theirs}.`),
  first1((s) => house(s) !== null && s.you.outfitId !== null && house(s) !== s.you.outfitId, `You met {who.full} in the middle of the bridge, because neither of you should be seen at the other one's end of it. {who.He} sits at a table where nobody says your name with a smile. {who.He} will go on taking {who.his} side, {who.he} says, and you'll go on taking yours. {crewpast} But the next time that somebody over there says you ought to be hit by a truck, {who.he} wants to be able to tell them that you're a friend of {who.theirs}, and have it be so.`),
  // what he is like
  first1(is('greedy', 'tightfist'), `{who.full} paid for the dinner. The waiter brought the money back, sure that there had been a mistake, and {who} said to keep walking. {who.He} kept the bill, so as to have it in writing. {crewpast} {who.He} has worked out what it's worth to have you for a friend, with everybody knowing it, and it comes to more than the veal. {who.He} would like to go halves with you.`),
  first1(is('proud'), `{who.full} had the corner table, the good coat and a speech. A {who.last} doesn't ask just anybody, {who.he} said, and a {who.last} doesn't ask twice. {crewpast} {who.He} keeps a list of {who.his} friends, which nobody has seen. There are four names on it, and two of them are dead. {who.He} is ready to add yours. {who.He} said all this to the wall over your head, and then looked down to see how it had gone.`),
  first1(is('hotblooded'), `{who.full} was shouting before {who.he} had shut the door. Somebody at the butcher's had asked if {who.he} was a friend of yours, and {who.he} had said damn right, what about it? Halfway home it came to {who.him} that nobody had ever told you. {crewpast} So is {who.he}, or isn't {who.he}? {who.He} isn't angry with you. That's how {who.he} asks for things.`),
  first1(is('shy', 'humble'), `{who.full} walked you home, four streets out of {who.his} way, and talked about the drains. At your door {who.he} said good night, went down the steps, came back up, and said good night again. Then it all came out, to the second button of your coat. {crewpast} {who.He} hasn't many friends. {who.He} has been counting you as one for some time, and it has begun to bother {who.him} that you might not know.`),
  first1(is('drinker'), `On the third glass {who.full} told you that you were {who.his} friend. On the fifth {who.he} told the next table, and at closing time {who.he} told a lamp post. This morning {who.he} is at your door, combed and grey, to say that {who.he} remembers all of it and meant all of it. {crewpast} What {who.he} can't remember is what you said.`),
  first1(is('gambler'), `“Nine to two you say no,” says {who.full}. “I took the other side. Five dollars.” {who.He} won't tell you who is holding the money. {who.He} has bet on horses with three good legs, and once on a priest, and this is the first time in years that {who.he} has looked into it beforehand. {crewpast} What {who.he} has bet on is you shaking {who.his} hand and calling {who.him} a friend, in front of people.`),
  first1(is('lonewolf'), `{who.full} eats alone, on purpose, facing the door. Tonight {who.he} took {who.his} coat off the other chair and waited. It took you a minute to see that the chair was for you. {crewpast} “I don't need a crowd,” {who.he} said, once you'd sat down. “I could use one.” {who.He} cut {who.his} steak up very small while you thought about it.`),
  first1(is('veteran'), `{who.full} says things once. “I had a friend over there,” {who.he} said tonight, and it was some time before {who.he} went on. “I've been careful since.” {who.He} turned {who.his} glass round a quarter, and then another quarter. {crewpast} “I'm asking you,” {who.he} said.`),
  first1(is('paranoid'), `{who.full} ran the tap before {who.he} said it, and stood where {who.he} could see the street. Who knows you're here? Has anybody ever asked you about {who.him}? What did they want? It was a quarter of an hour before you understood that you were being offered something. {who.He} has three friends, and has had two of them followed. {crewpast} You'd make four. {who.He} never had you followed, and {who.he} wants you to know what that means.`),
  first1([is('devout'), (s) => CATHOLIC.includes(them1(s).heritage)], `{who.full} put it to the saint before {who.he} put it to you. {who.He} lit a candle at the side altar, by the door, where they never last, and it was still going after the second Mass. That's an answer, {who.he} says. {crewpast} So {who.he} has come straight here, smelling of wax, to tell you that you have a friend, and to hear if you had been told the same about {who.him}.`),
  first1(is('oldschool', 'offtheboat'), `{who.full} does it the way that it was done at home: a loaf broken by hand, two small glasses and a witness. For a witness there was the barber from downstairs, who stood by the door in his apron and worried about his customer. {crewpast} From now on, {who} says, your trouble is {who.his} trouble and {who.his} door is your door. Then there was nothing more to say, and they both looked at you.`),
  first1((s) => s.holds(is('familyman')) && them1(s).children.some((k) => { const q = s.w.people[k]; return isAlive(q) && age(s.w, q) >= 3 && age(s.w, q) < 11; }), `{who}'s youngest called you [a man? uncle|aunt] at the table tonight, through a mouthful of macaroni, and nobody put it right. {who.full} came out on the step after you with {who.his} sleeves still rolled up. “They say what they hear,” {who.he} said. What they hear, when you've gone home, is that you're a friend of the house. {who.He} thought that {who.he} had better find out if it was true.`),
  first1(is('smooth', 'twofaced', 'philanderer'), `{who.full} has a good word for everybody. You have heard {who.him} give the same one to three people in an hour. Tonight {who.he} told you that your coat doesn't fit, that you laugh through your nose, and that the thing you did on Thursday was stupid. {crewpast} Strangers get the good word, {who.he} says. This is what {who.his} friends get, and {who.he} would like to know if you can stand it.`),
  // what he does all day, and how old he is
  first1(does('baker', 'shopkeeper'), `You went in to pay {who.full} for the week, and {who.he} turned the credit book round on the counter, so that you could read it. {who.He} has put a line through your name. The sum is still there. “I don't keep my friends in this,” {who.he} says. There were two people waiting behind you, and {who.he} let them wait. {crewpast} It's up to you, {who.he} says. If you'd sooner stay in the book, the pencil is right there.`),
  first1(does('dockworker', 'unionman', 'mechanic', 'builder'), `{who.full} cut {who.his} sandwich in two at noon, looked at both halves, and gave you the big one. People who have worked beside {who.him} for ten years have never seen the big one. {crewpast} “Don't make me say it,” {who.he} said, so you both ate, and watched them swing a crate over. Then {who.he} said it anyway. When somebody asks who you are, {who.he} wants to be able to tell them: a friend.`),
  first1(does('captain', 'patrolman', 'detective', 'policeman', 'agent'), `{who.full} took {who.his} badge off and put it in the ashtray, so that you'd know who was talking. There are people {who.he} gives orders to, and people {who.he} takes them from, and when {who.he} gets home {who.he} eats standing up. {crewpast} {who.He} would like to be your friend. {who.He} has thought about what happens on the day that there's a warrant with your name on it, {who.he} says, and {who.he} would sooner have that trouble than not have the friend.`),
  first1(does('judge', 'prosecutor', 'politician', 'wardheeler', 'official', 'editor', 'reporter'), `{who.full} had you meet {who.him} down by the gasworks, where nobody {who.he} knows ever walks. {who.He} can't be seen with you, and {who.he} is tired of it. {who.He} sits through four dinners a week with people who want something, and {who.he} has caught {who.self} saving things up to tell you. {crewpast} There'll never be a photograph of it. If anybody asks, {who.he} met you once, at a christening. But you have a friend, and {who.he} would like to hear that {who.he} has one.`),
  first1((s) => old(s) < 23 && age(s.w, s.you) < 23, `{who.full} got you up on the roof to look at something. There was nothing to look at. There were two bottles of cream soda, and {who}, who had been practising. {who.He} has seen how the old men do it outside the club, holding on to each other's hands like they're crossing a street, and {who.he} isn't doing that. {who.He} thought that the two of you could spit off the edge at the same time, and that would be it, for life.`),
  first1((s) => old(s) >= 62, `{who.full} keeps the cards from other people's funerals in a cigar box, and tonight {who.he} took the lid off. There are four from this year. {who.He} isn't being gloomy, {who.he} says, {who.he} is counting. {crewpast} The ones who would come and sit with {who.him} on a wet night used to need two tables. Now there's a table with an empty chair at it, and {who.he} would like it to be yours, while {who.he} still has somebody to complain to about the soup.`),
  // the evenings, and nothing else
  first1(plain, `There's a chair by the stove at {who.full}'s with one short leg. A cousin of {who.theirs} went to sit in it tonight, and {who} said, “Not that one.” The cousin looked at you, and took the bench. Later on, at the sink, with {who.his} back to you, {who} said {who.he} hoped you knew what that was. {who.He} has plenty of people and not many friends. {who.He} wants you told that you're one, and {who.he} would like to hear it back.`),
  first1(plain, `By Tuesday the barber had it that you and {who.full} were friends. The barber had it from the butcher, who had it from {who}'s own stairs. So {who} has come round to ask if you had heard. {who.He} didn't tell anybody it wasn't so, {who.he} says, and now {who.he} is going to look like a fool if it isn't. Is it? {who.He} asked that looking at your shoes.`),
  first1(plain, `{who.full} has had your umbrella for a year. {who.He} brought it back tonight with a new tip on it, and stood in your doorway, and didn't go. It turns out that {who.he} kept it on purpose, so as to have a reason to knock when {who.he} had made up {who.his} mind. {who.He} has made it up. There are the people that {who.he} is civil to, and there's you. {who.He} would like to be your friend, and to have it said out loud, once.`),
  first1([plain, (s) => since(s) < now(s)], `{who.full} has kept the score of every hand of cards that the two of you have played since {crewsince}, on the inside of a cupboard door. Tonight {who.he} added it up. {who.He} is forty cents ahead. “Nobody sits up that many nights for forty cents,” {who.he} says, so {who.he} has had to ask {who.self} what it was for. {who.He} would like to call you a friend. {who.He} will let you off the forty cents, if that helps.`),
  first1((s) => [11, 0, 1].includes(month(s)), `{who.full} walked you home over the ice with an arm through yours, and when {who.he} went down, you went down. You sat there on the pavement. “You didn't let go,” {who.he} said. {who.He} sounded annoyed about it. {crewpast} Most people would have let go, {who.he} said, and {who.he} has done it {who.self}. {who.He} asked you to be {who.his} friend there and then, before either of you had tried to get up.`),
  first1((s) => [5, 6, 7].includes(month(s)), `Nobody could sleep for the heat. At two in the morning {who.full} came and sat on your steps with a melon and a knife, and you ate it between you and spat the seeds at the lamp post. {crewpast} {who.He} has had something to say since the spring, {who.he} said, and it was easier in the dark. {who.He} thinks of you as {who.his} friend. {who.He} would like to know what you think. Then {who.he} hit the lamp post twice running.`),
  // he has asked before
  [[again, before('no'), (s) => friendsOf(s.w, s.you).length > 0], `{crewmonth}. “You told me you didn't make friends in this business,” says {who.full}. That was in {crewrefused}. {who.He} has looked into it since, and you do. {who.He} makes it {crewfriends}. {who.He} isn't sore. {who.He} only wants to know if it was the business or if it was {who.him}, because if it was the business, then the offer is still there.`],
  [[again, before('no')], `{crewmonth}. {who.full} asked you this once, in {crewrefused}, and you thanked {who.him} and said no. {who.He} went home and was perfectly civil about it for years. Tonight {who.he} put the same hand out. {who.He} would have said no too, {who.he} says, the first time. People who say yes the first time are generally selling something. {who.He} won't be asking a third.`],
  [[again, before('later')], `{crewmonth}. “There's time,” you said, and {who.full} went away and gave it some. That was {crewmonths} months ago. {who.He} has come back with the same hand, washed. Nothing has happened in between to put {who.him} off you, {who.he} says, and {who.he} did keep an eye out for it.`],
  [[again, before('later')], `{crewmonth}. {who.full} had it written on the calendar, between the rent and the dentist, and it was you. You told {who.him} that there was time, and {who.he} is somebody who writes that down. {crewpast} So it's time, {who.he} says, unless you meant some other kind. {who.He} had shut the shop, or said so, and {who.his} hat stayed on.`],
];
const tieOffer = new CrewCard('tie_offer', {
  formula: EVENT, stamp: 'A MATTER', art: 'paper', waits: 60,
  cast: { who: them() },
  title: [
    [not((s) => s.holds(again)), '{who} offers you {who.his} hand'], [not((s) => s.holds(again)), '{who} has something to ask you'], [not((s) => s.holds(again)), 'What {who} would like to call you'],
    [not((s) => s.holds(again)), '{who}, and no business in it'], [not((s) => s.holds(again)), 'One of {who}\'s few'], [again, '{who} asks you again'], [[again, before('later')], '{who} has waited'],
  ],
  words: OFFERS,
  settled: (s) => (isFriend(s.w, s.you.id, them1(s).id) ? { said: 'You had shaken on it already.' } : undefined),
  answers: {
    yes: {
      say: 'Take {who.his} hand', hint: 'A friend will not plot against you, will tell you what {who.he} hears, and works better at your side. {who.He} will also be told, when you fall out.',
      goes: [
        { when: shy, ends: ['It was not to be, after all.', 'By the time that you put your hand out, there was something in the way of it.'] },
        {
          does: [(s) => { makeFriends(s.c, s.you, them1(s)); }],
          ends: [
            `You shook {who}'s hand, and then you did not let go of it at once. That is how it was done.`,
            `“Good,” said {who}. “Now I can tell you about that hat.”`,
            `You said yes. {who} looked round for something to do with {who.his} hands, and in the end {who.he} straightened your collar.`,
            `You shook on it. {who} went off down the street, and at the corner {who.he} turned round to see if you were still there, and you were, and you both pretended to be looking for a cab.`,
            [is('drinker', 'spendthrift', 'generous'), `You drank to it. Then {who} wanted to drink to it again, in case the first one hadn't taken.`],
            [is('greedy', 'tightfist'), `You shook on it. {who} gave you the window seat, the last olive and, after some thought, the bill.`],
            [is('proud'), `You said that you'd be honoured, because {who.he} was waiting for the word. By morning {who} had told the whole street, as something that had happened to you.`],
            [is('shy', 'humble', 'paranoid'), `You said yes before {who.he} could take it back. {who} nodded a good many times and walked off in the wrong direction. A minute later {who.he} went past again, on the other side of the street.`],
            [is('hotblooded', 'fearless'), `You said yes. {who} hit you on the arm, hard, and wanted to know who had been giving you trouble lately, and the address.`],
            [is('familyman'), `You said yes. {who} said that you'd be expected on Sunday, then, at one, and that you'd better be hungry.`],
          ],
        },
      ],
    },
    later: {
      if: shy, say: 'Shake {who.his} hand, and say there is time', hint: 'Nothing is agreed, and nobody is offended.',
      does: [(s) => { tieAnswered(s.w, them1(s).id, 'later'); }],
      ends: [
        `You shook it, and {who} said there was no hurry. Then nobody could think of anything to say, and {who.he} asked you who had won the fight.`,
        `“There's time,” you said. {who} looked at {who.his} watch, out of habit.`,
        `You said that there was time, and that you meant it kindly. {who} said of course, of course, and did {who.his} coat up on the wrong button.`,
        `You shook {who.his} hand and said that there was no need to put a name to it yet. {who} agreed with you. {who.He} agreed with you again at the door.`,
      ],
    },
    no: {
      say: 'Thank {who.him}, and say you do not make friends in this business', hint: '{who.He} will understand. {who.He} will also remember that {who.he} asked.',
      does: [new Slight('who', 'turned_down', 3), (s) => { tieAnswered(s.w, them1(s).id, 'no'); }],
      ends: [
        `{who} nodded, and finished {who.his} drink. It was not mentioned again.`,
        `{who} said that {who.he} understood. {who.His} hand was out already, so {who.he} shook yours with it, and then {who.he} looked at it on the way to the door.`,
        `You said it as well as it can be said. {who} asked you to say it again, because a truck had been going by.`,
        [is('proud', 'smooth', 'twofaced'), `{who} said that {who.he} had only been asking for somebody else. You were both sorry for this person.`],
        [is('vindictive', 'greedy', 'paranoid'), `{who} asked you what day it was. Then {who.he} wrote it down.`],
        [is('humble', 'shy', 'forgiving', 'generous'), `“No, no,” said {who}, “I shouldn't have asked you,” and {who.he} insisted on paying. {who.He} left too much.`],
        [is('hotblooded', 'cruel'), `{who} said a word that you haven't been called since you were nine, and slammed the door. Then {who.he} had to open it again, for {who.his} hat.`],
        [is('gambler', 'veteran', 'lonewolf'), `“Well, I asked,” said {who}, and that was all {who.he} said. {who.He} had finished {who.his} cigarette before you had finished explaining.`],
      ],
    },
  },
  auto: (s) => (!barOf(s) ? 'yes' : 'no'),
}, { shut: (s, key) => (key === 'yes' ? closed(barOf(s)) : undefined) });

// ---------------------------------------------------------------- news of a friend

addWords({ crewwhy: (s) => String(s.x.why ?? '') });
const tieNews = new CrewCard('tie_news', {
  formula: EVENT, stamp: 'A MATTER', art: 'paper', waits: 30,
  cast: { who: deadOrAlive(), what: note('rival'), how: note('') },
  title: [['what:broken', '{who} is no friend of yours now'], ['what:broken', 'You and {who}, and how it ended'], ['what:died', '{who} is dead'], ['!what:broken,died', '{who} and you are rivals'], ['!what:broken,died', 'You and {who}, and the same chair']],
  words: [
    [['what:broken', '!how:drift'], `{crewmonth}. {crewwhy} {who.full} used to be one of the three or four people you could say anything to. You will pass each other in the street, and it will be civil. It will be nothing else.`],
    [['what:broken', 'how:drift'], `{crewmonth}. {who.full} sat two tables away from you for an hour and a half tonight. You nodded. {who.He} nodded. A year ago nobody could have got a chair in between you. Neither of you did anything, {who.he} would say, and you would say the same, and it's over all the same.`],
    [['what:broken', 'how:drift'], `{crewmonth}. {who.full} used to come by on a Friday, and then it was every other Friday. Then you met in the street, and each of you said that it had been too long, and each of you had somewhere to be. Tonight somebody asked after “that friend of yours”, and you had to think who was meant.`],
    [['what:broken', 'how:done'], `{crewmonth}. {who.full} sent your things back: an umbrella, a pack of cards, and eleven dollars in an envelope that you didn't remember lending. There wasn't a note. You both know what it was about, and each of you would tell it differently. {who.He} isn't your friend any more.`],
    [['what:broken', 'how:done'], `{crewmonth}. {who.full} saw you coming this morning and crossed the street, in traffic. Something was done, and neither of you will say it first. {who.He} used to be somebody you could ring at four in the morning. You found that out by doing it.`],
    ['what:died', `{crewmonth}. {who.full} is dead. {who.He} was a friend, which is a thing a {you.man} has few of in this business, and now you have one fewer.`],
    ['what:died', `{crewmonth}. {who.full} is dead. There's a coat of {who.theirs} on the hook in your hall, left there one night last year when the rain stopped. It wouldn't fit you. You've taken it down twice, and hung it up again.`],
    ['what:died', `{crewmonth}. {who.full} is dead. You reached for the telephone to tell somebody, and the one that you would have told was {who.him}.`],
    ['!what:broken,died', `{crewmonth}. It has come to this: everybody who sits at the table knows that {who.full} and you are rivals. Nobody says it. They look at the two of you, and at the door, and at the money. {who.He} will not work beside you, and {who.he} will watch what you do. You will do the same.`],
    [['!what:broken,died', ours], `{crewmonth}. They've stopped sitting you and {who.full} at the same end of the table. Nobody gave an order about it. Somebody moved a plate, and the week after that somebody moved it again. There's one of whatever it is that you both want. {who.He} won't work beside you now, and {who.he} watches what you do. You know that because you've been watching {who.him}.`],
    ['!what:broken,died', `{crewmonth}. A boy came to sell you what {who.full} did on Tuesday. He'd come to you first, he said, because everybody knows that you would pay the most. That's how you heard that you and {who} are rivals. {who.He} won't work beside you after this. The same boy was seen at {who.his} door in the afternoon, so {who.he} knows about your Tuesday too.`],
  ],
  answers: { ok: { say: 'Go on' } },
});

// ---------------------------------------------------------------- the hat

const HAT_GONE = 'It was settled before the letter was opened.';
const stale = (s: Stage) => { const o = s.w.outfits[Number(s.x.o)], b = P(s.w, Number(s.x.boss)); return !o || !!o.dissolved || !b || !isAlive(b); };
const going: When = (s) => !stale(s);
const half = (s: Stage) => Math.round(s.n('share') / 2);
addWords({
  crewhalf: (s) => dollars(Math.min(half(s), Math.max(0, s.you.wealth))),
  crewput: (s) => dollars(s.n('put')),
});
const WHY: Record<string, string> = {
  law: 'The task force has been through the neighbourhood twice, and a third of the outfit has been to the same barber, so as not to be alone.',
  heat: 'The papers have found the outfit, and the precincts have started to remember faces.',
  wanted: 'There is a man downtown with a photograph of the boss on his desk, and he has stopped being polite about it.',
};
const NATURE: Record<string, string> = {
  greedy: ' {boss} counts a hat the way {boss} counts everything.',
  coward: ' {boss} wants it done this week, and does not say why.',
  proud: ' {boss} has not enjoyed asking, and has made that clear.',
  none: '',
};
const RESULT = '[ok:1? The Department took it, and the heat on the outfit has gone down.|The Department took it, and nothing came of it.]';
/** What goes in, what is remembered of it, and what the Department does with the lot. */
function give(sum: (s: Stage) => number, feels: Esteem | Slight, ends: string): Answer['goes'] {
  return [
    {
      when: going, is: feels instanceof Esteem ? 'do' : 'dodge',
      does: [(s) => {
        const put = sum(s);
        s.you.wealth -= put;
        if (put > 0) (s.w.ledger ??= []).push({ day: s.w.day, line: 'put into the hat for the Department', amount: -put });
        s.x.put = put;
      }, feels, (s) => { s.x.ok = settleHat(s.c, s.w.outfits[Number(s.x.o)], s.p('boss')!, s.n('pot') + s.n('put'), s.n('skim')).ok ? 1 : 0; }],
      ends: `${ends} ${RESULT}`,
    },
    { ends: HAT_GONE },
  ];
}
const nothing = give(() => 0, new Slight('boss', 'refused_the_hat', 7), 'You put nothing in. {boss} said nothing either, which was louder.')!;
const hatPass = new CrewCard('hat_pass', {
  formula: new Order('boss'), stamp: 'A MATTER', art: 'paper', waits: null, gone: HAT_GONE,
  cast: { boss: them(), why: new ReasonPart(['law', 'heat', 'wanted']), share: new SumPart(() => 0), put: new SumPart(() => 0), ok: note(0), nature: note('none') },
  title: 'The hat is going round',
  words: [
    ...Object.entries(WHY).flatMap(([why, said]) => Object.entries(NATURE).map(([nature, tail]) =>
      [[going, `why:${why}`, `nature:${nature}`], `{crewmonth}. ${said} {boss.full} has asked every made man to put something in a hat, for envelopes through the Department. Your share, by your place, is {share}.${tail} Somebody will remember who put in what.`] as const)),
    [stale, HAT_GONE],
  ],
  answers: {
    full: {
      if: going, say: 'Put in your share', hint: '{share}. {boss} will think well of it.',
      goes: give((s) => Math.min(s.n('share'), s.you.wealth), new Esteem('boss', 'paid_the_hat', 5), 'You put in {crewput}. {boss} nodded, and did not write it down.'),
    },
    short: {
      if: going, say: [[(s) => s.you.wealth < half(s), 'Put in what you have'], [(s) => s.you.wealth >= half(s), 'Put in half']], hint: '{crewhalf}. It will be noticed, and so will the rest.',
      goes: give((s) => Math.min(half(s), Math.max(0, s.you.wealth)), new Slight('boss', 'refused_the_hat', 2), 'You put in {crewput}, which is not nothing, and which is not what was asked. {boss} looked at it for a while.'),
    },
    refuse: {
      say: [[going, 'Keep your hands in your pockets'], [stale, 'Leave it']], hint: [[going, 'Nothing out of your pocket. {boss.He} will remember it, and so will the men who did pay.']],
      goes: [{ ...nothing[0], is: 'refuse' }, nothing[1]],
    },
  },
  auto: (s) => (s.you.wealth >= s.n('share') ? 'full' : 'short'),
}, {
  derive: (c, x) => {
    const b = c.w.people[Number(x.boss)];
    return { nature: has(b, 'greedy') ? 'greedy' : has(b, 'coward') ? 'coward' : has(b, 'proud') ? 'proud' : 'none' };
  },
  shut: (s, key) => (key === 'full' && s.you.wealth < s.n('share') ? { req: dollars(s.n('share')) } : undefined),
});

// ---------------------------------------------------------------- how a man changes

const turning = (s: Stage) => TURNING[String(s.x.turn)];
addWords({ crewturntitle: (s) => turning(s).title, crewturn: (s) => turning(s).text(s.w, s.you) });
const turningCard = new CrewCard('turning', {
  formula: EVENT, stamp: 'A MATTER', art: 'paper', waits: 60,
  title: '{crewturntitle}',
  words: '{crewmonth}. {crewturn}',
  answers: {},
  auto: (s) => leanWay(s.c, s.you, turning(s)).key,
}, {
  answers: (s) => Object.fromEntries(turning(s).ways.map((way): [string, Answer] => [way.key, {
    say: way.label, hint: way.hint, if: (t) => wayOpen(t.you, way),
    does: [(t) => { turn(t.c, t.you, turning(t), way.key); }], ends: way.said,
  }])),
});

export const TABLE_LETTER_CARDS = [gripeAsk, gripeMine, tieOffer, tieNews, hatPass, turningCard];
