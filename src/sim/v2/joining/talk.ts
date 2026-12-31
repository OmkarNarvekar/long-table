// A gang sits down with a bigger outfit and bargains over what it goes in as. He puts his terms, the man across the table says yes or
// makes an offer of his own, and it goes on until somebody shakes hands or the patience runs out. The sums are in worth.ts.
import { makeMan } from '../../family';
import { step } from '../../career';
import { bumpGen, loyalty, remember } from '../../world';
import { He, he, him, his, nm } from '../../text';
import { bringIn, contact, dealOf, drop, strike, under } from '../affiliates';
import { high } from '../high/kit';
import { gameOf } from '../small';
import { anew, boss, cap, has, isAlive, leads, lim, me, members, mine, orgOf, P, pay, skill, v2, venuesOf, $, type Ctx, type Outfit, type Person, type World } from '../kit';
import { ARGS, ENDS, FAR, LEFT, LUNCH, NEAR, OPENS, SOFT, TAKEN, YES } from './data/lines';
import type { ArgKey, JoiningV2, Line, Terms } from './types';
import { asks, fit, friendIn, isMade, limitOf, ready, softOf, speaker, SWING, trimmed } from './worth';

export const joiningOf = (w: World): JoiningV2 | undefined => w.v2?.joining;
/** Everybody that it's between, or nothing if one of them has gone. */
export function sides(w: World) { const j = joiningOf(w), o = mine(w), to = j && w.outfits[j.to], who = j && P(w, j.who); return j && o && to && !to.dissolved && isAlive(who) && leads(w, o) && o !== to ? { j, o, to, who } : undefined; }
export const words = (t: string, p: Person, to?: Outfit, f?: Person) => { const s = t.replace(/\{n\}/g, nm(p)).replace(/\{He\}/g, He(p)).replace(/\{he\}/g, he(p)).replace(/\{him\}/g, him(p)).replace(/\{his\}/g, his(p)).replace(/\{x\}/g, to?.name ?? '').replace(/\{f\}/g, f ? nm(f) : '').replace(/\{fhe\}/g, f ? he(f) : ''); return cap(s); };
const talk = (c: Ctx, j: JoiningV2, by: Line['by'], key: string, lines: readonly string[], good?: boolean, f?: Person) => { const who = c.w.people[j.who]; j.log.push({ by, t: words(anew(c, `v2:join:${key}`, lines), who, c.w.outfits[j.to], f), good }); };

export function sitDown(c: Ctx, to: Outfit, via: JoiningV2['via'], who = speaker(c.w, to)): boolean {
  const { w, rng } = c, o = mine(w), p = me(w); if (!o || !leads(w, o) || !who || joiningOf(w)) return false;
  const j: JoiningV2 = {
    to: to.id, who: who.id, via, since: w.day, stage: 'talking', round: 0, said: 0, luck: rng.int(-SWING, SWING), soft: softOf(w, to, who), used: [], log: [],
    mood: Math.round(lim(50 + skill(p, 'presence') * 1.2 + loyalty(w, who.id, p.id) * 0.15 + (via === 'lunch' ? 12 : 0) - (has(who, 'proud') ? 8 : 0) - (has(who, 'hotblooded') ? 8 : 0) + (has(who, 'just') ? 8 : 0), 25, 95)),
  };
  v2(w).joining = j; talk(c, j, 'room', via, via === 'lunch' ? LUNCH : OPENS); bumpGen(w);
  return true;
}
const sour = (c: Ctx, j: JoiningV2, n: number) => { j.mood = Math.round(lim(j.mood - n)); if (j.mood <= 0) stop(c, true); };

/** What can be said for them now, and why not if not. */
export function argument(w: World, k: ArgKey): { off?: string; f?: Person; p?: number } | undefined {
  const s = sides(w); if (!s || s.j.stage !== 'talking') return undefined; const { j, o, to, who } = s, p = me(w), used = j.used.includes(k) ? 'You\'ve said that.' : undefined;
  if (k === 'friend') { const f = friendIn(w, to, who.id); return f || used ? { off: used, f } : undefined; }
  if (k === 'men') { const ms = members(w, o).filter((q) => q.id !== p.id); return ms.length ? { off: used, p: lim(0.25 + skill(p, 'nerve') * 0.025 + ms.reduce((n, q) => n + q.standing, 0) / ms.length / 90, 0.1, 0.9) } : undefined; }
  if (k === 'other') { const d = dealOf(w, o.id), true1 = (d && d.to !== to.id) || (gameOf(w).invited && gameOf(w).invited!.from !== to.id); return { off: used, p: lim(0.12 + skill(p, 'cunning') * 0.025 + (true1 ? 0.35 : 0), 0.05, 0.92) }; }
  return { off: used };
}
export function argue(c: Ctx, k: ArgKey) {
  const { w, rng } = c, a = argument(w, k), s = sides(w); if (!a || a.off || !s) return; const { j } = s; j.used.push(k);
  if (k === 'ask') { j.knows = true; talk(c, j, 'him', `soft:${j.soft}`, SOFT[j.soft].said); sour(c, j, 5); return; }
  if (k === 'quiet') { j.mood = Math.round(lim(j.mood + 16)); talk(c, j, 'room', k, ARGS[k].yes, true); return; }
  if (k === 'friend') { j.said += 6; talk(c, j, 'room', k, ARGS[k].yes, true, a.f); remember(w, me(w).id, a.f!.id, { kind: 'debt', act: 'vouched', w: 14 }); return; }
  const well = rng.chance(a.p!); talk(c, j, 'him', `${k}:${well}`, well ? ARGS[k].yes : ARGS[k].no, well);
  if (well) j.said += k === 'other' ? 8 : 6; else sour(c, j, k === 'other' ? 24 : 12);
}

/** He puts his terms. They're taken, or answered. */
export function put(c: Ctx, wanted: Partial<Terms>) {
  const s = sides(c.w); if (!s || s.j.stage !== 'talking') return; const { w } = c, { j, o, to, who } = s;
  const t = fit(w, o, to, wanted), cost = asks(w, o, to, j.soft, t), most = limitOf(w, o, to, j), over = cost - most, came = j.last ? asks(w, o, to, j.soft, j.last) - cost : 0;
  j.round++; j.last = t;
  if (over <= 0) { talk(c, j, 'him', 'yes', YES, true); seal(c, t); return; }
  // each time he comes nearer to what he could live with, and never goes back on what he has said
  const next = trimmed(w, o, to, j.soft, t, most - Math.max(0, 9 - j.round * 3));
  if (!j.his || asks(w, o, to, j.soft, next) > asks(w, o, to, j.soft, j.his)) j.his = next;
  talk(c, j, 'him', over < 9 ? 'near' : 'far', over < 9 ? NEAR : FAR, false);
  sour(c, j, Math.max(6, 11 + Math.min(26, over * 0.9) - (came >= 3 ? 7 : 0) + (has(who, 'proud') ? 4 : 0)));
}
export function take(c: Ctx) { const s = sides(c.w); if (!s || s.j.stage !== 'talking' || !s.j.his) return; talk(c, s.j, 'you', 'taken', TAKEN, true); seal(c, fit(c.w, s.o, s.to, s.j.his)); }

/** Nobody shook hands. If it was the other side that got up, it's a long time before they'll sit down again. */
export function stop(c: Ctx, theirs = false) {
  const { w } = c, j = joiningOf(w); if (!j || j.stage !== 'talking') return; const to = w.outfits[j.to], o = mine(w);
  (v2(w).tried ??= {})[j.to] = w.day + (theirs ? 300 : 120); j.stage = 'over'; j.his = undefined;
  if (isAlive(P(w, j.who))) talk(c, j, 'room', theirs ? 'ends' : 'left', theirs ? ENDS : LEFT, !theirs);
  if (o && to && theirs) (to.grudges ??= {})[o.id] = (to.grudges[o.id] ?? 0) + 3;
  // the man he pays now hears where he has been
  const d = o && dealOf(w, o.id), k = d && d.to !== j.to ? contact(w, d) : undefined;
  if (d && k && c.rng.chance(0.4)) { d.leash = lim(d.leash - 12); j.log.push({ by: 'room', t: `${nm(k)} knew where you'd been before you got home.`, good: false }); }
}
export const shut = (w: World) => { const j = joiningOf(w); if (j && j.stage !== 'talking') { delete v2(w).joining; bumpGen(w); } };

const NUMBER = ['none', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];
const many = (n: number, one: string, more: string) => `${cap(NUMBER[n] ?? String(n))} ${n === 1 ? one : more}`;
/** It's agreed, so it happens: the gang ends, and everybody in it is somewhere on somebody else's ladder. */
function seal(c: Ctx, t: Terms) {
  const { w, rng } = c, s = sides(w)!, { j, o, to, who } = s, p = me(w), head = boss(w, to) ?? who, was = o.name;
  const men = members(w, o).filter((q) => q.id !== p.id), sworn = men.filter((q) => isMade(w, q)), fresh = ready(w, o, to).slice(0, t.made), mine1 = isMade(w, p);
  const old = dealOf(w, o.id), left = old && old.to !== to.id ? { to: w.outfits[old.to], k: contact(w, old) } : undefined;
  const places = venuesOf(w, o).sort((a, b) => (b.earned ?? 0) - (a.earned ?? 0) || a.id - b.id).map((v) => ({ v, had: { ...v } })), gangs = under(w, o).map((d) => ({ ...d })), box = Math.round(Math.max(0, o.cash) * (1 - t.box / 100));
  if (box) { o.cash -= box; pay(w, box, `your share of what ${was} had`); }
  if (old) drop(w, old);
  // the base game deals out jobs and letters as it folds one outfit into another. None of that is news to somebody who is sitting here agreeing to it
  const auto = w.player.auto; w.player.auto = true;
  try { bringIn(c, o, to, who.rank === 'capo' ? who : undefined, t.years); } finally { w.player.auto = auto; }

  if (t.place !== 'associate' && !mine1) makeMan(c, to, p, head);
  for (const q of fresh) makeMan(c, to, q, head);
  if (to.kind === 'family') for (const q of [...(t.place === 'associate' ? [] : [p]), ...fresh, ...sworn]) if (!has(q, 'made')) q.traits.push('made');
  p.rank = t.place; p.joined = w.day; p.standing = Math.max(p.standing, { associate: 8, soldier: 22, capo: 38 }[t.place]); p.sponsor = t.place === 'associate' ? who.id : undefined;
  const capos = members(w, to).filter((q) => q.rank === 'capo' && q.id !== p.id), over = who.rank === 'capo' ? who : capos.find((q) => q.id === p.capo) ?? capos[0];
  p.capo = t.place === 'capo' ? undefined : over?.id;
  if (t.place === 'capo') { step(w, p, 'up', `capo of ${to.name}`, `${He(p)} brought ${was} in with ${him(p)}, and ${nm(head)} let ${him(p)} keep them.`, { rank: 'capo', of: to.id }); if (t.cut < Math.round(to.kickup * 100)) (to.rates ??= {})[p.id] = t.cut / 100; }
  for (const q of men) {
    q.rank = sworn.includes(q) || fresh.includes(q) ? 'soldier' : 'associate';
    if (t.crew) { q.capo = t.place === 'capo' ? p.id : p.capo; q.sponsor = q.rank === 'associate' ? p.id : undefined; } else if (q.sponsor === p.id) q.sponsor = undefined;
  }
  // what he keeps goes on as it was. The rest gets somebody else behind the door
  const ours = new Set([p.id, ...men.map((q) => q.id)]), theirs = members(w, to).filter((q) => !ours.has(q.id) && (q.rank === 'soldier' || q.rank === 'associate'));
  places.forEach(({ v, had }, i) => {
    if (i < t.keep) { Object.assign(v, had, { owner: to.id }); if (v.manager === undefined || !ours.has(v.manager) || (!t.crew && v.manager !== p.id)) v.manager = p.id; }
    else if (v.owner === to.id && (v.manager === undefined || ours.has(v.manager)) && theirs.length) v.manager = rng.pick(theirs).id;
  });
  // whoever paid him pays them, by way of him if he has the rank for it
  for (const d of gangs) { const g = w.outfits[d.gang]; if (g && !g.dissolved && g.id !== to.id && orgOf(w, g).tier > orgOf(w, to).tier) strike(c, g, to, { capo: t.place === 'capo' ? p.id : undefined, depth: d.depth, cut: d.cut, war: d.war, leash: lim(d.leash - (t.place === 'capo' ? 3 : 14)) }); }
  if (left?.to && !left.to.dissolved) { (left.to.grudges ??= {})[to.id] = (left.to.grudges[to.id] ?? 0) + 14; if (left.k) remember(w, left.k.id, p.id, { kind: 'betrayal', act: 'walked_out', w: 16 }); }
  if (t.years === 0) v2(w).newmen = (v2(w).newmen ?? []).filter((n) => !(n.outfit === to.id && n.men.includes(p.id)));
  gameOf(w).invited = undefined; high(w).was = undefined;       // he gave it up himself: nobody took it from him
  remember(w, p.id, head.id, { kind: 'bond', act: 'did_business', w: 8 });

  j.stage = 'agreed'; j.last = t; j.his = undefined;
  j.deal = [
    t.place === 'capo' ? `You're a capo of ${to.name}, with a crew of your own.` : t.place === 'soldier' ? `You're a made man of ${to.name}${p.capo !== undefined && w.people[p.capo] ? `, and you answer to ${nm(w.people[p.capo])}` : ''}.` : `You're with ${to.name}, and not made yet${p.capo !== undefined && w.people[p.capo] ? `. You answer to ${nm(w.people[p.capo])}` : ''}.`,
    ...(fresh.length ? [`${many(fresh.length, 'of your men was', 'of your men were')} made the same night: ${fresh.map((q) => q.first).join(', ')}.`] : []),
    ...(sworn.length ? [`${many(sworn.length, 'who was made already is', 'who were made already are')} still made.`] : []),
    ...(men.length ? [t.crew ? 'Your men are still with you.' : 'Your men have been shared out among the crews.'] : []),
    ...(places.length ? [t.keep >= places.length ? (places.length === 1 ? 'You keep your place.' : 'You keep all your places.') : t.keep ? `You keep ${NUMBER[t.keep] ?? t.keep} of your ${NUMBER[places.length] ?? places.length} places.` : places.length === 1 ? 'They\'ve put somebody else in your place.' : 'They\'ve put other people in your places.'] : []),
    ...(t.place === 'capo' ? [`${t.cut}% of what your crew makes goes up.`] : []), ...(box ? [`You kept ${$(box)} out of the box.`] : []),
    t.years ? `It's ${t.years === 1 ? 'a year' : `${NUMBER[t.years]} years`} before any of you has a vote.` : 'You all have a vote, if you\'re made, from today.',
    ...(left?.to && !left.to.dissolved ? [`${cap(left.to.name)} won't be getting an envelope any more. They'll want to know why.`] : []),
  ];
  bumpGen(w);
}
