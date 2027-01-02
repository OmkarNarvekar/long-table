// What can be done with a thing once it's his: worn, given, cleaned up, got rid of. And what a night's work does to it.
import { JOB } from '../../data/jobs';
import { labelOf } from '../../jobs';
import { addHeat } from '../../law';
import { fmtMonth } from '../../calendar';
import { He, he, him, nm } from '../../text';
import { somebody } from '../../somebody';
import { age, remember, tieWord } from '../../world';
import type { Job } from '../../types';
import { acts, anew, cap, era, free, isAlive, lim, me, P, pay, yearOf, type Ctx, type Person, type World, type Z } from '../kit';
import { gameOf } from '../small';
import { SORTS, THING, THINGS } from './data/things';
import { add, a, def, family, full, gone, most, ownOf, sortOf, the, thing, use, useOf, wearing, wrote, inUse, fits } from './state';
import { shows } from './show';
import { posed, spotOf } from './wears';
import { got, listOf } from './theirs';
import { SHARED, SHY } from './spots';
import type { Item } from './types';

const mineOf = (z: Z, t: number) => { const x = thing(z.w, t); return x && !x.pawn ? x : undefined; };
/** People he could give it to: his own, his friends, whoever he answers to. A child only comes into it when it's a child's. */
export function gets(w: World, from = 12): Person[] {
  const p = me(w), o = p.outfitId === null ? undefined : w.outfits[p.outfitId], ids = [p.spouse, ...family(w).map((q) => q.id), ...gameOf(w).friends.map((f) => f.id), p.capo, o?.boss, ...(w.player.guys ?? []).slice(0, 4)];
  return [...new Set(ids)].map((id) => P(w, id)).filter((q): q is Person => free(w, q) && q.id !== p.id && age(w, q) >= from).slice(0, 10);
}
/** How much it means: what it's worth, and more if it was on you, and more again if it was somebody's before that. */
const means = (w: World, x: Item, q: Person) => {
  const again = w.day - (ownOf(w).had[`gave:${q.id}`] ?? -999) < 90 ? 0.5 : 1;
  return Math.round(Math.min(26, 4 + shows(x) * 0.9 + (x.on ? 5 : 0) + (x.had.length - 1) * 3 + (sortOf(x).most?.(0) === 0 ? Math.min(6, Math.log10(1 + def(x).price) * 2.5) : 0) + (suits(w, x, q) ? 8 : 0)) * again);
};
/** It was made for somebody like that. */
export const suits = (w: World, x: Item, q: Person) => (def(x).quals?.includes('child') ? age(w, q) < 14 : !!def(x).quals?.includes('love') && q.id === me(w).spouse);
const young = (x: Item) => (def(x).quals?.includes('child') ? 2 : 12);
export function give(w: World, x: Item, q: Person): number {
  const n = means(w, x, q); remember(w, q.id, me(w).id, { kind: 'bond', act: x.on ? 'v2_o_wrist' : 'v2_o_gave', w: n, what: def(x).n }); ownOf(w).had[`gave:${q.id}`] = w.day; got(w, q, x.k, { how: 'gift', from: me(w).id, paid: x.paid }); gone(w, x, `given to ${nm(q)}`); if (x.whose === q.id) x.whose = undefined; return n;
}
acts('os', {
  use: { label: (z, t) => { const x = mineOf(z, t); return x ? sortOf(x).put ?? 'Put it on' : ''; }, hint: (z, t) => { const x = mineOf(z, t), y = x && inUse(z.w, def(x).sort); return y && most(z.w, def(x!).sort) === 1 ? `In place of ${the(y)}.` : x && sortOf(x).work ? 'It would come with you.' : 'People would see it.'; }, anywhere: true, can: (z, t) => { const x = mineOf(z, t); return !x || x.on || most(z.w, def(x).sort) < 1 ? '' : full(z.w, x.k) ? (sortOf(x).work ? 'You\'ve only got two hands. Leave something at home first.' : 'There\'s no room for it. Put something else away first.') : !fits(z.w, x.k) ? 'It wouldn\'t fit you. It might fit somebody you know.' : undefined; }, run: (z, t) => { use(z.w, mineOf(z, t)!); return ''; } },
  off: { label: (z, t) => { const x = mineOf(z, t); return (x && sortOf(x).back) ?? 'Leave it at home'; }, hint: 'Nobody would see it. It\'d still be yours.', anywhere: true, can: (z, t) => { const x = mineOf(z, t); return x?.on && !sortOf(x).always ? undefined : ''; }, run: (z, t) => { use(z.w, mineOf(z, t)!, false); return ''; } },
  give: {
    label: 'Give it to somebody', hint: (z, t) => { const x = mineOf(z, t); return !x ? '' : !sortOf(x).worn ? 'They\'d remember who it came from.' : x.on ? 'Off your own back, or your own wrist. That means more.' : 'It\'d mean more if you\'d been wearing it.'; }, tip: 'What it means goes by what it\'s worth, by whether you had it on, by whose it was before you, and by whether it suits them. Two presents inside three months count for half.', can: (z, t) => { const x = mineOf(z, t); return !x || sortOf(x).work || sortOf(x).self ? '' : undefined; },
    subs: (z, t) => { const x = mineOf(z, t); return !x ? [] : gets(z.w, young(x)).filter((q) => !def(x).sex || def(x).sex === q.sex).map((q) => ({ key: String(q.id), label: nm(q), hint: `${cap(tieWord(z.w, z.me, q))}${suits(z.w, x, q) ? `. It was made for somebody like ${him(q)}.` : ''}` })); },
    run: (z, t, k) => { const { w } = z, x = mineOf(z, t)!, q = P(w, Number(k))!, on = x.on && sortOf(x).worn, kid = age(w, q) < 12, n = give(w, x, q); if (kid) return anew(z.c, 'own:kid', [`There was paper all over the floor, and then it was very quiet. ${nm(q)} has taken it to bed.`, `${nm(q)} looked at it for so long that you thought you'd bought the wrong one. Then ${he(q)} asked if ${he(q)} could keep it.`, `${nm(q)} ran once round the room with it, and then ran round again. ${He(q)} has told the whole street what it cost, and ${he(q)} got it wrong.`]); return `${on ? anew(z.c, 'own:off', [`You took it off and held it out. ${nm(q)} looked at the place where it had been.`, `It was still warm. ${nm(q)} didn't put it on until you'd gone, and then ${he(q)} went to look at it in a shop window.`]) : `${nm(q)} undid the paper without tearing it, and folded the paper.`} ${n >= 18 ? `${He(q)} hasn't got anything else like it, and ${he(q)} knows what it was to you.` : `${He(q)} said that you shouldn't have, and has shown it to four people.`}`; },
  },
  sit: { label: 'Have it in your portrait', hint: (z, t) => { const x = mineOf(z, t), y = x && posed(ownOf(z.w)).find((q) => q !== x && spotOf(q) === spotOf(x)); return y ? `Where ${the(y)} is now.` : 'It would be in every large picture of you.'; }, tip: 'A large portrait has room for one thing in each of your hands, and one on each side of your head. If you don\'t say, it\'s whatever you got last.', anywhere: true, can: (z, t) => { const x = mineOf(z, t), s = x && spotOf(x); return !x?.on || !s || !SHARED.includes(s) || posed(ownOf(z.w)).includes(x) ? '' : undefined; }, run: (z, t) => { const o = ownOf(z.w), x = mineOf(z, t)!; x.pose = 1 + Math.max(0, ...o.things.map((q) => q.pose ?? 0)); return ''; } },
  unsit: { label: 'Leave it out of your portrait', hint: 'You\'d still have it with you.', anywhere: true, can: (z, t) => { const x = mineOf(z, t); return x?.pose && SHY.includes(def(x).sort) ? undefined : ''; }, run: (z, t) => { mineOf(z, t)!.pose = undefined; return ''; } },
  paint: { label: 'Have it done in another colour', hint: 'By a man with a shed. Nobody could say that it was the same one.', hours: 1, price: (z) => era(z.w, 28), tip: 'Whoever described it described something that isn\'t there any more.', can: (z, t) => { const x = mineOf(z, t); return !x || def(x).sort !== 'car' || !x.seen ? '' : undefined; }, run: (z, t) => { const x = mineOf(z, t)!; x.seen = undefined; wrote(z.w, x, 'It was painted, in somebody\'s shed.'); return 'He did it overnight, with the doors shut. There\'s a thumbprint in it, by the lamp. He\'s sorry about that.'; } },
  sink: { label: 'Get rid of it', hint: 'Off the end of a pier, at night.', hours: 2, tip: 'What it has done goes with it.', can: (z, t) => { const x = mineOf(z, t); return !x || !['gun', 'car', 'coat'].includes(def(x).sort) || !(x.seen || def(x).sort === 'gun') ? '' : undefined; }, run: (z, t) => { const { w } = z, x = mineOf(z, t)!, hot = (x.seen ?? 0) > 0; gone(w, x, `off the end of a pier, in ${fmtMonth(w.day)}`); if (hot) addHeat(z.me, -Math.min(12, 4 + (x.seen ?? 0) / 8)); return hot ? 'It went in with hardly any noise. You stood there until the rings had gone, and then you walked home another way.' : 'It went in. A man fishing two piers down said good evening.'; } },
  name: { label: 'Have your name put in it', hint: 'Inside, where only whoever has it will see.', price: (z) => era(z.w, 3), can: (z, t) => { const x = mineOf(z, t); return !x || def(x).sort !== 'watch' || x.log.some((l) => l.t.startsWith('Your name')) ? '' : undefined; }, tip: 'It stays there. So will the name of everybody who has it after you.', run: (z, t) => { const x = mineOf(z, t)!; wrote(z.w, x, `Your name was put in it, and the year, ${yearOf(z.w.day)}.`); return 'It\'s very small. There\'s room for another five underneath, and the engraver showed you where they\'d go.'; } },
});

// ---------------------------------------------------------------- a night's work

/** What came along, and whether anybody could say what it looked like afterwards. Now and then something comes home in a pocket. */
export function afterWork(c: Ctx, job: Job): string[] {
  const { w, rng } = c, p = me(w), d = JOB[job.def], out: string[] = []; if (!d || job.leader !== p.id && !job.crew.includes(p.id) || !job.result || job.result === 'called_off' || job.result === 'lapsed') return out;
  const hood = w.hoods[job.hood]?.name ?? 'the city', what = labelOf(job).toLowerCase(), clean = job.result === 'clean';
  const has = (q: 'masks' | 'listens') => wearing(w).find((x) => sortOf(x).work && def(x).quals?.includes(q)), mask = has('masks'), ears = !clean && has('listens');
  if (ears) { addHeat(p, -4); out.push(`You had ${the(ears)} with you, and you were two streets away before they'd parked.`); }
  for (const x of wearing(w)) {
    const t = def(x); if (!['car', 'gun', 'coat', 'tool'].includes(t.sort)) continue;
    if (t.sort === 'tool') { if (job.result === 'busted' && rng.chance(0.5)) { gone(w, x, 'somebody in uniform has it, with a label on it'); out.push(`They kept ${the(x)}.`); } else if (x.log.length < 6) wrote(w, x, `It was there the night of "${what}", in ${hood}.`); continue; } if (t.sort === 'coat' && clean) continue; if (t.sort !== 'coat' && !t.kit) continue;
    if (t.sort === 'gun' && !d.roles.includes('gun') && !d.roles.includes('muscle')) continue;
    if (x.log.filter((l) => l.t.startsWith('It was there')).length < 8) wrote(w, x, clean ? `It was there the night of "${what}", in ${hood}.` : `It was there the night of "${what}", in ${hood}, and that night went badly.`);
    // plain things are forgotten, and good ones aren't
    if (!clean && !t.quals?.includes('plain') && rng.chance((t.quals?.includes('known') ? 0.6 : 0.25) * (mask ? 0.35 : 1))) { x.seen = lim((x.seen ?? 0) + 40); out.push(`Somebody saw ${the(x)}, and could describe it.`); }
  }
  if (clean && (d.cat === 'theft' || d.cat === 'heist') && rng.chance(0.16)) {
    const pool = THINGS.filter((t) => ['watch', 'ring', 'room', 'art', 'drink'].includes(t.sort) && t.price >= 28 && t.price <= 400 && (t.from ?? 0) <= yearOf(w.day) && (t.to ?? 9999) >= yearOf(w.day)), k = rng.pick(pool), whose = somebody(c, { age: [28, 82], also: (q) => q.houseId !== p.houseId }, { hood: job.hood });
    if (k && whose) { add(w, k.key, { whose: whose.id, say: `You took it, in ${hood}. It belonged to ${nm(whose)}.` }); out.push(`${cap(a(k.key))} came home in your pocket. It belonged to ${nm(whose)}.`); }
  }
  return out;
}
/** What he has brought with him that makes a difference to a load. */
export const gear = (w: World, job: Job) => { const car = v2own(w) && inUse(w, 'car'), t = car && def(car), goods = !!JOB[job.def]?.goods || ['theft', 'smuggling'].includes(JOB[job.def]?.cat ?? ''); return t && goods && t.quals?.includes('roomy') ? { pay: 1.12, say: `There was room for all of it in ${the(car)}.` } : undefined; };
/** And what gets him further in. One of them does it: two don't do it twice. */
export const opener = (w: World, job: Job) => { const x = v2own(w) && wearing(w).find((y) => sortOf(y).work && def(y).quals?.includes('opens')), cat = JOB[job.def]?.cat; return x && (cat === 'theft' || cat === 'heist') ? { pay: 1.08, say: `There was one more door than anybody had said, and you had ${the(x)}.` } : undefined; };
const v2own = (w: World) => w.v2?.own;

// ---------------------------------------------------------------- handing it on

/** Somebody else has his things now. */
export function passed(c: Ctx): Item[] {
  const { w } = c, o = ownOf(w), dad = w.people[o.of], h = me(w); if (dad) (o.sat ??= {})[dad.id] = posed(o).map((x) => x.k); o.of = h.id; o.talk = []; o.wants = {}; o.name = undefined; o.dined = undefined; const kin = dad && dad.houseId === h.houseId; o.things = o.things.filter((x) => !sortOf(x).self); const his = new Set(o.things);
  // and whoever it is had things of his own
  for (const x of listOf(w, h)) if (!THING[x.k].sex || THING[x.k].sex === h.sex) { const it = add(w, x.k, { paid: x.paid, say: x.how === 'bought' ? 'You bought it, before any of this.' : 'You had it before any of this.' }); it.log[0].d = x.day; } delete o.theirs?.[h.id];
  // somebody who isn't family gets what was in his pockets, and one good thing that he'd have wanted them to have
  const best = o.things.filter((x) => his.has(x) && ['watch', 'ring', 'hat', 'coat'].includes(def(x).sort) && !x.pawn).sort((a, b) => def(b).show - def(a).show)[0];
  if (!kin) { for (const x of [...o.things]) if (his.has(x) && def(x).sort !== 'gun' && x !== best) o.things.splice(o.things.indexOf(x), 1); o.rooms = {}; o.loud = 0; o.can = era(w, 40); }
  for (const x of o.things) { if (!his.has(x)) continue; x.had.push(h.id); wrote(w, x, `${dad ? `${dad.first} left it to ${h.first}` : `It was left to ${h.first}`}, in ${fmtMonth(w.day)}.`); if (def(x).sex && def(x).sex !== h.sex) x.on = false; }
  o.told = {}; if (!o.things.some((x) => def(x).sort === 'hat')) add(w, 'cap', { say: 'It was on the hook by the door.' });
  // people are used to it by now, and somebody has been through the papers
  o.loud *= 0.4; return o.things.filter((x) => his.has(x) && ['watch', 'ring', 'coat', 'car'].includes(def(x).sort) && def(x).show >= 4);
}
export { SORTS, THING, useOf, isAlive, pay };
