// Prison: a second, smaller board with its own currency. Juice is standing inside; the kitchen and the laundry are
// the best rackets; a family with a strong network inside can protect, recruit, collect and kill there.
import { YEAR, yearOf } from './calendar';
import { PRISONS } from './data/seats';
import type { BizView } from './viewtypes';
import type { Delegation, Outfit, Person, PrisonKey, PrisonState, World } from './types';
import { age, chron, ctxOf, ensureIndex, gainTrait, has, isAlive, nid, P, remember, skill, type Ctx } from './world';
import { first, nm, numberWord } from './text';
import { members } from './outfits';
import { HOLD_FACTOR, holdOf, prisonCover, seatsOf } from './seats';
import { makePerson } from './gen';
import { enlist, newHouseFor } from './family';
import { beating, murder } from './acts';
import { atWar } from './ops';
import { cashReserve } from './street';
import { raise } from './events';
import { addHeat, ensureLaw } from './law';
import { activeInformant } from './informants';
import './prison/index';
import { play, prisonActions as playerActions } from './prison/play';
import { settleMonth } from './prison/pass';

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
export const PRISON_NAME = (k: PrisonKey) => PRISONS.find((p) => p.key === k)!.name;
const SHORT: Record<PrisonKey, string> = { halloran: 'Halloran', coldwater: 'Coldwater', federal: 'Marlow Creek' };
export const prisonShort = (k: PrisonKey) => SHORT[k];

export function ensurePrisons(w: World): PrisonState[] {
  if (!w.prisons) w.prisons = PRISONS.map((p) => ({ key: p.key, name: p.name, opens: p.opens, tension: 20, riots: 0 }));
  return w.prisons;
}

export function inmates(w: World, key?: PrisonKey): Person[] {
  const idx = ensureIndex(w);
  const out: Person[] = [];
  for (const id of idx.full) { const p = w.people[id]; if (p.inside && (!key || p.inside.prison === key)) out.push(p); }
  return out;
}

/** Into the system: held for trial at Halloran, or doing time. */
export function sendToPrison(c: Ctx, p: Person, prison: PrisonKey, until: number, crime: string, inv?: number, pretrial = false) {
  const { w } = c;
  if (prison === 'federal' && yearOf(w.day) < 1970) prison = 'coldwater';
  ensurePrisons(w);
  if (p.tier !== 'full') { p.tier = 'full'; ensureIndex(w).full.add(p.id); }
  const juice = p.inside?.juice ?? Math.round(Math.min(60, p.standing / 3 + skill(p, 'nerve') * 1.5 + (has(p, 'didtime') ? 8 : 0)));
  p.inside = { prison, since: w.day, until, pretrial: pretrial || undefined, juice, crime, inv, parole: pretrial ? undefined : Math.round(w.day + (until - w.day) / 3) };
  p.prisonUntil = until;
  if (p.id === w.player.charId) enterPlayerPrison(c, p);
}

/** A plain state sentence outside any big case: Halloran for a year or less, Coldwater for more. */
export function jail(c: Ctx, p: Person, years: number, crime: string) {
  if (years <= 0) return;
  sendToPrison(c, p, years <= 1 ? 'halloran' : 'coldwater', c.w.day + Math.round(years * YEAR), crime);
}

/** Out: served, paroled, acquitted, pardoned, or over the wall. Time changes people. */
export function releaseFromPrison(c: Ctx, p: Person, how: 'served' | 'parole' | 'acquitted' | 'bail' | 'escape' | 'pardon' | 'dropped') {
  const { w, rng } = c;
  const ins = p.inside;
  if (!ins) return;
  p.inside = undefined;
  p.prisonUntil = undefined;
  const years = (w.day - ins.since) / YEAR;
  if (how === 'escape') { p.fugitive = w.day; addHeat(p, 100); }
  if (!ins.pretrial && how !== 'escape') {
    w.metrics.releases++;
    const changed: string[] = [];
    if (years >= 1 && !has(p, 'didtime')) gainTrait(w, p, 'didtime', `${Math.round(years)} ${Math.round(years) === 1 ? 'year' : 'years'} in ${prisonShort(ins.prison)}`);
    if (!has(p, 'hardened') && (ins.juice >= 55 || p.kills > 0) && rng.chance(0.4)) { gainTrait(w, p, 'hardened', `in ${prisonShort(ins.prison)}`); changed.push('harder'); }
    if (!has(p, 'institutionalised') && years >= 7 && rng.chance(0.5)) { gainTrait(w, p, 'institutionalised', `${Math.round(years)} years in ${prisonShort(ins.prison)}`); changed.push('slower, and lost in a city that had moved'); }
    if (!has(p, 'connected') && years >= 2 && rng.chance(0.45)) { gainTrait(w, p, 'connected', `the men he met in ${prisonShort(ins.prison)}`); changed.push('with friends from every borough'); }
    if (p.standing >= 25 || p.houseId === w.player.houseId) chron(w, {
      kind: 'release', text: `${nm(p)} came home from ${prisonShort(ins.prison)} ${how === 'parole' ? 'on parole' : how === 'pardon' ? 'with a governor\'s pardon' : ''} after ${years >= 1 ? `${numberWord(Math.round(years))} ${Math.round(years) === 1 ? 'year' : 'years'}` : 'some months'}.${changed.length ? ` ${cap(p.sex === 'm' ? 'he' : 'she')} came back ${changed.join(', ')}.` : ''}`.replace(/\s+/g, ' '),
      people: [p.id], houses: [p.houseId], weight: p.standing >= 50 ? 3 : 2, public: true,
    });
  }
  if (p.id === w.player.charId) leavePlayerPrison(c, p, how);
}

// ---------------------------------------------------------------- the player inside

function enterPlayerPrison(c: Ctx, p: Person) {
  const { w } = c;
  if (w.player.auto) return;
  // the ordinary days look after themselves from the first night: the yard, and what he gets done, are what is left to play
  if (!p.inside?.pretrial && !w.player.rounds?.on) w.player.rounds = { ...(w.player.rounds ?? { focus: 'balanced', treat: {}, last: {}, log: [] }), on: true, halt: undefined, health: p.health };
  if (p.rank === 'boss' && !w.player.insideSaved) {
    w.player.insideSaved = { ...(w.player.delegate ?? {}) };
    w.player.delegate = { ...(w.player.delegate ?? {}), table: true, street: true, war: true, factions: true, commission: true, seats: true };
    const o = p.outfitId !== null ? w.outfits[p.outfitId] : undefined;
    const acting = o ? members(w, o).find((m) => m.rank === 'underboss') ?? members(w, o).find((m) => m.rank === 'consigliere') : undefined;
    chron(w, { kind: 'prison', text: `${acting ? `${nm(acting)} sits in your chair now, as acting boss.` : 'Nobody sits in your chair.'} Orders go out through the visiting room, slowly, and somebody may be listening.`, people: acting ? [p.id, acting.id] : [p.id], houses: [w.player.houseId], weight: 2, public: false });
  }
}

function leavePlayerPrison(c: Ctx, p: Person, how: string) {
  const { w } = c;
  if (w.player.insideSaved) { w.player.delegate = w.player.insideSaved; w.player.insideSaved = undefined; }
  // the rounds are over when the gate opens
  const r = w.player.rounds;
  if (r?.on) { r.on = false; r.halt = how === 'escape' ? 'You are over the wall.' : 'You are out. The rounds are over.'; r.log.push({ d: w.day, stop: r.halt }); }
  gateHook.out?.(c, p, how);
}
/** Who is waiting outside (pen/home.ts). */
export const gateHook: { out?: (c: Ctx, p: Person, how: string) => void } = {};

// ---------------------------------------------------------------- the monthly round inside

const PLACES: Record<PrisonKey, string[]> = {
  halloran: ['in the pens at Halloran', 'in the Halloran dayroom', 'on the Halloran ferry dock'],
  coldwater: ['in the Coldwater laundry', 'in the yard at Coldwater', 'in the shower block at Coldwater', 'behind the Coldwater kitchen', 'in the chapel at Coldwater'],
  federal: ['in the Marlow Creek factory', 'on the yard at Marlow Creek', 'in a unit at Marlow Creek'],
};
const CRIMES = ['a payroll robbery', 'a warehouse job', 'manslaughter', 'running a crap game', 'armed robbery', 'a bank job that went wrong', 'beating a man nearly to death', 'a stolen truck of furs'];

export function prisonMonthly(c: Ctx) {
  const { w, rng } = c;
  const states = ensurePrisons(w);
  const year = yearOf(w.day);
  const all = inmates(w);
  // releases and parole
  for (const p of all) {
    if (!isAlive(p) || !p.inside) continue;
    const ins = p.inside;
    if (ins.pretrial) {
      const inv = (w.cases ?? []).find((x) => x.id === ins.inv);
      if (!inv || inv.phase === 'closed') releaseFromPrison(c, p, 'dropped');
      continue;
    }
    if (w.day >= ins.until) { releaseFromPrison(c, p, 'served'); continue; }
    if (ins.parole !== undefined && w.day >= ins.parole && p.id !== w.player.charId) {
      const board = seatsOf(w).find((s) => s.kind === 'parole');
      const f = board ? HOLD_FACTOR[holdOf(w, board, p.outfitId)] : 0;
      const pr = Math.max(0, 0.012 + Math.max(0, f) * 0.07 + (f < 0 ? -0.012 : 0) + (ins.juice < 30 ? 0.004 : 0));
      if (rng.chance(pr)) { w.metrics.paroles++; releaseFromPrison(c, p, 'parole'); }
    }
  }
  // fugitives get caught, or don't
  for (const id of ensureIndex(w).full) {
    const p = w.people[id];
    if (p.fugitive === undefined || !isAlive(p)) continue;
    if (rng.chance(0.05)) { p.fugitive = undefined; sendToPrison(c, p, 'coldwater', w.day + Math.round(rng.int(3, 8) * YEAR), 'escape'); chron(w, { kind: 'prison', text: `${nm(p)} was taken off a bus in ${rng.pick(['Baltimore', 'Scranton', 'Albany', 'a town with one diner'])}, ${Math.round((w.day - (p.inside?.since ?? w.day)) / 30) || 'some'} months after going over the wall.`, people: [p.id], houses: [p.houseId], weight: 2, public: true }); }
    else if (w.day - p.fugitive > 3 * YEAR) p.fugitive = undefined;
  }
  for (const ps of states) {
    if (year < ps.opens) continue;
    const here = all.filter((p) => isAlive(p) && p.inside?.prison === ps.key);
    const locked = (ps.lockdownUntil ?? 0) > w.day;
    const crews = new Map<number, Person[]>();
    const loners: Person[] = [];
    for (const p of here) {
      if (p.outfitId !== null && w.outfits[p.outfitId] && !w.outfits[p.outfitId].dissolved) { let a = crews.get(p.outfitId); if (!a) crews.set(p.outfitId, (a = [])); a.push(p); }
      else loners.push(p);
    }
    // juice: a crew looks after its own
    for (const [oid, men] of crews) {
      const guard = prisonCover(w, oid, ps.key);
      for (const m of men) { if (m.id === w.player.charId && !w.player.auto) continue; m.inside!.juice = Math.max(0, Math.min(100, m.inside!.juice + (men.length >= 2 ? 0.6 : -0.2) + guard * 0.6)); }
    }
    for (const m of loners) { if (m.id === w.player.charId && !w.player.auto) continue; m.inside!.juice = Math.max(0, m.inside!.juice - 0.3); }
    // the sections are held like turf: influence, rake, guards, what the guards see
    settleMonth(c, ps, here);
    // men alone get leaned on
    for (const m of loners.concat([...crews.values()].filter((x) => x.length === 1).flat())) {
      if (!isAlive(m) || !m.inside || (m.id === w.player.charId && !w.player.auto)) continue;
      if (prisonCover(w, m.outfitId, ps.key) > 0.3) continue;
      if (rng.chance(0.03)) {
        const att = here.filter((x) => isAlive(x) && x.inside && x.id !== m.id && x.outfitId !== m.outfitId && x.inside.juice > m.inside!.juice && x.sex === 'm');
        if (att.length) { beating(c, rng.pick(att), m, rng.pick(PLACES[ps.key])); if (m.inside) m.inside.juice = Math.max(0, m.inside.juice - 6); }
      }
    }
    // killings that could not happen on the street
    const ids = [...crews.keys()];
    for (let i = 0; i < ids.length; i++) for (let j = 0; j < ids.length; j++) {
      if (i === j || locked) continue;
      const a = w.outfits[ids[i]], b = w.outfits[ids[j]];
      const grudge = a.grudges?.[b.id] ?? 0;
      if (!atWar(w, a.id, b.id) && grudge < 80) continue;
      const pr = 0.035 + prisonCover(w, a.id, ps.key) * 0.05;
      if (!rng.chance(pr)) continue;
      const shooter = crews.get(a.id)!.filter((x) => isAlive(x) && x.inside).sort((x, y) => skill(y, 'nerve') - skill(x, 'nerve'))[0];
      const pool = crews.get(b.id)!.filter((x) => isAlive(x) && x.inside);
      if (!shooter || !pool.length) continue;
      const target = rng.pick(pool);
      if (shooter.id === w.player.charId || target.cheat?.immortal) continue;
      w.metrics.prisonKillings++;
      murder(c, shooter, target, { place: rng.pick(PLACES[ps.key]) });
    }
    // rats inside do not last
    for (const m of here) {
      if (!isAlive(m) || !m.inside) continue;
      const sus = ensureLaw(w).suspicion[m.outfitId ?? -1]?.[m.id] ?? 0;
      const inf = activeInformant(w, m.id);
      if ((sus >= 60 || (inf && inf.burned)) && m.outfitId !== null) {
        const crew = (crews.get(m.outfitId) ?? []).filter((x) => x.id !== m.id && x.id !== w.player.charId && isAlive(x) && x.inside);
        if (crew.length && rng.chance(0.08)) { w.metrics.prisonKillings++; murder(c, crew[0], m, { place: rng.pick(PLACES[ps.key]) }); }
      }
    }
    // talent: the yard is a recruiting pool
    const unaffiliated = here.filter((p) => p.outfitId === null);
    if (ps.key !== 'halloran' && unaffiliated.length < 4 && rng.chance(ps.key === 'coldwater' ? 0.07 : 0.05)) newConvict(c, ps.key);
    for (const u of unaffiliated) {
      if (!u.inside || !isAlive(u) || u.outfitId !== null) continue;
      for (const [oid, men] of crews) {
        const caller = men.filter((m) => m.inside && isAlive(m)).sort((a, b) => b.inside!.juice - a.inside!.juice)[0];
        if (!caller || caller.inside!.juice < 28 || u.sex !== 'm' || age(w, u) > 45) continue;
        if (caller.id === w.player.charId && !w.player.auto) continue;
        if (!rng.chance(0.035 + caller.inside!.juice / 1500)) continue;
        enlist(c, w.outfits[oid], u, caller);
        remember(w, u.id, caller.id, { kind: 'bond', act: 'did_time_together', w: 20 });
        remember(w, caller.id, u.id, { kind: 'bond', act: 'did_time_together', w: 12 });
        w.metrics.recruitedInside++;
        break;
      }
    }
    // men who do time together remember it
    for (const men0 of crews.values()) { const men = men0.filter((x) => isAlive(x) && x.inside); if (men.length >= 2 && rng.chance(0.2)) { const [a, b] = rng.shuffle(men.slice()); remember(w, a.id, b.id, { kind: 'bond', act: 'did_time_together', w: 6 }); } }
    // tension, riots, escapes
    const wars = ids.filter((a) => ids.some((b) => a !== b && atWar(w, a, b))).length;
    const guards = seatsOf(w).find((s) => s.kind === 'guards' && s.key === ps.key);
    const cruel = guards && P(w, guards.holder) && has(P(w, guards.holder)!, 'cruel');
    const eraBase = year < 1950 ? 30 : year < 1968 ? 38 : year < 1990 ? 50 : 42;
    const target = eraBase + here.length * 1.2 + wars * 10 + (cruel ? 12 : 0) - (locked ? 20 : 0) + (ps.key === 'halloran' ? -8 : 0);
    ps.tension = Math.max(0, Math.min(100, ps.tension * 0.85 + target * 0.15 + rng.gauss() * 3));
    if (!locked && ps.tension > 58 && rng.chance((ps.tension - 58) / 160)) riot(c, ps, here.filter((x) => isAlive(x) && x.inside));
    for (const m of here) {
      if (!isAlive(m) || !m.inside || m.id === w.player.charId || m.inside.pretrial) continue;
      const g = prisonCover(w, m.outfitId, ps.key);
      if (skill(m, 'nerve') >= 11 && skill(m, 'cunning') >= 10 && rng.chance(0.0012 + g * 0.004)) {
        w.metrics.escapes++;
        chron(w, { kind: 'escape', head: `Escape from ${prisonShort(ps.key)}`, text: `${nm(m)} went over the wall at ${prisonShort(ps.key)} ${rng.pick(['in a laundry truck', 'during the fog', 'with a ladder made of bed frames', 'on the night of the Christmas show'])}. The guard on the east tower says he saw nothing.`, people: [m.id], houses: [m.houseId], weight: 4, public: true });
        releaseFromPrison(c, m, 'escape');
      }
    }
  }
  // the families on the outside look after the families of the men inside
  const byOutfit = new Map<number, Person[]>();
  for (const p of all) if (p.inside && !p.inside.pretrial && p.outfitId !== null && isAlive(p)) { let a = byOutfit.get(p.outfitId); if (!a) byOutfit.set(p.outfitId, (a = [])); a.push(p); }
  for (const [oid, all] of byOutfit) {
    const o = w.outfits[oid];
    // a year paid in advance is a year paid (gripes.ts)
    const men = all.filter((m) => (P(w, m.capo)?.eased?.inside ?? 0) <= w.day);
    if (!o || !men.length) continue;
    const boss = P(w, o.boss);
    const pay = 40 * men.length;
    if (o.cash > cashReserve(members(w, o).length) * 0.5 + pay) {
      o.cash -= pay;
      if (boss && rng.chance(0.33)) for (const m of men) if (m.id !== boss.id) remember(w, m.id, boss.id, { kind: 'bond', act: 'looked_after_family', w: 3 });
    } else {
      o.unpaid = w.day;
      if (boss && rng.chance(0.33)) for (const m of men) if (m.id !== boss.id) remember(w, m.id, boss.id, { kind: 'slight', act: 'family_not_looked_after', w: 5 });
    }
  }
  if (!w.player.auto) playerInsideEvents(c);
}

export function newConvict(c: Ctx, key: PrisonKey) {
  const { w, rng } = c;
  const hood = rng.int(0, w.hoods.length - 1);
  const her = rng.pick(w.hoods[hood].heritage);
  const house = newHouseFor(c, her, hood);
  const p = makePerson(c, { sex: 'm', age: rng.int(19, 33), heritage: her, houseId: house.id, last: house.name, hood, tier: 'full', role: rng.pick(['enforcer', 'burglar', 'hijacker', 'collector', 'runner']) });
  house.head = p.id;
  p.skills.nerve = Math.min(20, p.skills.nerve + rng.int(1, 4));
  p.standing = 4;
  sendToPrison(c, p, key, w.day + Math.round(rng.int(2, 7) * YEAR), rng.pick(CRIMES));
  p.inside!.juice = 20 + rng.int(0, 25);
}

function riot(c: Ctx, ps: PrisonState, here: Person[]) {
  const { w, rng } = c;
  ps.riots++; ps.lastRiot = w.day;
  ps.lockdownUntil = w.day + (inmates(w, ps.key).some((x) => x.id === w.player.charId && !w.player.auto) ? rng.int(14, 30) : rng.int(60, 120));
  ps.riotUntil = w.day + 3;
  ps.tension *= 0.4;
  w.metrics.riots++;
  const hurt = rng.shuffle(here.filter((p) => isAlive(p) && p.inside)).slice(0, rng.int(1, 3));
  for (const h of hurt) h.health = Math.max(5, h.health - rng.int(10, 30));
  const dead: Person[] = [];
  if (here.length >= 6 && rng.chance(0.5)) {
    const vs = here.filter((p) => isAlive(p) && p.inside && p.id !== w.player.charId && !p.cheat?.immortal);
    const victim = vs.length ? rng.pick(vs) : undefined;
    const ks = here.filter((p) => isAlive(p) && p.inside && p.id !== victim?.id && p.id !== w.player.charId);
    const killer = ks.length ? rng.pick(ks) : undefined;
    if (victim && killer) { murder(c, killer, victim, { place: `during the riot at ${prisonShort(ps.key)}` }); dead.push(victim); }
  }
  // the warden answers for it
  const warden = seatsOf(w).find((s) => s.kind === 'warden' && s.key === ps.key);
  const n = rng.int(1, 3);
  chron(w, {
    kind: 'riot', head: `Riot at ${prisonShort(ps.key)}`,
    text: `${cap(ps.name)} burned for ${numberWord(n)} ${rng.pick(['hour', 'day'])}${n === 1 ? '' : 's'}. It started ${rng.pick(['in the mess hall over the food', 'in the yard over a card debt', 'in D block, nobody agrees how', 'when a guard hit the wrong man'])}.${dead.length ? ` ${nm(dead[0])} did not come out.` : ''} The prison is locked down; nobody moves without a guard.`,
    people: [...hurt.map((p) => p.id), ...dead.map((p) => p.id)], houses: [], weight: 4, public: true,
  });
  // transfers: the men who ran the yard are scattered
  if (ps.key !== 'halloran') {
    const other: PrisonKey = ps.key === 'coldwater' ? (yearOf(w.day) >= 1970 ? 'federal' : 'coldwater') : 'coldwater';
    for (const m of here.filter((p) => isAlive(p) && p.inside && p.inside.juice >= 60 && p.id !== w.player.charId).slice(0, 2)) if (other !== ps.key) m.inside!.prison = other;
  }
  void warden;
}

// ---------------------------------------------------------------- what the player can do inside

/** What the player can do where he stands. The moves live in prison/data/moves.ts. */
export function prisonActions(w: World): BizView[] {
  return playerActions(ctxOf(w));
}

export function performPrisonAction(c: Ctx, key: string, target: number, auto = false): string {
  return play(c, key, target, auto);
}

/** Things that happen to a man inside: tests in the yard, a guard with an offer. */
function playerInsideEvents(c: Ctx) {
  const { w, rng } = c;
  const p = w.people[w.player.charId];
  if (!p || !p.inside || p.inside.pretrial) return;
  if (p.inside.juice < 45 && rng.chance(0.07)) {
    const here = inmates(w, p.inside.prison).filter((x) => x.id !== p.id && x.outfitId !== p.outfitId && x.sex === 'm');
    if (here.length) raise(c, 'yard_test', { other: rng.pick(here).id });
  }
  const guards = seatsOf(w).find((s) => s.kind === 'guards' && s.key === p.inside!.prison);
  if (guards && guards.holder !== undefined && p.outfitId !== null && holdOf(w, guards, p.outfitId) === 'neutral' && rng.chance(0.03)) raise(c, 'guard_offer', { guard: guards.id });
}

/** Once a year a governor who owes somebody signs a pardon or a commutation. */
export function pardonsYearly(c: Ctx) {
  const { w, rng } = c;
  const gov = seatsOf(w).find((s) => s.kind === 'governor' && s.holder !== undefined);
  if (!gov) return;
  const g = P(w, gov.holder);
  for (const p of inmates(w)) {
    if (!p.inside || p.inside.pretrial || p.outfitId === null || p.id === w.player.charId) continue;
    const f = HOLD_FACTOR[holdOf(w, gov, p.outfitId)];
    if (f < 0.45 || p.inside.until - w.day < YEAR) continue;
    if (!rng.chance(0.12 * f)) continue;
    w.metrics.pardons++;
    chron(w, { kind: 'pardon', text: `Governor ${g?.last ?? ''} commuted the sentence of ${nm(p)}, citing ${rng.pick(['his war record', 'his mother\'s health', 'good conduct', 'letters from his parish priest'])}. The papers asked who had written the other letters.`, people: [p.id, ...(g ? [g.id] : [])], houses: [p.houseId], weight: 3, public: true });
    releaseFromPrison(c, p, 'pardon');
    break;
  }
}

export function insideLabel(w: World, p: Person): string | undefined {
  if (!p.inside) return p.fugitive !== undefined ? 'a fugitive' : undefined;
  const ins = p.inside;
  if (ins.pretrial) return `held at Halloran for trial`;
  const yrs = Math.max(0, (ins.until - w.day) / YEAR);
  return `in ${prisonShort(ins.prison)} for ${ins.crime}, ${yrs >= 1 ? `${Math.round(yrs)} more ${Math.round(yrs) === 1 ? 'year' : 'years'}` : 'months to go'}`;
}

export type { Delegation, Outfit };
void nid;
