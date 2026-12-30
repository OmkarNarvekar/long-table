// The Annex as the save knows it, and the few things that are ever done to it.
import type { AnnexV2, LongV2 } from './types';
import { he, him, his } from '../../text';
import { me, type World } from '../kit';

export const annexOf = (w: World): AnnexV2 | undefined => w.v2?.annex;
/** The player's side of it. Whoever reads this has looked already that there is an Annex. */
export const longOf = (w: World): LongV2 => (annexOf(w)!.long ??= { of: [w.player.charId], doors: [], old: [], knows: [] });
const up = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
/** They write it down, about him or her. Nobody ever takes anything out, so what is kept is the beginning of it, and the newest thirty lines. */
export function written(w: World, t: string) {
  const a = annexOf(w), p = me(w); if (!a) return;
  a.file.push({ d: w.day, t: t.replace(/\{he\}/g, he(p)).replace(/\{his\}/g, his(p)).replace(/\{him\}/g, him(p)).replace(/\{He\}/g, up(he(p))) });
  if (a.file.length > 36) a.file.splice(6, 1);
}
/** Something that he has on them. */
export function onThem(w: World, t: string) { const a = annexOf(w); if (a && !a.on.some((x) => x.t === t)) a.on.push({ d: w.day, t }); }
