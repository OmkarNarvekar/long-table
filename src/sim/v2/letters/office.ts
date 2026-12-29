// The letters of the Office (v2/office.ts). The vote for a Pencil lists whoever has put his name in, and is a live card there.
import { addWords } from '../../cards/say';
import { He, he, his, His, nm } from '../../text';
import { age, remember } from '../../world';
import { consOf, goUp } from '../office';
import { me, mine, skill } from '../kit';
import { him, letters, Plea } from './kit';
import { bare, then, TOLD } from './own_high';

addWords({
  v2_why_up: (s) => { const p = s.p('who')!; return age(s.w, p) > 45 ? `${His(p)} knees are bad, and ${he(p)} says that the street has got younger.` : (p.heat ?? 0) > 25 ? `A detective has been to ${his(p)} mother's twice this month.` : `${He(p)} hasn't been sleeping since the business in the spring.`; },
});

const family = letters({ stamp: 'THE FAMILY', art: 'paper' });
const upstairs = (k: 'yes' | 'no') => then((s) => {
  const { w, rng } = s, p = s.p('who')!, o = mine(w); if (!o || p.outfitId !== o.id) return;
  if (k === 'yes') { goUp(w, o, p); remember(w, p.id, me(w).id, { kind: 'debt', act: 'let_it_go', w: 14 }); return `${He(p)} shook your hand and went up. An hour later a paper bag came down on a string, with a bun in it.`; }
  const cn = consOf(w, o); if (cn && rng.chance(0.3 + skill(cn, 'presence') / 60)) { goUp(w, o, p, true); return `On Tuesday ${he(p)} wasn't there. ${nm(cn)} says that ${he(cn)} was sure you had been told.`; }
  remember(w, p.id, me(w).id, { kind: 'slight', act: 'kept_down', w: 10 }); return `${He(p)} said that ${he(p)} understood. ${He(p)} has been standing in the doorway ever since, very straight.`;
});

export const OFFICE_LETTERS = [
  family('v2_up', {
    formula: bare(new Plea('who')),
    cast: { who: him() },
    title: ['One of yours wants a chair', '{who.He}\'s tired of standing in doorways', '{who.He} has asked about the stairs'],
    words: '{who.full} has asked if {who.he} could go upstairs. {v2_why_up} {who.He} would still be one of us. {who.He} just wouldn\'t be one of yours.',
    auto: 'yes',
    answers: {
      yes: { is: 'help', say: '"Go on. Take a cushion."', hint: 'You lose a man, and gain a friend at a desk.', ends: TOLD, does: upstairs('yes') },
      no: { is: 'refuse', say: '"I need you down here."', hint: 'The consigliere may take {who.him} anyway.', ends: TOLD, does: upstairs('no') },
    },
  }),
];
