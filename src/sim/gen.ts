import { Rng, seedRng } from './rng';
import { dayOf, YEAR } from './calendar';
import { FIRST, LAST } from './data/names';
import { HOODS, VENUES } from './data/places';
import { CODES, INHERITED, TEMPERAMENT, TRAITS, VICES } from './data/traits';
import type { AmbitionKind, FearKind, Heritage, House, Outfit, Person, Rank, Sex, Skills, World } from './types';
import { ensureIndex, newMetrics, nid, P, rel, remember, type Ctx } from './world';

export interface PersonOpts {
  sex?: Sex; age: number; heritage: Heritage; houseId: number; last?: string; hood: number; tier: 'full' | 'light';
  role?: string; rank?: Rank; outfitId?: number | null; father?: number; mother?: number; first?: string;
}

function rollSkills(rng: Rng, age: number, parents: Person[]): Skills {
  const s = {} as Skills;
  const mature = Math.min(1, Math.max(0.25, age / 30));
  for (const k of ['nerve', 'cunning', 'acumen', 'presence', 'discretion'] as const) {
    const parentAvg = parents.length ? parents.reduce((a, p) => a + p.skills[k], 0) / parents.length : 7;
    const v = (parentAvg * 0.35 + 7 * 0.65) + rng.gauss() * 3.2;
    s[k] = Math.max(0, Math.min(18, Math.round(v * mature)));
  }
  return s;
}

function rollTraits(rng: Rng, parents: Person[], adult: boolean): string[] {
  const t: string[] = [];
  const add = (k: string) => { const opp = TRAITS[k].opposite; if (!t.includes(k) && !(opp && t.includes(opp))) t.push(k); };
  // inherited traits
  for (const par of parents) for (const pt of par.traits) { const h = TRAITS[pt]?.heritable; if (h && rng.chance(h)) add(pt); }
  if (rng.chance(0.25)) add(rng.pick(INHERITED));
  const temperCount = rng.chance(0.5) ? 2 : rng.chance(0.6) ? 1 : 3;
  for (let i = 0; i < temperCount; i++) add(rng.pick(TEMPERAMENT));
  if (adult) {
    if (rng.chance(0.55)) add(rng.pick(CODES));
    if (rng.chance(0.35)) add(rng.pick(VICES));
  }
  return t;
}

export function rollAmbition(rng: Rng, p: Person, day: number): { kind: AmbitionKind; since: number } {
  const crime = p.outfitId !== null;
  const opts: [AmbitionKind, number][] = [
    ['rise', crime ? 4 : 0.5],
    ['chair', crime && (p.rank === 'capo' || p.rank === 'underboss') ? 3 : 0],
    ['wealth', 2 + (p.traits.includes('greedy') ? 3 : 0)],
    ['legit', p.traits.includes('collegeman') || p.traits.includes('devout') ? 2.5 : 0.8],
    ['children', p.children.length ? 2 + (p.traits.includes('familyman') ? 3 : 0) : 0.3],
    ['peace', p.traits.includes('merciful') || p.traits.includes('forgiving') ? 2 : 0.4],
  ];
  return { kind: rng.weighted(opts, (o) => o[1])![0], since: day };
}

function rollFear(rng: Rng, traits: string[]): FearKind {
  const opts: [FearKind, number][] = [
    ['prison', 3], ['poverty', 2 + (traits.includes('greedy') ? 2 : 0)], ['bullet', traits.includes('hotblooded') ? 1 : 3],
    ['disgrace', traits.includes('proud') ? 5 : 2], ['god', traits.includes('devout') ? 5 : traits.includes('godless') ? 0 : 1],
    ['children', traits.includes('familyman') ? 6 : 2],
  ];
  return rng.weighted(opts, (o) => o[1])![0];
}

export function makePerson(c: Ctx, o: PersonOpts): Person {
  const { w, rng } = c;
  const sex = o.sex ?? (rng.chance(0.5) ? 'm' : 'f');
  const parents = [P(w, o.father), P(w, o.mother)].filter(Boolean) as Person[];
  const first = o.first ?? pickFirst(rng, o.heritage, sex, parents);
  const born = w.day - Math.floor(o.age * YEAR) - rng.int(0, 364);
  const traits = rollTraits(rng, parents, o.age >= 16);
  const p: Person = {
    id: nid(w), first, last: o.last ?? rng.pick(LAST[o.heritage]), sex, born, heritage: o.heritage,
    houseId: o.houseId, birthHouse: o.houseId, outfitId: o.outfitId ?? null, rank: o.rank ?? 'none',
    role: o.role ?? (o.age < 16 ? 'child' : 'clerk'), hood: o.hood, tier: o.tier,
    skills: rollSkills(rng, o.age, parents), traits, ambition: { kind: 'wealth', since: w.day }, fear: rollFear(rng, traits),
    father: o.father, mother: o.mother, children: [], health: 70 + rng.int(0, 30), wealth: rng.int(20, 300),
    standing: 0, rep: { honour: 0, menace: 0, generosity: 0, cunning: 0 }, kills: 0, secrets: [], why: [],
  };
  if (traits.includes('sickly')) p.health -= 25;
  w.people[p.id] = p;
  for (const par of parents) par.children.push(p.id);
  p.ambition = rollAmbition(rng, p, w.day);
  const idx = ensureIndex(w);
  idx.alive.add(p.id);
  if (p.tier === 'full') idx.full.add(p.id);
  return p;
}

function pickFirst(rng: Rng, h: Heritage, sex: Sex, _parents: Person[]): string {
  return rng.pick(FIRST[h][sex]);
}

export function marry(c: Ctx, a: Person, b: Person) {
  const husband = a.sex === 'm' ? a : b, wife = a.sex === 'm' ? b : a;
  husband.spouse = wife.id; wife.spouse = husband.id;
  wife.houseId = husband.houseId;
  wife.last = husband.last;
  wife.hood = husband.hood;
  if (husband.tier === 'full' || wife.tier === 'full') { promote(c, husband); promote(c, wife); }
}

export function promote(c: Ctx, p: Person) {
  if (p.tier === 'full' || p.died !== undefined) return;
  p.tier = 'full';
  ensureIndex(c.w).full.add(p.id);
}

function newHouse(c: Ctx, name: string, heritage: Heritage, seat: number, civilian: boolean, foundedYear: number): House {
  const h: House = { id: nid(c.w), name, heritage, founded: dayOf(foundedYear), seat, telling: true, civilian };
  c.w.houses[h.id] = h;
  return h;
}

/** Builds a family: a couple, their children, and grandchildren where ages allow. */
function makeFamily(c: Ctx, house: House, headAge: number, tier: 'full' | 'light', outfit: Outfit | null, rankOf: (p: Person, gen: number) => Rank, roleOf: (p: Person) => string): Person[] {
  const { rng } = c;
  const out: Person[] = [];
  const head = makePerson(c, { sex: 'm', age: headAge, heritage: house.heritage, houseId: house.id, last: house.name, hood: house.seat, tier, outfitId: outfit?.id ?? null });
  head.rank = rankOf(head, 0); head.role = roleOf(head);
  out.push(head);
  house.head = head.id;
  const wife = makePerson(c, { sex: 'f', age: headAge - rng.int(2, 8), heritage: house.heritage, houseId: house.id, hood: house.seat, tier, role: 'homemaker' });
  marry(c, head, wife);
  out.push(wife);
  const kids = rng.int(2, tier === 'full' ? 5 : 4);
  for (let i = 0; i < kids; i++) {
    const kidAge = headAge - rng.int(20, 40);
    if (kidAge < 0) continue;
    const k = makePerson(c, { age: kidAge, heritage: house.heritage, houseId: house.id, last: house.name, hood: house.seat, tier, father: head.id, mother: wife.id });
    if (k.sex === 'm' && kidAge >= 17 && outfit) k.outfitId = outfit.id;
    k.rank = kidAge >= 17 ? rankOf(k, 1) : 'none';
    k.role = kidAge < 16 ? 'child' : k.sex === 'f' ? rng.pick(['homemaker', 'seamstress', 'clerk', 'teacher']) : roleOf(k);
    out.push(k);
    if (kidAge >= 22 && k.sex === 'm' && rng.chance(0.7)) {
      const kw = makePerson(c, { sex: 'f', age: kidAge - rng.int(1, 5), heritage: house.heritage, houseId: house.id, hood: house.seat, tier, role: 'homemaker' });
      marry(c, k, kw); out.push(kw);
      const gk = rng.int(0, 3);
      for (let j = 0; j < gk; j++) {
        const ga = kidAge - rng.int(20, 32);
        if (ga < 0) continue;
        const g = makePerson(c, { age: ga, heritage: house.heritage, houseId: house.id, last: house.name, hood: house.seat, tier, father: k.id, mother: kw.id });
        g.role = ga < 16 ? 'child' : roleOf(g);
        out.push(g);
      }
    }
  }
  return out;
}

interface OutfitPlan { heritage: Heritage; hoods: string[]; houses: number }

const OUTFIT_PLANS: OutfitPlan[] = [
  { heritage: 'italian', hoods: ['Mulberry Wards', 'Red Hook Basin', 'Bensonhollow'], houses: 4 },
  { heritage: 'italian', hoods: ['East Harlan', 'Belmont Arthur', 'Corona Flats'], houses: 3 },
  { heritage: 'irish', hoods: ['The Rookery', 'Navy Yard', 'Mott Haven'], houses: 3 },
  { heritage: 'jewish', hoods: ['Hester Flats', 'Calder Park', 'Grand Concourse'], houses: 3 },
  { heritage: 'black', hoods: ['Sugar Hill'], houses: 2 },
];

const CIVILIAN_PLANS: { heritage: Heritage; hood: string; role: string }[] = [
  { heritage: 'irish', hood: 'Mott Haven', role: 'patrolman' },
  { heritage: 'irish', hood: 'The Rookery', role: 'detective' },
  { heritage: 'anglo', hood: 'Larkspur Heights', role: 'reporter' },
  { heritage: 'irish', hood: 'Navy Yard', role: 'wardheeler' },
  { heritage: 'jewish', hood: 'Grand Concourse', role: 'lawyer' },
  { heritage: 'italian', hood: 'Gannet Point', role: 'baker' },
  { heritage: 'italian', hood: 'Mulberry Wards', role: 'priest' },
];

export interface NewGameOpts { seed: number; houseName?: string; firstName?: string; lightPopulation?: number }

export function newWorld(opts: NewGameOpts): World {
  const w: World = {
    version: 1, seed: opts.seed, rng: seedRng(opts.seed), day: 0, nextId: 1, people: {}, houses: {}, outfits: {},
    hoods: HOODS.map((h, i) => ({ id: i, name: h.name, borough: h.borough, heritage: h.heritage, wealth: h.wealth })),
    rels: {}, favours: [], feuds: [], deeds: [], schemes: [], chronicle: [], pending: [], metrics: newMetrics(),
    player: { houseId: 0, charId: 0, fog: true, started: 0, tellingKept: true, cheatsUsed: false, hideCheats: false },
  };
  const c: Ctx = { w, rng: new Rng(w.rng) };
  const { rng } = c;
  const hoodIdx = (name: string) => w.hoods.findIndex((h) => h.name === name);
  const usedNames = new Set<string>();
  const surname = (h: Heritage) => { let n = rng.pick(LAST[h]); for (let i = 0; i < 20 && usedNames.has(n); i++) n = rng.pick(LAST[h]); usedNames.add(n); return n; };

  // ---- the outfits and their houses
  const crimeRole = (p: Person) => p.rank === 'boss' ? 'boss' : rng.pick(['earner', 'enforcer', 'bookmaker', 'runner', 'fixer']);
  for (const plan of OUTFIT_PLANS) {
    const turf = plan.hoods.map(hoodIdx);
    const o: Outfit = { id: nid(w), name: '', heritage: plan.heritage, turf, founded: dayOf(rng.int(1895, 1915)) };
    w.outfits[o.id] = o;
    const members: Person[] = [];
    for (let i = 0; i < plan.houses; i++) {
      const h = newHouse(c, surname(plan.heritage), plan.heritage, rng.pick(turf), false, rng.int(1880, 1912));
      const fam = makeFamily(c, h, i === 0 ? rng.int(52, 64) : rng.int(40, 60), 'full', o,
        (p, gen) => (p.sex === 'f' ? 'none' : gen === 0 ? (i === 0 ? 'boss' : i === 1 ? 'underboss' : 'capo') : (rng.chance(0.55) ? 'soldier' : 'associate')),
        crimeRole);
      members.push(...fam);
    }
    const boss = members.find((p) => p.rank === 'boss')!;
    o.boss = boss.id;
    o.name = `the ${boss.last} outfit`;
    // a consigliere from among the capos, if there are any
    const capos = members.filter((p) => p.rank === 'capo');
    if (capos.length > 1) capos[capos.length - 1].rank = 'consigliere';
    for (const p of members) {
      p.standing = { boss: 90, underboss: 70, consigliere: 60, capo: 50, soldier: 25, associate: 10, none: 0 }[p.rank] + rng.int(0, 10);
      if (p.rank !== 'none' && p.rank !== 'associate' && p.sex === 'm') p.traits.push('made');
    }
  }

  // ---- civilian houses that matter: a cop's family, a reporter's, a ward boss's
  for (const plan of CIVILIAN_PLANS) {
    const h = newHouse(c, surname(plan.heritage), plan.heritage, hoodIdx(plan.hood), true, rng.int(1870, 1910));
    makeFamily(c, h, rng.int(38, 60), 'full', null, () => 'none', (p) => (p.sex === 'm' ? (rng.chance(0.6) ? plan.role : rng.pick(['clerk', 'dockworker', 'shopkeeper'])) : 'homemaker'));
  }

  // ---- the player's house: small, Italian, on the Kingsferry piers, attached as associates to the first outfit
  const firstOutfit = Object.values(w.outfits)[0];
  const ph = newHouse(c, opts.houseName || surname('italian'), 'italian', hoodIdx('Gannet Point'), false, 1904);
  ph.motto = 'We remember.';
  const father = makePerson(c, { sex: 'm', age: 48, heritage: 'italian', houseId: ph.id, last: ph.name, hood: ph.seat, tier: 'full', outfitId: firstOutfit.id, rank: 'soldier', role: 'enforcer' });
  father.traits = father.traits.filter((t) => t !== 'made'); father.traits.push('made');
  father.standing = 28;
  const mother = makePerson(c, { sex: 'f', age: 44, heritage: 'italian', houseId: ph.id, hood: ph.seat, tier: 'full', role: 'homemaker' });
  marry(c, father, mother);
  ph.head = father.id;
  const hero = makePerson(c, { sex: 'm', age: 20, heritage: 'italian', houseId: ph.id, last: ph.name, hood: ph.seat, tier: 'full', outfitId: firstOutfit.id, rank: 'associate', role: 'runner', father: father.id, mother: mother.id, first: opts.firstName || undefined });
  hero.standing = 8;
  hero.ambition = { kind: 'rise', since: 0 };
  const sib1 = makePerson(c, { sex: 'm', age: 16, heritage: 'italian', houseId: ph.id, last: ph.name, hood: ph.seat, tier: 'full', role: 'runner', father: father.id, mother: mother.id });
  const sib2 = makePerson(c, { sex: 'f', age: 23, heritage: 'italian', houseId: ph.id, last: ph.name, hood: ph.seat, tier: 'full', role: 'seamstress', father: father.id, mother: mother.id });
  const uncle = makePerson(c, { sex: 'm', age: 52, heritage: 'italian', houseId: ph.id, last: ph.name, hood: ph.seat, tier: 'full', role: 'baker' });
  void sib1; void sib2;
  w.player = { houseId: ph.id, charId: hero.id, fog: true, started: 0, tellingKept: true, cheatsUsed: false, hideCheats: false };

  // ---- the city at large (light tier): families of every borough
  const lightTarget = opts.lightPopulation ?? 2400;
  let made = 0;
  while (made < lightTarget) {
    const hood = rng.int(0, w.hoods.length - 1);
    const H = w.hoods[hood];
    const her = rng.chance(0.85) ? rng.pick(H.heritage) : rng.pick(['italian', 'irish', 'jewish', 'anglo'] as Heritage[]);
    const h = newHouse(c, rng.pick(LAST[her]), her, hood, true, rng.int(1880, 1915));
    const fam = makeFamily(c, h, rng.int(30, 62), 'light', null, () => 'none',
      (p) => (p.sex === 'f' ? rng.pick(['homemaker', 'seamstress', 'clerk']) : rng.pick(['dockworker', 'shopkeeper', 'baker', 'clerk', 'patrolman', 'dockworker'])));
    made += fam.length;
  }

  // ---- cross-house marriages among the full houses (daughters married out), which bind outfits together
  const fullHouses = Object.values(w.houses).filter((h) => !h.civilian || CIVILIAN_PLANS.some((cp) => w.houses[h.id] && h.heritage === cp.heritage));
  void fullHouses;

  // ---- relationships inside outfits and kin, so the city starts already knotted
  ensureIndex(w);
  const full = Object.values(w.people).filter((p) => p.tier === 'full');
  for (const p of full) {
    for (const q of full) {
      if (p === q) continue;
      const kin = p.houseId === q.houseId;
      const sameOutfit = p.outfitId !== null && p.outfitId === q.outfitId;
      const sameHood = p.hood === q.hood;
      if (kin || (sameOutfit && (q.rank !== 'none' || rng.chance(0.3))) || (sameHood && rng.chance(0.15))) rel(w, p.id, q.id);
    }
  }

  // ---- history before 1920: old wounds between houses, so the Telling has something to tell
  seedOldGrievances(c, ph.id, uncle.id);

  w.player.started = w.day;
  return w;
}

/** Plants a handful of pre-1920 grievances, including one carried by the player's house. */
function seedOldGrievances(c: Ctx, playerHouse: number, uncleId: number) {
  const { w, rng } = c;
  const houses = Object.values(w.houses).filter((h) => !h.civilian || houseFullMembers(w, h.id).length > 0);
  const crime = houses.filter((h) => !h.civilian && h.id !== playerHouse);
  const acts = ['killed_kin', 'crippled_kin', 'stole_racket', 'slapped_public'];
  const plant = (fromHouse: number, toHouse: number, yearsAgo: number, act: string) => {
    const victims = houseFullMembers(w, fromHouse);
    const culprits = houseFullMembers(w, toHouse).filter((p) => p.sex === 'm' && p.born < w.day - 40 * YEAR);
    if (!victims.length || !culprits.length) return;
    const culprit = rng.pick(culprits);
    const day = -Math.floor(yearsAgo * YEAR);
    const weight = act === 'killed_kin' ? 70 : act === 'crippled_kin' ? 45 : act === 'stole_racket' ? 35 : 30;
    for (const v of victims) {
      const elder = v.born < w.day - 35 * YEAR;
      remember(w, v.id, culprit.id, {
        kind: act === 'slapped_public' ? 'humiliation' : 'wound', act, w: elder ? weight : weight * 0.5, w0: weight, day,
        place: rng.pick(VENUES).at.replace('{street}', rng.pick(HOODS[w.houses[fromHouse].seat]?.streets ?? ['the avenue'])),
        inherited: elder ? undefined : 1, witnesses: rng.int(2, 9),
      });
    }
  };
  // the player's house carries one old wound
  const enemy = rng.pick(crime.filter((h) => houseFullMembers(w, h.id).length > 3));
  plant(playerHouse, enemy.id, rng.int(8, 15), rng.pick(['killed_kin', 'crippled_kin']));
  // and the uncle owes a small favour to someone in the first outfit
  void uncleId;
  for (let i = 0; i < 7; i++) {
    const a = rng.pick(crime), b = rng.pick(crime);
    if (a === b) continue;
    plant(a.id, b.id, rng.int(3, 25), rng.pick(acts));
  }
}

function houseFullMembers(w: World, houseId: number): Person[] {
  return Object.values(w.people).filter((p) => p.houseId === houseId && p.tier === 'full' && p.died === undefined);
}
