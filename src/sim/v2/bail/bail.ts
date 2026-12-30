// The sub-director for bail. It answers when somebody of the player's has been taken, puts on the night at the courthouse, and keeps an eye
// on the bonds that come out of it. It asks the room who could help, and never knows who that is.
import { director, Scene, SubDirector, type Cast, type Word } from '../../director';
import { bumpGen } from '../../world';
import { free, isAlive, me, mine, leads, type Ctx, type Part, type Person, type World } from '../kit';
import { bailOf, nightOn } from './kit';
import { monthly, PAPER_CALLS, weekly } from './bonds';
import { openNight, pressNight, type PressB } from './night';
import { bailView, nightView } from './view';

const men = (w: World, x: Cast) => String(x.men ?? '').split(' ').map((id) => w.people[Number(id)]).filter((p): p is Person => isAlive(p));
/** The night itself. It stays on until the last of them has come down the steps, or hasn't. */
class NightCourt extends Scene {
  get runs() { return true; }
  still(c: Ctx) { return !!nightOn(c.w); }
  alone() {}
  open(c: Ctx, x: Cast): boolean { return !!openNight(c, men(c.w, x), { why: x.why === 'charge' ? 'charge' : 'raid', hood: Number(x.hood), hot: Number(x.hot ?? 0), inv: x.inv === undefined ? undefined : Number(x.inv) }); }
}
const NIGHT = new NightCourt('v2_bail_night');
class Bail extends SubDirector {
  readonly name = 'bail';
  scenes() { return [NIGHT]; }
  hears(c: Ctx, word: Word): Cast | undefined {
    const { w } = c, x = word.about; if (word.what !== 'taken' || !x || !w.v2 || w.player.auto || nightOn(w) || !free(w, me(w))) return undefined;
    const them = men(w, x); if (!them.length) return undefined; director.bring(c, NIGHT.id, x, true); return nightOn(w) ? { night: nightOn(w)!.id } : undefined;
  }
}
function press(c: Ctx, a: PressB) {
  const n = nightOn(c.w), r = pressNight(c, a); bumpGen(c.w);
  if (n && !nightOn(c.w)) director.report(c, NIGHT.id, {}, { ending: n.men.some((m) => m.end?.k === 'talked') ? 'talked' : 'home', changed: n.men.map((m) => m.id), size: 0.4 });
  return r;
}
/** A big case: whoever of ours was refused bail at dawn is still in the building. */
export function charged(c: Ctx, inv: { id: number; outfit: number; defendants?: { id: number; bail: boolean; cooperating?: boolean }[] }) {
  const { w } = c, o = mine(w); if (!o || o.id !== inv.outfit || !leads(w, o) || w.player.auto || !free(w, me(w))) return;
  const them = (inv.defendants ?? []).filter((d) => !d.bail && !d.cooperating && d.id !== me(w).id).map((d) => w.people[d.id]).filter((p) => p?.inside?.pretrial).slice(0, 5); if (!them.length) return;
  director.callOut(c, { what: 'taken', about: { men: them.map((p) => p.id).join(' '), why: 'charge', hood: me(w).hood, hot: 0, inv: inv.id } });
}
export const bail: Part = {
  key: 'bail', charged, begin: (c) => { delete c.w.v2!.bail; return false; }, wire: () => { director.hire(new Bail(), PAPER_CALLS); }, week: weekly, month: monthly, holding: (w) => !!nightOn(w),
  pages: { bail: bailView, bailnight: (z) => nightView(z.c) }, commands: { bail: (c, a) => press(c, a as PressB) },
  keep: (w) => { const b = w.v2?.bail; return b ? [...b.lenders.map((l) => l.id), ...b.bonds.flatMap((x) => [x.who, x.by, ...(x.on.key === 'kin' && x.on.id !== undefined ? [x.on.id] : [])]), ...(b.night?.men.map((m) => m.id) ?? [])] : []; },
};
export { bailOf };
