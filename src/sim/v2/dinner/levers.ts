// The Back Room's levers for the two dinners, by themselves, in any year.
import type { CheatDef } from '../cheats';
import { free, me, type Z } from '../kit';
import { invited } from '../scenes/data/seating';
import { dining } from './kit';
import { openMountain } from './mountain';
import { grudge, openPeace } from './peace';

const need = (z: Z) => (!free(z.w, me(z.w)) ? 'Not from where you are.' : dining(z.w) ? 'They\'re at the table now.' : invited(z.c).length < 7 ? 'There aren\'t enough of them to ask.' : undefined);
const peace = (knows: boolean) => (z: Z) => { const ids = invited(z.c), [g, t] = grudge(z.w, ids); openPeace(z.c, ids, g, t, knows); return 'They\'ve all come.'; };
export const dinnerLevers: { key: string; label: string; tip: string; cheats: Record<string, CheatDef> } = {
  key: 'dinner', label: 'DINNERS', tip: 'Two evenings where it matters who sits by whom. The stories that they belong to are with the set pieces.', cheats: {
    peace: { label: 'A peace dinner, and you counted the guns', hint: 'You know from the start that there\'s one in the room.', can: need, run: peace(true) },
    late: { label: 'A peace dinner, and you didn\'t', hint: 'You\'ll hear about it with the lamb.', can: need, run: peace(false) },
    hill: { label: 'Six chairs in the mountains', hint: 'Seat them, leave one out, and get three things agreed.', can: need, run: (z) => { openMountain(z.c, invited(z.c).slice(0, 6)); return 'It\'s snowing.'; } },
  },
};
