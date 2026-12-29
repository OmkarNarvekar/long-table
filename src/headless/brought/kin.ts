// What the letters of a marriage, of an heir and of a favour are brought with, for the check: each sample sets up in the city what the
// real caller would have found there.
import { declareWar } from '../../sim/ops';
import { elderOf, NO_TERMS } from '../../sim/matches';
import { grantFavour } from '../../sim/favours';
import { liveOutfits } from '../../sim/family';
import { die } from '../../sim/life';
import { murder } from '../../sim/acts';
import { members } from '../../sim/outfits';
import { beginFor, bestWay, openTroubleOf, waysToHelp } from '../../sim/troubles';
import { civilian, price } from '../../sim/troubles/kit';
import { askOf } from '../../sim/troubles/letters';
import { era, liveUnions, mySide, noteUnion, outfitOfHouse, speaker, theirHouse } from '../../sim/unions';
import type { Cast } from '../../sim/director';
import type { Person, Union } from '../../sim/types';
import { age, ensureIndex, isAlive, isInside, nid, P, type Ctx } from '../../sim/world';

const all = (c: Ctx) => Object.values(c.w.people).filter((q) => isAlive(q) && !isInside(c.w, q));
const some = (c: Ctx, ok: (q: Person) => boolean) => { const list = all(c).filter(ok); return list.length ? c.rng.pick(list) : undefined; };
const single = (c: Ctx, q: Person) => !isAlive(P(c.w, q.spouse)) && age(c.w, q) >= 18 && age(c.w, q) < 60;
const children = (c: Ctx, p: Person) => p.children.map((k) => c.w.people[k]).filter(isAlive);
/** One of the player's own to be married, and somebody to marry. */
function couple(c: Ctx, p: Person, n: number) {
  const own = [p, ...children(c, p)].filter((q) => single(c, q));
  const kid = own.length ? own[n % own.length] : undefined;
  const other = kid && some(c, (q) => q.sex !== kid.sex && single(c, q) && q.houseId !== p.houseId && !c.w.houses[q.houseId]?.civilian);
  return kid && other ? { kid, other, elder: elderOf(c.w, other) } : undefined;
}
/** A match already settled. */
function betrothed(c: Ctx, p: Person, n: number) {
  const x = couple(c, p, n);
  if (!x) return undefined;
  const id = nid(c.w);
  (c.w.matches ??= []).push({ id, mine: x.kid.id, other: x.other.id, day: c.w.day, wed: c.w.day + 60, terms: { ...NO_TERMS, cash: [600, -600, 0][n % 3] } });
  return { match: id, kid: x.kid.id, other: x.other.id };
}
/** A marriage across two houses, one of them the player's. */
function married(c: Ctx, p: Person, n: number): Union | undefined {
  const had = liveUnions(c.w).filter((u) => mySide(c.w, u) && isAlive(c.w.people[u.m]) && isAlive(c.w.people[u.f]));
  if (had.length) return had[n % had.length];
  const x = couple(c, p, n);
  if (!x) return undefined;
  const [g, b] = x.kid.sex === 'm' ? [x.kid, x.other] : [x.other, x.kid];
  return noteUnion(c, g, b, b.houseId);
}
const foeOf = (c: Ctx, ...not: unknown[]) => liveOutfits(c.w).find((o) => !not.includes(o));
/** Somebody with a trouble that the player could do something about. */
function troubled(c: Ctx, p: Person, ok: (q: Person) => boolean, weights: Record<string, number>) {
  const pool = c.rng.shuffle([...ensureIndex(c.w).full].map((id) => c.w.people[id]).filter((q) => isAlive(q) && !isInside(c.w, q) && q.id !== p.id && age(c.w, q) >= 21 && ok(q))).slice(0, 80);
  for (const q of pool) {
    const t = openTroubleOf(c.w, q) ?? beginFor(c, q, weights);
    if (t && t.who === q.id && waysToHelp(c.w, p, t).some((y) => !y.block)) return t;
  }
  return undefined;
}
const STREET = { pinched: 2, sick: 2, rent: 2, shylock: 2, work: 2, shop: 2 }, LIFE = { short: 2, sick: 2, shylock: 2, pinched: 2, hunted: 1, locked_up: 1 };
function atHome(c: Ctx, p: Person) {
  for (const q of [...all(c).filter((q) => q.houseId === p.houseId && age(c.w, q) >= 16)]) {
    const t = openTroubleOf(c.w, q) ?? beginFor(c, q, { ...STREET, ...LIFE });
    if (t) return t;
  }
  return undefined;
}
const done = <T>(c: Ctx, x: T) => { c.w.pending = []; return x; };

export const BROUGHT: Record<string, (c: Ctx, p: Person, n: number) => Cast | undefined> = {
  match_offer: (c, p, n) => { const x = couple(c, p, n); return x && { kid: x.kid.id, other: x.other.id, elder: x.elder.id, cash: [600, -600, 0][n % 3], ...(n % 4 === 3 ? { peace: 1 } : {}) }; },
  match_counter: (c, p, n) => { const x = couple(c, p, n), cash = [600, -600, 2400, -2400][n % 4]; return x && { kid: x.kid.id, other: x.other.id, elder: x.elder.id, cash, was: n % 2 ? 300 : 0, place: -1, pact: 1, even: 0, bury: 0 }; },
  match_bolt: (c, p, n) => betrothed(c, p, n),
  kin_wedding: (c, p, n) => { const x = betrothed(c, p, n); return x && { ...x, low: era(c.w, 150), mid: era(c.w, 600), high: era(c.w, 1800) }; },
  kin_asks: (c, p, n) => {
    const u = married(c, p, n), them = u && outfitOfHouse(c.w, theirHouse(c.w, u)), t = u && speaker(c.w, theirHouse(c.w, u));
    if (!u || !t) return undefined;
    const foe = them && foeOf(c, them, p.outfitId === null ? undefined : c.w.outfits[p.outfitId]);
    const war = n % 2 && p.outfitId !== null && p.rank !== 'associate' && them && foe ? declareWar(c, them, foe, 'a check') : undefined;
    return done(c, { union: u.id, from: t.id, what: war ? 'men' : 'money', war: war?.id ?? -1, cost: era(c.w, 220) });
  },
  kin_war: (c, p, n) => {
    const u = married(c, p, n), them = u && outfitOfHouse(c.w, theirHouse(c.w, u));
    if (!u) return undefined;
    const mine = p.outfitId === null ? foeOf(c, them) : c.w.outfits[p.outfitId];
    const war = them && mine && mine !== them ? declareWar(c, mine, them, 'a check') : undefined;
    return done(c, { union: u.id, war: war?.id ?? -1 });
  },
  kin_widow: (c, p, n) => {
    const u = married(c, p, n);
    if (!u) return undefined;
    const us = c.w.people[mySide(c.w, u) === 'a' ? u.m : u.f], them = c.w.people[mySide(c.w, u) === 'a' ? u.f : u.m];
    const dead = n % 2 || us.id === p.id ? them : us, left = dead === them ? us : them, by = some(c, (q) => q.outfitId !== null && q.outfitId !== p.outfitId && q.id !== dead.id && q.id !== left.id);
    u.mourned = true;
    if (by && n % 3) murder(c, by, dead, { reason: 'check' }); else die(c, dead, 'illness');
    return done(c, { union: u.id, left: left.id, dead: dead.id });
  },
  kin_blood: (c, p, n) => {
    const u = married(c, p, n);
    if (!u) return undefined;
    const them = outfitOfHouse(c.w, theirHouse(c.w, u));
    const his = some(c, (q) => q.houseId === theirHouse(c.w, u) && q.id !== p.id) ?? (them && members(c.w, them)[0]);
    const mine = some(c, (q) => q.id !== p.id && q.outfitId === p.outfitId && p.outfitId !== null && (q.rank === 'soldier' || q.rank === 'associate') && q.houseId !== p.houseId) ?? some(c, (q) => q.houseId === p.houseId && q.id !== p.id);
    if (!his || !mine) return undefined;
    return n % 2 ? { union: u.id, dead: his.id, by: n % 3 ? mine.id : p.id, side: 'did' } : { union: u.id, dead: mine.id, by: his.id, side: 'lost' };
  },
  heir_passed: (c, p, n) => {
    const own = children(c, p).filter((q) => age(c.w, q) >= 10), who = own[n % Math.max(1, own.length)] ?? some(c, (q) => q.houseId === p.houseId && q.id !== p.id);
    const heir = who && some(c, (q) => q.houseId === p.houseId && q.id !== p.id && q.id !== who.id);
    if (!who || !heir) return undefined;
    c.w.player.heir = { id: heir.id, since: c.w.day, passed: [{ id: who.id, day: c.w.day }] };
    return { who: who.id, heir: heir.id };
  },
  heir_lesson: (c, p, n) => {
    const heir = some(c, (q) => q.houseId === p.houseId && q.id !== p.id && age(c.w, q) >= 14), teacher = heir && some(c, (q) => q.outfitId !== null && q.id !== p.id && q.id !== heir.id);
    if (!heir || !teacher) return undefined;
    c.w.player.heir = { id: heir.id, since: c.w.day, passed: [], with: teacher.id };
    return { heir: heir.id, teacher: teacher.id, v: n % 3 };
  },
  heir_brother: (c, p, n) => { const list = all(c).filter((q) => q.id !== p.id && p.outfitId !== null && q.outfitId === p.outfitId && q.rank !== 'boss'); return list.length ? { who: list[(n * 7) % list.length].id } : undefined; },
  neighbour: (c, p, n) => { const t = troubled(c, p, (q) => civilian(c.w, q), STREET); return t && { who: t.who, trouble: t.id, n }; },
  favour_asked: (c, p, n) => { const t = troubled(c, p, (q) => !civilian(c.w, q) && q.houseId !== p.houseId, LIFE); return t && { who: t.who, trouble: t.id, n }; },
  home_trouble: (c, p, n) => { const t = atHome(c, p); return t && { who: t.about ?? t.who, trouble: t.id, n }; },
  help_offered: (c, p) => {
    const t = atHome(c, p);
    if (!t) return undefined;
    for (const h of c.rng.shuffle(all(c).filter((q) => q.houseId !== p.houseId && age(c.w, q) >= 21 && q.outfitId !== null)).slice(0, 80)) {
      const way = bestWay(waysToHelp(c.w, h, t, false), h);
      if (way) return { from: h.id, trouble: t.id, way: way.key, pay: way.cost ?? price(c.w, way.size === 'small' ? 90 : 350) };
    }
    return undefined;
  },
  favour_called: (c, p, n) => {
    for (const cr of c.rng.shuffle(all(c).filter((q) => q.houseId !== p.houseId && age(c.w, q) >= 18)).slice(0, 40)) {
      const f = grantFavour(c, cr, p, (['small', 'large', 'life'] as const)[n % 3], 'lent him money when nobody else would');
      const x = askOf(c, f, cr);
      if (x) return { favour: f.id, creditor: cr.id, v: n, n: n * 5, ...x };
    }
    return undefined;
  },
};
