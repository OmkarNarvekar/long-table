// The work a war or a crackdown puts on the board: a hit, a fire, the corners to hold, a driver for the shooters,
// the books to move, a witness to talk to, the prosecutor's habits. For a soldier or an associate, this is the war. The rest of each
// one (its words, its odds) is on its sheet in data/crimes/; what is here is the part that needs the war or the crackdown.
import type { Crackdown, Job, Outfit, Person, Venue, War, World } from './types';
import { JOB } from './data/jobs';
import type { Crime } from './data/crimes/kit';
import { chron, ensureIndex, isAlive, isInside, P, remember, skill, type Ctx } from './world';
import { members } from './outfits';
import { first, nm } from './text';
import { failedHit, beating, murder } from './acts';
import { recordLoss, startOp } from './ops';
import { addHeat as hoodHeat } from './street';
import { addEvidence, addOutrage } from './law';
import { caseOf, crackdownOn, feedable, feedRival, witnessesOf } from './crackdown';
import { isHiding } from './war';
import { streetOf } from './jobs';
import { releaseFromPrison } from './prison';

const clamp = (n: number, lo = 0, hi = 100) => Math.max(lo, Math.min(hi, n));
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** The war an outfit is fighting now: the one with the most recent blood, if there are several. */
export function warOf(w: World, oid: number | null | undefined): War | undefined {
  if (oid === null || oid === undefined) return undefined;
  return w.wars.filter((x) => !x.ended && (x.a === oid || x.b === oid)).sort((x, y) => (y.losses.a + y.losses.b) - (x.losses.a + x.losses.b))[0];
}
const enemyOf = (w: World, war: War, oid: number) => w.outfits[war.a === oid ? war.b : war.a];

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

// ---------------------------------------------------------------- what every piece of it has in common

const shut = (w: World, v: Venue) => !!(v.closedUntil && v.closedUntil > w.day);
const placesOf = (w: World, oid: number) => w.venues.filter((v) => v.owner === oid && !shut(w, v));
const booksOf = (w: World, oid: number) => placesOf(w, oid).filter((v) => v.racket);
/** What the family thinks of whoever ran it. */
const esteemer = (w: World, o: Outfit, leader: Person) => {
  const boss = P(w, o.boss);
  return (w0: number, act = 'kicked_up') => { if (boss && isAlive(boss) && boss.id !== leader.id) remember(w, boss.id, leader.id, { kind: 'esteem', act, w: w0 }); };
};
const best = (men: Person[]) => men.sort((a, b) => skill(b, 'nerve') - skill(a, 'nerve'))[0];
const gunOf = (crew: Person[], leader: Person) => crew.find((x) => skill(x, 'nerve') > skill(leader, 'nerve') + 2) ?? leader;

interface Fought {
  c: Ctx; w: World; rng: Ctx['rng']; job: Job; leader: Person; crew: Person[]; o: Outfit; ok: boolean;
  war: War; en: Outfit | undefined; t: Person | undefined; v: Venue | undefined;
  /** Leans on a front, for us. */
  push: (hood: number, n: number) => void; esteem: ReturnType<typeof esteemer>;
}
/** War work: it is there while the war is, and it points at them. `men` picks who it is for, out of all of theirs who can be got at. */
function atWar(def: Crime, part: { men?: (w: World, pool: Person[], war: War) => Person[]; after: (z: Fought) => string }) {
  def.teach({
    live: (w, o) => {
      const war = warOf(w, o.id);
      if (!war) return false;
      const en = enemyOf(w, war, o.id);
      if (!en || en.dissolved) return false;
      if (def.victim === 'enemy_venue') return placesOf(w, en.id).length > 0;
      if (def.victim === 'enemy') return members(w, en).some((m) => !isInside(w, m) && m.rank !== 'boss');
      return true;
    },
    aim: (c, job, leader) => {
      const { w, rng } = c, o = leader.outfitId !== null ? w.outfits[leader.outfitId] : undefined;
      if (!o) return;
      job.target = undefined; job.venue = undefined;
      const war = warOf(w, o.id);
      if (!war) return;
      const en = enemyOf(w, war, o.id);
      const fronts = (war.fronts ?? []).filter((f) => f.ended === undefined);
      const fh = fronts.length ? rng.pick(fronts).hood : en.turf[0] ?? leader.hood;
      job.hood = fh;
      if (def.victim === 'enemy') {
        const all = members(w, en).filter((m) => !isInside(w, m) && m.rank !== 'boss' && m.id !== w.player.charId), pool = part.men ? part.men(w, all, war) : all;
        const local = pool.filter((m) => fronts.some((f) => f.hood === m.hood));
        const t = rng.pick(local.length ? local : pool.length ? pool : members(w, en).filter((m) => m.rank !== 'boss'));
        if (t) { job.target = t.id; job.hood = t.hood; if (t.tier !== 'full') { t.tier = 'full'; ensureIndex(w).full.add(t.id); } }
      } else if (def.victim === 'enemy_venue') {
        const vs = placesOf(w, en.id), near = vs.filter((v) => fronts.some((f) => f.hood === v.hood)), v = rng.pick(near.length ? near : vs);
        if (v) { job.venue = v.id; job.hood = v.hood; }
      } else {
        const ours = w.venues.filter((v) => v.owner === o.id && v.hood === fh);
        if (ours.length) job.venue = rng.pick(ours).id;
      }
    },
    after: ({ c, job, ok }) => {
      const { w, rng } = c, leader = w.people[job.leader], o = job.outfit !== null ? w.outfits[job.outfit] : undefined;
      if (!leader || !o) return '';
      w.metrics.warJobs++;
      const war = warOf(w, o.id);
      if (!war) return '';
      return part.after({
        c, w, rng, job, leader, o, ok, war, en: enemyOf(w, war, o.id), crew: job.crew.map((id) => w.people[id]).filter((x) => isAlive(x)),
        t: P(w, job.target), v: job.venue !== undefined ? w.venues.find((x) => x.id === job.venue) : undefined, esteem: esteemer(w, o, leader),
        push: (hood, n) => { const f = (war.fronts ?? []).find((x) => x.hood === hood && x.ended === undefined); if (f) f.push = (f.push ?? 0) + (war.a === o.id ? n : -n); },
      });
    },
  });
}

interface Squeezed {
  c: Ctx; w: World; rng: Ctx['rng']; job: Job; leader: Person; crew: Person[]; o: Outfit; ok: boolean;
  cd: Crackdown; inv: ReturnType<typeof caseOf>; esteem: ReturnType<typeof esteemer>;
}
/** Work for a crackdown: it is there while the prosecutor is, and `live` says what else it needs. */
function underCrackdown(def: Crime, part: { live?: (w: World, o: Outfit, cd: Crackdown) => boolean; aim?: (c: Ctx, job: Job, o: Outfit, cd: Crackdown, leader: Person) => void; after: (z: Squeezed) => string }) {
  def.teach({
    live: (w, o) => { const cd = crackdownOn(w, o.id); return !!cd && (part.live?.(w, o, cd) ?? true); },
    aim: (c, job, leader) => {
      const o = leader.outfitId !== null ? c.w.outfits[leader.outfitId] : undefined;
      if (!o) return;
      job.target = undefined; job.venue = undefined;
      const cd = crackdownOn(c.w, o.id);
      if (cd) part.aim?.(c, job, o, cd, leader);
    },
    after: ({ c, job, ok }) => {
      const { w, rng } = c, leader = w.people[job.leader], o = job.outfit !== null ? w.outfits[job.outfit] : undefined;
      if (!leader || !o) return '';
      w.metrics.warJobs++;
      const cd = crackdownOn(w, o.id);
      if (!cd) return '';
      return part.after({ c, w, rng, job, leader, o, ok, cd, inv: caseOf(w, cd), crew: job.crew.map((id) => w.people[id]).filter((x) => isAlive(x)), esteem: esteemer(w, o, leader) });
    },
  });
}
/** Where the prosecutor lives. */
const hisStreet = (c: Ctx, job: Job, _o: Outfit, cd: Crackdown) => { const lead = P(c.w, cd.lead); if (lead) job.hood = lead.hood; };

// ---------------------------------------------------------------- and what each piece does

/** Teaches the war crimes the parts of them that need the war. Once, from wire.ts. */
export function teachWarWork() {
  /** Anybody of theirs who does the fighting. */
  const fighters = (_w: World, pool: Person[]) => pool.filter((m) => m.rank === 'soldier' || m.rank === 'capo' || m.rank === 'associate');

  atWar(JOB.war_hit, {
    men: fighters,
    after: ({ c, w, leader, crew, ok, war, t, push, esteem }) => {
    if (!t || !isAlive(t)) return '';
    const gun = gunOf(crew, leader);
    if (ok) {
      murder(c, gun, t, { reason: 'the war', accomplices: crew.filter((x) => x !== gun) });
      recordLoss(w, war.id, t);
      push(t.hood, 12);
      esteem(14, 'stood_by_me');
      return `${nm(t)} is dead. ${gun.id === w.player.charId ? 'You did it yourself' : `${first(gun)} did it`}, and by the morning everybody on the avenue knew whose side ${gun.id === w.player.charId ? 'you were' : (gun.sex === 'm' ? 'he was' : 'she was')} on.`;
    }
    failedHit(c, gun, t);
    return `${nm(t)} is alive, and knows who came for ${t.sex === 'm' ? 'him' : 'her'}.`;
    },
  });

  atWar(JOB.war_burn, {
    after: ({ w, rng, job, o, ok, en, v, push, esteem }) => {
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
    },
  });

  atWar(JOB.war_hold, {
    after: ({ c, w, rng, job, leader, crew, ok, en, v, push }) => {
    if (ok) {
      push(job.hood, 25);
      for (const x of crew) remember(w, x.id, leader.id, { kind: 'bond', act: 'held_the_line', w: 8 });
      return `By the end of the month ${en?.name ?? 'they'} had stopped walking their men down ${v?.street ?? streetOf(w, job.hood)}.`;
    }
    const enemyMen = en ? members(w, en).filter((m) => !isInside(w, m) && m.id !== w.player.charId) : [];
    const victim = crew.length ? rng.pick(crew) : undefined;
    if (victim && enemyMen.length && victim.id !== w.player.charId) beating(c, rng.pick(enemyMen), victim);
    push(job.hood, -8);
    return victim ? `${first(victim)} ended the night in the hospital, and ${en?.name ?? 'they'} still walk the street.` : '';
    },
  });

  atWar(JOB.war_drive, {
    after: ({ c, w, rng, leader, o, ok, war, en, esteem }) => {
    if (!ok) return '';
    const op = w.ops.find((x) => !x.done && x.outfit === o.id && x.war === war.id && x.kind === 'hit');
    if (op) op.progress += 60;
    else if (en) {
      const shooter = best(members(w, o).filter((m) => m.rank === 'soldier' && !isInside(w, m) && m.id !== w.player.charId));
      const targets = members(w, en).filter((m) => (m.rank === 'soldier' || m.rank === 'capo') && !isInside(w, m));
      if (shooter && targets.length) { const op2 = startOp(c, o, 'hit', shooter, { target: rng.pick(targets).id, war: war.id }); if (op2) op2.progress = 60; }
    }
    esteem(10, 'drove_for_me');
    return `The shooters came back, and so did ${leader.id === w.player.charId ? 'you' : first(leader)}.`;
    },
  });

  atWar(JOB.war_snatch, {
    men: (w, pool) => { const bag = pool.filter((m) => w.venues.some((v) => v.manager === m.id)); return bag.length ? bag : pool; },
    after: ({ w, job, leader, o, ok, en, t, esteem }) => {
    if (!ok || !en) return '';
    const lost = Math.min(Math.max(0, en.cash), job.take ?? 0);
    en.cash -= lost;
    (en.grudges ??= {})[o.id] = (en.grudges[o.id] ?? 0) + 15;
    if (t && isAlive(t)) remember(w, t.id, leader.id, { kind: 'humiliation', act: 'took_venue', w: 14 });
    esteem(8);
    return `${cap(en.name)} will be short this month, and will know why.`;
    },
  });

  atWar(JOB.war_find, {
    men: (w, pool, war) => {
      const hid = pool.filter((m) => isHiding(w, m) && !(war.found ?? []).includes(m.id));
      return hid.length ? hid : pool.filter((m) => m.rank === 'capo' || m.rank === 'underboss' || m.rank === 'consigliere');
    },
    after: ({ c, w, o, ok, war, t, esteem }) => {
    if (!ok || !t || !isAlive(t)) return '';
    if (!(war.found ??= []).includes(t.id)) war.found.push(t.id);
    w.metrics.found++;
    esteem(12);
    if (!w.ops.some((x) => !x.done && x.target === t.id && x.outfit === o.id)) {
      const shooter = best(members(w, o).filter((m) => (m.rank === 'soldier' || m.rank === 'capo') && !isInside(w, m) && m.id !== w.player.charId));
      if (shooter) { const op = startOp(c, o, 'hit', shooter, { target: t.id, war: war.id }); if (op) op.progress = 55; }
    }
    return `The family knows where ${nm(t)} sleeps now. The capo said thank you, and then he made a telephone call.`;
    },
  });

  underCrackdown(JOB.cd_books, {
    live: (w, o) => booksOf(w, o.id).length > 0,
    aim: (c, job, o, _cd, leader) => {
      const vs = booksOf(c.w, o.id), mine = vs.filter((v) => v.manager === leader.id), v = c.rng.pick(mine.length ? mine : vs);
      if (v) { job.venue = v.id; job.hood = v.hood; }
    },
    after: ({ w, rng, job, leader, o, ok, cd, inv, esteem }) => {
    if (!ok) { if (inv && inv.phase !== 'closed') addEvidence(inv, 'financial', leader.id, rng.int(4, 8), w.day, job.approach === 'trunk' ? 'ledgers found in the trunk of a car' : 'ledgers found in the raid'); cd.will = clamp(cd.will + 3); const whose = leader.id === w.player.charId ? 'your' : `${first(leader)}'s`; return job.approach === 'trunk' ? `The task force found the ledgers anyway, and ${whose} name in the trunk with them.` : `The task force found the ledgers anyway, with ${whose} name in the margin.`; }
    let n = 0;
    if (inv) for (const e of inv.evidence) if (!e.lost && (e.kind === 'financial' || e.kind === 'physical') && n < 2) { e.lost = true; e.what += ' (the books went missing)'; n++; }
    cd.warned ??= {};
    for (const v of w.venues) if (v.owner === o.id && v.hood === job.hood) cd.warned[v.id] = w.day + 60;
    esteem(8);
    return 'When the task force came, there was nothing to find but coffee cups.';
    },
  });

  underCrackdown(JOB.cd_witness, {
    live: (w, _o, cd) => witnessesOf(w, cd).length > 0,
    aim: (c, job, _o, cd) => { const t = c.rng.pick(witnessesOf(c.w, cd)); if (t) { job.target = t.id; job.hood = t.hood; } },
    after: ({ c, w, rng, job, leader, crew, o, ok, cd, inv, esteem }) => {
    const t = P(w, job.target);
    if (!t || !isAlive(t) || !inv) return '';
    if (!ok) { cd.will = clamp(cd.will + 6); addEvidence(inv, 'witness', leader.id, rng.int(4, 8), w.day, `${nm(t)}, who says ${leader.sex === 'm' ? 'he' : 'she'} was threatened`, t.id); return `${nm(t)} told the grand jury about the visit, too.`; }
    for (const e of inv.evidence) if (e.source === t.id && !e.lost) { e.lost = true; e.what += ' (the witness stopped remembering)'; }
    if (job.approach === 'gone') {
      const gun = gunOf(crew, leader);
      murder(c, gun, t, { reason: 'the witness' });
      addOutrage(w, 8, o.id);
      cd.will = clamp(cd.will + 8);
      esteem(12);
      return `${nm(t)} will not testify. The papers will make sure everybody knows why.`;
    }
    remember(w, t.id, leader.id, { kind: 'dread', act: 'threatened', w: 26 });
    esteem(10);
    return `${nm(t)} told the grand jury ${t.sex === 'm' ? 'he' : 'she'} could not be sure of anything any more.`;
    },
  });

  underCrackdown(JOB.cd_tail, {
    live: (_w, _o, cd) => cd.routine !== true && cd.struck === undefined,
    aim: hisStreet,
    after: ({ w, ok, cd, esteem }) => {
    if (!ok) { cd.will = clamp(cd.will + 3); return 'The task force noticed. It made the papers: the family is following the prosecutor.'; }
    cd.routine = true;
    esteem(14);
    const lead = P(w, cd.lead);
    return lead ? `${nm(lead)} walks to the subway at a quarter to seven every morning, alone, and has refused a bodyguard twice. The boss listened to all of it and said nothing.` : '';
    },
  });

  underCrackdown(JOB.cd_story, {
    aim: hisStreet,
    after: ({ w, o, ok, cd, esteem }) => {
    if (!ok) { cd.will = clamp(cd.will + 5); addOutrage(w, 3, o.id); return 'The columnist printed it, and then printed who had given it to him.'; }
    cd.will = clamp(cd.will - 12);
    esteem(8);
    return 'The column ran on a Sunday. By Wednesday the council was asking what the inquiry had cost.';
    },
  });

  underCrackdown(JOB.cd_plant, {
    live: (w, o) => feedable(w, o).some((x) => x.kind !== 'family' && w.venues.some((v) => v.owner === x.id)),
    aim: (c, job, o) => {
      for (const r of feedable(c.w, o).filter((x) => x.kind !== 'family')) {
        const vs = placesOf(c.w, r.id);
        if (vs.length) { const v = c.rng.pick(vs); job.venue = v.id; job.hood = v.hood; break; }
      }
    },
    after: ({ c, w, job, leader, o, ok, cd, esteem }) => {
    const v = job.venue !== undefined ? w.venues.find((x) => x.id === job.venue) : undefined;
    const rival = v?.owner !== undefined ? w.outfits[v.owner] : undefined;
    if (!ok || !rival) return '';
    esteem(12);
    return feedRival(c, cd, o, rival, leader, true);
    },
  });

  underCrackdown(JOB.cd_bail, {
    live: (w, o) => members(w, o).some((m) => m.inside?.pretrial),
    after: ({ c, w, o, ok, esteem }) => {
    if (!ok) return '';
    const held = members(w, o).filter((m) => m.inside?.pretrial && m.id !== w.player.charId).slice(0, 2);
    for (const m of held) releaseFromPrison(c, m, 'bail');
    esteem(10);
    return held.length ? `${held.map((m) => first(m)).join(' and ')} walked out of Halloran on bail.` : '';
    },
  });
}
