// What a promise to stand behind somebody is worth on the day. When a crew or a chair comes empty the old man looks round the
// table, and the men who gave their word say a name. Some of them say the name they promised. This file adds that up
// (outfits.ts asks it), and afterwards settles who kept his word and who did not.
import type { Outfit, Person, Rank, Word, World } from '../types';
import { chron, has, hatred, isAlive, loyalty, P, type Ctx } from '../world';
import { He, he, his, nm } from '../text';
import { luck } from './kit';
import { endWord, wordHooks } from './word';

/** Will he do as he said, when it comes to it? Looked at twice, it is the same both times. */
export function stands(w: World, x: Word): boolean {
  const by = P(w, x.by), to = P(w, x.to);
  if (!isAlive(by) || !isAlive(to)) return false;
  if (by.id === w.player.charId) return true;   // the player says what he said he would, unless he goes for the seat himself
  const p = 0.8 + by.rep.honour * 0.0025 + loyalty(w, by.id, to.id) * 0.004 - hatred(w, by.id, to.id) * 0.012
    + (has(by, 'oldschool') ? 0.1 : 0) + (has(by, 'honest') ? 0.12 : 0) - (has(by, 'crooked') ? 0.25 : 0) - (has(by, 'greedy') ? 0.08 : 0) - (has(by, 'sharp') ? 0.06 : 0);
  return luck(w, by, `back:${x.id}`, 1e7) < Math.max(0.12, Math.min(0.98, p));
}

const voice = (b: Person) => 3 + b.standing / 14 + (b.rank === 'underboss' || b.rank === 'consigliere' ? 4 : b.rank === 'capo' ? 2 : 0);

/** What the men who promised to say his name are worth to him when a seat opens, on the scale of standing. */
export function backing(w: World, p: Person): number {
  if (!w.words?.length) return 0;
  let n = 0;
  for (const x of w.words) {
    if (x.done !== undefined || x.what !== 'back' || x.to !== p.id) continue;
    const b = P(w, x.by);
    if (isAlive(b) && b.outfitId === p.outfitId && stands(w, x)) n += voice(b);
  }
  return Math.min(26, n);
}
/** Which of them a voter has promised himself to, if he means to do as he said. */
export function promisedTo(w: World, voter: number): number | undefined {
  if (!w.words?.length) return undefined;
  const x = w.words.find((q) => q.done === undefined && q.what === 'back' && q.by === voter);
  return x && stands(w, x) ? x.to : undefined;
}

/** A seat has been filled, out of these men. Whoever had promised one of them his voice has now used it, or has not. */
export function seatFilled(c: Ctx, o: Outfit, seat: Rank, chosen: Person, field: Person[]) {
  const { w } = c, you = w.player.charId;
  for (const x of w.words ?? []) {
    if (x.done !== undefined || x.what !== 'back') continue;
    const by = P(w, x.by), to = P(w, x.to);
    if (!isAlive(by) || !isAlive(to) || by.outfitId !== o.id || to.outfitId !== o.id) continue;
    if (to.id !== chosen.id && !field.some((q) => q.id === to.id)) continue;   // his name was never in it: the promise stands for the next one
    if (by.id === you) { endWord(c, x, chosen.id === you ? 'broken' : 'kept'); continue; }
    const kept = stands(w, x);
    endWord(c, x, kept ? 'kept' : 'broken');
    if (to.id !== you) continue;
    if (kept) chron(w, { kind: 'action', text: `When the ${seat === 'boss' ? 'chair' : `${seat}'s seat`} came up, ${nm(by)} said your name, as ${he(by)} had said ${he(by)} would.${chosen.id === you ? '' : ` It went to ${nm(chosen)} all the same.`}`, people: [by.id, you], houses: [], weight: 1, public: false });
    else wordHooks.broken?.(c, x);
  }
}
/** For a letter: how he broke it. */
export const saidAnother = (by: Person) => `${He(by)} was asked in front of the others, and ${he(by)} said another man's name. ${He(by)} said it clearly, and looked at ${his(by)} plate.`;
