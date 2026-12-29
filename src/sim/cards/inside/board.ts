// The parole board.
import { EVENT } from '../formula';
import { Heat, Name, Standing } from '../results';
import { costs, scenes } from '../scene';
import { sooner } from './kit';

const scene = scenes({ stamp: 'THE BOARD', art: 'court' });

const parole = scene('parole', {
  mood: 'tense', size: 0.7,
  formula: EVENT,
  every: 24, weight: (s) => { const until = s.you.inside?.until ?? s.you.prisonUntil; return until && until - s.w.day > 300 ? 1.8 : 0; },
  needs: ['serving a sentence'],
  cast: { cost: costs(2500) },
  title: `The parole board`,
  words: `You go before the parole board on Thursday. Three men at a table, a stenographer chewing a pencil, a file with your name on it as thick as a phone book. They want to hear that you are sorry, and changed, and that an honest employer is holding a job for you. A lawyer who knows them says one of the three has a son in a college he can't afford. He says it twice, so you will hear it. Your release date as things stand is {penout}.`,
  answers: {
    sorry: {
      say: `"I'm sorry. I've had time to think. I'm a changed [a man?man|woman]."`, hint: `Presence {presence}. They have heard it before. Sometimes they believe it.`,
      goes: [
        { odds: (s) => 0.3 + s.you.skills.presence / 50, does: [sooner(365), new Name('honour', -1)], ends: `You said it well, hands flat on the table, voice low, [a man?tie knotted tight|collar buttoned tight]. One of them asked about your mother, and you told him the truth, and that did more than all the rest. Parole granted, a year early. Some of the [a man?men|women] on your tier think you said too much. Most of them are jealous, and they are right to be.` },
        { ends: `You said it, and they wrote it down, and the man in the middle looked at the clock, and then at the clock again. Denied. Next hearing in a year. You were not sorry in there. You are sorry now.` },
      ],
    },
    college: {
      cost: 'cost', say: `"Tell the lawyer to take an interest in the college fees."`, hint: `{cost}. One vote, bought. Two are needed.`,
      goes: [
        { odds: 0.6, does: [sooner(540)], ends: `The vote you bought voted for you, and the man beside him, who had been undecided, voted with him, the way undecided men do. Parole, eighteen months early. The son is studying engineering, you hear. He will build a bridge someday, and some poor sap will drive over it, not knowing.` },
        { does: [new Heat(6)], ends: `The vote you bought voted for you. The other two did not. One of the two men had heard something about the college fees, and he wrote something in your file in red ink and underlined it, hard, so it came through the back.` },
      ],
    },
    proud: {
      say: `"I got nothing to say to this board. Not a word."`, hint: `The [a man?men|women] inside will hear about it with respect. The board will not.`,
      does: [new Name('menace', 2), new Standing(3)],
      ends: `You said nothing for eleven minutes while they asked their questions. The stenographer wrote down eleven minutes of nothing. Denied, naturally. That night the tier gave you a cake, made from things that are not supposed to go in a cake, with a candle made from a pencil and a match.`,
    },
  },
});

export const BOARD_CARDS = [parole];
