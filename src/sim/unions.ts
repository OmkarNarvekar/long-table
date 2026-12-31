// Marriages between houses in the life, and what they are worth. A union holds two families to each other: it cools the
// grudges between their outfits, makes a war harder to start and easier to stop, and can be asked for men, a word or money.
// It is worn down by every injury between them, and it is worth as much as the smaller of the two men at the head of it.
import { crooked, livingOf } from './livings';
import { YEAR } from './calendar';
import { raise } from './events';
import { grantFavour } from './favours';
import { infl } from './kit';
import { atWar, sitDown, warsOf } from './ops';
import { members } from './outfits';
import { liveOutfits } from './family';
import { first, folk, He, his, nm } from './text';
import type { Outfit, Person, Rank, Union, War, World } from './types';
import { age, bumpGen, chron, feel, forgetHouseMembers, houseMembers, isAlive, isInside, nid, P, remember, type Ctx } from './world';

export const clamp = (n: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, n));
export const era = (w: World, n: number) => Math.max(5, Math.round((n * infl(w)) / 5) * 5);
export const pocket = (w: World, n: number, line: string) => { w.people[w.player.charId].wealth -= n; if (n) (w.ledger ??= []).push({ day: w.day, line, amount: -n }); };
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** What a man's rank makes a marriage worth between two outfits. */
const PULL: Record<Rank, number> = { boss: 1, underboss: 0.75, consigliere: 0.7, capo: 0.55, soldier: 0.3, associate: 0.12, none: 0 };

// ---------------------------------------------------------------- who is married to whom

interface Index { arr: Union[]; n: number; live: Union[]; by: Map<number, Map<number, Union>>; day: number; pairs: Map<number, Map<number, number>> }
const cache = new WeakMap<World, Index>();
/** Call when a union ends or its houses change. A new one is noticed by itself. */
export const touchUnions = (w: World) => { cache.delete(w); };

/** Every marriage between two houses in the life. A world from before this was counted has its couples counted now. */
export function unionsOf(w: World): Union[] {
  if (!w.unions) {
    w.unions = [];
    for (const id in w.people) {
      const m = w.people[id], f = P(w, m.spouse);
      if (m.sex !== 'm' || !isAlive(m) || !isAlive(f) || m.tier !== 'full' || !joins(w, m.houseId, f.birthHouse)) continue;
      w.unions.push({ id: nid(w), m: m.id, f: f.id, a: m.houseId, b: f.birthHouse, day: Math.max(m.born, f.born) + 20 * YEAR, hold: 45, log: [] });
    }
  }
  return w.unions;
}
function joins(w: World, a: number, b: number): boolean {
  const x = w.houses[a], y = w.houses[b];
  return !!x && !!y && a !== b && !x.civilian && !y.civilian && x.extinctDay === undefined && y.extinctDay === undefined;
}
function index(w: World): Index {
  const arr = unionsOf(w);
  let i = cache.get(w);
  if (i && i.arr === arr && i.n === arr.length) return i;
  i = { arr, n: arr.length, live: [], by: new Map(), day: -1, pairs: new Map() };
  const put = (a: number, b: number, u: Union) => {
    let m = i!.by.get(a); if (!m) i!.by.set(a, (m = new Map()));
    const old = m.get(b); if (!old || old.hold < u.hold) m.set(b, u);
  };
  for (const u of arr) if (u.ended === undefined) { i.live.push(u); put(u.a, u.b, u); put(u.b, u.a, u); }
  cache.set(w, i);
  return i;
}
export const liveUnions = (w: World): Union[] => index(w).live;
/** The houses a house is married to: undefined, mostly, which is what keeps the mind quick. */
export const marriedTo = (w: World, house: number): Map<number, Union> | undefined => index(w).by.get(house);
export const unionBetween = (w: World, a: number, b: number): Union | undefined => index(w).by.get(a)?.get(b);

/** The man who counts for most in a house: the one a marriage is really made with. */
export function topMan(w: World, house: number): Person | undefined {
  let best: Person | undefined, v = 0;
  for (const p of houseMembers(w, house)) {
    if (p.outfitId === null || p.rank === 'none') continue;
    const x = PULL[p.rank] + p.standing / 1000;
    if (x > v) { v = x; best = p; }
  }
  return best;
}
/** Who speaks for a house: its top man, or its head when nobody in it is in the life. */
export const speaker = (w: World, house: number): Person | undefined => topMan(w, house) ?? (isAlive(P(w, w.houses[house]?.head)) ? P(w, w.houses[house].head) : houseMembers(w, house)[0]);
export const outfitOfHouse = (w: World, house: number): Outfit | undefined => { const t = topMan(w, house); const o = t && t.outfitId !== null ? w.outfits[t.outfitId] : undefined; return o && !o.dissolved ? o : undefined; };

/** How far a marriage holds two outfits together, 0 to 1. */
export function outfitHold(w: World, a: number, b: number): number {
  const i = index(w);
  if (!i.live.length) return 0;
  if (i.day !== w.day) {
    i.day = w.day; i.pairs = new Map();
    for (const u of i.live) {
      const x = topMan(w, u.a), y = topMan(w, u.b);
      if (!x || !y || x.outfitId === null || y.outfitId === null || x.outfitId === y.outfitId) continue;
      const v = (u.hold / 100) * Math.min(PULL[x.rank], PULL[y.rank]);
      for (const [p, q] of [[x.outfitId, y.outfitId], [y.outfitId, x.outfitId]]) {
        let m = i.pairs.get(p); if (!m) i.pairs.set(p, (m = new Map()));
        m.set(q, Math.max(m.get(q) ?? 0, v));
      }
    }
  }
  return i.pairs.get(a)?.get(b) ?? 0;
}

// ---------------------------------------------------------------- making one, wearing it down

export function noteUnion(c: Ctx, groom: Person, bride: Person, brideHouse: number, extra = 0, pact = false): Union | undefined {
  const { w } = c;
  if (!joins(w, groom.houseId, brideHouse)) return undefined;
  const all = unionsOf(w);
  const had = all.find((u) => u.m === groom.id && u.f === bride.id && u.ended === undefined);
  if (had) return had;
  const x = speaker(w, groom.houseId), y = speaker(w, brideHouse);
  const warm = x && y ? (feel(w, x.id, y.id).affection + feel(w, y.id, x.id).affection) / 10 : 0;
  const u: Union = { id: nid(w), m: groom.id, f: bride.id, a: groom.houseId, b: brideHouse, day: w.day, hold: clamp(52 + warm + extra + (pact ? 8 : 0), 20, 85), pact: pact || undefined, log: [{ day: w.day, text: `${first(groom)} and ${first(bride)} were married.` }] };
  const oa = outfitOfHouse(w, u.a), ob = outfitOfHouse(w, u.b);
  if (oa && ob && oa !== ob) {
    // whatever was owed between them is a good deal harder to collect at a christening
    for (const [p, q] of [[oa, ob], [ob, oa]]) if (p.grudges?.[q.id]) p.grudges[q.id] *= 0.65;
    u.seen = sore(oa, ob);
  }
  all.push(u);
  touchUnions(w);
  return u;
}
const sore = (a: Outfit, b: Outfit) => Math.max(a.grudges?.[b.id] ?? 0, b.grudges?.[a.id] ?? 0);

export function wear(w: World, u: Union, n: number, text?: string) {
  u.hold = clamp(u.hold + n, 0, 100);
  if (text) { u.log.push({ day: w.day, text }); if (u.log.length > 8) u.log.shift(); }
}
export function endUnion(w: World, u: Union, text: string) {
  if (u.ended !== undefined) return;
  wear(w, u, 0, text);
  u.ended = w.day;
  touchUnions(w);
}

/** Which side of it is the player's: his own house, by blood or by the wedding. */
export const mySide = (w: World, u: Union): 'a' | 'b' | undefined => (u.a === w.player.houseId ? 'a' : u.b === w.player.houseId ? 'b' : undefined);
export const theirHouse = (w: World, u: Union): number => (mySide(w, u) === 'a' ? u.b : u.a);
/** The one of the couple who is ours. */
export const ours = (w: World, u: Union): Person => w.people[mySide(w, u) === 'a' ? u.m : u.f];
export const theirsOf = (w: World, u: Union): Person => w.people[mySide(w, u) === 'a' ? u.f : u.m];
export const myUnions = (w: World): Union[] => liveUnions(w).filter((u) => mySide(w, u));
export const holdWord = (n: number): string => (n < 15 ? 'in name only' : n < 35 ? 'strained' : n < 55 ? 'polite' : n < 75 ? 'family' : 'like one house');

const manual = (w: World) => !w.player.auto && isAlive(w.people[w.player.charId]);

/** Every month: marriages settle, are worn by new injuries, ease old ones, and pull at the wars across them. */
export function unionsMonthly(c: Ctx) {
  const { w, rng } = c;
  for (const u of liveUnions(w).slice()) {
    if (u.ended !== undefined) continue;
    const m = w.people[u.m], f = w.people[u.f];
    if (!m || !f) { endUnion(w, u, ''); continue; }
    const kids = m.children.filter((id) => f.children.includes(id) && isAlive(w.people[id])).length;
    const both = isAlive(m) && isAlive(f);
    if (!houseMembers(w, u.a).length || !houseMembers(w, u.b).length) { endUnion(w, u, 'There is nobody left on one side of it.'); continue; }
    if (!both && !u.mourned) mourn(c, u, kids);
    if (u.ended !== undefined) continue;
    if (!both && !kids && !isAlive(m) && !isAlive(f)) { endUnion(w, u, 'It ended with the two of them, and there were no children.'); continue; }
    const rest = (both ? 48 : 24) + Math.min(3, kids) * 8 + (u.pact ? 6 : 0);
    u.hold += clamp((rest - u.hold) * 0.025, -1, 1);
    const oa = outfitOfHouse(w, u.a), ob = outfitOfHouse(w, u.b);
    if (!oa || !ob || oa === ob) { u.seen = undefined; continue; }
    // a new injury between the outfits is an injury to the marriage
    const now = sore(oa, ob);
    if (u.seen !== undefined && now > u.seen + 4) wear(w, u, -Math.min(28, (now - u.seen) * 0.4), now - u.seen >= 20 ? 'There was trouble between the two outfits, and it came home to the kitchen.' : undefined);
    const h = u.hold / 100;
    for (const [p, q] of [[oa, ob], [ob, oa]]) if (p.grudges?.[q.id]) p.grudges[q.id] *= 1 - 0.03 * h;
    u.seen = sore(oa, ob);
    const war = atWar(w, oa.id, ob.id);
    if (war) warAcross(c, u, war, oa, ob);
    if (u.hold < 3) {
      endUnion(w, u, 'The two families stopped pretending.');
      if (mySide(w, u) || m.standing >= 40) chron(w, { kind: 'marriage_end', text: `The ${folk(w.houses[u.a].name)} and the ${folk(w.houses[u.b].name)} are still married, on paper. ${nm(speaker(w, u.b))} sent back the christening spoons.`, people: [m.id, f.id], houses: [u.a, u.b], weight: 2, public: true });
      continue;
    }
    if (mySide(w, u) && manual(w) && !war && w.day - (u.wants ?? u.day) > 540 && u.hold >= 30 && rng.chance(0.045)) theyAsk(c, u);
  }
  // the long list is only kept while somebody might want to read it
  if (w.unions!.length > 160) { w.unions = w.unions!.filter((u) => u.ended === undefined || w.day - u.ended < 20 * YEAR); touchUnions(w); }
}

/** A war with a marriage in the middle of it: once it is a shock, and every month after that it is a reason to stop. */
function warAcross(c: Ctx, u: Union, war: War, oa: Outfit, ob: Outfit) {
  const { w, rng } = c;
  const pl = w.people[w.player.charId];
  const mine = mySide(w, u);
  if (!u.wars?.includes(war.id)) {
    (u.wars ??= []).push(war.id);
    wear(w, u, -18, `${cap(oa.name)} and ${ob.name} went to war.`);
    if (mine && manual(w)) raise(c, 'kin_war', { union: u.id, war: war.id });
    return;
  }
  const months = (w.day - war.started) / 30.44;
  if (months < 3 || !rng.chance((u.hold / 100) * 0.14)) return;
  const playerRuns = [oa, ob].some((o) => o.boss === pl?.id) && !w.player.auto;
  if (playerRuns) { if (!w.pending.some((d) => d.kind === 'sitdown')) raise(c, 'sitdown', { war: war.id }); return; }
  sitDown(c, war, `${nm(w.people[u.f])} had a husband on one side of it and a father's house on the other, and had stopped serving supper to either.`);
}

/** One of the two is dead. What the families do about it. */
function mourn(c: Ctx, u: Union, kids: number) {
  const { w } = c;
  u.mourned = true;
  const m = w.people[u.m], f = w.people[u.f];
  const dead = isAlive(m) ? f : m, left = dead === m ? f : m;
  wear(w, u, kids ? -8 : -22, `${first(dead)} died.`);
  if (!isAlive(left)) return;
  // a man shot is a daughter widowed: her people take it up with whoever they think did it
  const killer = dead.cause === 'murder' ? P(w, dead.killer) : undefined;
  const hers = outfitOfHouse(w, dead === m ? u.b : u.a);
  if (killer && hers && killer.outfitId !== null && killer.outfitId !== hers.id && killer.outfitId !== dead.outfitId) (hers.grudges ??= {})[killer.outfitId] = (hers.grudges[killer.outfitId] ?? 0) + 14 * (u.hold / 100);
  if (mySide(w, u) && manual(w)) raise(c, 'kin_widow', { union: u.id, left: left.id, dead: dead.id });
}

/** A daughter (or a son) of the house comes home for good, and the small children come too. */
export function comeHome(c: Ctx, u: Union) {
  const { w } = c;
  const me = ours(w, u);
  const from = me.houseId;
  me.houseId = me.birthHouse; me.last = w.houses[me.birthHouse].name;
  for (const id of me.children) { const k = w.people[id]; if (isAlive(k) && age(w, k) < 14 && k.houseId === from) k.houseId = me.birthHouse; }
  me.hood = w.people[w.player.charId].hood;
  forgetHouseMembers();
}

/** Killing across a marriage. Called for every murder, with the man the family believes did it. */
export function killedAcross(c: Ctx, actor: Person, target: Person, believed: Person | undefined) {
  const { w } = c;
  if (!liveUnions(w).length) return;
  const by = believed ?? actor;
  const direct = unionBetween(w, by.houseId, target.houseId);
  const pl = w.people[w.player.charId];
  if (direct) {
    wear(w, direct, -45, `${nm(target)} was killed, and it was put down to ${nm(by)}.`);
    if (!mySide(w, direct)) chron(w, { kind: 'kin_blood', text: `${nm(by)} and ${nm(target)} were family by marriage. ${first(w.people[direct.f])} was seen walking home alone from the Mass, on the far side of the street from both houses.`, people: [by.id, target.id, direct.f], houses: [direct.a, direct.b], weight: 2, public: true });
  }
  if (!manual(w) || by.outfitId === target.outfitId) return;
  // the player's own marriages: his house or his outfit on one side of the body, his in-laws on the other
  const u = direct && mySide(w, direct) ? direct : myUnions(w).find((x) => {
    const o = outfitOfHouse(w, theirHouse(w, x));
    return !!o && !!pl && pl.outfitId !== null && ((o.id === target.outfitId && by.outfitId === pl.outfitId) || (o.id === by.outfitId && target.outfitId === pl.outfitId));
  });
  if (!u) return;
  if (!direct) wear(w, u, -10, `${nm(target)} was killed, and it was put down to ${nm(by)}.`);
  const o = outfitOfHouse(w, theirHouse(w, u));
  if (o && pl.outfitId !== null && atWar(w, o.id, pl.outfitId)) return;     // a war explains itself
  const oursDid = by.houseId === pl.houseId || (by.outfitId === pl.outfitId && target.houseId !== pl.houseId);
  raise(c, 'kin_blood', { union: u.id, dead: target.id, by: by.id, side: oursDid ? 'did' : 'lost' });
}

// ---------------------------------------------------------------- asking them for something

export type KinAsk = 'men' | 'word' | 'money';
const ASK_COST: Record<KinAsk, number> = { men: 20, word: 12, money: 12 };
export interface KinAskView { key: KinAsk; label: string; hint: string; enabled: boolean; reason?: string; odds: number }

const myWar = (w: World, not?: number): War | undefined => { const pl = w.people[w.player.charId]; return pl.outfitId === null ? undefined : warsOf(w, pl.outfitId).find((x) => x.a !== not && x.b !== not); };
/** The outfit that is sorest with ours, that is not theirs. */
function sorest(w: World, not: number): Outfit | undefined {
  const pl = w.people[w.player.charId];
  const mine = pl.outfitId !== null ? w.outfits[pl.outfitId] : undefined;
  if (!mine) return undefined;
  const war = myWar(w, not);
  if (war) return w.outfits[war.a === mine.id ? war.b : war.a];
  return liveOutfits(w).filter((o) => o.id !== mine.id && o.id !== not && sore(mine, o) >= 15).sort((a, b) => sore(mine, b) - sore(mine, a))[0];
}
export function kinAsks(w: World, u: Union): KinAskView[] {
  const pl = w.people[w.player.charId];
  const t = speaker(w, theirHouse(w, u)), o = outfitOfHouse(w, theirHouse(w, u));
  if (!t) return [];
  const mine = pl.outfitId;
  const wait = u.asked !== undefined && w.day - u.asked < 150 ? `You asked them for something not long ago. Let it lie till ${Math.ceil((150 - (w.day - u.asked)) / 30.44) <= 1 ? 'next month' : 'the season turns'}.` : undefined;
  const thin = u.hold < 20 ? 'They would not cross the street for you, the way things are.' : undefined;
  const shut = isInside(w, t) ? `${first(t)} is locked up.` : undefined;
  const odds = clamp(0.2 + (u.hold / 100) * 0.7 + feel(w, t.id, pl.id).affection / 300, 0.05, 0.95);
  const war = o ? myWar(w, o.id) : undefined;
  const foe = o ? sorest(w, o.id) : undefined;
  const no = (extra?: string) => wait ?? thin ?? shut ?? extra;
  const v = (key: KinAsk, label: string, hint: string, od: number, bar?: string): KinAskView => ({ key, label, hint, odds: clamp(od, 0.05, 0.97), enabled: !bar, reason: bar });
  const enemy = war ? w.outfits[war.a === mine ? war.b : war.a] : undefined;
  return [
    v('men', 'Ask for men', enemy ? `They fight beside you against ${enemy.name} this month, and ${enemy.name} will hold it against them.` : 'They would fight beside you in a war.', odds + (u.pact ? 0.25 : 0), no(!o || o.id === mine ? 'They have no men but the ones you have.' : !war ? 'You are not in a war.' : atWar(w, o.id, enemy!.id) ? 'They are fighting them already.' : undefined)),
    v('word', 'Ask for a word', foe ? `${first(t)} speaks to ${foe.name} for you. ${war ? 'It may get you a table.' : 'What they hold against you is cut in half.'}` : 'They speak for you to somebody who is sore at you.', odds + 0.1, no(!o || o.id === mine ? 'They sit at the same table you do.' : !foe ? 'Nobody is sore enough at you to need it.' : undefined)),
    v('money', 'Ask for money', `About $${loan(w, t).toLocaleString()}. You will owe them for it.`, odds, no(loan(w, t) < era(w, 60) ? `${first(t)} has not got it.` : undefined)),
  ];
}
const loan = (w: World, t: Person) => Math.round(Math.min(t.wealth * 0.3, era(w, 1500)) / 10) * 10;

/** Ask. It costs some of what is between you, more of it if they come through. */
export function askKin(c: Ctx, id: number, what: KinAsk): string {
  const { w, rng } = c;
  const u = myUnions(w).find((x) => x.id === id);
  const a = u && kinAsks(w, u).find((x) => x.key === what);
  if (!u || !a) return 'Not possible.';
  if (!a.enabled) return a.reason ?? 'Not possible.';
  const pl = w.people[w.player.charId], t = speaker(w, theirHouse(w, u))!, o = outfitOfHouse(w, theirHouse(w, u));
  u.asked = w.day;
  if (!rng.chance(a.odds)) {
    wear(w, u, -5, `You asked for ${what === 'men' ? 'men' : what === 'word' ? 'a word' : 'money'}, and were told no.`);
    remember(w, pl.id, t.id, { kind: 'slight', act: 'kin_refused', w: 6 });
    return `${nm(t)} poured you a glass, asked after your mother, and talked about ${his(t)} knees for forty minutes. You were back in the car before you understood that the answer was no.`;
  }
  wear(w, u, -ASK_COST[what], `They came through for you${what === 'men' ? ' with men' : what === 'word' ? ' with a word' : ' with money'}.`);
  remember(w, pl.id, t.id, { kind: 'debt', act: 'kin_came', w: 14 });
  if (what === 'men' && o) {
    const war = myWar(w, o.id)!;
    const side = war.a === pl.outfitId ? 1 : -1, foe = w.outfits[side === 1 ? war.b : war.a];
    for (const f of war.fronts ?? []) if (f.ended === undefined) f.push = (f.push ?? 0) + side * 20;
    (foe.grudges ??= {})[o.id] = (foe.grudges[o.id] ?? 0) + 22;
    (war.diary ??= []).push({ day: w.day, text: `Men from ${o.name} were seen standing with yours.` });
    return `${nm(t)} sent two cars and a cousin who doesn't blink. They are on your corners by dark, eating your sandwiches, and ${foe.name} knows whose men they are.`;
  }
  if (what === 'word' && o) {
    const foe = sorest(w, o.id)!, mine = w.outfits[pl.outfitId!];
    const war = atWar(w, foe.id, mine.id);
    for (const [p, q] of [[foe, mine], [mine, foe]]) if (p.grudges?.[q.id]) p.grudges[q.id] *= 0.5;
    if (war) {
      if (mine.boss === pl.id) raise(c, 'sitdown', { war: war.id }); else if (rng.chance(0.5)) { sitDown(c, war, `${nm(t)} carried the message.`); return `${nm(t)} drove over there ${his(t)} own self, in the good coat. By the end of the week the two bosses had sat down.`; }
      return `${nm(t)} went to see ${foe.name} with a box of pastry and came back without it. They will sit down, if your side will.`;
    }
    return `${nm(t)} had lunch with somebody from ${foe.name} and told them you were family. They said family was a big word. They also paid for the lunch.`;
  }
  const n = loan(w, t);
  t.wealth -= n; pl.wealth += n;
  (w.ledger ??= []).push({ day: w.day, line: `from ${nm(t)}, who is family`, amount: n });
  grantFavour(c, t, pl, 'large', `lent him $${n.toLocaleString()} and wouldn't hear of a paper`);
  return `${nm(t)} counted out $${n.toLocaleString()} on the kitchen table and wouldn't hear of a paper. ${He(t)} did write it on the calendar, though. You saw ${his(t)} hand move.`;
}

/** They want something. It is their turn. */
function theyAsk(c: Ctx, u: Union) {
  const { w } = c;
  const t = speaker(w, theirHouse(w, u)), o = outfitOfHouse(w, theirHouse(w, u));
  const pl = w.people[w.player.charId];
  if (!t || isInside(w, t) || isInside(w, pl)) return;
  u.wants = w.day;
  const war = o && o.id !== pl.outfitId ? warsOf(w, o.id).find((x) => x.a !== pl.outfitId && x.b !== pl.outfitId) : undefined;
  raise(c, 'kin_asks', { union: u.id, from: t.id, what: war && pl.outfitId !== null && pl.rank !== 'associate' ? 'men' : 'money', war: war?.id ?? -1, cost: era(w, 220) });
}

// ---------------------------------------------------------------- the marriage at the end of a war

/** At the table, somebody mentions a daughter. Returns the line for the terms, if there is to be a wedding. */
export function treatyPair(w: World, a: Outfit, b: Outfit): [Person, Person] | undefined {
  const free = (o: Outfit, sex: 'm' | 'f'): Person[] => {
    const out: Person[] = [];
    for (const boss of members(w, o).filter((x) => x.rank === 'boss' || x.rank === 'underboss')) {
      if (sex === 'm' && age(w, boss) <= 40) out.push(boss);
      for (const id of boss.children) out.push(w.people[id]);
    }
    return out.filter((p) => isAlive(p) && p.sex === sex && !isAlive(P(w, p.spouse)) && age(w, p) >= 18 && age(w, p) <= 38 && !isInside(w, p) && !promised(w, p.id));
  };
  for (const [x, y] of [[a, b], [b, a]]) for (const g of free(x, 'm')) for (const f of free(y, 'f')) if (g.houseId !== f.houseId && Math.abs(age(w, g) - age(w, f)) <= 15) return [g, f];
  return undefined;
}
export const promised = (w: World, id: number): boolean => !!w.matches?.some((x) => x.mine === id || x.other === id);

/** When a man leaves the life because his family put him out of it. */
export function putOut(c: Ctx, x: Person) {
  x.outfitId = null; x.rank = 'none'; x.capo = undefined; x.faction = undefined; x.pledge = undefined; x.sponsor = undefined;
  if (crooked(x.role)) x.role = livingOf(c, x);
  for (const v of c.w.venues) if (v.manager === x.id) v.manager = undefined;
  bumpGen(c.w);
}

export { cap };
