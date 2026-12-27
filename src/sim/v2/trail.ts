// What they have on him. Every job that somebody minds about is a case: a detective who thinks about it, and the trails he can
// follow. The trails are the loose ends in after.ts, and four more: a car, one of ours who was picked out, the room where we meet,
// and the way we work. With nothing left to follow, a case goes cold in weeks and takes its noise with it. Nothing here asks how big
// the crew is except where size is the reason: five men can move to another room by Friday, and forty can't.
import type { Role } from '../data/jobs';
import { craftOdds } from './craft';
import { JOB } from '../data/jobs';
import { addHeat, casesAgainst, openCase as openFile } from '../law';
import { labelOf, pickVictim } from '../jobs';
import { somebody } from '../somebody';
import { He, he, nm } from '../text';
import { tradeLevel } from '../trades';
import { remember } from '../world';
import type { Job } from '../types';
import { COLD, COUSIN, FLOATED, LOST, LOW, MOVED, RESTLESS, SUNK, TAUGHT, TOOK, TRAIL, UNTAUGHT, warmth } from './data/trail';
import { cools } from './day/block';
import { huntView } from './hunt';
import { isHome, work } from './heard';
import { loose } from './after';
import type { Case, Face, Loose } from './types';
import { acts, anew, cap, era, free, has, heeds, isAlive, leads, lim, me, members, mine, noise, offers, orgOf, orgs, P, skill, teach, v2, type Ctx, type Part, type Person, type World, type Z } from './kit';

/** As many as can all be told something by one man walking round on one evening. */
export const FEW = 12;
export const cases = (w: World): Case[] => (work(w).cases ??= []);
export const caseAt = (w: World, job: number) => cases(w).find((k) => k.job === job);
export const jot = (w: World, k: Case, t: string) => { k.log.push({ d: w.day, t }); if (k.log.length > 8) k.log.shift(); };
/** Everybody he can call on: his outfit if he leads it, and his friends whatever he is. */
export function hands(w: World): Person[] {
  const o = mine(w), p = me(w), all = [...(o ? members(w, o).filter((q) => leads(w, o) || q.capo === p.id) : []), ...(v2(w).small?.friends.map((f) => w.people[f.id]) ?? [])];
  return [...new Set(all)].filter((q) => q.id !== p.id && free(w, q));
}
const many = (w: World) => { const o = mine(w); return Math.max(hands(w).length + 1, o ? members(w, o).length : 0); };
/** The best man for it, himself included. */
export function bestAt(w: World, r: Role): { p: Person; n: number } { return [me(w), ...hands(w)].map((p) => ({ p, n: tradeLevel(p, r) })).sort((a, b) => b.n - a.n)[0]; }

/** What there is to follow. The friends of a man who had it coming aren't policemen. */
const follow = (w: World, k: Case): Loose[] => work(w).loose.filter((l) => l.job === k.job && l.kind !== 'friends');
const goodsOf = (w: World, k: Case) => work(w).hauls.find((h) => h.job === k.job);
export const live = (w: World, k: Case) => follow(w, k).length + (goodsOf(w, k) ? 1 : 0);

function detective(c: Ctx): Person | undefined {
  const { w } = c, x = work(w), had = P(w, x.tec); if (had && isAlive(had) && had.outfitId === null) return had;
  const p = somebody(c, { roles: ['detective'], age: [24, 66] }) ?? somebody(c, { roles: ['patrolman', 'captain'], age: [24, 66] }); x.tec = p?.id; return p;
}

/** A job is over, and somebody minds. Which trails it has left depends on who was there and how it was done. */
export function leaves(c: Ctx, job: Job, f: Face, o: { loud: boolean; came: boolean; din: number; noise: number }): Case | undefined {
  const { w, rng } = c, x = work(w), label = labelOf(job), take = job.take ?? 0, away = !isHome(w, job.hood), theft = f.whose !== 'nobody', crew = job.crew.map((id) => w.people[id]).filter((p) => free(w, p)), practised = craftOdds(w, job, [me(w), ...crew]), care = (job.cautions?.length ?? 0) * 0.05 + practised;
  const cat = JOB[job.def].cat, way = `${cat}:${job.approach ?? ''}`, before = (x.ways ?? []).filter((q) => q === way).length; x.ways = [...(x.ways ?? []), way].slice(-5);
  // doing something else is the best answer there is to a policeman who thinks that he knows how you work
  for (const l of x.loose.filter((q) => q.kind === 'style')) { const k = caseAt(w, l.job ?? -1); if (way !== l.firm) { x.loose = x.loose.filter((q) => q !== l); if (k) jot(w, k, 'The next one was nothing like it. He has crossed something out.'); } else l.step = Math.min(2, l.step + 1); }
  if (!theft && !o.loud) return undefined;
  const q = o.din / 100, had = x.loose.length, put = (kind: Loose['kind'], p: Person | undefined, firm?: string) => { if (p) loose(c, kind, p.id, label, job.hood, take, firm, undefined, job.id); };
  if (rng.chance(lim(0.1 + q * 0.38 + (away ? 0.08 : 0) + (JOB[job.def].goods ? 0.08 : 0) - Math.max(0, ...[me(w), ...crew].map((p) => tradeLevel(p, 'wheelman'))) * 0.09 - care, 0.01, 0.7))) put('car', pickVictim(c, job.hood, 'civilian'));
  const seen = crew.length ? rng.pick(crew) : undefined; if (seen && rng.chance(lim(0.05 + q * 0.36 - (skill(seen, 'discretion') - 9) * 0.02 - care, 0.01, 0.6))) put('known', seen);
  if (rng.chance(lim(many(w) / 90 + q * 0.1 - care, 0.01, 0.5))) put('room', pickVictim(c, me(w).hood, 'civilian'));
  const tec = detective(c); // people who are good at something do it the same way every time
  if (before >= 2 && tec && rng.chance(0.6 + practised)) put('style', tec, way);
  // whatever came home that night belongs to it, however it got there
  for (const l of x.loose) if (l.job === undefined && l.label === label && w.day - l.day < 3) l.job = job.id;
  const quiet = f.whose === 'crooks' && !o.loud;
  if (quiet && x.loose.length === had) return undefined;
  if (!quiet && !o.loud && !x.loose.some((l) => l.job === job.id) && take < era(w, 700)) return undefined;
  const k: Case = { job: job.id, label, hood: job.hood, day: w.day, take, crew: [job.leader, ...job.crew].filter((id) => id !== w.player.charId && isAlive(w.people[id])), man: quiet ? undefined : tec?.id, hot: quiet ? 0 : lim((o.loud ? 48 : 24) + (f.whose === 'firm' ? 14 : 0) + (take > era(w, 2000) ? 14 : 0)), noise: o.noise, got: [], log: [] };
  cases(w).push(k); if (tec && !quiet) jot(w, k, anew(c, 'v2:took', TOOK).replace(/\{n\}/g, nm(tec)));
  if (!w.player.auto) teach(c, 'trails', 'What they have on you', 'A policeman can\'t follow nothing. He has a face, a car, a man who has bought too many hats, and he pulls on each of them to see what comes. Cut them all and he has lunch. It takes the right man for each: somebody who drives, somebody who\'ll go away when he\'s told. It\'s easier for five than for forty. You\'ll find it on The Work page.');
  return k;
}

/** One of the trails has come to something. Two of them, and it is a proper case with a number on it. */
export function gotOne(c: Ctx, l: Loose, noiseN: number) {
  const { w } = c, k = l.job === undefined ? undefined : caseAt(w, l.job); if (!k) return;
  k.got.push(TRAIL[l.kind]); k.hot = lim(k.hot + 25); k.noise += noiseN; k.man ??= detective(c)?.id; jot(w, k, `They've got ${TRAIL[l.kind]}. It will stand up.`);
  const o = mine(w); if (k.got.length === 2) { if (o && !casesAgainst(w, o.id).length) openFile(c, 'police', o, `what was found out about “${k.label}”`); else addHeat(me(w), 14); jot(w, k, 'It has a number now, and a red string round it.'); }
}
export function cold(c: Ctx, k: Case) {
  const { w } = c, x = work(w); k.man === undefined || say(c, k); noise(w, mine(w), 'jobs', -k.noise * 0.8); k.hot = 0; k.man = undefined;
  if (!k.hunt) x.cases = cases(w).filter((q) => q !== k);
}
function say(c: Ctx, k: Case) { const { w } = c, p = P(w, k.man), x = work(w); x.gone.push({ d: w.day, t: `${k.label}. ${anew(c, 'v2:cold2', COLD).replace(/\{n\}/g, p ? nm(p) : 'The detective')}` }); if (x.gone.length > 12) x.gone.shift(); }

function week(c: Ctx) {
  const { w, rng } = c, x = work(w); if (!isAlive(me(w)) || w.player.auto) return; const low = (x.low ?? 0) > w.day;
  for (const k of [...cases(w)]) {
    if (k.man !== undefined && !isAlive(P(w, k.man))) k.man = detective(c)?.id;
    if (k.man !== undefined) { k.hot = lim(k.hot - (live(w, k) ? 1 : 7) - (low ? 7 : 0) - cools(w, k.hood)); if (k.hot <= 6 && !live(w, k)) cold(c, k); }
    else if (!k.hunt) x.cases = cases(w).filter((q) => q !== k);
  }
  if (low) {
    const idle = hands(w).filter((p) => ['greedy', 'drinker', 'gambler', 'hotblooded'].some((t) => has(p, t))), k = [...cases(w)].sort((a, b) => b.hot - a.hot)[0], p = idle.length && k && rng.chance(0.1) ? rng.pick(idle) : undefined;
    if (p && k) { loose(c, 'spender', p.id, k.label, k.hood, k.take, undefined, undefined, k.job); jot(w, k, RESTLESS.replace('{n}', nm(p))); }
  }
}

// ------------------------------------------------------------------ what can be pressed

const at = (z: Z, t: number) => z.v.work?.loose.find((l) => l.id === t), drop = (z: Z, l: Loose) => { const x = work(z.w); x.loose = x.loose.filter((q) => q !== l); };
const note = (z: Z, l: Loose, t: string) => { const k = l.job === undefined ? undefined : caseAt(z.w, l.job); if (k) jot(z.w, k, t); };
const worse = (l: Loose, w: World) => { l.step = Math.min(2, l.step + 1); l.next = Math.min(l.next, w.day + 10); };
const kind = (...ks: Loose['kind'][]) => (z: Z, t: number) => (ks.includes(at(z, t)?.kind as Loose['kind']) ? undefined : '');
const sinks = (z: Z) => lim(0.5 + bestAt(z.w, 'wheelman').n * 0.15 + (skill(z.me, 'cunning') - 8) * 0.015, 0.2, 0.97);
const goes = (z: Z, l: Loose) => { const p = z.w.people[l.who]; return lim(0.25 + heeds(z.w, p, z.me) / 110 - (has(p, 'proud') ? 0.12 : 0) - (has(p, 'hotblooded') ? 0.08 : 0), 0.1, 0.97); };
const teaches = (z: Z) => lim(0.4 + (skill(z.me, 'cunning') - 8) * 0.045, 0.1, 0.92);
const tooMany = (w: World) => (many(w) > FEW ? `There are ${many(w)} of you, with wives. It'd be all over the city by the evening.` : undefined);
acts('tr', {
  sink: { label: 'Get rid of the car', hint: 'Before anybody finds out whose it was.', hours: 2, can: kind('car'), odds: sinks, tip: 'It goes better with a good driver, because he\'ll know a yard, or a pier.',
    run: (z, t) => { const l = at(z, t)!, d = bestAt(z.w, 'wheelman').p, who = d.id === z.me.id ? 'You saw to it yourself.' : `${nm(d)} saw to it.`; if (z.rng.chance(sinks(z))) { drop(z, l); note(z, l, 'There isn\'t a car any more.'); return `${who} ${anew(z.c, 'v2:sunk', SUNK)}`; } worse(l, z.w); return `${who} ${anew(z.c, 'v2:float', FLOATED)}`; } },
  cousin: { label: (z, t) => `Send ${z.w.people[at(z, t)?.who ?? -1]?.first ?? 'him'} away for the summer`, hint: 'To a cousin. Three months, and nobody can ask somebody who isn\'t there.', hours: 1, price: (z) => era(z.w, 35), can: kind('known', 'spender'), odds: (z, t) => goes(z, at(z, t)!), tip: 'You\'re without him until he comes back. Somebody who listens to you will stay put. A proud man gets homesick.',
    run: (z, t) => {
      const l = at(z, t)!, p = z.w.people[l.who], to = anew(z.c, 'v2:cousin', COUSIN);
      if (!z.rng.chance(goes(z, l))) { worse(l, z.w); return `${nm(p)} got as far as the station. Then ${he(p)} thought about Sunday dinner. ${He(p)} was home by nine, and half the street saw the suitcase.`; }
      drop(z, l); p.away = { since: z.w.day, until: z.w.day + 90, why: 'the summer', where: to }; note(z, l, `They went to ask ${nm(p)} about it, and ${he(p)} has gone to see ${to}.`);
      if (has(p, 'proud') || has(p, 'greedy')) remember(z.w, p.id, z.me.id, { kind: 'slight', act: 'v2_sent_away', w: 5 }); return `${nm(p)} has gone to ${to}. ${He(p)} has written already, to say that there's nothing to do and that it rains.`;
    } },
  move: { label: 'Meet somewhere else', hint: 'A new room, and nobody is told why.', hours: 3, price: (z) => era(z.w, 30 + many(z.w) * 4), can: (z, t) => kind('room')(z, t) ?? tooMany(z.w), tip: `It works because all of you can be told on one evening. With more than ${FEW} it can't be done, and you'd want a lawyer.`,
    run: (z, t) => { const l = at(z, t)!; drop(z, l); note(z, l, 'They went through the door, and it was an empty room with a calendar in it.'); return anew(z.c, 'v2:moved', MOVED); } },
  teach: { label: 'Give him somebody else who works like that', hint: 'You tell it as a story, to the right fool.', hours: 2, hard: true, can: kind('style'), odds: teaches, tip: 'He knows your way of working. If somebody else does one just like it, it isn\'t yours any more. The other cure is free: do something quite different next.',
    run: (z, t) => { const l = at(z, t)!, o = z.rng.pick(orgs(z.w, 3, 4).filter((q) => q !== z.o && isAlive(P(z.w, q.boss)))); if (!o || !z.rng.chance(teaches(z))) { worse(l, z.w); return UNTAUGHT; } drop(z, l); noise(z.w, o, 'jobs', 14); note(z, l, `${cap(o.name)} have done one just like it.`); return cap(anew(z.c, 'v2:taught', TAUGHT).replace(/\{o\}/g, o.name)).replace(/\. \w/g, (m) => m.toUpperCase()); } },
  law: { label: 'Have a lawyer lose something', hint: 'One thing that they have, gone out of the drawer.', hours: 1, price: (z) => era(z.w, 280), can: (z, t) => (!caseAt(z.w, t) || caseAt(z.w, t)!.man === undefined ? '' : !z.o || orgOf(z.w, z.o).tier > 2 ? 'That kind of lawyer works for bigger people. You\'ve got your feet.' : undefined), odds: () => 0.75, tip: 'What a big outfit has instead of being hard to find. It costs what it costs, every time.',
    run: (z, t) => { const k = caseAt(z.w, t)!, l = follow(z.w, k).sort((a, b) => b.step - a.step)[0]; if (!z.rng.chance(0.75)) return 'The judge had read it. Nobody had thought of that.'; if (l) drop(z, l); else if (k.got.length) k.got.pop(); k.hot = lim(k.hot - 25); jot(z.w, k, 'Something has gone out of the drawer.'); return anew(z.c, 'v2:lost', LOST); } },
  low: { label: 'Shut the door for a month', hint: 'Nobody does anything at all. Everything cools faster.', can: (z) => ((z.v.work?.low ?? 0) > z.w.day ? 'You\'re doing that already. It\'s very dull.' : !cases(z.w).length ? '' : tooMany(z.w) ?? undefined), hours: 1, tip: 'Going out on a job ends it. Men with nothing to do get restless, and a greedy one or a drinker may start spending.',
    run: (z) => { work(z.w).low = z.w.day + 30; return LOW; } },
});

// ------------------------------------------------------------------ the page

export function trailView(z: Z) {
  const { w } = z, x = work(w);
  return {
    cases: [...cases(w)].sort((a, b) => b.hot - a.hot).map((k) => ({
      job: k.job, label: k.label, hood: w.hoods[k.hood].name, months: Math.floor((w.day - k.day) / 30.44), tec: k.man === undefined ? undefined : { who: k.man, hot: Math.round(k.hot), word: warmth(k.hot), cooling: !live(w, k) }, got: k.got, trails: [...follow(w, k).map((l) => ({ key: l.kind as string, label: TRAIL[l.kind], step: l.step })), ...(goodsOf(w, k) ? [{ key: 'goods', label: TRAIL.goods, step: 0 }] : [])],
      hunt: k.hunt && huntView(z, k), log: [...k.log].reverse().slice(0, 4), acts: offers(z, k.job, 'po.swear', 'tr.law'),
    })),
    low: (x.low ?? 0) > w.day ? x.low! - w.day : undefined, lowActs: offers(z, 0, 'tr.low'),
  };
}
export const trail: Part = {
  key: 'trail', week,
  keep: (w) => { const x = v2(w).work; return x ? [x.tec, ...(x.cases ?? []).flatMap((k) => [k.man, k.hunt?.man, ...k.crew])].filter((id): id is number => id !== undefined) : []; },
};
