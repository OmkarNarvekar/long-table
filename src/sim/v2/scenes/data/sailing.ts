// The sailing list. A bookmaker takes bets on which day the convoys leave, and pays a clerk in the harbour office to tell him, so that he
// never loses. The clerk is related to somebody whom the player can't afford to upset. One customer reads the slate every Tuesday and never
// places a bet. It can be stopped, or handed over, or it can go on, with lies in it. Then one of them has to be true, and there are
// twenty-two people on that ship, and the only man who'll ever guess who chose it is the one who read the slate.
import { Bond, Dread, Esteem, Heat, Learns, Marker, Name, Owes, Slight, Works, Wound } from '../../../cards/results';
import '../../../cards/family/card';
import type { Stage } from '../../../cards/stage';
import type { Cast } from '../../../director';
import { Close, kinTo, RING } from '../../../directors/close';
import { NotePart, PersonPart } from '../../../directors/parts';
import type { Person, World } from '../../../types';
import { age, isAlive, isAway, isInside, kinWord, P, skill, type Ctx } from '../../../world';
import { annexOf, written } from '../../annex/state';
import { free, me, tell } from '../../kit';
import { arrival, by, Contact, notIn, Only, stranger, sum } from '../cast';
import { Deed, Marks, On, said, Says, Story, Then } from '../kit';
import { Dies, Earns, Forgotten, Jailed } from '../results';

const theirs = [RING.nephews, RING.siblingsMates, RING.matesNephews, RING.cousins, RING.matesSiblings, RING.siblings, RING.children];
/** Honest, of an age to be asked why he isn't in uniform, and nothing to do with the player's own family. */
const clerky = (w: World, p: Person | undefined): p is Person => isAlive(p) && p.sex === 'm' && age(w, p) >= 18 && age(w, p) < 34 && p.outfitId === null && !isInside(w, p) && !isAway(w, p) && ['clerk', 'dockworker', 'idle'].includes(p.role) && !kinWord(w, me(w), p) && stranger(w, p);
/** Why {needed} matters to somebody like him. It goes after "the one who". */
const SEAT: Record<string, string> = { unionman: 'says who works on which pier', captain: 'decides which doors in the ninth ward get knocked on', judge: 'likes to hear a thing settled before it gets as far as a courtroom', politician: 'can get a street mended, or dug up', wardheeler: 'brings in four hundred votes and remembers who asked for them', official: 'signs the licences, or loses them' };
const HOME = [RING.parents, RING.mate, RING.siblings, RING.children];

// ---------------------------------------------------------------- what happens by itself

const exempt = (s: Stage) => { for (const k of ['fool', 'sailor']) { const p = s.p(k); if (p) p.exempt = Math.max(p.exempt ?? 0, s.w.day + 1100); } const f = s.p('fool'); if (f) f.role = 'clerk'; };
const sails = (s: Stage) => { const p = s.p('sailor'); if (isAlive(p)) p.away = { since: s.w.day, until: s.w.day + 60, why: 'the sea', where: 'at sea' }; };
const ashore = (s: Stage) => { const p = s.p('sailor'); if (p) p.away = undefined; };
const drowns = (s: Stage) => { ashore(s); new Dies('sailor', 'lost at sea').run(s); };
/** Nobody knows who got the list next. This is all that's ever heard of it. */
function overdue(s: Stage) {
  const p = s.p('sailor'), h = s.p('home'); if (!isAlive(p) || !free(s.w, p)) return;
  drowns(s); const ship = s.x.sent === undefined ? 'The Harriet Lund' : 'The Marchmain'; tell(s.c, `${ship} is overdue`, `She went on a Thursday, with other boats on both sides of her, and nobody has her on a list any more. ${p.first} ${p.last}, from your street, was on her.` + (isAlive(h) ? ` ${h.first} has asked at the shipping office, and has been told that nobody could have known.` : ' At the shipping office they say that nobody could have known.'));
}
/** Somebody from the Annex, if it knows him. If it doesn't, a naval officer who hasn't been to bed. */
const officer = (c: Ctx, x: Cast): Cast => { const p = P(c.w, Number(x.navy ?? -1)); return p && free(c.w, p) ? {} : { navy: arrival(c, { role: 'official', ages: [44, 57], sex: 'm', hood: me(c.w).hood }), ...(x.navy !== undefined ? { old: 'no' } : {}) }; };
const comes = (c: Ctx, x: Cast): Cast => (x.navy !== undefined ? officer(c, x) : x.them !== undefined && x.them !== '' ? { navy: x.them } : officer(c, x));
/** It's known, by the only people who can know it, and they don't say thank you. */
function filed(s: Stage) { const a = annexOf(s.w); if (a) { a.did++; written(s.w, 'The matter of the dentist. {he} never asked what it was for.'); } else new Deed('heard', 150).run(s); }
const hangs = (s: Stage) => { if (s.x.how !== 'room') new Deed('rope', 30).run(s); else new Deed('overdue', 45).run(s); };
const list = (how: string) => new Marks('list', how), sent = (how: string) => new Marks('sent', how);
const sharp = (s: Stage) => skill(s.you, 'acumen') >= 12 || skill(s.you, 'cunning') >= 13;

export const SAILING = new Story('v2_sailing', {
  name: 'The sailing list', about: 'Somebody is selling the dates that the convoys leave, and thinks that it\'s for a bet.',
  years: [1942, 1944], rests: 60, first: 'odds', needs: ['in the life'],
  cast: {
    early: new Only(({ w }) => w.day < 365 * 24.4),
    bookie: new PersonPart({ life: true, roles: ['bookmaker', 'earner', 'fixer', 'runner'], age: [28, 72], also: (p, { w }) => !kinWord(w, me(w), p) && p.rank !== 'boss', better: (p, { w }) => (p.role === 'bookmaker' ? 10 : 1) * (p.outfitId === me(w).outfitId ? 40 : 1) }),
    needed: new PersonPart({ life: false, age: [36, 78], roles: Object.keys(SEAT), also: (p, { w }) => !kinWord(w, me(w), p) && theirs.some((ring) => ring(w, p).some((q) => clerky(w, q))) }),
    fool: new Close(theirs, { to: 'needed', sex: 'm', age: [18, 33], never: [], also: (p, { w }) => clerky(w, p) }),
    sailor: new PersonPart({ sex: 'm', life: false, age: [19, 46], roles: ['dockworker'], also: (p, c, so) => stranger(c.w, p) && !kinWord(c.w, me(c.w), p) && notIn('fool', 'needed')(p, c, so) && HOME.some((ring) => ring(c.w, p).some((q) => isAlive(q) && free(c.w, q) && age(c.w, q) >= 19)) }),
    home: new Close(HOME, { to: 'sailor', age: [19, 95], never: [kinTo('fool'), kinTo('needed')] }),
  },
  later: {
    mum: new Close([RING.parents], { to: 'fool', sex: 'f', optional: true, never: [kinTo('needed')] }),
    relief: new PersonPart({ sex: 'm', life: false, optional: true, age: [18, 50], roles: ['dockworker'], also: (p, c, so) => stranger(c.w, p) && !kinWord(c.w, me(c.w), p) && notIn('fool', 'needed', 'sailor', 'home')(p, c, so) }),
    guest: new PersonPart({ optional: true }), navy: new PersonPart({ optional: true, age: [18, 99] }), them: new Contact(),
    seat: new NotePart(({ w }, so) => SEAT[P(w, Number(so.needed))?.role ?? ''] ?? 'knows everybody'),
    cut: sum(60), boats: sum(420), more: sum(160),
  },
  doors: { tuesday: (s) => (sharp(s) ? 'clerk' : 'room') },
  deeds: { overdue, drift: (s) => tell(s.c, 'Something with no lights', 'It\'s in the paper, a few lines. A fishing boat a long way down the coast was run over in the night by something with no lights, and two of her five came ashore. The Navy can\'t think what a submarine was doing down there. You changed one word.'),
    heard: (s) => new Says('noticed', () => ({ how: 'knew', sure: 'yes' })).run(s), asked: (s) => new Says('noticed', () => ({ how: 'asked' })).run(s), caught: (s) => new Says('noticed', () => ({ how: 'caught' })).run(s), rope: (s) => new Dies('guest', 'hanged').run(s), boy: (s) => new Dies('fool', 'hanged').run(s) },
  fades: 'The slate behind the bar has the price of soup on it now. Nobody has said anything more about the grey ships, and the man who used to read it hasn\'t been in.',
  chapters: {
    odds: {
      stamp: 'THE BACK BAR', art: 'bar', mood: 'warm', size: 0.4, with: ['bookie'], opens: [exempt],
      brings: (c) => ({ guest: arrival(c, { role: 'clerk', ages: [39, 52], sex: 'm', hood: 0 }) }),
      title: 'Odds on a boat',
      words: `{bookie.name} takes bets on anything that moves, and there's a new slate behind the bar. It's for which day the grey ships go. It began as a joke, and now half the pier is in it. {sailor.name}, from your street, had two dollars on a Thursday last month, and was on the ship when she went on the Wednesday. He came back and paid.\n\n"I never lose on it," says {bookie}, with {bookie.his} mouth full. "I've got a kid in the harbour office who tells me." There's only one customer whom {bookie.he} can't stand. He comes in every Tuesday, has one beer, reads the slate, and never places a bet. "And he tips ten per cent. On thirty cents! Three pennies! And he smiles. Lovely teeth. It's like being visited by a bank."`,
      answers: {
        cut: { say: `"What's my end of it?"`, hint: `It's a good slate. You'd have something out of it every week, and never have to look at it.`, does: [new Earns('cut', 1, 'a slate behind a bar'), new Marks('took', 'yes'), new Then('tuesday', [20, 34])], ends: `{bookie.He} had it ready in an envelope. {bookie.He} wrote your telephone number on a betting slip for the kid in the harbour office, in case the grey ships changed their minds over a weekend, and told him to put it somewhere safe.` },
        who: { say: `"Which kid?"`, hint: `{bookie.He} thinks that it's a funny story. You'd like to hear the other half.`, does: [new Then('clerk', [1, 3])], ends: `"Goes red if you look at him," says {bookie}. "Bow tie. You'll find him on the third bollard at noon. He likes people to know where he is."` },
        reader: { say: `"Where does he live, the one with the teeth?"`, hint: `A person who reads prices and doesn't buy is reading something else.`, does: [new Then('hotel', [2, 5])], ends: `{bookie.He} has never wondered. {bookie.His} barman has. It's a hotel uptown, with a palm in it. He left a matchbook once, came back for it in the rain, and tipped for that too.` },
        wipe: { say: `"Wipe it off. Tonight."`, hint: `{bookie.He}'d do it. Neither of you would ever know what it was that you'd stopped.`, does: [list('wiped'), new Slight('bookie', 'v2_sail_slate', 7), new Then('empty', [8, 13])], ends: `{bookie.He} does it with {bookie.his} sleeve, a day at a time, looking at you after each one in case you were joking.` },
      },
    },

    // -------------------------------------------------------------- the unready way in
    room: {
      stamp: 'THE NAVY', art: 'bars', mood: 'dark', size: 0.6, with: ['fool', 'bookie', 'needed'], brings: comes, opens: [new Marks('how', 'room'), new Heat(8)],
      title: 'A room with a map in it',
      words: [[(s) => annexOf(s.w) !== undefined, `They took {fool.name} at his desk in the harbour office, with a sandwich in his hand and the sailings copied out on the paper. In his breast pocket, folded small, was a betting slip with your telephone number on it.\n\nThat was nine hours ago. They've been very polite. There's a map of the ocean on the wall with black pins in it, and in nine hours three people have come in, and each of them has put one in and gone out again. {navy.name} is across the table. You'd never seen {navy.him} with {navy.his} coat off before.\n\n{fool} is down the corridor. He's told them that he can't discuss his work. He's {needed.name}'s {fool.kin}, and it's {needed} who {seat}.`],
        `They took {fool.name} at his desk in the harbour office, with a sandwich in his hand and the sailings copied out on the paper. In his breast pocket, folded small, was a betting slip with your telephone number on it.\n\nThat was nine hours ago. There's a map of the ocean on the wall with black pins in it, and in nine hours three people have come in, and each of them has put one in and gone out again. A naval officer called {navy.last} is asking the questions. He has egg on his tie, and it isn't from today.\n\n{fool} is down the corridor. He's told them that he can't discuss his work. He's {needed.name}'s {fool.kin}, and it's {needed} who {seat}.`],
      answers: {
        reader: { say: `"There's a man who only reads it."`, hint: `They don't know about him. They think that it stops at the boy, or at you.`, does: [list('fed'), new Learns('you', 'cunning', 0.6), new Then('happy', [40, 56])], ends: `"Every Tuesday," you say. "One beer." It's the first time in nine hours that anybody has stopped writing. {navy.last} looks at the pins, and then at the clock, and asks how soon {fool} could be back at his desk without anybody having missed him. They let him finish the sandwich.` },
        nothing: { say: `"I've never met the boy."`, hint: `It's true, too. They'd have only him to look at.`, does: [list('handed'), new Wound('needed', 'v2_sail_handed', 20), new Then('trial', [30, 46])], ends: `They write it down, and read it back to you, and it sounds like something that a person would say. When you go past his door {fool} is explaining to a sailor with a rifle how to hold a pen.` },
        lawyer: { say: `Ask for a lawyer, and look at the map.`, cost: 'more', booked: 'a lawyer, for nine hours', hint: `You'd be out by breakfast. The boy would lose his desk, and somebody would hear that he'd lost it.`, does: [list('stopped'), new Slight('needed', 'v2_sail_desk', 8), new Then('empty', [10, 16])], ends: `They can't hold anybody for being on a piece of paper. {fool} is let go at six, without a desk, and thinks that it was about the sandwich. As you're leaving, a fourth person comes in with a pin.` },
      },
    },

    // -------------------------------------------------------------- having a look
    clerk: {
      stamp: 'THE THIRD BOLLARD', opens: [new Marks('seen', 'yes')], art: 'piers', mood: 'light', size: 0.4, meets: ['mum'], with: ['fool', 'needed'],
      title: 'He\'s never wrong',
      words: `[took:yes? You were halfway through a chop when you put the knife down, and thought about who'd pay to know that. So at noon you're on the pier. ]{fool.name} is {fool.age}. He copies out the sailings for the harbour master in a beautiful hand, and then again for {bookie}, on the paper from his sandwiches. He gets ten dollars. [mum? He has bought his mother a wireless.|He has bought a wireless, and two bow ties.]\n\n"Fourteen weeks," he tells you. "I haven't been wrong once." The Navy wouldn't have him, because of his feet. He isn't allowed to discuss his work, and he discusses it until the whistle goes.\n\nHe's {needed.name}'s {fool.kin}. He mentions it twice. You've been careful of {needed} for years. It's {needed} who {seat}.`,
      answers: {
        ask: { say: `"Does anybody else like to know?"`, hint: `He'd tell you. You'd only have to look impressed.`, does: [new Then('hotel', [1, 4])], ends: `"Only the gentleman," says {fool}. The gentleman stood him a lemonade once, and asked if the slate was ever wrong. He'd wanted to know who did the lettering. {fool} has gone red to the ears. "I said that it was somebody very reliable."` },
        scare: { say: `Tell him what they do to people for this.`, hint: `He'd stop today. He couldn't tell you a lie about it, and he couldn't tell anybody else one either.`, does: [list('stopped'), new Dread('fool', 'v2_sail_told_off', 16), new Slight('needed', 'v2_sail_desk', 6), new Then('empty', [8, 14])], ends: `He laughs, and then he looks at the sandwich paper, and then he's sick, very neatly, into the harbour. He's asked for a transfer by three o'clock. Under "reason" he has put "feet".` },
        go: { say: `Walk straight round to {needed}.`, hint: `{needed.He} ought to hear it from you, and not from a man with a warrant.`, does: [new Esteem('needed', 'v2_sail_came_first', 8), new Then('uncle', [1, 2])], ends: `{needed.He}'s at a christening. You leave word with somebody holding a cake that it's about {fool}, and that it can't wait. "It never can," says the cake.` },
      },
    },
    hotel: {
      stamp: 'UPTOWN', opens: [new Marks('hotel', 'yes')], art: 'door', mood: 'light', size: 0.4, with: ['guest'],
      title: 'The man who never placed a bet',
      words: `There's a palm in the lobby, and a porter who'll tell you anything for a dollar. {guest.name}, in 614, sells dental chairs. He folds his own shirts. He has written to the police twice about people across the street who don't draw their blackout. He hasn't sold a chair yet, and nobody has ever seen him cross about it.\n\nEvery Tuesday night he writes to an aunt, and the porter reads the card before he posts it. "Dentist says Thursday. Three to come out, one very large." Last week it was Monday, and two. "It's been his teeth ever since he got here," says the porter. "The poor man."\n\n{guest} comes out of the lift, and gives the pair of you a smile.`,
      answers: {
        count: { say: `Ask what the other cards said, and count on your fingers.`, hint: `The porter would think that you were soft in the head. He'd remember it, too.`, does: [new Marks('teeth', 'yes'), new Learns('you', 'acumen', 0.5), new Then('uncle', [2, 5])], ends: `The porter has a good memory for other people's troubles. By the end you've run out of fingers twice. The aunt has been told about thirty-four teeth, and you've just been smiled at by thirty-two.` },
        beer: { say: `Buy him a beer. He's from some office or other.`, hint: `People who report a light are generally paid to. You'd know by how he answered.`, does: [new Marks('teeth', 'no'), new Marks('met', 'beer'), new Then('uncle', [2, 5])], ends: `He's good company. He asks after your back, and says that most people sit wrongly. You ask if he bets. "Oh, no," he says. "I'd only worry." He won't let you leave the tip. He does it himself, and pushes the pennies into a line with one finger.` },
        room: { say: `Look round 614 while he's having his soup.`, hint: `It goes by your discretion. A man who folds his own shirts would know how he'd left them.`, goes: [
          { odds: by('discretion', 0.2), does: [new Marks('teeth', 'yes'), new Learns('you', 'discretion', 0.5), new Then('uncle', [2, 5])], ends: `Seven shirts, and a catalogue of chairs that has never been opened: the pages are still joined at the top. There's a tin of ordinary tooth powder, and no oil of cloves. On the blotter, backwards, it says "Thursday" about a dozen times.` },
          { does: [new Marks('teeth', 'no'), new Marks('met', 'valet'), new Then('uncle', [2, 5])], ends: `You're holding a shirt when he comes back for his glasses. "That one wants a button," he says. He takes it from you, folds it again, and asks if you're the valet. You say that you are. He gives you a nickel.` },
        ] },
      },
    },

    // -------------------------------------------------------------- what to do with a fool
    uncle: {
      stamp: 'YOUR BACK DOOR', art: 'door', mood: 'tense', size: 0.6, with: ['needed', 'fool', 'guest'], meets: ['them'],
      title: '{needed} has come by the back',
      words: [
        ['teeth:yes', `The grey ships went on the Thursday. The dentist had said Thursday. You haven't told anybody yet. And now {needed.name}, who has never gone to anybody's back door, is at yours.\n\n[seen:yes? {needed.He} has had it all out of {fool}, which took four minutes.|The kid in the harbour office turns out to be called {fool.name}, and wears a bow tie. It took {needed} four minutes to get the whole thing out of him.] "He's my {fool.kin}. He thinks that it's for a bet. He thought that the gentleman was shy." {needed.He} turns {needed.his} hat round. "They'd hang him. They'd have to stop every few minutes to tell him what for."\n\n{needed.He} wants the slate wiped, and the boy on a train tonight, to count blankets in Nebraska, and nobody told, ever. {needed.He} doesn't ask people for things.[seen:yes?| It's {needed} who {seat}.]`],
        `Two of the grey ships that went on Thursday aren't anywhere now. They're saying so on the pier, with their hands over their mouths. And {needed.name}, who has never gone to anybody's back door, is at yours.\n\n[seen:yes? {needed.He} has had it all out of {fool}, which took four minutes.|The kid in the harbour office turns out to be called {fool.name}, and wears a bow tie. It took {needed} four minutes to get the whole thing out of him.] "He's my {fool.kin}. He thinks that it's for a bet. He thought that the gentleman was shy." {needed.He} turns {needed.his} hat round. "They'd hang him. They'd have to stop every few minutes to tell him what for."\n\n{needed.He} wants the slate wiped, and the boy on a train tonight, to count blankets in Nebraska, and nobody told, ever. {needed.He} doesn't ask people for things.[seen:yes?| It's {needed} who {seat}.]`,
      ],
      answers: {
        train: { say: `"There's one at twenty to one."`, hint: `{needed.He}'d owe you for as long as {needed.he} lived. The man uptown would have to find himself another fool, and he'd find one.`, does: [list('stopped'), new Marker('needed', 'large', '{fool} got on a train'), new Owes('needed', 'v2_sail_train', 22), (s) => { const p = s.p('fool'); if (p) p.away = { since: s.w.day, until: s.w.day + 800, why: 'war work', where: 'counting blankets in Nebraska' }; }, new Then('empty', [7, 12])], ends: `{fool} has a cardboard case and a window seat. He's been told that he's been noticed, and that it's a promotion. He's leaning out as it goes, trying to tell you the number of the engine.` },
        stay: { say: `"He stays where he is. I can't tell you why."`, hint: `If he stops, so do the cards, and they'd send somebody cleverer. {needed} would only hear the first half of that.`, does: [list('fed'), new Slight('needed', 'v2_sail_stays', 14), new Then('happy', [40, 56])], ends: `{needed.He} waits for the rest of it, and there isn't any. In the morning you go to [them? an umbrella shop, and up the stairs, and tell {them.name}|the Navy, by the front door, and tell a tired man with egg on his tie]. Somebody gets up and shuts the window. "He'd have to go on selling," you're told. "Could he do that?" You say that you don't know how anybody would stop him.` },
        both: { say: `Ring the Navy, and give them both of them.`, hint: `It'd be over by midnight. {needed.He} hasn't sat down yet.`, does: [list('handed'), new Wound('needed', 'v2_sail_handed', 24), new Heat(-6), new Name('honour', 2), new Then('trial', [30, 46])], ends: `{needed.He} hears you give the address, and then the number of the room, and then spell {fool.last}. {needed.He} puts {needed.his} hat on. {needed.He} goes out by the front, where people can see {needed.him}.` },
        fall: { say: `"Send him to work as usual. I'll see to the other one."`, hint: `It's six floors. They've got plenty of men with cases, and the next one might not have such good teeth.`, does: [list('cut'), new Dies('guest', 'a fall from a window'), new Heat(6), new Name('menace', 4), new Dread('needed', 'v2_sail_fall', 14), new Then('empty', [10, 16])], ends: `He'd opened the window himself, the police think, to see who was showing a light. There were seven shirts on the bed, folded. {bookie} says that it's a shame, and that there was never any trouble with him. {needed} hasn't asked you anything.` },
      },
    },

    // -------------------------------------------------------------- stopped, or cut off, or refused
    empty: {
      stamp: 'ROOM 614', art: 'door', mood: 'dark', size: 0.5,
      title: 'Ten per cent on the dresser',
      words: [
        ['sent:refused', `They didn't press you. {navy.name} put the three folders back in the case in the order that they'd come out of it. On the Tuesday there was nothing on the slate that a careful man could believe, and by the Friday 614 was empty.\n\nThe bed's made. On the dresser there's ten per cent of the bill, to the penny, and on the blotter there's a card that he'd stamped and hadn't posted. "Dear Aunt, I have given up on this dentist. They speak well of another, up the coast."\n\nThe Harriet Lund is home, with {sailor.name} on her. Two of the big ones aren't. {navy.last} tells you how many that was. {navy.He} isn't blaming you. {navy.He} only thought that you'd want the number.`],
        ['list:cut', `The hotel let 614 again within the week. He travels in trusses. He makes his own bed, the porter says, and he's got no small talk at all.\n\nBut {bookie} rubbed the slate clean when the first one fell, so there's nothing for him to read. He came in on the Tuesday and looked at the price of soup. He tipped ten per cent on it. Now he's gone too, and there's a card on the blotter that he'd stamped and hadn't posted. "Dear Aunt, our dentist has retired suddenly. They speak well of another, up the coast."`],
        `He came in on the Tuesday, says {bookie}, and there wasn't anything on the slate but the price of soup. He read that. He finished his beer, said good night to everybody by name, and tipped ten per cent.\n\nThis is his room. It's a hotel with a palm in it, and the porter has let you up for a dollar, because the bill's paid and the bed's made. He sold dental chairs. On the blotter there's a card that he'd stamped and hadn't posted. "Dear Aunt, my dentist has shut up shop. They speak well of another, up the coast." The porter says that he'd had the most terrible time with his teeth.`,
      ],
      answers: {
        navy: { say: `Take it to the Navy, and say nothing about the first dentist.`, if: '!sent:refused', hint: `They'd want to know where you got it. It goes by your presence.`, goes: [
          { odds: by('presence', 0.3), does: [new Deed('asked', 200), new Name('cunning', 3), new Deed('overdue', 40)], ends: `"Found it on a tram," you say. The officer who takes it has egg on his tie. He reads it, and he reads it again, and gets up to shut the door, and when he turns round he looks at your shoes. "Whose tram?" he says. They'll be watching for it, up the coast. It's a long coast.` },
          { does: [new Heat(8), new Deed('caught', 200), new Deed('overdue', 40)], ends: `They keep you until four in the morning, over a postcard. There's a map on the wall. You tell them about a tram. They write down which tram, and what it was like, and somebody goes out to find the conductor.` },
        ] },
        town: { say: `Change "up the coast" to "down", and post it.`, hint: `He's been reading other people's handwriting for a year. Somebody has been reading his. It goes by your cunning.`, goes: [
          { odds: by('cunning', 0.25), does: [new Learns('you', 'cunning', 1), new Name('cunning', 4), new Deed('drift', 45)], ends: `It says "down the coast" now, in something very like his own hand. You post it yourself. For the whole of the next month there are fishermen a long way south of here who keep seeing somebody's periscope. They tell the papers, who think that it's the drink.` },
          { does: [new Learns('you', 'cunning', 0.4), new Deed('overdue', 40)], ends: `You make rather a good job of "down". You remember in bed that he always put the stamp on straight, and that this one's crooked, because you'd steamed it off to see if there was anything under it.` },
        ] },
        stove: { say: `Put it in the stove.`, hint: `You'd never hear any more about it. That's what it would cost.`, goes: [
          { when: 'sent:refused', does: [new Learns('you', 'discretion', 0.5)], ends: `{navy.last} watches you do it, and doesn't stop you. "It's what I'd like to do," {navy.he} says.` },
          { odds: 0.5, does: [new Learns('you', 'discretion', 0.5), new Deed('overdue', 40)], ends: `It curls up and goes brown, and the last of it to go is the stamp. On your way out the porter asks if the gentleman's teeth ever got better.` },
          { does: [new Learns('you', 'discretion', 0.5)], ends: `It curls up and goes brown, and the last of it to go is the stamp. On your way out the porter asks if the gentleman's teeth ever got better.` },
        ] },
      },
    },

    // -------------------------------------------------------------- handed over
    trial: {
      stamp: 'A CLOSED COURT', art: 'court', mood: 'dark', size: 0.6, with: ['fool', 'needed'],
      title: 'He thinks he\'s a witness',
      words: [['how:room', `They've put brown paper over the windows. {fool.name} is alone in the dock, in a new bow tie. He thinks that he's a witness. When they asked him if the list was accurate he looked quite hurt, and told them that in fourteen weeks he hadn't been wrong once. They asked him who it had gone to. "A gentleman," he said. "He tips."\n\nNobody has found the gentleman. He'd paid his bill before anybody thought to ask you about him, and nobody did ask you.\n\n{needed.name} is in the front row and hasn't looked round. The lawyer has come back to where you're sitting. It'd be prison and not the rope, he says, if anybody would stand up and say that it was for a bet. It'd have to be somebody who knew about the slate.`],
        `They've put brown paper over the windows. {guest.name} stood up when he was spoken to, said that he'd rather not say, and sat down. He'll hang, and he has thanked the stenographer for getting it all down.\n\nThen there's {fool}, in a new bow tie. He thinks that he's a witness. When they asked him if the list was accurate he looked quite hurt, and told them that in fourteen weeks he hadn't been wrong once.\n\n{needed.name} is in the front row and hasn't looked round. The lawyer has come back to where you're sitting. It'd be prison and not the rope, he says, if anybody would stand up and say that it was for a bet. It'd have to be somebody who knew about the slate.`],
      answers: {
        speak: { say: `Stand up.`, hint: `You'd be telling a judge that you take bets on which day soldiers leave.`, does: [new Heat(18), new Name('honour', 9), new Jailed('fool', 12, 'giving away the sailings'), new Esteem('needed', 'v2_sail_stood', 24), hangs], ends: `You say it. It sounds worse in there than it did in the bar. The judge asks what the odds were on a Thursday, and you tell him, and somebody writes that down. {fool} gets twelve years. He turns round to see if {needed} noticed how much of it they'd read out.` },
        bookie: { say: `"{bookie} could say it."`, if: 'bookie', hint: `It'd be true. {bookie} would go to prison for it, and would know whose idea that was.`, does: [new Jailed('bookie', 2, 'taking bets on the sailings'), new Wound('bookie', 'v2_sail_volunteered', 22), new Jailed('fool', 12, 'giving away the sailings'), hangs], ends: `{bookie} says it with {bookie.his} eyes on you the whole time. It's worth twelve years to {fool}, and it costs {bookie} two. On the way down {bookie.he} asks a policeman what price he'd give on two years.` },
        quiet: { say: `Look at the brown paper.`, hint: `Nobody but the lawyer knows that he asked you.`, does: [new Deed('boy', 30), hangs, new Wound('needed', 'v2_sail_quiet', 10), new Name('honour', -8)], ends: `It takes a quarter of an hour. When the judge says that it's to be the rope, {fool} looks round for whoever it is that they mean. {needed.first} has stood up. The lawyer is putting his papers away, and he does it for a long time after they're away.` },
      },
    },

    // -------------------------------------------------------------- he has to go on selling
    happy: {
      stamp: 'MONDAYS', art: 'piers', mood: 'light', size: 0.5, with: ['fool', 'bookie'], broken: 'quiet', brings: comes,
      title: 'Four pages to the harbour master',
      words: [
        // he went in by the Navy's front door, and nobody has said yet who that was
        [(s) => s.x.how !== 'room' && !s.there('them'), `There's a false sheet on {fool}'s hook now. The tired man with egg on his tie turns out to be called {navy.last}, and he has it typed on Mondays. {fool} copies it onto his sandwich paper, and {bookie} chalks it up. [hotel:yes? {guest.name} has his beer, and tells his aunt which day the dentist can see him.|And the man who tips ten per cent has his beer, and goes back uptown, and writes to his aunt to tell her which day the dentist can see him. He's called {guest.name}.]\n\nIt ought to be simple, but {fool} has been wrong for five weeks out of six. The men on the pier call him the Weather. He isn't sleeping. So he has written the harbour master four pages, to say that there are mistakes in the sailing sheets, and that he suspects somebody. It goes in on Friday. He'd like you to read it first.\n\n"I don't mind for myself," he says. His ears are scarlet. "But there's a gentleman who relies on it."`],
        `There's a false sheet on {fool}'s hook now. {navy.name} has it typed on Mondays. {fool} copies it onto his sandwich paper, and {bookie} chalks it up. [hotel:yes? {guest.name} has his beer, and tells his aunt which day the dentist can see him.|And the man who tips ten per cent has his beer, and goes back uptown, and writes to his aunt to tell her which day the dentist can see him. He's called {guest.name}.]\n\nIt ought to be simple, but {fool} has been wrong for five weeks out of six. The men on the pier call him the Weather. He isn't sleeping. So he has written the harbour master four pages, to say that there are mistakes in the sailing sheets, and that he suspects somebody. It goes in on Friday. He'd like you to read it first.\n\n"I don't mind for myself," he says. His ears are scarlet. "But there's a gentleman who relies on it."`,
      ],
      answers: {
        tell: { say: `Tell him what it's for.`, hint: `He'd never been so happy. He'd have to keep it off his face, and he's never kept anything off it yet.`, goes: [
          { odds: by('presence', 0.25), does: [new Marks('told', 'well'), new Bond('fool', 'v2_sail_trusted', 24), new Then('three', [26, 40])], ends: `He's quiet for so long that you think he hasn't followed. Then he takes the four pages back, tears them across, and asks if he ought to be a little wrong in the handwriting as well. He copies it standing up now. He tells everybody that it's his feet.` },
          { does: [new Marks('told', 'badly'), new Bond('fool', 'v2_sail_trusted', 20), new Then('three', [20, 30])], ends: `He's magnificent about it. He's magnificent until the Tuesday, when the man with the teeth says good evening to him, and {fool} salutes.` },
        ] },
        test: { say: `"It's a test. You're the only one who's noticed."`, hint: `He'd believe you. You'd have to be impressed again every Monday.`, does: [new Marks('told', 'test'), new Bond('fool', 'v2_sail_noticed', 18), new Learns('you', 'presence', 0.5), new Then('three', [26, 40])], ends: `He puts the pages away and winks, with both eyes. Every Monday after that he brings you a list of the mistakes, numbered. There are generally fourteen. He has found two that the Navy hadn't made on purpose.` },
        pay: { say: `Have {bookie} pay him as if he'd been right.`, cost: 'more', booked: 'bets that lost, paid as if they\'d won', hint: `{bookie} would want it made good, and then would tell you what {bookie.he} thought of it.`, does: [new Marks('told', 'paid'), new Slight('bookie', 'v2_sail_paid_wrong', 6), new Then('three', [26, 40])], ends: `It's the ships that were late, {bookie} tells him, and not him. {bookie.He} says it to the floor. "I'm paying a man to be wrong," {bookie.he} says to you afterwards. "I've got family who'd do it for less."` },
      },
    },

    // -------------------------------------------------------------- a true one
    three: {
      stamp: 'YOUR KITCHEN', art: 'table', mood: 'dark', size: 0.8, with: ['sailor', 'home', 'navy'], broken: 'quiet',
      title: 'Three folders',
      words: `The cards have got shorter. [told:badly? "I am not sure of my dentist," said the last one. "He has started to salute."|"I am not sure of my dentist," said the last one, and that was all of it.] And something very big is leaving next week, a long way south of here. So he has to be given a true one, and he has to see that it was true.\n\n{navy.last} puts three folders on your kitchen table, by the salt. The Harriet Lund is an ore boat, going out empty, with twenty-two men. The Corrigan has grain in her, for a town that's waiting for it, and forty. The Saint Olave has a doctor and sixty beds, and is only there to make it three. {navy.He} knows them by the ton. You're from here.\n\nYou open the thinnest. The eleventh name is {sailor.name}. The whole street knows what his {home.kin} {home} calls him, because {home.he} does it out of the window. It's Pigeon. He's {sailor.age}.`,
      answers: {
        lund: { say: `"The Harriet Lund."`, hint: `It's the fewest. It's the one that you'd pick if you hadn't opened it.`, does: [sent('named'), new Then('fours', [3, 5])], ends: `{navy.last} writes it down, and turns the paper round so that you can see that {navy.he}'s spelt it right. "Thursday," {navy.he} says. {navy.He} washes up {navy.his} own cup.` },
        corrigan: { say: `"The Corrigan."`, hint: `Forty people. You wouldn't know one of them if he sat down next to you.`, does: [sent('other'), new Learns('you', 'cunning', 0.5), sails, new Then('hat', [14, 20])], ends: `{navy.last} doesn't ask. {navy.He} looks at the folder that you've still got your hand on, and at the number on the front, and at the other number. Then {navy.he} writes it down.` },
        no: { say: `"I won't say one of them."`, hint: `Nobody could make you. He'd have a blank slate on Tuesday, and he'd know what it meant.`, does: [sent('refused'), new Name('honour', 3), new Then('empty', [9, 14])], ends: `"No," says {navy.last}. "I asked two people before you." {navy.He} squares the folders up. {navy.He} has to come back from the stairs for {navy.his} hat.` },
      },
    },
    fours: {
      stamp: 'WEDNESDAY NIGHT', art: 'piers', mood: 'tense', size: 0.7, with: ['sailor', 'home'], broken: 'quiet', meets: ['relief'],
      title: 'It was fours this morning',
      words: `You've gone down to look at her. She's red with rust, and sits high in the water, because there's nothing in her. She goes at six. There are two lifeboats, and one of them has somebody's washing in it.\n\n{sailor.name} finds you there, with his bag on his shoulder, and is pleased to see a face. He's put two dollars on Thursday. "I got it at fours," he says. "It was fours this morning, and tonight he's only giving evens. Somebody knows something." He thinks that's very funny.\n\nHe gives you the slip. If it comes in, would you see that {home} gets it? {home.He}'s his {home.kin}, and {home.he}'ll only say that he's been gambling.`,
      answers: {
        see: { say: `"I'll see that {home.he} gets it."`, hint: `It's what you said that you'd do. It's what everybody has agreed.`, does: [sails, new Then('peg', [12, 18])], ends: `He shakes your hand, and goes up the plank, and turns round at the top to tell you that the cook's a Methodist. By ten past six there's only the water with a bit of rust on it.` },
        boats: { say: `Have two more boats on her before six.`, cost: 'boats', booked: 'something for the pier', hint: `A crane, six men, and a reason. If a careful man took a walk before breakfast, he'd wonder about her.`, does: [sent('boats'), new Learns('you', 'nerve', 0.5), sails, new Then('nine', [15, 21])], ends: `They come off a ferry that's being broken up, and they're painted white, with a swan on them. The mate signs for them. He thinks that it's the company, and it's the first thing that he's ever had from the company. You ask for the washing to be taken out as well.` },
        wrist: { say: `Have somebody break his wrist on the way back to the bar.`, hint: `She sails with twenty-two. They'd have until six to find another one.`, does: [sent('wrist'), new Then('plaster', [12, 18])], ends: `There are two of them, and they're very quick. One of them says sorry. He sits down on a coil of rope and holds it in his lap and looks at it, and the thing that he keeps saying is that he'll miss his ship. At the hiring hall somebody has put a light on.` },
        warn: { say: `"Don't go."`, hint: `He'd ask you why. He's got twenty-one friends on her, and he isn't a man who'd leave them to find out.`, does: [sent('warned'), sails, new Then('dream', [13, 19])], ends: `He laughs, and stops. He looks at you, and at the slip in your hand, and works his way down from evens to fours. You could have lit a cigarette while he did it. "Does the mate know?" he says. Then he picks the bag up, and he's running, and he's going the wrong way: up the plank.` },
      },
    },

    // -------------------------------------------------------------- what came of it
    peg: {
      stamp: 'THE BACK BAR', art: 'bar', mood: 'dark', size: 0.7, with: ['home', 'bookie'], brings: comes, broken: 'shirts', opens: [drowns, new Marks('lost', 'yes')],
      title: 'Thursday came in',
      words: `There's nothing in the papers. They got four of them out of the water, and {sailor.name} wasn't one. On the same night, a long way to the south, nineteen grey ships went by with their lights out and nine thousand people on them, most of whom were being sick. {navy.name} has told you that, on the telephone, in five words. "The big ones are across."\n\nThen {bookie} comes to find you, with an envelope. {bookie.He} isn't eating anything. "Thursday came in," {bookie.he} says. "He had two dollars on it at fours." It's ten dollars, with his stake. {bookie.He} has been round there with it, and there's a peg in {home}'s hall with {sailor}'s other coat on it, and {bookie.he} came away again.`,
      answers: {
        self: { say: `Take it round yourself. You said that you would.`, hint: `{home.He}'d ask you when it was that he gave you the slip.`, does: [new Bond('home', 'v2_sail_ten', 14), new Name('honour', 3), new Then('shirts', [20, 32])], ends: `{home} counts it, though it's only two fives. "He told me that he'd stopped," {home.he} says. {home.He} asks how he looked. You say that he was laughing, and {home.he} wants to know what at, and you say that it was something to do with the price.` },
        more: { say: `Put something with it.`, cost: 'more', booked: 'ten dollars, and some more', hint: `The company stopped his pay on the day that she went down. {home.He} can do sums, though.`, does: [new Slight('home', 'v2_sail_sums', 6), new Owes('home', 'v2_sail_more', 8), new Then('shirts', [20, 32])], ends: `{home.He} puts his ten to one side, and pushes the rest of it into the middle of the table, and leaves it there. "What price did you say it was?" {home.he} asks. {home.He} takes it in the end, because of the rent. {home.He} doesn't see you to the door.` },
        bookie: { say: `"Put it through the letterbox."`, hint: `{home.He}'d never have to thank anybody, and you'd never have to hear it.`, does: [new Learns('you', 'discretion', 0.4), new Then('shirts', [20, 32])], ends: `{bookie} does it with {bookie.his} hat off. {home.He} must have been just behind the door. {bookie.He} says that it was pulled out of {bookie.his} fingers before {bookie.he}'d let go.` },
      },
    },
    nine: {
      stamp: 'THE BACK BAR', art: 'bar', mood: 'warm', size: 0.7, with: ['sailor', 'home', 'bookie'], brings: comes, broken: 'shirts', opens: [ashore, new Marks('safe', 'yes')],
      title: 'Twenty-two men and two swans',
      words: `The Harriet Lund went down in six minutes. Her own two lifeboats were rusted on. The two that came off the ferry dropped at a touch, swans and all, and twenty-two men sat in them for nine days. {sailor} has no skin on his nose, and both hands in bandages, and he's come in for his ten dollars.\n\nHe wants to know who it was. The mate thinks that it was the company, and the company thinks that it was the Navy. {navy.name} has telephoned you. "The big ones are across," {navy.he} said. And then: "Somebody hung two white boats on an empty ore boat. If {guest.name} had walked down there that morning, he'd have asked himself who was so worried about her, and he'd never have believed another date. I don't want to know who."\n\n"I'm going again on Monday," says {sailor}.`,
      answers: {
        ashore: { say: `"You're staying here. I'll find you something."`, hint: `He'd be alive, and he'd be bored, and {home} would stop shouting out of the window.`, does: [new Bond('sailor', 'v2_sail_bar', 14), new Bond('home', 'v2_sail_bar', 10), new Works('sailor', 'baker'), new Then('shirts', [18, 30])], ends: `He can't hold a glass until his hands are better, so he starts at the bakery, with a sack on each shoulder. {home} says that he smells of bread now, and that it's an improvement. He looks out at the pier rather a lot.` },
        go: { say: `"What's the price on Monday?"`, hint: `It's what he does. You've only got so many swans.`, goes: [
          { odds: 0.75, does: [new Bond('sailor', 'v2_sail_price', 10), new Then('shirts', [18, 30])], ends: `"Threes," he says, "but I wouldn't touch it." He goes on the Monday, and he comes back, and he goes again. He's got a swan's head in his bag that he sawed off with a bread knife. He won't get on anything without it.` },
          { does: [new Bond('sailor', 'v2_sail_price', 10), new Deed('overdue', 34), new Then('shirts', [18, 30])], ends: `"Threes," he says, "but I wouldn't touch it." He goes on the Monday. He's got a swan's head in his bag, sawed off with a bread knife, and he shows it to everybody on the pier before he goes up.` },
        ] },
        company: { say: `"It must have been the company."`, hint: `He'd write them a letter. He'd be the only person who ever has.`, does: [new Learns('you', 'discretion', 0.5), new Name('honour', 4), new Then('shirts', [18, 30])], ends: `He writes to them, with somebody else holding the pen, and all twenty-two of them put their names. The company answers in a fortnight. It thanks them for theirs, and wants to know what has become of two lifeboats, the property of the harbour ferry, at a hundred and ten dollars each.` },
      },
    },
    plaster: {
      stamp: 'THE BACK BAR', art: 'bar', mood: 'dark', size: 0.7, with: ['sailor', 'bookie'], brings: comes, broken: 'shirts', opens: [(s) => { if (isAlive(s.p('relief'))) { new Marks('took', 'him').run(s); new Dies('relief', 'lost at sea').run(s); } }],
      title: 'Somebody had his bunk',
      words: `The Harriet Lund went down in six minutes, and they got four of them. {sailor} is at the end of the bar with his arm in plaster. He's got his ten dollars in front of him, and he hasn't picked it up. The big ones are across. {navy.name} told you so in five words.\n\n[took:him? "{relief.name} had my bunk," he says. "He'd only come down to the hall to get warm. I gave him my gloves. I couldn't get the one on, so I gave him them both."|"A kid had my bunk," he says. "Nobody at the hall had got his name. I gave him my gloves."] There were two of them who did it, and he'd know the one who said sorry. He isn't sleeping. He thinks that you're somebody who could find out who they were. He'd like to ask them something.`,
      answers: {
        me: { say: `"They were mine."`, hint: `He'd have a name for it, and it'd be yours. He'd want to know the next thing, too, and you couldn't tell him.`, does: [new Wound('sailor', 'v2_sail_wrist', 26), new Name('honour', 6), new Then('shirts', [20, 32])], ends: `He looks at the plaster. "You had the slip," he says. "I'd given you the slip." He's not a quick man, and you can see him going back along the pier, a plank at a time. He leaves the ten dollars. {bookie} doesn't know what to do with it, and puts it in the box for the lifeboats.` },
        look: { say: `"I'll ask about."`, hint: `He'd wait. He'd come in and ask you how it was going.`, does: [new Owes('sailor', 'v2_sail_asking', 6), new Learns('you', 'discretion', 0.5), new Then('shirts', [20, 32])], ends: `He comes in every Friday for a year. "Anything?" he says. "Not yet," you say. The wrist never sets right. He can tell you when it's going to rain.` },
        luck: { say: `"They did you a favour."`, hint: `He knows it. That's what he can't sleep for.`, does: [new Slight('sailor', 'v2_sail_favour', 14), new Then('shirts', [20, 32])], ends: `He says that people keep telling him so. {home} says it. {home.He}'s been to church about it. "Go and tell that to his people," he says, and pushes the ten dollars along the bar to you with the plaster. "Give them that."` },
      },
    },
    dream: {
      stamp: 'YOUR STEP', art: 'street', mood: 'dark', size: 0.7, with: ['sailor'], brings: comes, broken: 'shirts', opens: [ashore, new Marks('safe', 'yes')],
      title: 'He told them it was a dream',
      words: `He's on your step when you come home, with his bag, and no eyebrows. He had said to them that he'd had a dream. Sailors will listen to a dream. So on the third night all twenty-two were asleep on the deck in their jackets, with the boats swung out, when she went from under them. They lost the cook. He'd gone back for his Bible.\n\nThe big ones are across. {navy.name} says so. {navy.He} thinks that twenty-one is remarkable, for an ore boat, and {navy.he} looked at you while {navy.he} said it.\n\n"I never told them who it was that had the dream," says {sailor}. He hasn't put the bag down. "How long did you know?"`,
      answers: {
        week: { say: `"Since the Friday before."`, hint: `He'd be the only one on your streets who knew it. He'd see you most days.`, does: [new Wound('sailor', 'v2_sail_knew', 14), new Esteem('sailor', 'v2_sail_said', 18), new Name('honour', 5), new Then('shirts', [20, 32])], ends: `He nods. "You could have not come down," he says. He seems to be weighing one hand against the other. Then he asks if you've got a cigarette, and the two of you smoke it on the step, turn about, and he goes home to be shouted at.` },
        dream: { say: `"I had a dream."`, hint: `He'd know that it wasn't so. He might be glad to be told it.`, does: [new Bond('sailor', 'v2_sail_dream', 12), new Learns('you', 'discretion', 0.5), new Then('shirts', [20, 32])], ends: `"That's what I said," he says, slowly. "Funny, both of us." He never asks you again. Now and then, when there's a ship in that he doesn't like the look of, he crosses the street to find out how you slept.` },
        money: { say: `Give him his ten dollars, and as much again as he wants.`, cost: 'more', booked: 'ten dollars, at fours', hint: `It'd buy something. You'd have to see what he thought that it was.`, does: [new Slight('sailor', 'v2_sail_hushed', 10), new Then('shirts', [20, 32])], ends: `He takes the ten. He says that he won that. The rest he puts on the step and stands a milk bottle on, so that it won't blow about, and the milkman thinks that it's his birthday.` },
      },
    },
    hat: {
      stamp: 'THE BACK BAR', art: 'bar', mood: 'dark', size: 0.7, with: ['sailor'], brings: comes, broken: 'shirts', opens: [ashore, new Marks('safe', 'yes')],
      title: 'He\'s going round with a hat',
      words: `"She was next to us," says {sailor.name}. "You could have thrown a potato across." The Harriet Lund was old, and slow, and empty, and every man on her thought that it'd be them. Then the Corrigan lit up from the inside, grain and all, and it was as bright as a shop. The Lund went back for them, which she'd been told not to. They got nine.\n\nThe big ones are across. {navy.name} has told you so. {sailor} is home, with somebody else's oil in his hair, and {home} has shouted at him for an hour out of joy. He's got two dollars that he won on Thursday, and he's put it in a hat, and he's going round the bar for the other thirty-one. He's got to you.`,
      answers: {
        much: { say: `Put in a good deal.`, cost: 'more', booked: 'thirty-one families, off the Corrigan', hint: `He'd look at it, and then he'd look at you. He'd think that you were a better person than he'd heard.`, does: [new Esteem('sailor', 'v2_sail_hat', 16), new Name('generosity', 5), new Then('shirts', [20, 32])], ends: `He holds the hat still for a moment, as if it had got heavy. Then he tells the bar how much it was, and they clap. {bookie} starts it. You're bought four drinks, and you can't get out of the door for people.` },
        same: { say: `Put in what the man before you put in.`, hint: `Nobody'd say anything. You'd know what you had put in.`, does: [new Learns('you', 'discretion', 0.6), new Then('shirts', [20, 32])], ends: `A dollar. He says "God bless you" to you, the way that he's said it to everybody, and goes on to the next stool. When he's gone round he counts it, and says how much it comes to for each of them, and he's still trying to divide it when they put the chairs up.` },
        names: { say: `"Have you got their names?"`, hint: `He has. He's written them down himself, off the ones that they picked up.`, does: [new Bond('sailor', 'v2_sail_names', 12), new Name('honour', 4), new Then('shirts', [20, 32])], ends: `It's on the back of a chart. You read all of it, down to the bottom, standing at the bar with your hat on. The eleventh is called Wood. {sailor} says that he played the spoons.` },
      },
    },
    quiet: {
      stamp: 'YOUR KITCHEN', art: 'table', mood: 'dark', size: 0.4, brings: comes,
      title: 'They won\'t need you after all',
      words: `{navy.name} has come to say that it's finished. The man in 614 packed his shirts on the Sunday and went, and they had him at the station, with a ticket and a clean collar. Somebody at the harbour had looked at him for a second too long, or he'd counted something and it hadn't come out right. {navy.He} doesn't know. {navy.He}'d rather have had him for another year.\n\nThere were three folders in {navy.his} case that {navy.he}'d been going to show you. {navy.He} says that you ought to be glad, and does up the strap.`,
      answers: {
        glad: { say: `"What was in them?"`, does: [filed, new Deed('rope', 40), new Learns('you', 'discretion', 0.4)], ends: `"Ships," {navy.he} says.` },
        cup: { say: `Pour {navy.him} a cup of coffee.`, does: [filed, new Deed('rope', 40), new Bond('navy', 'v2_sail_coffee', 8)], ends: `{navy.He} drinks it standing up, and says that it's real. It's the first thing about you that seems to worry {navy.him}.` },
      },
    },

    // -------------------------------------------------------------- the only one who'd guess
    shirts: {
      stamp: 'ROOM 614', art: 'door', mood: 'tense', size: 0.8, with: ['guest'], broken: 'box', brings: comes,
      title: 'There is an aunt',
      words: `They've come for him at six in the morning, and {navy.last} has let you have ten minutes. {guest.name} is packing. He does it beautifully. [met:valet? "Ah," he says. "The valet."][met:beer? "How's your back?" he says.] "I'd wondered who it was. All those bad ones, and then that ship. She was true. Somebody will have had to choose her." He puts in a shirt. "I keep thinking how he'd have gone down the list for a name that he knew."\n\nThen he gives you a card, with a stamp on it. There really is an aunt. She's eighty-one. Other people read them first, but she does get them, and she worries. He'd like her to be told that his teeth are better.\n\n{navy.last} is on the stairs. {navy.He}'d like her to be told that there are four more to come out, on a Monday.`,
      answers: {
        me: { say: `"It was the eleventh name."`, hint: `He's the only person whom you could ever say it to. He won't have it for long.`, does: [new Esteem('guest', 'v2_sail_eleventh', 20), new Marks('aunt', 'said'), new Deed('rope', 40), new On('box', 1946, 3, 9)], ends: `He stops, with a sleeve in each hand. "Ah," he says. "Yes. It's always about there." He finishes the shirt, and lays it on the others, and squares them up. "I'm so sorry," he says, and you'd swear that he was. They come in then. He gives the porter ten per cent.` },
        better: { say: `Write that his teeth are better.`, hint: `She'd stop worrying. Whoever reads them first would stop reading them.`, does: [new Marks('aunt', 'better'), new Name('honour', 6), new Slight('navy', 'v2_sail_aunt', 7), new Deed('rope', 40), new On('box', 1946, 3, 9)], ends: `{guest.name} spells the street for you. You post it at the corner, before anybody has come down to stop you. {navy.last} stands and looks at the letterbox. "That was worth a convoy," {navy.he} says, and after a bit: "How old did he say that she was?"` },
        monday: { say: `Write that there are four more, on a Monday.`, hint: `They'd believe it. It's his stamp. An old woman would have another bad night.`, does: [new Marks('aunt', 'monday'), new Learns('you', 'cunning', 1), new Name('cunning', 5), new Deed('rope', 40), new On('box', 1946, 3, 9)], ends: `He watches you do it. "Make the Ms like gates," he says, "or she'll think that I'm ill." You write to her every Tuesday after that, until the spring that it's over. She sends him a scarf, and some cloves in a twist of paper, and asks if it isn't time that he saw somebody else.` },
        ship: { say: `"What ship?"`, hint: `It's what you'd say to anybody. He isn't anybody.`, does: [new Learns('you', 'discretion', 0.8), new Marks('aunt', 'none'), new Deed('rope', 40), new On('box', 1946, 3, 9)], ends: `"Quite right," he says. He shuts the case, and tries the catches, and holds out his wrists in clean cuffs. The card's still in your pocket that night. You read it, and there's nothing on it yet but the address.` },
      },
    },
    box: {
      stamp: 'AFTER', art: 'envelope', mood: 'plain', size: 0.7, brings: comes, meets: ['navy'],
      title: 'It doesn\'t exist',
      words: `[old:no? It isn't the same one who comes. This is {navy.name}, and {navy.he} has read about you.|{navy.name} has put on weight.] {navy.He} waits until the door's shut, and puts a small box on your kitchen table, by the salt, and opens it. It's on a ribbon. {navy.He} says that you can hold it if you like. It's heavier than you'd think, and very cold, and on the back it has a number and no name.[aunt:said? "Our friend from 614 wouldn't tell us a thing at the end," {navy.he} says, "except that it's generally about the eleventh name."|][aunt:better? "An old lady was told that somebody's teeth were better," {navy.he} says. "We had to stop writing to the other side that week. I haven't mentioned it to anybody."|][aunt:monday? "They believed every card that you wrote," {navy.he} says. "Every one, to the last spring."|]\n\n[fool? {fool} has a certificate from the harbour office, for attendance. It's framed, over the wireless. He tells people that there's a lot he could say.|There's a certificate on the wall at the harbour office, for attendance, with {fool.name} on it.]\n\nIn a minute {navy.he}'ll have to have it back, since it doesn't exist. But there's one thing that {navy.he} can do, so long as nobody ever hears whose idea it was.`,
      answers: {
        needed: { say: `"Go and tell {needed} what the boy was for."`, if: ['needed', 'list:fed', '!how:room'], hint: `{needed.He} hasn't said good morning to you since the night that you wouldn't put the boy on a train.`, does: [filed, new Esteem('needed', 'v2_sail_visit', 24), new Bond('needed', 'v2_sail_visit', 16)], ends: `{needed.first} never tells you that anybody has been. On the Sunday there's a chicken on your step, with its feet tied, alive and furious. {needed.He}'s across the road, pretending to look at a tyre. {needed.He} touches {needed.his} hat.` },
        pay: { say: `"They stopped his pay on the day she went down."`, if: ['lost:yes', 'home'], hint: `They weren't the Navy, the men on the ore boats. Nobody has sent {home} so much as a letter.`, does: [filed, new Owes('home', 'v2_sail_pension', 14), new Name('honour', 5), (s) => { const p = s.p('home'); if (isAlive(p)) p.wealth += s.n('boats'); }], ends: `It comes every month, from an office that isn't in the book, and it says that it's an adjustment. {home} has been to three counters to give it back. {home.He} asks you, because you know about such things, whether you think that it's a mistake. You say that it looks all right to you.` },
        drawer: { say: `"There's a drawer at the precinct with my name on it."`, hint: `{navy.He}'d be a little disappointed. {navy.He}'d do it by Friday.`, does: [filed, new Forgotten(0.25)], ends: `There's a small flood at the precinct on the Thursday. It gets into one drawer. {navy.last} has shut the box by then, and put it in {navy.his} inside pocket, and buttoned the pocket.` },
        hold: { say: `"Give me another minute with it."`, hint: `It'd be all that you ever had out of it.`, does: [filed, (s) => { const a = annexOf(s.w); if (a) a.owed++; }, new Name('honour', 4), new Learns('you', 'presence', 0.5)], ends: `{navy.He} looks at the salt. [lost:yes? You turn it over. It's got a ship on the front, with a good deal of smoke, and you look along her side, but they haven't put in any boats.|It's got a ship on the front, with a good deal of smoke, and somebody very small standing at the rail.] Then {navy.he} holds out {navy.his} hand for it, flat, like the girl who gives you back your coat.` },
      },
    },
  },
  memories: {
    v2_sail_slate: '{who} had {you} wipe a slate in {yr}, and wouldn\'t say why.',
    v2_sail_handed: 'In {yr} {you} went to {who}\'s back door about a fool, and {who} telephoned the Navy.',
    v2_sail_desk: 'Somebody of {your}s lost his desk at the harbour in {yr}, and {who} had a hand in it.',
    v2_sail_told_off: '{who} told {you} in {yr} what they do to people who copy things out.',
    v2_sail_came_first: '{who} came to {you} first in {yr}, about the boy, before anybody with a warrant did.',
    v2_sail_train: '{who} put a fool of {your}s on a train in {yr}, and never spoke of it.',
    v2_sail_stays: '{you} asked {who} for one thing in {yr}, and {who} said no, and said that {who} couldn\'t say why.',
    v2_sail_fall: '{you} never asked {who} about a window in {yr}.',
    v2_sail_stood: '{who} stood up in a closed court in {yr}, for a boy with a bow tie.',
    v2_sail_quiet: '{who} was in the court in {yr}, and was asked, and looked at the brown paper.',
    v2_sail_volunteered: '{who} said that {you} could tell the judge about the slate in {yr}. {you} got two years.',
    v2_sail_trusted: '{who} told {you} in {yr} what the list was for. {you} has never told anybody, and says so often.',
    v2_sail_noticed: '{who} told {you} in {yr} that nobody else had noticed.',
    v2_sail_paid_wrong: '{who} had {you} pay a man for being wrong, in {yr}.',
    v2_sail_ten: '{who} came round in {yr} with ten dollars that had come in at fours.',
    v2_sail_sums: '{who} brought {you} ten dollars in {yr}, and a good deal that wasn\'t from any bet.',
    v2_sail_more: '{who} paid {your} rent in {yr}, and wouldn\'t say what for.',
    v2_sail_bar: '{who} found something for a sailor to do ashore in {yr}.',
    v2_sail_price: '{you} told {who} in {yr} about nine days and two swans, and {who} asked what the price was on Monday.',
    v2_sail_wrist: '{who} had {your} wrist broken in {yr}, and another man had {your} bunk.',
    v2_sail_asking: '{who} said in {yr} that {who} would ask about two men and a wrist.',
    v2_sail_favour: '{who} told {you} in {yr} that a broken wrist was a favour.',
    v2_sail_knew: '{who} knew about the Harriet Lund in {yr}, six days before she sailed.',
    v2_sail_said: '{who} came down to the pier in {yr}, and said not to go.',
    v2_sail_dream: '{who} and {you} once had the same dream, in {yr}.',
    v2_sail_hushed: '{who} offered {you} money on a doorstep in {yr}, over something that {you} hadn\'t said.',
    v2_sail_hat: '{who} put more in the hat for the Corrigan in {yr} than the rest of the bar together.',
    v2_sail_names: '{who} asked for the names in {yr}, and read all of them.',
    v2_sail_coffee: '{who} gave {you} a cup of real coffee in {yr}.',
    v2_sail_eleventh: '{who} told {you} something in {yr} that nobody else will ever hear.',
    v2_sail_aunt: '{who} wrote to an old woman in {yr} that somebody\'s teeth were better.',
    v2_sail_visit: 'Somebody came to see {you} once, about {who}, and couldn\'t say why he\'d come.',
    v2_sail_pension: '{who} thinks that it looks all right. {you} isn\'t sure that it isn\'t {who}.',
  },
  after: (s, ending) => (s.holds(said('box')) ? 'Some time after the war somebody put a small box on {you}\'s kitchen table, let {you.him} hold what was in it, and took it away again.'
    : s.x.list === 'handed' ? (s.x.how === 'room' && ending === 'nothing' ? undefined : ending === 'speak' ? 'In the war {you} stood up in a closed court and swore that it had only been for a bet.' : 'In the war there was a clerk in a bow tie who thought that he was a witness, and {you} was in the room.')
      : s.holds(said('empty')) && s.x.sent !== 'refused' ? 'In the war there was a slate behind a bar with the grey ships on it, and {you} had it wiped.' : undefined),
});
