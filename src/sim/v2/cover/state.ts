// Where the umbrella is kept, and the small sums that everything about it does.
import { holderOf, seatsOf } from '../../seats';
import { He, he, him, his, nm, ownWords } from '../../text';
import type { Seat } from '../../types';
import { has, isAlive, lim, list, me, P, v2, type Person, type World } from '../kit';
import type { Need } from '../room';
import { postOf } from './data/posts';
import type { CoverV2, FriendV2 } from './types';

export const coverOf = (w: World): CoverV2 => (v2(w).cover ??= { friends: [], past: [], had: {}, log: [], theirs: {} });
export const friends = (w: World): FriendV2[] => w.v2?.cover?.friends ?? [];
export const friendOf = (w: World, id: number) => friends(w).find((f) => f.id === id);
export const jotCover = (w: World, t: string) => { const l = coverOf(w).log; l.push({ d: w.day, t }); if (l.length > 30) l.shift(); };
/** What he has done, said in one breath, and no more than three of them. */
export const didList = (f: FriendV2, most = 3) => list([...new Set(f.did.map((x) => x.t))].slice(-most).map((t) => t.charAt(0).toLowerCase() + t.slice(1)));
export const seatIn = (w: World, id: number | undefined): Seat | undefined => (id === undefined ? undefined : seatsOf(w).find((s) => s.id === id));
/** A line about one of them. {n} is the name, and {he}, {him} and {his} are turned for a woman. */
export const sayC = (w: World, t: string, p: Person) => ownWords(w, t.replace(/\{n\}/g, nm(p)).replace(/\{f\}/g, p.first).replace(/\{He\}/g, He(p)).replace(/\{he\}/g, he(p)).replace(/\{him\}/g, him(p)).replace(/\{his\}/g, his(p)).replace(/\{His\}/g, p.sex === 'f' ? 'Her' : 'His'));
export const away = (w: World, f: FriendV2) => (f.south ?? 0) > w.day;
export const ready = (w: World, f: FriendV2) => isAlive(P(w, f.id)) && !away(w, f) && f.warm >= 35 && f.load < 92;
/** What he keeps off, and where. */
export const keeps = (w: World, f: FriendV2, need: Need, hood?: number) => { const d = postOf(f.post); if (!d.keeps.includes(need)) return false; const s = seatIn(w, f.seat); if (hood === undefined) return true; return s ? !s.hoods.length || s.hoods.includes(hood) : !d.local || f.hood === hood || w.hoods[f.hood ?? -1]?.borough === w.hoods[hood]?.borough && f.warm > 70; };
/** Another thing on him. It weighs more on somebody who doesn't much like you. */
export function weigh(w: World, f: FriendV2, size: number, t: string) { const d = postOf(f.post); f.load = lim(f.load + 17 * size * d.back * (d.clean ? 0.55 : 1) * (1.25 - f.warm / 250)); f.warm = lim(f.warm - 2); f.did.push({ d: w.day, t }); if (f.did.length > 14) f.did.shift(); }
export const loadWord = (n: number) => (n > 85 ? 'About to give way' : n > 62 ? 'Bending' : n > 35 ? 'Feels it' : n > 12 ? 'Carries it easily' : 'Carrying nothing');
export const warmWord = (n: number, p: Person) => sayC0(n > 78 ? 'Would do it for nothing' : n > 55 ? 'Glad to see you' : n > 35 ? 'Does business with you' : 'Hardly knows you', p);
const sayC0 = (t: string, _p: Person) => t;
/** How steady he'd be with a stranger across the desk. */
export const steady = (p: Person) => (has(p, 'standup') ? 14 : 0) + (has(p, 'oldschool') ? 6 : 0) + (has(p, 'fearless') ? 7 : 0) - (has(p, 'coward') ? 14 : 0) - (has(p, 'twofaced') ? 16 : 0) - (has(p, 'honest') ? 6 : 0);
export const titleOf = (w: World, f: FriendV2) => seatIn(w, f.seat)?.title ?? postOf(f.post).label;
export const holds = (w: World, f: FriendV2) => friends(w).filter((x) => x.over === f.id);
export { holderOf, isAlive, me };
