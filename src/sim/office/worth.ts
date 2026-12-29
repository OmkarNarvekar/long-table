// What an office is worth by the month, to whichever outfit holds it. The same rules for everybody: a rival with the longshoremen
// takes a cut off your pier, and you take one off his. What the player's outfit got is kept, so the page can say what he had for
// his money.
import type { Outfit, Seat, SeatKind } from '../types';
import type { Ctx } from '../world';
import { isAlive } from '../world';
import { members } from '../outfits';
import { liveOutfits } from '../family';
import { cashReserve, sentiment } from '../street';
import { payFor, ownerOf, officeName, racketBoost } from '../seats';
import { UNIONS } from '../data/seats';
import { addOutfitHeat, casesAgainst } from '../law';
import { me } from '../force/kit';
import { numberWord } from '../text';
import { holderOf, holds, offices, offOf } from './kit';

/** The share of another family's takings that labour peace costs it. */
const PEACE = 0.08;
const BUILDS = new Set(['construction', 'carting', 'parking', 'realestate', 'labour']);

/** What he does for whoever holds him, in one line, for the page. */
export const DOES: Record<string, string> = {
  union: 'Thirty per cent more from these trades, eight per cent off what every other family makes in them, and jobs nobody has to turn up for',
  ward: 'Your padlocks come off early, the numbers and the card rooms pay better, and there are jobs nobody has to turn up for',
  mayor: 'City contracts for your building trades, and less interest in you downtown',
  council: 'City contracts for your building trades, paid by cheque',
  priest: 'A parish that likes you a little better every month, and complains less',
  bishop: 'Cash goes into the building fund dirty and comes out clean, and every parish hears you are a friend',
  editor: 'Your name stays off his front page, and the city cools',
  columnist: 'A kind line now and then, and the street reads it',
  judge: 'Bail, and short sentences for whoever is with you',
  da: 'Cases against you go slowly, and some go nowhere',
  clerk: 'Every file on you, the week it is opened',
  warden: 'Your friends inside live better and are safer',
  guards: 'Your friends inside live better and are safer',
  parole: 'Your friends come home at the first asking',
  governor: 'A pardon some years, for a man with a long time to do',
  usattorney: 'Federal cases against you go slowly', tax: 'Word when they open your books', narcotics: 'Word when they are asking about you', fbi: 'Word when they are asking about you',
};
const OPENS: Partial<Record<SeatKind, string[]>> = { clerk: ['police', 'da'], tax: ['tax'], narcotics: ['narcotics'], fbi: ['federal'], usattorney: ['federal'] };

export interface Gain { money: number; /** What of it is new money, and not already in a place's takings. */ paid: number; lines: string[] }

/** One office's month for one outfit. */
export function worthOf(c: Ctx, s: Seat, o: Outfit): Gain {
  const { w } = c, f = holds(w, s, o.id), g: Gain = { money: 0, paid: 0, lines: [] };
  if (f <= 0) return g;
  const own = f >= 0.8, fee = payFor(w, s);
  const clean = (n: number, line: string) => { const k = Math.round(n); if (k <= 0) return; o.clean += k; g.money += k; g.paid += k; g.lines.push(`${line}: $${k.toLocaleString('en-US')}`); };
  const open = w.venues.filter((v) => v.owner === o.id && v.racket && !(v.closedUntil && v.closedUntil > w.day));
  if (s.kind === 'union') {
    const u = UNIONS.find((x) => x.key === s.key);
    if (!u) return g;
    const inLine = open.filter((v) => u.rackets.includes(v.racket!)), more = inLine.reduce((n, v) => { const b = racketBoost(w, o.id, v.racket!, v.hood); return n + (v.earned ?? 0) * (0.3 * f) / Math.max(1, b); }, 0);
    if (more >= 1) { g.money += Math.round(more); g.lines.push(`More from your own places in the trade: $${Math.round(more).toLocaleString('en-US')}`); }
    if (own) {
      let cut = 0; const from = new Set<number>();
      for (const v of w.venues) {
        if (v.owner === undefined || v.owner === o.id || !v.racket || !u.rackets.includes(v.racket) || !v.earned) continue;
        const r = w.outfits[v.owner];
        if (!r || r.dissolved) continue;
        const n = Math.min(Math.max(0, r.cash), Math.round(v.earned * PEACE));
        if (n > 0) { r.cash -= n; cut += n; from.add(r.id); }
      }
      if (cut) { o.cash += cut; g.money += cut; g.paid += cut; g.lines.push(`Labour peace, paid by ${from.size === 1 ? 'one other family' : `${numberWord(from.size)} other families`}: $${cut.toLocaleString('en-US')}`); }
      clean(fee * 0.4, 'Jobs nobody turns up for');
    }
  } else if (s.kind === 'ward' || s.kind === 'mayor' || s.kind === 'council') {
    if (own) clean(fee * 0.4, 'Jobs nobody turns up for');
    if (s.kind === 'ward') {
      const more = open.filter((v) => s.hoods.includes(v.hood) && (v.racket === 'gambling' || v.racket === 'bootlegging' || v.racket === 'numbers')).reduce((n, v) => n + (v.earned ?? 0) * 0.12 * f, 0);
      if (more >= 1) { g.money += Math.round(more); g.lines.push(`Better trade in the ward: $${Math.round(more).toLocaleString('en-US')}`); }
      if (own) { const shut = w.venues.filter((v) => v.owner === o.id && s.hoods.includes(v.hood) && (v.closedUntil ?? 0) > w.day + 5); for (const v of shut) v.closedUntil = Math.max(w.day + 1, v.closedUntil! - 15); if (shut.length) g.lines.push(`${shut.length === 1 ? 'A padlock is' : 'Padlocks are'} coming off two weeks sooner`); }
    } else if (own) {
      clean(open.filter((v) => BUILDS.has(v.racket!)).reduce((n, v) => n + (v.earned ?? 0) * (s.kind === 'mayor' ? 0.12 : 0.18), 0), 'City contracts');
      if (s.kind === 'mayor') { addOutfitHeat(o, -0.8); g.lines.push('Downtown was told you are a businessman'); }
    }
  } else if (s.kind === 'priest' || s.kind === 'bishop') {
    const hoods = s.hoods.length ? s.hoods.filter((h) => o.turf.includes(h)) : o.turf, up = (s.kind === 'bishop' ? 0.35 : 0.9) * f;
    for (const h of hoods) { const x = w.hoodState[h] && sentiment(w, h, o.id); if (x) x.respect = Math.min(100, x.respect + up); if (w.hoodState[h] && own && s.kind === 'priest') w.hoodState[h].heat *= 0.95; }
    if (hoods.length) g.lines.push(s.kind === 'priest' ? `${hoods.length === 1 ? 'One neighbourhood thinks' : `${numberWord(hoods.length).replace(/^./, (x) => x.toUpperCase())} neighbourhoods think`} better of you` : 'The parishes hear you are a friend');
    if (s.kind === 'bishop' && own) {
      const spare = Math.max(0, o.cash - cashReserve(members(w, o).length)), n = Math.round(Math.min(spare * 0.4, fee * 7));
      if (n > 50) { o.cash -= n; const back = Math.round(n * 0.95); o.clean += back; w.metrics.laundered += n; g.money += Math.round(n * 0.12); g.lines.push(`The building fund washed $${n.toLocaleString('en-US')}`); }
    }
  } else if (s.kind === 'editor' || s.kind === 'columnist') {
    if (own) { addOutfitHeat(o, s.kind === 'editor' ? -0.6 : -0.2); if (s.kind === 'columnist') for (const h of o.turf) { const x = w.hoodState[h] && sentiment(w, h, o.id); if (x) x.respect = Math.min(100, x.respect + 0.2); } g.lines.push(s.kind === 'editor' ? 'A story about you was left on the floor' : 'You had a kind line in the column'); }
  } else if (s.kind === 'warden' || s.kind === 'guards') {
    const men = members(w, o).filter((q) => isAlive(q) && q.inside && !q.inside.pretrial && q.inside.prison === s.key);
    for (const q of men) q.inside!.juice = Math.min(90, q.inside!.juice + 0.6 * f);
    if (men.length) g.lines.push(`${men.length === 1 ? 'One man of yours has' : `${numberWord(men.length).replace(/^./, (x) => x.toUpperCase())} men of yours have`} it easier inside`);
  }
  const look = OPENS[s.kind];
  if (look && own) for (const v of casesAgainst(w, o.id)) if (look.includes(v.agency) && !v.knownBy.includes(o.id)) { v.knownBy.push(o.id); g.lines.push('A new file on you, and you have read it'); }
  if ((s.kind === 'da' || s.kind === 'usattorney') && own) { addOutfitHeat(o, -0.4); g.lines.push('Nobody was in a hurry about you'); }
  return g;
}

/** Everybody's month. */
export function worthMonthly(c: Ctx) {
  const { w } = c, you = me(w)?.outfitId;
  for (const s of offices(w)) {
    if (!holderOf(w, s)) continue;
    const own = ownerOf(w, s), wide = s.kind === 'priest' || s.kind === 'bishop';
    for (const o of wide ? liveOutfits(w) : liveOutfits(w).filter((x) => x.id === own || x.id === you)) {
      const g = worthOf(c, s, o);
      if (o.id !== you) continue;
      const x = offOf(w, s);
      x.gain = g.money; x.lines = g.lines; x.had = (x.had ?? 0) + g.money;
      if (g.paid > 0) (w.ledger ??= []).push({ day: w.day, line: `through ${officeName(s.title)}`, amount: g.paid });
    }
  }
  if (w.ledger && w.ledger.length > 400) w.ledger.splice(0, w.ledger.length - 400);
}
