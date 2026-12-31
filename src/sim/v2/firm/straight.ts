// Going straight. It isn't one decision. There's a list of places that have to be shut or given away, and a list of people who have only ever
// done one thing, and each of them has to be found something else to do in the mornings. And the telephone goes on ringing.
import { crooked } from '../../livings';
import { director } from '../../director';
import { Caller, type Offer } from '../../directors/caller';
import { dissolveOutfit } from '../../family';
import { nm } from '../../text';
import { age, remember } from '../../world';
import { claimVenue, releaseVenue } from '../../street';
import { addHeat } from '../../law';
import { acts, boss, cap, era, free, isAlive, leads, lim, me, members, mine, note, offers, orgs, P, pay, raise, skill, venuesOf, yearOf, $, type Ctx, type Person, type World, type Z } from '../kit';
import { rankValue } from '../../outfits';
import { numberWord } from '../../text';
import { leave } from '../gangs';
import { side } from '../honest/state';
import { anyOf, say } from '../lives/kit';
import { GOOD_FOR, JOBS, LAST, type JobDef } from './data/jobs';
import { firm, jot, mark, since } from './state';
import type { PlacedV2, StraightV2 } from './types';

export const straight = (w: World): StraightV2 | undefined => firm(w).straight;
/** It's his, and it's still going on. */
export const going = (w: World): StraightV2 | undefined => { const s = straight(w); return s && s.done === undefined && s.who === w.player.charId && mine(w)?.id === s.outfit && leads(w, mine(w)) ? s : undefined; };
export const dirty = (w: World) => { const o = mine(w); return o ? venuesOf(w, o).filter((v) => v.racket) : []; };
export const folk = (w: World) => { const o = mine(w); return o ? members(w, o).filter((p) => p.id !== w.player.charId) : []; };
/** The ones the others follow. He has to see to each of these himself, and the rest go where they go. */
export const chiefs = (w: World) => { const kin = (p: Person) => (p.houseId === me(w).houseId ? 3 : 0); return folk(w).sort((a, b) => rankValue(b.rank) + kin(b) - rankValue(a.rank) - kin(a) || b.standing - a.standing).slice(0, 8); };
const rest = (w: World) => Math.max(0, folk(w).length - chiefs(w).length);
const waiting = (w: World, s: StraightV2) => chiefs(w).filter((p) => !s.placed.some((x) => x.id === p.id));
/** How well he'd do it, 0 to 100. */
export function fit(p: Person, d: JobDef): number {
  const need = Object.entries(d.needs) as [Parameters<typeof skill>[1], number][]; if (!need.length) return 80; const sum = need.reduce((a, [k, n]) => a + skill(p, k) * n, 0) / need.reduce((a, [, n]) => a + n, 0);
  return Math.round(lim(sum * 4.6 + 8 + (d.loves?.filter((t) => p.traits.includes(t)).length ?? 0) * 17 - (d.hates?.filter((t) => p.traits.includes(t)).length ?? 0) * 25, 4, 98));
}
/** What the firm makes in a month, with everybody who's in it. */
export const makes = (w: World, s: StraightV2) => s.placed.reduce((a, x) => { const p = P(w, x.id); return isAlive(p) ? a + era(w, 9) * JOBS[x.job].pays * (JOBS[x.job].pays < 0 ? 1 : 0.35 + x.fit / 70) : a; }, 0) + (s.rest ?? rest(w) * (s.placed.length / Math.max(1, chiefs(w).length))) * era(w, 2.5) * 0.4;
export function place(c: Ctx, s: StraightV2, p: Person, job: string): PlacedV2 { const x = { id: p.id, job, d: c.w.day, fit: fit(p, JOBS[job]) }; s.placed = [...s.placed.filter((q) => q.id !== p.id), x]; return x; }

export function straightMonth(c: Ctx) {
  const { w } = c, s = straight(w); if (!s) return; s.placed = s.placed.filter((x) => isAlive(P(w, x.id)));
  if (s.done !== undefined) { if (s.who === w.player.charId || me(w).houseId === P(w, s.who)?.houseId) pay(w, Math.max(0, makes(w, s)), s.name ?? 'the firm'); s.who = me(w).houseId === P(w, s.who)?.houseId ? w.player.charId : s.who; return; }
  const o = mine(w); if (!going(w) || !o) { if (s.who !== w.player.charId || !o || o.id !== s.outfit) { jot(w, 'It was going to be different. Nobody says so any more.'); firm(w).straight = undefined; } return; }
  const n = makes(w, s); if (n > 0) pay(w, n, 'the firm'); else pay(w, n, 'the chairs by the door'); for (const x of s.placed) { const p = P(w, x.id)!; if (x.fit > 45 && (p.heat ?? 0) > 0) addHeat(p, -3); x.fit = lim(x.fit + (x.fit > 40 ? 0.8 : 0), 0, 98); }
  // nothing is left to shut, and nobody is left to place
  if (over(w, s) && since(w, 'st') >= 55 && director.room(w) && free(w, me(w))) { mark(w, 'st'); raise(c, 'v2_s_done', {}); }
}
const over = (w: World, s: StraightV2) => !dirty(w).length && !waiting(w, s).length;
/** What comes up on the way: somebody in the wrong place, somebody who only wants one more, and somebody who has smelt it. */
export const STRAIGHT_CALLS = new Caller('the ones who are going straight with him', {
  offers: (c) => {
    const { w, rng } = c, s = w.v2 && going(w); if (!s || over(w, s) || since(w, 'st') < 55 || !free(w, me(w))) return []; const out: Offer[] = [], told = (k: string) => () => { mark(w, 'st'); mark(w, k); };
    if (rng.chance(0.55)) out.push(...anyOf(s.placed.filter((x) => x.fit < 38 && !x.asked && w.day - x.d > 40 && isAlive(P(w, x.id))), (x) => ({ kind: 'v2_s_misfit', with: { who: x.id }, weight: 2, matters: 0.8, taken: () => { mark(w, 'st'); x.asked = true; } })));
    if (since(w, 'last') > 420 && rng.chance(0.22)) out.push(...anyOf(waiting(w, s).length ? waiting(w, s) : folk(w), (p) => ({ kind: 'v2_s_last', with: { who: p.id, n: s.next % LAST.length }, matters: 0.7, taken: () => { told('last')(); s.next++; } })));
    if (since(w, 'smell') > 520 && dirty(w).length && rng.chance(0.18)) out.push(...anyOf(orgs(w, 1, 2, 3).filter((q) => q !== mine(w) && free(w, boss(w, q))), (e) => ({ kind: 'v2_s_smell', with: { who: e.boss!, v: rng.pick(dirty(w)).id }, matters: 0.7, taken: told('smell') })));
    return out;
  },
});
export function finish(c: Ctx, name: string): void {
  const { w } = c, s = straight(w)!, o = mine(w)!, all = folk(w); s.rest = rest(w); s.done = w.day; s.name = name; for (const p of all) { if (crooked(p.role) && !['fixer', 'boss'].includes(p.role)) p.role = 'clerk'; p.legit = true; remember(w, p.id, me(w).id, { kind: 'debt', act: 'v2_s_place', w: 22 }); }
  dissolveOutfit(c, o, 'went into business'); me(w).legit = true; me(w).ambition = { kind: 'legit', since: w.day }; me(w).heat = Math.max(0, (me(w).heat ?? 0) * 0.3); side(w, 'street', 8); note(w, `${o.name} has stopped. There's a firm there now, called ${name}, and it has ${all.length} people in it, and a bell.`, [me(w)], 5, true, `They've put a name over the door`); jot(w, `${name}. It's painted on the glass.`);
}
const on = (z: Z) => (going(z.w) ? undefined : ''), man = (z: Z, id: number) => folk(z.w).find((p) => p.id === id);
const buyer = (z: Z) => orgs(z.w, 1, 2, 3).filter((o) => o !== z.o && free(z.w, boss(z.w, o))).sort((a, b) => b.cash - a.cash).slice(0, 4);
acts('sr', {
  say: { label: 'Tell them that you\'re going to stop', hint: 'All of them, at the table, before the coffee.', hours: 3, hard: true, tip: 'You\'d shut every place that isn\'t honest, or give it away, and find something for everybody to do instead. It takes a year or two. You can stop at any time. When it\'s finished there isn\'t a family any more, there\'s a firm, and nobody comes for you.', can: (z) => (!leads(z.w, z.o) ? '' : straight(z.w) && straight(z.w)!.done === undefined ? '' : since(z.w, 'gave') < 700 ? 'You said it once before. They remember how that went.' : undefined), run: (z) => {
    const { w } = z, o = z.o!, f = firm(w); f.straight = { who: w.player.charId, outfit: o.id, since: w.day, places: dirty(w).length, placed: [], back: 0, gone: 0, next: z.rng.int(0, 3) }; let gone = 0; for (const p of folk(w)) { if ((p.traits.includes('ambitious') || p.traits.includes('cruel')) && p.rank !== 'boss' && p.houseId !== me(w).houseId && z.rng.chance(0.4) && folk(w).length > 2) { remember(w, p.id, me(w).id, { kind: 'betrayal', act: 'v2_s_told', w: 18 }); leave(w, p); gone++; } else if (p.traits.includes('content') || p.traits.includes('patient')) remember(w, p.id, me(w).id, { kind: 'esteem', act: 'v2_s_glad', w: 10 }); } f.straight.gone = gone; jot(w, 'You told them that you were going to stop.');
    return `Nobody said anything. Somebody's spoon went round and round in a cup. "Stop what?" said one of them, and he really wanted to know.${gone ? `\n\n${gone === 1 ? 'One of them' : `${cap(numberWord(gone))} of them`} had gone before the coffee came. ${gone === 1 ? 'He\'d' : 'They\'d'} left the hat, so you know that ${gone === 1 ? 'he was' : 'they were'} in a hurry.` : '\n\nThey all stayed. They had the coffee. Then your oldest friend there asked, very quietly, what time it would start in the mornings.'}`; } },
  place: { label: 'Find them something', hint: (z, n) => { const p = man(z, n); return p ? goodFor(p) : ''; }, hours: 1, tip: 'What they\'re like tells you what they could do. Somebody who\'s in the right place brings money in, and gets better at it. Somebody in the wrong one will be a letter in about two months.', can: (z, n) => on(z) ?? (chiefs(z.w).some((p) => p.id === n) ? undefined : ''), subs: (z, n) => { const s = going(z.w), now = s?.placed.find((x) => x.id === n)?.job; return Object.entries(JOBS).filter(([k]) => k !== now).map(([key, j]) => ({ key, label: j.label, hint: j.hint })); }, run: (z, n, a) => { const p = man(z, n)!, x = place(z.c, going(z.w)!, p, a); return a === 'chair' ? say(p, 'You showed {him} the chair. {He} sat in it. "Is this it?" {he} said. {He} moved it a few inches, so that {he} could see the street.') : say(p, x.fit > 62 ? '{name} turned up an hour early, and stood outside until somebody came with the key.' : x.fit > 40 ? '{He} said that {he}\'d try it. {He} asked if there was a uniform.' : '{He} said yes. {He} said it as people do to a dentist.'); } },
  drop: { label: 'Let it go', hint: 'You\'d never make anything from it again.', hours: 1, hard: true, tip: 'If you sell it, you get something, and somebody else gets stronger. If you shut it, it\'s over. If you give it to whoever runs it, they\'ll never forget it.', can: (z, n) => on(z) ?? (dirty(z.w).some((v) => v.id === n) ? undefined : ''), subs: (z, n) => { const v = dirty(z.w).find((q) => q.id === n), k = v && P(z.w, v.manager); return [{ key: 'shut', label: 'Shut it', hint: 'And put a chair against the door.' }, ...(isAlive(k) && k.id !== z.me.id ? [{ key: 'give', label: `Give it to ${nm(k)}, as an honest place`, hint: 'You\'d get nothing, and you\'d have found something for one more of them.' }] : []), ...buyer(z).map((o) => ({ key: `o${o.id}`, label: `Sell it to ${o.name}`, hint: `They'd pay ${$(price(z.w, n))}.` }))]; }, run: (z, n, a) => {
    const v = dirty(z.w).find((q) => q.id === n)!, name = v.name; if (a === 'give') { const k = P(z.w, v.manager)!; releaseVenue(z.w, v); remember(z.w, k.id, z.me.id, { kind: 'debt', act: 'v2_s_gave', w: 24 }); place(z.c, going(z.w)!, k, 'shop').fit = Math.max(66, fit(k, JOBS.shop)); jot(z.w, `${nm(k)} has got ${name}. It sells what it says on the window.`); return say(k, `{name} asked what the catch was. You said that there wasn't one. {He} walked all round ${name}, looking for it.`); }
    if (a === 'shut') { releaseVenue(z.w, v); side(z.w, 'street', 3); jot(z.w, `${name} is shut.`); return `You turned the lights off in ${name} by yourself, one at a time. Somebody had left half a sandwich, and a hat.`; } const o = z.w.outfits[Number(a.slice(1))], b = boss(z.w, o)!, n2 = price(z.w, n); claimVenue(z.c, v, o, true); pay(z.w, n2, `${name}, sold`); jot(z.w, `${name} belongs to ${o.name} now. You had ${$(n2)} for it.`); return say(b, `{name} counted it out on the bar. "What'll you do?" {he} said. You told {him}. {He} laughed, and then stopped, and asked you again.`); } },
  all: { label: 'Shut all of the others, in one night', hint: (z) => `${cap(numberWord(dirty(z.w).length))} doors. You'd go round in one car.`, hours: 3, hard: true, tip: 'You\'d get nothing for any of them. It would be over, and people would talk about it for years.', can: (z) => on(z) ?? (dirty(z.w).length < 3 ? '' : undefined), run: (z) => { const l = dirty(z.w); for (const v of l) releaseVenue(z.w, v); side(z.w, 'street', 6); jot(z.w, `You shut ${numberWord(l.length)} places in one night.`); return 'At the first one they thought that it was a joke. By the fourth, somebody had telephoned ahead, and they were standing outside with their coats on, holding the keys out. You were home before it was light. You had a hat full of keys.'; } },
  stop: { label: 'Tell them that you didn\'t mean it', hint: 'It would all go back to how it was, except for whatever has gone.', hours: 1, hard: true, can: on, run: (z) => { firm(z.w).straight = undefined; mark(z.w, 'gave'); return 'Somebody said, "Thank God," and then they all laughed. One of them didn\'t. He\'d bought an alarm clock.'; } },
});
const price = (w: World, id: number) => { const v = w.venues.find((q) => q.id === id); return v ? era(w, 90 * v.tier) + (v.earned ?? 0) * 3 : 0; };
export function goodFor(p: Person): string { const [k] = (Object.keys(GOOD_FOR) as (keyof typeof GOOD_FOR)[]).sort((a, b) => skill(p, b!) - skill(p, a!)); return say(p, `{He} ${GOOD_FOR[k]}.`); }
export function straightView(z: Z) {
  const { w } = z, s = straight(w), g = going(w); if (s?.done !== undefined && s.name) return { state: 'done' as const, name: s.name, year: yearOf(s.done), makes: Math.round(makes(w, s)), people: s.placed.filter((x) => isAlive(P(w, x.id))).map((x) => ({ id: x.id, job: JOBS[x.job].label, t: say(P(w, x.id)!, JOBS[x.job].good) })), acts: [], places: [], asked: [] };
  if (!g) return leads(w, z.o) ? { state: 'not' as const, places: dirty(w).length, folk: folk(w).length, acts: offers(z, 0, 'sr.say') } : { state: 'none' as const, acts: [] };
  return { state: 'going' as const, year: yearOf(g.since), all: Math.max(g.places, dirty(w).length), makes: Math.round(makes(w, g)), rest: rest(w), acts: offers(z, 0, 'sr.all', 'sr.stop'), places: dirty(w).map((v) => ({ id: v.id, name: cap(v.name), earned: Math.round(v.earned ?? 0), hood: w.hoods[v.hood].name, by: isAlive(P(w, v.manager)) ? v.manager : undefined, acts: offers(z, v.id, 'sr.drop') })),
    people: chiefs(w).map((p) => { const x = g.placed.find((q) => q.id === p.id); return { id: p.id, years: age(w, p), good: goodFor(p), job: x && JOBS[x.job].label, how: x && (x.job === 'chair' ? 'Sits there' : w.day - x.d < 25 ? 'Has only just started' : x.fit > 74 ? 'You\'d think it had always been so' : x.fit > 54 ? 'Good at it' : x.fit > 38 ? 'Trying' : 'It isn\'t going well'), low: !!x && x.fit <= 38 && w.day - x.d >= 25, acts: offers(z, p.id, 'sr.place') }; }).sort((a, b) => Number(!!a.job) - Number(!!b.job)) };
}
