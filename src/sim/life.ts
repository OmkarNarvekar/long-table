// People age, marry, have children, sicken and die. Every death opens a seat, a grudge or an inheritance.
import { rules } from './ext';
import { gatherHooks } from './gather/hooks';
import { bump, leadOf } from './crews';
import { YEAR, yearOf } from './calendar';
import { LAST } from './data/names';
import type { Heritage, House, Person, World } from './types';
import { bumpGen, gainTrait,
  age, chron, closeKin, ensureIndex, getRel, has, hatred, houseMembers, isAlive, nid, P, rel, remember, skill, type Ctx,
} from './world';
import { inheritFriends, inheritGrievances, performTelling } from './memory';
import { activeFeud, carriesFeud, endFeud, feudsOf, passVendetta } from './hostility';
import { makePerson, marry, promote, rollAmbition } from './gen';
import { obituary, nm, his, He, him, numberWord, first, folk, weddingPlace } from './text';
import { outfitSuccession } from './outfits';
import { raise } from './events';
import { mentor } from './acts';
import { endHouse } from './ending';
import { TRADE } from './data/trades';
import { fathersTrade, specialities } from './trades';
import { turningsFor } from './turnings';
import { recordDeath, type Scene } from './deaths';
import { noteUnion } from './unions';
import { mineToMatch } from './matches';
import { afterSuccession, namedHeir } from './heirs';
import { mourn } from './troubles';

export function die(c: Ctx, p: Person, cause: string, killer?: number, at?: Scene) {
  const { w, rng } = c;
  if (p.died !== undefined) return;
  p.died = w.day; p.cause = cause; p.killer = killer;
  recordDeath(w, p, cause, killer, at);
  if (killer !== undefined) bump(w, leadOf(p), -4);   // a crew that loses a man to somebody feels it (see crews.ts)
  const idx = ensureIndex(w);
  idx.alive.delete(p.id); idx.full.delete(p.id);
  w.metrics.deaths++;
  const sp = P(w, p.spouse);
  if (isAlive(sp) && !sp.traits.includes('widower')) gainTrait(w, sp, 'widower', `buried ${p.first}, ${yearOf(w.day)}`);
  // schemes end with their owner, or their target
  for (const s of w.schemes) if (!s.done && (s.owner === p.id || s.target === p.id)) s.done = true;
  if (p.tier === 'full' && cause !== 'witsec') {
    inheritGrievances(c, p);
    inheritFriends(c, p);
    passVendetta(c, p);
    funeral(c, p, cause);
    deathbedForgiveness(c, p, cause);
    gatherHooks.funeral?.(c, p, cause);
  }
  if (p.inside) p.inside = undefined;
  // the dead keep no opinions
  const mine = idx.relsBy.get(p.id);
  if (mine) { for (const b of mine) delete w.rels[`${p.id}>${b}`]; idx.relsBy.delete(p.id); idx.rm.delete(p.id); }
  // the house needs a head
  const house = w.houses[p.houseId];
  if (house && house.head === p.id) {
    const next = nextHead(w, house, p);
    house.head = next?.id;
    if (!next) house.extinctDay = w.day;
  }
  if (p.rank === 'boss' && p.outfitId !== null) outfitSuccession(c, w.outfits[p.outfitId], p);
  if (p.id === w.player.charId) playerSuccession(c, p);
  if (cause !== 'witsec') mourn(c, p);   // somebody has to pay the undertaker
}

function nextHead(w: World, house: House, dead: Person): Person | undefined {
  const m = houseMembers(w, house.id).filter((x) => x.id !== dead.id);
  if (!m.length) return undefined;
  const kids = dead.children.map((id) => w.people[id]).filter((x) => isAlive(x) && x.houseId === house.id && age(w, x) >= 16);
  const pool = kids.length ? kids : m.filter((x) => age(w, x) >= 16);
  const list = pool.length ? pool : m;
  return list.sort((a, b) => (b.sex === 'm' ? 1 : 0) - (a.sex === 'm' ? 1 : 0) || a.born - b.born)[0];
}

/** Funerals are politics: who came, who sent flowers, who stayed away. */
function funeral(c: Ctx, p: Person, cause: string) {
  const { w, rng } = c;
  const important = p.standing >= 25 || w.houses[p.houseId]?.head === p.id || p.houseId === w.player.houseId;
  const idx = ensureIndex(w);
  const mourners: Person[] = [];
  const absent: Person[] = [];
  const bs = idx.relsBy.get(p.id);
  if (bs) for (const b of bs) {
    if (!idx.alive.has(b)) continue;
    const q = w.people[b];
    if (q.tier !== 'full') continue;
    const r = getRel(w, b, p.id);
    const aff = r?.f.affection ?? 0;
    const h = hatred(w, b, p.id);
    if (aff > 15 && h < 20) mourners.push(q);
    else if (q.standing >= 30 && (q.outfitId === p.outfitId || q.hood === p.hood) && h > 25) absent.push(q);
  }
  const kin = closeKin(w, p).filter(isAlive);
  for (const k of kin) {
    for (const a of absent) if (a.houseId !== k.houseId) remember(w, k.id, a.id, { kind: 'slight', act: 'stayed_away', w: 9, victim: p.id });
    for (const m of mourners) if (m.houseId !== k.houseId && m.standing >= 20) remember(w, k.id, m.id, { kind: 'esteem', act: 'attended_funeral', w: 5, victim: p.id });
  }
  // a wake is where the Telling happens
  if (kin.length && rng.chance(0.4)) {
    const t = performTelling(c, p.houseId, 'wake');
    if (t && p.houseId === w.player.houseId) void t;
  }
  if (!important && cause !== 'murder') return;
  if (cause === 'murder') {
    if (mourners.length >= 3 || absent.length) chron(w, {
      kind: 'funeral', head: `The funeral of ${p.first} ${p.last}`, text: `${numberWord(Math.min(20, 6 + mourners.length * 2)).replace(/^./, (x) => x.toUpperCase())} cars followed ${nm(p)}'s hearse, and a man with a trumpet walked behind them all the way to the gate. ${absent.length ? `${absent.slice(0, 2).map(nm).join(' and ')} sent no flowers. The florist on the corner kept a list.` : 'Every family that mattered sent flowers, and every one of them sent more than the last.'}`,
      people: [p.id, ...absent.map((a) => a.id)], houses: [p.houseId], weight: 2, public: true,
    });
    return;
  }
  const line = absent.length && rng.chance(0.7)
    ? ` ${absent.slice(0, 2).map(nm).join(' and ')} stayed away from the Mass. The empty pew was discussed at three different kitchen tables by supper.`
    : mourners.length >= 4 ? ` The church was full. Men stood in the aisle with their hats in their hands, and a few of them were crying into them, loudly.` : '';
  chron(w, { kind: 'death', head: `${p.first} ${p.last}, ${yearOf(p.born)} to ${yearOf(w.day)}`, text: obituary(w, rng, p, cause, p.death) + line, people: [p.id, ...absent.map((a) => a.id)], houses: [p.houseId], weight: p.standing >= 50 ? 3 : 2, public: true });
}

/** An elder who carries a blood feud may forgive it at the end. Or may not. */
function deathbedForgiveness(c: Ctx, p: Person, cause: string) {
  const { w, rng } = c;
  if (cause === 'murder' || age(w, p) < 55) return;
  for (const f of feudsOf(w, p.houseId)) {
    if (!carriesFeud(w, p, f)) continue;
    const pr = (has(p, 'forgiving') ? 0.5 : 0) + (has(p, 'devout') ? 0.25 : 0) + (has(p, 'merciful') ? 0.2 : 0) - (has(p, 'vindictive') ? 0.5 : 0) + 0.05;
    if (!rng.chance(pr)) continue;
    const other = w.houses[f.a === p.houseId ? f.b : f.a];
    // the family hears it, and it lightens what they carry
    for (const m of houseMembers(w, p.houseId)) {
      const bs = ensureIndex(w).relsBy.get(m.id);
      if (!bs) continue;
      for (const b of bs) {
        if (w.people[b]?.houseId !== other.id) continue;
        const r = getRel(w, m.id, b)!;
        for (const mm of r.mems) if (mm.kind === 'wound' || mm.kind === 'humiliation') mm.w *= has(m, 'vindictive') ? 0.85 : 0.45;
      }
    }
    endFeud(c, f, 'forgiveness', `At the end, ${nm(p)} asked for a priest and then for ${his(p)} sons. ${He(p)} told them the ${folk(other.name)} were forgiven, and made them say it back. ${his(p).replace(/^./, (x) => x.toUpperCase())} sons said it.`);
  }
}

function playerSuccession(c: Ctx, dead: Person) {
  const { w } = c;
  const heir = playerHeir(w, dead);
  if (!heir) { endHouse(w); raise(c, 'house_ended', { dead: dead.id }); return; }
  const prev = w.player.charId;
  w.player.charId = heir.id;
  // the chair has passed through a marriage: the house the player belongs to is now the heir's
  if (heir.houseId !== w.player.houseId) w.player.houseId = heir.houseId;
  // whoever was named had to be able to answer to it: the letter says whether the table did as it was told
  const named = w.player.heir?.id === heir.id;
  raise(c, 'succession', { dead: prev, heir: heir.id, named: named ? 1 : 0 });
  afterSuccession(c, dead, heir, named);
  gatherHooks.heir?.(c, dead, heir);
}

/** Who the player goes on as: the one he named, if there is one, or else the best of what is left of the player's own house, and failing that, of the house the dead one married into. */
export function playerHeir(w: World, dead: Person): Person | undefined {
  const said = dead.id === w.player.charId || w.people[w.player.charId]?.died !== undefined ? namedHeir(w) : undefined;
  if (said && said.id !== dead.id) return said;
  const other = rules.successor(w, dead);
  if (other) return other;
  const best = (house: number) => {
    const pref = (p: Person) => (p.father === dead.id || p.mother === dead.id ? 100 : 0) + (p.sex === 'm' ? 20 : 0) + (age(w, p) >= 16 ? 50 : 0) + Math.min(30, age(w, p)) / 3 + (p.birthHouse === house ? 10 : 0);
    return houseMembers(w, house).filter((p) => p.id !== dead.id).sort((a, b) => pref(b) - pref(a))[0];
  };
  return best(w.player.houseId) ?? (dead.houseId !== w.player.houseId ? best(dead.houseId) : undefined);
}

// ---------------------------------------------------------------- the calendar of life

const annualMortality = (a: number) => (a < 5 ? 0.012 : a < 15 ? 0.002 : 0.00012 * Math.exp(0.09 * a));

/** Natural death, illness, births. `months` lets the light tier run quarterly. */
export function lifeTick(c: Ctx, people: Person[], months: number, fertMult = 1) {
  const { w, rng } = c;
  const yr = yearOf(w.day);
  const fertility = (yr < 1945 ? 0.16 : yr < 1965 ? 0.14 : yr < 1985 ? 0.1 : 0.08) * fertMult;
  const medicine = yr < 1940 ? 1 : yr < 1970 ? 0.8 : 0.65;
  for (const p of people) {
    if (!isAlive(p)) continue;
    const a = age(w, p);
    // health drifts back toward a baseline
    p.health = Math.min(100, p.health + 2 * months - (a > 60 ? (a - 60) * 0.05 * months : 0));
    let q = annualMortality(a) * medicine;
    if (has(p, 'sickly')) q *= 1.7;
    if (has(p, 'robust')) q *= 0.7;
    if (has(p, 'drinker')) q *= 1.3;
    if (has(p, 'addict')) q *= 1.8;
    if (p.health < 30) q *= 2.5;
    if (p.cheat?.immortal || p.cheat?.healthy) q = 0;
    if (rng.chance(q * months / 12)) {
      const cause = a > 68 ? 'age' : rng.chance(0.75) ? 'illness' : 'accident';
      die(c, p, cause);
      continue;
    }
    // childbirth
    if (p.sex === 'f' && p.spouse !== undefined && a >= 17 && a <= 43) {
      const h = w.people[p.spouse];
      if (isAlive(h) && p.children.length < 9 && rng.chance(fertility * months / 12 * (a > 36 ? 0.5 : 1))) birth(c, p, h);
    }
  }
}

export function birth(c: Ctx, mother: Person, father: Person): Person {
  const { w, rng } = c;
  const house = w.houses[father.houseId];
  const tier = father.tier === 'full' || mother.tier === 'full' ? 'full' : 'light';
  const kid = makePerson(c, { age: 0, heritage: father.heritage, houseId: father.houseId, last: father.last, hood: father.hood, tier, father: father.id, mother: mother.id, role: 'child' });
  kid.born = w.day;
  kid.skills = { nerve: 0, cunning: 0, acumen: 0, presence: 0, discretion: 0 };
  // a grandparent's name comes back
  const gp = [P(w, father.father), P(w, father.mother)].filter((x) => x && x.sex === kid.sex) as Person[];
  if (gp.length && rng.chance(0.45)) kid.first = gp[0].first;
  w.metrics.births++;
  if (tier === 'full') {
    rel(w, father.id, kid.id); rel(w, mother.id, kid.id); rel(w, kid.id, father.id); rel(w, kid.id, mother.id);
    // a godfather is chosen among the father's friends: a bond, and a political act
    const bs = ensureIndex(w).relsBy.get(father.id);
    let god: Person | undefined;
    if (bs) {
      let best = -1;
      for (const b of bs) {
        const q = w.people[b];
        if (!isAlive(q) || q.sex !== 'm' || q.houseId === father.houseId || age(w, q) < 25) continue;
        const r = getRel(w, father.id, b)!;
        const score = r.f.affection + r.f.respect * 0.6 + q.standing * 0.4;
        if (score > best) { best = score; god = q; }
      }
    }
    const playerParent = !w.player.auto && (father.id === w.player.charId || mother.id === w.player.charId);
    if (playerParent) { raise(c, 'christening', { kid: kid.id }); god = undefined; }
    else if (god && rng.chance(0.7)) {
      remember(w, father.id, god.id, { kind: 'bond', act: 'godfather', w: 20 });
      remember(w, god.id, father.id, { kind: 'bond', act: 'godfather', w: 16 });
      remember(w, kid.id, god.id, { kind: 'bond', act: 'godfather', w: 12 });
    }
    if (house && (house.id === w.player.houseId || father.standing >= 45)) chron(w, {
      kind: 'birth', text: `A ${kid.sex === 'm' ? 'son' : 'daughter'}, ${kid.first}, born to ${nm(father)} and ${mother.first}.${god ? ` ${nm(god)} stood godfather.` : ''}`,
      people: [kid.id, father.id, mother.id, ...(god ? [god.id] : [])], houses: [house.id], weight: 1, public: true,
    });
  }
  return kid;
}

/** Yearly passage: coming of age, roles, ambitions; the young are shaped by who raised them. */
export function comingOfAge(c: Ctx, p: Person) {
  const { w, rng } = c;
  const a = age(w, p);
  if (a === 16 && p.role === 'child') {
    const house = w.houses[p.houseId];
    const father = P(w, p.father);
    const crimeHouse = !house.civilian && father && father.outfitId !== null;
    // traits harden; skills grow toward the adult range
    for (const k of ['nerve', 'cunning', 'acumen', 'presence', 'discretion'] as const) p.skills[k] = Math.max(p.skills[k], Math.round(4 + rng.next() * 6));
    const ment = P(w, p.mentor);
    if (ment) for (const k of ['nerve', 'cunning', 'acumen', 'presence', 'discretion'] as const) p.skills[k] += Math.round((skill(ment, k) - 8) / 4);
    if (p.upbringing === 'street') { p.skills.nerve += 2; p.skills.presence += 1; }
    if (p.upbringing === 'seminary') { p.skills.discretion += 2; if (!p.traits.includes('devout') && !p.traits.includes('godless')) gainTrait(w, p, 'devout', p.sex === 'f' ? 'raised by the sisters' : 'raised by the fathers'); }
    if (p.upbringing === 'college') { p.skills.acumen += 3; gainTrait(w, p, 'collegeman', 'sent to college by the family'); }
    if (!p.legit && p.sex === 'm' && crimeHouse && p.houseId !== w.player.houseId && !p.upbringing && father!.rank !== 'associate' && p.skills.cunning + p.skills.acumen >= 15) {
      const o = w.outfits[father!.outfitId!];
      if (o && !o.dissolved && o.clean >= 5000 && rng.chance(0.25)) p.legit = true;
    }
    if (p.legit) p.role = p.upbringing === 'seminary' ? (p.sex === 'f' ? 'teacher' : 'priest') : rng.pick(p.sex === 'f' ? ['teacher', 'clerk', 'student', 'teacher'] : ['student', 'clerk', 'teacher', 'student']);
    else if (p.sex === 'm' && crimeHouse && p.upbringing !== 'college' && p.upbringing !== 'seminary' && rng.chance(0.8)) {
      p.outfitId = father!.outfitId; p.rank = 'associate'; p.role = rng.pick(['runner', 'enforcer', 'runner']); p.standing = 5;
      bumpGen(w);
    } else if (p.upbringing === 'college') p.role = rng.pick(['lawyer', 'clerk', 'teacher', 'student']);
    else if (p.upbringing === 'seminary') p.role = p.sex === 'f' ? 'teacher' : 'priest';
    else if (house.civilian && father) p.role = rng.chance(0.5) ? father.role : rng.pick(['clerk', 'dockworker', 'shopkeeper', 'patrolman']);
    else p.role = p.sex === 'f' ? rng.pick(['seamstress', 'clerk', 'teacher', 'homemaker']) : rng.pick(['dockworker', 'clerk', 'shopkeeper']);
    if (p.role === 'child') p.role = 'clerk';
    if (p.sex === 'm' && crimeHouse && !p.legit) fathersTrade(c, p);
    p.ambition = rollAmbition(rng, p, w.day);
  }
  // the young keep learning from their mentor
  if (a >= 12 && a <= 30 && p.mentor !== undefined) {
    const m = P(w, p.mentor);
    if (m && rng.chance(0.4)) {
      const k = rng.pick(['nerve', 'cunning', 'acumen', 'presence', 'discretion'] as const);
      if (skill(m, k) > p.skills[k] + 2) p.skills[k]++;
    }
  }
  // adults grow a little with experience
  // a man grows in what he does for a living, most of the time
  const does = p.trades ? specialities(p, 1)[0] : undefined;
  // (less by the calendar for a man with a trade: he gets the rest by working at it, see trades.ts)
  if (a >= 17 && a <= 45 && rng.chance(does ? 0.2 : 0.35)) {
    const k = does && rng.chance(0.4) ? TRADE[does].skill : rng.pick(['nerve', 'cunning', 'acumen', 'presence', 'discretion'] as const);
    if (p.skills[k] < 18) p.skills[k]++;
  }
  if (a >= 62 && rng.chance(0.3)) { const k = rng.pick(['nerve', 'presence'] as const); if (p.skills[k] > 2) p.skills[k]--; }
  // a child without a mentor may find one
  if (a >= 13 && a <= 20 && p.mentor === undefined && p.tier === 'full' && rng.chance(0.3)) {
    const cands = [...(ensureIndex(w).relsBy.get(p.father ?? -1) ?? [])].map((id) => w.people[id])
      .filter((q) => isAlive(q) && q.sex === 'm' && age(w, q) >= 35 && q.id !== p.father && q.standing >= 20);
    const m = cands.sort((x, y) => skill(y, 'presence') + y.standing / 5 - (skill(x, 'presence') + x.standing / 5))[0];
    if (m) mentor(c, m, p);
  }
  turningsFor(c, p);
  if (p.ambition.kind === 'avenge' && p.ambition.target !== undefined && !isAlive(P(w, p.ambition.target))) p.ambition = rollAmbition(rng, p, w.day);
}

// ---------------------------------------------------------------- marriage

/** Marriages: within the light tier they just happen; among the families they are alliances. */
export function marriageTick(c: Ctx, people: Person[], months: number) {
  const { w, rng } = c;
  const idx = ensureIndex(w);
  pools = undefined;
  for (const p of people) {
    if (!isAlive(p) || p.sex !== 'm') continue;
    const a = age(w, p);
    if (a < 20 || a > 50) continue;
    const sp = P(w, p.spouse);
    if (isAlive(sp)) continue;
    if (sp && !rng.chance(0.3 * months / 12)) continue; // widowers take their time
    if (!rng.chance(0.28 * months / 12)) continue;
    if (p.id === w.player.charId || mineToMatch(w, p)) continue; // the player chooses, for himself and for his children
    const bride = findBride(c, p);
    if (!bride) continue;
    wedding(c, p, bride);
  }
  void idx;
}

let pools: { full: number[]; alive: number[] } | undefined;

function findBride(c: Ctx, groom: Person): Person | undefined {
  const { w, rng } = c;
  const idx = ensureIndex(w);
  const ga = age(w, groom);
  let best: Person | undefined; let bestScore = -1e9;
  const full = groom.tier === 'full';
  if (!pools) pools = { full: [...idx.full], alive: [...idx.alive] };
  // sample candidates rather than scanning the whole city
  const pool = full ? pools.full : pools.alive;
  for (let i = 0; i < 60; i++) {
    const q = w.people[pool[Math.floor(rng.next() * pool.length)]];
    if (!q || q.sex !== 'f' || q.died !== undefined) continue;
    if (isAlive(P(w, q.spouse)) || mineToMatch(w, q)) continue;
    const qa = age(w, q);
    if (qa < 17 || qa > 40 || Math.abs(ga - qa) > 15) continue;
    if (q.houseId === groom.houseId && q.birthHouse === groom.birthHouse) continue;
    if (q.father !== undefined && q.father === groom.father) continue;
    let s = rng.next() * 20 - Math.abs(ga - 4 - qa);
    if (q.heritage === groom.heritage) s += 15;
    if (full) {
      const qh = w.people[w.houses[q.houseId]?.head ?? -1];
      const gh = w.people[w.houses[groom.houseId]?.head ?? -1];
      if (qh && gh) {
        const r = getRel(w, gh.id, qh.id);
        s += (r?.f.affection ?? 0) * 0.3 + (r?.f.respect ?? 0) * 0.2;
        if (hatred(w, gh.id, qh.id) > 40 || hatred(w, qh.id, gh.id) > 40) s -= 40;
        if (activeFeud(w, q.houseId, groom.houseId)) s += rng.chance(0.15) ? 30 : -50; // sometimes the cure for blood is a wedding
      }
      if (q.tier === 'full') s += 8;
    }
    if (s > bestScore) { bestScore = s; best = q; }
  }
  if (!best && full) {
    // marry someone from the wider city, who becomes part of the story
    for (let i = 0; i < 40; i++) {
      const q = w.people[pools.alive[Math.floor(rng.next() * pools.alive.length)]];
      if (!q || q.sex !== 'f' || q.tier !== 'light' || isAlive(P(w, q.spouse))) continue;
      const qa = age(w, q);
      if (qa < 17 || qa > 38 || Math.abs(ga - qa) > 14) continue;
      return q;
    }
  }
  return best;
}

export function wedding(c: Ctx, groom: Person, bride: Person) {
  const { w, rng } = c;
  const brideHouse = bride.houseId;
  const brideFather = P(w, bride.father);
  marry(c, groom, bride);
  groom.wedOn = bride.wedOn = w.day;
  w.metrics.marriages++;
  if (groom.tier === 'full') {
    promote(c, bride);
    rel(w, groom.id, bride.id); rel(w, bride.id, groom.id);
    remember(w, groom.id, bride.id, { kind: 'bond', act: 'in_laws', w: 10 });
    remember(w, bride.id, groom.id, { kind: 'bond', act: 'in_laws', w: 10 });
    if (isAlive(brideFather)) {
      promote(c, brideFather);
      remember(w, brideFather.id, groom.id, { kind: 'bond', act: 'married_in', w: 12 });
      remember(w, groom.id, brideFather.id, { kind: 'bond', act: 'in_laws', w: 12 });
    }
    const f = activeFeud(w, groom.houseId, brideHouse);
    if (f) endFeud(c, f, 'marriage', `${nm(groom)} married ${nm(bride)} at ${rng.pick(['St. Agatha\'s', 'Our Lady of the Piers', 'St. Brendan\'s', 'the cathedral'])}. Both families sat on their own side of the aisle, and nobody brought a gun into the church. The priest said the word peace twice.`);
    else if (groom.standing >= 30 || groom.houseId === w.player.houseId || bride.tier === 'full' && w.houses[brideHouse] && !w.houses[brideHouse].civilian) chron(w, {
      kind: 'wedding', text: rng.pick([
        `${nm(groom)} married ${bride.first} ${w.houses[brideHouse]?.name ?? bride.last} at ${weddingPlace(rng, groom.heritage)}. ${numberWord(rng.int(80, 300) > 200 ? 20 : rng.int(4, 12)).replace(/^./, (x) => x.toUpperCase())} envelopes were left on the gift table before the soup was served.`,
        `The ${folk(w.houses[groom.houseId].name)} and the ${folk(w.houses[brideHouse]?.name ?? bride.last)} are family now. ${nm(groom)} and ${bride.first} were married at ${weddingPlace(rng, groom.heritage)}, and the band played until the police asked them politely to stop.`,
      ]), people: [groom.id, bride.id], houses: [groom.houseId, brideHouse], weight: 2, public: true,
    });
    noteUnion(c, groom, bride, brideHouse);
    // a wedding is also a Telling
    if (rng.chance(0.3)) performTelling(c, groom.houseId, 'wedding');
    gatherHooks.wedding?.(c, groom, bride, brideHouse);
  }
}

// ---------------------------------------------------------------- the wider city

/** Where the newest arrivals settle first. */
const NEW_HOMES: Partial<Record<Heritage, string[]>> = {
  colombian: ['Corona Flats', 'Linden Crossing', 'Steinway Corners'], dominican: ['Fort Ashe', 'Hammer Point', 'Mott Haven'], albanian: ['Belmont Arthur', 'Kestrel Ridge', 'Ferry Landing'],
};

/** Keep the light tier near its target size through arrivals: the boats never stop. */
export function immigration(c: Ctx, target: number) {
  const { w, rng } = c;
  const idx = ensureIndex(w);
  const light = idx.alive.size - idx.full.size;
  if (light >= target) return;
  const yr = yearOf(w.day);
  const heritages: Heritage[] = yr < 1940 ? ['italian', 'irish', 'jewish', 'italian', 'black'] : yr < 1965 ? ['black', 'puertorican', 'italian', 'irish'] : yr < 1980 ? ['puertorican', 'black', 'chinese', 'russian'] : yr < 1990 ? ['puertorican', 'black', 'chinese', 'russian', 'colombian', 'dominican'] : ['chinese', 'russian', 'puertorican', 'black', 'dominican', 'albanian'];
  const n = Math.min(60, Math.ceil((target - light) / 6));
  for (let i = 0; i < n; i++) {
    const her = rng.pick(heritages);
    let hoods = w.hoods.filter((h) => h.heritage.includes(her));
    if (!hoods.length && NEW_HOMES[her]) {
      for (const n of NEW_HOMES[her]!) { const h = w.hoods.find((x) => x.name === n); if (h && !h.heritage.includes(her)) h.heritage.push(her); }
      hoods = w.hoods.filter((h) => h.heritage.includes(her));
    }
    const hood = (hoods.length ? rng.pick(hoods) : rng.pick(w.hoods)).id;
    const house: House = { id: nid(w), name: rng.pick(LAST[her]), heritage: her, founded: w.day, seat: hood, telling: true, civilian: true };
    w.houses[house.id] = house;
    const a = rng.int(18, 34);
    const m = makePerson(c, { sex: 'm', age: a, heritage: her, houseId: house.id, last: house.name, hood, tier: 'light', role: rng.pick(['dockworker', 'shopkeeper', 'clerk', 'baker']) });
    if (!m.traits.includes('offtheboat') && rng.chance(0.5)) gainTrait(w, m, 'offtheboat', `landed in ${yearOf(w.day)}`);
    house.head = m.id;
    if (rng.chance(0.6)) {
      const f = makePerson(c, { sex: 'f', age: a - rng.int(0, 5), heritage: her, houseId: house.id, hood, tier: 'light', role: 'homemaker' });
      marry(c, m, f);
      m.wedOn = f.wedOn = w.day;
    }
  }
}

export { first, him };
