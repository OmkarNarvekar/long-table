// Having somebody speak to somebody, before a case is heard. Whoever could is asked of the room, and it goes down against them.
import { nm } from '../../text';
import { acts, lim, P, type Z } from '../kit';
import { wasAsked, whoCould } from '../room';
import { casesNow } from './state';

const next = (z: Z) => [...(z.w.v2?.court?.docket ?? [])].sort((a, b) => a.day - b.day).find((d) => d.help === undefined && d.day > z.w.day);
acts('cx', {
  word: {
    label: 'Have somebody speak to the bench', hint: 'Before it\'s heard. The jury gets a kinder judge, and you get longer to ask your questions.', hours: 1, tip: 'One more juror starts on your side, and you can ask one more question. Whoever does it for you is carrying it from then on.',
    can: (z) => (!next(z) ? '' : !whoCould(z.c, 'bench').length ? 'You don\'t know anybody who could.' : undefined), subs: (z) => whoCould(z.c, 'bench').map((h) => ({ key: h.key, label: nm(z.w.people[h.who]), hint: h.how })),
    run: (z, _t, a) => { const d = next(z), h = whoCould(z.c, 'bench').find((x) => x.key === a); if (!d || !h) return 'It was too late in the day.'; const who = P(z.w, d.matter.who), t = wasAsked(z.c, h.key, 'bench', `Spoke to a judge about ${who ? nm(who) : 'a case'}`, 1.3); if (!z.rng.chance(lim(h.sure ?? 0.9, 0.2, 0.98))) { d.help = -1; return `${nm(z.w.people[h.who])} rang, and was told that the judge was at lunch, and that he'd be at lunch all week. ${t}`; } d.help = h.who; return `${nm(z.w.people[h.who])} spoke to somebody, at somebody's birthday. Nobody mentioned any case. ${t}`; },
  },
});
export const heard = (d: { help?: number }) => d.help !== undefined && d.help >= 0;
void casesNow;
