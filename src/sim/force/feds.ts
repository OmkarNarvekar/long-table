// The federal men are a second gang: smaller, better dressed, from out of town, and the Department can't stand them. A house can live in
// the gap. A policeman on terms will get in their way for next to nothing. And the head of a house has one thing the federal men want
// more than him, which is the Department. That ends whatever they had against him, and it costs him every friend he has with a badge.
import type { Crackdown, Investigation, Outfit, Person } from '../types';
import { YEAR } from '../calendar';
import type { Ctx } from '../world';
import { he, He, nm, numberWord } from '../text';
import { liveOutfits } from '../family';
import { closeCase } from '../law';
import { crackdownOn, endCrackdown } from '../crackdown';
import { touchHolds } from '../seats';
import { mainStreet } from '../stories/flavor';
import { addSore, cap, chair, desks, forceOf, holderOf, lim, note, paper, POLICE_SEATS, seatsOf, sideOf, type Mine } from './kit';
import { aimAt, endTerms } from './precinct';
import { reseat } from './moves';

const THEIRS = new Set(['federal', 'narcotics', 'tax']);
/** What the federal men have on with this outfit that it knows about. */
export function fedOn(w: Ctx['w'], o: Outfit): { cd?: Crackdown; invs: Investigation[] } | undefined {
  const x = crackdownOn(w, o.id), cd = x?.level === 'federal' ? x : undefined;
  const invs = (w.cases ?? []).filter((v) => v.outfit === o.id && v.phase !== 'closed' && THEIRS.has(v.agency) && v.knownBy.includes(o.id));
  return cd || invs.length ? { cd, invs } : undefined;
}

/** A policeman gets in their way, with pleasure. */
export function hinder(c: Ctx, m: Mine, cop: Person, who: string): string {
  const { w, rng } = c, f = fedOn(w, m.o), street = mainStreet(w, m.p);
  if (!f) return 'They had gone home to Washington by the time anybody got there.';
  if (f.cd) f.cd.will = lim(f.cd.will - 12);
  const tap = f.invs.find((v) => v.wiretap);
  if (tap) { tap.wiretap = undefined; return `A patrolman went up a pole on ${street} after a cat, and came down with eleven feet of somebody's wire. The cat's doing well. The federal men have written to the mayor, and the mayor's asked ${who} to look into the cat.`; }
  const ev = f.invs.flatMap((v) => v.evidence.filter((e) => !e.lost)).sort((a, b) => b.w - a.w)[0];
  if (ev) ev.lost = true;
  return rng.pick([
    `${who} towed their car. It had been outside the fish market for a month with two men in it. ${He(cop)} towed the men as well.`,
    `One of their agents was arrested for loitering, and somebody lost the key, and it was a holiday. When he got out, the fellow he'd been waiting for had moved to Florida.`,
    `They asked ${who} for a map of the precinct. ${He(cop)} gave them one from ${rng.int(1884, 1899)}. They've been ringing the bell of a tannery that burned down before any of them was born.`,
  ]) + (ev ? ` Something they were counting on isn't there to be counted any more.` : '');
}

/** The Department, with the amounts, by the week. */
export function handOverTheDepartment(c: Ctx, m: Mine): string {
  const { w } = c, f = fedOn(w, m.o), top = chair(w), boss = top && holderOf(w, top);
  if (!f) return 'They had nothing on you worth buying back.';
  for (const v of f.invs) closeCase(c, v, 'They had been given something they liked better.', false);
  if (f.cd) endCrackdown(c, f.cd, 'spent');
  // every man he had an understanding with has read his own name in it
  for (const s of desks(w)) endTerms(c, s, 'broken');
  for (const s of seatsOf(w)) if (POLICE_SEATS.has(s.kind)) delete s.payroll[m.o.id];
  touchHolds();
  const bent = desks(w).filter((s) => { const h = holderOf(w, s); return h && sideOf(h) === 'friday' && h.houseId !== m.p.houseId; }).sort((a, b) => a.id - b.id).slice(0, 4);
  for (const s of bent) reseat(c, s, 'papers', m.o.id, 'school');
  for (const s of desks(w).slice(0, 6)) aimAt(w, s, m.o.id, undefined, 1.5 * YEAR);
  if (top && boss) reseat(c, top, 'papers', m.o.id);
  addSore(w, m.o.id, 45);
  // the other houses had the same captains, and paid the same Fridays
  for (const o of liveOutfits(w)) if (o.id !== m.o.id) (o.grudges ??= {})[m.o.id] = (o.grudges[m.o.id] ?? 0) + 9;
  const fr = forceOf(w); fr.careful = Math.max(fr.careful ?? 0, w.day + 180);
  const n = numberWord(Math.max(2, bent.length));
  paper(w, `Federal agents have a list. ${boss ? `Commissioner ${boss.last} has resigned for ${boss.sex === 'f' ? 'her' : 'his'} health, and ${n} captains have resigned for theirs.` : `${cap(n)} captains have resigned for their health.`} The list is said to be in a butcher's handwriting, and to go by weeks.`, [boss], 5, true, 'The Friday list', 'law');
  note(w, 'The federal men have the Friday list, and every policeman in the city knows whose bookkeeper writes like that.');
  return `You met them in a church in Kingsferry, because they'd read somewhere that people do. You put a butcher's ledger on the pew. It had ${numberWord(Math.min(19, desks(w).length))} precincts in it, by the week, with the amounts, and the younger one went off to find a telephone and forgot his hat. ${boss ? `${nm(boss)} resigned on the Thursday. ${He(boss)} said ${he(boss)} wanted to spend more time with ${boss.sex === 'f' ? 'her' : 'his'} boat.` : ''} Whatever they had on you has been mislaid. On Saturday a brick came through your window. It had a badge number scratched on it, so you'd know it was official.`;
}
