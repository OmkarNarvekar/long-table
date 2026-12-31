// His table. Once a month the people of his neighbourhoods come to see him, a few at a time, and he has an evening's worth of
// time for three of them. Everybody waits at least a month, and there is a second word before anybody gives up. What he settles
// comes back: the same person, years later, better or worse for it.
import { heard as noted, unheard } from '../again';
import { dateOf, fmtMonth, YEAR } from '../calendar';
import { addHeat, moveSentiment } from '../street';
import { grantFavour } from '../favours';
import { mannerOf, MANNERS, type Manner } from '../manner';
import { first, He, he, him, His, his, nm } from '../text';
import type { Person, World } from '../types';
import { age, ensureIndex, has, isAlive, isInside, nid, P, remember, type Ctx } from '../world';
import { AGAIN, CATCHES, LEFT, LEFT_IT, NEEDS, NEEDS_ABOUT, NEEDS_IN, NEITHER, NOBODY, REFUSED, RETURNS, SPENT, type Line } from './asks';
import { CASES, CASES_ABOUT, GRAVE, MANNERS_IN, QUARRELS, QUARREL_IN, QUARREL_YEARS, type Ans, type Who } from './cases';
import { $, busy, cap, cornerOf, deed, earn, era, fresh, lim, mark, me, odds, once, own, pct, purse, say, SEATS, spend, standIn, yr } from './kit';
import { rules } from '../ext';
import { fits as suitsHim } from '../fits';
import { known } from '../somebody';
import { ownPlaces } from './raids';
import { catchFormula, formulaOf, needFormula } from './formulas';
import type { Axis, Waiting } from './types';

type Raise = (c: Ctx, kind: string, ctx: Record<string, string | number>) => void;
export const courtHooks: { raise?: Raise } = {};
/** While he is locked up, somebody may be minding it (pen/home.ts). `month` is this month's table, with nobody writing to him about it. */
export const minding: { sit?: (c: Ctx, month: () => void) => boolean } = {};

const CASE = new Map(CASES.map((x) => [x.k, x])), NEED = new Map(NEEDS.map((x) => [x[0], x])), CATCH = new Map(CATCHES.map((x) => [x[0], x]));
/** Who has to be a man or a woman for the story to be true, and how many years it takes to come round. */
const SEX: Record<string, 'm' | 'f'> = { baker_marriage: 'm', grandmother_still: 'f', phone_photo: 'm', gambler_priest: 'f', rent: 'f', bully_cop: 'm' };
const YEARS: Record<string, number> = { missing_girl: 11, draft: 20, son_smart: 10, strike_men: 9, garden: 4, eviction_old: 4, stolen_saint: 1, priest_roof: 5, ration_wife: 2, ice_boy: 4, son_pills: 4, idea_man: 7, boy_window: 12, baker_marriage: 19, husband: 6, immigrant: 12, fight_fix: 5, cabaret: 5 };
/** Quarrels told of two women, or of a man; the other one is a man unless it says so. */
const Q_SEX: Record<string, ['m' | 'f' | undefined, 'm' | 'f' | undefined]> = { 'the washing': ['f', 'f'], 'the recipe': ['f', 'f'], 'the fig tree': ['m', 'm'], 'a nickname': ['m', 'm'], 'the goat': ['f', 'm'] };

// ---------------------------------------------------------------- telling it

const he2 = (p: Person) => ({ n: nm(p), f: first(p), he: he(p), him: him(p), his: his(p), He: He(p), His: His(p) });
export function tell(t: string, p: Person, x?: Person, price = '', kin: Record<string, string> = {}): string { const m: Record<string, string> = { ...he2(p), ...kin, x: x ? nm(x) : 'a man from across the river', $: price }; return t.replace(/\{(\w+|\$)\}/g, (_, k: string, at: number) => { const v = m[k] ?? ''; return /(^|[.!?]["”]? )[“"]?$/.test(t.slice(0, at)) ? cap(v) : v; }); }
interface Fx { a: Partial<Record<Axis, number>>; p: number; h: number; cost: number; gain: number; skill?: Parameters<typeof odds>[1] }
const AX: Record<string, Axis> = { l: 'love', f: 'fear', s: 'secrets', m: 'money', k: 'friends', a: 'family', e: 'self', w: 'show', c: 'clean' };
export function fx(t: string): Fx {
  const o: Fx = { a: {}, p: 0, h: 0, cost: 0, gain: 0 };
  for (const x of t.split(' ')) { if (!x) continue; const n = Number(x.slice(1)); if (x[0] === '$') o.cost += n; else if (x[0] === '+') o.gain += n; else if (x[0] === 'o') o.skill = x.slice(1) as Fx['skill']; else if (x[0] === 'p') o.p += n; else if (x[0] === 'h') o.h += n; else if (AX[x[0]]) o.a[AX[x[0]]] = (o.a[AX[x[0]]] ?? 0) + n; }
  return o;
}
/** `out` is what came of it, and after the || what came of it if it failed. Where many people are given the same answer there's a list instead: `ends`
 *  for one that comes off, `fails` for one that doesn't, and `plus` for a line that goes after either. One of each is chosen as it's said. */
interface Opt { key: string; label: string; hint: string; f: Fx; out: string; free?: boolean; ends?: readonly string[]; fails?: readonly string[]; plus?: readonly string[] }
const toOpt = ([key, label, hint, f, out]: Ans): Opt => ({ key, label, hint, f: fx(f), out });
const dollars = (w: World, a: Ans) => { const f = fx(a[3]); return f.cost ? $(era(w, f.cost)) : ''; };
const need = (k: string) => { const [, a, b] = k.split(':'); return { n: NEED.get(a)!, c: CATCH.get(b)! }; };
const quarrel = (k: string) => QUARRELS[Number(k.slice(2))];

/** Said in full the first time, and after that by the first name, as people do. */
export function familiar(t: string, ps: (Person | undefined)[]): string {
  if (new Set(ps.map((p) => p && first(p))).size < ps.length) return t;
  for (const p of ps) { if (!p) continue; const n = nm(p), i = t.indexOf(n); if (i >= 0) t = t.slice(0, i + n.length) + t.slice(i + n.length).split(n).join(first(p)); }
  return t;
}
/** The words for the relative in it. */
export const kinOf = (w: World, x: { k: string; who: number; kin?: number }) => formulaOf(x.k)?.words(w, P(w, x.who)!, P(w, x.kin)) ?? {};
/** What is said across the table, the same all month. */
export function story(w: World, x: Waiting): { title: string; text: string } {
  const s = plainStory(w, x); return { title: s.title, text: familiar(own(w, s.text), [P(w, x.who), P(w, x.about), P(w, x.kin)]) };
}
function plainStory(w: World, x: Waiting): { title: string; text: string } {
  const p = P(w, x.who)!, b = P(w, x.about), K = kinOf(w, x), bye = formulaOf(x.k)?.leaving(P(w, x.kin)), leaving = bye ? ` ${tell(bye, p)}` : '', seat = MANNERS_IN.find(([t]) => t && has(p, t))?.[1] ?? [], plain = MANNERS_IN[MANNERS_IN.length - 1][1], pool = [...seat, ...plain], sit = tell(pool[(x.id * 7 + x.v) % pool.length], p);
  if (x.back) return { title: x.back.o === 'well' ? 'Come back to say something' : x.back.o === 'held' ? 'From the night at the door' : 'Come back about the last time', text: `${returned(w, x)} It was ${fmtMonth(x.back.day)}.` };
  if (x.k.startsWith('n:')) { const { n } = need(x.k); return { title: 'Wants something small', text: `${sit} ${tell(n[2], p, b, $(era(w, n[3])), K)}${leaving}${x.n ? ` You asked if that was all. ${tell(need(x.k).c[1], p, b, '', K)}` : ''}` }; }
  if (x.k.startsWith('q:')) { const q = quarrel(x.k); return { title: `Over ${q[0]}`, text: `${sit} ${tell(q[1], p, b)}` }; }
  const d = CASE.get(x.k)!; return { title: 'Has come about something', text: `${sit} ${tell(d.tells[x.v % d.tells.length], p, b, d.opts.map((o) => dollars(w, o)).find(Boolean) ?? '', K)}${leaving}` };
}
function returned(w: World, x: Waiting): string {
  const p = P(w, x.who)!, b = x.back!;
  if (b.k === 'stood') return tell([`{n} stood in the door that night when they came for the place, and has never spoken of it. {He} has come to ask if you'd stand up with {him}, in church, in a month. There's a child, and it's going to have your name whether you like it or not.`, `{n} has been telling people about that night at the door, and it gets longer. There were nine of them, the last time, and you were taller. If anybody asks you, {he} says, at the wedding on Saturday, {he}'d be glad if you said nine.`][x.id % 2], p);
  if (b.k.startsWith('n:')) {
    const what = need(b.k).n[4].toLowerCase(), a = NEEDS_ABOUT[b.k.split(':')[1]];
    return b.o === 'well' ? tell([`{n} is doing well. {He} wanted you to see the coat. You did {him} a good turn once (“${what}”), and {he} has been waiting till {he} had something to give you for it.`, `“You won't remember me,” says {n}. You do. It was “${what}”, and {he} looks ten years younger than {he} did then.`, `{n} has a boy with {him}, scrubbed. “This is the one I told you about,” {he} tells the boy. It was only “${what}”. The boy's looking at you as if you were a horse.`, `{n} has put twenty dollars on the table. It's for the next one who comes to you about ${a}, {he} says, and you aren't to say who from.`, `{n} has come with nothing at all to ask. {He} told the boy that, and the boy didn't believe it. The last time it was ${a}, and that's all seen to.`][x.id % 5], p, undefined, '', kinOf(w, x))
      : tell([`You turned {n} away once, over something small. {He} got it from somebody else, and {he} has been paying for it ever since. {He} isn't here to ask. {He} thought you should see the bill.`, `{n} hasn't forgotten the last time. {He} has something to say, and {he} says it standing up, and people have stopped eating.`, `“I asked you for one thing,” says {n}. {He} holds up the one finger. {He} has a shop now, {he} says, and your people aren't welcome in it.`, `“No hard feelings,” says {n}, and tells you what they are, one at a time.`, `{n} sat down and asked if you still couldn't help with ${a}. It's been seen to since. {He} only wanted to hear you say it again.`][x.id % 5], p);
  }
  if (b.k.startsWith('q:')) { const q = quarrel(b.k)[0]; return tell((b.o === 'well' ? [`You settled it for {n} once, over ${q}. The two of them have opened a business together, and they can't agree about the sign, and they'd like you to do it again.`, `“We still don't agree about ${q},” says {n}. “But we've got you to blame for it now.” There's a bottle, from the two of them.`, `There hasn't been a word about ${q} since, says {n}, and there's nothing left to talk about on the stairs. {He} would like to know if you've got anything else.`]
    : [`{n} still hasn't forgiven you about ${q}. {He} has written it all down, and there are drawings.`, `{n} would like you to know that {he} has never got over ${q}. {He} has got over two operations and a fire.`, `{n} has come to say that you were wrong about ${q}, and has brought three people who think so too.`])[x.id % 3], p, P(w, x.about)); }
  const d = CASE.get(b.k)!; return tell((b.o === 'well' ? d.well : d.ill) ?? '', p, P(w, x.about), dollars(w, d.opts[0]), kinOf(w, x));
}

/** What somebody has come about, in a few words: "the goat". Nothing, if he wouldn't tell the boy. */
export function about(w: World, x: Waiting): string | undefined {
  const k = x.back?.k ?? x.k, t = k === 'stood' ? 'that night at the door' : k.startsWith('q:') ? quarrel(k)[0] : k.startsWith('n:') ? NEEDS_ABOUT[k.split(':')[1]] : CASES_ABOUT[k];
  return t && own(w, tell(`about ${t}`, P(w, x.who)!, P(w, x.about), '', kinOf(w, x)).slice(6));
}
/** Is it something that a person could smile at? */
export const isLight = (x: Waiting) => !x.back && !GRAVE.has(x.k.startsWith('n:') ? x.k.split(':')[1] : x.k) && (/^[qn]:/.test(x.k) || x.k in CASES_ABOUT);
/** One of the lines that are so today, and that he hasn't been told lately. What he's told is noted against the whole list, so a line that is seldom so isn't
 *  forgotten any sooner than the rest. */
export function lineOf<T>(c: Ctx, key: string, list: readonly Line<T>[], so: (when: (t: T) => boolean) => boolean): string | undefined {
  const open = list.filter(([when, t]) => (!when || so(when)) && suits(c.w, t)).map(([, t]) => t); if (!open.length) return undefined;
  const t = unheard(c, `cn:${key}`, open); noted(c.w, `cn:${key}`, list.map(([, q]) => q), t); return t;
}

/** What he can say to it. */
export function options(w: World, x: Waiting): Opt[] {
  if (x.back) {
    const often = (k: keyof typeof AGAIN, label: string, hint: string, f: string): Opt => ({ key: k, label, hint, f: fx(f), out: '', ends: AGAIN[k] });
    if (x.back.o === 'ill') return [
      often('mend', 'Say that you were wrong, and make it good', 'It would cost you something, and it is late.', '$60 l6 p20'),
      often('hear', 'Let {him} say it, all of it', 'It costs nothing but your face.', 'l3 f-1 p9'),
      often('door', '"You\'ve said it. There\'s the door."', 'People will hear how you said it.', 'f5 l-4 p-6')];
    return [
      often('drink', 'Send for a bottle, and sit with {him}', 'There is no business in it at all.', 'l5 k2 p8'),
      x.back.k === 'ice_boy' ? toOpt(['door', 'Put {him} down for the next door that comes free', '{He} would come to work for you, if you asked.', 'l3 p14 k1', '{f} has gone to buy a pair of shoes with thick soles. {He}\'ll say yes to any post that you offer.']) : often('owe', '"There may be something that you can do for me."', 'You would have a favour in hand.', 's3 m2 l-1 p-2'),
      often('wave', '"Forget it. I have."', 'You haven\'t, and people will know.', 'l3 c2 w2 p6')];
  }
  if (x.k.startsWith('n:')) {
    const { n, c } = need(x.k), t = fx(c[3]), extra = c[2] ? ` ${c[2]}` : '', join = (f: string) => { const o = fx(f); for (const k of Object.keys(t.a) as Axis[]) o.a[k] = (o.a[k] ?? 0) + t.a[k]!; o.p += t.p; o.h += t.h; o.cost += t.cost; o.gain += t.gain; return o; };
    const cost = n[3] ? `$${n[3]} ` : '', easy = n[3] ? '' : ' opresence';
    const [came, not] = n[5].split('||'), out = `${came}${extra}${easy && not ? `||${not}` : ''}`;
    return [
      { key: 'yes', label: n[4], hint: 'And want nothing for it.', f: join(`${cost}l5 p12${easy}`), out },
      { key: 'owe', label: `${n[4]}, for a favour`, hint: '{He} would owe you one, and so would {his} children.', f: join(`${cost}s2 m2 l1 p4${easy}`), out, plus: RETURNS },
      ...(x.n ? [] : [{ key: 'why', label: '"And what is it that you\'re not telling me?"', hint: 'You find out what is behind it, if there is anything. It costs no time.', f: fx(''), out: '', free: true }]),
      { key: 'no', label: ['"Not this time."', '"I can\'t help you with that."', '"I\'m sorry. No."'][x.v % 3], hint: '{He} would have to go to somebody else.', f: fx('l-2 p-7 e1'), out: '', ends: REFUSED },
    ];
  }
  if (x.k.startsWith('q:')) { const q = quarrel(x.k), b = P(w, x.about); return [
    { key: 'one', label: `Find for {f}`, hint: `${b ? nm(b) : 'The other one'} would mind.`, f: fx('l2 f1 p10'), out: q[2] },
    { key: 'two', label: `Find for ${b ? first(b) : 'the other one'}`, hint: '{f} came to you first, and wouldn\'t forget it.', f: fx('l2 f1 p-8'), out: q[3] },
    { key: 'both', label: 'Find a way that suits them both', hint: 'It takes some thinking. It may please nobody.', f: fx('l6 p7 ocunning'), out: q[4], fails: NEITHER },
  ]; }
  // an answer that leans on men, or a capo, or a mother that he hasn't got isn't offered
  const l = CASE.get(x.k)!.opts.map(toOpt), can = l.filter((o) => suits(w, o.label, o.hint, o.out));
  return can.length >= 2 ? can : l;
}

// ---------------------------------------------------------------- who comes

/** Is it true of the man who sits at this table? The words themselves say what they take for granted (fits.ts). Every story is asked before it is dealt. */
export const suits = (w: World, ...words: string[]) => suitsHim(w, words.join(' '));
/** Everything a case might say, but for its answers: those are looked at one by one, in `options`. */
const wordsOf = (d: (typeof CASES)[number]) => [...d.tells, d.gone, d.well ?? '', d.ill ?? ''];
const okYear = (w: World, from?: number, to?: number) => (from === undefined || yr(w) >= from) && (to === undefined || yr(w) <= to);
const SHOP = new Set(['shopkeeper', 'baker', 'landlord', 'grocer', 'butcher', 'barber', 'tailor']), WORK = new Set(['dockworker', 'laborer', 'factory', 'teamster', 'mechanic', 'carpenter', 'bricklayer', 'driver', 'waiter', 'cook', 'clerk', 'idle', 'baker', 'guard']), NOT = new Set(['patrolman', 'sergeant', 'detective', 'captain', 'agent', 'prosecutor', 'judge', 'politician', 'official', 'bishop', 'priest', 'warden', 'child', 'editor']);
function fits(w: World, p: Person, k: Who): boolean {
  const a = age(w, p);
  switch (k) {
    case 'man': return p.sex === 'm' && a >= 22 && a < 70;
    case 'woman': return p.sex === 'f' && a >= 19 && a < 45;
    case 'shop': return SHOP.has(p.role) && a >= 24;
    case 'old': return a >= 60;
    case 'young': return p.sex === 'm' && a >= 16 && a <= 23;
    case 'widow': return p.sex === 'f' && a >= 34 && !isAlive(P(w, p.spouse));
    case 'worker': return p.sex === 'm' && a >= 20 && a < 60 && WORK.has(p.role);
    case 'parent': return a >= 32 && a < 62;
    default: return a >= 21;
  }
}
/** Does a story have to be told by a man, or by a woman? And the other one in it? */
export function sexFor(key: string): ['m' | 'f' | undefined, 'm' | 'f' | undefined] {
  if (key.startsWith('q:')) return Q_SEX[quarrel(key)[0]] ?? [undefined, 'm'];
  const who = key.startsWith('n:') ? need(key).n[1] : CASE.get(key)!.who;
  return [SEX[key] ?? (who === 'man' || who === 'young' || who === 'worker' ? 'm' : who === 'woman' || who === 'widow' ? 'f' : undefined), 'm'];
}
/** Where his people are: the neighbourhood of his table, and every other one where he has a place. */
export const hoodsOf = (w: World): number[] => [...new Set([cornerOf(w).hood, ...ownPlaces(w).map((v) => v.hood)])];
/** For so long nobody who has been comes again about something new, while there's anybody else to come. And however few there are, not for so long. */
const REST = 550, LEAST = 200;
/** Whoever could come, in the order that they're asked: the ones who haven't been lately, then those of them who will be back about the last time as well, and if there's nobody else, the rest. */
function crowds(w: World): { pools: Person[][]; all: Person[] } {
  const k = cornerOf(w), pl = me(w), hs = new Set(hoodsOf(w)), here = new Set(k.waiting.map((x) => x.who)), due = new Set(k.seeds.map((x) => x.who)), ago = (p: Person) => w.day - (k.came?.[p.id] ?? -REST);
  const all = [...ensureIndex(w).alive].map((id) => w.people[id]).filter((p) => hs.has(p.hood) && p.outfitId === null && p.houseId !== pl.houseId && !NOT.has(p.role) && !isInside(w, p) && !here.has(p.id) && age(w, p) >= 16), rested = all.filter((p) => ago(p) >= REST);
  return { all, pools: [rested.filter((p) => !due.has(p.id)), rested, all.filter((p) => ago(p) >= LEAST)] };
}
const outsider = (c: Ctx): Person | undefined => { const { w, rng } = c, o = me(w).outfitId, l = [...ensureIndex(w).alive].map((id) => w.people[id]).filter((p) => p.outfitId !== null && p.outfitId !== o && p.sex === 'm' && !isInside(w, p) && p.rank !== 'boss'); return l.length ? rng.pick(l) : undefined; };
function heard(w: World, key: string): boolean { return cornerOf(w).recent.includes(key); }
function told(w: World, key: string) { const r = cornerOf(w).recent; r.push(key); if (r.length > 220) r.splice(0, r.length - 220); }

/** The longest ago first, and the ones never told before all of them. */
const oldest = (w: World, l: readonly string[]) => { const r = cornerOf(w).recent, at = new Map(l.map((x) => [x, r.lastIndexOf(x)])); return (a: string, b: string) => at.get(a)! - at.get(b)!; };
/** Is it the time of year for it? */
const inSeason = (w: World, m?: number[]) => !m || m.includes(dateOf(w.day).m);
/** Somebody new, about something that hasn't been heard at this table for a long time. `near`: anybody at all, for him to have quarrelled with. */
function newcomer(c: Ctx, pool: Person[], near: Person[]): Omit<Waiting, 'since' | 'until'> | undefined {
  const { w, rng } = c, k = cornerOf(w), t = k.type, home = pool.filter((p) => p.hood === k.hood), from = home.length > 6 && rng.chance(0.65) ? home : pool, id = nid(w);
  const pickFor = (who: Who, sex?: 'm' | 'f') => { const l = from.filter((p) => fits(w, p, who) && (!sex || p.sex === sex)); return l.length ? rng.pick(l) : undefined; };
  // a story about a relative goes to somebody who has one; and if there is nobody, a few can be about one who is passing through
  const withKin = (key: string, who: Who, sex?: 'm' | 'f'): { p: Person; kin?: number } | undefined => {
    const f = formulaOf(key); if (!f) { const p = pickFor(who, sex); return p && { p }; }
    for (const l of from === pool ? [from] : [from, pool]) {
      const can = l.filter((p) => fits(w, p, who) && (!sex || p.sex === sex)).map((p) => ({ p, l: f.cast(w, p) })).filter((x) => x.l.length);
      if (can.length) { const x = rng.pick(can), kin = rng.pick(x.l); known(w, kin); return { p: x.p, kin: kin.id }; }
    }
    const p = f.needs ? undefined : pickFor(who, sex); return p && { p };
  };
  const roll = rng.next();
  if (roll < 0.42) {
    const list = CASES.filter((d) => okYear(w, d.from, d.to) && !heard(w, d.k) && (!d.for || (t && d.for.split(' ').includes(t))) && suits(w, ...wordsOf(d)));
    for (const d of rng.shuffle(list).sort((a, b) => Number(!!b.for) - Number(!!a.for)).slice(0, 5)) {
      const y = withKin(d.k, d.who, SEX[d.k]); if (!y) continue;
      const p = y.p; if (d.k === 'immigrant' && ['black', 'anglo', 'puertorican'].includes(p.heritage)) continue;
      const about = d.tells.concat(d.opts.map((o) => o[4])).some((x) => x.includes('{x}')) ? outsider(c) : undefined;
      told(w, d.k); return { id, k: d.k, who: p.id, about: about?.id, kin: y.kin, v: rng.int(0, 5) };
    }
  }
  if (roll < 0.62) {
    const list = QUARRELS.map((q, i) => ({ q, i })).filter(({ q, i }) => !heard(w, `q:${i}`) && okYear(w, ...(QUARREL_YEARS[q[0]] ?? [])) && inSeason(w, QUARREL_IN[q[0]]) && suits(w, ...q));
    if (list.length) { const { q, i } = rng.pick(list), [a, b] = Q_SEX[q[0]] ?? [undefined, 'm'], p = pickFor('any', a), other = p && near.filter((x) => x.id !== p.id && x.houseId !== p.houseId && x.hood === p.hood && age(w, x) >= 21 && (!b || x.sex === b)); if (p && other?.length) { told(w, `q:${i}`); return { id, k: `q:${i}`, who: p.id, about: rng.pick(other).id, v: rng.int(0, 5) }; } }
  }
  const ns = rng.shuffle(NEEDS.filter((n) => okYear(w, n[6], n[7]) && inSeason(w, NEEDS_IN[n[0]]) && !k.recent.slice(-26).includes(`n:${n[0]}`) && suits(w, n[2], n[4], n[5]))), late = oldest(w, NEEDS.map((n) => `n:${n[0]}`)), later = oldest(w, CATCHES.map((q) => `c:${q[0]}`));
  for (const n of ns.sort((a, b) => late(`n:${a[0]}`, `n:${b[0]}`))) {
    const about = needFormula(n[0]), y0 = withKin(`n:${n[0]}:`, n[1]), p = y0?.p; if (!p) continue;
    // one relative to a story: what is behind it can only be a brother or a sister when the story hasn't got somebody already, and he has one
    const has1 = (q: (typeof CATCHES)[number]) => { const f = catchFormula(q[0]); return !f || (!about && f.cast(w, p).length > 0); };
    const cs = CATCHES.filter((q) => has1(q) && !k.recent.slice(-20).includes(`c:${q[0]}`) && !heard(w, `${n[0]}:${q[0]}`) && suits(w, q[1], q[2]));
    const q = rng.shuffle(cs.length ? cs : CATCHES.filter((y) => has1(y) && suits(w, y[1], y[2]))).sort((a, b) => later(`c:${a[0]}`, `c:${b[0]}`))[0];
    told(w, `n:${n[0]}`); told(w, `c:${q[0]}`); told(w, `${n[0]}:${q[0]}`);
    const behind = about ? undefined : catchFormula(q[0]), kin = y0!.kin ?? (behind && known(w, rng.pick(behind.cast(w, p))).id);
    return { id, k: `n:${n[0]}:${q[0]}`, who: p.id, kin, v: rng.int(0, 5) };
  }
  return undefined;
}

/** Once a month. */
export function courtMonthly(c: Ctx) {
  const { w, rng } = c, k = cornerOf(w), pl = me(w);
  // nobody goes home while he is locked up or away: it waits, as the page says that it will
  if (busy(w)) { if (!minding.sit?.(c, () => courtMonthly(c))) for (const x of k.waiting) { x.until += 30; x.warned = undefined; } return; }
  // the ones who have waited long enough, and whoever he was told last month that he wouldn't see again
  for (const x of [...k.waiting]) {
    if (!isAlive(P(w, x.who)) || isInside(w, P(w, x.who)!) || (!x.back && x.kin !== undefined && !isAlive(P(w, x.kin)))) { k.waiting = k.waiting.filter((y) => y !== x); continue; }
    if (x.until <= w.day || (x.warned && standIn.id === undefined)) gone(c, x);
  }
  const late = k.waiting.filter((x) => !x.warned && x.until - w.day <= 32);
  // whoever is about to give up gets a letter: his own, or a line in the one that says who has come tonight
  const warn = () => { if (!late.length || k.seats <= 0 || standIn.id !== undefined) return; for (const x of late) x.warned = true; courtHooks.raise?.(c, 'cn_urgent', { n: late.length }); };
  if (!(ownPlaces(w).length || pl.rank !== 'associate')) return warn();
  // every month there is a fresh pot, whether anybody new comes or not
  const spent = k.seats < SEATS; k.seats = SEATS; k.stand = w.day + 30;
  const { pools, all } = crowds(w), quiet = rng.chance(k.type === 'ghost' ? 0.2 : 0.1);
  if (quiet) { mark(w, 'Nobody came to the table. It was a quiet month, or everybody had heard something.'); return warn(); }
  const n = lim((k.type === 'king' ? 4 : 3) + (rng.chance(0.5) ? 1 : 0) + (rng.chance(0.25) ? 1 : 0) - (k.waiting.length > 1 ? 1 : 0) - (w.day - k.since < YEAR ? 1 : 0), 2, 5);
  const add = (x: Omit<Waiting, 'since' | 'until'>) => { const came = (k.came ??= {}), was = came[x.who]; k.waiting.push({ ...x, since: w.day, until: w.day + rng.int(48, 80), ...(was !== undefined && !x.back ? { was } : {}) }); came[x.who] = w.day; };
  for (const [id, d] of Object.entries(k.came ?? {})) if (w.day - d > 12 * YEAR || !isAlive(P(w, Number(id)))) delete k.came![Number(id)];
  const due = k.seeds.filter((s) => s.due <= w.day).slice(0, 2);
  for (const s of due) { k.seeds = k.seeds.filter((y) => y !== s); const p = P(w, s.who), kd = P(w, s.kin); if (isAlive(p) && !isInside(w, p) && (s.kin === undefined || isAlive(kd)) && !k.waiting.some((x) => x.who === s.who)) { befalls(c, s.k, s.o, p, kd); add({ id: nid(w), k: s.k, who: s.who, about: s.about, kin: s.kin, v: rng.int(0, 5), back: { k: s.k, o: s.o, day: s.day } }); } }
  const was = k.waiting.length, [lo, hi] = rules.table.fresh, room = Math.max(n, Math.min(rules.table.most, was + (hi ? rng.int(lo, hi) : 0)));
  while (k.waiting.length < room) {
    const had = new Set(k.waiting.map((x) => x.who)), out = (l: Person[]) => l.filter((p) => !had.has(p.id)); let x: ReturnType<typeof newcomer>;
    for (const pool of pools) if ((x = newcomer(c, out(pool), out(all)))) break;
    if (!x) break; add(x);
  }
  if (!k.waiting.length) return;
  if (k.waiting.length === was && !due.length && !spent) return warn();
  if (standIn.id !== undefined) return;
  for (const x of late) x.warned = true;
  once(w, 'table', `The first time that somebody came to you with their hat in their hands. It was ${nm(P(w, k.waiting[0].who)!)}.`);
  if (w.player.manner?.on) { const t = playTable(c); courtHooks.raise?.(c, 'cn_played', { t: t.slice(0, 1400) }); return; }
  courtHooks.raise?.(c, 'cn_waiting', { n: k.waiting.length, late: late.length });
}
/** Bad news can come sooner than good. */
const illIn = (key: string) => formulaOf(key)?.ill ?? YEARS[key];
/** What the words say has happened to somebody's relative happens to him. */
const befalls = (c: Ctx, key: string, what: string, p: Person, kin?: Person): string => (isAlive(kin) && formulaOf(key)?.then(c, what, p, kin)) || '';
/** He was never seen. He does something about it. */
function gone(c: Ctx, x: Waiting) {
  const { w, rng } = c, k = cornerOf(w), p = P(w, x.who)!, b = P(w, x.about), d = CASE.get(x.k);
  k.waiting = k.waiting.filter((y) => y !== x);
  if (x.back) { remember(w, p.id, me(w).id, { kind: 'slight', act: 'table_missed', w: 3 }); return; }
  const K = kinOf(w, x), t = d ? tell(d.gone, p, b, '', K) : x.k.startsWith('q:') ? tell(fresh(c, 'left.q', LEFT_IT), p, b, '', { q: quarrel(x.k)[0] }) : tell(fresh(c, 'left', LEFT), p, b);
  k.near.push({ d: w.day, t: own(w, t) }); if (k.near.length > 14) k.near.shift();
  remember(w, p.id, me(w).id, { kind: 'slight', act: 'table_missed', w: 6 }); moveSentiment(w, p.hood, me(w).outfitId, -1.2, 0); deed(w, { love: -1 });
  befalls(c, x.k, 'gone', p, P(w, x.kin));
  if (d?.ill && rng.chance(0.6) && (x.kin === undefined || isAlive(P(w, x.kin)))) k.seeds.push({ k: x.k, o: 'ill', who: p.id, about: x.about, kin: x.kin, day: x.since, due: w.day + Math.round((illIn(x.k) ?? 6) * YEAR * (0.7 + rng.next() * 0.6)) });
}

// ---------------------------------------------------------------- answering

const chanceOf = (w: World, o: Opt) => (o.f.skill ? odds(w, o.f.skill, 0.38) : 1);
export interface AnsView { key: string; label: string; hint: string; price?: number; odds?: string; block?: string; free?: boolean }
export function answersTo(w: World, x: Waiting): AnsView[] {
  const p = P(w, x.who)!, b = P(w, x.about), k = cornerOf(w), K = kinOf(w, x);
  return options(w, x).map((o) => { const cost = o.f.cost ? era(w, o.f.cost) : 0; return { key: o.key, label: own(w, tell(o.label, p, b, '', K)), hint: own(w, tell(o.hint, p, b, '', K)), price: cost || undefined, odds: o.f.skill ? pct(chanceOf(w, o)) : undefined, free: o.free, block: !o.free && k.seats <= 0 ? 'The evening is over. There was time for three.' : cost > purse(w) ? 'You haven\'t got it on you.' : undefined }; });
}
export function courtAct(c: Ctx, id: number, key: string): string {
  const { w, rng } = c, k = cornerOf(w), x = k.waiting.find((y) => y.id === id), no = busy(w);
  if (no) return no;
  const p = x && P(w, x.who), o = x && options(w, x).find((y) => y.key === key);
  if (!x || !isAlive(p) || !o) return 'There was nobody in the chair.';
  const b = P(w, x.about), K = kinOf(w, x);
  if (o.free) { x.n = 1; return own(w, tell(need(x.k).c[1], p, b, '', K)); }
  if (k.seats <= 0) return 'It got late. You have time for three people in an evening, and you have seen three.';
  const cost = o.f.cost ? era(w, o.f.cost) : 0;
  if (cost > purse(w)) return `It would be ${$(cost)}, and you haven't got it.`;
  const ok = rng.chance(chanceOf(w, o)), [good, bad] = o.out.split('||'), came = `${ok ? (o.ends ? fresh(c, `end.${o.key}`, o.ends) : good) : o.fails ? fresh(c, `not.${o.key}`, o.fails) : bad ?? good}${ok && o.plus ? ` ${fresh(c, `plus.${o.key}`, o.plus)}` : ''}`, text = own(w, tell(came, p, b, '', K)), m = ok ? 1 : 0.35;
  if (cost) spend(w, cost, `at the table, for ${nm(p)}`);
  if (o.f.gain) earn(w, era(w, o.f.gain), `at the table, from ${nm(p)}`);
  const a = Object.fromEntries(Object.entries(o.f.a).map(([q, n]) => [q, n! > 0 ? n! * m * 0.36 : n! * 0.36])) as Partial<Record<Axis, number>>;
  deed(w, a); moveSentiment(w, p.hood, me(w).outfitId, (a.love ?? 0) * 0.4, (a.fear ?? 0) * 0.4);
  if (o.f.h) addHeat(w, p.hood, o.f.h);
  const f = o.f.p * (o.f.p > 0 ? m : 1);
  if (f > 0) remember(w, p.id, me(w).id, { kind: 'debt', act: 'table_helped', w: f }); else if (f < 0) remember(w, p.id, me(w).id, { kind: 'slight', act: 'table_refused', w: -f });
  // whoever it was about knows who did it as well, and what was said of him comes true
  const kin = x.back ? undefined : P(w, x.kin), form = x.back ? undefined : formulaOf(x.k);
  if (isAlive(kin)) form?.remembers(c, kin, f);
  const comer = ok ? form?.brings(c, key, p) : undefined, more = comer ? `He gave his name at the desk as ${nm(comer)}, and they've written it down nearly right.` : ok && !x.back ? befalls(c, x.k, key, p, kin) : '';
  if (key === 'two' && b) remember(w, b.id, me(w).id, { kind: 'debt', act: 'table_helped', w: 8 });
  if (key === 'one' && b) remember(w, b.id, me(w).id, { kind: 'slight', act: 'table_refused', w: 5 });
  if (key === 'owe' && ok) grantFavour(c, me(w), p, 'small', 'a word at your table');
  if (x.back?.k === 'ice_boy' && key === 'door') k.won[p.id] = w.day + 10 * YEAR; else if (f >= 12) k.won[p.id] = w.day + 3 * YEAR;
  if (!x.back) {
    const d = CASE.get(x.k), o2 = f > 0 ? 'well' : 'ill', has2 = d ? !!d[o2 as 'well' | 'ill'] : true;
    if (has2 && rng.chance(d ? 0.75 : x.k.startsWith('q:') ? 0.3 : 0.3)) k.seeds.push({ k: x.k, o: o2, who: p.id, about: x.about, kin: x.kin ?? comer?.id, day: w.day, due: w.day + Math.round(((o2 === 'ill' ? illIn(x.k) : YEARS[x.k]) ?? 5) * YEAR * (0.7 + rng.next() * 0.6)) });
    if (k.seeds.length > 60) k.seeds.shift();
  }
  k.waiting = k.waiting.filter((y) => y !== x); k.seats--;
  if (Math.abs(f) >= 12 || x.back) mark(w, `${nm(p)} came to the table${x.back ? ' again, after all that time' : ''}. ${tell(o.label, p, b, '', K).replace(/["“”]/g, '').replace(/[.]$/, '')}.`);
  if (k.seats === 0 || !k.waiting.length) k.told = w.day;
  return say(w, more ? `${text} ${more}` : text, p, b);
}

/** What each manner is after, read from what an answer does. */
const WANTS_OF: Record<Manner, (f: Fx) => number> = {
  warm: (f) => (f.a.love ?? 0) * 1.2 + f.p * 0.3 - (f.a.fear ?? 0) * 0.5 - f.h * 0.4,
  open: (f) => (f.a.love ?? 0) + f.p * 0.4 + (f.cost ? 3 : 0) + (f.a.show ?? 0) * 0.5 - f.h * 0.3,
  careful: (f) => (f.a.secrets ?? 0) * 1.4 + (f.a.clean ?? 0) + f.p * 0.1 + (f.a.love ?? 0) * 0.4 - f.h * 1.5 - (f.cost > 100 ? 2 : 0),
  hard: (f) => (f.a.fear ?? 0) * 1.6 - (f.a.love ?? 0) * 0.15 - (f.cost ? 1.5 : 0) + 1,
  business: (f) => (f.a.money ?? 0) * 1.4 + (f.a.secrets ?? 0) + (f.gain ? 4 : 0) - (f.cost > 60 ? 2.5 : 0) + (f.a.love ?? 0) * 0.25,
};
/** The whole evening, left to go the way that he usually has it. */
export function playTable(c: Ctx, m = mannerOf(c.w)): string {
  const { w } = c, k = cornerOf(w), out: string[] = [];
  const want = (x: Waiting) => { const l = options(w, x).filter((o) => !o.free && (!o.f.cost || era(w, o.f.cost) <= purse(w) * (m === 'open' ? 0.4 : 0.2))).map((o) => ({ o, n: WANTS_OF[m](o.f) * (0.6 + 0.4 * chanceOf(w, o)) })); return l.sort((a, b) => b.n - a.n)[0]; };
  for (let i = 0; i < SEATS && k.seats > 0; i++) {
    const next = k.waiting.map((x) => ({ x, b: want(x) })).filter((q) => q.b).sort((a, b) => a.x.until - b.x.until || b.b.n - a.b.n)[0];
    if (!next) break;
    // what brought him, what was said to him, and what came of it. Where two of them quarrelled the last says what was said, and whoever sits in for him has it in his log
    const p = P(w, next.x.who)!, a = about(w, next.x), label = next.b.o.key === 'both' && standIn.id === undefined ? '' : ` ${tell(next.b.o.label, p, P(w, next.x.about), '', kinOf(w, next.x)).replace(/\.?$/, '.').replace(/\."\.$/, '."').replace(/([?!])"\.$/, '$1"')}`, r = courtAct(c, next.x.id, next.b.o.key);
    out.push(`${nm(p)}${a ? `, ${next.x.back ? 'back ' : ''}about ${a}` : ''}.${label} ${r}`);
  }
  return out.length ? out.join('\n\n') : fresh(c, k.seats <= 0 ? 'spent' : 'nobody', k.seats <= 0 ? SPENT : NOBODY);
}
export const mannerWord = (w: World) => MANNERS[mannerOf(w)].label.toLowerCase();
export const waitingCount = (w: World): { n: number; soon: boolean } => { const k = w.player.corner; return !k || k.seats <= 0 ? { n: 0, soon: false } : { n: k.waiting.length, soon: k.waiting.some((x) => x.until - w.day <= 32) }; };
