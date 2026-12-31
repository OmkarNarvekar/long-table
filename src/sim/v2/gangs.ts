// The four sizes of outfit in one city: making them, naming them, their lean living, and how one becomes the next size up or
// slips back. The two small sizes run entirely here; the base game's systems never see them (`Outfit.small`, `liveOutfits`).
// Everybody in them is a person who was born, lives on a street and can die on it.
import { crewWork, crooked, livingOf } from '../livings';
import { yearOf } from '../calendar';
import { ground } from './homes/ground';
import { HOODS } from '../data/places';
import type { Heritage, OutfitKind } from '../types';
import { allOutfits, assignCrews, dissolveOutfit, newHouseFor, outfitName, outfitStrength } from '../family';
import { makePerson, promote } from '../gen';
import { claimVenue, streetYouth } from '../street';
import { age, bumpGen, ctxOf, isPlayer, remember } from '../world';
import { he, nm } from '../text';
import { ALIAS, smallNames, YOURS } from './data/names';
import { TIER_LIST, TIERS } from './data/tiers';
import { money, nameOf, purse, regardOf } from './regard';
import { HABITS, kindFor } from './data/kinds';
import type { Org, Tier } from './types';
import { anew, another, boss, cap, cred, hands, has, isAlive, known, leads, lim, makeOrg, me, members, mine, nid, note, noise, orgOf, orgs, skill, tell, v2, venuesOf, type Ctx, type Outfit, type Part, type Person, type World } from './kit';

const fill = (w: World, s: string, hood: number, lead?: Person) => s.replace('{s}', (HOODS[hood]?.streets[0] ?? 'Corner').replace(/^the /, '').replace(/^./, (x) => x.toUpperCase())).replace('{h}', w.hoods[hood]?.name.replace(/^The /, '') ?? '').replace('{l}', lead?.last ?? 'Corner').replace('{n}', lead?.first ?? 'Somebody');
const taken = (w: World, name: string) => allOutfits(w).some((o) => o.name.toLowerCase() === name.toLowerCase());
export const nameIdeas = (w: World, hood: number, lead: Person) => YOURS.map((s) => fill(w, s, hood, lead)).filter((n) => !taken(w, n));
function freshName(c: Ctx, her: Heritage, tier: 3 | 4, hood: number, lead: Person): string {
  const names = c.rng.shuffle(smallNames(her, tier).map((s) => fill(c.w, s, hood, lead)));
  return names.find((n) => !taken(c.w, n)) ?? `the ${lead.last} ${tier === 4 ? 'Boys' : 'Club'} of ${c.w.hoods[hood].name}`;
}

const KIND_OF: Partial<Record<Heritage, OutfitKind>> = { italian: 'family', jewish: 'syndicate', black: 'syndicate' };
export interface GangOpts { hood: number; tier: Tier; heritage?: Heritage; boss?: Person; men?: Person[]; n?: number; name?: string; cash?: number; places?: number }

/** Somebody young and free on this street, or a new face from the same people if the street has run out. */
function hand(c: Ctx, her: Heritage, hood: number, pool: Person[]): Person {
  const i = pool.findIndex((p) => p.heritage === her && p.outfitId === null && isAlive(p));
  if (i >= 0) return pool.splice(i, 1)[0];
  const h = newHouseFor(c, her, hood);
  const p = makePerson(c, { sex: 'm', age: c.rng.int(16, 27), heritage: her, houseId: h.id, last: h.name, hood, tier: 'light', role: 'runner' });
  h.head = p.id;
  return p;
}

/** New men, from the street it stands on. */
export function recruit(c: Ctx, o: Outfit, n: number): Person[] {
  const { w } = c, hood = orgOf(w, o).hood, pool = (streetYouth(w).get(hood) ?? []).filter((p) => !isPlayer(w, p.id)), out: Person[] = [];
  for (let i = 0; i < n; i++) { const p = hand(c, o.heritage, hood, pool); join(c, o, p); out.push(p); }
  return out;
}
export function foundGang(c: Ctx, g: GangOpts): Outfit {
  const { w, rng } = c, T = TIERS[g.tier], her = g.boss?.heritage ?? g.heritage ?? rng.pick(w.hoods[g.hood].heritage);
  const small = g.tier >= 3, pool = rng.shuffle((streetYouth(w).get(g.hood) ?? []).filter((p) => !isPlayer(w, p.id)));
  const want = g.n ?? rng.int(T.men[0], Math.round((T.men[0] * 2 + T.men[1]) / 3)), men = (g.men ?? []).slice();
  while (men.length + 1 < want) men.push(hand(c, her, g.hood, pool));
  const lead = g.boss ?? men.sort((a, b) => skill(b, 'nerve') + skill(b, 'presence') - skill(a, 'nerve') - skill(a, 'presence')).shift() ?? hand(c, her, g.hood, pool);
  const o: Outfit = { id: nid(w), name: '', heritage: her, boss: lead.id, turf: [], founded: w.day, kind: small ? 'gang' : KIND_OF[her] ?? 'crew', cash: g.cash ?? [0, 6000, 1600, 260, 40][g.tier] * (0.7 + rng.next() * 0.6), clean: 0, kickup: 0.25, narcotics: false, ...(small ? { small: true } : {}) };
  w.outfits[o.id] = o;
  for (const p of [lead, ...men]) { p.outfitId = o.id; p.rank = 'associate'; p.capo = lead.id; p.joined = w.day; p.faction = undefined; if (!isPlayer(w, p.id)) p.role = crewWork(c, p); }
  lead.rank = 'boss'; lead.capo = undefined; lead.standing = Math.max(lead.standing, [0, 80, 55, 24, 8][g.tier]);
  if (g.tier <= 3) promote(c, lead);
  bumpGen(w);
  const org = (v2(w).orgs[o.id] = makeOrg(w, o, g.tier));
  org.hood = g.hood; org.presence = lim(org.presence + rng.int(-5, 7)); org.word = rng.int(30, 62); org.lean = lim(org.lean + rng.int(-9, 9));
  o.name = g.name ?? (small ? freshName(c, her, g.tier as 3 | 4, g.hood, lead) : outfitName(o, lead, g.hood));
  if (taken2(w, o)) o.name = `${o.name} of ${w.hoods[g.hood].name}`;
  seats(c, o);
  const spots = rng.shuffle(w.venues.filter((v) => v.hood === g.hood && v.owner === undefined && v.kind !== 'track'));
  for (const v of spots.slice(0, g.places ?? (g.tier === 4 ? (rng.chance(0.25) ? 1 : 0) : rng.int(T.places[0], Math.ceil((T.places[0] + T.places[1]) / 2))))) claimVenue(c, v, o, true);
  if (!small || venuesOf(w, o).length) assignCrews(c, o);
  org.home = venuesOf(w, o)[0]?.id;
  w.metrics.outfitsFounded++;
  return o;
}
const taken2 = (w: World, o: Outfit) => allOutfits(w).some((x) => x !== o && x.name === o.name);

/** The chairs an outfit of its size has: a second, a counsellor, and captains once it is big enough to need them. */
export function seats(c: Ctx, o: Outfit) {
  const { w } = c, org = orgOf(w, o), T = TIERS[org.tier], ms = members(w, o).filter((p) => p.rank !== 'boss' && !isPlayer(w, p.id));
  if (org.tier === 4 || hands(w, o)) return;
  const top = (k: 'nerve' | 'cunning' | 'acumen') => ms.filter((p) => p.rank === 'associate' || p.rank === 'soldier').sort((a, b) => skill(b, k) + b.standing / 10 - skill(a, k) - a.standing / 10)[0];
  if (T.seats.consigliere && !ms.some((p) => p.rank === 'consigliere')) { const p = top('cunning'); if (p) p.rank = 'consigliere'; }
  if (ms.length >= 5 && !ms.some((p) => p.rank === 'underboss')) { const p = top('nerve'); if (p) p.rank = 'underboss'; }
  if (org.tier === 2) for (let n = ms.filter((p) => p.rank === 'capo').length; n < Math.min(4, Math.max(1, Math.floor(ms.length / 7))); n++) { const p = top('nerve'); if (!p) break; p.rank = 'capo'; p.capo = undefined; p.standing = Math.max(p.standing, 32); promote(c, p); }
  for (const p of ms) if (p.rank === 'consigliere' || p.rank === 'underboss') p.capo = undefined;
}

/** An outfit is taken for another size. Up or down, the people in it stay who they were. */
export function setTier(c: Ctx, o: Outfit, tier: Tier) {
  const { w } = c, org = orgOf(w, o), was = org.tier, b = boss(w, o);
  if (was === tier) return;
  org.tier = tier; org.low = org.high = 0;
  if (tier >= 3) o.small = true; else delete o.small;
  if (was >= 3 && tier <= 2) { o.kind = KIND_OF[o.heritage] ?? 'crew'; for (const p of members(w, o)) if (p.rank === 'associate' && p.standing >= 20) p.rank = 'soldier'; if (b) promote(c, b); }
  if (was === 4 && tier < 4) { org.kind = ownKind(w, o, org); if (b) promote(c, b); }
  if (!org.named && was >= 3 && tier === 2) { const n = outfitName(o, b); if (!taken(w, n)) o.name = n; }
  if (tier === 1) v2(w).deals = v2(w).deals.filter((d) => d.gang !== o.id);
  seats(c, o); assignCrews(c, o);
  const up = tier < was, T = TIERS[tier], hood = w.hoods[org.hood]?.name ?? 'the city', many = o.name.endsWith('s'), are = `${cap(o.name)} ${many ? 'are' : 'is'}`;
  note(w, up
    ? tier === 3 ? `${cap(o.name)} have a name now, and a door in ${hood} that people knock at. ${b ? `${nm(b)} is ${age(w, b)}.` : ''}` : tier === 2 ? `Nobody calls them boys any more. ${cap(o.name)} have ${members(w, o).length} men in ${hood}, and captains to shout at them.` : `There's one more chair at the long table. The old outfits have stopped asking who ${b ? nm(b) : 'he'} is, and started asking what ${b ? he(b) : 'he'} wants.`
    : `${are}n't what ${many ? 'they were' : 'it was'}. ${tier === 4 ? 'There are a few of them left, on a step.' : `They count ${many ? 'them' : 'it'} as ${T.label} now, and return ${many ? 'their' : 'its'} calls on Thursdays.`}`, [b], up ? 3 : 2, tier <= 2 || was <= 2, up ? `${cap(o.name)} ${tier === 1 ? 'at the table' : 'on the way up'}` : undefined);
  if (hands(w, o)) tell(c, up ? (tier === 3 ? 'You are a gang' : tier === 2 ? 'You are an outfit' : 'A chair at the long table') : 'Smaller', up
    ? { 3: `It happened without anybody saying so. The baker asked you to have a word with a man about his bill, and he called you mister. ${are} a street gang now. You can sit somebody at your elbow, and your own men will want a say in who counts the money.`, 2: `A man you had never met got off his stool for you. ${are} a street outfit: captains, a small Upstairs, and people in the big outfits who've begun to spell your name right.`, 1: `They sent a car. There were seven of them round a table and one empty chair, and nobody explained the chair. ${are} one of the big outfits of New Harrow.`, 4: '' }[tier]
    : another(c, 'v2:smaller', [`The street has noticed before you did. ${are} ${T.label} again, as far as anybody is concerned. Names have come back from worse.`, `A man who used to cross the road to say good morning stayed on his own side today. ${are} ${T.label} now, and everybody had been told but you.`, `They've stopped keeping a table for you, and it wasn't done rudely. ${are} ${T.label}, as people count these things.`]));
}
/** What it did in its first years decides what kind of outfit it is: the four early choices, or its people's way of doing things. */
function ownKind(w: World, o: Outfit, org: Org) {
  const h = org.habits;
  if (!h || Object.keys(h).length < 2) return kindFor(o, 3, yearOf(w.day));
  const n: Record<string, number> = {};
  for (const [q, i] of Object.entries(h)) { const a = HABITS[q]?.a[i]; if (a) n[a.kind] = (n[a.kind] ?? 0) + 1; }
  const best = Object.entries(n).sort((a, b) => b[1] - a[1])[0];
  return (best && best[1] >= 2 ? best[0] : kindFor(o, 3, yearOf(w.day))) as Org['kind'];
}

/** When there are too few outfits of a size, the city looks round for somebody to fill the place: the strongest one of the size
 *  below, which finds that shops, men and patience all come its way. */
export function inLine(w: World, size: Tier): Outfit | undefined {
  if (orgs(w, size, size).length >= (size === 1 ? TIERS[1].start : TIERS[size].range)[0]) return undefined;
  const weight = (o: Outfit) => members(w, o).length + venuesOf(w, o).length * 2;
  return orgs(w, size + 1 as Tier, size + 1 as Tier).filter((o) => !hands(w, o)).sort((a, b) => weight(b) - weight(a))[0];
}
const rising = (w: World, o: Outfit): boolean => { const t = orgOf(w, o).tier; return t > 1 && inLine(w, t - 1 as Tier) === o; };
const EASIER = 0.62;

/** Is it fit for the next size, or no longer fit for its own? Acceptance, not a bar: it has to hold for a while. */
function measure(c: Ctx, o: Outfit) {
  const { w, rng } = c, org = orgOf(w, o), men = members(w, o).length, held = venuesOf(w, o).length, cr = nameOf(w, o);
  // a crew that the big men rate can have money in the wall where another would have doors
  const quiet = (need: number, name: number) => (leads(w, o) && regardOf(w) >= name && money(w, o) >= purse(w, need) ? Math.max(held, need) : held);
  const up = (org.tier - 1) as Tier, N = org.tier > 1 ? TIERS[up].need : undefined;
  const own = hands(w, o);
  const next = !!N && !own && !!inLine(w, up), k = next ? EASIER : 1;
  if (N && men >= N.men * k && quiet(N.places, N.cred) >= N.places * k && cr >= N.cred * k && (!own || org.tier < 4)) {
    org.high = (org.high ?? 0) + 1;
    const crowded = up === 1 && orgs(w, 1).length >= TIERS[1].range[1];
    if (org.high >= N.years * (next ? 2 : 12) && !crowded && rng.chance(up === 1 && !next ? 0.04 : 0.25)) { setTier(c, o, up); return; }
  } else org.high = Math.max(0, (org.high ?? 0) - 1);
  const T = TIERS[org.tier];
  if (org.tier < 4 && (men < T.men[0] * 0.75 || quiet(T.places[0], T.need.cred * 0.7) < T.places[0] * 0.4)) { org.low = (org.low ?? 0) + 1; if (org.low >= (own ? 14 : 9)) setTier(c, o, (org.tier + 1) as Tier); }
  else org.low = 0;
}

/** A month in the life of a small outfit: a little money, a new face, an empty shop somebody could use. */
function live(c: Ctx, o: Outfit, youth: Map<number, Person[]>) {
  const { w, rng } = c, org = orgOf(w, o), ms = members(w, o), next = rising(w, o), T = next ? TIERS[org.tier - 1 as Tier] : TIERS[org.tier], own = hands(w, o), b = boss(w, o);
  o.cash += Math.round(ms.length * (org.tier === 4 ? 15 : 27) * (0.6 + org.presence / 90) * ((org.hot ?? 0) > 0 ? 1.2 : (org.hot ?? 0) < 0 ? 0.8 : 1));
  if (org.hot) org.hot += org.hot > 0 ? -1 : 1;
  if (own) return;
  if (o.cash > 500 + ms.length * 40) { const cut = o.cash * 0.3; for (const p of ms) p.wealth += cut / ms.length; o.cash -= cut; }
  const places = venuesOf(w, o);
  if (places.length < Math.min(T.places[1], Math.ceil(ms.length / 3)) && org.presence > 9 && rng.chance(next ? 0.4 : org.tier === 4 ? 0.02 : 0.045)) {
    // its own streets first, and then whatever is round the corner from them
    const open = w.venues.filter((x) => (x.hood === org.hood || (next && ground(w, o, x) !== undefined)) && x.owner === undefined && x.kind !== 'track'), home = open.filter((x) => x.hood === org.hood);
    const v = rng.pick(home.length ? home : open);
    if (v) { claimVenue(c, v, o, true); v.manager = b?.id; org.home ??= v.id; known(w, o, 3); noise(w, o, 'rackets', 4); }
  }
  if (ms.length < T.men[1] && rng.chance((next ? 0.7 : org.tier === 4 ? 0.05 : 0.11) * (0.6 + org.word / 90))) {
    const p = (youth.get(org.hood) ?? []).find((x) => x.outfitId === null && (x.heritage === o.heritage || rng.chance(0.15)));
    if (p) join(c, o, p, org.tier === 4 ? 'associate' : 'associate');
  }
  // the boys on the step grow up: a job, a girl, a train
  if (org.tier === 4) for (const p of ms) if (p.id !== o.boss && !isPlayer(w, p.id) && age(w, p) > 24 && rng.chance(0.012)) leave(w, p);
  if (org.presence > 6 && rng.chance(0.3)) known(w, o, rng.chance(0.55 + (b ? skill(b, 'presence') * 0.012 : 0)) ? 1 : -1, rng.chance(0.5 + (b && has(b, 'just') ? 0.1 : 0)) ? 1 : -1);
}
export function join(c: Ctx, o: Outfit, p: Person, rank: Person['rank'] = 'associate') { const { w } = c; p.outfitId = o.id; p.rank = rank; p.capo = o.boss; p.joined = w.day; if (!isPlayer(w, p.id)) { if (!crooked(p.role)) p.role = crewWork(c, p); } else if (p.role === 'child' || p.role === 'clerk') p.role = 'runner'; bumpGen(w); const b = boss(w, o); if (b) remember(w, p.id, b.id, { kind: 'bond', act: 'vouched', w: 9 }); }
export function leave(w: World, p: Person) { p.outfitId = null; p.rank = 'none'; p.capo = undefined; p.role = livingOf(ctxOf(w), p); bumpGen(w); }

function endings(c: Ctx) {
  const { w, rng } = c;
  for (const o of orgs(w, 3, 4)) {
    const ms = members(w, o), org = orgOf(w, o);
    if (ms.some((p) => isPlayer(w, p.id))) continue;
    const b = boss(w, o);
    if (!isAlive(b) && ms.length) { const n = ms.sort((x, y) => y.standing + skill(y, 'nerve') - x.standing - skill(x, 'nerve'))[0]; n.rank = 'boss'; n.capo = undefined; o.boss = n.id; if (org.tier === 3) promote(c, n); org.presence *= 0.8; for (const p of ms) if (p !== n && p.rank === 'associate') p.capo = n.id; }
    if (ms.length < 3 || (org.tier === 4 && w.day - o.founded > 900 && rng.chance(0.007 + Math.max(0, orgs(w).length - 75) * 0.0004))) fold(c, o, 'The boys grew up, or went away, or were put away.');
  }
}
/** The end of a small outfit. Its men are free again, unless somebody takes them in. */
export function fold(c: Ctx, o: Outfit, why: string, into?: Outfit) {
  const { w } = c;
  if (into && !o.dissolved) {
    for (const v of venuesOf(w, o)) claimVenue(c, v, into, true);
    for (const p of members(w, o)) { const sworn = tookOath(w, p) || (orgOf(w, o).tier <= 2 && p.rank !== 'associate' && p.standing >= 20); p.outfitId = into.id; p.capo = undefined; p.rank = sworn && !into.small ? 'soldier' : 'associate'; }
    bumpGen(w); into.cash += Math.max(0, o.cash); o.cash = 0;
  }
  if (o.small && !into) { for (const v of venuesOf(w, o)) { v.owner = undefined; v.manager = undefined; v.racket = undefined; v.front = false; } for (const p of members(w, o)) leave(w, p); o.dissolved = w.day; o.boss = undefined; w.metrics.outfitsDissolved = (w.metrics.outfitsDissolved ?? 0) + 1; }
  else dissolveOutfit(c, o, why, into);
  if (into) assignCrews(c, into);
  const v = v2(w);
  delete v.orgs[o.id]; delete v.offices[o.id];
  v.deals = v.deals.filter((d) => d.gang !== o.id && d.to !== o.id);
}

// ------------------------------------------------------------------ the city breathes

/** How many there should be of a size just now: near the top of the range as the city fills, near the bottom after the blood. */
function wanted(w: World, t: Tier): number {
  const [lo, hi] = TIERS[t].range, ph = v2(w).cycle.phase;
  return Math.round(lo + (hi - lo) * { filling: 0.9, spark: 0.95, blood: 0.1, peace: 0.35 }[ph]);
}
function births(c: Ctx) {
  const { w, rng } = c, ph = v2(w).cycle.phase, rate = { filling: 0.075, spark: 0.05, blood: 0.015, peace: 0.03 }[ph];
  const short = wanted(w, 4) - orgs(w, 4).length;
  if (short <= 0) return;
  const youth = streetYouth(w), n = (short * rate) % 1 > rng.next() ? Math.ceil(short * rate) : Math.floor(short * rate);
  for (let i = 0; i < Math.min(3, n); i++) {
    const hood = rng.weighted(w.hoods.filter((h) => !HOODS[h.id].from || yearOf(w.day) >= HOODS[h.id].from!), (h) => (6 - h.wealth) * (1 + Math.min(12, youth.get(h.id)?.length ?? 0) / 6) / (1 + orgs(w, 3, 4).filter((o) => orgOf(w, o).hood === h.id).length));
    if (!hood) return;
    const boys = (youth.get(hood.id) ?? []).filter((p) => p.outfitId === null);
    if (boys.length >= 2 || rng.chance(0.3)) foundGang(c, { hood: hood.id, tier: 4, heritage: boys[0]?.heritage });
  }
}
/** Outfits the base game made on its own (a split, mostly) are taken for the size of those who walked out. */
const T_OF = (t: Tier) => TIERS[t].label;
function adopt(c: Ctx) {
  const { w } = c;
  for (const o of allOutfits(w)) {
    const org = orgOf(w, o); if (!org.fresh) continue; delete org.fresh;
    const old = o.parent !== undefined ? w.outfits[o.parent] : undefined, from = old && v2(w).orgs[old.id]; if (!old || !from) continue;
    org.kind = from.kind; org.lean = from.lean; org.policy = from.policy; org.code = from.code; org.presence = Math.max(org.presence, from.presence * 0.6);
    // a capo's gangs were always his more than the family's: most of them walk with him
    const with1 = v2(w).deals.filter((d) => d.to === old.id && d.capo !== undefined && w.people[d.capo]?.outfitId === o.id); for (const d of with1) if (d.leash > 34) d.to = o.id; else d.capo = undefined;
    if (mine(w) === old || mine(w) === o) {
      const n = members(w, o).length, m = venuesOf(w, o).length, went = with1.length ? ` ${with1.length === 1 ? 'A gang that used to pay' : `${with1.length} of the gangs that used to pay`} ${old.name} ${with1.length === 1 ? 'has' : 'have'} gone with them.` : '';
      tell(c, `They are calling it ${o.name}`, `${another(c, 'v2:split', [`${n} men walked out, and ${m} doors went with them. That makes it ${T_OF(org.tier)}, as the street counts these things.`, `There are ${n} fewer men than there were, and ${m} fewer keys on the board. What they've made of it is ${T_OF(org.tier)}, going by the size of it.`])}${went} ${org.tier >= 2 ? anew(c, 'v2:split:end', ['Whoever leads it will be looking for friends this week, and won\'t be the only one looking.', 'They\'ve taken a room with a telephone, and it hasn\'t stopped ringing.']) : 'It\'s a chair at the big table that somebody has made for himself, out of yours.'}`);
    }
  }
  for (const id of Object.keys(v2(w).orgs)) { const o = w.outfits[Number(id)]; if (!o || o.dissolved) { delete v2(w).orgs[Number(id)]; delete v2(w).offices[Number(id)]; } }
}

/** A few careful men are forgotten sooner. The player's own have to see to it themselves (trail.ts). */
const slips = (w: World, o: Outfit, tier: number) => { const b = boss(w, o); return tier < 3 || !b || hands(w, o) ? 0 : Math.max(0, skill(b, 'discretion') - 9) * 0.012; };
/** Presence drifts to what a size deserves, and noise that nobody adds to is slowly forgotten. */
function settle(c: Ctx) {
  const { w } = c;
  for (const o of allOutfits(w)) {
    const g = orgOf(w, o), base = [0, 82, 48, 24, 5][g.tier] + Math.min(16, venuesOf(w, o).length * 1.5);
    g.presence = lim(g.presence + (base - g.presence) * (g.presence > base ? 0.008 : 0.02));
    g.noise.jobs = lim(g.noise.jobs * (0.94 - slips(w, o, g.tier)) - 0.3); g.noise.rackets = lim(g.noise.rackets * 0.985 + Math.min(1.2, venuesOf(w, o).length * 0.09));
    if (g.alias && g.alias.until <= w.day) g.alias = undefined;
  }
}

export const tierWord = (w: World, o: Outfit) => TIERS[orgOf(w, o).tier].label;
export const nextTier = (w: World, o: Outfit) => {
  const g = orgOf(w, o);
  if (g.tier === 1) return undefined;
  const T = TIERS[(g.tier - 1) as Tier], N = T.need, own = leads(w, o), quiet = own && regardOf(w) > cred(g), held = venuesOf(w, o).length;
  return { label: T.label, rows: [{ k: 'Men', have: members(w, o).length, need: N.men }, quiet && held < N.places ? { k: 'Money put by', have: Math.min(money(w, o), purse(w, N.places)), need: purse(w, N.places), cash: true } : { k: 'Places', have: held, need: N.places }, quiet ? { k: 'Regard', have: regardOf(w), need: N.cred } : { k: 'Street cred', have: cred(g), need: N.cred }] as { k: string; have: number; need: number; cash?: boolean }[], time: Math.min(1, (g.high ?? 0) / Math.max(1, N.years * 12)), years: N.years };
};

/** Whoever was made in a proper outfit is made for good, wherever he goes after and whatever his people were. The trait is what carries it: his rank is
 *  only a chair in the house he's in. What a street gang gave out was never the oath. */
export const tookOath = (w: World, p: Person) => has(p, 'made') || !!p.path?.some((x) => x.k === 'made' && x.of !== undefined && !!w.outfits[x.of] && w.outfits[x.of].kind !== 'gang');
function keepOath(w: World) {
  for (const p of Object.values(w.people)) if (p.path && !has(p, 'made') && (p.outfitId === null || w.outfits[p.outfitId]?.small) && isAlive(p) && tookOath(w, p)) p.traits.push('made');
}

/** Nobody is made in a street gang. A book from before that was so has men in it who were: they go back to being friends of the house, and lose
 *  nothing else by it. A gang that was bigger once keeps the ones it made then, and so does anybody with the oath from somewhere else. */
export function unmade(c: Ctx) {
  const { w } = c; keepOath(w);
  for (const o of orgs(w, 3, 4)) {
    if (o.kind !== 'gang') continue;
    const were = members(w, o).filter((p) => p.rank === 'soldier' && !has(p, 'made')); if (!were.length) continue;
    for (const p of were) { p.rank = 'associate'; p.capo = o.boss; }
    for (const x of w.words ?? []) if (x.done === undefined && x.want === 'button' && x.by === o.boss) { x.done = w.day; x.end = 'void'; }
    const his = were.filter((p) => p.path?.some((x) => x.k === 'made'));
    if (hands(w, o) && his.length) tell(c, 'Nobody is made in a street gang', `Somebody who'd know has told you how it works. The oath belongs to the bigger outfits, and what you gave ${his.length === 1 ? nm(his[0]) : `${his.length} of your men`} doesn't count anywhere but here. ${his.length === 1 ? 'It changes nothing between you' : 'It changes nothing between you and them'}. If you grow into an outfit you can do it properly, or you can go in with somebody bigger and ask for it there.`);
    bumpGen(w);
  }
}

/** The player names it, however small it is. The street may take a while to learn it. */
export function rename(c: Ctx, name: string): string {
  const { w } = c, o = mine(w), n = name.replace(/[<>{}\n]/g, '').replace(/\s+/g, ' ').trim().slice(0, 40);
  if (!o || o.boss !== w.player.charId) return 'It isn\'t yours to name.';
  if (!n) return 'It has to be called something.';
  if (allOutfits(w).some((x) => x !== o && x.name.toLowerCase() === n.toLowerCase())) return 'Somebody else is using that name, and he would mind.';
  const org = orgOf(w, o), old = o.name;
  if (n === old) return '';
  o.name = n; org.named = true;
  if (org.tier >= 3) org.alias = { name: fill(w, anew(c, 'v2:alias', ALIAS), org.hood, me(w)), until: w.day + 60 + Math.round((100 - org.presence) * 2.2) };
  note(w, `${cap(old)} goes by ${n} now.`, [me(w)], 1, false);
  return org.alias ? `${cap(n)}. You said it out loud and nobody laughed. For now the street still calls you "${org.alias.name}", because the street has its own ideas. It'll learn.` : `${cap(n)}. It'll be in the paper by the weekend, spelt wrong.`;
}

export const gangs: Part = {
  key: 'gangs',
  found: (c) => {
    const { w, rng } = c;
    for (const o of allOutfits(w)) v2(w).orgs[o.id] = { ...makeOrg(w, o, outfitStrength(w, o) > 26 || members(w, o).length >= 18 ? 1 : 2) };
    const by = (n: number) => rng.shuffle(w.hoods.filter((h) => !HOODS[h.id].from && h.wealth <= 4)).slice(0, n);
    for (const t of TIER_LIST.filter((x) => x > 1).sort()) {
      const n = Math.max(0, rng.int(...TIERS[t].start) - (t === 2 ? orgs(w, 2).length : 0));
      const at = [...by(n), ...by(n)].slice(0, n);
      for (const h of at) foundGang(c, { hood: h.id, tier: t });
    }
    for (const o of orgs(w, 2, 3, 4)) { const m = members(w, o); if (rng.chance(0.4)) o.founded = w.day - rng.int(60, 2400); for (const p of m) p.joined = o.founded; }
  },
  month: (c) => { unmade(c); adopt(c); const youth = streetYouth(c.w); for (const o of orgs(c.w, 3, 4)) live(c, o, youth); const next = inLine(c.w, 1); if (next) live(c, next, youth); endings(c); births(c); settle(c); for (const o of allOutfits(c.w)) measure(c, o); },
  quarter: (c) => { for (const o of orgs(c.w, 2, 3)) { seats(c, o); if (o.small && venuesOf(c.w, o).length) assignCrews(c, o); } },
  keep: (w) => orgs(w, 2, 3).map((o) => o.boss).filter((x): x is number => x !== undefined),
};
