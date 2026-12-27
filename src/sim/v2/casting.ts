// The strangers in a job are people. When a job turns up, each scene that has a stranger in it is cast with somebody who really lives
// in the city, and somebody he has met before if there is one. They remember how they were treated, they can be seen about it
// beforehand, and one of them may be the face at the window a year later. The parts are in data/casting.ts.
import { hooks } from '../jobs';
import { somebody, known as keep } from '../somebody';
import { memoryLine, nm } from '../text';
import type { Job } from '../types';
import { age, isAlive as alive, remember } from '../world';
import { AFTERWARDS, CASTING, CASTS, SQUARED, TREATED, type Cast } from './data/casting';
import { about, jobAt, work } from './heard';
import { gameOf } from './small';
import type { Face } from './types';
import { acts, anew, era, free, has, isAlive, lim, loyalty, me, P, pay, skill, v2, $, type Ctx, type Person, type World, type Z } from './kit';

const met = (w: World, p: Person) => w.rels[`${p.id}>${w.player.charId}`]?.mems ?? [];
/** Somebody for one part. The people of the neighbourhood first, and among them the ones he has met. */
export function castOne(c: Ctx, as: Cast, hood: number, not: Iterable<number | undefined>, mark?: number): Person | undefined {
  const { w, rng } = c, want = CASTS[as], you = me(w), small = v2(w).small;
  if (as === 'mark') { const p = P(w, mark); return p && free(w, p) && p.sex === want.sex ? p : undefined; }
  if (as === 'flame' && you.sex === 'f') return undefined;
  if (as === 'police' && hood === you.hood) { const p = P(w, small?.cop); if (p && free(w, p) && p.role === 'patrolman' && rng.chance(0.6)) return p; }
  if (as === 'buyer') { const xs = work(w).buyers.map((x) => w.people[x.who]).filter((p) => free(w, p) && p.sex === 'm'), p = xs.length ? rng.pick(xs) : undefined; if (p) return keep(w, p); }
  return somebody(c, { ...want, also: (p) => free(w, p) && (as !== 'widow' || (has(p, 'widower') && !alive(P(w, p.spouse)))) && (as !== 'flame' || Math.abs(age(w, p) - age(w, you)) <= 4) }, { not, hood, warm: (p) => !!small?.class1920.includes(p.id) });
}
export function castScenes(c: Ctx, job: Job, f: Pick<Face, 'scenes' | 'loser' | 'by'>): Record<string, number> {
  const out: Record<string, number> = {}, taken = [f.by, f.loser, job.target, ...job.crew];
  for (const b of f.scenes) { const part = CASTING[b], p = part && castOne(c, part.as, job.hood, taken, job.target ?? f.loser); if (p) { out[b] = p.id; taken.push(p.id); } }
  return out;
}
/** A scene that nobody knew was coming: one more thing at the end, or a letter about a job that was left to run. */
export function castNow(c: Ctx, job: Job, beat: string): Person | undefined {
  const f = work(c.w).faces[job.id], had = castOf(c.w, job, beat); if (had || !f || !CASTING[beat]) return had;
  const p = castOne(c, CASTING[beat].as, job.hood, [f.by, f.loser, job.target, ...job.crew, ...Object.values(f.cast ?? {})], job.target ?? f.loser); if (p) (f.cast ??= {})[beat] = p.id;
  return p;
}
/** Who is playing the part, if he still can. */
export function castOf(w: World, job: Job, beat?: string): Person | undefined { const p = beat ? P(w, work(w).faces[job.id]?.cast?.[beat]) : undefined; return p && free(w, p) ? p : undefined; }
/** The scene, with the name in it. */
export function named(w: World, job: Job, beat: string, text: string): string { const p = castOf(w, job, beat), k = CASTING[beat]; return p && k ? text.replace(k.from, k.to.replace(/\{n\}/g, nm(p))) : text; }
/** What he makes of you already is worth something, unless you mean to hit him. Somebody who was warned is harder. */
export function known(w: World, job: Job, beat: string, key: string): number {
  const p = castOf(w, job, beat); if (!p) return 0;
  return (TREATED[key] === 'rough' ? 0 : lim(loyalty(w, p.id, me(w).id) / 250, -0.15, 0.15)) - (work(w).faces[job.id]?.wary?.includes(beat) ? 0.15 : 0);
}
/** The strongest thing he remembers about you, in his own words. */
export function past(w: World, p: Person): string | undefined { const m = met(w, p).sort((a, b) => b.w - a.w)[0]; return m ? memoryLine(w, p, m, false) : undefined; }

/** How he took it. Says so in the morning, when there is anything to say, and says if he has begun to talk. */
export function treated(c: Ctx, job: Job, p: Person, key: string, good: boolean, fx?: string): { line?: string; talks: boolean } {
  const { w } = c, you = me(w), how = TREATED[key];
  if (fx === 'cop_shot') { if (isAlive(p)) hooks.murder?.(c, you, p); return { talks: false }; }
  if (!isAlive(p)) return { talks: false };
  const g = v2(w).small; if (g?.cop === p.id && how) g.copLike = Math.max(-100, Math.min(100, g.copLike + (how === 'paid' || how === 'kind' ? (good ? 6 : 0) : -10)));
  if (how === 'paid') remember(w, p.id, you.id, good ? { kind: 'debt', act: 'v2_paid_quiet', w: 7 } : { kind: 'slight', act: 'v2_tried_buy', w: 6 });
  else if (how === 'kind') { if (good) remember(w, p.id, you.id, { kind: 'esteem', act: 'v2_civil', w: 6 }); }
  else if (how) remember(w, p.id, you.id, { kind: 'slight', act: how === 'rough' ? 'v2_tied' : 'v2_leant', w: how === 'rough' ? 10 : 8 });
  const talks = fx === 'seen' || fx === 'witness' || (!good && how !== undefined && c.rng.chance(0.5));
  return { line: how && !talks && (good || how === 'leant' || how === 'rough') ? about(p, anew(c, `v2:aft:${how}`, AFTERWARDS[how])).replace('{n}', nm(p)) : undefined, talks };
}

// ------------------------------------------------------------------ seeing him first

const ready = (z: Z, t: number) => { const j = jobAt(z.w, t), f = z.v.work?.faces[t]; return j && f && j.started === undefined && !j.done ? f.scenes.slice(0, f.seen).flatMap((b) => { const p = castOf(z.w, j, b); return p && !f.wary?.includes(b) && CASTING[b].as !== 'mark' ? [{ b, p, j, f }] : []; }) : []; };
const fee = (z: Z, b: string) => Math.max(era(z.w, b === 'kid_bike' ? 1 : 12), Math.round((CASTING[b].as === 'police' || CASTING[b].as === 'official' ? 2 : 1) * era(z.w, 15)));
const chances = (z: Z, p: Person, how: string) => lim((how === 'pay' ? 0.72 : how === 'ask' ? 0.6 : 0.4 + (skill(z.me, 'nerve') + skill(z.me, 'presence') - 16) * 0.03) + (how === 'scare' ? (has(p, 'coward') ? 0.2 : has(p, 'fearless') ? -0.2 : 0) : loyalty(z.w, p.id, z.me.id) / 180) - (how === 'pay' && has(p, 'honest') ? 0.25 : 0), 0.08, 0.95);
acts('wh', {
  see: {
    label: (z, t) => { const r = ready(z, t); return r.length === 1 ? `See ${nm(r[0].p)} about it first` : 'See somebody about it first'; }, hint: 'So that there\'s nobody there on the night.', hours: 2,
    tip: 'You know who\'ll be in the way, so you can go and see them beforehand. If it works, that surprise doesn\'t happen. If it doesn\'t, they\'ll be expecting you, and it\'s harder.',
    can: (z, t) => (ready(z, t).length ? undefined : ''),
    subs: (z, t) => ready(z, t).flatMap(({ b, p }) => [{ key: `${b}:pay`, label: `Pay ${nm(p)}`, hint: `${$(fee(z, b))}. ${past(z.w, p) ?? 'You\'ve never met.'}` }, ...(loyalty(z.w, p.id, z.me.id) > 8 ? [{ key: `${b}:ask`, label: `Ask ${p.first}, as a favour`, hint: 'It costs nothing, and it uses some of it up.' }] : []), ...(b === 'kid_bike' ? [] : [{ key: `${b}:scare`, label: `Frighten ${p.first}`, hint: 'It costs nothing today.' }])]),
    run: (z, t, a) => {
      const [b, how] = (a ?? '').split(':') as [string, 'pay' | 'ask' | 'scare'], x = ready(z, t).find((q) => q.b === b); if (!x || !SQUARED[how]) return ''; const { p, f } = x, n = fee(z, b);
      if (how === 'pay') { if (z.me.wealth < n) return `You haven't got ${$(n)}.`; pay(z.w, -n, `${nm(p)}, to be somewhere else`); p.wealth += n; }
      const ok = z.rng.chance(chances(z, p, how)); remember(z.w, p.id, z.me.id, how === 'scare' ? { kind: 'dread', act: 'threatened', w: 14 } : how === 'pay' ? { kind: ok ? 'debt' : 'slight', act: ok ? 'v2_paid_quiet' : 'v2_tried_buy', w: 6 } : { kind: 'slight', act: 'v2_asked', w: 3 });
      if (ok) { f.scenes = f.scenes.filter((s) => s !== b); f.seen--; } else (f.wary ??= []).push(b);
      if (p.id === z.v.small?.cop && how !== 'scare') gameOf(z.w).copLike += 3;
      return about(p, anew(z.c, `v2:sq:${ok ? how : 'bad'}`, SQUARED[ok ? how : 'bad'])).replace('{n}', nm(p));
    },
  },
});
