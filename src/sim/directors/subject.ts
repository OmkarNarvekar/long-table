// The sub-director of one subject: the street, the law, the times. It has that subject's cards. Some are brought when something has happened,
// and the rest it offers when there is room and they have rested long enough. A new subject is a new one of these, hired in wire.ts.
import { SubDirector, type Pitch, type Scene } from '../director';
import type { SceneCard } from '../cards/scene';
import type { Person } from '../types';
import { age, isJailed, type Ctx } from '../world';

const MONTH = 30.44;
export class Subject extends SubDirector {
  /** `open`: is there anything for him this month? The usual is a man who is at home. */
  constructor(readonly name: string, readonly cards: readonly SceneCard[], private readonly open: (c: Ctx, p: Person) => boolean = (c, p) => !isJailed(c.w, p)) { super(); }
  scenes(): Scene[] { return [...this.cards]; }
  ready(c: Ctx) { const p = c.w.people[c.w.player.charId]; return age(c.w, p) >= 15 && this.open(c, p); }
  pitches(c: Ctx): Pitch[] {
    const marks = c.w.player.marks ?? {};
    return this.cards.flatMap((card) => {
      const { every } = card.def, last = marks[card.rests];
      return every === undefined || (last !== undefined && c.w.day - last < every * MONTH) ? [] : [{ scene: card, weight: card.weight(c) }];
    });
  }
  chosen(c: Ctx, p: Pitch) { (c.w.player.marks ??= {})[(p.scene as SceneCard).rests] = c.w.day; }
}
