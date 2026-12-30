// Crackdowns: the state goes to war with one outfit. A named man leads it, a task force does the work, and political
// will keeps it alive. It is fought on two fronts. In the street: raids, a neighbourhood saturated with uniforms, and,
// against an outfit that shoots back, an ambush on a country road. In the shadows: the case it builds, the witnesses
// it needs, the man on the task force who takes an envelope, the official everything depends on, the rival the target
// feeds it, the alderman who cuts its budget. It ends when it has its scalps, when the will runs out, or when it has
// been turned on somebody else.
import { Caller, type Offer } from './directors/caller';
import { anew } from './again';
import { frontHelp } from './connected';
import { afterRaid } from './places/raided';
import { YEAR, yearOf } from './calendar';
import type { Agency, Crackdown, CrackStance, Investigation, Outfit, Person, SeatKind, Venue, World } from './types';
import { chron, has, isAlive, isInside, nid, P, remember, skill, type Ctx } from './world';
import { members } from './outfits';
import { first, He, his, him, nm, numberWord, he } from './text';
import { makePerson } from './gen';
import { liveOutfits, newHouseFor } from './family';
import { addEvidence, addHeat as personHeat, addOutfitHeat, addOutrage, casesAgainst, ensureLaw, fedSerious, openCase } from './law';
import { crusading, fedCover, HOLD_FACTOR, holdOf, holderOf, officeName, policeCover, seatOpen, seatsOf, touchHolds } from './seats';
import { addHeat as hoodHeat, claimVenue, moveSentiment, venuesOf } from './street';
import { delegated, raise } from './events';
import { brew } from './brew';
import { die } from './life';
import { failedHit, murder } from './acts';
import { releaseFromPrison, sendToPrison } from './prison';
import { SHUT, shutShare } from './force/kit';
import { isA } from './data/rackets';

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const me = (w: World) => w.people[w.player.charId];
const clamp = (n: number, lo = 0, hi = 100) => Math.max(lo, Math.min(hi, n));

export const activeCrackdowns = (w: World) => (w.crackdowns ?? []).filter((x) => !x.ended);
export function crackdownOn(w: World, oid: number | null | undefined): Crackdown | undefined {
  if (oid === null || oid === undefined) return undefined;
  return (w.crackdowns ?? []).find((x) => !x.ended && x.target === oid);
}
export const crackdownById = (w: World, id: number) => (w.crackdowns ?? []).find((x) => x.id === id);
export const STANCE_LABEL: Record<CrackStance, string> = {
  lie_low: 'lying low', fight: 'fighting in the street', buy: 'buying the task force', witnesses: 'going after the witnesses',
  bottleneck: 'going after the man himself', feed: 'feeding it somebody else', strings: 'pulling strings at City Hall',
};

function log(cd: Crackdown, front: 'street' | 'shadow' | 'state', day: number, text: string) {
  cd.log.push({ day, text, front });
  if (cd.log.length > 40) cd.log.splice(0, cd.log.length - 40);
}

// ---------------------------------------------------------------- what kind of outfit it is

/** How disciplined an outfit is: whether it meets the state with patience and envelopes, or with a tommy gun. */
export function discipline(w: World, o: Outfit): number {
  const boss = P(w, o.boss);
  let d = ({ family: 0.6, syndicate: 0.65, crew: 0.4, gang: 0.2 } as Record<string, number>)[o.kind] ?? 0.4;
  if (boss && isAlive(boss)) {
    if (has(boss, 'patient')) d += 0.1;
    if (has(boss, 'sharp')) d += 0.05;
    if (has(boss, 'oldschool')) d += 0.04;
    if (has(boss, 'hotblooded')) d -= 0.15;
    if (has(boss, 'gambler')) d -= 0.05;
    if (has(boss, 'drinker')) d -= 0.04;
    d += (skill(boss, 'cunning') - 10) * 0.01;
  }
  if (w.commission?.seats.includes(o.id)) d += 0.08;
  d += Math.max(0, policeCover(w, o.id)) * 0.08;
  return clamp(d, 0.05, 0.95);
}

/** Outfits the target could hand to the task force: the gangs, the crews, the syndicates; a family only in extremity. */
export function feedable(w: World, o: Outfit): Outfit[] {
  // A family that hands another family to the government is doing the one thing none of them forgive: only a
  // blood grudge gets it that far. Everybody else in the city (the crews, the combinations, the gangs) is fair game.
  return liveOutfits(w).filter((x) => x.id !== o.id && members(w, x).length >= 2 && !(o.kind === 'family' && x.kind === 'family' && (o.grudges?.[x.id] ?? 0) < 60))
    .map((x) => ({ x, s: (x.kind !== 'family' ? 30 : 0) + (o.grudges?.[x.id] ?? 0) / 4 + (x.heat ?? 0) / 2 + (x.narcotics ? 12 : 0) + (x.turf.some((h) => o.turf.includes(h)) ? 15 : 0) - (crackdownOn(w, x.id) ? 20 : 0) }))
    .sort((a, b) => b.s - a.s).slice(0, 5).map((y) => y.x);
}

const STRINGS: Record<'city' | 'federal', Partial<Record<SeatKind, number>>> = {
  city: { mayor: 1, governor: 0.9, council: 0.35, ward: 0.2, da: 0.8, commissioner: 0.6, editor: 0.6, columnist: 0.35, judge: 0.25 },
  federal: { usattorney: 1, fbi: 0.8, governor: 0.35, mayor: 0.2, editor: 0.35, columnist: 0.2, council: 0.05 },
};
/** How much of the political machine an outfit can lean on against this kind of crackdown. */
export function politicalHold(w: World, oid: number, level: 'city' | 'federal'): number {
  let n = 0;
  for (const s of seatsOf(w)) {
    const wt = STRINGS[level][s.kind];
    if (!wt || s.holder === undefined || !seatOpen(w, s)) continue;
    const f = HOLD_FACTOR[holdOf(w, s, oid)];
    if (f > 0.25) n += f * wt;
  }
  return Math.min(3, n);
}
/** The one of them who has the most of a voice in it, and is held by this outfit. */
export function bestString(w: World, oid: number, level: 'city' | 'federal'): Person | undefined {
  return seatsOf(w).filter((s) => STRINGS[level][s.kind] && s.holder !== undefined && seatOpen(w, s) && HOLD_FACTOR[holdOf(w, s, oid)] > 0.25)
    .sort((a, b) => HOLD_FACTOR[holdOf(w, b, oid)] * STRINGS[level][b.kind]! - HOLD_FACTOR[holdOf(w, a, oid)] * STRINGS[level][a.kind]!).map((s) => holderOf(w, s)).find((p) => p && isAlive(p));
}

export function caseOf(w: World, cd: Crackdown): Investigation | undefined {
  return cd.case !== undefined ? (w.cases ?? []).find((x) => x.id === cd.case) : undefined;
}

/** The people the crackdown's case is leaning on: men who turned, and civilians who saw something. */
export function witnessesOf(w: World, cd: Crackdown): Person[] {
  const inv = caseOf(w, cd);
  if (!inv || inv.phase === 'closed') return [];
  const out = new Map<number, Person>();
  for (const id of inv.sources) { const p = w.people[id]; const inf = (w.informants ?? []).find((x) => x.person === id); if (isAlive(p) && inf?.kind === 'flipped') out.set(id, p); }
  for (const e of inv.evidence) if (!e.lost && e.kind === 'witness' && e.source !== undefined) { const p = w.people[e.source]; if (isAlive(p) && p.outfitId !== cd.target) out.set(p.id, p); }
  return [...out.values()].slice(0, 4);
}

// ---------------------------------------------------------------- the named man and his task force

const OPERATIONS = ['Cold Cellar', 'Winter Wheat', 'Quiet Bell', 'Brass Tacks', 'Glass House', 'High Water', 'Open Book', 'Night Ferry', 'Iron Lantern',
  'Salt Marsh', 'Long Division', 'Tollgate', 'Black Ledger', 'Harvest Moon', 'Clean Sweep', 'Plumb Line', 'Lamplighter', 'Short Fuse', 'Deep Water', 'Bell Tower'];

function newLawman(c: Ctx, role: string, level: 'city' | 'federal', honest: boolean | undefined, ages: [number, number]): Person {
  const { w, rng } = c;
  const year = yearOf(w.day);
  const pool = level === 'city' ? (year < 1950 ? ['irish', 'irish', 'anglo', 'jewish'] : ['irish', 'italian', 'anglo', 'jewish', 'black'])
    : (year < 1960 ? ['anglo', 'anglo', 'irish', 'jewish'] : ['anglo', 'irish', 'jewish', 'italian', 'black']);
  const her = rng.pick(pool) as Person['heritage'];
  const hood = rng.int(0, w.hoods.length - 1);
  const house = newHouseFor(c, her, hood);
  house.law = true;
  const female = year >= 1975 && rng.chance(year >= 1990 ? 0.3 : 0.15);
  const p = makePerson(c, { sex: female ? 'f' : 'm', age: rng.int(ages[0], ages[1]), heritage: her, houseId: house.id, last: house.name, hood, tier: 'full', role });
  house.head = p.id;
  p.skills.cunning = Math.min(20, p.skills.cunning + rng.int(1, 4));
  p.skills.nerve = Math.min(20, p.skills.nerve + rng.int(0, 3));
  p.ambition = { kind: 'rise', since: w.day };
  p.traits = p.traits.filter((t) => t !== 'honest' && t !== 'crooked');
  if (honest === true || (honest === undefined && rng.chance(level === 'federal' ? 0.65 : 0.45))) p.traits.push('honest');
  else if (rng.chance(0.35)) p.traits.push('crooked');
  p.standing = 20;
  return p;
}

const SEAT_TITLE: Partial<Record<SeatKind, string>> = { usattorney: 'United States attorney', fbi: 'special agent in charge', da: 'district attorney', commissioner: 'police commissioner', detectives: 'chief of detectives' };

/** 'the Silverblatt squad', however the name was written. */
export const theName = (name: string) => `the ${name.replace(/^the /i, '')}`;

function pickLead(c: Ctx, o: Outfit, level: 'city' | 'federal'): { lead: Person; title: string } {
  const { w, rng } = c;
  const s = crusading(w, level === 'federal' ? ['usattorney', 'fbi'] : ['da', 'commissioner', 'detectives'], o.id);
  const h = s ? holderOf(w, s) : undefined;
  if (s && h && !isInside(w, h)) return { lead: h, title: SEAT_TITLE[s.kind] ?? officeName(s.title) };
  const year = yearOf(w.day);
  const title = level === 'federal' ? (year >= 1967 ? 'chief of the federal strike force' : 'head of the federal rackets squad') : rng.chance(0.65) ? 'special prosecutor' : 'deputy police commissioner';
  const lead = newLawman(c, level === 'federal' ? 'agent' : title === 'special prosecutor' ? 'prosecutor' : 'captain', level, true, [34, 50]);
  lead.skills.nerve = Math.min(20, lead.skills.nerve + 2);
  lead.skills.presence = Math.min(20, lead.skills.presence + rng.int(1, 4));
  if (rng.chance(0.7) && !has(lead, 'climber')) lead.traits.push('climber');
  lead.standing = 35;
  return { lead, title };
}

function reasonFor(c: Ctx, o: Outfit): string {
  const { w, rng } = c;
  const law = ensureLaw(w);
  const narc = w.venues.some((v) => v.owner === o.id && isA(v.racket, 'drugs'));
  const war = w.wars.some((x) => !x.ended && (x.a === o.id || x.b === o.id));
  const opts: string[] = ['a grand jury report on the rackets that the papers printed in full'];
  if (narc) opts.push(`heroin in the schoolyards of ${w.hoods[o.turf[0] ?? 0]?.name ?? 'the city'}`);
  if (war) opts.push('a war that has filled the morning papers for a season');
  if (law.outrage > 40) opts.push('a city that has had enough, and says so in every editorial');
  if ((law.reformUntil ?? 0) > w.day) opts.push('a reform administration that promised it');
  if ((o.heat ?? 0) > 60) opts.push('the noise they have been making');
  return rng.pick(opts);
}

/** The state declares war on an outfit. */
export function startCrackdown(c: Ctx, o: Outfit, level: 'city' | 'federal', why: string, will?: number, inherit?: Crackdown): Crackdown | undefined {
  const { w, rng } = c;
  if (o.dissolved || crackdownOn(w, o.id)) return undefined;
  const law = ensureLaw(w);
  const picked = inherit ? { lead: P(w, inherit.lead), title: inherit.leadTitle } : pickLead(c, o, level);
  const lead = picked.lead && isAlive(picked.lead) ? picked.lead : pickLead(c, o, level).lead;
  const year = yearOf(w.day);
  const name = inherit ? inherit.name : level === 'federal' ? (year >= 1967 ? `Operation ${rng.pick(OPERATIONS)}` : `the ${lead.last} investigation`)
    : rng.pick([`the ${lead.last} inquiry`, `the ${lead.last} commission`, `the ${lead.last} squad`]);
  const force = inherit ? inherit.force.filter((id) => isAlive(w.people[id])) : [];
  if (!inherit) {
    const n = 3 + (level === 'federal' ? 1 : 0);
    for (let i = 0; i < n; i++) {
      const m = newLawman(c, level === 'federal' ? 'agent' : 'detective', level, undefined, [26, 44]);
      if (rng.chance(0.2) && !has(m, 'gambler')) m.traits.push('gambler');
      if (rng.chance(0.12) && !has(m, 'drinker')) m.traits.push('drinker');
      if (rng.chance(0.1) && !has(m, 'greedy')) m.traits.push('greedy');
      force.push(m.id);
    }
  }
  const men = members(w, o).length;
  const cd: Crackdown = {
    id: nid(w), level, target: o.id, name, lead: lead.id, leadTitle: picked.title, force, started: w.day, why,
    will: clamp(will ?? 55 + law.outrage / 4), appetite: Math.round(Math.min(16, 6 + men / 7 + (level === 'federal' ? 2 : 0))), scalps: 0,
    street: Math.min(50, o.heat ?? 0), fed: [], raids: 0, shootouts: 0, arrests: 0, dead: 0, copsDead: 0, log: [], from: inherit?.id,
  };
  (w.crackdowns ??= []).push(cd);
  if (!inherit) w.metrics.crackdownsStarted++;
  ensureCase(c, cd, o);
  addOutfitHeat(o, 8);
  const boss = P(w, o.boss);
  const fedLine = level === 'federal' ? 'a floor of the federal building, a budget nobody in City Hall can touch, and' : 'an office downtown, a telephone that is not tapped, and';
  log(cd, 'state', w.day, `${cap(picked.title)} ${nm(lead)} was given ${fedLine} ${numberWord(force.length)} ${level === 'federal' ? 'agents' : 'detectives'}. The reason given: ${why}.`);
  chron(w, {
    kind: 'crackdown', head: level === 'federal' ? `Federal war on ${o.name}` : `${cap(cd.name)} goes after ${o.name}`,
    text: `${cap(picked.title)} ${nm(lead)} stood on the courthouse steps and named ${o.name}${boss ? `, and ${nm(boss)} by name,` : ''} as the reason. ${has(lead, 'honest') ? `People who have tried say ${he2(lead)} cannot be bought.` : `Nobody yet knows what ${he2(lead)} costs.`} ${cap(why)}.`,
    people: [lead.id, ...(boss ? [boss.id] : [])], houses: [lead.houseId, ...(boss ? [boss.houseId] : [])], weight: 4, public: true,
  });
  const pl = me(w);
  if (pl && isAlive(pl) && pl.outfitId === o.id && !isInside(w, pl)) raise(c, 'crackdown', { cd: cd.id });
  return cd;
}
const he2 = (p: Person) => (p.sex === 'm' ? 'he' : 'she');

/** The case the crackdown is building: one already open against the outfit, or a new one under the named man. */
function ensureCase(c: Ctx, cd: Crackdown, o: Outfit): Investigation | undefined {
  const { w } = c;
  const cur = caseOf(w, cd);
  if (cur && cur.phase !== 'closed') return cur;
  const agency: Agency = cd.level === 'federal' ? 'federal' : 'da';
  const open = casesAgainst(w, o.id);
  let inv = open.find((x) => x.agency === agency) ?? open.find((x) => cd.level === 'federal' ? x.agency !== 'police' : true);
  if (!inv && open.length < 3) inv = openCase(c, agency, o, cd.why);
  if (!inv) return undefined;
  cd.case = inv.id;
  const lead = P(w, cd.lead);
  if (lead && isAlive(lead) && inv.phase !== 'indicted') inv.lead = lead.id;
  return inv;
}

// ---------------------------------------------------------------- the monthly round

/** Monthly: new crackdowns are declared; the open ones raid, shoot, build, buy and are bought. */
export function crackdownsMonthly(c: Ctx) {
  const { w } = c;
  maybeStart(c);
  for (const cd of activeCrackdowns(w)) tick(c, cd);
  if ((w.crackdowns?.length ?? 0) > 40) w.crackdowns = w.crackdowns!.filter((x) => !x.ended || w.day - x.ended < 30 * YEAR).slice(-40);
}

function maybeStart(c: Ctx) {
  const { w, rng } = c;
  const year = yearOf(w.day);
  const active = activeCrackdowns(w);
  if (active.length >= (year < 1935 ? 1 : 2)) return;
  const law = ensureLaw(w);
  const reform = (law.reformUntil ?? 0) > w.day;
  for (const o of liveOutfits(w)) {
    if (crackdownOn(w, o.id)) continue;
    if ((w.crackdowns ?? []).some((x) => x.target === o.id && w.day - (x.ended ?? w.day) < 4 * YEAR)) continue;
    const heat = o.heat ?? 0;
    if (heat < 35) continue;
    if (members(w, o).length < 4) continue;
    let p = (heat - 35) / 700 * (0.6 + law.outrage / 50) * (reform ? 1.7 : 1);
    if (crusading(w, ['da', 'commissioner', 'detectives', 'usattorney', 'fbi'], o.id)) p *= 1.6;
    p *= Math.max(0.3, 1 - Math.max(0, policeCover(w, o.id)) * 0.3 - Math.max(0, fedCover(w, o.id)) * 0.3);
    if (!rng.chance(p)) continue;
    const fed = fedSerious(w) && (heat > 55 || o.narcotics || !!w.commission?.seats.includes(o.id)) && rng.chance(0.65);
    const level = fed ? 'federal' : 'city', why = reasonFor(c, o);
    // the player's own outfit gets word first, and a while to do something about it
    if (brew(c, o, level, why)) continue;
    startCrackdown(c, o, level, why);
    return;
  }
}

function tick(c: Ctx, cd: Crackdown) {
  const { w, rng } = c;
  const o = w.outfits[cd.target];
  if (!o || o.dissolved) return end(c, cd, cd.scalps >= cd.appetite * 0.4 ? 'victory' : 'gone');
  let lead = P(w, cd.lead);
  if (!lead || !isAlive(lead) || isInside(w, lead)) {
    lead = successor(c, cd, o, !lead || !isAlive(lead) ? 'died' : 'gone');
    if (!lead) return;
  }
  const months = (w.day - cd.started) / 30.44;
  const law = ensureLaw(w);
  const disc = discipline(w, o);
  // the state's will: it fades unless the papers feed it
  let dw = -2.6 + law.outrage / 35 + ((law.reformUntil ?? 0) > w.day ? 1 : 0) + (cd.level === 'federal' && fedSerious(w) ? 0.5 : 0) + (has(lead, 'climber') ? 0.5 : 0);
  if ((o.heat ?? 0) < 20) dw -= 1.2;
  dw -= politicalHold(w, o.id, cd.level) * 0.6;
  // budgets are questioned, the newspapers get bored, the detectives want their old precincts back
  if (months > 18) dw -= (months - 18) / 18;
  cd.will = clamp(cd.will + dw);
  const boss = P(w, o.boss);
  const playerRuns = !!boss && boss.id === w.player.charId && !delegated(w, 'law') && !w.player.auto;
  if (!playerRuns && (cd.stanceDay === undefined || w.day - cd.stanceDay > 120)) chooseStance(c, cd, o, disc);
  if (cd.stance === 'lie_low') lieLow(c, cd, o);
  streetFront(c, cd, o, disc);
  shadowFront(c, cd, o, playerRuns);
  if (cd.ended) return;
  if (cd.scalps >= cd.appetite) end(c, cd, 'victory');
  else if (cd.will <= 0) end(c, cd, 'collapse');
  else if (months > 54) end(c, cd, 'spent');
  void rng;
}

/** The named man is dead, or gone, or in a cell. Somebody else is handed the files, and it is never quite the same. */
function successor(c: Ctx, cd: Crackdown, o: Outfit, how: 'died' | 'gone' | 'killed'): Person | undefined {
  const { w, rng } = c;
  const old = P(w, cd.lead);
  cd.will -= how === 'killed' ? 0 : 15;
  if (cd.will <= 5) { end(c, cd, how === 'killed' ? 'killed' : 'collapse'); return undefined; }
  const next = cd.force.map((id) => w.people[id]).filter((p) => isAlive(p) && !isInside(w, p) && p.id !== cd.inside).sort((a, b) => skill(b, 'cunning') - skill(a, 'cunning'))[0]
    ?? newLawman(c, cd.level === 'federal' ? 'agent' : 'prosecutor', cd.level, rng.chance(0.5), [36, 55]);
  cd.force = cd.force.filter((id) => id !== next.id);
  cd.lead = next.id;
  const inv = caseOf(w, cd);
  if (inv && inv.phase !== 'closed' && inv.phase !== 'indicted') inv.lead = next.id;
  log(cd, 'state', w.day, `${old ? nm(old) : 'The lead'} ${how === 'died' ? 'died' : how === 'killed' ? 'was killed' : 'was gone'}, and ${nm(next)} was handed the files. ${how === 'killed' ? '' : 'Nobody on the task force thought it would be the same.'}`);
  void o;
  return next;
}

function chooseStance(c: Ctx, cd: Crackdown, o: Outfit, disc: number) {
  const { w, rng } = c;
  const boss = P(w, o.boss);
  const b = (t: string) => !!boss && has(boss, t);
  const months = (w.day - cd.started) / 30.44;
  const opts: [CrackStance, number][] = [
    ['lie_low', 1 + disc + (b('patient') ? 0.8 : 0)],
    ['fight', (1 - disc) * 1.6 + (b('hotblooded') ? 1 : 0) - (o.kind === 'family' ? 0.5 : 0)],
    ['buy', cd.inside === undefined && o.cash > buyCost(cd) * 1.2 ? 0.8 + disc * 1.2 : 0],
    ['witnesses', witnessesOf(w, cd).length ? 0.8 + (b('cruel') || b('vindictive') ? 0.6 : 0) : 0],
    ['feed', o.kind !== 'gang' && feedable(w, o).length ? 0.5 + disc * 0.8 : 0],
    ['strings', politicalHold(w, o.id, cd.level) > 0.3 ? politicalHold(w, o.id, cd.level) * 1.5 : 0],
    // the McCluskey answer: only an outfit with the discipline to keep its mouth shut afterwards, and only when the
    // man is winning
    ['bottleneck', months >= 3 && cd.will >= 50 && disc >= 0.45 && cd.struck === undefined ? 0.2 + (b('cruel') || b('vindictive') || b('proud') ? 0.5 : 0) + (cd.scalps >= cd.appetite * 0.4 ? 0.3 : 0) : 0],
  ];
  const pick = rng.weighted(opts, (x) => x[1])?.[0] ?? 'lie_low';
  if (pick !== cd.stance) log(cd, 'shadow', w.day, `${cap(o.name)} ${({ lie_low: 'went quiet. The card games moved to cellars, and the men stopped buying cars.', fight: 'decided to fight it out in the street.', buy: 'started looking for the man on the task force with a price.', witnesses: 'started asking where the witnesses live.', bottleneck: 'stopped talking about the task force, and started talking about the man who runs it.', feed: 'started talking to the task force about somebody else.', strings: 'called in its friends at City Hall.' } as Record<CrackStance, string>)[pick]}`);
  cd.stance = pick;
  cd.stanceDay = w.day;
}

function lieLow(c: Ctx, cd: Crackdown, o: Outfit) {
  const { w, rng } = c;
  cd.street *= 0.75;
  cd.will -= 1;
  o.heat = (o.heat ?? 0) * 0.97;
  o.goal = { kind: 'quiet', since: o.goal?.kind === 'quiet' ? o.goal.since : w.day };
  // the loudest places close of their own accord, and earn nothing, and cannot be raided
  const loud = venuesOf(w, o).filter((v) => v.racket && !(v.closedUntil && v.closedUntil > w.day) && v.heat > 25);
  for (const v of loud.slice(0, 2)) if (rng.chance(0.4)) v.closedUntil = w.day + rng.int(30, 75);
}

// ---------------------------------------------------------------- the street

function streetFront(c: Ctx, cd: Crackdown, o: Outfit, disc: number) {
  const { w, rng } = c;
  const open = venuesOf(w, o).filter((v) => v.racket && !(v.closedUntil && v.closedUntil > w.day));
  const intensity = (cd.will / 100) * 0.6 + cd.street / 200 + (cd.stance === 'lie_low' ? -0.15 : 0) + (cd.stance === 'fight' ? 0.15 : 0);
  if (open.length && rng.chance(Math.min(0.85, 0.25 + intensity * 0.5))) raid(c, cd, o, open);
  // uniforms on every corner: the rackets in their neighbourhoods earn less
  for (const h of o.turf.slice(0, 4)) hoodHeat(w, h, 3 + cd.will / 25);
  // the shooting war, against an outfit that shoots back
  const pr = Math.max(0, (1 - disc) - 0.45) * 0.4 + (cd.stance === 'fight' ? 0.12 : 0) + cd.street / 700;
  if (rng.chance(pr)) shootout(c, cd, o, disc);
  cd.street = clamp(cd.street * 0.88 + (cd.stance === 'fight' ? 7 : 0));
}

/** Axes, wagons and photographers. A man on the task force who takes an envelope makes the phone ring first. */
function raid(c: Ctx, cd: Crackdown, o: Outfit, open: Venue[], only?: Venue): string {
  const { w, rng } = c;
  const pl = me(w);
  // against the player's outfit they stop for the season once a third of its places are padlocked: a squad needs something left to raid
  if (!only && pl && !w.player.auto && pl.outfitId === o.id && shutShare(w, o) >= SHUT) return '';
  const hits = only ? [only] : rng.shuffle(open.slice()).slice(0, rng.int(1, Math.min(3, open.length)));
  const insideOk = cd.inside !== undefined && isAlive(P(w, cd.inside));
  const tipped: Venue[] = [], done: Venue[] = [];
  for (const v of hits) {
    if (!only && cd.warned?.[v.id] && cd.warned[v.id] > w.day) { tipped.push(v); continue; }
    // the player hears first, when somebody on the inside or at the precinct makes the call
    const mineToKnow = !only && pl && isAlive(pl) && !w.player.auto && pl.outfitId === o.id && (v.manager === pl.id || pl.rank === 'boss' || (pl.rank === 'capo' && P(w, v.manager)?.capo === pl.id));
    const warn = insideOk ? 0.65 : Math.max(0, policeCover(w, o.id, v.hood)) * (cd.level === 'federal' ? 0.2 : 0.5);
    if (mineToKnow && rng.chance(warn) && !w.pending.some((d) => d.kind === 'cd_raid')) { raise(c, 'cd_raid', { cd: cd.id, venue: v.id }); continue; }
    if (!only && rng.chance(warn)) { tipped.push(v); continue; }
    done.push(v);
  }
  if (!done.length) {
    if (tipped.length) log(cd, 'street', w.day, `The task force hit ${tipped[0].name} on ${tipped[0].street} at dawn and found coffee cups and a calendar. Somebody had made a telephone call.`);
    return tipped.length ? 'They found nothing.' : '';
  }
  const inv = caseOf(w, cd);
  const arrested: Person[] = [];
  let seized = 0;
  for (const v of done) {
    v.closedUntil = Math.max(v.closedUntil ?? 0, w.day + Math.round(rng.int(60, 170) * frontHelp(w, v)));
    afterRaid(c, v);
    seized += v.stash; v.stash = 0;
    v.heat *= 0.4;
    const mgr = v.pit === undefined ? P(w, v.manager) : undefined;
    if (mgr && isAlive(mgr) && !isInside(w, mgr) && rng.chance(0.6)) {
      arrested.push(mgr);
      personHeat(mgr, 10);
      if (inv && inv.phase !== 'closed') addEvidence(inv, 'physical', mgr.id, rng.int(3, 7), w.day, `ledgers seized at ${v.name}`);
      if (mgr.id !== w.player.charId) mgr.prisonUntil = w.day + rng.int(10, 60);
      cd.scalps += mgr.rank === 'capo' ? 0.5 : 0.25;
      cd.arrests++;
      w.metrics.arrests++;
    }
  }
  const cash = Math.round(Math.min(Math.max(0, o.cash), 400 * done.length) * 0.5);
  o.cash -= cash;
  cd.raids++;
  w.metrics.crackdownRaids++;
  // a raid with something to show the cameras feeds the task force; a raid on an empty room is a joke in the papers
  cd.will = clamp(cd.will + (arrested.length || seized + cash > 300 ? 1.5 : -1.5));
  const names = done.slice(0, 3).map((v) => v.name);
  const text = `The task force came through ${w.hoods[done[0].hood]?.name ?? 'the neighbourhood'} with ${rng.pick(['axes and a photographer', 'two wagons and a man from the Ledger', 'sledgehammers and warrants signed at midnight', 'forty men and a newsreel camera'])}. ${cap(names.join(', '))}${done.length > 3 ? ` and ${done.length - 3} more` : ''} ${done.length === 1 ? 'was' : 'were'} padlocked.${arrested.length ? ` ${arrested.slice(0, 2).map(nm).join(' and ')} ${arrested.length === 1 ? 'was' : 'were'} taken downtown.` : ''}${seized + cash > 600 ? ` They counted $${(Math.round((seized + cash) / 100) * 100).toLocaleString()} on a table for the cameras.` : ''}`;
  log(cd, 'street', w.day, text);
  chron(w, { kind: 'raid', head: rng.pick([`${cap(cd.name)} raids ${o.name}`, `Padlocks in ${w.hoods[done[0].hood]?.name ?? 'the city'}`, 'Dawn raids']), text, people: arrested.map((p) => p.id), houses: [...new Set(arrested.map((p) => p.houseId))], weight: 3, public: true });
  if (pl && arrested.includes(pl)) raise(c, 'notice', { title: 'Taken downtown', text: `They walked you out of ${done.find((v) => v.manager === pl.id)?.name ?? 'the place'} in front of the whole street and held you for three days in a room with no clock. You said nothing. Your lawyer had you out by Thursday, but your name is in the file now.` });
  return text;
}

const ROAD = ['a bend in the river road outside Fresh Kills', 'the parking lot of a roadhouse on the Turnpike', 'a farm lane upstate, at a mailbox', 'a tenement roof on {street}', 'a red light on {street}', 'the back of a garage on {street}', 'a ferry slip at four in the morning'];

/** The law shoots it out with an outfit that will not go quietly. The papers have a field day. */
function shootout(c: Ctx, cd: Crackdown, o: Outfit, disc: number) {
  const { w, rng } = c;
  const men = members(w, o).filter((x) => !isInside(w, x) && x.rank !== 'boss' && x.id !== w.player.charId && !(x.hiding && x.hiding > w.day));
  if (!men.length) return;
  const hot = men.sort((a, b) => (b.heat ?? 0) + (has(b, 'hotblooded') ? 20 : 0) - (a.heat ?? 0) - (has(a, 'hotblooded') ? 20 : 0)).slice(0, 6);
  const crew = rng.shuffle(hot).slice(0, Math.min(hot.length, rng.int(2, 4)));
  const lead = P(w, cd.lead);
  const anyStreet = w.venues.find((v) => v.owner === o.id)?.street ?? 'the avenue';
  const where = rng.pick(ROAD).replace('{street}', anyStreet);
  const killed: Person[] = [], taken: Person[] = [];
  for (const m of crew) {
    if (rng.chance(0.5 - skill(m, 'cunning') / 60 + (cd.stance === 'fight' ? 0.05 : 0))) killed.push(m);
    else if (rng.chance(0.5)) taken.push(m);
  }
  const cops = rng.chance(0.1 + (1 - disc) * 0.15) ? (rng.chance(0.8) ? 1 : 2) : 0;
  for (const m of killed) {
    die(c, m, 'shot by the police', lead?.id);
    if (lead && isAlive(lead)) for (const id of [m.father, m.mother, m.spouse, ...m.children]) { const k = P(w, id); if (isAlive(k) && k.tier === 'full') remember(w, k.id, lead.id, { kind: 'wound', act: 'shot_down_kin', w: 34, victim: m.id }); }
  }
  const inv = caseOf(w, cd);
  for (const m of taken) {
    sendToPrison(c, m, 'halloran', w.day + rng.int(60, 150), 'assault on a police officer', inv?.id, true);
    if (inv && inv.phase !== 'closed') addEvidence(inv, 'physical', m.id, rng.int(6, 10), w.day, `guns recovered at ${where}`);
    cd.arrests++;
    w.metrics.arrests++;
  }
  cd.shootouts++; w.metrics.lawShootouts++;
  cd.dead += killed.length; w.metrics.cutDown += killed.length;
  cd.scalps += killed.length * 0.6 + taken.length * 0.3;
  if (cops) {
    cd.copsDead += cops; w.metrics.copsKilled += cops;
    addOutrage(w, 14 * cops, o.id);
    addOutfitHeat(o, 15);
    cd.will = clamp(cd.will + 12 * cops);
    cd.street = clamp(cd.street + 25);
    cd.appetite += 1;
  } else {
    cd.will = clamp(cd.will + 4);
    cd.street = clamp(cd.street - 10);
  }
  const theirs = crew.length;
  const text = killed.length
    ? `They were waiting at ${where} with ${rng.pick(['a Browning automatic rifle, two shotguns', 'riot guns and a borrowed machine gun', 'shotguns', 'more guns than the men in the car had ever seen in one place'])} and the patience of men who had been told what ${o.name} would do if given the chance. ${numberWord(theirs).replace(/^./, (x) => x.toUpperCase())} men of ${o.name} came; ${killed.map(nm).join(', ')} did not leave. ${rng.pick(['Afterwards they counted the holes in the car and stopped at ninety.', 'The photographers were allowed close enough to get the blood on the running board.', 'The papers printed the pictures on the front page, and nobody complained.'])}${cops ? ` ${cops === 1 ? 'A detective' : 'Two detectives'} died there too, and the city will want somebody to pay for ${cops === 1 ? 'him' : 'them'}.` : ''}`
    : `A gunfight at ${where}: ${o.name} against the task force, for a minute and a half.${taken.length ? ` ${taken.map(nm).join(' and ')} came out with ${taken.length === 1 ? 'his' : 'their'} hands up.` : ' Everybody ran.'}${cops ? ` ${cops === 1 ? 'A detective' : 'Two detectives'} did not get up.` : ''}`;
  log(cd, 'street', w.day, text);
  chron(w, { kind: 'shootout', head: killed.length ? rng.pick([`${killed.length === 1 ? 'Gunman' : `${numberWord(killed.length).replace(/^./, (x) => x.toUpperCase())} gunmen`} killed by police`, 'Shot down at dawn', `The end of the road for ${o.name}'s men`]) : cops ? 'Detective killed in gun battle' : 'Gun battle', text, people: [...killed, ...taken].map((p) => p.id), houses: [...new Set([...killed, ...taken].map((p) => p.houseId))], weight: killed.length || cops ? 4 : 3, public: true });
  const pl = me(w);
  if (pl && isAlive(pl) && pl.outfitId === o.id && killed.some((k) => k.houseId === pl.houseId)) raise(c, 'notice', { title: 'Shot down', text: `${killed.filter((k) => k.houseId === pl.houseId).map(nm).join(' and ')} died at ${where}, in a car full of holes. The newsreel men were there before the priest.` });
}

// ---------------------------------------------------------------- the shadows

function shadowFront(c: Ctx, cd: Crackdown, o: Outfit, playerRuns: boolean) {
  const { w, rng } = c;
  const inv = ensureCase(c, cd, o);
  // the man inside: warnings, files that go missing, and the chance that somebody notices
  const ins = P(w, cd.inside);
  if (cd.inside !== undefined) {
    if (!isAlive(ins) || !cd.force.includes(ins.id) || isInside(w, ins)) cd.inside = undefined;
    else {
      o.cash -= cd.level === 'federal' ? 500 : 250;
      if (inv && inv.phase !== 'closed' && rng.chance(0.22)) {
        const e = inv.evidence.find((x) => !x.lost && x.kind !== 'wiretap');
        if (e) { e.lost = true; e.what += ' (it went missing from the task force\'s own files)'; }
      }
      cd.known = true;
      if (rng.chance(0.02 + cd.will / 3500)) burnInside(c, cd, o, ins);
    }
  }
  if (playerRuns) return;
  const boss = P(w, o.boss);
  const by = boss && isAlive(boss) && boss.id !== w.player.charId ? boss : members(w, o).find((x) => x.rank === 'underboss' && x.id !== w.player.charId);
  if (!by) return;
  switch (cd.stance) {
    case 'buy': if (cd.inside === undefined && o.cash > buyCost(cd) && rng.chance(0.4)) tryBuy(c, cd, o, by); break;
    case 'witnesses': { const ws = witnessesOf(w, cd); if (ws.length && rng.chance(0.3)) leanOnWitness(c, cd, o, by, rng.pick(ws).id, rng.chance(0.35) ? 'kill' : rng.chance(0.5) ? 'scare' : 'pay'); break; }
    case 'feed': { const r = feedable(w, o).find((x) => !cd.fed.includes(x.id)); if (r && rng.chance(0.22)) feedRival(c, cd, o, r, by); break; }
    case 'strings': if (rng.chance(0.35) && (cd.pulled === undefined || w.day - cd.pulled > 120)) pullStrings(c, cd, o, by); break;
    case 'bottleneck': if (cd.struck === undefined && rng.chance(0.3)) hitTheLead(c, cd, o, by); break;
  }
}

/** The man on the task force who took the envelope is found out. */
function burnInside(c: Ctx, cd: Crackdown, o: Outfit, ins: Person) {
  const { w, rng } = c;
  cd.inside = undefined;
  cd.force = cd.force.filter((id) => id !== ins.id);
  w.metrics.insideBurned++;
  cd.will = clamp(cd.will + 10);
  addOutrage(w, 6, o.id);
  sendToPrison(c, ins, 'halloran', w.day + rng.int(90, 200), 'bribery', undefined, true);
  ensureLaw(w).scandals.push({ day: w.day, text: `A member of ${cd.name} was arrested in ${his(ins)} own office: ${nm(ins)}, who had been taking money from ${o.name}.` });
  w.metrics.scandals++;
  log(cd, 'shadow', w.day, `${nm(ins)}, who had been taking ${o.name}'s money, was arrested at ${his(ins)} own desk. ${He(ins)} has not said yet what ${he2(ins)} will trade for a shorter sentence.`);
  chron(w, { kind: 'scandal', head: 'Task force man arrested', text: `${nm(ins)} of ${cd.name} was led out of the federal building in handcuffs, accused of selling the task force's secrets to ${o.name}.`, people: [ins.id], houses: [ins.houseId], weight: 3, public: true });
  const inv = caseOf(w, cd);
  const boss = P(w, o.boss);
  if (inv && inv.phase !== 'closed' && boss) addEvidence(inv, 'witness', boss.id, rng.int(5, 10), w.day, `${nm(ins)}, who says who paid ${him(ins)}`, ins.id);
}

const WEAKNESS: Record<string, string> = { gambler: 'owes a bookmaker in Steinway Corners more than a year of his salary', drinker: 'drinks his lunch, and his dinner', greedy: 'has a wife with expensive tastes and a salary that does not cover them', crooked: 'has taken money before', philanderer: 'keeps a girl in an apartment his wife does not know about' };
export function weaknessOf(p: Person): string | undefined {
  for (const t of ['crooked', 'gambler', 'greedy', 'philanderer', 'drinker']) if (has(p, t)) return WEAKNESS[t].replace(/\bhis\b/g, his(p)).replace(/\bhe\b/g, he2(p));
  return undefined;
}
/** The chance a man on the task force takes the money. */
export function buyChance(w: World, cd: Crackdown, agent: Person, by: Person): number {
  let p = 0.12 + skill(by, 'cunning') / 80 + (has(agent, 'crooked') ? 0.45 : 0) + (has(agent, 'gambler') ? 0.22 : 0) + (has(agent, 'greedy') ? 0.2 : 0) + (has(agent, 'philanderer') ? 0.1 : 0) + (has(agent, 'drinker') ? 0.08 : 0) - (has(agent, 'honest') ? 0.5 : 0);
  if (by.outfitId !== null) p += Math.max(0, cd.level === 'federal' ? fedCover(w, by.outfitId) : policeCover(w, by.outfitId)) * 0.2;
  return clamp(p, 0.02, 0.9);
}
export const buyCost = (cd: Crackdown) => (cd.level === 'federal' ? 5000 : 2500);

/** What is read of something that somebody did about the crackdown. The lines go round when it was the player (again.ts), so they are written with
 *  {who} and {he} in them, and filled in afterwards. */
function came(c: Ctx, cd: Crackdown, by: Person, key: string, lines: readonly string[], who: Person | undefined, more: Record<string, string> = {}): string {
  const line = by.id === c.w.player.charId ? anew(c, `cd:${key}`, lines) : lines[0];
  const say: Record<string, string> = { ...(who ? { who: nm(who), he: he2(who), He: He(who), his: his(who), him: him(who) } : {}), cd: cd.name, Cd: cap(cd.name), ...more };
  return line.replace(/\{(\w+)\}/g, (_m, k: string) => say[k] ?? '');
}
/** An envelope for a man on the task force. If he takes it, the outfit has eyes inside; if not, he tells. */
export function tryBuy(c: Ctx, cd: Crackdown, o: Outfit, by: Person, agentId?: number): string {
  const { w, rng } = c;
  const pool = cd.force.map((id) => w.people[id]).filter((p) => isAlive(p) && !isInside(w, p) && !(cd.bought ?? []).includes(p.id));
  const agent = agentId !== undefined ? pool.find((p) => p.id === agentId) : pool.sort((a, b) => buyChance(w, cd, b, by) - buyChance(w, cd, a, by))[0];
  if (!agent) return 'There is nobody left on the task force worth trying.';
  const cost = buyCost(cd);
  o.cash -= cost;
  if (rng.chance(buyChance(w, cd, agent, by))) {
    cd.inside = agent.id;
    cd.known = true;
    w.metrics.insideMen++;
    remember(w, agent.id, by.id, { kind: 'debt', act: 'offered_bribe', w: 10 });
    touchHolds();
    log(cd, 'shadow', w.day, `${cap(o.name)} has a man inside ${cd.name}. ${w.player.fog && me(w)?.outfitId !== o.id ? '' : `It is ${nm(agent)}.`}`.trim());
    return came(c, cd, by, 'bought', [
      '{who} took the envelope in a church, counted it in the confessional, and said {he} would call when there was something to say. You have somebody inside {cd}.',
      '{who} put it in the lining of {his} hat without opening it, and asked after your family. {He} rang that night, and let it ring once, to see whether the number worked. You have somebody inside {cd}.',
      '{who} said that {he}\'d have to think about it, and thought about it for as long as it takes to drink a cup of coffee. You have somebody inside {cd}.',
    ], agent);
  }
  (cd.bought ??= []).push(agent.id);
  cd.will = clamp(cd.will + 8);
  const inv = caseOf(w, cd);
  if (inv && inv.phase !== 'closed') addEvidence(inv, 'witness', by.id, rng.int(4, 8), w.day, `${nm(agent)}, who was offered money and reported it`, agent.id);
  personHeat(by, 10);
  remember(w, agent.id, by.id, { kind: 'slight', act: 'offered_bribe', w: 20 });
  log(cd, 'shadow', w.day, `Somebody offered ${nm(agent)} of the task force an envelope. ${He(agent)} took it straight to ${nm(P(w, cd.lead))}, and the newspapers had it by morning.`);
  return came(c, cd, by, 'refused', [
    '{who} looked at the envelope a long time, and then at you, and said {he} would see you in court. It was in the papers two days later. {Cd} has a new story to tell, and your name is in it.',
    '{who} counted it in front of you, out loud, and wrote you a receipt. There\'s a photograph of the receipt in the paper. {Cd} has your name on it, in ink.',
    '{who} held the envelope up to the light, and thanked you, and called two people in from the next room. It made the front page. They\'ve framed the envelope.',
  ], agent);
}

/** A witness is paid, frightened, or killed. */
export function leanOnWitness(c: Ctx, cd: Crackdown, o: Outfit, by: Person, wid: number, how: 'pay' | 'scare' | 'kill'): string {
  const { w, rng } = c;
  const wit = w.people[wid];
  const inv = caseOf(w, cd);
  if (!isAlive(wit) || !inv) return 'The witness is beyond reach.';
  const drop = () => { for (const e of inv.evidence) if (e.source === wid && !e.lost) { e.lost = true; e.what += ' (the witness stopped remembering)'; } };
  if (how === 'pay') {
    o.cash -= 1500;
    if (rng.chance(has(wit, 'honest') ? 0.15 : 0.6)) { drop(); log(cd, 'shadow', w.day, `A witness in ${theName(cd.name)} case moved to Florida, and bought a house there.`); return came(c, cd, by, 'paid', [
      '{who} took the money and remembered a sister in Florida. The case has one witness fewer.',
      '{who} took it, and asked whether the ticket could be for two. The grand jury sat for an hour and a quarter looking at an empty chair. The case has one witness fewer.',
      'There\'s been a postcard, with a flamingo on it and nothing written on the back. It\'s {who}\'s way of saying that it\'s warm. The case has one witness fewer.',
    ], wit); }
    cd.will = clamp(cd.will + 6); personHeat(by, 8);
    addEvidence(inv, 'witness', by.id, rng.int(4, 7), w.day, `${nm(wit)}, who was offered money to forget`, wid);
    return came(c, cd, by, 'told', [
      '{who} took the money to the task force. Now there is a second thing to testify about.',
      '{who} put the money down in front of the task force and the ticket on top of it. {He} had wanted to see Florida all {his} life, {he} told them. Now there are two things for {him} to swear to.',
    ], wit);
  }
  if (how === 'scare') {
    remember(w, wit.id, by.id, { kind: 'dread', act: 'threatened', w: 30 });
    if (rng.chance(0.5 + skill(by, 'presence') / 60 - (has(wit, 'honest') ? 0.2 : 0))) { drop(); log(cd, 'shadow', w.day, `A witness in ${theName(cd.name)} case told the grand jury ${he2(wit)} could not be sure of anything any more.`); return came(c, cd, by, 'scared', [
      'Two men stood outside {who}\'s building for a week, and said nothing to anybody. {He} told the grand jury {he} could not be sure of anything any more.',
      '{who} told the grand jury that it had been dark, and that {he}\'d had the wrong glasses on, and then that {he} didn\'t wear glasses. They let {him} go home.',
      'Nobody laid a finger on {who}. Somebody held the door for {him}, going out and coming in, for a week. On the day {he} couldn\'t have told them what street {he} lived on.',
    ], wit); }
    cd.will = clamp(cd.will + 5);
    addOutrage(w, 4, o.id);
    return came(c, cd, by, 'bold', [
      '{who} went to the task force about the men outside {his} building. They moved {him} to a hotel with a policeman on the door.',
      '{who} came down in {his} slippers and took the number of the car, and asked the two of them how they spelled their names. {He}\'s at a hotel now, with a policeman, and in very good spirits.',
    ], wit);
  }
  // kill
  const shooter = members(w, o).filter((m) => (m.rank === 'soldier' || m.rank === 'capo') && !isInside(w, m) && m.id !== w.player.charId).sort((a, b) => skill(b, 'nerve') - skill(a, 'nerve'))[0] ?? by;
  if (rng.chance(0.55 + skill(shooter, 'nerve') / 50 - (inv.agency === 'federal' && yearOf(w.day) >= 1970 ? 0.25 : 0))) {
    murder(c, shooter, wit, { reason: 'he was going to testify' });
    log(cd, 'shadow', w.day, yearOf(w.day) >= 1950 ? `A witness in ${theName(cd.name)} case was found in the trunk of a car at the airport.` : `A witness in ${theName(cd.name)} case was found dead, two days before the grand jury sat.`);
    return came(c, cd, by, 'silenced', [
      '{who} was expected at the courthouse at ten. The chair stood there until noon, and then somebody put it back against the wall. The case lost a witness. The city lost its patience.',
      'They waited for {who} at the courthouse until a boy came in with the evening paper. The case has no witness now. It has a great many reporters.',
      ...(yearOf(w.day) >= 1950 ? ['{who} was found in the trunk of a car in the long-term lot at the airport. The case lost a witness, and the city lost its patience.'] : []),
    ], wit);
  }
  failedHit(c, shooter, wit);
  cd.will = clamp(cd.will + 14);
  addOutrage(w, 10, o.id);
  return came(c, cd, by, 'missed', [
    '{shooter} missed. {who} is in a hotel now with two marshals and a reason to talk louder.',
    '{shooter} missed. {who} has had {his} picture taken, pointing at the hole. {He}\'ll be there on the day, {he} says, if they have to carry {him} in.',
  ], wit, { shooter: nm(shooter) });
}

/** Give the task force somebody else: a stash house, a ledger, a name. The wave goes where it is pointed. */
export function feedRival(c: Ctx, cd: Crackdown, o: Outfit, rival: Outfit, by: Person, sure = false): string {
  const { w, rng } = c;
  if (rival.dissolved || rival.id === o.id) return '';
  w.metrics.rivalsFed++;
  if (!cd.fed.includes(rival.id)) cd.fed.push(rival.id);
  const p = 0.42 + skill(by, 'cunning') / 50 + (cd.inside !== undefined ? 0.2 : 0) + (rival.narcotics ? 0.1 : 0) + (rival.heat ?? 0) / 250;
  let text: string;
  if (sure || rng.chance(clamp(p, 0.1, 0.92))) {
    const rc = crackdownOn(w, rival.id);
    const inv = casesAgainst(w, rival.id).find((x) => x.agency === (cd.level === 'federal' ? 'federal' : 'da')) ?? openCase(c, cd.level === 'federal' ? 'federal' : 'police', rival, `a tip about ${rival.name}`);
    const men = members(w, rival).sort((a, b) => b.standing - a.standing).slice(0, 3);
    if (inv) for (const m of men) addEvidence(inv, 'informant', m.id, rng.int(7, 13), w.day, `a tip about ${rival.name}, from a friend of a friend`);
    addOutfitHeat(rival, 20);
    const theirs = venuesOf(w, rival).filter((v) => v.racket && !(v.closedUntil && v.closedUntil > w.day));
    for (const v of rng.shuffle(theirs).slice(0, 2)) { v.closedUntil = w.day + rng.int(60, 150); v.stash = 0; }
    cd.will = clamp(cd.will - 10);
    text = came(c, cd, by, 'fed', [
      'An address in an envelope with no name on it: {them}\'s {what}, and where it sleeps. The task force kicked the door in the same week.',
      'Somebody who wouldn\'t give a name rang the task force about {them}, and gave the street, and the floor, and which of the stairs creaked. They went in on the Thursday.',
      'There was a key in the task force\'s morning post, with a label tied to it. It fitted a cellar where {them} kept their {what}. Nobody has asked whose handwriting it was.',
    ], undefined, { them: rival.name, what: rival.narcotics ? 'heroin' : 'money' });
    const year = yearOf(w.day);
    if (!rc && !lineage(w, cd).includes(rival.id) && lineage(w, cd).length < 3 && ((rival.heat ?? 0) > (o.heat ?? 0) || rng.chance(0.3)) && cd.scalps < cd.appetite * 0.6) {
      divert(c, cd, o, rival);
      text += ` And then it turned: ${cd.name} went after ${rival.name} instead, and left ${o.name} to the newspapers.`;
    } else if (!rc && activeCrackdowns(w).length < 2 && rng.chance(0.25)) {
      startCrackdown(c, rival, fedSerious(w) && rng.chance(0.5) ? 'federal' : 'city', `a tip about ${rival.name}`, 50);
    }
    log(cd, 'shadow', w.day, `The task force got a tip about ${rival.name}. Nobody signed it.`);
  } else {
    cd.will = clamp(cd.will + 3);
    text = came(c, cd, by, 'unfed', [
      'The task force took the tip about {them}, looked at where it came from, and wrote {us}\'s name next to it.',
      'They read out the tip about {them} at the task force, and somebody laughed, and it went up on the wall under {us}.',
    ], undefined, { them: rival.name, us: o.name });
    log(cd, 'shadow', w.day, `${cap(o.name)} tried to hand the task force ${rival.name}. They saw the hand.`);
  }
  // a rival that learns who sold it out
  if (rng.chance(0.2 + (rival.kind === 'family' ? 0.15 : 0))) {
    (rival.grudges ??= {})[o.id] = (rival.grudges[o.id] ?? 0) + 60;
    const rb = P(w, rival.boss);
    if (rb && isAlive(rb)) remember(w, rb.id, by.id, { kind: 'betrayal', act: 'fed_to_feds', w: 40 });
    text += ` ${cap(rival.name)} found out who sent it.`;
    log(cd, 'shadow', w.day, `${cap(rival.name)} found out who gave them to the task force.`);
  }
  // feeding a family of the table to the government is a crime against all of them
  if (rival.kind === 'family' && w.commission?.seats.includes(rival.id) && w.commission.seats.includes(o.id)) {
    for (const x of liveOutfits(w)) if (x.id !== o.id && w.commission.seats.includes(x.id)) (x.grudges ??= {})[o.id] = (x.grudges[o.id] ?? 0) + 15;
  }
  return text;
}

/** The wave turns. The same task force, the same man, a different outfit. */
/** Every outfit this campaign has been pointed at, oldest first: a task force is not turned the same way twice. */
export function lineage(w: World, cd: Crackdown): number[] {
  const out: number[] = [];
  for (let x: Crackdown | undefined = cd; x && out.length < 10; x = x.from !== undefined ? crackdownById(w, x.from) : undefined) out.unshift(x.target);
  return out;
}

function divert(c: Ctx, cd: Crackdown, from: Outfit, to: Outfit) {
  const { w } = c;
  w.metrics.crackdownsDiverted++;
  cd.ended = w.day; cd.outcome = 'diverted';
  log(cd, 'state', w.day, `${cap(cd.name)} turned toward ${to.name}.`);
  const next = startCrackdown(c, to, cd.level, `${cd.why}; and then a tip about ${to.name}`, Math.max(50, cd.will + 10), cd);
  if (next) next.fed = [];
  chron(w, { kind: 'crackdown', head: `${cap(cd.name)} turns on ${to.name}`, text: `${cap(cd.name)} has found a new target. The raids that were meant for ${from.name} are coming down on ${to.name} now, and ${from.name} has gone back to business, quietly.`, people: [cd.lead], houses: [], weight: 3, public: true });
  const pl = me(w);
  if (pl && isAlive(pl) && pl.outfitId === from.id) raise(c, 'notice', { title: `${cap(cd.name)} turns away`, text: `The task force has found somebody it likes better: ${to.name}. The detectives outside your places got into their cars one morning and drove to another borough.` });
}

/** The council's finance committee, the mayor's office, the editorial page: a crackdown runs on money and patience. */
export function pullStrings(c: Ctx, cd: Crackdown, o: Outfit, by: Person): string {
  const { w, rng } = c;
  const hold = politicalHold(w, o.id, cd.level);
  if (hold <= 0.25) return 'Nobody at City Hall owes you enough for that.';
  cd.pulled = w.day;
  w.metrics.stringsPulled++;
  const cut = 6 + hold * 9;
  cd.will = clamp(cd.will - cut);
  o.cash -= 1000;
  const one = (key: string, lines: string[]) => (by.id === w.player.charId ? anew(c, `cd:${key}`, lines) : rng.pick(lines));
  const how = cd.level === 'federal'
    ? one('senate', ['A senator who owes the governor asked the Justice Department why so much money was being spent in one city.', 'The United States attorney discovered other priorities, in another borough.', 'Two of the task force were transferred to the Canadian border.'])
    : one('council', ['The council\'s finance committee found the inquiry\'s budget excessive.', 'The mayor told reporters the city could not afford a witch hunt.', 'An editorial asked how much the inquiry had cost, and what it had found.', 'Three of the special prosecutor\'s detectives were sent back to their precincts.']);
  log(cd, 'state', w.day, how);
  let text = `${how} ${came(c, cd, by, 'thinner', ['{Cd} is thinner for it.', 'There are empty desks at {cd}.', '{Cd} has been asked to share a telephone.', 'You can hear it in the way they answer the telephone at {cd}.'], undefined)}`;
  // an honest man notices
  if (rng.chance(0.15 + (crusading(w, ['editor', 'columnist'], o.id) ? 0.2 : 0))) {
    cd.will = clamp(cd.will + cut * 0.8);
    addOutrage(w, 8, o.id);
    ensureLaw(w).scandals.push({ day: w.day, text: `A columnist printed who had leaned on ${cd.name}, and on whose behalf.` });
    w.metrics.scandals++;
    text += came(c, cd, by, 'printed', [' And then a columnist printed who had asked for it, and on whose behalf, and the inquiry got its money back with interest.', ' It lasted for nine days. Then a columnist had it, with the lunch, and what was eaten, and who paid, and the inquiry was given twice what it had lost.'], undefined);
    log(cd, 'state', w.day, 'A columnist printed who had leaned on the inquiry, and for whom.');
  }
  return text;
}

/** The man everything depends on. If it works and nobody can tie it to you, the inquiry has no head. If they can,
 *  every family in the city pays for it. */
export function hitTheLead(c: Ctx, cd: Crackdown, o: Outfit, by: Person): string {
  const { w, rng } = c;
  const lead = P(w, cd.lead);
  if (!lead || !isAlive(lead)) return '';
  cd.struck = w.day;
  w.metrics.bottlenecks++;
  const shooter = members(w, o).filter((m) => (m.rank === 'soldier' || m.rank === 'capo') && !isInside(w, m) && m.id !== w.player.charId).sort((a, b) => skill(b, 'nerve') + skill(b, 'discretion') - skill(a, 'nerve') - skill(a, 'discretion'))[0] ?? by;
  const disc = discipline(w, o);
  const p = 0.42 + (skill(shooter, 'nerve') - 10) * 0.02 + (cd.routine ? 0.22 : 0) + (cd.inside !== undefined ? 0.1 : 0);
  if (rng.chance(clamp(p, 0.15, 0.9))) {
    handling = true;
    murder(c, shooter, lead, { reason: 'the crackdown' });
    handling = false;
    w.metrics.officialsKilled++;
    const traced = rng.chance(clamp(0.55 - disc * 0.35 - (cd.inside !== undefined ? 0.15 : 0) + (has(shooter, 'hotblooded') ? 0.1 : 0), 0.08, 0.85));
    if (!traced) {
      log(cd, 'state', w.day, `${nm(lead)} was shot on ${his(lead)} own front steps. Nobody saw anything. Without ${him(lead)} the inquiry had no centre.`);
      cd.will = clamp(cd.will - 45);
      chron(w, { kind: 'murder', head: `${cap(cd.leadTitle)} slain`, text: `${nm(lead)}, ${cd.leadTitle}, was shot on ${his(lead)} own front steps at a quarter to seven in the morning. The police have no suspects. ${cap(cd.name)} has no one to lead it.`, people: [lead.id], houses: [lead.houseId], weight: 5, public: true });
      if (cd.will <= 5) end(c, cd, 'killed');
      else successor(c, cd, o, 'killed');
      return `It was done at a quarter to seven, on the front steps, by a man nobody saw. ${cap(cd.name)} has no head now. Nobody can tie it to ${o.name}, yet.`;
    }
    // traced: the sky falls
    cd.will = 100; cd.appetite += 4;
    addOutrage(w, 25, o.id);
    addOutfitHeat(o, 30);
    ensureLaw(w).fedFocus ??= w.day;
    for (const x of liveOutfits(w)) if (x.id !== o.id && (x.kind === 'family' || x.kind === 'syndicate')) (x.grudges ??= {})[o.id] = (x.grudges[o.id] ?? 0) + 25;
    const inv = caseOf(w, cd);
    if (inv && inv.phase !== 'closed') addEvidence(inv, 'witness', shooter.id, rng.int(10, 16), w.day, `the killing of ${nm(lead)}`, undefined, true);
    log(cd, 'state', w.day, `${nm(lead)} was shot dead, and the whole city knows by whom. Every family in New Harrow will pay for it.`);
    chron(w, { kind: 'murder', head: `${cap(cd.leadTitle)} murdered`, text: `${nm(lead)} was shot dead outside ${his(lead)} home. By noon the newspapers had a name: ${o.name}. By evening the governor had a new prosecutor, and the federal government had a new interest in New Harrow.`, people: [lead.id, shooter.id], houses: [lead.houseId], weight: 5, public: true });
    successor(c, cd, o, 'killed');
    if (cd.level === 'city' && !cd.ended) { cd.level = 'federal'; cd.name = yearOf(w.day) >= 1967 ? `Operation ${rng.pick(OPERATIONS)}` : `the federal ${o.name.replace(/^the /, '')} investigation`; log(cd, 'state', w.day, 'The federal government took it over.'); }
    return `It was done, and it was not clean enough. By noon the papers had ${o.name}'s name. Every family in the city will pay for this, and they know who to thank.`;
  }
  failedHit(c, shooter, lead);
  cd.will = clamp(cd.will + 25);
  cd.street = clamp(cd.street + 20);
  addOutrage(w, 15, o.id);
  if (shooter.id !== w.player.charId) sendToPrison(c, shooter, 'halloran', w.day + rng.int(90, 200), 'attempted murder', cd.case, true);
  log(cd, 'state', w.day, `Somebody shot at ${nm(lead)} and missed. ${He(lead)} was at work by nine, on the front page by noon, and untouchable by evening.`);
  chron(w, { kind: 'attempt', head: `Shots fired at ${cd.leadTitle}`, text: `Somebody shot at ${nm(lead)} outside ${his(lead)} home and missed. ${He(lead)} was at ${his(lead)} desk by nine.`, people: [lead.id], houses: [lead.houseId], weight: 4, public: true });
  return `${nm(shooter)} missed. ${nm(lead)} was at ${his(lead)} desk by nine and on every front page by noon. ${cap(cd.name)} has never been stronger.`;
}
let handling = false;

// ---------------------------------------------------------------- hooks from the law

/** How much faster a case moves when the state has declared war on the outfit it is against. */
export function crackdownPace(w: World, inv: Investigation): number {
  const cd = crackdownOn(w, inv.outfit);
  if (!cd) return 1;
  return (cd.case === inv.id ? 1.35 : 1.15) + cd.will / 250;
}

const RANK_SCALP: Record<string, number> = { boss: 5, underboss: 3, consigliere: 3, capo: 2, soldier: 1, associate: 0.5, none: 0.5 };
/** A conviction is a scalp, and the papers count them. */
export function onConviction(c: Ctx, inv: Investigation, p: Person) {
  const { w } = c;
  const cd = crackdownOn(w, inv.outfit);
  if (!cd) return;
  cd.scalps += RANK_SCALP[p.rank] ?? 0.5;
  cd.will = clamp(cd.will + 3);
  log(cd, 'shadow', w.day, `${nm(p)} was convicted. The task force put ${his(p)} photograph on the wall.`);
}

/** Somebody killed a lawman. If it was the man running a crackdown, or one of his task force, that changes it. */
export function onLawmanKilled(c: Ctx, o: Outfit, target: Person) {
  const { w } = c;
  if (handling) return;
  const cd = crackdownOn(w, o.id);
  const mine = (w.crackdowns ?? []).find((x) => !x.ended && (x.lead === target.id || x.force.includes(target.id)));
  if (mine) {
    w.metrics.officialsKilled++;
    mine.will = clamp(mine.will + 30);
    mine.street = clamp(mine.street + 20);
    if (mine.lead === target.id) successor(c, mine, w.outfits[mine.target] ?? o, 'killed');
    else mine.force = mine.force.filter((id) => id !== target.id);
    log(mine, 'state', w.day, `${nm(target)} of ${mine.name} was killed. The task force went to the funeral in a body, and back to work the same afternoon.`);
    return;
  }
  if (cd) { cd.will = clamp(cd.will + 20); cd.street = clamp(cd.street + 20); cd.appetite += 1; return; }
  if ((o.heat ?? 0) >= 25 && members(c.w, o).length >= 4) startCrackdown(c, o, fedSerious(w) || target.role === 'agent' ? 'federal' : 'city', `the killing of ${nm(target)}`, 85);
}

// ---------------------------------------------------------------- the player's desk

/** What a crackdown on his own outfit has to ask of the player this month, for the Director to choose from. */
function crackOffers(c: Ctx): Offer[] {
  const { w } = c, pl = me(w), o = pl && pl.outfitId !== null ? w.outfits[pl.outfitId] : undefined, cd = o && crackdownOn(w, o.id), out: Offer[] = [];
  if (!pl || !o || !cd || !isAlive(pl) || isInside(w, pl)) return out;
  const top = pl.rank === 'boss' || pl.rank === 'underboss', senior = top || pl.rank === 'consigliere' || pl.rank === 'capo';
  // each of them is quiet for a while when it has been told, and longer about the same person: `on` is who it would be about
  const quiet = (k: string) => (w.player.cool?.[k] ?? 0) > w.day, rest = (k: string, days: number) => { (w.player.cool ??= {})[k] = w.day + days; };
  const add = (kind: string, weight: number, days: number, x: Record<string, number> = {}, on?: number) => {
    if (quiet(kind) || (on !== undefined && quiet(`${kind}:${on}`))) return;
    out.push({ kind, weight, with: { cd: cd.id, ...x }, matters: 0.8, taken: () => { w.metrics.warLetters++; rest(kind, days); if (on !== undefined) rest(`${kind}:${on}`, days * 4); } });
  };
  const agent = cd.force.map((id) => w.people[id]).find((p) => isAlive(p) && !isInside(w, p) && weaknessOf(p) && !(cd.bought ?? []).includes(p.id) && p.id !== cd.inside && !quiet(`cd_inside:${p.id}`));
  if (senior && agent && cd.inside === undefined) add('cd_inside', 1.2, 90, { agent: agent.id }, agent.id);
  const wit = witnessesOf(w, cd).find((p) => p.id !== w.player.charId && !quiet(`cd_witness:${p.id}`));
  if (senior && wit) add('cd_witness', 1, 60, { witness: wit.id }, wit.id);
  if (top && cd.struck === undefined && (w.day - cd.started) / 30.44 >= 3) add('cd_lead', 0.5, 120, {}, cd.id);
  const rival = feedable(w, o).find((x) => x.kind !== 'family' && !cd.fed.includes(x.id) && !quiet(`cd_feed:${x.id}`));
  if (senior && rival) add('cd_feed', 0.9, 90, { rival: rival.id }, rival.id);
  if ((top || pl.rank === 'consigliere') && politicalHold(w, o.id, cd.level) > 0.3 && (cd.pulled === undefined || w.day - cd.pulled > 150)) add('cd_strings', 0.8, 120, { who: bestString(w, o.id, cd.level)?.id ?? -1 });
  if (!senior) add('cd_squeeze', 1, 75);
  return out;
}
export const CRACK_CALLS = new Caller('a crackdown on his own', { often: 0.34, alone: 0.1, offers: crackOffers });

/** The raid the player was warned about: what was done about it. */
export function answerRaid(c: Ctx, cd: Crackdown, venueId: number, how: 'move' | 'burn' | 'leave'): string {
  const { w, rng } = c;
  const v = w.venues.find((x) => x.id === venueId);
  const o = w.outfits[cd.target];
  if (!v || !o || cd.ended) return '';
  if (how === 'move') {
    (cd.warned ??= {})[v.id] = w.day + 45;
    log(cd, 'street', w.day, `The task force hit ${v.name} on ${v.street} and found coffee cups and a calendar.`);
    return anew(c, 'cd:moved', [
      'By four in the morning the books, the money and the slips were in the trunk of a car parked outside a church. At six the task force found coffee cups and a calendar at {place}.',
      'They came at six with axes, and {place} was open, and lit, and smelled of floor polish. An old man was reading the paper to a cat. The photographer took the cat.',
      'By five it was all in a bread van, under the bread. At {place} the task force found a broom, and a note for the milkman, and had it photographed.',
    ]).replace('{place}', v.name);
  }
  if (how === 'burn') {
    v.closedUntil = w.day + rng.int(120, 240);
    v.tier = Math.max(1, v.tier - 1);
    v.stash = 0;
    hoodHeat(w, v.hood, 15);
    log(cd, 'street', w.day, `${cap(v.name)} on ${v.street} burned down the night before the task force came for it.`);
    return cap(anew(c, 'cd:burned', [
      '{place} burned to the waterline at three in the morning. The fire marshal said it was the wiring. The task force said a great deal more, to anyone who would listen, and could prove none of it.',
      '{place} went up at twenty to three. When the task force came with its warrants there was nothing left to serve them on, and somebody handed them a hose.',
      'You could see {place} from the river. The man from the insurance says that he\'s met wiring like that before. So has the task force, and they\'ve asked him to lunch.',
    ]).replace('{place}', v.name));
  }
  return raid(c, cd, o, [v], v) || `The task force went through ${v.name} with crowbars.`;
}

/** A boss sets how the outfit meets the crackdown. */
export function setStance(c: Ctx, cd: Crackdown, s: CrackStance): string {
  const { w } = c;
  const o = w.outfits[cd.target];
  if (!o) return '';
  cd.stance = s; cd.stanceDay = w.day;
  return ({
    lie_low: 'The word went out: close what they can see, stop buying cars, and go to Mass. The money will be thinner for a while.',
    fight: 'The word went out: nobody closes, nobody runs. If they come, they come.',
    buy: 'The word went out to find the man on the task force with a price.',
    witnesses: 'The word went out to find out where the witnesses live.',
    bottleneck: 'You said nothing at all. The men at the table understood you.',
    feed: 'The word went out to make a list of the people the task force would rather have.',
    strings: 'The consigliere took the list of people who owe you to City Hall.',
  } as Record<CrackStance, string>)[s] + (s === 'bottleneck' ? '' : '');
}

// ---------------------------------------------------------------- the end

/** For the Back Room: end a crackdown from outside. */
export function endCrackdown(c: Ctx, cd: Crackdown, outcome: NonNullable<Crackdown['outcome']>) { end(c, cd, outcome); }

function end(c: Ctx, cd: Crackdown, outcome: NonNullable<Crackdown['outcome']>) {
  const { w, rng } = c;
  if (cd.ended) return;
  cd.ended = w.day; cd.outcome = outcome;
  const lead = P(w, cd.lead);
  const o = w.outfits[cd.target];
  let text = '';
  if (outcome === 'victory') {
    w.metrics.crackdownsWon++;
    if (o) o.heat = (o.heat ?? 0) * 0.5;
    if (lead && isAlive(lead)) {
      lead.standing = Math.min(100, lead.standing + 30);
      const law = ensureLaw(w);
      if (cd.level === 'city' && has(lead, 'climber') && rng.chance(0.6)) {
        law.reformUntil = Math.max(law.reformUntil ?? 0, w.day + 4 * YEAR);
        text = `${nm(lead)} declared victory on the courthouse steps and, a month later, declared for higher office. The reformers rode in on ${his(lead)} coattails.`;
      } else text = `${nm(lead)} declared victory on the courthouse steps: ${numberWord(Math.round(cd.scalps))} ${Math.round(cd.scalps) === 1 ? 'scalp' : 'scalps'} for the wall. ${cd.level === 'federal' ? `${He(lead)} was named to the federal bench the next spring.` : `${He(lead)} is the most famous lawyer in the city.`}`;
    } else text = `${cap(cd.name)} declared victory and closed its office.`;
    spoils(c, cd);
  } else if (outcome === 'gone') {
    text = `${cap(cd.name)} closed its office. There was nobody left to go after.`;
    spoils(c, cd);
  } else if (outcome !== 'diverted') {
    w.metrics.crackdownsBroken++;
    text = outcome === 'killed' ? `${cap(cd.name)} died with the man who led it. The files went to a basement in the courthouse, in boxes nobody has opened since.`
      : outcome === 'spent' ? `After four years and a great deal of money, ${cd.name} was folded back into the bureau. It had ${numberWord(Math.round(cd.scalps))} ${Math.round(cd.scalps) === 1 ? 'scalp' : 'scalps'} to show for it.`
        : `${cap(cd.name)} ran out of money, and then out of friends. Its offices were given to the Department of Sanitation.`;
  }
  log(cd, 'state', w.day, text);
  if (text) chron(w, { kind: 'crackdown', head: outcome === 'victory' ? `${cap(cd.name)} claims victory` : `The end of ${cd.name}`, text, people: lead ? [lead.id] : [], houses: lead ? [lead.houseId] : [], weight: outcome === 'victory' || outcome === 'killed' ? 4 : 3, public: true });
  const pl = me(w);
  if (pl && isAlive(pl) && o && pl.outfitId === o.id && text) raise(c, 'cd_end', { cd: cd.id });
  // the men it was holding go home, if there is nothing to hold them on
  if (outcome !== 'victory') for (const m of o ? members(w, o) : []) if (m.inside?.pretrial && m.inside.inv === undefined && rng.chance(0.5)) releaseFromPrison(c, m, 'dropped');
}

/** The outfits that fed the task force take what is left of the one it went after. */
function spoils(c: Ctx, cd: Crackdown) {
  const { w, rng } = c;
  const o = w.outfits[cd.target];
  const feeders = (w.crackdowns ?? []).filter((x) => x.fed.includes(cd.target)).map((x) => w.outfits[x.target]).filter((x): x is Outfit => !!x && !x.dissolved);
  for (const f of feeders) {
    const pool = w.venues.filter((v) => f.turf.includes(v.hood) && (v.owner === cd.target || (v.owner === undefined && o?.turf.includes(v.hood))));
    const took = rng.shuffle(pool).slice(0, 2);
    for (const v of took) { claimVenue(c, v, f); moveSentiment(w, v.hood, f.id, 1, 3); }
    if (took.length) chron(w, { kind: 'takeover', text: `With ${o?.name ?? 'them'} broken by the task force, ${f.name} moved into ${took.map((v) => v.name).join(' and ')}. Nobody on the street asked how they had known to be ready.`, people: [], houses: [], weight: 2, public: true });
  }
}

// ---------------------------------------------------------------- for the screens

export function willWord(n: number): string { return n >= 80 ? 'a crusade' : n >= 55 ? 'strong' : n >= 30 ? 'flagging' : n >= 10 ? 'running out' : 'nearly spent'; }
export const OUTCOME_LABEL: Record<NonNullable<Crackdown['outcome']>, string> = { victory: 'won', collapse: 'collapsed', killed: 'died with its leader', diverted: 'turned on somebody else', spent: 'ran down', gone: 'had nobody left to chase' };
