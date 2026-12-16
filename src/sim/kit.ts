// What a man owns: the guns and the cars that tip a job his way, and the things about the house that quietly make him better
// at his work. A leaf module on purpose: the work, the war and the clock all ask what he has, and none of them should have to
// know how he came by it. Buying, selling and the monthly bills are in spend.ts.
import type { JobCat, JobDef, Role } from './data/jobs';
import type { Person, Rank, SkillKey, SpendState, World } from './types';
import { yearOf } from './calendar';
import { DAY_HOURS, type Ctx } from './world';

const me = (w: World): Person | undefined => w.people[w.player.charId];

/** Money moves with the years, as the work's pay does. */
export const infl = (w: World) => 1 + Math.max(0, yearOf(w.day) - 1945) / 60;

export const spendOf = (w: World): SpendState => (w.player.spend ??= {});

// ---------------------------------------------------------------- kit

export interface KitItem {
  key: string; slot: 'gun' | 'car'; label: string; blurb: string; effect: string;
  price: number;               // 1945 dollars
  upkeep: number;              // a month, same money
  from?: number; to?: number;
  roles?: Role[]; cats?: JobCat[];   // the work it helps with: any of these
  odds: number;                // added to the chance of a clean job
  heat?: number;               // multiplier on the heat of the work it helps with
  seized: string; lost: string; // what the police say, and what a bad night says
}

export const KIT: KitItem[] = [
  { key: 'shotgun', slot: 'gun', label: 'A sawn-off shotgun', price: 70, upkeep: 1, odds: 0.04, roles: ['gun', 'muscle'],
    blurb: 'Two barrels and a hacksaw. It does not need to be aimed, which is the point.', effect: '+4% on work that needs a gun or muscle.',
    seized: 'The police kept your shotgun as evidence.', lost: 'The shotgun went into the river on the way home.' },
  { key: 'automatic', slot: 'gun', label: 'A Colt automatic', price: 160, upkeep: 2, odds: 0.05, roles: ['gun', 'muscle'],
    blurb: 'Seven in the clip, one in the chamber, and a man at the corner who cleans it for a dollar.', effect: '+5% on work that needs a gun or muscle.',
    seized: 'The police kept your automatic as evidence.', lost: 'The automatic went into the river on the way home.' },
  { key: 'tommy', slot: 'gun', label: 'A Thompson gun', price: 900, upkeep: 6, odds: 0.09, heat: 1.12, roles: ['gun', 'muscle'], from: 1921,
    blurb: 'Carried in a violin case. Everybody in the street knows what is in a violin case.', effect: '+9% on work that needs a gun or muscle, and a good deal more noise.',
    seized: 'The police kept your Thompson. It will be in the newspaper by Sunday.', lost: 'The Thompson went off a pier in the dark, and you did not go in after it.' },
  { key: 'carbine', slot: 'gun', label: 'A folding-stock carbine', price: 1400, upkeep: 8, odds: 0.1, heat: 1.1, roles: ['gun', 'muscle'], from: 1948,
    blurb: 'Army surplus, with the numbers filed off and a man to say it was never made.', effect: '+10% on work that needs a gun or muscle.',
    seized: 'The police kept your carbine, and are asking where it came from.', lost: 'The carbine went into a canal, wrapped in a coat.' },
  { key: 'silenced', slot: 'gun', label: 'A silenced pistol', price: 2200, upkeep: 6, odds: 0.08, heat: 0.8, roles: ['gun'], from: 1955,
    blurb: 'From a man who made them for the army, and has found a second customer.', effect: '+8% on work that needs a gun, and less heat from it.',
    seized: 'The police kept your silenced pistol. Somebody will have to explain it.', lost: 'The pistol went into the river with its parts in three different bags.' },
  { key: 'runabout', slot: 'car', label: 'A car of your own', price: 280, upkeep: 10, odds: 0.03, roles: ['wheelman'],
    blurb: 'Not stolen, not borrowed, and not so good that anyone remembers it.', effect: '+3% on work that needs a driver.',
    seized: 'The police impounded your car.', lost: 'You wrecked the car on a kerb getting away, and left it there.' },
  { key: 'fast', slot: 'car', label: 'A fast car, tuned', price: 1100, upkeep: 35, odds: 0.07, roles: ['wheelman'],
    blurb: 'A mechanic on Calder Avenue took the governor off it and asked nothing.', effect: '+7% on work that needs a driver.',
    seized: 'The police impounded your fast car, and a detective drove it round the block twice.', lost: 'You put the fast car through a shop window and walked away from it.' },
  { key: 'hidden', slot: 'car', label: 'A fast car with a hidden compartment', price: 2400, upkeep: 55, odds: 0.07, roles: ['wheelman'], cats: ['smuggling'],
    blurb: 'Under the back seat there is a space nobody finds unless somebody tells them where to look.', effect: '+7% on work that needs a driver, and +7% on smuggling.',
    seized: 'The police took your car apart on the pavement, and found the compartment.', lost: 'The car went into the harbour with a great deal of explaining still inside it.' },
  { key: 'truck', slot: 'car', label: 'A truck with a false floor', price: 800, upkeep: 25, odds: 0.07, cats: ['smuggling', 'theft'], roles: ['wheelman'],
    blurb: 'Ice on the outside and whatever you like underneath. Every road is open to a man delivering ice.', effect: '+7% on smuggling, theft and hauling.',
    seized: 'The police impounded your truck, and found out what the ice was for.', lost: 'The truck went over an embankment on a bad road. Nobody was in it, which is the only good news.' },
  { key: 'boat', slot: 'car', label: 'A fast boat on the river', price: 1700, upkeep: 40, odds: 0.08, cats: ['smuggling'],
    blurb: 'Eight knots faster than anything the harbour police own, and a mooring nobody asks about.', effect: '+8% on smuggling.',
    seized: 'The harbour police towed your boat in, and cut the lines of every one of your friends.', lost: 'The boat holed itself on a piling in the fog.' },
];
export const KITS: Record<string, KitItem> = Object.fromEntries(KIT.map((k) => [k.key, k]));

/** What the player has in hand: a gun and a car, or less. */
export function kitIn(w: World): KitItem[] {
  const s = w.player.spend;
  return [s?.gun, s?.car].map((k) => (k ? KITS[k] : undefined)).filter((k): k is KitItem => !!k);
}

const helps = (k: KitItem, def: JobDef) => (k.roles?.some((r) => def.roles.includes(r)) ?? false) || (k.cats?.includes(def.cat) ?? false);

/** What his kit does for this piece of work: the odds, the heat and a word for the card. */
export function kitEffect(w: World, def: JobDef): { odds: number; heat: number; note?: string } | undefined {
  const on = kitIn(w).filter((k) => helps(k, def));
  if (!on.length) return undefined;
  return { odds: on.reduce((n, k) => n + k.odds, 0), heat: on.reduce((n, k) => n * (k.heat ?? 1), 1), note: `your ${on.map((k) => k.label.replace(/^An? /, '').toLowerCase()).join(' and your ')}` };
}

/** After a job: a man who was caught loses what the police found, and a messy night costs a car now and then. Returns what to say. */
export function kitAfterJob(c: Ctx, leader: Person, def: JobDef, result: string): string[] {
  const { w, rng } = c;
  if (leader.id !== w.player.charId || (result !== 'busted' && result !== 'messy')) return [];
  const s = spendOf(w);
  const out: string[] = [];
  for (const k of kitIn(w)) {
    if (!helps(k, def)) continue;
    const p = result === 'busted' ? 0.5 : k.slot === 'car' ? 0.16 : 0.04;
    if (!rng.chance(p)) continue;
    if (k.slot === 'gun') s.gun = undefined; else s.car = undefined;
    out.push(result === 'busted' ? k.seized : k.lost);
  }
  return out;
}

// ---------------------------------------------------------------- the house

export interface HomeItem {
  key: string; label: string; blurb: string; effect: string;
  price: number; upkeep: number;
  rank?: Rank[]; needs?: string;
  boost?: Partial<Record<SkillKey, number>>;
}
const MADE: Rank[] = ['soldier', 'capo', 'consigliere', 'underboss', 'boss'];
const HIGH: Rank[] = ['capo', 'consigliere', 'underboss', 'boss'];

export const HOME: HomeItem[] = [
  { key: 'telephone', label: 'A telephone in the hall', price: 90, upkeep: 4,
    blurb: 'A black one, on a table by the door. Men who used to have to find you can ring.', effect: 'More work comes to you: about one more offer every other month.' },
  { key: 'kitchen', label: 'A proper kitchen and a cook', price: 380, upkeep: 18,
    blurb: 'A woman from Avellino who has fed forty men on an hour\'s notice and not been thanked once.', effect: 'Every table you set costs a quarter less, and counts for a little more.' },
  { key: 'gym', label: 'Weights and a heavy bag in the cellar', price: 260, upkeep: 6, boost: { nerve: 1 },
    blurb: 'A man comes on Tuesdays and Fridays to tell you you are too slow.', effect: '+1 nerve while you keep it up.' },
  { key: 'study', label: 'A study with a lock on the door', price: 320, upkeep: 6, boost: { acumen: 1 },
    blurb: 'A desk, a lamp, an adding machine and nobody allowed in when the door is shut.', effect: '+1 acumen while you keep it up.' },
  { key: 'library', label: 'A library of good books', price: 380, upkeep: 5, boost: { cunning: 1 },
    blurb: 'Chess problems, the lives of the Caesars, and a shelf of trial transcripts bought from a clerk.', effect: '+1 cunning while you keep it up.' },
  { key: 'parlour', label: 'A parlour with a piano, for company', price: 450, upkeep: 8, boost: { presence: 1 },
    blurb: 'Good chairs, a good carpet, and a daughter of somebody who plays.', effect: '+1 presence while you keep it up.' },
  { key: 'backroom', label: 'A back room nobody knows about', price: 420, upkeep: 5, boost: { discretion: 1 },
    blurb: 'Behind a wardrobe, with a second door on the alley and a rug over the boards.', effect: '+1 discretion while you keep it up.' },
  { key: 'shutters', label: 'Iron shutters, a dog, and a man on the porch', price: 500, upkeep: 25,
    blurb: 'The dog is a bad-tempered mongrel and the man is a cousin. Between them nobody has stood at your door at night for a long while.', effect: 'A war comes to your door about half as often.' },
  { key: 'driver', label: 'A man to drive you, and a woman to cook', price: 700, upkeep: 55, rank: MADE,
    blurb: 'You stop spending the day getting from one door to the next. The car waits and you work in the back.', effect: 'A seventh hour in every day.' },
  { key: 'address1', label: 'A better flat, on a street with a doorman', price: 1200, upkeep: 0, boost: { presence: 1 },
    blurb: 'Two rooms more, a bathroom of your own, and a doorman who calls you by your name and nobody else\'s.', effect: '+1 presence. Living costs a third more. Opens bigger parties.' },
  { key: 'address2', label: 'A house of your own, with a wall and a garden', price: 5500, upkeep: 0, rank: MADE, needs: 'address1', boost: { presence: 2 },
    blurb: 'A lawn, a gate, and a porch where your mother sits and tells the neighbours which of her grandsons you are.', effect: '+2 presence in all. Living costs three-quarters more.' },
  { key: 'address3', label: 'A big house on the Heights, behind a gate', price: 20000, upkeep: 0, rank: HIGH, needs: 'address2', boost: { presence: 3 },
    blurb: 'Eleven rooms, a driveway, and a view of the water that the people in the valley would like to have.', effect: '+3 presence in all. Living costs more than double.' },
];
export const HOMES: Record<string, HomeItem> = Object.fromEntries(HOME.map((h) => [h.key, h]));

/** Does he own it: a gun, a car, a bit of the house, or a standing arrangement. */
export function owns(w: World, key: string): boolean {
  const s = w.player.spend;
  return !!s && (s.gun === key || s.car === key || (s.home ?? []).includes(key) || (s.funds ?? []).includes(key));
}

/** How good an address he keeps: 0 to 3. */
export function addressLevel(w: World): number {
  const h = w.player.spend?.home ?? [];
  return h.includes('address3') ? 3 : h.includes('address2') ? 2 : h.includes('address1') ? 1 : 0;
}
/** What the better address does to the cost of living. */
export const ADDRESS_COST = [1, 1.33, 1.75, 2.3];
export const livingMult = (w: World): number => ADDRESS_COST[addressLevel(w)];

/** The hours in his day. */
export const dayHours = (w: World): number => DAY_HOURS + (owns(w, 'driver') ? 1 : 0);

/** The points of each skill the house adds: the best address stands for all the ones below it. */
export function boostOf(w: World): Partial<Record<SkillKey, number>> {
  const out: Partial<Record<SkillKey, number>> = {};
  const lvl = addressLevel(w);
  for (const h of HOME) {
    if (!h.boost) continue;
    if (h.key.startsWith('address')) continue;
    if (!owns(w, h.key)) continue;
    for (const [k, v] of Object.entries(h.boost)) out[k as SkillKey] = (out[k as SkillKey] ?? 0) + (v ?? 0);
  }
  if (lvl) out.presence = (out.presence ?? 0) + lvl;
  return out;
}

/** Put the house's points on the man himself, where skill() finds them. */
export function refreshBoost(w: World) {
  const pl = me(w);
  if (!pl) return;
  const b = boostOf(w);
  pl.boost = Object.keys(b).length ? b : undefined;
}

/** Men he pays a weekly to. */
export const weeklyMen = (w: World): number[] => w.player.spend?.weekly ?? [];
export const onWeekly = (w: World, id: number): boolean => weeklyMen(w).includes(id);

/** Is this man one of the player's: runs with him, has worked with him, or is in his crew. */
export function isCrewOf(w: World, pl: Person, p: Person): boolean {
  if (p.id === pl.id || p.outfitId === null || p.outfitId !== pl.outfitId) return false;
  return (w.player.guys ?? []).includes(p.id) || (w.player.set?.[p.id] ?? 0) > 0 || p.capo === pl.id || (pl.capo !== undefined && p.capo === pl.capo);
}

/** Does the player's bail fund stand behind this man? Then he has a lawyer before he has a cell. */
export const fundCovers = (w: World, p: Person): boolean => { const pl = me(w); return !!pl && owns(w, 'bail') && isCrewOf(w, pl, p); };
