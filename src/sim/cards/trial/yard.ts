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
  title: `In the yard`,
  words: `{other.full} has been watching you for a week. Today {other.he} walked across the yard, took your place on the bench and put {other.his} feet up on it. Everyone in the yard is pretending not to look.`,
  answers: {
    fight: {
      say: `"(Nerve) Take your place back."`, hint: `Juice if you win. The infirmary if you lose.`,
      goes: [
        {
          odds: (s) => 0.35 + (skill(s.you, 'nerve') - skill(other(s), 'nerve')) * 0.04,
          does: [(s) => { earnJuice(s.w, s.you, 'face_down', 14); remember(s.w, other(s).id, s.you.id, { kind: 'dread', act: 'beat_me', w: 20 }); }],
          ends: `{other} went down and stayed down. The bench is yours.`,
        },
        { does: [(s) => { const p = s.you; p.health = Math.max(5, p.health - 20); p.inside!.juice = Math.max(0, p.inside!.juice - 10); }], ends: `You woke up in the infirmary.` },
      ],
    },
    pay: {
      say: `"Buy {other.him} a carton and let it go."`, hint: `Cheap. People will remember that it was cheap.`,
      does: [(s) => { s.you.wealth -= 60; s.you.inside!.juice = Math.max(0, s.you.inside!.juice - 5); }],
      ends: `A carton of cigarettes changed hands.`,
    },
    crew: {
      if: (s) => inmates(s.w, s.you.inside?.prison).some((m) => m.outfitId !== null && m.outfitId === s.you.outfitId && m.id !== s.you.id),
      say: `"Let your people handle it."`, hint: `They will. Everyone will know you sent them.`,
      does: [(s) => { const men = crew(s); if (men.length) beating(s.c, men[0], other(s), 'in the yard'); earnJuice(s.w, s.you, 'crew_cover', 2); }],
      ends: `{other} learned who your friends are.`,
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
  words: `{trialguard} says {trialguardhe} can carry letters, look the other way, and see that [people of his own? your people inside are|you are] left alone. For a consideration.`,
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
