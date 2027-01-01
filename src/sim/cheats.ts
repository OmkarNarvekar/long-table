// The Back Room. Bend the city; then watch how it reacts to someone it cannot stop.
import { ext } from './ext';
import type { Role } from './data/jobs';
import { LEVELS, TRADE } from './data/trades';
import { settle } from './trades';
import { activeInformant, flip } from './informants';
import { closeCase, openCase, trial } from './law';
import { releaseFromPrison } from './prison';
import { fillSeat, preferredCandidateFor, seatsOf, touchHolds, vacate } from './seats';
import { claimVenue, moveSentiment, refreshTurf } from './street';
import { VENUE_KINDS } from './data/rackets';
import { grantFavour } from './favours';
import { ensureEras, eraStartDay } from './eras';
import { ERA, stanceOf } from './data/eras';
import type { EraKey } from './types';
import { director } from './director';
import { FAMILY } from './directors/family';
import { sendSomebody } from './troubles/letters';
import { gatherHooks } from './gather/hooks';
import { GOAL_WORDS } from './orgbrain';
import { YEAR, yearOf } from './calendar';
import { members } from './outfits';
import { TRAITS } from './data/traits';
import type { AmbitionKind, FearKind, FeelingKey, MemoryKind, Person, SkillKey, World } from './types';
const AMBITIONS: AmbitionKind[] = ['rise', 'chair', 'wealth', 'legit', 'children', 'peace'];
const FEARS: FearKind[] = ['prison', 'poverty', 'bullet', 'disgrace', 'god', 'children'];
import { SKILLS, FEELINGS } from './types';
import { age, bumpGen, chron, ensureIndex, forgetHouseMembers, getRel, houseMembers, isAlive, P, recompute, rel, remember, type Ctx } from './world';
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
  | { op: 'trade'; id?: number; role: string; level: number }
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
  | { op: 'adopt'; id: number }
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
  | { op: 'ext'; key: string; arg?: string; target?: number }   // something an edition adds to the Back Room
  | { op: 'war'; outfit?: number }
  | { op: 'crackdown'; level: 'city' | 'federal' }
  | { op: 'peace' }
  // the evening and the police
  | { op: 'party' }
  | { op: 'police' }
  // loyalty and informants
  | { op: 'revealRats' }
  | { op: 'flip'; id: number; on: boolean }
  | { op: 'unflippableAll'; on: boolean }
  // money
  | { op: 'cash'; dirty?: number; clean?: number }
  | { op: 'favour'; id: number; size: 'small' | 'large' }
  | { op: 'cancelDebts' }
  | { op: 'fronts' }
  // turf
  | { op: 'giveHood'; hood: number; outfit?: number }
  | { op: 'sentiment'; hood: number; respect: number; fear: number }
  // seats
  | { op: 'seat'; seat: number; id: number }
  | { op: 'ownSeat'; seat?: number }
  | { op: 'rig'; seat?: number }
  // the law
  | { op: 'heat'; value: number }
  | { op: 'closeCases' }
  | { op: 'acquit' }
  | { op: 'release'; id?: number }
  | { op: 'verdict'; id: number; guilty: boolean }
  // the world
  | { op: 'era'; key: EraKey }
  | { op: 'reasoning' };

export function runCheat(c: Ctx, cmd: CheatCmd): CheatResult {
  const { w } = c;
  if (w.player.ironman) return { ok: false, msg: 'Ironman: the Back Room is closed.' };
  const who = (id?: number) => (id === undefined ? w.people[w.player.charId] : w.people[id]);
  switch (cmd.op) {
    case 'skill': { const p = who(cmd.id); if (!p) break; p.skills[cmd.skill] = clamp(cmd.value, 0, 20); mark(c, `${nm(p)}: ${cmd.skill} set to ${cmd.value}.`, [p.id]); return ok(`${cmd.skill} is now ${cmd.value}.`); }
    case 'trade': {
      const p = who(cmd.id), r = cmd.role as Role; if (!p || !TRADE[r]) break;
      const t = settle(p); const lv = Math.max(-1, Math.min(3, cmd.level));
      if (lv < 0) delete t[r]; else t[r] = LEVELS[lv].at + (lv ? 0 : 1);
      mark(c, `${nm(p)}: ${TRADE[r].name} set to ${lv < 0 ? 'nothing' : LEVELS[lv].word}.`, [p.id]); return ok(`${TRADE[r].name}: ${lv < 0 ? 'forgotten' : LEVELS[lv].word}.`);
    }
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
      if (cmd.rank === 'boss' && p.outfitId !== null) { const o = w.outfits[p.outfitId]; const old = P(w, o.boss); if (old && old.id !== p.id) old.rank = 'capo'; o.boss = p.id; if (!o.small) o.name = outfitName(o, p); }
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
    case 'adopt': {
      const p = w.people[cmd.id]; const pl = w.people[w.player.charId];
      if (!isAlive(p) || !pl || p.id === pl.id) break;
      if (p.father === pl.id || p.mother === pl.id) return ok(`${nm(p)} is already your child.`);
      if (age(w, p) + 14 > age(w, pl)) return { ok: false, msg: `${nm(p)} is too old to be your child. Even the Back Room has limits.` };
      if (w.houses[p.houseId]?.head === p.id) return { ok: false, msg: `${nm(p)} is the head of a house of ${p.sex === 'm' ? 'his' : 'her'} own.` };
      for (const par of [P(w, p.father), P(w, p.mother)]) if (par) par.children = par.children.filter((x) => x !== p.id);
      const sp = P(w, pl.spouse);
      const partner = isAlive(sp) ? sp : undefined;
      if (pl.sex === 'm') { p.father = pl.id; p.mother = partner?.id; } else { p.mother = pl.id; p.father = partner?.id; }
      if (!pl.children.includes(p.id)) pl.children.push(p.id);
      if (partner && !partner.children.includes(p.id)) partner.children.push(p.id);
      p.houseId = pl.houseId;
      if (age(w, p) < 18) p.last = pl.last;
      promote(c, p);
      remember(w, p.id, pl.id, { kind: 'bond', act: 'took_me_in', w: 40 });
      forgetHouseMembers();
      bumpGen(w);
      mark(c, `${nm(pl)} took ${nm(p)} into the house as ${pl.sex === 'm' ? 'his' : 'her'} own.`, [pl.id, p.id]);
      return ok(`${nm(p)} is your ${p.sex === 'm' ? 'son' : 'daughter'} now.`);
    }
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
    case 'skipYears': { const target = w.day + Math.round(cmd.years * YEAR); const auto = w.player.auto; w.player.auto = true; while (w.day < target) advanceDay(c); w.player.auto = auto; const n = cmd.years === 1 ? 'A year' : `${cmd.years} years`; mark(c, `${n} passed in an afternoon.`, []); return ok(`${n} passed.`); }
    case 'event':
      if (cmd.kind === 'favour_asked') return sendSomebody(c) ? ok('Somebody is on the stairs.') : { ok: false, msg: 'Nobody you could help is in trouble just now.' };
      if (cmd.kind === 'family') return !w.player.auto && director.ask(c, [FAMILY], true) ? ok('Something at home. It is on your desk.') : { ok: false, msg: 'Nothing is happening at home just now. Try again when somebody has married, or grown.' };
      raise(c, cmd.kind, eventCtx(c, cmd.kind), true); return ok(`Event ${cmd.kind} fired.`);
    case 'ext': { const said = ext.command(c, 'cheat', cmd); if (typeof said !== 'string' || !said) return { ok: false, msg: 'Nothing came of it.' }; mark(c, said, []); return ok(said); }
    case 'preset': return preset(c, cmd.name);
    case 'war': {
      const pl = w.people[w.player.charId];
      const o = pl?.outfitId !== null && pl?.outfitId !== undefined ? w.outfits[pl.outfitId] : undefined;
      if (!o) return { ok: false, msg: 'You need an outfit to go to war with.' };
      if (o.small) return { ok: false, msg: `${cap(o.name)} would be over by Thursday. Make it a bigger outfit first.` };
      const them = cmd.outfit !== undefined ? w.outfits[cmd.outfit] : liveOutfits(w).filter((x) => x.id !== o.id && !w.wars.some((y) => !y.ended && (y.a === x.id || y.b === x.id) && (y.a === o.id || y.b === o.id))).sort((a, b) => outfitStrength(w, b) - outfitStrength(w, a))[0];
      if (!them || them.dissolved || them.id === o.id) return { ok: false, msg: 'Nobody to go to war with.' };
      const war = declareWar(c, o, them, 'a quarrel the Back Room started');
      if (!war) return { ok: false, msg: `Already at war with ${them.name}.` };
      mark(c, cap(`${o.name} went to war with ${them.name}.`), []);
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
    case 'revealRats': {
      const pl = w.people[w.player.charId];
      const oid = pl?.outfitId;
      const rats = (w.informants ?? []).filter((i) => i.burned === undefined && (oid === null || oid === undefined || i.outfit === oid));
      if (!rats.length) return ok('Nobody in your outfit is talking. For now.');
      for (const i of rats) { const r = w.people[i.person]; if (r && pl) for (const s2 of r.secrets) if (!s2.knownBy.includes(pl.id)) s2.knownBy.push(pl.id); }
      mark(c, 'A list of names, in a plain envelope.', rats.map((i) => i.person));
      return ok(rats.map((i) => `${nm(w.people[i.person])}: ${i.kind === 'undercover' ? 'an undercover agent' : 'an informant'} since ${yearOf(i.since)}`).join('\n'));
    }
    case 'flip': {
      const p = w.people[cmd.id]; if (!isAlive(p)) break;
      const inf = activeInformant(w, p.id);
      if (!cmd.on) {
        if (!inf) return ok(`${nm(p)} is not talking to anybody.`);
        // quietly: the file is lost, the handler is moved, and nobody at the table ever finds out
        w.informants = (w.informants ?? []).filter((x) => x !== inf);
        for (const inv of w.cases ?? []) inv.sources = inv.sources.filter((id) => id !== p.id);
        mark(c, `${nm(p)} stopped talking to the law.`, [p.id]);
        return ok(`${nm(p)} is not an informant any more, and nobody will ever know ${p.sex === 'm' ? 'he' : 'she'} was.`);
      }
      if (inf) return ok(`${nm(p)} is already talking.`);
      if (p.outfitId === null) return { ok: false, msg: `${nm(p)} has no outfit to inform on.` };
      const inv = (w.cases ?? []).find((x) => x.phase !== 'closed' && x.outfit === p.outfitId) ?? openCase(c, 'federal', w.outfits[p.outfitId], 'a source the Back Room found');
      if (!inv) return { ok: false, msg: 'There is no case for them to talk to.' };
      flip(c, p, inv);
      mark(c, `${nm(p)} started talking to the law.`, [p.id]);
      return ok(`${nm(p)} is an informant now, on ${w.outfits[p.outfitId].name}.`);
    }
    case 'unflippableAll': {
      const pl = w.people[w.player.charId];
      if (!pl || pl.outfitId === null) return { ok: false, msg: 'You have no outfit.' };
      const o = w.outfits[pl.outfitId];
      for (const m of [...members(w, o), ...houseMembers(w, pl.houseId)]) m.cheat = { ...m.cheat, unflippable: cmd.on };
      mark(c, cmd.on ? `Nobody in ${o.name} will ever talk.` : `The men of ${o.name} are only human again.`, []);
      return ok(cmd.on ? `Nobody in ${o.name} can be flipped.` : 'Flippable again.');
    }
    case 'cash': {
      const pl = w.people[w.player.charId];
      const o = pl && pl.outfitId !== null ? w.outfits[pl.outfitId] : undefined;
      if (!o) return { ok: false, msg: 'You have no outfit, so no outfit money.' };
      // adding money adds exactly that much, even to a stash that is in the red; taking it away stops at nothing
      const stash = (have: number, by: number) => (by >= 0 ? have + by : Math.max(Math.min(have, 0), have + by));
      if (cmd.dirty !== undefined) o.cash = stash(o.cash, cmd.dirty);
      if (cmd.clean !== undefined) o.clean = stash(o.clean, cmd.clean);
      mark(c, cap(`${o.name} came into money nobody can explain.`), []);
      return ok(`${o.name}: $${Math.round(o.cash).toLocaleString()} dirty, $${Math.round(o.clean).toLocaleString()} clean.`);
    }
    case 'favour': {
      const p = w.people[cmd.id]; const pl = w.people[w.player.charId]; if (!isAlive(p) || !pl || p.id === pl.id) break;
      promote(c, p);
      grantFavour(c, pl, p, cmd.size, 'did him a service the Back Room remembers');
      mark(c, `${nm(p)} owes ${nm(pl)} a ${cmd.size} favour.`, [p.id, pl.id]);
      return ok(`${nm(p)} owes you a ${cmd.size} favour.`);
    }
    case 'giveHood': {
      const pl = w.people[w.player.charId];
      const o = cmd.outfit !== undefined ? w.outfits[cmd.outfit] : pl && pl.outfitId !== null ? w.outfits[pl.outfitId] : undefined;
      const h = w.hoods[cmd.hood];
      if (!o || o.dissolved || !h) return { ok: false, msg: 'You need an outfit, and a neighbourhood.' };
      let n = 0;
      const losers = new Set<number>();
      for (const v of w.venues) if (v.hood === h.id && v.owner !== o.id && !(v.closedUntil && v.closedUntil > w.day)) { if (v.owner !== undefined) losers.add(v.owner); claimVenue(c, v, o, true); n++; }
      moveSentiment(w, h.id, o.id, 30, 20);
      refreshTurf(w, o);
      for (const id of losers) if (w.outfits[id] && !w.outfits[id].dissolved) refreshTurf(w, w.outfits[id]);
      mark(c, `${h.name} belongs to ${o.name} now.`, []);
      return ok(`${n} ${n === 1 ? 'place' : 'places'} in ${h.name} ${n === 1 ? 'is' : 'are'} ${o.name}'s now.`);
    }
    case 'sentiment': {
      const pl = w.people[w.player.charId];
      if (!pl || pl.outfitId === null || !w.hoods[cmd.hood]) return { ok: false, msg: 'You need an outfit, and a neighbourhood.' };
      moveSentiment(w, cmd.hood, pl.outfitId, cmd.respect, cmd.fear);
      mark(c, `${w.hoods[cmd.hood].name} changed its mind about ${w.outfits[pl.outfitId].name}.`, []);
      return ok('The neighbourhood feels differently now.');
    }
    case 'cancelDebts': {
      const pl = w.people[w.player.charId]; if (!pl) break;
      const owed = w.favours.filter((f) => f.status === 'open' && f.debtorHouse === pl.houseId);
      for (const f of owed) { f.status = 'forgiven'; f.closed = w.day; }
      mark(c, 'Every debt the house owed was torn out of the ledger.', []);
      return ok(owed.length ? `${owed.length} debt${owed.length === 1 ? '' : 's'} forgiven. Nobody remembers lending you anything.` : 'Your house owes nobody.');
    }
    case 'fronts': {
      const pl = w.people[w.player.charId];
      const o = pl && pl.outfitId !== null ? w.outfits[pl.outfitId] : undefined;
      if (!o) return { ok: false, msg: 'You have no outfit, so no fronts.' };
      let n = 0;
      for (const v of w.venues) if (v.owner === o.id && !v.front && VENUE_KINDS[v.kind]?.front) { v.front = true; n++; }
      mark(c, `Every place ${o.name} holds that can keep two sets of books now does.`, []);
      return ok(n ? `${n} more ${n === 1 ? 'front' : 'fronts'}: more of the money comes out clean every month.` : 'Every place that can be a front already is.');
    }
    case 'verdict': {
      const p = w.people[cmd.id]; if (!p) break;
      const inv = (w.cases ?? []).find((x) => x.phase === 'indicted' && (x.defendants ?? []).some((d) => d.id === p.id && !d.verdict));
      if (!inv) return ok(`${nm(p)} is not waiting for a verdict.`);
      const d = inv.defendants!.find((x) => x.id === p.id)!;
      d.fixed = cmd.guilty ? 'guilty' : 'acquitted';
      trial(c, inv);
      mark(c, cmd.guilty ? `The jury in ${nm(p)}'s case came back early.` : `Twelve men found a reasonable doubt for ${nm(p)}.`, [p.id]);
      return ok(d.verdict === 'guilty' ? `${nm(p)}: guilty, ${d.years} ${d.years === 1 ? 'year' : 'years'}.` : `${nm(p)}: ${d.verdict ?? 'no verdict'}.`);
    }
    case 'seat': {
      const s = seatsOf(w).find((x) => x.id === cmd.seat); const p = w.people[cmd.id];
      if (!s || !isAlive(p)) return { ok: false, msg: 'No such seat, or nobody to put in it.' };
      if (s.holder === p.id) return ok(`${nm(p)} already holds it.`);
      const old = seatsOf(w).find((x) => x.holder === p.id);
      if (old) vacate(c, old, 'resigned');
      if (s.holder !== undefined) vacate(c, s, 'removed');
      fillSeat(c, s, 'appointed', true, p);
      mark(c, `${nm(p)} is ${s.title} now.`, [p.id]);
      return ok(`${nm(p)} is ${s.title}.`);
    }
    case 'ownSeat': {
      const pl = w.people[w.player.charId];
      if (!pl || pl.outfitId === null) return { ok: false, msg: 'You need an outfit to own anything.' };
      const list = seatsOf(w).filter((x) => x.holder !== undefined && (cmd.seat === undefined || x.id === cmd.seat));
      for (const s2 of list) { s2.crusade = undefined; s2.payroll[pl.outfitId] = 0; }
      touchHolds();
      mark(c, list.length === 1 ? `${list[0].title} is on ${w.outfits[pl.outfitId].name}'s payroll, for nothing.` : `Every seat in New Harrow is on ${w.outfits[pl.outfitId].name}'s payroll.`, []);
      return ok(`${list.length === 1 ? list[0].title : `${list.length} seats`}: Owned.`);
    }
    case 'rig': {
      const pl = w.people[w.player.charId];
      const open = (w.elections ?? []).filter((e) => e.winner === -1 && (cmd.seat === undefined || e.seat === cmd.seat));
      if (!open.length) return ok('No election is coming. When one is called, the Back Room will be ready.');
      for (const e of open) {
        const o = pl?.outfitId !== null && pl?.outfitId !== undefined ? w.outfits[pl.outfitId] : undefined;
        const pick = (o && preferredCandidateFor(w, e, o)) ?? e.candidates.find((cd) => !cd.reformer)?.id ?? e.candidates[0]?.id;
        if (pick !== undefined) e.fixed = pick;
      }
      mark(c, 'The count is already decided.', []);
      return ok(`${open.length} election${open.length === 1 ? '' : 's'} will go your way.`);
    }
    case 'heat': {
      const pl = w.people[w.player.charId]; if (!pl) break;
      pl.heat = clamp(cmd.value, 0, 100);
      if (pl.outfitId !== null) w.outfits[pl.outfitId].heat = clamp(cmd.value, 0, 100);
      mark(c, `The heat on ${nm(pl)} is ${cmd.value}.`, [pl.id]);
      return ok(`Heat set to ${cmd.value}.`);
    }
    case 'closeCases': {
      const pl = w.people[w.player.charId];
      const oid = pl?.outfitId;
      const open = (w.cases ?? []).filter((x) => x.phase !== 'closed' && (x.outfit === oid || x.targets.includes(pl?.id ?? -1)));
      for (const inv of open) closeCase(c, inv, 'dropped for lack of evidence', false);
      mark(c, 'The files went missing.', []);
      return ok(open.length ? `${open.length} case${open.length === 1 ? '' : 's'} closed.` : 'Nobody is investigating you.');
    }
    case 'acquit': {
      const pl = w.people[w.player.charId];
      const oid = pl?.outfitId;
      let n = 0;
      for (const inv of (w.cases ?? []).filter((x) => x.phase === 'indicted' && (x.outfit === oid || x.targets.includes(pl?.id ?? -1)))) {
        for (const d of inv.defendants ?? []) { const p = w.people[d.id]; if (p?.inside?.pretrial) { releaseFromPrison(c, p, 'acquitted'); n++; } }
        closeCase(c, inv, 'the jury acquitted', false);
      }
      mark(c, 'Twelve men found that they had a reasonable doubt.', []);
      return ok(n ? `${n} acquitted.` : 'Nobody of yours is waiting for a verdict.');
    }
    case 'release': {
      const p = who(cmd.id); if (!p) break;
      if (!p.inside && !(p.prisonUntil && p.prisonUntil > w.day)) return ok(`${nm(p)} is not inside.`);
      if (p.inside) releaseFromPrison(c, p, 'pardon'); else p.prisonUntil = undefined;
      mark(c, `${nm(p)} was pardoned by a governor who will not say why.`, [p.id]);
      return ok(`${nm(p)} is out.`);
    }
    case 'era': {
      const target = eraStartDay(cmd.key) ?? -1;
      if (target <= w.day) return { ok: false, msg: 'That era has already come.' };
      const auto = w.player.auto; w.player.auto = true;
      while (w.day < target) advanceDay(c);
      w.player.auto = auto;
      mark(c, `The years passed, and it was ${ERA[cmd.key].name}.`, []);
      return ok(`It is ${yearOf(w.day)}: ${ERA[cmd.key].name}.`);
    }
    case 'reasoning': return ok(reasoning(w));
    case 'party': {
      if (!gatherHooks.own) return { ok: false, msg: 'The hall is not open.' };
      gatherHooks.own(c, 'party', 12); return ok('The invitations are written. See your letters.');
    }
    case 'police': {
      const f = w.force; if (f) { f.sore = {}; f.careful = undefined; f.whisper = 0; }
      const pl = w.people[w.player.charId]; if (pl) { pl.heat = 0; if (pl.outfitId !== null) w.outfits[pl.outfitId].heat = 0; }
      mark(c, 'The Department forgot what it held against the outfit.', []); return ok('The Department holds nothing against you, and the heat is clear.');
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
      if (isAlive(sp)) for (let i = 0; i < 4; i++) { const [f, m] = p.sex === 'm' ? [p, sp] : [sp, p]; const kid = birth(c, m, f); for (const t of ['robust', 'sharp']) if (!kid.traits.includes(t)) kid.traits.push(t); }
      for (const m of [...ensureIndex(w).alive].map((id) => w.people[id]).filter((q) => q.houseId === p.houseId)) { const r = rel(w, m.id, p.id); r.base.affection += 30; r.base.respect += 40; recompute(r); }
      mark(c, `${nm(p)}: the patriarch. A long life, a full table.`, [p.id]); return ok('The Patriarch: a long life, strong children, and a house that will not cross you.');
    }
    case 'untouchable': {
      p.cheat = { ...p.cheat, unflippable: true, immortal: true }; add('robust');
      p.heat = 0; if (p.outfitId !== null) w.outfits[p.outfitId].heat = 0;
      for (const inv of (w.cases ?? []).filter((x) => x.phase !== 'closed' && (x.targets.includes(p.id) || x.outfit === p.outfitId))) closeCase(c, inv, 'dropped for lack of evidence', false);
      if (p.outfitId !== null) for (const m of members(w, w.outfits[p.outfitId])) m.cheat = { ...m.cheat, unflippable: true };
      if (p.inside) releaseFromPrison(c, p, 'pardon');
      mark(c, `${nm(p)}: nobody can touch ${p.sex === 'm' ? 'him' : 'her'}.`, [p.id]);
      return ok('The Untouchable: no bullet finds you, no case survives, and nobody around you will ever talk.');
    }
    case 'owns_city':
      for (const o of Object.values(w.outfits)) { const b = P(w, o.boss); if (isAlive(b) && b.id !== p.id) { const r = rel(w, b.id, p.id); r.base.fear += 70; r.base.respect += 40; recompute(r); } }
      if (p.outfitId !== null) { for (const s2 of seatsOf(w)) if (s2.holder !== undefined) { s2.crusade = undefined; s2.payroll[p.outfitId] = 0; } touchHolds(); }
      mark(c, `Every boss in New Harrow takes ${nm(p)}'s calls, and every seat in the city is on the payroll.`, [p.id]); return ok('Owns the City: every boss fears and respects you, and every seat of power is yours.');
    case 'feared':
      for (const id of ensureIndex(w).full) { if (id === p.id) continue; const r = rel(w, id, p.id); r.base.fear += 50; recompute(r); }
      mark(c, `The whole city is afraid of ${nm(p)}.`, [p.id]); return ok('Feared: everyone of note fears you.');
    case 'beloved':
      for (const id of ensureIndex(w).full) { if (id === p.id) continue; const r = rel(w, id, p.id); r.base.affection += 40; r.base.trust += 25; recompute(r); }
      mark(c, `The whole city loves ${nm(p)}.`, [p.id]); return ok('Beloved: everyone of note likes and trusts you.');
  }
  return { ok: false, msg: 'Unknown preset.' };
}

/** How the city's minds are working: every outfit's goal and stance, and what the Director is holding. */
function reasoning(w: World): string {
  const lines: string[] = [];
  const st = ensureEras(w);
  lines.push(`${ERA[st.key].name}. ${ERA[st.key].line}`);
  for (const o of liveOutfits(w)) {
    const b = P(w, o.boss);
    const sd = stanceOf(st.key, st.stance[o.id]);
    const war = w.wars.filter((x) => !x.ended && (x.a === o.id || x.b === o.id)).map((x) => w.outfits[x.a === o.id ? x.b : x.a]?.name).filter(Boolean);
    lines.push(`${cap(o.name)}${b ? ` (${nm(b)})` : ''}: ${o.goal ? GOAL_WORDS[o.goal.kind] : 'no plan'}${o.goal?.target !== undefined && w.outfits[o.goal.target] ? ` against ${w.outfits[o.goal.target].name}` : ''}; ${sd ? `meets the times with ${sd.short}${sd.misread ? ' (a misreading)' : ''}` : 'no stance'}${war.length ? `; at war with ${war.join(', ')}` : ''}.`);
  }
  const d = director.view(w);
  lines.push(`The Director: ${d.held.length ? `holding ${d.held.map((h) => h.kind.replace(/_/g, ' ')).join(', ')}` : 'holding nothing'}; ${d.quietDays} ${d.quietDays === 1 ? 'day' : 'days'} since the last letter.`);
  const plain = (s: string) => s.replace(/^st_/, '').replace(/_/g, ' '), ago = (day: number) => { const n = w.day - day; return n < 1 ? 'today' : `${n} ${n === 1 ? 'day' : 'days'} ago`; };
  lines.push(`The story is ${d.arc.phase}: the next scene should be ${d.arc.wants < 0.35 ? 'a small one' : d.arc.wants < 0.6 ? 'of a middling size' : 'a big one'}.${d.why ? ` The last it chose was "${plain(d.why.kind)}", ${ago(d.why.day)}${d.why.because.length ? `, because ${d.why.because.join(', and ')}` : ''}.` : ''}`);
  if (d.woven) lines.push(`It last worked two together: "${plain(d.woven.a)}" and "${plain(d.woven.b)}", because ${nm(w.people[d.woven.who])} could be in both, ${ago(d.woven.day)}.`);
  if (d.moved) lines.push(`It ${d.moved.to < d.moved.from ? 'hurried along' : 'held back'} something that was on its way already (${plain(d.moved.what)}), ${ago(d.moved.day)}.`);
  return lines.join('\n');
}

const ok = (msg: string): CheatResult => ({ ok: true, msg: cap(msg) });
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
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
  if (v === 'trade') { const r = Object.values(TRADE).find((x) => x.name.toLowerCase().startsWith((rest[0] ?? '?').toLowerCase()) || x.key === rest[0]); if (!r) return { error: `No such trade. Try: ${Object.values(TRADE).map((x) => x.name.toLowerCase().split(' ')[0]).join(', ')}` }; return { op: 'trade', role: r.key, level: Number(rest[1] ?? 1), id: target(rest.slice(2).join(' ') || undefined) }; }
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
  if (v === 'party') return { op: 'party' };
  if (v === 'police') return { op: 'police' };
  if (v === 'rats') return { op: 'revealRats' };
  if (v === 'flip' || v === 'unflip') { const id = target(rest.join(' ')); return id === undefined || !rest.length ? { error: 'Flip whom?' } : { op: 'flip', id, on: v === 'flip' }; }
  if (v === 'unflippable') return { op: 'unflippableAll', on: rest[0] !== 'off' };
  if (v === 'dirty' || v === 'clean') return { op: 'cash', [v]: Number(rest[0]) || 0 };
  if (v === 'owe' || v === 'owes') { const size = rest[rest.length - 1] === 'large' ? 'large' : 'small'; const id = target(rest.filter((x) => x !== 'large' && x !== 'small').join(' ')); return id === undefined || id === me ? { error: 'Who owes you?' } : { op: 'favour', id, size }; }
  if (v === 'take') { const q = rest.join(' ').toLowerCase(); const h = w.hoods.find((x) => x.name.toLowerCase().includes(q)); return h ? { op: 'giveHood', hood: h.id } : { error: `No neighbourhood called "${rest.join(' ')}".` }; }
  if (v === 'own') { if (rest[0] === 'all' || !rest.length) return { op: 'ownSeat' }; const q = rest.join(' ').toLowerCase(); const st = seatsOf(w).find((x) => x.title.toLowerCase().includes(q)); return st ? { op: 'ownSeat', seat: st.id } : { error: `No seat called "${rest.join(' ')}".` }; }
  if (v === 'appoint') { const at = rest.indexOf('as'); if (at < 1) return { error: 'appoint "name" as "seat"' }; const id = target(rest.slice(0, at).join(' ')); const q = rest.slice(at + 1).join(' ').toLowerCase(); const st = seatsOf(w).find((x) => x.title.toLowerCase().includes(q)); return id === undefined || !st ? { error: 'Nobody, or no seat, by that name.' } : { op: 'seat', seat: st.id, id }; }
  if (v === 'rig') return { op: 'rig' };
  if (v === 'heat') return { op: 'heat', value: Number(rest[0]) || 0 };
  if (v === 'drop' || v === 'cases') return { op: 'closeCases' };
  if (v === 'acquit') { if (!rest.length) return { op: 'acquit' }; const id = target(rest.join(' ')); return id === undefined ? { error: 'Nobody by that name.' } : { op: 'verdict', id, guilty: false }; }
  if (v === 'convict') { const id = target(rest.join(' ')); return id === undefined || !rest.length ? { error: 'Convict whom?' } : { op: 'verdict', id, guilty: true }; }
  if (v === 'adopt') { const id = target(rest.join(' ')); return id === undefined || !rest.length || id === me ? { error: 'Adopt whom?' } : { op: 'adopt', id }; }
  if (v === 'debts') return { op: 'cancelDebts' };
  if (v === 'fronts') return { op: 'fronts' };
  if (v === 'give') {
    const at = rest.indexOf('to');
    if (at < 1) return { error: 'give "neighbourhood" to "outfit"' };
    const hq = rest.slice(0, at).join(' ').toLowerCase(), oq = rest.slice(at + 1).join(' ').toLowerCase();
    const h = w.hoods.find((x) => x.name.toLowerCase().includes(hq));
    const o = Object.values(w.outfits).find((x) => !x.dissolved && x.name.toLowerCase().includes(oq));
    return h && o ? { op: 'giveHood', hood: h.id, outfit: o.id } : { error: h ? `No outfit called "${rest.slice(at + 1).join(' ')}".` : `No neighbourhood called "${rest.slice(0, at).join(' ')}".` };
  }
  if (v === 'ambition' && AMBITIONS.includes(rest[0] as AmbitionKind)) return { op: 'ambition', kind: rest[0] as AmbitionKind, id: target(rest.slice(1).join(' ') || undefined) };
  if (v === 'fear' && FEARS.includes(rest[0] as FearKind)) return { op: 'fear', fear: rest[0] as FearKind, id: target(rest.slice(1).join(' ') || undefined) };
  if (v === 'release' || v === 'pardon') return { op: 'release', id: target(rest.join(' ') || undefined) };
  if (v === 'era') { const q = rest.join(' ').toLowerCase(); const e = Object.values(ERA).find((x) => x.key === q || x.name.toLowerCase().includes(q) || String(x.from) === q); return e ? { op: 'era', key: e.key } : { error: `No era called "${rest.join(' ')}". Try: era boom` }; }
  if (v === 'why' || v === 'reasoning') return { op: 'reasoning' };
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
  'trade driving 0 to 3 [name]  how good he is at one of the nine trades',
  'trait cruel [name] · remove trait proud  add or remove a trait',
  'money 5000 · age 30 · immortal [off]   yourself, unless a name follows',
  'nemesis "Tommaso Ferrante"            swear vengeance on someone',
  'make nemesis "Tommaso Ferrante"       make them yours',
  'feeling fear 90 "name"                set how they feel about you',
  'ambition chair [name] · fear prison [name]   what drives them, what keeps them up at night',
  'marry "name" · friends "name" · adopt "name"   force a marriage, a friendship or an adoption',
  'kill "name" · play as "name"          end someone, or become them',
  'rank boss · standing 90               your place in the outfit',
  'fog off · secrets · forgive · loyal   see everything, know everything',
  'skip 5                                let five years pass at once',
  'party · police                        give an evening at a hall; make the Department forget its sore feelings',
  'war [outfit] · crackdown [federal] · peace   start a war, bring the state, or end both',
  'rats · flip "name" · unflip "name" · unflippable [off]   informants',
  'dirty 5000 · clean 5000 · owe "name" [large] · debts · fronts   money, favours, the books',
  'take "Mulberry Wards" · give "Mulberry Wards" to "name"   a neighbourhood, yours or anyone\'s',
  'own [all | "seat"] · appoint "name" as "seat" · rig   the seats of power',
  'heat 0 · drop · acquit ["name"] · convict "name" · release ["name"]   the law',
  'era boom · why                         jump to an era; see how the city is thinking',
  'keep · rollback                        keep this moment, and come back to it later',
  'legend · patriarch · untouchable · owns · feared · beloved   presets',
];
