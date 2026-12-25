// The Yard, seen from the street: the player's men inside, what each of them wants, and the people who hold the keys.
import type { Person, PrisonKey, PrisonState, World } from '../types';
import { fmtMonth } from '../calendar';
import { P } from '../world';
import { He, nm } from '../text';
import { intelOn, ref, sources } from '../view';
import { prisonShort } from '../prison';
import { sectionDef, sectionName } from '../prison/kit';
import { delegated } from '../events';
import { mine, money, oweLine, type Mine } from '../force/kit';
import type { Choice, DeskView } from '../force/view';
import { countOf, officesCalling, type Caller, type Flag } from '../office/calls';
import { officeView, type OfficeDesk } from '../office/view';
import { fill } from '../office/kit';
import type { CallCount } from '../viewtypes';
import { careFor, guardBar, hisMen, insideOf, seeMan, tieTo, wantOf, waysFor, type WayView } from './wants';

export type ManDesk = Omit<DeskView, 'sideKey'>;
export interface GuardRow { id: number; name: string; trait: string; post: string; line: string; choice?: Choice }
export interface OutsideView {
  /** Why nothing can be done from here today. */
  shut?: string;
  men: ManDesk[];
  wants: Caller[];
  officials: OfficeDesk[];
  guards: { key: string; name: string; rows: GuardRow[] }[];
  log: { when: string; text: string }[];
}

const choice = (group: string) => (v: WayView): Choice => ({ key: `${group}:${v.key}`, label: v.label, hint: v.hint, hours: v.hours, price: v.price, odds: v.odds, block: v.block });
export const giveC = (w: World, p: Person): Choice[] => waysFor(w, p).map(choice('give'));
export const careC = (w: World, p: Person): Choice[] => careFor(w, p).map(choice('care'));

export function manFlag(w: World, m: Mine, p: Person): Flag | undefined {
  const q = wantOf(w, m, p);
  return q && { text: q.short, due: q.due, soon: q.days < 25, tie: tieTo(w, m, p) };
}
/** Everybody at the Yard who is waiting: the men first, then the wardens and the guards. */
export function yardCalling(w: World, m: Mine): Caller[] {
  const men = hisMen(w, m).flatMap((p) => { const f = manFlag(w, m, p); return f ? [{ ...f, seat: p.id, inst: 'prison' as const, who: nm(p), man: true }] : []; });
  return [...men.sort((a, b) => Number(b.soon) - Number(a.soon)), ...officesCalling(w, m).filter((x) => x.inst === 'prison')];
}
export function yardCount(w: World): CallCount | undefined {
  const m = mine(w), me = P(w, w.player.charId);
  return !m || !me || (me.away && me.away.until > w.day) || delegated(w, 'law') ? undefined : countOf(yardCalling(w, m));
}

const strong = (n: number) => (n >= 60 ? 'Runs his table' : n >= 35 ? 'Nobody troubles him' : n >= 18 ? 'Keeps his head down' : 'Gets pushed about');
function manDesk(w: World, m: Mine | undefined, p: Person, src: Set<number>): ManDesk {
  const i = p.inside, tie = m && tieTo(w, m, p), want = m && wantOf(w, m, p), seen = seeMan(w, p)?.seen, k = (w.carries ?? []).find((x) => x.who === p.id && x.by === w.player.charId);
  const v: ManDesk = {
    id: p.id, house: i ? prisonShort(i.prison) : 'The precinct cells', who: ref(w, p, src, Math.max(1, intelOn(w, p.id, src).level)), called: nm(p), side: i ? (i.pretrial ? 'Waiting on a trial' : `In for ${i.crime}`) : 'Picked up', area: tie && tie !== 'yours' ? tie : undefined,
    quirk: want?.text ?? '', home: false, rows: [], notes: [], groups: [], flag: m && manFlag(w, m, p),
  };
  v.rows.push({ k: i?.pretrial ? 'Trial' : 'Out', v: fmtMonth(i?.until ?? p.prisonUntil ?? w.day) });
  if (i && !i.pretrial && i.parole !== undefined) v.rows.push({ k: 'Parole', v: w.day >= i.parole ? 'He can go before the board'.replace('He', He(p)) : `From ${fmtMonth(i.parole)}` });
  const inv = i?.pretrial ? (w.cases ?? []).find((x) => x.id === i.inv) : undefined, d = inv?.defendants?.find((x) => x.id === p.id);
  if (d) v.rows.push({ k: 'Lawyer', v: ['The one the court gave him', 'The man from the neighbourhood', 'The best in the city'][d.lawyer ?? 0].replace('him', p.sex === 'f' ? 'her' : 'him'), tone: d.lawyer ? undefined : 'blood' });
  if (i) v.rows.push({ k: 'In there', v: p.sex === 'f' ? strong(i.juice).replace('his', 'her').replace('him', 'her') : strong(i.juice), tone: i.juice < 18 ? 'blood' : undefined });
  if (i && p.health < 58) v.rows.push({ k: 'Health', v: p.health < 35 ? 'Very bad' : 'Poor', tone: 'blood' });
  if (k) v.notes.push(`${He(p)} is doing this for you. ${money(k.pay)} a month goes to ${fill(p, '{his}')} people${k.missed ? `, and you have missed ${k.missed}` : ''}.`);
  const debt = oweLine(w, p);
  if (debt) v.notes.push(debt);
  if (seen !== undefined) v.notes.push(`You last went to see ${fill(p, '{him}')} in ${fmtMonth(seen)}.`);
  if (!m || !tie) return v;
  const g = giveC(w, p), a = careC(w, p);
  if (g.length) v.groups.push({ key: 'give', label: 'See to it', choices: g });
  if (a.length) v.groups.push({ key: 'care', label: `Look after ${fill(p, '{him}')}`, choices: a });
  return v;
}

const TRAIT: Record<string, string> = { straight: 'straight', bent: 'takes money', sadistic: 'enjoys his work', lazy: 'lazy', green: 'new', oldhand: 'an old hand' };
export const guardC = (w: World, m: Mine, ps: PrisonState, id: number): Choice | undefined => { const b = guardBar(w, m, ps, id); return b && { key: `guard:${ps.key}:${id}`, label: 'Put him on your side', hint: 'Once. Your men have it easier where he walks.', hours: 1, price: b.price, block: b.block }; };

export function outsideView(w: World): OutsideView {
  const m = mine(w), pl = P(w, w.player.charId), src = sources(w), all = insideOf(w, pl);
  const v: OutsideView = { men: [], wants: m ? yardCalling(w, m) : [], officials: [], guards: [], log: (w.yard?.log ?? []).slice(-8).reverse().map((x) => ({ when: fmtMonth(x.day), text: x.text })) };
  if (!m) v.shut = pl?.inside ? 'You are in here with them. What you can do for a man is on his own page.' : 'You need an outfit behind you before anybody inside will ask you for anything.';
  v.men = all.map((p) => manDesk(w, m, p, src)).sort((a, b) => Number(!!b.flag) - Number(!!a.flag) || Number(!!b.flag?.soon) - Number(!!a.flag?.soon) || b.groups.length - a.groups.length);
  if (!m) return v;
  v.officials = officeView(w).insts.find((x) => x.key === 'prison')?.desks ?? [];
  const keys = new Set(all.filter((p) => p.inside && !p.inside.pretrial && p.outfitId === m.o.id).map((p) => p.inside!.prison as PrisonKey));
  for (const ps of w.prisons ?? []) {
    if (!keys.has(ps.key) || !ps.staff) continue;
    v.guards.push({ key: ps.key, name: prisonShort(ps.key), rows: ps.staff.map((g) => { const c = guardC(w, m, ps, g.id), us = g.owner === `o${m.o.id}`; return { id: g.id, name: g.name, trait: TRAIT[g.trait], post: sectionName(sectionDef(g.post)!, ps.key).replace(/^The /, 'the '), line: us ? 'yours' : g.owner ? 'somebody else pays him' : '', choice: us || g.owner ? undefined : c }; }) });
  }
  return v;
}
