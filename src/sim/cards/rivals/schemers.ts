// What it is like to be on the wrong end of a schemer (schemers.ts brings them). In the first the name is not given, so it is
// in no gap of the words or the answers: finding it is one of the answers. In the last what is said may not be true.
import { caught, did } from '../../schemers';
import { denyOdds, findOdds, roomOdds, sticks } from '../../schemerletters';
import type { Cast } from '../../director';
import { SumPart } from '../../directors/parts';
import { bossOf } from '../../stories/kit';
import { nm } from '../../text';
import type { Outfit } from '../../types';
import { isAlive, P, remember, type Ctx } from '../../world';
import { EVENT } from '../formula';
import type { Stage, When } from '../stage';
import { blank, flag, Found, me, named, note, pct, rivals } from './kit';

const gone = 'It had blown over before the letter was opened.';
const up = (p: { standing: number }, n: number) => { p.standing = Math.max(0, Math.min(100, p.standing + n)); };
/** Somebody of the player's own outfit. */
const ours = () => named({ also: (q, c) => q.outfitId !== null && q.outfitId === me(c).outfitId });
const still = (c: Ctx, x: Cast) => {
  const p = me(c), here = (id: number) => { const q = P(c.w, id); return isAlive(q) && p.outfitId !== null && q.outfitId === p.outfitId; };
  return here(Number(x.by)) && (x.about === undefined || here(Number(x.about)));
};
const outfit = (s: Stage): Outfit => s.w.outfits[s.you.outfitId!];
const by = (s: Stage) => s.p('by')!;
const boss = (s: Stage) => s.p('boss');

// ---------------------------------------------------------------- a story in the boss's ear

const theBoss = () => new Found((c) => { const b = bossOf(c.w, me(c)); return b && b.id !== me(c).id ? b.id : undefined; });
/** Whoever has the chair now, when it is answered. */
const nowBoss = (c: Ctx) => { const b = bossOf(c.w, me(c)); return b && isAlive(b) && b.id !== me(c).id ? b : undefined; };
const stuck = (n = 1) => (s: Stage) => sticks(s.c, boss(s), n);
const word = rivals('sly_word', {
  formula: EVENT, stamp: 'A MATTER', art: 'paper', waits: 20, gone,
  cast: {
    by: ours(), blame: note(() => 0), boss: theBoss(),
    fodds: note((c, so) => pct(findOdds(c, c.w.people[Number(so.by)]))), dodds: note((c) => pct(denyOdds(c))),
  },
  title: `Somebody has been talking`,
  words: [
    ['!boss', gone],
    [['boss', 'blame:1'], `A crate went missing off a truck in the spring, and {boss.full} has heard that it was your fault. You never saw the truck. You were at a christening, with forty people and a cake. But {boss.he} says it to you across the table with {boss.his} fork in the air, and {boss.he} knows the colour of the crate.`],
    [['boss', '!blame:1'], `{boss.full} used to shove a chair out for you with {boss.his} foot. On Friday {boss.he} let you stand. {boss.His} driver tells you why, for a cigar: somebody has said that you count the envelope in the car, and that you do {boss.his} voice at parties. You have never done the voice at a party.`],
  ],
  answers: {
    find: {
      say: 'Find out who said it', hint: `Cunning. {fodds} that you get the name, and everybody else gets it too. If not, the story stands.`, if: 'boss',
      goes: [
        {
          odds: (s) => findOdds(s.c, by(s)),
          does: [(s) => { caught(s.c, outfit(s), by(s), s.you, false); up(s.you, 2); remember(s.w, s.you.id, by(s).id, { kind: 'slight', act: 'whispered', w: 16 }); }],
          ends: `You told four men four different things about yourself, and waited to see which one came back. It came back in nine days, and it was the one you told {by.full}. You mentioned it at dinner, with [boss?{boss}|the boss] there. {by} laughed, and then looked round to see who else was laughing.`,
        },
        { does: [stuck()], ends: 'You asked everybody. They were all very shocked, and one of them was lying. You bought eleven coffees and learned that the barber is getting a divorce.' },
      ],
    },
    deny: {
      say: `Go to {boss} and say it isn't so`, hint: `Presence. {dodds} that {boss.he} believes you. You still won't know who it was.`, if: 'boss',
      goes: [
        { odds: (s) => denyOdds(s.c), ends: `You said it standing up, with your hat in your hand, and you didn't say it twice. [boss?{boss} pushed the chair out with {boss.his} foot. "Somebody doesn't like you," {boss.he} said, and asked for the salt.]` },
        { does: [stuck(1.4)], ends: `You said it wasn't so. [boss?{boss}|The boss] asked how you knew what "it" was. You left by way of the kitchen, and the cook gave you a look.` },
      ],
    },
    let: {
      say: [['boss', 'Say nothing'], ['!boss', 'Leave it']], hint: [['boss', 'You lose a little of your name. Whoever it was will think it worked.']],
      does: [stuck()], ends: 'You said nothing. Two men at the bar stopped talking when you came in, and one of them started again too quickly.',
    },
  },
  auto: 'deny',
}, { ok: (c, x) => { const b = nowBoss(c); if (!b || !still(c, x)) return false; x.boss = b.id; return true; } });

// ---------------------------------------------------------------- your story, told as his

const credit = rivals('sly_credit', {
  formula: EVENT, stamp: 'A MATTER', art: 'paper', waits: 20, gone,
  cast: { by: ours(), rodds: note((c, so) => pct(roomOdds(c, c.w.people[Number(so.by)]))), paid: new SumPart(() => 0), had: blank() },
  title: `{by} tells it better`,
  words: `You come in late, and {by.full} is telling them about a job. The dog, the wrong door, the watchman asleep with a sandwich on his chest. It's a good story. It's your story. You were there with the dog. {by.He} was in bed with a cold. {by.He} sees you, waves you over and shifts along. "Sit, sit," {by.he} says. "I'm just coming to the good part."`,
  answers: {
    room: {
      say: `"What was the dog called?"`, hint: `Presence. {rodds} that the room turns on {by.him}. If it doesn't, you look small.`,
      goes: [
        { odds: (s) => roomOdds(s.c, by(s)), does: [(s) => { caught(s.c, outfit(s), by(s), s.you, false); up(s.you, 4); }], ends: `{by} said the dog didn't have a name. You said it was Duchess, it was on the collar, and it bit you, and you put your foot on the table and showed them where. They made you tell it again from the start.` },
        { does: [(s) => { up(by(s), 3); up(s.you, -4); }], ends: `"Rex," said {by}, straight away. Everybody laughed. You said it was Duchess, and somebody told you to relax, it was only a story.` },
      ],
    },
    price: {
      say: `Let {by.him} finish, then follow {by.him} out`, hint: `{by.He} pays you to forget it. Nobody else hears, and {by.he} keeps the credit.`,
      does: [(s) => {
        const q = by(s), n = Math.max(0, Math.min(Math.round(q.wealth), 150));
        s.x.paid = n; s.x.had = n ? 'yes' : '';
        up(q, 2); q.wealth -= n; s.you.wealth += n;
        if (n) (s.w.ledger ??= []).push({ day: s.w.day, line: `${nm(q)}, for a story`, amount: n });
      }],
      goes: [
        { when: 'had', ends: `You caught up with {by.him} by the coats. {by} was very decent about it and had {paid} out before you'd finished the sentence, in an envelope. {by.He} already had an envelope.` },
        { ends: `You caught up with {by.him} by the coats. {by} turned out {by.his} pockets for you. There was a bus ticket, and a button.` },
      ],
    },
    let: {
      say: 'Sit down and laugh', hint: `{by.He} goes up a little and you go down a little.`,
      does: [(s) => { up(by(s), 3); up(s.you, -2); }], ends: `You laughed in the right places. {by} did the watchman's voice. It was better than the real watchman's.`,
    },
  },
  auto: 'let',
}, { ok: still, undated: true });

// ---------------------------------------------------------------- a friend, with something somebody said. `so` says whether it is true

const about = (s: Stage) => s.p('about')!;
const so: When = (s) => Number(s.x.so) === 1;
const lie = (s: Stage) => did(s.w, by(s), 'setup', about(s).id);
const rank: When = (s) => s.you.rank === 'boss';
const notRank: When = (s) => s.you.rank !== 'boss';

const friend = rivals('sly_friend', {
  formula: EVENT, stamp: 'A MATTER', art: 'paper', waits: 30, gone,
  cast: {
    by: ours(), about: ours(), so: note(() => 0),
    wed: flag((c, x) => isAlive(P(c.w, c.w.people[Number(x.by)].spouse))),
    mate: note((c, x) => (c.w.people[Number(x.by)].sex === 'm' ? 'wife' : 'husband')),
    fodds: note((c, x) => pct(findOdds(c, c.w.people[Number(x.by)]))), found: blank(),
  },
  title: `{by} hates to bring it up`,
  words: [
    [rank, `{by.full} stays behind after the others have gone, stacking plates, which nobody has ever seen {by.him} do. It's about {about.full}. {by.He} hates to bring it up. {by.He} loves {about} like family. But {about} has been saying the chair has got too big for you, and saying it to people who write things down.`],
    [notRank, `{by.full} takes your arm outside the club and walks you as far as the hydrant. It's about {about.full}. {by.He} hates to bring it up. [wed?{by.He} told {by.his} {mate} {by.he} wouldn't.|{by.He} told {by.self} {by.he} wouldn't.] But {about} has been saying you'd sell your own mother and take a cheque for it, and {by.he} thought you should hear it from a friend.`],
  ],
  answers: {
    believe: {
      say: `Thank {by.him}, and cut {about} dead`, hint: `{by} will be glad you listened. {about} loses some of {about.his} name, and will wonder what {about.he} did.`,
      does: [(s) => {
        if (!s.holds(so)) lie(s);
        up(about(s), -5); up(by(s), 2);
        remember(s.w, about(s).id, s.you.id, { kind: 'slight', act: 'set_at_odds', w: 12 });
        remember(s.w, by(s).id, s.you.id, { kind: 'esteem', act: 'listened', w: 8 });
      }],
      ends: `On Sunday you walked past {about} with {about.his} hand out. {about.He} stood there and looked at the hand. By Monday nobody was sitting with {about.him} either, and {by} had moved up a chair.`,
    },
    ask: {
      say: 'Ask around before you do anything', hint: `Cunning. {fodds} that you find out whether {about} ever said it.`,
      does: [(s) => { s.x.found = s.rng.chance(findOdds(s.c, by(s))) ? 'yes' : ''; }],
      goes: [
        { when: (s) => !s.x.found, ends: `You asked a waiter, a cousin and a man who parks cars. One said yes, one said no, and one said it was about somebody else with your hat.` },
        {
          when: so,
          does: [(s) => { remember(s.w, s.you.id, about(s).id, { kind: 'slight', act: 'set_at_odds', w: 10 }); remember(s.w, s.you.id, by(s).id, { kind: 'esteem', act: 'warned_boss', w: 6 }); }],
          ends: `It was true. {about} had said it, on a Wednesday, to a full table, and done the hand movements. {by} had even been kind about it. {by.He} left out the part about your car.`,
        },
        {
          does: [(s) => { lie(s); caught(s.c, outfit(s), by(s), about(s), false); }],
          ends: `{about} never said it. On the night in question {about} was in hospital having a toe looked at. The only {by.man} who had ever heard the remark was {by}, and {by} had made it to two other people, about them.`,
        },
      ],
    },
    face: {
      say: `Walk {by} straight over to {about}`, hint: `If it's a lie, everybody will know by supper. If it's true, you will have it out with {about} on the pavement, and {by} won't tell you anything again.`,
      goes: [
        {
          when: so,
          does: [(s) => {
            remember(s.w, about(s).id, s.you.id, { kind: 'esteem', act: 'came_to_him', w: 6 });
            remember(s.w, about(s).id, by(s).id, { kind: 'slight', act: 'whispered', w: 14 });
            remember(s.w, by(s).id, s.you.id, { kind: 'slight', act: 'set_at_odds', w: 10 });
          }],
          ends: `{about} went red, and then said yes, {about.he} had said it, and {about.he} had been drunk, and what about it. You shouted at each other in front of a fruit stand until it was over. {by} had gone. {by.He} had left {by.his} hat.`,
        },
        {
          does: [(s) => {
            lie(s); caught(s.c, outfit(s), by(s), about(s), false); up(s.you, 2);
            remember(s.w, about(s).id, by(s).id, { kind: 'slight', act: 'whispered', w: 18 });
            remember(s.w, about(s).id, s.you.id, { kind: 'esteem', act: 'came_to_him', w: 12 });
          }],
          ends: `You had {by} by the elbow the whole way. "Say it again," you told {by.him}, "the way you said it to me." {about} waited. {by} said it must have been some other {about}. They heard {about} laughing in the bakery across the street.`,
        },
      ],
    },
    let: { say: `"People say things"`, hint: 'Nothing comes of it.', ends: `"People say things," you told {by.him}. {by} said that was very big of you. {by.He} looked put out.` },
  },
  auto: 'let',
}, { ok: still, undated: true });

export const SCHEMER_CARDS = [word, credit, friend];
