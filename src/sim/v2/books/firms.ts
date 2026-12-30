// The people whose books he keeps: where they come from, what they pay, who works for them, and when something in the box is wrong.
import { nm } from '../../text';
import { age, ensureIndex, siblings } from '../../world';
import { newcomer } from '../../somebody';
import { anew, era, free, isAlive, lim, me, nid, P, pay, type Ctx, type Person, type World } from '../kit';
import { CHAINS } from './data/chains';
import { plot, unseen } from './evening';
import { SCHEMES } from './data/schemes';
import { Chain, say, told } from './kit';
import { booksOf, jot, rung, talk, trusts } from './state';
import type { ClientV2 } from './types';

/** Children, priests and policemen don't stand behind a counter. */
const NOT = ['child', 'priest', 'bishop', 'judge', 'prosecutor', 'politician', 'patrolman', 'sergeant', 'detective', 'captain', 'agent', 'warden', 'guard', 'official', 'lawyer', 'retired', 'editor'];
const inUse = (w: World) => new Set((booksOf(w)?.clients ?? []).flatMap((k) => [k.owner, k.sender, ...k.staff.map((x) => x.id)]));
function local(c: Ctx, hood: number, taken: Set<number>, lo: number, hi: number, also: (p: Person) => boolean = () => true): Person {
  const { w, rng } = c, xs: Person[] = []; for (const id of ensureIndex(w).alive) { const p = w.people[id]; if (p.hood === hood && p.outfitId === null && !taken.has(id) && p.houseId !== w.player.houseId && !NOT.includes(p.role) && age(w, p) >= lo && age(w, p) <= hi && free(w, p) && also(p)) xs.push(p); }
  return xs.length ? rng.pick(xs) : newcomer(c, { hood, heritage: me(w).heritage, years: rng.int(lo, Math.min(hi, 50)), role: 'clerk' });
}
/** Whoever works there. One of them is family, if there's any family to be had. */
export function staffed(c: Ctx, k: ClientV2) {
  const { w } = c, ch = CHAINS.get(k.chain), own = w.people[k.owner], taken = new Set([...inUse(w), k.owner, k.sender, me(w).id, ...k.staff.map((x) => x.id)]); k.staff = k.staff.filter((x) => free(w, P(w, x.id)) && P(w, x.id)!.outfitId === null);
  for (const j of ch.def.jobs) { const at = ch.at(j.at); if (k.staff.some((x) => x.job === at)) continue; const kin = own && !k.staff.some((x) => w.people[x.id].houseId === own.houseId) ? [...own.children.map((x) => w.people[x]), ...siblings(w, own)].find((p) => p && free(w, p) && p.outfitId === null && !taken.has(p.id) && age(w, p) >= 16 && age(w, p) <= 66 && !NOT.includes(p.role)) : undefined, p = kin ?? local(c, k.hood, taken, 17, 62); taken.add(p.id); k.staff.push({ id: p.id, job: at }); }
}
/** Somebody in the city who could do with him: a real place, with whoever really keeps it, or a firm that belongs to somebody real. */
export function prospect(c: Ctx, want?: string): { owner: number; chain: string; venue: number; name: string } | undefined {
  const { w, rng } = c, b = booksOf(w)!, home = me(w).hood, used = new Set(b.clients.map((k) => k.owner)), live = CHAINS.all.filter((x) => x.open(w) && (!want || x.key === want)), had = (k: string) => b.clients.filter((x) => x.chain === k).length;
  const places = w.venues.filter((v) => v.proprietor !== undefined && !used.has(v.proprietor) && free(w, P(w, v.proprietor))).flatMap((v) => live.filter((x) => x.def.kinds?.includes(v.kind)).map((x) => ({ x, v }))), others = live.filter((x) => !x.def.kinds);
  const it = rng.weighted<{ x: Chain; v?: (typeof places)[number]['v'] }>([...places, ...others.map((x) => ({ x }))], ({ x, v }) => (v ? (v.hood === home ? 6 : 1) / Math.max(1, places.length / 6) : 0.5) / (1 + had(x.key) * 3)); if (!it) return undefined;
  if (it.v) return { owner: it.v.proprietor!, chain: it.x.key, venue: it.v.id, name: /^[a-z]/.test(it.v.name) ? rng.pick(it.x.def.names).replace('{o}', P(w, it.v.proprietor)!.last) : it.v.name };
  const roles = it.x.def.roles, pool = [...ensureIndex(w).alive].map((id) => w.people[id]).filter((p) => !used.has(p.id) && p.id !== me(w).id && p.houseId !== w.player.houseId && p.outfitId === null && free(w, p) && (roles ? roles.includes(p.role) : ['shopkeeper', 'landlord', 'clerk'].includes(p.role) && age(w, p) > 32 && !w.venues.some((v) => v.proprietor === p.id))), o = rng.weighted(pool, (p) => (p.hood === home ? 5 : 1)); if (!o) return undefined;
  return { owner: o.id, chain: it.x.key, venue: -1, name: rng.pick(it.x.def.names).replace('{o}', o.last) };
}
export function take(c: Ctx, p: { owner: number; chain: string; venue: number; name: string }, fee: number): ClientV2 {
  const { w } = c, b = booksOf(w)!, own = w.people[p.owner], k: ClientV2 = { id: nid(w), chain: p.chain, name: p.name, owner: p.owner, hood: own.hood, ...(p.venue >= 0 ? { venue: p.venue } : {}), since: w.day, fee, staff: [], sender: 0, trust: 40, caught: [] };
  k.sender = local(c, own.hood, new Set([...inUse(w), own.id, me(w).id]), 28, 66, (q) => q.sex === 'm').id; b.clients.push(k); staffed(c, k); return k;
}
export const room = (w: World) => Math.min(9, 4 + rung(w) + (booksOf(w)!.clerks.length ? 2 : 0));
/** What the ordinary run of books brings in, the kind that nobody has to think about. */
export const smallRoom = (w: World) => 6 + booksOf(w)!.clerks.reduce((a, x) => a + 5 + Math.round(x.craft / 12), 0);
export const rent = (w: World) => era(w, 12 + rung(w) * 9);
export const wages = (w: World) => booksOf(w)!.clerks.length * era(w, 26);
export const usual = (w: World) => era(w, 9 + (booksOf(w)!.name / 100) * 22);
export const month = (w: World) => booksOf(w)!.clients.reduce((a, k) => a + k.fee, 0) + booksOf(w)!.small * era(w, 4) - rent(w) - wages(w);

/** The boxes that something could be wrong with by now, and how likely each is. None, while there's enough on the desk that doesn't add up. */
export function ripe(w: World): { k: ClientV2; n: number }[] {
  const b = booksOf(w)!; if (b.clients.filter((x) => x.odd).length >= (rung(w) > 2 ? 2 : 1) || w.day - (b.had.odd ?? -99) <= 50) return [];
  return b.clients.filter((x) => !x.odd && x.id !== b.family?.client && w.day - (x.last ?? -999) > 150).map((k) => ({ k, n: 1 + (w.day - (k.last ?? k.since)) / 400 }));
}
/** How likely it is that somebody new comes up the stairs in a month, if there's any room on the shelf. */
export const looking = (w: World) => { const b = booksOf(w)!; return b.clients.length < room(w) && w.day - (b.had.new ?? -99) > 70 ? 0.2 + b.name / 220 : 0; };
/** Something in one of the boxes is wrong, and the owner has begun to wonder. */
export function trouble(c: Ctx, k: ClientV2, scheme = plot(c, k)): ClientV2 {
  // one list of what he has been told, whatever is the matter: half of these are said about more than one thing
  const { w } = c; k.odd = { scheme, since: w.day, t: say(anew(c, 'bk:says', [...SCHEMES.get(scheme).says]), told(w, k, CHAINS.get(k.chain))) }; return k;
}
export function firmsMonth(c: Ctx) {
  const { w, rng } = c, b = booksOf(w)!, quiet = !!w.player.auto; pay(w, month(w), 'keeping other people\'s books');
  for (const k of [...b.clients]) {
    // a shop goes on when the man who kept it doesn't, and so do its books
    if (!isAlive(P(w, k.owner)) || P(w, k.owner)!.outfitId !== null) { const next = k.venue !== undefined ? P(w, w.venues.find((v) => v.id === k.venue)?.proprietor) : [...(P(w, k.owner)?.children ?? [])].map((x) => P(w, x)).find((p) => p && free(w, p) && age(w, p) > 20 && p.outfitId === null); if (next && next.id !== k.owner && isAlive(next)) { jot(w, `${nm(next)} has ${k.name} now, and has kept you on.`); k.owner = next.id; k.trust = 40; } else { b.clients.splice(b.clients.indexOf(k), 1); if (b.family?.client === k.id) b.family = undefined; jot(w, `${k.name} has shut. You've still got its last page.`); continue; } }
    staffed(c, k); if (!isAlive(P(w, k.sender))) k.sender = local(c, k.hood, inUse(w), 28, 66, (q) => q.sex === 'm').id;
    if (k.trust < 10 && k.id !== b.family?.client && rng.chance(0.4)) { b.clients.splice(b.clients.indexOf(k), 1); jot(w, `${k.name} has taken its box somewhere else.`); talk(w, -2); continue; }
    trusts(k, k.trust < 45 ? 0.6 : 0); if (k.odd && w.day - k.odd.since > (quiet ? 20 : 130)) unseen(c, k);
    if (rng.chance(0.03)) k.fee = Math.max(k.fee, Math.round(usual(w) * (0.8 + k.trust / 250)));
  }
  b.small += b.small < Math.min(smallRoom(w), 2 + b.name / 2.4) ? rng.int(0, 2) : b.small > smallRoom(w) ? -1 : 0;
  for (const x of [...b.clerks]) { if (!free(w, P(w, x.id)) || P(w, x.id)!.outfitId !== null) { b.clerks.splice(b.clerks.indexOf(x), 1); jot(w, 'There\'s an empty desk, and a cardigan on the back of the chair.'); } else x.craft = lim(x.craft + 0.7); }
  if (!quiet) return;
  // while somebody is playing, both of these come to him (BOOK_CALLS)
  const odd = rng.chance(0.62) ? rng.weighted(ripe(w), (x) => x.n) : undefined; if (odd) { b.had.odd = w.day; trouble(c, odd.k); }
  if (rng.chance(looking(w))) { b.had.new = w.day; const p = prospect(c); if (p) take(c, p, usual(w)); }
}
export const clerkFor = (c: Ctx) => local(c, me(c.w).hood, inUse(c.w), 17, 32);
