// The work a war or a crackdown puts on the board: a hit, a fire, the corners to hold, a driver for the shooters,
// the books to move, a witness to talk to, the prosecutor's habits. For a soldier or an associate, this is the war.
import type { Job, Outfit, Person, War, World } from './types';
import { JOB, type JobDef } from './data/jobs';
import { chron, ensureIndex, has, isAlive, isInside, P, remember, skill, type Ctx } from './world';
import { members } from './outfits';
import { first, nm } from './text';
import { failedHit, beating, murder } from './acts';
import { recordLoss, startOp } from './ops';
import { addHeat as hoodHeat } from './street';
import { addEvidence, addOutrage } from './law';
import { caseOf, crackdownOn, feedable, feedRival, witnessesOf } from './crackdown';
import { isHiding } from './war';
import { releaseFromPrison } from './prison';

const clamp = (n: number, lo = 0, hi = 100) => Math.max(lo, Math.min(hi, n));
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** The war an outfit is fighting now: the one with the most recent blood, if there are several. */
export function warOf(w: World, oid: number | null | undefined): War | undefined {
  if (oid === null || oid === undefined) return undefined;
  return w.wars.filter((x) => !x.ended && (x.a === oid || x.b === oid)).sort((x, y) => (y.losses.a + y.losses.b) - (x.losses.a + x.losses.b))[0];
}
const enemyOf = (w: World, war: War, oid: number) => w.outfits[war.a === oid ? war.b : war.a];

/** Can this piece of war work be done for this outfit, now? */
export function warLive(w: World, o: Outfit | undefined, def: JobDef): boolean {
  if (!o || !def.war) return false;
  if (def.war === 'war') {
    const war = warOf(w, o.id);
    if (!war) return false;
    const en = enemyOf(w, war, o.id);
    if (!en || en.dissolved) return false;
    if (def.victim === 'enemy_venue') return w.venues.some((v) => v.owner === en.id && !(v.closedUntil && v.closedUntil > w.day));
    if (def.victim === 'enemy') return members(w, en).some((m) => !isInside(w, m) && m.rank !== 'boss');
    return true;
  }
  const cd = crackdownOn(w, o.id);
  if (!cd) return false;
  if (def.key === 'cd_witness') return witnessesOf(w, cd).length > 0;
  if (def.key === 'cd_plant') return feedable(w, o).some((x) => x.kind !== 'family' && w.venues.some((v) => v.owner === x.id));
  if (def.key === 'cd_tail') return cd.routine !== true && cd.struck === undefined;
  if (def.key === 'cd_bail') return members(w, o).some((m) => m.inside?.pretrial);
  if (def.key === 'cd_books') return w.venues.some((v) => v.owner === o.id && v.racket && !(v.closedUntil && v.closedUntil > w.day));
  return true;
}

/** Point a piece of war work at somebody: a man of theirs, a place of theirs, a witness, the prosecutor. */
export function warTarget(c: Ctx, job: Job, def: JobDef, leader: Person) {
  const { w, rng } = c;
  const o = leader.outfitId !== null ? w.outfits[leader.outfitId] : undefined;
  if (!o) return;
  job.target = undefined; job.venue = undefined;
  if (def.war === 'war') {
    const war = warOf(w, o.id);
    if (!war) return;
    const en = enemyOf(w, war, o.id);
    const fronts = (war.fronts ?? []).filter((f) => f.ended === undefined);
    const fh = fronts.length ? rng.pick(fronts).hood : en.turf[0] ?? leader.hood;
    job.hood = fh;
    if (def.victim === 'enemy') {
      let pool = members(w, en).filter((m) => !isInside(w, m) && m.rank !== 'boss' && m.id !== w.player.charId);
      if (def.key === 'war_find') { const hid = pool.filter((m) => isHiding(w, m) && !(war.found ?? []).includes(m.id)); pool = hid.length ? hid : pool.filter((m) => m.rank === 'capo' || m.rank === 'underboss' || m.rank === 'consigliere'); }
      else if (def.key === 'war_snatch') { const bag = pool.filter((m) => w.venues.some((v) => v.manager === m.id)); pool = bag.length ? bag : pool; }
      else pool = pool.filter((m) => m.rank === 'soldier' || m.rank === 'capo' || m.rank === 'associate');
      const local = pool.filter((m) => fronts.some((f) => f.hood === m.hood));
      const t = rng.pick(local.length ? local : pool.length ? pool : members(w, en).filter((m) => m.rank !== 'boss'));
      if (t) { job.target = t.id; job.hood = t.hood; if (t.tier !== 'full') { t.tier = 'full'; ensureIndex(w).full.add(t.id); } }
    } else if (def.victim === 'enemy_venue') {
      const vs = w.venues.filter((v) => v.owner === en.id && !(v.closedUntil && v.closedUntil > w.day));
      const near = vs.filter((v) => fronts.some((f) => f.hood === v.hood));
      const v = rng.pick(near.length ? near : vs);
      if (v) { job.venue = v.id; job.hood = v.hood; }
    } else {
      const ours = w.venues.filter((v) => v.owner === o.id && v.hood === fh);
      if (ours.length) job.venue = rng.pick(ours).id;
    }
    return;
  }
  const cd = crackdownOn(w, o.id);
  if (!cd) return;
  if (def.key === 'cd_witness') {
    const t = rng.pick(witnessesOf(w, cd));
    if (t) { job.target = t.id; job.hood = t.hood; }
  } else if (def.key === 'cd_plant') {
    const rivals = feedable(w, o).filter((x) => x.kind !== 'family');
    for (const r of rivals) {
      const vs = w.venues.filter((v) => v.owner === r.id && !(v.closedUntil && v.closedUntil > w.day));
      if (vs.length) { const v = rng.pick(vs); job.venue = v.id; job.hood = v.hood; break; }
    }
  } else if (def.key === 'cd_tail' || def.key === 'cd_story') {
    const lead = P(w, cd.lead);
    if (lead) job.hood = lead.hood;
  } else if (def.key === 'cd_books') {
    const vs = w.venues.filter((v) => v.owner === o.id && v.racket && !(v.closedUntil && v.closedUntil > w.day));
    const mine = vs.filter((v) => v.manager === leader.id);
    const v = rng.pick(mine.length ? mine : vs);
    if (v) { job.venue = v.id; job.hood = v.hood; }
  }
}

/** Who {rival} means in a blurb. */
export function jobRival(w: World, job: Job): string {
  const def = JOB[job.def];
  if (def?.war === 'war' && job.outfit !== null) { const war = warOf(w, job.outfit); if (war) return enemyOf(w, war, job.outfit)?.name ?? 'the other side'; }
  const v = job.venue !== undefined ? w.venues.find((x) => x.id === job.venue) : undefined;
  if (v && v.owner !== undefined && v.owner !== job.outfit) return w.outfits[v.owner]?.name ?? 'another outfit';
  return 'another outfit';
}
/** Who {lead} means: the named man running the crackdown. */
export function jobLead(w: World, job: Job): string {
  const cd = crackdownOn(w, job.outfit);
  const lead = cd ? P(w, cd.lead) : undefined;
  return lead ? `${cd!.leadTitle} ${nm(lead)}` : 'the special prosecutor';
}

/** What a finished piece of war work does to the war. Returns a sentence for the story, or nothing. */
export function warJob(c: Ctx, job: Job, def: JobDef, ok: boolean): string {
  const { w, rng } = c;
  const leader = w.people[job.leader];
  const o = job.outfit !== null ? w.outfits[job.outfit] : undefined;
  if (!leader || !o) return '';
  const crew = job.crew.map((id) => w.people[id]).filter((x) => isAlive(x));
  const boss = P(w, o.boss);
  const esteem = (w0: number, act = 'kicked_up') => { if (boss && isAlive(boss) && boss.id !== leader.id) remember(w, boss.id, leader.id, { kind: 'esteem', act, w: w0 }); };
  w.metrics.warJobs++;
  if (def.war === 'war') {
    const war = warOf(w, o.id);
    if (!war) return '';
    const en = enemyOf(w, war, o.id);
    const push = (hood: number, n: number) => { const f = (war.fronts ?? []).find((x) => x.hood === hood && x.ended === undefined); if (f) f.push = (f.push ?? 0) + (war.a === o.id ? n : -n); };
    const t = P(w, job.target);
    const v = job.venue !== undefined ? w.venues.find((x) => x.id === job.venue) : undefined;
    switch (def.key) {
      case 'war_hit': {
        if (!t || !isAlive(t)) return '';
        const gun = crew.find((x) => skill(x, 'nerve') > skill(leader, 'nerve') + 2) ?? leader;
        if (ok) {
          murder(c, gun, t, { reason: 'the war', accomplices: crew.filter((x) => x !== gun) });
          recordLoss(w, war.id, t);
          push(t.hood, 12);
          esteem(14, 'stood_by_me');
          return `${nm(t)} is dead. ${gun.id === w.player.charId ? 'You did it yourself' : `${first(gun)} did it`}, and by the morning everybody on the avenue knew whose side ${gun.id === w.player.charId ? 'you were' : (gun.sex === 'm' ? 'he was' : 'she was')} on.`;
        }
        failedHit(c, gun, t);
        return `${nm(t)} is alive, and knows who came for ${t.sex === 'm' ? 'him' : 'her'}.`;
      }
      case 'war_burn': {
        if (!v || !ok) return '';
        const bomb = job.approach === 'bomb', windows = job.approach === 'windows';
        v.closedUntil = Math.max(v.closedUntil ?? 0, w.day + (windows ? rng.int(10, 30) : rng.int(120, 240)));
        if (!windows) { v.stash = 0; v.tier = Math.max(1, v.tier - (bomb ? 1 : 0)); }
        hoodHeat(w, v.hood, windows ? 5 : bomb ? 30 : 18);
        if (en) (en.grudges ??= {})[o.id] = (en.grudges[o.id] ?? 0) + (windows ? 6 : 14);
        push(v.hood, windows ? 8 : 15);
        esteem(8);
        if (bomb) chron(w, { kind: 'bombing', head: `Explosion on ${v.street}`, text: `At ten past four in the morning ${v.name} on ${v.street} came apart. Everybody on the block knew whose it was, and who would have wanted it.`, people: [], houses: [], weight: 3, public: true });
        return windows ? `${cap(v.name)} will open again next week, with new glass and a better understanding.` : `${cap(v.name)} is closed for a long time.`;
      }
      case 'war_hold': {
        if (ok) {
          push(job.hood, 25);
          for (const x of crew) remember(w, x.id, leader.id, { kind: 'bond', act: 'held_the_line', w: 8 });
          return `By the end of the month ${en?.name ?? 'they'} had stopped walking their men down ${w.venues.find((q) => q.hood === job.hood)?.street ?? 'the avenue'}.`;
        }
        const enemyMen = en ? members(w, en).filter((m) => !isInside(w, m) && m.id !== w.player.charId) : [];
        const victim = crew.length ? rng.pick(crew) : undefined;
        if (victim && enemyMen.length && victim.id !== w.player.charId) beating(c, rng.pick(enemyMen), victim);
        push(job.hood, -8);
        return victim ? `${first(victim)} ended the night in the hospital, and ${en?.name ?? 'they'} still walk the street.` : '';
      }
      case 'war_drive': {
        if (!ok) return '';
        const op = w.ops.find((x) => !x.done && x.outfit === o.id && x.war === war.id && x.kind === 'hit');
        if (op) op.progress += 60;
        else if (en) {
          const shooter = members(w, o).filter((m) => m.rank === 'soldier' && !isInside(w, m) && m.id !== w.player.charId).sort((a, b) => skill(b, 'nerve') - skill(a, 'nerve'))[0];
          const targets = members(w, en).filter((m) => (m.rank === 'soldier' || m.rank === 'capo') && !isInside(w, m));
          if (shooter && targets.length) { const op2 = startOp(c, o, 'hit', shooter, { target: rng.pick(targets).id, war: war.id }); if (op2) op2.progress = 60; }
        }
        esteem(10, 'drove_for_me');
        return 'The shooters came back, and so did you.';
      }
      case 'war_snatch': {
        if (!ok || !en) return '';
        const lost = Math.min(Math.max(0, en.cash), job.take ?? 0);
        en.cash -= lost;
        (en.grudges ??= {})[o.id] = (en.grudges[o.id] ?? 0) + 15;
        if (t && isAlive(t)) remember(w, t.id, leader.id, { kind: 'humiliation', act: 'took_venue', w: 14 });
        esteem(8);
        return `${cap(en.name)} will be short this month, and will know why.`;
      }
      case 'war_find': {
        if (!ok || !t || !isAlive(t)) return '';
        if (!(war.found ??= []).includes(t.id)) war.found.push(t.id);
        w.metrics.found++;
        esteem(12);
        if (!w.ops.some((x) => !x.done && x.target === t.id && x.outfit === o.id)) {
          const shooter = members(w, o).filter((m) => (m.rank === 'soldier' || m.rank === 'capo') && !isInside(w, m) && m.id !== w.player.charId).sort((a, b) => skill(b, 'nerve') - skill(a, 'nerve'))[0];
          if (shooter) { const op = startOp(c, o, 'hit', shooter, { target: t.id, war: war.id }); if (op) op.progress = 55; }
        }
        return `The family knows where ${nm(t)} sleeps now. The capo said thank you, and then he made a telephone call.`;
      }
    }
    return '';
  }
  const cd = crackdownOn(w, o.id);
  if (!cd) return '';
  const inv = caseOf(w, cd);
  switch (def.key) {
    case 'cd_books': {
      if (!ok) { if (inv && inv.phase !== 'closed') addEvidence(inv, 'financial', leader.id, rng.int(4, 8), w.day, 'ledgers found in the trunk of a car'); cd.will = clamp(cd.will + 3); return 'The task force found the ledgers anyway, and your name in the trunk with them.'; }
      let n = 0;
      if (inv) for (const e of inv.evidence) if (!e.lost && (e.kind === 'financial' || e.kind === 'physical') && n < 2) { e.lost = true; e.what += ' (the books went missing)'; n++; }
      cd.warned ??= {};
      for (const v of w.venues) if (v.owner === o.id && v.hood === job.hood) cd.warned[v.id] = w.day + 60;
      esteem(8);
      return 'When the task force came, there was nothing to find but coffee cups.';
    }
    case 'cd_witness': {
      const t = P(w, job.target);
      if (!t || !isAlive(t) || !inv) return '';
      if (!ok) { cd.will = clamp(cd.will + 6); addEvidence(inv, 'witness', leader.id, rng.int(4, 8), w.day, `${nm(t)}, who says ${leader.sex === 'm' ? 'he' : 'she'} was threatened`, t.id); return `${nm(t)} told the grand jury about the visit, too.`; }
      for (const e of inv.evidence) if (e.source === t.id && !e.lost) { e.lost = true; e.what += ' (the witness stopped remembering)'; }
      if (job.approach === 'gone') {
        const gun = crew.find((x) => skill(x, 'nerve') > skill(leader, 'nerve') + 2) ?? leader;
        murder(c, gun, t, { reason: 'the witness' });
        addOutrage(w, 8, o.id);
        cd.will = clamp(cd.will + 8);
        esteem(12);
        return `${nm(t)} will not testify. The papers will make sure everybody knows why.`;
      }
      remember(w, t.id, leader.id, { kind: 'dread', act: 'threatened', w: 26 });
      esteem(10);
      return `${nm(t)} told the grand jury ${t.sex === 'm' ? 'he' : 'she'} could not be sure of anything any more.`;
    }
    case 'cd_tail': {
      if (!ok) { cd.will = clamp(cd.will + 3); return 'The task force noticed. It made the papers: the family is following the prosecutor.'; }
      cd.routine = true;
      esteem(14);
      const lead = P(w, cd.lead);
      return lead ? `${nm(lead)} walks to the subway at a quarter to seven every morning, alone, and has refused a bodyguard twice. The boss listened to all of it and said nothing.` : '';
    }
    case 'cd_story': {
      if (!ok) { cd.will = clamp(cd.will + 5); addOutrage(w, 3, o.id); return 'The columnist printed it, and then printed who had given it to him.'; }
      cd.will = clamp(cd.will - 12);
      esteem(8);
      return 'The column ran on a Sunday. By Wednesday the council was asking what the inquiry had cost.';
    }
    case 'cd_plant': {
      const v = job.venue !== undefined ? w.venues.find((x) => x.id === job.venue) : undefined;
      const rival = v?.owner !== undefined ? w.outfits[v.owner] : undefined;
      if (!ok || !rival) return '';
      esteem(12);
      return feedRival(c, cd, o, rival, leader, true);
    }
    case 'cd_bail': {
      if (!ok) return '';
      const held = members(w, o).filter((m) => m.inside?.pretrial && m.id !== w.player.charId).slice(0, 2);
      for (const m of held) releaseFromPrison(c, m, 'bail');
      esteem(10);
      return held.length ? `${held.map((m) => first(m)).join(' and ')} walked out of Halloran on bail.` : '';
    }
  }
  void has;
  return '';
}
