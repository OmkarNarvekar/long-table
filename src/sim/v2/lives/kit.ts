// A life that belongs to nobody. The bank, the building firm, the hall and the paper each make one of these and say only what's their own:
// who comes to them, what a month of it brings, and the thing that's played out by the hour. Starting, handing on and getting known are here.
import { FIRST } from '../../data/names';
import { makePerson, pickFirst, type NewGameOpts } from '../../gen';
import { beginLife } from '../../paths';
import { Live, type LiveDef } from '../../cards/live';
import type { Stage } from '../../cards/stage';
import type { Cast } from '../../director';
import type { Offer } from '../../directors/caller';
import type { Skills } from '../../types';
import { age, bumpGen } from '../../world';
import { He, he, him, his, nm } from '../../text';
import { gameOf } from '../small';
import { bornTo, era, free, isAlive, lim, me, P, raise, v2, yearOf, type Ctx, type Person, type World, type Z } from '../kit';
import type { LifeKey, LivesV2 } from './types';

export interface Rung { at: number; label: string; line: string }
type Of<K extends LifeKey> = NonNullable<LivesV2[K]>;
const womens = (t: string | undefined) => !!t && Object.values(FIRST).some((x) => x.f.some((q) => q.toLowerCase() === t.trim().toLowerCase()));

export abstract class Life<K extends LifeKey = LifeKey> {
  abstract readonly key: K;
  /** What the menu calls it, what the start calls it, and what he is on his own page. */
  abstract readonly label: string; abstract readonly path: string; abstract readonly role: string;
  /** What it says on The Day, where a job would be. */
  abstract readonly day: string;
  abstract readonly rungs: readonly Rung[];
  /** How old, how rich, and what he's good at on the first morning. */
  abstract readonly starts: { age: number; wealth: number; skills: Partial<Skills>; traits?: string[]; /** Women could do it from the first year, one way or another. */ women?: number };
  abstract fresh(w: World): Of<K>;
  /** The first morning: who's there. */
  abstract open(c: Ctx, b: Of<K>): void;
  abstract month(c: Ctx, b: Of<K>): void;
  daily?(c: Ctx, b: Of<K>): void;
  /** Who might come to him this month, and about what. Each life says what it has, and the Director chooses. */
  protected calls(_c: Ctx, _b: Of<K>): Offer[] { return []; }
  /** How many days there are between one of those and the next. */
  protected readonly gap: number = 85;
  /** The page, and whatever is going on now, hour by hour. */
  abstract page(z: Z, b: Of<K>): object;
  abstract now(z: Z, b: Of<K>): object | null;
  abstract busy(b: Of<K>): boolean;
  abstract press(c: Ctx, b: Of<K>, arg: unknown): unknown;
  /** About what he's paid in a month, openly. */
  abstract income(w: World, b: Of<K>): number;
  abstract people(b: Of<K>): (number | undefined)[];
  /** If he can't be there, or the game is playing itself, it's settled without him. */
  abstract alone(c: Ctx, b: Of<K>): void;
  /** Whoever comes after him sits down at the same desk. */
  heir(_c: Ctx, _b: Of<K>): void { /* most of them only change the name on the door */ }

  of(w: World): Of<K> | undefined { return w.v2?.lives?.[this.key] as Of<K> | undefined; }
  holds(w: World): boolean { const b = this.of(w); return !!b && b.who === w.player.charId; }
  /** He does this, and he's in nobody's outfit. */
  own(w: World): boolean { return this.holds(w) && me(w)?.outfitId === null; }
  on(w: World): boolean { return this.holds(w) && this.busy(this.of(w)!); }
  can(w: World): boolean { return this.holds(w) && free(w, me(w)) && !this.on(w); }
  jot(w: World, t: string) { const b = this.of(w); if (b) { b.log.push({ d: w.day, t }); if (b.log.length > 40) b.log.shift(); } }
  /** The better he already is, the harder it is to be thought better. */
  talk(w: World, n: number) { const b = this.of(w); if (b) b.name = lim(b.name + (n > 0 ? n * Math.max(0.05, 1 - b.name / 104) * 0.6 : n)); }
  rung(w: World): number { const n = this.of(w)?.name ?? 0; return this.rungs.reduce((a, x, i) => (n >= x.at ? i : a), 0); }
  head(w: World) { const r = this.rung(w), b = this.of(w)!; return { year: yearOf(w.day), key: this.key, label: this.rungs[r].label, line: this.rungs[r].line, next: this.rungs[r + 1]?.label, name: Math.round(b.name), log: [...b.log].reverse().slice(0, 12) }; }
  /** So many days since something last happened. */
  since(w: World, k: string) { return w.day - (this.of(w)?.had[k] ?? -99999); }
  mark(w: World, k: string) { this.of(w)!.had[k] = w.day; }

  set(w: World): Of<K> { const b = this.fresh(w); (v2(w).lives ??= {})[this.key] = b as never; return b; }
  begin(c: Ctx, o: NewGameOpts, year?: number) {
    beginLife(c, { path: 'boat', heritage: o.heritage ?? 'italian', firstName: o.firstName, houseName: o.houseName }, year);
    const { w, rng } = c, p = me(w), s = this.starts, f = o.firstName ? womens(o.firstName) : rng.chance(0.35); w.pending = [];
    p.born -= Math.round(Math.max(0, s.age - age(w, p)) * 365.25); p.role = this.role; p.traits = p.traits.filter((t) => t !== 'offtheboat'); for (const t of s.traits ?? []) if (!p.traits.includes(t)) p.traits.push(t);
    if (f) { p.sex = 'f'; if (!o.firstName) p.first = pickFirst(c, p.heritage, 'f', [], p.houseId); }
    for (const [k, n] of Object.entries(s.skills) as [keyof Skills, number][]) p.skills[k] = Math.max(p.skills[k], n);
    p.standing = 6; p.ambition = { kind: 'legit', since: w.day }; p.wealth = era(w, s.wealth);
    const kin = Object.values(w.people).filter((q) => isAlive(q) && q.houseId === p.houseId), mother = makePerson(c, { sex: 'f', age: Math.max(...kin.map((q) => age(w, q))) + rng.int(19, 26), heritage: p.heritage, houseId: p.houseId, last: p.last, hood: p.hood, tier: 'full', role: 'homemaker' });
    for (const q of bornTo(kin)) { q.mother = mother.id; mother.children.push(q.id); }
    bumpGen(w); v2(w).start = this.path; gameOf(w).quiet = w.day + 1; this.open(c, this.set(w)); raise(c, `v2_l_${this.key}`, {}, true);
  }
  /** The same, for whoever asks: only while he lives like this, and is about, and hasn't just had one. */
  offered(c: Ctx): Offer[] {
    const { w } = c, b = this.of(w); if (!b || !this.holds(w) || !free(w, me(w)) || this.since(w, 'letter') < this.gap) return [];
    return this.calls(c, b).map((o) => ({ ...o, taken: (x) => { this.mark(w, 'letter'); o.taken?.(x); } }));
  }
  tick(c: Ctx) {
    const { w } = c, b = this.of(w); if (!b) return;
    if (b.who !== w.player.charId) return; if (this.busy(b) && (w.player.auto || !free(w, me(w)))) this.alone(c, b); if (!this.busy(b) && free(w, me(w))) this.daily?.(c, b);
  }
  monthly(c: Ctx) {
    const { w } = c, b = this.of(w), p = me(w); if (!b || !p) return;
    if (b.who !== p.id) { if (w.player.auto) { b.who = p.id; this.heir(c, b); } else if (!b.had[`heir:${p.id}`]) { b.had[`heir:${p.id}`] = w.day; raise(c, 'v2_l_heir', { life: this.key, dead: b.who }); } return; }
    if (free(w, p)) this.month(c, b);
  }
}
/** A letter that belongs to one of them, and is only true while whoever reads it still lives that way. */
export class OfALife<K extends LifeKey, M> extends Live<{ b: Of<K>; m: M }> {
  constructor(id: string, private readonly life: Life<K>, def: LiveDef<{ b: Of<K>; m: M }>, private readonly find: (s: Stage, b: Of<K>) => M | undefined) { super(id, { waits: null, ...def }); }
  protected matter(s: Stage) { const b = this.life.of(s.w), m = b && this.life.holds(s.w) ? this.find(s, b) : undefined; return b && m !== undefined ? { b, m } : undefined; }
  /** Nobody comes about something that is over already. */
  still(c: Ctx, x: Cast) { return super.still(c, x) && this.matter(this.stage(c, x)) !== undefined; }
}
export const living = (w: World, id: unknown): Person | undefined => { const p = P(w, Number(id)); return isAlive(p) ? p : undefined; };
/** The same thing, about any one of these: together they weigh what one would. */
export const anyOf = <T,>(xs: readonly T[], f: (x: T) => Offer): Offer[] => xs.map((x) => { const o = f(x); return { ...o, weight: (o.weight ?? 1) / xs.length }; });
/** The nth of some lines for this person, so that he always says the same one. */
export const pickBy = <T,>(xs: readonly T[], n: number): T => xs[Math.abs(Math.round(n)) % xs.length];
/** Words about somebody: {he}, {him}, {his}, {wife} and whatever else is handed over. */
export function say(p: Person, t: string, x: Record<string, string> = {}): string {
  const d: Record<string, string> = { he: he(p), He: He(p), him: him(p), his: his(p), His: his(p).charAt(0).toUpperCase() + his(p).slice(1), wife: p.sex === 'f' ? 'husband' : 'wife', first: p.first, name: nm(p), ...x };
  return t.replace(/\{(\w+)\}/g, (a, k: string) => d[k] ?? a);
}
