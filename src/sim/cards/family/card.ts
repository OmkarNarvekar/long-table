// What the letters of the family have in common: where they are shown, and how they are stamped.
import { P, type Ctx } from '../../world';
import { SceneCard } from '../scene';
import type { CardDef } from '../card';

export { askedFor, costs } from '../scene';
export class FamilyCard extends SceneCard {
  protected get stamp() { return this.def.stamp ?? 'AT HOME'; }
  protected get art() { return this.def.art ?? 'door'; }
}
/** One that is told when there is room for a scene. */
export const scene = (key: string, def: CardDef) => new FamilyCard(`st_${key}`, def);
export const spouse = (c: Ctx) => P(c.w, c.w.people[c.w.player.charId].spouse);
