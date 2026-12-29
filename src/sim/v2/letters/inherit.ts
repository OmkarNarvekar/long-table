// The two letters of the handing on (v2/inherit.ts) whose answers are always the same. The ones about the days after are live cards there.
import { addWords } from '../../cards/say';
import { He, he, his } from '../../text';
import { remember } from '../../world';
import { OLD_MAN } from '../data/heirs';
import { join } from '../gangs';
import { words } from '../inherit';
import { known, loyalty, me, members, mine, skill, v2 } from '../kit';
import { EVENT, letters, type Stage } from './kit';
import { Of, then, TOLD } from './own_high';

const days = (s: Stage) => v2(s.w).days!;
const dadOf = (s: Stage) => s.w.people[days(s).dad];
addWords({
  v2_gone: (s) => dadOf(s).first,
  v2_oldman: (s) => words(s.w, OLD_MAN[Number(s.x.n)], days(s)),
});

const left = letters({ stamp: 'WHAT HE LEFT', art: 'paper' });

export const INHERIT_LETTERS = [
  left('v2_clean', {
    formula: EVENT,
    title: 'The one they kept out of it',
    words: 'You were never told anything, and you learned early not to ask. {v2_gone} used to say that one of you was going to have clean hands. Now there are two men in the hall with their hats off. They\'d like to know if you are coming. They won\'t ask twice, and the taller one looks as if he hopes that you\'ll say no.',
    auto: 'in',
    answers: {
      in: { say: 'Get your coat', hint: 'You\'ll start near the bottom, with a famous name.', ends: TOLD, does: then((s) => clean(s, 'in')) },
      corner: { say: 'Go down to the corner yourself', hint: 'On your own, with whoever turns up.', ends: TOLD, does: then((s) => clean(s, 'corner')) },
      out: { say: 'Stay out of it', hint: 'There\'s money, and a good name for nobody in particular. The door stays open.', ends: TOLD, does: then((s) => clean(s, 'out')) },
    },
  }),
  left('v2_oldman', {
    formula: EVENT,
    domain: 'notices',
    cast: { dad: new Of(({ w }) => w.v2?.days?.dad) },
    title: '{dad} is only there for the warm',
    words: '{v2_oldman}',
    auto: 'ask',
    answers: {
      ask: { say: 'Ask {dad.his} advice, where people can see', hint: '{dad.He}\'s earned it. It puts off your own day.', ends: TOLD, does: then((s) => oldMan(s, 'ask')) },
      word: { say: 'Have a word with {dad.him}, at home', hint: 'It may hurt {dad.him}.', ends: TOLD, does: then((s) => oldMan(s, 'word')) },
      chair: { say: 'Move the radiator', hint: 'Everybody will understand.', ends: TOLD, does: then((s) => oldMan(s, 'chair')) },
    },
  }),
];

function clean(s: Stage, k: 'in' | 'corner' | 'out'): string {
  const { c, w } = s, d = days(s), h = me(w), id = v2(w).was?.outfit, dadO = Object.values(w.outfits).find((o) => !o.dissolved && o.id === (w.people[d.dad].outfitId ?? id));
  if (k === 'in' && dadO) { join(c, dadO, h, 'associate'); h.standing = Math.max(h.standing, 18); const cp = members(w, dadO).filter((p) => p.rank === 'capo').sort((a, b) => loyalty(w, b.id, d.dad) - loyalty(w, a.id, d.dad))[0]; h.capo = cp?.id ?? dadO.boss; d.signs++; return 'You got your coat. The taller one held the door, and looked at the floor. In the car somebody gave you a hat. It had been your size all along.'; }
  if (k === 'corner') { d.signs++; h.skills.nerve = Math.min(18, h.skills.nerve + 1); return 'You said that you\'d walk. By the time you got to the corner there were two boys there who had heard whose child you were, and one who hadn\'t. You liked that one best.'; }
  return 'You thanked them, and shut the door. You could hear them on the path, not saying anything. Then you heard them laugh, and it sounded like relief.';
}
function oldMan(s: Stage, k: 'ask' | 'word' | 'chair'): string {
  const { w, rng } = s, d = days(s), dad = w.people[d.dad], h = me(w);
  if (k === 'ask') { known(w, mine(w), 0, 5); d.until += 10; remember(w, dad.id, h.id, { kind: 'bond', act: 'asked_advice', w: 6 }); return `${He(dad)} gave it, and it was good. ${He(dad)} was so pleased that ${he(dad)} did it again, later, about the soup.`; }
  if (k === 'word') { if (rng.chance(0.45 + skill(h, 'presence') / 50)) { d.signs++; known(w, mine(w), 4); return `${He(dad)} looked at ${his(dad)} hands. "I know," ${he(dad)} said. "I hear myself doing it." ${He(dad)} comes on Thursdays now, and plays cards.`; } remember(w, dad.id, h.id, { kind: 'slight', act: 'kept_waiting', w: 10 }); return `${He(dad)} said that ${he(dad)} had only been keeping it warm for you. ${He(dad)} has not come in since, and everybody asks where ${he(dad)} is.`; }
  d.signs++; known(w, mine(w), 6, -6); remember(w, dad.id, h.id, { kind: 'humiliation', act: 'kept_waiting', w: 16 }); return `Two men carried it out while ${he(dad)} was at lunch. ${He(dad)} came back, and stood where it had been for a while with ${his(dad)} coat on.`;
}
