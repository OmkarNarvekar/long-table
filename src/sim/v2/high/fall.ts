// The day that he loses it. Somebody hides him, somebody looks for him, and he can go to work for a man who used to bring him his coat.
// It is over when he stands on a corner again, when he takes the old chair back, or when he says that it is.
import { evOpt as opt, registerSpecs } from '../../events';
import { murder } from '../../acts';
import { he, nm } from '../../text';
import { age, bumpGen, houseMembers, remember } from '../../world';
import type { Outfit } from '../../types';
import { hurt, isPower, jot, powers } from '../chairs/kit';
import * as D from '../data/high';
import { foundGang, join, leave } from '../gangs';
import { addFriend, gameOf, storyLine } from '../small';
import { usId } from '../town/kit';
import { tell as tale } from '../town/tales';
import type { FallV2, FallWhy } from '../types';
import { acts, anew, boss, cap, era, free, has, heeds, isAlive, isInside, known, leads, lim, loyalty, me, members, mine, offers, orgOf, P, pay, raise, skill, teach, tell, $, type Ctx, type Person, type World, type Z } from '../kit';
import { flip, high, jotHigh, say } from './kit';

const SEATS = new Set(['boss', 'underboss', 'capo', 'consigliere']);
export const fallOf = (w: World): FallV2 | undefined => w.v2?.high?.fall;
const alive = (w: World, ids: number[]) => ids.map((id) => P(w, id)).filter((p): p is Person => isAlive(p));
const theOld = (w: World, f: FallV2): Outfit | undefined => { const o = w.outfits[f.of]; return o && !o.dissolved ? o : undefined; };
const span = (w: World, from: number) => { const m = Math.round((w.day - from) / 30.44); return m < 2 ? 'a few weeks' : m < 20 ? `${m} months` : `${Math.round(m / 12)} years`; };
const snap = (w: World) => { const p = me(w), o = mine(w); high(w).was = o && isAlive(p) ? { id: p.id, outfit: o.id, name: o.name, rank: p.rank, tier: orgOf(w, o).tier, men: members(w, o).filter((q) => q.id !== p.id && (leads(w, o) || q.capo === p.id)).map((q) => q.id) } : undefined; };

/** Once a day: is he still who he was yesterday? */
export function daily(c: Ctx) {
  const { w } = c, h = high(w), p = me(w), o = mine(w), was = h.was; if (w.player.auto || !isAlive(p)) { snap(w); return; }
  if (h.fall && h.fall.men.includes(p.id)) h.fall = undefined;                       // he died of it, and somebody else goes on
  if (h.fall) { if (o && o.id !== h.fall.serve && (leads(w, o) || SEATS.has(p.rank)) || (o && SEATS.has(p.rank))) finish(c, 'risen', say(D.BACK.risen, { y: span(w, h.fall.since) })); snap(w); return; }
  const had = was && was.id === p.id && (was.rank === 'boss' ? was.tier <= 3 : SEATS.has(was.rank) && was.tier <= 2), days = w.v2!.days && !w.v2!.days.done;
  if (had && !days && (!o || (o.id === was.outfit && !SEATS.has(p.rank)))) {
    if (isInside(w, p)) { was.inside = w.day; return; }                              // nobody tells him until he comes out
    if (!w.pending.length) begin(c, was.inside ? 'inside' : o ? 'broken' : 'lost'); return;
  }
  snap(w);
  const s = w.schemes.find((x) => x.target === p.id && x.kind === 'murder' && !x.done && x.progress > 62 && P(w, x.owner)?.outfitId === o?.id && !h.seen.includes(x.id)); // somebody at his own table
  if (s && o && was && had && !w.pending.length && free(w, p)) { h.seen.push(s.id); const from = members(w, o).filter((q) => q.id !== s.owner && q.id !== p.id && !s.accomplices.includes(q.id) && loyalty(w, q.id, p.id) > 10)[0]; if (from) raise(c, 'v2_door', { by: s.owner, from: from.id }); }
}
export function begin(c: Ctx, why: FallWhy) {
  const { w } = c, h = high(w), p = me(w), was = h.was; if (!was || h.fall) return;
  const old = w.outfits[was.outfit], gone = !old || !!old.dissolved, foes = powers(w).filter((x) => x.id !== was.outfit).sort((a, b) => (b.grudges?.[was.outfit] ?? 0) - (a.grudges?.[was.outfit] ?? 0))[0], sore = foes && (foes.grudges?.[was.outfit] ?? 0) > 15 ? foes : undefined;
  if (!gone && mine(w)?.id === was.outfit && why !== 'broken') leave(w, p);
  const had = Math.max(0, p.wealth), box = Math.round(had * 0.35), lost = Math.round(had * 0.2); if (had) pay(w, -(box + lost), 'what was in the house');
  const f: FallV2 = { since: w.day, why, of: was.outfit, name: was.name, rank: was.rank, tier: was.tier, home: p.hood, hot: { lost: 48, broken: 30, walked: 34, door: 78, inside: 16 }[why], by: gone ? sore?.id : was.outfit, men: was.men, box, back: 0, sold: [], helped: [] };
  if (f.by === undefined) f.hot = Math.min(f.hot, 12);
  h.fall = f; h.ladders = []; h.ask = undefined; h.own = []; h.line = undefined; h.was = undefined;
  gameOf(w); for (const q of closest(w, f).slice(0, 3)) if (!gameOf(w).friends.some((x) => x.id === q.id)) addFriend(c, q);
  storyLine(w, `${cap(was.name)} was yours, and then it wasn't.`); jotHigh(w, `You lost your place in ${was.name}.`); raise(c, 'v2_fallen', {}, );
  teach(c, 'fall', 'After it', 'You\'ve lost it, and the game goes on. Somebody may be looking for you, so mind where you sleep. The Day has a new part at the top of it: go back for what you hid, see who still opens the door, or go to work for somebody who used to work for you. When enough people are talking about you again, you can stand on a corner, or walk in and take the old chair. There\'s no hurry. You\'ll be older.');
}
/** The ones who might still open the door, the warmest first. */
const closest = (w: World, f: FallV2) => alive(w, f.men).filter((q) => free(w, q)).sort((a, b) => warm(w, b) - warm(w, a));
const warm = (w: World, q: Person) => loyalty(w, q.id, w.player.charId) + heeds(w, q, me(w)) * 0.3;
function hosts(w: World, f: FallV2): { p: Person; hint: string }[] {
  const p = me(w), men = closest(w, f).filter((q) => q.outfitId !== f.by && warm(w, q) > 8).slice(0, 2), kin = houseMembers(w, p.houseId).filter((q) => q.id !== p.id && free(w, q) && age(w, q) > 18 && q.hood !== f.home && !men.includes(q)).slice(0, 1);
  const owe = [...new Set(w.favours.filter((x) => x.status === 'open' && x.creditor === p.id).map((x) => x.debtor))].map((id) => P(w, id)).filter((q): q is Person => free(w, q) && q.outfitId === null && !men.includes(q) && !kin.includes(q)).slice(0, 1);
  return [...men.map((q) => ({ p: q, hint: D.HOSTS.man })), ...kin.map((q) => ({ p: q, hint: D.HOSTS.kin })), ...owe.map((q) => ({ p: q, hint: D.HOSTS.friend }))].map((x) => ({ ...x, hint: x.p.sex === 'f' ? x.hint.replace(/\bHe\b/g, 'She').replace('himself', 'herself') : x.hint }));
}
export function finish(c: Ctx, how: string, text: string) {
  const { w } = c, h = high(w), f = h.fall; if (!f) return; const p = me(w), host = P(w, f.host);
  h.falls.push({ from: f.since, to: w.day, name: f.name, how }); h.fall = undefined; if (host && isAlive(host)) remember(w, p.id, host.id, { kind: 'debt', act: 'v2_took_me_in', w: 24 });
  if (how !== 'out') { tale(c, { k: 'back', what: f.name.replace(/^The /, 'the '), hood: p.hood }); known(w, mine(w), 10, 6); }
  storyLine(w, how === 'out' ? 'You left it at that.' : 'You came back.'); jotHigh(w, how === 'out' ? 'You left it at that.' : `You came back, after ${span(w, f.since)}.`); tell(c, how === 'out' ? 'A chair by the window' : 'You came back', text); snap(w);
}
export function week(c: Ctx) {
  const { w, rng } = c, f = fallOf(w), p = me(w); if (!f || w.player.auto) return; const by = f.by !== undefined ? w.outfits[f.by] : undefined;
  f.hot = lim(f.hot - (!by || by.dissolved ? 4 : 0.7)); f.men = f.men.filter((id) => isAlive(P(w, id)));
  if (f.serve !== undefined && (!isAlive(P(w, f.serve)) || mine(w)?.id !== P(w, f.serve)!.outfitId)) f.serve = undefined;
  if (w.pending.length || !free(w, p)) return;
  if (by && !by.dissolved && f.hot > 22 && rng.chance((f.hot / 800) * (f.serve !== undefined ? 0.5 : 1))) { const ms = members(w, by).filter((q) => q.id !== p.id && q.id !== by.boss && free(w, q)), q = rng.weighted(ms, (x) => (f.men.includes(x.id) ? 6 : 1) + skill(x, 'nerve') / 8); if (q) { raise(c, 'v2_caught_up', { man: q.id }); return; } }
  if (f.serve !== undefined && w.day >= (f.scene ?? 0)) { const n = f.served ?? 0; f.scene = w.day + rng.int(32, 60); if (n < D.SCENES.length) raise(c, 'v2_serve', { n }); }
}

// ------------------------------------------------------------------ what he can do about it

const F = (z: Z) => fallOf(z.w);
const boxOdds = (z: Z) => lim(0.92 - F(z)!.hot / 130 + (skill(z.me, 'nerve') - 8) * 0.015, 0.15, 0.95);
/** Men of his who work for somebody else now, and could say a word for him there. */
const masters = (z: Z) => { const f = F(z)!; return alive(z.w, f.men).filter((q) => free(z.w, q) && q.outfitId !== null && q.outfitId !== f.by && q.outfitId !== z.me.outfitId && isAlive(boss(z.w, z.w.outfits[q.outfitId]))).sort((a, b) => Number(SEATS.has(b.rank)) - Number(SEATS.has(a.rank)) || b.standing - a.standing).slice(0, 6); };
const serveOdds = (z: Z, q: Person) => lim(0.45 + warm(z.w, q) / 170 + (SEATS.has(q.rank) ? 0.15 : 0) - (has(q, 'proud') ? 0.1 : 0) - F(z)!.hot / 400, 0.08, 0.95);
/** Who would come to a corner in the rain. */
const comers = (w: World, f: FallV2) => { const free1 = alive(w, [...new Set([...f.helped, ...(w.v2?.small?.friends.map((x) => x.id) ?? []), ...f.men])]).filter((q) => q.id !== w.player.charId && free(w, q)); return free1.filter((q) => (q.outfitId === null || q.outfitId === f.of || f.helped.includes(q.id)) && !(q.rank === 'boss') && warm(w, q) + f.back * 1.6 + (f.helped.includes(q.id) ? 25 : 0) > 26).slice(0, 14); };
/** How many at his old table would get up. */
export function chairOdds(w: World, f: FallV2): number {
  const o = theOld(w, f), b = boss(w, o); if (!o || !b || b.id === w.player.charId) return 0; const ms = members(w, o).filter((q) => q.id !== b.id && q.id !== w.player.charId && free(w, q)); if (!ms.length) return 0;
  const up = ms.filter((q) => warm(w, q) + f.back * 2 + (f.helped.includes(q.id) ? 25 : 0) > heeds(w, q, b) * 0.45 + loyalty(w, q.id, b.id) * 0.6 + 8).length / ms.length; return lim(0.04 + up * 0.75 + f.back * 0.006 + (skill(me(w), 'presence') - 8) * 0.012, 0.03, 0.93);
}
const crown = (w: World, o: Outfit, p: Person) => { const b = boss(w, o); if (b && b.id !== p.id) { b.rank = 'soldier'; b.capo = p.id; } o.boss = p.id; p.rank = 'boss'; p.capo = undefined; p.standing = Math.max(p.standing, 55); bumpGen(w); };
acts('fl', {
  low: { label: 'Stay in, and keep away from the window', hint: 'They can\'t find a man who isn\'t anywhere.', hours: 4, can: (z) => (!F(z) ? '' : F(z)!.hot < 4 ? 'Nobody is looking for you.' : undefined), tip: 'They ask about you less every week that nobody has seen you. People who might want you back hear less of you as well.', run: (z) => { const f = F(z)!; f.hot = lim(f.hot - 9); f.back = Math.max(0, f.back - 0.5); return anew(z.c, 'v2:fl:low', D.LAY_LOW); } },
  box: { label: 'Go back for what you hid', hint: (z) => `There should be ${$(F(z)?.box ?? 0)} there, if nobody has looked.`, hours: 3, can: (z) => (F(z)?.box ? undefined : ''), odds: boxOdds, tip: 'It\'s in the old house. It\'s safer once they\'ve stopped watching the place. If it goes badly you\'ll get some of it, and they\'ll know that you\'re about.', run: (z) => { const f = F(z)!, good = z.rng.chance(boxOdds(z)), n = good ? f.box : Math.round(f.box * 0.35); f.box = 0; pay(z.w, n, 'what was behind the boiler'); if (!good) { f.hot = lim(f.hot + 16); z.me.health = Math.max(20, z.me.health - 12); } return say(anew(z.c, good ? 'v2:fl:box' : 'v2:fl:boxbad', good ? D.BOX : D.BOX_BAD), { v: $(n) }); } },
  see: { label: 'See one of the old ones', hint: 'Knock, and see who opens it.', hours: 2, can: (z) => (F(z) ? undefined : ''), tip: 'If he\'s pleased to see you, he\'ll be there when you need him, and he\'ll tell others that you\'re well. Somebody may also see you at his door.', subs: (z) => { const f = F(z)!; return closest(z.w, f).filter((q) => !f.helped.includes(q.id) && theOld(z.w, f)?.boss !== q.id).slice(0, 10).map((q) => ({ key: String(q.id), label: nm(q), hint: `${q.outfitId === null ? 'Out of it now' : q.outfitId === f.of ? 'Still there' : `With ${z.w.outfits[q.outfitId].name}`}. ${warm(z.w, q) > 30 ? 'Would be glad to see you' : warm(z.w, q) > 8 ? 'Was always friendly' : 'You can\'t be sure'}` })); },
    run: (z, _t, a) => { const { w } = z, f = F(z)!, q = w.people[Number(a)]; f.hot = lim(f.hot + (q.outfitId === f.by ? 6 : 2)); if (z.rng.chance(lim(0.4 + warm(w, q) / 80, 0.08, 0.96))) { f.helped.push(q.id); f.back += SEATS.has(q.rank) ? 6 : 4; remember(w, q.id, z.me.id, { kind: 'bond', act: 'v2_came_to_door', w: 9 }); return say(anew(z.c, 'v2:fl:sat', D.SAT), { n: q }); } if (q.outfitId === f.by && has(q, 'twofaced')) f.hot = lim(f.hot + 12); return say(anew(z.c, 'v2:fl:satbad', D.SAT_BAD), { n: q }); } },
  move: { label: 'Sleep somewhere else', hint: 'Another street, and another name on the letterbox.', hours: 2, price: (z) => era(z.w, 30), can: (z) => (!F(z) ? '' : F(z)!.hot < 12 ? 'There\'s no need.' : undefined), tip: 'Whatever they\'d found out about where you sleep is no use to them any more.', run: (z) => { const f = F(z)!, h = z.rng.pick(z.w.hoods.filter((x) => x.id !== z.me.hood && x.id !== f.home)); f.hot = lim(f.hot - 18); f.host = undefined; z.me.hood = h.id; return `${D.ROOM} It's in ${h.name}.`; } },
  serve: { label: 'Ask one of them for work', hint: 'He used to work for you.', hours: 2, can: (z) => (!F(z) ? '' : F(z)!.serve !== undefined ? '' : z.o && leads(z.w, z.o) ? 'You\'ve got people of your own.' : masters(z).length ? undefined : 'None of them has any work to give.'), tip: 'You\'d be at the bottom of somebody else\'s outfit, under a man who used to stand up when you came in. It\'s safer than being by yourself, and you\'ll hear everything. What you do there will be remembered when you come back.', subs: (z) => masters(z).map((q) => ({ key: String(q.id), label: nm(q), hint: `${q.rank === 'boss' ? 'Has' : 'With'} ${z.w.outfits[q.outfitId!].name}. ${Math.round(serveOdds(z, q) * 100)} in 100` })),
    run: (z, _t, a) => { const { w } = z, f = F(z)!, q = w.people[Number(a)]; if (!z.rng.chance(serveOdds(z, q))) { f.hot = lim(f.hot + 3); return say(D.SERVE_NO, { n: q }); } if (z.me.outfitId !== null) leave(w, z.me); join(z.c, w.outfits[q.outfitId!], z.me); z.me.capo = q.id; f.serve = q.id; f.scene = w.day + 14; f.hot = lim(f.hot - 10); storyLine(w, `You went to work for ${nm(q)}.`); return say(anew(z.c, 'v2:fl:serve', D.SERVE), { n: q }); } },
  sell: { label: 'Sell what you know', hint: 'Where the doors are, and who sleeps badly.', hours: 2, hard: true, can: (z) => { const f = F(z); return !f || !theOld(z.w, f) ? '' : f.sold.length ? 'You\'ve sold it. It isn\'t news any more.' : undefined; }, tip: 'It\'s worth a great deal to somebody who doesn\'t like them. Everybody who used to sit with you will know who it was, and the ones who\'d have got up for you won\'t.', subs: (z) => powers(z.w).filter((x) => x.id !== F(z)!.of && isAlive(boss(z.w, x))).sort((a, b) => (b.grudges?.[F(z)!.of] ?? 0) - (a.grudges?.[F(z)!.of] ?? 0)).slice(0, 5).map((x) => ({ key: String(x.id), label: cap(x.name), hint: `About ${$(sale(z, x))}` })),
    run: (z, _t, a) => { const { w } = z, f = F(z)!, x = w.outfits[Number(a)], o = theOld(w, f)!, b = boss(w, x)!, n = sale(z, x); f.sold.push(x.id); pay(w, n, `${x.name}, for what you knew`); x.cash = Math.max(0, x.cash - n); o.cash *= 0.7; f.by = o.id; f.hot = lim(f.hot + 34); f.back = Math.max(0, f.back - 8); hurt(x, o, 6); hurt(o, x, 10); if (isPower(w, x)) jot(w, x, `${cap(x.name)} have found out where ${o.name} keep things`, `${nm(z.me)} had told them.`); for (const q of members(w, o).slice(0, 30)) remember(w, q.id, z.me.id, { kind: 'betrayal', act: 'v2_sold_house', w: 20 }); return say(D.SOLD, { n: b, v: $(n) }); } },
  corner: { label: 'Stand on a corner again', hint: (z) => { const f = F(z), n = f ? comers(z.w, f).length : 0; return n ? `${n === 1 ? 'One of them' : `${n} of them`} would come.` : 'Nobody would come yet.'; }, hours: 2, hard: true, can: (z) => { const f = F(z); return !f || (z.o && leads(z.w, z.o)) ? '' : comers(z.w, f).length < 2 ? 'You need two at least. See some of the old ones.' : undefined; }, tip: 'You start again, on the street that you came from, with whoever comes. The more people are talking about you, the more will.', run: (z) => {
    const { w, c } = z, f = F(z)!, men = comers(w, f), a = f.since; for (const q of [z.me, ...men]) if (q.outfitId !== null) leave(w, q); const o = foundGang(c, { hood: f.home, tier: men.length >= 6 ? 3 : 4, boss: z.me, men, n: men.length + 1, cash: era(w, 40) }); orgOf(w, o).presence = lim(orgOf(w, o).presence + 12 + f.back); if (!theOld(w, f)) o.name = f.name; z.me.hood = f.home;
    finish(c, 'corner', say(D.BACK.corner, { k: cap(men.length === 2 ? 'two' : String(men.length)), a: String(age(w, z.me)), y: span(w, a) })); return `${cap(o.name)}. It's written on nothing yet.`; } },
  chair: { label: 'Walk in, and take the old chair', hint: 'During dinner, when they\'re all there.', hours: 2, hard: true, can: (z) => { const f = F(z), o = f && theOld(z.w, f); return !f || !o || f.rank !== 'boss' ? '' : boss(z.w, o)?.id === z.me.id ? '' : !free(z.w, boss(z.w, o)) ? 'There\'s nobody in it to take it from. He isn\'t there.' : undefined; }, odds: (z) => chairOdds(z.w, F(z)!), tip: 'It depends on how many of them would get up for you. See them first, one at a time, and let people talk. If too few of them stand up, you may not leave by the door that you came in by.', run: (z) => {
    const { w, c } = z, f = F(z)!, o = theOld(w, f)!, b = boss(w, o)!, n = chairOdds(w, f), a = f.since; if (z.rng.chance(n)) { if (z.me.outfitId !== o.id) { if (z.me.outfitId !== null) leave(w, z.me); join(c, o, z.me); } crown(w, o, z.me); z.me.hood = f.home; remember(w, b.id, z.me.id, { kind: 'humiliation', act: 'v2_took_it_back', w: 22 }); finish(c, 'chair', say(D.BACK.chair, { n: b, y: span(w, a) })); return 'Somebody brought you a plate.'; }
    const k = String(Math.max(2, Math.round(n * members(w, o).length))); f.hot = 92; f.by = o.id; f.back = Math.max(0, f.back - 10); if (z.rng.chance(0.4)) { const q = members(w, o).find((x) => x.id !== b.id && x.id !== z.me.id && free(w, x)) ?? b; murder(c, q, z.me, { reason: 'he came back for his chair' }); } else z.me.health = Math.max(12, z.me.health - 35); return say(D.BACK.chairbad, { k }); } },
  out: { label: 'Say that you\'ve finished with it', hint: 'A room, and a chair by the window.', hours: 1, hard: true, can: (z) => (F(z) ? undefined : ''), tip: 'Nobody will look for you, and nobody will wait for you either. You can still start something new, like anybody else.', run: (z) => { const { w, c } = z; finish(c, 'out', say(D.BACK.out, { a: String(age(w, z.me)) })); return 'You told the barber, so that everybody would know by Thursday.'; } },
  go: { label: 'Walk out, and leave the light on', hint: 'One bag, by the kitchen door.', hours: 1, hard: true, can: (z) => (!z.o || F(z) || !SEATS.has(z.me.rank) || orgOf(z.w, z.o).tier > 2 ? '' : undefined), tip: 'You give up all of it, tonight, before somebody takes it from you. They\'ll choose another, and some of them will want to know where you went. You keep what you can carry.', run: (z) => walkOut(z.c, 'walked') },
});
const sale = (z: Z, x: Outfit) => Math.round(Math.min(Math.max(era(z.w, 300), x.cash * 0.4), era(z.w, 1500) * (F(z)!.rank === 'boss' ? 1.4 : 0.8)));
/** He gives it up himself. Somebody has to be given the chair, if he was in it. */
export function walkOut(c: Ctx, why: FallWhy): string {
  const { w } = c, o = mine(w), p = me(w); if (!o) return ''; snap(w); if (o.boss === p.id) { const next = members(w, o).filter((q) => q.id !== p.id && isAlive(q)).sort((a, b) => Number(free(w, b)) - Number(free(w, a)) || Number(b.rank === 'underboss') - Number(a.rank === 'underboss') || b.standing - a.standing)[0]; if (next) crown(w, o, next); }
  leave(w, p); begin(c, why); return 'You took one bag.';
}

// ------------------------------------------------------------------ and the others, when it happens to them

/** A boss who has nothing now, at the player's door. */
export function month(c: Ctx) {
  const { w, rng } = c, h = high(w), o = mine(w); if (h.seen.length > 60) h.seen.splice(0, 30); if (w.player.auto || h.fall || !o || !leads(w, o) || !free(w, me(w))) return;
  const x = Object.values(w.outfits).find((q) => q.dissolved && w.day - q.dissolved < 150 && !q.small && !h.seen.includes(-q.id) && q.boss !== undefined && free(w, P(w, q.boss)) && P(w, q.boss)!.outfitId === null); if (!x) return;
  h.seen.push(-x.id); if (rng.chance(0.65)) raise(c, 'v2_was_somebody', { who: x.boss!, of: x.name });
}
export function wire() {
  registerSpecs({
    v2_fallen: {
      title: (c) => D.FELL[fallOf(c.w)?.why ?? 'lost'].title, text: (c) => { const f = fallOf(c.w); return `${say(anew(c, `v2:fell:${f?.why}`, D.FELL[f?.why ?? 'lost'].text), { x: f?.name ?? 'it' })}\n\n${D.WHERE}`; },
      options: (c) => { const f = fallOf(c.w); return [...(f ? hosts(c.w, f) : []).map((x) => opt(String(x.p.id), nm(x.p), x.hint)), opt('room', 'In a room, by the week', `Somewhere that nobody knows you. ${$(era(c.w, 12))}.`), opt('far', 'As far away as you can get', 'They won\'t find you there. Nobody else will either.')]; }, auto: () => 'room',
      resolve: (c, _x, k) => { const { w, rng } = c, f = fallOf(w), p = me(w); if (!f) return 'You slept.'; if (k === 'room' || k === 'far') { pay(w, -Math.min(p.wealth, era(w, 12)), 'a room, by the week'); p.hood = rng.pick(w.hoods.filter((h) => h.id !== f.home)).id; f.hot = lim(f.hot - (k === 'far' ? 26 : 10)); if (k === 'far') f.back -= 3; return k === 'far' ? D.FAR : D.ROOM; } const q = w.people[Number(k)]; f.host = q.id; f.helped.push(q.id); f.back += 3; f.hot = lim(f.hot - 5); p.hood = q.hood; return say(anew(c, 'v2:tookin', D.TOOK_IN), { n: q }); },
    },
    v2_caught_up: {
      title: () => 'They\'ve found you', text: (c, x) => { const f = fallOf(c.w), q = P(c.w, Number(x.man)); return `${say(anew(c, 'v2:caughtup', D.FOUND), { n: q })}${f && q && f.men.includes(q.id) ? ` ${say(D.FOUND_OLD, { n: q })}` : ''}`; },
      options: (c, x) => { const { w } = c, q = P(w, Number(x.man)), n = q ? letGo(w, q) : 0; return [opt('ask', flip(q, 'Ask him to say that you weren\'t in'), `About ${Math.round(n * 100)} in 100.`), opt('run', 'Run', `About ${Math.round(runs(w) * 100)} in 100.`), ...(me(w).wealth >= era(w, 90) ? [opt('pay', flip(q, 'Give him what you\'ve got'), `${$(price(w))}.`)] : []), opt('fight', flip(q, 'Go at him'), `About ${Math.round(q ? fights(w, q) * 100 : 0)} in 100. It could kill you.`)]; }, auto: () => 'run',
      resolve: (c, x, k) => {
        const { w, rng } = c, f = fallOf(w), q = P(w, Number(x.man)), p = me(w), S = D.FOUND_SAY; if (!f || !isAlive(q)) return 'There was nobody on the stairs after all.';
        const beaten = (t: string) => { p.health = Math.max(8, p.health - 34); pay(w, -Math.round(p.wealth * 0.5), 'what they took off you'); f.hot = 0; f.by = undefined; return say(t, { n: q }); };
        if (k === 'ask') { if (!rng.chance(letGo(w, q))) return beaten(S.notlet); f.hot = lim(f.hot - 30); f.back += 2; remember(w, p.id, q.id, { kind: 'debt', act: 'v2_wrong_day', w: 22 }); return say(S.let, { n: q }); }
        if (k === 'run') { if (!rng.chance(runs(w))) return beaten(S.caught); f.hot = lim(f.hot - 12); f.host = undefined; p.hood = rng.pick(w.hoods.filter((h) => h.id !== p.hood)).id; return S.ran; }
        if (k === 'pay') { const n = price(w); pay(w, -n, `${nm(q)}, for not finding you`); q.wealth += n; f.hot = lim(f.hot - 36); return say(S.paid, { n: q, v: $(n) }); }
        if (rng.chance(fights(w, q))) { q.health = Math.max(10, q.health - 30); f.hot = lim(f.hot + 14); f.back += 6; remember(w, q.id, p.id, { kind: 'humiliation', act: 'beaten', w: 14 }); return say(S.fought, { n: q }); }
        if (rng.chance(0.4)) { murder(c, q, p, { reason: `he'd lost ${f.name}` }); return `${nm(q)} was quicker.`; } return beaten(S.caught);
      },
    },
    v2_serve: {
      title: (_c, x) => D.SCENES[Number(x.n)].title, text: (c, x) => say(D.SCENES[Number(x.n)].text, { n: P(c.w, fallOf(c.w)?.serve) }),
      options: (c, x) => D.SCENES[Number(x.n)].picks.map((p) => opt(p.key, flip(P(c.w, fallOf(c.w)?.serve), p.label), flip(P(c.w, fallOf(c.w)?.serve), p.hint))), auto: (_c, x) => D.SCENES[Number(x.n)].picks[0].key,
      resolve: (c, x, k) => { const { w } = c, f = fallOf(w), q = P(w, f?.serve), s = D.SCENES[Number(x.n)].picks.find((p) => p.key === k) ?? D.SCENES[Number(x.n)].picks[0]; if (!f || !q) return 'By then you didn\'t work there.'; f.served = Number(x.n) + 1; f.back += s.back ?? 0; f.hot = lim(f.hot + (s.hot ?? 0)); const g = gameOf(w); g.nerve = lim(g.nerve + (s.nerve ?? 0)); if (s.cash) pay(w, Math.max(-me(w).wealth, era(w, s.cash)), 'something at work'); if (s.him) remember(w, q.id, me(w).id, s.him > 0 ? { kind: 'esteem', act: 'v2_worked_for_me', w: s.him } : { kind: 'slight', act: 'v2_above_it', w: -s.him }); return say(s.say, { n: q }); },
    },
    v2_door: {
      title: () => 'Go home by another street', text: (c, x) => say('{n} caught your sleeve in the corridor. "Don\'t go home by the bridge tonight," {he} said. "And don\'t come to dinner on Sunday." {he} looked at the door that {m} had just gone out of.', { n: P(c.w, Number(x.from)), m: P(c.w, Number(x.by)) }),
      options: (c, x) => { const q = P(c.w, Number(x.by)); return [opt('go', 'Go now, over the back wall', 'You lose all of it, and you\'re alive to miss it.'), opt('stay', 'Go to dinner on Sunday', `And sit where you can see ${q ? nm(q) : 'the door'}.`), opt('talk', `Have it out with ${q ? nm(q) : 'them'}`, `About ${Math.round(q ? outTalk(c.w, q) * 100 : 0)} in 100. If it goes badly it'll be sooner.`)]; }, auto: () => 'stay',
      resolve: (c, x, k) => { const { w, rng } = c, q = P(w, Number(x.by)), s = w.schemes.find((y) => y.owner === q?.id && y.target === me(w).id && y.kind === 'murder' && !y.done); if (!isAlive(q) || !s) return 'It had been called off, or put off.'; if (k === 'go') { walkOut(c, 'door'); return 'You didn\'t stop for your hat.'; } if (k === 'stay') return 'You had the veal. Everybody was very attentive.'; if (rng.chance(outTalk(w, q))) { s.done = true; remember(w, q.id, me(w).id, { kind: 'debt', act: 'v2_had_it_out', w: 10 }); return `You told ${nm(q)} what you'd heard, and waited. It was a long wait. Then ${he(q)} took something out of ${he(q) === 'he' ? 'his' : 'her'} coat and put it on the table, and you both looked at it, and it was finished.`; } s.progress = Math.min(99, s.progress + 25); return `${nm(q)} was very hurt that you could think so. ${cap(he(q))} has asked what time you usually go to bed.`; },
    },
    v2_was_somebody: {
      title: () => 'Somebody at the door', text: (c, x) => say(anew(c, 'v2:washim', D.YOUR_LIKE), { n: P(c.w, Number(x.who)), x: String(x.of) }),
      options: (c, x) => { const q = P(c.w, Number(x.who)), hater = powers(c.w).find((y) => y.id !== mine(c.w)?.id); return [opt('in', flip(q, 'Take him in'), flip(q, 'He\'ll work for you. He knows a great deal.')), opt('money', flip(q, 'Give him the fare to somewhere warm'), `${$(era(c.w, 80))}. He won't forget it.`.replace('He', q?.sex === 'f' ? 'She' : 'He')), ...(hater ? [opt('tell', flip(q, `Tell ${hater.name} where he is`), 'They\'d be grateful. Nobody else would.')] : []), opt('no', 'Say that you\'re sorry', 'And shut the door.')]; }, auto: () => 'no',
      resolve: (c, x, k) => { const { w } = c, q = P(w, Number(x.who)), o = mine(w), S = D.YOUR_LIKE_SAY; if (!isAlive(q)) return 'The step was empty when you looked again.'; if (k === 'in' && o) { join(c, o, q, orgOf(w, o).tier <= 2 ? 'soldier' : 'associate'); q.capo = me(w).id; q.standing = Math.max(q.standing, 35); remember(w, q.id, me(w).id, { kind: 'debt', act: 'v2_opened_door', w: 26 }); for (const y of powers(w)) if (y !== o && (y.grudges?.[q.id] ?? 0) > 10) hurt(y, o, 6); return say(S.in, { n: q }); } if (k === 'money') { pay(w, -Math.min(me(w).wealth, era(w, 80)), `${nm(q)}, for the fare`); remember(w, q.id, me(w).id, { kind: 'debt', act: 'v2_opened_door', w: 14 }); known(w, o, 1, 3); return say(S.money, { n: q }); } if (k === 'tell') { const y = powers(w).find((z) => z.id !== o?.id); if (y && o) { hurt(y, o, -10); known(w, o, 2, -7); remember(w, q.id, me(w).id, { kind: 'betrayal', act: 'v2_told_them', w: 24 }); tale(c, { k: 'broke', what: `${nm(q)}, who had come to your door`, hood: me(w).hood, of: usId(w) }); } return say(S.tell, { n: q, x: y?.name ?? 'them' }); } return say(S.no, { n: q }); },
    },
  });
}
const price = (w: World) => Math.round(Math.max(era(w, 90), me(w).wealth * 0.4));
const letGo = (w: World, q: Person) => lim(0.12 + warm(w, q) / 90 + (has(q, 'merciful') ? 0.12 : 0) + (skill(me(w), 'presence') - 8) * 0.012, 0.03, 0.92);
const runs = (w: World) => lim(0.5 + (skill(me(w), 'cunning') - 8) * 0.02 - Math.max(0, age(w, me(w)) - 40) * 0.01 + (me(w).health - 70) / 400, 0.1, 0.85);
const fights = (w: World, q: Person) => lim(0.4 + (skill(me(w), 'nerve') - skill(q, 'nerve')) * 0.03 - Math.max(0, age(w, me(w)) - 45) * 0.01, 0.06, 0.85);
const outTalk = (w: World, q: Person) => lim(0.25 + heeds(w, q, me(w)) / 200 + (skill(me(w), 'presence') - 8) * 0.02 - (has(q, 'vindictive') ? 0.12 : 0), 0.05, 0.8);

export function fallView(z: Z) {
  const { w } = z, f = F(z); if (!f) return undefined; const o = theOld(w, f), b = boss(w, o);
  return {
    name: f.name.replace(/^The /, 'the '), since: span(w, f.since), rank: f.rank, why: f.why, hot: Math.round(f.hot), word: D.LOOKING.find(([n]) => f.hot >= n)![1], by: f.by !== undefined && f.hot >= 10 ? w.outfits[f.by]?.name : undefined, host: f.host !== undefined && isAlive(P(w, f.host)) ? f.host : undefined, for: f.serve,
    boss: b && b.id !== z.me.id ? b.id : undefined, back: Math.round(lim(f.back * 2.5)), helped: f.helped.filter((id) => isAlive(P(w, id))), would: comers(w, f).length, hood: w.hoods[z.me.hood].name,
    acts: offers(z, 0, 'fl.low', 'fl.box', 'fl.see', 'fl.move', 'fl.serve', 'fl.sell', 'fl.corner', 'fl.chair', 'fl.out'),
  };
}
