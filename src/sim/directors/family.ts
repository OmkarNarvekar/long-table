// The family's sub-director. It has the letters of the house: the children, the marriage, the matches, the old people and the dead. Some
// are brought to it when something has happened (a child is born, somebody is found out), and the rest it offers when there is room.
import { SubDirector, type Pitch, type Scene } from '../director';
import { age, isJailed, type Ctx } from '../world';
import { CHILDREN_CARDS } from '../cards/family/children';
import { CHRISTENING_CARDS } from '../cards/family/christening';
import { HOUSE_CARDS } from '../cards/family/house';
import { MARRIAGE_CARDS } from '../cards/family/marriage';
import { MATCH_CARDS } from '../cards/family/matches';
import type { FamilyCard } from '../cards/family/card';

export const FAMILY_CARDS: readonly FamilyCard[] = [...CHILDREN_CARDS, ...MARRIAGE_CARDS, ...MATCH_CARDS, ...HOUSE_CARDS, ...CHRISTENING_CARDS];
const MONTH = 30.44;

class Family extends SubDirector {
  readonly name = 'the family';
  scenes(): Scene[] { return [...FAMILY_CARDS]; }
  ready(c: Ctx) { const p = c.w.people[c.w.player.charId]; return age(c.w, p) >= 15 && !isJailed(c.w, p); }
  /** The ones that are told when there is room, if they have rested long enough. */
  pitches(c: Ctx): Pitch[] {
    const marks = c.w.player.marks ?? {};
    return FAMILY_CARDS.flatMap((card) => {
      const { every } = card.def, last = marks[card.rests];
      return every === undefined || (last !== undefined && c.w.day - last < every * MONTH) ? [] : [{ scene: card, weight: card.weight(c) }];
    });
  }
  chosen(c: Ctx, p: Pitch) { (c.w.player.marks ??= {})[(p.scene as FamilyCard).rests] = c.w.day; }
}
export const FAMILY = new Family();
