// Papers and objects that last: a pawn ticket, a gun, a watch. Each has an owner and a past, so that it can turn up again twenty years
// later and still be the same one.
import type { Person, Thing, World } from './types';
import { nid } from './world';

export function makeThing(w: World, kind: string, name: string, o: { owner?: Person; place?: number; text?: string } = {}): Thing {
  const t: Thing = { id: nid(w), kind, name, made: w.day, owner: o.owner?.id, place: o.place, past: [] };
  if (o.text) t.past.push({ day: w.day, text: o.text, who: o.owner?.id });
  (w.things ??= []).push(t);
  return t;
}
export const thing = (w: World, id: number | string | undefined): Thing | undefined => w.things?.find((t) => t.id === Number(id));
/** Something has happened to it. With `to`, it has changed hands. */
export function befell(w: World, t: Thing, text: string, to?: Person) { if (to) t.owner = to.id; t.past.push({ day: w.day, text, who: t.owner }); }
/** Burnt, sunk or lost for good. */
export function destroy(w: World, t: Thing, text: string) { befell(w, t, text); t.gone = w.day; }
