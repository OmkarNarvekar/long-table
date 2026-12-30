// The people themselves: how you come to know one, what a month does to them, what they ask for, and how one of them goes.
import { Caller, type Offer } from '../../directors/caller';
import { newHouseFor } from '../../family';
import { makePerson } from '../../gen';
import { Hold, Seat } from '../../types';
import { HOLD_FACTOR, holdOf, holderOf, seatOpen, seatsOf } from '../../seats';
import { kinLabel, remember, age } from '../../world';
import { holder } from '../desks';
import { acts, anew, era, free, isAlive, known, leads, lim, me, mine, orgOf, P, raise, skill, venuesOf, yearOf, type Ctx, type Person, type World, type Z } from '../kit';
import { ASKS_C } from './data/asks';
import { KEEPS, POSTS_C, postOf, type PostDef } from './data/posts';
import { away, coverOf, friendOf, friends, holds, jotCover, sayC, titleOf, weigh } from './state';
import type { FriendV2 } from './types';

export const MOST = 8;
const TOP = ['boss', 'underboss', 'consigliere'];
const mayHold = (w: World) => { const o = mine(w); return !!o && TOP.includes(me(w).rank); };
const near = (w: World, d: PostDef, hood?: number): FriendV2 | undefined => { const up = ({ sergeant: 'captain', switchboard: 'captain', clerk: 'judge', reporter: 'editor', heeler: 'ward', nurse: 'doctor', computer: 'captain', da: 'judge', captain: 'ward' } as Record<string, string>)[d.key]; return up ? friends(w).filter((f) => f.post === up).sort((a, b) => Number(b.hood === hood) - Number(a.hood === hood))[0] : undefined; };
export function befriend(c: Ctx, d: PostDef, p: Person, warm: number, seat?: Seat): FriendV2 {
  const { w } = c, hood = seat ? seat.hoods[0] : d.local ? p.hood : undefined, f: FriendV2 = { id: p.id, post: d.key, hood, seat: seat?.id, warm, load: 0, since: w.day, over: near(w, d, hood)?.id, did: [], stood: 0 };
  coverOf(w).friends.push(f); for (const x of friends(w)) if (x.over === undefined && x !== f && near(w, postOf(x.post), x.hood)?.id === f.id) x.over = f.id; return f;
}
/** Somebody in the city with that work, or somebody new to it. */
function find(c: Ctx, d: PostDef): Person {
  const { w, rng } = c, you = me(w), xs = Object.values(w.people).filter((p) => isAlive(p) && p.tier === 'full' && free(w, p) && p.outfitId === null && p.houseId !== you.houseId && d.roles!.includes(p.role) && (!d.sex || p.sex === d.sex) && (!d.local || p.hood === you.hood) && age(w, p) >= 24 && age(w, p) < 60 && !friendOf(w, p.id) && !seatsOf(w).some((s) => s.holder === p.id) && !kinLabel(w, you, p));
  const p = xs.length && rng.chance(0.75) ? rng.weighted(xs, (q) => (q.hood === you.hood ? 6 : 1) + (w.rels[`${q.id}>${you.id}`]?.mems.length ?? 0) * 4) : undefined;
  if (p) { if (d.role) p.role = d.role; return p; }
  const her = rng.pick(w.hoods[you.hood].heritage)!, h = newHouseFor(c, her, you.hood), q = makePerson(c, { sex: d.sex ?? (yearOf(w.day) < 1945 || rng.chance(0.6) ? 'm' : 'f'), age: rng.int(28, 50), heritage: her, houseId: h.id, last: h.name, hood: you.hood, tier: 'full', role: d.role ?? 'clerk' }); h.head = q.id; return q;
}
export const open = (w: World, d: PostDef) => { const y = yearOf(w.day); return !d.seat && y >= (d.from ?? 0) && y <= (d.to ?? 9999); };
/** Whoever sits in a chair and is yours is part of it, and stops being so on the day that he isn't. */
export function sync(c: Ctx) {
  const { w } = c, x = coverOf(w), o = mine(w), ours = new Set<Hold>(['owned', 'compromised', 'indebted']);
  for (const f of x.friends.slice()) { const p = P(w, f.id); if (!isAlive(p)) { fall(c, f, 'died'); continue; } if (f.seat === undefined) continue; const s = seatsOf(w).find((q) => q.id === f.seat); if (!s || s.holder !== f.id) fall(c, f, 'lost'); else if (!o || !mayHold(w) || !ours.has(holdOf(w, s, o.id))) { x.friends = x.friends.filter((q) => q !== f); for (const q of holds(w, f)) q.over = undefined; jotCover(w, `${p.first} ${p.last} isn't yours any more.`); } }
  if (!o || !mayHold(w)) return;
  for (const s of seatsOf(w)) { const h = holderOf(w, s); if (!h || !seatOpen(w, s) || friendOf(w, h.id) || x.friends.length >= MOST + 4) continue; const d = POSTS_C.find((q) => q.seat?.includes(s.kind)), k = d && holdOf(w, s, o.id); if (d && k && ours.has(k)) befriend(c, d, h, 34 + Math.round(HOLD_FACTOR[k] * 22), s); }
}
/** One of them goes, one way or another, and the ones who leaned on him feel it. */
export function fall(c: Ctx, f: FriendV2, how: 'died' | 'lost' | 'told' | 'gone' | 'given'): FriendV2[] {
  const { w } = c, x = coverOf(w), p = w.people[f.id], hit = [...holds(w, f), ...x.friends.filter((q) => q.id === f.over)]; x.friends = x.friends.filter((q) => q !== f);
  for (const q of hit) { q.load = lim(q.load + (how === 'died' || how === 'gone' ? 8 : 20)); if (q.over === f.id) q.over = undefined; }
  if (p) jotCover(w, `${p.first} ${p.last} ${{ died: 'died', lost: 'lost the chair', told: 'told them everything', gone: 'wanted to stop', given: 'was given up' }[how]}.${hit.length && how !== 'died' && how !== 'gone' ? ` ${hit.map((q) => w.people[q.id].first).join(' and ')} felt it.` : ''}`);
  if (how === 'lost' && hit.length && p && !w.player.auto) { const names = hit.map((q) => `${w.people[q.id].first} ${w.people[q.id].last}`).join(' and '); raise(c, 'v2_note', { title: 'And the ones who leaned on him'.replace('him', p.sex === 'f' ? 'her' : 'him'), text: `${p.first} ${p.last} is out. ${names} got where ${hit.length > 1 ? 'they are' : `${w.people[hit[0].id].sex === 'f' ? 'she' : 'he'} is`} because of it, and ${hit.length > 1 ? 'have' : 'has'} started coming in early.` }); }
  return hit;
}

export function monthly(c: Ctx) {
  const { w, rng } = c; if (!w.v2?.cover && !(mine(w) && mayHold(w))) return; sync(c); const x = coverOf(w), o = mine(w), auto = !!w.player.auto;
  if (x.of !== undefined && x.of !== me(w).id) { for (const f of x.friends) f.warm = lim(f.warm - 20); if (x.friends.length) jotCover(w, `They were ${w.people[x.of]?.first ?? 'somebody else'}'s friends. Now they're yours, if you're careful with them.`); } x.of = me(w).id;
  for (const f of x.friends) { const fix = o && holder(w, o, f.post === 'heeler' || f.post === 'ward' ? 'wards' : f.post === 'reporter' || f.post === 'editor' ? 'papers' : 'fix'); f.load = lim(f.load - 1.9 - (f.seat !== undefined ? 0.7 : 0) - (fix ? 0.8 : 0)); if (f.warm > 40) f.warm -= f.warm > 70 ? 1.6 : 0.8; if ((f.south ?? 0) && !away(w, f)) f.south = undefined; }
  // whoever has a chair because of the outfit looks the other way for all of it, every day, whether anybody asks or not
  if (o) { const vs = venuesOf(w, o), daily = Math.min(6, orgOf(w, o).noise.rackets / 14 + vs.length / 7); for (const f of x.friends) if (f.seat !== undefined && !postOf(f.post).clean) { if (f.load < 72) f.load += daily * postOf(f.post).back; const v = rng.chance(0.07) ? rng.pick(vs) : undefined; if (v) { f.did.push({ d: w.day, t: `Looked the other way about ${v.name}` }); if (f.did.length > 14) f.did.shift(); } } }
  if (auto) for (const f of x.friends) { if (f.load > 80 && rng.chance(0.2)) fall(c, f, 'gone'); else if (rng.chance(0.2)) f.warm = lim(f.warm + 6); }
}
/** The one who can't carry any more, and whatever the others would like in return, for the Director to choose from. */
export const FRIEND_CALLS = new Caller('the people under your umbrella', {
  offers: (c) => {
    const { w, rng } = c, x = w.v2?.cover, out: Offer[] = []; if (!x || x.storm || !free(w, me(w))) return out; const here = x.friends.filter((f) => !away(w, f));
    const bent = here.filter((f) => f.load > 82).sort((a, b) => b.load - a.load)[0];
    if (bent && rng.chance(0.44) && w.day - (x.had[`bend:${bent.id}`] ?? -999) > 150) out.push({ kind: 'v2_friend_bends', with: { who: bent.id }, weight: 60, matters: 0.8, taken: () => { x.had[`bend:${bent.id}`] = w.day; } });
    if (w.day - (x.had.ask ?? -999) < 100 || !rng.chance(0.33)) return out;
    for (const f of here) if (f.warm > 22 && w.day - (f.asked ?? -999) > 420 && w.day - f.since > 120) {
      const a = rng.weighted(ASKS_C.filter((q) => (!q.posts || q.posts.includes(f.post)) && w.day - (x.had[`a:${q.key}`] ?? -9999) > 2200 && (q.key !== 'conscience' || f.did.length > 1)), (q) => (x.had[`a:${q.key}`] === undefined ? 3 : 1));
      if (a) out.push({ kind: 'v2_friend_asks', with: { who: f.id, a: a.key }, weight: 1 + f.load / 30 + f.did.length, taken: () => { x.had.ask = w.day; x.had[`a:${a.key}`] = w.day; f.asked = w.day; } });
    }
    return out;
  },
});

// ---------------------------------------------------------------- what can be pressed

const F = (z: Z, t: number) => friendOf(z.w, t);
acts('cv', {
  meet: {
    label: 'Get to know somebody useful', hint: 'It takes a few lunches before anybody will do anything for you.', hours: 3, price: (z) => era(z.w, 9), tip: 'Each kind of person keeps off one or two kinds of trouble. Somebody new will hardly know you. Buy lunch until they\'re glad to see you, and only then ask for something.',
    can: (z) => (friends(z.w).filter((f) => f.seat === undefined).length >= MOST ? 'You\'ve got as many as you could remember the birthdays of.' : z.w.day - (coverOf(z.w).had.meet ?? -99) < 20 ? 'You met somebody only the other week.' : undefined),
    subs: (z) => POSTS_C.filter((d) => open(z.w, d) && !friends(z.w).some((f) => f.post === d.key && (!d.local || f.hood === z.me.hood))).map((d) => ({ key: d.key, label: d.label, hint: `${d.keeps.map((k) => KEEPS[k].label).join(', ')}. ${sayC(z.w, d.tip, { ...z.me, sex: d.sex ?? 'm' } as Person)}` })),
    run: (z, _t, a) => { const { w, c } = z, d = POSTS_C.find((q) => q.key === a)!; coverOf(w).had.meet = w.day; if (d.clean && z.o && (z.v.orgs[z.o.id]?.noise.jobs ?? 0) > 45) return 'Everybody was very polite. Nobody had a free afternoon. They\'ve all been reading the newspapers.'; const p = find(c, d), f = befriend(c, d, p, Math.round(12 + skill(z.me, 'presence') * 0.9 + (w.rels[`${p.id}>${z.me.id}`]?.f.affection ?? 0) / 8)); f.lunch = w.day; return `${sayC(w, d.met, p)} ${sayC(w, '{n} said that you ought to do it again.', p)}`; },
  },
  lunch: { label: 'Buy lunch', hint: 'And don\'t ask for anything.', hours: 3, price: (z) => era(z.w, 7), tip: 'They like you better for it, and what they\'re carrying weighs less. You can only have one of these lunches a week, so choose who needs it.', can: (z, t) => { const f = F(z, t); return !f || away(z.w, f) ? '' : z.w.day - (f.lunch ?? -99) < 24 ? 'You had lunch the other day.' : z.w.day - (coverOf(z.w).had.lunch ?? -99) < 6 ? 'You\'ve had one lunch this week. People notice who eats with whom.' : undefined; }, run: (z, t) => { const f = F(z, t)!, p = z.w.people[f.id]; f.lunch = coverOf(z.w).had.lunch = z.w.day; f.load = lim(f.load - 11); f.warm = lim(f.warm + 13 * (1 - f.warm / 130) + skill(z.me, 'presence') * 0.2); return sayC(z.w, anew(z.c, 'cv:lunch', LUNCH), p); } },
  look: { label: 'See that they\'re looked after', hint: 'Something in an envelope, for no reason at all.', price: (z) => era(z.w, 45), tip: 'It takes a good deal of the weight off. It\'s also one more thing that somebody could find.', can: (z, t) => { const f = F(z, t); return !f || away(z.w, f) || postOf(f.post).clean ? '' : f.load < 20 ? '' : z.w.day - (coverOf(z.w).had[`env:${t}`] ?? -99) < 60 ? 'You did that not long ago.' : undefined; }, run: (z, t) => { const f = F(z, t)!; coverOf(z.w).had[`env:${t}`] = z.w.day; f.load = lim(f.load - 24); f.did.push({ d: z.w.day, t: 'Took an envelope from you' }); return sayC(z.w, '{n} said that {he} couldn\'t, and that you shouldn\'t have, and which pocket.', z.w.people[f.id]); } },
  rest: { label: 'Send them away for a while', hint: 'Four months by the sea. Nobody can ask them anything there, and nor can you.', price: (z) => { const o = z.o; return era(z.w, o && holder(z.w, o, 'road') ? 10 : 55); }, can: (z, t) => { const f = F(z, t); return !f || away(z.w, f) || coverOf(z.w).storm ? '' : f.load < 45 ? '' : undefined; }, run: (z, t) => { const f = F(z, t)!; f.south = z.w.day + 120; f.load = lim(f.load - 40); f.warm = lim(f.warm + 6); return sayC(z.w, '{n} packed the same night. {He}\'s never seen the sea in winter. {He} says that there\'s a lot of it.', z.w.people[f.id]); } },
  stop: { label: 'Let them go', hint: 'You\'ll have no more to do with each other. Whatever they did, they did.', hard: true, can: (z, t) => { const f = F(z, t); return !f || f.seat !== undefined ? '' : undefined; }, run: (z, t) => { const f = F(z, t)!, p = z.w.people[f.id]; fall(z.c, f, 'gone'); remember(z.w, p.id, z.me.id, { kind: 'bond', act: 'v2_cover_let_go', w: 8 }); return sayC(z.w, 'You shook hands. {n} was relieved, and tried not to show it.', p); } },
});
const LUNCH = ['{n} had the chops. {He} told you about {his} feet, and you listened to all of it.', 'You talked about baseball for an hour and a half. {n} paid for the coffee, and was very pleased about it.', '{n} asked what you wanted. You said that you wanted the soup. {He} laughed until people looked round.', '{n} has a photograph of a boat. {He} hasn\'t got a boat. You looked at the photograph for as long as {he} did.', 'It rained, and nobody else came in. {n} told you something about the commissioner that you\'ll have to pretend not to know.'];
export { titleOf, known, leads, weigh };
