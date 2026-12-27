// His own street by day. Something is always going on in it, to somebody who lives there, and he can step in or leave it. What he does
// about it, and how he runs the corner, is what the street thinks of him. A street that likes him hides his men and never saw a thing.
// One that doesn't goes to the police in its good hat.
import { newHouseFor } from '../../family';
import { makePerson } from '../../gen';
import { somebody } from '../../somebody';
import { oddsWord as word } from '../oddsword';
import { nm } from '../../text';
import { age } from '../../world';
import { BLED, BLIND, GOING, GOINGS, HID, LOOKED_AFTER, MOODS, TOLD_ON, WAYS, type Going, type Way, type Whom } from '../data/block';
import { GOOD_FROM } from '../data/goodwill';
import { isHome, work } from '../heard';
import { loose } from '../after';
import { cases, caseAt, jot } from '../trail';
import { isSmall } from '../small';
import type { DayV2, GoingV2 } from '../types';
import { acts, anew, era, free, isAlive, leads, lim, me, mine, nid, noise, offers, P, pay, skill, teach, v2, yearOf, $, type Ctx, type Part, type Person, type World, type Z } from '../kit';
import { apply, bossOf, dayOf, fill, goodIn, jotDay, moveGood, passer, tierOf } from './kit';

export const homes = (w: World): number[] => [...new Set([me(w).hood, ...(mine(w)?.turf ?? [])])];
export const mood = (n: number) => [...MOODS].reverse().find(([at]) => n >= at)![1];

// ------------------------------------------------------------------ what is going on

const WHO: Partial<Record<Whom, { sex?: 'm' | 'f'; roles?: string[]; age: [number, number] }>> = { shop: { roles: ['shopkeeper', 'baker'], age: [28, 70] }, man: { sex: 'm', age: [25, 60] }, woman: { sex: 'f', age: [22, 60] }, boy: { sex: 'm', age: [16, 19] }, old: { age: [66, 92] } };
const FITS: Record<string, (w: World, p: Person) => boolean> = { dance: (w, p) => p.spouse === undefined && age(w, p) < 34, wedding: (_w, p) => p.spouse === undefined, missing: (w, p) => free(w, P(w, p.spouse)), evicted: (w, p) => age(w, p) > 34, needle: (w, p) => age(w, p) > 36 };
/** Nobody on the street answers to it, so somebody has just moved in. */
function moved(c: Ctx, want: { sex?: 'm' | 'f'; age: [number, number]; roles?: string[] }, hood: number): Person {
  const { w, rng } = c, heritage = rng.pick(w.hoods[hood].heritage), house = newHouseFor(c, heritage, hood), a = rng.int(...want.age), p = makePerson(c, { sex: want.sex ?? (rng.chance(0.5) ? 'm' : 'f'), age: a, heritage, houseId: house.id, last: house.name, hood, tier: 'full', role: want.roles?.[0] ?? (a > 65 ? 'retired' : a < 20 ? 'idle' : 'clerk') }); house.head = p.id; return p;
}
function cast(c: Ctx, g: Going, k: Whom, hood: number, not: number[]): Person | undefined {
  const { w, rng } = c, x = v2(w).day?.post, ok = (p?: Person): p is Person => free(w, p) && !not.includes(p.id) && (k !== g.who || !FITS[g.key] || FITS[g.key](w, p));
  if (k === 'boss') { const b = bossOf(w); return ok(b) ? b : undefined; }
  if (k === 'mate') return rng.pick((x?.mates ?? []).map((id) => w.people[id]).filter(ok));
  if (k === 'cop') { const p = P(w, v2(w).small?.cop); return ok(p) && p.hood === hood ? p : undefined; }
  if (k === 'friend') return undefined;
  const near = (p: Person) => p.hood === hood && ok(p); const x2 = WHO[k]!; return somebody(c, { ...x2, also: near }, { hood, not }) ?? (FITS[g.key] && k === g.who ? undefined : moved(c, x2, hood));
}
const fits = (w: World, d: DayV2, g: Going): boolean => {
  const y = yearOf(w.day), good = goodIn(w, me(w).hood), o = mine(w);
  if (g.later || (g.from ?? 0) > y || (g.to ?? 9999) < y || (d.had[g.key] ?? -1e9) > w.day - 950) return false;
  if (g.at === 'post' && (!d.post || d.post.stage >= 3)) return false;
  return !g.when || (g.when === 'bad' ? good <= GOOD_FROM.talks : g.when === 'good' ? good >= GOOD_FROM.hides : g.when === 'charge' ? d.post!.stage >= 1 : g.when === 'outfit' ? leads(w, o) : true);
};
export function begin(c: Ctx, g: Going, who?: Person): GoingV2 | undefined {
  const { w, rng } = c, d = dayOf(w), hood = g.at === 'post' && d.post ? d.post.hood : me(w).hood, busy = [me(w).id, ...d.goings.flatMap((q) => [q.who, q.b ?? -1])], p = who ?? cast(c, g, g.who, hood, busy); if (!p) return undefined;
  const b = g.other ? cast(c, g, g.other, hood, [...busy, p.id]) : undefined; if (g.other && !b) return undefined;
  const x = { id: nid(w), key: g.key, who: p.id, b: b?.id, since: w.day, until: w.day + rng.int(16, 30), hood }; d.had[g.key] = w.day; d.goings.push(x); return x;
}
const names = (w: World, x: GoingV2) => ({ n: w.people[x.who], o: P(w, x.b), b: bossOf(w), f: v2(w).day?.post?.name, hood: x.hood });
const drop = (w: World, x: GoingV2) => { const d = dayOf(w); d.goings = d.goings.filter((q) => q !== x); };
function week(c: Ctx) {
  const { w, rng } = c; if (!isAlive(me(w)) || w.player.auto) return; const d = dayOf(w), here = free(w, me(w));
  for (const x of [...d.goings]) {
    const g = GOING[x.key]; if (!g || !isAlive(w.people[x.who])) { drop(w, x); continue; } if (x.until > w.day) continue;
    drop(w, x); jotDay(w, `${fill(w, g.title, names(w, x))}. ${fill(w, g.left.t, names(w, x))}`); if (here) apply(c, g.left.fx, w.people[x.who], x.hood);
  }
  if (!here) return;
  for (const l of d.later.filter((q) => q.day <= w.day)) { d.later = d.later.filter((q) => q !== l); const g = GOING[l.key], p = w.people[l.who]; if (g && free(w, p) && p.outfitId === null) begin(c, g, p); }
  // a bigger man has less of this. He still lives somewhere
  const t = tierOf(w), most = t !== undefined && t <= 2 ? 1 : 2, aim = d.aim?.key, add = (at: Going['at'], n: number, p: number) => {
    if (d.goings.filter((q) => GOING[q.key]?.at === at).length >= n || !rng.chance(p)) return;
    for (let i = 0; i < 4; i++) { const g = rng.weighted(GOINGS.filter((q) => q.at === at && fits(w, d, q)), (q) => (q.when ? 2.5 : 1) * (aim && q.aims?.includes(aim) ? 3 : 1)); if (!g || begin(c, g)) return; }
  };
  add('street', most, 0.34); add('post', 1, 0.2);
}
const at = (z: Z, t: number) => z.v.day?.goings.find((g) => g.id === t);
const odds = (z: Z, a: Going['a'][number]) => lim((a.p ?? 1) + (a.skill ? (skill(z.me, a.skill) - 9) * 0.035 : 0), 0.05, 0.96);
const answer = (i: number) => ({
  label: (z: Z, t: number) => { const x = at(z, t); return x ? fill(z.w, GOING[x.key].a[i].label, names(z.w, x)) : ''; }, hint: (z: Z, t: number) => { const x = at(z, t); return x ? fill(z.w, GOING[x.key].a[i].hint, names(z.w, x)) : ''; },
  hours: 1, price: (z: Z, t: number) => { const n = GOING[at(z, t)!.key].a[i].cost; return n ? era(z.w, n) : 0; },
  can: (z: Z, t: number) => { const x = at(z, t); return x && GOING[x.key]?.a[i] ? undefined : ''; },
  odds: undefined as undefined | ((z: Z, t: number) => number),
  run: (z: Z, t: number) => {
    const { w, c, rng } = z, x = at(z, t)!, a = GOING[x.key].a[i], p = w.people[x.who], ok = !a.bad || rng.chance(odds(z, a)), o = ok ? a.ok : a.bad!, s = fill(w, o.t, names(w, x)); drop(w, x);
    const more = apply(c, o.fx, p, x.hood, P(w, x.b)); if (o.fx?.next) { const [key, days] = o.fx.next, who = key === 'husband' ? p.spouse ?? p.id : p.id; dayOf(w).later.push({ key, who, day: w.day + days + rng.int(-8, 12), hood: x.hood }); }
    jotDay(w, `${fill(w, GOING[x.key].title, names(w, x))}. ${s.split(/(?<=[.?!]"?) /)[0]}`); return s + more;
  },
});
acts('go', { a: answer(0), b: answer(1), c: answer(2) });

// ------------------------------------------------------------------ the corner, and what it gives back

const coal = (w: World, hood: number) => era(w, 12 + Math.max(0, 5 - w.hoods[hood].wealth) * 5);
export const squeeze = (w: World, hood: number) => era(w, (34 + w.hoods[hood].wealth * 14) * lim(1 + goodIn(w, hood) / 125, 0.2, 1));
export const wayOf = (w: World, hood: number): Way => v2(w).day?.way[hood] ?? 'leave';
function month(c: Ctx) {
  const { w, rng } = c, p = me(w), o = mine(w); if (!isAlive(p) || w.player.auto) return; const d = dayOf(w), g = v2(w).small;
  if (isSmall(w) && g && free(w, p)) {
    if (d.standing.rent && g.rent && g.rent.owed > 0 && p.wealth >= g.rent.owed) { pay(w, -g.rent.owed, 'the room'); g.rent.owed = 0; }
    if (d.standing.parole && g.parole && g.parole.until > w.day) { g.parole.seen = w.day; g.parole.missed = 0; }
    const cop = P(w, g.cop), n = era(w, 8 + g.nights * 0.3); if (d.standing.cop && isAlive(cop) && p.wealth >= n) { pay(w, -n, `${nm(cop)}, his envelope`); g.copLike = lim(g.copLike + 11, -100, 100); noise(w, o, 'jobs', -6); }
  }
  for (const h of homes(w)) {
    const way = leads(w, o) ? wayOf(w, h) : 'leave', was = d.good[h] ?? 0;
    if (way === 'look') { const n = coal(w, h); if (o!.cash >= n) o!.cash -= n; else if (p.wealth >= n) pay(w, -n, `coal and doctors in ${w.hoods[h].name}`); else { jotDay(w, `There was nothing in the box for ${w.hoods[h].name} this month.`); continue; } moveGood(w, h, 3.5); }
    else if (way === 'bleed') { o!.cash += squeeze(w, h); moveGood(w, h, -6); noise(w, o, 'rackets', 2); if (rng.chance(0.25)) jotDay(w, anew(c, 'v2:bled', BLED)); }
    else if (Math.abs(was) > 1) d.good[h] = was - Math.sign(was) * Math.min(2, Math.abs(was));
    const now = goodIn(w, h);
    if (now >= 35 && rng.chance(0.12)) jotDay(w, fill(w, anew(c, 'v2:loved', LOOKED_AFTER), { hood: h }));
    if (now <= GOOD_FROM.talks && rng.chance(lim(-now / 400, 0, 0.25))) toldOn(c, h);
  }
}
/** Somebody has had enough, and has gone to the police about something that he saw. */
function toldOn(c: Ctx, hood: number) {
  const { w } = c, p = passer(c, hood); if (!p) return; const k = cases(w).filter((q) => q.man !== undefined && isHome(w, q.hood)).sort((a, b) => b.hot - a.hot)[0]; jotDay(w, fill(w, anew(c, 'v2:toldon', TOLD_ON), { n: p }));
  if (k) { loose(c, 'face', p.id, k.label, k.hood, k.take, undefined, undefined, k.job, true); jot(w, k, 'Somebody from your own street has come in to talk to him.'); } noise(w, mine(w), 'jobs', 7);
}
/** Would anybody there say so, if they'd seen a face? */
export function blind(c: Ctx, hood: number): boolean { const n = goodIn(c.w, hood); if (n < 12 || !c.rng.chance(lim(n / 115, 0, 0.88))) return false; jotDay(c.w, anew(c, 'v2:blind', BLIND)); return true; }
/** A street that likes him gives a detective nothing to go on. */
export const cools = (w: World, hood: number): number => Math.max(0, goodIn(w, hood)) / 18;
/** What he hears on his own street, when he asks. */
export const tellsYou = (w: World, hood: number): number => goodIn(w, hood) / 350;

acts('bk', {
  hide: { label: 'Let the street hide him', hint: 'He needn\'t go anywhere. Everybody will just stop having seen him.', hours: 1, tip: 'It costs nothing, and you don\'t lose him for the summer. It only works where people think well of you.',
    can: (z, t) => { const l = z.v.work?.loose.find((q) => q.id === t); return !l || (l.kind !== 'known' && l.kind !== 'spender') ? '' : goodIn(z.w, z.me.hood) < GOOD_FROM.hides ? (leads(z.w, z.o) ? 'Your street doesn\'t like you enough for that.' : '') : undefined; },
    run: (z, t) => { const x = work(z.w), l = x.loose.find((q) => q.id === t)!, k = l.job === undefined ? undefined : caseAt(z.w, l.job); x.loose = x.loose.filter((q) => q !== l); moveGood(z.w, z.me.hood, -4); if (k) jot(z.w, k, `Nobody on your street has ever heard of ${nm(z.w.people[l.who])}.`); return anew(z.c, 'v2:hid', HID); } },
});

export function blockView(z: Z) {
  const { w } = z, d = dayOf(w), g = v2(w).small, lead = leads(w, z.o), small = isSmall(w), cop = P(w, g?.cop);
  return {
    goings: d.goings.map((x) => { const q = GOING[x.key]; return { id: x.id, at: q.at, who: x.who, b: x.b, title: fill(w, q.title, names(w, x)), text: fill(w, q.text, names(w, x)), days: Math.max(1, x.until - w.day), acts: offers(z, x.id, 'go.a', 'go.b', 'go.c').map((a, i) => { const y = q.a[i]; return { ...a, price: a.price || undefined, hard: y.hard, odds: y.bad && a.block === undefined ? word(odds(z, y)) : undefined }; }) }; }),
    inRoom: [...d.goings.flatMap((x) => [x.who, x.b]), d.post?.boss, ...(d.post?.mates ?? [])],
    homes: homes(w).map((h) => { const n = Math.round(d.good[h] ?? 0), way = wayOf(w, h); return { hood: h, name: w.hoods[h].name, n, mood: mood(n), way, does: !lead ? undefined : way === 'look' ? `${$(coal(w, h))} a month out of the box` : way === 'bleed' ? `${$(squeeze(w, h))} a month into the box` : 'Nothing in and nothing out' }; }), lead,
    standing: !small || !g ? [] : [...(g.rent ? [{ key: 'rent', label: 'Pay the rent', hint: g.rent.owed > 0 ? `You owe ${$(g.rent.owed)} for the room.` : 'It\'s paid.', on: d.standing.rent }] : []), ...(g.parole && g.parole.until > w.day ? [{ key: 'parole', label: 'See the parole officer', hint: g.parole.missed ? `You've missed him ${g.parole.missed === 1 ? 'once' : 'twice'}. He counts to three.` : 'Once a month. He has your file, and a cold.', on: d.standing.parole }] : []), ...(isAlive(cop) ? [{ key: 'cop', label: `An envelope for ${nm(cop)}`, hint: `${$(era(w, 8 + g.nights * 0.3))} a month. He looks the other way, and remembers who was polite.`, on: d.standing.cop }] : [])],
    log: [...d.log].reverse().slice(0, 10),
  };
}
export const blockPart: Part = {
  key: 'block', week, month,
  commands: {
    way: (c, arg) => { const { hood, way } = arg as { hood: number; way: Way }; if (!WAYS[way] || !leads(c.w, mine(c.w)) || !homes(c.w).includes(hood)) return ''; dayOf(c.w).way[hood] = way; teach(c, 'goodwill', 'What the street thinks of you', 'It\'s your corner, and there are people living on it. You can look after them, or leave them alone, or bleed them. A street that likes you hides your men, and can\'t remember what anybody looked like. One that hates you has a very good memory, and knows where the police station is.'); return { look: 'You told them to see to the coal, and to say that it was from nobody.', leave: 'You\'ll leave them be. They\'ve noticed.', bleed: 'Somebody will go round on the first of the month, with a hat.' }[way]; },
    standing: (c, k) => { const s = dayOf(c.w).standing, key = String(k) as keyof typeof s; if (!(key in s)) return ''; s[key] = !s[key]; return s[key] ? 'It\'ll be seen to every month.' : 'You\'ll have to remember it by yourself now.'; },
  },
  keep: (w) => { const d = v2(w).day; return d ? [...d.goings.flatMap((g) => (g.b === undefined ? [g.who] : [g.who, g.b])), ...d.later.map((l) => l.who)] : []; },
  calls: (w) => { const l = (v2(w).day?.goings ?? []).filter((g) => free(w, me(w)) && isAlive(w.people[g.who])).map((g) => ({ who: nm(w.people[g.who]), text: `“${fill(w, GOING[g.key].title, names(w, g))}”`, days: g.until - w.day })).sort((a, b) => a.days - b.days); return l.length ? { day: { n: l.length, soon: l[0].days < 7, lines: l.slice(0, 4).map(({ who, text }) => ({ who, text })) } } : {}; },
};
