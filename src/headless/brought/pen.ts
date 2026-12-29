// What the pen brings its cards with (pen/home.ts), for npm run check:cards.
import type { Cast } from '../../sim/director';
import { cornerOf, oldMan } from '../../sim/corner/kit';
import { minders, wayOf } from '../../sim/pen/home';
import { makePen } from '../../sim/pen/kit';
import { sendToPrison } from '../../sim/prison';
import type { Person } from '../../sim/types';
import { closeKin, isAlive, type Ctx } from '../../sim/world';

const ROLES = ['laundry', 'cook', 'clerk', 'medic', 'store', 'mate'], NAMES = ['Doyle', 'Russo', 'Katz', 'Volkov', 'Harper', 'Kearney'];

export const BROUGHT = {
  // what came of the thing that he was arranging, as fix.ts writes it
  pen_done: (): Cast => ({ k: 'none', t: 'It came off, and nobody was any the wiser.' }),
  pen_hole: (c: Ctx, p: Person): Cast | undefined => {
    sendToPrison(c, p, 'coldwater', c.w.day + 2000, 'a warehouse job'); c.w.player.pen = makePen(c); c.w.pending = [];
    return c.w.player.pen ? {} : undefined;
  },
  pen_back: (c: Ctx, _p: Person, n: number): Cast | undefined => {
    const k = cornerOf(c.w), m = minders(c.w)[0]; if (!m) return;
    k.minder = { id: m.id, since: c.w.day - (n % 2 ? 700 : 100), own: [10, 50, 85][n % 3], kept: n % 4 < 2 ? 90 : 0, way: wayOf(m), log: [] };
    return { who: m.id };
  },
  pen_gate: (c: Ctx, p: Person, n: number): Cast | undefined => {
    if (n % 2 && n % 4 !== 3 && !oldMan(c.w)) return;
    const kin = closeKin(c.w, p).find((q) => isAlive(q))?.id ?? -1, m = minders(c.w)[0]?.id ?? -1, empty = n % 4 === 3;
    return { home: empty || n % 3 === 2 ? -1 : kin, left: kin, old: empty ? 0 : n % 2, mind: empty ? -1 : m, keys: n % 2, years: n % 2 ? 7 : 1 };
  },
  pen_friend: (_c: Ctx, _p: Person, n: number): Cast => ({ n: NAMES[n % NAMES.length], r: ROLES[n % ROLES.length] }),
};
