// The winter pour. An apartment house has to be finished by Easter, and it's nineteen degrees. Concrete that's poured in a frost doesn't set:
// it only looks as if it has. He can pour it, or refuse in writing, or refuse and mention it to a friend who's desperate. Three winters later
// there's a crack that takes three matches, and then a night when nine hundred families have to be got down the stairs. What's left after
// that is a paper in his drawer, which was right, and which hangs somebody he's fond of. The man who swears that there was never any letter
// can't hear a mistake without putting it right, and has been doing it since the first page.
import { Bond, Dread, Esteem, Health, Heat, Learns, Name, Owes, Result, Slight, Standing, Wound, Written, type Does } from '../../../cards/results';
import '../../../cards/family/card';
import type { Stage } from '../../../cards/stage';
import { dateOf, dayOf } from '../../../calendar';
import { director, SubDirector, type Cast } from '../../../director';
import { Close, RING } from '../../../directors/close';
import { Later, NotePart, PersonPart, SumPart } from '../../../directors/parts';
import { asked } from '../../../scenekit';
import { seatsOf } from '../../../seats';
import { befell, destroy, makeThing, thing } from '../../../things';
import { age, has, isAlive, loyalty, type Ctx } from '../../../world';
import { free, me, pay, type World } from '../../kit';
import { addPay } from '../../openly';
import { arrival, by, kinFeel, notIn, stranger, sum } from '../cast';
import { Marks, pastOf, runOf, Story, Then } from '../kit';
import { Dies, Earns, Jailed, marks, Noise, Talk } from '../results';

// ---------------------------------------------------------------- it's about the cold, so it keeps to the winter

const nextOf = (w: World, wait: number, month: number, date: number) => { const { y } = dateOf(w.day); return [0, 1, 2, 3].map((n) => dayOf(y + n, month, date)).find((d) => d >= w.day + wait) ?? w.day + wait; };
/** The next chapter, in the next such month that is at least `wait` days off. */
class Till extends Result {
  constructor(readonly chapter: string, readonly wait: number, readonly month: number, readonly from: number, readonly to: number) { super(); }
  run(s: Stage) { const r = runOf(s.w, s.x.run); if (r) { r.next = this.chapter; r.day = nextOf(s.w, this.wait, this.month, s.rng.int(this.from, this.to)); } }
}
/** It can be thought of in any month, and it begins in January or February. */
class Winter extends Story {
  open(c: Ctx, x: Cast): boolean {
    const { m, d } = dateOf(c.w.day), wait = Number(x.wait ?? 0), cold = (m === 0 && d > 5) || (m === 1 && d < 20);
    return super.open(c, { ...x, wait: cold ? wait : nextOf(c.w, wait, 0, c.rng.int(8, 30)) - c.w.day });
  }
}

// ---------------------------------------------------------------- what an answer needs to know

type Is = (s: Stage) => boolean;
const is = (k: string, ...v: string[]): Is => (s) => v.includes(String(s.x[k]));
const here = (k: string): Is => (s) => free(s.w, s.p(k));
const all = (...ws: Is[]): Is => (s) => ws.every((f) => f(s));
const not = (f: Is): Is => (s) => !f(s);
const did = is('poured', 'did'), mended = is('now', 'mend'), bought = is('now', 'bought');
/** The paper that's in his own drawer, and nobody else's. */
const holds: Is = (s) => { const t = thing(s.w, s.x.paper); return !!t && t.gone === undefined && t.owner === s.you.id; };
/** A friend who'd stand up by himself: because he's been told to, or because of what he's like. */
const upright: Is = (s) => { const p = s.p('friend'); return !!p && (!!s.x.ready || ['honest', 'standup', 'just', 'devout'].some((t) => has(p, t)) || loyalty(s.w, p.id, s.you.id) > 60); };

const paper = (kind: string, name: string, text: (s: Stage) => string): Does => (s) => { const t = makeThing(s.w, kind, name, { owner: s.you, text: text(s) }); new Marks('paper', () => t.id).run(s); };
const burns = (text: string): Does => (s) => { const t = thing(s.w, s.x.paper); if (t) destroy(s.w, t, text); };
const passes = (text: string, to?: string): Does => (s) => { const t = thing(s.w, s.x.paper); if (t) befell(s.w, t, text, to ? s.p(to) : undefined); };
/** He gets him sent for, if he has gone somewhere, and then he goes to prison. */
const away = (who: string, years: number, crime: string): Does => (s) => { const p = s.p(who); if (p?.away) p.away = undefined; new Jailed(who, years, crime).run(s); };
/** Who's about tonight, for the words: the friend, and the relative, if they're still up there. */
const about: Does[] = [new Marks('here', (s) => (here('friend')(s) ? 'yes' : 'no')), new Marks('in', (s) => (s.x.moved !== 'yes' && here('family')(s) ? 'yes' : 'no'))];
const nameOf = (s: Stage, k: string) => { const p = s.p(k); return p ? `${p.first} ${p.last}` : 'Somebody'; };
/** What somebody in his place would be paid. What he has in his pocket has nothing to do with it. */
const paid = (n: number) => new SumPart(({ w }) => asked(w, me(w), n));
/** Whoever is still inside, when he has done what he could. */
const left = (who: string, where: string): Does[] => [new Marks('left', who), new Marks('where', where)];
const lateBy = (n: number) => (s: Stage) => (s.x.late === 'yes' ? -n : 0);
const chance = (k: Parameters<typeof by>[0], base: number, top = 0.9) => (s: Stage) => by(k, base, top)(s) + lateBy(0.12)(s);

/** The people at the back of the inquiry, by how he got them down the stairs. */
const CROWD: Record<string, string> = {
  gas: 'The people at the back are in other people\'s coats, because they were told to leave their own. They haven\'t made up their minds about you.',
  prize: 'The people at the back have still got the hats that they came down in. One of them has asked you when it\'ll be paid.',
  truth: 'The people at the back moved up when you came in, so that you could sit down.',
  him: 'The people at the back have saved somebody a seat, with a birdcage on it.',
};

// ---------------------------------------------------------------- the cheques, which come every month

const YEARS = { contract: 6, past: 20 };
const cheques = (w: World) => { const x = pastOf(w, 'v2_pour'), k = x?.said.some((q) => /^contract:(take|friend|tell)/.test(q)) ? 'contract' : x?.said.includes('past:build') ? 'past' : undefined; return x && k && w.day - x.day < YEARS[k] * 365 ? { t: k === 'contract' ? 'Concrete, for the Board of Education' : 'Rent, in Ashgrove', n: Number(x.cast.month ?? 0), since: x.day } : undefined; };
class Board extends SubDirector {
  readonly name = 'the Board of Education\'s cheques';
  ready(c: Ctx) { this.pays(c); return false; }
  alone(c: Ctx) { this.pays(c); }
  private pays({ w }: Ctx) { const x = cheques(w); if (!x) return; const at = (w.player.marks ??= {}), last = Math.max(at.v2_pour_paid ?? 0, x.since), n = Math.floor((w.day - last) / 30); if (n > 0) { at.v2_pour_paid = last + n * 30; pay(w, x.n * n, x.t); } }
}
director.hire(new Board());
addPay((w) => { const x = cheques(w); return x ? [{ t: x.t, n: x.n }] : []; });

const inspector = (c: Ctx, x: Cast): Cast => (free(c.w, c.w.people[Number(x.engineer ?? -1)]) ? {} : { engineer: arrival(c, { role: 'official', ages: [29, 41], sex: 'f' }) });

export const POUR = new Winter('v2_pour', {
  name: 'The winter pour', about: 'An apartment house went up in a hard frost on short concrete, and nine hundred families live in it. It begins in January, whenever it\'s asked for.',
  years: [1945, 1956], rests: 200, first: 'frost',
  cast: {
    owner: new PersonPart({ sex: 'm', life: false, age: [36, 66], roles: ['landlord', 'politician', 'official', 'shopkeeper', 'lawyer'], also: (p, { w }) => stranger(w, p), better: (p) => (p.role === 'landlord' ? 30 : p.role === 'politician' ? 8 : 1) }),
    friend: new Close([RING.friends, RING.siblingsMates, RING.cousins, RING.siblings, RING.matesSiblings, RING.nephews, RING.childrensMates, RING.uncles, RING.men, RING.mates], { sex: 'm', age: [23, 60], also: (p, c, so) => notIn('owner')(p, c, so) && !['boss', 'underboss', 'capo', 'consigliere'].includes(p.rank), better: (p) => (p.wealth < 600 ? 5 : 1) }),
    family: new Close([RING.children, RING.nephews, RING.siblings, RING.cousins, RING.grandchildren, RING.matesNephews, RING.matesSiblings, RING.siblingsMates, RING.childrensMates, RING.friends, RING.men, RING.mates], { age: [19, 56], also: (p, c, so) => notIn('owner', 'friend')(p, c, so) && p.id !== me(c.w).spouse && p.id !== c.w.people[Number(so.friend)]?.spouse, better: (p) => (p.spouse !== undefined ? 6 : 1) + p.children.length }),
    local: new PersonPart({ optional: true, also: (p, { w }) => seatsOf(w).some((q) => q.key === 'building' && q.holder === p.id) }),
  },
  later: {
    engineer: new Later(), old: new PersonPart({ optional: true, life: false, age: [64, 88], also: (p, c, so) => stranger(c.w, p) && notIn('owner', 'friend', 'family', 'local')(p, c, so) }),
    fee: paid(4400), frost: paid(130), mend: sum(4400), block: sum(2200), small: sum(140), month: paid(420),
    young: new NotePart(({ w }, so) => (w.people[Number(so.friend)]?.children.some((k) => isAlive(w.people[k]) && age(w, w.people[k]) < 14) ? 'yes' : 'no')),
    nobody: new NotePart(() => 'There was nobody in any of them.'), crowd: new NotePart((_c, so) => CROWD[String(so.told)] ?? 'Nobody at the back has taken a coat off.'),
  },
  doors: {
    sunday: (s) => (here('friend')(s) ? 'sunday' : 'stair'),
    carry: (s) => (mended(s) ? 'stood' : here('friend')(s) || (s.x.moved !== 'yes' && here('family')(s)) ? 'carry' : 'light'),
  },
  chapters: {
    frost: {
      stamp: 'NINETEEN DEGREES', art: 'crane', mood: 'plain', size: 0.6, dated: false, with: ['owner', 'friend'],
      title: 'It looks just the same',
      words: [
        [({ w }) => dateOf(w.day).y < 1950, `It hasn't been above freezing for nine days. {owner.name} has come to see you in a coat with a fur collar, and on the way in he put your clock right. It was four minutes slow.\n\nHe's building in Ashgrove: twelve floors, six staircases, nine hundred flats. A thousand families have put their names down. They came home from the war and got married, and they're in their mothers' front rooms with a baby in a drawer. He has promised them Easter. [local? {local.name}, who has Local 30, says that you're the one to see about men and trucks.|They tell him at Local 30 that you're the one to see about men and trucks.] There's {fee} in it for you, and the walls have to be poured this week.\n\nAnybody who has carried a hod could tell him. Concrete doesn't set in a frost. It freezes, and it looks just the same. {friend.name} is at your kitchen table and has heard all of it. He's your {friend.kin}. He has put everything that he had into two trucks and a mixer, and they haven't moved since October.`],
        `It hasn't been above freezing for nine days. {owner.name} has come to see you in a coat with a fur collar, and on the way in he put your clock right. It was four minutes slow.\n\nHe's building in Ashgrove: twelve floors, six staircases, nine hundred flats. A thousand families have put their names down. Some of them have been in Army huts beside the airfield since the war, with a stove in the middle and a blanket for a wall. He has promised them Easter. [local? {local.name}, who has Local 30, says that you're the one to see about men and trucks.|They tell him at Local 30 that you're the one to see about men and trucks.] There's {fee} in it for you, and the walls have to be poured this week.\n\nAnybody who has carried a hod could tell him. Concrete doesn't set in a frost. It freezes, and it looks just the same. {friend.name} is at your kitchen table and has heard all of it. He's your {friend.kin}. He has put everything that he had into two trucks and a mixer, and they haven't moved since October.`,
      ],
      answers: {
        pour: {
          say: `"They'll be in by Easter."`, hint: `{fee}, and {frost} more for every day that it stays under freezing. {friend} would run the yard for you.`,
          does: [new Marks('poured', 'did'), new Earns('fee', 1, 'walls, in Ashgrove'), new Earns('frost', 9, 'nine days\' frost'), new Bond('friend', 'v2_pour_yard', 16), new Learns('friend', 'discretion', 1), paper('v2_pour_envelope', 'An envelope with "Nine days\' frost" on it', (s) => `${nameOf(s, 'owner')} sent it round with the bonus in it, and wrote on the front what the bonus was for.`), new Then('orange', [560, 680])],
          ends: `{friend} asked you on the first morning if they shouldn't wait, and you told him to pour. So he wrote down the temperature and signed it, because somebody has to, and he did that every morning. {owner.last} sent the extra money round in an envelope. He'd written what it was for on the front: "Nine days' frost." He has beautiful handwriting. You put the envelope in a drawer.`,
        },
        refuse: {
          say: `Say no, and write him a letter to say why.`, hint: `He'd have it in writing, and so would you. It wouldn't stop him.`,
          does: [new Marks('poured', 'refused'), new Name('honour', 4), new Slight('owner', 'v2_pour_no', 6), paper('v2_pour_letter', 'The carbon of a letter about concrete', (s) => `To ${nameOf(s, 'owner')}, in a hard frost: it will look like concrete for about three winters. The last line of it says that ${nameOf(s, 'friend')} has been told the same.`), new Then('orange', [560, 680])],
          ends: `"It'll look like concrete for about three winters," you wrote. You put in what the frost does, and where it would go first, and at the end you put: "{friend.name} has asked me, and I've told him the same." You kept the carbon. {friend} read it over your shoulder and said that it was very well put. On Monday both his trucks were in Ashgrove. [young:yes? By the Friday his children had shoes.|By the Friday he'd paid the grocer.]`,
        },
        pass: {
          say: `"I won't. But {friend} could do with the work."`, hint: `It'd save him. He'd ask you if it was all right, and you'd have to say something.`,
          does: [new Marks('poured', 'passed'), new Owes('friend', 'v2_pour_passed', 22), new Name('generosity', 3), paper('v2_pour_letter', 'The carbon of a letter about concrete', (s) => `To ${nameOf(s, 'owner')}, in a hard frost: I won't pour in this, and nor should you. The last line of it says: "If you must, ${nameOf(s, 'friend')} needs the work."`), new Then('orange', [560, 680])],
          ends: `You put it in a letter, to be correct, and you kept the carbon. "I won't pour in this, and nor should you," it says. "If you must, {friend.name} needs the work." {friend} asked you on the stairs if it would hold. You said that he should ask somebody who knew about it. "I'm asking you," he said, and then he kissed you, and went to see if the trucks would start.`,
        },
      },
    },

    orange: {
      stamp: 'SUNDAY LUNCH', art: 'table', mood: 'warm', size: 0.4, with: ['family'], broken: 'matchbox',
      title: 'The orange always wins',
      words: [
        [did, `{owner.last} sent you a key with a ribbon on it, for anybody that you liked, and you gave it to {family.name}, your {family.kin}. So here you are at lunch, on the fourth floor of {owner.last} Court, by the east stairs. There's veal. There's a bath, and you've been shown it twice.\n\nAfter the fruit they play the game. {family.He} puts an orange down by the kitchen door and takes {family.his} hand away. It rolls across the floor all by itself and stops under the window, and everybody claps. Children come from other floors to see it. When {family.he} moved in, you could count to twelve before it got there. It's down to seven.\n\nThe kitchen door has stuck since the spring. {family} has planed it three times. New buildings are like new shoes, {family.he} says. You have to let them give.`],
        `There were a thousand names on the list, and {friend} got {family.name} to the top of it. He wanted to do something for you, he said. {family.He}'s your {family.kin}, and so here you are at lunch, on the fourth floor of {owner.last} Court, by the east stairs. There's veal. There's a bath, and you've been shown it twice.\n\nAfter the fruit they play the game. {family.He} puts an orange down by the kitchen door and takes {family.his} hand away. It rolls across the floor all by itself and stops under the window, and everybody claps. Children come from other floors to see it. When {family.he} moved in, you could count to twelve before it got there. It's down to seven.\n\nThe kitchen door has stuck since the spring. {family} has planed it three times. New buildings are like new shoes, {family.he} says. You have to let them give.`,
      ],
      answers: {
        cellar: { say: `Say that you want some air, and go down to the cellar.`, hint: `You'd want to see what's under that window. It goes by your acumen.`, goes: [
          { odds: by('acumen', 0.25), does: [new Marks('found', 'yes'), new Learns('you', 'acumen', 0.6), new Till('matchbox', 330, 10, 4, 24)], ends: `It's behind the boiler, in the east wall, as long as a man and as thin as a hair. You tried it with a match, and the match wouldn't go in. You counted the floors up from it on your fingers, and got to the kitchen. When you came back up they'd kept you some cake.` },
          { does: [new Till('matchbox', 330, 10, 4, 24)], ends: `The janitor was so pleased to have a visitor that he showed you the boiler from both sides. He's got a photograph of the one that he had before. By the time that you'd got away from him they'd washed up.` },
        ] },
        plane: { say: `Take your jacket off, and plane the door.`, hint: `It'd shut, for now. {family} would be so pleased.`, does: [new Bond('family', 'v2_pour_door', 10), new Till('matchbox', 330, 10, 4, 24)], ends: `You took off as much as you'd take off a cheese, and it shut with one finger. Everybody had a turn at shutting it. {family} rang you on the Thursday to say that it was sticking again, and that you weren't to worry.` },
        near: { say: `"Wouldn't you rather live nearer to us?"`, hint: `{family.He}'d want to know why, and you'd have to have a reason.`, does: [new Slight('family', 'v2_pour_nearer', 4), new Marks('asked', 'yes'), new Till('matchbox', 330, 10, 4, 24)], ends: `"With a bath?" said {family}. You said that there was the river. Nobody laughed. {family.He} asked if it was the veal.` },
      },
    },

    matchbox: {
      stamp: 'AFTER HOURS', art: 'door', mood: 'tense', size: 0.6, brings: inspector, with: ['engineer'],
      title: 'Three matches',
      words: [
        [did, `Her name is {engineer.name}, and she inspects buildings for the city. They gave her Ashgrove because it's all new, and she couldn't do any harm there. She has put a matchbox on your table.\n\nThere's a crack behind the boiler at {owner.last} Court. [found:yes? You couldn't get one match into it. |]In September she got one match in, and last month two, and now it's three. If there's a weight of snow this winter, she says, she'd like to be somewhere else, and so should nine hundred families. She has written to her office about it four times. Her office plays cards with {owner.last}.\n\n[family? She has a list of the tenants by the east stairs. {family.name} is on it. |]"It was your concrete," she says. "So either you don't know, or you do."`],
        `Her name is {engineer.name}, and she inspects buildings for the city. They gave her Ashgrove because it's all new, and she couldn't do any harm there. She has put a matchbox on your table.\n\nThere's a crack behind the boiler at {owner.last} Court. [found:yes? You couldn't get one match into it. |]In September she got one match in, and last month two, and now it's three. If there's a weight of snow this winter, she says, she'd like to be somewhere else, and so should nine hundred families. She has written to her office about it four times. Her office plays cards with {owner.last}.\n\nShe has been to every yard in the city to ask who was offered that job. Eleven of them were sorry to have missed it. One person said no, and she'd like to know what you knew. She'd also like to know who said yes. The file has got a coffee cup standing where the name should be.`,
      ],
      answers: {
        mend: { say: `"I'll have it mended. Nobody's to know, and that means your office."`, cost: 'mend', booked: 'steel, and somebody to keep quiet about it', hint: `It'd be steel, put in at night, from the cellar. You'd never be able to tell anybody what you'd spent it on.`, does: [new Marks('now', 'mend'), new Esteem('engineer', 'v2_pour_mended', 22), new Till('sunday', 24, 11, 6, 18)], ends: `The janitor has been told that it's the drains. The steel goes in through the coal hole after midnight. She has drawn it for you herself, on the back of a form that says that there's nothing the matter.` },
        name: { if: not(did), say: `"It was {friend.name}."`, hint: `There'd be a hearing. He'd hear who had said it.`, does: [new Marks('now', 'named'), new Slight('friend', 'v2_pour_named', 14), new Esteem('engineer', 'v2_pour_named', 6), new Till('sunday', 24, 11, 6, 18)], ends: `She asked how you spelt it. The Department has written to {owner.last}, and he has sent the letter back with the grammar corrected, by way of his lawyer. There'll be a hearing in March. "March," said {engineer}, and she took one match out of the box and put it in her pocket.` },
        own: { if: did, say: `"I know. I'll say so to anybody you like."`, hint: `There'd be a hearing. You'd be the one that they were hearing about.`, does: [new Marks('now', 'named'), new Name('honour', 6), new Heat(4), new Esteem('engineer', 'v2_pour_owned', 18), new Till('sunday', 24, 11, 6, 18)], ends: `She had to look for a pencil. She'd come with three more pages of questions. The Department has written to {owner.last}, and he has sent the letter back with the grammar corrected, by way of his lawyer. There'll be a hearing in March. "March," said {engineer}, and she took one match out of the box and put it in her pocket.` },
        buy: { say: `Thank her, and go and buy the building.`, cost: 'block', booked: 'nine hundred flats, as they stand', hint: `{owner.last} would let it go for next to nothing, if somebody showed him a matchbox. You'd be the landlord by Christmas.`, does: [new Marks('now', 'bought'), new Dread('owner', 'v2_pour_bought', 10), new Name('cunning', 5), new Slight('engineer', 'v2_pour_bought', 12), new Till('sunday', 24, 11, 6, 18)], ends: `You put the matchbox on {owner.last}'s desk, and didn't explain it. He moved it so that it was straight. {block}, he said, and what he owes the bank, and you'd have to keep the name. He read the contract through, and put a comma in, and signed it. You'll empty the place in the spring, a staircase at a time. The ground's worth more than that with nothing on it.` },
        move: { if: here('family'), say: `Get {family} out of there, and don't say anything else.`, cost: 'small', booked: 'a van, and a month\'s rent', hint: `There are eight hundred and ninety-nine other families, and you wouldn't be telling them.`, does: [new Marks('moved', 'yes'), new Marks('now', 'quiet'), new Slight('engineer', 'v2_pour_moved', 10), new Till('sunday', 24, 11, 6, 18)], ends: `You told {family.him} that it was the damp. [asked:yes? "You've never liked that flat," {family.he} said. |]{family.He} cried about the bath. {family.He} says that it seems a shame to leave the place empty, with so many people looking, and that {family.he}'ll think of somebody.` },
        shoes: { say: `"New buildings are like new shoes."`, hint: `You might be right. It hasn't fallen down yet.`, does: [new Marks('now', 'quiet'), new Slight('engineer', 'v2_pour_shoes', 14), new Till('sunday', 24, 11, 6, 18)], ends: `"Are they," she said. She buttoned her coat up to the neck. She has left you the matchbox. There are forty-seven in it, and she says that'll do you until the spring.` },
      },
    },

    // ---------------------------------------------------------------- him
    sunday: {
      stamp: 'ROUND THE OUTSIDE', art: 'street', mood: 'plain', size: 0.5, with: ['friend'], broken: 'stair',
      title: 'He goes there on Sundays',
      words: [
        [mended, `There are two lamps and a stove in the cellar of {owner.last} Court, and {friend} is on his back under the east wall with a spanner. You went to him with the drawing because you needed somebody who'd do it at night and never mention it. He looked at it and said, "Is that all?" He'd thought that it would want twice as much. He has been coming here every Sunday since the first thaw, to put his hand on the wall.\n\nHe won't take any wages. He's got a thermometer in his top pocket.\n\n[poured:did? "I signed your sheets," he says, from underneath. "Every morning, the temperature and my name. If anybody ever asks, that's all that there is."|"That letter of yours," he says, from underneath. "The one with me in it. Have you still got it?"]`],
        [all(did, is('now', 'named')), `{friend} goes out there on Sundays. He has done it every week since the first thaw, and hadn't told anybody. This week he has asked if you'd like to come. He walks round {owner.last} Court in his good hat with one hand on the wall, all the way, as you'd walk round a horse. The children think that he's the landlord. At the east corner he goes down the steps to the boiler and takes out a box of matches.\n\n"Four," he says. "She isn't getting the angle."\n\nHe's heard that you told her it was yours. He's been thinking about that, he says. "I asked you if we should wait. I signed the sheets, though. Nineteen degrees, and my name. Nine of them. It's me that they'll find, when they look."`],
        [did, `{friend} goes out there on Sundays. He has done it every week since the first thaw, and hadn't told anybody. This week he has asked if you'd like to come. He walks round {owner.last} Court in his good hat with one hand on the wall, all the way, as you'd walk round a horse. The children think that he's the landlord. At the east corner he goes down the steps to the boiler and takes out a box of matches.\n\n"Four," he says. "She isn't getting the angle."\n\nThen he looks for the lid for some time. "I asked you if we should wait," he says. "I signed the sheets. Nineteen degrees, and my name. Nine of them. What did you sign?"\n\nYou didn't sign anything. [now:bought? You've signed for the building, though, since Tuesday. "So I'm working for you again," he says.|]`],
        [is('now', 'named'), `{friend} goes out there on Sundays. He has done it every week since the first thaw, and hadn't told anybody. This week he has asked if you'd like to come. He walks round {owner.last} Court in his good hat with one hand on the wall, all the way, as you'd walk round a horse. The children think that he's the landlord. At the east corner he goes down the steps to the boiler and takes out a box of matches.\n\n"Four," he says. "She isn't getting the angle."\n\nHe knows that it was you who told her. The Department's letter came on Tuesday, with his name in it, spelt right. "I'd have told her myself," he says. "Nobody asked me." Then he asks what became of the letter that you wrote. The one with him in the last line.`],
        `{friend} goes out there on Sundays. He has done it every week since the first thaw, and hadn't told anybody. This week he has asked if you'd like to come. He walks round {owner.last} Court in his good hat with one hand on the wall, all the way, as you'd walk round a horse. The children think that he's the landlord. At the east corner he goes down the steps to the boiler and takes out a box of matches.\n\n"Four," he says. "She isn't getting the angle."\n\nIt was he who poured it. You've never spoken about it, either of you. He looks for the lid of the box for some time. [now:bought? "You're the landlord now," he says. |]"What became of that letter? The one with me in the last line."`,
      ],
      answers: {
        give: { if: all(not(did), holds), say: `Fetch it, and give it to him.`, hint: `There's only the one. He might do anything with it.`, does: [new Marks('gave', 'yes'), passes('It was given to the one whose name is in the last line.', 'friend'), new Owes('friend', 'v2_pour_letter', 26), new Till('stair', 26, 1, 1, 22)], ends: `He read it under the lamp, with his lips moving. "It's very well put," he said. He'd said the same the first time. He folded it up small, and it went inside the band of his hat.` },
        drawer: { if: all(not(did), holds), say: `"It's in a drawer."`, hint: `He'd know where he stood. He'd have to go on standing there.`, does: [new Dread('friend', 'v2_pour_drawer', 12), new Slight('friend', 'v2_pour_drawer', 8), new Till('stair', 26, 1, 1, 22)], ends: [[mended, `"That's right," he said. "You'd want to keep a thing like that." He asked you for the big spanner, and he didn't say anything else until it was light.`], `"That's right," he said. "You'd want to keep a thing like that." He did the rest of the way round without touching anything.`] },
        mine: { if: did, say: `"Burn the sheets. It was my concrete."`, hint: `Then there'd be nothing with his name on it, and people would have to ask somebody else.`, does: [new Bond('friend', 'v2_pour_mine', 28), new Name('honour', 3), new Till('stair', 26, 1, 1, 22)], ends: [[mended, `He said that he couldn't, because they were in a file at the Department, and he'd looked. But he came out from under the wall, and wiped his hand on his shirt, and shook yours. He'd never done that before.`], `He said that he couldn't, because they were in a file at the Department, and he'd looked. But he bought you a coffee from the man at the gate, and stood and watched you drink it.`] },
        nobody: { if: all(did, not(is('now', 'named'))), say: `"Nobody's going to ask."`, hint: `It's what he'd like to hear. He'd know that you'd noticed.`, does: [new Slight('friend', 'v2_pour_nobody', 12), new Till('stair', 26, 1, 1, 22)], ends: `"No," he said. He asked you what the time was, and you told him, and he took his own watch out and wrote it down on the matchbox. He does that now, he says. He writes things down.` },
        go: { if: not(mended), say: `"Go to the Department and tell them, before they ask you."`, hint: `It'd go easier for him. He's been putting it off for three years. It goes by your presence.`, goes: [
          { odds: by('presence', 0.3), does: [new Marks('ready', 'form'), new Esteem('friend', 'v2_pour_went', 10), new Learns('friend', 'nerve', 1), new Till('stair', 26, 1, 1, 22)], ends: `He went on the Monday, in the hat. They gave him a form. There wasn't a box on it for what he wanted to say, so he wrote it round the edge. They've told him that somebody will be in touch.` },
          { does: [new Slight('friend', 'v2_pour_went', 5), new Till('stair', 26, 1, 1, 22)], ends: `He said that he'd go on Monday. He got as far as the steps, and there was a queue, and it was cold. He'd been told that the mornings were better.` },
        ] },
        far: { if: not(mended), say: `"There's plenty of work in Ohio. Go this week."`, cost: 'small', booked: 'a railway ticket, one way', hint: `He'd be out of it. If anybody had to be blamed, he wouldn't be here to mind.`, does: [new Bond('friend', 'v2_pour_ohio', 12), (s) => { const p = s.p('friend'); if (p) p.away = { since: s.w.day, until: s.w.day + s.rng.int(500, 800), why: 'work', where: 'Ohio' }; }, new Till('stair', 26, 1, 1, 22)], ends: `He was on the train by Wednesday. There's been a card. He's putting up a dairy, and it's a mild winter there, he says, but he's making them wait. On the back he'd drawn the east wall, from memory, with an arrow.` },
      },
    },

    // ---------------------------------------------------------------- one night
    stair: {
      stamp: 'TEN PAST TWO IN THE MORNING', art: 'telephone', mood: 'dark', size: 0.9, dated: false, brings: inspector, meets: ['old'], opens: about,
      title: 'Like somebody putting down a piano',
      words: [
        [mended, `It has snowed since Thursday, and it's {engineer} on the telephone. There's been a noise in the east stairwell at {owner.last} Court. She says that it was like somebody putting down a piano.\n\nBy three o'clock you're standing in the yard with her. The steel has been in for a month. [here:yes? {friend} is down there now, going from bolt to bolt with a lamp, and says that every one of them is as tight as when he left it. |]It ought to hold, says {engineer}. You ask her what "ought" means, and she says that it's what they teach.\n\nThere are nine hundred families asleep up there. If you get them out, somebody's going to ask why.`],
        `It has snowed since Thursday, and [now:bought? it's your janitor on the telephone. You're the landlord, so he thought that you'd like to know.|it's {engineer} on the telephone.] There's been a noise in the east stairwell at {owner.last} Court. It was like somebody putting down a piano.\n\nBy three o'clock you're standing in the yard with {engineer}, and there's plaster on the snow. She's got five matches in. She gives it until it's light. After that she wouldn't put a cat in it. [here:yes? {friend} is there already, in his good hat, with his hand on the wall.|There's nobody else in the street.]\n\nThere are nine hundred families asleep up there, with six staircases between them. If they run, they'll weigh more than the snow does. If they stop to argue, it'll be light. What do you tell them?`,
      ],
      answers: {
        sleep: { if: mended, say: `Let them sleep. The steel's in.`, hint: `You paid for it, and you know who did the bolts. You'd be up all night yourself.`, does: [new Marks('slept', 'yes'), new Learns('you', 'nerve', 1), new Then('stood', [0, 0])], ends: `You told her that you'd stay. She said that she would as well. The janitor lent you a chair each, and you sat in the cellar with your backs against the wall, so that you'd be the first to know.` },
        truth: { say: `"The building's coming down. Walk."`, hint: `They've a right to hear it. It'd have to be said so quietly that nobody ran. It goes by your presence.`, goes: [
          { odds: by('presence', 0.3), does: [new Marks('told', 'truth'), new Learns('you', 'presence', 1), new Talk(4, 10), new Then('carry', [0, 0])], ends: `You did it from the top, a landing at a time, in the voice that you'd use to ask for the salt. You told them what was wrong and which side to walk on. On the ninth floor somebody asked you if there was time to turn the oven off, and you said yes, and everybody waited.` },
          { does: [new Marks('told', 'truth'), new Marks('late', 'yes'), new Talk(3, 5), new Health('you', -8), new Then('carry', [0, 0])], ends: `You'd done two floors when somebody shouted it down the well. Then they were all on the stairs. You held a landing with your arms out, and they went round you and over you and one of them went through the banister. He only broke his wrist. All the way down there was a sound in the wall like somebody eating toast.` },
        ] },
        gas: { say: `"It's gas. Bring nothing, and don't put a light on."`, hint: `They'd come quietly, in the dark. Everything that they owned would still be up there when it fell.`, does: [new Marks('told', 'gas'), new Name('cunning', 3), new Talk(3, -5), new Then('carry', [0, 0])], ends: `They came down in the dark in their socks, each of them holding on to the belt of the one in front. One man asked if he could go back for his teeth. You told him that he wouldn't need them before breakfast. Nobody ran. They were very good about it, and a good many of them thanked you.` },
        prize: { say: `"Somebody here has won the sweepstake. He's in the yard, counting heads."`, hint: `Nobody's afraid of a man with a cheque. They'd stop to do their hair. It goes by your cunning.`, goes: [
          { odds: by('cunning', 0.3), does: [new Marks('told', 'prize'), new Learns('you', 'cunning', 1), new Name('cunning', 6), new Talk(6, 0), new Then('carry', [0, 0])], ends: `It went up twelve floors faster than you could have carried it. They came down in hats. They came down with the baby in its christening dress and their hands full of tickets, laughing, and not one of them pushed, because who'd want to be seen pushing? The east side was out in eighteen minutes.` },
          { does: [new Marks('told', 'prize'), new Marks('late', 'yes'), new Name('cunning', 1), new Then('carry', [0, 0])], ends: `Half of them came down in hats. The other half said that they'd never bought a ticket, and went back to bed. {engineer} had to go up and knock, floor after floor, and tell them that it was for the electric bill, and then they came down to argue.` },
        ] },
        him: { if: all(here('friend'), not(mended)), say: `Let {friend} tell them. He built it.`, hint: `Nobody would argue with him. He'd be saying it to nine hundred witnesses.`, does: [new Marks('told', 'him'), new Marks('ready', 'doors'), new Esteem('friend', 'v2_pour_doors', 16), new Learns('friend', 'nerve', 2), new Then('carry', [0, 0])], ends: `He took his hat off at every door. "I poured these walls," he said, "and I did it in a frost, and I'm going down now, and I'd like you to come with me." He said it a hundred and fifty times. By the fifth floor they were coming out before he'd knocked. Somebody gave him a birdcage to carry.` },
      },
    },
    carry: {
      stamp: 'TWENTY TO FIVE', art: 'street', mood: 'dark', size: 0.95, dated: false, with: ['old'], broken: 'light', opens: about,
      title: 'She\'s counting them again',
      words: [
        [all(is('here', 'yes'), is('in', 'yes')), `They're out in the yard with blankets on, four thousand of them, and {engineer} is counting them again, because she's three short.\n\n{old.name} is {old.age}, lives on the sixth floor, and won't open the door. {old.He} waited two years for that flat, {old.he} says through the letter box, and {old.he} isn't giving it back.\n\n{family} had got down as far as the yard and has gone back up. It's the wedding photographs. They're on the wardrobe.\n\nAnd {friend} is in the cellar with his back against the east wall. He says that he can feel it going, and that if he moves it'll go quicker.\n\nPlaster's coming down the stairwell like flour. You can get to one of them.`],
        [is('here', 'yes'), `They're out in the yard with blankets on, four thousand of them, and {engineer} is counting them again, because she's two short.\n\n{old.name} is {old.age}, and won't open the door. [moved:yes? {old.He}'s on the fourth floor, in {family}'s old flat. {family} lent it to {old.him}. It was only damp, {family.he}'d been told, and it seemed a shame to waste the bath.|{old.He}'s on the sixth floor. {old.He} waited two years for that flat.] {old.He} says through the letter box that {old.he} isn't giving it back.\n\nAnd {friend} is in the cellar with his back against the east wall. He says that he can feel it going, and that if he moves it'll go quicker.\n\nPlaster's coming down the stairwell like flour. You can get to one of them.`],
        `They're out in the yard with blankets on, four thousand of them, and {engineer} is counting them again, because she's two short.\n\n{old.name} is {old.age}, lives on the sixth floor, and won't open the door. {old.He} waited two years for that flat, {old.he} says through the letter box, and {old.he} isn't giving it back.\n\nAnd {family} had got down as far as the yard and has gone back up. It's the wedding photographs. They're on the wardrobe.\n\nPlaster's coming down the stairwell like flour. You can get to one of them.`,
      ],
      answers: {
        old: { say: `Go up for {old}.`, hint: `You'd have to talk {old.him} out or carry {old.him}.[here:yes? {friend} would be by himself with that wall.|]`, does: [new Owes('old', 'v2_pour_carried', 30), new Marks('oldout', 'yes'), ...left('friend', 'cellar'), new Then('light', [0, 0])], ends: `You told {old.him} through the letter box that you'd come about the noise, and {old.he} said that it was about time, and opened the door to tell you about it. You brought {old.him} down on your back. {old.He} complained about the people on the seventh floor the whole way. [in:yes? You met {family} on the second landing, with the photographs.|]` },
        family: { if: is('in', 'yes'), say: `Go up for {family}.`, hint: `{family.He}'s your {family.kin}. Nobody would need it explained.`, does: [new Bond('family', 'v2_pour_fetched', 24), ...left('old', 'chair'), (s) => { if (here('friend')(s)) { const p = s.p('friend')!; p.skills.nerve = Math.min(20, p.skills.nerve + 0.5); } }, new Then('light', [0, 0])], ends: `{family.He} was standing on a kitchen chair. {family.He} had found the photographs, and was looking for the good scissors. The orange had been left on the floor by the door, and it wasn't there any more. You didn't let {family.him} look for it. [here:yes? When you got down, {friend} was in the yard. {engineer} had told him that he was blocking the cellar steps, and he'd said sorry, and moved.|]` },
        friend: { if: here('friend'), say: `Go down for {friend}.`, hint: `He's been wanting something to fall on him for three years.`, does: [new Bond('friend', 'v2_pour_fetched', 26), ...left('old', 'chair'), new Then('light', [0, 0])], ends: `"I'm holding it," he said. You put your own back against the wall beside him, and asked him which part he was holding. He thought about it. He's a man of nine or ten stone. After a bit he started to laugh, and you got him up the steps while he was still doing it. [in:yes? {family} was in the yard, with the photographs.|]` },
        send: { if: here('friend'), say: `Send {friend} up for {old}, and hold the yard yourself.`, hint: `He'd get {old.him} out. He wouldn't be thinking about how he got out himself.`, does: [new Marks('oldout', 'yes'), new Owes('old', 'v2_pour_gap', 24, 'friend'), new Name('menace', 1), ...left('friend', 'landing'), new Then('light', [0, 0])], ends: `He was gone before you'd finished saying it. He had {old.him} down as far as the second landing when the stair moved, and he passed {old.him} across to you over the gap, feet first, with {old.his} handbag of papers[in:yes? , and {family} jumped after them with the photographs|]. Then there was more gap than there had been.` },
      },
    },
    light: {
      stamp: 'TEN TO SIX', art: 'crane', mood: 'dark', size: 1, dated: false,
      opens: [(s) => { if (!s.x.left || !s.there(String(s.x.left))) for (const d of left('old', 'chair')) (d as Result).run(s); }], with: ['old', 'engineer'],
      title: 'There\'s one light on',
      words: [
        [is('where', 'cellar'), `Everybody's out but one. The only light in the place is in the cellar, on the east side, where {friend} is sitting with his back against the wall and his hat on his knees. He won't come up. "If I let go of it," he says, "it'll come down."\n\nHe isn't holding anything. It's twelve floors, and he's a man in a wet coat. {engineer} has been to the top of the steps, and says that you could put your arm through that crack now, and that nobody else is to go in there. She says it to you, and she's got you by the sleeve.\n\nThe snow has stopped. Four thousand people have gone quiet, to listen.`],
        [is('where', 'landing'), `Everybody's out but one. {friend} is on the second landing with a lamp. The stairs below him have gone, and the stairs above him are leaning out, and he's having a look at the wall. "You can see where we stopped for lunch," he says. He sounds interested.\n\nIt's twelve feet down to where you are, onto stone. {engineer} says that nobody else is to go in there. She says it to you, and she's got you by the sleeve.\n\nThe snow has stopped. Four thousand people have gone quiet, to listen.`],
        `Everybody's out but one. There's one light on, [moved:yes? on the fourth floor|on the sixth floor], and {old.name} is sitting in it, in {old.his} good chair, with {old.his} hat on. {old.He} told {engineer} that {old.he}'d waited two years, and that the last landlord who'd wanted {old.him} out had said there were rats.\n\nThe stairs have come away from the wall by the width of a hand, and you can see the snow through it. {engineer} says that nobody else is to go in there. She says it to you, and she's got you by the sleeve.\n\nThe snow has stopped. Four thousand people have gone quiet, to listen.`,
      ],
      answers: {
        in: { say: `Take her hand off your sleeve, and go in.`, hint: `[late:yes? You're tired, and it's late, and the wall's talking.|There's just about time, if you don't stop to think.] It goes by your nerve.`, goes: [
          { when: is('left', 'friend'), odds: chance('nerve', 0.3), does: [new Owes('friend', 'v2_pour_came_in', 40), new Name('honour', 8), new Learns('you', 'nerve', 1), new Talk(8, 8), new Then('inquiry', [36, 60])], ends: `[where:cellar? You didn't argue with him. You sat down against the wall next to him and said that you'd hold it, and he could go and get some coffee, and come back. He's a polite man. He went.|You stood underneath and told him to jump, and he said that he'd hurt you, and you said that he'd been doing it for years.] It went at four minutes past six. You were both in the yard, and he was still brushing down his hat.` },
          { when: is('left', 'friend'), does: [new Owes('friend', 'v2_pour_came_in', 40), new Name('honour', 8), new Health('you', -30), new Health('friend', -20), new Talk(8, 8), new Then('inquiry', [44, 66])], ends: `It went at four minutes past six, and you were in the doorway with him under one arm. You remember the noise, and then being very annoyed about your shoes. They got you both out by the feet. {friend} has a broken collarbone. You've got a plate in your knee, and it can tell when it's going to rain.` },
          { odds: chance('nerve', 0.3), does: [new Owes('old', 'v2_pour_carried', 34), new Name('honour', 8), new Learns('you', 'nerve', 1), new Talk(8, 8), new Then('inquiry', [36, 60])], ends: `{old.He} wouldn't leave without the chair, so you brought the chair. You came down backwards with {old.him} in it, and {old.he} told you when to turn. It went at four minutes past six. {old.He} watched it from the chair, in the yard, and then {old.he} asked you who was going to pay for the hat.` },
          { does: [new Owes('old', 'v2_pour_carried', 34), new Name('honour', 8), new Health('you', -30), new Health('old', -10), new Talk(8, 8), new Then('inquiry', [44, 66])], ends: `It went at four minutes past six, and you were in the doorway with {old.him} over your shoulder. You remember the noise, and then being very annoyed about your shoes. They got you out by the feet. {old} hasn't a scratch. You've got a plate in your knee, and it can tell when it's going to rain.` },
        ] },
        say: { say: [[is('left', 'friend'), `Shout the number to him. They're all out.`], `Shout up that they're giving the flat to somebody else.`], hint: [[is('left', 'friend'), `Nine hundred. He's been counting as well. It goes by your presence.`], `Nobody waits two years for a thing and lets somebody else have it. It goes by your cunning.`], goes: [
          { when: is('left', 'friend'), odds: chance('presence', 0.35), does: [new Bond('friend', 'v2_pour_number', 32), new Learns('you', 'presence', 1), new Talk(6, 6), new Then('inquiry', [36, 60])], ends: `"How many?" he said. You told him nine hundred. He asked about the two sisters on the eleventh floor, and whoever it was that kept birds. You said that the birds were out. [where:cellar? Then he put his hat on, and came up the steps like somebody who's finished for the day.|Then he hung from the edge by his hands, like a boy on a wall, and let go, and you caught most of him.] It went at four minutes past six.` },
          { when: is('left', 'friend'), does: [new Bond('friend', 'v2_pour_number', 18), new Health('friend', -30), new Talk(4, 4), (s) => marks(s, s.p('friend'), 'limp', 'under a wall in Ashgrove'), new Then('inquiry', [44, 66])], ends: `He wanted to know if you were sure. You could hear him counting. He'd started to come when it went, at four minutes past six, and they had to dig for him, and it was nine o'clock before they'd got to his feet. He'll walk. He's asked them which floor it was that landed on him.` },
          { odds: chance('cunning', 0.35), does: [new Esteem('old', 'v2_pour_flat', 10), new Learns('you', 'cunning', 1), new Talk(6, 4), new Then('inquiry', [36, 60])], ends: `The light went out. {old.He} was down in four minutes, over a gap that a goat would have looked at twice, with the lease in {old.his} hand, and asked you to point them out. It went at four minutes past six. {old.He} hasn't forgiven whoever it was.` },
          { does: [new Slight('old', 'v2_pour_flat', 6), new Health('engineer', -25), new Bond('engineer', 'v2_pour_both', 10), new Talk(4, 3), new Then('inquiry', [44, 66])], ends: `"Let them try," shouted {old}. It was {engineer} who went, then. She'd told everybody that they weren't to, and she took her shoes off to do it. She'd got {old.him} as far as the yard when it went, at four minutes past six, and a piece of the ninth floor caught her across the back. She says that it was very poor concrete.` },
        ] },
        stay: { say: `Stay where you are.`, hint: `She's right, and she knows more about it than you do. Everybody's going to be looking at that light.`, does: [
          new Marks('nobody', (s) => `${nameOf(s, String(s.x.left))} was in one of them, and you all saw the light go.`), new Name('honour', -4), new Talk(0, -4),
          (s) => { const k = String(s.x.left), p = s.p(k); if (p) { kinFeel(s.w, p, s.you, 'wound', 'v2_pour_stood', 14); new Dies(k, 'a building that fell down', undefined, { place: 'Ashgrove' }).run(s); } }, new Then('inquiry', [36, 60])],
          ends: `It went at four minutes past six. The light stayed on for more of the way down than you'd have thought.` },
      },
    },

    // ---------------------------------------------------------------- it held
    stood: {
      stamp: 'TWENTY PAST SEVEN', art: 'crane', mood: 'light', size: 0.5, dated: false, brings: inspector, opens: about,
      title: 'It\'s still there',
      words: [
        [is('slept', 'yes'), `At four minutes past six there was one more noise, and it was right behind your head. It was only the snow coming off the roof. Then there was the milkman.\n\n{engineer} has been to look, and has come back with the match. It wouldn't go in. She tried the other end of it. [here:yes? {friend} asked if he could keep it, and he's got it in his hat band.|She has put it back in the box, and she's looking at the box.]\n\nNine hundred families are having their breakfast. Somebody on the fourth floor's shouting about an egg. There are [here:yes? three|two] people in the world who know what happened here last night.`],
        `They were in the snow for four hours, nine hundred families in their socks, looking at a building. It looked back at them. At four minutes past six there was one more noise, and somebody screamed, and it was the snow coming off the roof.\n\n{engineer} has been in to look, and has come back with the match. It wouldn't go in. The steel had it all along. [told:prize? They'd like to know who's won the sweepstake.|They'd like to know who it was that got them up.]\n\nThere are a good many of them, and they're walking towards you.`,
      ],
      answers: {
        nothing: { say: [[is('slept', 'yes'), `Give the janitor his chairs back, and go home.`], `"I'm sorry. Somebody made a mistake."`], hint: [[is('slept', 'yes'), `It's the best thing that you've ever done, and you can't tell anybody.`], `You'd never be able to go to Ashgrove again without somebody mentioning it.`], goes: [
          { when: is('slept', 'yes'), does: [new Bond('engineer', 'v2_pour_both', 24), new Bond('friend', 'v2_pour_both', 24), new Name('honour', 5), new Then('contract', [120, 170])], ends: `You had an egg yourself. Your hands were all right until you tried to take the top off it.` },
          { does: [new Bond('engineer', 'v2_pour_both', 24), new Bond('friend', 'v2_pour_both', 24), new Talk(3, -3), new Name('honour', 6), new Then('contract', [120, 170])], ends: `There's a song about it in Ashgrove. It has nine verses, and you don't come out of any of them well. {engineer} knows all the words, and she won't tell you who wrote it.` },
        ] },
        show: { say: `Take them down to the cellar, and show them.`, hint: `They'd know who had paid for it. They'd also know what they'd been sleeping on, and so would the Clarion.`, does: [new Talk(8, 12), new Standing(4), new Name('generosity', 6), new Wound('owner', 'v2_pour_cellar', 14), new Bond('engineer', 'v2_pour_both', 14), new Slight('friend', 'v2_pour_cellar', 4), new Written('{you.name} had the east wall of an apartment house in Ashgrove held up with steel, at night, and never sent anybody the bill.', 'engineer', { weight: 2, public: true }), new Then('contract', [120, 170])], ends: `They went through ten at a time, all morning, very quietly, as you'd go past a coffin. Somebody's grandmother kissed a bolt. {owner.last} has written to the Clarion to say that there's nothing wrong with the wall, and that "cellar" is spelt with an "a".` },
      },
    },

    // ---------------------------------------------------------------- the paper
    inquiry: {
      stamp: 'THE INQUIRY', art: 'court', mood: 'tense', size: 0.8, with: ['owner'], broken: 'late',
      opens: [new Marks('sits', (s) => (here('friend')(s) ? 'yes' : 'no'))],
      title: 'He has put the stenographer right twice',
      words: [
        [did, `The east stairs took a hundred and fifty kitchens with them. {nobody}\n\nNow there's a room with a flag in it. {crowd} And {owner.name} has been talking since ten o'clock. He has stopped twice to put the stenographer right, once about a comma. He paid for good concrete, he says. Nobody ever mentioned any frost to him. If they had, he'd have remembered it.\n\nWhat they've got is nine sheets of paper, with the temperature on each, and {friend.name}'s signature underneath. Yours isn't on anything. [sits:yes? {friend} is in the third row with his hat on his knees. He asked you if he should wait, and he hasn't told them so. He's looking at the back of your head.|{friend} isn't there to say who told him to pour.]\n\nYou've got an envelope in your pocket, with three words on it in beautiful handwriting. What was in it went to you.`],
        [holds, `The east stairs took a hundred and fifty kitchens with them. {nobody}\n\nNow there's a room with a flag in it. {crowd} And {owner.name} has been talking since ten o'clock. He has stopped twice to put the stenographer right, once about a comma. Nobody ever warned him, he says. If there'd been a letter, he'd have seen it. He's a careful reader.\n\nYou've got the carbon in your pocket. Nearly all of it would finish him. [poured:passed? But the last line says "If you must, {friend.name} needs the work", and you wrote it.|But the last line says that you'd told {friend.name} the same, so he knew, and he poured it.] [sits:yes? {friend} is in the third row with his hat on his knees. He's looking at your pocket.|{friend} isn't there to hear it.]\n\n{owner.last} has bought some ground across the road from the old place. He'd like to begin in the new year.`],
        `The east stairs took a hundred and fifty kitchens with them. {nobody}\n\nNow there's a room with a flag in it. {crowd} And {owner.name} has been talking since ten o'clock. He has stopped twice to put the stenographer right, once about a comma. Nobody ever warned him, he says. If there'd been a letter, he'd have seen it. He's a careful reader.\n\nThere was a letter, and you haven't got it any more. [sits:yes? {friend} has. He's in the third row with his hat on his knees, and he's turning it round by the brim, and you can see the corner of something white in the band.|{friend} had it, and {friend} isn't here.]\n\n{owner.last} has bought some ground across the road from the old place. He'd like to begin in the new year.`,
      ],
      answers: {
        show: { if: all(not(did), holds), say: `Give them the letter, all of it.`, hint: `It'd make you, and it'd finish {owner.last}. {friend}'s in the last line.`, does: [passes('It was read out at an inquiry, down to the last line.'), away('owner', 5, 'manslaughter, and a building in Ashgrove'), new Wound('owner', 'v2_pour_letter', 22), new Name('honour', 8), new Talk(8, 12), new Written('A letter was read out at the inquiry into the fall of the east stairs in Ashgrove. {you.name} had written it in the frost, and had said how long the walls would last.', 'owner', { weight: 3, public: true })], goes: [
          { when: bought, does: [new Heat(8), new Slight('friend', 'v2_pour_letter', 12), away('friend', 2, 'a building in Ashgrove'), new Marks('court', 'show'), new Then('past', [300, 400])], ends: `They read it twice. Then a man at the end of the table asked when you'd bought the building, and what you'd paid for it, and you told him. "So you were right in the January," he said, "and you waited until it was cheap." The stenographer didn't need any help with that.` },
          { when: all((s) => !!s.x.ready, is('sits', 'yes')), does: [away('friend', 1, 'a building in Ashgrove'), new Marks('court', 'show'), new Then('contract', [120, 170])], ends: `They read it aloud, down to the last line, and somebody in the third row said, "That's right." {friend} had stood up without being asked. [ready:form? He'd told them so before Christmas, he said, round the edge of a form.|He'd told a hundred and fifty front doors, he said, and he might as well tell a judge.] They gave him a year. They gave {owner.last} five.` },
          { does: [new Wound('friend', 'v2_pour_letter', 20), away('friend', 3, 'a building in Ashgrove'), new Marks('court', 'show'), new Then('contract', [120, 170])], ends: [
            [is('sits', 'yes'), `They read it aloud, down to the last line. {friend}'s name sounded very odd in there. {owner.last} got five years. {friend} got three, and he nodded when they said it, and then he looked about for somewhere to put his hat.`],
            [(s) => isAlive(s.p('friend')), `They read it aloud, down to the last line. {owner.last} got five years. They sent for {friend}, and he came by himself, a day early, and had paid for his own ticket. They gave him three.`],
            `They read it aloud, down to the last line, and somebody wrote {friend}'s name on a piece of paper, and somebody else leaned over and told him, and he crossed it out. {owner.last} got five years.`] },
        ] },
        cut: { if: all(not(did), holds), say: `Fold the last line under, tear it off, and give them the rest.`, hint: `{owner.last} has sworn that there never was a letter. He'd only have to go on swearing it.`, does: [new Marks('court', 'cut'), passes('The last line had been torn off by the time that anybody else saw it.'), away('owner', 6, 'perjury, and a building in Ashgrove'), new Wound('owner', 'v2_pour_cut', 26), new Owes('friend', 'v2_pour_cut', 40), new Name('cunning', 8), new Learns('you', 'cunning', 1), new Talk(8, 6), new Written('{owner.name} told the inquiry that he had never seen a certain letter, and then told it that there was a line missing.', 'owner', { weight: 3, public: true })], goes: [
          { when: bought, does: [new Then('past', [300, 400])], ends: `{owner.last} read it through, and frowned. "This isn't all of it," he said. "There was another line." He'd got as far as "It said" when he heard the room. The stenographer had stopped with her hands up. She asked him, very politely, if he'd like that put in.` },
          { does: [new Then('contract', [120, 170])], ends: `{owner.last} read it through, and frowned. "This isn't all of it," he said. "There was another line." He'd got as far as "It said" when he heard the room. The stenographer had stopped with her hands up. She asked him, very politely, if he'd like that put in. {engineer} was looking at you, and at the bottom of the page.` },
        ] },
        lap: { if: all(not(did), holds, here('friend')), say: `Go and sit next to {friend}, and put it in his hand.`, hint: `He could stand up with it, or he could not. It'd depend on him, and on how you've left him.`, does: [passes('It was put into the hand of the one in the last line.', 'friend'), new Bond('friend', 'v2_pour_lap', 14)], goes: [
          { when: upright, does: [away('owner', 5, 'manslaughter, and a building in Ashgrove'), new Wound('owner', 'v2_pour_letter', 20, 'friend'), away('friend', 1, 'a building in Ashgrove'), new Esteem('friend', 'v2_pour_lap', 20), new Name('honour', 6), new Talk(5, 8), new Marks('court', 'lap'), new Then('contract', [120, 170])], ends: `He read it, and then he stood up, and he hadn't been asked to. "I've got something here with me in it," he said. He read them the last line first, so that he'd be done with it. They gave him a year. {owner.last} got five, and wrote to the judge afterwards about the word "whom".` },
          { does: [burns('Somebody ate it, at an inquiry.'), new Marks('court', 'ate'), new Till('again', 200, 0, 8, 28)], ends: `He read it. He folded it very small, and he put it in his mouth. It was a carbon, on good paper, and it took him until they broke for lunch. Then somebody from the Weather Bureau came and said that there had been a great deal of snow.` },
        ] },
        watch: { if: all(not(did), not(holds), is('gave', 'yes'), here('friend')), say: `Look at {friend}, and don't say anything.`, hint: `You gave it to him. It'd depend on what sort of man he is.`, goes: [
          { when: upright, does: [away('owner', 5, 'manslaughter, and a building in Ashgrove'), new Wound('owner', 'v2_pour_letter', 20, 'friend'), away('friend', 1, 'a building in Ashgrove'), new Esteem('friend', 'v2_pour_lap', 20), new Name('honour', 4), new Talk(5, 8), new Marks('court', 'lap'), new Then('contract', [120, 170])], ends: `He got up, and took it out of his hat, and asked if he could have the light on. He read them the last line first, so that he'd be done with it. They gave him a year. {owner.last} got five, and wrote to the judge afterwards about the word "whom".` },
          { does: [burns('It was burnt in a saucer, in somebody\'s kitchen.'), new Marks('court', 'ate'), new Till('again', 200, 0, 8, 28)], ends: `He put his hat on. It was indoors, and there was a flag, and somebody told him to take it off, so he went out to the corridor and stayed there. They found that it had been the snow. That night there was a smell of burning paper on his stairs.` },
        ] },
        say: { if: all(not(did), not(holds)), say: `Stand up, and tell them what the letter said.`, hint: `It'd be your word against his, and he's got a better coat. It goes by your presence.`, goes: [
          { odds: by('presence', 0.2, 0.75), does: [away('owner', 3, 'a building in Ashgrove'), new Wound('owner', 'v2_pour_letter', 20), new Name('honour', 6), new Learns('you', 'presence', 1), new Talk(6, 8), new Marks('court', 'said'), new Then('contract', [120, 170])], ends: `You said it as well as you could remember it. You'd got to "about three winters". "'Roughly'," said {owner.last}. "It said 'roughly three winters'." He was right, too. You'd never seen a man look at his own mouth before.` },
          { does: [new Slight('owner', 'v2_pour_letter', 10), new Name('honour', 2), new Talk(2, -4), new Marks('court', 'said'), new Till('again', 200, 0, 8, 28)], ends: `They asked where it was, this letter. You said that you'd given it away. There was some laughing, and somebody had to go out. {owner.last} didn't laugh. He asked if they'd spelt your name right.` },
        ] },
        pocket: { if: not(did), say: `Keep your hand over your pocket.`, hint: `[sits:yes? {friend} would go home|{friend}'s name would never come into it]. So would {owner.last}, and he's got plans.`, does: [new Marks('court', 'pocket'), new Owes('friend', 'v2_pour_pocket', 22), new Name('honour', -5), new Till('again', 200, 0, 8, 28)], ends: `They found that it had been the snow. {owner.last} shook hands with the stenographer. [sits:yes? {friend} was waiting for you on the steps, and couldn't think of anything to say, so he said that you'd need a new coat before the winter.|There was nobody on the steps.]` },

        frost: { if: all(did, holds), say: `Give them the envelope.`, hint: `He'd have known about the frost, and so would you. You took the money. They'd want it back, with something on top.`, cost: 'mend', booked: 'a fine, and nine days\' frost', does: [passes('It was handed round at an inquiry, and nobody needed to be told whose handwriting it was.'), away('owner', 5, 'manslaughter, and a building in Ashgrove'), new Wound('owner', 'v2_pour_envelope', 24), new Heat(8), new Bond('friend', 'v2_pour_envelope', 36), new Name('honour', 9), new Talk(5, 8), new Marks('court', 'frost'), new Written('{owner.name} told the inquiry that nobody had mentioned a frost to him, and was then shown an envelope with "Nine days\' frost" on it, in his own hand.', 'owner', { weight: 3, public: true }), new Then('past', [300, 400])], ends: `They passed it along the table. "And whose writing is this?" said the man at the end. {owner.last} had it in his hand. He said that the apostrophe was in the right place, and that not everybody would have put it there. Then he saw where he'd got to. They fined you. [sits:yes? They told {friend} that he could go home, and had to tell him again.|]` },
        own: { if: did, say: `"He signed what I told him to sign. Pour, I said."`, hint: `There'd be a fine, and a file with your name on it. {owner.last} would thank you for it.`, cost: 'mend', booked: 'a fine, for a wall', does: [new Heat(12), new Noise('rackets', 6), new Bond('friend', 'v2_pour_envelope', 40), new Name('honour', 7), new Talk(5, 4), new Marks('court', 'own'), new Till('again', 200, 0, 8, 28)], ends: `You could hear people turning round. It took them ten minutes to fine you, and {owner.last} sent a note across to say that it had been handsomely done. He'd left a margin.` },
        let: { if: did, say: `Let the sheets speak for themselves.`, hint: `They've got {friend}'s name on them, nine times. That'd be enough for anybody.`, does: [new Marks('court', 'let'), new Name('honour', -10), new Till('again', 200, 0, 8, 28)], goes: [
          { when: (s) => isAlive(s.p('friend')), does: [new Wound('friend', 'v2_pour_let', 34), (s) => kinFeel(s.w, s.p('friend'), s.you, 'wound', 'v2_pour_let', 18), away('friend', 4, 'a building in Ashgrove')], ends: [[is('sits', 'no'), `They sent for him, and he came by himself, a day early, and had paid for his own ticket. He got four years. He'd kept the matchbox with what time it was on it, he said, if that was any use to anybody.`], `He got four years. When they asked if he'd anything to say, he said that it had been nineteen degrees, and that he'd written it down. He looked at you while he said it, and then he looked at the clock. You heard him tell somebody that it was slow.`] },
          { ends: `It's very convenient, a man who isn't there. They'd finished with him by lunchtime. They read his name out nine times, once for every sheet, and each time somebody at the back of the room coughed.` },
        ] },
      },
    },
    late: {
      stamp: 'THE INQUIRY', art: 'court', mood: 'plain', size: 0.4,
      title: 'It\'ll have to be the snow',
      words: `The east stairs took a hundred and fifty kitchens with them. {nobody}\n\nThere was going to be an inquiry, and {owner.name} was going to be asked what he knew about frost. But he isn't anywhere that they can ask him. So a man from the Weather Bureau has been to say how much it snowed, and somebody has thanked him.\n\n[mine:kept? You've got a piece of paper in a drawer that says how it really was. Nobody has asked if there's any such thing.|There was a piece of paper once that said how it really was. Nobody has asked if there was any such thing.]`,
      opens: [new Marks('mine', (s) => (holds(s) ? 'kept' : 'gone'))],
      answers: {
        burn: { if: holds, say: `Burn it.`, hint: `There's nobody left for it to hang but [poured:did? you.|a friend.]`, does: [burns('It was burnt, when there was nobody left to ask about it.'), new Bond('friend', 'v2_pour_pocket', 16), new Then('past', [280, 380])], ends: `It went green at the edges first. You stood over it until there was nothing that anybody could have read.` },
        keep: { if: holds, say: `Leave it where it is.`, hint: `You never know who might want to have been told.`, does: [new Name('cunning', 2), new Then('past', [280, 380])], ends: `It's under the string and the candle ends. You've read it so often that it's coming apart at the folds.` },
        quiet: { if: not(holds), say: `"It snowed a great deal," you say, if anybody asks.`, does: [new Then('past', [280, 380])], ends: `Nobody has. The man from the Weather Bureau has been given a bigger office.` },
      },
    },

    // ---------------------------------------------------------------- the one who said no
    contract: {
      stamp: 'THE SEVENTH FLOOR', art: 'paper', mood: 'light', size: 0.6, brings: inspector, meets: ['month'],
      opens: [new Marks('sits', (s) => (here('friend')(s) ? 'yes' : 'no')), new Marks('jail', (s) => (isAlive(s.p('friend')) && s.p('friend')!.inside ? 'yes' : 'no'))],
      title: 'Reason for selection',
      words: [
        [is('court', 'cut'), `The city's going to build eleven schools, and this time it would like them to stay up. {engineer.name} has an office now, with her name on the glass, and she decides who pours. There'd be {month} a month in it for you, for six years, in cheques.\n\nShe has got the form out, with one box still empty, next to "Reason for selection". She's also got your letter. She has put a ruler beside it.\n\n"Your notepaper's eleven inches," she says. "I've measured some. This is ten and a quarter." She isn't cross. She has three hundred people a year telling her that a thing's all right, she says, and she likes to know which bit they've left off.`],
        [mended, `The city's going to build eleven schools, and this time it would like them to stay up. {engineer.name} has an office now, with her name on the glass, and she decides who pours. There'd be {month} a month in it for you, for six years, in cheques.\n\nShe has got the form out, with one box still empty, next to "Reason for selection". She says that she can't very well put down the truth, which is that you once paid to mend a wall and never told a soul. She has tried it four ways, and the nearest that she can get is "Tidy".\n\n{owner.last} has put the rents up at {owner.last} Court, she says. He tells people that it's a very sound building.`],
        `The city's going to build eleven schools, and this time it would like them to stay up. {engineer.name} has an office now, with her name on the glass, and she decides who pours. There'd be {month} a month in it for you, for six years, in cheques.\n\nThirty-one firms have sent in a price. She has put them all in a drawer, and she's showing you the form. There's a box on it for "Reason for selection", and she has filled it in already. It says: "Was asked once before. Said no.[poured:passed?  Recommended a friend.|]"\n\n[jail:yes? {friend} has got the same thing on his file at Coldwater, she says, only without the last bit.|She has stood the matchbox on her desk, on its end. She says that it's to keep the forms from blowing away.]`,
      ],
      answers: {
        tell: { if: is('court', 'cut'), say: `Tell her what was on the other three quarters of an inch.`, hint: `She'd have {friend}'s name, and she'd know what you did for him. She might tear the form up.`, does: [new Esteem('engineer', 'v2_pour_inch', 20), new Name('honour', 6), new Earns('month', 1, 'schools')], ends: `She wrote nothing down. After a bit she said that she'd known, because {owner.last} had told the whole court that there was another line, and he's never wrong. She'd wanted to see if you'd say so. In the box she has put: "Asked."` },
        take: { say: `Sign it.`, hint: `{month} a month, for six years. She'd be round with a thermometer whenever she liked.`, goes: [
          { when: is('court', 'cut'), does: [new Slight('engineer', 'v2_pour_inch', 10), new Earns('month', 1, 'schools'), new Name('cunning', 2)], ends: `"It must have been an old sheet," you said. She said that it must. She signed it as well, and blotted it. She comes on Mondays, without telling you first, and she always brings the ruler.` },
          { does: [new Esteem('engineer', 'v2_pour_schools', 12), new Earns('month', 1, 'schools'), new Standing(4), new Name('honour', 3)], ends: `You've got eleven holes in the ground, and in the first week of January you shut all of them and sent everybody home until March, on half pay. Three separate people have been to ask if you're ill. There's an arithmetic lesson going on at this minute under a ceiling of yours.` },
        ] },
        friend: { if: (s) => (here('friend')(s) || s.x.jail === 'yes') && s.x.court !== 'cut', say: `[jail:yes? Sign it, and keep a job open on it until {friend} is out.|Sign it, and put {friend} in charge of the thermometer.]`, hint: `She'd say that you were mad. There's nobody in the city who'd be more careful.`, does: [new Owes('friend', 'v2_pour_thermometer', 40), new Bond('engineer', 'v2_pour_schools', 8), new Earns('month', 1, 'schools'), new Name('generosity', 6), new Learns('friend', 'acumen', 1)], ends: `[jail:yes? He has written to you from inside. It's four pages, and all of it's about sand. He'd like you to keep it off the ground.|He has bought another thermometer, in case the first one's lying. He has sent home nineteen trucks since the autumn, and the drivers call him the Weather Bureau.] {engineer} said that you were mad. She says that she's stopped going round there on Mondays, because there's nothing left for her to find.` },
        no: { say: `"Give it to somebody who needs the work."`, hint: `You said that once before.`, does: [new Esteem('engineer', 'v2_pour_twice', 14), new Name('honour', 6), new Talk(4, 6)], ends: `She looked at the box on the form for a while. She's given it to a widow in Northmoor with three trucks and a very bad temper, and she's put your name down as well, under "References".` },
      },
    },

    // ---------------------------------------------------------------- the others
    again: {
      stamp: 'EIGHTEEN DEGREES', art: 'crane', mood: 'tense', size: 0.6, dated: false, with: ['owner'], broken: 'past',
      opens: [new Marks('sits', (s) => (here('friend')(s) ? 'yes' : 'no'))],
      title: 'There\'s a light on over the mixer',
      words: `You go home by way of Ashgrove now. You couldn't say why, since it's twenty minutes longer. Five of the staircases are still there. Where the other one was there's a wall with twelve wallpapers on it, one above the other, and on the fourth floor there's a kitchen door that's shut.\n\nAcross the road there's a hole in the ground with a fence round it. It's going to be called {owner.last} Gardens. It hasn't been above freezing for a week, and it's six in the evening, and there's a light on over the mixer. {owner.name} is standing under it in his fur collar. He's telling a man how to coil a hose.\n\nHe has seen your car. He waves, and he points at his watch.`,
      answers: {
        stop: { say: `Get out, and turn the mixer off.`, hint: `He'd only turn it on again, unless they believed you. It goes by your nerve.`, goes: [
          { odds: by('nerve', 0.3), does: [new Name('honour', 8), new Wound('owner', 'v2_pour_mixer', 18), new Talk(6, 8), new Learns('you', 'nerve', 1)], ends: `There were eleven men on the site, and four of them had carried blankets that night. You didn't have to say very much. Somebody pulled the plug out, and somebody else put his foot on it. {owner.last} said that it was trespass, and spelt it. The ground's still empty. They grow beans on it.` },
          { does: [new Name('honour', 5), new Wound('owner', 'v2_pour_mixer', 12), new Heat(5), new Talk(3, 3)], ends: `You stood in front of the chute with your arms folded, and he sent for a policeman. It took the policeman an hour to come, and another to find his pencil, and by then what was in the mixer had gone hard. They had to break it out with hammers. It cost {owner.last} the machine, and he waited for March out of temper.` },
        ] },
        write: { say: `Write him a letter.`, hint: `You'd keep the carbon.`, does: [new Name('honour', 3), new Dread('owner', 'v2_pour_second', 16), paper('v2_pour_letter', 'The carbon of a second letter about concrete', (s) => `To ${nameOf(s, 'owner')}, in another hard frost. It says who has had copies.`)], ends: `It was a short one. It said how cold it was, and at the bottom, after your name, it said who'd had copies: the Clarion, Local 30, and both of his partners. He sent it back in the morning, with nothing corrected. The light went out on the Thursday.` },
        drive: { say: `Wave back, and drive on.`, hint: `It'd stand for about three winters.`, does: [new Name('honour', -8), new Esteem('owner', 'v2_pour_waved', 10), new Marks('drove', 'yes')], ends: `You put your watch right at the lights. You'd been four minutes slow.` },
      },
    },
    past: {
      stamp: 'THE LONG WAY ROUND', art: 'street', mood: 'plain', size: 0.5, meets: ['month'],
      opens: [new Marks('sits', (s) => (here('friend')(s) ? 'yes' : 'no')), new Marks('jail', (s) => (isAlive(s.p('friend')) && s.p('friend')!.inside ? 'yes' : 'no'))],
      title: 'Twelve kinds of wallpaper',
      words: [
        [bought, `You own it, what there is of it. Five of the staircases are empty now, and where the other one was there's a wall with twelve wallpapers on it, one above the other, and on the fourth floor a kitchen door that's shut. The plasterers come and look at it in their lunch hour.\n\nThe ground's yours too, and it's worth what you thought that it would be. A man would like to put a car park there. He's rung you up three times.\n\n[sits:yes? {friend} still goes on Sundays. He's brought a broom.|Somebody has left a broom against the fence.] Four hundred of the families are back in the Army huts.`],
        `You go home by way of Ashgrove now. You couldn't say why, since it's twenty minutes longer. Five of the staircases are still there. Where the other one was there's a wall with twelve wallpapers on it, one above the other, and on the fourth floor there's a kitchen door that's shut.\n\n[sits:yes? {friend} is sweeping the pavement in front of it. He comes on Sundays still, and he's brought his own broom. Nobody has asked him to, and nobody has asked him to stop.|The corner where {friend} used to go in with his matches has got a fence round it.]\n\n[family? The window that the orange used to stop under is still there, on the fourth floor. {family} won't come and look.|The children have hung a tyre from the end of a beam.]`,
      ],
      answers: {
        build: { if: bought, say: `Build it again. In the summer.`, cost: 'mend', booked: 'concrete, in July', hint: `It'd cost what you've made, and pay you back a bit at a time. You'd know every one of them by name.`, does: [new Name('honour', 6), new Talk(6, 10), new Standing(3), new Bond('friend', 'v2_pour_built', 14)], ends: `It has six staircases and a name that people had to vote on. You put an orange down in every kitchen before you'd let anybody have the key. There was one on the ninth floor that thought about it, and you had the whole floor up.` },
        park: { if: bought, say: `Let him have his car park.`, does: [new Earns('block', 6, 'some ground in Ashgrove'), new Name('honour', -6), new Name('cunning', 3), new Talk(2, -8)], ends: `It holds two hundred and ten cars. In a hard frost the one end of it's always empty. Nobody has put up a notice. People just don't.` },
        broom: { if: all(here('friend'), not(bought)), say: `Stop the car, and ask if he's got another broom.`, hint: `You'd get your shoes dirty. There'd be nothing to say.`, does: [new Bond('friend', 'v2_pour_broom', 22), new Name('honour', 2)], ends: `He had. He'd been bringing two for months. You did as far as the corner, and he went over your half again when he thought that you weren't looking.` },
        wall: { if: not(bought), say: `Go up to the fence and pick out the fourth floor.`, hint: `You'd know it. You ate under it.`, does: [new Learns('you', 'discretion', 0.5)], ends: `It's blue, with small white boats. It has faded everywhere but where the wardrobe was. You found the mark on the wall, down by the floor, where the orange used to hit it.` },
        bridge: { say: `Go by the bridge from now on.`, hint: `It's quicker.`, does: [new Learns('you', 'cunning', 0.2)], ends: `It's twenty minutes quicker. You sit outside your own house for about that long.` },
      },
    },
  },
  after: (s) => {
    const { court } = s.x, last = (k: string) => !!runOf(s.w, s.x.run)?.said.includes(k);
    if (last('again:stop')) return 'One winter in Ashgrove {you} got out of a car and stopped another man\'s mixer.';
    if (court === 'cut') return 'A landlord called {owner.last} swore that {you} had never written to him, and then told the whole court that there was a line missing.';
    if (court === 'frost') return '{you} handed an envelope to an inquiry once, with nine days\' frost on it, and paid the fine.';
    if (court === 'show' || court === 'said') return 'Three winters before the east stairs fell in Ashgrove, {you} had written down how long they\'d last.';
    if (court === 'lap') return '{you} sat down beside a friend at an inquiry, and put a letter in his hand, and left it to him.';
    if (last('contract:take') || last('contract:friend')) return 'There are eleven schools in New Harrow that {you} wouldn\'t pour before March.';
    return s.x.told ? 'There was a night in Ashgrove when {you} got nine hundred families down six staircases, and it was snowing.' : undefined;
  },
  fades: 'The building in Ashgrove was finished by Easter. People say that the flats are very nice.',
  memories: {
    v2_pour_yard: '{who} gave {your} two trucks something to do in {yr}, in a frost.',
    v2_pour_no: '{who} wrote {you} a letter about concrete in {yr}, and {you} never answered it.',
    v2_pour_passed: '{who} put a job {your} way in {yr}, when the trucks hadn\'t moved for months.',
    v2_pour_door: '{who} took {your} kitchen door off and planed it in {yr}.',
    v2_pour_nearer: '{who} came to lunch in {yr}, and didn\'t like the flat.',
    v2_pour_mended: '{who} had a wall mended in {yr}, and told nobody but {you}.',
    v2_pour_named: '{who} gave a name to the Department in {yr}, over a matchbox.',
    v2_pour_owned: '{you} went to {who} in {yr} with three pages of questions, and only needed the first.',
    v2_pour_bought: '{who} looked at a matchbox in {yr}, and bought the building.',
    v2_pour_moved: '{who} moved one family out in {yr}, and said nothing to the others.',
    v2_pour_shoes: '{you} showed {who} three matches in {yr}, and was told about new shoes.',
    v2_pour_letter: '{who} had a letter in {yr} with {your} name in it.',
    v2_pour_drawer: '{who} told {you} in {yr} that a certain letter was in a drawer.',
    v2_pour_mine: '{who} said to {you} in {yr}, "It was my concrete."',
    v2_pour_nobody: '{who} told {you} in {yr} that nobody was going to ask.',
    v2_pour_went: '{who} sent {you} to the Department in {yr}, to say it before {you} were asked.',
    v2_pour_ohio: '{who} bought {you} a ticket to Ohio in {yr}.',
    v2_pour_doors: '{who} stood aside in {yr}, and let {you} be the one to knock.',
    v2_pour_gap: '{who} passed {you} across a gap in a staircase in {yr}.',
    v2_pour_built: '{who} built it again in {yr}, in the summer.',
    v2_pour_carried: '{who} carried {you} out of a building in {yr}, an hour before it wasn\'t there.',
    v2_pour_fetched: '{who} came back in for {you}, on the night that the east stairs fell, in {yr}.',
    v2_pour_came_in: '{who} went into a falling building for {you} in {yr}, when nobody else was to go.',
    v2_pour_number: '{who} shouted a number to {you} in {yr}, and it was all of them.',
    v2_pour_flat: '{who} told {you} in {yr} that somebody else was getting the flat.',
    v2_pour_both: '{who} and {you} sat up with a wall in {yr}, and it held.',
    v2_pour_stood: '{who} stood in a yard in {yr} and watched a light. It was one of {your} own up there.',
    v2_pour_cellar: '{who} took nine hundred families down to a cellar in {yr}, and showed them a wall.',
    v2_pour_cut: '{who} tore the last line off a letter in {yr}.',
    v2_pour_lap: '{who} sat down beside {you} at an inquiry in {yr}, and put a letter in {your} hand.',
    v2_pour_pocket: '{who} had a letter in {yr}, and never told the inquiry.',
    v2_pour_envelope: '{who} told an inquiry whose concrete it was in {yr}, when it was {your} name on the sheets.',
    v2_pour_let: '{who} let nine sheets of paper speak for themselves in {yr}.',
    v2_pour_inch: '{you} measured a letter of {who}\'s in {yr}, and it was short.',
    v2_pour_schools: '{who} shut eleven sites in January of {yr}, and waited for March.',
    v2_pour_thermometer: '{who} gave {you} work in {yr}, and a thermometer.',
    v2_pour_twice: '{who} was offered eleven schools in {yr}, and said no.',
    v2_pour_mixer: '{who} walked onto {your} site in {yr} and stopped the mixer.',
    v2_pour_second: '{who} wrote {you} a second letter about concrete in {yr}.',
    v2_pour_waved: '{who} waved to {you} in {yr}, across the road from a mixer.',
    v2_pour_broom: '{who} swept a pavement in Ashgrove with {you} in {yr}.',
  },
});
