// The expressway. Somebody drew a line across a borough, and it was built, and it's there for good. This knows which neighbourhoods it goes
// through and what it does to them by the month: people move out, the small rackets have fewer customers, and whatever goes by truck goes
// more easily. It doesn't know the story that decided where it went (scenes/data/road.ts), which only calls `draws`, `inks` and `opens`.
import { HOODS } from '../../data/places';
import type { Person, World } from '../../types';
import { bumpGen, ensureIndex, houseMembers } from '../../world';
import { me, note, yearOf, type Ctx, type Part, type Z } from '../kit';

/** What it goes through: the player's own street, a rival's, the parish with nobody to speak for it, or nobody's, on legs over the water. */
export type RoadKind = 'own' | 'rival' | 'parish' | 'water';
export interface RoadV2 {
  /** The neighbourhoods that it crosses, in order, and the one that it takes the houses from. */
  way: number[]; mid: number; kind: RoadKind;
  /** The day that it was drawn, and the day that it opens whatever anybody does. */
  drawn: number; due: number; opened?: number;
  /** The letters have gone out, so everybody knows. Until then only somebody who has seen the map does. */
  ink?: boolean; seen?: boolean;
  /** Whoever told the planner where to put it, and the planner's name. */
  by?: number; planner?: string;
  /** It has been made twice as wide. */
  wide?: boolean;
  /** How many people have moved because of it. */
  gone: number;
}
export const roadOf = (w: World): RoadV2 | undefined => w.v2?.road;

// ---------------------------------------------------------------- where it goes

const gap = (a: number, b: number) => (HOODS[a].x - HOODS[b].x) ** 2 + (HOODS[a].y - HOODS[b].y) ** 2;
/** Two neighbourhoods touch if there's no third one between them. A straight line from one to the other then crosses nobody else. */
const touch = (a: number, b: number, all: readonly number[]) => a !== b && !all.some((k) => k !== a && k !== b && gap(a, k) + gap(k, b) < gap(a, b));
/** Everything that a road could reach from there. Sorrel Island has no bridge yet, so nobody has thought of one for it. */
const reach = (from: number) => HOODS.map((_h, i) => i).filter((i) => !HOODS[i].from && HOODS[i].borough !== 'Sorrel Island' && gap(i, from) < 300 * 300);
/** The shortest way from one to the other that keeps out of `never`. Where there's water in between, that's a bridge. */
function walk(from: number, to: number, all: readonly number[], never: readonly number[]): number[] | undefined {
  const far = new Map([[from, 0]]), back = new Map<number, number>(), open = new Set(all.filter((k) => !never.includes(k)));
  while (open.size) {
    const at = [...open].filter((k) => far.has(k)).sort((a, b) => far.get(a)! - far.get(b)!)[0]; if (at === undefined) return undefined;
    if (at === to) { const out = [to]; while (out[0] !== from) out.unshift(back.get(out[0])!); return out; }
    open.delete(at);
    for (const k of open) if (touch(at, k, all)) { const d = far.get(at)! + gap(at, k); if (d < (far.get(k) ?? Infinity)) { far.set(k, d); back.set(k, at); } }
  }
  return undefined;
}
const via = (a: number, mid: number, b: number, all: readonly number[], never: readonly number[]) => { const x = walk(a, mid, all, [...never, b]), y = walk(mid, b, all, [...never, ...(x ?? []).slice(0, -1)]); return x && y ? [...x, ...y.slice(1)] : undefined; };
interface Lie { all: number[]; ends: [number, number]; ways: Map<number, number[]> }
const known = new Map<number, Lie | undefined>();
/** How it could lie: from somewhere to somewhere a long way off, with his streets in the middle, where the pencil fell first, and every way of going round them. */
function lie(home: number): Lie | undefined {
  if (known.has(home)) return known.get(home);
  const all = reach(home); let best: Lie | undefined, top = -Infinity;
  // out by the sea there's less to choose from, so it can come from further off, and go round more
  for (const [far, bend] of [[170, 60], [240, 170], [300, 420]]) { if (best || !all.includes(home)) break; const near = all.filter((k) => gap(k, home) < far * far && k !== home);
    for (const a of near) for (const b of near) if (a < b) {
      const d = Math.sqrt(gap(a, b)), out = Math.sqrt(gap(a, home)) + Math.sqrt(gap(home, b)) - d; if (d < 110 || out > bend || !via(a, home, b, all, [])) continue;
      const ways = new Map<number, number[]>(); for (const k of near) if (k !== a && k !== b && gap(k, home) < Math.max(170, far - 60) ** 2) { const x = via(a, k, b, all, [home]); if (x && x.length < 8) ways.set(k, x); }
      const n = Math.min(ways.size, 7) * 40 + d - 2 * out; if (ways.size > 2 && n > top) { top = n; best = { all, ends: [a, b], ways }; }
    }
  }
  known.set(home, best); return best;
}
export const endsFor = (home: number): [number, number] | undefined => lie(home)?.ends;
/** Which others he could have instead, going round the player's. */
export const instead = (home: number): number[] => [...lie(home)?.ways.keys() ?? []];

// ---------------------------------------------------------------- what's done to it

const YEARS_TO_BUILD = 3 * 365;
/** The pencil goes over the paper: through his own streets at first, and then wherever he says. */
export function draws(w: World, kind: RoadKind, mid: number, o: { by?: number; planner?: Person; seen?: boolean } = {}): RoadV2 | undefined {
  const home = me(w).hood, was = roadOf(w); if (was?.ink) return was;
  const x = lie(kind === 'own' ? mid : home), [a, b] = was ? [was.way[0], was.way[was.way.length - 1]] : x?.ends ?? []; if (!x || a === undefined || b === undefined) return undefined;
  const way = kind === 'water' ? [a, b] : (kind === 'own' ? via(a, mid, b, x.all, []) : x.ways.get(mid)) ?? [a, mid, b];
  return (w.v2!.road = { way, mid, kind, drawn: w.day, due: w.day + YEARS_TO_BUILD, gone: 0, seen: was?.seen ?? o.seen, planner: o.planner ? `${o.planner.first} ${o.planner.last}` : was?.planner, by: o.by });
}
/** The letters go out. */
export function inks(w: World) { const r = roadOf(w); if (r) r.ink = r.seen = true; }
/** A ribbon is cut. */
export function opens(w: World) {
  const r = roadOf(w); if (!r || r.opened !== undefined) return; r.ink = r.seen = true; r.opened = w.day;
  note(w, r.kind === 'water' ? `The expressway has opened, from ${HOODS[r.way[0]].name} to ${HOODS[r.way[r.way.length - 1]].name}. It goes round by the water, on legs, and nobody has explained why.` : `The expressway has opened, from ${HOODS[r.way[0]].name} to ${HOODS[r.way[r.way.length - 1]].name}, over ${HOODS[r.mid].name}. It was full by five o'clock.`, [], 4, true, 'The expressway is open', 'politics');
}

/** So many households go somewhere else, the ones with somebody of their own kind to go to. Nobody in the life, and nobody of the player's house: they stay where their work is. */
export function moves(c: Ctx, hood: number, homes: number): number {
  const { w, rng } = c, all = [...ensureIndex(w).alive].map((id) => w.people[id]).filter((p) => p.hood === hood && p.outfitId === null && p.houseId !== me(w).houseId && !p.inside && !houseMembers(w, p.houseId).some((q) => q.outfitId !== null && q.hood === hood));
  let n = 0;
  for (let i = 0; i < homes && all.length; i++) { const p = rng.pick(all); if (p.hood === hood) n += moveHome(c, p); }
  return n;
}
/** One household, to a street that they could pay for, or to `to`. */
export function moveHome(c: Ctx, p: Person, to?: number): number {
  const { w, rng } = c, here = p.hood, road = roadOf(w)?.mid, open = w.hoods.filter((h) => h.id !== here && h.id !== road && h.wealth <= w.hoods[here].wealth + 1 && (!HOODS[h.id].from || yearOf(w.day) >= HOODS[h.id].from!)), kin = open.filter((h) => h.heritage.includes(p.heritage));
  const at = to ?? (kin.length ? rng.pick(kin) : open.length ? rng.pick(open) : undefined)?.id; if (at === undefined || at === here) return 0;
  const them = houseMembers(w, p.houseId).filter((q) => q.hood === here && (q.id === p.id || q.outfitId === null)); for (const q of them) q.hood = at;
  const h = w.houses[p.houseId]; if (h?.seat === here) h.seat = at;
  bumpGen(w); return them.length;
}

const since = (w: World, r: RoadV2) => (r.opened === undefined ? -1 : (w.day - r.opened) / 365);
/** From the letters until eight years after the ribbon, a few households a month. */
function monthly(c: Ctx) {
  const { w } = c, r = roadOf(w); if (!r) return;
  if (r.opened === undefined && w.day > r.due) opens(w);
  if (!r.ink || r.kind === 'water' || since(w, r) > 8) return;
  r.gone += moves(c, r.mid, r.opened === undefined ? 2 : c.rng.chance(r.wide ? 0.9 : 0.5) ? 1 : 0);
}
/** The streets under it are poorer from the second year on, and again if it's widened. */
function yearly({ w }: Ctx) {
  const r = roadOf(w), y = r ? since(w, r) : -1, h = r && w.hoods[r.mid]; if (!r || !h || r.kind === 'water') return;
  if (y >= 1 && y < 2) h.wealth = Math.max(1, h.wealth - 1);
}
const TRUCKS = ['hijacking', 'cigarettes', 'carting', 'docks', 'blackmarket', 'bootlegging', 'airport', 'chop', 'trucking'];
/** What a racket makes beside it. Trucks do better all along the line. Everything that needs people on the stairs does worse in the middle of it, and never comes back. */
export function roadIncome(w: World, racket: string, hood: number): number {
  const r = roadOf(w), y = r ? since(w, r) : -1; if (!r || y < 0 || !r.way.includes(hood)) return 1;
  if (TRUCKS.includes(racket)) return 1.15;
  return hood === r.mid && r.kind !== 'water' ? 1 - Math.min(0.3, 0.06 * (y + 1)) - (r.wide ? 0.05 : 0) : 1;
}

// ---------------------------------------------------------------- the line on the map

export interface RoadView { way: [number, number][]; kind: RoadKind; open: boolean; borough: string; head: string; lines: string[]; what: string }
function view({ w }: Z): RoadView | null {
  const r = roadOf(w); if (!r?.seen) return null; const at = HOODS[r.mid], [a, b] = [HOODS[r.way[0]].name, HOODS[r.way[r.way.length - 1]].name], mine_ = r.by === me(w).id, water = r.kind === 'water';
  const whose = !r.planner ? '' : mine_ ? (water ? `It was ${r.planner}'s pencil, and your money.` : r.kind === 'own' ? `It was ${r.planner}'s pencil, and you who said to leave it there.` : `It was ${r.planner}'s pencil, and you who said where.`) : `It was ${r.planner}'s pencil.`;
  const gone = r.gone > 12 ? `${Math.round(r.gone / 10) * 10} people whom somebody knew the names of have moved away since the letters came.` : '';
  return {
    way: r.way.map((k) => [HOODS[k].x, HOODS[k].y]), kind: r.kind, open: r.opened !== undefined, borough: at.borough,
    head: `The expressway, ${a} to ${b}`,
    lines: [r.opened !== undefined ? `Opened in ${yearOf(r.opened)}.` : r.ink ? 'The letters have gone out. It isn\'t built yet.' : 'It\'s only in pencil. Hardly anybody knows.', water ? 'It goes round by the water, on legs. Nobody had to move.' : `${r.opened !== undefined ? 'It runs over' : 'It would run over'} ${at.streets[0]}, in ${at.name}.`, gone, whose].filter(Boolean),
    what: water ? 'Anything that goes by truck pays better at both ends of it.' : 'People move out from under it, a few every month, and whatever lives off them earns less. Anything that goes by truck pays better all along it.',
  };
}

export const roadPart: Part = { key: 'road', month: (c) => monthly(c), year: yearly, pages: { road: view } };
