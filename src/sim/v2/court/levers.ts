// The Back Room's levers for the court: a case of any kind, tomorrow morning.
import type { CheatDef } from '../cheats';
import { era, free, isAlive, me, type Z } from '../kit';
import { knowsOf, keep } from './deal';
import { list, prosecutor } from './court';
import { casesNow, inCourt } from './state';
import type { MatterV2 } from './types';

const SOON = 'It\'s tomorrow morning, at ten.';
const can = (z: Z) => (!prosecutor(z.w) ? 'There\'s nobody to prosecute.' : inCourt(z.w) ? 'You\'re in court now.' : !free(z.w, z.me) ? 'Not from where you are.' : undefined);
const on = (z: Z, m: MatterV2, self = false, scene = 'v2_trial') => { const x = casesNow(z.w); x.docket = x.docket.filter((d) => d.matter.who !== m.who); list(z.c, m, { grade: 1, self, scene, days: 0 }); return SOON; };
const friends = (z: Z) => Object.values(z.w.people).filter((p) => p.id !== z.me.id && p.outfitId !== null && p.outfitId === z.me.outfitId && free(z.w, p));
export const courtLevers: { key: string; label: string; tip: string; cheats: Record<string, CheatDef> } = {
  key: 'court', label: 'THE COURTROOM', tip: 'Cases that you go in for yourself. They\'re heard the next morning, once any letters have been answered.', cheats: {
    own: { label: 'You\'re in the dock', hint: 'You were seen on a job. Two years, if it goes badly.', can, run: (z) => on(z, { key: 'pinch', who: z.me.id, years: 2, crime: 'the payroll job', hood: z.me.hood }) },
    friend: { label: 'One of yours is in the dock', hint: 'You sit behind, and pass the questions along.', can: (z) => can(z) ?? (friends(z).length ? undefined : 'You have nobody.'), run: (z) => { const p = z.c.rng.pick(friends(z)); return on(z, { key: 'friend', who: p.id, years: 2, crime: 'the fur warehouse', hood: p.hood }); } },
    client: { label: 'A client', hint: 'A stranger who needs a lawyer, and has decided that it\'s you.', can, run: (z) => { const p = z.c.rng.pick(Object.values(z.w.people).filter((q) => isAlive(q) && q.outfitId === null && q.houseId !== z.me.houseId && z.w.day - q.born > 8000 && z.w.day - q.born < 25000)); return on(z, { key: 'client', who: p.id, years: 1, crime: 'the fur warehouse', hood: p.hood, fee: era(z.w, 90) }, true); } },
    reckoning: { label: 'The prosecutor takes the stand', hint: 'As if you\'d met for years. They say that you bought a juror.', can, run: (z) => { const da = prosecutor(z.w)!, k = knowsOf(z.c, da.id); k.faced = Math.max(5, k.faced); k.won = Math.max(3, k.won); k.first ??= Math.max(1, z.w.day - 1500); keep(z.c, da.id, 'note', '“You fought well today.”', 'A note, by hand'); keep(z.c, da.id, 'slip', '“Fifty dollars.”', 'A receipt'); return on(z, { key: 'bought', who: me(z.w).id, years: 3, crime: 'a juror who was paid', hood: z.me.hood }, false, 'v2_reckoning'); } },
    clean: { label: 'Forget every case', hint: 'The list is empty, and no prosecutor remembers you.', can: (z) => (inCourt(z.w) ? 'You\'re in court now.' : z.w.v2?.court ? undefined : ''), run: (z) => { const x = casesNow(z.w); x.docket = []; x.knows = {}; x.past = []; return 'There was a flood in the basement of the courthouse.'; } },
  },
};
