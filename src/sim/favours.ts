// The favour ledger: the real currency.
import type { Favour, FavourSize, Person, World } from './types';
import { ensureIndex, houseMembers, isAlive, nid, P, remember, type Ctx } from './world';
import { repFromDeed } from './rumour';

export const FAVOUR_WEIGHT: Record<FavourSize, number> = { small: 12, large: 28, life: 60 };

export function grantFavour(c: Ctx, giver: Person, receiver: Person, size: FavourSize, what: string): Favour {
  const { w } = c;
  const f: Favour = {
    id: nid(w), creditor: giver.id, creditorHouse: giver.houseId, debtor: receiver.id, debtorHouse: receiver.houseId,
    size, what, day: w.day, status: 'open',
  };
  // a family does not keep a ledger on itself: kin remember, but nobody owes the house
  if (giver.houseId !== receiver.houseId) { w.favours.push(f); w.metrics.favours++; }
  remember(w, receiver.id, giver.id, { kind: 'debt', act: size === 'life' ? 'saved_life' : size === 'large' ? 'favour_large' : 'favour', w: FAVOUR_WEIGHT[size] });
  remember(w, giver.id, receiver.id, { kind: 'esteem', act: 'friends', w: 3 });
  giver.rep.generosity = Math.min(100, giver.rep.generosity + (size === 'small' ? 1 : size === 'large' ? 3 : 6));
  return f;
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

/** Yearly: small debts are forgotten in a decade, large ones in a generation; a debt between two houses
 *  with nobody left alive in either is nobody's. A life is never forgotten while someone remembers it. */
export function lapseFavours(w: World) {
  const living = new Set<number>();
  for (const p of houseLivingIndex(w)) living.add(p);
  for (const f of w.favours) {
    if (f.status !== 'open') continue;
    const years = (w.day - f.day) / 365.25;
    const gone = !living.has(f.creditorHouse) || !living.has(f.debtorHouse);
    if (gone || (f.size === 'small' && years > 12) || (f.size === 'large' && years > 30)) { f.status = 'lapsed'; f.closed = w.day; }
  }
}
function houseLivingIndex(w: World): Set<number> {
  const s = new Set<number>();
  for (const id of ensureIndex(w).alive) s.add(w.people[id].houseId);
  return s;
}

/** Calling one in is a strong request that is hard to refuse. Returns whether it was honoured. */
export function decideCallIn(c: Ctx, f: Favour, debtor: Person, creditor: Person, cost: number): boolean {
  const { w, rng } = c;
  const honourish = (debtor.traits.includes('oldschool') ? 25 : 0) + (debtor.traits.includes('greedy') ? -10 : 0) + debtor.rep.honour * 0.3;
  const sizeW = f.size === 'life' ? 60 : f.size === 'large' ? 35 : 20;
  const r = w.rels[`${debtor.id}>${creditor.id}`];
  const lik = r ? r.f.affection * 0.3 + r.f.fear * 0.4 + r.f.trust * 0.2 : 0;
  const score = 40 + sizeW + honourish + lik - cost + rng.gauss() * 12;
  return score > 30;
}

export function settleFavour(c: Ctx, f: Favour, honoured: boolean, debtor: Person, creditor: Person) {
  const { w } = c;
  f.closed = w.day;
  w.metrics.favoursCalled++;
  if (honoured) {
    f.status = 'paid';
    remember(w, creditor.id, debtor.id, { kind: 'esteem', act: 'favour', w: 6 });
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

export function describeFavour(w: World, f: Favour): string {
  const cr = P(w, f.creditor), db = P(w, f.debtor);
  return `${db ? db.first + ' ' + db.last : 'Someone'} owes ${cr ? cr.first + ' ' + cr.last : 'someone'}: ${f.what}`;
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
  const list = civicDebts(w, oid, hood).filter((x) => x.status === 'open');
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
  remember(w, debtor.id, creditor.id, { kind: 'dread', act: what, w: 8 });
  return debtor;
}
