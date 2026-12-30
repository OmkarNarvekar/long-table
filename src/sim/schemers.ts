// Men who get on without lifting a hand. A schemer wants the chair above him, or the good word of the man who gives it out,
// and goes about it the quiet way: he flatters, takes the credit, puts a story in the boss's ear, lets another man carry the
// blame, sets two men at each other, or makes a telephone call. None of it needs hatred, which is what everything in mind.ts
// runs on, and none of it is violence: the memories written here are slights and esteem, so the murder numbers do not move.
// What it earns him is read where seats are filled (`trickScore` and `harmless` in outfits.ts). Any of it can come out, and a
// man who has been caught is known for it. When it is done to the player, it comes as a letter (schemerletters.ts).
import type { Outfit, Person, PloyKind, World } from './types';
import { liveOutfits } from './family';
import { jail } from './prison';
import { isPicked } from './crews';
import { Cap, first, he, He, him, his, nm } from './text';
import { TRAITS } from './data/traits';
import { chron, ensureIndex, getRel, has, hatred, isAlive, isInside, loyalty, P, recompute, remember, skill, type Ctx } from './world';

const YEAR = 365;
const VALUE: Record<string, number> = { boss: 6, underboss: 5, consigliere: 4, capo: 3, soldier: 2, associate: 1, none: 0 };
/** How long a trick goes on paying, and how long a man is watched after one comes out. */
const PAYS = 4 * YEAR, WATCHED = 4 * YEAR;
/** Set by schemerletters.ts, which needs the letters. */
export const slyHooks: { raise?: (c: Ctx, kind: string, ctx: Record<string, number | string>) => void } = {};

/** How far a man goes behind other men's backs: 3 and over is a schemer. A two-faced man always is. */
export function slyness(p: Person): number {
  let n = 0;
  if (has(p, 'twofaced')) n += 3.5;
  if (has(p, 'coward')) n += 2;
  if (has(p, 'envious')) n += 1.5;
  if (has(p, 'ambitious')) n += 1;
  if (has(p, 'smooth')) n += 1;
  if (has(p, 'content')) n -= 2;
  for (const t of ['patient', 'greedy', 'climber', 'paranoid']) if (has(p, t)) n += 0.5;
  const cun = skill(p, 'cunning');
  if (cun >= 10) n += 1;
  if (cun >= 13) n += 1;
  if (p.ambition.kind === 'rise' || p.ambition.kind === 'chair') n += 1;
  if (has(p, 'standup')) n -= 3;
  if (has(p, 'humble')) n -= 1;
  if (has(p, 'hotblooded')) n -= 1.5;
  return n;
}
export const isSchemer = (p: Person) => slyness(p) >= 3;
/** The last time one of his tricks came out, if men still remember it. */
export const caughtOut = (w: World, p: Person): boolean => !!p.ploys?.some((x) => x.out !== undefined && w.day - x.out < WATCHED);

/** What his tricks are worth when a seat is given out. */
export function trickScore(w: World, p: Person): number {
  if (!p.ploys) return 0;
  let n = 0;
  for (const x of p.ploys) if (x.out !== undefined) { if (w.day - x.out < WATCHED) n -= 8; } else if (w.day - x.day < PAYS) n += 2;
  return Math.max(-16, Math.min(9, n));
}

/** The man nobody is afraid of. When two strong men are close to a chair and neither will sit under the other, it can go to him. */
export function harmless(w: World, field: Person[], a: Person, b: Person): Person | undefined {
  return field.filter((p) => p.id !== a.id && p.id !== b.id && p.id !== w.player.charId && (has(p, 'coward') || has(p, 'twofaced')) && isSchemer(p) && !caughtOut(w, p) && !isInside(w, p) && hatred(w, a.id, p.id) < 20 && hatred(w, b.id, p.id) < 20)
    .sort((x, y) => slyness(y) + y.standing / 20 - slyness(x) - x.standing / 20)[0];
}

const bossOf = (w: World, o: Outfit) => P(w, o.boss);
const up = (p: Person, n: number) => { p.standing = Math.max(0, Math.min(100, p.standing + n)); };

/** Put it on his record. */
export function did(w: World, p: Person, k: PloyKind, t: number) {
  (p.ploys ??= []).push({ k, t, day: w.day });
  if (p.ploys.length > 8) p.ploys.shift();
  w.metrics.ploys = (w.metrics.ploys ?? 0) + 1;
}

/** It comes out. He loses some of what he had, and everybody in the outfit knows what he is. */
export function caught(c: Ctx, o: Outfit, p: Person, victim: Person | undefined, tell = true) {
  const { w, rng } = c, x = p.ploys?.[p.ploys.length - 1], b = bossOf(w, o);
  if (!x || x.out !== undefined) return;
  const first1 = !p.ploys!.some((y) => y.out !== undefined);
  x.out = w.day;
  // the first time, everybody who knows him sees him as he is, and thinks again
  if (first1) for (const t of p.traits) {
    const s = TRAITS[t]?.seen;
    if (!s || (t !== 'twofaced' && t !== 'coward')) continue;
    for (const id of ensureIndex(w).relsBy.get(p.id) ?? []) {
      const r = getRel(w, id, p.id);
      if (!r) continue;
      r.base.affection += s.affection ?? 0; r.base.respect += s.respect ?? 0; r.base.trust += s.trust ?? 0;
      recompute(r);
    }
  }
  up(p, -7);
  p.rep.honour = Math.max(-100, p.rep.honour - 6);
  if (b && isAlive(b) && b.id !== p.id) remember(w, b.id, p.id, { kind: 'slight', act: 'caught_lying', w: 9 });
  w.metrics.ploysOut = (w.metrics.ploysOut ?? 0) + 1;
  if (!tell) return;
  const V = victim ? nm(victim) : 'another man';
  chron(w, {
    kind: 'sly', people: [p.id, ...(victim ? [victim.id] : [])], houses: [p.houseId], weight: 1, public: false, outfit: o.id,
    text: rng.pick([
      `${nm(p)} told three people the same story about ${V}, and told it three ways. They compared. ${He(p)} has been eating by ${him(p)}self since Thursday.`,
      `It came back to ${nm(p)}, the business about ${V}. A bartender repeated it in ${his(p)} own words, with ${his(p)} own hands.`,
      `${nm(p)} swore on ${his(p)} mother that ${he(p)} never said it about ${V}. ${Cap(his(p))} mother was in the next room, and came out.`,
    ]),
  });
}

/** Whoever stands between him and the next step: the best placed man of his own rank, or the holder of the seat above. */
function inTheWay(c: Ctx, p: Person, m: Person[]): Person | undefined {
  const { w, rng } = c, v = VALUE[p.rank];
  const open = m.filter((q) => q.id !== p.id && q.rank !== 'boss' && q.houseId !== p.houseId && !isInside(w, q) && !p.friends?.includes(q.id) && (VALUE[q.rank] === v || (p.rank !== 'soldier' && p.rank !== 'associate' && VALUE[q.rank] === v + 1)));
  if (!open.length) return undefined;
  return rng.weighted(open, (q) => Math.max(1, 12 + q.standing - p.standing) * (isPicked(w, q) ? 1.3 : 1));
}

/** Which trick: a coward lets another man carry the blame, and it takes a cold one to pick up a telephone. */
function choose(c: Ctx, p: Person, t: Person | undefined, m: Person[]): PloyKind {
  const { w, rng } = c, cun = skill(p, 'cunning'), s = slyness(p);
  const opts: [PloyKind, number][] = [
    ['flatter', 2.5 + (has(p, 'coward') ? 2 : 0) + (has(p, 'smooth') ? 3 : 0)],
    ['credit', t ? 2 + (has(p, 'ambitious') ? 1.5 : 0) : 0],
    ['whisper', t ? 1.5 + (has(p, 'twofaced') ? 1.5 : 0) + (has(p, 'envious') ? 2 : 0) + cun / 12 : 0],
    ['blame', t ? 0.8 + (has(p, 'coward') ? 3 : 0) : 0],
    ['setup', t && cun >= 9 && m.length >= 8 ? 1 : 0],
    ['police', t && t.id !== w.player.charId && t.rank !== 'associate' && s >= 4.5 && cun >= 10 && !has(p, 'oldschool') ? 0.22 : 0],
  ];
  return rng.weighted(opts, (x) => x[1])![0];
}

/** The chance a trick is traced to him: the other man's eyes against his own mouth. */
export const traceOdds = (w: World, p: Person, t: Person | undefined) =>
  Math.max(0.05, Math.min(0.55, 0.16 + ((t ? skill(t, 'cunning') : 7) - skill(p, 'cunning')) * 0.012 - (skill(p, 'discretion') - 7) * 0.01 + (caughtOut(w, p) ? 0.15 : 0) - (has(p, 'smooth') ? 0.05 : 0)));

/** He does it. `onMe` is what a letter to the player starts with. */
function pull(c: Ctx, o: Outfit, p: Person, m: Person[]) {
  const { w, rng } = c, b = bossOf(w, o), pl = w.player.charId;
  const t = inTheWay(c, p, m);
  const k = choose(c, p, t, m);
  if (k === 'flatter' || !t) {
    if (!b || b.id === p.id) return;
    did(w, p, 'flatter', b.id);
    if (b.id === pl && !w.player.auto) return;      // the player makes up his own mind about a compliment
    remember(w, b.id, p.id, { kind: 'esteem', act: 'flattered', w: has(p, 'smooth') ? 10 : 7, stack: 700 });
    up(p, 1);
    return;
  }
  // against the player it arrives as a letter, and the player answers it
  if (t.id === pl && !w.player.auto) {
    if ((w.player.cool?.sly ?? 0) > w.day || !b || b.id === pl) return;
    (w.player.cool ??= {}).sly = w.day + 300;
    did(w, p, k === 'credit' ? 'credit' : k === 'blame' ? 'blame' : 'whisper', t.id);
    slyHooks.raise?.(c, k === 'credit' ? 'sly_credit' : 'sly_word', { by: p.id, blame: k === 'blame' ? 1 : 0 });
    return;
  }
  did(w, p, k, t.id);
  const out = rng.chance(traceOdds(w, p, t) * (k === 'police' ? 0.6 : 1));
  const sour = (w1: number) => { if (b && b.id !== t.id && b.id !== p.id && !(b.id === pl && !w.player.auto)) remember(w, b.id, t.id, { kind: 'slight', act: 'heard_worse', w: w1 }); };
  switch (k) {
    case 'credit': up(p, 3); up(t, -2); if (out) remember(w, t.id, p.id, { kind: 'slight', act: 'stole_credit', w: 14 }); break;
    case 'whisper': up(t, -rng.int(3, 6)); sour(9); if (out) remember(w, t.id, p.id, { kind: 'slight', act: 'whispered', w: 18 }); break;
    case 'blame': up(t, -3); up(p, 1); sour(7); if (out) remember(w, t.id, p.id, { kind: 'slight', act: 'blamed_him', w: 18 }); break;
    case 'setup': {
      // the two best placed men in his way are each told what the other one said
      const q = m.filter((x) => x.id !== p.id && x.id !== t.id && x.id !== pl && x.rank === t.rank && x.houseId !== t.houseId && x.houseId !== p.houseId && !t.friends?.includes(x.id)).sort((x, y) => y.standing - x.standing)[0];
      if (q) { remember(w, t.id, q.id, { kind: 'slight', act: 'set_at_odds', w: 12 }); remember(w, q.id, t.id, { kind: 'slight', act: 'set_at_odds', w: 12 }); up(t, -2); up(q, -2); }
      if (out) remember(w, t.id, p.id, { kind: 'slight', act: 'whispered', w: 16 });
      break;
    }
    case 'police':
      w.metrics.ployCalls = (w.metrics.ployCalls ?? 0) + 1;
      jail(c, t, rng.int(1, 3), rng.pick(['receiving stolen goods', 'possession of an unlicensed pistol', 'running a policy bank']));
      chron(w, { kind: 'sly', text: `Two detectives knew which drawer to open at ${nm(t)}'s place, and opened it first. At ${o.name} they are asking who else knew about the drawer.`, people: [t.id], houses: [t.houseId], weight: 2, public: false, outfit: o.id });
      if (out) remember(w, t.id, p.id, { kind: 'betrayal', act: 'framed', w: 24 });
      break;
  }
  if (out) caught(c, o, p, t);
}

/** Monthly: in every outfit, perhaps one of them makes a move. */
export function schemersMonthly(c: Ctx, membersOf: (w: World, o: Outfit) => Person[]) {
  const { w, rng } = c, me = w.people[w.player.charId];
  for (const o of liveOutfits(w)) {
    const all = membersOf(w, o);
    if (all.length < 5) continue;
    const m = all.filter((p) => p.rank !== 'associate');
    const sly = m.filter((p) => p.id !== me?.id && p.rank !== 'boss' && !isInside(w, p) && isSchemer(p));
    if (!sly.length || !rng.chance(Math.min(0.75, 0.2 + sly.length * 0.09))) continue;
    const p = rng.weighted(sly, (x) => slyness(x) * (x.rank === 'soldier' ? 1 : 2) * (caughtOut(w, x) ? 0.3 : 1));
    if (p) pull(c, o, p, m);
  }
  if (!w.player.auto) confide(c, membersOf);
}

/** He comes to the player as a friend, with something another man is supposed to have said. It may even be true. */
function confide(c: Ctx, membersOf: (w: World, o: Outfit) => Person[]) {
  const { w, rng } = c, me = w.people[w.player.charId];
  if (!isAlive(me) || me.outfitId === null || isInside(w, me) || me.away || (w.player.cool?.confide ?? 0) > w.day || !rng.chance(0.07)) return;
  const o = w.outfits[me.outfitId], m = membersOf(w, o).filter((p) => p.id !== me.id && p.rank !== 'associate' && !isInside(w, p));
  // the same friend doesn't come with another one until the first has been forgotten
  const came = (id: number) => `sly:${me.id}:${id}`;
  const by = rng.weighted(m.filter((p) => p.rank !== 'boss' && isSchemer(p) && !caughtOut(w, p) && hatred(w, me.id, p.id) < 25 && w.day - (w.player.marks?.[came(p.id)] ?? -1e9) > 1500), slyness);
  if (!by) return;
  // the man he names is in his own way, or in the player's
  const about = rng.weighted(m.filter((p) => p.id !== by.id && p.rank !== 'boss' && p.houseId !== by.houseId && p.houseId !== me.houseId), (p) => (VALUE[p.rank] >= VALUE[by.rank] ? 3 : 1) * (1 + p.standing / 40));
  if (!about) return;
  (w.player.cool ??= {}).confide = w.day + 420; (w.player.marks ??= {})[came(by.id)] = w.day;
  const so = hatred(w, about.id, me.id) >= 12 || loyalty(w, about.id, me.id) < 0;
  slyHooks.raise?.(c, 'sly_friend', { by: by.id, about: about.id, so: so ? 1 : 0 });
}

/** A seat has gone to a man who worked for it on the quiet. The street says so, without saying how. */
export function roseOn(c: Ctx, o: Outfit, p: Person, seat: string) {
  const { w, rng } = c;
  if (p.id === w.player.charId || !isSchemer(p) || !p.ploys) return;
  const xs = p.ploys.filter((x) => x.out === undefined && w.day - x.day < PAYS);
  if (xs.length < 2) return;
  w.metrics.slyRises = (w.metrics.slyRises ?? 0) + 1;
  const t = xs.filter((x) => x.k !== 'flatter').map((x) => P(w, x.t)).reverse().find((q) => q && q.id !== p.id && isAlive(q) && q.outfitId === o.id && q.id !== w.player.charId);
  const s = seat === 'boss' ? 'the chair' : seat === 'capo' ? 'a crew' : seat === 'underboss' ? 'the second chair' : 'the counsellor\'s chair';
  chron(w, {
    kind: 'sly', weight: 2, public: seat === 'boss' || rng.chance(0.4), outfit: o.id, people: [p.id, ...(t ? [t.id] : [])], houses: [p.houseId],
    head: `How ${first(p)} ${p.last} got ${s}`,
    text: t ? rng.pick([
      `${nm(p)} has ${s} at ${o.name}, and nobody can remember voting for ${him(p)}. ${nm(t)} had it coming, up to about a year ago. Then there were stories about ${nm(t)}, and ${nm(p)} was always so sorry to hear them.`,
      `Ask anybody at ${o.name} what ${nm(p)} has ever done and they look at the ceiling. ${He(p)} has ${s}. ${nm(t)}, who used to be next, was sent a very nice basket of fruit.`,
      `They gave ${nm(p)} ${s}. ${He(p)} has never been seen to hit a man or raise ${his(p)} voice. ${nm(t)} says that is what bothers ${him(t)}.`,
    ]) : rng.pick([
      `${nm(p)} has ${s} at ${o.name}. ${He(p)} laughed at all the right jokes for four years, and held a great many coats.`,
      `They gave ${nm(p)} ${s}. The barber says ${he(p)} practised looking surprised.`,
    ]),
  });
}

/** What men say he did, for his page. Everything once you know him through and through; otherwise only what came out. */
export function ployRows(w: World, p: Person, all: boolean): { day: number; t: number; line: string; out: boolean }[] {
  const you = p.id === w.player.charId;
  const LINE: Record<PloyKind, (t: string) => string> = {
    flatter: (t) => `Told ${t} what ${t === 'you' ? 'you' : 'the man'} wanted to hear.`,
    credit: (t) => `Took the credit for something ${t} did.`,
    whisper: (t) => `Put a story about ${t} in the boss's ear.`,
    blame: (t) => `Let ${t} carry the blame for a mistake of ${his(p)} own.`,
    setup: (t) => `Told ${t} what another man never said.`,
    police: (t) => `Made a telephone call about ${t}.`,
  };
  if (you) return [];
  return (p.ploys ?? []).filter((x) => (all || x.out !== undefined) && w.people[x.t]).slice().reverse()
    .map((x) => ({ day: x.day, t: x.t, line: LINE[x.k](x.t === w.player.charId ? 'you' : nm(w.people[x.t])), out: x.out !== undefined }));
}
