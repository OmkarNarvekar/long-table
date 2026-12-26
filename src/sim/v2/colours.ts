// Who wears whose colour, on the map and in Who's Who. It says one thing: which big outfit somebody belongs to or answers to.
import { patronOf } from './affiliates';
import { mine, orgs, type Outfit, type World } from './kit';

export const YOURS = 0, NOBODYS = 12;
const HUES = 11, UP = 4;
/** Each big outfit has a colour to itself and keeps it. Whoever answers to it, even through somebody else, wears the same. */
export function coloursOf(w: World): Map<number, number> {
  const out = new Map<number, number>(), used = new Set<number>(), own = mine(w);
  if (own) out.set(own.id, YOURS);
  for (const o of orgs(w, 1, 1)) {
    if (out.has(o.id)) continue;
    let h = o.hue ?? 1;
    for (let i = 0; i < HUES && (h < 1 || h > HUES || used.has(h)); i++) h = (Math.max(0, h) % HUES) + 1;
    used.add(h); o.hue = h; out.set(o.id, h);
  }
  const wears = (o: Outfit): number => { let at: Outfit | undefined = o; for (let i = 0; at && i < UP; i++) { const h = out.get(at.id); if (h !== undefined) return h; at = patronOf(w, at); } return NOBODYS; };
  const rest = Object.values(w.outfits).filter((o) => !out.has(o.id)).map((o) => [o.id, o.dissolved ? NOBODYS : wears(o)] as const);
  for (const [id, h] of rest) out.set(id, h);
  return out;
}
