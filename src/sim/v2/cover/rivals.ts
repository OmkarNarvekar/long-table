// Other people's umbrellas. Somebody keeps the rain off every outfit in the city, and can only carry so much, the same as yours.
import { addOutfitHeat, openCase } from '../../law';
import { holdOf, holderOf, seatOpen, seatsOf, vacate } from '../../seats';
import type { Hold } from '../../types';
import { He, he, nm } from '../../text';
import { holder } from '../desks';
import { acts, anew, another, boss, cap, era, known, lim, mine, noise, note, orgs, skill, tell, type Ctx, type Outfit, type World, type Z } from '../kit';
import { coverOf, friends, jotCover, sayC, seatIn, weigh } from './state';

const OWNED = new Set<Hold>(['owned', 'compromised', 'indebted']), TOP = ['boss', 'underboss', 'consigliere'];
const leader = (z: Z) => !!z.o && TOP.includes(z.me.rank);
/** The chairs that somebody else has bought. */
const theirSeats = (w: World, o: Outfit) => seatsOf(w).filter((s) => seatOpen(w, s) && holderOf(w, s) && OWNED.has(holdOf(w, s, o.id)));
const others = (w: World) => orgs(w, 1, 2).filter((o) => o !== mine(w));
const seen = (w: World, t: number) => coverOf(w).theirs[t];
/** What you know, tidied: whoever has lost the chair, or been bought by somebody else, comes off it. */
export function tidy(w: World) { const x = w.v2?.cover; if (!x) return; for (const [k, t] of Object.entries(x.theirs)) { const s = seatIn(w, t.seat), o = w.outfits[t.of]; if (!s || !o || o.dissolved || !holderOf(w, s) || !OWNED.has(holdOf(w, s, o.id))) delete x.theirs[Number(k)]; else t.load = Math.max(0, t.load - 1.5); } }
function breaks(c: Ctx, t: { of: number; seat: number }): string {
  const { w, rng } = c, s = seatIn(w, t.seat)!, p = holderOf(w, s)!, o = w.outfits[t.of]; delete coverOf(w).theirs[t.seat]; vacate(c, s, 'removed'); addOutfitHeat(o, 16); noise(w, o, 'jobs', 14); known(w, mine(w), 2, 1);
  const cased = rng.chance(0.45); if (cased) openCase(c, 'da', o, `what ${nm(p)} had been doing for them`); note(w, `${nm(p)}, ${s.title.toLowerCase()}, has resigned for reasons of health. ${cased ? `The prosecutor would like to know what ${o.name} had to do with it.` : `${cap(o.name)} are looking for a new friend.`}`, [p], 2, true, 'It was a great deal to carry', 'law');
  jotCover(w, `${nm(p)} gave way. ${cap(o.name)} are out in the rain.`); return sayC(w, `{n} said no to somebody, for the first time in nine years, and then couldn't stop saying it. {He} has resigned.${cased ? ` There's a file on ${o.name} now, and it's got {n}'s diary in it.` : ` ${cap(o.name)} have nobody to ring.`}`, p);
}
acts('rv', {
  look: {
    label: 'Find out who keeps them dry', hint: 'Every outfit has somebody downtown. Find out who, and you can see how much they\'re carrying.', hours: 3, price: (z) => era(z.w, 30), tip: 'Somebody who does favours for a rival can only do so many. If you know who it is, you can ask for a few more, in their name, until it\'s too much.',
    can: (z) => (!leader(z) ? '' : (coverOf(z.w).had.look ?? -99) > z.w.day - 14 ? 'You were asking about that only last week.' : undefined), odds: (z) => lookOdds(z),
    subs: (z) => others(z.w).map((o) => ({ o, n: theirSeats(z.w, o).filter((s) => !seen(z.w, s.id)).length, k: Object.values(coverOf(z.w).theirs).filter((t) => t.of === o.id).length })).sort((a, b) => (z.o!.grudges?.[b.o.id] ?? 0) - (z.o!.grudges?.[a.o.id] ?? 0)).slice(0, 8).map(({ o, k }) => ({ key: String(o.id), label: cap(o.name), hint: k ? `You know of ${k} already.` : 'You don\'t know who it is.' })),
    run: (z, _t, a) => { const { w, rng } = z, o = w.outfits[Number(a)]; coverOf(w).had.look = w.day; if (!rng.chance(lookOdds(z))) return `You had lunch with four people, and they all told you that ${o.name} had nobody at all. They'd all said it in the same words.`; const s = rng.pick(theirSeats(w, o).filter((q) => !seen(w, q.id))); if (!s) return `There's nobody, or nobody else. ${cap(o.name)} are standing in the rain, and hoping that people think it's a fine day.`; const p = holderOf(w, s)!; coverOf(w).theirs[s.id] = { of: o.id, seat: s.id, load: Math.round(rng.int(12, 45)), since: w.day }; return sayC(w, `It's {n}, ${s.title.toLowerCase()}. ${anew(z.c, 'rv:look', ['{He} eats at the same table every Friday, and never sees a bill.', '{His} boy has a car, and no job.', '{He} has a summer house, on a salary that wouldn\'t buy the steps.'])}`, p); },
  },
  load: {
    label: 'Ask for something, in their name', hint: 'A small thing, and then another one. Nobody can carry everything.', hours: 2, price: (z) => era(z.w, 25), tip: 'Each one adds to what they\'re carrying. When it\'s too much they give way, and whoever they were keeping dry gets very wet. Now and then somebody checks who it was that rang.',
    can: (z, t) => { const x = seen(z.w, t); return !x || !leader(z) ? '' : (coverOf(z.w).had[`load:${t}`] ?? -99) > z.w.day - 45 ? 'You rang only last month. Leave it a while.' : undefined; },
    run: (z, t) => {
      const { w, rng, c } = z, x = seen(w, t)!, s = seatIn(w, x.seat)!, p = holderOf(w, s)!, o = w.outfits[x.of]; coverOf(w).had[`load:${t}`] = w.day;
      if (rng.chance(lim(0.17 - (skill(z.me, 'cunning') - 9) * 0.012, 0.04, 0.25))) { (o.grudges ??= {})[z.o!.id] = (o.grudges[z.o!.id] ?? 0) + 13; delete coverOf(w).theirs[t]; return sayC(w, `{n} rang ${o.name} back, to say that it had been done, and they hadn't asked for anything. They've been going through a list of people who might have. It isn't a long list.`, p); }
      x.load += rng.int(20, 34); if (x.load >= 100) return breaks(c, x);
      return sayC(w, another(c, 'rv:load', [`{n} got a drunk driver out of the cells for ${o.name}. ${cap(o.name)} have never met him. {He} has started to answer the telephone standing up.`, `{n} was told that ${o.name} would like a street closed, for a wedding. There wasn't any wedding. {He} closed it.`, '{n} was asked for a licence, for a dance hall, by Friday. {He} said, "Another one?" and then {he} did it.']), p);
    },
  },
});
const lookOdds = (z: Z) => lim(0.42 + (skill(z.me, 'cunning') - 9) * 0.03 + (z.o && holder(z.w, z.o, 'ear') ? 0.22 : 0), 0.15, 0.93);
/** And somebody who doesn't like you can do the same. */
export function monthly(c: Ctx) {
  const { w, rng } = c, o = mine(w); tidy(w); if (!o || w.player.auto || !friends(w).length || !rng.chance(0.035)) return; const foe = others(w).filter((q) => (q.grudges?.[o.id] ?? 0) > 22).sort((a, b) => (b.grudges?.[o.id] ?? 0) - (a.grudges?.[o.id] ?? 0))[0], f = foe && boss(w, foe) && rng.pick(friends(w).filter((q) => q.did.length > 1)); if (!foe || !f) return;
  const p = w.people[f.id]; weigh(w, f, 1.3, 'Did something for somebody who said that you\'d sent them'); tell(c, anew(c, 'rv:never:title', ['You never asked for that', 'Somebody has been using your name']), sayC(w, another(c, 'rv:never', [`{n} rang to say that it was done, and that it had been difficult. You asked what was. A man had been to see {him}, with your compliments, about a building permit for a building that isn't there. ${He(p)} did it because it was you. ${cap(foe.name)} have an office over the road, with a very good view of {his} door.`, `{n} would like you to know that ${he(p)} won't be doing that again, even for you. You hadn't asked for anything. Somebody had called on {him}, and had used your name, and it had got a man out of the cells. ${cap(foe.name)} have been very pleasant to everybody this week.`, `There's a basket of fruit in your hall, with a card from ${foe.name} that says thank you. Then {n} rang, to say that {he} had signed all three, since you'd wanted them so badly.`]), p));
}
export const rivalRows = (w: World) => { const x = w.v2?.cover; return x ? Object.values(x.theirs).flatMap((t) => { const s = seatIn(w, t.seat), p = s && holderOf(w, s); return p && s ? [{ t, s, p, o: w.outfits[t.of] }] : []; }) : []; };
