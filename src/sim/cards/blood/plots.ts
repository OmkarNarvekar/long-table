// Somebody means to kill him, and he has heard; or he meant to kill somebody, and they have.
import * as acts from '../../acts';
import * as favours from '../../favours';
import { resolvePlotAgainst } from '../../events';
import * as schemes from '../../schemes';
import { him } from '../../text';
import { isAlive, skill } from '../../world';
import type { Answer } from '../card';
import { EVENT } from '../formula';
import type { Stage } from '../stage';
import { blow, BossOf, Named } from './kit';

/** One of the four things that can be done about it. `first` is what is done before, whichever it is. */
const against = (k: string, first?: (s: Stage) => void): Pick<Answer, 'does' | 'ends'> => ({
  does: [(s) => { first?.(s); s.x.out = resolvePlotAgainst(s.c, s.p('plotter')!, k) ?? ''; }],
  ends: `{blout}`,
});
/** What can be done about a plot, however he came to hear of it. */
const about = (first?: (s: Stage) => void): Record<string, Answer> => ({
  first: { say: `"Get to {plotter} first."`, hint: `A murder plot, already well along.`, ...against('first', first) },
  confront: { say: `"Sit {plotter.him} down. Let {plotter.him} say it to my face."`, hint: `Presence. It may end it. It may tell {plotter.him} to hurry.`, ...against('confront', first) },
  boss: { if: ['boss', (s) => isAlive(s.p('boss')) && s.x.boss !== Number(s.x.plotter)], say: `"I am going to see {boss.name}. Today."`, hint: `Protection, and a debt.`, ...against('boss', first) },
  leave: { say: `"I have an aunt upstate. I will visit her. A long visit."`, hint: `Out of reach. Out of sight. Out of mind, at the table.`, ...against('leave', first) },
});

const plotFound = blow('A WARNING', 'telephone')('plot_found', {
  formula: EVENT,
  cast: { plotter: new Named(), boss: new BossOf() },
  title: `{plotter.name} is asking about you`,
  words: `Which barber. Which church. What time you leave the house, and by which door. {plotter.full} has been asking around the neighbourhood, over coffee, like it was nothing. Men who ask those questions are not planning a surprise party.`,
  answers: about(),
  auto: (s) => (skill(s.you, 'nerve') >= 9 ? 'first' : 'leave'),
});

const warned = blow('A WARNING', 'telephone')('warned_of_plot', {
  formula: EVENT,
  cast: { plotter: new Named(), informer: new Named(), boss: new BossOf() },
  title: `{informer} came to you`,
  words: `The knock comes after midnight, soft, the way a {informer.man} knocks who does not want the neighbours up. It is {informer.full}, with {informer.his} hat in {informer.his} hands, wringing it like a wet towel. {plotter.full} means to kill you. {informer} was asked to help. {informer.He} came to you instead.\n\nYou owe {informer.him} now. Make it a good one, because you will be paying on it for the rest of your life.`,
  answers: about((s) => favours.grantFavour(s.c, s.p('informer')!, s.you, 'life', `warned ${him(s.you)} of a plot against ${s.you.sex === 'm' ? 'his' : 'her'} life`)),
  auto: (s) => (skill(s.you, 'nerve') >= 9 ? 'first' : 'boss'),
});

const low = { ends: `You lay low. [a man? You did not shave for three days and you|You] slept with the lamp on.` };

const betrayed = blow('SOLD OUT', 'telephone')('plot_betrayed', {
  formula: EVENT,
  cast: { informer: new Named(), target: new Named() },
  title: `{informer} talked`,
  words: `{target.full} knows what you were planning. {target.He} even knows the day. Only one {informer.man} could have told {target.him}, and it was {informer.full}, [a mother living? who shook your hand at the club last week and asked after your mother.|who shook your hand at the club last week.]`,
  answers: {
    kill: {
      say: `"{informer} first. Then the rest."`, hint: `A murder plot against the man who sold you.`,
      goes: [
        { when: (s) => isAlive(s.p('informer')), does: [(s) => { schemes.startScheme(s.c, 'murder', s.you, s.p('informer')!, 'he talked'); }], ends: `Next time you will be more careful who you ask. {informer} will not be around to see it.` },
        low,
      ],
    },
    peace: {
      say: `"I am going to {target} with my hat in my hand, before it is too late."`, hint: `Swallow it. Maybe live.`,
      goes: [
        { when: (s) => isAlive(s.p('target')), odds: 0.4, does: [(s) => acts.reconcile(s.c, s.you, s.p('target')!, 'at a christening')], ends: `It held, for now. You shook hands in front of the priest, and both of you smiled with your teeth.` },
        { when: (s) => isAlive(s.p('target')), ends: `{target} was out, said the boy at the door, and the boy was sweating.` },
        low,
      ],
    },
    low: { say: `"I am sick. I am in bed. Tell them I am very sick."`, hint: `Go quiet and wait to see who comes.`, ...low },
  },
  auto: 'kill',
});

export const PLOT_CARDS = [plotFound, warned, betrayed];
