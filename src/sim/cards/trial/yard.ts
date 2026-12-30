// What happens to a man who is already inside: somebody tries him in the yard, and a guard has an offer.
import { beating } from '../../acts';
import { inmates } from '../../prison';
import { earnJuice } from '../../prison/juice';
import { seatsOf, touchHolds } from '../../seats';
import { PersonPart } from '../../directors/parts';
import { P, remember, skill } from '../../world';
import type { Stage } from '../stage';
import { came, given, Matter } from './kit';

const other = (s: Stage) => s.p('other')!;
const crew = (s: Stage) => inmates(s.w, s.you.inside?.prison).filter((m) => m.outfitId === s.you.outfitId && m.id !== s.you.id);

const yardTest = new Matter('yard_test', {
  stamp: 'THE YARD', art: 'bars',
  cast: { other: new PersonPart({ age: [0, 120], anywhere: true }) },
  title: [`In the yard`, `Somebody's in your place`, `Everybody has stopped talking`, `{other} wants to see what you'll do`, `A week of being looked at`],
  words: [
    `{other.full} has been watching you for a week. Today {other.he} walked across the yard, took your place on the bench and put {other.his} feet up on it. Everyone in the yard is pretending not to look.`,
    `You sit at the end of the third table, with your back to the wall. When you came in with your tray, {other.full} was sitting there, eating slowly. There was one other seat free, by the bins, and {other.he} pointed to it with {other.his} spoon.`,
    `There's a yard of wall that gets the sun until three, and since you came here it has been yours. {other.full} is standing in it. {other.He} has taken {other.his} shirt off and folded it, so {other.he} means to stay.`,
    `{other.full} went to the front of the line for the showers, where you were. {other.He} said that you wouldn't mind. The guard went to see about a noise in another part of the building.`,
    `Somebody has put your blanket out on the landing, folded very neatly. {other.full} is lying on your bunk with your magazine, and {other.he} has got to the page that you'd turned down.`,
    `“This anybody's?” said {other.full}, and sat down on your half of the step before you could tell {other.him}. Then {other.he} asked you for a light. Forty people have found something to look at in the sky.`,
  ],
  answers: {
    fight: {
      say: `"(Nerve) Take your place back."`, hint: `Juice if you win. The infirmary if you lose.`,
      goes: [
        {
          odds: (s) => 0.35 + (skill(s.you, 'nerve') - skill(other(s), 'nerve')) * 0.04,
          does: [(s) => { earnJuice(s.w, s.you, 'face_down', 14); remember(s.w, other(s).id, s.you.id, { kind: 'dread', act: 'beat_me', w: 20 }); }],
          ends: [`{other} went down and stayed down. Your place is yours.`, `It took one, and it was a good one. {other} got up on the third try and went to sit somewhere else.`, `{other} hit you first, and harder than you'd expected. Then {other.he} slipped, and you didn't let {other.him} get up again until {other.he} had said please.`, `You lost a button and {other} lost two teeth. Somebody found the button, and brought it to you.`],
        },
        { does: [(s) => { const p = s.you; p.health = Math.max(5, p.health - 20); p.inside!.juice = Math.max(0, p.inside!.juice - 10); }], ends: [`You woke up in the infirmary.`, `You remember standing up. The next thing that you remember is a ceiling, and a nurse asking you what day it was.`, `{other} was quicker than {other.he} looked. They carried you in on a mess table, and {other} held the door for them.`, `It was over before the guard had finished turning round. You've got nine stitches, and {other} has got your place.`] },
      ],
    },
    pay: {
      say: `"Buy {other.him} a carton and let it go."`, hint: `Cheap. People will remember that it was cheap.`,
      does: [(s) => { s.you.wealth -= 60; s.you.inside!.juice = Math.max(0, s.you.inside!.juice - 5); }],
      ends: [`A carton of cigarettes changed hands.`, `{other} counted the packs in front of everybody, and said that you were a sensible [a man?man|woman]. You've got your place back. It isn't as comfortable as it was.`, `{other} took the carton and moved over. {other.He} moved over about a foot.`, `You put it down next to {other.him} and said that it was somebody's birthday. {other} smoked one with you. By supper two other people had told you when their birthdays were.`],
    },
    crew: {
      if: (s) => inmates(s.w, s.you.inside?.prison).some((m) => m.outfitId !== null && m.outfitId === s.you.outfitId && m.id !== s.you.id),
      say: `"Let your people handle it."`, hint: `They will. Everyone will know you sent them.`,
      does: [(s) => { const men = crew(s); if (men.length) beating(s.c, men[0], other(s), 'in the yard'); earnJuice(s.w, s.you, 'crew_cover', 2); }],
      ends: [`{other} learned who your friends are.`, `You finished your coffee. When you looked round, your place was empty, and somebody was mopping next to it.`, `One of your people went over to ask {other} the time. It turned out that neither of them had a watch, and they went behind the laundry to talk about it. {other} came out second, holding on to the wall.`, `{other} says that {other.he} fell. {other.He} has said it to the guard, and the doctor, and twice to you.`],
    },
  },
  auto: 'pay',
}, { open: (s) => !!s.you.inside && !!s.p('other') });

const seat = (s: Stage) => seatsOf(s.w).find((y) => y.id === s.n('guard'));

const guardOffer = new Matter('guard_offer', {
  stamp: 'THE YARD', art: 'bars', domain: 'seats',
  choice: () => 'yes',
  cast: { guard: given() },
  title: `A guard with an offer`,
  words: [
    `{trialguard} says {trialguardhe} can carry letters, look the other way, and see that [people of his own? your people inside are|you are] left alone. For a consideration.`,
    `{trialguard} dropped a letter on your bunk today that hadn't been opened. They're always opened. “It could be like that every week,” {trialguard} says, “and [people of his own? your people|you] could sleep with both eyes shut.” There was a sum on the back of the envelope, in pencil.`,
    `There's a loose tile on the landing, and {trialguard} stopped to look at it for as long as it took to talk to you. Letters, a blind eye, a quiet word about who should be left in peace. It would cost you something every month. The tile is still loose.`,
  ],
  answers: {
    yes: {
      say: `"Fine. Every month."`, hint: `$150 a month from the family. [men who answer to him? Your men|The family's men] inside are safer.`,
      does: [(s) => {
        const q = seat(s), p = s.you;
        if (!q || p.outfitId === null) return;
        q.payroll[p.outfitId] = 150; touchHolds(); if (P(s.w, q.holder)) remember(s.w, q.holder!, p.id, { kind: 'debt', act: 'offered_bribe', w: 8 });
        s.x.out = 'started';
      }],
      goes: [{ when: came('started'), ends: `{trialguardhe} started the next week.` }, { ends: '' }],
    },
    no: { say: `"Not interested."`, ends: '' },
  },
  auto: 'yes',
});

export const YARD_CARDS = [yardTest, guardOffer];
