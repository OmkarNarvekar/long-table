// A big day. There are so many hours, four jobs that have to be done in order, and whoever works there. Somebody who stays at the same job
// finds the rhythm of it, and somebody who stays too long gets tired, and a tired hand spoils the fine work. Every hour he says who stands
// where. Things go wrong, and people ask for more.
import type { Job } from '../../data/shops/kit';
import { cap, era, free, lim, me, P, pay, skill, type Ctx, type World } from '../kit';
import { age, remember } from '../../world';
import { sums, seats, tradeOf } from '../honest/shop';
import { did, honestOf, isHonest, jotShop, named, shopAt, side } from '../honest/state';
import type { ShopV2 } from '../honest/types';
import { SNAGS, type Told } from './data/snags';
import type { BigDayV2, DayV2, MateV2 } from './types';

export const HOURS = 7, DOOR = 'door', CHECK = 'check', REST = 'rest';
export const bigOf = (w: World): BigDayV2 => (w.v2!.bigday ??= { last: -999, n: 0, best: 0 });
export const dayOn = (w: World): DayV2 | undefined => w.v2?.bigday?.now;
export const jobsOf = (w: World, d: DayV2): Job[] => tradeOf(shopAt(w, d.shop)!).day.jobs;
const craftOf = (w: World, d: DayV2, id: number) => { const h = shopAt(w, d.shop)?.hands.find((x) => x.id === id); return h ? h.craft : id === w.player.charId ? 30 + Math.min(30, (w.day - (honestOf(w)?.since ?? w.day)) / 160) : 18; };
/** How good somebody is at something, from 0 to 1. */
export const good = (w: World, d: DayV2, id: number, by: Job['by']) => (by === 'craft' ? craftOf(w, d, id) / 100 : lim((skill(P(w, id)!, by) - 3) / 14, 0, 1));
const rhythm = (m: MateV2) => 1 + Math.min(0.45, m.run * 0.15), weary = (m: MateV2) => 1 - Math.min(0.6, Math.max(0, m.tired - 2) * 0.08);
/** About how much he'd do in the next hour. */
export const can = (w: World, d: DayV2, m: MateV2, j: Job, stays = m.at === j.key) => (1.7 + good(w, d, m.id, j.by) * 4.6) * (stays ? rhythm(m) : 1) * weary(m) * (d.hurry ? 1.35 : 1);
export const spoils = (w: World, d: DayV2, m: MateV2) => lim(0.46 - good(w, d, m.id, 'craft') * 0.5 + Math.max(0, m.tired - 1) * 0.045 + (d.hurry ? 0.16 : 0), 0.02, 0.8);
export const here = (d: DayV2, m: MateV2) => (m.away ?? 0) <= d.hour;
const share = (d: DayV2, i: number) => { const n = d.need[i] ? d.done[i] / d.need[i] : 1; return n > 0.985 ? 1 : n; };
/** Nobody can ice what hasn't been baked. A job can get as far as the one before it, and a little of the first comes through at once. */
export const upTo = (d: DayV2, i: number) => (i === 0 ? d.need[i] : d.need[i] * Math.min(1, share(d, i - 1) + (share(d, i - 1) > 0.05 && share(d, i - 1) < 1 ? 0.04 : 0)));
export const finished = (d: DayV2) => share(d, d.need.length - 1) >= 1;

export function openDay(c: Ctx, s: ShopV2, order: [string, string], who: number, press = 1): boolean {
  const { w } = c, big = bigOf(w), t = tradeOf(s); if (big.now) return false;
  const team: MateV2[] = [...(free(w, me(w)) ? [me(w).id] : []), ...(s.keeper !== undefined && free(w, P(w, s.keeper)) ? [s.keeper] : []), ...s.hands.map((h) => h.id).filter((id) => free(w, P(w, id)))].filter((id, i, a) => a.indexOf(id) === i).slice(0, 7).map((id) => ({ id, at: REST, run: 0, tired: 0 }));
  // a small shop can't do it alone, and somebody always comes: his own family first, and then whoever is fond of the place
  const kin = Object.values(w.people).filter((p) => p.houseId === me(w).houseId && p.outfitId === null && free(w, p) && age(w, p) >= 14 && age(w, p) < 74).sort((a, b) => age(w, a) - age(w, b)).map((p) => p.id), fond = s.regulars.filter((r) => r.id !== who && r.glad > 40 && free(w, P(w, r.id))).map((r) => r.id);
  for (const id of [...kin, ...fond]) if (team.length < 4 && !team.some((m) => m.id === id)) team.push({ id, at: REST, run: 0, tired: 0, helper: true });
  if (team.length < 2) return false;
  const strength = team.reduce((a, m) => a + t.day.jobs.reduce((b, j) => b + 1.7 + good(w, { shop: s.id } as DayV2, m.id, j.by) * 4.6, 0) / 4, 0), all = t.day.jobs.reduce((a, j) => a + j.need, 0), scale = (strength * HOURS * 0.75) / all * press;
  big.now = { shop: s.id, what: order[0], line: order[1], who, pay: Math.round(era(w, Math.max(70, sums(w, s, seats(w, s) * 0.5).sales * 0.42)) * press / 5) * 5, hour: 0, hours: HOURS, need: t.day.jobs.map((j) => Math.max(4, Math.round(j.need * scale))), done: [0, 0, 0, 0], team, flaws: 0, mood: 70, had: [], log: [], ...(press > 1 ? { press: true } : {}) };
  big.last = w.day; big.n++; plan(w, big.now); return true;
}

// ---------------------------------------------------------------- what can go wrong

export const told = (c: Ctx, d: DayV2): Told => {
  const { w } = c, s = shopAt(w, d.shop)!, jobs = jobsOf(w, d);
  return {
    c, w, d, s, x: d.snag?.x ?? {}, jobs, p: (k) => P(w, d.snag?.x[k])!, mate: (id) => d.team.find((m) => m.id === id),
    odds: (k, base) => lim(base + (skill(me(w), k) - 9) * 0.045, 0.1, 0.93), try: (k, base) => c.rng.chance(lim(base + (skill(me(w), k) - 9) * 0.045, 0.1, 0.93)),
    away: (id, h) => { const m = d.team.find((q) => q.id === id); if (m) { m.away = d.hour + h; m.run = 0; } }, tire: (id, n) => { for (const m of d.team) if (id === undefined || m.id === id) m.tired = lim(m.tired + n, 0, 12); },
    push: (i, n) => { d.done[i] = lim(d.done[i] + d.need[i] * n, 0, upTo(d, i)); }, more: (n) => { d.need = d.need.map((q, i) => (share(d, i) >= 1 ? q : Math.round(q * (1 + n)))); },
    join: (id) => { if (!d.team.some((m) => m.id === id)) d.team.push({ id, at: REST, run: 0, tired: 0, helper: true }); },
  };
};
function snagNow(c: Ctx, d: DayV2) {
  const { w, rng } = c; d.snag = undefined;
  const row = SNAGS.filter((s) => !d.had.includes(s.key)).map((s) => ({ s, x: s.when(told(c, d)) })).filter((r): r is { s: (typeof SNAGS)[number]; x: Record<string, number> } => !!r.x);
  if (!row.length) return; const { s, x } = rng.weighted(row, (r) => r.s.weight ?? 1)!; d.had.push(s.key); d.snag = { k: s.key, x };
}
export function snagView(c: Ctx, d: DayV2) { const s = d.snag && SNAGS.find((q) => q.key === d.snag!.k); if (!s) return undefined; const t = told(c, d); return { title: s.title(t), text: s.text(t), who: d.snag!.x.who, opts: s.opts(t).map(({ run: _r, ...o }) => o) }; }

// ---------------------------------------------------------------- the hour

/** Somewhere sensible for everybody to stand. By themselves they go wherever there's most to do, and lose the rhythm of it; `keen` minds that. */
export function plan(w: World, d: DayV2, keen = false) {
  const jobs = jobsOf(w, d), left = d.team.filter((m) => here(d, m)), put = (m: MateV2, at: string) => { if (m.at !== at) { m.at = at; m.run = 0; } left.splice(left.indexOf(m), 1); };
  for (const m of [...left]) if (m.tired >= (keen ? 6 : 5)) put(m, REST);
  if (d.mood < 45 && left.length > 2) put([...left].sort((a, b) => good(w, d, b.id, 'presence') - good(w, d, a.id, 'presence'))[0], DOOR);
  const ahead = d.done.map((n) => n);
  while (left.length) {
    // the first job that has room for another pair of hands, and whoever is best at it
    let i = jobs.findIndex((_j, k) => ahead[k] < upTo({ ...d, done: ahead }, k) - 0.05); if (i < 0) i = -1;
    const behind = jobs.map((_j, k) => ({ k, gap: upTo({ ...d, done: ahead }, k) - ahead[k] })).filter((q) => q.gap > 0.05).sort((a, b) => b.gap / d.need[b.k] - a.gap / d.need[a.k])[0]; if (behind) i = behind.k;
    if (i < 0) { put(left[0], REST); continue; } const by = (m: MateV2) => can(w, d, m, jobs[i], keen && m.at === jobs[i].key), m = [...left].sort((a, b) => by(b) - by(a))[0]; ahead[i] += by(m); put(m, jobs[i].key);
  }
}
export function place(c: Ctx, id: number, at: string) { const d = dayOn(c.w), m = d?.team.find((x) => x.id === id); if (!d || d.end || !m || !here(d, m) || m.at === at || ![...jobsOf(c.w, d).map((j) => j.key), DOOR, CHECK, REST].includes(at)) return; m.at = at; m.run = 0; }

/** An hour goes by. Returns what there is to say about it. */
export function hour(c: Ctx): string {
  const { w, rng } = c, d = dayOn(w)!; if (d.end || d.snag || d.more === 'asked') return ''; const jobs = jobsOf(w, d), out: string[] = [], first_ = (m: MateV2) => (m.id === w.player.charId ? 'You' : P(w, m.id)!.first), up = d.team.filter((m) => here(d, m));
  for (const [i, j] of jobs.entries()) {
    let n = 0; const on = up.filter((m) => m.at === j.key);
    for (const m of on) { let q = can(w, d, m, j, true) * (0.86 + rng.next() * 0.28); if (m.run >= 2 && m.tired < 5 && rng.chance(0.2)) { q *= 1.6; out.push(`${first_(m)} ${m.id === w.player.charId ? 'have' : 'has'} got the rhythm of it now, and nobody dares to speak.`); } n += q; if (j.fine && d.done[i] < upTo(d, i) && rng.chance(spoils(w, d, m))) { d.flaws++; out.push(m.id === w.player.charId ? 'One of yours isn\'t right. Somebody will notice.' : `One of ${first_(m)}'s isn't right, and ${P(w, m.id)!.sex === 'f' ? 'she' : 'he'} knows it.`); } }
    const top = upTo(d, i); if (on.length && d.done[i] >= top - 0.01 && d.done[i] < d.need[i]) out.push(`There's nothing ready yet for ${j.label.charAt(0).toLowerCase()}${j.label.slice(1)}. ${on.length === 1 ? first_(on[0]) : 'They'} stood and waited.`);
    const was = d.done[i]; d.done[i] = Math.min(top, was + n); if (share(d, i) >= 1) d.done[i] = d.need[i]; if (was < d.need[i] && d.done[i] >= d.need[i]) out.push(`${j.label}: that's all of it.`);
  }
  const door = up.filter((m) => m.at === DOOR), eyes = up.filter((m) => m.at === CHECK);
  if (door.length) d.mood = lim(d.mood + Math.max(...door.map((m) => 5 + good(w, d, m.id, 'presence') * 16))); else { d.mood = lim(d.mood - rng.int(9, 14)); if (d.mood < 25) out.push('There are people at the front who only want what they always have. They\'ve started talking to each other.'); }
  for (const m of [...eyes, ...eyes]) if (d.flaws && rng.chance(0.42 + good(w, d, m.id, 'acumen') * 0.45)) { d.flaws--; out.push(`${first_(m)} found one that wasn't right, and put it right.`); }
  for (const m of d.team) { if (!here(d, m)) continue; m.run++; m.tired = lim(m.tired + (m.at === REST ? -3 : m.at === DOOR || m.at === CHECK ? 0.5 : d.hurry ? 2 : 1), 0, 12); }
  d.hour++; d.hurry = false; d.log.push(...out.slice(0, 3)); if (d.log.length > 9) d.log = d.log.slice(-9);
  if (finished(d) || d.hour >= d.hours) finish(c);
  else if (d.hour === 3 && !d.more && d.done[0] / d.need[0] > 0.6) d.more = 'asked';
  else if (d.hour === 2 || d.hour === 4 || (d.hour === 5 && rng.chance(0.4)) || (d.hour === 1 && rng.chance(0.3))) snagNow(c, d);
  for (const m of d.team) if (m.away === d.hour) { m.at = REST; m.run = 0; }
  return out[0] ?? '';
}
export function answer(c: Ctx, key: string): string {
  const d = dayOn(c.w)!, s = d.snag && SNAGS.find((q) => q.key === d.snag!.k); if (!s) return ''; const o = s.opts(told(c, d)).find((q) => q.key === key); if (!o || o.block) return '';
  const said = o.run(); d.snag = undefined; d.log.push(said); if (finished(d)) finish(c); return said;
}
export function moreOf(c: Ctx, yes: boolean) { const d = dayOn(c.w)!; if (d.more !== 'asked') return ''; d.more = yes ? 'taken' : 'no'; if (yes) { d.pay = Math.round(d.pay * 1.45 / 5) * 5; told(c, d).more(0.16); } const t = yes ? 'You said yes before you\'d looked round. Then you looked round.' : 'You said that you\'d promised so many, and they\'d have so many, and they\'d be right.'; d.log.push(t); snagNow(c, d); return t; }

const GRADE = { perfect: [1.25, 9, 5], good: [1, 5, 3], rough: [0.8, 1, 2], short: [0.5, -4, 1], bad: [0.15, -10, 0] } as const;
function finish(c: Ctx) {
  const { w } = c, d = dayOn(w)!, s = shopAt(w, d.shop)!, h = honestOf(w)!, all = finished(d), how = d.done[3] / d.need[3], k = all ? (d.flaws === 0 ? 'perfect' : d.flaws <= 2 ? 'good' : 'rough') : how > 0.78 ? 'short' : 'bad', [mult, name, craft] = GRADE[k], early = d.hours - d.hour;
  const money = Math.round(d.pay * mult * (1 + (all ? early * 0.06 : 0))), marks: string[] = []; pay(w, money, d.what); named(s, name); h.credit = lim(h.credit + name * 0.5);
  for (const m of d.team) { const x = s.hands.find((q) => q.id === m.id); if (x) { x.craft = lim(x.craft + craft); x.glad = lim(x.glad + (all ? 9 : -2)); } if (m.id !== me(w).id && all) remember(w, m.id, me(w).id, { kind: 'bond', act: 'v2_h_day', w: 8 }); }
  marks.push(all ? early > 0 ? `It went out of the door with ${early === 1 ? 'an hour' : `${early} hours`} to spare` : 'It went out of the door as the clock struck' : how < 0.02 ? 'None of it went out of the door' : `About ${Math.min(98, Math.round(how * 100))} in every hundred went out of the door`);
  marks.push(d.flaws === 0 ? (all ? 'There wasn\'t one that you\'d have changed' : 'What there was of it was right') : `${d.flaws === 1 ? 'One of them wasn\'t' : `${cap(['', '', 'two', 'three', 'four', 'five'][d.flaws] ?? 'a good many')} of them weren't`} right, and somebody noticed`);
  if (d.mood < 25) { named(s, -3); s.custom *= 0.97; marks.push('Some of your own people went home with nothing'); } else if (d.mood > 72) { s.custom *= 1.03; marks.push('Nobody at the front had to wait'); }
  if (s.known && k === 'perfect') { s.known.fame = lim(s.known.fame + 10); marks.push('They\'re asking who made it'); } 
  if (d.shot) { named(s, k === 'perfect' || k === 'good' ? 8 : -5); marks.push(k === 'perfect' || k === 'good' ? 'It\'s on page three of the Clarion' : 'It\'s on page three of the Clarion, and so is the mess'); }
  if (all) { (s.wall ??= []).push({ d: w.day, t: d.what, ...(k === 'perfect' ? { best: true } : {}) }); if (s.wall.length > 9) s.wall.splice(s.wall.findIndex((q) => !q.best), 1); if (k === 'perfect') bigOf(w).best++; if (isHonest(w)) did(w, `Got it all out of the door: ${d.what}.`); }
  side(w, 'trade', all ? 5 : -3); const r = s.regulars.find((q) => q.id === d.who); if (r) r.glad = lim(r.glad + (all ? 20 : -25)); d.end = { k, pay: money, marks }; jotShop(w, `${cap(d.what)}. ${marks[0]}.`);
}
export function close(c: Ctx) { const b = bigOf(c.w); if (b.now?.end) b.now = undefined; }
/** All of it, the way that they'd do it by themselves. */
export function byThemselves(c: Ctx) { const { w } = c; for (let i = 0; i < 40 && dayOn(w) && !dayOn(w)!.end; i++) { const d = dayOn(w)!; if (d.snag) { const o = snagView(c, d)!.opts.filter((q) => !q.block && !q.crooked); answer(c, c.rng.pick(o).key); } else if (d.more === 'asked') moreOf(c, false); else { plan(w, d); hour(c); } } }
