// The Back Room. Bend the city; then watch how it reacts to someone it cannot stop.
import { YEAR } from './calendar';
import { TRAITS } from './data/traits';
import type { FearKind, FeelingKey, MemoryKind, Person, SkillKey, World } from './types';
import { SKILLS, FEELINGS } from './types';
import { bumpGen, chron, ensureIndex, getRel, isAlive, P, recompute, rel, remember, type Ctx } from './world';
import { outfitName } from './family';
import { die, birth, wedding } from './life';
import { swearVendetta, definingMemory } from './hostility';
import { promote } from './gen';
import { nm } from './text';
import { advanceDay } from './tick';
import { raise } from './events';
import { declareWar, sitDown } from './ops';
import { liveOutfits, outfitStrength } from './family';
import { activeCrackdowns, endCrackdown, startCrackdown } from './crackdown';

export interface CheatResult { ok: boolean; msg: string }

function mark(c: Ctx, text: string, people: number[]) {
  c.w.player.cheatsUsed = true;
  chron(c.w, { kind: 'cheat', text: `[Back Room] ${text}`, people, houses: [c.w.player.houseId], weight: 1, public: false, cheat: true });
}

const find = (w: World, q: string | number | undefined): Person | undefined => {
  if (q === undefined || q === '') return w.people[w.player.charId];
  if (typeof q === 'number' || /^\d+$/.test(String(q))) return w.people[Number(q)];
  const s = String(q).toLowerCase().replace(/"/g, '');
  const idx = ensureIndex(w);
  let best: Person | undefined;
  for (const id of idx.alive) { const p = w.people[id]; const n = `${p.first} ${p.last} ${p.nick ?? ''}`.toLowerCase(); if (n.includes(s)) { if (!best || p.tier === 'full' && best.tier !== 'full') best = p; if (p.tier === 'full' && n.startsWith(s)) return p; } }
  return best;
};

export type CheatCmd =
  | { op: 'skill'; id?: number; skill: SkillKey; value: number }
  | { op: 'trait'; id?: number; trait: string; on: boolean }
  | { op: 'age'; id?: number; years: number }
  | { op: 'health'; id?: number; value: number }
  | { op: 'immortal'; id?: number; on: boolean }
  | { op: 'money'; id?: number; amount: number }
  | { op: 'standing'; id?: number; value: number }
  | { op: 'rank'; id?: number; rank: Person['rank'] }
  | { op: 'ambition'; id?: number; kind: Person['ambition']['kind'] }
  | { op: 'fear'; id?: number; fear: FearKind }
  | { op: 'feeling'; a: number; b: number; key: FeelingKey; value: number }
  | { op: 'implant'; holder: number; subject: number; kind: MemoryKind; weight: number }
  | { op: 'erase'; holder: number; subject: number }
  | { op: 'nemesis'; holder: number; target: number }
  | { op: 'endNemesis'; holder: number }
  | { op: 'marry'; a: number; b: number }
  | { op: 'friends'; a: number; b: number }
  | { op: 'kill'; id: number }
  | { op: 'child'; id?: number }
  | { op: 'unflippable'; id?: number; on: boolean }
  | { op: 'fog'; on: boolean }
  | { op: 'hideCheats'; on: boolean }
  | { op: 'playAs'; id: number }
  | { op: 'revealSecrets' }
  | { op: 'clearGrudges'; id?: number }
  | { op: 'loyalAll'; id?: number }
  | { op: 'skipYears'; years: number }
  | { op: 'event'; kind: string }
  | { op: 'preset'; name: 'legend' | 'patriarch' | 'untouchable' | 'owns_city' | 'feared' | 'beloved' }
  | { op: 'war'; outfit?: number }
  | { op: 'crackdown'; level: 'city' | 'federal' }
  | { op: 'peace' };

export function runCheat(c: Ctx, cmd: CheatCmd): CheatResult {
  const { w } = c;
  if (w.player.ironman) return { ok: false, msg: 'Ironman: the Back Room is closed.' };
  const who = (id?: number) => (id === undefined ? w.people[w.player.charId] : w.people[id]);
  switch (cmd.op) {
    case 'skill': { const p = who(cmd.id); if (!p) break; p.skills[cmd.skill] = clamp(cmd.value, 0, 20); mark(c, `${nm(p)}: ${cmd.skill} set to ${cmd.value}.`, [p.id]); return ok(`${cmd.skill} is now ${cmd.value}.`); }
    case 'trait': {
      const p = who(cmd.id); if (!p || !TRAITS[cmd.trait]) break;
      if (cmd.on) { const opp = TRAITS[cmd.trait].opposite; p.traits = p.traits.filter((t) => t !== opp); if (!p.traits.includes(cmd.trait)) p.traits.push(cmd.trait); }
      else p.traits = p.traits.filter((t) => t !== cmd.trait);
      mark(c, `${nm(p)}: ${cmd.on ? 'gained' : 'lost'} ${TRAITS[cmd.trait].label}.`, [p.id]); return ok(`${TRAITS[cmd.trait].label} ${cmd.on ? 'added' : 'removed'}.`);
    }
    case 'age': { const p = who(cmd.id); if (!p) break; p.born = w.day - Math.round(cmd.years * YEAR); mark(c, `${nm(p)} is now ${cmd.years}.`, [p.id]); return ok(`Age set to ${cmd.years}.`); }
    case 'health': { const p = who(cmd.id); if (!p) break; p.health = clamp(cmd.value, 1, 100); return ok('Health set.'); }
    case 'immortal': { const p = who(cmd.id); if (!p) break; p.cheat = { ...p.cheat, immortal: cmd.on, healthy: cmd.on }; mark(c, `${nm(p)} ${cmd.on ? 'will not die' : 'is mortal again'}.`, [p.id]); return ok(cmd.on ? 'Immortal.' : 'Mortal.'); }
    case 'money': { const p = who(cmd.id); if (!p) break; p.wealth += cmd.amount; mark(c, `${nm(p)} came into $${cmd.amount.toLocaleString()}.`, [p.id]); return ok(`$${cmd.amount.toLocaleString()} added.`); }
    case 'standing': { const p = who(cmd.id); if (!p) break; p.standing = clamp(cmd.value, 0, 100); return ok('Standing set.'); }
    case 'rank': {
      const p = who(cmd.id); if (!p) break;
      // somebody with no outfit is given one first, so that 'boss' means the boss of something
      if (p.outfitId === null && cmd.rank !== 'none') p.outfitId = Number(Object.keys(w.outfits).find((k) => !w.outfits[Number(k)].dissolved) ?? Object.keys(w.outfits)[0]);
      if (cmd.rank === 'boss' && p.outfitId !== null) { const o = w.outfits[p.outfitId]; const old = P(w, o.boss); if (old && old.id !== p.id) old.rank = 'capo'; o.boss = p.id; o.name = outfitName(o, p); }
      p.rank = cmd.rank;
      if (cmd.rank !== 'associate' && cmd.rank !== 'none' && !p.traits.includes('made') && p.outfitId !== null && w.outfits[p.outfitId].kind === 'family') p.traits.push('made');
      bumpGen(w);
      mark(c, `${nm(p)} is now ${cmd.rank}.`, [p.id]); return ok(`Rank set to ${cmd.rank}.`);
    }
    case 'ambition': { const p = who(cmd.id); if (!p) break; p.ambition = { kind: cmd.kind, since: w.day }; return ok('Ambition set.'); }
    case 'fear': { const p = who(cmd.id); if (!p) break; p.fear = cmd.fear; return ok('Fear set.'); }
    case 'feeling': {
      const a = w.people[cmd.a], b = w.people[cmd.b]; if (!a || !b) break;
      const r = rel(w, a.id, b.id); recompute(r);
      r.base[cmd.key] += cmd.value - r.f[cmd.key]; recompute(r);
      mark(c, `${nm(a)}'s ${cmd.key} toward ${nm(b)} set to ${cmd.value}.`, [a.id, b.id]); return ok(`${cmd.key} is now ${r.f[cmd.key]}.`);
    }
    case 'implant': {
      const a = w.people[cmd.holder], b = w.people[cmd.subject]; if (!a || !b) break;
      const act = { wound: 'killed_kin', debt: 'saved_life', betrayal: 'refused_favour', humiliation: 'slapped_public', bond: 'friends', slight: 'insulted', dread: 'threatened', esteem: 'spoke_for' }[cmd.kind];
      remember(w, a.id, b.id, { kind: cmd.kind, act, w: cmd.weight, witnesses: cmd.kind === 'humiliation' ? 8 : 0 });
      mark(c, `A memory placed in ${nm(a)} about ${nm(b)}.`, [a.id, b.id]); return ok('Memory implanted.');
    }
    case 'erase': { const r = getRel(w, cmd.holder, cmd.subject); if (!r) return ok('Nothing to erase.'); r.mems = []; recompute(r); mark(c, `${nm(w.people[cmd.holder])} forgot everything about ${nm(w.people[cmd.subject])}.`, [cmd.holder, cmd.subject]); return ok('Memories erased.'); }
    case 'nemesis': { const a = w.people[cmd.holder], b = w.people[cmd.target]; if (!isAlive(a) || !isAlive(b)) break; a.vendetta = undefined; swearVendetta(c, a, b, definingMemory(w, a.id, b.id)); mark(c, `${nm(a)} is now ${nm(b)}'s nemesis.`, [a.id, b.id]); return ok('Nemesis made.'); }
    case 'endNemesis': { const a = w.people[cmd.holder]; if (!a) break; a.vendetta = undefined; mark(c, `${nm(a)} let it go.`, [a.id]); return ok('Vendetta ended.'); }
    case 'marry': {
      const a = w.people[cmd.a], b = w.people[cmd.b]; if (!isAlive(a) || !isAlive(b) || a.sex === b.sex) return { ok: false, msg: 'They cannot marry.' };
      for (const x of [a, b]) { const sp = P(w, x.spouse); if (isAlive(sp)) { sp.spouse = undefined; x.spouse = undefined; } }
      const [g, br] = a.sex === 'm' ? [a, b] : [b, a]; promote(c, g); promote(c, br); wedding(c, g, br); mark(c, `${nm(g)} and ${nm(br)} were married by arrangement.`, [a.id, b.id]); return ok('Married.');
    }
    case 'friends': { const a = w.people[cmd.a], b = w.people[cmd.b]; if (!a || !b) break; remember(w, a.id, b.id, { kind: 'bond', act: 'friends', w: 50 }); remember(w, b.id, a.id, { kind: 'bond', act: 'friends', w: 50 }); mark(c, `${nm(a)} and ${nm(b)} became fast friends.`, [a.id, b.id]); return ok('Friends.'); }
    case 'kill': { const p = w.people[cmd.id]; if (!isAlive(p)) break; p.cheat = undefined; die(c, p, 'illness'); mark(c, `${nm(p)} died. Nobody will ever know why.`, [p.id]); return ok('Dead.'); }
    case 'child': { const p = who(cmd.id); if (!p) break; const sp = P(w, p.spouse); if (!isAlive(sp)) return { ok: false, msg: 'Needs a living spouse.' }; const [f, m] = p.sex === 'm' ? [p, sp] : [sp, p]; const kid = birth(c, m, f); for (const k of SKILLS) kid.skills[k] = 0; if (!kid.traits.includes('sharp')) kid.traits.push('sharp'); if (!kid.traits.includes('robust')) kid.traits.push('robust'); mark(c, `A child, ${kid.first}, born to the house.`, [kid.id]); return ok(`${kid.first} is born.`); }
    case 'unflippable': { const p = who(cmd.id); if (!p) break; p.cheat = { ...p.cheat, unflippable: cmd.on }; return ok(cmd.on ? 'Unflippable.' : 'Flippable.'); }
    case 'fog': w.player.fog = cmd.on; if (!cmd.on) mark(c, 'The fog lifted.', []); return ok(cmd.on ? 'Fog of war on.' : 'You can see everything now.');
    case 'hideCheats': w.player.hideCheats = cmd.on; return ok(cmd.on ? 'Back Room entries hidden from the Chronicle.' : 'Back Room entries marked in the Chronicle.');
    case 'playAs': { const p = w.people[cmd.id]; if (!isAlive(p)) break; promote(c, p); w.player.charId = p.id; w.player.houseId = p.houseId; mark(c, `You are now ${nm(p)}.`, [p.id]); return ok(`You are ${nm(p)} now.`); }
    case 'revealSecrets': { const pl = w.people[w.player.charId]; for (const id of ensureIndex(w).alive) for (const s of w.people[id].secrets) if (!s.knownBy.includes(pl.id)) s.knownBy.push(pl.id); mark(c, 'Every secret in the city, written down.', []); return ok('You know every secret now.'); }
    case 'clearGrudges': {
      const p = who(cmd.id); if (!p) break;
      for (const k in w.rels) { const r = w.rels[k]; if (r.b !== p.id) continue; r.mems = r.mems.filter((m) => !['wound', 'betrayal', 'humiliation', 'slight'].includes(m.kind)); recompute(r); }
      for (const id of ensureIndex(w).alive) { const q = w.people[id]; if (q.vendetta?.target === p.id) q.vendetta = undefined; }
      mark(c, `Every grudge against ${nm(p)} was forgotten.`, [p.id]); return ok('The city forgets what it had against you.');
    }
    case 'loyalAll': {
      const p = who(cmd.id); if (!p) break;
      for (const id of ensureIndex(w).alive) { const q = w.people[id]; if (q.id === p.id || q.tier !== 'full') continue; if (q.houseId !== p.houseId && q.outfitId !== p.outfitId) continue; const r = rel(w, q.id, p.id); r.base.affection += 40; r.base.trust += 40; r.base.respect += 30; recompute(r); }
      mark(c, `Everyone in ${nm(p)}'s family and outfit would die for ${p.sex === 'm' ? 'him' : 'her'}.`, [p.id]); return ok('Loyalty, bought wholesale.');
    }
    case 'skipYears': { const target = w.day + Math.round(cmd.years * YEAR); const auto = w.player.auto; w.player.auto = true; while (w.day < target) advanceDay(c); w.player.auto = auto; mark(c, `${cmd.years} years passed in an afternoon.`, []); return ok(`Skipped ${cmd.years} years.`); }
    case 'event': raise(c, cmd.kind, eventCtx(c, cmd.kind)); return ok(`Event ${cmd.kind} fired.`);
    case 'preset': return preset(c, cmd.name);
    case 'war': {
      const pl = w.people[w.player.charId];
      const o = pl?.outfitId !== null && pl?.outfitId !== undefined ? w.outfits[pl.outfitId] : undefined;
      if (!o) return { ok: false, msg: 'You need an outfit to go to war with.' };
      const them = cmd.outfit !== undefined ? w.outfits[cmd.outfit] : liveOutfits(w).filter((x) => x.id !== o.id && !w.wars.some((y) => !y.ended && (y.a === x.id || y.b === x.id) && (y.a === o.id || y.b === o.id))).sort((a, b) => outfitStrength(w, b) - outfitStrength(w, a))[0];
      if (!them || them.dissolved || them.id === o.id) return { ok: false, msg: 'Nobody to go to war with.' };
      const war = declareWar(c, o, them, 'a quarrel the Back Room started');
      if (!war) return { ok: false, msg: `Already at war with ${them.name}.` };
      mark(c, `${o.name} went to war with ${them.name}.`, []);
      return ok(`War with ${them.name}. See the War Room.`);
    }
    case 'crackdown': {
      const pl = w.people[w.player.charId];
      const o = pl?.outfitId !== null && pl?.outfitId !== undefined ? w.outfits[pl.outfitId] : undefined;
      if (!o) return { ok: false, msg: 'You need an outfit for the state to go after.' };
      const cd = startCrackdown(c, o, cmd.level, 'a grand jury the Back Room convened');
      if (!cd) return { ok: false, msg: 'The state is already at war with your outfit.' };
      mark(c, `${cd.name} went after ${o.name}.`, []);
      return ok(`${cd.name.charAt(0).toUpperCase() + cd.name.slice(1)} is after ${o.name}. See the War Room.`);
    }
    case 'peace': {
      const pl = w.people[w.player.charId];
      const oid = pl?.outfitId;
      if (oid === null || oid === undefined) return { ok: false, msg: 'You are not at war with anybody.' };
      let n = 0;
      for (const war of w.wars) if (!war.ended && (war.a === oid || war.b === oid)) { sitDown(c, war); n++; }
      for (const cd of activeCrackdowns(w)) if (cd.target === oid) { endCrackdown(c, cd, 'collapse'); n++; }
      if (!n) return ok('There was nothing to make peace with.');
      mark(c, 'Peace, of a kind, was made.', []);
      return ok('The wars are settled and the task force is disbanded.');
    }
  }
  return { ok: false, msg: 'Nobody by that description.' };
}

function eventCtx(c: Ctx, kind: string): Record<string, number | string> {
  const { w, rng } = c;
  const pl = w.people[w.player.charId];
  const someone = [...ensureIndex(w).full].map((id) => w.people[id]).filter((p) => p.houseId !== pl.houseId && p.sex === 'm' && isAlive(p));
  const x = rng.pick(someone);
  switch (kind) {
    case 'insulted': return { by: x.id, place: 'outside the social club on Gannet Street', n: 9 };
    case 'favour_asked': return { from: x.id };
    case 'peace_offered': return { from: x.id };
    case 'warned_of_plot': { const inf = rng.pick(someone); return { plotter: x.id, informer: inf.id }; }
    case 'plot_found': return { plotter: x.id };
    default: return {};
  }
}

function preset(c: Ctx, name: string): CheatResult {
  const { w } = c;
  const p = w.people[w.player.charId];
  if (!p) return { ok: false, msg: 'No one to bless.' };
  const add = (t: string) => { const opp = TRAITS[t].opposite; p.traits = p.traits.filter((x) => x !== opp); if (!p.traits.includes(t)) p.traits.push(t); };
  switch (name) {
    case 'legend':
      for (const k of SKILLS) p.skills[k] = 20;
      add('hero'); add('robust'); add('sharp');
      p.rep.menace = 90; p.rep.honour = 70; p.standing = Math.max(p.standing, 70);
      p.nick = p.nick ?? 'the Legend';
      mark(c, `${nm(p)} became a living legend overnight.`, [p.id]); return ok('The Living Legend: every skill at 20, the street\'s hero, feared across the city.');
    case 'patriarch': {
      p.cheat = { ...p.cheat, immortal: true, healthy: true }; add('robust'); add('familyman');
      const sp = P(w, p.spouse);
      if (isAlive(sp)) for (let i = 0; i < 4; i++) { const [f, m] = p.sex === 'm' ? [p, sp] : [sp, p]; const kid = birth(c, m, f); add.call(null, 'robust'); kid.traits.push('sharp'); }
      for (const m of [...ensureIndex(w).alive].map((id) => w.people[id]).filter((q) => q.houseId === p.houseId)) { const r = rel(w, m.id, p.id); r.base.affection += 30; r.base.respect += 40; recompute(r); }
      mark(c, `${nm(p)}: the patriarch. A long life, a full table.`, [p.id]); return ok('The Patriarch: a long life, strong children, and a house that will not cross you.');
    }
    case 'untouchable': p.cheat = { ...p.cheat, unflippable: true, immortal: true }; add('robust'); mark(c, `${nm(p)}: nobody can touch him.`, [p.id]); return ok('The Untouchable: no bullet finds you. (Investigations arrive with layer 3; they will not reach you either.)');
    case 'owns_city':
      for (const o of Object.values(w.outfits)) { const b = P(w, o.boss); if (isAlive(b) && b.id !== p.id) { const r = rel(w, b.id, p.id); r.base.fear += 70; r.base.respect += 40; recompute(r); } }
      mark(c, `Every boss in New Harrow takes ${nm(p)}'s calls.`, [p.id]); return ok('Owns the City: every boss fears and respects you. (Seats of power arrive with layer 3.)');
    case 'feared':
      for (const id of ensureIndex(w).full) { if (id === p.id) continue; const r = rel(w, id, p.id); r.base.fear += 50; recompute(r); }
      mark(c, `The whole city is afraid of ${nm(p)}.`, [p.id]); return ok('Feared: everyone of note fears you.');
    case 'beloved':
      for (const id of ensureIndex(w).full) { if (id === p.id) continue; const r = rel(w, id, p.id); r.base.affection += 40; r.base.trust += 25; recompute(r); }
      mark(c, `The whole city loves ${nm(p)}.`, [p.id]); return ok('Beloved: everyone of note likes and trusts you.');
  }
  return { ok: false, msg: 'Unknown preset.' };
}

const ok = (msg: string): CheatResult => ({ ok: true, msg });
const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

/** The typed console for power users. */
export function parseConsole(w: World, line: string): CheatCmd | { error: string } {
  const parts = line.trim().match(/"[^"]+"|\S+/g)?.map((s) => s.replace(/^"|"$/g, '')) ?? [];
  if (!parts.length) return { error: 'Type a command. Try: help' };
  const [verb, ...rest] = parts;
  const me = w.player.charId;
  const target = (s?: string) => (s ? find(w, s)?.id : me);
  const v = verb.toLowerCase();
  if (v === 'set' && SKILLS.includes(rest[0] as SkillKey)) return { op: 'skill', skill: rest[0] as SkillKey, value: Number(rest[1]), id: target(rest.slice(2).join(' ') || undefined) };
  if (SKILLS.includes(v as SkillKey)) return { op: 'skill', skill: v as SkillKey, value: Number(rest[0]), id: target(rest.slice(1).join(' ') || undefined) };
  if (v === 'add' && rest[0] === 'trait') return { op: 'trait', trait: keyOfTrait(rest[1]), on: true, id: target(rest.slice(2).join(' ') || undefined) };
  if (v === 'remove' && rest[0] === 'trait') return { op: 'trait', trait: keyOfTrait(rest[1]), on: false, id: target(rest.slice(2).join(' ') || undefined) };
  if (v === 'trait') return { op: 'trait', trait: keyOfTrait(rest[0]), on: true, id: target(rest.slice(1).join(' ') || undefined) };
  if (v === 'money' || v === 'cash') return { op: 'money', amount: Number(rest[0]), id: target(rest.slice(1).join(' ') || undefined) };
  if (v === 'age') return { op: 'age', years: Number(rest[0]), id: target(rest.slice(1).join(' ') || undefined) };
  if (v === 'immortal') return { op: 'immortal', on: rest[0] !== 'off', id: target(rest.filter((x) => x !== 'off' && x !== 'on').join(' ') || undefined) };
  if (v === 'kill') { const id = target(rest.join(' ')); return id === undefined || id === me && !rest.length ? { error: 'Kill whom?' } : { op: 'kill', id }; }
  if (v === 'make' && rest[0] === 'nemesis') { const id = target(rest.slice(1).join(' ')); return id === undefined ? { error: 'Nobody by that name.' } : { op: 'nemesis', holder: id, target: me }; }
  if (v === 'nemesis') { const id = target(rest.join(' ')); return id === undefined ? { error: 'Nobody by that name.' } : { op: 'nemesis', holder: me, target: id }; }
  if (v === 'marry') { const id = target(rest.join(' ')); return id === undefined ? { error: 'Nobody by that name.' } : { op: 'marry', a: me, b: id }; }
  if (v === 'friend' || v === 'friends') { const id = target(rest.join(' ')); return id === undefined ? { error: 'Nobody by that name.' } : { op: 'friends', a: me, b: id }; }
  if (v === 'fog') return { op: 'fog', on: rest[0] !== 'off' };
  if (v === 'play' && rest[0] === 'as') { const id = target(rest.slice(1).join(' ')); return id === undefined ? { error: 'Nobody by that name.' } : { op: 'playAs', id }; }
  if (v === 'rank') return { op: 'rank', rank: rest[0] as Person['rank'], id: target(rest.slice(1).join(' ') || undefined) };
  if (v === 'standing') return { op: 'standing', value: Number(rest[0]), id: target(rest.slice(1).join(' ') || undefined) };
  if (v === 'skip') return { op: 'skipYears', years: Number(rest[0]) || 1 };
  if (v === 'secrets') return { op: 'revealSecrets' };
  if (v === 'forgive' || v === 'clear') return { op: 'clearGrudges', id: target(rest.join(' ') || undefined) };
  if (v === 'loyal') return { op: 'loyalAll', id: target(rest.join(' ') || undefined) };
  if (v === 'event') return { op: 'event', kind: rest[0] };
  if (v === 'child') return { op: 'child', id: target(rest.join(' ') || undefined) };
  if (v === 'legend' || v === 'patriarch' || v === 'untouchable' || v === 'feared' || v === 'beloved') return { op: 'preset', name: v };
  if (v === 'owns' || v === 'ownthecity') return { op: 'preset', name: 'owns_city' };
  if (v === 'war') { if (!rest.length) return { op: 'war' }; const q = rest.join(' ').toLowerCase(); const o = Object.values(w.outfits).find((x) => !x.dissolved && x.name.toLowerCase().includes(q)); return o ? { op: 'war', outfit: o.id } : { error: `No outfit called "${rest.join(' ')}".` }; }
  if (v === 'crackdown') return { op: 'crackdown', level: rest[0] === 'federal' || rest[0] === 'fed' ? 'federal' : 'city' };
  if (v === 'peace') return { op: 'peace' };
  if (v === 'feeling' && FEELINGS.includes(rest[0] as FeelingKey)) { const id = target(rest.slice(2).join(' ')); return id === undefined ? { error: 'Nobody by that name.' } : { op: 'feeling', a: id, b: me, key: rest[0] as FeelingKey, value: Number(rest[1]) }; }
  return { error: `Unknown command "${verb}". Try: help` };
}

function keyOfTrait(s: string): string {
  const k = s.toLowerCase().replace(/[^a-z]/g, '');
  if (TRAITS[k]) return k;
  const byLabel = Object.values(TRAITS).find((t) => t.label.toLowerCase().replace(/[^a-z]/g, '') === k);
  return byLabel?.key ?? k;
}

export const CONSOLE_HELP = [
  'nerve 20 · cunning 18 [name]          set a skill (yours, or someone\'s)',
  'trait cruel [name] · remove trait proud  add or remove a trait',
  'money 5000 · age 30 · immortal [off]   yourself, unless a name follows',
  'nemesis "Tommaso Ferrante"            swear vengeance on someone',
  'make nemesis "Tommaso Ferrante"       make them yours',
  'feeling fear 90 "name"                set how they feel about you',
  'marry "name" · friends "name"         force a marriage or a friendship',
  'kill "name" · play as "name"          end someone, or become them',
  'rank boss · standing 90               your place in the outfit',
  'fog off · secrets · forgive · loyal   see everything, know everything',
  'skip 5                                let five years pass at once',
  'war [outfit] · crackdown [federal] · peace   start a war, bring the state, or end both',
  'legend · patriarch · untouchable · owns · feared · beloved   presets',
];
