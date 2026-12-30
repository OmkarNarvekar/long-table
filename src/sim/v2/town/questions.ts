// What the city is arguing about. A question is found in something real: two crews on one street, a captain nobody can stand, a war that
// costs too much. People with a say in it lean one way or the other, each for a reason. Every job pushes, and so do the outfits. When
// the day comes it's added up, and something in the city changes hands.
import { pickVictim } from '../../jobs';
import { addOutfitHeat } from '../../law';
import { sitDown } from '../../ops';
import { holderOf, payFor, seatOpen, seatsOf, touchHolds, vacate } from '../../seats';
import { addHeat, moveSentiment, releaseVenue } from '../../street';
import { nm } from '../../text';
import type { Job, Seat, SeatKind } from '../../types';
import { age, ensureIndex, remember } from '../../world';
import { patronOf } from '../affiliates';
import { grudge, hurt, powers, strength } from '../chairs/kit';
import { AGAIN, GOING, OURS, QUESTIONS, SETTLED, STOOD, type Dated } from '../data/town';
import { moveGood } from '../day/kit';
import { opening } from '../../paper';
import type { Face, Question, QuestionKey, Side } from '../types';
import { anew, boss, cap, free, hands, has, isAlive, known, lim, loyalty, me, mine, nid, noise, note, orgOf, orgs, P, raise, rest, rested, teach, tell, v2, venuesOf, yearOf, type Ctx, type Outfit, type Person, type World } from '../kit';
import { settlePledges } from './promises';
import { fallUnder, nextIn } from './offices';
import { about, isHome, namesOf, near, outfitAt, say, seatAt, town, usId, voiceOf, work, type Names } from './kit';

export const questionAt = (w: World, id: number): Question | undefined => town(w).questions.find((q) => q.id === id);
export const line = (w: World, q: Question, s: string) => say(s, w, namesOf(w, q));
export const titleOf = (w: World, q: Question) => line(w, q, QUESTIONS[q.k].label);
export const answerOf = (w: World, q: Question, side: 1 | -1) => line(w, q, side > 0 ? QUESTIONS[q.k].yes : QUESTIONS[q.k].no);
/** How it was put, which is one of three ways. */
export const askOf = (w: World, q: Question) => { const all = [QUESTIONS[q.k].ask, ...AGAIN[q.k].ask]; return line(w, q, all[q.id % all.length]); };
export const sideOf = (q: Question, who: number) => q.ps.find((p) => p.who === who);
const alive = (w: World, q: Question) => q.ps.filter((p) => isAlive(P(w, p.who)) && p.who !== me(w).id);
/** All of it added up. Above nothing is yes. */
export function tally(w: World, q: Question): number {
  return alive(w, q).reduce((n, p) => n + (p.two && p.caught ? 0 : (p.n / 100) * p.w), 0) + q.pull + (q.said ? q.said * voiceOf(w, q.hood) : 0);
}
export const going = (n: number) => GOING.find(([k]) => n >= k)![1];
const jot = (w: World, q: Question, t: string) => { q.log.push({ d: w.day, t }); if (q.log.length > 14) q.log.shift(); };
/** Something has happened that counts, with a line about it. */
export function push(w: World, q: Question, n: number, t: string) { q.pull = lim(q.pull + n, -90, 90); jot(w, q, t); }

// ------------------------------------------------------------------ who has a say

const at = (w: World, kind: SeatKind, hood?: number): Seat | undefined => seatsOf(w).find((s) => s.kind === kind && seatOpen(w, s) && isAlive(holderOf(w, s)) && (hood === undefined || !s.hoods.length || s.hoods.includes(hood)));
const has2 = (q: Pick<Question, 'ps'>, id: number) => q.ps.some((p) => p.who === id);
type Draft = Partial<Question> & { k: QuestionKey; ps: Side[] };
function voice(c: Ctx, q: Draft, p: Person | undefined, n: number, w0: number, why?: string, o?: number) {
  if (!isAlive(p) || p.id === me(c.w).id || has2(q, p.id)) return; const { rng } = c, x = QUESTIONS[q.k], lean = Math.round(lim(n, -100, 100));
  const said = q.ps.map((s) => s.why), pool = (lean >= 0 ? x.for : x.against).filter((s) => !said.includes(s)); if (!why && !pool.length) return;
  q.ps.push({ who: p.id, o, n: lean, w: w0, why: why ?? rng.pick(pool), hidden: !why && rng.chance(0.3) ? true : undefined });
}
const any = (c: Ctx) => { const n = c.rng.int(12, 60); return c.rng.chance(0.5) ? n : -n; };
const FOLK = new WeakMap<World, { day: number; by: Map<number, Person[]> }>();
/** The grown people of every street, sorted once in a day. Whoever the city already follows closely comes first, because the rest cost it time. */
function folk(w: World, hood: number): Person[] {
  let m = FOLK.get(w); if (!m || m.day !== w.day) {
    const by = new Map<number, Person[]>(); for (const id of ensureIndex(w).alive) { const p = w.people[id]; if (p.outfitId !== null || p.rank !== 'none' || p.id === me(w).id) continue; const a = age(w, p); if (a < 22 || a > 64) continue; const l = by.get(p.hood); if (l) l.push(p); else by.set(p.hood, [p]); }
    FOLK.set(w, (m = { day: w.day, by }));
  }
  const all = (m.by.get(hood) ?? []).filter(isAlive), full = all.filter((p) => p.tier === 'full'); return full.length >= 12 ? full : all;
}
/** Somebody from the street, and before that somebody from the street that the player has dealings with. */
function shop(c: Ctx, hood: number): Person | undefined {
  const { w, rng } = c, had = Object.keys(w.rels).length ? [...work(w).buyers.map((b) => b.who), ...(v2(w).day?.goings ?? []).map((g) => (g as { who?: number }).who ?? -1)].map((id) => P(w, id)).filter((p): p is Person => isAlive(p) && p.hood === hood && p.outfitId === null) : [];
  return had.length && rng.chance(0.45) ? rng.pick(had) : rng.pick(folk(w, hood));
}
const shops = (c: Ctx, q: Draft, hood: number, n: number) => { for (let i = 0; i < n; i++) voice(c, q, shop(c, hood), any(c), 7); };
const official = (c: Ctx, q: Draft, kind: SeatKind, hood: number | undefined, w0 = 14) => { const s = at(c.w, kind, hood); if (s && s.id !== q.seat) voice(c, q, holderOf(c.w, s), any(c), w0); };
/** An outfit that has a dog in it. */
const party = (c: Ctx, q: Draft, o: Outfit | undefined, n: number, why: string) => { if (o && o !== mine(c.w)) voice(c, q, boss(c.w, o), n, Math.round(9 + Math.min(16, strength(c.w, o) / 9)), why, o.id); };
const inHood = (w: World, h: number) => orgs(w).filter((o) => isAlive(boss(w, o)) && venuesOf(w, o).some((v) => v.hood === h));

// ------------------------------------------------------------------ how each one begins

type Maker = (c: Ctx, hood: number) => Draft | undefined;
/** A street that two of them have had out stays as it is between those two for a couple of years. */
const HAD_OUT = 700, streetOf = (hood: number, a: Outfit, b: Outfit) => `st:${hood}:${Math.min(a.id, b.id)}:${Math.max(a.id, b.id)}`;
const seatQ = (kind: SeatKind, k: QuestionKey): Maker => (c, hood) => {
  const { w, rng } = c, s = at(w, kind, hood), n = s && holderOf(w, s); if (!s || !n) return undefined;
  const q: Draft = { k, hood, seat: s.id, n: n.id, ps: [] }; shops(c, q, hood, 3); official(c, q, kind === 'ward' ? 'priest' : 'ward', hood); official(c, q, kind === 'ward' ? 'captain' : 'commissioner', hood);
  for (const o of inHood(w, hood).slice(0, 3)) { const paid = s.payroll[o.id] !== undefined, keep = kind === 'ward' ? 1 : -1; party(c, q, o, paid ? 80 * keep : rng.chance(0.5) ? -45 * keep : 30 * keep, paid ? 'He\'s paid for this one, and he doesn\'t want to pay for another.' : 'He\'d like somebody there who owed him something.'); } return q;
};
export const MAKERS: Record<QuestionKey, Maker> = {
  street: (c, hood) => {
    const { w, rng } = c, us = mine(w), all = inHood(w, hood), here = us && all.includes(us) ? [us, ...all.filter((o) => o !== us)] : all, a = here[0], b = rng.pick(here.slice(1).filter((o) => patronOf(w, o) !== a && patronOf(w, a) !== o && rested(w, streetOf(hood, a, o), HAD_OUT))); if (!a || !b) return undefined;
    const q: Draft = { k: 'street', hood, a: a.id, b: b.id, ps: [] }; party(c, q, a, 100, 'It would be his.'); party(c, q, b, -100, 'It would be his.'); shops(c, q, hood, 4); official(c, q, 'ward', hood); official(c, q, 'captain', hood, 11); return q;
  },
  ward: seatQ('ward', 'ward'), captain: seatQ('captain', 'captain'),
  strike: (c, hood) => {
    const { w, rng } = c, h = w.hoods[hood].docks ? hood : w.hoods.find((x) => x.docks)?.id; if (h === undefined) return undefined; const s = rng.pick(seatsOf(w).filter((x) => x.kind === 'union' && seatOpen(w, x) && isAlive(holderOf(w, x)))); if (!s) return undefined;
    const n = holderOf(w, s)!, q: Draft = { k: 'strike', hood: h, seat: s.id, n: n.id, ps: [] }; voice(c, q, n, 100, 18, 'He called it. If it breaks, so does he.'); shops(c, q, h, 3); official(c, q, 'priest', h); official(c, q, 'ward', h); official(c, q, 'mayor', undefined, 16);
    for (const o of inHood(w, h).slice(0, 3)) { const paid = s.payroll[o.id] !== undefined; party(c, q, o, paid ? 75 : rng.chance(0.5) ? -60 : 35, paid ? 'It\'s his union, whatever it says on the door.' : 'He has trucks standing still.'); } return q;
  },
  parish: (c, hood) => {
    const { w, rng } = c, s = at(w, 'priest', hood), n = s && holderOf(w, s), v = rng.pick(w.venues.filter((x) => x.hood === hood && x.owner !== undefined && (x.closedUntil ?? 0) < w.day && outfitAt(w, x.owner) && !!x.racket)); if (!n || !v) return undefined; const a = outfitAt(w, v.owner)!;
    const q: Draft = { k: 'parish', hood, n: n.id, a: a.id, venue: v.id, ps: [] }; voice(c, q, n, 100, 18, 'He has preached about it three times. He can\'t very well stop now.'); party(c, q, a, -100, 'It\'s his room.'); shops(c, q, hood, 4); official(c, q, 'captain', hood); official(c, q, 'ward', hood); return q;
  },
  block: (c, hood) => {
    const { w } = c, n = pickVictim(c, hood, 'civilian'); if (!n) return undefined; const q: Draft = { k: 'block', hood, n: n.id, ps: [] };
    voice(c, q, n, 100, 15, 'He has borrowed the money already.'); shops(c, q, hood, 4); official(c, q, 'ward', hood, 16); official(c, q, 'priest', hood); official(c, q, 'council', undefined, 16); for (const o of inHood(w, hood).slice(0, 2)) party(c, q, o, any(c), 'Bricks, trucks and cement are all somebody\'s.'); return q;
  },
  election: (c, hood) => {
    const { w } = c, e = (w.elections ?? []).filter((x) => x.winner === -1 && x.day > w.day && x.candidates.length > 1 && !town(w).questions.some((q) => q.ev === x.id)).map((x) => ({ x, s: seatAt(w, x.seat)! })).filter(({ s }) => s).sort((x, y) => Number(y.s.hoods.includes(hood)) - Number(x.s.hoods.includes(hood)) || y.s.weight - x.s.weight)[0]; if (!e) return undefined;
    const [x, y] = e.x.candidates, h = e.s.hoods.includes(hood) ? hood : e.s.hoods[0], q: Draft = { k: 'election', hood: h, seat: e.s.id, ev: e.x.id, n: x.id, m: y.id, due: e.x.day, ps: [] };
    shops(c, q, h ?? hood, 3); for (const s of c.rng.shuffle(seatsOf(w).filter((z) => ['ward', 'union', 'priest', 'editor'].includes(z.kind) && z.id !== e.s.id && seatOpen(w, z) && isAlive(holderOf(w, z)))).slice(0, 4)) voice(c, q, holderOf(w, s), any(c), 16);
    for (const [i, cd] of [x, y].entries()) for (const o of cd.backers.slice(0, 2)) party(c, q, outfitAt(w, o), i ? -90 : 90, 'He has paid for the posters.'); return q;
  },
  narcotics: (c) => {
    const { w } = c, y = yearOf(w.day); if (y < 1931 || town(w).done.some((d) => d.k === 'narcotics' && w.day - d.d < 3650)) return undefined; const q: Draft = { k: 'narcotics', ps: [] };
    for (const o of [...powers(w)].sort((a, b) => strength(w, b) - strength(w, a)).slice(0, 7)) { const b = boss(w, o)!, n = o.narcotics ? 85 : has(b, 'oldschool') || has(b, 'devout') ? -80 : has(b, 'greedy') ? 55 : c.rng.int(-45, 25); party(c, q, o, n, o.narcotics ? 'He\'s doing it already, and he\'d like to stop lying about it.' : n < -60 ? 'He\'s an old man, and he said no in front of his mother.' : n > 40 ? 'He has seen what was in the suitcase.' : 'He\'s waiting to see what the others say.'); } official(c, q, 'commissioner', undefined); return q;
  },
  bid: (c, hood) => {
    const { w, rng } = c, ps = powers(w).filter((o) => o !== mine(w)), s = rng.pick(seatsOf(w).filter((x) => ['judge', 'captain', 'commissioner', 'council', 'clerk', 'editor'].includes(x.kind) && x.weight >= 2 && seatOpen(w, x) && isAlive(holderOf(w, x)) && !has(holderOf(w, x)!, 'honest') && !town(w).questions.some((q) => q.seat === x.id) && (!x.hoods.length || x.hoods.includes(hood)))); if (!s || ps.length < 2) return undefined;
    const n = holderOf(w, s)!, had = ps.find((o) => s.payroll[o.id] !== undefined), a = had ?? rng.pick(ps), b = rng.weighted(ps.filter((o) => o !== a), (o) => 1 + grudge(o, a) / 12 + (town(w).heads[s.id]?.friend === o.id ? 5 : 0)); if (!a || !b) return undefined;
    const q: Draft = { k: 'bid', hood: s.hoods.includes(hood) ? hood : s.hoods[0], seat: s.id, n: n.id, a: a.id, b: b.id, ps: [] }; party(c, q, a, 100, 'He sent the case.'); party(c, q, b, -100, 'He sent the car.'); voice(c, q, n, any(c), 20, 'It\'s his own neck, and his own roof.'); shops(c, q, q.hood ?? n.hood, 2); official(c, q, 'mayor', undefined, 12); return q;
  },
  da: (c) => {
    const { w, rng } = c, s = at(w, 'da'), n = s && holderOf(w, s); if (!s || !n) return undefined; const foe = outfitAt(w, town(w).heads[s.id]?.foe), a = foe ?? rng.weighted(orgs(w, 1, 2, 3), (o) => { const g = orgOf(w, o); return 1 + g.noise.jobs + g.noise.rackets / 2; }); if (!a) return undefined;
    const q: Draft = { k: 'da', seat: s.id, n: n.id, a: a.id, ps: [] }; voice(c, q, n, 45, 20, 'He needs a name for the front page, and that one fits.'); party(c, q, a, -100, 'It\'s about him.'); for (const o of powers(w).filter((x) => x !== a).sort((x, y) => grudge(y, a) - grudge(x, a)).slice(0, 2)) party(c, q, o, grudge(o, a) > 15 ? 70 : -20, grudge(o, a) > 15 ? 'He told him where to dig.' : 'It could be him next.');
    official(c, q, 'editor', undefined, 16); official(c, q, 'mayor', undefined, 14); shops(c, q, orgOf(w, a).hood, 2); return q;
  },
  peace: (c) => {
    const { w, rng } = c, war = rng.pick(w.wars.filter((x) => !x.ended && w.day - x.started > 60 && outfitAt(w, x.a) && outfitAt(w, x.b) && !town(w).questions.some((q) => q.war === x.id))); if (!war) return undefined; const a = w.outfits[war.a], b = w.outfits[war.b], tired = (o: Outfit, side: 'a' | 'b') => lim(-35 + war.losses[side] * 9 + (w.day - war.started) / 9 + (o.cash < 0 ? 30 : 0) - (has(boss(w, o)!, 'proud') ? 20 : 0), -70, 80);
    if (!isAlive(boss(w, a)) || !isAlive(boss(w, b))) return undefined; const q: Draft = { k: 'peace', war: war.id, a: a.id, b: b.id, hood: undefined, ps: [] };
    for (const [o, side] of [[a, 'a'], [b, 'b']] as const) { const n = tired(o, side); party(c, q, o, n, n > 0 ? 'He\'s had enough, and he can\'t be the one to say so.' : 'He thinks that he\'s winning.'); } for (const o of powers(w).filter((x) => x !== a && x !== b).slice(0, 4)) { const n = grudge(o, a) + grudge(o, b) > 40 ? -55 : 45; party(c, q, o, n, n > 0 ? 'It\'s bad for everybody\'s business.' : 'He\'d like to see them both with less furniture.'); }
    official(c, q, 'commissioner', undefined); official(c, q, 'bishop', undefined, 12); shops(c, q, a.turf[0] ?? orgOf(w, a).hood, 1); return q;
  },
  bars: (c, hood) => {
    const { w } = c, s = at(w, 'captain', hood), n = s && holderOf(w, s); if (!s || !n || !w.venues.some((v) => v.hood === hood && v.owner !== undefined)) return undefined; const q: Draft = { k: 'bars', hood, seat: s.id, n: n.id, ps: [] };
    voice(c, q, n, has(n, 'honest') ? -40 : 35, 18, 'Either way it\'s him that has to sign for it.'); shops(c, q, hood, 3); official(c, q, 'priest', hood); official(c, q, 'commissioner', undefined, 16); for (const o of inHood(w, hood).slice(0, 3)) party(c, q, o, 85, 'He has a room there with a piano in it.'); return q;
  },
};
/** What it takes for one to be worth asking, how long it's open, and how often it comes up. */
const DAYS: Record<QuestionKey, [number, number]> = { street: [55, 100], ward: [60, 110], captain: [50, 90], strike: [35, 70], parish: [40, 75], block: [70, 130], election: [40, 60], narcotics: [110, 170], bid: [40, 80], da: [60, 110], peace: [30, 60], bars: [25, 45] };
const OFTEN: Record<QuestionKey, number> = { street: 6, ward: 2, captain: 3, strike: 2, parish: 3, block: 2, election: 0, narcotics: 1.5, bid: 3, da: 2.5, peace: 5, bars: 3 };
const CITY: QuestionKey[] = ['narcotics', 'bid', 'da', 'peace'];
const same = (w: World, d: Draft) => town(w).questions.some((q) => q.k === d.k && (q.hood === d.hood || CITY.includes(d.k)) && q.seat === d.seat && q.a === d.a) || (d.seat !== undefined && ['ward', 'captain', 'bid', 'bars'].includes(d.k) && town(w).questions.some((q) => q.seat === d.seat && ['ward', 'captain', 'bid', 'bars', 'election'].includes(q.k)));
export function open(c: Ctx, k: QuestionKey, hood: number, more: Partial<Question> = {}): Question | undefined {
  const { w, rng } = c; if (!CITY.includes(k) && k !== 'election' && k !== 'strike' && town(w).questions.some((x) => x.k === k && x.hood === hood)) return undefined;
  const d = MAKERS[k](c, hood); if (!d || d.ps.length < 4 || same(w, d)) return undefined; for (const s of d.ps) { const p = P(w, s.who)!; if (p.tier !== 'full') { p.tier = 'full'; ensureIndex(w).full.add(p.id); } }
  const q: Question = { id: nid(w), since: w.day, due: w.day + rng.int(...DAYS[k]), pull: 0, log: [], ...d, ...more } as Question; town(w).questions.push(q); return q;
}
export function openSome(c: Ctx) {
  const { w, rng } = c, t = town(w), p = me(w), homes = [...new Set([p.hood, ...(mine(w)?.turf ?? [])])];
  while ((w.elections ?? []).some((e) => e.winner === -1 && e.day > w.day && e.day - w.day < 75 && e.candidates.length > 1 && !t.questions.some((q) => q.ev === e.id)) && open(c, 'election', p.hood)) { /* one for each */ }
  const pickOne = (hood: number, city: boolean) => { const ks = (Object.keys(OFTEN) as QuestionKey[]).filter((k) => OFTEN[k] && CITY.includes(k) === city).sort(() => 0), left = new Set(ks); while (left.size) { const k = rng.weighted([...left], (x) => OFTEN[x] * (t.done.slice(-6).some((d) => d.k === x) ? 0.25 : 1))!; left.delete(k); const q = open(c, k, hood); if (q) return q; } return undefined; };
  const made: Question[] = [], local = () => t.questions.filter((q) => q.hood !== undefined && homes.includes(q.hood) && q.k !== 'election').length, all = () => t.questions.filter((q) => CITY.includes(q.k)).length;
  for (let i = 0; i < 2 && local() < 2; i++) { const q = pickOne(rng.pick(homes), false); if (q) made.push(q); }
  if (all() < 2) { const q = pickOne(p.hood, true); if (q) made.push(q); }
  if (rng.chance(0.5)) { const h = rng.pick(w.hoods.filter((x) => !homes.includes(x.id))); if (h) pickOne(h.id, false); }
  for (const q of made) if (rng.chance(0.75) && q.hood !== undefined && homes.includes(q.hood)) teach(c, 'questions', 'What they\'re arguing about', `${askOf(w, q)}\n\nThe city always has a few of these open. Each has a day on it, and people who have a say. Every job you do pushes one of them, one way or the other, and so does what you say and whom you go to see. When the day comes, something changes hands. They're all on the page called The Talk.`);
}

// ------------------------------------------------------------------ what pushes it

/** What a job would do to everything that's open: how much, and which way. */
export function pushes(w: World, job: Job, f: Face | undefined): { q: Question; n: number }[] {
  const qs = v2(w).town?.questions ?? [], out: { q: Question; n: number }[] = []; if (!qs.length) return out; const hit = f?.whose === 'crooks' ? Object.values(w.outfits).find((o) => !o.dissolved && o.boss === f.loser) : undefined, us = mine(w), def = job.def;
  for (const q of qs) {
    let n = 0; const here = q.hood === job.hood;
    if (f?.q?.id === q.id) n += f.q.side * 16;
    else switch (q.k) {
      case 'street': if (hit) n += hit.id === q.a ? -9 : hit.id === q.b ? 9 : 0; if (here && us && f && (us.id === q.a || us.id === q.b)) n += (us.id === q.a ? 1 : -1) * (f.whose === 'own' ? -8 : f.whose === 'coming' ? 7 : 0); break;
      case 'ward': if (here) n += f?.whose === 'coming' || f?.whose === 'nobody' ? 0 : -5; if (/^(ballots|x_tickets)$/.test(def)) n += 5; break;
      case 'captain': if (here) n += f?.whose === 'nobody' ? 0 : 6; if (/^(inspector|licence)$/.test(def) && here) n -= 6; break;
      case 'strike': if (/^(strike|rally|union_vote)$/.test(def)) n += 14; else if (/^(tally|truck|pilfer|ferry)$/.test(def) && w.hoods[job.hood].docks) n -= 6; else if (here) n += f?.whose === 'firm' ? 5 : -3; break;
      case 'parish': if (here) n += hit?.id === q.a ? 9 : f?.whose === 'own' || f?.whose === 'small' ? 5 : 0; break;
      case 'block': if (here) n += /^(torch|foreclosure|x_moved)$/.test(def) ? 11 : f?.whose === 'firm' ? -6 : f?.whose === 'own' ? 4 : 0; break;
      case 'da': if (us?.id === q.a) n += 5; else if (hit?.id === q.a) n -= 3; if (/^(jury|x_judge|cd_witness)$/.test(def)) n -= 8; break;
      case 'peace': if (hit && (hit.id === q.a || hit.id === q.b)) n -= 11; break;
      case 'bars': if (here) n -= f?.whose === 'nobody' ? 0 : 6; break;
      case 'narcotics': if (/narc|heroin|coke|x_pills/.test(def)) n += 5; break;
      default: break;
    }
    if (n) out.push({ q, n });
  }
  return out.sort((a, b) => Math.abs(b.n) - Math.abs(a.n));
}
/** On the card, before he takes it. */
export function pushLines(w: World, job: Job, f: Face): string[] {
  const out = pushes(w, job, f).filter(({ q }) => near(w, q.hood) || q.said || f.q?.id === q.id).slice(0, 2).map(({ q, n }) => `${titleOf(w, q)}: this pushes it towards “${answerOf(w, q, n > 0 ? 1 : -1)}”.`);
  const p = f.q && P(w, f.by), q = f.q && questionAt(w, f.q.id); if (q && p) out.unshift(line(w, q, QUESTIONS[q.k].work[f.q!.side > 0 ? 0 : 1])); return out;
}
/** Work often comes from somebody who wants a thing to go his way. */
export function tag(c: Ctx, job: Job, sure?: { q: Question; side: 1 | -1; who: number }) {
  const { w, rng } = c, f = work(w).faces[job.id]; if (!f || f.asked || f.q || f.hire || f.pr !== undefined) return;
  if (sure) { f.q = { id: sure.q.id, side: sure.side }; f.by = sure.who; f.want = undefined; return; }
  const p0 = P(w, job.giver); if (p0 && p0.outfitId !== null && p0.outfitId === mine(w)?.id) return;
  const qs = (v2(w).town?.questions ?? []).filter((q) => q.due - w.day > 12 && (q.hood === job.hood || (q.hood === undefined && rng.chance(0.35)))); if (!qs.length || !rng.chance(0.5)) return;
  const q = rng.pick(qs), s = rng.weighted(alive(w, q).filter((x) => Math.abs(x.n) > 25 && x.who !== f.loser && free(w, P(w, x.who)) && loyalty(w, x.who, me(w).id) > -20), (x) => x.w); if (!s) return;
  f.q = { id: q.id, side: s.n > 0 ? 1 : -1 }; f.by = s.who; f.want = undefined;
}
/** It's done, and the city moves a little. */
export function jobMoves(c: Ctx, job: Job, came: boolean, loud: boolean): string[] {
  const { w } = c, f = work(w).faces[job.id], out: string[] = [], known0 = w.hoods[job.hood].name; if (!f) return out;
  for (const { q, n } of pushes(w, job, f)) {
    const asked = f.q?.id === q.id, k = came ? n * (loud && !asked ? 1.3 : 1) : asked ? -n * 0.3 : loud ? n * 0.6 : 0; if (!k) continue; const side: 1 | -1 = k > 0 ? 1 : -1; q.hand = (q.hand ?? 0) + k;
    push(w, q, k, asked ? came ? `You did something about it in ${known0}, because ${P(w, f.by) ? nm(P(w, f.by)!) : 'somebody'} had asked.` : `Something was tried in ${known0}, and it went wrong. People have been laughing.` : `There was some trouble in ${known0}, and everybody has drawn his own conclusion.`);
    if (asked && came) { const s = sideOf(q, f.by!), p = P(w, f.by); if (s && isAlive(p)) { s.n = lim(s.n + 20 * side, -100, 100); remember(w, p.id, me(w).id, { kind: 'debt', act: 'v2_my_side', w: 9 }); } }
    if (out.length < 2 && (asked || near(w, q.hood))) out.push(asked && !came ? `${titleOf(w, q)}: it has gone the wrong way, and they know why.` : `${titleOf(w, q)}: that pushed it towards “${answerOf(w, q, side)}”.`);
  }
  return out;
}

// ------------------------------------------------------------------ what the others do about it

const DOES = ['{o} sent a man round to see {p}, with a ham.', '{o} have promised {p} something, and won\'t say what.', '{p} had a visit from {o}, and has a new opinion.', '{o} asked {p}\'s wife how the children were, and named them.', '{p} was seen getting out of a car that belongs to {o}.'];
const DRIFT = ['{p} has been thinking about it, and has changed sides on account of a parking place.', '{p} is telling everybody the opposite of what he told them last week.', '{p} had words with his brother, and has taken the other side.'];
export function stir(c: Ctx) {
  const { w, rng } = c;
  for (const q of town(w).questions) {
    const them = alive(w, q).filter((s) => s.o !== undefined && Math.abs(s.n) > 40 && !hands(w, outfitAt(w, s.o)) && outfitAt(w, s.o));
    for (const s of them) {
      if (!rng.chance(0.42)) continue; const o = outfitAt(w, s.o)!, side: 1 | -1 = s.n > 0 ? 1 : -1, t = rng.weighted(alive(w, q).filter((x) => x !== s && x.o === undefined && x.n * side < 70), (x) => x.w); if (!t) continue; const p = P(w, t.who)!;
      if (t.got && t.got !== side) { if (rng.chance(0.3) && !has(p, 'honest')) { t.two = true; jot(w, q, `${nm(p)} was seen with ${o.name}, and went red.`); } continue; }
      t.n = lim(t.n + side * rng.int(18, 45), -100, 100); if (Math.abs(t.n) > 75 && rng.chance(0.5)) t.got = side; t.why = side > 0 ? QUESTIONS[q.k].for.find((x) => x !== t.why) ?? t.why : QUESTIONS[q.k].against.find((x) => x !== t.why) ?? t.why; o.cash -= 40;
      if (!t.hidden) jot(w, q, rng.pick(DOES).replace(/\{o\}/g, o.name).replace(/\{p\}/g, nm(p)).replace(/^./, (x) => x.toUpperCase()));
    }
    if (rng.chance(0.2)) { const t = rng.pick(alive(w, q).filter((x) => x.o === undefined && !x.got && Math.abs(x.n) < 60)); if (t) { t.n = -t.n; const p = P(w, t.who)!; t.why = rng.pick(t.n >= 0 ? QUESTIONS[q.k].for : QUESTIONS[q.k].against); if (!t.hidden) jot(w, q, about(p, p.sex === 'f' ? rng.pick(DRIFT).replace(/\bhe\b/g, 'she').replace(/\bhis\b/g, 'her') : rng.pick(DRIFT)).replace(/\{p\}/g, nm(p))); } }
  }
}
/** An election moves with the talk, and not only on the day. */
function votes(w: World, q: Question) {
  const e = (w.elections ?? []).find((x) => x.id === q.ev); if (!e || e.winner !== -1) return; const [a, b] = e.candidates, want = lim(tally(w, q) / 160, -0.3, 0.3), d = want - (q.put ?? 0); if (!a || !b) return; a.share = Math.max(0.02, a.share + d); b.share = Math.max(0.02, b.share - d); q.put = want;
}

// ------------------------------------------------------------------ the day itself

const sore = (a: Outfit | undefined, b: Outfit | undefined, n: number) => { if (a && b && a !== b) hurt(a, b, n); };
/** The place that goes with a street, if whoever has it loses the street. */
export const atStake = (w: World, o: Outfit, hood: number) => venuesOf(w, o).filter((x) => x.hood === hood).sort((x, y) => x.tier - y.tier)[0];
/** The loser on a street gives up a place to the winner. */
export function giveUp(c: Ctx, from: Outfit, to: Outfit, hood: number): string {
  const { w } = c, v = atStake(w, from, hood); moveSentiment(w, hood, to.id, 6, 2); if (!v) return '';
  releaseVenue(w, v); v.owner = to.id; v.manager = to.boss; v.since = w.day; return ` ${cap(v.name)} is ${mine(w) === to ? 'yours' : `${to.name}${to.name.endsWith('s') ? '\'' : '\'s'}`} now.`;
}
type Then = (c: Ctx, q: Question, yes: boolean, x: { a?: Outfit; b?: Outfit; n?: Person; s?: Seat }) => string;
const turnOut = (c: Ctx, s: Seat, how: string, what: string, honest?: boolean) => { const was = P(c.w, s.holder); vacate(c, s, how); const p = nextIn(c, s, was, honest); if (was) fallUnder(c, s, was); return ` ${nm(p)} has the ${what} now.`; };
/** A street that he has lost himself, with a place of his in it, comes with somebody at the door (`v2_told_off`), and not as a note as well. */
const toldOff = (w: World, q: Question, lose: Outfit | undefined) => q.k === 'street' && q.hood !== undefined && hands(w, lose) && !!atStake(w, lose!, q.hood);
const THEN: Record<QuestionKey, Then> = {
  street: (c, q, yes, { a, b }) => { const { w } = c, win = yes ? a : b, lose = yes ? b : a; if (!win || !lose || q.hood === undefined) return ''; rest(w, streetOf(q.hood, win, lose)); sore(lose, win, 14); if (hands(w, lose)) { if (toldOff(w, q, lose)) raise(c, 'v2_told_off', { to: win.id, hood: q.hood }); return ''; } return giveUp(c, lose, win, q.hood); },
  ward: (c, _q, yes, { s, n }) => (yes || !s || s.holder !== n?.id ? '' : turnOut(c, s, 'removed', 'ward')),
  captain: (c, _q, yes, { s, n }) => (!yes || !s || s.holder !== n?.id ? '' : turnOut(c, s, 'removed', 'precinct', c.rng.chance(0.45))),
  strike: (c, q, yes, { s, n }) => { const { w } = c; if (yes) { if (n) for (const x of q.ps) if (x.n > 50 && x.o === undefined) remember(w, x.who, n.id, { kind: 'esteem', act: 'v2_my_side', w: 6 }); return ''; } if (q.hood !== undefined) moveSentiment(w, q.hood, usId(w), q.said === 1 ? 3 : 0, 0); return s && s.holder === n?.id ? turnOut(c, s, 'removed', 'union') : ''; },
  parish: (c, q, yes) => { const v = c.w.venues.find((x) => x.id === q.venue); if (yes && v) v.closedUntil = Math.max(v.closedUntil ?? 0, c.w.day + 110); return ''; },
  block: (c, q, yes) => { const { w } = c, h = q.hood; if (h === undefined) return ''; if (yes) { w.hoods[h].wealth = Math.min(5, w.hoods[h].wealth + 1); w.hoods[h].pop = Math.round(w.hoods[h].pop * 0.94); if (q.said === 1) moveGood(w, h, -14); } else if (q.said === -1) moveGood(w, h, 16); return ''; },
  election: () => '',
  narcotics: (c, _q, yes) => { for (const o of powers(c.w)) if (!hands(c.w, o)) o.narcotics = yes ? !has(boss(c.w, o)!, 'devout') : has(boss(c.w, o)!, 'greedy') && c.rng.chance(0.4); return ''; },
  bid: (c, _q, yes, { a, b, s }) => { const win = yes ? a : b, lose = yes ? b : a; if (!s || !win || !lose) return ''; delete s.payroll[lose.id]; s.payroll[win.id] = payFor(c.w, s); touchHolds(); sore(lose, win, 11); return ''; },
  da: (c, q, yes, { a }) => { const { w } = c; if (!a) return ''; if (yes) { addOutfitHeat(a, 26); noise(w, a, 'jobs', 16); noise(w, a, 'rackets', 14); for (const x of q.ps) if (x.o !== undefined && x.n > 50) sore(a, outfitAt(w, x.o), 9); } else { addOutfitHeat(a, -14); noise(w, a, 'jobs', -8); } return ''; },
  peace: (c, q, yes) => { const war = c.w.wars.find((x) => x.id === q.war); if (yes && war && !war.ended) { const t = sitDown(c, war); return t && war.ended ? ` ${cap(t).replace(/, (?=[^,]*$)/, ' and ').replace(/\.?$/, '.')}` : ''; } return ''; },
  bars: (c, q, yes) => { const { w } = c; if (q.hood === undefined) return ''; addHeat(w, q.hood, yes ? -15 : 32); if (!yes) for (const v of w.venues.filter((x) => x.hood === q.hood && x.owner !== undefined)) v.heat = Math.min(100, v.heat + 16); return ''; },
};
/** What the paper calls it. When it begins with somebody's name, that will do; "It held." and "Fourteen wives stood in the doorway" want the
 *  question put before them. */
function headFor(w: World, q: Question, x: Names, text: string, yes: boolean): string | undefined {
  const d = QUESTIONS[q.k], first = opening(text).toLowerCase();
  if ([x.a?.name, x.b?.name, x.n && nm(x.n), x.m && nm(x.m), x.v, x.h !== undefined && w.hoods[x.h].name].some((s) => s && first.startsWith(s.toLowerCase()))) return undefined;
  // ("Do they go after the Rossis? He goes after them" would have everybody asking who)
  const answer = d.label.includes('{n}') ? yes ? d.yes : d.no : (yes ? d.yes : d.no).replace(/^He\b/, '{n}');
  return say(`${x.h === undefined || d.label.includes('{h}') ? d.label : `{h}: ${d.label.charAt(0).toLowerCase()}${d.label.slice(1)}`}? ${answer}`, w, x);
}
/** Does it change something for him or for his people? They're one of the two sides, or pay the one that it's about, or have a room that's raided. */
const touches = (w: World, q: Question, s: Seat | undefined, yes: boolean) => { const us = mine(w); return !!us && (q.a === us.id || q.b === us.id || s?.payroll[us.id] !== undefined || (q.k === 'bars' && !yes && venuesOf(w, us).some((v) => v.hood === q.hood))); };
/** What else is settled in his own streets comes by letter once in so many days. The rest of it is in the paper, and on The Talk. */
const STREET_NEWS = 90;
const lines = (w: World, ls: Dated[]) => ls.flatMap((l) => (typeof l === 'string' ? [l] : yearOf(w.day) >= l[0] && yearOf(w.day) <= l[1] ? [l[2]] : []));
export function settle(c: Ctx, q: Question, forced?: boolean) {
  const { w, rng } = c, t = town(w), x = namesOf(w, q), s = seatAt(w, q.seat), us = mine(w); t.questions = t.questions.filter((y) => y !== q); for (const f of Object.values(work(w).faces)) if (f.q?.id === q.id) f.q = undefined;
  const e = q.ev !== undefined ? (w.elections ?? []).find((y) => y.id === q.ev) : undefined; for (const p of q.ps) if (p.two && !p.caught) p.n = rng.chance(0.5) ? 60 : -60;
  const n = tally(w, q), yes = e ? e.winner === q.n : forced ?? n > 0, side: 1 | -1 = yes ? 1 : -1, key = yes ? 'yes' : 'no', d = QUESTIONS[q.k], his = touches(w, q, s, yes), off = toldOff(w, q, yes ? x.b : x.a);
  const extra = THEN[q.k](c, q, yes, { a: x.a, b: x.b, n: x.n, s }), own = settlePledges(c, q, side), did = q.said || Math.abs(q.hand ?? 0) > 5 || own.length > 0;
  const news = !did && !his && q.hood !== undefined && isHome(w, q.hood) && rested(w, 'street', STREET_NEWS), seen = did || (his && !off) || news; if (news) rest(w, 'street');
  // (what only the paper has keeps its own count, or it would use up the words that he hasn't read)
  const ours = us && (q.a === us.id || q.b === us.id) ? OURS[q.k] : undefined, text = `${say(anew(c, `v2:q:${seen ? '' : 'p:'}${q.k}:${ours ? 'us:' : ''}${key}`, ours ? ours[key] : [d.did[yes ? 0 : 1], ...lines(w, AGAIN[q.k][key])]), w, x)}${extra}`;
  t.done.push({ d: w.day, k: q.k, t: text, yes, mine: q.said }); if (t.done.length > 40) t.done.shift();
  const told = [text];
  if (q.said) { known(w, us, q.said === side ? 1.5 : 0.5, q.said === side ? 1.5 : 0); const how = q.said !== side ? 'wrong' : Math.abs(q.hand ?? 0) > 8 ? 'pushed' : 'right'; told.push(anew(c, `v2:stood:${how}`, STOOD[how])); for (const p of alive(w, q)) if (Math.abs(p.n) > 45 && !p.hidden) remember(w, p.who, me(w).id, p.n * q.said > 0 ? { kind: 'esteem', act: 'v2_my_side', w: 6 } : { kind: 'slight', act: 'v2_other_side', w: 4 }); }
  if (seen) tell(c, say(anew(c, `v2:settled:${q.k}`, SETTLED[q.k]), w, x), [...told, ...own].join('\n\n'));
  const entry = note(w, text, [x.n, x.m], q.hood === undefined ? 3 : 2, true, headFor(w, q, x, text, yes), 'politics'); if (off) entry.told = true;
}
export function daily(c: Ctx) {
  const { w } = c, t = v2(w).town; if (!t) return;
  for (const q of [...t.questions]) {
    if (q.k === 'election') { const e = (w.elections ?? []).find((x) => x.id === q.ev); if (!e || e.winner === -2 || w.day > q.due + 45) t.questions = t.questions.filter((x) => x !== q); else if (e.winner !== -1) settle(c, q); else if (w.day % 7 === 0) votes(w, q); continue; }
    if (w.day % 7 === 0 && moot(w, q)) { t.questions = t.questions.filter((x) => x !== q); settlePledges(c, q, undefined); continue; }
    if (q.due <= w.day) settle(c, q);
  }
}
/** Whatever it was about has gone away by itself. */
function moot(w: World, q: Question): boolean {
  if ((q.a !== undefined && !outfitAt(w, q.a)) || (q.b !== undefined && !outfitAt(w, q.b))) return true; if (q.war !== undefined && w.wars.find((x) => x.id === q.war)?.ended) return true;
  if (q.n !== undefined && !isAlive(P(w, q.n))) return true; if (q.seat !== undefined && q.k !== 'election' && seatAt(w, q.seat)?.holder !== q.n) return true; if (q.k === 'street' && ![q.a, q.b].every((o) => venuesOf(w, w.outfits[o!]).some((v) => v.hood === q.hood))) return true; return false;
}
