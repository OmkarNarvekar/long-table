import { his, him, he } from './text';
import type { PathKey } from './data/paths';
import { Rng, seedRng } from './rng';
import { dayOf, yearOf, YEAR } from './calendar';
import { isTaken } from './data/realnames';
import { FIRST, LAST } from './data/names';
import { HOODS, VENUES } from './data/places';
import { CODES, INHERITED, TEMPERAMENT, TRAITS, VICES } from './data/traits';
import type { AmbitionKind, FearKind, Heritage, House, Outfit, OutfitKind, Person, Rank, Sex, Skills, World } from './types';
import { claimVenue, refreshTurf, seedHoldings, seedStreet } from './street';
import { ensureProprietors } from './proprietors';
import { assignCrews, outfitName } from './family';
import { age, chron, ensureIndex, newMetrics, nid, P, rel, remember, type Ctx } from './world';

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

/** What leans a man toward each thing in his nature: his own attributes (above or below an ordinary 7), and what else he is. */
const NATURE: Record<string, (s: Skills, has: (k: string) => boolean) => number> = {
  hotblooded: (s) => (s.nerve - s.discretion) * 0.05, patient: (s) => (s.discretion + s.cunning - 14) * 0.08,
  cruel: (s) => (s.nerve - s.presence) * 0.04, merciful: (s) => (7 - s.nerve) * 0.12,
  proud: (s) => (s.presence - 7) * 0.14, humble: (s) => (7 - s.presence) * 0.14,
  greedy: (s) => (s.acumen - 7) * 0.14, generous: (s) => (7 - s.acumen) * 0.12,
  paranoid: (s) => (s.discretion - s.presence) * 0.12, trusting: (s) => (7 - s.cunning) * 0.14,
  vindictive: (s) => (s.cunning - s.presence) * 0.09, forgiving: (s) => (s.presence - s.cunning) * 0.09,
  twofaced: (s) => (s.cunning - 7) * 0.12, standup: (s) => (7 - s.cunning) * 0.08,
  coward: (s) => (7 - s.nerve) * 0.13, fearless: (s) => (s.nerve - 7) * 0.13,
  ambitious: (s) => (s.cunning + s.acumen - 14) * 0.07, content: (s) => (14 - s.cunning - s.acumen) * 0.06,
  just: () => 0, arbitrary: (s) => (7 - s.presence) * 0.05, diligent: (s) => (s.acumen - 7) * 0.12, lazy: (s) => (7 - s.acumen) * 0.1,
  shy: (s) => (7 - s.presence) * 0.13,
  envious: (s) => (7 - s.presence) * 0.1, smooth: (s) => (s.presence - s.nerve) * 0.1,
  gambler: (_s, h) => (h('greedy') ? 1 : 0) + (h('hotblooded') ? 0.6 : 0) - (h('patient') ? 0.6 : 0),
  drinker: (_s, h) => (h('hotblooded') ? 0.8 : 0) + (h('trusting') ? 0.4 : 0) - (h('devout') ? 0.4 : 0),
  philanderer: (_s, h) => (h('handsome') ? 1.4 : 0) + (h('proud') ? 0.7 : 0) - (h('familyman') ? 1 : 0) - (h('devout') ? 0.6 : 0),
  spendthrift: (_s, h) => (h('generous') ? 0.9 : 0) + (h('proud') ? 0.5 : 0) - (h('greedy') ? 1 : 0),
  addict: (_s, h) => (h('sickly') ? 0.6 : 0) - 0.7,
  devout: (_s, h) => (h('merciful') ? 0.6 : 0) + (h('forgiving') ? 0.5 : 0) - (h('cruel') ? 0.8 : 0), godless: (_s, h) => (h('cruel') ? 0.8 : 0),
  oldschool: (_s, h) => (h('proud') || h('patient') ? 0.5 : 0), modern: (_s, h) => (h('greedy') ? 0.7 : 0),
  familyman: (_s, h) => (h('merciful') || h('generous') ? 0.5 : 0), lonewolf: (_s, h) => (h('paranoid') ? 0.9 : 0),
};

/** What a man is like. His body and most of his temper come from his parents, the rest follows from what he is good and bad at,
 *  so a hothead is a man with more nerve than sense. One to three things show in him, not five. What a grown man has picked up by
 *  the time we meet him (a code, a vice) follows from his nature; everybody born in the game has to come by those (turnings.ts). */
function rollTraits(rng: Rng, parents: Person[], age: number, skills: Skills): string[] {
  const t: string[] = [];
  const has = (k: string) => t.includes(k);
  const free = (k: string) => { const opp = TRAITS[k].opposite; return !has(k) && !(opp && has(opp)); };
  for (const par of parents) for (const pt of par.traits) { const h = TRAITS[pt]?.heritable; if (h && rng.chance(h) && free(pt)) t.push(pt); }
  const take = (pool: string[]) => {
    const open = pool.filter(free);
    const k = rng.weighted(open, (x) => {
      const kin = parents.filter((p) => p.traits.includes(x)).length, against = parents.filter((p) => TRAITS[x].opposite && p.traits.includes(TRAITS[x].opposite!)).length;
      return Math.exp(Math.max(-1.6, Math.min(1.6, NATURE[x]?.(skills, has) ?? 0))) * (1 + kin * 3) / (1 + against);
    });
    if (k) t.push(k);
  };
  if (!t.length && rng.chance(0.2)) take(INHERITED);
  take(TEMPERAMENT);
  if (rng.chance(0.75)) take(TEMPERAMENT);
  if (rng.chance(0.3)) take(TEMPERAMENT);
  if (age >= 25 && rng.chance(0.5)) take(CODES);
  if (age >= 21 && rng.chance(0.28)) take(VICES);
  return t;
}

export function rollAmbition(rng: Rng, p: Person, day: number): { kind: AmbitionKind; since: number } {
  const crime = p.outfitId !== null;
  const opts: [AmbitionKind, number][] = [
    ['rise', (crime ? 4 : 0.5) * (p.traits.includes('ambitious') ? 3 : p.traits.includes('content') ? 0.2 : 1)],
    ['chair', crime && (p.rank === 'capo' || p.rank === 'underboss') ? 3 : 0],
    ['wealth', 2 + (p.traits.includes('greedy') ? 3 : 0)],
    ['legit', p.traits.includes('collegeman') || p.traits.includes('devout') ? 2.5 : 0.8],
    ['children', p.children.length ? 2 + (p.traits.includes('familyman') ? 3 : 0) : 0.3],
    ['peace', p.traits.includes('merciful') || p.traits.includes('forgiving') || p.traits.includes('content') ? 2 : 0.4],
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
  const first = o.first ?? pickFirst(c, o.heritage, sex, parents, o.houseId);
  const born = w.day - Math.floor(o.age * YEAR) - rng.int(0, 364);
  const skills = rollSkills(rng, o.age, parents);
  // a child is judged by the man he will grow into: his attributes as they would stand at thirty
  const grown = { ...skills };
  for (const k of ['nerve', 'cunning', 'acumen', 'presence', 'discretion'] as const) grown[k] = o.age >= 12 ? Math.round(skills[k] / Math.min(1, o.age / 30)) : 7;
  const traits = rollTraits(rng, parents, o.age, grown);
  const p: Person = {
    id: nid(w), first, last: o.last ?? rng.pick(LAST[o.heritage]), sex, born, heritage: o.heritage,
    houseId: o.houseId, birthHouse: o.houseId, outfitId: o.outfitId ?? null, rank: o.rank ?? 'none',
    role: o.role ?? (o.age < 16 ? 'child' : 'clerk'), hood: o.hood, tier: o.tier,
    // named here, though empty, so every person has the same shape and the hot loops stay quick
    trades: undefined, course: undefined, got: undefined, turns: undefined,
    skills, traits, ambition: { kind: 'wealth', since: w.day }, fear: rollFear(rng, traits),
    father: o.father, mother: o.mother, children: [], health: 70 + rng.int(0, 30), wealth: rng.int(20, 300),
    standing: 0, rep: { honour: 0, menace: 0, generosity: 0, cunning: 0 }, kills: 0, secrets: [], why: [],
  };
  if (traits.includes('sickly')) p.health -= 25;
  // A first name drawn off the same list a surname comes from can match it ("Leka Leka"). Take the next name down the
  // list instead. No dice are rolled for it, so nothing else in the world shifts.
  if (!o.first && p.first === p.last) p.first = nextOther(FIRST[o.heritage][sex], p.first, p.last);
  // nor may he turn out to be somebody who really lived, and was in the papers for it
  if (!o.first && isTaken(p.first, p.last)) p.first = FIRST[o.heritage][sex].find((n) => n !== p.last && n !== p.first && !isTaken(n, p.last)) ?? p.first;
  w.people[p.id] = p;
  for (const par of parents) par.children.push(p.id);
  p.ambition = rollAmbition(rng, p, w.day);
  const idx = ensureIndex(w);
  idx.alive.add(p.id);
  if (p.tier === 'full') idx.full.add(p.id);
  return p;
}

function nextOther(list: string[], name: string, not: string): string {
  const i = list.indexOf(name);
  for (let k = 1; k <= list.length; k++) { const n = list[(i + k + list.length) % list.length]; if (n !== not) return n; }
  return name;
}

/** A first name. The old custom names a first son for his father's father when the old man is gone;
 *  otherwise a name nobody living in the house already answers to. */
export function pickFirst(c: Ctx, h: Heritage, sex: Sex, parents: Person[], houseId: number): string {
  const { w, rng } = c;
  const father = parents.find((p) => p.sex === 'm');
  const gf = father ? P(w, father.father) : undefined;
  const living = new Set<string>();
  for (const id of ensureIndex(w).alive) { const q = w.people[id]; if (q.houseId === houseId && q.sex === sex) living.add(q.first); }
  if (sex === 'm' && father && gf && gf.died !== undefined && !living.has(gf.first) && !father.children.some((k) => w.people[k]?.sex === 'm') && rng.chance(0.6)) return gf.first;
  for (let i = 0; i < 12; i++) { const n = rng.pick(FIRST[h][sex]); if (!living.has(n)) return n; }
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

/** `men` is the size of the rank and file the outfit starts with: the founding houses are fully played, the rest are kept light. */
interface OutfitPlan { heritage: Heritage; hoods: string[]; houses: number; kind: OutfitKind; men: number }

const OUTFIT_PLANS: OutfitPlan[] = [
  { heritage: 'italian', hoods: ['Mulberry Wards', 'Red Hook Basin', 'Bensonhollow'], houses: 4, kind: 'family', men: 46 },
  { heritage: 'italian', hoods: ['East Harlan', 'Belmont Arthur', 'Corona Flats'], houses: 3, kind: 'family', men: 38 },
  { heritage: 'italian', hoods: ['Gull Strand', 'Shellbank Bay', 'Todt Hill'], houses: 2, kind: 'family', men: 30 },
  { heritage: 'irish', hoods: ['The Rookery', 'Navy Yard', 'Furnace Ward', 'Mott Haven'], houses: 3, kind: 'crew', men: 32 },
  { heritage: 'jewish', hoods: ['Hester Flats', 'Calder Park', 'Grand Concourse', 'Gaslight Row'], houses: 3, kind: 'syndicate', men: 32 },
  { heritage: 'black', hoods: ['Sugar Hill', 'Bethel Heights'], houses: 2, kind: 'syndicate', men: 22 },
  { heritage: 'chinese', hoods: ['Lantern Square'], houses: 1, kind: 'gang', men: 16 },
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

/** The rank and file of an outfit: more households under the founding ones. A few more capos, played in full; the rest
 *  are made men and associates kept light (a name, a face, a family and a crew, but no mind of their own until
 *  something happens to them). A capo's crew is his own sons and his friends' sons, the way it was. */
function padOutfit(c: Ctx, o: Outfit, plan: OutfitPlan, turf: number[], founders: Person[], surname: (h: Heritage) => string, crimeRole: (p: Person) => string) {
  const { w, rng } = c;
  const inLife = (ps: Person[]) => ps.filter((p) => p.outfitId === o.id && p.rank !== 'none');
  let men = inLife(founders).length;
  const capoTarget = Math.max(2, Math.round(plan.men / 9));
  let capos = founders.filter((p) => p.rank === 'capo' || p.rank === 'consigliere').length;
  let guard = 0;
  while (men < plan.men && guard++ < 60) {
    const wantCapo = capos < capoTarget;
    const h = newHouse(c, surname(plan.heritage), plan.heritage, rng.pick(turf), false, rng.int(1880, 1912));
    const fam = makeFamily(c, h, wantCapo ? rng.int(44, 58) : rng.int(34, 60), wantCapo ? 'full' : 'light', o,
      (p, gen) => {
        if (p.sex === 'f') return 'none';
        if (gen === 0) return wantCapo ? 'capo' : 'soldier';
        return age(w, p) >= 24 && rng.chance(0.4) ? 'soldier' : 'associate';
      }, crimeRole);
    if (wantCapo) capos++;
    for (const p of inLife(fam)) {
      p.standing = { boss: 90, underboss: 70, consigliere: 60, capo: 50, soldier: 25, associate: 10, none: 0 }[p.rank] + rng.int(0, 10);
      if (p.rank !== 'associate' && p.sex === 'm' && plan.kind === 'family') p.traits.push('made');
      men++;
    }
  }
}

export interface NewGameOpts {
  seed: number; houseName?: string; firstName?: string; lightPopulation?: number;
  /** How the player comes into the life, and from which people; the soldier's son of an Italian house by default. */
  path?: PathKey; heritage?: Heritage;
  /** 1920, or a later bookmark (1946, 1970): the city lives through the years before it first. */
  startYear?: number;
}

export function newWorld(opts: NewGameOpts): World {
  const w: World = {
    version: 6, seed: opts.seed, rng: seedRng(opts.seed), day: 0, nextId: 1, people: {}, houses: {}, outfits: {},
    hoods: HOODS.map((h, i) => ({ id: i, name: h.name, borough: h.borough, heritage: h.heritage, wealth: h.wealth, x: h.x, y: h.y, pop: h.pop, docks: !!h.docks, night: !!h.night })),
    rels: {}, favours: [], feuds: [], deeds: [], schemes: [], chronicle: [], pending: [], metrics: newMetrics(),
    venues: [], hoodState: [], wars: [], factions: [], ops: [], ledger: [], history: [], crackdowns: [],
    player: { houseId: 0, charId: 0, fog: true, started: 0, tellingKept: true, cheatsUsed: false, hideCheats: false },
  };
  const c: Ctx = { w, rng: new Rng(w.rng) };
  const { rng } = c;
  const hoodIdx = (name: string) => w.hoods.findIndex((h) => h.name === name);
  // The house the city is built with is the player's only on the soldier's-son start in 1920. On every other start it is
  // one more family in the outfit, and it must not borrow the names the player chose: the new game would open with two
  // of the player at sixteen and twenty, and a father who is nobody's.
  const defaultStart = (opts.path ?? 'soldier') === 'soldier' && (opts.heritage ?? 'italian') === 'italian' && !(opts.startYear && opts.startYear > 1920);
  const usedNames = new Set<string>(opts.houseName?.trim() ? [opts.houseName.trim()] : []);
  const surname = (h: Heritage) => { let n = rng.pick(LAST[h]); for (let i = 0; i < 20 && usedNames.has(n); i++) n = rng.pick(LAST[h]); usedNames.add(n); return n; };

  // ---- the outfits and their houses
  const crimeRole = (p: Person) => p.rank === 'boss' ? 'boss' : rng.pick(['earner', 'enforcer', 'bookmaker', 'runner', 'fixer']);
  for (const plan of OUTFIT_PLANS) {
    const turf = plan.hoods.map(hoodIdx);
    const o: Outfit = {
      id: nid(w), name: '', heritage: plan.heritage, turf, founded: dayOf(rng.int(1895, 1915)), kind: plan.kind,
      cash: rng.int(3000, 9000), clean: rng.int(500, 3000), kickup: plan.kind === 'family' ? 0.35 : plan.kind === 'syndicate' ? 0.3 : 0.25, narcotics: false,
    };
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
    o.name = outfitName(o, boss, turf[0]);
    // a consigliere from among the capos, if there are any
    const capos = members.filter((p) => p.rank === 'capo');
    if (capos.length > 1) capos[capos.length - 1].rank = 'consigliere';
    for (const p of members) {
      p.standing = { boss: 90, underboss: 70, consigliere: 60, capo: 50, soldier: 25, associate: 10, none: 0 }[p.rank] + rng.int(0, 10);
      if (p.rank !== 'none' && p.rank !== 'associate' && p.sex === 'm' && plan.kind === 'family') p.traits.push('made');
    }
    padOutfit(c, o, plan, turf, members, surname, crimeRole);
  }

  // ---- civilian houses that matter: a cop's family, a reporter's, a ward boss's
  for (const plan of CIVILIAN_PLANS) {
    const h = newHouse(c, surname(plan.heritage), plan.heritage, hoodIdx(plan.hood), true, rng.int(1870, 1910));
    makeFamily(c, h, rng.int(38, 60), 'full', null, () => 'none', (p) => (p.sex === 'm' ? (rng.chance(0.6) ? plan.role : rng.pick(['clerk', 'dockworker', 'shopkeeper'])) : 'homemaker'));
  }

  // ---- the player's house: small, Italian, on the Kingsferry piers, attached as associates to the first outfit
  const firstOutfit = Object.values(w.outfits)[0];
  const ph = newHouse(c, defaultStart && opts.houseName?.trim() ? opts.houseName.trim() : surname('italian'), 'italian', hoodIdx('Gannet Point'), false, 1904);
  ph.motto = 'We remember.';
  const father = makePerson(c, { sex: 'm', age: 48, heritage: 'italian', houseId: ph.id, last: ph.name, hood: ph.seat, tier: 'full', outfitId: firstOutfit.id, rank: 'soldier', role: 'enforcer' });
  father.traits = father.traits.filter((t) => t !== 'made'); father.traits.push('made');
  father.standing = 28;
  const mother = makePerson(c, { sex: 'f', age: 44, heritage: 'italian', houseId: ph.id, hood: ph.seat, tier: 'full', role: 'homemaker' });
  marry(c, father, mother);
  ph.head = father.id;
  const hero = makePerson(c, { sex: 'm', age: 20, heritage: 'italian', houseId: ph.id, last: ph.name, hood: ph.seat, tier: 'full', outfitId: firstOutfit.id, rank: 'associate', role: 'runner', father: father.id, mother: mother.id, first: defaultStart ? opts.firstName || undefined : undefined });
  hero.standing = 8;
  hero.joined = w.day;
  hero.ambition = { kind: 'rise', since: 0 };
  const sib1 = makePerson(c, { sex: 'm', age: 16, heritage: 'italian', houseId: ph.id, last: ph.name, hood: ph.seat, tier: 'full', role: 'runner', father: father.id, mother: mother.id });
  const sib2 = makePerson(c, { sex: 'f', age: 23, heritage: 'italian', houseId: ph.id, last: ph.name, hood: ph.seat, tier: 'full', role: 'seamstress', father: father.id, mother: mother.id });
  const uncle = makePerson(c, { sex: 'm', age: 52, heritage: 'italian', houseId: ph.id, last: ph.name, hood: ph.seat, tier: 'full', role: 'baker' });
  void sib1; void sib2;
  w.player = { houseId: ph.id, charId: hero.id, fog: true, started: 0, tellingKept: true, cheatsUsed: false, hideCheats: false };
  w.player.ap = 6;
  hero.wealth = 140 + rng.int(0, 60);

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
  // ---- the street: venues in every neighbourhood, and the founding outfits' holdings
  seedStreet(c);
  seedHoldings(c);
  // the player's own corner: a numbers drop the hero runs, and a place on the waterfront his father runs
  const gp = rng.shuffle(w.venues.filter((v) => v.hood === ph.seat && v.owner === undefined));
  const drop = gp.find((v) => v.kind === 'candy_store' || v.kind === 'bakery' || v.kind === 'storefront') ?? gp[0];
  if (drop) { claimVenue(c, drop, firstOutfit, true); drop.racket = starter(); drop.manager = hero.id; }
  const wharf = gp.find((v) => v !== drop && (v.kind === 'pier' || v.kind === 'warehouse' || v.kind === 'bar'));
  if (wharf) { claimVenue(c, wharf, firstOutfit, true); wharf.manager = father.id; }
  refreshTurf(w, firstOutfit);
  for (const o of Object.values(w.outfits)) assignCrews(c, o);
  openingPages(c, ph.id, hero.id, defaultStart);
  // the seats of power, the law and the prisons
  ensureLaw(w);
  ensurePrisons(w);
  seedSeats(c);
  // every shop on the street has a family behind its counter
  ensureProprietors(w);
  // the Dry Years: every outfit has already decided where it stands on liquor
  seedStances(c);

  w.player.started = w.day;
  return w;
}

/** Plants a handful of pre-1920 grievances, including one carried by the player's house. Every old wound has a
 *  named victim: a grandfather who died for it, or the elder who still limps from it. */
function seedOldGrievances(c: Ctx, playerHouse: number, uncleId: number) {
  const { w, rng } = c;
  const houses = Object.values(w.houses).filter((h) => !h.civilian || houseFullMembers(w, h.id).length > 0);
  const crime = houses.filter((h) => !h.civilian && h.id !== playerHouse);
  const acts = ['killed_kin', 'crippled_kin', 'stole_racket', 'slapped_public'];
  /** The eldest living man of a house, and a dead father for him, created if the record has none. */
  const elderOf = (houseId: number) => houseFullMembers(w, houseId).filter((p) => p.sex === 'm').sort((a, b) => a.born - b.born)[0];
  const deadAncestor = (houseId: number, yearsAgo: number, killer: number): Person | undefined => {
    const h = w.houses[houseId];
    const elder = elderOf(houseId);
    if (!elder) return undefined;
    const elderAge = (w.day - elder.born) / YEAR;
    const diedDay = -Math.floor(yearsAgo * YEAR) - rng.int(0, 300);
    // the elder's father if he has none on record; otherwise a brother of the elder who did not live long
    let asFather = elder.father === undefined;
    let yearsBeforeNow = asFather ? Math.ceil(elderAge) + rng.int(20, 32) : yearsAgo + rng.int(19, 34);
    if (asFather && yearsBeforeNow - yearsAgo > 84) { asFather = false; yearsBeforeNow = yearsAgo + rng.int(19, 34); }
    const anc = makePerson(c, {
      sex: 'm', age: yearsBeforeNow, heritage: h.heritage, houseId, last: h.name, hood: h.seat, tier: 'full',
      role: rng.pick(['dockworker', 'shopkeeper', 'baker', 'enforcer', 'earner']), father: asFather ? undefined : elder.father,
    });
    anc.died = diedDay; anc.cause = 'murder'; anc.killer = killer;
    if (asFather) {
      // he fathered the elder and the elder's brothers of the same generation
      for (const sib of houseFullMembers(w, houseId)) {
        if (sib.father === undefined && sib.mother === undefined && Math.abs(sib.born - elder.born) < 14 * YEAR && sib.last === h.name) {
          sib.father = anc.id; anc.children.push(sib.id);
        }
      }
    }
    const idx = ensureIndex(w);
    idx.alive.delete(anc.id); idx.full.delete(anc.id);
    return anc;
  };
  const plant = (fromHouse: number, toHouse: number, yearsAgo: number, act: string) => {
    const victims = houseFullMembers(w, fromHouse);
    const culprits = houseFullMembers(w, toHouse).filter((p) => p.sex === 'm' && p.born < w.day - 40 * YEAR);
    if (!victims.length || !culprits.length) return;
    const culprit = rng.pick(culprits);
    let day = -Math.floor(yearsAgo * YEAR);
    const weight = act === 'killed_kin' ? 70 : act === 'crippled_kin' ? 45 : act === 'stole_racket' ? 35 : 30;
    const victim = act === 'killed_kin' ? deadAncestor(fromHouse, yearsAgo, culprit.id) : elderOf(fromHouse);
    if (!victim) return;
    if (act === 'killed_kin' && victim.died !== undefined) day = victim.died;
    if (act === 'killed_kin') culprit.kills++;
    if (act === 'crippled_kin') { victim.health = Math.min(victim.health, 62); if (!victim.traits.includes('scarred')) victim.traits.push('scarred'); }
    const hood = HOODS[w.houses[fromHouse].seat];
    const place = rng.pick(VENUES).at.replace('{street}', rng.pick(hood?.streets ?? ['the avenue']));
    for (const v of victims) {
      const elder = v.born < day - 16 * YEAR;
      remember(w, v.id, culprit.id, {
        kind: act === 'slapped_public' ? 'humiliation' : 'wound', act, w: elder ? weight : weight * 0.5, w0: weight, day,
        place, victim: victim.id, inherited: elder ? undefined : 1, witnesses: rng.int(2, 9),
      });
    }
  };
  // the player's house carries one old wound: a grandfather killed
  const enemy = rng.pick(crime.filter((h) => houseFullMembers(w, h.id).length > 3));
  plant(playerHouse, enemy.id, rng.int(8, 15), 'killed_kin');
  void uncleId;
  for (let i = 0; i < 7; i++) {
    const a = rng.pick(crime), b = rng.pick(crime);
    if (a === b) continue;
    plant(a.id, b.id, rng.int(3, 25), rng.pick(acts));
  }
}

/** The first clippings in the book, so the paper is not blank the morning the game begins. */
function openingPages(c: Ctx, playerHouse: number, heroId: number, theirs = true) {
  const { w, rng } = c;
  const hero = w.people[heroId];
  const ph = w.houses[playerHouse];
  const father = P(w, hero.father);
  chron(w, { kind: 'era', head: ERA.dry.head, text: ERA.dry.chapter, people: [], houses: [], weight: 5, public: true, day: w.day });
  const openers = rng.shuffle([
    (b: Person, hood: string, o: Outfit) => `${b.first} ${b.last} has kept ${hood} since ${yearOf(o.founded)}. Nothing is unloaded on its piers or sold from its pushcarts without somebody's nephew being paid, and the nephew is always called Sal.`,
    (b: Person, hood: string) => `They say ${b.first} ${b.last} still eats lunch at the same table in ${hood} every day at one, and that nobody has sat in ${his(b)} chair in twenty years, not even the dog, and the dog is a brave dog.`,
    (b: Person, hood: string, o: Outfit) => `${b.first} ${b.last} sent word through the parish that the ${o.name.replace(/^the /, '').replace(/ outfit$/, '')} people would see to the widows this winter. In ${hood} the old women crossed themselves, and the grocers marked up the candles.`,
    (b: Person, hood: string) => `Nobody in ${hood} calls ${b.first} ${b.last} anything but Mr. ${b.last}. Nobody in ${hood} has needed to call the police in years, either. The police have noticed, and are grateful, and are not asking why.`,
    (b: Person, hood: string) => `${b.first} ${b.last}'s people collect on Fridays in ${hood}. The grocers keep the envelope by the register, next to the saint, and nobody has ever once been short, or dared to say they were.`,
  ]);
  let oi = 0;
  for (const o of Object.values(w.outfits)) {
    const boss = P(w, o.boss);
    if (!boss) continue;
    const hood = w.hoods[o.turf[0]]?.name ?? 'the city';
    chron(w, {
      kind: 'outfit', text: openers[oi++ % openers.length](boss, hood, o), people: [boss.id], houses: [boss.houseId], weight: 1, public: true, day: w.day - rng.int(1, 9),
    });
  }
  const old = Object.values(w.people).find((p) => p.died !== undefined && p.houseId === playerHouse && p.cause === 'murder');
  const killer = old ? P(w, old.killer) : undefined;
  if (theirs && old && killer) {
    chron(w, {
      kind: 'telling', text: `In the ${ph.name} house they still set out a glass for ${old.first} at Christmas. ${killer.first} ${killer.last} killed ${him(old)} in ${yearOf(old.died!)}, and is still alive, and still walks to Mass on Sundays.`,
      people: [old.id, killer.id], houses: [playerHouse, killer.houseId], weight: 2, public: false, day: w.day - 3,
    });
  }
  if (theirs && father) {
    chron(w, {
      kind: 'family', text: `${father.first} ${father.last} put ${his(father)} son ${hero.first} to work running numbers in ${w.hoods[ph.seat].name}. "Count twice," ${he(father)} told ${him(hero)}. "Talk once."`,
      people: [father.id, hero.id], houses: [playerHouse], weight: 1, public: false, day: w.day,
    });
  }
  w.chronicle.sort((a, b) => a.day - b.day);
}

function houseFullMembers(w: World, houseId: number): Person[] {
  return Object.values(w.people).filter((p) => p.houseId === houseId && p.tier === 'full' && p.died === undefined);
}

import { seedSeats } from './seats';
import { ensureLaw } from './law';
import { ensurePrisons } from './prison';
import { seedStances } from './eras';
import { ERA } from './data/eras';
import { starter } from './data/rackets';
