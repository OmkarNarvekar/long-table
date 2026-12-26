// Two questions about what is his that would make circles if they were asked anywhere else.
import { ownMen } from '../crews';
import { washesOf } from '../street';
import type { Person, Venue, World } from '../types';
import { P } from '../world';
export const washesFor = (_w: World, own: Venue[]): number => own.filter((v) => v.front).reduce((n, v) => n + Math.min(1.5, washesOf(v) / 400), 0);
/** Men who are his without being in a crew of his. */
export const enlistable = (w: World): Person[] => [...ownMen(w), ...(w.player.guys ?? []).map((id) => P(w, id))].filter((p): p is Person => !!p && p.outfitId === w.people[w.player.charId].outfitId);
