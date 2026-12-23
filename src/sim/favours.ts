// The favour ledger: the real currency, and a short book. One debt stands between two people at a time. A second good turn the same
// way only counts if it was a bigger one; a good turn the other way squares it. What a debt is for, and who could have done it, is
// settled in troubles.ts; what it can be spent on, in troubles/services.ts.
import { yearOf } from './calendar';
import type { Favour, FavourSize, Person, World } from './types';
import { ensureIndex, him, his, houseMembers, isAlive, isLawman, nid, P, remember, type Ctx } from './world';
import { repFromDeed } from './rumour';

export const FAVOUR_WEIGHT: Record<FavourSize, number> = { small: 12, large: 28, life: 60 };
/** Debts one house will carry to another before the next good turn is only a good turn. */
const HOUSE_BOOK = 3;

/** What one person owes another just now, if anything. */
export function openBetween(w: World, creditor: number, debtor: number): Favour | undefined {
  const h = w.people[creditor]?.houseId;
  return h === undefined ? undefined : favoursOwedTo(w, h).find((f) => f.creditor === creditor && f.debtor === debtor);
}

/** A good turn is done, and written down. `what` is about the one who owes: "his" and "him" are his, never "he", and everybody else
 *  is named ("had his boy Paul out of the lockup with no charge"). Gives back the debt that stands between the two of them now. */
export function grantFavour(c: Ctx, giver: Person, receiver: Person, size: FavourSize, what: string): Favour {
  const { w } = c;
  const f: Favour = {
    id: nid(w), creditor: giver.id, creditorHouse: giver.houseId, debtor: receiver.id, debtorHouse: receiver.houseId,
    size, what, day: w.day, status: 'open',
  };
  remember(w, receiver.id, giver.id, { kind: 'debt', act: size === 'life' ? 'saved_life' : size === 'large' ? 'favour_large' : 'favour', w: FAVOUR_WEIGHT[size], what });
  remember(w, giver.id, receiver.id, { kind: 'esteem', act: 'friends', w: 3 });
  giver.rep.generosity = Math.min(100, giver.rep.generosity + (size === 'small' ? 1 : size === 'large' ? 3 : 6));
  // a family does not keep a ledger on itself: kin remember, but nobody owes the house
  if (giver.houseId === receiver.houseId) return f;
  // the giver owed him one: this is how it is paid back, unless what he has done now is the bigger thing
  const back = openBetween(w, receiver.id, giver.id);
  if (back) {
    back.status = 'paid'; back.closed = w.day; back.used = what;
    w.metrics.favoursCalled++;
    if (FAVOUR_WEIGHT[size] <= FAVOUR_WEIGHT[back.size]) return back;
  }
  const have = openBetween(w, giver.id, receiver.id);
  if (have) {
    if (FAVOUR_WEIGHT[size] > FAVOUR_WEIGHT[have.size]) { have.size = size; have.what = what; have.day = w.day; }
    return have;
  }
  if (owedBy(w, giver.houseId, receiver.houseId).length >= HOUSE_BOOK && size !== 'life') return f;
  w.favours.push(f); w.metrics.favours++;
  return f;
}

/** The words of a debt as they read to somebody: his own say "your" and "you", a woman's say "her". */
export function bookWords(what: string, debtor: Person | undefined, reader?: number): string {
  if (!debtor) return what;
  if (debtor.id === reader) return what.replace(/\bhis\b/g, 'your').replace(/\bhim\b/g, 'you');
  return what.replace(/\bhis\b/g, his(debtor)).replace(/\bhim\b/g, him(debtor));
}
/** The same where nobody has said yet who it was done for: his name goes in where the first "his" or "him" stood. */
export function whatDone(what: string, debtor: Person | undefined, reader?: number, name = debtor ? `${debtor.first} ${debtor.last}` : ''): string {
  if (!debtor || debtor.id === reader) return bookWords(what, debtor, reader);
  let named = false;
  return what.replace(/\b(his|him)\b/g, (m) => {
    if (named) return m === 'his' ? his(debtor) : him(debtor);
    named = true;
    return m === 'his' ? `${name}'s` : name;
  });
}

/** Whoever now holds a side of a debt. Debts outlive people: they pass to the house. */
export function holderOf(w: World, personId: number, houseId: number): Person | undefined {
  const p = P(w, personId);
  if (isAlive(p) && p.houseId === houseId) return p;
  if (isAlive(p) && p.houseId !== houseId) return p; // married out, still owes
  const house = w.houses[houseId];
  const head = P(w, house?.head);
  if (isAlive(head)) return head;
  const m = houseMembers(w, houseId).filter((x) => x.tier === 'full').sort((a, b) => a.born - b.born);
  return m[0];
}

export function openFavours(w: World): Favour[] { return w.favours.filter((f) => f.status === 'open'); }

/** A man collects his own debts. Only when he is dead does a debt pass to his house, and then any grown member of it may call it in. */
export function collects(w: World, p: Person, f: Favour): boolean {
  const cr = P(w, f.creditor);
  return isAlive(cr) ? cr.id === p.id : p.houseId === f.creditorHouse;
}

/** Favours that `creditor`'s house is owed by `debtor` or his house. */
// open favours indexed by house, rebuilt when the ledger grows or the day turns; status is re-checked on read
let ledgerArr: Favour[] | undefined;
let ledgerDay = -1;
let ledgerLen = 0;
let toHouse = new Map<number, Favour[]>();
let byHouse = new Map<number, Favour[]>();
function index(f: Favour) {
  let a = toHouse.get(f.creditorHouse); if (!a) toHouse.set(f.creditorHouse, (a = [])); a.push(f);
  let b = byHouse.get(f.debtorHouse); if (!b) byHouse.set(f.debtorHouse, (b = [])); b.push(f);
}
function ledger(w: World) {
  // rebuilt when the ledger is replaced (the yearly clear-out, a load); new favours are added as they come;
  // status is checked on every read, so debts paid or lapsed since simply drop out
  if (ledgerArr === w.favours && ledgerLen <= w.favours.length) {
    for (let i = ledgerLen; i < w.favours.length; i++) if (w.favours[i].status === 'open') index(w.favours[i]);
    ledgerLen = w.favours.length;
    return;
  }
  ledgerArr = w.favours; ledgerDay = w.day; ledgerLen = w.favours.length;
  toHouse = new Map(); byHouse = new Map();
  for (const f of w.favours) if (f.status === 'open') index(f);
}

export function owedBy(w: World, creditorHouse: number, debtorHouse: number): Favour[] {
  ledger(w);
  return (toHouse.get(creditorHouse) ?? []).filter((f) => f.status === 'open' && f.debtorHouse === debtorHouse);
}

export function favoursOwedTo(w: World, houseId: number): Favour[] { ledger(w); return (toHouse.get(houseId) ?? []).filter((f) => f.status === 'open'); }
export function favoursOwedBy(w: World, houseId: number): Favour[] { ledger(w); return (byHouse.get(houseId) ?? []).filter((f) => f.status === 'open'); }

/** Years a debt is good for. A small one is stale after a few; a large one lasts most of a working life; a life is never forgotten. */
const GOOD_FOR: Record<FavourSize, number> = { small: 5, large: 15, life: 200 };
/** The last year a debt is good in. A life has none. */
export const staleIn = (f: Favour): number | undefined => (f.size === 'life' ? undefined : yearOf(f.day) + GOOD_FOR[f.size]);
/** Yearly: old debts go stale, and one between two houses with nobody left alive in either is nobody's. */
export function lapseFavours(w: World) {
  const living = houseLivingIndex(w);
  for (const f of w.favours) {
    if (f.status !== 'open') continue;
    if (!living.has(f.creditorHouse) || !living.has(f.debtorHouse) || (w.day - f.day) / 365.25 > GOOD_FOR[f.size]) { f.status = 'lapsed'; f.closed = w.day; }
  }
}
function houseLivingIndex(w: World): Set<number> {
  const s = new Set<number>();
  for (const id of ensureIndex(w).alive) s.add(w.people[id].houseId);
  return s;
}

/** How sure it is that he comes through: what he owes and what kind of man he is, against what it costs him. */
export function callOdds(w: World, f: Favour, debtor: Person, creditor: Person, cost: number): number {
  const honourish = (debtor.traits.includes('oldschool') ? 25 : 0) + (debtor.traits.includes('greedy') ? -10 : 0) + debtor.rep.honour * 0.3;
  const sizeW = f.size === 'life' ? 60 : f.size === 'large' ? 35 : 20;
  const r = w.rels[`${debtor.id}>${creditor.id}`];
  const lik = r ? r.f.affection * 0.3 + r.f.fear * 0.4 + r.f.trust * 0.2 : 0;
  return 1 / (1 + Math.exp(-1.7 * ((10 + sizeW + honourish + lik - cost) / 12)));
}
/** Calling one in is a strong request that is hard to refuse. Returns whether it was honoured. */
export function decideCallIn(c: Ctx, f: Favour, debtor: Person, creditor: Person, cost: number): boolean {
  return c.rng.chance(callOdds(c.w, f, debtor, creditor, cost));
}

/** The debt is called and answered. `used` says what it went on, in the same words as `what`: about the one who owed it. */
export function settleFavour(c: Ctx, f: Favour, honoured: boolean, debtor: Person, creditor: Person, used?: string) {
  const { w } = c;
  f.closed = w.day;
  if (used) f.used = used;
  w.metrics.favoursCalled++;
  if (honoured) {
    f.status = 'paid';
    remember(w, creditor.id, debtor.id, { kind: 'esteem', act: 'came_through', w: 6 });
    repFromDeed(w, debtor, fakeDeed(w, 'kept_word', debtor, creditor), 1);
  } else {
    f.status = 'refused';
    w.metrics.favoursRefused++;
    w.metrics.betrayals++;
    remember(w, creditor.id, debtor.id, { kind: 'betrayal', act: 'refused_favour', w: FAVOUR_WEIGHT[f.size] * 1.4 + 10, victim: creditor.id });
    debtor.rep.honour = Math.max(-100, debtor.rep.honour - (f.size === 'small' ? 6 : f.size === 'large' ? 14 : 30));
  }
}

function fakeDeed(w: World, act: string, actor: Person, target: Person) {
  return { id: -1, act, actor: actor.id, target: target.id, day: w.day, place: '', severity: 2, public: true, witnesses: [], known: {}, spread: 0 };
}

/** Spends a debt on one thing, and it is done with: a guard looks away, a clerk copies a plan. For whoever has already asked him and been told yes. */
export function spendFavour(c: Ctx, f: Favour, used?: string): boolean {
  const debtor = holderOf(c.w, f.debtor, f.debtorHouse), creditor = holderOf(c.w, f.creditor, f.creditorHouse);
  if (f.status !== 'open' || !debtor || !creditor) return false;
  settleFavour(c, f, true, debtor, creditor, used);
  return true;
}

// ---------------------------------------------------------------- what the neighbourhood owes an outfit

const civicCache = new WeakMap<World, { key: string; arr: Favour[]; len: number; housesOf: Map<number, number[]>; memo: Map<string, Favour[]> }>();
/** Open favours owed to an outfit's people by ordinary families: the baker, the barber, the widow on the third floor.
 *  This is what turns into alibis, silence, tip-offs, votes and a till to wash money through. */
export function civicDebts(w: World, oid: number | null | undefined, hood?: number): Favour[] {
  if (oid === null || oid === undefined) return [];
  const key = `${Math.floor(w.day / 30.44)}`;   // which houses an outfit's people come from is settled once a month
  let cache = civicCache.get(w);
  if (!cache || cache.key !== key || cache.arr !== w.favours) {
    const sets = new Map<number, Set<number>>();
    for (const id of ensureIndex(w).alive) {
      const p = w.people[id];
      if (p.outfitId === null || p.rank === 'none') continue;
      let s = sets.get(p.outfitId); if (!s) sets.set(p.outfitId, (s = new Set())); s.add(p.houseId);
    }
    const housesOf = new Map<number, number[]>();
    for (const [o, s] of sets) housesOf.set(o, [...s]);
    cache = { key, arr: w.favours, len: w.favours.length, housesOf, memo: new Map() };
    civicCache.set(w, cache);
  } else if (cache.len !== w.favours.length) {
    cache.len = w.favours.length;
    cache.memo.clear();
  }
  // counted often (silence, tips, alibis, tills); a debt called in today may still be counted until the next new one
  const mk = hood === undefined ? `${oid}` : `${oid}|${hood}`;
  let r = cache.memo.get(mk);
  if (!r) {
    ledger(w);
    r = [];
    for (const h of cache.housesOf.get(oid) ?? []) {
      for (const f of toHouse.get(h) ?? []) {
        if (f.status !== 'open') continue;
        const dh = w.houses[f.debtorHouse];
        if (!dh || !dh.civilian || (hood !== undefined && dh.seat !== hood)) continue;
        r.push(f);
      }
    }
    cache.memo.set(mk, r);
  }
  return r;
}

/** Does this person's family owe the outfit, or anyone in it? */
export function owesOutfit(w: World, p: Person, oid: number | null | undefined): boolean {
  if (oid === null || oid === undefined) return false;
  ledger(w);
  return (byHouse.get(p.houseId) ?? []).some((f) => f.status === 'open' && P(w, f.creditor)?.outfitId === oid);
}

/** Call in one civilian debt for an alibi or a vote. Returns the debtor if they came through. */
export function callCivicDebt(c: Ctx, oid: number, hood: number | undefined, what: string): Person | undefined {
  const { w, rng } = c;
  const list = civicDebts(w, oid, hood).filter((x) => x.status === 'open' && !isLawman(w, P(w, x.debtor)));   // a policeman's debt is not spent on a witness box
  if (!list.length) return undefined;
  const f = list.sort((a, b) => (b.size === 'small' ? 0 : 1) - (a.size === 'small' ? 0 : 1))[0];
  const debtor = holderOf(w, f.debtor, f.debtorHouse);
  const creditor = holderOf(w, f.creditor, f.creditorHouse);
  if (!debtor || !creditor) { f.status = 'lapsed'; return undefined; }
  const yes = rng.chance(0.55 + (f.size === 'large' ? 0.2 : f.size === 'life' ? 0.35 : 0) - (debtor.traits.includes('honest') ? 0.3 : 0));
  f.status = yes ? 'paid' : 'refused';
  f.closed = w.day;
  w.metrics.favoursCalled++;
  if (!yes) { w.metrics.favoursRefused++; remember(w, creditor.id, debtor.id, { kind: 'betrayal', act: 'refused_favour', w: 14 }); return undefined; }
  f.used = what === 'gave_alibi' ? 'swore to an alibi' : 'did as he was asked';
  remember(w, debtor.id, creditor.id, { kind: 'dread', act: what, w: 8 });
  return debtor;
}
