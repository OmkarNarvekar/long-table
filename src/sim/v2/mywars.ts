// A man's own wars. A capo fights another capo with his own few men, his own gangs and his own money, and both bosses watch the
// clock. It stays small as long as nobody made is dead. The office has its own, with loans and licences. A quarrel between two
// gangs that answer to two capos is a proxy war: it is theirs, and each step of help from above makes it easier to trace.
import { beating, murder } from '../acts';
import { crewMen } from '../crews';
import { evOpt as opt, registerSpecs } from '../events';
import { addHeat } from '../law';
import { declareWar, atWar } from '../ops';
import { scuffle } from '../threads/rivalry';
import { He, he, him, his, nm, rankPhrase } from '../text';
import { remember } from '../world';
import { BLOW, BLOWS, OVERS, THEIR_LINES, type Blow } from './data/feuds';
import { COMMUNITIES, communityOf } from './data/tables';
import { clash } from './cycle';
import { contact, gangsOf, strike } from './affiliates';
import { call } from './tables';
import type { Feud, Killing } from './types';
import { acts, anew, boss, cap, era, free, hands, has, isAlive, known, leads, lim, loyalty, me, members, mine, monthsSince, nid, noise, note, offers, orgOf, orgs, P, raise, skill, teach, tell, v2, venuesOf, $, type Ctx, type Part, type Person, type World, type Z } from './kit';

/** Who has wars of his own. A capo always does. The two seconds do only where the outfit leans their way. In a brotherhood they all do. */
export function ownWars(w: World, p: Person): boolean {
  const o = p.outfitId !== null ? w.outfits[p.outfitId] : undefined; if (!o || orgOf(w, o).tier !== 1) return false;
  const g = orgOf(w, o); if (p.rank === 'capo') return true;
  if (g.kind === 'cells') return ['boss', 'underboss', 'consigliere'].includes(p.rank);
  return (p.rank === 'underboss' && g.lean < 42) || (p.rank === 'consigliere' && g.lean > 58);
}
const officeMan = (p: Person) => p.rank === 'consigliere';
const cent = (w: World, f: Feud) => (f.a === w.player.charId ? 1 : -1);
export const feudsOf = (w: World, id: number) => v2(w).feuds.filter((f) => !f.done && f.kind !== 'proxy' && (f.a === id || f.b === id));
const log = (w: World, f: Feud, t: string) => { f.log.push({ d: w.day, t }); if (f.log.length > 24) f.log.shift(); };
const say = (s: string, p: Person) => s.replace(/\{n\}/g, nm(p));
export function startFeud(c: Ctx, a: Person, b: Person, over?: string, kind?: Feud['kind']): Feud | undefined {
  const { w, rng } = c; if (a.outfitId === null || b.outfitId === null || v2(w).feuds.some((f) => !f.done && f.kind !== 'proxy' && [f.a, f.b].includes(a.id) && [f.a, f.b].includes(b.id))) return undefined;
  const f: Feud = { id: nid(w), a: a.id, b: b.id, ao: a.outfitId, bo: b.outfitId, kind: kind ?? (officeMan(a) ? 'office' : 'street'), since: w.day, round: 0, next: w.day + rng.int(8, 14), score: 0, patience: 100, over: over ?? rng.pick(OVERS), log: [] };
  v2(w).feuds.push(f); return f;
}
const power = (w: World, p: Person) => crewMen(w, p.id).filter((x) => free(w, x)).reduce((s, x) => s + 3 + skill(x, 'nerve') / 3, 6) + gangsOf(w, p).reduce((s, d) => s + d.leash / 14, 0);
const other = (w: World, f: Feud) => w.people[f.a === w.player.charId ? f.b : f.a];
const chanceOf = (w: World, by: Person, on: Person, b: Blow) => lim(b.base + (skill(by, b.stat) - 10) * 0.025 + (b.side === 'street' ? (power(w, by) - power(w, on)) / 160 : 0), 0.08, 0.92);

function land(c: Ctx, f: Feud, by: Person, on: Person, b: Blow): string {
  const { w, rng } = c, ok = rng.chance(chanceOf(w, by, on, b)), dir = f.a === by.id ? 1 : -1, mineM = crewMen(w, by.id).filter((x) => free(w, x) && x.id !== w.player.charId), his1 = crewMen(w, on.id).filter((x) => free(w, x) && x.id !== w.player.charId);
  f.score = lim(f.score + (ok ? b.score : -b.score * 0.6) * dir, -100, 100); f.patience = lim(f.patience - b.patience); f.round++;
  const oa = w.outfits[by.outfitId ?? -1], ob = w.outfits[on.outfitId ?? -1];
  if (oa && ob && oa !== ob && b.side === 'street') { (ob.grudges ??= {})[oa.id] = (ob.grudges[oa.id] ?? 0) + (b.key === 'man' ? 14 : 4); noise(w, oa, 'jobs', 2); }
  remember(w, on.id, by.id, { kind: b.key === 'man' && ok ? 'humiliation' : 'slight', act: b.key === 'man' ? 'v2_hands' : 'v2_blow', w: b.key === 'man' ? 16 : 6, stack: 200 });
  const x = rng.pick(mineM), y = rng.pick(his1);
  if (b.key === 'men' && x && y) scuffle(c, ok ? x : y, ok ? y : x, true);
  if (b.key === 'gangs') { const d = rng.pick(gangsOf(w, on)); if (d && ok) { d.leash = lim(d.leash - 15); if (d.leash < 20 && oa && by.rank === 'capo') { v2(w).deals = v2(w).deals.filter((q) => q !== d); strike(c, w.outfits[d.gang], oa, { capo: by.id, leash: 45 }); } } }
  if (b.key === 'place') { const v = w.venues.filter((q) => q.manager === on.id || his1.some((h) => h.id === q.manager)).sort((p, q) => (q.earned ?? 0) - (p.earned ?? 0))[0]; if (ok && v) { v.closedUntil = w.day + 21; const n = Math.max(era(w, 150), (v.earned ?? 0) * 0.8); by.wealth += n; on.wealth = Math.max(0, on.wealth - n); if (by.id === w.player.charId) (w.ledger ??= []).push({ day: w.day, line: `out of ${v.name}`, amount: Math.round(n) }); } }
  if (b.key === 'name') { const k = boss(w, ob); if (k && ok) remember(w, k.id, on.id, { kind: 'slight', act: 'heard_worse', w: 9 }); on.standing = Math.max(0, on.standing - (ok ? 3 : 0)); }
  if (b.key === 'man') { if (ok) beating(c, by, on); else beating(c, on, by); }
  if (b.key === 'loan' && ok) on.wealth *= 0.8;
  if (b.key === 'paper' && ok) { const v = w.venues.filter((q) => q.manager === on.id)[0]; if (v) v.closedUntil = w.day + 28; }
  if (b.key === 'witness') addHeat(ok ? on : by, 18);
  if (b.key === 'votes' && ok) on.standing = Math.max(0, on.standing - 2);
  const t = say(anew(c, `v2:blow:${b.key}:${ok}`, ok ? b.ok : b.bad), on); log(w, f, t); return t;
}
function end(c: Ctx, f: Feud, how: string, winner?: Person, loser?: Person) {
  const { w } = c; f.done = { d: w.day, how };
  if (winner && loser) { winner.standing = Math.min(100, winner.standing + 6); loser.standing = Math.max(0, loser.standing - 5); const o = w.outfits[winner.outfitId ?? -1], d = gangsOf(w, loser)[0]; if (d && o && winner.rank === 'capo' && winner.outfitId !== loser.outfitId) { v2(w).deals = v2(w).deals.filter((q) => q !== d); strike(c, w.outfits[d.gang], o, { capo: winner.id, leash: 50 }); } else if (d && winner.rank === 'capo') d.capo = winner.id; remember(w, loser.id, winner.id, { kind: 'humiliation', act: 'lost_war', w: 10 }); }
  log(w, f, how);
}
function weekly(c: Ctx) {
  const { w, rng } = c, v = v2(w), pid = w.player.charId;
  for (const f of v.feuds.filter((x) => !x.done)) {
    const A = w.people[f.a], B = w.people[f.b];
    if (f.kind === 'proxy') { proxy(c, f); continue; }
    if (!isAlive(A) || !isAlive(B) || A.outfitId === null || B.outfitId === null) { end(c, f, 'One of them is not there to have it any more.'); continue; }
    if (f.next > w.day) continue;
    f.next = w.day + rng.int(9, 16); f.patience = lim(f.patience + 1);
    if (atWar(w, A.outfitId, B.outfitId)) { end(c, f, 'It is everybody\'s war now.'); continue; }
    const yours = !w.player.auto && (f.a === pid || f.b === pid);
    const by = yours ? other(w, f) : rng.chance(0.5) ? A : B, on = by === A ? B : A;
    if (!free(w, by)) continue;
    const set = BLOWS.filter((b) => b.side === (officeMan(by) ? 'office' : 'street')), b = rng.weighted(set, (x) => (x.key === 'man' ? (has(by, 'hotblooded') || has(by, 'cruel') ? 0.6 : 0.12) : x.key === 'witness' ? 0.4 : 1))!;
    if (yours) { land(c, f, by, on, b); const l = say(rng.pick(THEIR_LINES), by); f.log[f.log.length - 1].t = l; if (Math.abs(f.score) < 60 && !w.pending.length && rng.chance(0.4)) tell(c, `${by.last} has answered`, `${l} ${f.patience < 40 ? 'Somebody has seen the two bosses having lunch.' : ''}`); }
    else land(c, f, by, on, b);
    if (f.patience <= 0) { if (yours) raise(c, 'v2_patience', { f: f.id }); else { const wn = f.score > 0 ? A : B; end(c, f, 'The bosses sat the two of them down like boys.', wn, wn === A ? B : A); } }
    else if (Math.abs(f.score) >= 75) { const wn = f.score > 0 ? A : B, ls = wn === A ? B : A; if (yours) raise(c, 'v2_yield', { f: f.id, won: wn.id === pid ? 1 : 0 }); else end(c, f, `${nm(ls)} gave way.`, wn, ls); }
    // a hard man in a losing war goes too far
    else if (!yours && (has(by, 'cruel') || has(by, 'vindictive')) && rng.chance(0.015)) murder(c, by, on, { reason: f.over, place: 'outside his own house' });
  }
  v.feuds = v.feuds.filter((f) => !f.done || w.day - f.done.d < 900);
  // new ones, out of old grudges
  if (rng.chance(0.2)) {
    const pool = orgs(w, 1).flatMap((o) => members(w, o).filter((p) => p.rank === 'capo' && free(w, p))); const a = rng.pick(pool);
    const b = a && rng.weighted(pool.filter((p) => p.id !== a.id && !(p.id === pid && w.player.auto)), (p) => Math.max(0.05, -loyalty(w, a.id, p.id) / 30 + (p.outfitId !== a.outfitId ? (w.outfits[a.outfitId!].grudges?.[p.outfitId!] ?? 0) / 20 : 0) + (p.hood === a.hood ? 0.5 : 0)));
    if (a && b && a.id !== pid && feudsOf(w, a.id).length < 1 && feudsOf(w, b.id).length < 2 && !atWar(w, a.outfitId!, b.outfitId!)) { const f = startFeud(c, a, b); if (f && b.id === pid) { teach(c, 'mywars', 'Your own war', 'This is between you and him. Hit his associates, his gangs and his places, and it stays between you and him. Hurt a made man, and the bosses will want a word. Kill one without asking, and there is a table within days, and your boss has to answer for you. You\'ll find it all under My Wars.'); tell(c, `${b.id === pid ? nm(a) : nm(b)} has a grievance`, `${nm(a)}, ${rankPhrase(w, a)}, says that it's about ${f.over}. ${He(a)} has said so to a good many people, and has not said it to you.`); } }
  }
  killings(c);
}

// ------------------------------------------------------------------ proxy wars

const HELP = { money: { trace: 6, w: 1.2, price: 150 }, guns: { trace: 12, w: 1.45, price: 260 }, men: { trace: 22, w: 1.8, price: 60 } } as const;
function proxy(c: Ctx, f: Feud) {
  const { w, rng } = c, a = w.outfits[f.ao], b = w.outfits[f.bo]; if (!a || !b || a.dissolved || b.dissolved) { f.done = { d: w.day, how: 'One of the gangs is not there any more.' }; return; }
  if (f.next > w.day) return; f.next = w.day + rng.int(12, 20); f.round++;
  const mult = (h: number | undefined) => 1 + (h ?? 0) / 40; const won = rng.chance(0.5 + lim((mult(f.helped) - 1) * 0.3, 0, 0.3)) ? clash(c, a, b, orgOf(w, a).hood) : clash(c, b, a, orgOf(w, b).hood);
  if (won) { f.score = lim(f.score + (won === a ? 18 : -18), -100, 100); log(w, f, `${cap(won.name)} had the better of it this time.`); }
  f.helped = Math.max(0, (f.helped ?? 0) - 6);
  if ((f.traced ?? 0) > 45 && rng.chance((f.traced ?? 0) / 300)) { const A = P(w, f.a), B = P(w, f.b), oa = A && w.outfits[A.outfitId ?? -1], ob = B && w.outfits[B.outfitId ?? -1]; f.done = { d: w.day, how: 'Everybody knows whose war it was.' }; if (oa && ob && oa !== ob) { (ob.grudges ??= {})[oa.id] = (ob.grudges[oa.id] ?? 0) + 22; if (A!.id === w.player.charId || B!.id === w.player.charId) tell(c, 'They have found out whose war it is', `Somebody left a crate with your grocer's name on it at the scene. ${cap(ob.name)} know now, and they're being very quiet about it.`); } return; }
  if (Math.abs(f.score) >= 70 || monthsSince(w, f.since) > 14) { f.done = { d: w.day, how: Math.abs(f.score) >= 70 ? `${cap((f.score > 0 ? a : b).name)} won it.` : 'It ran out of boys.' }; if (Math.abs(f.score) >= 70) known(w, f.score > 0 ? a : b, 5, 6); }
}

// ------------------------------------------------------------------ a made man is dead

const madeMan = (p: Person) => has(p, 'made') || ['capo', 'underboss', 'consigliere', 'boss'].includes(p.rank);
/** Within days, somebody has to answer. Each community has its own way of asking. */
function killings(c: Ctx) {
  const { w, rng } = c, v = v2(w), from = v.seenDeeds ?? w.day - 7; v.seenDeeds = w.day;
  for (const d of w.deeds) {
    if (d.act !== 'murder' || d.day < from || d.day >= w.day) continue;
    const by = w.people[d.actor], dead = w.people[d.target]; if (!by || !dead || by.outfitId === null || dead.outfitId === null || !madeMan(dead)) continue;
    const oa = w.outfits[by.outfitId], ob = w.outfits[dead.outfitId]; if (!oa || !ob || oa === ob || ob.dissolved || oa.dissolved || ob.small || oa.small || atWar(w, oa.id, ob.id)) continue;
    const seen = d.public || d.witnesses.length > 0 || rng.chance(0.4); if (!seen) { if (mine(w) === ob) tell(c, 'Nobody knows who', `${nm(dead)} is dead and nobody saw it. Six people have told you that they didn't see it, and named a different man each.`); continue; }
    v.killings.push({ by: by.id, dead: dead.id, from: oa.id, to: ob.id, day: w.day, due: w.day + rng.int(3, 6) });
  }
  for (const k of v.killings.filter((x) => !x.answer && x.due <= w.day)) answer(c, k);
  v.killings = v.killings.slice(-20);
}
function answer(c: Ctx, k: Killing) {
  const { w, rng } = c, a = w.outfits[k.from], b = w.outfits[k.to], by = w.people[k.by], ba = boss(w, a), bb = boss(w, b); if (!a || !b || a.dissolved || b.dissolved || !ba || !bb) { k.answer = 'lapsed'; return; }
  if (hands(w, a)) { k.answer = 'asked'; raise(c, 'v2_answer', { i: v2(w).killings.indexOf(k), by: k.by, dead: k.dead, to: k.to }, true); return; }
  const style = COMMUNITIES[communityOf(b.heritage)].blood, strong = members(w, a).length - members(w, b).length;
  const how = style === 'tonight' && rng.chance(0.6) ? 'war' : rng.weighted(['give', 'pay', 'deny', 'stand'] as const, (x) => ({ give: isAlive(by) && by.id !== ba.id ? 1.2 - loyalty(w, ba.id, by.id) / 60 + (by.rank === 'soldier' ? 0.6 : 0) : 0, pay: 1.3 + (style === 'price' ? 1.4 : 0), deny: 0.8, stand: 0.25 + Math.max(0, strong) / 30 })[x])!;
  apply(c, k, how === 'war' ? 'stand' : how);
}
function apply(c: Ctx, k: Killing, how: 'give' | 'pay' | 'deny' | 'stand') {
  const { w, rng } = c, a = w.outfits[k.from], b = w.outfits[k.to], by = w.people[k.by], dead = w.people[k.dead], bb = boss(w, b), ba = boss(w, a); k.answer = how;
  const g = (n: number) => { (b.grudges ??= {})[a.id] = Math.max(0, (b.grudges[a.id] ?? 0) + n); };
  if (how === 'give') { g(-40); if (isAlive(by) && by.id !== w.player.charId) { const x = members(w, b).find((p) => p.rank === 'soldier' && free(w, p)); if (x) murder(c, x, by, { reason: 'he was given up at a table', sanctioned: true, place: 'in the back of a car, sitting between two friends' }); for (const p of members(w, a)) if (p.capo === by.id || p.capo === by.capo) remember(w, p.id, ba!.id, { kind: 'betrayal', act: 'v2_gave_up', w: 9 }); } else if (isAlive(by)) by.hiding = w.day + 200; note(w, `${cap(a.name)} gave up ${nm(by)} for ${nm(dead)}. There was no war. Nobody at ${a.name} has sat with their back to ${ba ? nm(ba) : 'the boss'} since.`, [by, dead], 4, true, `${cap(a.name)} gives up ${nm(by)}`); }
  else if (how === 'pay') { const n = Math.min(Math.max(0, a.cash) * 0.5, era(w, 9000)), v = venuesOf(w, a).filter((q) => q.tier >= 1).sort((p, q) => p.tier - q.tier)[0]; a.cash -= n; b.cash += n; g(-22); if (v && venuesOf(w, a).length > 5) { v.owner = b.id; v.manager = undefined; v.since = w.day; } note(w, `${cap(a.name)} paid for ${nm(dead)}: ${$(n)}${v ? ` and ${v.name}` : ''}. The widow was sent some of it.`, [dead], 3, true, `${cap(a.name)} pays for ${nm(dead)}`); }
  else if (how === 'deny') { // the wrong man may be blamed for it
    const third = rng.pick(orgs(w, 1).filter((o) => o !== a && o !== b)); if (third && rng.chance(0.45)) { (b.grudges ??= {})[third.id] = (b.grudges[third.id] ?? 0) + 40; g(-30); note(w, `${cap(a.name)} swore on a child that it was not them who killed ${nm(dead)}. ${cap(b.name)} have started looking at ${third.name}.`, [dead], 3, true, `${cap(a.name)} swears that it was somebody else`); } else { g(24); if (rng.chance(0.4)) declareWar(c, b, a, `${nm(dead)}, and a lie about it`); } }
  else { g(30); if (!atWar(w, a.id, b.id)) declareWar(c, b, a, nm(dead)); }
  if (bb && ba) remember(w, bb.id, ba.id, { kind: how === 'give' || how === 'pay' ? 'esteem' : 'slight', act: how === 'give' ? 'settled_it' : how === 'pay' ? 'blood_price' : 'lied_to', w: 10 });
  if (how === 'deny') call(c, communityOf(b.heritage), 'killing', b, a, 10);
  // the man who did it, when it is you and you are not the boss
  if (by.id === w.player.charId && !leads(w, a) && !w.player.auto) raise(c, 'v2_mine', { how, dead: k.dead, to: k.to }, true);
}

function wire() {
  registerSpecs({
    v2_answer: {
      title: () => 'They want an answer tonight',
      text: (c, x) => { const w = c.w, b = w.outfits[Number(x.to)], by = w.people[Number(x.by)], dead = w.people[Number(x.dead)], you = by.id === w.player.charId; return `Three cars, nobody shouting. ${cap(b.name)} have come to ask about ${nm(dead)}, who was made, and whom nobody was given leave to touch. ${you ? 'They think that it was you. It was you.' : `They say that it was ${nm(by)}, and they have brought the button from ${his(by)} coat.`} ${COMMUNITIES[communityOf(b.heritage)].custom} Their man has put ${his(by!)} hat on the table, crown down. He says that it can go home with something in it.`; },
      options: (c, x) => { const w = c.w, by = w.people[Number(x.by)], n = Math.min(Math.max(0, mine(w)?.cash ?? 0) * 0.5, era(w, 9000)); return [...(by.id !== w.player.charId ? [opt('give', `Give them ${nm(by)}`, 'It ends there. Everybody who ever worked for you will know that you did it.')] : []), opt('pay', `Pay: ${$(n)}, and a place of theirs to choose`, 'Expensive, and it is over, mostly.'), opt('deny', '"It wasn\'t us."', 'Somebody else may be blamed for it. Or they may find out that you lied, too.'), opt('stand', '"He\'s ours, and he stays ours."', 'Your own people will love you. It is a war.')]; },
      auto: () => 'pay',
      resolve: (c, x, k) => { const kl = v2(c.w).killings.find((q) => q.by === Number(x.by) && q.dead === Number(x.dead)); if (!kl) return; apply(c, kl, k as 'give'); const by = c.w.people[Number(x.by)]; return { give: `You did not say ${his(by)} name. You looked at the door that ${he(by)} was behind. ${nm(by)} came out when ${he(by)} was called, and asked if ${he(by)} should bring a coat.`, pay: 'They counted it on the billiard table. The man picked up his hat, and it was heavier.', deny: 'You swore. He looked at you for a long time, and then he looked round the room at everybody else.', stand: `${He(by)} picked up ${his(by)} hat and put it on. "I said that to my wife," ${he(by)} said. "I said, he'll say that." ${nm(by)} hasn't been able to speak since.` }[k]; },
    },
    v2_mine: {
      title: () => 'You were the one who did it',
      text: (c, x) => { const w = c.w, ba = boss(w, mine(w)), d = w.people[Number(x.dead)], how = String(x.how); return `${ba ? nm(ba) : 'Your boss'} was three hours in a room with them about ${nm(d)}. ${{ give: `Then ${ba ? he(ba) : 'he'} came out and could not look at you. A friend of yours who was holding the coats says that you have been given to them, and that you have until it gets dark.`, pay: `It has been paid for. It cost more than you will earn in ten years, and ${ba ? he(ba) : 'he'} told you the figure twice.`, deny: `${ba ? He(ba) : 'He'} swore to them that it was not you. Now ${ba ? he(ba) : 'he'} wants you to swear it to ${ba ? him(ba) : 'him'}.`, stand: `${ba ? He(ba) : 'He'} told them that you're ours. It is a war, and it has your name on it.` }[how]}`; },
      options: (_c, x) => (String(x.how) === 'give' ? [opt('run', 'Out of the back, now, with what you\'re wearing', 'You lose everything that is not in your pockets, and you live.'), opt('stay', 'Finish your coffee, and go with them', 'Sometimes a man who does not run is let off with less.')] : [opt('own', '"I\'d do it again."', 'Some will love it.'), opt('sorry', '"I\'ll make it good."', 'You owe him, and you both know how much.')]),
      auto: (_c, x) => (String(x.how) === 'give' ? 'run' : 'sorry'),
      resolve: (c, x, k) => { const { w, rng } = c, p = me(w), o = mine(w), ba = boss(w, o); if (k === 'run') { p.hiding = w.day + 300; p.outfitId = null; p.rank = 'none'; p.capo = undefined; p.wealth *= 0.35; for (const v of w.venues) if (v.manager === p.id) v.manager = undefined; return 'You went over two walls and through somebody\'s kitchen. There was a woman there making soup, and she pointed at the other door with the spoon.'; } if (k === 'stay') { if (rng.chance(0.55 + skill(p, 'nerve') / 60)) { p.health = Math.max(15, p.health - 45); p.standing = Math.min(100, p.standing + 6); return 'They took you to a garage. Their boss had a chair brought. He said that he had expected to have to look for you. It was both hands and a knee, in the end, and he sent his own doctor.'; } murder(c, members(w, w.outfits[Number(x.to)]).find((q) => free(w, q)) ?? p, p, { reason: 'he was given up at a table', sanctioned: true }); return 'It was a nice car. You sat in the middle.'; } if (k === 'own') { known(w, o, 2, 3); p.standing = Math.min(100, p.standing + 3); if (ba) remember(w, ba.id, p.id, { kind: 'slight', act: 'answered_back', w: 8 }); return 'He shut his eyes. Two of the younger ones outside the door had heard it, though, and it was all round the club by night.'; } if (ba) remember(w, p.id, ba.id, { kind: 'debt', act: 'stood_by_me', w: 20 }); return '"Yes," he said. "You will."'; },
    },
    v2_patience: {
      title: () => 'The two of you have been sent for',
      text: (c, x) => { const w = c.w, f = v2(w).feuds.find((q) => q.id === Number(x.f)), p = f && other(w, f), b = boss(w, mine(w)); return `${b ? nm(b) : 'Your boss'} has had enough. ${f && f.ao !== f.bo ? 'So has the other one. They are sitting side by side, which you had not seen before' : `${b ? He(b) : 'He'} is sitting behind the desk with ${b ? his(b) : 'his'} coat on`}, and there are two chairs in front of them. ${p ? nm(p) : 'He'} is in one already. It began about ${f?.over ?? 'something'}, and nobody in the room can say how that turned into this.`; },
      options: () => [opt('shake', 'Shake his hand', 'It is over. Whoever was ahead stays ahead.'), opt('case', '"May I say something?"', 'If your boss likes you, you may come out of it with something in your hand.'), opt('no', 'Leave your hands in your pockets', 'It isn\'t over. It just is not allowed any more.')], auto: () => 'shake',
      resolve: (c, x, k) => { const { w, rng } = c, f = v2(w).feuds.find((q) => q.id === Number(x.f)); if (!f) return; const p = me(w), q = other(w, f), b = boss(w, mine(w)), ahead = f.score * cent(w, f); if (k === 'no') { f.patience = 25; if (b) remember(w, b.id, p.id, { kind: 'slight', act: 'refused_orders', w: 14 }); p.standing = Math.max(0, p.standing - 6); return 'Nobody said anything. A clock was going. You were told that you could go, and you noticed that he was not told that he could.'; } if (k === 'case' && b && rng.chance(lim(0.35 + loyalty(w, b.id, p.id) / 150 + ahead / 300, 0.05, 0.9))) { end(c, f, 'It was settled in your favour.', p, q); return 'You talked for four minutes, and you were fair to him, which surprised everybody. It was settled your way. He shook hands like a man posting a letter.'; } end(c, f, 'The bosses ended it.', ahead > 20 ? p : ahead < -20 ? q : undefined, ahead > 20 ? q : ahead < -20 ? p : undefined); return k === 'case' ? '"No," he said, before you had finished breathing in. So you shook hands.' : 'His hand was wet. So was yours. They made the two of you share a car home.'; },
    },
    v2_yield: {
      title: (_c, x) => (Number(x.won) ? 'He has had enough' : 'You have had enough'),
      text: (c, x) => { const f = v2(c.w).feuds.find((q) => q.id === Number(x.f)), p = f && other(c.w, f); return Number(x.won) ? `${p ? nm(p) : 'He'} has sent his brother to see you. The brother has a hat in his hands and a list. ${p ? He(p) : 'He'} will give up what it was about, and one of the gangs that pay him, and he'd be obliged if it could be kept quiet.` : `Your drivers have started coming to work by bus. ${p ? nm(p) : 'He'} has sent word that he will stop when you say that you have lost. He'd like you to say it to him, on the corner, at noon.`; },
      options: (_c, x) => (Number(x.won) ? [opt('take', 'Take it, and shake the brother\'s hand', 'You win. He remembers.'), opt('easy', 'Take half, and send him a bottle', 'You win less, and he is not your enemy.'), opt('on', '"Not yet."', 'You could finish him. The bosses have stopped smiling.')] : [opt('say', 'Go to the corner at noon', 'It costs you a gang, and some skin.'), opt('on', 'Go on', 'You have a few men left.')]), auto: (_c, x) => (Number(x.won) ? 'take' : 'say'),
      resolve: (c, x, k) => { const { w } = c, f = v2(w).feuds.find((q) => q.id === Number(x.f)); if (!f) return; const p = me(w), q = other(w, f); if (k === 'on') { f.score *= 0.7; f.patience = Math.min(f.patience, 22); return Number(x.won) ? 'The brother put his hat on. "He said you\'d say that," he said, "and he said to say he\'s sorry in advance."' : 'You sent the message back with the corner of it torn off. It\'s an old way of saying no, and you had to explain it to the boy.'; } if (k === 'easy') { end(c, f, 'You let him keep half.'); p.standing = Math.min(100, p.standing + 4); remember(w, q.id, p.id, { kind: 'esteem', act: 'showed_mercy', w: 18 }); return 'He sent the bottle back with a better one. You\'ve got two, now, and he has asked after your mother.'; } end(c, f, Number(x.won) ? 'He gave way.' : 'You gave way.', Number(x.won) ? p : q, Number(x.won) ? q : p); return Number(x.won) ? 'The gang came over on the Saturday, a bit shy. One of them had already learnt how you take your coffee.' : 'You said it. There were about forty people there who had just happened to be passing. He was decent about it, and that is what you can\'t get out of your teeth.'; },
    },
  });
}

// ------------------------------------------------------------------ the page

const F = (z: Z, t: number) => z.v.feuds.find((f) => f.id === t && !f.done);
const inIt = (z: Z, t: number) => { const f = F(z, t); return f && f.kind !== 'proxy' && (f.a === z.me.id || f.b === z.me.id) ? f : undefined; };
acts('mw', Object.fromEntries(BLOWS.map((b) => [b.key, { label: b.label, hint: b.hint, hours: b.hours, hard: b.hard, price: b.price ? (z: Z) => era(z.w, b.price!) : undefined, can: (z: Z, t: number) => { const f = inIt(z, t); return !f || (b.side === 'office') !== (officeMan(z.me) || f.kind === 'office') ? '' : (f.struck ?? 0) > z.w.day ? 'Your people need a few days.' : !free(z.w, other(z.w, f)) && b.key === 'man' ? 'He is not to be found.' : undefined; }, odds: (z: Z, t: number) => { const f = inIt(z, t)!; return chanceOf(z.w, z.me, other(z.w, f), b); }, run: (z: Z, t: number) => { const f = inIt(z, t)!; f.struck = z.w.day + 5; const r = land(z.c, f, z.me, other(z.w, f), b); return f.patience < 35 && f.patience > 0 ? `${r} Your boss has stopped asking you to sit near him.` : r; } }])));
acts('mw', {
  start: { label: 'Start a war of your own', hint: 'You and one other man. Pick him, and be sure what it is about.', hours: 1, hard: true, can: (z) => (!ownWars(z.w, z.me) ? '' : feudsOf(z.w, z.me.id).length >= 2 ? 'You have two already.' : undefined), subs: (z) => orgs(z.w, 1).flatMap((o) => members(z.w, o).filter((p) => p.id !== z.me.id && (p.rank === 'capo' || (z.me.rank === 'consigliere' && p.rank === 'consigliere')) && !feudsOf(z.w, z.me.id).some((f) => f.a === p.id || f.b === p.id) && !(z.o && atWar(z.w, z.o.id, o.id)))).map((p) => ({ p, n: -loyalty(z.w, z.me.id, p.id) + (p.outfitId === z.me.outfitId ? 0 : 10) + (p.hood === z.me.hood ? 20 : 0) })).sort((a, b) => b.n - a.n).slice(0, 12).map(({ p }) => ({ key: String(p.id), label: nm(p), hint: `${cap(z.w.outfits[p.outfitId!].name)}${p.outfitId === z.me.outfitId ? '. One of your own, which the boss will like even less' : ''}. ${crewMen(z.w, p.id).length} men, ${gangsOf(z.w, p).length} gangs behind him.` })), run: (z, _t, a) => { const p = z.w.people[Number(a)]; startFeud(z.c, z.me, p); remember(z.w, p.id, z.me.id, { kind: 'slight', act: 'fell_out', w: 10 }); return `It is about ${feudsOf(z.w, z.me.id).pop()?.over ?? 'something'}, if anybody asks. He was told at breakfast, and he finished his breakfast.`; } },
  kill: { label: 'Have him killed', hint: 'Nobody has said that you may. If he is made there will be a table within days, and your boss has to answer for you.', hours: 4, hard: true, can: (z, t) => { const f = inIt(z, t); return !f ? '' : !free(z.w, other(z.w, f)) ? 'He is not to be found.' : undefined; }, odds: (z, t) => lim(0.4 + (skill(z.me, 'nerve') + skill(z.me, 'cunning') - 20) * 0.018, 0.1, 0.85), run: (z, t) => { const f = inIt(z, t)!, p = other(z.w, f); if (z.rng.chance(lim(0.4 + (skill(z.me, 'nerve') + skill(z.me, 'cunning') - 20) * 0.018, 0.1, 0.85))) { murder(z.c, z.me, p, { reason: f.over, place: 'between his car and his door' }); end(z.c, f, `${nm(p)} is dead.`); return `It was a Tuesday, and raining. He said your first name. It'll be known by morning that he is dead, and by the end of the week they will want to know who asked for it.`; } f.patience = 5; remember(z.w, p.id, z.me.id, { kind: 'wound', act: 'tried_to_kill', w: 45 }); addHeat(z.me, 12); return 'The car door was between you. He went under the car, and there was a tram, and people. He knows who it was, because you are the only one it could have been.'; } },
  peace: { label: 'Send somebody to talk to him', hint: 'If he is losing he will listen. If he is winning he will enjoy it.', hours: 1, can: (z, t) => (inIt(z, t) ? undefined : ''), odds: (z, t) => { const f = inIt(z, t)!; return lim(0.35 + f.score * cent(z.w, f) / 130, 0.05, 0.9); }, run: (z, t) => { const f = inIt(z, t)!, q = other(z.w, f); if (z.rng.chance(lim(0.35 + f.score * cent(z.w, f) / 130, 0.05, 0.9))) { end(z.c, f, 'You sat in his cousin\'s kitchen and ended it.'); return 'It took one evening in his cousin\'s kitchen. Neither of you said sorry. Both of you said that it had been the drivers.'; } return `${nm(q)} listened to the message. Then ${he(q)} asked the boy to say it again, more slowly, for ${his(q)} friends.`; } },
  money: { label: 'Send your side some money', hint: 'It helps, and money is hard to follow.', price: (z) => era(z.w, HELP.money.price), can: (z, t) => help(z, t), run: (z, t) => aid(z, t, 'money') },
  guns: { label: 'Send your side some guns', hint: 'It helps more. Somebody will wonder where boys got them.', price: (z) => era(z.w, HELP.guns.price), can: (z, t) => help(z, t), run: (z, t) => aid(z, t, 'guns') },
  lend: { label: 'Send a few of your own men', hint: 'It wins fights. Your men have faces, and people know them.', price: (z) => era(z.w, HELP.men.price), hard: true, can: (z, t) => help(z, t) ?? (crewMen(z.w, z.me.id).length ? undefined : 'You have nobody to send.'), run: (z, t) => aid(z, t, 'men') },
  stop: { label: 'Tell them to stop', hint: 'They will, if they still think that you are worth listening to.', can: (z, t) => help(z, t), run: (z, t) => { const f = F(z, t)!; f.done = { d: z.w.day, how: 'You told them to stop.' }; const d = z.v.deals.find((x) => x.gang === gangOf(z, f)); if (d) d.leash = lim(d.leash - 6); return 'They stopped. One of them had a new hat for it and everything.'; } },
  cut: { label: 'Let them go', hint: 'You never heard of them. They will remember that.', hard: true, can: (z, t) => help(z, t), run: (z, t) => { const f = F(z, t)!, g = gangOf(z, f); f.done = { d: z.w.day, how: 'You let them go.' }; z.v.deals = z.v.deals.filter((x) => !(x.gang === g && x.to === z.o?.id)); return '"Who?" you said. The boy who had brought the message stood there for some time.'; } },
});
const mineP = (z: Z, f: Feud): 'a' | 'b' | undefined => { for (const [s, g] of [['a', f.ao], ['b', f.bo]] as const) { const d = z.v.deals.find((x) => x.gang === g && x.to === z.o?.id); if (d && (contact(z.w, d)?.id === z.me.id || leads(z.w, z.o))) return s; } return undefined; };
const gangOf = (z: Z, f: Feud) => (mineP(z, f) === 'a' ? f.ao : f.bo);
const help = (z: Z, t: number) => { const f = F(z, t); return f?.kind === 'proxy' && mineP(z, f) ? undefined : ''; };
function aid(z: Z, t: number, k: keyof typeof HELP): string { const f = F(z, t)!, s = mineP(z, f)!; f.helped = (f.helped ?? 0) + 14 * HELP[k].w; f.score = lim(f.score + (s === 'a' ? 8 : -8) * HELP[k].w, -100, 100); f.traced = (f.traced ?? 0) + HELP[k].trace; log(z.w, f, { money: 'Somebody gave the boys some money.', guns: 'The boys have better guns than boys should have.', men: 'There were four grown men among them that nobody knew.' }[k]); return { money: 'It went in a cake tin. They ate the cake too.', guns: 'A crate of oranges, and under the oranges something that was not oranges.', men: 'They went in old coats. One of them had to be told to take off his ring.' }[k]; }

export function mywarsView(z: Z) {
  const { w } = z, row = (f: Feud) => { const o = other(w, f), s = f.score * cent(w, f); return { id: f.id, who: o.id, outfit: w.outfits[o.outfitId ?? -1]?.name, own: f.ao === f.bo, over: f.over, months: Math.round(monthsSince(w, f.since)), score: Math.round(s), word: s > 45 ? 'He is losing, and he knows it' : s > 12 ? 'Yours, so far' : s > -12 ? 'Nobody is ahead' : s > -45 ? 'His, so far' : 'You are losing', patience: f.patience, patienceWord: f.patience > 70 ? 'The bosses have not looked up' : f.patience > 40 ? 'Your boss has asked about it, lightly' : f.patience > 15 ? 'The bosses have had lunch about it' : 'One more, and you will both be sent for', ours: { men: crewMen(w, z.me.id).length, gangs: gangsOf(w, z.me).length }, theirs: { men: crewMen(w, o.id).length, gangs: gangsOf(w, o).length }, log: f.log.slice(-7).reverse(), acts: offers(z, f.id, ...BLOWS.map((b) => `mw.${b.key}`), 'mw.kill', 'mw.peace') }; };
  return {
    has: ownWars(w, z.me), start: offers(z, 0, 'mw.start'), feuds: feudsOf(w, z.me.id).map(row),
    proxies: z.v.feuds.filter((f) => !f.done && f.kind === 'proxy' && mineP(z, f)).map((f) => { const s = mineP(z, f)!, g = w.outfits[s === 'a' ? f.ao : f.bo], e = w.outfits[s === 'a' ? f.bo : f.ao], ec = P(w, s === 'a' ? f.b : f.a); return { id: f.id, ours: g.name, theirs: e.name, ourId: g.id, theirId: e.id, behind: isAlive(ec) ? ec.id : undefined, over: f.over, score: Math.round(f.score * (s === 'a' ? 1 : -1)), trace: Math.min(100, f.traced ?? 0), traceWord: (f.traced ?? 0) > 60 ? 'It has your name all over it' : (f.traced ?? 0) > 30 ? 'People are wondering' : 'Nobody has thought of you', log: f.log.slice(-5).reverse(), acts: offers(z, f.id, 'mw.money', 'mw.guns', 'mw.lend', 'mw.stop', 'mw.cut') }; }),
    past: z.v.feuds.filter((f) => f.done && f.kind !== 'proxy' && (f.a === z.me.id || f.b === z.me.id)).slice(-6).reverse().map((f) => ({ who: other(w, f).id, over: f.over, how: f.done!.how, d: f.done!.d })),
    killings: z.v.killings.filter((k) => !k.answer && z.o && (k.from === z.o.id || k.to === z.o.id)).map((k) => ({ by: k.by, dead: k.dead, days: Math.max(0, k.due - w.day), ours: k.from === z.o!.id })),
    others: z.v.feuds.filter((f) => !f.done && f.kind !== 'proxy' && f.a !== z.me.id && f.b !== z.me.id && (f.ao === z.me.outfitId || f.bo === z.me.outfitId)).slice(0, 6).map((f) => ({ a: f.a, b: f.b, over: f.over })),
  };
}
export const mywars: Part = { key: 'mywars', wire, week: weekly, pages: { mywars: mywarsView } };
