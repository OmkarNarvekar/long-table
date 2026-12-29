// The law: an opponent with its own people and plans. Heat feeds cases; cases gather evidence through watchers,
// wiretaps and informants; grand juries squeeze; indictments come; trials are short chapters with a verdict.
import { dateOf, YEAR, yearOf } from './calendar';
import { fade as precautionFade } from './precautions';
import { eraMod } from './era';
import { ext } from './ext';
import type { Agency, Deed, Defendant, Evidence, EvidenceKind, Investigation, LawState, Outfit, Person, PrisonKey, Seat, World } from './types';
import { age, chron, ensureIndex, has, isAlive, isAway, isInside, nid, P, remember, skill, type Ctx } from './world';
import { first, nm, numberWord } from './text';
import { members } from './outfits';
import { cover, courtCover, crusading, fedCover, holdOf, HOLD_FACTOR, holderOf, policeCover, pressCover, seatsOf, startCrusade } from './seats';
import { makePerson } from './gen';
import { newHouseFor } from './family';
import { raise, delegated } from './events';
import { atWar } from './ops';
import { activeInformant, burn, insertUndercover, surfaceUndercover, tryFlip, suspect } from './informants';
import { releaseFromPrison, sendToPrison } from './prison';
import { startScheme } from './schemes';
import { callCivicDebt, civicDebts, owesOutfit } from './favours';
import { silenced } from './knows';
import { moodOf } from './mood';
import { crackdownOn, crackdownPace, onConviction, onLawmanKilled } from './crackdown';
import { copKilled, POLICEMEN } from './force/hunt';
import { POLICE_SEATS } from './force/kit';

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

export function ensureLaw(w: World): LawState {
  return (w.law ??= { outrage: 12, suspicion: {}, tests: [], scandals: [] });
}
export const openCases = (w: World) => (w.cases ?? []).filter((x) => x.phase !== 'closed');
export const casesAgainst = (w: World, oid: number) => openCases(w).filter((x) => x.outfit === oid);

export function addHeat(p: Person, n: number) { p.heat = Math.max(0, Math.min(100, (p.heat ?? 0) + (n > 0 && p.heatGain !== undefined ? n * p.heatGain : n))); }
export function addOutfitHeat(o: Outfit | undefined, n: number) { if (o) o.heat = Math.max(0, Math.min(100, (o.heat ?? 0) + n)); }

/** The public's temper. A paper you own softens it; one that has made you its business sharpens it. */
export function addOutrage(w: World, n: number, oid?: number | null) {
  const law = ensureLaw(w);
  let m = 1;
  if (oid !== undefined && oid !== null) {
    m *= 1 - 0.35 * Math.max(0, pressCover(w, oid));
    if (crusading(w, ['editor', 'columnist'], oid)) m *= 1.4;
  }
  law.outrage = Math.max(0, Math.min(100, law.outrage + n * m));
}

/** The Enterprise Act passes in 1970, and prosecutors take until the 1980s to learn to use it. */
export function enterpriseSkill(w: World): number {
  const y = yearOf(w.day);
  if (y < 1970) return 0;
  return Math.max(0.08, Math.min(1, (y - 1974) / 9));
}
export const fedSerious = (w: World) => yearOf(w.day) >= 1958 || (w.law?.fedFocus !== undefined && w.law.fedFocus <= w.day);

const LEAD_ROLE: Record<Agency, string> = { police: 'detective', da: 'prosecutor', tax: 'agent', narcotics: 'agent', federal: 'agent' };
export const AGENCY_LABEL: Record<Agency, string> = { police: 'the Detective Bureau', da: "the District Attorney's office", tax: 'Treasury agents', narcotics: 'the Bureau of Narcotics', federal: 'the federal government' };

// ---------------------------------------------------------------- what a killing costs

/** Every killing leaves something behind: heat on the man, outrage in the papers, evidence in open cases. */
export function onMurder(c: Ctx, actor: Person, target: Person, deed: Deed) {
  const { w, rng } = c;
  ensureLaw(w);
  addHeat(actor, deed.public ? 28 : 14);
  const o = actor.outfitId !== null ? w.outfits[actor.outfitId] : undefined;
  addOutfitHeat(o, deed.public ? 5 : 2);
  const civilian = target.outfitId === null && target.rank === 'none';
  const lawman = ['patrolman', 'detective', 'captain', 'agent', 'prosecutor', 'judge'].includes(target.role) || !!seatsOf(w).find((s) => s.holder === target.id);
  addOutrage(w, (civilian ? 6 : 1.5) + (target.standing > 45 ? 3 : 0) + (deed.public ? 3 : 0) + (lawman && !POLICEMEN.has(target.role) ? 22 : lawman ? 8 : 0), o?.id);
  const police = POLICEMEN.has(target.role) || POLICE_SEATS.has(seatsOf(w).find((s) => s.holder === target.id)?.kind ?? '');
  if (police && !(w.crackdowns ?? []).some((x) => !x.ended && (x.lead === target.id || x.force.includes(target.id)))) {
    // every house in the city pays for a dead policeman until one of them gives somebody up (force/hunt.ts)
    addOutfitHeat(o, 10);
    copKilled(c, { hood: target.hood, outfit: actor.outfitId, by: actor, cop: target, seen: deed.public, place: deed.place });
    if (o && crackdownOn(w, o.id)) onLawmanKilled(c, o, target);
  } else if (lawman && o) {
    addOutfitHeat(o, 40);
    const det = seatsOf(w).find((s) => s.kind === 'detectives' || s.kind === 'commissioner');
    if (det) startCrusade(c, det, o, `the killing of ${nm(target)}`);
    if (target.role === 'agent') ensureLaw(w).fedFocus ??= w.day;
    if (casesAgainst(w, o.id).length < 3) openCase(c, target.role === 'agent' ? 'federal' : 'police', o, `the killing of ${nm(target)}`);
    onLawmanKilled(c, o, target);
  }
  silenced(w, target.id);
  // a dead informant: the case loses its man, and the man who ran him does not forget
  const inf = activeInformant(w, target.id) ?? (w.informants ?? []).find((x) => x.person === target.id && x.testified === false);
  if (inf) {
    const inv = (w.cases ?? []).find((x) => x.id === inf.inv);
    if (inv) {
      for (const e of inv.evidence) if (e.source === target.id && (e.kind === 'informant' || e.kind === 'witness')) {
        // what he had already sworn to a grand jury can still be read out, though it is worth less without him
        if (e.trail && inv.phase === 'grand_jury') e.w = Math.ceil(e.w / 2); else e.lost = true;
      }
      const lead = P(w, inv.lead);
      if (lead && isAlive(lead)) {
        remember(w, lead.id, actor.id, { kind: 'wound', act: 'killed_my_witness', w: 55, victim: target.id });
        const boss = o ? P(w, o.boss) : undefined;
        if (boss) remember(w, lead.id, boss.id, { kind: 'wound', act: 'killed_my_witness', w: 45, victim: target.id });
        const seat = seatsOf(w).find((s) => s.holder === lead.id);
        if (seat && o && has(lead, 'honest')) startCrusade(c, seat, o, `the killing of ${nm(target)}, who was talking to ${lead.sex === 'm' ? 'him' : 'her'}`);
      }
    }
    if (inf.testified === false) w.metrics.witnessesKilled++;
    inf.burned ??= w.day;
  }
  if (o) delete ensureLaw(w).suspicion[o.id]?.[target.id];
  // what the killing leaves for open cases
  if (o) {
    // a neighbourhood that owes you sees nothing
    const talkers = deed.witnesses.filter((id) => { const x = w.people[id]; return x && !owesOutfit(w, x, o.id); });
    const silence = Math.min(0.75, civicDebts(w, o.id, target.hood).length * 0.12 + moodOf(w, target.hood, o.id).silent * 0.6);
    for (const inv of casesAgainst(w, o.id)) {
      const wit = talkers.length > 0 && rng.chance(0.45 * (1 - silence));
      if (!wit && rng.chance(silence)) continue;
      addEvidence(inv, wit ? 'witness' : 'physical', actor.id, wit ? rng.int(6, 12) : rng.int(3, 7), w.day, wit ? `a witness to the killing of ${nm(target)}` : `a car traced to the killing of ${nm(target)}`, wit ? talkers[0] : undefined, true);
    }
  }
}

export function addEvidence(inv: Investigation, kind: EvidenceKind, against: number, wt: number, day: number, what: string, source?: number, murder?: boolean) {
  inv.evidence.push({ kind, against, w: wt, day, what, source, murder });
  if (inv.evidence.length > 160) inv.evidence.splice(0, inv.evidence.length - 160);
}

// ---------------------------------------------------------------- strength of a case

/** A man who has left the country can't be put on the stand: what he said waits for him. */
const outOfReach = (w: World, e: Evidence) => e.source !== undefined && (e.kind === 'informant' || e.kind === 'witness') && isAway(w, w.people[e.source]);

/** How much a case has on a person. Insulation protects the top until the Enterprise Act makes the organisation the crime. */
export function caseStrength(w: World, inv: Investigation, pid: number): number {
  let direct = 0, others = 0;
  for (const e of inv.evidence) {
    if (e.lost || outOfReach(w, e)) continue;
    if (e.against === pid) direct += e.w;
    else others += e.w;
  }
  const p = w.people[pid];
  if (!p) return direct;
  const leader = p.rank === 'boss' || p.rank === 'underboss' || p.rank === 'consigliere' || p.rank === 'capo';
  if (inv.enterprise && leader) direct += others * 0.3 * enterpriseSkill(w) * (p.rank === 'capo' ? 0.6 : 1);
  return direct;
}

// ---------------------------------------------------------------- the monthly round

export function lawMonthly(c: Ctx) {
  const { w, rng } = c;
  const law = ensureLaw(w);
  const idx = ensureIndex(w);
  const own = precautionFade(w);
  for (const id of idx.full) { const p = w.people[id]; if (p.heat) { p.heat *= id === w.player.charId ? 0.94 - own : 0.94; if (p.heat < 1) p.heat = undefined; } }
  law.outrage *= 0.95;
  const year = yearOf(w.day);
  const open = openCases(w);
  for (const o of Object.values(w.outfits)) {
    if (o.dissolved) continue;
    const men = members(w, o);
    const avgHeat = men.reduce((n, m) => n + (m.heat ?? 0), 0) / Math.max(1, men.length);
    const narc = w.venues.filter((v) => v.owner === o.id && isA(v.racket, 'drugs')).length;
    const war = Object.values(w.outfits).some((x) => x.id !== o.id && !x.dissolved && atWar(w, o.id, x.id));
    o.heat = Math.max(0, Math.min(100, (o.heat ?? 0) * 0.965 + avgHeat / 40 + Math.min(4, narc * 0.3) + (war ? 1.2 : 0)));
    // new cases
    const mine = open.filter((x) => x.outfit === o.id);
    if (mine.length >= 2 || open.length >= 9) continue;
    const heat = o.heat ?? 0;
    const reform = (law.reformUntil ?? 0) > w.day ? 1.5 : 1;
    const has = (a: Agency) => mine.some((x) => x.agency === a);
    const rolls: [Agency, number][] = [
      ['police', (0.002 + heat / 100 * 0.022) * (1 - Math.max(0, policeCover(w, o.id)) * 0.8) * (crusading(w, ['captain', 'detectives', 'commissioner'], o.id) ? 3 : 1) * reform],
      ['da', heat / 100 * 0.016 * Math.max(0, 1 - Math.max(0, HOLD_FACTOR[holdOf(w, daSeat(w)!, o.id)])) * (crusading(w, ['da'], o.id) ? 4 : 1) * reform * (0.5 + law.outrage / 60)],
      ['tax', (0.0012 + Math.min(0.006, o.cash / Math.max(4000, o.clean + 4000) * 0.0025)) * (year < 1965 ? 1 : 0.5) * eraMod(w, o.id, 'tax')],
      ['narcotics', year >= 1930 ? narc * 0.0035 * Math.sqrt(eraMod(w, o.id, 'fed')) : 0],
      ['federal', year >= 1935 ? (heat / 100 * 0.018 + (w.commission?.seats.includes(o.id) ? 0.003 : 0)) * (fedSerious(w) ? 1 : 0.2) * (crusading(w, ['fbi', 'usattorney'], o.id) ? 3 : 1) * (1 - Math.max(0, fedCover(w, o.id)) * 0.6) * eraMod(w, o.id, 'fed') : 0],
    ];
    for (const [ag, pr] of rolls) {
      if (has(ag) || !rng.chance(pr)) continue;
      openCase(c, ag, o, heat > 50 ? 'the noise they have been making' : ag === 'tax' ? 'money that does not add up' : ag === 'narcotics' ? 'heroin on the piers' : 'a tip');
      break;
    }
  }
  for (const inv of openCases(w)) tickCase(c, inv);
  if (w.cases && w.cases.length > 80) w.cases = w.cases.filter((x) => x.phase !== 'closed' || w.day - (x.ended ?? 0) < 12 * YEAR).slice(-80);
}

export const daSeat = (w: World) => seatsOf(w).find((s) => s.kind === 'da');
function agencySeat(w: World, ag: Agency, o: Outfit): Seat | undefined {
  const pick = (k: string) => seatsOf(w).find((s) => s.kind === k && s.holder !== undefined);
  if (ag === 'police') return crusading(w, ['captain'], o.id) ?? pick('detectives');
  if (ag === 'da') return pick('da');
  if (ag === 'tax') return pick('tax');
  if (ag === 'narcotics') return pick('narcotics');
  return pick('fbi') ?? pick('usattorney');
}

/** Open a case. The lead is a person: the crusader who swore it, or somebody new and hungry. */
export function openCase(c: Ctx, agency: Agency, o: Outfit, why: string): Investigation | undefined {
  const { w, rng } = c;
  const seat = agencySeat(w, agency, o);
  const holder = seat ? holderOf(w, seat) : undefined;
  let lead: Person | undefined;
  if (holder && (seat!.crusade?.against === o.id || (has(holder, 'honest') && agency !== 'federal' && rng.chance(0.4)))) lead = holder;
  if (!lead) lead = newInvestigator(c, agency, o);
  const men = members(w, o);
  const boss = P(w, o.boss);
  const targets = [boss, ...men.filter((m) => m.rank === 'underboss' || m.rank === 'consigliere'), ...men.filter((m) => m.rank !== 'boss').sort((a, b) => (b.heat ?? 0) - (a.heat ?? 0)).slice(0, 4)]
    .filter((p): p is Person => !!p && isAlive(p)).map((p) => p.id);
  const inv: Investigation = {
    id: nid(w), agency, seat: seat?.id, lead: lead.id, outfit: o.id, targets: [...new Set(targets)].slice(0, 7), evidence: [], phase: 'surveillance',
    started: w.day, phaseSince: w.day, sources: [], knownBy: [], why,
  };
  (w.cases ??= []).push(inv);
  w.metrics.investigations++;
  // informants already talking about this outfit go to work for the new case
  for (const inf of w.informants ?? []) if (inf.outfit === o.id && !inf.burned && (inf.inv === undefined || !(w.cases ?? []).some((x) => x.id === inf.inv && x.phase !== 'closed'))) { inf.inv = inv.id; inv.sources.push(inf.person); }
  // does anyone hear about it?
  for (const x of Object.values(w.outfits)) {
    if (x.dissolved) continue;
    const f = seat ? HOLD_FACTOR[holdOf(w, seat, x.id)] : 0;
    const pc = agency === 'police' || agency === 'da' ? Math.max(0, policeCover(w, x.id)) : Math.max(0, fedCover(w, x.id));
    if (f >= 0.8 || (x.id === o.id && rng.chance(pc * 0.7)) || (x.id !== o.id && f >= 0.45 && rng.chance(0.4))) inv.knownBy.push(x.id);
  }
  const pl = w.people[w.player.charId];
  if (pl && pl.outfitId !== null && inv.knownBy.includes(pl.outfitId) && pl.outfitId === o.id) raise(c, 'case_known', { inv: inv.id });
  return inv;
}

function newInvestigator(c: Ctx, agency: Agency, o: Outfit): Person {
  const { w, rng } = c;
  const year = yearOf(w.day);
  const her = agency === 'police' ? rng.pick(year < 1950 ? ['irish', 'irish', 'irish', 'anglo'] : ['irish', 'italian', 'anglo', 'jewish']) as Person['heritage']
    : rng.pick(year < 1960 ? ['anglo', 'anglo', 'irish', 'jewish'] : ['anglo', 'irish', 'jewish', 'italian', 'black']) as Person['heritage'];
  const hood = rng.int(0, w.hoods.length - 1);
  const house = newHouseFor(c, her, hood);
  const female = year >= 1975 && rng.chance(year >= 1990 ? 0.3 : 0.15);
  const p = makePerson(c, { sex: female ? 'f' : 'm', age: rng.int(28, 46), heritage: her, houseId: house.id, last: house.name, hood, tier: 'full', role: LEAD_ROLE[agency] });
  house.head = p.id;
  p.skills.cunning = Math.min(20, p.skills.cunning + rng.int(1, 4));
  p.skills.nerve = Math.min(20, p.skills.nerve + rng.int(0, 3));
  p.ambition = { kind: 'rise', since: w.day };
  if (rng.chance(agency === 'police' ? 0.45 : 0.75)) p.traits.push('honest');
  else if (agency === 'police' && rng.chance(0.4)) p.traits.push('crooked');
  if (rng.chance(0.35)) p.traits.push('climber');
  p.standing = 20;
  void o;
  return p;
}

const PHYSICAL = ['licence plates written down outside a wedding', 'photographs from a window across the street', 'a man followed from a social club to a bank', 'a ledger found in a raided candy store', 'phone company records', 'a car seen twice outside the same pier', 'a garbage can gone through every Tuesday', 'the guest list at a christening'];

function tickCase(c: Ctx, inv: Investigation) {
  const { w, rng } = c;
  const o = w.outfits[inv.outfit];
  if (!o || o.dissolved) return closeCase(c, inv, 'The outfit it was built against no longer exists.', false);
  let lead = P(w, inv.lead);
  if (!lead || !isAlive(lead) || isInside(w, lead)) {
    if (rng.chance(0.35)) return closeCase(c, inv, 'It died with the man who ran it.', false);
    lead = newInvestigator(c, inv.agency, o);
    inv.lead = lead.id;
  }
  inv.targets = inv.targets.filter((id) => isAlive(w.people[id]));
  if (!inv.targets.length && inv.phase !== 'indicted') {
    const men = members(w, o).sort((a, b) => (b.heat ?? 0) - (a.heat ?? 0)).slice(0, 4).map((m) => m.id);
    if (!men.length) return closeCase(c, inv, 'There was nobody left to charge.', false);
    inv.targets = men;
  }
  const year = yearOf(w.day);
  const reform = (w.law?.reformUntil ?? 0) > w.day ? 1.25 : 1;
  const covered = inv.agency === 'police' ? Math.max(0, policeCover(w, o.id)) * 0.6
    : inv.agency === 'da' ? Math.max(0, HOLD_FACTOR[holdOf(w, daSeat(w)!, o.id)]) * 0.8
    : Math.max(0, fedCover(w, o.id)) * 0.7;
  const agencyF = { police: 0.85, da: 1, tax: 0.9, narcotics: 1, federal: 1.35 }[inv.agency] * (inv.agency === 'federal' && fedSerious(w) ? 1.2 : 1);
  const pace = (0.6 + (skill(lead, 'cunning') + skill(lead, 'nerve')) / 40) * agencyF * (1 - covered) * reform * (crusading(w, ['da', 'detectives', 'captain', 'fbi', 'usattorney'], o.id) ? 1.3 : 1) * crackdownPace(w, inv);
  const months = (w.day - inv.phaseSince) / 30.4;
  const top = inv.targets[0];
  const pick = () => rng.pick(inv.targets);
  // evidence goes missing when the right people are paid
  if (inv.agency === 'police' && rng.chance(0.1 * Math.max(0, cover(w, o.id, ['detectives', 'captain'])))) {
    const e = inv.evidence.find((x) => !x.lost && x.kind === 'physical');
    if (e) { e.lost = true; e.what += ' (went missing from the property room)'; }
  }
  switch (inv.phase) {
    case 'surveillance': {
      if (rng.chance(0.55 * pace)) { const t = pick(); const boss = w.people[t]?.rank === 'boss' && !inv.enterprise; addEvidence(inv, 'physical', t, boss ? rng.int(1, 2) : rng.int(2, 5), w.day, rng.pick(PHYSICAL)); }
      // a street that hates them talks to the man in the parked car
      { const o2 = w.outfits[inv.outfit]; const sour = o2 ? Math.max(0, ...o2.turf.map((h) => moodOf(w, h, o2.id).sour)) : 0; if (sour > 0.2 && rng.chance(0.25 * sour * pace)) addEvidence(inv, 'witness', pick(), rng.int(2, 4), w.day, 'a neighbour who had been keeping a list'); }
      if (inv.agency === 'tax' && rng.chance(0.4 * pace)) addEvidence(inv, 'financial', top, rng.int(3, 7), w.day, 'a house in the boss\'s wife\'s name, and no visible income');
      const total = inv.evidence.reduce((n, e) => n + (e.lost ? 0 : e.w), 0);
      if (months >= 4 + rng.int(0, 4) && total >= 9) setPhase(w, inv, 'sources');
      else if (months > 16) closeCase(c, inv, 'The watchers were pulled off for something else.', false);
      break;
    }
    case 'sources': {
      if (rng.chance(0.2 * pace)) tryFlip(c, inv, 0);
      if (!inv.wiretap && year >= 1930 && inv.agency !== 'tax' && rng.chance(0.12 * pace)) {
        const v = w.venues.filter((x) => x.owner === o.id && (x.kind === 'social_club' || x.kind === 'restaurant' || x.kind === 'bar')).sort((a, b) => b.tier - a.tier)[0];
        if (v) inv.wiretap = { venue: v.id, since: w.day };
      }
      if (inv.wiretap) {
        const v = w.venues.find((x) => x.id === inv.wiretap!.venue);
        if (!v || v.owner !== o.id) inv.wiretap = undefined;
        else if (rng.chance(0.65)) {
          const boss = P(w, o.boss);
          const heard = rng.chance(0.25) && boss ? boss.id : v.manager ?? pick();
          const insulated = boss && heard === boss.id && !inv.enterprise;
          addEvidence(inv, 'wiretap', heard, insulated ? rng.int(1, 3) : rng.int(3, 8), w.day, `a microphone in ${v.name}`);
          // a careful boss finds the microphone
          if (boss && rng.chance(0.015 + (has(boss, 'paranoid') ? 0.025 : 0) + (skill(boss, 'cunning') - 8) * 0.002)) {
            inv.wiretap = undefined;
            const pl = w.people[w.player.charId];
            chron(w, { kind: 'law', text: `A man from the telephone company was found up a pole behind ${v.name} on a Sunday. The wire inside the wall went into the river.`, people: [], houses: pl && pl.outfitId === o.id ? [w.player.houseId] : [], weight: 2, public: false });
          }
        }
      }
      if (inv.agency === 'federal' && year >= 1955 && rng.chance((year >= 1970 ? 0.045 : 0.015) * pace)) insertUndercover(c, inv);
      if ((inv.agency === 'tax' || (inv.agency === 'federal' && year >= 1970)) && rng.chance((inv.agency === 'tax' ? 0.2 : 0.12) * pace)) addEvidence(inv, 'financial', top, rng.int(2, 6), w.day, 'bank records subpoenaed from a savings and loan');
      const best = Math.max(...inv.targets.map((id) => caseStrength(w, inv, id)), 0);
      if (best >= 26 || (months >= 14 && best >= 18)) setPhase(w, inv, 'grand_jury');
      else if (months > 40) closeCase(c, inv, 'It went cold. The file went to a basement.', false);
      break;
    }
    case 'grand_jury': {
      if (rng.chance(0.28 * pace)) tryFlip(c, inv, 12);
      // the DA's office can lose a case on the way to the grand jury; a clerk can lose a witness
      if ((inv.agency === 'police' || inv.agency === 'da') && rng.chance(0.22 * Math.max(0, HOLD_FACTOR[holdOf(w, daSeat(w)!, o.id)]))) return closeCase(c, inv, 'The grand jury returned no true bill. Nobody could say why.', false);
      if (rng.chance(0.12 * Math.max(0, cover(w, o.id, ['clerk'])))) { const e = inv.evidence.find((x) => !x.lost && x.kind === 'witness'); if (e) { e.lost = true; e.what += ' (the witness stopped remembering)'; } }
      if (months >= 3 + rng.int(0, 3)) indict(c, inv);
      break;
    }
    case 'indicted': {
      if (inv.trialDay !== undefined && w.day >= inv.trialDay) trial(c, inv);
      break;
    }
  }
}

function setPhase(w: World, inv: Investigation, ph: Investigation['phase']) { inv.phase = ph; inv.phaseSince = w.day; }

export function closeCase(c: Ctx, inv: Investigation, outcome: string, won: boolean) {
  const { w } = c;
  inv.phase = 'closed'; inv.ended = w.day; inv.outcome = outcome; inv.wiretap = undefined;
  if (!won) w.metrics.casesDropped++;
  for (const inf of w.informants ?? []) if (inf.inv === inv.id && !inf.burned) inf.inv = undefined;
  const pl = w.people[w.player.charId];
  if (pl && pl.outfitId !== null && inv.knownBy.includes(pl.outfitId) && inv.outfit === pl.outfitId && !won) chron(w, { kind: 'law', text: `The ${AGENCY_LABEL[inv.agency].replace(/^the /, '')} case against ${w.outfits[inv.outfit]?.name ?? 'the family'} is finished. ${outcome}`, people: [], houses: [w.player.houseId], weight: 2, public: false });
}

// ---------------------------------------------------------------- indictment

const CHARGE_YEARS: Record<string, [number, number]> = {
  murder: [12, 20], racketeering: [8, 14], 'narcotics trafficking': [6, 12], conspiracy: [4, 8], extortion: [3, 6], loansharking: [2, 5], 'tax evasion': [2, 5], gambling: [1, 2],
};

function chargeFor(w: World, inv: Investigation, pid: number): string {
  if (inv.evidence.some((e) => !e.lost && e.against === pid && e.murder && e.w >= 6)) return 'murder';
  if (inv.enterprise) return 'racketeering';
  if (inv.agency === 'tax') return 'tax evasion';
  if (inv.agency === 'narcotics') return 'narcotics trafficking';
  if (inv.agency === 'federal') return 'conspiracy';
  const his = w.venues.filter((v) => v.owner === inv.outfit && v.manager === pid).map((v) => v.racket);
  return his.some((r) => isA(r, 'lending')) ? 'loansharking' : his.some((r) => isA(r, 'gambling')) ? 'gambling' : 'extortion';
}

/** The indictment: arrests at dawn, bail hearings, and names in the paper. */
export function indict(c: Ctx, inv: Investigation) {
  const { w, rng } = c;
  const o = w.outfits[inv.outfit];
  if (inv.agency === 'federal' && rng.chance(enterpriseSkill(w))) { inv.enterprise = true; w.metrics.enterpriseCases++; }
  const pool = new Set<number>(inv.targets);
  for (const e of inv.evidence) if (!e.lost) pool.add(e.against);
  const defs: Defendant[] = [];
  for (const id of pool) {
    const p = w.people[id];
    if (!isAlive(p) || p.fugitive) continue;
    const s = caseStrength(w, inv, id);
    const leader = p.rank === 'boss' || p.rank === 'underboss' || p.rank === 'consigliere';
    if (s < (leader && !inv.enterprise ? (p.rank === 'boss' ? 30 : 24) : 16)) continue;
    defs.push({ id, charge: chargeFor(w, inv, id), bail: true });
  }
  defs.sort((a, b) => caseStrength(w, inv, b.id) - caseStrength(w, inv, a.id));
  defs.length = Math.min(defs.length, 8);
  if (!defs.length) return closeCase(c, inv, 'The grand jury heard it all and indicted nobody.', false);
  setPhase(w, inv, 'indicted');
  inv.defendants = defs;
  inv.trialDay = w.day + rng.int(60, 150);
  w.metrics.indictments += defs.length;
  w.metrics.arrests += defs.length;
  const magistrate = seatsOf(w).find((s) => s.kind === 'judge' && s.key === 'night');
  const bailCover = magistrate ? HOLD_FACTOR[holdOf(w, magistrate, inv.outfit)] : 0;
  for (const d of defs) {
    const p = w.people[d.id];
    addHeat(p, 15);
    const inf = activeInformant(w, d.id);
    if (inf) { d.cooperating = true; continue; }
    const grave = d.charge === 'murder' || d.charge === 'narcotics trafficking' || d.charge === 'racketeering';
    d.bail = bailCover >= 0.45 || !(grave && rng.chance(0.55)) && rng.chance(0.85);
    if (!d.bail) sendToPrison(c, p, 'halloran', inv.trialDay, d.charge, inv.id, true);
  }
  // undercover men surface; informants who will testify are named in discovery
  for (const sid of inv.sources) {
    const inf = activeInformant(w, sid);
    if (!inf) continue;
    if (inf.kind === 'undercover') surfaceUndercover(c, inf, inv);
    else if (!defs.some((d) => d.id === sid)) { inf.testified = false; burn(c, inf, 'named as a witness for the prosecution'); }
  }
  const names = defs.slice(0, 4).map((d) => nm(w.people[d.id]));
  const bossIn = defs.some((d) => w.people[d.id].rank === 'boss');
  chron(w, {
    kind: 'indictment', head: bossIn ? `${w.people[defs.find((d) => w.people[d.id].rank === 'boss')!.id].last} indicted` : rng.pick([`Arrests at dawn`, `${numberWord(defs.length).replace(/^./, (x) => x.toUpperCase())} indicted`, `A grand jury names ${o?.name ?? 'a family'}`]),
    text: `${cap(AGENCY_LABEL[inv.agency])} came at six in the morning. ${names.join(', ')}${defs.length > 4 ? ` and ${numberWord(defs.length - 4)} others` : ''} ${defs.length === 1 ? 'was' : 'were'} charged with ${defs[0].charge}${inv.enterprise ? ' under the Enterprise Act, which makes the family itself the crime' : ''}. ${o ? `The papers called it a blow against ${o.name}.` : ''}`,
    people: defs.map((d) => d.id), houses: [...new Set(defs.map((d) => w.people[d.id].houseId))], weight: bossIn ? 5 : 4, public: true,
  });
  addOutfitHeat(o, 10);
  const pl = w.people[w.player.charId];
  for (const d of defs) {
    const p = w.people[d.id];
    if (p.id === pl?.id) raise(c, 'indicted', { inv: inv.id });
    else if (pl && isAlive(pl) && !d.cooperating && (p.houseId === pl.houseId || (pl.outfitId === inv.outfit && (pl.rank === 'boss' || (pl.rank === 'capo' && p.capo === pl.id))))) raise(c, 'law_trouble', { inv: inv.id, man: p.id });
  }
  ext.charged(c, inv);
  // AI families defend their men
  for (const d of defs) {
    const p = w.people[d.id];
    if (p.id === pl?.id || d.cooperating) continue;
    const mineToDecide = pl && pl.outfitId === inv.outfit && (pl.rank === 'boss' || p.houseId === pl.houseId) && !delegated(w, 'law');
    if (mineToDecide) continue;
    const rich = o && o.cash + o.clean > 15000;
    d.lawyer = rich ? 2 : o && o.cash + o.clean > 4000 ? 1 : 0;
    if (o && rich) { o.cash -= 1500; }
  }
  // and the AI goes after the witnesses
  if (o) {
    const boss = P(w, o.boss);
    for (const sid of inv.sources) {
      const inf = (w.informants ?? []).find((x) => x.person === sid);
      const rat = w.people[sid];
      if (!inf || inf.kind !== 'flipped' || !isAlive(rat) || !boss || !isAlive(boss)) continue;
      const protectedW = inv.agency === 'federal' && yearOf(w.day) >= 1970;
      if (pl && pl.outfitId === o.id && pl.rank === 'boss' && !delegated(w, 'law')) { raise(c, 'witness', { inv: inv.id, rat: sid }); continue; }
      if (rng.chance(protectedW ? 0.15 : 0.45)) {
        const shooter = members(w, o).filter((m) => (m.rank === 'soldier' || m.rank === 'capo') && !m.inside && m.id !== sid && m.id !== pl?.id).sort((a, b) => skill(b, 'nerve') - skill(a, 'nerve'))[0];
        if (shooter) startScheme(c, 'murder', shooter, rat, 'he was going to testify', { noRecruit: true });
      }
    }
  }
}

// ---------------------------------------------------------------- the trial

/** A trial, for everyone in the dock. The player's own trial runs on the choices they made on the way. */
export function trial(c: Ctx, inv: Investigation) {
  const { w, rng } = c;
  const o = w.outfits[inv.outfit];
  const defs = inv.defendants ?? [];
  const fed = inv.agency === 'federal' || inv.agency === 'tax' || inv.agency === 'narcotics';
  const court = seatsOf(w).find((s) => s.kind === 'judge' && s.key === (defs.some((d) => d.charge === 'murder') ? 'supreme' : 'sessions'));
  const judge = court ? holderOf(w, court) : undefined;
  const judgeHold = fed || !court ? 'neutral' : holdOf(w, court, inv.outfit);
  const clerk = HOLD_FACTOR[holdOf(w, seatsOf(w).find((s) => s.kind === 'clerk')!, inv.outfit)];
  const lines: string[] = [];
  let convicted = 0, walked = 0;
  const pl = w.people[w.player.charId];
  for (const d of defs) {
    if (d.verdict) continue;
    const p = w.people[d.id];
    if (!isAlive(p)) { d.verdict = 'dead'; continue; }
    if (p.fugitive) { d.verdict = 'fled'; continue; }
    if (d.cooperating) { d.verdict = 'dropped'; walked++; suspect(c, inv.outfit, p.id, 25, 'walked when the others did not'); continue; }
    const s = caseStrength(w, inv, d.id);
    let pr = 0.12 + Math.min(1, s / 40) * 0.72;
    pr -= [0, 0.06, 0.15][d.lawyer ?? 0];
    if (!fed) pr -= { owned: 0.25, compromised: 0.2, indebted: 0.1, friendly: 0.04, neutral: 0, crusader: -0.12 }[judgeHold];
    if (!fed) pr -= Math.max(0, clerk) * 0.08;
    pr -= d.tamper ?? 0;
    if (p.id !== pl?.id && !d.alibi && o && rng.chance(0.4) && civicDebts(w, o.id, p.hood).length) { const who = callCivicDebt(c, o.id, p.hood, 'gave_alibi'); if (who) { d.alibi = who.id; pr -= 0.1; } }
    else if (d.alibi) pr -= 0.1;
    if (inv.enterprise) pr += 0.08;
    pr = Math.max(0.03, Math.min(0.95, pr));
    // a plea, for those who can stomach it
    const aiPlea = p.id !== pl?.id && pr > 0.72 && !has(p, 'proud') && !has(p, 'oldschool') && rng.chance(0.5);
    if (d.fixed === 'guilty') {
      d.verdict = 'guilty';
      d.years = sentenceYears(c, d.charge, judgeHold, !!inv.enterprise);
    } else if (d.fixed === 'acquitted') {
      d.verdict = 'acquitted';
    } else if (d.plea || aiPlea) {
      d.verdict = 'plea';
      d.years = Math.max(1, Math.round(sentenceYears(c, d.charge, judgeHold, !!inv.enterprise) * 0.45));
    } else if (rng.chance(pr)) {
      d.verdict = 'guilty';
      d.years = sentenceYears(c, d.charge, judgeHold, !!inv.enterprise);
    } else {
      d.verdict = 'acquitted';
    }
    if (d.verdict === 'acquitted') {
      w.metrics.acquittals++; walked++;
      if (p.inside?.pretrial) releaseFromPrison(c, p, 'acquitted');
      lines.push(`${nm(p)} walked out ${rng.pick(['into a crowd of photographers', 'and kissed his lawyer on both cheeks', 'through the side door', 'and went to Mass'])}.`);
    } else {
      w.metrics.convictions++; convicted++;
      if (p.rank === 'boss') w.metrics.bossesConvicted++;
      onConviction(c, inv, p);
      const prison: PrisonKey = d.years! <= 1 ? 'halloran' : fed && yearOf(w.day) >= 1970 ? 'federal' : 'coldwater';
      sendToPrison(c, p, prison, w.day + Math.round(d.years! * YEAR), d.charge, inv.id, false);
      lines.push(`${nm(p)}${d.verdict === 'plea' ? ' pleaded and' : ''} got ${numberWord(d.years!)} ${d.years === 1 ? 'year' : 'years'}${judge && judgeHold === 'crusader' ? `, from a judge who had been waiting for ${p.sex === 'm' ? 'him' : 'her'}` : ''}.`);
      // a paranoid man decides who put him here
      const boss = o ? P(w, o.boss) : undefined;
      if (boss && boss.id !== p.id && has(p, 'paranoid') && rng.chance(0.5)) remember(w, p.id, boss.id, { kind: 'betrayal', act: 'left_me_inside', w: 22 });
    }
    if (p.id === pl?.id) raise(c, 'verdict', { inv: inv.id, verdict: d.verdict!, years: d.years ?? 0, charge: d.charge });
  }
  // witnesses who testified go into protection, or back to the street
  for (const sid of inv.sources) {
    const inf = (w.informants ?? []).find((x) => x.person === sid);
    if (!inf || inf.kind !== 'flipped') continue;
    inf.testified = true;
    const rat = w.people[sid];
    if (isAlive(rat) && rat.id !== pl?.id && fed && yearOf(w.day) >= 1970 && rng.chance(0.7)) witnessProtection(c, rat);
  }
  const lead = P(w, inv.lead);
  if (lead && isAlive(lead)) {
    lead.standing += convicted * 3;
    if (convicted && defs.some((d) => w.people[d.id]?.rank === 'boss' && (d.verdict === 'guilty' || d.verdict === 'plea'))) lead.standing += 15;
  }
  const outcome = convicted ? `${numberWord(convicted).replace(/^./, (x) => x.toUpperCase())} convicted${walked ? `, ${numberWord(walked)} walked` : ''}.` : 'Everyone walked.';
  closeCase(c, inv, outcome, convicted > 0);
  chron(w, {
    kind: 'trial', head: convicted ? rng.pick(['Guilty', `Verdict in the ${o?.name.replace(/^the /, '') ?? ''} case`, 'The jury comes back']) : 'Acquitted',
    text: `${cap(rng.pick(['after eleven days of testimony', 'after a trial that filled the papers for a month', 'after three days of deliberation', 'after a week in which the courtroom was full every morning']))}, the jury came back${judge && !fed ? ` in Judge ${judge.last}'s court` : ''}. ${lines.slice(0, 5).join(' ')}`,
    people: defs.map((d) => d.id), houses: [...new Set(defs.map((d) => w.people[d.id]?.houseId ?? -1))].filter((x) => x >= 0), weight: convicted ? 4 : 3, public: true,
  });
}

function sentenceYears(c: Ctx, charge: string, judge: string, enterprise: boolean): number {
  const [lo, hi] = CHARGE_YEARS[charge] ?? [2, 5];
  let y = c.rng.int(lo, hi);
  y *= { owned: 0.5, compromised: 0.6, indebted: 0.8, friendly: 0.85, neutral: 1, crusader: 1.35 }[judge as 'neutral'] ?? 1;
  if (enterprise) y *= 1.2;
  return Math.max(1, Math.min(22, Math.round(y)));
}

/** A witness goes into protection: a new name in another state, and never seen in New Harrow again. */
export function witnessProtection(c: Ctx, p: Person) {
  const { w } = c;
  chron(w, { kind: 'witsec', text: `${nm(p)} left New Harrow with two marshals and a suitcase. ${p.sex === 'm' ? 'He' : 'She'} has another name now, somewhere with no winters.`, people: [p.id], houses: [p.houseId], weight: 3, public: true });
  dieFn(c, p, 'witsec');
}

import { die as dieFn } from './life';
import { isA } from './data/rackets';

// ---------------------------------------------------------------- player-facing helpers

export function caseFor(w: World, id: number): Investigation | undefined { return (w.cases ?? []).find((x) => x.id === id); }
export function defendantOf(inv: Investigation, pid: number): Defendant | undefined { return inv.defendants?.find((d) => d.id === pid); }
export const lawyerNames = ['Morris Abelman', 'Thaddeus Quill', 'Leonard Sapperstein', 'Francis X. Delahunt', 'Carmine Vitale', 'Harold Weintraub'];
export function bestLawyer(w: World): string { return lawyerNames[Math.floor(dateOf(w.day).y / 9) % lawyerNames.length]; }
void age;
