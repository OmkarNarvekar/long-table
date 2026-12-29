// A death outside.
import { NotePart } from '../../directors/parts';
import { note } from '../../scenekit';
import { nm } from '../../text';
import { isAlive, P } from '../../world';
import { EVENT } from '../formula';
import { Departed, Spouse } from '../family/kin';
import { Bond, Pay } from '../results';
import { costs, scenes } from '../scene';
import type { Stage } from '../stage';

const scene = scenes({ stamp: 'A DEATH', art: 'church' });
/** The wife or husband, the children, and his father's other children. */
const family = (s: Stage) => [s.you.spouse, ...s.you.children, ...(P(s.w, s.you.father)?.children ?? [])].map((id) => P(s.w, id)).filter((q) => isAlive(q) && q.id !== s.you.id);

const deathOutside = scene('death_outside', {
  mood: 'dark', size: 0.7,
  formula: EVENT,
  every: 6, weight: 3,
  cast: {
    dead: new Departed((p, c) => c.w.day - p.died! < 40 && p.cause !== 'witsec', { once: 'dout' }),
    cost: costs(1500), wreath: costs(100),
    day: new NotePart(({ w }, x) => ['Tuesday', 'Wednesday', 'Sunday'][w.people[Number(x.dead)].id % 3]),
    killed: new NotePart(({ w }, x) => (w.people[Number(x.dead)].killer !== undefined ? 'yes' : 'no')),
    /** Where the family buries its dead from. */
    rites: new NotePart(({ w }) => { const h = w.people[w.player.charId].heritage; return h === 'jewish' ? 'synagogue' : h === 'chinese' ? 'hall' : 'church'; }),
    mate: new Spouse({ optional: true }),
  },
  title: `{dead} is dead`,
  words: `The chaplain came to the cell himself, and he never comes to the cell. You knew before he sat down. {dead} died on {day}[killed:yes?, and not peacefully|]. The funeral is [rites:church?on Saturday at the church you were baptised in|][rites:synagogue?on Friday from the synagogue you were taken to as a child|][rites:hall?on Saturday from the hall your family has always used|]. A [a man?man|woman] inside can sometimes go to a funeral, in chains, with two guards, for one hour. Sometimes [a man?he|she] can't, and nobody tells [a man?him|her] why.`,
  answers: {
    furlough: {
      cost: 'cost', say: `"Ask the deputy warden. Tell the man I'll make it worth his while."`, hint: `{cost}. An hour at the graveside, in chains, in front of everyone.`,
      goes: [
        { odds: 0.75, does: [new Bond(family, 'attended_funeral', 8), (s) => note(s.c, s.you, `${nm(s.you)} stood at ${s.p('dead')!.first}'s grave in chains between two guards.`, [s.p('dead')!.id], 1, true)], ends: `They drove you to the cemetery in a grey car with the windows painted over. You stood at the grave in a borrowed coat that did not fit, wrists chained in front of you, and the family came one by one and kissed you, and the guards studied the sky. The whole neighbourhood saw. An old woman threw [catholic?a rosary|a flower] at your feet. Nobody will ever forget it, least of all you.` },
        { ends: `The deputy warden took the money, and the request went up the line and came back down it, denied, Saturday afternoon, after the funeral. The money never came back down the line. Money doesn't. It goes where the view is better.` },
      ],
    },
    flowers: {
      say: `"Send flowers. The biggest in the [rites:church?church|room]. Make the florist cry."`, hint: `The family will see your name on the card. That is all they will see.`,
      does: [new Pay('wreath'), new Bond(family, 'remembered', 3)],
      ends: `The flowers stood at the front of the [rites:church?church|room], the biggest wreath in the place, with a card the florist copied out in his best hand. Everybody read it. People counted the lilies.[mate? Your {mate.wife} kept the card.|]`,
    },
    alone: {
      say: `(Ask the chaplain to stay a while.)`, hint: `Nothing anyone outside will ever see.`,
      ends: `The chaplain stayed until lights out and did not try to say anything. At the end the chaplain said a prayer[catholic? in Latin|], low, and you said it along with the man, every word, and you had not known you remembered it. Your mother taught you that, on a kitchen floor, with a wooden spoon in her hand.`,
    },
  },
});

export const DEATH_CARDS = [deathOutside];
