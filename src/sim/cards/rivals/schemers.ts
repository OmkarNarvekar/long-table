// What it is like to be on the wrong end of a schemer (schemers.ts brings them). In the first the name is not given, so it is
// in no gap of the words or the answers: finding it is one of the answers. In the last what is said may not be true.
import { caught, did } from '../../schemers';
import { denyOdds, findOdds, roomOdds, sticks } from '../../schemerletters';
import type { Cast } from '../../director';
import { SumPart } from '../../directors/parts';
import { bossOf } from '../../scenekit';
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
  title: [`Somebody has been talking`, `What they're saying about you upstairs`, `A story with you in it`],
  words: [
    ['!boss', gone],
    [['boss', 'blame:1'], `A crate went missing off a truck in the spring, and {boss.full} has heard that it was your fault. You never saw the truck. You were at a christening, with forty people and a cake. But {boss.he} says it to you across the table with {boss.his} fork in the air, and {boss.he} knows the colour of the crate.`],
    [['boss', '!blame:1'], `{boss.full} used to shove a chair out for you with {boss.his} foot. On Friday {boss.he} let you stand. {boss.His} driver tells you why, for a cigar: somebody has said that you count the envelope in the car, and that you do {boss.his} voice at parties. You have never done the voice at a party.`],
    [['boss', 'blame:1'], `“You want to tell me about the stove?” says {boss.full}. You don't know anything about a stove. There was a fire in a card room on Sunday, it turns out, and nobody was hurt, and four hundred dollars' worth of green cloth went up. Somebody has told {boss.him} that you'd been making coffee. You don't even know where the card room is. {boss.He} says that's a funny thing not to know.`],
    [['boss', '!blame:1'], `They stopped laughing when you came in, and {boss.full} was one of them. {boss.He} looked you up and down and asked how your friends downtown were. You haven't any friends downtown. It took you until Wednesday to get it out of the cook: somebody has been saying that you were seen in a lunchroom with a man in a brown suit, and that he paid.`],
  ],
  answers: {
    find: {
      say: 'Find out who said it', hint: `Cunning. {fodds} that you get the name, and everybody else gets it too. If not, the story stands.`, if: 'boss',
      goes: [
        {
          odds: (s) => findOdds(s.c, by(s)),
          does: [(s) => { caught(s.c, outfit(s), by(s), s.you, false); up(s.you, 2); remember(s.w, s.you.id, by(s).id, { kind: 'slight', act: 'whispered', w: 16 }); }],
          ends: [
            `You told four men four different things about yourself, and waited to see which one came back. It came back in nine days, and it was the one you told {by.full}. You mentioned it at dinner, with [boss?{boss}|the boss] there. {by} laughed, and then looked round to see who else was laughing.`,
            `You went back along it, from one to the next, and everybody had it from somebody else, until you got to {by.full}, who had it from nobody. By that evening the whole room knew whose it was. {by} has asked you if you'd been following {by.him}.`,
          ],
        },
        { does: [stuck()], ends: ['You asked everybody. They were all very shocked, and one of them was lying. You bought eleven coffees and learned that the barber is getting a divorce.', 'It goes round in a circle. You followed it for two weeks, and the last man told you, in confidence, that he had it from you.'] },
      ],
    },
    deny: {
      say: `Go to {boss} and say it isn't so`, hint: `Presence. {dodds} that {boss.he} believes you. You still won't know who it was.`, if: 'boss',
      goes: [
        { odds: (s) => denyOdds(s.c), ends: [
          `You said it standing up, with your hat in your hand, and you didn't say it twice. [boss?{boss} pushed the chair out with {boss.his} foot. "Somebody doesn't like you," {boss.he} said, and asked for the salt.]`,
          `You said it was a lie, and then you stopped talking, which was hard. [boss?{boss} waited for the rest of it. When there wasn't any, {boss.he} said that people who lie to {boss.him} generally go on longer.]`,
        ] },
        { does: [stuck(1.4)], ends: [
          `You said it wasn't so. [boss?{boss}|The boss] asked how you knew what "it" was. You left by way of the kitchen, and the cook gave you a look.`,
          `You had a witness, and you'd told him what to say, and he said it before he was asked. [boss?{boss}|The boss] thanked him for coming.`,
        ] },
      ],
    },
    let: {
      say: [['boss', 'Say nothing'], ['!boss', 'Leave it']], hint: [['boss', 'You lose a little of your name. Whoever it was will think it worked.']],
      does: [stuck()], ends: ['You said nothing. Two men at the bar stopped talking when you came in, and one of them started again too quickly.', 'You let it go round. It came back to you on Friday, from a man who sells umbrellas, and by then there was a donkey in it.'],
    },
  },
  auto: 'deny',
}, { ok: (c, x) => { const b = nowBoss(c); if (!b || !still(c, x)) return false; x.boss = b.id; return true; } });

// ---------------------------------------------------------------- your story, told as his

const credit = rivals('sly_credit', {
  formula: EVENT, stamp: 'A MATTER', art: 'paper', waits: 20, gone,
  cast: { by: ours(), rodds: note((c, so) => pct(roomOdds(c, c.w.people[Number(so.by)]))), paid: new SumPart(() => 0), had: blank() },
  title: [`{by} tells it better`, `Your story, and {by}'s`],
  words: [`You come in late, and {by.full} is telling them about a job. The dog, the wrong door, the watchman asleep with a sandwich on his chest. It's a good story. It's your story. You were there with the dog. {by.He} was in bed with a cold. {by.He} sees you, waves you over and shifts along. "Sit, sit," {by.he} says. "I'm just coming to the good part."`,
    `“Were you there for this one?” somebody asks you, and moves over so that you can hear. {by.full} has got to the watchman. There was a dog, there was a door that opened on to a brick wall, and {by} did it all alone, it seems, with a flashlight in {by.his} teeth. It was you. You still have the flashlight. {by} was at home that night, with {by.his} feet in a bowl of mustard. "Pull up a chair," {by.he} tells you.`,
    `{by.full} has a crowd at the end of the bar, and you can tell from the laughs which story it is, because you know where the laughs come. The watchman. The dog that was asleep, and then wasn't. You did that job, and you still have the coat it got hold of, and you told {by} about it in March, in the car. {by.He} has put in a second dog. "Here," {by.he} calls to you, "come and hear this."`,
  ],
  answers: {
    room: {
      say: `"What was the dog called?"`, hint: `Presence. {rodds} that the room turns on {by.him}. If it doesn't, you look small.`,
      goes: [
        { odds: (s) => roomOdds(s.c, by(s)), does: [(s) => { caught(s.c, outfit(s), by(s), s.you, false); up(s.you, 4); }], ends: [
          `{by} said the dog didn't have a name. You said it was Duchess, it was on the collar, and it bit you, and you put your foot on the table and showed them where. They made you tell it again from the start.`,
          `{by} had to think, and you can't stop to think in the middle of a story. "Duchess," you said. Then you told them which leg, and what the watchman had in his sandwich. {by} has gone back to stories about the navy, and {by.he} was never in the navy.`,
        ] },
        { does: [(s) => { up(by(s), 3); up(s.you, -4); }], ends: [
          `"Rex," said {by}, straight away. Everybody laughed. You said it was Duchess, and somebody told you to relax, it was only a story.`,
          `"I didn't stop to be introduced," said {by}, and they fell about. You laughed as well, because it was funny, and that was that.`,
        ] },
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
      does: [(s) => { up(by(s), 3); up(s.you, -2); }], ends: [`You laughed in the right places. {by} did the watchman's voice. It was better than the real watchman's.`, `You sat down and heard how it ended. {by.He} had changed the ending, and you had to admit that it was an improvement.`],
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
  title: [`{by} hates to bring it up`, `Something that {by} heard`, `{by}, as a friend`, `What {about} is supposed to have said`, `{by} thinks you should know`],
  words: [
    [rank, `{by.full} stays behind after the others have gone, stacking plates, which nobody has ever seen {by.him} do. It's about {about.full}. {by.He} hates to bring it up. {by.He} loves {about} like family. But {about} has been saying the chair has got too big for you, and saying it to people who write things down.`],
    [notRank, `{by.full} takes your arm outside the club and walks you as far as the hydrant. It's about {about.full}. {by.He} hates to bring it up. [wed?{by.He} told {by.his} {mate} {by.he} wouldn't.|{by.He} told {by.self} {by.he} wouldn't.] But {about} has been saying you'd sell your own mother and take a cheque for it, and {by.he} thought you should hear it from a friend.`],
    [rank, `{by.full} rang you up in the middle of supper, which {by.he} has never done, and asked if you were sitting down. It's about {about.full}. {by.He} has been walking up and down with it all day. {about} says that you're asleep in that chair, and that one of these nights somebody should come round and measure you for a blanket. {by.He} isn't saying that it's so, {by.he} says. {by.He} is only saying that it was said, and that there were people there.`],
    [rank, `“I was never here,” says {by.full}, sitting down. “You didn't get this from me.” You haven't got anything yet. It's {about.full}, who has been telling people that anybody with two hands could run this house better, and who agrees with {about.him}. {by.He} counted them off for you, without the names. {by.He} got to the end of one hand, looked at the other one, and put it in {by.his} pocket.`],
    [rank, `Nobody has done up your top button for you since you were six. {by.full} did it tonight, in the hall, and said that {by.he} would want to be told, if it was {by.him}. {about.full} has been going about saying that you're finished, and that it only wants somebody to say it louder. {by.He} smoothed your collar down. {by.He} had got as far as the street and come back up, {by.he} says, twice.`],
    [notRank, `{by.full} sat down behind you at the pictures and talked into your ear through most of the first one. It was about {about.full}. {about} has been saying that you were out of the room when the nerve was handed round, and has been getting laughs with it. {by.He} thought and thought about whether to tell you. Somebody in the next row turned round and asked {by.him} to think at home.`],
    [notRank, `{by.full} paid for your lunch. That was the first sign. Then {by.he} moved the flowers, so as to see you better. {about.full} has been telling people that if you were on fire {about.he} would light {about.his} cigar first, and then see. {by.He} didn't laugh, {by.he} wants you to know. Everybody else did.`],
    [notRank, `There's a way of not saying a thing that takes twenty minutes, and {by.full} did all of it. The weather. Your health. How some people are. Then {by.he} sighed and said {about.full}. {about} has it that somebody has been carrying you for years, and that you couldn't find your own feet with a map. {by.He} was sorry {by.he} had said it, {by.he} said, and then {by.he} said the rest.`],
    [notRank, `“You and me go back,” says {by.full}. You go back to about Easter. All the same, {by.he} says, {by.he} can't sit there and hear it. {about.full} has been giving people marks out of ten, at the bar, and yours was lower than the bartender's cat. There were people there whom you'd want to think well of you. {by.He} can let you have their names, too.`],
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
      ends: [
        `On Sunday you walked past {about} with {about.his} hand out. {about.He} stood there and looked at the hand. By Monday nobody was sitting with {about.him} either, and {by} had moved up a chair.`,
        `You put your coat on the chair when {about} came to sit down. {about.He} looked at the coat, and at you, and took {about.his} plate to the bar. {by} passed you the bread.`,
        `{about} asked you what the matter was. You said that {about.he} knew. {about.He} went off and thought about it, and came back to say that {about.he} didn't, and by then you were deep in conversation with {by}.`,
      ],
    },
    ask: {
      say: 'Ask around before you do anything', hint: `Cunning. {fodds} that you find out whether {about} ever said it.`,
      does: [(s) => { s.x.found = s.rng.chance(findOdds(s.c, by(s))) ? 'yes' : ''; }],
      goes: [
        { when: (s) => !s.x.found, ends: [
          `You asked a waiter, a cousin and a man who parks cars. One said yes, one said no, and one said it was about somebody else with your hat.`,
          `You let it be known that you wanted to know. By Saturday you had been told three other things that {about} said, and two that you did.`,
          `There were two men who would have heard it. One of them can't remember his own birthday, and the other one asked you what it was worth to you.`,
        ] },
        {
          when: so,
          does: [(s) => { remember(s.w, s.you.id, about(s).id, { kind: 'slight', act: 'set_at_odds', w: 10 }); remember(s.w, s.you.id, by(s).id, { kind: 'esteem', act: 'warned_boss', w: 6 }); }],
          ends: [
            `It was true. {about} had said it, on a Wednesday, to a full table, and done the hand movements. {by} had even been kind about it. {by.He} left out the part about your car.`,
            `{about} said it, all right. A bartender gave it to you word for word, and then asked if you'd like it with the walk. {by} had only told you the half that you can say in front of children.`,
            `It's so. {about} has been saying it for a month, to anybody who would hold still. The one thing that {by} had got wrong was the day.`,
          ],
        },
        {
          does: [(s) => { lie(s); caught(s.c, outfit(s), by(s), about(s), false); }],
          ends: [
            `{about} never said it. On the night in question {about} was in hospital having a toe looked at. The only {by.man} who had ever heard the remark was {by}, and {by} had made it to two other people, about them.`,
            `You had it from the busboy. On the night that {about} was supposed to have said it, {about} had lost {about.his} voice, and was writing everything down on a pad. The busboy still had the pad. There was nothing on it about you. There was a good deal about {by}.`,
            `You asked for the names of the people who had been there, and every one of them had been somewhere else, and {about} had been in church. It's {by}'s own work. {by.He} must have thought of it on the stairs.`,
          ],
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
          ends: [
            `{about} went red, and then said yes, {about.he} had said it, and {about.he} had been drunk, and what about it. You shouted at each other in front of a fruit stand until it was over. {by} had gone. {by.He} had left {by.his} hat.`,
            `{about} didn't put the newspaper down. “I said it,” {about.he} said. “With some warning I'd have said it better.” You told {about.him} what you thought of that, and of {about.him}, and it came out about even. {by} had remembered an appointment.`,
            `“Who told you?” said {about}, and then {about.he} saw who you had by the sleeve. {about.He} owned up to it. It was the wine, {about.he} said, and the company. You and {about} had it over with in ten minutes. {by} and {about} haven't started yet.`,
          ],
        },
        {
          does: [(s) => {
            lie(s); caught(s.c, outfit(s), by(s), about(s), false); up(s.you, 2);
            remember(s.w, about(s).id, by(s).id, { kind: 'slight', act: 'whispered', w: 18 });
            remember(s.w, about(s).id, s.you.id, { kind: 'esteem', act: 'came_to_him', w: 12 });
          }],
          ends: [
            `You had {by} by the elbow the whole way. "Say it again," you told {by.him}, "the way you said it to me." {about} waited. {by} said it must have been some other {about}. They heard {about} laughing in the bakery across the street.`,
            `{about} asked {by} what day that was. {by} said Tuesday. {about} had been with you on Tuesday, all evening, about the lease. You'd forgotten, and so had {by}.`,
            `By the first corner {by} thought that it might have been somebody else, and by the second that {by.he} might have heard it on the radio. You brought {by.him} along anyway. {about} gave {by.him} a chair and asked to hear it from the beginning, and it turned out that it hadn't got one.`,
          ],
        },
      ],
    },
    let: { say: `"People say things"`, hint: 'Nothing comes of it.', ends: [
      `"People say things," you told {by.him}. {by} said that was very big of you. {by.He} looked put out.`,
      `“I've been called worse by nuns,” you said. {by} wanted to know which nuns. {by.He} had come a long way with it, and didn't like to take it home again.`,
      `You thanked {by.him}, and asked {by.him} how {by.his} knee was. {by} tried twice to get back to it, by way of the knee.`,
    ] },
  },
  auto: 'let',
}, { ok: still, undated: true });

export const SCHEMER_CARDS = [word, credit, friend];
