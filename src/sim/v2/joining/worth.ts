// What a gang brings to a bigger outfit, what each thing that it asks for costs, and what he would offer instead. Only sums: nothing
// here moves anybody. Both sides are on one scale, so that "what you bring" can be laid against "what you ask for".
import { booksOpen } from '../../family';
import { womenRun } from '../../outfits';
import { OATH_AGE } from '../../oath';
import { age, loyalty } from '../../world';
import { dealOf, under } from '../affiliates';
import { tookOath } from '../gangs';
import { nameOf } from '../regard';
import { boss, era, has, isAlive, isInside, lim, me, members, orgOf, skill, venuesOf, type Outfit, type Person, type World } from '../kit';
import type { JoiningV2, Place, Soft, Terms } from './types';

export const PLACES: Place[] = ['associate', 'soldier', 'capo'];
/** Has he taken the oath, or stood as high as somebody who has? Only an outfit of the two bigger sizes can do that to a man. */
export const isMade = (w: World, p: Person): boolean => { const o = p.outfitId === null ? undefined : w.outfits[p.outfitId]; return tookOath(w, p) || (!!o && !o.dissolved && orgOf(w, o).tier <= 2 && p.rank !== 'associate' && p.rank !== 'none'); };
const others = (w: World, o: Outfit) => members(w, o).filter((p) => p.id !== me(w).id);
/** The ones who could take the oath with him, the best known first. */
export const ready = (w: World, o: Outfit, to: Outfit) => others(w, o).filter((p) => !isMade(w, p) && !isInside(w, p) && age(w, p) >= OATH_AGE && (p.sex === 'm' || womenRun(w, to))).sort((a, b) => b.standing - a.standing || a.id - b.id);

export interface Row { k: string; n: number; why: string }
const round = (n: number) => Math.round(n);
/** What they bring, a line for each thing. He can see all of it from where he is sitting. */
export function brings(w: World, o: Outfit, to: Outfit, who: Person | undefined): Row[] {
  const p = me(w), org = orgOf(w, o), men = members(w, o).filter((q) => !isInside(w, q)).length, held = venuesOf(w, o).length, sworn = others(w, o).filter((q) => isMade(w, q)).length, gangs = under(w, o).length;
  const d = dealOf(w, o.id), sore = to.grudges?.[o.id] ?? 0, like = who ? loyalty(w, who.id, p.id) : 0, name = nameOf(w, o);
  const need = (w.wars.some((x) => !x.ended && (x.a === to.id || x.b === to.id)) ? 8 : 0) + (members(w, to).length < (orgOf(w, to).tier === 1 ? 34 : 15) ? 4 : 0);
  const between = lim(like * 0.12 + (d?.to === to.id ? (d.leash - 45) * 0.16 + (d.depth === 'close' ? 5 : d.depth === 'record' ? 2 : 0) : 0), -14, 14) - Math.min(30, sore * 0.45);
  return [
    { k: 'Your name', n: round(name * 0.6), why: `Street cred of ${name}. It's the biggest part of what you bring.` },
    { k: 'Your men', n: Math.min(22, men), why: `${men} of you who are free to work, counting you.` },
    { k: 'Your places', n: Math.min(15, round(held * 2.5)), why: held ? `${held} with your name behind the door.` : 'You haven\'t got one.' },
    { k: 'Made men', n: Math.min(8, sworn * 2), why: `${sworn} of yours took the oath already. They stay made wherever they go.` },
    { k: 'Gangs behind you', n: Math.min(10, gangs * 2), why: `${gangs} that answer to you, and would come along.` },
    { k: 'What they need', n: need, why: need >= 8 ? 'They have a war on, and they\'re counting heads.' : 'They\'re short of men.' },
    { k: 'Between you', n: round(between), why: between < 0 ? 'They haven\'t forgotten something.' : 'They like dealing with you.' },
    { k: 'How you carry it', n: round((skill(p, 'presence') - 8) * 0.8), why: 'Your presence, across a table.' },
    { k: 'Heat', n: -round(Math.min(14, org.noise.jobs * 0.16)), why: 'The police know your name, and they\'d be bringing that in with you.' },
  ].filter((r) => r.n !== 0);
}
export const worth = (w: World, o: Outfit, to: Outfit, who?: Person) => brings(w, o, to, who).reduce((n, r) => n + r.n, 0);

// ------------------------------------------------------------------ what may be asked for

export const mostMade = (place: Place) => (place === 'capo' ? 10 : place === 'soldier' ? 2 : 0);
export interface Limits { places: { key: Place; off?: string }[]; made: number; madeOff?: string; keep: number; cuts: number[]; box: number; sworn: boolean }
/** A crew has to have somebody in it. */
export const CREW = 4;
export function limits(w: World, o: Outfit, to: Outfit, place: Place): Limits {
  const p = me(w), sworn = isMade(w, p), n = others(w, o).length, shut = !booksOpen(w, to), young = age(w, p) < OATH_AGE;
  const no = sworn ? undefined : shut ? 'The Commission has the books shut. They can\'t make anybody.' : young ? `Nobody is made under ${OATH_AGE}.` : undefined;
  const base = Math.round(to.kickup * 100);
  return {
    // made anywhere is made everywhere: he can't be asked to go back to the door
    places: PLACES.filter((k) => k !== 'associate' || !sworn).map((k) => ({ key: k, off: k === 'associate' ? undefined : no ?? (k === 'capo' && n < CREW ? `A crew has to have men in it. ${CREW} besides you, at least.` : undefined) })),
    made: shut ? 0 : Math.min(mostMade(place), ready(w, o, to).length), madeOff: shut ? 'The books are shut.' : place === 'associate' ? 'Not while you aren\'t made yourself.' : ready(w, o, to).length ? undefined : 'None of them is old enough.',
    keep: venuesOf(w, o).length, cuts: [0, 5, 10, 15, 20].map((x) => base - x).filter((x) => x >= 10), box: Math.round(o.cash), sworn,
  };
}
/** Terms as they can stand: nothing that the place doesn't carry, and no more than there is. */
export function fit(w: World, o: Outfit, to: Outfit, t: Partial<Terms> | undefined): Terms {
  const want = PLACES.includes(t?.place as Place) ? t!.place as Place : 'soldier', open = limits(w, o, to, want).places.filter((x) => !x.off).map((x) => x.key);
  const place = open.includes(want) ? want : [...open].reverse().find((k) => PLACES.indexOf(k) < PLACES.indexOf(want)) ?? open[0] ?? 'associate', L = limits(w, o, to, place), top = L.cuts[0] ?? Math.round(to.kickup * 100);
  const n = (x: unknown, lo: number, hi: number, or: number) => (typeof x === 'number' && Number.isFinite(x) ? Math.max(lo, Math.min(hi, Math.round(x))) : or);
  return { place, made: n(t?.made, 0, L.made, 0), keep: n(t?.keep, 0, L.keep, 0), crew: place === 'capo' || !!t?.crew, box: [0, 50, 100].includes(t?.box as number) ? t!.box! : 100, cut: place === 'capo' && L.cuts.includes(t?.cut as number) ? t!.cut! : top, years: n(t?.years, 0, 3, 2) };
}

// ------------------------------------------------------------------ what it costs

const SOFT = 1.6;
/** What each thing asks of him. Below nothing, it is something given. */
export function costs(w: World, o: Outfit, to: Outfit, soft: Soft | undefined, t: Terms): Record<keyof Terms, number> {
  const sworn = isMade(w, me(w)), small = orgOf(w, to).tier === 1 ? 1 : 0.8, s = (k: Soft) => (k === soft ? SOFT : 1), base = Math.round(to.kickup * 100);
  const box = Math.min(14, Math.sqrt(Math.max(0, o.cash) / era(w, 60)) * 1.2);
  return {
    place: { associate: 0, soldier: sworn ? 0 : 22, capo: sworn ? 34 : 48 }[t.place] * small,
    made: t.made * 2.6 * s('names') * small, keep: t.keep * 2.6 * s('places') * small, crew: t.place === 'capo' ? 0 : t.crew ? 5 : 0,
    box: -box * (t.box / 100) * s('money'), cut: t.place === 'capo' ? (base - t.cut) * 0.7 * s('money') : 0, years: [10, 4, 0, -4][t.years] * s('time'),
  };
}
export const asks = (w: World, o: Outfit, to: Outfit, soft: Soft | undefined, t: Terms) => Object.values(costs(w, o, to, soft, t)).reduce((n, x) => n + x, 0);

const STEPS: Record<Soft, (keyof Terms)[]> = {
  money: ['cut', 'box', 'made', 'keep', 'years', 'crew'], places: ['keep', 'made', 'cut', 'years', 'box', 'crew'],
  names: ['made', 'years', 'cut', 'keep', 'box', 'crew'], time: ['years', 'made', 'cut', 'keep', 'box', 'crew'],
};
/** The same terms with a little taken off here and there until they come to no more than this. The place itself is the last thing to go. */
export function trimmed(w: World, o: Outfit, to: Outfit, soft: Soft, t: Terms, most: number): Terms {
  let x = { ...t };
  const top = limits(w, o, to, 'capo').cuts[0] ?? x.cut, cost = () => asks(w, o, to, soft, x);
  const less: Partial<Record<keyof Terms, () => boolean>> = {
    made: () => x.made > 0 && !!(x.made--, 1), keep: () => x.keep > 0 && !!(x.keep--, 1), cut: () => x.place === 'capo' && x.cut < top && !!(x.cut += 5, 1), years: () => x.years < 3 && !!(x.years++, 1),
    box: () => x.box < 100 && !!(x.box += 50, 1), crew: () => x.crew && x.place !== 'capo' && !(x.crew = false),
  };
  for (let i = 0; i < 80 && cost() > most; i++) {
    let moved = false;
    for (const k of STEPS[soft]) { if (cost() <= most) break; if (less[k]!()) moved = true; }
    if (moved) continue;
    const down = limits(w, o, to, x.place).places.filter((q) => !q.off && PLACES.indexOf(q.key) < PLACES.indexOf(x.place)).pop(); if (!down) break;
    // one place lower, he can have back most of what he wanted with it
    x = fit(w, o, to, { ...t, place: down.key, cut: top });
  }
  return x;
}
/** What is left between them, the part that neither of them can see being a few points either way. */
export const SWING = 6;
export const chance = (known: number, cost: number) => lim((known + SWING - cost + 0.5) / (SWING * 2 + 1), 0, 1);
export const limitOf = (w: World, o: Outfit, to: Outfit, j: JoiningV2) => worth(w, o, to, w.people[j.who]) + j.said + j.luck;

// ------------------------------------------------------------------ who sits down

/** Who talks for them: the one who asked him to lunch, or the boss, or whoever is minding the shop. */
export const speaker = (w: World, to: Outfit): Person | undefined => { const ok = (p: Person | undefined): p is Person => isAlive(p) && !isInside(w, p), b = boss(w, to); return ok(b) ? b : members(w, to).filter((p) => ok(p) && ['underboss', 'consigliere', 'capo'].includes(p.rank)).sort((a, b2) => Number(b2.rank === 'underboss') - Number(a.rank === 'underboss') || b2.standing - a.standing)[0]; };
/** Somebody of theirs who would put in a word. */
export const friendIn = (w: World, to: Outfit, not: number): Person | undefined => members(w, to).filter((p) => p.id !== not && !isInside(w, p) && loyalty(w, p.id, me(w).id) > 18 && p.rank !== 'associate').sort((a, b) => loyalty(w, b.id, me(w).id) - loyalty(w, a.id, me(w).id))[0];
export const softOf = (w: World, to: Outfit, who: Person): Soft => (has(who, 'greedy') || to.cash < era(w, 900) ? 'money' : has(who, 'paranoid') || has(who, 'cautious') ? 'time' : has(who, 'oldschool') || has(who, 'proud') ? 'names' : (['places', 'money', 'names', 'time'] as Soft[])[who.id % 4]);
