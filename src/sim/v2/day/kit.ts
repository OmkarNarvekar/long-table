// What the three halves of a day share: where it is kept, how a line gets its names, and what an answer does to the city.
import { pickVictim, findWork, labelOf } from '../../jobs';
import { nm } from '../../text';
import { moveSentiment } from '../../street';
import { remember } from '../../world';
import type { MemoryKind } from '../../types';
import { GOOD_FROM } from '../data/goodwill';
import type { Fx } from '../data/block';
import { join } from '../gangs';
import { about, addFind, isHome, jobMade, learn, work } from '../heard';
import { addFriend, gameOf, isSmall } from '../small';
import type { DayV2 } from '../types';
import { era, isAlive, known, lim, me, mine, noise, orgOf, P, pay, v2, $, type Ctx, type Person, type World } from '../kit';

export const dayOf = (w: World): DayV2 => (v2(w).day ??= { openings: [], openAt: 0, barred: {}, goings: [], later: [], had: {}, good: {}, way: {}, standing: { rent: true, parole: true, cop: false }, books: [], dones: [], log: [] });
export const jotDay = (w: World, t: string) => { const l = dayOf(w).log; l.push({ d: w.day, t }); if (l.length > 24) l.shift(); };

/** What a neighbourhood thinks of him, -100 to 100. Only the ones he calls home think anything. */
export const goodIn = (w: World, hood: number): number => (isHome(w, hood) ? v2(w).day?.good[hood] ?? 0 : 0);
export function moveGood(w: World, hood: number, n: number) {
  if (!n || !isHome(w, hood)) return; const d = dayOf(w); d.good[hood] = lim((d.good[hood] ?? 0) + n, -100, 100);
  const o = mine(w); if (o) moveSentiment(w, hood, o.id, n * GOOD_FROM.respect, 0);
}

/** A line with its names and its money in it. `{$60}` is sixty dollars of 1920, in the money of the day. */
export function fill(w: World, s: string, x: { n?: Person; o?: Person; b?: Person; m?: Person; f?: string; hood?: number }): string {
  const who = x.n ?? x.b, t = (who ? about(who, s) : s).replace(/\{\$([\d.]+)\}/g, (_m, v: string) => $(era(w, Number(v))))
    .replace(/\{n\}/g, x.n ? nm(x.n) : 'Somebody').replace(/\{o\}/g, x.o ? nm(x.o) : 'the other one').replace(/\{b\}/g, x.b ? nm(x.b) : 'the boss').replace(/\{m\}/g, x.m ? nm(x.m) : 'everybody').replace(/\{f\}/g, x.f ?? 'the place').replace(/\{h\}/g, x.hood === undefined ? 'the street' : w.hoods[x.hood].name);
  return t.replace(/(^|[.?!]"? "?)([a-z])/g, (_m, a: string, b: string) => a + b.toUpperCase());
}

/** What an answer does. Whatever it leads to is on The Work page, with the same person's name on it. */
export function apply(c: Ctx, fx: Fx | undefined, who: Person | undefined, hood: number, mate?: Person): string {
  if (!fx) return ''; const { w } = c, d = dayOf(w), p = me(w), o = mine(w), g = v2(w).small, out: string[] = [];
  if (fx.good) moveGood(w, hood, fx.good);
  if (d.post) { d.post.trust = lim(d.post.trust + (fx.trust ?? 0)); d.post.inside = lim(d.post.inside + (fx.inside ?? 0)); }
  if (g) { if (fx.cop) g.copLike = lim(g.copLike + fx.cop, -100, 100); if (fx.nerve) g.nerve = lim(g.nerve + fx.nerve); }
  if (fx.cash) pay(w, era(w, fx.cash), who ? `${nm(who)}, by day` : 'by day');
  if (fx.name || fx.word) known(w, o, fx.name ?? 0, fx.word ?? 0);
  if (fx.noise) noise(w, o, 'jobs', fx.noise);
  if (fx.know) learn(w, hood, fx.know);
  if (who && isAlive(who) && fx.mem) remember(w, who.id, p.id, { kind: fx.mem[0] as MemoryKind, act: fx.mem[1], w: fx.mem[2] });
  const pal = mate && who && who.id === d.post?.boss ? mate : who;
  if (fx.pal && pal && isAlive(pal) && pal.outfitId === null) {
    if (o && o.boss === p.id) join(c, o, pal); if (isSmall(w) && !gameOf(w).friends.some((f) => f.id === pal.id)) addFriend(c, pal);
    remember(w, pal.id, p.id, { kind: 'debt', act: 'took_me_in', w: 12 }); out.push(`${nm(pal)} is ${o ? 'one of yours' : 'a friend'} now.`);
  }
  if (fx.lead) {
    const l = fx.lead === 'job' ? lead(c, hood, who) : undefined; if (l) out.push(`“${l}” is on The Work page.`);
    else { const f = addFind(c, hood); if (f) { if (who && isAlive(who)) f.by = who.id; out.push('There\'s something small in it for you. It\'s on The Work page.'); } }
  }
  return out.length ? ` ${out.join(' ')}` : '';
}
/** Work that somebody told him about, with that somebody's name on it. */
export function lead(c: Ctx, hood: number, who?: Person): string | undefined {
  const { w } = c, j = findWork(c, hood); if (!j) return undefined; jobMade(c, j); if (!(w.jobs ??= []).includes(j)) w.jobs.push(j);
  j.expires = Math.max(j.expires, w.day + 60); const f = work(w).faces[j.id]; if (f && who && isAlive(who)) f.by = who.id; return labelOf(j);
}
/** Somebody from his streets, for a thing to happen to. */
export const passer = (c: Ctx, hood: number) => pickVictim(c, hood, 'civilian');
export const bossOf = (w: World) => P(w, v2(w).day?.post?.boss);
export const tierOf = (w: World) => { const o = mine(w); return o ? orgOf(w, o).tier : undefined; };
