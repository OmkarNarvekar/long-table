// The clean young man. A special prosecutor has one year, and he isn't asking anybody who matters: he asks the coat check, the till, and
// whoever sells the coffee. If the player was once civil to those three, they come and tell him what they were asked, and he can work out
// whom it's all against. It isn't him. It's his boss, who has never looked at any of them. If he wasn't, he's asked up to a white office,
// and finds out how closely he has been looked at. When he's the boss himself, it's about him, and they've come all the same.
//
// The whole of the case is lying about in the first two chapters: a grey hat with a small feather, a cup of coffee that nobody drinks, and
// two brass tickets that are the same number when you turn one of them round.
import { Bond, Dread, Esteem, Gain, Heat, Learns, Name, Shame, Slight, Standing, Works, Written, Wound, type Does } from '../../../cards/results';
import '../../../cards/family/card';
import type { Stage } from '../../../cards/stage';
import type { Cast, Ref } from '../../../director';
import { Close, RING } from '../../../directors/close';
import { NotePart, PersonPart, PlacePart } from '../../../directors/parts';
import { rankValue } from '../../../outfits';
import { jail } from '../../../prison';
import type { Person, World } from '../../../types';
import { chron, isAlive, kinWord, P, remember } from '../../../world';
import { nm } from '../../../text';
import { boss as headOf, free, me, mine, orgOf, orgs, type Ctx } from '../../kit';
import { arrival, by, stranger, sum } from '../cast';
import { Deed, Marks, said, Story, Then } from '../kit';
import { Dies, Noise, Talk } from '../results';

/** Whom a special prosecutor would come for: whoever is over the player, or the player, if he's over everybody. A small gang isn't worth a
 *  year of anybody's time, so then it's the head of the biggest family that there is. */
class Top extends PersonPart {
  constructor() { super({ you: true, anywhere: true }); }
  private one({ w }: Ctx): Person | undefined {
    const o = mine(w); if (o && orgOf(w, o).tier <= 2) { const b = headOf(w, o); return b && free(w, b) ? b : undefined; }
    return orgs(w, 1).map((q) => headOf(w, q)).filter((p): p is Person => !!p && free(w, p) && p.id !== me(w).id).sort((a, b) => b.standing - a.standing || a.id - b.id)[0];
  }
  fits(c: Ctx): [Ref, number][] { const p = this.one(c); return p ? [[p.id, 1]] : []; }
  holds(c: Ctx, who: Ref) { return isAlive(P(c.w, Number(who))); }
}
/** Nobody in it is called the same as anybody else in it. */
const named = (p: Person, { w }: Ctx, so: Cast) => [me(w), ...Object.values(so).map((v) => w.people[Number(v)])].every((q) => !q || q.id === p.id || (q.first !== p.first && q.last !== p.last));
const small = (p: Person, c: Ctx, so: Cast) => p.outfitId === null && stranger(c.w, p) && !kinWord(c.w, me(c.w), p) && named(p, c, so);
const them = ['coat', 'till', 'cup'];
/** He was civil to one of them, in some way that cost him something. */
const kind = (s: Stage) => ['hat:turn', 'hat:mine', 'sugar:read', 'sugar:leave'].some((k) => s.holds(said(k)));
const how = (as: string, friend?: 'yes' | 'no'): Does[] => [new Marks('how', as), ...(friend ? [new Marks('friend', friend)] : [])];
const each = (make: (who: string) => Does): Does[] => them.map(make);
const YEARS: Record<string, number> = { truth: 20, wrong: 20, hat: 20, monday: 20, list: 30, small: 4, shaken: 4, forget: 4 };
/** What the jury said. It's done once, by whichever chapter comes first after it. */
function sentence(s: Stage) {
  const b = s.p('boss'), n = YEARS[String(s.x.how)]; if (!n || s.x.done || s.x.own === 'you') return; new Marks('done', 'yes').run(s);
  if (!isAlive(b) || b.inside) return;
  jail(s.c, b, n, 'everything that a coat check could remember'); chron(s.w, { kind: 'law', head: 'The flowers', text: `${nm(b)} was sent to Coldwater for ${n === 4 ? 'four' : n === 30 ? 'thirty' : 'twenty'} years, on the word of some people who sell coffee and look after hats.`, people: [b.id], houses: [b.houseId], weight: 3, public: true });
}
/** Somebody who was sent down will have heard who it was. */
const knows = (n: number): Does => (s) => { const b = s.p('boss'); if (isAlive(b) && b.id !== s.you.id) remember(s.w, b.id, s.you.id, { kind: 'betrayal', act: 'v2_clean_knew', w: n }); };
const inside = (years: number): Does => (s) => jail(s.c, s.you, years, 'signing for some flowers');
const goes = (s: Stage) => { const p = s.p('boss'); if (isAlive(p)) p.away = { since: s.w.day, until: s.w.day + 420, why: 'a special prosecutor', where: 'a cousin\'s, by the sea' }; };
const bringYoung = (c: Ctx, x: Cast): Cast => (x.young !== undefined ? {} : { young: arrival(c, { role: 'prosecutor', ages: [29, 34] }) });
const LATER: readonly [number, number] = [220, 340];

export const CLEANMAN = new Story('v2_cleanman', {
  name: 'The clean young man', about: 'A special prosecutor has a year, and he\'s asking the people whom nobody looks at.',
  years: [1935, 1941], rests: 60, first: 'hat', needs: ['an outfit'],
  cast: {
    boss: new Top(),
    own: new NotePart(({ w }, so) => { const b = P(w, Number(so.boss)); return b?.id === me(w).id ? 'you' : b?.outfitId === mine(w)?.id ? 'yes' : 'no'; }),
    other: new Close([RING.mates], { to: 'boss', never: [], also: (p, c, so) => p.rank !== 'none' && named(p, c, so), better: (p) => 1 + rankValue(p.rank) ** 2 * 4 }),
    club: new PlacePart({ also: (v) => v.kind === 'restaurant' || v.kind === 'nightclub', better: (v, { w }, so) => (v.owner === P(w, Number(so.boss))?.outfitId ? 20 : 1) * (v.kind === 'nightclub' ? 3 : 1) }),
    coat: new PersonPart({ life: false, age: [18, 60], roles: ['clerk', 'seamstress', 'idle', 'student', 'homemaker'], also: small, better: (p) => (p.role === 'homemaker' ? 0.1 : 1) }),
    till: new PersonPart({ life: false, age: [34, 74], roles: ['clerk', 'accountant', 'seamstress', 'homemaker', 'retired'], also: small, better: (p) => (p.role === 'homemaker' ? 0.2 : 1) }),
    cup: new PersonPart({ life: false, age: [30, 74], roles: ['shopkeeper', 'baker'], also: small }),
  },
  later: {
    young: new PersonPart({ life: false, age: [22, 60], optional: true }),
    kin: new Close([RING.mate, RING.children, RING.siblings, RING.parents, RING.nephews], { to: 'cup', never: [], optional: true, age: [16, 90] }),
    price: sum(420), few: sum(90),
  },
  doors: {
    word: (s) => (kind(s) ? 'sacks' : 'asked'),
    // what the jury made of it: a dinner for whoever got off, a chair for whoever didn't, or the player himself, waiting for them to come back
    verdict: (s) => (s.x.how === 'ticket' ? 'dinner' : s.x.how === 'blame' ? 'chair' : s.x.own === 'you' ? 'stand' : s.x.own === 'yes' ? 'chair' : 'later'),
    later: (s) => (isAlive(s.p('young')) ? 'later' : ''),
  },
  deeds: { stairs: (s) => new Dies('cup', 'a fall', undefined, { place: 'the cellar steps' }).run(s) },
  chapters: {
    // -------------------------------------------------------------- a hat, and the wrong coffee
    hat: {
      stamp: 'THE COAT CHECK', art: 'door', mood: 'light', size: 0.3, with: ['boss', 'other', 'coat', 'till'], broken: 'moot',
      title: 'Number sixty-one',
      words: [
        ['own:you', `It's half past one, everybody is leaving {club} at once, and your hat has gone home without you. You had a brass ticket, number 19, with a hole at each end of it. There's nothing on peg 19. There's one hat left on the whole wall, a brown one, on 61.\n\n"Yours was the grey," {coat.name} says. "With the small feather." {coat.He}'s gone a bad colour. "{other.name} went off in it. {other.He} was talking, and I didn't like to say."\n\n{till.name} has stood up behind the till to see better. "That's the second this month," {till.he} says. "{coat.He} can leave the key." There are a good many people behind you, and one of them has begun to hum.`],
        `It's half past one, everybody is leaving {club} at once, and your hat has gone home without you. You had a brass ticket, number 61, with a hole at each end of it. There's nothing on peg 61. There's one hat left on the whole wall, on 19, and it's grey, with a small feather.\n\n"That's {boss.name}'s," {coat.name} says, very low. "{boss.He}'s gone off in yours. I didn't like to say." It seems that nobody had. Somebody held the door for {boss.him}.\n\n{till.name} has stood up behind the till to see better. "That's the second this month," {till.he} says. "{coat.He} can leave the key." There are a good many people behind you, and one of them has begun to hum.`,
      ],
      answers: {
        turn: { say: `Ask to see the other ticket.`, hint: `[own:you? {other}'s|{boss}'s] is still lying on the counter. It's only a bit of brass.`, does: [new Marks('turned', 'yes'), new Bond('coat', 'v2_clean_hat', 18), new Esteem('till', 'v2_clean_hat', 8), new Learns('you', 'acumen', 0.5), new Then('sugar', [3, 8])], ends: `You put it down beside yours, and then you turn it round. If it's half past one, and you've been on your feet since six, 61 is 19. {coat} looks at it for some time. "I'm not stupid," {coat.he} says, to somebody who isn't there.\n\n{till} has scratched a line under every six in the place, with a nail file. {till.He} hasn't said anything more about the key.` },
        mine: { say: `"It was me. I gave {coat.him} the wrong ticket."`, hint: `It isn't so. Everybody behind you would believe it at once.`, does: [new Bond('coat', 'v2_clean_hat', 14), new Name('honour', 1), new Then('sugar', [3, 8])], ends: `[own:you? There's some laughing behind you, and then somebody sees who it is.|"Can't read a number," somebody says behind you, and there's a good deal of laughing.] {till} sits down again. {coat} holds the [own:you? brown|grey] one out to you in both hands, and brushes it first, though there's nothing on it.` },
        go: { say: `Take the hat that there is, and go home.`, hint: `It's late, and it isn't your quarrel.`, does: [new Then('sugar', [3, 8])], ends: `It nearly fits, if you don't turn your head too quickly. You leave a nickel in the dish. Behind you {till} has got a pencil out, and is adding up what {coat} owes for the other one.` },
        loud: { say: `Tell {till.him} that you'd sack the pair of them.`, hint: `It was a good hat. {till.He}'d do the half of it that {till.he} can.`, does: [new Slight('coat', 'v2_clean_loud', 12), new Slight('till', 'v2_clean_loud', 5), new Name('menace', 1), new Then('sugar', [3, 8])], ends: `{till.He} has the key off {coat.him} before you've got to the end of it. The queue goes a good deal faster after that, because they're all climbing over and getting their own. {coat} walks home. The trams have stopped.` },
      },
    },
    sugar: {
      stamp: 'MONDAY, EIGHT O\'CLOCK', art: 'table', mood: 'light', size: 0.2, with: ['boss', 'cup'], broken: 'moot',
      title: 'Somebody else\'s eggs',
      words: [
        ['own:you', `{other} was so ashamed about the hat that you've told {other.him} to keep it. Now {other.he} wears it everywhere, and touches the feather when you come in.\n\nIt's your Monday at {cup.name}'s counter. The doctor has stopped your coffee, so once a week you order one, and sit over it at the back with your eyes shut, and people come and tell you things. This one smells wrong. Somebody has put sugar in it, enough to stand the spoon up, and you've never taken sugar in your life.\n\nThere's a crack right across {cup}'s glasses. {cup.He} has just given two eggs to a man who'd asked {cup.him} the time.`],
        `Somebody mentioned the hat to {boss.name}. {boss.He} took it off, looked inside it, and said that it was a good hat and {boss.he}'d always had it. So you're in the grey one, having your coffee at {cup.name}'s counter.\n\n{boss} is at the back. {boss.He}'s there every Monday. The doctor has stopped {boss.his} coffee, so {boss.he} orders one, and sits over it with {boss.his} eyes shut, and people come and tell {boss.him} things. {boss.He}'s never left a cent for it.\n\nYou don't take sugar. There's enough in yours to stand the spoon up. There's a crack right across {cup}'s glasses, and {cup.he} has just given two eggs to a man who'd asked {cup.him} the time.`,
      ],
      answers: {
        read: { say: `Read the orders out to your newspaper.`, hint: `{cup.He}'s too proud to say that {cup.he} can't see them. It'd take you a quarter of an hour.`, does: [new Marks('sugar', 'none'), new Bond('cup', 'v2_clean_glasses', 18), new Then('word', [330, 420])], ends: `"Two over, rye toast," you say, to the racing page. "Black coffee. A man who wants the time." {cup} doesn't look round, but by half past eight it's all going to the right people. Then there's a slice of pie in front of you. It's peach. You don't think that it was a mistake.` },
        leave: { say: `Leave the price of a pair of glasses under the saucer.`, cost: 'few', hint: `And go, before {cup.he} can see how much it is.`, does: [new Gain('few'), new Marks('sugar', 'none'), new Bond('cup', 'v2_clean_glasses', 14), new Then('word', [330, 420])], ends: `{cup.He} comes after you as far as the corner, in the apron, with all of it in {cup.his} hand. You'd forgotten your money, {cup.he} says. You have to say thank you. The next morning there's sticking plaster on the glasses, and no sugar in the coffee.` },
        drink: { say: `Drink it.`, hint: `{cup.He}'s having a bad morning, and it's only sugar.`, does: [new Marks('sugar', 'three'), new Esteem('cup', 'v2_clean_drank', 5), new Then('word', [330, 420])], ends: `"All right?" says {cup}.\n\n"Just how I like it," you say. {cup.He} nods, and you can see {cup.him} making a note of it. There have been three sugars in it ever since.` },
        back: { say: `"I said no sugar."`, hint: `There are nine people at the counter, and they'd all like it to be their turn.`, does: [new Marks('sugar', 'none'), new Slight('cup', 'v2_clean_back', 8), new Then('word', [330, 420])], ends: `You say it so that {cup.he} can hear, and so can the rest of the street. {cup.He} says that {cup.he}'s sorry, and makes another, and wipes the saucer. {cup.He}'s got it right every morning since. {cup.He} puts it down, and goes to the other end of the counter.` },
      },
    },

    // -------------------------------------------------------------- they come to him
    sacks: {
      stamp: 'AFTER CLOSING', art: 'door', mood: 'tense', size: 0.6, with: ['boss', 'other', 'cup', 'coat', 'till'], broken: 'moot', brings: bringYoung,
      title: 'Eleven people on flour sacks',
      words: [
        ['own:you', `{cup} has asked you round to the back. There are eleven people in the storeroom, sitting on the flour, with the light off. {till} is holding {coat}'s coat.\n\nThere's a special prosecutor. {young.name} is {young.age}, and so clean that {young.he} squeaks. {young.He} has got one year, and {young.he} isn't asking anybody who matters. {young.He} asked {cup} who comes in on a Monday and never drinks it. {young.He} has a photograph, two years old, of somebody's back in a grey hat with a small feather, and {young.he} showed it to {coat}. {young.He} asked {till} whose name is on the slip for the flowers at {club}, with a line under it.\n\n"We thought that we'd say it was {other}," says {till}. "Everybody has seen {other.him} in that hat." Nobody is looking at you. They're being very careful about it.`],
        `{cup} has asked you round to the back. There are eleven people in the storeroom, sitting on the flour, with the light off. {till} is holding {coat}'s coat.\n\nThere's a special prosecutor. {young.name} is {young.age}, and so clean that {young.he} squeaks. {young.He} has got one year, and {young.he} isn't asking anybody who matters. {young.He} asked {cup} who comes in on a Monday and never drinks it. {young.He} has a photograph, two years old, of somebody's back in a grey hat with a small feather, and {young.he} showed it to {coat}. {young.He} asked {till} whose name is on the slip for the flowers at {club}, with a line under it.\n\n"I said {other.name}," says {till}. "Then I remembered that {other.he} only does a cross." {cup} has taken your empty cup. They'd like to know who it is that {young.he}'s after. They're all looking at the hat on your knee.`,
      ],
      answers: {
        me: { say: `"It's me."`, hint: [['own:you', `You'd be saying it in front of eleven people.`], `It's the hat in the photograph, and it's your hat.`], goes: [
          { when: 'own:you', does: [new Learns('you', 'acumen', 0.5), ...each((k) => new Esteem(k, 'v2_clean_said', 6)), new Then('decide', [20, 40])], ends: `Somebody lets go of a breath. "We didn't like to say," says {coat}. It's what {coat.he} always says.\n\nThen they tell you the rest of it, all eleven of them at once, and {cup} puts the light on.` },
          { does: [...how('wrong'), new Then('corridor', [140, 200])], ends: `"But you've only had it a year," {coat} says. You're halfway up the stairs by then.\n\nYou spend that night putting paper into the stove, and the next one. Some of it was quite good. For five months you walk about like somebody with a glass of water on his head, and whenever you have your coffee {cup} looks at you as if {cup.he}'d like to say something.` },
        ] },
        other: { say: `[own:you? "Say that it's {other}."|"It's {other}."]`, hint: [['own:you', `{other.He}'d get eight years for your hat. {other.He}'d wear it to the trial.`], `{other.He}'s at {club} more often than the piano is.`], goes: [
          { when: 'own:you', does: [...how('blame'), new Name('honour', -10), new Name('cunning', 4), ...each((k) => new Slight(k, 'v2_clean_asked_us', 10)), new Then('corridor', [140, 200])], ends: `Nobody says anything. {till} asks how you'd like it put, and you tell {till.him}, and they go over it twice, like a hymn.\n\nOn the way out {coat} says that {other} always leaves a quarter. {coat.He} isn't arguing. {coat.He} thought that you'd want to know.` },
          { does: [new Marks('told', 'other'), new Slight('other', 'v2_clean_told_me', 6), new Then('pencil', [3, 7])], ends: `So you go and tell {other.him}. {other.He} goes white, and then {other.he} thinks about it. {other.He}'s never been in there on a Monday in {other.his} life, {other.he} says. {other.He} has three sugars, and {other.he} drinks them. "Who comes in on a Monday?" says {other}, and stops. Then {other.he} picks up the telephone.` },
        ] },
        boss: { say: `"It's {boss.name}."`, if: '!own:you', hint: `You'd be saying it in front of eleven people.`, does: [new Learns('you', 'acumen', 1), ...each((k) => new Esteem(k, 'v2_clean_said', 6)), new Then('decide', [20, 40])], ends: `Nobody says yes. {till} blows {till.his} nose. "It was {boss.his} hat then," says {coat}. "It's only been yours for a year."\n\n"And you drink yours," says {cup}. {cup.He} puts the light on. It's surprising how much better they all look.` },
        home: { say: `"Go home. Don't tell me any more."`, hint: `Nobody can ask you about a thing that you don't know.`, does: [...how('truth'), ...each((k) => new Slight(k, 'v2_clean_sent_home', 5)), new Then('corridor', [140, 200])], ends: `They go one at a time, five minutes apart, with their hats on. {coat} is the last. "We only thought that you'd know what to do," {coat.he} says. {cup} puts the sacks straight.` },
      },
    },

    // -------------------------------------------------------------- or he's sent for
    asked: {
      stamp: 'THE FOURTH FLOOR', art: 'table', mood: 'tense', size: 0.6, with: ['boss', 'other'], broken: 'moot', brings: bringYoung,
      title: 'How you take your coffee',
      words: [
        ['own:you', `They've painted the office white. {young.name}, special prosecutor, {young.age}, gets up when you come in. There's a cup of coffee waiting for you. "[sugar:three? Three sugars|No sugar]," {young.he} says. "And you won't drink it."\n\n{young.He} has a hundred small cards. {young.He} knows which stairs you use on a Monday, what you leave in the dish, and that {other} is going about in your hat. There's a name in the corner of every card, for who said so. You know about four of them.\n\n"They didn't say anything bad," says {young}. "They said that you don't look up." It's you that {young.he}'s after, and {young.he} thought that it would be polite to tell you.`],
        `They've painted the office white. {young.name}, special prosecutor, {young.age}, gets up when you come in. There's a cup of coffee waiting for you. "[sugar:three? Three sugars|No sugar]," {young.he} says.\n\n{young.He} has a hundred small cards. {young.He} knows which stairs you use on a Monday, what you leave in the dish, and that you've been going about for a year in somebody else's hat. There's a name in the corner of every card, for who said so. You know about four of them.\n\n"They didn't say anything bad," says {young}. "They said that you don't look up." It isn't you that {young.he}'s after. {young.He} has a photograph of somebody's back, two years old, and {young.he}'d like to know whose hat it was.`,
      ],
      answers: {
        hat: { say: `Put it on {young.his} desk.`, if: '!own:you', hint: `{boss.He} would go away for twenty years, and see it there on the table every day of the trial.`, does: [...how('hat', 'yes'), new Esteem('young', 'v2_clean_gave_hat', 20), new Heat(-10), knows(24), new Then('corridor', [50, 80])], ends: `{young.He} doesn't touch it. {young.He} gets up and shuts the door first. "It's {boss.name}'s," you say, and {young.he} writes the name on a label, and ties the label to the feather, in a bow.` },
        sugar: { say: `"I don't take sugar."`, if: 'sugar:three', hint: `It's on the card. {young.He}'d have to wonder about the other ninety-nine.`, does: [...how('shaken', 'no'), new Slight('young', 'v2_clean_sugar', 6), new Name('cunning', 4), new Then('corridor', [80, 120])], ends: `{young.He} looks at the card, and then at the cup. "It says three."\n\nYou say that somebody gave you three by mistake, once, and that you've hated it every morning for a year. {young.He} puts the card down very carefully. {young.He} was up all night with the rest of them, you hear, and the night after that.` },
        thank: { say: `Thank {young.him} for the coffee.`, hint: `{young.He} has a hundred people who'll say it. {young.He} doesn't need a hundred and one.`, does: [...how('truth', 'no'), new Learns('you', 'discretion', 0.5), new Then('corridor', [60, 100])], ends: `"You're welcome," {young.he} says, and writes that down as well. On the way out somebody hands you your coat. You look up, this time. It's an old man with a wall eye, and you've been given your coat by him in that building for years.` },
        warn: { say: `Go straight to {boss}.`, if: '!own:you', hint: `{boss.He}'d want to know who's been talking.`, does: [new Marks('told', 'blank'), new Then('pencil', [1, 3])], ends: `You go down the front stairs, for a change. By the time you've got to the bottom somebody has written that on a card.` },
        sign: { say: `"Give me the flowers, and I'll sign for them."`, if: 'own:you', hint: `Two years, and {young.he}'d have to send the hundred home.`, does: [...how('sign', 'yes'), new Esteem('young', 'v2_clean_signed', 18), new Name('honour', 6), inside(2), new Then('later', [30, 60])], ends: `{young.He} has the slip in front of {young.him}, and a pen. You put your name, with a line under it, and {young.he} holds it up against the other hundred and four. "They'll be so relieved," {young.he} says, and you can see that {young.he} isn't.` },
      },
    },

    // -------------------------------------------------------------- what do we say?
    decide: {
      stamp: 'BEFORE IT\'S LIGHT', art: 'table', mood: 'tense', size: 0.7, with: ['boss', 'cup', 'young', 'coat'], broken: 'moot',
      title: '"What do we say?"',
      words: [
        ['own:you', `There are forty of them now. They've each been given a piece of paper with a date on it, and told to wear something nice.\n\nIt'll be {coat}'s book that does it. {coat.He} writes down every hat by its number, and on a night when you've sworn that you were at home in bed, there's a grey one with a small feather on 61. After that it's flowers, and Mondays.\n\n{cup} has been wiping the same foot of counter since you came in. "What do we say?" {cup.he} asks you. {cup.He}'s looked up what they do to people who won't answer. It's sixty days. {cup.He} thinks that {cup.he} could do sixty days, if somebody would feed the cat. {young}'s year runs out in ten weeks.`],
        `There are forty of them now. They've each been given a piece of paper with a date on it, and told to wear something nice.\n\nIt'll be {coat}'s book that does it. {coat.He} writes down every hat by its number, and on a night when {boss} has sworn that {boss.he} was at home in bed, there's a grey one with a small feather on 61. After that it's flowers, and Mondays.\n\n{cup} has been wiping the same foot of counter since you came in. "What do we say?" {cup.he} asks you. {boss.He} was in yesterday. {boss.He} sat over {boss.his} cup, and called {cup} by the name of whoever had the place before. That was eleven years ago. {young}'s year runs out in ten weeks.`,
      ],
      answers: {
        truth: { say: `"Say what you saw."`, hint: [['own:you', `They would, too. It'd be up to twelve other people what it was worth.`], `Twenty years, for {boss}. Nobody would ever know that you'd known, except forty people.`], does: [...how('truth'), new Name('honour', 3), ...each((k) => new Bond(k, 'v2_clean_said', 8)), new Then('corridor', [55, 70])], ends: `{cup.He} stops wiping. "Just that?" {cup.he} says.\n\n"Just that."\n\n{cup.He} looks years younger, and then {cup.he} looks at the stool at the back, and gives it a wipe as well.` },
        tell: { say: `Go and tell {boss}.`, if: '!own:you', hint: `{boss.He}'d thank you. Then {boss.he}'d ask you who.`, does: [new Marks('told', 'names'), new Then('pencil', [1, 4])], ends: `You drink your coffee first. {cup} doesn't ask where you're going. {cup.He} gives you a roll to take with you, in a paper bag, because you never eat.` },
        see: { say: `Go and see {young}.`, hint: `{young.He}'s new here. {young.He} must want something.`, does: [new Then('office', [2, 6])], ends: `It's on the fourth floor, and it smells of paint. You go up by the back stairs, and {young.he}'s left the door open for you at the top of them.` },
        away: { say: `"When did you last have a holiday?"`, cost: 'price', booked: 'forty people, by a lake', hint: `All forty, for ten weeks. A summons isn't much use on somebody who's fishing.`, does: [...how('country'), ...each((k) => new Bond(k, 'v2_clean_lake', 22)), new Name('generosity', 5), new Then('country', [12, 20])], ends: `{cup} thinks about it. {cup.He} counts back, on the fingers of one hand, and then has to start on the other. "What do people wear?" says {cup}.` },
        ticket: { say: `Have a word with [own:you? your|{boss}'s] lawyer, about the number 61.`, if: 'turned:yes', hint: `It'd bring down the whole of the book. {coat.He}'d be in the chair at the time, and {coat.he}'d know who had told them.`, does: [...how('ticket', 'no'), new Name('cunning', 6), new Then('corridor', [55, 70])], ends: `The lawyer doesn't see it. So you take two of the tickets out of your pocket, and put them on his blotter, and turn one of them round. He looks at it the way that some people look at a baby. "Who else has noticed this?" he says.` },
        forget: { say: `"You don't remember."`, if: 'own:you', hint: `Forty people can't all forget the same thing. {young.He}'d pick one of them, and make an example.`, does: [...how('forget', 'no'), new Name('menace', 3), new Heat(6), ...each((k) => new Slight(k, 'v2_clean_asked_us', 6)), new Then('corridor', [55, 70])], ends: `"We don't remember," says {cup}, to see how it sounds. {cup.He} says it again at the other end of the counter. By Friday you could hear it all the way down the street, like people learning a song.` },
      },
    },
    pencil: {
      stamp: 'BEHIND A SHUT DOOR', art: 'door', mood: 'dark', size: 0.8, with: ['boss'], broken: 'moot',
      title: '"Who?"',
      words: [
        ['told:blank', `[own:yes? {boss} hears you out.|{boss.name} doesn't often see people like you, but {boss.he} hears you out.] The Mondays, the flowers, the hundred cards. Your brown hat's on the table, beside {boss.his} elbow. Then {boss.he} takes out a pencil, and licks it.\n\n"Who?"\n\nThere's the one who does the coffee, you say. "What's {cup.he} called?" You've been going in there for years. There's the one with the hats, at {club}, with the hair. And the one behind the till, who's always there. {boss.He} has written a 1 on the back of a calendar, and a full stop after it, and {boss.he}'s waiting.`],
        `[told:other? {other} has told {boss} all about it, and {boss} would like to hear it from you.|{boss} hears you out to the end.] The Mondays, the flowers, the grey hat. Your brown one's on the table, beside {boss.his} elbow. "People tell you things," {boss.he} says. "That's useful." Then {boss.he} takes out a pencil, and licks it.\n\n"Who?"\n\nIt's only people, you say. People who carry things.\n\n"Who?" says {boss}. {boss.He} has turned over a page of the calendar and written a 1 on the back of it, and a full stop after it. {boss.He} isn't angry. {boss.He} has all afternoon.`,
      ],
      answers: {
        names: { say: `Tell {boss.him}.`, if: '!told:blank', hint: `There are only three who matter. You know where they live, because they've asked you in.`, does: [...how('names', 'no'), new Esteem('boss', 'v2_clean_names', 18), new Standing(8), new Name('honour', -10), new Deed('stairs', 16), new Then('funeral', [20, 24])], ends: `It doesn't take long. {boss.He} has to ask you how to spell {cup}'s. It's painted on the window that {boss.he} sits behind every Monday, in gold, a foot high.\n\n{boss.He} puts a tick by that one. "One's enough, usually," {boss.he} says, and {boss.he} pats your hand.` },
        stones: { say: `Give {boss.him} eleven names from the cemetery.`, if: '!told:blank', hint: `You used to know that wall by heart. It goes by your cunning, and by whose {service} {boss.he} has been to.`, goes: [
          { odds: by('cunning', 0.25), does: [...how('pack', 'no'), new Name('cunning', 6), goes, new Then('later', LATER)], ends: `"I know that one," says {boss.he}, at the fourth. You say that everybody does.\n\nIt takes them nine days to find out that nobody on the list has been at home for years. By then {boss}'s lawyer has been to see {boss.him}, and {boss.he} has gone to stay with a cousin, by the sea, with two trunks and your hat.` },
          { does: [...how('forget', 'no'), new Slight('boss', 'v2_clean_stones', 16), new Standing(-6), new Then('corridor', [45, 60])], ends: `"I carried him," says {boss.he}, at the third. {boss.He} puts the pencil away.\n\nOn Monday {boss.he} goes and sits at the back as usual. {cup} brings the cup. {boss} opens {boss.his} eyes, and looks at {cup}, and drinks it, all of it, down to the grounds. By that night there are forty people who can't remember a thing.` },
        ] },
        mine: { say: `"They're mine. I'll see to them."`, if: '!told:blank', cost: 'price', booked: 'forty people, by a lake', hint: `You'd have to find forty beds, somewhere that nobody could serve a paper. {boss.He}'d hold you to it.`, does: [...how('country'), new Esteem('boss', 'v2_clean_mine', 12), ...each((k) => new Bond(k, 'v2_clean_lake', 16)), new Then('country', [12, 20])], ends: `{boss.He} thinks about the 1, and rubs it out. "If one of them opens {young.his} mouth," {boss.he} says, and {boss.he} doesn't say what. {boss.He} blows the bits off the paper. It was a perfectly good page.` },
        describe: { say: `Describe them.`, if: 'told:blank', hint: `You've seen them every day. You must have noticed something.`, does: [...how('truth', 'no'), new Shame('you', 'v2_clean_describe', 3, 'boss'), new Slight('boss', 'v2_clean_blank', 8), new Then('corridor', [50, 80])], ends: `An apron. Glasses, or it might be a moustache. By the time that you've finished there's a drawing, and it could be anybody. {boss} holds it away from {boss.him}, and then nearer. It looks like {boss.his} aunt.\n\n"You go in there every day," {boss.he} says. So does {boss.he}. Neither of you mentions it.` },
        pack: { say: `"Never mind who. Pack."`, hint: `{boss.He}'d be gone until {young.his} year was up. {boss.He}'d remember that you wouldn't say.`, does: [...how('pack', 'no'), new Esteem('boss', 'v2_clean_pack', 14), new Slight('boss', 'v2_clean_wouldnt', 8), goes, new Then('later', LATER)], ends: `{boss.He} looks at you for a while, and then {boss.he} does write something down, next to the 1. You can read it upside down. It's your name.\n\n{boss.He} takes a boat on the Thursday, to stay with a cousin by the sea. {boss.He} asks you again from the top of the gangway. {boss.He} doesn't have to shout. You can see what the word is.` },
      },
    },

    // -------------------------------------------------------------- the ways round it
    office: {
      stamp: 'THE FOURTH FLOOR', art: 'table', mood: 'tense', size: 0.6, with: ['boss', 'young'], broken: 'moot',
      title: '{young.He} thanks whoever brings the coffee',
      words: [
        ['own:you', `It's a white office, with nothing on the desk except a blotter. {young} sends out for coffee, and thanks whoever brings it, by name. You can see that {young.he} has had to learn to.\n\n"I'm not going to be doing this for ever," {young.he} says. "I'm going to be somebody. I'd like to know who my friends were, when I was only clean." {young.He} doesn't enjoy frightening people who sell coffee. {young.He}'d sooner not put forty of them on a bench, to be shouted at by your lawyer.\n\n{young.He} takes a florist's slip out of a drawer, a blank one, and a pen, and lays them on the blotter very straight. Then {young.he} looks out of the window.`],
        `It's a white office, with nothing on the desk except a blotter. {young} sends out for coffee, and thanks whoever brings it, by name. You can see that {young.he} has had to learn to.\n\n"I'm not going to be doing this for ever," {young.he} says. "I'm going to be somebody. I'd like to know who my friends were, when I was only clean."\n\n{young.He} has the book, and the flowers, and the Mondays. {young.He} has forty people who'll be shouted at for it by {boss}'s lawyer, one after another. There's only one thing that {young.he} hasn't got, and it's on your knee. {young.He}'s trying so hard not to look at it that {young.he} has read you the calendar twice.`,
      ],
      answers: {
        hat: { say: `Put the hat on the blotter.`, if: '!own:you', hint: `Then {young.he} couldn't lose. Everybody has seen you in it for a year, and they'd see it again in court.`, does: [...how('hat', 'yes'), new Esteem('young', 'v2_clean_gave_hat', 20), new Heat(-10), knows(24), new Then('corridor', [50, 65])], ends: `{young.He} lets out a breath. {young.He} ties a label to the feather, in a bow, and asks how you'd like to be thanked. You say that you wouldn't. "No," says {young}. "But I'll remember it," and {young.he} makes a note, so as to be sure.` },
        monday: { say: `"Come in for a coffee on Monday. Leave the forty at home."`, if: '!own:you', hint: `{young.He}'d catch {boss.him} at it, and nobody would have to say a word in court. It'd be you who had done it, and nobody else.`, does: [...how('monday', 'yes'), new Bond('young', 'v2_clean_monday', 16), ...each((k) => new Bond(k, 'v2_clean_spared', 14)), new Name('cunning', 3), new Then('verdict', [40, 60])], ends: `{young.He} sits three stools along, with a newspaper, and {young.he} has a doughnut. {boss} is at the back with {boss.his} eyes shut. Two men have put money on the table in front of {boss.him}, and gone.\n\n"Aren't you going to drink that?" says {young}. {boss} opens {boss.his} eyes. It's the first time that anybody has ever asked.` },
        small: { say: `"What would you take, instead of twenty years?"`, if: '!own:you', hint: `{boss.He} could plead to something. {young.He}'d have to give up the front page. It goes by your presence.`, goes: [
          { odds: by('presence', 0.25), does: [...how('small', 'yes'), new Learns('you', 'presence', 0.5), new Bond('young', 'v2_clean_deal', 12), ...each((k) => new Bond(k, 'v2_clean_spared', 14)), new Then('verdict', [40, 60])], ends: `{young.He} walks up and down for a bit. {young.His} shoes squeak. "Four," {young.he} says, "and {boss.he} pleads to the flowers."\n\nYou take it round to {boss}'s lawyer as if it was something that you'd heard. He's never sent anybody down for flowers before, and has to look up how it's spelt.` },
          { does: [...how('truth', 'no'), new Slight('young', 'v2_clean_asked_price', 5), new Then('corridor', [50, 65])], ends: `"I've got a year," {young.he} says. "They only gave me one because they think that I'll take something instead." {young.He} gets up, and holds the door for you, and thanks you for coming. {young.He} gets your name right too.` },
        ] },
        sign: { say: `Sign for the flowers.`, if: 'own:you', hint: `Two years. Nobody would have to wear anything nice.`, does: [...how('sign', 'yes'), new Esteem('young', 'v2_clean_signed', 18), ...each((k) => new Bond(k, 'v2_clean_spared', 24)), new Name('honour', 8), inside(2), new Then('later', [30, 60])], ends: `You put your name, with a line under it. {young.He} gets the other hundred and four out of the drawer, and holds it up against them, one after another, until you tell {young.him} that it's you.\n\n{cup} sends a pie up to Coldwater every month. They cut it open at the gate, to look for a file.` },
        leave: { say: `Finish your coffee, and go.`, hint: `{young.He}'d do it without you. {young.He}'d know that you knew.`, does: [...how('truth', 'no'), new Learns('you', 'discretion', 0.5), new Then('corridor', [50, 65])], ends: `"It's nice coffee," you say, and it isn't. {young.He} comes with you as far as the stairs. "They like you," {young.he} says. "I kept asking them what you'd done, and all I got was a hat." {young.He} seems to be quite put out about it.` },
      },
    },
    country: {
      stamp: 'YOUR KITCHEN DOOR', art: 'door', mood: 'light', size: 0.4, with: ['young'], broken: 'moot',
      title: 'Nobody can find their hat',
      words: `There's a card from {till}, with a moose on it. There are forty of them in eleven rooms, by a lake, and {cup} gets up at five every day and stands about. It's very quiet, {till} says. When does it stop?\n\nDowntown there's nobody to take a coat or fry an egg. The canteen at the courthouse has put its chairs up. On Thursday {young.name} comes to your kitchen door. {young.He}'s as clean as ever, but {young.he} has ironed the shirt {young.self}, and there's a mark on it like the bottom of a boat.\n\n{young.He}'s got twenty-six days left. "I can't serve a summons on a lake," {young.he} says. "I've asked." {young.He}'s looking past you, at the stove. {young.He} hasn't had anything hot since Monday.`,
      answers: {
        coffee: { say: `Make {young.him} a cup of coffee.`, hint: `You've never made one. {young.He}'s never been to anybody's kitchen here.`, does: [new Marks('friend', 'yes'), new Bond('young', 'v2_clean_cup', 14), new Heat(-5), new Then('later', LATER)], ends: `It's terrible. {young.He} drinks it, and asks if there's any more. "I thought that they'd tell me because I was right," {young.he} says. {young.He} stays until ten. {young.He} washes up the cups, and puts them away in the wrong place, and it's months before you find the other one.` },
        ride: { say: `Drive {young.him} up there for Sunday lunch.`, hint: `{young.He}'d have all forty of them in one room. So would you. It goes by your presence.`, goes: [
          { odds: by('presence', 0.35), does: [new Marks('friend', 'yes'), new Esteem('young', 'v2_clean_cup', 18), new Name('honour', 3), new Then('later', LATER)], ends: `They won't sit down until {young.he} has. {coat} takes {young.his} hat, and gives {young.him} a ticket for it. {cup} brings the soup in, and they all look at you, and you go on eating. {young.He} never gets the papers out of {young.his} case. {young.He} goes home with a fish, in the Clarion, and it's still looking at {young.him} when you get to the bridge.` },
          { does: [...how('truth', 'no'), new Then('corridor', [22, 26])], ends: `It's all right until the pudding. Then {young} asks {till} if she'd... {till} puts down the spoon. "I'm sorry," {till} says to you. "I can't look at another tree." {young.He} has forty papers in {young.his} case, and it takes {young.him} until four to give them all out. Some of them say thank you.` },
        ] },
        no: { say: `"They've never had a holiday before."`, hint: `{young.He} hasn't either, by the look of it.`, does: [new Marks('friend', 'no'), new Esteem('young', 'v2_clean_holiday', 8), new Then('later', LATER)], ends: `{young.He} thinks about that. "None of them?" {young.he} says. {young.He} looks at {young.his} list, and {young.he} seems to be reading it as something else. Then {young.he} folds it up, and asks you if you know how you get egg off an iron.` },
      },
    },
    corridor: {
      stamp: 'OUTSIDE COURTROOM THREE', art: 'court', mood: 'tense', size: 0.7, with: ['boss', 'young', 'other'], broken: 'moot',
      title: 'They\'re all in their best clothes',
      words: [
        [['how:wrong', 'coat', 'cup', 'till'], `You'd come to see who they would call. There are forty of them, on two long benches, and all of a sudden they look at you. {cup} hasn't got an apron on. {coat} is holding {coat.his} own coat, because {coat.he} wouldn't give it to the man.\n\nThen {boss.name} comes up the stairs with a policeman on each side, and your brown hat on, and nobody looks at {boss.him} at all. They're watching you. You see {coat} move {coat.his} lips. "Two years old," {coat.he}'s saying. "The photograph." {young.He} was never after you. You could have said something to somebody, any morning since the flour, if you'd let them finish.\n\n{other} has turned round, to see what it is that everybody's looking at.`],
        [(s) => s.x.how === 'ticket' && them.every((k) => s.there(k)), `It's ten in the morning, and there are forty of them, on two long benches. {cup} hasn't got an apron on. {till}'s collar is strangling {till.him}. {coat} has the book on {coat.his} knee, in brown paper, and {coat.he}'s holding {coat.his} own coat, because {coat.he} wouldn't give it to the man.\n\n{coat.He}'s first. The lawyer is standing by the window, tossing something small and brass, and catching it. {coat} can hear it. {coat.He} hasn't seen yet what it is.\n\nThen you come round the corner, and all forty of them look at you, at once, and {other} turns round to see why.`],
        [(s) => (kind(s) || s.x.told === 'names') && them.every((k) => s.there(k)), `It's ten in the morning, and there are forty of them, on two long benches, in their best clothes. {cup} hasn't got an apron on. {till}'s collar is strangling {till.him}. {coat} is holding {coat.his} own coat, because {coat.he} wouldn't give it to the man.\n\n[how:hat? You're bareheaded. The hat's inside, on a table, with a label on it.|][how:forget? They've been learning it for weeks. "I don't remember," somebody's saying, very low, at the far end.|]\n\nThen you come round the corner, and all forty of them look at you, at once. Not one of them smiles. They'd just like to see your face. {other} is over by the window, and turns round to find out what everybody's looking at.`],
        `It's ten in the morning, and there are forty people outside Courtroom Three, on two long benches, in their best clothes. You don't know a soul there. Then you see that you do. That one's coffee. That one's hats. Without the apron, or the counter, you'd have walked straight past them. You suppose that you always have.\n\nThey know you. All forty of them look up, at once, and look at you, with a good deal of interest, to see if you'll look back. {other} is over by the window, and turns round to find out what they've all seen.`,
      ],
      answers: {
        off: { say: [['how:hat', `Nod to them.`], `Take your hat off to them.`], hint: `{other} would see you do it. So would they.`, does: [new Marks('seen', 'yes'), ...each((k) => new Bond(k, 'v2_clean_corridor', 12)), new Name('honour', 3), new Then('verdict', [6, 12])], ends: `It goes along the bench like a wind. The men take theirs off to you, and one of the women gets half up, and sits down again. {other} looks at them, and then {other.he} looks at you, and {other.he} doesn't say anything at all. The usher calls the first name.` },
        clock: { say: `Look at the clock, like anybody else.`, hint: `There's nothing for {other} to see. They'd have seen it too.`, does: [new Marks('seen', 'no'), new Learns('you', 'discretion', 0.5), ...each((k) => new Slight(k, 'v2_clean_clock', 4)), new Then('verdict', [6, 12])], ends: `It's four minutes past ten. You look at it until it's five past. When you look down again they've all found something to do: a button, a glove, a bit of thread. The usher calls the first name, and whoever it is goes by so close that you have to move your feet.` },
        sit: { say: `Sit down on the end of the bench.`, hint: `Next to people who are waiting to be called. You'd never be able to say that you didn't know them.`, does: [new Marks('seen', 'yes'), ...each((k) => new Bond(k, 'v2_clean_corridor', 18)), new Learns('you', 'nerve', 0.5), new Heat(3), new Then('verdict', [6, 12])], ends: `They move up, all forty of them, about an inch each. Somebody has brought egg sandwiches, and a paper bag comes along the row, and you take one, because it'd be rude not to. The usher comes out and calls the first name. Then he asks you for yours, and looks for it on the list.` },
      },
    },
    funeral: {
      stamp: 'THE FRONT STEPS', art: 'church', mood: 'dark', size: 0.8, with: ['boss', 'young'], broken: 'moot', meets: ['kin'],
      title: 'They\'ve asked for you to carry',
      words: `They say that {cup.name} missed the top step, going down to the cellar. {cup.He}'d been going down it in the dark for years, to save the light. There's a wreath in the shop window. It covers up the name.\n\n[kin? {kin.name}, {cup.his} {kin.kin}, has asked for you to take a corner of the box. You were in there every morning.|The people from the counter have asked for you to take a corner of the box. You were in there every morning.] "[sugar:three? Just how you like it, you always said. {cup.He} told everybody|You read the paper to {cup.him}, or something of the kind. {cup.He} told everybody]."\n\n{coat} and {till} are in the second row. When they see you they move up to make room. They've left enough room for four.`,
      answers: {
        carry: { say: `Take your corner.`, hint: `You'd walk past forty people with it. It's slow.`, does: [new Slight('coat', 'v2_clean_carried', 14), new Slight('till', 'v2_clean_carried', 14), new Written('{you} helped to carry {cup.name}, who sold coffee.', 'cup'), new Then('later', LATER)], ends: `They put you at the front, on the left. {till} is behind you, and hasn't got the step, and all the way down you can hear {till.him} counting.\n\nNobody remembered anything, after that. {young} asked all thirty-nine of them. On Monday the counter was open. Somebody young brought you your coffee, and there was no sugar in it, and you hadn't said.` },
        list: { say: `Go across to {young}, and tell {young.him} about a page from a calendar.`, hint: `{boss} never throws away a list with a tick on it. {young.He}'d ask you who gave {boss.him} the names.`, does: [...how('list', 'yes'), sentence, knows(34), new Heat(12), new Bond('coat', 'v2_clean_list', 10), new Bond('till', 'v2_clean_list', 10), new Then('later', LATER)], ends: `They find it in the drawer with the string. {boss} has kept the pencil as well.\n\n"Who gave {boss.him} the names?" says {young}. {young.He} has {young.his} pen ready. You tell {young.him}. {young.He} doesn't write it down. {young.He} sits there with the pen, looking for somewhere to put it, and it gets ink on {young.his} cuff.` },
        keep: { say: `Send [kin? {kin}|the street] whatever is needed, every month.`, cost: 'price', booked: 'a coffee counter', hint: `With no name on it. They'd think of the wrong person, and thank them.`, does: [new Name('generosity', 3), new Bond('kin', 'v2_clean_counter', 10), new Then('later', LATER)], ends: `[kin? {kin} works it out by the spring.|They work it out by the spring.] It can only be {boss.name}, everybody agrees. {boss.He} was in there every Monday. They've put a little brass plate on the stool at the back, with {boss.his} name on it, and {boss.he} has been seen to polish it with {boss.his} sleeve.` },
      },
    },

    // -------------------------------------------------------------- what came of it
    chair: {
      stamp: 'SUNDAY, TWO O\'CLOCK', art: 'table', mood: 'tense', size: 0.7, with: ['other'], broken: 'later', opens: [sentence, (s) => { const p = s.p('other'); if (s.x.how === 'blame' && isAlive(p) && !p.inside) new Marks('blamed', 'yes').run(s); }],
      title: 'Nobody has sat in it',
      words: [
        ['how:blame', `They believed all forty of them. {other.name} was asked if the hat was {other.his}, and {other.he} put it on, to show them. {other.He}'ll be going up on Friday, for eight years. {other.He} has asked if {other.he} could come to lunch first.\n\nSo there {other.he} is, two places down from you, eating very carefully. {other.He} says that there's been a mistake somewhere. {other.He} was never in there on a Monday, {other.he} says. {other.He}'d have remembered. {other.He} asks you to pass the bread, and when you do {other.he} says that {other.he}'s been trying to think who it was who used to have that hat.`],
        ['how:monday,small', `{boss.name} has gone up for [how:small? four years. {boss.He} pleaded to the flowers|twenty years. The jury was out for nine minutes, and one of them had a cigarette]. Nobody was called. Nobody had to sit on a bench.\n\nIt's Sunday. There's a chair at the top of the table with nobody in it, and everybody has been very careful to say what a shock it was. {other} hasn't said anything. {other.He} has been going round the faces, one at a time, over the soup.\n\n"Who'd know about the [how:small? flowers|Mondays]?" says {other.he}. "Who goes in there?" And {other.he}'s got as far as you, and the grey hat on your knee.`],
        `[how:shaken,forget? {boss.name} got four years. It would have been twenty, if anybody had been sure of anything|{boss.name} got twenty years. {young} read out the flowers, all hundred and four of them, and it took until lunch]. {boss.He} went down in your brown hat.\n\nIt's Sunday. There's a chair at the top of the table with nobody in it, and everybody has been very careful to say what a shock it was. {other} has been going round the faces, one at a time, over the soup.\n\n"[seen:yes? They all looked at you|You looked at the clock]," {other.he} says. "In the corridor. [seen:yes? Forty people. I said to myself, what are you to them?|Everybody else was looking at them. I said to myself, what's the hurry?]" The others have stopped eating, except for one, who's deaf.`,
      ],
      answers: {
        own: { say: [['how:blame', `Tell {other.him} whose hat it was.`], `"I knew. I didn't say."`], hint: [['how:blame', `There's still a judge who could be told, before Friday.`], `You'd find out today what it costs, and not some night on the stairs.`], goes: [
          { when: 'how:blame', does: [new Bond('other', 'v2_clean_owned', 20), new Name('honour', 12), new Marks('friend', 'yes'), inside(3), new Then('later', [30, 60])], ends: `{other.He} takes that in. {other.He} looks quite relieved. "I knew that it wasn't me," {other.he} says.\n\n{young} makes it three years, for the look of the thing, since you came in by yourself. {other} drives you up there. {other.He} offers you the hat.` },
          { when: 'how:wrong', does: [new Slight('other', 'v2_clean_knew', 4), new Name('honour', 2), new Then('later', LATER)], ends: `"I thought that it was me they wanted," you say. "I burned everything I had. I thought it for five months." You hadn't meant to tell them that. There's a silence, and then the deaf one asks what's so funny, because {other} has got a napkin over {other.his} face.` },
          { does: [new Slight('other', 'v2_clean_knew', 14), knows(12), new Standing(-6), new Name('honour', 8), new Talk(1, -2), new Then('later', LATER)], ends: `Somebody puts down a spoon. You say that they came and told you, because you'd once been civil to them about a hat. You say that {boss} could have had it for nothing, any Monday for eleven years. {other} looks at the chair. "{boss.He} never even left a nickel," says somebody, and gets looked at.` },
        ] },
        coffee: { say: [['how:blame', `Say nothing, and pass the bread.`], `"I say good morning to them. You should try it."`], hint: [['how:blame', `{other.He} isn't quick. {other.He} has eight years to be slow in.`], `It's true. It goes by your presence whether they'd leave it there.`], goes: [
          { when: 'how:blame', does: [(s) => { const p = s.p('other'); if (isAlive(p)) { jail(s.c, p, 8, 'wearing the wrong hat'); remember(s.w, p.id, s.you.id, { kind: 'betrayal', act: 'v2_clean_blamed', w: 26 }); } }, new Then('later', LATER)], ends: `They let {other.him} keep the hat on in the car. There's a card from Coldwater in the third month. "It was yours," it says. That's all, except for the stamp.` },
          { odds: by('presence', 0.3), does: [new Esteem('other', 'v2_clean_morning', 8), new Name('cunning', 3), new Then('later', LATER)], ends: `{other} goes on looking at you. Then {other.he} asks whoever is bringing the plates what they're called. It turns out to be somebody's niece. {other.He} says that that's a nice name. It's the most uncomfortable lunch that any of you can remember, and for weeks afterwards the whole family is leaving quarters all over town.` },
          { does: [new Slight('other', 'v2_clean_knew', 10), new Standing(-4), new Then('later', LATER)], ends: `"Good morning," says {other}, trying it. {other.He} looks round the table. "Good morning. That's worth [how:shaken,forget,small? four|twenty] years, is it?" Nobody laughs. You notice, later on, that somebody has moved your coat to a peg by itself.` },
        ] },
        sit: { say: [['how:blame', `Give {other.him} your own chair.`], `Get up, and sit down in it.`], hint: [['how:blame', `It'd be the only thing that you'd given {other.him} besides the hat.`], `It'd give them something else to talk about. It goes by your nerve.`], goes: [
          { when: 'how:blame', does: [(s) => { const p = s.p('other'); if (isAlive(p)) jail(s.c, p, 8, 'wearing the wrong hat'); }, new Esteem('other', 'v2_clean_chair', 14), new Name('honour', -4), new Then('later', LATER)], ends: `{other.He} sits up very straight in it, and won't lean back. {other.He} says that {other.he}'ll remember this. {other.He} tells everybody about it, all the way up to Coldwater, and the guards say that you must think a lot of {other.him}.` },
          { odds: by('nerve', 0.15, 0.75), does: [new Standing(9), new Name('menace', 4), new Dread('other', 'v2_clean_chair', 10), new Then('later', LATER)], ends: `It's lower than it looks from the side. "Somebody pass the salt," you say. It goes on for about as long as it takes to boil an egg. Then the salt starts coming up the table, from hand to hand, and {other} is the last one to have it, and gives it to you.` },
          { does: [new Shame('you', 'v2_clean_chair', 4, 'other'), new Standing(-7), new Then('later', LATER)], ends: `It's lower than it looks from the side. You wait. Then somebody at the bottom begins to laugh, and tries to turn it into a cough, and that sets off the rest. {other} comes round and helps you up by the elbow, quite kindly. They still pull it out for you, at weddings.` },
        ] },
      },
    },
    dinner: {
      stamp: 'THE COAT CHECK', art: 'door', mood: 'tense', size: 0.6, with: ['coat', 'other', 'young'], broken: 'later',
      title: 'The whole room knows the number',
      words: [
        ['own:you', `{coat} was in the chair for twenty minutes. Your lawyer gave {coat.him} two brass tickets, and asked {coat.him} to read out the numbers. Then he turned them round, and asked {coat.him} again. By the third time even the judge had to look at the ceiling. After that nobody could believe a word in the book. {coat.He} kept looking for you, in the crowd. Only one person had ever shown {coat.him} that.\n\nYou've taken the whole of {club} for tonight. It's a Friday, so {coat} is on the coats. "Sixty-one!" says {other}, and drops the grey hat on the counter in front of {coat.him}. The whole room roars. They've been waiting all evening to do it.`],
        `{coat} was in the chair for twenty minutes. {boss}'s lawyer gave {coat.him} two brass tickets, and asked {coat.him} to read out the numbers. Then he turned them round, and asked {coat.him} again. By the third time even the judge had to look at the ceiling. After that nobody could believe a word in the book. {coat.He} kept looking for you, in the crowd. Only one person had ever shown {coat.him} that.\n\n{boss} has taken the whole of {club} for tonight. It's a Friday, so {coat} is on the coats. "Sixty-one," says {boss.he}, and drops your brown hat on the counter without looking to see who's behind it. The whole room roars.`,
      ],
      answers: {
        help: { say: `Go round behind the counter, and do the coats with {coat.him}.`, hint: `[own:you? They'd have to stop laughing.|{boss} would want to know what was the matter with you.]`, does: [new Bond('coat', 'v2_clean_coats', 14), new Name('honour', 3), (s) => { if (s.x.own !== 'you') new Slight('boss', 'v2_clean_coats', 5).run(s); }, new Then('later', LATER)], ends: `You're no good at it. You give a fur to a man with one arm. {other} tips you a dime, for a joke, and {coat} makes you put it in the dish.\n\n{coat.He} doesn't say a word to you until the last coat has gone. "You go by the trams," {coat.he} says then. "The far ones first. Nobody ever asks."` },
        own: { say: `"It was me who told them."`, hint: `{coat.He} knows that already. {coat.He} doesn't know if you do.`, does: [new Esteem('coat', 'v2_clean_owned_up', 10), new Slight('coat', 'v2_clean_ticket', 8), new Name('honour', 5), new Then('later', LATER)], ends: `"I know," says {coat}. "Who else would it be?" {coat.He} hangs the hat up. {coat.He} gives you a ticket for your coat. {coat.He} has scratched a line under the number, and another one over the top, and written on the back which way up it goes.` },
        laugh: { say: `Laugh, like everybody else.`, hint: `It's a party. {coat.He} has been laughed at by people whom {coat.he} likes less.`, does: [new Wound('coat', 'v2_clean_ticket', 14), (s) => { if (s.x.own !== 'you') new Esteem('boss', 'v2_clean_ticket_boss', 10).run(s); }, new Standing(3), new Then('later', LATER)], ends: `{coat.He} finds you in the middle of all the faces, and {coat.he} smiles too, to be polite. {coat.He} gives everybody the right coat, a hundred and twelve of them. When you get home there's a brass ticket in your pocket. You can't tell which way up it is.` },
      },
    },
    stand: {
      stamp: 'COURTROOM THREE', art: 'court', mood: 'tense', size: 0.8, with: ['young'], broken: 'moot',
      title: 'They\'ve been out since lunch',
      words: [
        ['how:forget', `Forty people have told {young} that they don't remember. {young.He} chose {till.name}, and asked {till.him} what {till.he} had for breakfast, and {till.he} didn't remember that either. {till.He} got sixty days, in {till.his} good collar.\n\nIt hasn't helped you. The jury had been bored until then. Now they've been out since lunch, and your lawyer has stopped telling you stories. Number seven looked at you on the way out, and then at {till.his} empty place on the bench. {young} is sitting by {young.self} with {young.his} hands on the table. {young.He} looks about fifteen.`],
        `Forty people have told the truth about you. It took them two days, and it was all there: the hat, the flowers, the Mondays. {young} had only one trouble with them, and it was to make them stop. "Always says good morning," said one. {young.He} asked somebody else to keep to the flowers, please, and was told that they were lovely.\n\nThe jury has been out since lunch. Your lawyer has stopped telling you stories. {young} is sitting by {young.self} with {young.his} hands on the table. {young.He} looks about fifteen.`,
      ],
      answers: {
        wait: { say: `Wait for them.`, hint: `It'd be five years, or it'd be nothing. It goes by what those forty people said about you.`, goes: [
          { odds: (s) => (s.x.how === 'forget' ? 0.25 : 0.4) + (kind(s) ? 0.2 : 0) + Math.min(0.15, s.you.rep.generosity / 400), does: [...how('free', 'no'), new Name('honour', 2), new Heat(-15), new Then('later', LATER)], ends: `The foreman has some trouble with the paper. Then he says that they think it was somebody in a hat.\n\nIt's quite a while before you can hear anything. When you turn round {young} is shaking hands with all of them, along the bench, one after another. {young.He} gets every name right.` },
          { does: [...how('five', 'no'), inside(5), new Then('later', [30, 60])], ends: `It's five years. The foreman says that they're sorry, and the judge tells him that he isn't supposed to say that.\n\nOn the bench outside they've got up, all of them, with their hats off. [coat? {coat} is holding your coat.|Somebody is holding your coat.]` },
        ] },
        plead: { say: `Stand up, and say that the flowers were yours.`, hint: `Two years, and nobody would have to wonder whether it was something they'd said.`, does: [...how('sign', 'yes'), new Esteem('young', 'v2_clean_signed', 18), ...each((k) => new Bond(k, 'v2_clean_spared', 18)), new Name('honour', 8), inside(2), new Then('later', [30, 60])], ends: `Your lawyer pulls at your sleeve so hard that it comes away at the shoulder. "They were for the piano," you say. "It looked bare."\n\nThe judge gives you two years. {young} comes over with a safety pin.` },
        seven: { say: `Have somebody speak to number seven.`, cost: 'price', hint: `He has a brother who gambles. It goes by your cunning. Forty people would know that you hadn't thought they were enough.`, goes: [
          { odds: by('cunning', 0.3), does: [...how('free', 'no'), new Noise('rackets', 6), ...each((k) => new Slight(k, 'v2_clean_seven', 8)), new Heat(-10), new Then('later', LATER)], ends: `Number seven has a headache, and then he has a doubt, and by eight o'clock they've all got it. You go down the front steps. The forty of them are waiting for the tram, in their best clothes. They look at you, and then they look at number seven, getting into a taxi.` },
          { does: [...how('five', 'no'), new Heat(15), inside(5), new Then('later', [30, 60])], ends: `The brother doesn't gamble any more. He's found God, and he's told Him about it, and the judge. It's five years, and you can tell from the way he says it that it had been going to be three.` },
        ] },
      },
    },
    later: {
      stamp: 'THE POST', art: 'envelope', mood: 'warm', size: 0.4, with: ['young'], opens: [sentence, new Works('young', 'politician')],
      title: '{young.He}\'s going to Washington',
      words: [
        ['how:ticket', `{young.name} is going to Washington. When somebody loses a case like that one, they thank him and send him somewhere larger. It was in the Clarion, with a photograph. {young.He}'s had {young.his} teeth done.\n\nThis morning there's a small box for you, with a lot of string round it. It's a brass ticket. {young.He} has had it engraved, by somebody good: a line under the number, and THIS WAY UP. "No hard feelings," says the card. "I looked at that book every night for a year. I'd sooner have had you with me." {young.He} has signed it, and put the date.`],
        ['friend:yes', `{young.name} is going to Washington. It was in the Clarion, with a photograph. {young.He}'s had {young.his} teeth done.\n\nThis morning you've got the photograph too, a big one, in a frame. {young.He} has written across the bottom in ink. "For {you.name}, [how:hat? who knew whose hat it was.|][how:monday? who told me to come in on a Monday.|][how:small? who found me a number.|][how:sign? who signed for the flowers.|][how:list? who told me where to look.|][how:country? who made me a cup of coffee.|][how:blame,truth,free? who came in by the front stairs.|] I shan't forget it."\n\nIt's friendly. {young.He} has a clear hand, and you could read it from the other side of the street. {young.He} has put the date.`],
        `{young.name} is going to Washington. It was in the Clarion, with a photograph. {young.He}'s had {young.his} teeth done.\n\nThis morning there's an envelope for you, with a small white card in it. It has your name at the top. [sugar:three? Three sugars|No sugar]. The back stairs, on a Monday. A nickel in the dish. In the corner, where it says who told them, there are eleven sets of initials. "I'm clearing out my desk," {young.he} has written on the back. "I thought that you'd like to have this. I never got to the bottom of you." Under that {young.he} has put that {young.he}'s kept a copy.`,
      ],
      answers: {
        wall: { say: `Put it up on the wall.`, hint: `Everybody who came in would see it. It might be there for a long time.`, does: [new Marks('friend', 'yes'), new Marks('letter', 'wall'), new Bond('young', 'v2_clean_letter', 8), new Talk(1, 1), new Written('{young.name} went to Washington, and sent {you} something for the wall.', 'young')], ends: `You have to move the calendar. [cup? {cup} comes to look at it, and says that {young.he}'s got thin, and that {young.he} never did finish {young.his} toast.|Whoever brings the coffee now has asked you if it's a relation.]` },
        burn: { say: `Put it in the stove.`, hint: `It takes two people to have a friend. One of them would have nothing to show for it.`, does: [new Marks('letter', 'burnt'), new Learns('you', 'discretion', 0.5)], ends: `[how:ticket? Brass doesn't burn. You find it in the ashes on Saturday, quite clean, the right way up.|It curls up from the corner with the date on it. The name goes last.] You've no idea why you kept the string.` },
        write: { say: `Write back.`, hint: `Then there'd be two of them.`, does: [new Marks('friend', 'yes'), new Marks('letter', 'written'), new Bond('young', 'v2_clean_letter', 14)], ends: `You put "Good luck", and you cross that out, because of how it'd sound if somebody read it aloud. You put "Any time". You try that in a judge's voice, and tear it up. In the end you send a pound of coffee. It costs more to post than it does to buy, and they make you write your name on the back.` },
      },
    },
    moot: {
      stamp: 'THE MORNING PAPER', art: 'paper', mood: 'plain', size: 0.2,
      title: 'Nobody will ever know what it was about',
      words: `[young? {young.name} has had to pack it all up again.|There's been a special prosecutor in the city, with a year to spend.] There were a hundred small cards, and flowers, and somebody's hat, and all of it was about one person. [boss? One of the people in it can't be asked now.|{boss.name} died before anybody could ask {boss.him}.] It's in four boxes, says the Clarion, in a basement, and the basement floods.`,
      answers: { ok: { say: `Go and have a coffee.`, does: [new Learns('you', 'discretion', 0.5)], ends: `You look at who's bringing it to you. [cup? It's {cup}, as it always is.|It's somebody new.]` } },
    },
  },
  memories: {
    v2_clean_hat: '{who} stood up for {you} at the coat check in {yr}, over a hat.',
    v2_clean_loud: '{who} wanted {you} sacked in {yr}, over a hat.',
    v2_clean_glasses: '{who} saw that {you} couldn\'t see, in {yr}, and never said so.',
    v2_clean_drank: '{you} gave {who} the wrong coffee in {yr}, and {who} drank it, and said that it was just right.',
    v2_clean_back: '{who} sent a cup of coffee back in {yr}, so that the whole street could hear.',
    v2_clean_said: '{who} sat on the flour with {you} in {yr}, and said what nobody else liked to say.',
    v2_clean_sent_home: '{you} went to ask {who} what to do in {yr}, and {who} said to go home.',
    v2_clean_asked_us: '{who} told {you} in {yr} what {you} had seen, and it wasn\'t what {you} had seen.',
    v2_clean_told_me: '{who} frightened {you} half to death in {yr} about somebody else\'s flowers.',
    v2_clean_gave_hat: '{who} put a grey hat on {your} desk in {yr}.',
    v2_clean_knew: '{who} knew what was coming in {yr}, and never said a word to {you}.',
    v2_clean_sugar: '{who} told {you} in {yr} that there was a mistake on one of the cards.',
    v2_clean_signed: '{who} signed for the flowers in {yr}, and saved {you} forty witnesses.',
    v2_clean_lake: '{who} sent {you} to a lake in {yr}. {you} hadn\'t had a holiday for years.',
    v2_clean_names: '{who} gave {you} some names in {yr}, and spelt them.',
    v2_clean_stones: '{who} read {you} eleven names in {yr}, and {you} had been to one of the funerals.',
    v2_clean_mine: '{who} told {you} in {yr} that it would be seen to, and it was.',
    v2_clean_describe: '{you} tried to describe somebody to {who} in {yr}, whom {you} had seen every day.',
    v2_clean_blank: '{you} asked {who} for some names in {yr}, and got an apron.',
    v2_clean_pack: '{who} told {you} to pack in {yr}, in time.',
    v2_clean_wouldnt: '{you} asked {who} a question in {yr}, and {who} wouldn\'t answer it.',
    v2_clean_monday: '{who} told {you} in {yr} when to come in for a coffee.',
    v2_clean_spared: '{who} saw to it in {yr} that {you} never had to sit in that chair.',
    v2_clean_deal: '{who} found {you} a number in {yr} that everybody could live with.',
    v2_clean_asked_price: '{who} asked {you} in {yr} what {you} would take.',
    v2_clean_cup: '{who} was good to {you} in {yr}, when there was nobody in the whole city to make {you} a cup of coffee.',
    v2_clean_holiday: '{who} asked {you} something about holidays in {yr}, and {you} looked at the list again.',
    v2_clean_corridor: '{who} saw {you} on a bench in {yr}, and didn\'t look away.',
    v2_clean_clock: '{you} looked at {who} in a corridor in {yr}, and {who} looked at the clock.',
    v2_clean_carried: '{you} moved up to make room for {who} at a funeral in {yr}, and {who} was carrying the box.',
    v2_clean_list: '{who} went across the street in {yr}, and said who had given the names.',
    v2_clean_counter: '{who} saw to it from {yr} that the counter stayed open, and thought that {you} didn\'t know.',
    v2_clean_owned: '{who} went back for {you} in {yr}, over a hat.',
    v2_clean_blamed: '{who} gave {you} a hat in {yr}, and let {you} wear it to the trial.',
    v2_clean_morning: '{who} told {you} in {yr} to try saying good morning.',
    v2_clean_chair: '{you} will never forget the chair, and {who}, in {yr}.',
    v2_clean_coats: '{who} did the coats with {you} one night in {yr}, badly.',
    v2_clean_ticket: '{who} showed {you} something about a number once, and in {yr} the whole of a courtroom was shown it too.',
    v2_clean_ticket_boss: '{who} knew something about a number in {yr}, and it saved {you} twenty years.',
    v2_clean_owned_up: '{who} told {you} in {yr} who had told them. {you} knew.',
    v2_clean_seven: '{you} told the truth about {who} in {yr}, and {who} bought number seven as well.',
    v2_clean_letter: '{who} has something with {your} name on it, from {yr}.',
  },
  after: (s) => ({
    ticket: '{you} was heard laughing at a dinner, after a case had fallen down over which way up a ticket went.',
    hat: 'A special prosecutor had everything except a hat, and one afternoon {you} went up to the fourth floor with one on, and came down without it.',
    monday: 'A special prosecutor never knew when to go in for a coffee, until {you} had been to see the office on the fourth floor.',
    small: '{you} went up to the fourth floor with a number, and somebody did four years for some flowers.',
    sign: '{you} stood up and signed for the flowers, and forty people were sent home.',
    country: 'Forty people who sold coffee and minded hats were all by a lake for ten weeks, and it was {you} who had paid for it.',
    pack: 'Somebody was told to pack, and nobody ever found out by whom, except that {you} was seen on the pier.',
    truth: s.holds(kind) ? 'Forty people told the truth in Courtroom Three, and when {you} came in every one of them looked round.' : 'Forty people told the truth in Courtroom Three, and {you} didn\'t know their names.',
    wrong: '{you} burned everything that {you.he} had, for five months, over a case about somebody else.',
    free: 'Forty people told the truth about {you}, and a jury thought that it was probably somebody in a hat.', five: 'Forty people told the truth about {you}, and {you.he} did five years for it.',
    list: 'Somebody who sold coffee fell down the cellar steps, and it was {you} who said where the list was.',
  } as Record<string, string>)[String(s.x.how)],
});
