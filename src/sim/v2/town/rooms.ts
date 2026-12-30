// Three sorts of table. Two crews can sit down with somebody between them. A neighbourhood has a table of its own, and anybody who holds a
// place there has a chair at it. The big one has to be earned: they talk about him, one of them wants a look at him, somebody brings him
// along, somebody asks what he thinks, and then there's a chair. Until he has got that far, nobody means anything by not asking him.
import { Caller, type Offer } from '../../directors/caller';
import { he, nm } from '../../text';
import { patronOf } from '../affiliates';
import { hurt } from '../chairs/kit';
import { COMMUNITIES, communityOf } from '../data/tables';
import { DOOR } from '../data/trades';
import { nameOf, regardOf } from '../regard';
import { ASKED, seated, sponsor, voices } from '../tables';
import type { Question } from '../types';
import { acts, big, boss, cap, cred, era, free, isAlive, known, leads, lim, loyalty, me, mine, orgOf, orgs, skill, tell, v2, venuesOf, type Ctx, type Outfit, type Person, type World, type Z } from '../kit';
import { openPledges, outfitAt, town } from './kit';
import { answerOf, push, questionAt } from './questions';
import { standingOfPlayer, tell as story } from './tales';
import { best, myScore, KEYS } from './trades';

const LOCAL = new Set<Question['k']>(['street', 'ward', 'captain', 'parish', 'block', 'bars', 'strike']);
/** Whoever holds a place there. */
export const localCrews = (w: World, hood: number): Outfit[] => orgs(w).filter((o) => isAlive(boss(w, o)) && venuesOf(w, o).some((v) => v.hood === hood));
const topTrade = (w: World) => Math.max(...KEYS.map((k) => myScore(w, k)));
/** Somebody with a chair who'd bring him along. */
export function friendAt(w: World): Person | undefined {
  const o = mine(w); if (!o) return undefined; const vs = voices(w, communityOf(o.heritage)).filter((q) => q !== o), pat = patronOf(w, o), s = sponsor(w, o);
  return boss(w, s ?? vs.find((q) => q === pat) ?? vs.find((q) => { const b = boss(w, q)!; return loyalty(w, b.id, me(w).id) > 14 || openPledges(w).some((p) => !p.mine && p.who === b.id) || (v2(w).work?.rates ?? []).some((r) => r.who === b.id && r.n >= 30); }));
}
/** The ones with a chair at the big table, who'd be the ones to ask him. */
const chairs = (w: World, o: Outfit) => voices(w, communityOf(o.heritage)).filter((q) => q !== o && free(w, boss(w, q)));
/** The way in, for the Director to choose from: somebody wants a look at him, a friend brings him along, or they sit down and don't ask him. */
export const ROOM_CALLS = new Caller('the big table', {
  offers: (c): Offer[] => {
    const { w, rng } = c, t = w.v2?.town, o = mine(w); if (!t || !o || !leads(w, o) || seated(w, o) || (w.player.cool?.bigtable ?? 0) > w.day || !free(w, me(w))) return [];
    const taken = () => { (w.player.cool ??= {}).bigtable = w.day + 45; };   // one of them at a time
    const vs = chairs(w, o); if (!vs.length) return [];
    if (t.door === 1) return (nameOf(w, o) >= 25 || topTrade(w) >= 40 || regardOf(w) >= 20) && rng.chance(0.16) ? [{ kind: 'v2_sent_for', with: { who: rng.weighted(vs, (q) => 1 + (patronOf(w, o) === q ? 6 : 0) + Math.max(0, loyalty(w, q.boss!, me(w).id)) / 10)!.boss! }, matters: 0.8, taken }] : [];
    if (t.door === 2) { const f = friendAt(w); return f && free(w, f) && rng.chance(0.16) ? [{ kind: 'v2_brought', with: { who: f.id }, matters: 0.8, taken }] : []; }
    // they sat down without him, and by now he might have expected otherwise
    const k = communityOf(o.heritage); if (t.door !== 3 || (t.left ?? -999) >= w.day - 300 || !v2(w).rulings.some((r) => r.who === k && w.day - r.d < 31)) return [];
    return rng.chance(0.25) ? [{ kind: 'v2_left_out', with: { who: rng.pick(vs).boss! }, matters: 0.7, taken: () => { t.left = w.day; } }] : [];
  },
});
/** Where he has got to by himself, and the chair, when it comes. */
export function monthly(c: Ctx) {
  const { w, rng } = c, t = town(w), o = mine(w); if (!o || !leads(w, o)) { if (t.door === 4 && !o) t.door = 0; return; }
  if (seated(w, o)) { t.door = 4; return; } if (t.door === 4) t.door = 3; if (w.player.auto || !free(w, me(w))) return;
  const name = nameOf(w, o), k = communityOf(o.heritage); if (!chairs(w, o).length) return;
  if (t.door === 0 && (name >= 15 || topTrade(w) >= 25)) { t.door = 1; return; }
  const f = friendAt(w); if (t.door === 3 && (name >= ASKED || myScore(w, 'peace') >= 62) && f && rng.chance(0.4) && big(w)) { t.door = 4; known(w, o, 6, 8); tell(c, 'A chair', `${nm(f)} said it as if ${he(f)} were asking for the salt. "They ought to have a chair," ${he(f)} said, and somebody went and got one from the kitchen.\n\n${DOOR[4].line} You have a voice at ${COMMUNITIES[k].label} now.${venuesOf(w, o).length ? '' : ' You\'re the only one there without a street.'}`); return; }
}
// ------------------------------------------------------------------ the two smaller ones

const Q = (z: Z, t: number) => questionAt(z.w, t);
/** What the crews who hold something there would say, all together. */
const lean = (w: World, q: Question): number => localCrews(w, q.hood!).filter((o) => o !== mine(w)).reduce((n, o) => { const s = q.ps.find((p) => p.o === o.id), k = s ? s.n / 100 : ((o.id + q.id) % 3) - 1; return n + k * (2 + cred(orgOf(w, o)) / 25); }, 0);
const localOdds = (z: Z, q: Question) => { const s = q.said ?? 1; return lim(0.42 + (lean(z.w, q) * s) / 16 + standingOfPlayer(z.w, 'crews', q.hood) / 160 + standingOfPlayer(z.w, 'street', q.hood) / 220 + (skill(z.me, 'presence') - 8) * 0.03 + myScore(z.w, 'peace') / 260, 0.06, 0.93); };
const sitOdds = (z: Z, q: Question, who?: Person) => { const e = outfitAt(z.w, q.a === z.o?.id ? q.b : q.a), b = boss(z.w, e); return b ? lim(0.3 + loyalty(z.w, b.id, z.me.id) / 180 + (skill(z.me, 'presence') - 8) * 0.03 + standingOfPlayer(z.w, 'bosses') / 260 - (e?.grudges?.[z.o!.id] ?? 0) / 170 + (who ? 0.18 : 0), 0.06, 0.9) : 0; };
const between = (z: Z, q: Question): Outfit[] => { const own = [q.a, q.b]; return orgs(z.w).filter((o) => !own.includes(o.id) && isAlive(boss(z.w, o)) && ((best(z.w, o.id)?.k === 'peace' && best(z.w, o.id)!.n >= 15) || (patronOf(z.w, z.o!) === o))).sort((a, b) => (best(z.w, b.id)?.n ?? 0) - (best(z.w, a.id)?.n ?? 0)).slice(0, 5); };
acts('rm', {
  local: { label: 'Call the neighbourhood together', hint: 'Everybody who has a place there, in somebody\'s back room. It could be yours.', hours: 3, price: (z) => era(z.w, 25), tip: 'The neighbourhood\'s own table. Any crew that holds a place there has a chair at it, however small. What it decides counts for a lot. If they go against you, it counts for the other side.', can: (z, t) => { const q = Q(z, t); return !q || q.hood === undefined || !LOCAL.has(q.k) || !z.o || !localCrews(z.w, q.hood).includes(z.o) ? '' : !q.said ? 'Decide what you think first.' : localCrews(z.w, q.hood).length < 3 ? 'There aren\'t three of you with a place there.' : undefined; }, odds: (z, t) => localOdds(z, Q(z, t)!),
    run: (z, t) => { const q = Q(z, t)!, s = q.said!, n = localCrews(z.w, q.hood!).length, h = z.w.hoods[q.hood!].name; if (z.rng.chance(localOdds(z, q))) { push(z.w, q, s * 18, `The crews in ${h} met, and most of them said “${answerOf(z.w, q, s)}”.`); q.hand = (q.hand ?? 0) + s * 9; known(z.w, z.o, 2, 3); return `There were ${n} of you, and six chairs. It took two hours, and one of those was about whose turn it was to pay. They came round to “${answerOf(z.w, q, s)}”.`; } push(z.w, q, -s * 11, `The crews in ${h} met, and it went against whoever had called them.`); return `There were ${n} of you, and six chairs. You'd called it, so you had to listen to all of it. They went home thinking “${answerOf(z.w, q, s > 0 ? -1 : 1)}”, and they'd each had two sandwiches.`; } },
  sit: { label: 'Sit down with them', hint: 'You and the other side, and somebody that you both trust in the middle.', hours: 3, tip: 'If it works, the street is shared, and nobody loses a place. Whoever sits in the middle makes it likelier, and gets the credit.', can: (z, t) => { const q = Q(z, t); return q?.k === 'street' && z.o && leads(z.w, z.o) && [q.a, q.b].includes(z.o.id) ? undefined : ''; }, subs: (z, t) => [{ key: 'none', label: 'Nobody in the middle', hint: 'Just the two of you, and the soup.' }, ...between(z, Q(z, t)!).map((o) => ({ key: String(o.id), label: cap(o.name), hint: `${nm(boss(z.w, o)!)}. It'd cost you ${era(z.w, 60)} dollars.` }))],
    run: (z, t, a) => {
      const { w } = z, q = Q(z, t)!, m = a === 'none' ? undefined : outfitAt(w, Number(a)), mb = m && boss(w, m), e = outfitAt(w, q.a === z.o!.id ? q.b : q.a)!, b = boss(w, e)!; if (m) { z.me.wealth -= era(w, 60); m.cash += era(w, 60); }
      if (!z.rng.chance(sitOdds(z, q, mb))) { push(w, q, (q.a === z.o!.id ? -1 : 1) * 7, `${cap(e.name)} and ${z.o!.name} sat down, and got up again.`); hurt(e, z.o!, 5); return `${nm(b)} ate everything, and agreed to nothing. ${mb ? `${nm(mb)} has asked for the money anyway.` : 'You paid for the soup.'}`; }
      town(w).questions = town(w).questions.filter((x) => x !== q); (v2(w).buffers ??= []).push({ hood: q.hood!, a: z.o!.id, b: e.id, until: w.day + 700 }); hurt(e, z.o!, -20); hurt(z.o!, e, -20); known(w, z.o, 2, 5); const said = `${z.o!.name} and ${e.name} have shared out ${w.hoods[q.hood!].name}, street by street`; town(w).done.push({ d: w.day, k: 'street', t: `${cap(said)}.`, yes: true, mine: q.said }); if (m) story(z.c, { k: 'peace', of: m.id, what: `the business in ${w.hoods[q.hood!].name}`, hood: q.hood! });
      return `${nm(b)} drew it on the tablecloth. You have the side with the baker, and they have the side with the pump. ${mb ? `${nm(mb)} wrote it down, and then ate the pencil end.` : 'You both signed the tablecloth, and the restaurant charged you for it.'}`;
    } },
});
export function roomsView(z: Z) {
  const { w } = z, t = town(w), o = z.o, d = o && seated(w, o) ? 4 : t.door, f = o ? friendAt(w) : undefined;
  return { door: d, rungs: DOOR.map((x, i) => ({ ...x, on: i === d, done: i < d })), name: o ? nameOf(w, o) : 0, need: ASKED, friend: f?.id, trade: topTrade(w), local: [...new Set([z.me.hood, ...(o?.turf ?? [])])].slice(0, 4).map((h) => ({ hood: w.hoods[h].name, crews: localCrews(w, h).map((q) => ({ id: q.id, name: q === o ? 'You' : q.name, mine: q === o, small: orgOf(w, q).tier >= 3 })) })) };
}
