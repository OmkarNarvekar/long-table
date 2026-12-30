// What passes between two people, and what brings it (talk/letters.ts), for npm run check:cards.
import type { Cast } from '../../sim/director';
import { giveWord } from '../../sim/talk/word';
import { age, isAlive, type Ctx } from '../../sim/world';
import type { Person } from '../../sim/types';

const pick = (c: Ctx, p: Person, ok: (q: Person) => boolean = () => true) => { const all = Object.values(c.w.people).filter((q) => isAlive(q) && q.id !== p.id && q.tier === 'full' && age(c.w, q) >= 20 && ok(q)); return all.length ? c.rng.pick(all) : undefined; };
const word = (c: Ctx, by: Person, to: Person, what: 'money' | 'quiet' | 'house') => giveWord(c, { by: by.id, to: to.id, what, days: 90, ...(what === 'money' ? { amount: 500 } : {}) });

const inside = (c: Ctx, q: Person) => { q.inside = { prison: 'coldwater', since: c.w.day - 60, until: c.w.day + 300, juice: 10, crime: 'a job' }; };

export const BROUGHT = {
  talk_call: (c: Ctx, p: Person, n: number): Cast | undefined => { const o = (n % 3 ? pick(c, p, n % 3 === 1 ? (q) => q.houseId === p.houseId : (q) => p.outfitId !== null && q.outfitId === p.outfitId) : undefined) ?? pick(c, p);
    if (!o) return;
    // now and then one of the two is inside, or both of them are, or he was put off the last time, or he comes with a warning
    if (n % 9 === 3 || n % 9 === 7) inside(c, o);
    if (n % 9 === 6 || n % 9 === 7) inside(c, p);
    if (n % 9 === 8) (c.w.player.marks ??= {})[`talk:off${o.id}`] = c.w.day - 200;
    return { who: o.id, k: n % 9 === 5 || n % 9 === 0 ? 'warn' : 'money' };
  },
  word_due: (c: Ctx, p: Person, n: number): Cast | undefined => { const o = pick(c, p), q = o && word(c, p, o, n % 2 ? 'money' : 'quiet'); return q ? { word: q.id, to: o!.id } : undefined; },
  word_broke: (c: Ctx, p: Person, n: number): Cast | undefined => { const o = pick(c, p), q = o && word(c, o, p, n % 2 ? 'money' : 'quiet'); if (!q) return; q.done = c.w.day; q.end = 'broken'; return { word: q.id, by: o!.id }; },
  word_house: (c: Ctx, p: Person): Cast | undefined => { const o = pick(c, p), q = o && word(c, p, o, 'house'); return q ? { word: q.id, who: o!.id } : undefined; },
  word_inherited: (c: Ctx, p: Person, n: number): Cast | undefined => { const o = pick(c, p), dead = Object.values(c.w.people).find((q) => q.died !== undefined && q.houseId === p.houseId), q = o && dead && word(c, dead, o, n % 2 ? 'money' : 'house'); if (!q) return; q.done = c.w.day; q.end = 'void'; return { word: q.id, to: o!.id, dead: dead!.id }; },
};
