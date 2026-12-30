import type { CheatDef } from '../cheats';
import { die } from '../../life';
import { free, me, P, raise, type Z } from '../kit';
import { owedOf } from './kit';
import { asks, brings, now } from './owed';
const need = (z: Z) => (free(z.w, me(z.w)) ? undefined : 'Not from where you are.'), tin = (z: Z) => owedOf(z.w)?.tins[0];
export const owedLevers: { key: string; label: string; tip: string; cheats: Record<string, CheatDef> } = {
  key: 'owed', label: 'WHO OWES WHAT', tip: 'Loans, debts, and biscuit tins. They\'re on a page of their own under What You Own.', cheats: {
    ask: { label: 'Somebody wants to borrow some', hint: 'They\'ll say what it\'s for.', can: need, run: (z) => (now(z.c, asks(z.c)) ? 'They\'re outside.' : 'Nobody on your street is short.') },
    tin: { label: 'Somebody has brought you a tin', hint: 'To look after.', can: need, run: (z) => (now(z.c, brings(z.c)) ? 'It\'s under a coat.' : 'Nobody has anything to hide.') },
    back: { label: 'They\'ve come for it', hint: 'The first tin under your floor.', can: (z) => need(z) ?? (tin(z) ? undefined : 'You aren\'t looking after anything.'), run: (z) => { raise(z.c, 'v2_d_back', { who: tin(z)!.id }, true); return 'He\'s in the hall.'; } },
    dead: { label: 'They won\'t be coming for it', hint: 'Whoever left the first tin with you dies tonight.', can: (z) => need(z) ?? (tin(z) ? undefined : 'You aren\'t looking after anything.'), run: (z) => { const t = tin(z)!, p = P(z.w, t.id); if (p && p.died === undefined) die(z.c, p, 'his heart'); raise(z.c, 'v2_d_theirs', { dead: t.id }, true); return 'There was a telephone call.'; } },
  },
};
