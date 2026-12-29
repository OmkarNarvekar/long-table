// How a case comes to court, and what a verdict does. Court itself never asks which of these it is hearing.
import { jail } from '../../prison';
import { addHeat, caseFor, caseStrength, defendantOf } from '../../law';
import { cover, holdOf, seatOfPerson, seatsOf, vacate } from '../../seats';
import { has, remember } from '../../world';
import { free, isAlive, isInside, known, lim, me, mine, P, pay, type Ctx, type Person } from '../kit';
import { Matter, Table } from './kit';
import type { MatterV2 } from './types';

type Of<K extends MatterV2['key']> = Extract<MatterV2, { key: K }>;
/** Somebody who was in the dock, and isn't the player, remembers who stood up for him. */
const thanks = (c: Ctx, p: Person, won: boolean) => { if (p.id !== me(c.w).id && isAlive(p)) remember(c.w, p.id, me(c.w).id, won ? { kind: 'debt', act: 'v2_court_freed', w: 20 } : { kind: 'bond', act: 'v2_court_tried', w: 6 }); };
const talked = (c: Ctx, won: boolean) => known(c.w, mine(c.w), won ? 4 : 1, won ? 4 : 0);

/** The police picked him up for a piece of work. */
class Pinch extends Matter<Of<'pinch'>> {
  readonly key = 'pinch';
  still(c: Ctx, m: Of<'pinch'>) { return isAlive(c.w.people[m.who]) && !isInside(c.w, c.w.people[m.who]); }
  odds(c: Ctx, m: Of<'pinch'>) { const { w } = c, p = w.people[m.who]; return lim(0.38 - (p.heat ?? 0) / 300 + (has(p, 'didtime') ? 0 : 0.04) + cover(w, p.outfitId, ['judge', 'da'], m.hood) * 0.3 + (m.alibi !== undefined ? 0.2 : 0), 0.1, 0.92); }
  weighs(c: Ctx, m: Of<'pinch'>) { const p = P(c.w, m.alibi); return p ? { jury: 1, asks: 0, note: `${p.first} ${p.last} has sworn that you were at ${p.sex === 'f' ? 'her' : 'his'} kitchen table all night. One of the jury believed every word.` } : { jury: 0, asks: 0 }; }
  settle(c: Ctx, m: Of<'pinch'>, won: boolean) {
    const p = c.w.people[m.who], a = P(c.w, m.alibi); talked(c, won);
    if (a) remember(c.w, m.who, a.id, { kind: 'debt', act: 'gave_alibi', w: 14 });
    if (won) addHeat(p, 12); else jail(c, p, m.years, m.crime.replace(/^the /, ''));
  }
}
/** An outfit's case, with a number on it. The law passes sentence itself, on the day: it only needs to be told what the jury said. */
class Charge extends Matter<Of<'charge'>> {
  readonly key = 'charge';
  still(c: Ctx, m: Of<'charge'>) { const inv = caseFor(c.w, m.inv), d = inv && defendantOf(inv, m.who); return !!d && !d.verdict && !d.plea && !d.cooperating && !d.fixed && isAlive(c.w.people[m.who]) && !c.w.people[m.who].fugitive; }
  odds(c: Ctx, m: Of<'charge'>) { const inv = caseFor(c.w, m.inv)!; return lim(0.88 - Math.min(1, caseStrength(c.w, inv, m.who) / 40) * 0.72 + (defendantOf(inv, m.who)?.tamper ?? 0), 0.05, 0.95); }
  weighs(c: Ctx, m: Of<'charge'>) {
    const { w } = c, inv = caseFor(w, m.inv)!, s = caseStrength(w, inv, m.who), d = defendantOf(inv, m.who)!, seat = seatsOf(w).find((x) => x.kind === 'judge' && x.key === (d.charge === 'murder' ? 'supreme' : 'sessions')), hold = seat && inv.agency === 'police' ? holdOf(w, seat, inv.outfit) : 'neutral', ours = ['owned', 'compromised', 'indebted'].includes(hold);
    return { jury: (s < 18 ? 1 : s > 38 ? -1 : 0) + ((d.tamper ?? 0) > 0.05 ? 1 : (d.tamper ?? 0) < 0 ? -1 : 0), asks: ours ? 1 : hold === 'crusader' ? -1 : 0, note: ours ? 'The judge knows whose friend you are, and is in no hurry today.' : hold === 'crusader' ? `The judge has said in the newspapers what ${P(w, seat?.holder)?.sex === 'f' ? 'she' : 'he'} thinks of people like you.` : undefined };
  }
  settle(c: Ctx, m: Of<'charge'>, won: boolean) { const inv = caseFor(c.w, m.inv), d = inv && defendantOf(inv, m.who); if (d) d.fixed = won ? 'acquitted' : 'guilty'; thanks(c, c.w.people[m.who], won); talked(c, won); }
}
/** One of his few was picked up on a job of his. */
class Friend extends Matter<Of<'friend'>> {
  readonly key = 'friend';
  still(c: Ctx, m: Of<'friend'>) { return free(c.w, c.w.people[m.who]); }
  odds(_c: Ctx, _m: Of<'friend'>) { return 0.4; }
  settle(c: Ctx, m: Of<'friend'>, won: boolean) { const p = c.w.people[m.who]; thanks(c, p, won); if (won) addHeat(p, 6); else jail(c, p, m.years, m.crime.replace(/^the /, '')); }
}
/** Somebody who has never done anything, and needs a lawyer. It pays, and somebody else did it. */
class Client extends Matter<Of<'client'>> {
  readonly key = 'client';
  still(c: Ctx, m: Of<'client'>) { return free(c.w, c.w.people[m.who]); }
  odds(_c: Ctx, _m: Of<'client'>) { return 0.45; }
  settle(c: Ctx, m: Of<'client'>, won: boolean) { const p = c.w.people[m.who]; thanks(c, p, won); pay(c.w, won ? m.fee : Math.round(m.fee / 3), `${p.first} ${p.last}'s case`); if (!won) jail(c, p, m.years, `${m.crime.replace(/^the /, '')}, which somebody else did`); }
}
/** They say that he bought a juror, and there is only one witness. */
class BoughtJuror extends Matter<Of<'bought'>> {
  readonly key = 'bought';
  still(c: Ctx, m: Of<'bought'>) { return free(c.w, c.w.people[m.who]); }
  odds(_c: Ctx, _m: Of<'bought'>) { return 0.4; }
  settle(c: Ctx, m: Of<'bought'>, won: boolean) {
    const { w } = c, p = w.people[m.who], seat = seatsOf(w).find((s) => s.kind === 'da'), da = P(w, seat?.holder); talked(c, won);
    if (!won) { jail(c, p, m.years, 'buying a juror'); return; }
    if (da && seat && seatOfPerson(w, da.id) === seat) { remember(w, da.id, p.id, { kind: 'slight', act: 'v2_court_finished', w: 20 }); vacate(c, seat, 'resigned'); }
  }
}
export const MATTERS = new Table<Matter<never>>([new Pinch(), new Charge(), new Friend(), new Client(), new BoughtJuror()] as unknown as Matter<never>[]);
export const matterOf = (m: MatterV2) => MATTERS.get(m.key) as unknown as Matter<MatterV2>;
