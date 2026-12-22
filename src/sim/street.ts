// The street: venues, the rackets run from them, the money that comes off them, the heat they draw,
// and who controls each neighbourhood. Layer 2.
import { yearOf, YEAR } from './calendar';
import { beatCover, beatFade } from './precautions';
import { HOODS } from './data/places';
import { RACKETS, RACKET_KEYS, racketLive, venueName, VENUE_KINDS } from './data/rackets';
import type { HoodState, Outfit, Person, RacketKind, Venue, VenueKind, World } from './types';
import { age, chron, ensureIndex, has, isAlive, nid, P, skill, type Ctx } from './world';
import { nm, numberWord, Cap } from './text';
import { members } from './outfits';
import { eraMod, eraRacket, stillsAlive } from './era';

export const TIER_MULT = [0, 1, 1.8, 2.6];
export type ControlLevel = 'none' | 'presence' | 'foothold' | 'control' | 'dominion';
export const CONTROL_WORDS: Record<ControlLevel, string> = { none: 'nothing', presence: 'a presence', foothold: 'a foothold', control: 'control', dominion: 'dominion' };

// ---------------------------------------------------------------- setup

const KIND_WEIGHTS = (h: { wealth: number; docks: boolean; night: boolean; name: string }): [VenueKind, number][] => [
  ['social_club', 2], ['bar', 3 + (h.night ? 2 : 0)], ['candy_store', h.wealth <= 2 ? 3 : 1], ['bakery', 2], ['restaurant', 1 + h.wealth * 0.6],
  ['storefront', 2], ['garage', 1], ['warehouse', h.docks ? 3 : 0.6], ['pier', h.docks ? 4 : 0], ['union_hall', h.docks ? 1.2 : 0.2],
  ['nightclub', h.night ? 3 : h.wealth >= 4 ? 0.6 : 0], ['yard', h.name === 'Fresh Kills' || h.name === 'Long Reach City' ? 3 : 0.3],
];

/** Builds the venues of every neighbourhood. Called once for a new world (or a layer 1 save). */
export function seedStreet(c: Ctx) {
  const { w, rng } = c;
  w.venues = [];
  w.hoodState = w.hoods.map(() => ({ heat: 0, sent: {} } as HoodState));
  let pier = 1, local = 100;
  for (const h of w.hoods) {
    const def = HOODS[h.id];
    const n = 3 + h.wealth + (h.docks ? 2 : 0) + (h.night ? 2 : 0) + (h.pop >= 80 ? 1 : 0);
    const weights = KIND_WEIGHTS(h);
    for (let i = 0; i < n; i++) {
      const kind = rng.weighted(weights, (x) => x[1])![0];
      addVenue(c, h.id, kind, def.streets, () => (kind === 'pier' ? pier++ : local += rng.int(3, 40)));
    }
    if (h.name === 'Ozone Gardens') addVenue(c, h.id, 'track', def.streets, () => 0);
  }
}

function addVenue(c: Ctx, hood: number, kind: VenueKind, streets: string[], n: () => number): Venue {
  const { w, rng } = c;
  const street = rng.pick(streets);
  const h = w.hoods[hood];
  const big = kind === 'pier' || kind === 'nightclub' || kind === 'union_hall' || kind === 'yard';
  const tier = kind === 'track' ? 3 : Math.min(3, 1 + (rng.chance(h.wealth * 0.08 + (big ? 0.3 : 0)) ? 1 : 0) + (big && rng.chance(0.12) ? 1 : 0));
  const v: Venue = {
    id: nid(w), hood, kind, name: venueName(kind, (a) => rng.pick(a), n, street), street, tier,
    front: false, stash: 0, since: w.day, heat: 0,
  };
  w.venues.push(v);
  return v;
}

/** Hands the founding outfits their venues: most of what stands in the neighbourhoods they were made in. */
export function seedHoldings(c: Ctx) {
  const { w, rng } = c;
  for (const o of Object.values(w.outfits)) {
    for (const hood of o.turf) {
      const vs = rng.shuffle(w.venues.filter((v) => v.hood === hood && v.owner === undefined));
      const take = Math.ceil(vs.length * (0.45 + rng.next() * 0.3));
      for (const v of vs.slice(0, take)) claimVenue(c, v, o, true);
    }
  }
  for (const o of Object.values(w.outfits)) refreshTurf(w, o);
}

// ---------------------------------------------------------------- rackets

/** What an outfit of this kind would run from this venue now. */
export function racketFor(w: World, v: Venue, o: Outfit, rng: Ctx['rng']): RacketKind | undefined {
  const year = yearOf(w.day);
  const opts: [RacketKind, number][] = [];
  for (const k of RACKET_KEYS) {
    const d = RACKETS[k];
    if (!racketLive(k, year) || !d.hosts.includes(v.kind)) continue;
    if (k === 'narcotics' && !narcoticsAllowed(w, o)) continue;
    if ((k === 'docks' || k === 'fish') && !w.hoods[v.hood].docks) continue;
    if (k === 'garment' && w.hoods[v.hood].wealth < 2) continue;
    let wt = d.income / 300;
    if (o.kind === 'syndicate' && (k === 'gambling' || k === 'numbers' || k === 'labour' || k === 'realestate')) wt *= 1.8;
    if (o.kind === 'crew' && (k === 'hijacking' || k === 'docks' || k === 'protection')) wt *= 1.6;
    if (o.kind === 'gang' && (k === 'protection' || k === 'numbers' || k === 'narcotics')) wt *= 1.8;
    if (o.kind === 'gang' && (k === 'construction' || k === 'labour' || k === 'fraud' || k === 'realestate')) wt *= 0.2;
    if (k === 'bootlegging') wt *= 1.5;
    opts.push([k, wt]);
  }
  return rng.weighted(opts, (x) => x[1])?.[0];
}

export function narcoticsAllowed(w: World, o: Outfit): boolean {
  if (!o.narcotics) return false;
  return true;
}

export function claimVenue(c: Ctx, v: Venue, o: Outfit, quiet = false) {
  const { w, rng } = c;
  const prev = v.owner;
  v.owner = o.id;
  v.since = w.day;
  v.manager = undefined;
  clearPlace(v);
  v.racket = racketFor(w, v, o, rng);
  if (VENUE_KINDS[v.kind].front && (o.kind === 'syndicate' || rng.chance(0.35))) v.front = true;
  if (prev !== undefined && prev !== o.id) w.metrics.venueChanges++;
  if (!quiet) refreshTurf(w, o);
  if (!quiet && prev !== undefined && w.outfits[prev]) refreshTurf(w, w.outfits[prev]);
}

export function releaseVenue(w: World, v: Venue) {
  const prev = v.owner;
  v.owner = undefined; v.manager = undefined; v.racket = undefined; v.front = false;
  clearPlace(v);
  if (prev !== undefined && w.outfits[prev]) refreshTurf(w, w.outfits[prev]);
}

// ---------------------------------------------------------------- control

export function hoodShares(w: World, hood: number): Map<number, number> {
  let total = 0;
  const by = new Map<number, number>();
  for (const v of w.venues) {
    if (v.hood !== hood) continue;
    total += v.tier;
    if (v.owner !== undefined) by.set(v.owner, (by.get(v.owner) ?? 0) + v.tier);
  }
  for (const [k, n] of by) by.set(k, n / Math.max(1, total));
  return by;
}

export function controlLevel(share: number): ControlLevel {
  return share >= 0.8 ? 'dominion' : share >= 0.5 ? 'control' : share >= 0.25 ? 'foothold' : share > 0 ? 'presence' : 'none';
}

/** An outfit's turf is every neighbourhood where it holds at least a foothold. */
export function refreshTurf(w: World, o: Outfit) {
  const hoods = new Set<number>();
  for (const v of w.venues) if (v.owner === o.id) hoods.add(v.hood);
  const turf: number[] = [];
  for (const h of hoods) if ((hoodShares(w, h).get(o.id) ?? 0) >= 0.25) turf.push(h);
  // a neighbourhood where it only has a presence still counts if nobody else has more there
  if (!turf.length) for (const h of hoods) turf.push(h);
  o.turf = turf;
}

export function venuesOf(w: World, o: Outfit): Venue[] { return w.venues.filter((v) => v.owner === o.id); }

// ---------------------------------------------------------------- heat and sentiment

export function addHeat(w: World, hood: number | undefined, n: number) {
  if (hood === undefined || !w.hoodState?.[hood]) return;
  w.hoodState[hood].heat = Math.min(150, w.hoodState[hood].heat + n);
}

export function sentiment(w: World, hood: number, outfit: number) {
  const s = w.hoodState[hood].sent;
  return (s[outfit] ??= { respect: 0, fear: 0 });
}

export function moveSentiment(w: World, hood: number | undefined, outfit: number | null | undefined, respect: number, fear: number) {
  if (hood === undefined || outfit === null || outfit === undefined || !w.hoodState?.[hood]) return;
  const s = sentiment(w, hood, outfit);
  s.respect = Math.max(-100, Math.min(100, s.respect + respect));
  s.fear = Math.max(-100, Math.min(100, s.fear + fear));
}

// ---------------------------------------------------------------- the monthly take

export interface Take { gross: number; toOutfit: number }

/** What a place makes in a month before luck: what it runs, where it stands, who minds it and how it is run. */
function grossOf(w: World, v: Venue, o: Outfit, mgr: Person | undefined, spike: number): number {
  const d = RACKETS[v.racket!];
  const skillF = mgr ? 0.75 + skill(mgr, 'acumen') / 40 : 0.55;
  const heatF = 1 - Math.min(0.55, v.heat / 200 + w.hoodState[v.hood].heat / 400);
  const warF = o.mattresses !== undefined && o.mattresses > w.day ? 0.6 : 1;
  const s = w.hoodState[v.hood].sent[o.id];
  const streetF = s ? 1 + Math.max(-0.2, Math.min(0.2, (s.respect + s.fear * 0.5) / 400)) : 1;
  return d.income * TIER_MULT[v.tier] * (0.7 + w.hoods[v.hood].wealth * 0.15) * skillF * heatF * warF * spike * streetF * racketBoost(w, o.id, v.racket!, v.hood) * eraRacket(w, o.id, v.racket!) * placeFactors(w, v, mgr).take;
}
const minding = (w: World, p: Person | undefined): p is Person => !!p && isAlive(p) && !(p.prisonUntil && p.prisonUntil > w.day) && !(p.away && p.away.until > w.day);
/** What it ought to make in an ordinary month, minded as it is minded: the figure a man checks the envelope against. */
export function usualGross(w: World, v: Venue): number {
  const o = v.owner !== undefined ? w.outfits[v.owner] : undefined;
  if (!o || !v.racket) return 0;
  const m = P(w, v.manager);
  return grossOf(w, v, o, minding(w, m) ? m : undefined, RACKETS[v.racket].spiky ? 0.55 : 1);
}

/** Each month every racket pays: the man who runs it, his capo, the crew, and the boss above them. */
export function streetMonthly(c: Ctx) {
  const { w, rng } = c;
  const year = yearOf(w.day);
  const takes = new Map<number, Take>();
  const crewPools = new Map<number, number>();
  const playerLines: [string, number][] = [];
  const pid = w.player.charId;
  const out = outNow(w);
  // venues per man: past a point an outfit cannot mind what it holds
  const overstretched = new Map<number, number>();
  for (const o of Object.values(w.outfits)) if (!o.dissolved) overstretched.set(o.id, 0);
  for (const v of w.venues) if (v.owner !== undefined && overstretched.has(v.owner)) overstretched.set(v.owner, overstretched.get(v.owner)! + 1);
  for (const [id, n] of overstretched) overstretched.set(id, n / Math.max(1, members(w, w.outfits[id]).length));
  for (const v of w.venues) {
    v.heat *= 0.93;
    v.earned = 0;
    if (v.owner === undefined) continue;
    const o = w.outfits[v.owner];
    if (!o || o.dissolved) { releaseVenue(w, v); continue; }
    if (v.closedUntil !== undefined) { if (v.closedUntil > w.day) continue; v.closedUntil = undefined; }
    // a place nobody minds, or a neighbourhood that hates you, stops paying
    const mg0 = P(w, v.manager);
    const sent0 = w.hoodState[v.hood].sent[o.id];
    const slip = (!mg0 || !isAlive(mg0) ? 0.012 : 0) + ((overstretched.get(o.id) ?? 0) > 1.2 ? 0.015 : 0) + (sent0 && sent0.respect < -30 && sent0.fear < 30 ? 0.01 : 0);
    if (slip > 0 && v.kind !== 'track' && rng.chance(slip)) { releaseVenue(w, v); w.metrics.venueChanges++; continue; }
    if (v.racket && !racketLive(v.racket, year) && !(v.racket === 'bootlegging' && stillsAlive(w, o.id))) pivot(c, v, o);
    if (v.turning !== undefined) { if (v.turning > w.day) { v.skim = undefined; continue; } v.turning = undefined; }
    if (!v.racket) { if (rng.chance(0.08)) v.racket = racketFor(w, v, o, rng); continue; }
    const d = RACKETS[v.racket];
    const mgr = P(w, v.manager);
    const working = minding(w, mgr);
    const spike = d.spiky ? (rng.chance(0.35) ? rng.next() * 2.8 : 0.1) : 0.85 + rng.next() * 0.3;
    // the man who minds it cannot be out on a move as well: a place looks after itself badly
    const absent = working && out.has(mgr!.id) ? UNMINDED : 1;
    const made = Math.round(grossOf(w, v, o, working ? mgr : undefined, spike) * absent);
    const kept = working && skims(w, v, mgr!) ? Math.round(made * SKIM) : 0;
    v.skim = kept || undefined;
    if (kept) mgr!.wealth += kept;
    const gross = made - kept;
    v.earned = gross;
    const quiet = o.goal?.kind === 'quiet' ? 0.6 : 1;
    v.heat = Math.min(100, v.heat + d.heat * v.tier * quiet * eraMod(w, o.id, 'heat') * placeFactors(w, v, working ? mgr : undefined).heat);
    moveSentiment(w, v.hood, o.id, d.street * 0.06 + paceOfPlace(v).respect, 0.04 * v.tier + (v.pace === 'squeeze' ? 0.2 : 0));
    // the split
    const t = takes.get(o.id) ?? { gross: 0, toOutfit: 0 };
    t.gross += gross;
    const mgrCut = working ? Math.round(gross * 0.1) : 0;
    const rest = gross - mgrCut;
    const up = Math.round(rest * o.kickup);
    const capoId = working && mgr!.capo !== undefined ? mgr!.capo : o.boss;
    const capo = P(w, capoId);
    const capoCut = Math.round((rest - up) * 0.4);
    const crew = rest - up - capoCut;
    if (working) { mgr!.wealth += mgrCut; if (mgr!.id === pid) playerLines.push([`your cut of ${d.label} at ${v.name}`, mgrCut]); }
    if (capo && isAlive(capo)) { capo.wealth += capoCut; if (capo.id === pid) playerLines.push([`your capo's share of ${d.label} at ${v.name}`, capoCut]); }
    if (capo) crewPools.set(capo.id, (crewPools.get(capo.id) ?? 0) + crew);
    if (d.clean) o.clean += up; else { o.cash += up; v.stash += Math.round(up * 0.15); }
    t.toOutfit += up;
    takes.set(o.id, t);
  }
  // crews share what is left: soldiers two shares, associates one
  if (crewPools.size) {
    const crews = new Map<number, Person[]>();
    for (const id of ensureIndex(w).alive) {
      const p = w.people[id];
      if (p.capo === undefined || p.outfitId === null) continue;
      if (!crewPools.has(p.capo)) continue;
      let list = crews.get(p.capo);
      if (!list) crews.set(p.capo, (list = []));
      list.push(p);
    }
    for (const [capoId, pool] of crewPools) {
      const crew = crews.get(capoId) ?? [];
      const shares = crew.reduce((n, p) => n + (p.rank === 'associate' ? 1 : 2), 0);
      if (!shares) { const capo = w.people[capoId]; if (capo) capo.wealth += pool; continue; }
      for (const p of crew) {
        const cut = Math.round(pool * (p.rank === 'associate' ? 1 : 2) / shares);
        p.wealth += cut;
        if (p.id === pid && cut > 0) playerLines.push(['your share of the crew\'s earnings', cut]);
      }
    }
  }
  // the boss draws on the stash; the books are written
  for (const o of Object.values(w.outfits)) {
    if (o.dissolved) continue;
    const t = takes.get(o.id) ?? { gross: 0, toOutfit: 0 };
    (o.income ??= []).push(t.gross);
    if (o.income.length > 12) o.income.shift();
    const boss = P(w, o.boss);
    if (boss && isAlive(boss) && t.toOutfit > 0) {
      const draw = Math.round(t.toOutfit * 0.2);
      o.cash -= draw; boss.wealth += draw;
      if (boss.id === pid) playerLines.push(['your draw from the family\'s stash', draw]);
    }
    const m = members(w, o).length;
    launder(c, o, m);
    // upkeep: the men who are not earning still eat, the lawyers still bill
    // an outfit with nothing on its books has no lawyers to pay and little of a club to keep
    const rackets = venuesOf(w, o).length;
    o.cash -= Math.round(m * (rackets >= 2 ? 18 : rackets === 1 ? 13 : 9));
    if (o.mattresses !== undefined && o.mattresses > w.day) o.cash -= Math.round(m * 40);
    if (o.cash < 0 && o.clean > 0) { const move = Math.min(o.clean, -o.cash); o.clean -= move; o.cash += move; }
  }
  if (playerLines.length) {
    const total = playerLines.reduce((n, [, a]) => n + a, 0);
    const led = (w.ledger ??= []);
    for (const [line, amount] of playerLines) if (amount) led.push({ day: w.day, line, amount });
    if (led.length > 80) led.splice(0, led.length - 80);
    void total;
  }
  heatMonthly(c);
}

/** Cash an outfit keeps on hand for bail, lawyers, envelopes and wars. */
export const cashReserve = (men: number) => 2000 + 150 * men;

/** Fronts wash dirty money at a rate their books can bear. */
function launder(c: Ctx, o: Outfit, men: number) {
  const { w } = c;
  const reserve = cashReserve(men);
  if (o.cash <= reserve) return;
  let cap = 0;
  for (const v of w.venues) if (v.owner === o.id && v.front && !(v.closedUntil && v.closedUntil > w.day)) cap += VENUE_KINDS[v.kind].washes * v.tier;
  // shopkeepers who owe you let you run money through their tills
  let tills = 0;
  for (const f of civicDebts(w, o.id)) {
    const d = P(w, f.debtor);
    if (d && TILL_ROLES.has(d.role) && ++tills >= 12) break;
  }
  cap += tills * 150;
  const amount = Math.min(cap, Math.round((o.cash - reserve) * 0.5));
  if (amount <= 0) return;
  o.cash -= amount;
  o.clean += Math.round(amount * 0.88);  // the accountant, the bookkeeper, the bank
  w.metrics.laundered += amount;
}

/** When an era ends a racket (Repeal ends bootlegging), the venue is turned to something else. */
function pivot(c: Ctx, v: Venue, o: Outfit) {
  const { w, rng } = c;
  const old = v.racket!;
  v.racket = racketFor(w, v, o, rng);
  w.metrics.pivots++;
  if (old === 'bootlegging' && rng.chance(0.05)) {
    chron(w, {
      kind: 'pivot', text: `The night Repeal came in, they poured the last of the bonded stock at ${v.name} down the drain on ${v.street}, because it was cheaper than paying the tax on it. ${v.racket ? `By spring it was running ${RACKETS[v.racket].label}.` : 'By spring it was just a place again.'}`,
      people: [], houses: [], weight: 2, public: true,
    });
  }
}

/** Heat settles in neighbourhoods. Past a point, the precinct has to be seen to do something. */
function heatMonthly(c: Ctx) {
  const { w, rng } = c;
  const fromVenues = new Array(w.hoods.length).fill(0);
  for (const v of w.venues) fromVenues[v.hood] += v.heat;
  for (let h = 0; h < w.hoods.length; h++) {
    const st = w.hoodState[h];
    st.heat = Math.max(0, st.heat * (0.9 - beatFade(w, h)) + fromVenues[h] / 60);
    for (const k in st.sent) { const s = st.sent[k]; s.respect *= 0.985; s.fear *= 0.98; if (!w.outfits[Number(k)] || w.outfits[Number(k)].dissolved) delete st.sent[k]; }
    const capt = captainOf(w, h);
    const crusade = capt?.crusade !== undefined;
    const lord = topOutfit(w, h);
    st.heat += moodOf(w, h, lord).sour * 1.5;   // somebody rings the precinct
    const covered = Math.min(1, (lord !== undefined ? Math.max(0, policeCover(w, lord, h)) : 0) + beatCover(w, h));
    const reform = (w.law?.reformUntil ?? 0) > w.day ? 1.4 : 1;
    if (st.heat > (crusade ? 40 : 55) && rng.chance((st.heat - (crusade ? 40 : 55)) / 160 * (1 - covered * 0.55) * reform)) crackdown(c, h);
  }
}

export function crackdown(c: Ctx, hood: number) {
  const { w, rng } = c;
  const st = w.hoodState[hood];
  const hit = w.venues.filter((v) => v.hood === hood && v.racket && v.owner !== undefined && !(v.closedUntil && v.closedUntil > w.day));
  if (!hit.length) { st.heat *= 0.6; return; }
  const capt = captainOf(w, hood);
  const tipped: string[] = [];
  const raided = hit.filter((v) => {
    if (!rng.chance(0.45)) return false;
    const f = Math.max(0, policeCover(w, v.owner!, hood));
    if (capt?.crusade?.against === v.owner) return true;
    if (f >= 0.45 && rng.chance(f * 0.75)) { tipped.push(v.name); return false; }
    if (civicDebts(w, v.owner!, hood).length >= 2 && rng.chance(0.3)) { tipped.push(v.name); return false; }
    if (rng.chance(moodOf(w, hood, v.owner).warm * 0.5)) { tipped.push(v.name); return false; }
    return true;
  });
  if (!raided.length) { const cand = hit.filter((v) => !tipped.includes(v.name)); if (!cand.length) { st.heat *= 0.5; return; } raided.push(rng.pick(cand)); }
  const arrested: Person[] = [];
  let seized = 0;
  for (const v of raided) {
    v.closedUntil = w.day + rng.int(30, 120);
    seized += v.stash; v.stash = 0;
    v.heat *= 0.3;
    const mgr = P(w, v.manager);
    if (mgr && isAlive(mgr) && !mgr.inside && rng.chance(0.5)) { mgr.prisonUntil = w.day + rng.int(30, 240); arrested.push(mgr); addPersonHeat(mgr, 8); w.metrics.arrests++; }
    const o = w.outfits[v.owner!];
    if (o) o.cash -= Math.round(Math.min(o.cash, 300 * v.tier) * 0.5);
  }
  st.heat *= 0.35;
  w.metrics.crackdowns++;
  const name = w.hoods[hood].name;
  const owners = [...new Set(raided.map((v) => v.owner!))].map((id) => w.outfits[id]).filter(Boolean);
  chron(w, {
    kind: 'raid', head: rng.pick([`Raids in ${name}`, `Police padlock ${raided.length === 1 ? 'a place' : `${numberWord(raided.length)} places`}`, `A cleanup in ${name}`]),
    text: `The precinct came through ${name} with ${rng.pick(['axes and a photographer', 'two wagons and a reporter from the Ledger', 'warrants nobody had seen them sign'])}. ${Cap(raided.slice(0, 3).map((v) => v.name).join(', '))}${raided.length > 3 ? ` and ${raided.length - 3} more` : ''} ${raided.length === 1 ? 'was' : 'were'} padlocked.${arrested.length ? ` ${arrested.slice(0, 2).map(nm).join(' and ')} ${arrested.length === 1 ? 'was' : 'were'} taken downtown.` : ''}${seized > 500 ? ` They counted $${Math.round(seized / 100) * 100} on a table for the cameras.` : ''}`,
    people: arrested.map((p) => p.id), houses: owners.map((o) => w.people[o.boss ?? -1]?.houseId ?? -1).filter((x) => x >= 0), weight: 3, public: true,
  });
  const pl = w.people[w.player.charId];
  if (tipped.length && pl && pl.outfitId !== null && hit.some((v) => v.owner === pl.outfitId && tipped.includes(v.name))) chron(w, { kind: 'law', text: `A phone rang at ${tipped[0]} an hour before the wagons came. By the time they arrived there was nothing on the tables but coffee cups.`, people: [], houses: [w.player.houseId], weight: 1, public: false });
}

function captainOf(w: World, hood: number) { return (w.seats ?? []).find((s) => s.kind === 'captain' && s.hoods.includes(hood) && s.holder !== undefined); }
function topOutfit(w: World, hood: number): number | undefined {
  const sh = hoodShares(w, hood);
  let best: number | undefined, bv = 0;
  for (const [k, v] of sh) if (v > bv) { bv = v; best = k; }
  return best;
}

// ---------------------------------------------------------------- the city changes

/** Once a year: new businesses open, old ones close, and the neighbourhoods drift. */
export function streetYearly(c: Ctx) {
  const { w, rng } = c;
  const year = yearOf(w.day);
  const cap = Math.round((w.venueCap ??= w.venues.length + 20) + (year - 1920) * 0.5);
  for (const h of w.hoods) {
    const def = HOODS[h.id];
    if (def.from && year < def.from) continue;
    const here = w.venues.filter((v) => v.hood === h.id);
    // old owners die, sell up or stop paying; the place is nobody's for a while
    for (const v of here) if (v.owner !== undefined && v.kind !== 'track' && rng.chance(0.035)) { releaseVenue(w, v); w.metrics.venueChanges++; }
    if (here.length < 12 && w.venues.length < cap && rng.chance(0.1)) {
      const kinds: [VenueKind, number][] = [['restaurant', 2], ['bar', 2], ['storefront', 2], ['garage', 1]];
      if (year >= 1948) kinds.push(['laundromat', 2]);
      if (year >= 1946) kinds.push(['yard', h.wealth <= 2 ? 1.2 : 0.4]);
      if (h.night || year >= 1960) kinds.push(['nightclub', 1]);
      if (def.docks && year >= 1939 && h.name === 'Airfield') kinds.push(['warehouse', 3]);
      const kind = rng.weighted(kinds, (x) => x[1])![0];
      addVenue(c, h.id, kind, def.streets, () => rng.int(100, 900));
    }
    if (here.length > 6 && rng.chance(w.venues.length > cap ? 0.2 : 0.07)) {
      const idle = here.filter((v) => v.owner === undefined && v.kind !== 'pier' && v.kind !== 'track');
      if (idle.length) { const v = rng.pick(idle); w.venues = w.venues.filter((x) => x !== v); }
    }
  }
  // the docks die slowly after the container ships come
  if (year >= 1965) for (const v of w.venues) if (v.kind === 'pier' && v.tier > 1 && rng.chance(0.08)) v.tier--;
  for (const o of Object.values(w.outfits)) if (!o.dissolved) refreshTurf(w, o);
}

/** Once a year the books are squared: clean money pays the men at the top, dirty money pays everyone at
 *  Christmas, and a family with more clean money than sense buys businesses it does not need. */
export function booksYearly(c: Ctx) {
  const { w, rng } = c;
  const pid = w.player.charId;
  const pay = (p: Person | undefined, amount: number, line: string) => {
    if (!p || !isAlive(p) || amount <= 0) return;
    p.wealth += amount;
    if (p.id === pid) (w.ledger ??= []).push({ day: w.day, line, amount });
  };
  for (const o of Object.values(w.outfits)) {
    if (o.dissolved) continue;
    const m = members(w, o);
    if (!m.length) continue;
    // buying a business outright: a front for the future, and a foothold the precinct cannot padlock
    if (o.clean > 12000 && rng.chance(0.45)) {
      const free = w.venues.filter((v) => v.owner === undefined && o.turf.includes(v.hood) && VENUE_KINDS[v.kind].front && !(v.closedUntil && v.closedUntil > w.day));
      const v = free.length ? rng.pick(free) : undefined;
      if (v && o.clean >= 3000 * v.tier && (hoodShares(w, v.hood).get(o.id) ?? 0) < 0.6) { o.clean -= 3000 * v.tier; claimVenue(c, v, o); v.front = true; }
    }
    // dividends from the clean money
    const cleanFloor = 8000 + 300 * m.length;
    if (o.clean > cleanFloor) {
      const pot = Math.round((o.clean - cleanFloor) * 0.6);
      o.clean -= pot;
      const top = m.filter((p) => p.rank === 'boss' || p.rank === 'underboss' || p.rank === 'consigliere');
      const capos = m.filter((p) => p.rank === 'capo');
      for (const p of top) pay(p, Math.round(pot * (p.rank === 'boss' ? 0.35 : p.rank === 'underboss' ? 0.15 : 0.1)), 'the year\'s dividend from the legitimate businesses');
      for (const p of capos) pay(p, Math.round((pot * 0.4) / capos.length), 'your share of the legitimate businesses');
    }
    // Christmas: the dirty money nobody can wash goes down the ranks in envelopes
    const reserve = cashReserve(m.length) * 3;
    if (o.cash > reserve) {
      const pot = Math.round((o.cash - reserve) * 0.5);
      o.cash -= pot;
      const wt = (p: Person) => ({ boss: 8, underboss: 5, consigliere: 4, capo: 3, soldier: 1.5, associate: 1, none: 0 }[p.rank] ?? 0);
      const total = m.reduce((n, p) => n + wt(p), 0);
      for (const p of m) pay(p, Math.round((pot * wt(p)) / total), 'an envelope at Christmas');
    }
  }
}

/** Yearly snapshot of who holds the city, for the replay and the checks. */
export function recordHistory(w: World) {
  const shares: Record<number, number> = {};
  let total = 0;
  for (const v of w.venues) { total += v.tier; if (v.owner !== undefined) shares[v.owner] = (shares[v.owner] ?? 0) + v.tier; }
  for (const k in shares) shares[k] = Math.round((shares[k] / Math.max(1, total)) * 1000) / 1000;
  (w.history ??= []).push({ year: yearOf(w.day), shares, alive: Object.values(w.outfits).filter((o) => !o.dissolved).length });
}

/** Who on the street can be recruited: young men of the neighbourhood, by heritage. */
export function streetYouth(w: World): Map<number, Person[]> {
  const by = new Map<number, Person[]>();
  // from the seventies the crews take anybody with nerve; the old families still do not
  const womenToo = yearOf(w.day) >= 1970;
  for (const id of ensureIndex(w).alive) {
    const p = w.people[id];
    if (p.outfitId !== null || p.houseId === w.player.houseId || p.legit) continue;
    if (p.sex !== 'm' && !womenToo) continue;
    const a = age(w, p);
    if (a < 17 || a > 32) continue;
    if (has(p, 'devout') && p.role === 'priest') continue;
    let list = by.get(p.hood);
    if (!list) by.set(p.hood, (list = []));
    list.push(p);
  }
  return by;
}

export const yearsHeld = (w: World, v: Venue) => (w.day - v.since) / YEAR;

import { clearPlace, paceOfPlace, placeFactors, SKIM, skims } from './ground';
import { outNow, UNMINDED } from './out';
import { policeCover, racketBoost } from './seats';
import { civicDebts } from './favours';
import { moodOf } from './mood';
const TILL_ROLES = new Set(['shopkeeper', 'baker', 'clerk', 'lawyer']);
import { addHeat as addPersonHeat } from './law';
