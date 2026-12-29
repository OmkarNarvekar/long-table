// Asking the room for a hand. Somebody needs a thing done tonight: a page lost, a word with a judge, a story kept out of the paper. They say
// what it is, and never who should do it. Whoever has somebody who could puts the name forward, and is told if that one was asked.
import { director } from '../director';
import type { Ctx } from './kit';

/** What can be needed: a warning before the police come, a word at the courthouse, a paper that goes missing, a story kept out, a licence. */
export type Need = 'raid' | 'bench' | 'paper' | 'print' | 'hall';
export interface Helper { key: string; who: number; t: string; how: string; /** How likely it is to work, from 0 to 1, if there's any doubt. */ sure?: number }
/** Everybody who could. Only looks: nothing has been asked of anybody yet. */
export const whoCould = (c: Ctx, need: Need, hood?: number): Helper[] => director.callOut(c, { what: 'who could', about: { need, hood: hood ?? -1 } }).map(({ with: x }) => ({ key: String(x.key), who: Number(x.who), t: String(x.t ?? ''), how: String(x.how ?? ''), sure: x.sure === undefined ? undefined : Number(x.sure) }));
/** This one was asked, and did it. `did` is what is known about it from then on. */
export const wasAsked = (c: Ctx, key: string, need: Need, did: string, size = 1): string => director.callOut(c, { what: 'was asked', about: { key, need, did, size } }).map(({ with: x }) => String(x.t ?? '')).filter(Boolean).join(' ');
/** Some of the player's have been taken. True if somebody in the room will see to what happens next. */
export const taken = (c: Ctx, men: number[], why: 'raid' | 'charge', hood: number, hot = 0): boolean => director.callOut(c, { what: 'taken', about: { men: men.join(' '), why, hood, hot } }).length > 0;
