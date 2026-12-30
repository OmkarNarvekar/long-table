// Being a captain: somebody above him has a line, and wants things for it. He can do them, say yes and do nothing, or say no. And he can
// keep a few of his men to himself, whose work nobody upstairs has been told about.
import { labelOf } from '../../jobs';
import { He, nm } from '../../text';
import { remember } from '../../world';
import type { Job, Outfit } from '../../types';
import { Caller, type Offer } from '../../directors/caller';
import { city, headOf, isPower, powers } from '../chairs/kit';
import { ASKS, CAUGHT_SLOW, NO, QC, UNNOTICED } from '../data/high';
import { rate } from '../regard';
import { hands } from '../trail';
import type { AskKind, AskV2 } from '../types';
import { acts, anew, another, boss, era, free, has, isAlive, loyalty, me, members, mine, noise, offers, P, raise, tell, venuesOf, $, type Ctx, type Person, type World, type Z } from '../kit';
import { high, isCaptain, jobAgainst, jotHigh, say } from './kit';

export const askOf = (w: World): AskV2 | undefined => { const a = w.v2?.high?.ask; return a && isAlive(P(w, a.by)) ? a : undefined; };
export const names = (w: World, a: AskV2) => ({ n: P(w, a.by), m: P(w, a.m), x: a.o !== undefined ? w.outfits[a.o]?.name : undefined, v: a.sum ? $(a.sum) : undefined });
const mineToLend = (w: World) => hands(w).filter((p) => p.capo === w.player.charId && p.outfitId === mine(w)?.id);

/** The family that his line is against, while there is one. */
const against = (w: World, o: Outfit): Outfit | undefined => { const l = headOf(w, o)?.line, x = l?.o !== undefined ? w.outfits[l.o] : undefined; return x && !x.dissolved && isPower(w, x) ? x : undefined; };
/** What he would ask of a captain, if it was this. The work that it takes isn't there until he has asked (`asked`). */
export function want(c: Ctx, b: Person, o: Outfit, k: AskKind): AskV2 | undefined {
  const { w, rng } = c, x = against(w, o), at = (days: number, more: Partial<AskV2> = {}): AskV2 => ({ k, by: b.id, since: w.day, due: w.day + days, ...more });
  if (k === 'hit') { const y = x ?? rng.pick(powers(w).filter((q) => q !== o)); return y && (y.turf.length || venuesOf(w, y).length) ? at(75, { o: y.id }) : undefined; }
  if (k === 'hear') { const y = [x, ...rng.shuffle(powers(w).filter((q) => q !== o))].find((q) => q && headOf(w, q) && isAlive(boss(w, q))); return y ? at(80, { o: y.id, m: y.boss }) : undefined; }
  return k === 'money' ? at(32, { sum: era(w, rng.int(24, 60) * 10) }) : k === 'men' ? at(14) : at(60);
}
/** He has asked. If it's something to be done to somebody, there's a job in it. */
export function asked(c: Ctx, a: AskV2) { const { w } = c, y = a.k === 'hit' ? w.outfits[a.o!] : undefined, j = y && jobAgainst(c, y, a.by); if (j) a.job = j.id; high(w).ask = a; }
/** What serves his line this season, and how much. */
function suits(w: World, o: Outfit): Record<AskKind, number> {
  const l = headOf(w, o)?.line, x = against(w, o);
  return { hit: x && l && ['hold', 'repay', 'swallow', 'deny'].includes(l.k) ? 5 : 0, hear: 1.5, money: o.cash < era(w, 1500) ? 3 : 1.2, men: mineToLend(w).length >= 3 ? 1.2 : 0, still: l?.k === 'quiet' ? 5 : l?.k === 'court' ? 2 : 0.4 };
}
/** The man above him, who wants one thing at a time. */
export const ORDER_CALLS = new Caller('the man above him', {
  often: 0.42,
  offers: (c): Offer[] => {
    const { w } = c, o = mine(w), b = boss(w, o); if (!w.v2 || !o || !isCaptain(w) || w.v2.high?.ask || !free(w, me(w)) || !free(w, b)) return [];
    return (Object.entries(suits(w, o)) as [AskKind, number][]).filter(([, n]) => n > 0).flatMap(([k, weight]) => { const a = want(c, b, o, k); return a ? [{ kind: 'v2_order', with: { by: b.id }, weight, matters: 0.7, taken: () => asked(c, a) }] : []; });
  },
});
export function month(c: Ctx) {
  const { w, rng } = c, h = high(w), o = mine(w), b = boss(w, o), p = me(w); if (h.ask && (!isCaptain(w) || !isAlive(P(w, h.ask.by)) || h.ask.by !== o?.boss)) h.ask = undefined;
  if (!isCaptain(w)) { if (h.own.length && (!o || o.boss === p.id)) h.own = []; return; } if (w.player.auto || !free(w, p) || !free(w, b)) return;
  h.own = h.own.filter((id) => isAlive(P(w, id)) && P(w, id)!.outfitId === o!.id);
  if (h.own.length && !h.ownKnown && rng.chance(0.006 * h.own.length + 0.03 * (h.ownJobs ?? 0) + (has(b, 'paranoid') ? 0.03 : 0))) { h.ownJobs = 0; raise(c, 'v2_second', { by: b.id }); }
}
const over = (c: Ctx, a: AskV2, good: boolean, line: string) => {
  const { w } = c, h = high(w), b = P(w, a.by)!, p = me(w); h.ask = undefined; if (good) { h.kept++; p.standing = Math.min(100, p.standing + 4); remember(w, b.id, p.id, { kind: 'esteem', act: 'v2_did_as_asked', w: 10 }); rate(w, b, 5, 'talk', 'asked you for something, and got it.'); } else { h.broke++; p.standing = Math.max(0, p.standing - 4); remember(w, b.id, p.id, { kind: 'slight', act: 'v2_let_it_go', w: 9 }); }
  jotHigh(w, line); return line;
};
const kept = (c: Ctx, a: AskV2) => over(c, a, true, say(anew(c, `v2:kept:${a.k}`, ASKS[a.k].kept), names(c.w, a)));
const broke = (c: Ctx, a: AskV2) => over(c, a, false, say(anew(c, `v2:broke:${a.k}`, ASKS[a.k].broke), names(c.w, a)));
export function daily(c: Ctx) {
  const { w, rng } = c, a = askOf(w); if (!a || a.due > w.day || w.player.auto) return;
  if (a.k === 'still' && !a.loud) { tell(c, anew(c, 'v2:still:title', ['Two quiet months', 'It was noticed how quiet it was']), kept(c, a)); return; }
  // he may not have been watching, if he was told yes
  if (a.slow && rng.chance(0.45)) { high(w).ask = undefined; jotHigh(w, say(anew(c, 'v2:unnoticed', UNNOTICED), names(w, a))); return; }
  const t = broke(c, a), b = P(w, a.by)!; tell(c, another(c, 'v2:waiting:title', [`${He(b)} was waiting for something`, 'The day has been, and it isn\'t done']), a.slow ? `${say(anew(c, 'v2:slow', CAUGHT_SLOW), names(w, a))} ${t}` : t);
}
/** A job is over. It may be the one that he was asked for, or the noise that he was asked not to make. */
export function wanted(c: Ctx, job: Job, came: boolean, loud: boolean, x?: Outfit): string[] {
  const { w } = c, a = askOf(w); if (!a || !isCaptain(w)) return [];
  if (a.k === 'hit' && came && x && x.id === a.o) return [kept(c, a)];
  if (a.k === 'still' && loud && !a.loud) { a.loud = true; return [broke(c, a)]; }
  return [];
}
/** Work that was done only by the ones who keep it to themselves. */
export const offBooks = (w: World, job: Job): boolean => { const own = w.v2?.high?.own ?? []; return own.length > 0 && job.crew.length > 0 && isCaptain(w) && job.crew.every((id) => own.includes(id)); };
export function ownOver(c: Ctx, job: Job, came: boolean): string[] { const { w } = c; if (!offBooks(w, job) || job.leader !== w.player.charId) return []; const h = high(w); h.ownJobs = (h.ownJobs ?? 0) + 1; noise(w, mine(w), 'jobs', -4); return came ? [QC.took] : []; }

const A = (z: Z, ...k: AskKind[]) => { const a = askOf(z.w); return a && k.includes(a.k) ? a : undefined; };
/** Something about that boss which is still news. */
const heardOf = (w: World, a: AskV2) => Object.values(city(w).known[a.m ?? -1] ?? {}).some((r) => r && w.day - r.d < 300);
acts('as', {
  pay: { label: 'Take it to him', hint: 'In an envelope, before the day.', hours: 1, price: (z) => A(z, 'money')?.sum ?? 0, can: (z) => (A(z, 'money') ? undefined : ''), run: (z) => { const a = A(z, 'money')!; z.o!.cash += a.sum ?? 0; return kept(z.c, a); } },
  lend: { label: 'Send him two', hint: 'The two that you can spare.', hours: 1, can: (z) => (!A(z, 'men') ? '' : mineToLend(z.w).length < 2 ? 'You haven\'t got two.' : undefined), tip: 'You\'re without them for two months. He\'ll ask them what you\'re like to work for, and they\'ll tell him.', run: (z) => { const { w } = z, a = A(z, 'men')!, two = mineToLend(w).sort((x, y) => x.standing - y.standing).slice(0, 2); for (const p of two) p.away = { since: w.day, until: w.day + 60, why: 'a loan', where: 'the boss\'s wall' }; const low = two.find((p) => loyalty(w, p.id, z.me.id) < -5); if (low) remember(w, a.by, z.me.id, { kind: 'slight', act: 'v2_heard_from_mine', w: 5 }); return `${kept(z.c, a)}${low ? ` ${nm(low)} has been telling ${P(w, a.by)!.first} things about you, though.` : ''}`; } },
  tell: { label: 'Go and tell him what you\'ve heard', hint: 'What you know, and how you know it.', hours: 1, can: (z) => { const a = A(z, 'hear'); return !a ? '' : heardOf(z.w, a) ? undefined : 'You haven\'t heard anything new about that man. Ask about him, further down this page.'; }, run: (z) => kept(z.c, A(z, 'hear')!) },
  no: { label: 'Tell him that you won\'t', hint: 'To his face, before the day.', hours: 1, hard: true, can: (z) => (askOf(z.w) ? undefined : ''), tip: 'He won\'t like it. He\'ll like it better than finding out.', run: (z) => refuse(z.c) },
});
export function refuse(c: Ctx): string { const { w } = c, a = askOf(w)!, b = P(w, a.by)!; high(w).ask = undefined; high(w).broke++; remember(w, b.id, me(w).id, { kind: 'slight', act: 'v2_told_him_no', w: has(b, 'proud') ? 10 : 5 }); me(w).standing = Math.max(0, me(w).standing - 2); const t = say(anew(c, 'v2:orderno', NO), names(w, a)); jotHigh(w, t); return t; }

acts('qc', {
  in: { label: 'Take one of them aside', hint: 'He works for you, and nobody else has been told.', hours: 1, can: (z) => (z.me.rank === 'capo' && isCaptain(z.w) ? undefined : ''), tip: 'When you go out with nobody but these, nothing goes up to the family and the police don\'t connect it with them. Your boss would give a lot to know. Every man that you add is another who could tell him.', subs: (z) => mineToLend(z.w).filter((p) => !high(z.w).own.includes(p.id)).sort((a, b) => loyalty(z.w, b.id, z.me.id) - loyalty(z.w, a.id, z.me.id)).slice(0, 10).map((p) => ({ key: String(p.id), label: nm(p), hint: loyalty(z.w, p.id, z.me.id) > 30 ? 'Would never say' : loyalty(z.w, p.id, z.me.id) > 5 ? 'Probably wouldn\'t say' : 'Might say' })), run: (z, _t, a) => { high(z.w).own.push(Number(a)); return say(anew(z.c, 'v2:qcin', QC.in), { n: P(z.w, Number(a)) }); } },
  out: { label: 'Put one back with the others', hint: 'He goes on the books again.', can: (z) => (high(z.w).own.length && isCaptain(z.w) ? undefined : ''), subs: (z) => high(z.w).own.map((id) => ({ key: String(id), label: nm(z.w.people[id]) })), run: (z, _t, a) => { const h = high(z.w); h.own = h.own.filter((id) => id !== Number(a)); return say(QC.out, { n: P(z.w, Number(a)) }); } },
});

export function captainView(z: Z) {
  const { w } = z; if (!isCaptain(w)) return undefined; const h = high(w), a = askOf(w), n = a && names(w, a);
  return {
    boss: z.o!.boss, kept: h.kept, broke: h.broke, men: members(w, z.o!).filter((p) => p.capo === z.me.id).length,
    ask: a && n ? { label: ASKS[a.k].label, tip: ASKS[a.k].tip, what: say(ASKS[a.k].due, n), days: Math.max(0, a.due - w.day), slow: !!a.slow, job: a.job !== undefined && w.jobs?.some((j) => j.id === a.job && !j.done) ? labelOf(w.jobs.find((j) => j.id === a.job)!) : undefined } : undefined,
    own: [...h.own], ownKnown: !!h.ownKnown, acts: offers(z, 0, 'as.pay', 'as.lend', 'as.tell', 'as.no'), ownActs: offers(z, 0, 'qc.in', 'qc.out'),
  };
}
