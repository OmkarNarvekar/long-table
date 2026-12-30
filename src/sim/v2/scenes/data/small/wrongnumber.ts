// Wrong number. An old woman rings every night at nine, and thinks that you're her son (or her daughter, if you are one). She's real, and so is
// the one whose number it was: dead, in prison, or eleven minutes away on the bus and not answering. After a month the player has been staying
// in for it. She has never once called him by a name, and he could have noticed that. She has known since the first night.
import { Bond, Dread, Esteem, Health, Heat, Learns, Name, Owes, Slight, Standing, type Does } from '../../../../cards/results';
import '../../../../cards/family/card';
import type { Stage } from '../../../../cards/stage';
import type { Cast, Ref } from '../../../../director';
import { NotePart, PersonPart, ReasonPart } from '../../../../directors/parts';
import { befell, makeThing } from '../../../../things';
import { age, isAlive, isInside, kinWord } from '../../../../world';
import { free, me, mine, P, yearOf, type Ctx, type Person, type World } from '../../../kit';
import { notIn, single, sum } from '../../cast';
import { Marks, said, Story, Then } from '../../kit';
import { Dies, Talk } from '../../results';

const YEAR = 365;
/** What has become of whoever had the number before. */
const state = (w: World, p: Person | undefined) => (!isAlive(p) ? 'dead' : isInside(w, p) ? 'inside' : 'away');
/** Her children who could have had that number: they'd have been the player's sex, and old enough to have a telephone. */
const could = (w: World, mother: Person | undefined): Person[] => (mother?.children ?? []).map((k) => w.people[k]).filter((p): p is Person => {
  const you = me(w); if (!p || p.sex !== you.sex || p.id === you.id || p.first === you.first || p.first === mother!.first || kinWord(w, you, p)) return false;
  if (p.died !== undefined) return yearOf(p.died) >= 1938 && (p.died - p.born) / YEAR > 19 && w.day - p.died > 300 && w.day - p.died < 16 * YEAR;
  return age(w, p) >= 26 && (isInside(w, p) || (free(w, p) && p.hood !== mother!.hood));
});
const lost = (w: World, p: Person | undefined, is: unknown) => could(w, p).filter((q) => state(w, q) === is);
/** Is there an old woman with such a child? Which of the three it was is settled first, so that each of them turns up as often as the others. */
const old = (w: World, p: Person, is: unknown) => p.sex === 'f' && single(w, p) && age(w, p) >= 67 && !kinWord(w, me(w), p) && lost(w, p, is).length > 0;
const any = (is: string) => ({ w }: Ctx) => Object.values(w.people).some((p) => p.outfitId === null && free(w, p) && old(w, p, is));
class Child extends PersonPart {
  constructor() { super({ anywhere: true }); }
  fits(c: Ctx, so: Cast): [Ref, number][] { return lost(c.w, c.w.people[Number(so.old)], so.how).map((p) => [p.id, 1]); }
  holds(c: Ctx, who: Ref) { return !!c.w.people[Number(who)]; }
  there(c: Ctx, who: Ref | undefined) { return who !== undefined && who !== '' && !!c.w.people[Number(who)]; }
}
const now = new Marks('is', (s) => state(s.w, s.p('child')));
/** Whoever rings up when she's dead: the one whose number it was, if he can, or else the one who lived over her. */
const voice = (s: Stage) => [s.x.is === 'away' ? s.p('child') : s.p('upstairs')];
const found = new Marks('known', 'yes');
/** Nobody in the story answers to the same first name as anybody else in it. */
const apart = (w: World, p: Person, so: Cast, ...keys: string[]) => [me(w), ...keys.map((k) => w.people[Number(so[k] ?? -1)])].every((q) => q?.first !== p.first);
/** Whoever lived over her saw who came, the night that she died. */
const onStairs = (s: Stage) => s.x.is !== 'away' && s.x.there === 'yes';
/** The one whose number it was has seen the player's face, on a doorstep with a napkin. */
const knew = (s: Stage) => s.x.is === 'away' && s.x.met === 'away';
const scarf: Does = (s) => { const t = makeThing(s.w, 'scarf', 'A scarf, rather long', { owner: s.you }); befell(s.w, t, `${s.p('old')!.first} ${s.p('old')!.last} knitted it for somebody, and gave it to you.`); };

export const WRONGNUMBER = new Story('v2_s_wrongnumber', {
  name: 'Wrong number', about: 'An old woman rings every night at nine, and thinks that you\'re her son.', small: true,
  years: [1946, 2004], rests: 60, first: 'nine',
  cast: {
    how: new ReasonPart({ dead: any('dead'), inside: any('inside'), away: any('away') }),
    old: new PersonPart({ life: false, age: [67, 97], also: (p, { w }, so) => old(w, p, so.how), better: (p, { w }) => (p.children.filter((k) => isAlive(P(w, k))).length < 2 ? 3 : 1) }),
    child: new Child(),
    upstairs: new PersonPart({ life: false, age: [24, 82], also: (p, c, so) => p.hood === c.w.people[Number(so.old)].hood && notIn('old', 'child')(p, c, so) && apart(c.w, p, so, 'old', 'child') && !kinWord(c.w, c.w.people[Number(so.old)], p) }),
  },
  later: {
    mate: new PersonPart({ life: true, optional: true, also: (p, { w }, so) => p.outfitId === mine(w)?.id && p.rank !== 'boss' && apart(w, p, so, 'old', 'child', 'upstairs') }),
    det: new PersonPart({ life: false, roles: ['detective'], also: (p, c, so) => notIn('upstairs')(p, c, so) && apart(c.w, p, so, 'old', 'child', 'upstairs', 'mate') }),
    yr: new NotePart(({ w }, so) => yearOf(w.people[Number(so.child)].died ?? w.day)),
    small: sum(25), cost: sum(90), stone: sum(150),
  },
  doors: { on: (s) => (s.holds('in the life') && s.there('old') ? 'asked' : 'quiet') },
  chapters: {
    nine: {
      stamp: 'NINE O\'CLOCK', art: 'telephone', mood: 'warm', size: 0.4, with: ['old', 'upstairs'], meets: ['mate'], opens: [now],
      title: ['"Have you eaten?"', 'Every night at nine'],
      words: [
        `An old woman rings you up every night at nine o'clock. She thinks that you're her {child.son}.\n\nIt began a month ago, when the telephone company gave you a new number. You told her that she'd got the wrong one. "Don't be clever," she said, and asked you if you'd eaten. Since then you've heard about her knees, and the price of fish, and {upstairs.name}, who lives over her and walks about all night in {upstairs.his} shoes. She tells you to put a scarf on, and rings off.\n\nYou don't know where she lives. You don't know what her {child.son}'s called, because she has never said. But [mate? tonight you got up from the cards at twenty past eight, with three queens in your hand, and {mate.name} asked you who she was.|tonight you left a good dinner at twenty past eight, and ran the last two streets.] It's one minute to nine.`,
        `"You sound thin," says the old woman on the telephone. She says it most nights.\n\nShe has been ringing you up at nine o'clock for a month, since they changed your number, and she thinks that you're her {child.son}. You did tell her, the first time. "Don't be clever," she said. "Have you eaten?" So you told her what you'd eaten. Now you know all about {upstairs.name}, who lives over her, and walks about all night in {upstairs.his} shoes. You don't know her address, or what this {child.son} of hers is called. She has never said.\n\n[mate? Tonight you got up from the cards to be home for it, with three queens in your hand, and {mate.name} asked you who she was.|Tonight you left a good dinner to be home for it, and ran the last two streets.] You'll have to do something about it, or else go on being somebody's {child.son} every night at nine.`,
      ],
      answers: {
        on: { say: `"Yes, I've eaten."`, hint: `Go on with it. You'd have to be at home, by the telephone, at nine every night, for as long as she lives.`, does: [new Then('on', [12, 25])], ends: `"What?" she says. You tell her. "That isn't a dinner," she says, "that's what you give a dog," and she tells you how to make a proper one. It takes her twenty minutes. You haven't got a pan that size.` },
        tell: { say: `Tell her properly that you aren't {child.him}.`, hint: `It'd be honest. She might not ring again.`, does: [new Marks('told', 'yes'), new Name('honour', 2), new Then('on', [12, 25])], ends: `You say it slowly, and then you say it again. For a while there's only a clock, somewhere in her kitchen.\n\n"Well," she says. "Have you eaten?"` },
        find: { say: `Find out whose number it was.`, cost: 'small', booked: 'somebody at the telephone company', hint: `You'd know who she thinks you are, and why {child.he} isn't answering {child.his} own telephone.`, does: [found, new Then('son', [2, 5])], ends: `They aren't allowed to say, at the company. But somebody there will turn a card round on a desk, and go and look out of the window. {child.name}, it says.` },
        see: { say: `Get her address, and go and see her.`, hint: `You could say that you'd come about the telephone. You'd find out who it is that you've been talking to.`, does: [found, new Then('door', [1, 3])], ends: `You borrow a cap and a bag of tools. You don't know what any of the tools are for.` },
        off: { say: `Leave it off the hook at nine.`, hint: `She'd give up after a few nights. People do.`, does: [new Learns('you', 'discretion', 0.2)], ends: `You leave it off for three nights. On the fourth you put it back at five to nine, and sit down beside it.\n\nIt doesn't ring.` },
      },
    },

    // -------------------------------------------------------------- she's the only one who can say where he was
    asked: {
      stamp: 'YOUR FRONT DOOR', art: 'door', mood: 'tense', size: 0.5, with: ['old', 'det'], broken: 'quiet', meets: ['det', 'mate'], opens: [now], title: 'Where were you on Tuesday?',
      words: `Somebody drove a truck out of the ferry yard on Tuesday night, at five past nine, and it wasn't their truck. {det.name}, who's a detective, thinks that it was you, and has come to hear you say that it wasn't.\n\nIt wasn't. You were at home. You were on the telephone to the old woman from nine until twenty to ten, hearing about her neighbour's shoes. It's the first time in your life that you've had an honest answer to that question. There's one person who could swear to it, and [told:yes? you still can't tell who she thinks you are.|she thinks that you're her {child.son}.]\n\n"Take your time," says {det}.`,
      answers: {
        her: { say: `Give {det.him} the old woman's number.`, hint: `It's the truth, and it would clear you. But {det.he}'d have to tell her who you are.`, does: [new Marks('vouched', 'yes'), new Heat(-10), new Esteem('det', 'v2_wrong_vouched', 5), new Then('quiet', [20, 40])], ends: `{det.He}'s back in the morning, and reads it to you out of a notebook. "On the telephone until twenty to ten. Had the lamb. Had a cold coming." {det.He} turns the page. "Says that you're no relation. Says that she's known that since the first night, and what sort of a fool do I take her for."\n\n{det.He} shuts the notebook. "Who is she?" says {det}.` },
        home: { say: `"At home, by myself."`, hint: `It'd keep a policeman out of her kitchen. {det.He} wouldn't believe a word of it.`, does: [new Marks('home', 'yes'), new Heat(10), new Name('honour', 3), new Then('quiet', [20, 40])], ends: `{det.He} writes it down, and reads it back to you, and it sounds terrible. That night the old woman asks you why you're so quiet. You tell her that you've had a policeman in.\n\n"You should have told them to ring me," she says.` },
        cards: { say: `"Playing cards with {mate.name}."`, if: 'mate', hint: `{mate} would swear to it before {mate.he}'d heard what it was. That's the trouble with {mate.him}.`, does: [new Then('quiet', [20, 40])], goes: [
          { odds: 0.5, does: [new Heat(-3), new Name('cunning', 2)], ends: `{det} goes and asks {mate}, and {mate} says yes, all evening, and that you cheat. {det.He} believes the part about the cheating, and that's good enough.` },
          { does: [new Heat(14)], ends: `{det} goes and asks {mate}, and {mate} says yes, all evening, at {mate.his} place. You'd said yours.\n\nThere's been a car across the street since then, with two men in it.` },
        ] },
      },
    },

    // -------------------------------------------------------------- going to see her
    door: {
      stamp: 'HER KITCHEN', art: 'table', mood: 'warm', size: 0.5, with: ['old', 'upstairs'], broken: 'quiet', opens: [now, new Marks('seen', 'yes')], title: 'You\'ve come about the telephone',
      words: `Her name's {old.name}. She's {old.age}, and very small, and she's looking at your cap. You say good afternoon, and that you've come about the telephone. She looks at you a bit longer, and goes and puts the kettle on.\n\nThere's nothing the matter with the telephone. You take it to pieces, because you've got to do something. She counts the tea into the pot, and puts a spoonful back. The chair by the telephone has got a cushion, gone flat. A young {child.man} looks out of a photograph on the wall, and the table's laid for two. Overhead {upstairs.name} is walking about, and she looks at the ceiling, and then at you, to see if you've heard.\n\n"Is it serious?" she says.`,
      answers: {
        stay: { say: `Say that it'll take until supper.`, hint: `The second plate isn't meant for somebody with a bag of tools. You'd have to sit there and eat {child.his} dinner.`, does: [new Bond('old', 'v2_wrong_ate', 18), scarf, new Then('quiet', [20, 45])], ends: `There's soup, and then there are chops. You like chops. You've told her so, but that was on the telephone. It's raining when you go, and she tells you to put a scarf on, and gives you one.\n\nAt nine it rings. "Have you eaten?" says {old}.` },
        say: { say: `Take the cap off, and tell her who you are.`, hint: `She'd know what she's been saying, and who to. She'd be entitled to throw you out.`, does: [new Bond('old', 'v2_wrong_cap', 14), new Name('honour', 4), new Then('quiet', [20, 45])], ends: `"I know who you are," says {old}. "You said good afternoon." She gives you a cup. "How many people do you suppose ring me up? {child} never once let me get to the end of a sentence."` },
        ask: { say: `Ask her who's in the photograph.`, hint: `She'd tell somebody who'd only come about the telephone. Then you'd know, and she wouldn't know that you did.`, does: [new Then('son', [2, 6])], ends: [
          ['is:dead', `"That's {child}," she says. "{child.He}'s dead." She takes {child.him} down, and dusts {child.him}, and hangs {child.him} up again.\n\nYou look at the telephone. There's another thing that you'd like to ask her, and you don't.`],
          ['is:inside', `"That's {child}," she says. "{child.He} tells me that {child.he}'s working out west." She takes {child.him} down, and dusts {child.him}. "The letters have got the name of the prison on the back. I don't like to say anything."`],
          `"That's {child}," she says. "{child.He} lives in {child.hood}. {child.He}'s had {child.his} number changed. {child.He}'s very busy." She takes {child.him} down, and dusts {child.him}. "It's eleven minutes on the bus," she says.`,
        ] },
        money: { say: `Leave some money under the telephone.`, cost: 'small', booked: 'a telephone, mended', hint: `There isn't much in that kitchen. She'd never take it if you held it out to her.`, does: [new Bond('old', 'v2_wrong_jug', 10), new Name('generosity', 2), new Then('quiet', [20, 45])], ends: `At nine it rings. Somebody came about the telephone, she tells you, and went off without {you.his} money. She has put it in a jug.\n\n"{you.He} can have it when {you.he} comes back," says {old}. "{you.He} knows where I live."` },
      },
    },

    // -------------------------------------------------------------- whose number it was
    son: {
      stamp: 'WHOSE NUMBER IT WAS', art: (s) => ({ dead: 'church', inside: 'bars' } as Record<string, string>)[String(s.x.is)] ?? 'door', mood: 'plain', size: 0.5, with: ['old', 'upstairs'], broken: 'quiet', opens: [now, new Marks('met', (s) => String(s.x.is))], title: [['is:dead', 'It was {child}\'s'], ['is:inside', 'Working out west'], '{child} had it changed'],
      words: [
        ['is:dead', `It was {child.name}'s number, and {child.he} died in {yr}. You've come out to the cemetery, and they know all about it at the gate. {child.His} mother, {old.name}, went on paying for the telephone every month, so that there'd be something to ring. She rang it every night at nine, and let it go ten times, and went to bed. Then one month she was ill, and it wasn't paid, and the company took the number back and gave it to you. And one night somebody picked it up.\n\nYou're looking at the stone now. It's a plain one, and very clean. She comes on Sundays with a brush. So she knows that you can't be {child}. She has never asked you who you are.`],
        ['is:inside', `It was {child.name}'s number, until {child.he} went to prison. You've come on a visiting day, and {child.he} thinks that you're from the lawyers.\n\n"Every night?" says {child}. {child.He} had told {child.his} mother, {old.name}, that {child.he} was working out west. {child.He}'d thought that it would just ring, and she'd get tired of it. {child.He} wants to know what she says. You tell {child.him}, and it takes most of the hour, and {child.he} laughs out loud at the bit about the shoes.\n\n"Don't tell her where I am," says {child}. There's a telephone on the wall behind {child.him}. It isn't for prisoners.`],
        `It was {child.name}'s number, and {child.he} had it changed. {child.He} lives in {child.hood}, and has come to the door with a napkin in {child.his} collar.\n\n"Every night," says {child}. "At nine o'clock, and never about anything. Had I eaten. You don't know what it's like." You say that you do. {child.He} asks you if she's ill, and you say no. {child.He} asks you what she wants, then, and you say that she wants to know if {child.he}'s eaten.\n\n{old.name}, who's {child.his} mother, is {old.age}. {child} hasn't told her about the new number. {child.He} says that {child.he}'s been meaning to.`,
      ],
      answers: {
        on: { say: `Say nothing to her, and go on answering.`, hint: [['is:dead', `She hasn't asked you, and you wouldn't be asking her. It could go on for years like that.`], ['is:inside', `You'd be keeping {child.his} secret for {child.him}, every night, from {child.his} own mother.`], `{child} would be only too glad to leave it to you.`], does: [new Then('quiet', [20, 45])], ends: [
          ['is:dead', `At nine it rings. "Have you eaten?" says {old}. You say yes, and what it was, and then you ask her if she has. Nobody has wanted to know since {yr}.`],
          ['is:inside', `{child} tells you what the weather's like out west, and that night you pass it on. "Is that so," says {old}. "And what's it like where you are?"`],
          `"You've got the voice for it," says {child}, and shuts the door.\n\nAt nine it rings.`,
        ] },
        sunday: { say: `Be at the gate on Sunday, when she comes.`, if: 'is:dead', hint: `She'd have a face, and so would you. It couldn't be only a voice after that.`, does: [new Bond('old', 'v2_wrong_bucket', 24), new Then('quiet', [25, 50])], ends: `She comes at ten, with a brush and a bucket. You say good morning. {old} looks you up and down.\n\n"I thought that you'd be taller," she says, and gives you the bucket.` },
        stop: { say: `Have your number changed.`, if: 'is:dead', hint: `It'd go back to ringing in an empty room, and she's used to that. You'd have your evenings.`, does: [new Learns('you', 'discretion', 0.2)], ends: `It only takes them a day, and the new one's very easy to remember. At nine o'clock you look at the clock.` },
        call: { say: `Pay for {child.him} to ring her every week, at nine.`, if: 'is:inside', cost: 'cost', booked: 'a telephone that isn\'t for prisoners', hint: `There's a guard who'd look at the wall for ten minutes. She'd have the right one again, and she wouldn't need you.`, does: [new Bond('child', 'v2_wrong_call', 24), new Bond('old', 'v2_wrong_call', 12), new Name('generosity', 3)], ends: `{child.He} rings her for the first time on the Thursday. At nine your telephone doesn't ring. You know why. You pick it up all the same, to see if it's working.` },
        drive: { say: `Tell her where {child.he} is, and take her there.`, if: 'is:inside', hint: `{child} has asked you not to. {child.He}'d have to sit there and look at her.`, does: [new Bond('old', 'v2_wrong_drive', 24), new Slight('child', 'v2_wrong_told', 8), new Name('honour', 4)], ends: `She's had her hat on since six. She's known all along, she says, and she has had a cake ready every Sunday, in case anybody should offer. The guards put a skewer through it.\n\n{child} puts {child.his} head down on the table. "Sit up," says {old}. "You're thin."` },
        make: { say: `Make {child.him} ring her tonight.`, if: 'is:away', hint: `{child.He}'d do it, with you standing there. She'd be able to hear that {child.he} was being made to.`, does: [new Dread('child', 'v2_wrong_make', 8), new Bond('old', 'v2_wrong_make', 12)], ends: `Yours doesn't ring at nine. It rings at ten past. "Somebody rang me up just now," says {old}, "and told me that {child.he} was my {child.son}. I said that {child.he}'d got the wrong number."\n\nShe hasn't sounded so well for weeks. "{child.He} can try again tomorrow," she says.` },
        back: { say: `Offer {child.him} {child.his} old number back.`, if: 'is:away', hint: `It'd ring at {child.his} house again, at nine, and not at yours. It might be what you both want.`, goes: [
          { odds: 0.55, does: [new Bond('child', 'v2_wrong_back', 10), new Bond('old', 'v2_wrong_call', 6)], ends: `{child} stands there and folds the napkin up. "Go on, then," {child.he} says.\n\nThe company does it on the Monday. On the Tuesday you stay at the cards until the last hand.` },
          { does: [new Then('quiet', [20, 45])], ends: `"No," says {child}. "You keep it." {child.He} asks you to tell her that {child.he}'s well. You tell her at nine.\n\n"Is {child.he}," says {old}. "And have you eaten?"` },
        ] },
      },
    },

    // -------------------------------------------------------------- one night it doesn't ring
    quiet: {
      stamp: 'NINE O\'CLOCK', art: 'telephone', mood: 'dark', size: 0.6, meets: ['upstairs'], title: 'A quarter past nine',
      opens: [now, new Marks('fate', (s) => { const p = s.p('old'); if (!isAlive(p)) return 'dead'; const a = age(s.w, p); return s.rng.chance(a >= 84 ? 0.75 : a >= 75 ? 0.55 : 0.3) ? 'dead' : 'fall'; }), new Marks('known', (s) => (s.x.known === 'yes' || s.holds(said('door')) || s.holds(said('son')) ? 'yes' : 'no')), new Marks('got', (s) => (s.holds(said('door')) ? 'door' : s.x.known === 'yes' ? 'book' : 'no'))],
      words: `It's a quarter past nine, and [known:yes? {old.name}|the old woman] hasn't rung. You've picked the telephone up twice, to see if it's working, and put it down again quickly, in case she's trying to get through. She's never late. She was once, by two minutes, and she said that it was the fault of {upstairs}, upstairs.\n\n[known:yes? She's {old.age}, and lives by herself, ten minutes from here in a cab.|You don't know where she lives, or what her name is. In all this time you've never asked her.] [got:book? Once you had her name, the address was no trouble.|]\n\nBut at half past nine you're expected at a card table, and it isn't the usual one. It has taken you a year to be asked, and they won't ask you twice.`,
      answers: {
        go: { say: `Go round there now.`, if: 'known:yes', hint: `You'd miss the cards. She may only have gone to bed, and then you'd have missed them for nothing.`, does: [new Standing(-2)], goes: [
          { when: 'fate:fall', does: [new Health('old', -15), new Owes('old', 'v2_wrong_came', 32), new Name('honour', 5)], ends: `{upstairs.name} is on the stairs in {upstairs.his} socks, wondering if {upstairs.he} ought to knock. You don't knock. She's on the kitchen floor with a broken hip, and the telephone's just out of reach. "You took your time," says {old}.\n\nOne of the ambulance men asks if you're family. "No," she says. "Wrong number." But she won't let go of your sleeve, so they have to take you as well.` },
          { does: [new Dies('old', 'age'), new Marks('there', 'yes'), new Then('book', [4, 8])], ends: `The light's on. {upstairs.name} is sitting on the stairs, with {upstairs.his} shoes beside {upstairs.him}. {upstairs.He} took them off an hour ago, because it was so quiet down there.\n\n{old} is in the chair by the telephone, with the cushion behind her. She's got her glasses on.` },
        ] },
        ask: { say: `Get her address out of the operator.`, if: 'known:no', cost: 'small', booked: 'an operator, late at night', hint: `You'd miss the cards, and it's against the rules, so it'd take money and time. She may only have gone to bed.`, does: [new Standing(-2)], goes: [
          { when: 'fate:fall', does: [new Health('old', -35), new Owes('old', 'v2_wrong_came', 26), new Name('honour', 4)], ends: `The operator says that it's against the rules, and then asks if it's somebody's mother. You say that it is.\n\nIt's eleven before you're on the stairs. She's on the kitchen floor with a broken hip, and has been for two hours. Her name's {old.name}. "I couldn't reach," she says.` },
          { does: [new Dies('old', 'age'), new Marks('there', 'yes'), new Then('book', [4, 8])], ends: `The operator says that it's against the rules, and then asks if it's somebody's mother. You say that it is.\n\nIt's eleven before you're on the stairs. Her name was {old.name}. {upstairs.name} is outside her door, with {upstairs.his} shoes in {upstairs.his} hand, and shakes {upstairs.his} head.` },
        ] },
        cards: { say: `Go to your cards. She'll have gone to bed.`, hint: `It'd do you good to be seen at that table. If she hasn't gone to bed, there's only you who knows it.`, does: [new Standing(4), new Talk(1, 0)], goes: [
          { when: 'fate:fall', does: [new Health('old', -45), new Slight('old', 'v2_wrong_floor', 4)], ends: `You play until three, and you play well. The next night it doesn't ring, either. On the Friday it does. It's {upstairs.name}, who lives over her, and {upstairs.he}'s ringing from the hospital. The old woman was on her kitchen floor until the morning, with a broken hip. "She says that you're not to worry, and you're to eat," says {upstairs}. "Are you a relation?"` },
          { does: [new Dies('old', 'age'), new Marks('late', 'yes'), new Then('book', [4, 8])], ends: `You play until three, and win. They've asked you again for next month.\n\nIt doesn't ring the next night, or the one after that.` },
        ] },
      },
    },
    book: {
      stamp: 'NINE O\'CLOCK', art: 'telephone', mood: 'warm', size: 0.6, meets: ['upstairs'], title: 'It rings',
      opens: [now, new Marks('pencil', (s) => (s.x.told === 'yes' ? 'told' : s.x.vouched === 'yes' ? 'police' : s.x.home === 'yes' ? 'home' : s.x.seen === 'yes' ? 'seen' : 'plain'))],
      words: [
        [knew, `At nine o'clock it rings. "It's {child.name}," says somebody. "I don't suppose that you want the number back now, either."\n\n{child.He} buried {child.his} mother this morning. {old.name} was {old.age}. [late:yes? It was two days before anybody found her.|] {child.He}'s sitting in her kitchen with her address book, ringing up everybody who's in it, and {child.he} has got as far as {child.self}. There's something in pencil under {child.his} name, and {child.he} reads it out.\n\n"NOT {child}. [pencil:told? Told me so {you.self}.|][pencil:police? Police rang up about {you.him}. Put them right.|][pencil:home? Had a policeman in. Never mentioned me. Silly.|][pencil:seen? Came about the telephone. Nothing the matter with it.|][pencil:plain? Nice manners. Doesn't eat.|] Nine o'clock."\n\n"I thought that she'd never noticed," says {child}.`],
        ['is:away', `At nine o'clock it rings. "Who's that?" says somebody.\n\nIt's {child.name}, who used to have this number. {child.He} buried {child.his} mother this morning. {old.name} was {old.age}. [late:yes? It was two days before anybody found her.|] {child.He}'s sitting in her kitchen with her address book, ringing up everybody who's in it, and {child.he} has got as far as {child.self}. There's something in pencil under {child.his} name, and {child.he} reads it out.\n\n"NOT {child}. [pencil:told? Told me so {you.self}.|][pencil:police? Police rang up about {you.him}. Put them right.|][pencil:home? Had a policeman in. Never mentioned me. Silly.|][pencil:seen? Came about the telephone. Nothing the matter with it.|][pencil:plain? Nice manners. Doesn't eat.|] Nine o'clock."\n\n{child.He} would like to know who you are.`],
        [onStairs, `At nine o'clock it rings. "It's {upstairs.name}," says somebody. "From the stairs."\n\n{old.name} was buried this morning, and there were four people. There was nobody else to do it, so {upstairs} has been going through her address book, ringing everybody up. This number's under {child}, who was her {child.son}, [is:dead? and has been dead since {yr}|and is in prison]. There's something in pencil beside it, and {upstairs.he} reads it out.\n\n"NOT {child}. [pencil:told? Told me so {you.self}.|][pencil:police? Police rang up about {you.him}. Put them right.|][pencil:home? Had a policeman in. Never mentioned me. Silly.|][pencil:seen? Came about the telephone. Nothing the matter with it.|][pencil:plain? Nice manners. Doesn't eat.|] Nine o'clock."\n\n"So that's what you were," says {upstairs}. "I did wonder, when you came."`],
        `At nine o'clock it rings. "I live over her," says somebody. "I did, I mean. She's dead."\n\nIt's {upstairs.name}, with the shoes. {old.name} was buried this morning, and there were four people. [late:yes? She'd been two days in her chair before anybody knocked.|] There was nobody else to do it, so {upstairs} has been going through her address book, ringing everybody up. This number's under {child}, who was her {child.son}, [is:dead? and has been dead since {yr}|and is in prison]. There's something in pencil beside it, and {upstairs.he} reads it out.\n\n"NOT {child}. [pencil:told? Told me so {you.self}.|][pencil:police? Police rang up about {you.him}. Put them right.|][pencil:home? Had a policeman in. Never mentioned me. Silly.|][pencil:seen? Came about the telephone. Nothing the matter with it.|][pencil:plain? Nice manners. Doesn't eat.|] Nine o'clock."\n\n{upstairs.He} would like to know who you are.`,
      ],
      answers: {
        eaten: { say: `"Have you eaten?"`, hint: `It isn't an answer. It's what she'd have said.`, does: [new Bond(voice, 'v2_wrong_eaten', 20), new Learns('you', 'presence', 0.5)], ends: [
          ['is:away', `There's nobody there for a time, except the clock. "No," says {child}. You tell {child.him} where she kept the big pan, and what goes in first.\n\n{child.He} rings again on the Sunday, at nine, to say that it came out all right.`],
          `"I've got a tin of something," says {upstairs}. You say that that isn't a dinner.\n\n{upstairs.He} rings you up on Fridays now, at nine. {upstairs.He} takes {upstairs.his} shoes off first.`,
        ] },
        tell: { say: `Tell [is:away? {child.him}|{upstairs.him}] what she used to talk about.`, hint: `There's a good deal of it. Some of it's about [is:away? {child.him}|{upstairs.him}].`, does: [new Bond(voice, 'v2_wrong_heard', 12), new Name('honour', 3)], ends: [
          ['is:away', `It takes you until a quarter to eleven. Twice you think that {child.he} has gone.\n\n"I didn't know about her knees," says {child}.`],
          `It takes you until ten. "In my shoes?" says {upstairs}. "She never said." You can hear {upstairs.him} sit down.`,
        ] },
        stone: { say: `Ask who's paying for the stone.`, cost: 'stone', booked: 'a stone', hint: `It'd have to be explained to people, and you couldn't explain it.`, does: [new Bond(voice, 'v2_wrong_stone', 14), new Name('generosity', 4)], ends: `Nobody is. You say that you will, and the man asks what it ought to say, and you take two days over it. It's got her name on it, and the years, and under that it says "Nine o'clock". People think that it's when she died.` },
        wrong: { say: `"I'm afraid you've got the wrong number."`, if: (s) => !knew(s) && !onStairs(s), hint: `Nobody could say that it wasn't true. There'd be nothing to explain.`, does: [new Name('honour', -2)], ends: `"I'm sorry," says [is:away? {child}|{upstairs}], and rings off.` },
      },
    },
  },
  memories: {
    v2_wrong_vouched: '{you} rang up an old woman in {yr} to ask where {who} had been, and it was true.',
    v2_wrong_ate: '{who} came about {your} telephone in {yr}, when there was nothing the matter with it, and stayed to supper.',
    v2_wrong_cap: '{who} took a cap off in {your} kitchen in {yr}, and said who it was that {you} had been talking to.',
    v2_wrong_jug: '{who} left some money under {your} telephone in {yr}. {you} has still got it, in a jug.',
    v2_wrong_bucket: '{who} was at the cemetery gate one Sunday in {yr}, and carried the bucket.',
    v2_wrong_call: '{who} gave up a telephone call in {yr}, so that {you} could have it.',
    v2_wrong_drive: '{who} drove {you} up to the prison in {yr}, with a cake.',
    v2_wrong_told: '{who} was asked in {yr} not to tell {your} mother where {you} was, and went and fetched her.',
    v2_wrong_make: '{who} went to see somebody\'s child in {yr} about ringing up at nine o\'clock.',
    v2_wrong_back: '{who} gave {you} {your} old number back in {yr}, and {you} answers it now.',
    v2_wrong_came: 'One night in {yr} {you} couldn\'t get to the telephone, and {who} came to see why.',
    v2_wrong_floor: '{you} was on the kitchen floor all night in {yr}, and {who} was at the cards.',
    v2_wrong_eaten: '{you} rang a wrong number in {yr}, and {who} asked {you} if {you} had eaten.',
    v2_wrong_heard: '{who} told {you} in {yr} what an old woman used to say at nine o\'clock.',
    v2_wrong_stone: '{who} paid for an old woman\'s stone in {yr}, and couldn\'t say why.',
  },
  after: (s) => (s.holds(said('nine:off')) || s.holds(said('son:stop')) ? undefined
    : s.holds(said('book')) ? 'An old woman used to ring {you} up at nine every night, and it was a wrong number, and when she died they found that she had written it down as one.'
      : s.holds(said('quiet:go')) || s.holds(said('quiet:ask')) ? 'An old woman used to ring {you} up at nine every night, by mistake, and the night that she didn\'t {you.he} went round there and found her on the floor.'
        : 'An old woman used to ring {you} up at nine every night to ask if {you.he} had eaten, and it was a wrong number, and they both knew it.'),
});
