// Friends and rivals: two explicit, limited statuses between men, kept on the men themselves (`friends`, `rivals`).
// Liking and hatred are feelings; a tie is a thing that was formed (an offer and an answer, or a quarrel that was named),
// that has a number of places (four friends, two rivals), that can break, and that changes what the two of them do.
// Everything here is kept off the violence of the city: forming a tie writes a small warm memory at most, and
// a rivalry writes none. Friends cannot be plotted against; rivals will not work together.
import type { Person, World } from './types';
import { age, chron, closeKin, ensureIndex, getRel, hatred, isAlive, isJailed, P, remember, type Ctx } from './world';
import { first, nm } from './text';

export const MAX_FRIENDS = 4;
export const MAX_RIVALS = 2;
export type TieKind = 'friend' | 'rival';

/** Bound at startup (wire.ts): raising a letter needs the event system, which needs this file's neighbours. */
export const tieHooks: { raise?: (c: Ctx, kind: string, ctx: Record<string, string | number>) => void } = {};

const list = (p: Person, k: TieKind) => (k === 'friend' ? p.friends : p.rivals) ?? [];

export function tieOf(w: World, a: number, b: number): TieKind | undefined {
  const pa = w.people[a];
  if (!pa) return undefined;
  if (pa.friends?.includes(b)) return 'friend';
  if (pa.rivals?.includes(b)) return 'rival';
  return undefined;
}
export const isFriend = (w: World, a: number, b: number) => !!w.people[a]?.friends?.includes(b);
export const isRival = (w: World, a: number, b: number) => !!w.people[a]?.rivals?.includes(b);
export const friendsOf = (w: World, p: Person): Person[] => (p.friends ?? []).map((id) => P(w, id)).filter((q): q is Person => !!q && isAlive(q));
export const rivalsOf = (w: World, p: Person): Person[] => (p.rivals ?? []).map((id) => P(w, id)).filter((q): q is Person => !!q && isAlive(q));

function link(w: World, a: number, b: number, k: TieKind) {
  for (const [x, y] of [[a, b], [b, a]]) {
    const p = w.people[x];
    if (!p) continue;
    const key = k === 'friend' ? 'friends' : 'rivals';
    const l = (p[key] ??= []);
    if (!l.includes(y)) l.push(y);
  }
}
function unlink(w: World, a: number, b: number, k: TieKind) {
  for (const [x, y] of [[a, b], [b, a]]) {
    const p = w.people[x];
    if (!p) continue;
    const key = k === 'friend' ? 'friends' : 'rivals';
    if (p[key]) { p[key] = p[key]!.filter((id) => id !== y); if (!p[key]!.length) delete p[key]; }
  }
}

/** Two men who start the game as friends (the boys from the stoop). No letter, no memory: it is simply true. */
export function seedFriends(w: World, a: Person, b: Person) { link(w, a.id, b.id, 'friend'); }

// ---------------------------------------------------------------- shared history

/** What two men have been through: jobs together (for the player), warm memories, the same crew. Four is a history. */
export function history(w: World, a: number, b: number): number {
  let n = 0;
  const pl = w.player.charId;
  if (a === pl || b === pl) n += Math.min(4, w.player.set?.[a === pl ? b : a] ?? 0);
  for (const [x, y] of [[a, b], [b, a]]) {
    const r = getRel(w, x, y);
    if (!r) continue;
    let m = 0;
    for (const mem of r.mems) if ((mem.kind === 'bond' || mem.kind === 'debt') && mem.act !== 'stood_with') m += mem.act === 'grew_up_together' ? 3 : 1;
    n += Math.min(3, m);
  }
  const A = w.people[a], B = w.people[b];
  if (A && B && A.capo !== undefined && A.capo === B.capo) n += 1;
  return n;
}
const NEED_HISTORY = 4;

// ---------------------------------------------------------------- who may be friends, who may be rivals

const kinOf = (w: World, a: Person, b: Person) => a.houseId === b.houseId || closeKin(w, a).some((k) => k.id === b.id);
const usable = (w: World, p: Person | undefined): p is Person => !!p && isAlive(p) && p.tier === 'full' && age(w, p) >= 15 && !isJailed(w, p);

/** Why these two cannot be friends yet, or undefined if they can. `relax` takes the history away (a story has just given it). */
export function friendBar(w: World, a: Person, b: Person, relax = false): string | undefined {
  if (!usable(w, a) || !usable(w, b) || a.id === b.id) return 'Not now.';
  if (isFriend(w, a.id, b.id)) return 'Already friends.';
  if (kinOf(w, a, b)) return 'Family is family. A friend is somebody you chose.';
  if ((a.friends?.length ?? 0) >= MAX_FRIENDS) return `${a.id === w.player.charId ? 'You have' : `${first(a)} has`} as many friends as a man can keep.`;
  if ((b.friends?.length ?? 0) >= MAX_FRIENDS) return `${first(b)} has as many friends as a man can keep.`;
  const ab = getRel(w, a.id, b.id), ba = getRel(w, b.id, a.id);
  if (!ab || !ba) return 'You do not know each other well enough.';
  if (ab.f.affection < 35 || ba.f.affection < 35) return 'The liking is not there on both sides yet.';
  if (ab.f.trust < 15 || ba.f.trust < 15) return 'Trust has not been earned on both sides.';
  if (hatred(w, a.id, b.id) >= 8 || hatred(w, b.id, a.id) >= 8) return 'There is something between them still.';
  if (isRival(w, a.id, b.id)) return 'They are rivals.';
  if (!relax && history(w, a.id, b.id) < NEED_HISTORY) return 'You have not been through enough together yet.';
  return undefined;
}

export function rivalBar(w: World, a: Person, b: Person): string | undefined {
  if (!usable(w, a) || !usable(w, b) || a.id === b.id) return 'Not now.';
  if (isRival(w, a.id, b.id)) return 'Already rivals.';
  if ((a.rivals?.length ?? 0) >= MAX_RIVALS || (b.rivals?.length ?? 0) >= MAX_RIVALS) return 'Enough rivals.';
  if (isFriend(w, a.id, b.id)) return 'Friends.';
  if (kinOf(w, a, b)) return 'Family.';
  return undefined;
}

/** Rivals compete for the same thing: the same outfit, or the same ground and the same weight. */
function contest(w: World, a: Person, b: Person): boolean {
  if (a.outfitId !== null && a.outfitId === b.outfitId) return true;
  return a.hood === b.hood && Math.abs(a.standing - b.standing) < 25;
}

// ---------------------------------------------------------------- forming and breaking

const mine = (w: World, a: Person, b: Person) => a.id === w.player.charId || b.id === w.player.charId;

export function makeFriends(c: Ctx, a: Person, b: Person): void {
  const { w } = c;
  link(w, a.id, b.id, 'friend');
  remember(w, a.id, b.id, { kind: 'bond', act: 'stood_with', w: 14 });
  remember(w, b.id, a.id, { kind: 'bond', act: 'stood_with', w: 14 });
  if (mine(w, a, b)) {
    const o = a.id === w.player.charId ? b : a;
    chron(w, { kind: 'tie', text: `${nm(o)} and ${nm(w.people[w.player.charId])} are friends now, and it is understood.`, people: [a.id, b.id], houses: [a.houseId, b.houseId], weight: 1, public: false });
  }
}

export function breakFriends(c: Ctx, a: Person, b: Person, why: string): void {
  const { w } = c;
  if (!isFriend(w, a.id, b.id)) return;
  unlink(w, a.id, b.id, 'friend');
  remember(w, a.id, b.id, { kind: 'slight', act: 'fell_out', w: 7 });
  remember(w, b.id, a.id, { kind: 'slight', act: 'fell_out', w: 7 });
  if (mine(w, a, b)) {
    const o = a.id === w.player.charId ? b : a;
    chron(w, { kind: 'tie', text: `${nm(o)} and ${nm(w.people[w.player.charId])} are not friends any more. ${why}`, people: [a.id, b.id], houses: [a.houseId, b.houseId], weight: 1, public: false });
    tieHooks.raise?.(c, 'tie_news', { who: o.id, what: 'broken', why });
  }
}

export function nameRivals(c: Ctx, a: Person, b: Person): void {
  const { w } = c;
  if (rivalBar(w, a, b)) return;
  link(w, a.id, b.id, 'rival');
  if (mine(w, a, b)) {
    const o = a.id === w.player.charId ? b : a;
    chron(w, { kind: 'tie', text: `It is understood in the outfit that ${nm(o)} and ${nm(w.people[w.player.charId])} are rivals.`, people: [a.id, b.id], houses: [a.houseId, b.houseId], weight: 1, public: false });
    tieHooks.raise?.(c, 'tie_news', { who: o.id, what: 'rival', why: '' });
  }
}

export function endRivals(c: Ctx, a: Person, b: Person): void {
  unlink(c.w, a.id, b.id, 'rival');
}

/** A story has warmed two men up: if they can be friends, they are, or (for the player) it is offered. */
export function considerFriends(c: Ctx, a: Person, b: Person): void {
  const { w } = c;
  if (friendBar(w, a, b, true)) return;
  if (mine(w, a, b)) offerFriendship(c, a.id === w.player.charId ? b : a);
  else makeFriends(c, a, b);
}

/** The other man offers the player his hand, once in a long while for each. */
export function offerFriendship(c: Ctx, other: Person): void {
  const { w } = c;
  const key = `tie:${other.id}`;
  if ((w.player.cool?.[key] ?? 0) > w.day) return;
  (w.player.cool ??= {})[key] = w.day + 540;
  tieHooks.raise?.(c, 'tie_offer', { who: other.id });
}

/** A story has turned two men into rivals. */
export function considerRivals(c: Ctx, a: Person, b: Person): void { nameRivals(c, a, b); }

// ---------------------------------------------------------------- the month

/** Every month an eighth of the men have their ties looked at; the player's own are looked at every month. */
export function tiesMonthly(c: Ctx, month: number): void {
  const { w, rng } = c;
  const idx = ensureIndex(w);
  const pid = w.player.charId;
  for (const id of idx.full) {
    const p = w.people[id];
    if (!p || p.died !== undefined) continue;
    // upkeep: friends who see each other stay friends; friends who drift or fall out do not
    if (p.friends?.length) for (const fid of p.friends.slice()) {
      const q = w.people[fid];
      if (!q) { unlink(w, id, fid, 'friend'); continue; }
      if (id > fid && w.people[fid]?.friends?.includes(id)) continue;   // each pair once
      if (!isAlive(q)) {
        unlink(w, id, fid, 'friend');
        if (id === pid || fid === pid) tieHooks.raise?.(c, 'tie_news', { who: id === pid ? fid : id, what: 'died', why: '' });
        continue;
      }
      if (p.hood === q.hood || (p.outfitId !== null && p.outfitId === q.outfitId)) {
        remember(w, id, fid, { kind: 'bond', act: 'stood_with', w: 3, stack: 120 });
        remember(w, fid, id, { kind: 'bond', act: 'stood_with', w: 3, stack: 120 });
      }
      const ab = getRel(w, id, fid), ba = getRel(w, fid, id);
      const sour = !ab || !ba || ab.f.affection < 8 || ba.f.affection < 8 || ab.f.trust < 0 || ba.f.trust < 0 || hatred(w, id, fid) >= 15 || hatred(w, fid, id) >= 15;
      if (sour) breakFriends(c, p, q, hatred(w, id, fid) >= 15 || hatred(w, fid, id) >= 15 ? 'Something was done, and neither of them will say it first.' : 'They drifted, and then they stopped trying.');
    }
    if (p.rivals?.length) for (const rid of p.rivals.slice()) {
      const q = w.people[rid];
      if (id > rid && q?.rivals?.includes(id)) continue;
      if (!q || !isAlive(q)) { unlink(w, id, rid, 'rival'); continue; }
      if (hatred(w, id, rid) < 15 && hatred(w, rid, id) < 15 && !contest(w, p, q)) unlink(w, id, rid, 'rival');
    }
    // formation: the player's circle every month, everyone else on a rotation
    if (id !== pid && (id + month) % 8 !== 0) continue;
    const rs = idx.relsBy.get(id);
    if (!rs || !usable(w, p)) continue;
    let did = false;
    for (const qid of rs) {
      if (did) break;
      const q = w.people[qid];
      if (!q || !idx.full.has(qid) || !isAlive(q)) continue;
      const r = getRel(w, id, qid)!;
      const ok = id === pid || qid === pid || id < qid;
      if (r.f.affection >= 35 && r.f.trust >= 15 && (p.friends?.length ?? 0) < MAX_FRIENDS && ok) {
        if (!friendBar(w, p, q) && rng.chance(mine(w, p, q) ? 0.35 : 0.12)) {
          if (mine(w, p, q)) offerFriendship(c, id === pid ? q : p);
          else makeFriends(c, p, q);
          did = true;
        }
      } else if (r.f.affection < 5 && hatred(w, id, qid) >= 45 && hatred(w, qid, id) >= 25 && (p.rivals?.length ?? 0) < MAX_RIVALS && contest(w, p, q) && ok) {
        if (!rivalBar(w, p, q) && rng.chance(0.2)) { nameRivals(c, p, q); did = true; }
      }
    }
  }
}
