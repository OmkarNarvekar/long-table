// The Annex as the save knows it, and the few things that are ever done to it.
import type { AnnexV2 } from './types';
import { he, his } from '../../text';
import { me, type World } from '../kit';

export const annexOf = (w: World): AnnexV2 | undefined => w.v2?.annex;
/** They write it down, about him or her. The newest dozen lines are kept. */
export function written(w: World, t: string) { const a = annexOf(w); if (a) { a.file.push({ d: w.day, t: t.replace('{he}', he(me(w))).replace('{his}', his(me(w))) }); if (a.file.length > 12) a.file.shift(); } }
/** Something that he has on them. */
export function onThem(w: World, t: string) { const a = annexOf(w); if (a && !a.on.some((x) => x.t === t)) a.on.push({ d: w.day, t }); }
