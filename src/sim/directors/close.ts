// Somebody close: a part for a man by how near he is, for when it matters who he is to somebody. "Your sister's husband let him in" is
// only told to a player whose sister has a husband. If she hasn't, the part goes to the next nearest who is real, a nephew, say, and the
// letter calls him what he is ({man.kin}). If there is nobody, the part is empty, and the letter isn't told.
//
//   traitor: new Close([RING.siblingsMates, RING.nephews, RING.cousins, RING.friends], { sex: 'm', never: [outranks, kinTo('teller')] })
//
// The first ring with anybody in it who makes sense has the part. `never` is what would make nonsense of it: the boss who sneaks somebody
// past his own man, or a brother-in-law who is the very one telling you. Without `never`, it is `outranks` and `atOdds`.
import type { Cast, Ref } from '../director';
import { rankValue } from '../outfits';
import type { Person, World } from '../types';
import { closeKin, feel, hatred, isAlive, kinWord, P, parents, siblings, tieWord, type Ctx } from '../world';
import { PersonPart, type AsksPerson } from './parts';

type Ring = (w: World, of: Person) => (Person | undefined)[];
const mate = (w: World, p: Person | undefined) => { const m = p && P(w, p.spouse); return isAlive(p) && isAlive(m) ? m : undefined; };
const kids = (w: World, p: Person) => p.children.map((k) => w.people[k]);
const sibs = (w: World, p: Person | undefined) => (p ? siblings(w, p) : []);
/** The rings around a person. A new one is one more line here, and a word for it in `tieWord` (world.ts). */
export const RING = {
  mate: (w, p) => [mate(w, p)],
  parents: (w, p) => parents(w, p),
  children: (w, p) => kids(w, p),
  grandchildren: (w, p) => kids(w, p).flatMap((q) => kids(w, q)),
  siblings: (w, p) => sibs(w, p),
  /** His sister's husband, his brother's wife. */
  siblingsMates: (w, p) => sibs(w, p).map((q) => mate(w, q)),
  childrensMates: (w, p) => kids(w, p).map((q) => mate(w, q)),
  matesParents: (w, p) => { const m = mate(w, p); return m ? parents(w, m) : []; },
  matesSiblings: (w, p) => sibs(w, mate(w, p)),
  matesNephews: (w, p) => sibs(w, mate(w, p)).flatMap((q) => kids(w, q)),
  nephews: (w, p) => sibs(w, p).flatMap((q) => kids(w, q)),
  uncles: (w, p) => parents(w, p).flatMap((q) => sibs(w, q)),
  grandparents: (w, p) => parents(w, p).flatMap((q) => parents(w, q)),
  cousins: (w, p) => parents(w, p).flatMap((q) => sibs(w, q)).flatMap((q) => kids(w, q)),
  /** The men who answer to him. */
  men: (w, p) => Object.values(w.people).filter((q) => q.capo === p.id || q.sponsor === p.id),
  /** No blood, but they think the world of each other. */
  friends: (w, p) => Object.values(w.rels).filter((r) => r.a === p.id && r.f.affection > 25 && feel(w, r.b, p.id).affection > 25).map((r) => w.people[r.b]).filter((q) => q && !kinWord(w, p, q)),
  /** Somebody from his own outfit. It's the widest there is, for a part that has to be filled. */
  mates: (w, p) => (p.outfitId === null ? [] : Object.values(w.people).filter((q) => q.outfitId === p.outfitId)),
} satisfies Record<string, Ring>;

/** Why he can't be the one. `of` is whoever the part is close to. */
export type Nonsense = (p: Person, c: Ctx, so: Cast, of: Person) => boolean;
/** He is over them, in the same outfit. A boss doesn't sneak and he doesn't beg. */
export const outranks: Nonsense = (p, _c, _so, of) => p.outfitId !== null && p.outfitId === of.outfitId && rankValue(p.rank) > rankValue(of.rank);
/** One of them hates the other, so nobody would call them close. */
export const atOdds: Nonsense = (p, { w }, _so, of) => hatred(w, p.id, of.id) > 10 || hatred(w, of.id, p.id) > 10;
/** He is the one who has that part, or is married to him, or is his close blood. Nobody tells on himself, or on his own son as if he were a stranger. */
export const kinTo = (key: string): Nonsense => (p, { w }, so) => { const q = P(w, Number(so[key] ?? -1)); return !!q && (q.id === p.id || closeKin(w, q).includes(p)); };

export interface AsksClose extends AsksPerson {
  /** The part that he is close to. Without it, the player. */
  to?: string;
  never?: readonly Nonsense[];
}
export class Close extends PersonPart {
  private readonly never: readonly Nonsense[];
  constructor(private readonly rings: readonly Ring[], private readonly asks: AsksClose = {}) { super({ age: [16, 120], ...asks }); this.never = asks.never ?? [outranks, atOdds]; }
  private of_({ w }: Ctx, so: Cast) { return P(w, this.asks.to === undefined ? w.player.charId : Number(so[this.asks.to] ?? -1)); }
  private ok(c: Ctx, p: Person | undefined, so: Cast, of: Person): p is Person { return !!p && p.id !== of.id && this.suits(c, p, so) && !this.never.some((no) => no(p, c, so, of)); }
  protected weigh() { return 1; }
  /** {man.kin} is what he is to whoever he is close to. */
  say(c: Ctx, who: Ref, form = '', so: Cast = {}) { const of = this.of_(c, so), p = P(c.w, Number(who)); return form === 'kin' && of && p ? tieWord(c.w, of, p) : super.say(c, who, form); }
  /** Only the nearest ring that has somebody. Inside it, one is as good as another. */
  fits(c: Ctx, so: Cast): [Ref, number][] {
    const of = this.of_(c, so); if (!of) return [];
    for (const ring of this.rings) {
      const here = [...new Set(ring(c.w, of))].filter((p): p is Person => this.ok(c, p, so, of)), rated = here.length ? this.rate(c, here, so) : [];
      if (rated.length) return rated;
    }
    return [];
  }
  /** After a wait he still has to be somebody to them. That a nearer one has turned up since doesn't matter. */
  holds(c: Ctx, who: Ref, so: Cast) { const of = this.of_(c, so), p = P(c.w, Number(who)); return !!of && this.ok(c, p, so, of) && this.rings.some((ring) => ring(c.w, of).includes(p)); }
}
