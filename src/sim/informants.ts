// Informants. Anyone can flip; whether they do depends on pressure. A flipped man acts exactly as before, and leaks.
// Nobody knows for certain: there are signs, and tests, and a dilemma at the end of every suspicion.
import { tightOf } from './crews';
import { YEAR, yearOf } from './calendar';
import { eraAdd } from './era';
import type { Informant, Investigation, Person, World } from './types';
import { age, chron, ensureIndex, has, hatred, isAlive, isInside, loyalty, nid, P, remember, skill, type Ctx } from './world';
import { first, nm, numberWord } from './text';
import { members } from './outfits';
import { caseStrength, ensureLaw, AGENCY_LABEL, addEvidence, addHeat, addOutfitHeat } from './law';
import { makePerson } from './gen';
import { enlist, newHouseFor } from './family';
import { raise, delegated } from './events';
import { murder } from './acts';
import { prisonCover } from './seats';
import { civicDebts } from './favours';
import { handlersPick, noteKilling } from './knows';

const yearsWord = (n: number) => (n === 1 ? 'a year' : `${numberWord(n)} years`);

export function activeInformant(w: World, pid: number): Informant | undefined {
  return (w.informants ?? []).find((x) => x.person === pid && x.burned === undefined);
}

/** The squeeze: what a man faces, what he fears, what he owes and whom he hates. */
export function pressure(c: Ctx, p: Person, inv?: Investigation): number {
  const { w } = c;
  if (p.cheat?.unflippable) return -999;
  let x = 0;
  if (inv) x += caseStrength(w, inv, p.id) * 0.9;
  if (p.fear === 'prison') x += 14;
  if (p.fear === 'children' && p.children.length) x += 8;
  if (p.wealth < 0) x += 12;
  if (p.inside) x += prisonCover(w, p.outfitId, p.inside.prison) > 0.3 ? 2 : crewInside(w, p) ? 5 : 15;
  const o = p.outfitId !== null ? w.outfits[p.outfitId] : undefined;
  const boss = o ? P(w, o.boss) : undefined;
  if (boss && boss.id !== p.id && isAlive(boss)) { x -= loyalty(w, p.id, boss.id) * 0.45; x += hatred(w, p.id, boss.id) * 0.35; }
  if (has(p, 'oldschool')) x -= 14;
  x -= (tightOf(w, p) - 50) * 0.16;   // a man in a tight crew thinks of the others first
  if (has(p, 'made')) x -= 8;
  if (has(p, 'paranoid')) x += 4;
  if (has(p, 'greedy')) x += 5;
  if (has(p, 'coward')) x += 9;
  if (has(p, 'twofaced')) x += 5;
  if (has(p, 'standup')) x -= 9;
  if (has(p, 'familyman')) x += 6;
  if (has(p, 'proud')) x -= 4;
  if (has(p, 'hardened')) x -= 5;
  if (p.rank === 'boss') x -= 28;
  if (p.rank === 'underboss' || p.rank === 'consigliere') x -= 6;
  const lead = inv ? P(w, inv.lead) : undefined;
  if (lead) x += skill(lead, 'cunning') * 1.2;
  const y = yearOf(w.day);
  if (y >= 1970) x += 6;
  if (y >= 1985) x += 8;
  x += eraAdd(w, p.outfitId, 'flip');
  return x;
}

function crewInside(w: World, p: Person): boolean {
  if (!p.inside || p.outfitId === null) return false;
  return members(w, w.outfits[p.outfitId]).some((m) => m.id !== p.id && m.inside?.prison === p.inside!.prison);
}

/** The lead investigator works on the likeliest man in the frame. */
export function tryFlip(c: Ctx, inv: Investigation, bonus: number): Person | undefined {
  const { w, rng } = c;
  const o = w.outfits[inv.outfit];
  if (!o) return undefined;
  const pool = members(w, o).filter((m) => isAlive(m) && !activeInformant(w, m.id) && (inv.targets.includes(m.id) || caseStrength(w, inv, m.id) >= 4 || isInside(w, m)) && (m.rank !== 'boss' || inv.enterprise));
  if (!pool.length) return undefined;
  const scored = pool.map((m) => ({ m, x: pressure(c, m, inv) + bonus + rng.gauss() * 6 })).sort((a, b) => b.x - a.x).slice(0, 3);
  const best = scored[0];
  if (best.m.id === w.player.charId) {
    if (!w.player.auto && best.x > 30 && rng.chance(0.4)) raise(c, 'flip_offer', { inv: inv.id });
    return undefined;
  }
  const chance = 1 / (1 + Math.exp(-(best.x - 46) / 7)) * 0.55;
  if (!rng.chance(chance)) return undefined;
  flip(c, best.m, inv);
  return best.m;
}

export function flip(c: Ctx, p: Person, inv: Investigation) {
  const { w } = c;
  const inf: Informant = { person: p.id, outfit: inv.outfit, kind: 'flipped', since: w.day, inv: inv.id, handler: inv.lead };
  (w.informants ??= []).push(inf);
  inv.sources.push(p.id);
  w.metrics.flips++;
  remember(w, p.id, inv.lead, { kind: 'dread', act: 'squeezed', w: 20 });
  if (p.tier !== 'full') { p.tier = 'full'; ensureIndex(w).full.add(p.id); }
}

/** Raise suspicion of a man inside his own outfit. */
export function suspect(c: Ctx, oid: number, pid: number, n: number, why: string) {
  const { w } = c;
  const law = ensureLaw(w);
  const m = (law.suspicion[oid] ??= {});
  m[pid] = Math.min(100, (m[pid] ?? 0) + n);
  void why;
}

const STORIES = [
  'a truck of cigarettes coming off Pier 9 on Thursday night', 'the card game moving to the back room of the Starlight Roof', 'the boss meeting a man from Cleveland at the Shamrock',
  'forty thousand dollars sitting in a laundromat safe over the weekend', 'a shipment of furs in the Gallucci warehouse', 'a sit-down in a diner on the parkway on Sunday',
];

/** Monthly: informants talk, the outfit notices things, and sometimes someone is found out. */
export function informantsMonthly(c: Ctx) {
  const { w, rng } = c;
  const law = ensureLaw(w);
  for (const inf of w.informants ?? []) {
    if (inf.burned !== undefined) continue;
    const p = w.people[inf.person];
    if (!isAlive(p)) { inf.burned = w.day; continue; }
    const o = w.outfits[inf.outfit];
    if (!o || o.dissolved || p.outfitId !== inf.outfit) { inf.burned = w.day; continue; }
    const inv = (w.cases ?? []).find((x) => x.id === inf.inv && x.phase !== 'closed');
    const boss = P(w, o.boss);
    if (inv && rng.chance(inf.kind === 'undercover' ? 0.85 : 0.7)) {
      const crew = members(w, o).filter((m) => m.id !== p.id && (m.capo === p.capo || m.id === p.capo));
      const near = p.rank === 'capo' || p.rank === 'underboss' || p.rank === 'consigliere';
      const target = near && boss && rng.chance(0.45) ? boss : crew.length ? rng.pick(crew) : boss;
      // the thing his handler wants is a night he was there for; failing that, talk
      const night = inf.kind === 'flipped' && rng.chance(0.5) ? handlersPick(w, p) : undefined;
      if (night) {
        (night.x.told ??= []).push(p.id);
        addEvidence(inv, 'informant', night.against.id, rng.int(4, 9), w.day, `what a man inside said about ${night.x.what}, ${yearOf(night.x.day)}`, p.id);
      } else if (target) {
        const insulated = target.rank === 'boss' && !inv.enterprise;
        const base = inf.kind === 'undercover' ? rng.int(5, 10) : rng.int(3, 8);
        inv.evidence.push({ kind: 'informant', against: target.id, w: insulated ? Math.round(base * (near ? 0.5 : 0.15)) : base, day: w.day, source: p.id, what: inf.kind === 'undercover' ? 'an undercover agent\'s reports' : 'what a man inside told his handler' });
      }
    }
    // the handler pays, and money that does not add up gets noticed
    if (inf.kind === 'flipped') { p.wealth += 40; if (rng.chance(0.06)) suspect(c, o.id, p.id, 6, 'money that does not add up'); }
    // leaks: a meet raided that only a few people knew about
    for (const op of w.ops) {
      if (op.done || op.outfit !== o.id || !(op.team.includes(p.id) || op.leader === p.id || (p.capo !== undefined && op.leader === p.capo))) continue;
      if (!rng.chance(0.22)) continue;
      op.done = true; op.result = 'raided';
      const team = [op.leader, ...op.team].map((id) => w.people[id]).filter(isAlive);
      for (const m of team) if (m.id !== p.id && !m.inside && rng.chance(0.6)) { m.prisonUntil = w.day + rng.int(20, 90); addHeat(m, 6); }
      for (const m of team) suspect(c, o.id, m.id, 12, 'a raid on a meet only a few men knew about');
      const pl = w.people[w.player.charId];
      if (pl && pl.outfitId === o.id && team.length >= 2 && (pl.rank === 'boss' || team.some((m) => m.capo === pl.id || m.id === pl.id))) {
        raise(c, 'rat_sign', { names: JSON.stringify(team.map((m) => m.id)), text: `The police were waiting at the ${op.kind === 'hit' ? 'place where it was supposed to happen' : 'meet'}. Only ${team.length} men knew about it.` });
      }
      break;
    }
    // found out
    const sus = law.suspicion[o.id]?.[p.id] ?? 0;
    const pr = inf.kind === 'undercover'
      ? 0.009 + (boss && has(boss, 'paranoid') ? 0.012 : 0) + Math.max(0, (skill(P(w, p.capo) ?? p, 'cunning') - 8)) * 0.0015 + Math.min(5, civicDebts(w, o.id, p.hood).length) * 0.003
      : 0.003 + Math.max(0, 10 - skill(p, 'discretion')) * 0.0008 + sus / 3000;
    if (rng.chance(pr)) burn(c, inf, inf.kind === 'undercover' ? 'found out by his own crew' : 'found out');
    // an undercover man is pulled out after a few years either way
    if (inf.kind === 'undercover' && !inf.burned && w.day - inf.since > rng.int(3, 6) * YEAR && !inv) surfaceUndercover(c, inf, undefined);
  }
  resolveTests(c);
}

/** An informant is exposed: everyone he betrayed remembers, and the outfit decides what to do about him. */
export function burn(c: Ctx, inf: Informant, how: string) {
  const { w, rng } = c;
  if (inf.burned !== undefined && how !== 'named as a witness for the prosecution') return;
  inf.burned = w.day;
  const p = w.people[inf.person];
  const o = w.outfits[inf.outfit];
  if (!isAlive(p) || !o) return;
  if (inf.kind === 'undercover') return surfaceUndercover(c, inf, undefined, true);
  w.metrics.betrayals++;
  const law = ensureLaw(w);
  (law.suspicion[o.id] ??= {})[p.id] = 100;
  const men = members(w, o);
  for (const m of men) if (m.id !== p.id && m.tier === 'full') remember(w, m.id, p.id, { kind: 'betrayal', act: 'informed', w: m.rank === 'boss' ? 60 : m.capo === p.capo ? 45 : 25 });
  const inv = (w.cases ?? []).find((x) => x.id === inf.inv);
  const pl = w.people[w.player.charId];
  const mine = pl && pl.outfitId === o.id;
  chron(w, {
    kind: 'rat', head: `${p.last} was talking`,
    text: `${nm(p)} had been talking to ${inv ? AGENCY_LABEL[inv.agency] : 'the police'} since ${yearOf(inf.since)}. ${how === 'named as a witness for the prosecution' ? 'His name was on the witness list.' : 'Somebody saw him get into the wrong car.'} ${mine ? 'Every man at the table is going back over what he said in front of him.' : ''}`.trim(),
    people: [p.id], houses: [p.houseId], weight: 3, public: true,
  });
  // the outfit's answer
  const boss = P(w, o.boss);
  if (p.id === pl?.id) { raise(c, 'exposed', {}); return; }
  if (mine && pl.rank === 'boss' && !delegated(w, 'law')) { raise(c, 'rat_found', { rat: p.id }); return; }
  if (boss && isAlive(boss) && !p.inside && rng.chance(0.55)) {
    const shooter = men.filter((m) => (m.rank === 'soldier' || m.rank === 'capo') && !m.inside && m.id !== p.id && m.id !== pl?.id).sort((a, b) => skill(b, 'nerve') - skill(a, 'nerve'))[0];
    if (shooter && rng.chance(0.6)) { killedAsRat(c, o.id, p); murder(c, shooter, p, {}); noteKilling(w, boss, shooter, p); }
  }
}

/** Every new associate needs someone to vouch for him. The feds find someone who will. */
export function insertUndercover(c: Ctx, inv: Investigation) {
  const { w, rng } = c;
  const o = w.outfits[inv.outfit];
  if (!o || inv.sources.some((id) => activeInformant(w, id)?.kind === 'undercover')) return;
  const voucher = members(w, o).filter((m) => (m.rank === 'associate' || m.rank === 'soldier') && m.id !== w.player.charId && !m.inside)
    .sort((a, b) => (skill(a, 'cunning') - (has(a, 'trusting') ? 5 : 0) - (has(a, 'greedy') || has(a, 'gambler') ? 3 : 0)) - (skill(b, 'cunning') - (has(b, 'trusting') ? 5 : 0) - (has(b, 'greedy') || has(b, 'gambler') ? 3 : 0)))[0];
  if (!voucher) return;
  const her = rng.chance(0.75) ? o.heritage : rng.pick(['italian', 'irish', 'anglo'] as Person['heritage'][]);
  const hood = o.turf.length ? rng.pick(o.turf) : rng.int(0, w.hoods.length - 1);
  const house = newHouseFor(c, her, hood);
  house.law = true;   // founded for the agent: kept in detail while the case needs him
  const agent = makePerson(c, { sex: 'm', age: rng.int(26, 36), heritage: her, houseId: house.id, last: house.name, hood, tier: 'full', role: 'earner' });
  house.head = agent.id;
  agent.skills.discretion = Math.min(20, agent.skills.discretion + 5);
  agent.skills.cunning = Math.min(20, agent.skills.cunning + 3);
  enlist(c, o, agent, voucher);
  agent.role = rng.pick(['earner', 'fixer']);
  remember(w, voucher.id, agent.id, { kind: 'bond', act: 'friends', w: 25 });
  remember(w, agent.id, voucher.id, { kind: 'bond', act: 'friends', w: 10 });
  (w.informants ??= []).push({ person: agent.id, outfit: o.id, kind: 'undercover', since: w.day, inv: inv.id, handler: inv.lead, vouch: voucher.id });
  inv.sources.push(agent.id);
  w.metrics.undercover++;
}

/** The man they knew under another name was a federal agent. The man who vouched for him has to live with it. */
export function surfaceUndercover(c: Ctx, inf: Informant, inv: Investigation | undefined, burned = false) {
  const { w, rng } = c;
  inf.burned ??= w.day;
  const agent = w.people[inf.person];
  const o = w.outfits[inf.outfit];
  if (!isAlive(agent)) return;
  if (burned) w.metrics.undercoverBurned++;
  const voucher = P(w, inf.vouch);
  if (o) {
    for (const m of members(w, o)) if (m.id !== agent.id && m.tier === 'full') remember(w, m.id, agent.id, { kind: 'betrayal', act: 'was_a_fed', w: 35 });
    if (voucher && isAlive(voucher)) {
      voucher.standing = Math.max(0, voucher.standing - 40);
      suspect(c, o.id, voucher.id, 50, 'vouched for a federal agent');
      const boss = P(w, o.boss);
      if (boss) remember(w, boss.id, voucher.id, { kind: 'betrayal', act: 'vouched_for_a_fed', w: 40 });
    }
    addOutfitHeat(o, 12);
  }
  const killed = burned && o && rng.chance(0.12);
  if (killed) {
    const shooter = members(w, o!).filter((m) => m.rank === 'soldier' && !m.inside && m.id !== w.player.charId)[0];
    if (shooter) { murder(c, shooter, agent, {}); ensureLaw(w).fedFocus ??= w.day; addOutfitHeat(o!, 40); return; }
  }
  agent.outfitId = null; agent.rank = 'none'; agent.role = 'agent'; agent.capo = undefined;
  ensureIndex(w).gen++;
  chron(w, {
    kind: 'undercover', head: burned ? 'A federal agent pulled out' : `The man they called ${agent.first} was a federal agent`,
    text: `For ${yearsWord(Math.max(1, Math.round((w.day - inf.since) / YEAR)))} ${nm(agent)} drove, collected and stood at the back of every wake ${o ? `${o.name} went to` : 'in the borough'}. ${burned ? 'When they started looking at him, he was gone the same night.' : `He walked into the courtroom${inv ? '' : ' at the end'} in a grey suit with a badge on his belt.`}${voucher ? ` It was ${nm(voucher)} who had vouched for him.` : ''}`,
    people: [agent.id, ...(voucher ? [voucher.id] : [])], houses: voucher ? [voucher.houseId] : [], weight: burned ? 3 : 5, public: true,
  });
}

/** Each season the outfits look at who they suspect, and some of them act on it. */
export function ratHuntQuarterly(c: Ctx) {
  const { w, rng } = c;
  const law = ensureLaw(w);
  const pl = w.people[w.player.charId];
  for (const k of Object.keys(law.suspicion)) {
    const oid = Number(k);
    const o = w.outfits[oid];
    const map = law.suspicion[oid];
    if (!o || o.dissolved) { delete law.suspicion[oid]; continue; }
    for (const id of Object.keys(map)) { map[Number(id)] *= 0.9; if (map[Number(id)] < 3 || !isAlive(w.people[Number(id)])) delete map[Number(id)]; }
    if (pl && pl.outfitId === oid && pl.rank === 'boss' && !delegated(w, 'law')) continue;
    const boss = P(w, o.boss);
    if (!boss || !isAlive(boss)) continue;
    const top = Object.entries(map).sort((a, b) => b[1] - a[1])[0];
    if (!top) continue;
    const sus = w.people[Number(top[0])];
    const thr = has(boss, 'paranoid') ? 38 : 58;
    if (top[1] < thr || !isAlive(sus) || sus.id === pl?.id || sus.outfitId !== oid || sus.inside) continue;
    if (rng.chance(0.5)) {
      const shooter = members(w, o).filter((m) => (m.rank === 'soldier' || m.rank === 'capo') && !m.inside && m.id !== sus.id && m.id !== pl?.id && m.capo !== sus.id)[0];
      if (shooter) { killedAsRat(c, o.id, sus); murder(c, shooter, sus, {}); noteKilling(w, boss, shooter, sus); }
    } else {
      // sent away instead: to a cousin in Florida, and nobody says his name
      sus.outfitId = null; sus.rank = 'none'; sus.capo = undefined; sus.standing = Math.max(0, sus.standing - 20);
      ensureIndex(w).gen++;
      remember(w, sus.id, boss.id, { kind: 'humiliation', act: 'sent_away', w: 30 });
      delete map[sus.id];
      const inf = activeInformant(w, sus.id);
      if (inf) inf.burned = w.day;
    }
  }
}

/** Keep the books on rat killings: right ones, and the loyal men killed by mistake. */
export function killedAsRat(c: Ctx, oid: number, p: Person) {
  const { w } = c;
  const inf = (w.informants ?? []).find((x) => x.person === p.id && x.outfit === oid);
  if (inf) { w.metrics.ratsKilled++; return; }
  w.metrics.wrongRats++;
  const o = w.outfits[oid];
  if (!o || o.boss === undefined) return;
  for (const m of members(w, o)) if (m.id !== p.id && (m.capo === p.capo || m.capo === p.id)) remember(w, m.id, o.boss, { kind: 'wound', act: 'killed_innocent', w: 14, victim: p.id });
}

// ---------------------------------------------------------------- tests

/** Feed each suspect a different story and see which one comes back. */
export function startTest(c: Ctx, by: Person, ids: number[]): string {
  const { w, rng } = c;
  const law = ensureLaw(w);
  if (by.outfitId === null) return 'You have nobody to test.';
  const stories = rng.shuffle(STORIES.slice());
  const t = { id: nid(w), outfit: by.outfitId, by: by.id, suspects: ids.slice(0, 3).map((id, i) => ({ id, story: stories[i] })), day: w.day, due: w.day + rng.int(30, 70) };
  law.tests.push(t);
  return `You told ${t.suspects.map((s) => `${first(w.people[s.id])} about ${s.story}`).join(', and ')}. Now you wait.`;
}

function resolveTests(c: Ctx) {
  const { w, rng } = c;
  const law = ensureLaw(w);
  for (const t of law.tests) {
    if (t.done || w.day < t.due) continue;
    t.done = true;
    const caught = t.suspects.find((s) => { const inf = activeInformant(w, s.id); return inf && rng.chance(0.8 - skill(w.people[s.id], 'discretion') * 0.02); });
    const by = w.people[t.by];
    if (caught) {
      const p = w.people[caught.id];
      (law.suspicion[t.outfit] ??= {})[p.id] = 100;
      t.result = `It came back: ${caught.story.replace(/^a |^the /, (m) => m)}. ${rng.pick(['Two unmarked cars sat on it all night.', 'A detective asked about it, by name, in a bar the next week.', 'The place was raided, and there was nothing there to find.'])} Only ${nm(p)} had been told that story.`;
      if (by) p.secrets.push({ id: nid(w), kind: 'informant', day: w.day, severity: 3, knownBy: [by.id] });
    } else {
      t.result = 'Nothing came back. Either they are clean, or they are careful.';
      for (const s of t.suspects) if (!activeInformant(w, s.id) && rng.chance(0.15) && by) remember(w, s.id, by.id, { kind: 'betrayal', act: 'was_tested', w: 12 });
    }
    if (by && by.id === w.player.charId) raise(c, 'test_result', { text: t.result });
  }
  if (law.tests.length > 20) law.tests = law.tests.filter((t) => !t.done).concat(law.tests.filter((t) => t.done).slice(-8));
  void age;
}
