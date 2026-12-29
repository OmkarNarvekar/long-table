// The Back Room's levers for the microphone: each of its rooms, by itself, in any year.
import type { CheatDef } from '../cheats';
import { free, me, P, type Z } from '../kit';
import { somebody } from '../../somebody';
import { openHearing } from './hearing';
import { onAir, tapeNow } from './kit';
import { byItself, goHome, openMeeting, roomOf, table } from './meeting';
import { openPlay, sortFor } from './thursday';

const need = (z: Z) => (!free(z.w, me(z.w)) ? 'Not from where you are.' : onAir(z.w) ? 'There\'s one going on.' : !roomOf(z.w) || !table(z.w).length ? 'You need an outfit, and a place to eat.' : undefined);
export const tapeLevers: { key: string; label: string; tip: string; cheats: Record<string, CheatDef> } = {
  key: 'tape', label: 'THE MICROPHONE', tip: 'The three rooms of The recording, without the story. The story itself is with the set pieces, and starts in 1962.', cheats: {
    meet: { label: 'Dinner on a Thursday', hint: 'Five things to say, and it\'s all being kept.', can: need, run: (z) => (openMeeting(z.c, z.rng.pick(table(z.w))?.id) ? 'There\'s veal.' : 'Nobody came.') },
    play: { label: 'Something for them to listen to', hint: 'You know about it. Write them an evening.', can: need, run: (z) => { const e = somebody(z.c, { age: [28, 60] }); tapeNow(z.w).play = undefined; return e && openPlay(z.c, e.id, sortFor(z.c), z.rng.pick(table(z.w))?.id) ? 'Somebody has put the headphones on.' : 'There\'s nobody to listen.'; } },
    court: { label: 'It\'s played in court', hint: 'Whatever you said the last time. If there isn\'t a last time, somebody says it for you.', can: need, run: (z) => { const t = tapeNow(z.w); if (!t.reel.length) { openMeeting(z.c); byItself(z.c); goHome(z.c); } return openHearing(z.c, 1) ? 'They\'ve found a plug.' : 'There\'s nothing on it.'; } },
    pages: { label: 'The pages, with the pencil notes', hint: 'What whoever was listening thought of the last performance.', can: (z) => need(z) ?? (tapeNow(z.w).play?.script.length && P(z.w, tapeNow(z.w).play!.ear) ? undefined : 'You haven\'t put one on.'), run: (z) => { tapeNow(z.w).pages = true; return 'There\'s an envelope.'; } },
  },
};
