// The book of debts and the word going round, as the player reads them: the Ledger, the House page and a person's own page.
import { yearOf } from './calendar';
import type { Favour, Person, World } from './types';
import type { ActionView, DebtView, TroubleView } from './viewtypes';
import { bookWords, collects, favoursOwedBy, favoursOwedTo, FAVOUR_WEIGHT, holderOf, staleIn, whatDone } from './favours';
import { He } from './text';
import { approachActions } from './approaches';
import { discountFor } from './player';
import { hasHeard, openTroubles, troubleLine } from './troubles';
import { whatCanHeDo } from './troubles/services';
import { titled } from './troubles/kit';
import { ref } from './view';
import { closeKin, isAlive, isInside, kinLabel, P } from './world';

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const low = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);

/** Somebody as the player would say him: "you", "your brother Carlo", "Dr Vito Amato". */
function called(w: World, p: Person | undefined): string {
  const pl = w.people[w.player.charId];
  if (!p) return 'somebody';
  if (p.id === pl?.id) return 'you';
  const k = pl ? kinLabel(w, pl, p) : undefined;
  return k ? `your ${k} ${p.first}` : titled({ p });
}

/** The player's own people, named in somebody else's line, are his father and his brother. */
function ourNames(w: World, s: string): string {
  const pl = w.people[w.player.charId];
  for (const k of pl ? closeKin(w, pl) : []) { const full = `${k.first} ${k.last}`; if (s.includes(full) && !s.includes(`${kinLabel(w, pl, k)} ${full}`)) s = s.split(full).join(`your ${kinLabel(w, pl, k)} ${k.first}`); }
  return s;
}

/** What was done and by whom. `head` is the person whose name stands in front of it, and who needs no naming again. */
export function debtLine(w: World, f: Favour, head?: Person): string {
  const cr = P(w, f.creditor), db = P(w, f.debtor), reader = w.player.charId;
  const by = cr && cr.id === head?.id ? He(cr) : cap(called(w, cr));
  // some lines were written with a woman's "her"; whose it was goes in where the word stands, so all of them are read as "his" and "him"
  const said = db?.sex === 'f' ? f.what.replace(/\bher\b(?= [a-z]+ [A-Z])/g, 'his').replace(/\bher\b/g, 'him') : f.what;
  const what = !db || db.id === head?.id || db.id === reader ? bookWords(said, db, reader) : whatDone(said, db, reader, called(w, db));
  const whose = db && db.id !== head?.id && db.id !== reader && !/\b(his|him)\b/.test(said) ? ` for ${called(w, db)}` : '';   // the words don't say whose it was
  return `${by} ${ourNames(w, `${what}${whose}`)}.`;
}

/** The same action as on the person's own page, so that it can be done from the book. */
function onHisPage(w: World, t: Person, key: 'favour' | 'callin'): ActionView | undefined {
  const pl = w.people[w.player.charId];
  if (!isAlive(pl) || !isAlive(t) || t.id === pl.id || isInside(w, pl)) return undefined;
  return approachActions(w, pl, t, w.player.ap ?? 0, discountFor(w, pl, t), key)[0];
}

/** What the player could have for it today, in one line. */
function goodFor(w: World, d: Person): string | undefined {
  const all = whatCanHeDo(w, d).filter((s) => !s.block && s.key !== 'forgive');
  if (!all.length) return undefined;
  const best = all.slice().sort((a, b) => Number(a.key === 'money') - Number(b.key === 'money') || FAVOUR_WEIGHT[b.takes] - FAVOUR_WEIGHT[a.takes]).slice(0, 3);
  const say = best.map((s) => (s.key === 'mend' ? `use it ${low(s.label)}` : low(s.label)));
  return `You could ${say.length > 1 ? `${say.slice(0, -1).join('; ')}; or ${say[say.length - 1]}` : say[0]}.${all.length > best.length ? ` There is more on ${d.sex === 'm' ? 'his' : 'her'} page.` : ''}`;
}

function debt(w: World, f: Favour, who: Person | undefined, src: Set<number>, mine: boolean): DebtView {
  const pl = w.people[w.player.charId];
  const collect = mine && !!who && isAlive(pl) && f.creditorHouse === pl.houseId;
  return {
    id: f.id, who: who ? ref(w, who, src) : undefined, line: debtLine(w, f, who), size: f.size, year: yearOf(f.day), until: staleIn(f), mine,
    does: collect ? goodFor(w, who) : undefined, act: collect ? onHisPage(w, who, 'callin') : undefined,
  };
}

/** Both sides of one house's book: what it is owed and what it owes, the player's own first, then the biggest. */
export function bookOf(w: World, houseId: number, src: Set<number>): { owedTo: DebtView[]; owes: DebtView[] } {
  const pl = P(w, w.player.charId);
  const order = (a: DebtView, b: DebtView) => Number(b.mine) - Number(a.mine) || FAVOUR_WEIGHT[b.size as Favour['size']] - FAVOUR_WEIGHT[a.size as Favour['size']] || b.year - a.year;
  return {
    owedTo: favoursOwedTo(w, houseId).map((f) => debt(w, f, holderOf(w, f.debtor, f.debtorHouse), src, !!pl && collects(w, pl, f))).sort(order),
    owes: favoursOwedBy(w, houseId).map((f) => debt(w, f, holderOf(w, f.creditor, f.creditorHouse), src, !!pl && holderOf(w, f.debtor, f.debtorHouse)?.id === pl.id)).sort(order),
  };
}

/** Troubles the player has heard about and could walk into: his own house first, then the freshest. */
export function wordOfTrouble(w: World, src: Set<number>, most = 8): TroubleView[] {
  const pl = P(w, w.player.charId);
  if (!isAlive(pl)) return [];
  const near = (p: Person) => (p.houseId === pl.houseId ? 2 : 0) + (p.outfitId !== null && p.outfitId === pl.outfitId ? 1 : 0);
  return openTroubles(w)
    .filter((t) => isAlive(P(w, t.who)) && (t.who === pl.id || hasHeard(w, t, pl)))
    .map((t) => ({ t, who: P(w, t.who)! }))
    .sort((a, b) => near(b.who) - near(a.who) || b.t.since - a.t.since)
    .slice(0, most)
    .map(({ t, who }) => ({ id: t.id, who: ref(w, who, src), line: troubleLine(w, t, who), days: Math.max(0, t.due - w.day), mine: who.id === pl.id, act: onHisPage(w, who, 'favour') }));
}

