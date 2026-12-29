// A card that can be told when there is room for a small scene: how often, how likely, and how it is stamped. Every subject's cards are these.
import type { Ref } from '../director';
import { SumPart } from '../directors/parts';
import { asked, askedOf, price } from '../stories/kit';
import type { Ctx } from '../world';
import { Card, type CardDef } from './card';
import './words';

export class SceneCard extends Card {
  /** The mark that says when it was last told. */
  get rests() { return `st:${this.id.replace(/^st_/, '')}`; }
}
/** For a subject: `const scene = scenes({ stamp: 'THE STREET', art: 'street' })`, and then `scene('key', {...})` for each of its cards. */
export const scenes = (usual: Partial<CardDef>) => (key: string, def: CardDef) => new SceneCard(`st_${key}`, { ...usual, ...def });
/** One that is brought when something has happened, by its own name: raise(c, 'name', { part: id }). */
export const brought = (usual: Partial<CardDef>) => (name: string, def: CardDef) => new SceneCard(name, { ...usual, ...def });

/** This much in the money of 1945, in this year's. */
export const costs = (n: number) => new SumPart(({ w }) => price(w, n));
/** The same, somewhere between the two. */
class Between extends SumPart {
  constructor(private readonly sums: number[]) { super(({ w }) => price(w, sums[0])); }
  fits({ w }: Ctx): [Ref, number][] { return this.sums.map((n) => [price(w, n), 1]); }
}
export const costsAbout = (lo: number, hi: number, step = 100) => new Between(Array.from({ length: Math.floor((hi - lo) / step) + 1 }, (_, i) => lo + i * step));
/** What would be asked of a man in his place, */
export const askedAt = (n: number) => new SumPart(({ w }) => asked(w, w.people[w.player.charId], n));
/** and the same, but never much more than half of what he has. */
export const askedFor = (n: number) => new SumPart(({ w }) => askedOf(w, w.people[w.player.charId], n));
