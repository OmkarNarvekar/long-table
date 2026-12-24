// Who comes, where they stand, and what the player can see of it from across the room. The groups are true: two men with
// something between them keep the width of the room apart, or do not; two who are in something together are in a corner; and
// somebody who has been waiting for the player keeps nearly catching his eye.
import type { Person, Room, World } from '../types';
import { YEAR } from '../calendar';
import { age, ensureIndex, has, hatred, houseMembers, isAlive, isAway, isInside, isLawman, loyalty, P, skill, type Ctx } from '../world';
import { members, rankValue } from '../outfits';
import { atWar } from '../ops';
import { isFriend } from '../ties';
import { isOwn } from '../crews';
import { first, He, he, him, his, nm } from '../text';
import { secretPhrase } from '../player';
import { luck, WANTS } from '../talk/kit';
import { circleOf, knowsWant, learnWant, outfitFor } from '../talk/wants';
import { knowsPlot, learnPlot, learnSecret, schemeWords, toldOf, worstEnemy } from '../talk/tells';
import { fresh, hostOf, likes, ROOMS, sorePair, take, tell, there } from './kit';

const TOP = new Set(['boss', 'underboss', 'consigliere', 'capo']);

/** Could he be there at all? */
export const canCome = (w: World, x: Person | undefined): x is Person => isAlive(x) && !isInside(w, x) && !isAway(w, x) && !((x.hiding ?? 0) > w.day) && age(w, x) >= 15;

/** Everybody who might come to it, the likeliest and the ones who matter most to the player first. */
export function mightCome(w: World, me: Person, r: Pick<Room, 'kind' | 'host' | 'about'>): Person[] {
  const host = P(w, r.host), n = new Map<number, number>();
  const o = host ? outfitFor(w, host) : undefined, mine = outfitFor(w, me);
  const add = (x: Person | undefined, v: number) => {
    if (!canCome(w, x) || x.id === me.id || (r.kind === 'wake' && r.about.includes(x.id))) return;
    n.set(x.id, Math.max(n.get(x.id) ?? 0, v) + (n.has(x.id) ? 0.8 : 0));
  };
  add(host, 99);
  for (const id of r.about) add(P(w, id), 60);
  const houses = new Set([host?.houseId, ...r.about.map((id) => P(w, id)?.houseId), ...r.about.map((id) => P(w, id)?.birthHouse)]);
  for (const h of houses) if (h !== undefined) { const hd = P(w, w.houses[h]?.head); add(hd, 7); for (const q of houseMembers(w, h)) if (age(w, q) >= 16) add(q, 3.2); }
  if (host) { add(P(w, host.spouse), 8); }
  for (const z of new Set([o, mine])) if (z && !z.dissolved) for (const q of members(w, z)) add(q, (z === o ? 1.4 : 0) + (q.rank === 'boss' ? 5.5 : q.rank === 'underboss' || q.rank === 'consigliere' ? 4 : q.rank === 'capo' ? 3.4 : 0.8));
  for (const q of circleOf(w, me)) add(q, 2.4 + Number(isFriend(w, me.id, q.id)) * 3 + Number(!!me.rivals?.includes(q.id)) * 3 + Number(q.id === me.capo) * 3 + Number(isOwn(w, q)) * 2 + (q.want ? 1 : 0) + (q.want?.bad ?? 0) * 0.6);
  add(P(w, me.spouse), 9);
  // the heads of other families come to a big man's evening, if there is no war
  if (host && TOP.has(host.rank)) for (const z of Object.values(w.outfits)) if (!z.dissolved && z !== o && (!o || !atWar(w, z.id, o.id))) add(P(w, z.boss), 1.6 + Math.min(1, members(w, z).length * 0.02));
  // and whoever the host cannot stand, if he is of the same table
  if (host) { const e = worstEnemy(w, host, [me.id]); if (e && e.who.outfitId === host.outfitId) add(e.who, 3); }
  const out = [...n].map(([id, v]) => ({ x: w.people[id], v: v + luck(w, w.people[id], `come${r.host}`, 20) * 2.2 })).filter(({ x }) => {
    if (!host || x.id === host.id) return true;
    if (hatred(w, x.id, host.id) >= 40 && x.houseId !== host.houseId) return false;
    const z = outfitFor(w, x);
    return !(z && o && z !== o && atWar(w, z.id, o.id));
  });
  // two who cannot stand each other make an evening; so do two who are in something together
  for (const p of out.slice(0, 40)) for (const q of out.slice(0, 40)) if (p !== q && p.x.houseId !== q.x.houseId && hatred(w, p.x.id, q.x.id) >= 26) p.v += 0.9;
  return out.sort((a, b) => b.v - a.v || a.x.id - b.x.id).map((q) => q.x);
}

/** Who is in the room tonight: about a dozen, not all of them of one house. */
export function choose(w: World, me: Person, r: Pick<Room, 'kind' | 'host' | 'about'>, size: number): Person[] {
  const out: Person[] = [], per = new Map<number, number>();
  for (const x of mightCome(w, me, r)) {
    if (out.length >= size) break;
    const n = per.get(x.houseId) ?? 0, keep = x.id === r.host || r.about.includes(x.id) || x.id === me.spouse;
    if (!keep && n >= (x.houseId === me.houseId ? 2 : 3)) continue;
    per.set(x.houseId, n + 1); out.push(x);
  }
  return out;
}

/** Find him a place to stand: his own sort, somebody he likes, and as far as he can get from somebody he does not. */
export function stand(c: Ctx, r: Room, x: Person) {
  const { w, rng } = c, d = ROOMS[r.kind], host = hostOf(w, r), a = age(w, x);
  if (x.id === r.host) return d.host;
  if (r.about.includes(x.id) && r.kind !== 'wake') return r.kind === 'wedding' ? (rng.chance(0.6) ? 'floor' : 'top') : d.host;
  const s: Record<string, number> = {};
  for (const q of d.spots) s[q.key] = 1 + rng.next() * 1.6;
  const up = (k: string, n: number) => { if (s[k] !== undefined) s[k] += n; };
  if (host && x.houseId === host.houseId) { up(d.host, 1.6); up('kitchen', x.sex === 'f' ? 1 : 0.2); }
  if (TOP.has(x.rank)) { up(d.host, 1.4); up('yard', 1); up('study', 1.6); up('back', 1); up('cards', 0.8); }
  if (a < 27) { up('floor', 1.6); up('wheel', 1.4); up('stairs', 1); up('piano', 0.8); up('steps', 0.6); }
  if (a >= 60) { up('band', 0.8); up('rows', 1); up('church', 1); up('front', 0.8); up('tables', 0.8); }
  if (has(x, 'drinker')) up('bar', 2);
  if (has(x, 'gambler')) { up('wheel', 1.6); up('cards', 2); }
  if (has(x, 'lonewolf') || has(x, 'paranoid')) { up('yard', 0.8); up('steps', 1.2); up('corner', 1.4); up('stairs', 0.8); }
  if (has(x, 'devout')) { up('church', 1.4); up('front', 1); }
  if (isLawman(w, x)) up('corner', 1.6);
  for (const y of there(w, r)) {
    const at = r.guests.find((g) => g.id === y.id)!.spot;
    if (y.id === x.id) continue;
    if (isFriend(w, x.id, y.id) || likes(w, x, y) >= 32) up(at, 1.5);
    if (x.spouse === y.id) up(at, 0.9);
    if (together(w, x, y)) up(at, 1.9);
    if (hatred(w, x.id, y.id) >= 22) up(at, rng.chance(0.3) ? 1.2 : -2.2);
  }
  // nobody stands four deep
  for (const q of d.spots) up(q.key, -0.75 * Math.max(0, there(w, r, q.key).length - 1));
  return d.spots.map((q) => q.key).sort((p, q) => s[q] - s[p])[0];
}

/** In something together that the two of them would not want asked about: a plot, or a crowd inside the outfit. */
export function together(w: World, a: Person, b: Person): { kind: 'plot'; id: number } | { kind: 'crowd'; id: number } | undefined {
  for (const s of w.schemes) if (!s.done && s.kind !== 'seduce' && ((s.owner === a.id && s.accomplices.includes(b.id)) || (s.owner === b.id && s.accomplices.includes(a.id)))) return { kind: 'plot', id: s.id };
  if (a.outfitId !== null && a.outfitId === b.outfitId) for (const f of w.factions) if (!f.ended && (f.leader === a.id || f.members.includes(a.id)) && (f.leader === b.id || f.members.includes(b.id))) return { kind: 'crowd', id: f.id };
  return undefined;
}

// ---------------------------------------------------------------- what can be seen from across the room

type Two = (a: Person, b: Person) => string;
const SORE: Two[] = [
  (a, b) => `${first(a)} and ${first(b)} are at opposite ends of it, and each of them knows exactly where the other one is.`,
  (a, b) => `${first(b)} is talking. ${first(a)} is looking at the back of ${first(b)}'s neck.`,
  (a, b) => `There's an empty chair between ${first(a)} and ${first(b)}. People go to sit in it and think better of it.`,
  (a, b) => `${first(a)} and ${first(b)} are being very polite to each other.`,
  (a, b) => `${first(a)} moved ${his(a)} glass when ${first(b)} put one down next to it.`,
];
const THICK: Two[] = [
  (a, b) => `${first(a)} has an arm round ${first(b)}'s neck, and is telling ${him(b)} something ${he(b)}'s heard before.`,
  (a, b) => `${first(a)} and ${first(b)} are laughing at something. They stop. They start again.`,
  (a, b) => `${first(a)} is feeding ${first(b)} off ${his(a)} own fork, and being told that it's enough.`,
  (a, b) => `${first(a)} and ${first(b)} have one chair between them and aren't short of chairs.`,
];
const LOW: Two[] = [
  (a, b) => `${first(a)} and ${first(b)} stopped talking when the waiter came, and waited until he'd gone.`,
  (a, b) => `${first(a)} and ${first(b)} have their heads together. It isn't about the veal.`,
  (a, b) => `${first(a)} is saying something to ${first(b)} without looking at ${him(b)}.`,
];
const QUIET: Two[] = [
  (a, b) => `${first(a)} is holding ${first(b)}'s arm, just above the elbow, and neither of them has said anything for a while.`,
  (a, b) => `${first(a)} and ${first(b)} were laughing about something, and remembered where they were.`,
  (a, b) => `${first(a)} has fetched ${first(b)} a chair, and ${first(b)} is refusing it, and it has been going on for some time.`,
];
const WED: Two[] = [
  (a, b) => `${first(a)} is picking something off ${first(b)}'s shoulder that may not be there.`,
  (a, b) => `${first(a)} and ${first(b)} came together and haven't spoken since the hats.`,
  (a, b) => `${first(b)} has asked ${first(a)} twice if ${he(a)} wants to go home, and ${first(a)} has said no twice.`,
];
const SOFT: Two[] = [
  (a, b) => `${first(a)} is telling a story with ${his(a)} hands. ${first(b)} is waiting for it to be over.`,
  (a, b) => `${first(a)}, ${first(b)}, and a plate of cookies.`,
  (a, b) => `${first(a)} and ${first(b)} have run out of things to say, and are both looking at the same lamp.`,
  (a, b) => `${first(a)} is explaining something to ${first(b)} on the tablecloth, with salt.`,
  (a, b) => `${first(b)} has got ${first(a)} by the button.`,
];
type One = (a: Person) => string;
const ALONE: One[] = [
  (a) => `${first(a)} is alone with a plate, and isn't sharing it.`,
  (a) => `${first(a)} is holding up the wall.`,
  (a) => `${first(a)} has read the notice about the fire buckets, and is reading it again.`,
  (a) => `${first(a)} is by ${a.sex === 'm' ? 'himself' : 'herself'}, and doesn't look sorry about it.`,
];
const pick = <T,>(w: World, x: Person, salt: string, xs: readonly T[]): T => xs[Math.floor(luck(w, x, salt, 30) * xs.length)];

/** One sentence, or two, about the people standing in one part of the room. */
export function spotLine(w: World, me: Person, r: Room, key: string): string {
  const xs = there(w, r, key), salt = `${key}${r.day}${Math.floor(r.turn / 2)}`;
  if (!xs.length) return r.spot === key ? 'You, and nobody else.' : 'Nobody just now.';
  const out: string[] = [];
  let named: number[] = [];
  const pair = (test: (a: Person, b: Person) => boolean, t: Two[]) => { if (named.length) return; for (const a of xs) for (const b of xs) if (a.id !== b.id && test(a, b)) { out.push(pick(w, a, salt, t)(a, b)); named = [a.id, b.id]; return; } };
  if (xs.length > 1) {
    pair((a, b) => hatred(w, a.id, b.id) >= 24 && a.houseId !== b.houseId, SORE);
    pair((a, b) => !!together(w, a, b) && !xs.some((q) => q.id === me.id), LOW);
    pair((a, b) => a.spouse === b.id, WED);
    pair((a, b) => isFriend(w, a.id, b.id) || (likes(w, a, b) >= 34 && likes(w, b, a) >= 20), r.kind === 'wake' ? QUIET : THICK);
    pair(() => true, SOFT);
  } else {
    const a = xs[0];
    if (has(a, 'drinker')) out.push(`${first(a)} has found out where they keep the bottles.`);
    else if (a.rank === 'boss' || (has(a, 'proud') && rankValue(a.rank) >= 3)) out.push(`${first(a)} hasn't moved in an hour. People go to ${him(a)}.`);
    else out.push(pick(w, a, salt, ALONE)(a));
    named = [a.id];
  }
  const sore = xs.find((x) => hatred(w, x.id, me.id) >= 20), eager = xs.find((x) => x.want && (x.want.bad ?? 0) >= 2 && !knowsWant(w, x) && likes(w, x, me) > 4 && !r.time[x.id]);
  if (sore) out.push(pick(w, sore, salt, [`${first(sore)} has been looking at you since you got your coat off.`, `${first(sore)} saw you, and turned ${his(sore)} chair a few inches.`, `${first(sore)} isn't looking at you, and is taking some trouble over it.`]));
  else if (eager) out.push(pick(w, eager, salt, [`${first(eager)} keeps nearly catching your eye.`, `${first(eager)} started to get up when ${he(eager)} saw you, and sat down again.`]));
  return out.join(' ');
}

/** Stand and watch one part of the room for a while, and see what a man sees who is not talking. */
export function watchSpot(c: Ctx, me: Person, r: Room, key: string) {
  const { w, rng } = c, xs = there(w, r, key), sharp = 0.45 + (skill(me, 'cunning') - 8) * 0.045;
  if (!xs.length) { tell(r, 'You watched a place where nobody was. Somebody came and stood in front of it.'); return; }
  for (const a of xs) for (const b of xs) {
    if (a.id >= b.id) continue;
    const t = together(w, a, b);
    if (!t) continue;
    if (t.kind === 'plot') {
      const s = w.schemes.find((q) => q.id === t.id)!;
      if (knowsPlot(w, s) || s.owner === me.id) continue;
      if (rng.chance(sharp)) { const own = P(w, s.owner)!, you = s.target === me.id; tell(r, `${first(a)} and ${first(b)} talked with their backs to the room, and there was a mirror. You got a name off ${first(b)}'s mouth, and it was ${you ? 'yours' : `${nm(P(w, s.target)!)}'s`}. ${nm(own)} ${schemeWords(w, s, you)}.`); learnPlot(w, s); take(r, `${nm(own)} ${schemeWords(w, s, you)}.`); return; }
      tell(r, `${first(a)} and ${first(b)} are in something together. You could see that much. They'd been careful to come in ten minutes apart, and they'd come in the same taxi.`); toldOf(w, a.id); return;
    }
    const f = w.factions.find((q) => q.id === t.id)!;
    if (me.faction === f.id || (w.player.marks?.[`crowd${f.id}`] !== undefined) || !rng.chance(sharp + 0.15)) continue;
    (w.player.marks ??= {})[`crowd${f.id}`] = w.day;
    const l = P(w, f.leader)!, L = l.id === a.id || l.id === b.id ? first(l) : nm(l);
    tell(r, `When ${first(a)} went for a drink ${first(b)} watched the door, and when ${first(b)} went ${first(a)} did. It's ${L}'s crowd, the two of them, and they've got as far as not being seen together.`); take(r, `${first(a)} and ${first(b)} are with ${nm(l)}'s crowd.`); toldOf(w, a.id); toldOf(w, b.id); return;
  }
  for (const a of xs) {
    const s = a.secrets.find((q) => q.kind === 'affair' && !q.knownBy.includes(me.id) && xs.some((y) => y.id === q.about));
    if (s && rng.chance(sharp + 0.1)) { const y = P(w, s.about)!; learnSecret(w, s); tell(r, `${first(y)} passed ${first(a)} the salt, and neither of them looked at the other, and it took a second longer than salt takes.`); take(r, `${secretPhrase(w, a, s.kind, s.about).replace(/^./, (q) => q.toUpperCase())}.`); return; }
  }
  const bad = sorePair(w, { ...r, guests: r.guests.filter((g) => g.spot === key) }, 20);
  if (bad) { tell(r, `${first(bad.a)} was being pleasant to ${first(bad.b)}, and under the table ${first(bad.a)}'s foot was going like a sewing machine. That isn't mended. It's only got its good coat on.`); take(r, `${first(bad.a)} still has it in for ${nm(bad.b)}.`); toldOf(w, bad.a.id); return; }
  const wants = xs.filter((x) => x.want && !knowsWant(w, x) && !WANTS[x.want.kind]?.hidden?.(w, x, x.want, me));
  if (wants.length && rng.chance(sharp + 0.25)) { const x = rng.pick(wants); learnWant(w, x); toldOf(w, x.id); tell(r, `You watched ${nm(x)} for as long as it takes to smoke a cigarette. A man looks at what he wants when he thinks nobody's looking at him. ${WANTS[x.want!.kind].line(w, x, x.want!)}`.replace(/A man looks at what he wants when he thinks nobody's looking at him/, x.sex === 'm' ? '$&' : "People look at what they want when they think nobody's looking")); take(r, `${first(x)} wants ${WANTS[x.want!.kind].what(w, x, x.want!)}.`); return; }
  const ill = xs.find((x) => x.health < 45 && age(w, x) >= 40);
  if (ill) { tell(r, `${first(ill)} waited until nobody was near, and then ${he(ill)} put a hand flat on the wall and stood there, counting. ${He(ill)} isn't well. ${He(ill)} hasn't told anybody.`); take(r, `${first(ill)} is ill, and hiding it.`); toldOf(w, ill.id); return; }
  const x = rng.pick(xs);
  tell(r, fresh(c, r, [
    `Nothing. ${first(x)} ate an entire tray of something, and then went round telling people it was all gone.`,
    `You watched for ten minutes and learned that ${first(x)} cuts ${his(x)} bread with ${his(x)} left hand.`,
    `If there was anything going on there, they were better at it than you are. ${first(x)} lifted a glass to you.`,
    `${first(x)} was telling the one about the bishop. You could tell where ${he(x)} had got to from the hands.`,
    `Somebody had put ${first(x)} next to a deaf man. ${He(x)} was being very good about it.`,
    `${first(x)} looked at ${his(x)} watch, and looked round to see who had seen, and it was you.`,
    `They were talking about their feet. You listened to all of it.`,
    `${first(x)} was holding a baby that wasn't ${his(x)}, at arm's length, and looking for whoever had given it to ${him(x)}.`,
    `Nobody passed anybody anything. ${first(x)} dropped a fork, and picked it up, and ate with it.`,
  ]));
}

/** What somebody watching the player would say about him, for the list of people he might take somewhere. */
export const known = (w: World, me: Person, x: Person) => x.houseId === me.houseId || isFriend(w, me.id, x.id) || likes(w, x, me) >= 10 || loyalty(w, x.id, me.id) >= 14;
export { ensureIndex, YEAR };
