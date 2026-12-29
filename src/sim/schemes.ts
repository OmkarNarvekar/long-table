// Schemes take time, can be discovered, and leak through the people involved.
import type { Person, Scheme, SchemeKind, World } from './types';
import { age, ensureIndex, getRel, has, hatred, isAlive, loyalty, nid, P, remember, skill, type Ctx } from './world';
import { beating, failedHit, murder, plotDiscovered, revealSecret, startAffair, warn, slap, addSecret } from './acts';
import { owedBy, settleFavour, decideCallIn, holderOf, grantFavour } from './favours';
import { raise } from './events';
import { nm, first, he, his, him, He, theirs } from './text';
import { jail } from './prison';
import { addHeat, addOutrage } from './law';
import { cover } from './seats';
import { closeKin, chron } from './world';
import { addHeat as hoodHeat } from './street';
const capFirst = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

export function activeScheme(w: World, owner: number): Scheme | undefined { return w.schemes.find((s) => !s.done && s.owner === owner); }
/** Is he close enough to the man to know where he will be, and to be let in? */
export function nearHim(w: World, a: Person, t: Person): boolean {
  return a.houseId === t.houseId || a.spouse === t.id || a.capo === t.id || t.capo === a.id || (a.capo !== undefined && a.capo === t.capo) || !!a.friends?.includes(t.id);
}
/** What the chances of a killing are, as it stands: nerve against nerve, how many are in it, and whether one of them is close to him. */
export function killOdds(w: World, s: Scheme): number {
  const owner = w.people[s.owner], target = w.people[s.target];
  const acc = s.accomplices.map((id) => w.people[id]).filter(isAlive);
  const n = 0.6 + (skill(owner, 'nerve') - skill(target, 'nerve')) * 0.015 + acc.length * 0.07 - (has(target, 'paranoid') ? 0.1 : 0) + (s.how === 'lure' ? 0.25 : 0) + (acc.some((a) => nearHim(w, a, target)) ? 0.1 : 0)
    - Math.max(0, 100 - s.progress) * 0.005;
  return Math.max(0.1, Math.min(0.95, n));
}
export function schemesAgainst(w: World, target: number): Scheme[] { return w.schemes.filter((s) => !s.done && s.target === target); }

/** Starting a scheme means asking people to help, and every one of them is a leak. */
export function startScheme(c: Ctx, kind: SchemeKind, owner: Person, target: Person, reason: string, opts: { accomplices?: Person[]; noRecruit?: boolean } = {}): Scheme {
  const { w } = c;
  const s: Scheme = { id: nid(w), kind, owner: owner.id, target: target.id, accomplices: [], progress: 0, started: w.day, reason };
  w.schemes.push(s);
  if (opts.accomplices) s.accomplices = opts.accomplices.map((a) => a.id);
  else if (!opts.noRecruit && (kind === 'murder' || kind === 'beating')) recruit(c, s, owner, target);
  return s;
}

function recruit(c: Ctx, s: Scheme, owner: Person, target: Person) {
  const { w, rng } = c;
  const idx = ensureIndex(w);
  const bs = idx.relsBy.get(owner.id);
  if (!bs) return;
  const want = s.kind === 'murder' ? rng.int(1, 2) : rng.int(0, 1);
  const cands: { p: Person; score: number; favour?: number }[] = [];
  for (const b of bs) {
    if (!idx.alive.has(b) || b === target.id) continue;
    const q = w.people[b];
    if (q.sex !== 'm' || age(w, q) < 17 || q.tier !== 'full') continue;
    const r = getRel(w, owner.id, b)!;
    if (r.f.trust < 5) continue;
    const lo = loyalty(w, b, owner.id);
    const owes = owedBy(w, owner.houseId, q.houseId)[0];
    const score = lo + skill(q, 'nerve') * 2 + (owes ? 30 : 0) + hatred(w, b, target.id) * 0.8 - loyalty(w, b, target.id) * 0.5;
    cands.push({ p: q, score, favour: owes?.id });
  }
  cands.sort((a, b) => b.score - a.score);
  for (const cand of cands.slice(0, want + 2)) {
    if (s.accomplices.length >= want) break;
    // the player is asked, not drafted
    if (cand.p.id === w.player.charId) { raise(c, 'asked_to_join', { owner: owner.id, target: target.id, scheme: s.id, favour: cand.favour ?? -1 }); continue; }
    let yes = cand.score + rng.gauss() * 10 > 25;
    if (cand.favour !== undefined) {
      const f = w.favours.find((x) => x.id === cand.favour)!;
      yes = decideCallIn(c, f, cand.p, owner, s.kind === 'murder' ? 30 : 10);
      settleFavour(c, f, yes, cand.p, owner);
    }
    if (yes) s.accomplices.push(cand.p.id);
    else remember(w, owner.id, cand.p.id, { kind: 'slight', act: 'refused_favour', w: 6 });
  }
}

/** Monthly progress, leaks and outcomes. */
export function tickSchemes(c: Ctx) {
  const { w, rng } = c;
  for (const s of w.schemes) {
    if (s.done) continue;
    const owner = P(w, s.owner), target = P(w, s.target);
    if (!isAlive(owner) || !isAlive(target)) { s.done = true; continue; }
    if (owner.id === w.player.charId && s.progress >= 100) continue; // the player pulls the trigger
    const acc = s.accomplices.map((id) => w.people[id]).filter(isAlive);
    const sk = s.kind === 'murder' || s.kind === 'beating' || s.kind === 'torch' ? skill(owner, 'nerve') : s.kind === 'seduce' ? skill(owner, 'presence') : skill(owner, 'cunning');
    // a seat is not taken by waiting: what counts is who has said yes (talk/plots.ts), and it can still get out
    if (s.kind !== 'oust') s.progress += 6 + sk * 0.9 + acc.length * 4 + rng.int(0, 6) - (has(target, 'paranoid') ? 4 : 0);
    // somebody who was asked and said no knows all about it
    for (const id of s.knew ?? []) {
      const a = P(w, id);
      if (!isAlive(a) || !rng.chance(loyalty(w, a.id, target.id) > loyalty(w, a.id, owner.id) + 10 ? 0.1 : 0.004 + (10 - skill(a, 'discretion')) * 0.0015)) continue;
      s.done = true; s.exposed = true; w.metrics.schemesExposed++;
      warn(c, a, target, owner);
      if (owner.id === w.player.charId) raise(c, 'plot_betrayed', { informer: a.id, target: target.id });
      break;
    }
    if (s.done) continue;
    // leaks: an accomplice who loves the target more than the plotter
    for (const a of acc) {
      const toT = loyalty(w, a.id, target.id), toO = loyalty(w, a.id, owner.id);
      const leak = toT > toO + 10 ? 0.12 : 0.006 + (10 - skill(a, 'discretion')) * 0.002;
      if (rng.chance(leak)) {
        s.done = true; s.exposed = true; w.metrics.schemesExposed++;
        warn(c, a, target, owner);
        remember(w, owner.id, a.id, { kind: 'betrayal', act: 'gave_up_plot', w: 50 });
        if (target.id === w.player.charId) raise(c, 'warned_of_plot', { plotter: owner.id, informer: a.id });
        else if (owner.id === w.player.charId) raise(c, 'plot_betrayed', { informer: a.id, target: target.id });
        break;
      }
    }
    if (s.done) continue;
    // the target notices
    const notice = 0.01 + skill(target, 'cunning') * 0.0025 + (has(target, 'paranoid') ? 0.02 : 0) - skill(owner, 'discretion') * 0.0015;
    if (s.kind !== 'seduce' && rng.chance(Math.max(0.002, notice))) {
      s.done = true; s.exposed = true; w.metrics.schemesExposed++;
      plotDiscovered(c, target, owner);
      if (owner.id === w.player.charId) raise(c, 'plot_seen', { target: target.id });
      continue;
    }
    if (s.kind !== 'oust' && s.progress >= 100) {
      if (owner.id === w.player.charId) { raise(c, 'scheme_ready', { scheme: s.id }); continue; }
      executeScheme(c, s);
    }
  }
  w.schemes = w.schemes.filter((s) => !s.done || w.day - s.started < 400);
}

export function executeScheme(c: Ctx, s: Scheme): string | void {
  const { w, rng } = c;
  const owner = P(w, s.owner)!, target = P(w, s.target)!;
  s.done = true;
  if (!isAlive(owner) || !isAlive(target)) return;
  const acc = s.accomplices.map((id) => w.people[id]).filter(isAlive);
  switch (s.kind) {
    case 'murder': {
      const lure = s.how === 'lure';
      if (target.cheat?.immortal || !rng.chance(killOdds(w, s))) { failedHit(c, owner, target); return lure ? `${first(target)} sat down to dinner, saw something in your face, and was out through the kitchen before the veal came.` : undefined; }
      murder(c, owner, target, { accomplices: acc, reason: s.reason, place: lure ? 'at a dinner table' : undefined });
      if (lure) {
        // a guest killed at your table: the worst kind of name, if it is ever known
        owner.rep.honour = Math.max(-100, owner.rep.honour - 10);
        for (const k of closeKin(w, target)) if (isAlive(k) && rng.chance(0.35)) remember(w, k.id, owner.id, { kind: 'betrayal', act: 'lured', w: 40, victim: target.id });
        return `${first(target)} came to dinner because ${he(target)} trusted you. ${He(target)} did not finish the wine.`;
      }
      break;
    }
    case 'smear': {
      const land = rng.chance(Math.max(0.15, Math.min(0.9, 0.42 + skill(owner, 'cunning') * 0.025 - (target.standing > 60 ? 0.12 : 0))));
      const traced = rng.chance(Math.max(0.04, 0.28 - skill(owner, 'discretion') * 0.015 + (land ? 0 : 0.2)));
      const hood = w.hoods[target.hood]?.name ?? 'the neighbourhood';
      if (land) {
        target.standing = Math.max(0, target.standing - rng.int(6, 12));
        target.rep.honour = Math.max(-100, target.rep.honour - 6);
        const boss = target.outfitId !== null ? P(w, w.outfits[target.outfitId]?.boss) : undefined;
        if (boss && boss.id !== target.id) remember(w, boss.id, target.id, { kind: 'slight', act: 'smeared', w: 8 });
      }
      if (traced) { remember(w, target.id, owner.id, { kind: 'wound', act: 'smeared', w: 22 }); owner.standing = Math.max(0, owner.standing - 3); }
      return land ? (traced ? `The story about ${nm(target)} went round ${hood}, and your name went round with it.` : `By the end of the month nobody on ${hood} would sit with ${nm(target)}. Nobody knows where the story started.`)
        : (traced ? `Nobody believed it, and ${first(target)} found out who started it.` : 'The story did not take. People shrugged and talked about the ball game.');
    }
    case 'frame': {
      const o = owner.outfitId !== null ? w.outfits[owner.outfitId] : undefined;
      const cover2 = target.outfitId !== null ? cover(w, target.outfitId, ['captain', 'detectives', 'da']) : 0;
      const ours = o ? cover(w, o.id, ['captain', 'detectives']) : 0;
      const odds = 0.35 + skill(owner, 'cunning') * 0.025 + ours * 0.35 - cover2 * 0.4;
      if (rng.chance(Math.max(0.08, Math.min(0.9, odds)))) {
        w.metrics.framed++;
        const years = target.outfitId !== null ? rng.int(2, 6) : rng.int(1, 4);
        addHeat(target, 25);
        jail(c, target, years, rng.pick(['possession of an unlicensed pistol', 'receiving stolen goods', 'possession of narcotics', 'an assault he says he never committed']));
        if (rng.chance(0.25)) remember(w, target.id, owner.id, { kind: 'wound', act: 'framed', w: 40 });
        return `The detective found what he had been told he would find. ${nm(target)} got ${years} ${years === 1 ? 'year' : 'years'}, and swore on ${his(target)} mother's grave it was not ${theirs(target)}. Everybody says that.`;
      }
      addHeat(owner, 15);
      if (rng.chance(0.5)) remember(w, target.id, owner.id, { kind: 'wound', act: 'framed', w: 30 });
      return `The detective looked at the gun, looked at the tip, and asked who would want ${nm(target)} put away so badly. Your name came up.`;
    }
    case 'torch': {
      const v = w.venues.find((x) => x.manager === target.id && !(x.closedUntil && x.closedUntil > w.day)) ?? w.venues.find((x) => x.manager === target.id);
      if (!v) return `${first(target)} had already lost the place. There was nothing left to burn.`;
      v.closedUntil = Math.max(v.closedUntil ?? 0, w.day + rng.int(60, 200));
      target.wealth = Math.max(0, target.wealth - 400);
      hoodHeat(w, v.hood, 8);
      const traced = rng.chance(Math.max(0.08, 0.35 - skill(owner, 'discretion') * 0.015));
      if (traced) {
        remember(w, target.id, owner.id, { kind: 'wound', act: 'burned_out', w: 32 });
        const theirs = v.owner !== undefined ? w.outfits[v.owner] : undefined;
        if (theirs && owner.outfitId !== null && theirs.id !== owner.outfitId) (theirs.grudges ??= {})[owner.outfitId] = (theirs.grudges[owner.outfitId] ?? 0) + 15;
      } else remember(w, target.id, owner.id, { kind: 'dread', act: 'burned_out', w: 6 });
      if (rng.chance(0.06)) { addOutrage(w, 12, owner.outfitId); chron(w, { kind: 'fire', head: `Fire at ${v.name}`, text: `${v.name} on ${v.street} burned in the night. A watchman who was asleep in the back did not get out.`, people: [], houses: [], weight: 3, public: true }); return `${v.name} burned to the waterline. There was a watchman asleep in the back that nobody knew about.`; }
      chron(w, { kind: 'fire', head: `Fire at ${v.name}`, text: `${v.name} on ${v.street} burned in the small hours. The fire marshal says it started in three places at once.`, people: [target.id], houses: [target.houseId], weight: 2, public: true });
      return `${v.name} burned in the small hours. ${first(target)} stood in the street in ${his(target)} coat and watched it go.${traced ? ` ${He(target)} knows who.` : ''}`;
    }
    case 'rig': {
      const mark = (has(target, 'gambler') ? 0.35 : 0) + (has(target, 'drinker') ? 0.15 : 0) + (has(target, 'greedy') ? 0.12 : 0) + (has(target, 'spendthrift') ? 0.1 : 0);
      const odds = 0.3 + mark + (skill(owner, s.how === 'horses' ? 'acumen' : 'cunning') - skill(target, 'cunning')) * 0.025;
      if (rng.chance(Math.max(0.08, Math.min(0.92, odds)))) {
        w.metrics.rigged++;
        const lost = Math.round(500 + Math.max(0, target.wealth) * 0.4);
        target.wealth -= lost; owner.wealth += Math.round(lost * 0.6);
        const sec = addSecret(w, target, { kind: 'debt', about: owner.id, severity: 3 });
        sec.knownBy.push(owner.id);
        grantFavour(c, owner, target, 'large', s.how === 'horses' ? 'covered his bad week at the track' : `carried his marker for $${lost.toLocaleString()} at cards`);
        return s.how === 'horses' ? `The sure thing ran fifth. So did the one after it. ${first(target)} owes you $${lost.toLocaleString()} and the rest of ${his(target)} life.` : `${first(target)} lost $${lost.toLocaleString()} on Thursday and signed a marker for the rest. ${He(target)} belongs to you now, in the way that matters.`;
      }
      if (rng.chance(0.4 + skill(target, 'cunning') * 0.02)) { remember(w, target.id, owner.id, { kind: 'wound', act: 'rigged', w: 18 }); return `${first(target)} watched the dealer's hands for an hour, stood up, and said what ${he(target)} had seen in front of the whole room.`; }
      return `${first(target)} played tight, won a little, and went home early. Some men do.`;
    }
    case 'turn': {
      const o = target.outfitId !== null ? w.outfits[target.outfitId] : undefined;
      if (!o) return `${first(target)} is not inside anything worth turning anymore.`;
      const boss = P(w, o.boss);
      const griev = Math.max(boss ? hatred(w, target.id, boss.id) : 0, target.capo !== undefined ? hatred(w, target.id, target.capo) : 0);
      const loyal = boss ? loyalty(w, target.id, boss.id) : 0;
      let odds = 0.2 - loyal * 0.004 - (has(target, 'oldschool') ? 0.15 : 0) - (has(target, 'made') ? 0.08 : 0) + skill(owner, 'cunning') * 0.015;
      if (s.how === 'grievance') odds += griev * 0.008;
      if (s.how === 'money') odds += has(target, 'greedy') ? 0.35 : 0.12;
      if (s.how === 'secret') odds += 0.3 + (target.secrets.some((q) => q.knownBy.includes(owner.id) && q.severity >= 2) ? 0.1 : 0);
      if (rng.chance(Math.max(0.05, Math.min(0.85, odds)))) {
        target.turned = { by: owner.id, outfit: owner.outfitId, since: w.day };
        w.metrics.turned++;
        return `${first(target)} said yes in a parked car on a street neither of you lives on. From now on you will hear what ${o.name} is planning, before they do it. If they find out, ${he(target)} is dead.`;
      }
      // a man who says no tells his boss, or keeps it to sell later
      if (rng.chance(0.55 + loyal * 0.004)) {
        if (boss && isAlive(boss)) remember(w, boss.id, owner.id, { kind: 'wound', act: 'tried_to_turn', w: 25, victim: target.id });
        if (owner.outfitId !== null) (o.grudges ??= {})[owner.outfitId] = (o.grudges[owner.outfitId] ?? 0) + 12;
        return `${first(target)} listened, said nothing, and went straight to ${boss ? nm(boss) : 'his boss'}. ${capFirst(o.name)} know what you tried.`;
      }
      remember(w, target.id, owner.id, { kind: 'slight', act: 'tried_to_turn', w: 10 });
      return `${first(target)} said no, and it did not sound like a man negotiating.`;
    }
    case 'beating': beating(c, owner, target); break;
    case 'ruin': {
      const sec = target.secrets[0];
      if (sec) { revealSecret(c, target, sec, owner, true); remember(w, target.id, owner.id, { kind: 'wound', act: 'exposed_secret', w: 30 }); }
      else slap(c, owner, target);
      target.standing = Math.max(0, target.standing - 10);
      break;
    }
    case 'seduce': startAffair(c, owner, target); break;
    case 'oust': break;   // put to the table by hand (talk/plots.ts)
    case 'skim': {
      addSecret(w, owner, { kind: 'skim', about: target.id, severity: rng.int(1, 3) });
      owner.wealth += 300 + skill(owner, 'acumen') * 40;
      break;
    }
  }
}

/** Monthly: secrets come out on their own if the owner is careless. */
export function tickSecrets(c: Ctx, people: Person[]) {
  const { w, rng } = c;
  for (const p of people) {
    if (!isAlive(p) || !p.secrets.length) continue;
    for (const s of [...p.secrets]) {
      if (s.kind === 'informant') continue;
      const months = (w.day - s.day) / 30;
      let pr = 0.004 + (10 - skill(p, 'discretion')) * 0.0012 + Math.min(0.01, months * 0.0002);
      if (s.kind === 'skim') {
        const boss = P(w, s.about);
        if (!isAlive(boss)) { p.secrets = p.secrets.filter((x) => x !== s); continue; }
        pr += skill(boss, 'cunning') * 0.0012;
        // the skim keeps paying while it lasts
        p.wealth += 40 * s.severity;
      }
      if (s.kind === 'affair') {
        const sp = P(w, p.spouse);
        if (!isAlive(sp)) { if (rng.chance(0.05)) p.secrets = p.secrets.filter((x) => x !== s); continue; }
        pr += skill(sp, 'cunning') * 0.001;
      }
      if (s.kind === 'romance') {
        const lover = P(w, s.about);
        if (!isAlive(lover) || isAlive(P(w, p.spouse))) { p.secrets = p.secrets.filter((x) => x !== s); continue; }
        pr += 0.02;
      }
      if (rng.chance(pr)) revealSecret(c, p, s, undefined, rng.chance(0.35));
    }
  }
}

export function describeScheme(w: World, s: Scheme): string {
  const t = P(w, s.target);
  const k: Record<SchemeKind, string> = { murder: 'Have {t} killed', beating: 'Have {t} beaten', ruin: 'Ruin {t}', seduce: 'Seduce {t}', skim: 'Skim from {t}', smear: 'A lie about {t}', frame: 'Frame {t}', torch: 'Burn out {t}', rig: 'Get {t} in over the head', turn: 'Turn {t}', oust: 'Put {t} out' };
  if (s.kind === 'murder' && s.how === 'lure') return `Dinner with ${t ? nm(t) : 'someone'}`;
  if (s.kind === 'oust') return s.seat === 'boss' ? `Take the chair from ${t ? nm(t) : 'someone'}` : `Put ${t ? nm(t) : 'someone'} out of ${t ? his(t) : 'a'} ${s.seat === 'capo' ? 'crew' : 'seat'}`;
  return k[s.kind].replace('{t}', t ? nm(t) : 'someone');
}

export { holderOf };
