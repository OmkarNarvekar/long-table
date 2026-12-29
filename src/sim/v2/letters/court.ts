// Somebody on the stairs who needs a lawyer, and the player is one. (The court's other letters list the lawyers that can be had, so they are
// live cards, beside their mechanic.)
import { labelOf } from '../../jobs';
import { SumPart } from '../../directors/parts';
import { He } from '../../text';
import { crimeOf, list } from '../court/letters';
import { jobOf } from '../court/state';
import { era, isAlive } from '../kit';
import { him, NotePart } from './kit';
import { Matter, Silent } from './own_cover';

export const COURT_LETTERS = [
  new Matter('v2_client', {
    stamp: 'THE LAW', art: 'court', waits: null,
    formula: new Silent('who'),
    cast: {
      who: him(),
      fee: new SumPart(({ w }) => era(w, 45)),
      piece: new NotePart(({ w }, so) => { const j = jobOf(w, Number(so.job)); return j ? `“${labelOf(j)}”` : ''; }, true),
      where: new NotePart(({ w }, so) => w.hoods[jobOf(w, Number(so.job))?.hood ?? w.people[Number(so.who)].hood].name),
    },
    title: 'Somebody needs a lawyer',
    words: '{who.full} was on your stairs this morning, holding a hat with both hands. The police say that {who.he} was in on [piece? {piece}|something], over on {where}. {who.He} says that {who.he} has never been in on anything, and that {who.he} wouldn\'t know how. You\'ve been lied to by a lot of people, and you don\'t think that this is one of them.',
    auto: 'no',
    answers: {
      take: {
        is: 'help', say: '"Sit down, and start at the beginning."', hint: '{fee} if you win, and a third of it if you don\'t.',
        does: [(s) => { const p = s.p('who')!, j = jobOf(s.w, Number(s.x.job)); list(s.c, { key: 'client', who: p.id, job: j?.id, years: s.rng.int(1, 4), crime: crimeOf(s.c, j?.id), hood: j?.hood ?? p.hood, fee: s.n('fee'), did: j?.leader }, { grade: 0, self: true, scene: 'v2_trial' }); }],
        ends: '{who.He} started at the beginning. It was about {who.his} grandfather. It\'ll be heard in a few weeks. The date is on the page about the law.',
      },
      no: { is: 'refuse', say: '"I\'m very busy just now."', hint: 'Somebody else can have it.', ends: '{who.He} thanked you, and went down the stairs very carefully.' },
    },
  }, {
    // he has died since he was on the stairs
    settled: (s) => { const p = s.p('who')!; return isAlive(p) ? undefined : `${He(p)} thanked you, and went down the stairs very carefully.`; },
  }),
];
