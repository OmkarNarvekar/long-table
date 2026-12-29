// What the Yard page shows him while he is inside, and the hour as it stands. Nothing here changes anything.
import { fmtMonth } from '../calendar';
import type { World } from '../types';
import { P } from '../world';
import { ref } from '../view';
import type { CallCount, PersonRef } from '../viewtypes';
import { canWalk } from './index';
import { at, holds, nameOf, options, preview, ROUNDS, seen, SPOTS, SPOT_KEYS, strength, type HourOpt } from './hour';
import { deals, wantOf, type Deal } from './fix';
import { bossName, CHAIRS, fill, inHole, penOf, prisonOf, RIVALS, WEEK } from './kit';
import { GOALS, ROLES, type Goal, type Role } from './people';
import { callers, minderOf, ownWord, whisperer } from './home';
import { MANNERS, type Manner } from '../manner';
import { cornerOf } from '../corner/kit';
import type { CrewKey, HourEvent, Room, Spot } from './types';

/** What each place is worth, in the words that the hover card uses. */
export const SPOT_TIP: Record<Spot, string> = {
  weights: 'Whoever has the weights is feared a bit more every month.', bench: 'From here you see what every crew means to do. Without it, you only see what is coming at you.', dice: 'One carton every ten minutes, and two more every month.',
  tap: 'Men pay to stand here on a hot day. It brings in some money every month.', court: 'The middle of everything. A bit more juice every month.', steps: 'The guards can\'t see round the corner. They watch you less, month by month.',
};
const ROOM_TIP: Record<Room, [string, string]> = { mess: ['The kitchen', 'Money and juice every month. Somebody who hates you enough can take it back.'], laundry: ['The laundry', 'Cartons every month. Somebody who hates you enough can take it back.'], commissary: ['The commissary', 'Money every month. Somebody who hates you enough can take it back.'] };
const mood = (n: number) => (n >= 7 ? 'wants you dead' : n >= 5 ? 'hates you' : n >= 3 ? 'is watching you' : n >= 1 ? 'can take you or leave you' : 'has nothing against you');

export interface HourView {
  round: number; rounds: number; orders: number; cartons: number; strikes: number; blind: boolean; why: string; bench: boolean; undo: boolean; holds: number; pact?: CrewKey; heard: boolean; league?: string;
  names: Record<CrewKey, string>; men: { id: number; n: string; c: CrewKey; at: Spot | 'gone'; boss: boolean; hurt: boolean }[];
  spots: { k: Spot; name: string; tip: string; held: CrewKey | null; mine: number; theirs: number; after: CrewKey | null; moves: { c: CrewKey; n: number }[] }[];
  intents: { c: CrewKey; known: boolean; k: 'take' | 'hit'; n: number; from: Spot; to: Spot; men: number[]; t?: number; at?: string; say: string; bad: boolean }[];
  options: HourOpt[]; log: HourEvent[]; ahead: HourEvent[]; hurtNext: number[]; over?: { k: string; mine: boolean; keys: boolean; text: string[]; n: number };
}
export interface PenView {
  hour?: HourView; walk?: string; smokes: number; keys: boolean; biz: 'me' | 'auto'; danger: 'me' | 'auto'; wake: boolean; hole: boolean; outside: boolean; place: string;
  spots: { k: Spot; name: string; tip: string; held: CrewKey | null; by: string }[];
  crews: { k: CrewKey; name: string; boss: string; ref?: PersonRef; men: { n: string; ref?: PersonRef; back?: string }[]; mood: string; hot: number; owed: boolean }[];
  rooms: { k: Room; name: string; tip: string; half: boolean }[];
  chairs: { used: number; of: number };
  keepers: { role: Role; room: string; n: string; job: string; does: string; look: string; want?: string; st?: string; stk?: 'owes' | 'paid' | 'scared' | 'friend' | 'sore'; need: boolean; deals: Deal[] }[];
  fix?: { goal: Goal; title: string; win: string; news: string; need: Role[]; left: number; of: number; due: string; phase: string; at?: string; lines: string[]; out: string[]; opts: { key: string; label: string; hint: string; block?: string }[]; won?: boolean };
  menu: { k: Goal; title: string; win: string; pays: string }[];
  log: { d: string; t: string }[];
  /** Life on the other side of the wall: his chair at the corner, the visiting room, and who has heard what for him. */
  out: {
    minder?: { ref: PersonRef; way: string; hint: string; own: number; word: string; told: boolean; canTell: boolean; log: { d: string; t: string }[] };
    ways: { k: Manner; label: string; hint: string }[]; visits: { label: string; n: number; tip: string }[]; missed: number; home?: string; heard: boolean; friend?: string;
  };
}
const STATE = { owes: 'With you', paid: 'Paid, for the once', scared: 'He\'ll do it, and he hates you', friend: 'A friend', sore: 'Still sore at you' };

function hourView(w: World): HourView | undefined {
  const pen = penOf(w), h = pen?.hour; if (!pen || !h) return undefined;
  const p = h.over ? { after: h, ev: [] } : preview(h), man = (id: number) => h.men.find((m) => m.id === id)!, names = Object.fromEntries((['me', ...RIVALS] as CrewKey[]).map((k) => [k, k === 'me' ? 'Your people' : nameOf(h, k)])) as HourView['names'];
  const intents = h.over ? [] : h.intents.map((it) => {
    const known = seen(h, it), from = man(it.men[0]).at as Spot, t = it.t !== undefined ? man(it.t) : undefined, to = (t ? t.at : it.p!) as Spot, n = it.men.length, num = ['', 'one man', 'two men', 'three men', 'four men', 'five men', 'six men'][n] ?? `${n} men`, who = names[it.c], you = t?.c === 'me' && t.boss;
    const say = !known ? `${who} are up to something. You can't see what from here.` : t ? `${who}: ${num} for ${you ? 'you' : t.n}, at ${SPOTS[to]}.` : `${who}: ${num} to take ${SPOTS[to]}${it.vs ? `, off ${it.vs === 'me' ? 'you' : nameOf(h, it.vs)}` : ''}.`;
    return { c: it.c, known, k: it.k, n, from, to, men: it.men, t: it.t, say, bad: t ? t.c === 'me' && p.after.men.find((m) => m.id === t.id)!.hurt : it.vs === 'me' && p.after.held[to] !== 'me' };
  });
  const known = (e: HourEvent) => h.held.bench === 'me' || e.c === 'good' || e.c === 'bad' || (!!e.p && at(h, 'me', e.p).length > 0);
  return {
    round: h.round, rounds: ROUNDS, orders: h.orders, cartons: h.cartons, strikes: h.strikes, blind: h.blind, why: h.why, bench: h.held.bench === 'me', undo: h.undo.length > 0, holds: holds(h), pact: h.pact, heard: h.round <= (h.heard ?? 0), league: h.league?.map((x) => nameOf(h, x)).join(' and '), names,
    men: h.men.map(({ id, n, c, at: a, boss, hurt }) => ({ id, n, c, at: a, boss, hurt })),
    spots: SPOT_KEYS.map((k) => ({ k, name: SPOTS[k], tip: SPOT_TIP[k], held: h.held[k], mine: strength(h, 'me', k), theirs: h.held[k] && h.held[k] !== 'me' ? strength(h, h.held[k]!, k) : 0, after: p.after.held[k], moves: [] })),
    intents, options: options(h), log: h.log, ahead: p.ev.filter(known), hurtNext: h.over ? [] : p.after.men.filter((m) => m.hurt && !man(m.id).hurt && (m.c === 'me' || h.held.bench === 'me')).map((m) => m.id),
    over: h.over && { k: h.over.k, mine: h.over.by === 'me', keys: h.over.keys, text: h.over.text, n: h.over.n },
  };
}
export function penView(w: World): PenView | undefined {
  const pen = penOf(w), ps = prisonOf(w); if (!pen || !ps) return undefined;
  const f = pen.fix, G = f && GOALS[f.goal];
  const pal = (m: { n: string; pid?: number; back?: number }) => { const p = P(w, m.pid); return { n: m.n, ref: p && ref(w, p), back: m.back && m.back > w.day ? fmtMonth(m.back) : undefined }; };
  return {
    hour: hourView(w), walk: canWalk(w, pen), smokes: pen.smokes, keys: pen.keys !== undefined && w.day - pen.keys < 130, biz: pen.biz, danger: pen.danger, wake: pen.wake, hole: inHole(w), outside: pen.favour, place: ps.name,
    spots: SPOT_KEYS.map((k) => ({ k, name: SPOTS[k], tip: SPOT_TIP[k], held: pen.held[k], by: pen.held[k] === 'me' ? 'yours' : pen.held[k] ? `${bossName(pen, pen.held[k]!)}'s` : 'nobody\'s' })),
    crews: (['me', ...RIVALS] as CrewKey[]).map((k) => { const cr = pen.crews[k], b = cr.men.find((m) => m.boss)!, g = k === 'me' ? 0 : cr.grudge.me ?? 0; return { k, name: k === 'me' ? 'Your people' : `${b.n}'s men`, boss: b.n, ref: pal(b).ref, men: cr.men.filter((m) => !m.boss).map(pal), mood: k === 'me' ? '' : `${b.n} ${mood(g)}`, hot: g, owed: !!cr.owed }; }),
    rooms: (Object.keys(pen.rooms) as Room[]).map((k) => ({ k, name: ROOM_TIP[k][0], tip: ROOM_TIP[k][1], half: (pen.rooms[k] ?? 0) < 0.7 })),
    chairs: { used: pen.keepers.filter((k) => k.chair).length, of: CHAIRS },
    keepers: pen.keepers.map((k) => { const R = ROLES[k.role], v = wantOf(k), stk = k.st ?? (k.warm >= 2 ? 'friend' : k.sore ? 'sore' : undefined); return { role: k.role, room: R.room, n: k.n, job: R.job, does: R.does, look: fill(R.look[k.since % R.look.length], { n: k.n }), want: k.st ? undefined : fill(v.say, { n: k.n }), stk, st: stk && STATE[stk], need: !!f && f.phase !== 'done' && G!.need.includes(k.role), deals: deals(w, pen, k) }; }),
    fix: f && G && { goal: f.goal, title: G.title, win: G.win, news: f.news, need: G.need, left: f.left, of: WEEK, due: fmtMonth(f.due), phase: f.phase, at: f.at, lines: f.lines, out: f.out, opts: f.opts ?? [], won: f.won },
    menu: !f || f.phase === 'done' ? pen.menu.map((k) => ({ k, title: GOALS[k].title, win: GOALS[k].win, pays: GOALS[k].pays })) : [],
    out: outView(w),
    log: pen.log.slice(-8).reverse().map((l) => ({ d: fmtMonth(l.d), t: l.t })),
  };
}
function outView(w: World): PenView['out'] {
  const pen = penOf(w)!, m = w.player.corner && cornerOf(w).minder, p = minderOf(w), v = pen.visits ?? {}, can = callers(w), way = m && (m.told ?? m.way);
  return {
    minder: m && p && way ? { ref: ref(w, p), way: MANNERS[way].label, hint: MANNERS[way].hint, own: Math.round(m.own), word: ownWord(m.own, p), told: !!m.told, canTell: m.word !== undefined && w.day - m.word <= 62, log: m.log.slice(-6).reverse().map((l) => ({ d: fmtMonth(l.d), t: l.t })) } : undefined,
    ways: (Object.keys(MANNERS) as Manner[]).map((k) => ({ k, label: MANNERS[k].label, hint: MANNERS[k].hint })),
    visits: can.map((x) => ({ label: x.label, n: v[x.k] ?? 0, tip: x.hint })), missed: pen.missed ?? 0, home: can.find((x) => x.k === 'home')?.label, heard: !!pen.heard, friend: whisperer(pen)?.n,
  };
}
/** The number beside the page's name in the list on the left. */
export function penCount(w: World): CallCount | undefined {
  const pen = penOf(w); if (!pen) return undefined;
  const f = pen.fix, n = f && f.phase !== 'done' ? 1 : 0; return n ? { n, soon: f!.due - w.day < 14, lines: [{ who: GOALS[f!.goal].title, text: f!.left > 0 ? `${f!.left} ${f!.left === 1 ? 'day' : 'days'} left to talk to people` : 'It\'s tonight' }] } : undefined;
}
