// Every way into the life. Each entry path builds the player's first house, first relationships and first debts in
// the city as it stands (1920, or a later bookmark), and opens with a short prologue: a letter or two that sets who
// the player is before the clock starts. Any heritage the city holds is playable.
import { dayOf, YEAR, yearOf } from './calendar';
import { ensureProprietors } from './proprietors';
import { LAST } from './data/names';
import type { Heritage, House, Outfit, Person, World } from './types';
import { seedFriends } from './ties';
import { age, chron, DAY_HOURS, ensureIndex, has, isAlive, nid, P, rel, remember, type Ctx } from './world';
import { makePerson, marry, promote } from './gen';
import { assignCrews, enlist, liveOutfits, makeMan, outfitStrength } from './family';
import { members } from './outfits';
import { claimVenue, venuesOf } from './street';
import { grantFavour } from './favours';
import { sendToPrison } from './prison';
import { seatsOf } from './seats';
import { evMonth, evOpt as opt, raise, type EventCtx, type EventSpec } from './events';
import { first, He, him, his, nm } from './text';

import type { Role } from './data/jobs';
import { settle, specialities } from './trades';
import { type PathKey, type StartOpts } from './data/paths';
import { earnJuice } from './prison/juice';
import { isA, starter } from './data/rackets';
export { PATH, PATHS, heritagesFor, BOOKMARKS, type PathKey, type PathDef, type StartOpts } from './data/paths';


// ---------------------------------------------------------------- helpers

const ASSOC: Partial<Record<Heritage, Heritage[]>> = {
  puertorican: ['black', 'italian'], russian: ['jewish'], anglo: ['irish', 'jewish'], colombian: ['puertorican', 'black'], dominican: ['puertorican', 'black'], albanian: ['italian'],
};

/** The outfit a man of this heritage would go to: his own people first, then whoever would have him. */
export function outfitFor(w: World, her: Heritage, exclude?: number): Outfit | undefined {
  const live = liveOutfits(w).filter((o) => o.id !== exclude && o.boss !== undefined && members(w, o).length >= 3);
  const by = (h: Heritage) => live.filter((o) => o.heritage === h).sort((a, b) => outfitStrength(w, b) - outfitStrength(w, a));
  return by(her)[0] ?? (ASSOC[her] ?? []).map((h) => by(h)[0]).find(Boolean) ?? live.sort((a, b) => outfitStrength(w, b) - outfitStrength(w, a))[0];
}

function homeHood(w: World, her: Heritage, o?: Outfit): number {
  const turf = (o?.turf ?? []).filter((h) => w.hoods[h].heritage.includes(her));
  if (turf.length) return turf[0];
  if (o?.turf.length) return o.turf[0];
  return w.hoods.find((h) => h.heritage.includes(her))?.id ?? 0;
}

function newHouse(c: Ctx, name: string, heritage: Heritage, seat: number, foundedYear: number): House {
  const h: House = { id: nid(c.w), name, heritage, founded: dayOf(foundedYear), seat, telling: true, civilian: false };
  c.w.houses[h.id] = h;
  return h;
}

const surname = (c: Ctx, her: Heritage) => c.rng.pick(LAST[her] ?? LAST.anglo);

/** Everybody in a house knows everybody else; outfit men know some of each other. */
function knit(c: Ctx, people: Person[], others: Person[], chance: number) {
  const { w, rng } = c;
  for (const a of people) {
    for (const b of people) if (a !== b) rel(w, a.id, b.id);
    for (const b of others) if (a !== b && rng.chance(chance)) { rel(w, a.id, b.id); rel(w, b.id, a.id); }
  }
}

/** A numbers drop for the hero: a free place on his corner if there is one, or one of the outfit's own. */
/** A younger brother or sister under the same roof: someone to look after, and someone to carry the name if the worst happens. */
function younger(c: Ctx, hero: Person, sex: 'm' | 'f', years: number, role: string): Person {
  const { w } = c;
  const kid = makePerson(c, { sex, age: years, heritage: hero.heritage, houseId: hero.houseId, last: hero.last, hood: hero.hood, tier: 'full', role, father: hero.father, mother: hero.mother });
  for (const par of [P(w, hero.father), P(w, hero.mother)]) if (par && !par.children.includes(kid.id)) par.children.push(kid.id);
  remember(w, kid.id, hero.id, { kind: 'bond', act: 'looked_up_to', w: 32 });
  remember(w, hero.id, kid.id, { kind: 'bond', act: 'looks_after', w: 26 });
  return kid;
}

function giveDrop(c: Ctx, hero: Person, o: Outfit | undefined, hood: number) {
  const { w, rng } = c;
  if (!o) return;
  const free = rng.shuffle(w.venues.filter((v) => v.hood === hood && v.owner === undefined && ['candy_store', 'bakery', 'storefront', 'bar'].includes(v.kind) && !(v.closedUntil && v.closedUntil > w.day)));
  const theirs = rng.shuffle(w.venues.filter((v) => v.owner === o.id && v.hood === hood && !v.manager));
  const v = free[0] ?? theirs[0];
  if (!v) return;
  if (v.owner !== o.id) claimVenue(c, v, o, true);
  if (!v.racket || isA(v.racket, 'drink')) v.racket = starter();
  v.manager = hero.id;
}

/** An old killing in the house's past, with the killer (or his son) still alive in another family. */
function oldWound(c: Ctx, house: House, victims: Person[], exclude: number | undefined) {
  const { w, rng } = c;
  const killerPool = liveOutfits(w).filter((o) => o.id !== exclude).flatMap((o) => members(w, o)).filter((p) => p.sex === 'm' && age(w, p) >= 45 && p.tier === 'full');
  const killer = rng.pick(killerPool);
  if (!killer) return;
  const yearsAgo = rng.int(8, 15);
  const day = w.day - Math.floor(yearsAgo * YEAR) - rng.int(0, 300);
  const elder = victims.filter((p) => p.sex === 'm').sort((a, b) => a.born - b.born)[0];
  if (!elder) return;
  const gf = makePerson(c, { sex: 'm', age: age(w, elder) + rng.int(22, 30), heritage: house.heritage, houseId: house.id, last: house.name, hood: house.seat, tier: 'full', role: 'dockworker' });
  gf.died = day; gf.cause = 'murder'; gf.killer = killer.id;
  elder.father = gf.id; gf.children.push(elder.id);
  const idx = ensureIndex(w); idx.alive.delete(gf.id); idx.full.delete(gf.id);
  killer.kills++;
  for (const v of victims) remember(w, v.id, killer.id, { kind: 'wound', act: 'killed_kin', w: v.born < day - 16 * YEAR ? 70 : 35, w0: 70, day, victim: gf.id, inherited: v.born < day - 16 * YEAR ? undefined : 1, witnesses: rng.int(2, 9), place: 'on the piers' });
  chron(w, { kind: 'telling', text: `In the ${house.name} house they still set out a glass for ${gf.first} at Christmas. ${nm(killer)} killed ${him(gf)} in ${yearOf(day)}, and is still alive, and still walks to Mass on Sundays.`, people: [gf.id, killer.id], houses: [house.id, killer.houseId], weight: 2, public: false, day: w.day - 2 });
}

const maleFirst = (c: Ctx, her: Heritage, given?: string) => given?.trim() || undefined;

// ---------------------------------------------------------------- the paths

type Builder = (c: Ctx, o: StartOpts) => Person;

const BUILD: Record<PathKey, Builder> = {
  soldier: (c, s) => {
    const { w, rng } = c;
    const out = outfitFor(w, s.heritage);
    const hood = homeHood(w, s.heritage, out);
    const h = newHouse(c, s.houseName?.trim() || surname(c, s.heritage), s.heritage, hood, yearOf(w.day) - 16);
    h.motto = 'We remember.';
    const father = makePerson(c, { sex: 'm', age: 48, heritage: s.heritage, houseId: h.id, last: h.name, hood, tier: 'full', outfitId: out?.id ?? null, rank: out ? 'soldier' : 'none', role: 'enforcer' });
    if (out && out.kind === 'family' && out.heritage === s.heritage && !has(father, 'made')) father.traits.push('made');
    father.standing = 28;
    const mother = makePerson(c, { sex: 'f', age: 44, heritage: s.heritage, houseId: h.id, hood, tier: 'full', role: 'homemaker' });
    marry(c, father, mother);
    h.head = father.id;
    const hero = makePerson(c, { sex: 'm', age: 20, heritage: s.heritage, houseId: h.id, last: h.name, hood, tier: 'full', outfitId: out?.id ?? null, rank: out ? 'associate' : 'none', role: 'runner', father: father.id, mother: mother.id, first: maleFirst(c, s.heritage, s.firstName) });
    hero.standing = 8; hero.wealth = 140 + rng.int(0, 60);
    const kids = [hero,
      makePerson(c, { sex: 'm', age: 16, heritage: s.heritage, houseId: h.id, last: h.name, hood, tier: 'full', role: 'runner', father: father.id, mother: mother.id }),
      makePerson(c, { sex: 'f', age: 23, heritage: s.heritage, houseId: h.id, last: h.name, hood, tier: 'full', role: 'seamstress', father: father.id, mother: mother.id })];
    const uncle = makePerson(c, { sex: 'm', age: 52, heritage: s.heritage, houseId: h.id, last: h.name, hood, tier: 'full', role: 'baker' });
    const house = [father, mother, ...kids, uncle];
    knit(c, house, out ? members(w, out) : [], 0.15);
    giveDrop(c, hero, out, hood);
    oldWound(c, h, house, out?.id);
    if (out) assignCrews(c, out);
    if (father.capo !== undefined) hero.capo = father.capo;
    return hero;
  },

  street: (c, s) => {
    const { w, rng } = c;
    const out = outfitFor(w, s.heritage);
    const hood = homeHood(w, s.heritage, out);
    const h = newHouse(c, s.houseName?.trim() || surname(c, s.heritage), s.heritage, hood, yearOf(w.day) - 20);
    const mother = makePerson(c, { sex: 'f', age: 41, heritage: s.heritage, houseId: h.id, last: h.name, hood, tier: 'full', role: 'seamstress' });
    h.head = mother.id;
    const hero = makePerson(c, { sex: 'm', age: 16, heritage: s.heritage, houseId: h.id, last: h.name, hood, tier: 'full', role: 'runner', mother: mother.id, first: maleFirst(c, s.heritage, s.firstName) });
    hero.skills.nerve = Math.min(18, hero.skills.nerve + 2); hero.skills.cunning = Math.min(18, hero.skills.cunning + 1);
    hero.wealth = 25; hero.standing = 3;
    hero.rep.honour = 5; hero.rep.menace = 3;
    younger(c, hero, 'm', rng.int(10, 13), 'child');
    if (out) { enlist(c, out, hero); hero.standing = 3; hero.role = 'runner'; }
    // the boys from the stoop
    const friends: Person[] = [];
    for (let i = 0; i < 3; i++) {
      const fh = newHouse(c, surname(c, s.heritage), s.heritage, hood, yearOf(w.day) - 25);
      fh.civilian = true;
      const f = makePerson(c, { sex: 'm', age: rng.int(15, 17), heritage: s.heritage, houseId: fh.id, last: fh.name, hood, tier: 'full', role: 'runner' });
      fh.head = f.id;
      friends.push(f);
    }
    // each of the three is good at something different
    friends[0].skills.nerve = Math.max(friends[0].skills.nerve, 12); friends[1].skills.cunning = Math.max(friends[1].skills.cunning, 12); friends[2].skills.presence = Math.max(friends[2].skills.presence, 12);
    for (const f of friends) { remember(w, hero.id, f.id, { kind: 'bond', act: 'grew_up_together', w: 28 }); remember(w, f.id, hero.id, { kind: 'bond', act: 'grew_up_together', w: 30 }); }
    for (const a of friends) for (const b of friends) if (a !== b) remember(w, a.id, b.id, { kind: 'bond', act: 'grew_up_together', w: 18 });
    // the boys from the stoop are his friends in fact, not only in feeling (ties.ts)
    for (const f of friends) seedFriends(w, hero, f);
    knit(c, [hero, mother], out ? members(w, out) : [], 0.05);
    giveDrop(c, hero, out, hood);
    if (out) assignCrews(c, out);
    return hero;
  },

  born: (c, s) => {
    const { w, rng } = c;
    const out = outfitFor(w, s.heritage);
    const boss = out ? P(w, out.boss) : undefined;
    const hood = homeHood(w, s.heritage, out);
    const h = newHouse(c, s.houseName?.trim() || surname(c, s.heritage), s.heritage, hood, yearOf(w.day) - 30);
    if (boss && boss.father === undefined) {
      // the boss's father, long dead, so the blood between them is on the record
      const bh = w.houses[boss.houseId];
      const gf = makePerson(c, { sex: 'm', age: age(w, boss) + rng.int(24, 32), heritage: boss.heritage, houseId: boss.houseId, last: bh?.name ?? boss.last, hood: boss.hood, tier: 'full', role: 'dockworker' });
      gf.died = w.day - Math.round(rng.int(6, 20) * YEAR); gf.cause = rng.chance(0.5) ? 'illness' : 'age';
      boss.father = gf.id; gf.children.push(boss.id);
      const idx = ensureIndex(w); idx.alive.delete(gf.id); idx.full.delete(gf.id);
    }
    const mother = makePerson(c, { sex: 'f', age: boss ? Math.max(34, Math.min(age(w, boss) - 2, 52)) : 46, heritage: boss?.heritage ?? s.heritage, houseId: h.id, hood, tier: 'full', role: 'homemaker', father: boss?.father });
    mother.last = h.name;
    const father = makePerson(c, { sex: 'm', age: 50, heritage: s.heritage, houseId: h.id, last: h.name, hood, tier: 'full', role: 'shopkeeper' });
    marry(c, father, mother);
    father.died = w.day - Math.round(rng.int(2, 6) * YEAR); father.cause = 'illness';
    { const idx = ensureIndex(w); idx.alive.delete(father.id); idx.full.delete(father.id); }
    h.head = mother.id;
    const hero = makePerson(c, { sex: 'm', age: 21, heritage: s.heritage, houseId: h.id, last: h.name, hood, tier: 'full', outfitId: out?.id ?? null, rank: out ? 'associate' : 'none', role: 'earner', father: father.id, mother: mother.id, first: maleFirst(c, s.heritage, s.firstName) });
    hero.wealth = 600; hero.standing = 20;
    younger(c, hero, 'm', rng.int(14, 15), 'child');
    knit(c, [hero, mother], out ? members(w, out) : [], 0.35);
    if (out && boss) {
      makeMan(c, out, hero, boss);
      // half his blood is the boss's own: his uncle vouches for it, whatever his father was
      if (out.kind === 'family' && !has(hero, 'made')) hero.traits.push('made');
      hero.standing = 24;
      remember(w, boss.id, hero.id, { kind: 'bond', act: 'my_nephew', w: 30 });
      remember(w, hero.id, boss.id, { kind: 'bond', act: 'my_uncle', w: 25 });
      // the capos who expect him to fail, and the cousins who want what he has
      for (const m of members(w, out)) if ((m.rank === 'capo' || m.rank === 'soldier') && m.id !== hero.id && rng.chance(0.4)) remember(w, m.id, hero.id, { kind: 'slight', act: 'never_earned_it', w: 10 });
      const cousins = members(w, out).filter((m) => m.houseId === boss.houseId && m.id !== boss.id && m.sex === 'm' && age(w, m) >= 16);
      for (const k of cousins.slice(0, 2)) { remember(w, k.id, hero.id, { kind: 'humiliation', act: 'never_earned_it', w: 20 }); rel(w, hero.id, k.id); }
      assignCrews(c, out);
    }
    return hero;
  },

  married: (c, s) => {
    const { w, rng } = c;
    const out = outfitFor(w, s.heritage);
    const capo = out ? members(w, out).filter((m) => (m.rank === 'capo' || m.rank === 'underboss') && age(w, m) >= 42).sort((a, b) => b.standing - a.standing)[0] : undefined;
    const hood = capo?.hood ?? homeHood(w, s.heritage, out);
    const h = newHouse(c, s.houseName?.trim() || surname(c, s.heritage), s.heritage, hood, yearOf(w.day) - 40);
    const father = makePerson(c, { sex: 'm', age: 56, heritage: s.heritage, houseId: h.id, last: h.name, hood, tier: 'full', role: 'shopkeeper' });
    const mother = makePerson(c, { sex: 'f', age: 52, heritage: s.heritage, houseId: h.id, hood, tier: 'full', role: 'homemaker' });
    marry(c, father, mother);
    h.head = father.id;
    const hero = makePerson(c, { sex: 'm', age: 24, heritage: s.heritage, houseId: h.id, last: h.name, hood, tier: 'full', outfitId: out?.id ?? null, rank: out ? 'associate' : 'none', role: 'earner', father: father.id, mother: mother.id, first: maleFirst(c, s.heritage, s.firstName) });
    hero.wealth = 400; hero.standing = 10;
    // the bride: the capo's own daughter
    const bride = makePerson(c, { sex: 'f', age: rng.int(19, 22), heritage: capo?.heritage ?? s.heritage, houseId: capo?.houseId ?? h.id, last: capo?.last, hood, tier: 'full', role: 'homemaker', father: capo?.id, mother: capo ? P(w, capo.spouse)?.id : undefined });
    marry(c, hero, bride);
    hero.wedOn = bride.wedOn = w.day - 21;
    knit(c, [hero, bride, father, mother], out ? members(w, out) : [], 0.12);
    if (capo && out) {
      hero.capo = capo.id;
      remember(w, capo.id, hero.id, { kind: 'bond', act: 'married_in', w: 18 });
      remember(w, hero.id, capo.id, { kind: 'bond', act: 'married_in', w: 18 });
      for (const m of members(w, out)) if (m.capo === capo.id && m.id !== hero.id) { rel(w, m.id, hero.id); rel(w, hero.id, m.id); }
      const brothers = Object.values(w.people).filter((p) => p.father === capo.id && p.sex === 'm' && isAlive(p) && p.id !== hero.id);
      for (const b of brothers) remember(w, b.id, hero.id, { kind: 'slight', act: 'married_for_position', w: 18 });
      assignCrews(c, out);
      hero.capo = capo.rank === 'capo' ? capo.id : hero.capo;
    }
    return hero;
  },

  godson: (c, s) => {
    const { w, rng } = c;
    const out = outfitFor(w, s.heritage);
    // the man who stood godfather: a soldier or a capo in his prime if the outfit has one, and if it does not, the nearest thing it has
    const pool = out ? members(w, out) : [];
    const godfathers: ((m: Person) => boolean)[] = [
      (m) => (m.rank === 'soldier' || m.rank === 'capo') && age(w, m) >= 42 && age(w, m) <= 64,
      (m) => ['soldier', 'capo', 'underboss', 'consigliere'].includes(m.rank) && age(w, m) >= 34 && age(w, m) <= 74,
      (m) => m.rank !== 'associate' && m.rank !== 'none' && age(w, m) >= 30,
      (m) => age(w, m) >= 30,
    ];
    let patron: Person | undefined;
    for (const ok of godfathers) { patron = pool.filter(ok).sort((a, b) => b.standing - a.standing)[0]; if (patron) break; }
    const hood = patron?.hood ?? homeHood(w, s.heritage, out);
    const h = newHouse(c, s.houseName?.trim() || surname(c, s.heritage), s.heritage, hood, yearOf(w.day) - 25);
    const hero = makePerson(c, { sex: 'm', age: 19, heritage: s.heritage, houseId: h.id, last: h.name, hood, tier: 'full', outfitId: out?.id ?? null, rank: out ? 'associate' : 'none', role: 'runner', first: maleFirst(c, s.heritage, s.firstName) });
    h.head = hero.id;
    if (!has(hero, 'orphan')) hero.traits.push('orphan');
    hero.wealth = 120; hero.standing = 10;
    // the parents, gone these ten years, so the girl is his sister on the record and not only in the nuns' ledger
    for (const sex of ['m', 'f'] as const) {
      const par = makePerson(c, { sex, age: sex === 'm' ? 48 : 44, heritage: s.heritage, houseId: h.id, last: h.name, hood, tier: 'full', role: sex === 'm' ? 'dockworker' : 'seamstress' });
      par.died = w.day - Math.round(rng.int(9, 12) * YEAR); par.cause = sex === 'm' ? 'accident' : 'illness';
      par.children.push(hero.id);
      if (sex === 'm') hero.father = par.id; else hero.mother = par.id;
      const idx = ensureIndex(w); idx.alive.delete(par.id); idx.full.delete(par.id);
    }
    { const sis = younger(c, hero, 'f', rng.int(13, 15), 'child'); if (!has(sis, 'orphan')) sis.traits.push('orphan'); }
    if (patron && out) {
      hero.mentor = patron.id;
      remember(w, hero.id, patron.id, { kind: 'bond', act: 'raised_me', w: 45 });
      remember(w, patron.id, hero.id, { kind: 'bond', act: 'my_godson', w: 38 });
      // his enemies are yours: what he holds against men, you were raised on
      const r = ensureIndex(w).relsBy.get(patron.id);
      let n = 0;
      if (r) for (const b of r) {
        const g = w.rels[`${patron.id}>${b}`];
        const worst = g?.mems.filter((m) => m.kind === 'wound' || m.kind === 'betrayal' || m.kind === 'humiliation').sort((x, y) => y.w - x.w)[0];
        if (!worst || worst.w < 15 || !isAlive(w.people[b])) continue;
        remember(w, hero.id, b, { kind: worst.kind, act: worst.act, w: worst.w * 0.6, w0: worst.w0, day: worst.day, victim: worst.victim ?? patron.id, inherited: 1, witnesses: worst.witnesses, place: worst.place });
        remember(w, b, hero.id, { kind: 'slight', act: 'his_godson', w: 8 });
        if (++n >= 3) break;
      }
      hero.capo = patron.rank === 'capo' ? patron.id : patron.capo;
      knit(c, [hero], members(w, out), 0.15);
      assignCrews(c, out);
    }
    return hero;
  },

  recognised: (c, s) => {
    const { w, rng } = c;
    const out = outfitFor(w, s.heritage);
    const boss = out ? P(w, out.boss) : undefined;
    const hood = homeHood(w, s.heritage, out);
    const h = newHouse(c, s.houseName?.trim() || surname(c, s.heritage), s.heritage, hood, yearOf(w.day) - 30);
    const hero = makePerson(c, { sex: 'm', age: 27, heritage: s.heritage, houseId: h.id, last: h.name, hood, tier: 'full', outfitId: out?.id ?? null, rank: out ? 'associate' : 'none', role: 'fixer', first: maleFirst(c, s.heritage, s.firstName) });
    h.head = hero.id;
    const year = yearOf(w.day);
    if (year >= 1919 && !has(hero, 'veteran')) hero.traits.push('veteran');
    hero.skills.nerve = Math.min(18, hero.skills.nerve + 2); hero.skills.presence = Math.min(18, hero.skills.presence + 1);
    hero.wealth = 300; hero.standing = 18;
    const sister = makePerson(c, { sex: 'f', age: 24, heritage: s.heritage, houseId: h.id, last: h.name, hood, tier: 'full', role: 'clerk' });
    knit(c, [hero, sister], out ? members(w, out) : [], 0.2);
    if (boss && out) {
      const son = boss.children.map((id) => w.people[id]).find((k) => isAlive(k) && k.sex === 'm' && age(w, k) < 20);
      grantFavour(c, hero, boss, 'large', rng.pick([...(son ? [`pulled his son ${son.first} out of the river`] : []), 'stood between him and a gun outside the Shamrock', 'found the man who robbed his card game']));
      remember(w, boss.id, hero.id, { kind: 'esteem', act: 'stood_up', w: 20 });
      for (const m of members(w, out)) if ((m.rank === 'soldier' || m.rank === 'associate') && m.id !== hero.id && age(w, m) >= 25 && rng.chance(0.35)) remember(w, m.id, hero.id, { kind: 'slight', act: 'jumped_the_line', w: 12 });
      assignCrews(c, out);
    }
    return hero;
  },

  professional: (c, s) => {
    const { w, rng } = c;
    const out = outfitFor(w, s.heritage);
    const hood = homeHood(w, s.heritage, out);
    const h = newHouse(c, s.houseName?.trim() || surname(c, s.heritage), s.heritage, hood, yearOf(w.day) - 35);
    const kind = rng.pick(['lawyer', 'accountant', 'detective']);
    const hero = makePerson(c, { sex: 'm', age: 30, heritage: s.heritage, houseId: h.id, last: h.name, hood, tier: 'full', outfitId: out?.id ?? null, rank: out ? 'associate' : 'none', role: kind, first: maleFirst(c, s.heritage, s.firstName) });
    h.head = hero.id;
    hero.traits = hero.traits.filter((t) => t !== 'slow');
    if (kind === 'detective') { hero.traits.push('crooked'); hero.skills.cunning = Math.min(18, hero.skills.cunning + 3); hero.skills.discretion = Math.min(18, hero.skills.discretion + 2); }
    else { if (!has(hero, 'collegeman')) hero.traits.push('collegeman'); hero.skills.acumen = Math.min(18, hero.skills.acumen + 4); }
    hero.wealth = 1500; hero.standing = 12;
    hero.noMakeUntil = w.day + Math.round(6 * YEAR);
    const wife = makePerson(c, { sex: 'f', age: 27, heritage: s.heritage, houseId: h.id, hood, tier: 'full', role: 'homemaker' });
    marry(c, hero, wife);
    knit(c, [hero, wife], out ? members(w, out).filter((m) => m.rank !== 'associate') : [], 0.25);
    // the influence map: the people in the seats he deals with every week, and what he knows about them
    const want = kind === 'detective' ? ['captain', 'detectives', 'vice', 'clerk', 'judge'] : kind === 'lawyer' ? ['judge', 'da', 'clerk', 'parole', 'ward'] : ['tax', 'ward', 'council', 'union', 'clerk'];
    for (const s2 of seatsOf(w)) {
      if (!want.includes(s2.kind) || s2.holder === undefined) continue;
      const hp = w.people[s2.holder];
      if (!isAlive(hp)) continue;
      remember(w, hero.id, hp.id, { kind: 'esteem', act: 'friends', w: 10 });
      remember(w, hp.id, hero.id, { kind: 'esteem', act: 'friends', w: 14 });
      const r = rel(w, hp.id, hero.id); r.f.affection = Math.max(r.f.affection, 26); r.f.trust = Math.max(r.f.trust, 22);
      for (const sec of hp.secrets) if (!sec.knownBy.includes(hero.id) && rng.chance(0.5)) sec.knownBy.push(hero.id);
    }
    if (out) {
      for (const m of members(w, out)) if (m.rank !== 'associate' && m.id !== hero.id && rng.chance(0.3)) remember(w, m.id, hero.id, { kind: 'slight', act: 'outsider', w: 8 });
      assignCrews(c, out);
    }
    return hero;
  },

  boat: (c, s) => {
    const { w, rng } = c;
    const out = outfitFor(w, s.heritage);
    const hood = homeHood(w, s.heritage, out);
    const h = newHouse(c, s.houseName?.trim() || surname(c, s.heritage), s.heritage, hood, yearOf(w.day));
    const hero = makePerson(c, { sex: 'm', age: 20, heritage: s.heritage, houseId: h.id, last: h.name, hood, tier: 'full', role: 'dockworker', first: maleFirst(c, s.heritage, s.firstName) });
    h.head = hero.id;
    if (!has(hero, 'offtheboat')) hero.traits.push('offtheboat');
    hero.skills.nerve = Math.min(18, hero.skills.nerve + 2); hero.skills.presence = Math.max(0, hero.skills.presence - 2);
    hero.wealth = 40; hero.standing = 2;
    hero.ambition = { kind: 'rise', since: w.day };
    const cousin = makePerson(c, { sex: 'm', age: rng.int(30, 40), heritage: s.heritage, houseId: h.id, last: h.name, hood, tier: 'full', role: 'dockworker' });
    const cw = makePerson(c, { sex: 'f', age: age(w, cousin) - rng.int(1, 5), heritage: s.heritage, houseId: h.id, hood, tier: 'full', role: 'seamstress' });
    marry(c, cousin, cw);
    knit(c, [hero, cousin, cw], [], 0);
    // the men he unloads ships beside: strangers, who might become something
    for (let i = 0; i < 2; i++) {
      const mh = newHouse(c, surname(c, rng.chance(0.6) ? s.heritage : rng.pick(['irish', 'italian', 'black'] as Heritage[])), s.heritage, hood, yearOf(w.day) - 20);
      mh.civilian = true;
      const m = makePerson(c, { sex: 'm', age: rng.int(19, 34), heritage: mh.heritage, houseId: mh.id, last: mh.name, hood, tier: 'full', role: 'dockworker' });
      mh.head = m.id;
      rel(w, hero.id, m.id); rel(w, m.id, hero.id);
    }
    return hero;
  },

  inside: (c, s) => {
    const { w, rng } = c;
    const out = outfitFor(w, s.heritage);
    const hood = homeHood(w, s.heritage, out);
    const h = newHouse(c, s.houseName?.trim() || surname(c, s.heritage), s.heritage, hood, yearOf(w.day) - 30);
    const mother = makePerson(c, { sex: 'f', age: 50, heritage: s.heritage, houseId: h.id, last: h.name, hood, tier: 'full', role: 'seamstress' });
    h.head = mother.id;
    const hero = makePerson(c, { sex: 'm', age: 23, heritage: s.heritage, houseId: h.id, last: h.name, hood, tier: 'full', role: 'runner', mother: mother.id, first: maleFirst(c, s.heritage, s.firstName) });
    for (const t of ['raisedinside', 'didtime']) if (!has(hero, t)) hero.traits.push(t);
    hero.skills.nerve = Math.min(18, hero.skills.nerve + 3);
    hero.wealth = 30; hero.standing = 6; hero.rep.menace = 8; hero.rep.honour = 6;
    younger(c, hero, 'm', rng.int(14, 15), 'child');
    knit(c, [hero, mother], [], 0);
    sendToPrison(c, hero, 'coldwater', w.day + rng.int(200, 300), 'armed robbery');
    if (hero.inside) { hero.inside.juice = 45; hero.inside.parole = w.day + 45; hero.inside.since = w.day - Math.round(4 * YEAR); }
    // the men in the yard who owe him, or ran with him
    const yard = Object.values(w.people).filter((p) => p.inside?.prison === 'coldwater' && isAlive(p) && p.id !== hero.id).slice(0, 6);
    const mates: Person[] = yard.length >= 2 ? yard : [];
    while (mates.length < 3) {
      const mh = newHouse(c, surname(c, rng.pick([s.heritage, s.heritage, 'irish', 'italian', 'black'] as Heritage[])), s.heritage, hood, yearOf(w.day) - 30);
      mh.civilian = true;
      const m = makePerson(c, { sex: 'm', age: rng.int(24, 45), heritage: mh.heritage, houseId: mh.id, last: mh.name, hood, tier: 'full', role: 'runner' });
      mh.head = m.id;
      sendToPrison(c, m, 'coldwater', w.day + Math.round(rng.int(1, 6) * YEAR), rng.pick(['burglary', 'assault', 'hijacking']));
      mates.push(m);
    }
    for (const m of mates.slice(0, 4)) { remember(w, m.id, hero.id, { kind: 'bond', act: 'did_time_together', w: 24 }); remember(w, hero.id, m.id, { kind: 'bond', act: 'did_time_together', w: 20 }); }
    if (out) { const o2 = members(w, out).find((m) => m.inside?.prison === 'coldwater'); if (o2) remember(w, o2.id, hero.id, { kind: 'esteem', act: 'stood_up', w: 14 }); }
    return hero;
  },

  defector: (c, s) => {
    const { w, rng } = c;
    const out = outfitFor(w, s.heritage);
    const old = outfitFor(w, s.heritage, out?.id) ?? liveOutfits(w).filter((o) => o.id !== out?.id).sort((a, b) => outfitStrength(w, b) - outfitStrength(w, a))[0];
    const hood = homeHood(w, s.heritage, out);
    const h = newHouse(c, s.houseName?.trim() || surname(c, s.heritage), s.heritage, hood, yearOf(w.day) - 35);
    const hero = makePerson(c, { sex: 'm', age: 30, heritage: s.heritage, houseId: h.id, last: h.name, hood, tier: 'full', outfitId: out?.id ?? null, rank: out ? 'soldier' : 'none', role: 'enforcer', first: maleFirst(c, s.heritage, s.firstName) });
    h.head = hero.id;
    hero.skills.nerve = Math.min(18, hero.skills.nerve + 2); hero.skills.cunning = Math.min(18, hero.skills.cunning + 2);
    hero.wealth = 700; hero.standing = 22; hero.kills = 1;
    const wife = makePerson(c, { sex: 'f', age: 28, heritage: s.heritage, houseId: h.id, hood, tier: 'full', role: 'homemaker' });
    marry(c, hero, wife);
    knit(c, [hero, wife], out ? members(w, out).filter((m) => m.rank !== 'associate') : [], 0.15);
    if (old) {
      // what he knows: the men he sat with, their secrets, where they keep their money
      for (const m of members(w, old)) {
        rel(w, hero.id, m.id);
        for (const sec of m.secrets) if (!sec.knownBy.includes(hero.id) && rng.chance(0.6)) sec.knownBy.push(hero.id);
        if (m.tier === 'full' && (m.rank === 'boss' || m.rank === 'underboss' || m.rank === 'capo' || rng.chance(0.25))) remember(w, m.id, hero.id, { kind: 'betrayal', act: 'turncoat', w: m.rank === 'boss' ? 50 : m.rank === 'soldier' || m.rank === 'associate' ? 18 : 24 });
      }
      const oldBoss = P(w, old.boss);
      if (oldBoss && isAlive(oldBoss) && !oldBoss.vendetta) oldBoss.vendetta = { target: hero.id, since: w.day, origin: 'he walked out with what he knew', plan: 'ruin' };
      if (out) { (out.grudges ??= {}); (old.grudges ??= {})[out.id] = (old.grudges[out.id] ?? 0) + 25; }
    }
    if (out) {
      for (const m of members(w, out)) if (m.id !== hero.id && m.rank !== 'associate' && rng.chance(0.35)) remember(w, m.id, hero.id, { kind: 'slight', act: 'turncoat_doubt', w: 10 });
      assignCrews(c, out);
    }
    w.player.fromOutfit = old?.id;
    return hero;
  },
};

/** Put the player into the world: build the path's house and people, and hand the player the hero. */
export function placePlayer(c: Ctx, s: StartOpts): Person {
  const { w } = c;
  w.player.fromOutfit = undefined;
  const hero = BUILD[s.path](c, s);
  promote(c, hero);
  const prev = w.player;
  w.player = { ...prev, houseId: hero.houseId, charId: hero.id, fog: true, started: w.day, tellingKept: true, path: s.path, auto: false };
  w.player.ap = DAY_HOURS;
  w.player.freeUsed = {}; w.player.cool = {}; w.player.set = undefined; w.player.delegate = undefined; w.player.insideSaved = undefined;
  w.player.stand = undefined;
  if (hero.outfitId !== null && hero.rank === 'associate') hero.joined = w.day;
  if (hero.ambition.kind !== 'rise') hero.ambition = { kind: 'rise', since: w.day };
  w.pending = [];
  return hero;
}

/** Begin the player's life. The soldier's son of an Italian house in 1920 keeps the house the city was built with;
 *  every other start, and every later bookmark, builds its own. */
/** Whatever road he came by, it taught him one trade: he starts able in it, and jobs have a place for him from the first week. */
const FIRST_TRADE: Record<PathKey, [Role, string]> = {
  soldier: ['muscle', 'at your father\'s elbow, as a boy'], street: ['eyes', 'keeping watch for the crap game'], born: ['talker', 'at your uncle\'s parties'],
  married: ['wheelman', 'driving the wedding cars, and then the others'], godson: ['inside', 'running messages for your godfather'], recognised: ['gun', 'the service you did the boss'],
  professional: ['books', 'the office, and the second set of books'], boat: ['muscle', 'loading ships in the old port'], inside: ['mechanic', 'your cellmate at Coldwater'], defector: ['fixer', 'the family you left'],
};
function firstTrade(c: Ctx, path: PathKey) {
  const { w } = c;
  const p = w.people[w.player.charId];
  let [role, why] = FIRST_TRADE[path];
  const f = P(w, p.father);
  if (path === 'soldier' && f) role = specialities(f, 1)[0] ?? role;
  if (path === 'professional' && has(p, 'crooked')) { role = 'inside'; why = 'eleven years with a badge'; }
  // that one, and at most one other he is only starting on
  const other = Object.entries(settle(p)).filter(([r]) => r !== role).sort((a, b) => b[1] - a[1])[0];
  p.trades = { [role]: 9, ...(other ? { [other[0]]: Math.min(4, other[1]) } : {}) };
  p.got = { ...p.got, [`t:${role}`]: { d: w.day, w: why } };
}

export function beginLife(c: Ctx, s: StartOpts, bookmark?: number) {
  const { w } = c;
  if (s.path === 'soldier' && s.heritage === 'italian' && !bookmark && w.day === 0) w.player.path = 'soldier';
  else placePlayer(c, s);
  if (bookmark) w.player.bookmark = bookmark;
  firstTrade(c, s.path);
  prologue(c, s.path);
  ensureProprietors(w);   // the player may have taken a place in a civilian house; the shops are kept by somebody else
}

/** The prologue's letters, for the path the player chose. */
export function prologue(c: Ctx, path: PathKey) {
  const k = `pl_${path}`;
  if (PATH_LETTERS[k]) raise(c, k, {});
}

/** The defector's old family, kept on the player's record so the prologue can name it. */
const oldFamily = (c: Ctx): Outfit | undefined => { const id = c.w.player.fromOutfit; return id !== undefined ? c.w.outfits[id] : undefined; };

// ---------------------------------------------------------------- the prologues

type X = EventCtx;
const me = (c: Ctx) => c.w.people[c.w.player.charId];
const outfitOf = (c: Ctx) => { const p = me(c); return p && p.outfitId !== null ? c.w.outfits[p.outfitId] : undefined; };
const bossOf = (c: Ctx) => { const o = outfitOf(c); return o ? P(c.w, o.boss) : undefined; };
const capoOf = (c: Ctx) => P(c.w, me(c)?.capo);
const ledger = (c: Ctx, line: string, amount: number) => { (c.w.ledger ??= []).push({ day: c.w.day, line, amount }); };
const friendsOf = (c: Ctx) => { const p = me(c); const r = ensureIndex(c.w).relsBy.get(p.id); return [...(r ?? [])].map((id) => c.w.people[id]).filter((q) => q && isAlive(q) && c.w.rels[`${p.id}>${q.id}`]?.mems.some((m) => m.act === 'grew_up_together')); };

export const PATH_LETTERS: Record<string, EventSpec> = {
  pl_soldier: {
    title: () => 'Count twice',
    text: (c) => { const p = me(c); const f = P(c.w, p.father); return `${evMonth(c)}. ${f ? `${nm(f)} put you to work on the numbers this spring. "Count twice," ${he(f)} told you. "Talk never." Then ${he(f)} smacked the back of your head so you would remember it.` : 'You run the numbers on the corner.'} Tonight the drop is heavy: a longshoreman hit for three hundred dollars, and the bank on Mulberry Wards will not pay out till somebody carries it the money first. Your father is at the club, losing at cards. The money is in a cigar box under the counter, and every kid on the stoop knows it.`; },
    options: () => [opt('carry', '"Carry it yourself, tonight. Who robs a kid?"', 'Nerve. The streets between here and the bank are dark, and everybody knows what is in the box.'), opt('father', '"Wait for your father."', 'Safe. He will want to know why you needed him.'), opt('stoop', '"Get the boys off the stoop to walk with you."', 'Company, witnesses, and a favour you will owe.')],
    auto: () => 'carry',
    resolve: (c, _x, k) => {
      const p = me(c); const f = P(c.w, p.father);
      if (k === 'carry') { p.skills.nerve = Math.min(18, p.skills.nerve + 1); p.standing += 2; if (f) remember(c.w, f.id, p.id, { kind: 'esteem', act: 'stood_up', w: 8 }); return 'Two boys followed you from Front Street to the river and lost their nerve at the corner. You could hear them arguing about it behind you. The bank paid out by midnight. Your father had heard before you were through the door. He looked you over like a used car and told your mother to feed you.'; }
      if (k === 'father') { if (f) remember(c.w, f.id, p.id, { kind: 'slight', act: 'waited', w: 4 }); return 'Your father came in at eleven, looked at the box, looked at you, and carried it himself. On the way out he shut the door very gently, which was worse than slamming it.'; }
      return 'The three of you walked it over together, laughing too loud, each with a hand on the box like it was a baby. The boys will want something for this one day.';
    },
  },
  pl_street: {
    title: () => 'The first envelope',
    text: (c) => { const fr = friendsOf(c); return `${evMonth(c)}. The man who runs the numbers bank hands you the day's take to carry: a hundred and forty dollars in a greasy envelope, more money than you have ever held. He doesn't count it in front of you. He doesn't tell you what happens if it comes up short. He just looks at you, chewing his cigar, and that is the whole speech. ${fr.length ? `${list(fr.map((f) => first(f)))} are waiting on the stoop, pretending not to watch the door.` : ''}`; },
    options: () => [opt('deliver', '"Every cent. What am I, stupid?"', 'They will count it. They always count it. Being trusted is all you have.'), opt('skim', '"Ten bucks. Who misses ten bucks?"', 'Money of your own. If they count it, you get beaten in front of the whole block.'), opt('share', '"Ten bucks, and the boys get a cut."', 'Your friends will remember. So will the bank, if it is missed.')],
    auto: () => 'deliver',
    resolve: (c, _x, k) => {
      const { w, rng } = c; const p = me(c); const o = outfitOf(c); const capo = capoOf(c) ?? bossOf(c);
      if (k === 'deliver') { p.standing += 3; p.rep.honour = Math.min(100, p.rep.honour + 3); if (capo) remember(w, capo.id, p.id, { kind: 'esteem', act: 'kicked_up', w: 8 }); return `They counted it in front of you, slowly, with a wet thumb, and then counted it again. Then the man behind the counter slid you a dollar and said ${o ? `${o.name} would remember your face` : 'he would remember your face'}. It did not sound like a compliment.`; }
      const caught = rng.chance(0.3);
      if (caught) { p.health = Math.max(20, p.health - 12); p.standing = Math.max(0, p.standing - 2); return 'They counted it twice, and the second time the man behind the counter came out from behind it with the cigar still in his mouth. You walked home holding your ribs. Every window on the block had a face in it.'; }
      p.wealth += 10; ledger(c, 'ten dollars from the envelope', 10);
      if (k === 'share') { for (const f of friendsOf(c)) remember(w, f.id, p.id, { kind: 'debt', act: 'favour', w: 6 }); return 'You bought sodas and cigarettes for everybody, and eggs all round at the Greek\'s. The boys ate like you had robbed a bank, which in a small way you had.'; }
      return 'Nobody counted. You kept the ten dollars in your shoe for a week, and every time the counter man looked at you your foot started to sweat.';
    },
  },
  pl_born: {
    title: () => 'Your uncle\'s table',
    text: (c) => { const b = bossOf(c); return `${evMonth(c)}. ${b ? `${nm(b)}, your mother's brother, has asked you to his house for Sunday dinner.` : 'Your uncle has asked you to Sunday dinner.'} The capos are there with their wives. Your cousins are there. After the plates are cleared your uncle takes you out to the garden and asks what you want to do with yourself, now that you are a man.`; },
    options: () => [opt('earn', '"Put me with a capo. I will earn it."', 'Respect, slowly. The capos expect you to fail; you can prove them wrong.'), opt('table', '"Let me stand behind your chair."', 'His ear, his meetings, his secrets. The capos will like you even less.'), opt('cousin', '"I want to make peace with my cousins first."', 'They want what you have. You could share it.')],
    auto: () => 'earn',
    resolve: (c, _x, k) => {
      const { w } = c; const p = me(c); const b = bossOf(c); const o = outfitOf(c);
      if (!o || !b) return '';
      if (k === 'earn') { const capo = members(w, o).filter((m) => m.rank === 'capo').sort((a, x) => x.standing - a.standing)[0]; if (capo) { p.capo = capo.id; p.mentor = capo.id; remember(w, capo.id, p.id, { kind: 'esteem', act: 'humble', w: 8 }); } return `${capo ? `You went to work for ${nm(capo)}, who said ${he(capo)} would believe it when ${he(capo)} saw it.` : 'You went to work.'} Your uncle nodded as if you had passed something.`; }
      if (k === 'table') { p.skills.presence = Math.min(18, p.skills.presence + 1); p.standing += 4; for (const m of members(w, o)) if (m.rank === 'capo') remember(w, m.id, p.id, { kind: 'slight', act: 'never_earned_it', w: 6 }); return 'You stand behind his chair now, at the club and at the sit-downs. You hear everything. The capos have stopped talking when you come in.'; }
      for (const k2 of members(w, o).filter((m) => m.houseId === b.houseId && m.id !== b.id)) { const r = w.rels[`${k2.id}>${p.id}`]; if (r) for (const m of r.mems) if (m.act === 'never_earned_it') m.w *= 0.4; remember(w, k2.id, p.id, { kind: 'esteem', act: 'humble', w: 8 }); }
      return 'You took your cousins to the fights and paid for everything. It is a start.';
    },
  },
  pl_married: {
    title: () => 'The envelope at the wedding',
    text: (c) => { const capo = capoOf(c); const sp = P(c.w, me(c).spouse); return `${evMonth(c)}. At the wedding, between the dancing and the cake, ${capo ? nm(capo) : 'your father-in-law'} pressed an envelope into your hand, fat as a sandwich: five hundred dollars, a wedding present, and a test. ${sp ? `${first(sp)} watched you take it.` : ''} Her brothers watched too, from the bar, with their arms folded and their cheeks full of free ham.`; },
    options: () => [opt('back', '"Give it back. Tell him I would rather earn it."', 'Pride and respect. Her brothers will not know what to make of you.'), opt('keep', '"Thank him, and keep it."', '$500, and nothing proven either way.'), opt('church', '"Give it to the church, in her name."', 'Her mother will love you. The capo will think about it.')],
    auto: () => 'keep',
    resolve: (c, _x, k) => {
      const { w } = c; const p = me(c); const capo = capoOf(c);
      if (k === 'back') { if (capo) remember(w, capo.id, p.id, { kind: 'esteem', act: 'proud', w: 10 }); p.rep.honour = Math.min(100, p.rep.honour + 4); return 'He looked at you a long while and put it back in his jacket. Then he poured you a drink with his own hand, which in thirty years he has not done for his own brothers.'; }
      if (k === 'keep') { p.wealth += 500; ledger(c, 'a wedding envelope', 500); return 'Five hundred dollars. You bought a sofa the colour of an orange, and a radio with a wooden face, and her mother said it was too much and sat on the sofa all night.'; }
      p.rep.generosity = Math.min(100, p.rep.generosity + 4); const sp = P(w, p.spouse); if (sp) remember(w, sp.id, p.id, { kind: 'esteem', act: 'generous', w: 10 });
      return 'The priest read her name out at Mass, twice, and spelled it wrong the second time. Her mother cried into a handkerchief the size of a pillowcase. Her father said nothing, and the next week sent you a man who owed him money.';
    },
  },
  pl_godson: {
    title: () => 'A promise',
    text: (c) => { const m = P(c.w, me(c).mentor); return `${evMonth(c)}. ${m ? nm(m) : 'Your godfather'} walked you out to the end of the pier where the gulls are the only ones listening, the way ${m ? he(m) : 'he'} did when you were a boy and you'd broken something. ${m ? He(m) : 'He'} is not young, and ${m ? he(m) : 'he'} coughs more than ${m ? he(m) : 'he'} used to. ${m ? He(m) : 'He'} has a daughter, and a man who did ${m ? him(m) : 'him'} a wrong that was never paid for, and ${m ? he(m) : 'he'} wants a promise about one or the other.`; },
    options: () => [opt('daughter', '"I will look after your daughter, whatever happens."', 'A family of your own, of a kind. A promise is a debt.'), opt('account', '"I will settle your account, when the time comes."', 'His enemy becomes your purpose.'), opt('none', '"I promise to be the man you raised."', 'Nothing in particular, and everything.')],
    auto: () => 'none',
    resolve: (c, _x, k) => {
      const { w } = c; const p = me(c); const m = P(w, p.mentor);
      if (!m) return '';
      remember(w, m.id, p.id, { kind: 'bond', act: 'promised', w: 12 });
      if (k === 'account') { const r = ensureIndex(w).relsBy.get(p.id); let worst: { id: number; w: number } | undefined; for (const b of r ?? []) { const g = w.rels[`${p.id}>${b}`]; const x = g?.mems.find((mm) => mm.inherited && (mm.kind === 'wound' || mm.kind === 'humiliation' || mm.kind === 'betrayal')); if (x && isAlive(w.people[b]) && (!worst || x.w > worst.w)) worst = { id: b, w: x.w }; } if (worst) { p.ambition = { kind: 'avenge', since: w.day, target: worst.id }; return `You promised. ${nm(w.people[worst.id])} does not know your face yet.`; } return 'You promised. He did not say the name. He said you would know it when the time came.'; }
      if (k === 'daughter') { const d = Object.values(w.people).find((q) => q.father === m.id && q.sex === 'f' && isAlive(q)); if (d) { remember(w, d.id, p.id, { kind: 'bond', act: 'promised', w: 15 }); remember(w, p.id, d.id, { kind: 'bond', act: 'promised_to', w: 15 }); } return `You promised. ${d ? `${first(d)} was told that night. She said nothing. The next Sunday she ironed your collar without being asked, and your cousin had a lot of jokes about it.` : 'He did not say anything else. He did not need to.'}`; }
      return 'He laughed until he coughed, and then he put his hand on the back of your neck, hard, the way he did when you were small, and said you were a sentimental fool. He kept his hand there a good while.';
    },
  },
  pl_recognised: {
    title: () => 'What the boss owes',
    text: (c) => { const b = bossOf(c); return `${evMonth(c)}. ${b ? nm(b) : 'The boss'} has not forgotten what you did. He has asked you to the club on a Tuesday, when it is empty and the floor smells of ammonia, to ask what you would like for it. The men at the bar are pretending to read the racing results. Some of them have waited ten years for a Tuesday like this, and one of them is holding his paper upside down.`; },
    options: () => [opt('made', '"A seat at the table, when the books open."', 'A soldier\'s chair, sooner than anybody your age. The men who waited will hate you for it.'), opt('racket', '"A racket of my own."', 'Money, and something to run.'), opt('owe', '"Nothing yet. Owe me."', 'A boss\'s debt is worth more than anything he can give you today.')],
    auto: () => 'owe',
    resolve: (c, _x, k) => {
      const { w, rng } = c; const p = me(c); const o = outfitOf(c); const b = bossOf(c);
      if (!o || !b) return '';
      if (k === 'made') { makeMan(c, o, p, b); for (const m of members(w, o)) if ((m.rank === 'soldier' || m.rank === 'associate') && m.id !== p.id && rng.chance(0.3)) remember(w, m.id, p.id, { kind: 'humiliation', act: 'jumped_the_line', w: 14 }); const f = w.favours.find((x) => x.creditor === p.id && x.debtor === b.id && x.status === 'open'); if (f) { f.status = 'paid'; f.closed = w.day; } return 'You were made that Thursday, in a back room that smelled of cigars and fried onions, with men who had waited longer than you watching you burn the card. One of them held his smile like a man holding a hot plate.'; }
      if (k === 'racket') { const v = rng.pick(venuesOf(w, o).filter((x) => !x.manager || x.manager === b.id)); if (v) { v.manager = p.id; } const f = w.favours.find((x) => x.creditor === p.id && x.debtor === b.id && x.status === 'open'); if (f) { f.status = 'paid'; f.closed = w.day; } return v ? `${v.name} is yours to run. The man who ran it before you is not happy.` : 'There was nothing free. He said he would remember.'; }
      remember(w, b.id, p.id, { kind: 'esteem', act: 'patient', w: 8 });
      return 'He smiled, which he does not often do, and said you had more sense than half the men at the bar put together. Half the men at the bar heard him say it.';
    },
  },
  pl_professional: {
    title: () => 'The first errand',
    text: (c) => { const p = me(c); const b = bossOf(c); return `${evMonth(c)}. ${b ? nm(b) : 'A man from the club'} has sent for you. ${p.role === 'detective' ? 'A man of theirs is being held at the precinct on a gun charge, and the gun is in the property room, where you have a key.' : p.role === 'lawyer' ? 'A man of theirs needs an alibi, and a witness who will swear to it in front of a judge you play handball with.' : 'Their books need a second set, the kind a tax examiner will believe.'} It is a small thing. It is the first thing, and the first thing is the cheapest, like the first drink at a bar that is going to own you.`; },
    options: (c) => { const p = me(c); return [opt('do', p.role === 'detective' ? '"The gun goes missing."' : p.role === 'lawyer' ? '"I will find him a witness."' : '"I will write the books."', 'You are in. There is no paper that says so, and no way out that does not go through them.'), opt('price', '"It will cost more than they think."', 'Money now. They will remember the price.'), opt('refuse', '"Not this. Ask me something else."', 'Your hands stay cleaner, for now. Their trust stays smaller.')]; },
    auto: () => 'do',
    resolve: (c, _x, k) => {
      const { w } = c; const p = me(c); const b = bossOf(c);
      if (k === 'do') { p.standing += 3; if (b) remember(w, b.id, p.id, { kind: 'esteem', act: 'kicked_up', w: 8 }); p.secrets.push({ id: nid(w), kind: 'record', day: w.day, severity: 2, knownBy: b ? [b.id] : [] }); return 'It was done by Friday. Nobody thanked you. An envelope arrived at your office, with no name on it and a smell of cigars, and that was the thanks.'; }
      if (k === 'price') { p.wealth += 800; ledger(c, 'your fee for the first errand', 800); if (b) remember(w, b.id, p.id, { kind: 'slight', act: 'greedy', w: 5 }); return 'They paid. The man who brought the money counted it out on your desk in singles, slowly, licking his thumb, so you would know what a man like you costs in the currency of the neighbourhood.'; }
      if (b) remember(w, b.id, p.id, { kind: 'slight', act: 'refused_favour', w: 6 });
      return 'They said they understood. They were very nice about it. They will ask again, and next time they will bring a friend.';
    },
  },
  pl_boat: {
    title: () => 'A letter of introduction',
    text: (c) => { const her = me(c).heritage; const o = outfitFor(c.w, her); const b = o ? P(c.w, o.boss) : undefined; const came = her === 'black' ? 'came up from the South on the train' : her === 'anglo' ? 'came down from the mill towns upstate' : 'came over'; const priest = her === 'black' ? 'the pastor of your church back home' : her === 'anglo' ? 'the foreman who fired you' : her === 'jewish' || her === 'russian' ? 'the rabbi of your town' : her === 'chinese' ? 'the elders of your village association' : 'the priest of your village'; return `${evMonth(c)}. You ${came} a month ago, and you have been sleeping on your cousin's floor, between his boots and his baby, and unloading bananas on the piers for less than the men beside you, who say you eat too much. In your coat you have a letter from ${priest}, addressed to ${b ? nm(b) : 'a man in the city'}, who grew up three streets from your father. ${b ? `Everybody on the piers knows who ${nm(b)} is.` : ''}`; },
    options: () => [opt('deliver', '"Take the letter to him."', 'Work, and a name to stand behind. You will owe him, and he will know it.'), opt('keep', '"Keep it. Make your own way first."', 'Nobody owns you. Nobody protects you, either.'), opt('sell', '"There is a man on the piers who would pay for that letter."', '$200, and a stranger walks in your place.')],
    auto: () => 'deliver',
    resolve: (c, _x, k) => {
      const { w } = c; const p = me(c);
      if (k === 'deliver') { const o = outfitFor(w, p.heritage); const b = o ? P(w, o.boss) : undefined; if (o && b) { enlist(c, o, p); p.role = 'runner'; remember(w, b.id, p.id, { kind: 'bond', act: 'brought_a_letter', w: 12 }); remember(w, p.id, b.id, { kind: 'debt', act: 'took_me_in', w: 18 }); assignCrews(c, o); return `${nm(b)} read the letter twice, asked after your father, asked after your father's goat, and gave you to one of his capos. "He looks hungry," he said. "Good. We will see."`; } return 'The man the letter was for is dead. You keep it anyway.'; }
      if (k === 'sell') { p.wealth += 200; ledger(c, 'sold a letter of introduction', 200); return 'Two hundred dollars. By the end of the week the man who bought it had your name, your cousin\'s address and a job you will never have, and you had a new coat that did not fit.'; }
      p.skills.nerve = Math.min(18, p.skills.nerve + 1);
      return 'You put the letter at the bottom of your suitcase, under the socks your mother knitted. The piers will do for now. The bananas, you are beginning to think, are the least of it.';
    },
  },
  pl_inside: {
    title: () => 'The parole board',
    text: (c) => { const p = me(c); const months = p.inside ? Math.max(1, Math.round((p.inside.until - c.w.day) / 30)) : 6; return `${evMonth(c)}. You have ${months} months left at Coldwater. The parole board sits next month: three old men at a long table, with one pen between them, who will ask you whether you are sorry. The men in the yard have their own ideas about what you should do with your last months, and they have been giving you those ideas for free.`; },
    options: () => [opt('humble', '"Tell the board you are sorry. Mean it, or look like you do."', 'Out early, if they believe you. The yard will hear what you said.'), opt('serve', '"Serve every day, and owe nobody."', 'Out when you are out. Respect in the yard.'), opt('recruit', '"Use the months. Find the men worth knowing."', 'Friends for when you are out, and longer to wait for it.')],
    auto: () => 'serve',
    resolve: (c, _x, k) => {
      const { w, rng } = c; const p = me(c);
      if (!p.inside) return '';
      if (k === 'humble') { if (rng.chance(0.6)) { p.inside.until = Math.min(p.inside.until, w.day + 60); p.prisonUntil = p.inside.until; return 'One of the old men nodded, and another coughed, and the third looked at his watch. Two months, and you are out.'; } return 'The old man in the middle did not believe a word of it, and neither did the yard, which had a bet going on how long you would last.'; }
      if (k === 'serve') { earnJuice(w, p, 'kept_quiet', 10); p.rep.honour = Math.min(100, p.rep.honour + 3); return 'You told the board you had nothing to say. The yard had it by supper, and a man you never spoke to gave you his dessert.'; }
      const men = Object.values(w.people).filter((q) => q.inside?.prison === p.inside!.prison && isAlive(q) && q.id !== p.id && q.outfitId !== null).slice(0, 3);
      for (const q of men) { remember(w, q.id, p.id, { kind: 'bond', act: 'did_time_together', w: 18 }); remember(w, p.id, q.id, { kind: 'bond', act: 'did_time_together', w: 14 }); }
      p.inside.until += 60; p.prisonUntil = p.inside.until;
      return men.length ? `You spent the months with ${list(men.map((q) => nm(q)))}. When you get out, you will have somewhere to go.` : 'There was nobody worth knowing. You read a great deal, and learned to play cards badly against yourself.';
    },
  },
  pl_defector: {
    title: () => 'The price of a new family',
    text: (c) => { const b = bossOf(c); const old = oldFamily(c); return `${evMonth(c)}. ${b ? nm(b) : 'Your new boss'} took you in when ${old ? old.name : 'your old family'} wanted you dead, and has not yet said why. Tonight, at a table in the back of a restaurant with the chairs up on every other table, he tells you. Everybody who crosses over pays something, he says, and cuts his veal very small. He wants to know what you will pay.`; },
    options: () => [opt('talk', '"Everything I know about them. Names, places, money."', 'Your new family gets their secrets. Your old one will find out how.'), opt('racket', '"I will bring you one of their rackets."', 'A venue changes hands, and the war you walked out of comes looking for you.'), opt('nothing', '"I am a soldier. I came to work."', 'He will trust you less. Your old family may hate you a little less.')],
    auto: () => 'talk',
    resolve: (c, _x, k) => {
      const { w, rng } = c; const p = me(c); const o = outfitOf(c); const b = bossOf(c); const old = oldFamily(c);
      if (!o || !b) return '';
      if (k === 'talk') { p.standing += 4; remember(w, b.id, p.id, { kind: 'esteem', act: 'kicked_up', w: 12 }); if (old) { (o.grudges ??= {}); for (const m of members(w, old)) for (const sec of m.secrets) if (!sec.knownBy.includes(b.id) && rng.chance(0.5)) sec.knownBy.push(b.id); const ob = P(w, old.boss); if (ob && isAlive(ob)) remember(w, ob.id, p.id, { kind: 'betrayal', act: 'turncoat', w: 25 }); } return 'You talked for three hours, through two pots of coffee. He did not write anything down. At the end he wiped his mouth and said that you had paid enough, and that you should never say that name in his house again.'; }
      if (k === 'racket' && old) { const v = rng.pick(venuesOf(w, old).filter((x) => x.manager === undefined || x.manager !== old.boss)); if (v) { claimVenue(c, v, o); v.manager = p.id; (old.grudges ??= {})[o.id] = (old.grudges[o.id] ?? 0) + 30; return `${v.name} is your new family's now, and yours to run. Your old family found out on Monday.`; } return 'There was nothing you could take. He said he would remember the offer.'; }
      if (old) { const ob = P(w, old.boss); if (ob?.vendetta?.target === p.id && rng.chance(0.4)) ob.vendetta = undefined; }
      remember(w, b.id, p.id, { kind: 'slight', act: 'refused_favour', w: 6 });
      return 'He looked at you over his glasses, and then said that a man who would not sell his old family might not sell his new one either. He said it like a man doing a sum. He did not sound sure of the answer.';
    },
  },
};

const list = (xs: string[]) => xs.length <= 1 ? (xs[0] ?? '') : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`;
const he = (p: Person) => (p.sex === 'm' ? 'he' : 'she');
void his; void dayOf;
