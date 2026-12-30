// Getting good at it. Each man has his own practice at each of the five kinds of night, and knows some things by name. Only work that is
// hard for him teaches him anything, and a night that went wrong teaches most, if everybody walked away from it. It lives in the men:
// what only one of them knows goes out of the door with him, and other people have noticed that too.
import { JOB, type JobDef } from '../data/jobs';
import { his, nm } from '../text';
import type { Job } from '../types';
import { Caller } from '../directors/caller';
import { director } from '../director';
import { GRADES, LESSON, lessonsOf, NIGHT, SHIFTS, type LessonKey } from './data/craft';
import { KINDS_OF_NIGHT } from './plays/kit';
import { work } from './heard';
import { hands } from './trail';
import { join } from './gangs';
import type { NightKind } from './types';
import { acts, boss, era, free, heeds, isAlive, leads, lim, list, me, mine, offers, orgOf, orgs, teach, tell, v2, yearOf, type Ctx, type Part, type Person, type World, type Z } from './kit';

export const kindOf = (def: JobDef): NightKind | 'quick' => (def.oneGo ? 'quick' : def.night);
/** Lessons are kept for the few years after they stop being any use, because he goes on telling people about them. */
export const fresh = (w: World, l: LessonKey) => { const y = yearOf(w.day), x = LESSON[l]; return (x.from ?? 0) <= y && (x.to ?? 9999) >= y; };
export const practice = (w: World, p: Person | undefined, k: NightKind) => (p && work(w).craft?.[p.id]?.[k]) || 0;
export const loreOf = (w: World, p: Person | undefined): LessonKey[] => ((p && work(w).lore?.[p.id]) || []).filter((l): l is LessonKey => l in LESSON);
export const grade = (n: number) => GRADES.find(([at]) => n >= at)![1];
export const present = (w: World) => [me(w), ...hands(w)];
/** How good some people are together: the best of them, and a little for each of the others who has done it before. */
export function craftOf(w: World, men: Person[], k: NightKind): number { const xs = men.map((p) => practice(w, p, k)).sort((a, b) => b - a); return lim((xs[0] ?? 0) + xs.slice(1, 5).reduce((n, x) => n + x * 0.06, 0)); }
/** What it is worth on a night, in the odds. */
export const craftOdds = (w: World, job: Job, men: Person[]): number => { const k = kindOf(JOB[job.def]); return k === 'quick' ? 0 : craftOf(w, men, k) * 0.0018; };
/** How hard a piece of work is, 0 to 100, for anybody. */
export const hardness = (def: JobDef) => lim((1 - def.base) * 110 + def.danger * 60 + Math.max(0, Math.min(20, Math.log10(Math.max(1, def.pay[1] / 1000)) * 18)), 5);

/** The morning after. Everybody who was there has practised, and somebody may have understood something. */
export function learnt(c: Ctx, job: Job, men: Person[], o: { bad: boolean; met: string[] }): string[] {
  const { w, rng } = c, def = JOB[job.def], k = kindOf(def), x = work(w), out: string[] = []; if (k === 'quick') return out;
  const hard = lim(hardness(def) + (o.bad ? 14 : 0)), before = grade(craftOf(w, men, k)), craft = (x.craft ??= {}), lore = (x.lore ??= {}), living = men.filter((p) => isAlive(p));
  for (const p of living) { const mine = (craft[p.id] ??= {}), now = mine[k] ?? 0; if (hard > now) mine[k] = lim(now + (hard - now) * 0.09); }
  const after = grade(craftOf(w, living, k)); if (after !== before) out.push(`They'd call you ${after === 'sound' || after === 'good' ? after : `“${after}”`} at this now, the people who'd know: ${NIGHT[k].at}.`);
  const walked = o.bad && living.length === men.length && living.every((p) => free(w, p)), known = new Set(living.flatMap((p) => loreOf(w, p))), left = [...new Set(o.met)].filter((l): l is LessonKey => l in LESSON && fresh(w, l as LessonKey) && !known.has(l as LessonKey));
  if (left.length && rng.chance(lim(0.22 + hard / 220 + (walked ? 0.3 : 0), 0, 0.9))) {
    const l = rng.pick(left), one = rng.pick(living.filter((p) => p.id !== me(w).id)) ?? me(w); for (const p of living) if (!(lore[p.id] ??= []).includes(l)) lore[p.id].push(l);
    out.push(`Something was learned: “${LESSON[l].label}”. ${says(w, l, one)}`); teach(c, 'craft', 'You\'re getting better at it', 'You only learn from the hard ones. The tenth easy door teaches nobody anything, and a bad night that you all walk home from teaches the most. What you\'ve learned lives in whoever was there. If only one of them knows a thing, have him show the others. It\'s on The Work page, under what you\'re good at.');
  }
  return out;
}
const says = (w: World, l: LessonKey, p: Person) => { const s = LESSON[l].how; return p.id === me(w).id ? s.replace(/It was \{n\} who/g, 'It was you who').replace(/\{n\} walks/g, 'You walk').replace(/\{n\} got/g, 'You got').replace(/\{n\} heard/g, 'You heard').replace(/\{n\} can tell with his eyes shut, and insists/g, 'You can tell with your eyes shut, and you insist').replace(/\{n\} has been/g, 'You\'ve been').replace(/\{n\} drove two miles in the dark with his/g, 'You drove two miles in the dark with your').replace(/\{n\} made/g, 'You made').replace(/\{n\}/g, 'you') : s.replace(/\{n\}/g, p.first).replace(/\bhis\b/g, his(p)); };

// ------------------------------------------------------------------ what can be pressed, and what other people do about it

export const only = (w: World, p: Person) => loreOf(w, p).filter((l) => fresh(w, l) && !loreOf(w, me(w)).includes(l));
acts('cr', {
  show: {
    label: (z, t) => (t === z.me.id ? 'Show the others what you know' : `Have ${z.w.people[t]?.first ?? 'him'} show the rest of you`), hint: 'An evening in somebody\'s kitchen, with a chair for the watchman.', hours: 2, tip: 'What one of you knows, all of you know, for as long as any of you is about.',
    can: (z, t) => { const p = z.w.people[t]; if (!p || !loreOf(z.w, p).length) return ''; if (t !== z.me.id && !hands(z.w).includes(p)) return ''; return news(z.w, p).length ? undefined : ''; },
    subs: (z, t) => news(z.w, z.w.people[t]).map((l) => ({ key: l, label: LESSON[l].label, hint: LESSON[l].does })),
    run: (z, t, a) => { const l = a as LessonKey, p = z.w.people[t], x = work(z.w); if (!(l in LESSON)) return ''; const all = [...present(z.w)].slice(0, 13); for (const q of all) if (!((x.lore ??= {})[q.id] ??= []).includes(l)) x.lore[q.id].push(l); return `${t === z.me.id ? 'You stood' : `${nm(p)} stood`} at the end of the kitchen table and explained it, and then everybody had to have a turn. The lady downstairs has asked what the bumping was.`; },
  },
});
/** What he knows that somebody here doesn't. */
const news = (w: World, p: Person) => { const rest = present(w).filter((q) => q !== p).slice(0, 12); return loreOf(w, p).filter((l) => fresh(w, l) && rest.some((q) => !loreOf(w, q).includes(l))); };
export const ask = (w: World, p: Person) => Math.max(era(w, 60), Math.round((era(w, 220) * Math.max(...KINDS_OF_NIGHT.map((k) => practice(w, p, k)))) / 500) * 5);
export const stays = (w: World, p: Person) => lim(heeds(w, p, me(w)) / 105 + 0.05, 0.08, 0.93);
export function goes(c: Ctx, p: Person, to: number) {
  const { w } = c, o = w.outfits[to], g = v2(w).small; if (!o || o.dissolved) return; if (g) g.friends = g.friends.filter((f) => f.id !== p.id);
  join(c, o, p, orgOf(w, o).tier <= 2 ? 'soldier' : 'associate');
}
function month(c: Ctx) {
  const { w } = c, x = work(w); if (!isAlive(me(w)) || w.player.auto) return;
  for (const t of [x.craft, x.lore]) if (t) for (const id of Object.keys(t)) if (!isAlive(w.people[Number(id)])) delete t[Number(id)];
  // the world moves on, for everybody at once
  const y = yearOf(w.day), s = SHIFTS.find((q) => q.year <= y && y < q.year + 3 && (x.era ?? 0) < q.year);
  if (s) { x.era = s.year; const best = Math.max(0, ...s.kinds.map((k) => craftOf(w, present(w), k))); for (const m of Object.values(x.craft ?? {})) for (const k of s.kinds) if (m[k]) m[k] = m[k]! * 0.66; if (best >= 18) { const p = hands(w)[0]; tell(c, s.title, `${s.text.replace(/\{n\}/g, p ? nm(p) : 'Somebody')}\n\nYou aren't as good as you were at ${list(s.kinds.map((k) => NIGHT[k].at))}. Nor is anybody else, until they've learned it again.`); } }
}
/** Whoever would like the best man that he has. */
const HIRED_CALLS = new Caller('the ones who want his best man', {
  often: 0.025,
  offers: ({ w }) => {
    if (!w.v2 || !leads(w, mine(w)) || (w.v2.work?.poached ?? -999) > w.day - 400) return [];
    const p = hands(w).map((q) => ({ q, k: [...KINDS_OF_NIGHT].sort((a, b) => practice(w, q, b) - practice(w, q, a))[0] })).filter((q) => practice(w, q.q, q.k) >= 36).sort((a, b) => practice(w, b.q, b.k) - practice(w, a.q, a.k))[0];
    return p ? orgs(w, 1, 2).filter((o) => o !== mine(w) && isAlive(boss(w, o))).map((o) => ({ kind: 'v2_hired', with: { who: p.q.id, to: o.id, line: p.k }, matters: 0.7, taken: () => { work(w).poached = w.day; } })) : [];
  },
});

// ------------------------------------------------------------------ the page

export function craftView(z: Z) {
  const { w } = z, all = present(w), x = work(w);
  const lines = KINDS_OF_NIGHT.map((k) => {
    const n = craftOf(w, all, k), who = [...all].sort((a, b) => practice(w, b, k) - practice(w, a, k))[0], had = [...new Set(all.flatMap((p) => loreOf(w, p)))].filter((l) => LESSON[l].kind === k);
    return { key: k, label: NIGHT[k].label, tip: NIGHT[k].tip, n: Math.round(n), word: n < 2 ? 'never done it' : grade(n), who: practice(w, who, k) >= 6 ? who.id : undefined, open: lessonsOf(k).filter((l) => fresh(w, l) && !had.includes(l)).length, lessons: had.map((l) => { const by = all.filter((p) => loreOf(w, p).includes(l)); return { key: l, label: LESSON[l].label, does: LESSON[l].does, old: !fresh(w, l), n: by.length, by: by.length === 1 ? by[0].id : undefined }; }) };
  });
  const keep = all.filter((p) => news(w, p).length && loreOf(w, p).some((l) => news(w, p).includes(l) && all.filter((q) => loreOf(w, q).includes(l)).length === 1)).slice(0, 3);
  return { lines, any: Object.keys(x.craft ?? {}).length > 0, acts: keep.flatMap((p) => offers(z, p.id, 'cr.show')) };
}
export const craft: Part = { key: 'craft', wire: () => { director.hire(HIRED_CALLS); }, month, keep: (w) => Object.keys(v2(w).work?.craft ?? {}).map(Number) };
