// Parts for the people a man knows who are no relatives (those are in family/kin.ts, and anybody by how close he is: directors/close.ts):
// the men of his outfit, whoever is over him, the neighbours, the law, and the places that are his.
import type { Cast } from '../director';
import { PersonPart, PlacePart, type AsksPerson } from '../directors/parts';
import { above, bossOf, capoOf, civilians, crew, me } from '../stories/kit';
import type { Person, Venue } from '../types';
import { ensureIndex, isInside, type Ctx } from '../world';

/** One of the others in his outfit. */
export class Mates extends PersonPart {
  constructor(want: AsksPerson = {}) { super({ age: [16, 120], ...want }); }
  protected pool(c: Ctx) { return crew(c.w, me(c)); }
  protected weigh() { return 1; }
}
/** Whoever is over him: 'capo', 'boss', or 'above', who is his capo if he has one and his boss if he hasn't. */
export class Over extends PersonPart {
  readonly shares = true;
  constructor(private readonly which: 'capo' | 'boss' | 'above' = 'above', want: AsksPerson = {}) { super({ age: [16, 120], ...want }); }
  protected pool(c: Ctx): Iterable<Person> { const p = me(c), q = this.which === 'capo' ? capoOf(c.w, p) : this.which === 'boss' ? bossOf(c.w, p) : above(c.w, p); return q ? [q] : []; }
}
/** Somebody in another outfit. */
export class Rival extends PersonPart {
  constructor(want: AsksPerson = {}) { super({ age: [16, 120], life: true, ...want }); }
  protected pool({ w }: Ctx): Iterable<Person> { const o = w.people[w.player.charId].outfitId; return [...ensureIndex(w).alive].map((id) => w.people[id]).filter((q) => q.outfitId !== null && q.outfitId !== o && q.rank !== 'none'); }
}
/** Somebody from his own streets who is in nobody's outfit, and of another house. */
export class Neighbour extends PersonPart {
  protected pool({ w }: Ctx): Iterable<Person> { return civilians(w, w.people[w.player.charId], () => true, 500); }
}
/** Somebody with a badge, or a robe, or a collar: whoever does that for a living, his own streets' first. */
export class Office extends PersonPart {
  constructor(roles: readonly string[], want: AsksPerson = {}) { super({ age: [20, 90], ...want, roles }); }
}
/** Somebody who is inside with him. */
export class Cellmate extends PersonPart {
  constructor(want: AsksPerson = {}) { super({ age: [16, 120], anywhere: true, ...want }); }
  protected pool({ w }: Ctx): Iterable<Person> { return [...ensureIndex(w).alive].map((id) => w.people[id]).filter((q) => isInside(w, q)); }
}
/** One of his outfit's places in his own streets. */
export class OurPlace extends PlacePart {
  constructor(ok: (v: Venue) => boolean = () => true, optional = false) { super({ optional, also: (v, { w }) => { const p = w.people[w.player.charId]; return p.outfitId !== null && v.owner === p.outfitId && v.hood === p.hood && ok(v); } }); }
}
/** Whoever minds a place that is in it already. */
export class MinderOf extends PersonPart {
  constructor(private readonly key: string, want: AsksPerson = {}) { super({ optional: true, age: [14, 120], ...want }); }
  protected pool({ w }: Ctx, so: Cast): Iterable<Person> { const m = w.venues.find((v) => v.id === Number(so[this.key]))?.manager; return m === undefined || !w.people[m] ? [] : [w.people[m]]; }
}
