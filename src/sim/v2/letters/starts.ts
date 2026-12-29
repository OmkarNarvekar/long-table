// The ways in from nothing, after the first day of them: the prison gate, and the family that sends word. The step is beside its mechanic (starts.ts).
import { bumpGen, isAlive } from '../../world';
import { gameOf } from '../small';
import { me, v2 } from '../kit';
import { EVENT, him, letters, Story, type Stage } from './kit';
import { Later } from '../../directors/parts';
import { named } from './own';

const letter = letters({ stamp: 'THE GATE', art: 'door' });

/** Who would have him: whoever a man that he did time with belongs to, and failing that the nearest of the big families to his own people. */
const door = (s: Stage) => {
  const { w } = s, p = me(w), mate = (gameOf(w).mates ?? []).map((id) => w.people[id]).find((q) => q.outfitId !== null && w.outfits[q.outfitId!] && !w.outfits[q.outfitId!].small);
  return { mate, to: mate?.outfitId ?? Object.values(w.outfits).filter((o) => !o.small && !o.dissolved && v2(w).orgs[o.id]?.tier === 1).sort((a, b) => Number(b.heritage === p.heritage) - Number(a.heritage === p.heritage))[0]?.id };
};
const onHisOwn = { does: [(s: Stage) => { s.you.skills.presence = Math.min(18, s.you.skills.presence + 1); }], ends: 'You ate an orange on the bus and looked at every corner it went past. Most of them had somebody standing on them. Not all.' };
const taken = (s: Stage) => {
  const { w } = s, p = me(w), o = w.outfits[s.n('to')], capo = Object.values(w.people).find((q) => q.outfitId === o.id && q.rank === 'capo' && isAlive(q));
  p.outfitId = o.id; p.rank = 'associate'; p.capo = capo?.id; p.joined = w.day; bumpGen(w);
  if (capo) s.x.capo = capo.id;
};
const RESPECTED = 'They respected that, they said. One of them gave you a card with a telephone number on it and no name.';

export const STARTS_LETTERS = [
  letter('v2_gate', {
    formula: EVENT,
    cast: { mate: him(true), vouch: new Later() },
    title: 'They give you your own shoes back',
    words: `Four years at Coldwater, and they give you eleven dollars, a leaflet and your own shoes, which don't fit. The gate hardly makes a noise. [mate? {mate} got out a week before you and is waiting by the bus stop with a bag of oranges.|Nobody is waiting.] There are men on the inside who would vouch for you. Out here nobody has heard of you, there's a room at eleven dollars a month, and an officer wants to see your face every few weeks. You know how to open things. Somebody will pay for that.`,
    auto: 'own',
    answers: {
      free: { say: `"I'll work for whoever pays, and go home after."`, hint: 'Nobody owns you. The Work page has jobs on it already.', does: [new Story('You walked out of Coldwater in your own shoes.'), (s) => { s.you.skills.discretion = Math.min(18, s.you.skills.discretion + 1); }], ends: `You left your name in three bars and at a locksmith's. By the time you had found the room there was already a note under the door.` },
      family: {
        say: 'Go to a family, and say who can vouch for you', hint: `A door you could knock at. You will be somebody's man.`, does: [new Story('You walked out of Coldwater in your own shoes.')],
        goes: [
          { when: (s) => door(s).to !== undefined, does: [(s) => { const { mate, to } = door(s); gameOf(s.w).asking = { to: to!, day: s.w.day + 9 }; s.x.vouch = mate?.id ?? ''; }], ends: `[vouch? You gave them {vouch.name}'s name.|You gave them the name of the yard and what you did in it.] A man wrote something on his cuff. "Come back in a week," he said. "Wear different shoes."` },
          onHisOwn,
        ],
      },
      own: { say: '"I had four years to think. I want something of my own."', hint: 'It starts with two or three people and a step.', does: [new Story('You walked out of Coldwater in your own shoes.'), ...onHisOwn.does], ends: onHisOwn.ends },
    },
  }),
  letter('v2_taken', {
    formula: EVENT,
    cast: { to: named(), capo: new Later() },
    title: 'Different shoes',
    words: `The man with the cuff was there, and two others who looked at your hands. They had asked about you, and somebody inside had said that you were all right, and that you never borrowed anything. {to} could use a man who can open things. You would be an associate. It isn't much. You'd carry what you are given, and split what you earn, and nobody would touch you without asking them.`,
    gone: RESPECTED,
    auto: 'job',
    answers: {
      yes: { say: '"When do I start?"', hint: 'You are theirs, at the bottom, with a name behind you.', goes: [{ when: (s) => !!s.w.outfits[s.n('to')] && !s.w.outfits[s.n('to')].dissolved, does: [taken], ends: 'You start on Monday[capo?, with {capo.name}|]. Monday was a funeral, so you started by carrying a wreath.' }, { ends: RESPECTED }] },
      job: { say: `"I'd sooner be paid by the job."`, hint: 'You stay a free man. They know where you live.', ends: RESPECTED },
    },
  }),
];
