// The men he works beside: who is short, who is sore, and who wants to be spoken for.
import { addSecret } from '../../acts';
import { crew, inLife } from '../../scenekit';
import { Caught } from '../formula';
import { Mates, Over } from '../people';
import { Bond, Dread, Esteem, Gain, Owes, Pay, Rises, Standing, Wound } from '../results';
import { costsAbout, scenes } from '../scene';

const scene = scenes({ stamp: 'THE TABLE', art: 'table' });

const partnerSkims = scene('partner_skims', {
  mood: 'tense', size: 0.55,
  formula: new Caught('mate', 22),
  stamp: 'THE ENVELOPES', art: 'envelope', every: 48, weight: (s) => (inLife(s.you) && crew(s.w, s.you).length ? 1.6 : 0),
  cast: { mate: new Mates({ also: (q) => q.rank === 'associate' || q.rank === 'soldier' }), up: new Over('above', { optional: true, also: (q, _c, x) => q.id !== Number(x.mate) }), cost: costsAbout(400, 1200) },
  title: `{mate} is skimming`,
  words: `You and {mate.name} split the collections on two streets, and for three months the second street has come in light. You counted it yourself last week, before {mate.he} did, and then watched {mate.him} count it, with a wet thumb, sweating. About {cost} so far, a bit at a time, the way people do when they mean to pay it back and never do. Nobody else knows. Yet.`,
  answers: {
    quiet: {
      is: 'spare', say: `"Take {mate.him} aside. {mate.He} pays it back, and now {mate.he} owes me. For life."`, hint: `{mate.He} keeps {mate.his} life. You keep {mate.him}.`,
      does: [new Dread('mate', 'kept_secret', 6), new Owes('mate', 'kept_secret', 22), new Gain('cost', 2)],
      ends: `You took {mate} for coffee and told {mate.him} the number to the dollar. {mate.He} went white and then red and then paid half that night, out of a coffee can, and the rest by Christmas. There's nobody more reliable in the crew now. {mate.He} is also afraid of you, and has taken up the rosary, and neither of those hurts.`,
    },
    share: {
      is: 'use', say: `"Half for me, and we both keep counting wrong. Smile."`, hint: `More money. A secret you share with a thief.`,
      does: [new Gain('cost', 2), new Bond('mate', 'kept_secret', 10), (s) => { const q = s.p('mate')!; addSecret(s.w, s.you, { kind: 'skim', severity: 2, about: q.id }); addSecret(s.w, q, { kind: 'skim', severity: 2, about: s.you.id }); }],
      ends: `{mate} understood immediately, which tells you how many times {mate.he} has had this conversation before. The second street comes in lighter now, and your half comes to you in a folded newspaper on Tuesdays, like a racing form. Two people know. That's one more than is safe.`,
    },
    report: {
      is: 'tell', if: 'up', say: `"Tell {up}. It is the rule."`, hint: `What happens to {mate.him} then is not up to you.`,
      does: [new Standing(3), new Esteem('up', 'warned_boss', 10)],
      goes: [
        { odds: 0.35, does: [new Wound('mate', 'sold_out', 25), new Rises('mate', -20)], ends: `{mate} was taken for a drive by two men from another crew. {mate.He} came back, which not everybody does, minus two fingers and the second street. {mate.He} hasn't spoken to you since, except once, at a wedding, to say good evening, very slowly, with the hand in {mate.his} pocket.` },
        { does: [new Wound('mate', 'sold_out', 18), new Rises('mate', -12)], ends: `{mate} paid it back with interest, in front of {up}, with {mate.his} hat in {mate.his} hand, and got moved to a crew in another borough. {mate.He} knows who told. People like that wait a long time, and they send a nice card first.` },
      ],
    },
    nothing: {
      is: 'leave', say: `"Say nothing. I'll count it myself from now on."`, hint: `The skimming stops or it does not. Either way, {mate.he} does not know you know.`,
      goes: [
        { odds: 0.5, ends: `The second street came in right the following week, and every week after. Maybe {mate} noticed you counting. Maybe {mate.he} just lost {mate.his} nerve. You'll never know which, and you'll never trust {mate.him} with a sandwich again.` },
        { does: [new Pay('cost', 4)], ends: `The second street kept coming in light. You made it up from your own pocket for a while, so the envelope upstairs would come out right, and then you couldn't anymore, and now you have a problem bigger than the one you started with, and it's yours.` },
      ],
    },
  },
});

export const PARTNER_CARDS = [partnerSkims];
