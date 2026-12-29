// The sit-down as it is played. Two people, a place, and time to say five or six things. He has a guard, which is how much
// of the truth he is letting out, and a temper, which is how near he is to getting up. The player spends his turns: softly,
// to bring the guard down; by asking; by giving something; by leaning. Meanwhile the other man has things of his own to
// raise. What may be said is in topics.ts and what he raises is in matters.ts; this file only runs the room.
import type { Person, Talk, TalkMove, TalkTone, World } from '../types';
import { chron, closeKin, feel, has, hatred, hoursLeft, isAlive, isAway, isJailed, isLawman, noHours, P, remember, skill, spendHours, type Ctx } from '../world';
import { promote } from '../gen';
import { rankValue } from '../outfits';
import { sawHim } from '../crews';
import { isFriend } from '../ties';
import { discountFor } from '../player';
import { intelOn } from '../view';
import { first, He, he, him, his, nm } from '../text';
import { atOdds } from './places';
import { toldOf } from './tells';
import { line, canSay } from './voice';
import { outfitFor, tendWant } from './wants';
import { got, hear, lim, luck, MATTERS, meOf, PLACES, room, spoke, talkHooks, TOPICS, type OpenTalk, type PlaceDef } from './kit';

export const talkOf = (w: World): Talk | undefined => w.player.talk;

/** The two dials, in words. */
export const guardWord = (n: number) => (n < 16 ? 'an open book' : n < 36 ? 'easy' : n < 56 ? 'careful' : n < 78 ? 'shut' : 'a wall');
export const temperWord = (n: number) => (n < 16 ? 'calm' : n < 38 ? 'warming up' : n < 60 ? 'sore' : n < 82 ? 'angry' : 'about to get up');

// ---------------------------------------------------------------- before he comes

const wouldSit = 78;
/** Why the two of them cannot sit down today, wherever it is. */
export function whyNotSit(w: World, me: Person, x: Person): string | undefined {
  if (w.player.talk && !w.player.talk.done) return 'You are in the middle of something.';
  if (isAway(w, me)) return 'You are overseas.';
  if (isAway(w, x)) return `${He(x)} is overseas.`;
  if ((x.hiding ?? 0) > w.day) return `${He(x)} is lying low. Nobody will say where.`;
  if (!isJailed(w, x) && hatred(w, x.id, me.id) >= wouldSit) return `${He(x)} would not sit in a room with you.`;
  return undefined;
}

export interface PlaceChoice { def: PlaceDef; hours: number; cost: number; taste: number; why?: string }
/** Where they could do it, what it takes, and why not. */
export function placesFor(w: World, me: Person, x: Person): PlaceChoice[] {
  const no = whyNotSit(w, me, x), off = discountFor(w, me, x), out: PlaceChoice[] = [];
  for (const k in PLACES) {
    const d = PLACES[k];
    if (!d.fits(w, me, x)) continue;
    const cost = d.cost?.(w, me, x) ?? 0, hours = Math.max(1, d.hours - off);
    const why = no ?? d.block?.(w, me, x) ?? (cost > 0 && cost > me.wealth ? `You cannot spare $${cost.toLocaleString('en-US')}.` : hoursLeft(w) < hours ? noHours(hours) : undefined);
    out.push({ def: d, hours, cost, taste: Math.max(-2, Math.min(2, d.taste?.(w, x) ?? 0)), why });
  }
  return out;
}

export function startGuard(w: World, me: Person, x: Person, pl: PlaceDef): number {
  const f = feel(w, x.id, me.id);
  let g = 56 - f.affection * 0.26 - f.trust * 0.36 + hatred(w, x.id, me.id) * 0.4 + (skill(x, 'discretion') - 10) * 1.3 - (skill(me, 'presence') - 8) * 0.7;
  if (isFriend(w, x.id, me.id)) g -= 18;
  if (x.houseId === me.houseId || closeKin(w, me).some((k) => k.id === x.id)) g -= 14;
  if (has(x, 'paranoid')) g += 14;
  if (has(x, 'trusting')) g -= 9;
  if (x.outfitId !== null && x.outfitId !== me.outfitId) g += atOdds(w, me, x) ? 24 : 12;
  if (isLawman(w, x)) g += 10;
  // what a frightened man says is what he thinks you want to hear
  if (f.fear > 40 && f.affection < 12) g += 8;
  g += (pl.guard ?? 0) - (pl.taste?.(w, x) ?? 0) * 5;
  return lim(Math.round(g), 4, 97);
}
function startTemper(w: World, me: Person, x: Person, pl: PlaceDef): number {
  return lim(Math.round(hatred(w, x.id, me.id) * 0.5 + (has(x, 'hotblooded') ? 8 : 0) + (x.want?.kind === 'amends' ? 6 : 0) + (pl.temper ?? 0) - (pl.taste?.(w, x) ?? 0) * 3), 0, 72);
}

/** The line he opens with. */
function opening(c: Ctx, me: Person, x: Person, t: Talk): string {
  const { w } = c, f = feel(w, x.id, me.id);
  if (isJailed(w, x) && !isJailed(w, me)) return 'open_inside';
  if (t.came) return 'open_came';
  if (hatred(w, x.id, me.id) >= 24 || f.affection <= -24) return 'open_hard';
  if (t.again && c.rng.chance(0.55)) return 'open_again';
  if (f.fear >= 42 && f.affection < 16) return 'open_fear';
  if (isFriend(w, x.id, me.id)) return 'open_friend';
  if (x.houseId === me.houseId) return 'open_kin';
  if (f.affection >= 24) return 'open_warm';
  if (f.affection <= -6) return 'open_cool';
  const d = me.outfitId !== null && me.outfitId === x.outfitId ? rankValue(x.rank) - rankValue(me.rank) : 0;
  return d >= 1 ? 'open_above' : d <= -1 ? 'open_below' : 'open_even';
}

/** Open one. Returns why not, if it cannot be. */
export function openSitdown(c: Ctx, who: number, o: OpenTalk = {}): string | undefined {
  const { w, rng } = c;
  const me = meOf(w), x = P(w, who);
  if (!me || !isAlive(x) || x.id === me.id || w.player.auto) return 'There is nobody to sit down with.';
  const no = whyNotSit(w, me, x);
  if (no) return no;
  if (x.tier !== 'full') promote(c, x);
  const all = placesFor(w, me, x);
  const pick = (o.place ? all.find((q) => q.def.key === o.place) ?? (o.free && PLACES[o.place] ? { def: PLACES[o.place], hours: 0, cost: 0, taste: 0, why: undefined } : undefined)
    : all.filter((q) => o.free || !q.why).sort((a, b) => b.taste - a.taste + (Number(!!b.def.private) - Number(!!a.def.private)) * 0.5)[0]);
  if (!pick) return `There is nowhere to do it today.`;
  if (!o.free) {
    if (pick.why) return pick.why;
    spendHours(w, pick.hours);
    if (pick.cost) { me.wealth -= pick.cost; (w.ledger ??= []).push({ day: w.day, line: `sitting down with ${nm(x)}`, amount: -pick.cost }); }
  }
  const pl = pick.def, last = w.player.sat?.[x.id];
  const t: Talk = {
    who: x.id, place: pl.key, at: pl.at(w, me, x), day: w.day, guard: startGuard(w, me, x, pl), temper: startTemper(w, me, x, pl), warm: 0,
    left: pl.turns, turn: 0, came: o.came || undefined, again: last !== undefined && w.day - last < 24 && !o.came ? true : undefined,
    lines: [], said: [], raised: [], offer: [], got: [],
  };
  if (t.again) t.left = Math.max(3, t.left - 1);
  w.player.talk = t;
  tendWant(c, x, me);
  room(t, pl.scene(c, me, x));
  if (!canSay(w, x, 'open_even')) hear(t, 'All right.');
  hear(t, line(c, x, opening(c, me, x, t)));
  seen(c, me, x, t, pl);
  if (o.matter) { t.matter = o.matter; t.raised.push(o.matter.k); if (o.matter.text) hear(t, o.matter.text); }
  else raiseMatter(c, me, x, t, o.came ? 0 : 3.4);
  t.offer = build(w, me, x, t);
  void rng;
  return undefined;
}
talkHooks.open = openSitdown;

/** Somebody who minds sees the two of them together. */
function seen(c: Ctx, me: Person, x: Person, t: Talk, pl: PlaceDef) {
  const { w, rng } = c;
  if (pl.private || pl.crowd || x.houseId === me.houseId || me.outfitId === null) return;
  const odd = atOdds(w, me, x);
  const minds = (x.outfitId !== null && x.outfitId !== me.outfitId) || isLawman(w, x);
  if (!minds || !rng.chance(odd ? 0.5 : 0.22)) return;
  const o = outfitFor(w, me), boss = o ? P(w, o.boss) : undefined, his2 = outfitFor(w, x), theirs = his2 ? P(w, his2.boss) : undefined;
  room(t, rng.pick([
    `Somebody you half know went by the window, and slowed down, and went on.`,
    `A man at the far end folded his paper and left it on the seat with the coffee still hot beside it.`,
  ]));
  if (isAlive(boss) && boss.id !== me.id) { remember(w, boss.id, me.id, { kind: 'slight', act: 'seen_with', w: odd ? 9 : 4, victim: x.id }); got(t, `You were seen with ${nm(x)}. ${nm(boss)} will hear about it.`); }
  else got(t, `You were seen with ${nm(x)}.`);
  if (isAlive(theirs) && theirs.id !== x.id && !isLawman(w, x)) remember(w, theirs.id, x.id, { kind: 'slight', act: 'seen_with', w: odd ? 9 : 4, victim: me.id });
}

// ---------------------------------------------------------------- what can be said next

const MAX = 6;
/** The moves on the table now. Pure: it is worked out again whenever anybody looks. */
export function build(w: World, me: Person, x: Person, t: Talk): TalkMove[] {
  if (t.done) return [];
  if (t.matter) return MATTERS[t.matter.k]?.answers(w, me, x, t, t.matter) ?? [];
  const all: { mv: TalkMove; v: number; tone: TalkTone }[] = [];
  for (const d of TOPICS) {
    if (!d.again && t.said.includes(d.key)) continue;
    let v = d.weight(w, me, x, t);
    if (!(v > 0)) continue;
    v *= 0.78 + 0.44 * luck(w, x, `${d.key}:${t.turn >> 1}`, 9);
    const subs = d.subs?.(w, me, x, t);
    if (subs && !subs.length) continue;
    const req = d.req?.(w, me, x, t);
    all.push({ v, tone: d.tone, mv: { key: d.key, label: d.label(w, me, x, t), hint: d.hint?.(w, me, x, t), tone: d.tone, subs, ...(req ? { req, off: true } : {}) } });
  }
  all.sort((a, b) => b.v - a.v);
  // the best of each tone first, so there is always a soft way and a hard way; then whatever else is likeliest, two of a tone at most
  const out: typeof all = [], n: Partial<Record<TalkTone, number>> = {};
  const take = (q: (typeof all)[number]) => { out.push(q); n[q.tone] = (n[q.tone] ?? 0) + 1; };
  for (const tone of ['soft', 'ask', 'give', 'biz', 'hard'] as TalkTone[]) { const q = all.find((y) => y.tone === tone); if (q) take(q); }
  for (const q of all) { if (out.length >= MAX) break; if (!out.includes(q) && (n[q.tone] ?? 0) < 2) take(q); }
  const order: Record<string, number> = { soft: 0, ask: 1, give: 2, biz: 3, hard: 4, out: 5 };
  return out.sort((a, b) => order[a.tone] - order[b.tone] || b.v - a.v).map((q) => q.mv);
}

/** Has he something of his own to put? He does not bring up everything at one sitting. */
function raiseMatter(c: Ctx, me: Person, x: Person, t: Talk, least: number): boolean {
  const { w } = c;
  if (t.raised.length >= 1 + Math.floor((t.left + t.turn) / 3)) return false;
  let best: string | undefined, bv = least;
  const said = (w.player.raised ??= {}), called = t.came && t.turn === 0;
  for (const k in MATTERS) {
    if (t.raised.includes(k) || (!called && w.day - (said[`${x.id}:${k}`] ?? -9e9) < (MATTERS[k].rest ?? 200))) continue;
    const v = MATTERS[k].weight(w, me, x, t) * (0.7 + 0.6 * luck(w, x, `m:${k}`, 11));
    if (v > bv) { bv = v; best = k; }
  }
  if (!best) return false;
  t.raised.push(best);
  said[`${x.id}:${best}`] = w.day;
  if (Object.keys(said).length > 500) for (const k in said) if (w.day - said[k] > 4000) delete said[k];
  const m = MATTERS[best].open(c, me, x, t);
  if (m) { t.matter = { k: best, ...m }; if (m.text) room(t, m.text); }
  return true;
}

/** How the player's move reads on the page. */
function asSaid(label: string): string {
  const s = label.replace(/\s*\([^)]*\)$/, '').trim();
  if (/^["“]/.test(s)) return s;
  return `You ${s.charAt(0).toLowerCase()}${s.slice(1)}${/[.!?]$/.test(s) ? '' : '.'}`;
}

/** The player says something, answers, or gets up (`up`). */
export function say(c: Ctx, key: string, sub?: string): { ok: boolean; text: string } {
  const { w } = c;
  const t = w.player.talk, me = meOf(w), x = P(w, t?.who);
  if (!t || !me || !isAlive(x)) { w.player.talk = undefined; return { ok: false, text: 'There is nobody there.' }; }
  if (t.done) return { ok: true, text: '' };
  if (key === 'up') {
    // a man who asked to see you, left with it half said, does not thank you
    if (t.matter && t.came) remember(w, x.id, me.id, { kind: 'slight', act: 'cut_short', w: 5 });
    t.matter = undefined;
    finish(c, me, x, t);
    return { ok: true, text: '' };
  }
  const mv = t.offer.find((q) => q.key === key);
  const sm = sub !== undefined ? mv?.subs?.find((q) => q.key === sub) : undefined;
  if (!mv || mv.off || (mv.subs?.length && (!sm || sm.off))) return { ok: false, text: mv?.req ?? 'Not now.' };
  if (t.matter) {
    const m = t.matter, d = MATTERS[m.k];
    t.matter = undefined;
    spoke(t, asSaid(sm ? sm.label : mv.label));
    d?.run(c, me, x, t, m, sm ? `${key}:${sub}` : key);
  } else {
    const d = TOPICS.find((q) => q.key === key);
    if (!d) return { ok: false, text: 'Not now.' };
    spoke(t, d.said ? d.said(w, me, x, t, sub) : asSaid(mv.label));
    t.said.push(key);
    t.turn++; t.left--;
    if (t.temper > 0 && d.tone !== 'hard') t.temper = Math.max(0, t.temper - 4);
    d.run(c, me, x, t, sub);
  }
  after(c, me, x, t);
  return { ok: true, text: '' };
}

/** Whatever happens between one thing said and the next. */
export function after(c: Ctx, me: Person, x: Person, t: Talk) {
  const { w, rng } = c;
  if (t.done) { t.offer = []; return; }
  if (!isAlive(x) || !isAlive(me)) { t.done = true; t.how = 'badly'; t.offer = []; return; }
  if (t.temper >= 100) { finish(c, me, x, t, true); return; }
  if (!t.matter) {
    if (t.left <= 0) { finish(c, me, x, t); return; }
    const d = PLACES[t.place], xs = d?.room?.(w, me, x);
    const brought = t.turn > 0 && rng.chance(0.34 + Math.max(0, t.warm) / 130 + (t.came ? 0.2 : 0)) && raiseMatter(c, me, x, t, 0.8);
    if (!brought && xs?.length && t.turn > 1 && rng.chance(0.24)) {
      const s = rng.pick(xs);
      if (!t.lines.some((l) => l.text === s)) room(t, s);
    }
  }
  t.offer = build(w, me, x, t);
}

// ---------------------------------------------------------------- getting up

const LEFT_ANGRY = (x: Person) => [
  `${He(x)} went out without ${his(x)} hat, and did not come back for it.`,
  `The chair went over. ${He(x)} looked at it, and stood it up again, carefully, and that was worse.`,
  `${He(x)} was in the street before the door had finished swinging.`,
];
/** It is over: what he goes away with, and what the player does. */
export function finish(c: Ctx, me: Person, x: Person, t: Talk, storm = false) {
  const { w, rng } = c;
  t.done = true; t.matter = undefined; t.offer = [];
  const how: Talk['how'] = storm || t.temper >= 66 || t.warm <= -10 ? 'badly' : t.warm >= 14 ? 'well' : 'cool';
  t.how = how;
  hear(t, line(c, x, storm ? 'end_storm' : `end_${how}`));
  if (storm) room(t, rng.pick(LEFT_ANGRY(x)));
  const taste = PLACES[t.place]?.taste?.(w, x) ?? 0;
  if (how === 'well') {
    const n = (4 + Math.min(9, t.warm / 7) + Math.max(0, taste)) * (t.again ? 0.45 : 1);
    remember(w, x.id, me.id, { kind: 'bond', act: 'sat_with', w: n, stack: 150 });
    if (t.guard < 40) { toldOf(w, x.id); got(t, `You know ${him(x)} better than you did.`); }
    else got(t, `${first(x)} thinks a little better of you.`);
  } else if (how === 'badly') {
    remember(w, x.id, me.id, { kind: 'slight', act: storm ? 'walked_away_from' : 'sat_badly', w: storm ? 9 : 5 });
    got(t, storm ? `${first(x)} walked out on you.` : `${first(x)} thinks worse of you now.`);
  }
  // the player goes away knowing him a little, however it went
  remember(w, me.id, x.id, { kind: how === 'badly' ? 'slight' : 'bond', act: how === 'badly' ? 'sat_badly' : 'sat_with', w: 3, stack: 150 });
  (w.player.sat ??= {})[x.id] = w.day;
  sawHim(w, x);
  w.metrics.evenings++;
  const end = how === 'well' ? `It went well.` : how === 'badly' ? (storm ? `${He(x)} walked out.` : `It went badly.`) : `It was civil.`;
  chron(w, { kind: 'action', text: `You sat down with ${nm(x)} at ${t.at}. ${end}${t.got.length ? ` ${t.got.slice(0, 2).join(' ')}` : ''}`, people: [me.id, x.id], houses: [me.houseId], weight: 1, public: false });
}

/** Put it away, once the player has read how it ended. */
export function closeTalk(w: World) { if (w.player.talk?.done) w.player.talk = undefined; }
/** Does the player know him well enough to guess how something would go down? */
export const reads = (w: World, x: Person) => intelOn(w, x.id).level >= 2;
