// Being known by the right six people. A buyer, a captain or a boss who can read a job sees who did it and thinks about it; he has every
// reason to keep that to himself, except from the man above him. They ask for the crew by name when they want something done, and
// that alone can carry it up, with no corner and no fame. It all rests on them, though. If one of them dies, what he thought dies too.
import { JOB, JOBS } from '../data/jobs';
import { groundOf, liveDef, makeJob, placeFit } from '../jobs';
import { He, he, him, nm } from '../text';
import { remember } from '../world';
import type { Job, Outfit } from '../types';
import { Caller, type Offer } from '../directors/caller';
import { director } from '../director';
import { heard, unheard } from '../again';
import { ASKED_WELL, CALLED, PASSED, READ, ROTTEN, SOUND } from './data/regard';
import { NIGHT } from './data/craft';
import { craftOf, hardness, kindOf } from './craft';
import { jobMade, work } from './heard';
import { setTier } from './gangs';
import type { NightKind, Rate } from './types';
import { acts, anew, another, boss, cred, era, free, isAlive, leads, lim, me, members, mine, offers, orgOf, orgs, P, skill, teach, tell, v2, type Ctx, type Part, type Person, type World, type Z } from './kit';

export const rates = (w: World): Rate[] => (work(w).rates ??= []);
/** How far his opinion goes. */
const reach = (w: World, p: Person) => { const o = p.outfitId === null ? undefined : w.outfits[p.outfitId], t = o && !o.dissolved ? orgOf(w, o).tier : 4; return p.rank === 'boss' ? [0, 1.15, 0.85, 0.5, 0.3][t] : p.rank === 'capo' || p.rank === 'underboss' || p.rank === 'consigliere' ? (t === 1 ? 0.8 : 0.6) : 0.4; };
/** All of it together, 0 to 100, on the same scale as street cred. It takes about six of them. */
export const regardOf = (w: World): number => Math.round(lim((v2(w).work?.rates ?? []).filter((r) => isAlive(w.people[r.who])).map((r) => r.n * reach(w, w.people[r.who])).sort((a, b) => b - a).slice(0, 6).reduce((n, x) => n + x, 0) / 5.2));
/** What an outfit is taken for: its name in the street, or for the player's own, what the few think of it if that is more. */
export const nameOf = (w: World, o: Outfit): number => Math.max(cred(orgOf(w, o)), leads(w, o) ? regardOf(w) : 0);
/** What it costs to be taken seriously with nothing to point at. */
export const purse = (w: World, places: number) => era(w, 1500 * places ** 1.6);
/** What it takes to be counted among the gangs with no street behind you. */
export const QUIETLY = 20;
export const money = (w: World, o: Outfit) => o.cash + (leads(w, o) ? me(w).wealth : 0);

export function rate(w: World, p: Person | undefined, n: number, line: NightKind, why: string) {
  if (!p || !isAlive(p) || p.id === me(w).id || (p.outfitId !== null && p.outfitId === me(w).outfitId)) return; const x = rates(w), r = x.find((q) => q.who === p.id);
  if (r) { r.n = lim(r.n + (n > 0 ? n * (1 - r.n / 130) : n)); if (n > 0) { r.why = why; r.line = line; } r.d = w.day; if (r.n < 1) work(w).rates = x.filter((q) => q !== r); }
  else if (n > 0) x.push({ who: p.id, n: lim(n), line, why, d: w.day });
}
/** A job is over, and somebody who knows about such things has heard how it was done. */
export function read(c: Ctx, job: Job, o: { came: boolean; clean: boolean; noise: number; sold?: number }): string[] {
  const { w, rng } = c, def = JOB[job.def], k = kindOf(def), f = work(w).faces[job.id], out: string[] = []; if (k === 'quick') return out;
  const hard = hardness(def), good = craftOf(w, [me(w), ...job.crew.map((id) => w.people[id]).filter((p) => isAlive(p))], k), asked = f?.asked && P(w, f.asked.by);
  if (asked && isAlive(asked)) {
    if (o.came) { rate(w, asked, (o.clean ? 16 : 8) + hard / 12, k, ASKED_WELL); out.push(o.clean ? `${nm(asked)} got what ${he(asked)} asked for. ${He(asked)} said "good", and ${he(asked)} doesn't say it.` : `${nm(asked)} got what ${he(asked)} asked for, and heard that other people had heard it.`); }
    else { rate(w, asked, f!.asked!.rotten ? -4 : -14, k, ''); out.push(f!.asked!.rotten ? `${nm(asked)} was sorry about it, and not surprised enough.` : `${nm(asked)} will ask somebody else next time.`); }
  }
  const buyer = P(w, o.sold); if (o.came && buyer && isAlive(buyer)) rate(w, buyer, 3 + (o.clean ? 3 : 0), k, 'has seen what you bring in, and that nothing was scratched.');
  if (!o.came) { for (const r of rates(w)) if (rng.chance(0.25)) r.n = lim(r.n - 2); return out; }
  if (!o.clean || hard < 28) return out;
  if (!rng.chance(lim(0.28 + good / 180 + (hard - 40) / 200 - o.noise / 200, 0.08, 0.85))) return out;
  // whoever holds the ground, somebody on the other side of a quarrel, or a man who makes it his business to know
  const g = groundOf(w, job.hood, mine(w)?.id), pool = orgs(w, 1, 2).filter((q) => q !== mine(w) && q.boss !== f?.loser).flatMap((q) => members(w, q).filter((p) => (p.rank === 'capo' || p.rank === 'boss' || p.rank === 'consigliere') && free(w, p)).map((p) => ({ p, n: (q === g ? 3 : 1) * (p.rank === 'boss' ? 0.6 : 1.2) * (rates(w).some((r) => r.who === p.id) ? 3 : 1) })));
  const it = rng.weighted(pool, (q) => q.n)?.p; if (!it) return out;
  const was = rates(w).some((r) => r.who === it.id), why = anew(c, `v2:read:${k}`, READ[k]); rate(w, it, 5 + hard / 9 + good / 14, k, why); out.push(`${nm(it)} ${why}${was ? '' : ` ${He(it)} asked one man who it was.`}`);
  teach(c, 'regard', 'Somebody good did that', 'You can be nobody on the street and somebody to the few who matter. A captain, a buyer or a boss who can read a job sees how it was done, and asks who did it. They don\'t tell anybody, because they want to use you themselves. They tell the man above them. Enough of that is as good as street cred, and nobody shoots at it. It\'s on The Work page, under who rates your work.');
  return out;
}

// ------------------------------------------------------------------ being asked for

const X = (x: Record<string, unknown>, k: string) => Number(x[k]);
const wants = (w: World, line: NightKind, hood: number) => JOBS.filter((d) => !d.war && !d.months && !d.narcotics && d.pay[1] >= 900 && kindOf(d) === line && hardness(d) >= 34 && liveDef(w, d, mine(w)) && placeFit(w, d, hood, mine(w)) > 0);
export const haggles = (w: World, n: number) => lim(0.2 + n / 130 + (skill(me(w), 'presence') - 8) * 0.03, 0.08, 0.92);
/** What one of them would have him do, if there's anything of his kind to be done. */
function wish(c: Ctx, r: Rate): Offer | undefined {
  const { w, rng } = c, hood = rng.pick(w.hoods.filter((h) => wants(w, r.line, h.id).length)); if (!hood) return undefined;
  const def = rng.weighted(wants(w, r.line, hood.id), (d) => 1 + hardness(d) / 30); if (!def) return undefined;
  const rotten = rng.chance(0.24), key = rotten ? 'v2:rotten' : 'v2:sound', clues = rotten ? ROTTEN : SOUND, clue = unheard(c, key, clues);
  return { kind: 'v2_asked', with: { by: r.who, def: def.key, hood: hood.id, line: r.line, rotten: rotten ? 1 : 0, clue, pay: 1.5 }, matters: 0.7, taken: () => { work(w).asked = w.day; heard(w, key, clues, clue); } };
}
/** One of the few, who wants something done well. The ones who go furthest ask the most. */
export const WISH_CALLS = new Caller('the few who rate your work', {
  offers: (c) => {
    const { w, rng } = c, x = w.v2?.work; if (!x?.rates?.length || !free(w, me(w)) || (x.asked ?? -99) > w.day - 45) return [];
    const r = rng.weighted(x.rates.filter((q) => q.n >= 16 && free(w, w.people[q.who])), (q) => q.n * reach(w, w.people[q.who])); if (!r || !rng.chance(lim(0.015 + regardOf(w) / 1000 + r.n / 2500, 0, 0.11))) return [];
    const it = wish(c, r); return it ? [it] : [];
  },
});
/** It goes on the list, with his name on it. */
export function take(c: Ctx, x: Record<string, unknown>, mult: number): Job {
  const { w } = c, def = JOB[String(x.def)], j = makeJob(c, def, me(w), X(x, 'hood'), 'tip', X(x, 'by')); jobMade(c, j); (w.jobs ??= []).includes(j) || w.jobs!.push(j);
  j.payMod = (j.payMod ?? 1) * mult; j.expires = w.day + 60; const f = work(w).faces[j.id]; if (f) { f.asked = { by: X(x, 'by'), rotten: !!x.rotten }; f.by = X(x, 'by'); f.want = undefined; } if (x.rotten) j.mod = (j.mod ?? 0) - 0.14; return j;
}
function month(c: Ctx) {
  const { w, rng } = c, x = work(w), us = mine(w); if (!isAlive(me(w)) || w.player.auto || !x.rates?.length) return;
  for (const r of [...x.rates]) {
    const p = P(w, r.who);
    if (!p || !isAlive(p)) { x.rates = x.rates.filter((q) => q !== r); if (r.n >= 34 && p) tell(c, 'One of the few', another(c, 'v2:few', [`${nm(p)} is dead. ${He(p)} thought more of your work than almost anybody, and hadn't told more than two people. You went to the funeral and stood at the back, and somebody asked you which side of the family you were.`, `Somebody cut the notice out of the paper and pushed it under your door. ${nm(p)} is dead. Hardly anybody knew that ${he(p)} rated your work, and one of them wanted you to know that they did.`, `${nm(p)} has died. ${He(p)} used to say a good word for you in rooms where you've never been, and it went with ${him(p)}.`])); continue; }
    if (p.outfitId !== null && p.outfitId === us?.id) { x.rates = x.rates.filter((q) => q !== r); continue; }
    if (w.day - r.d > 240) r.n = lim(r.n - 0.7); if (r.n < 1) { x.rates = x.rates.filter((q) => q !== r); continue; }
    // word goes up, and never out
    const o = p.outfitId === null ? undefined : w.outfits[p.outfitId], b = o && !o.dissolved ? boss(w, o) : undefined;
    if (b && b.id !== p.id && isAlive(b) && r.n >= 26 && rng.chance(0.06 + r.n / 700) && (x.rates.find((q) => q.who === b.id)?.n ?? 0) < r.n * 0.6) rate(w, b, r.n * 0.3, r.line, anew(c, 'v2:passed', PASSED).replace(/\{x\}/g, nm(p)));
  }
  // five men in a rented room can be somebody
  if (us && leads(w, us) && orgOf(w, us).tier === 4 && regardOf(w) >= QUIETLY && members(w, us).length >= 5 && money(w, us) >= purse(w, 1)) {
    setTier(c, us, 3); tell(c, 'Taken for something', `Nobody on your street could tell a stranger what you do. A few men who matter could, and they've begun to count you when they count. You've no corner and no sign, and they talk about ${us.name} as they talk about people who have both.\n\nYou're a street gang now, as far as they're concerned.`); return;
  }
  const top = [...x.rates].sort((a, b) => b.n - a.n)[0]; if (!top) return;
  if (!x.called && regardOf(w) >= 30) { x.called = rng.pick(CALLED[top.line]); tell(c, 'They\'ve begun calling you something', `It came back to you by three different people, none of whom should have known the others. When the big men talk about you, they don't use your name, because hardly any of them know it. They say “${x.called}”.\n\nNobody asked you. It could have been worse. There's a crew across the river that they call the Puddings.`); }
}

// ------------------------------------------------------------------ the page

acts('rg', {
  speak: { label: 'Tell the street that it was you', hint: 'Everybody will know your name by Friday. The ones who were keeping it quiet will be sorry.', hours: 1, hard: true, tip: 'Turns what the few think of you into street cred. It can\'t be turned back.', can: (z) => (!z.o || !leads(z.w, z.o) || regardOf(z.w) < 12 ? '' : undefined),
    run: (z) => { const x = rates(z.w), n = regardOf(z.w), g = orgOf(z.w, z.o!); for (const r of x) r.n *= 0.45; g.presence = lim(g.presence + n * 0.45); g.noise.jobs = lim(g.noise.jobs + n * 0.25); for (const r of x.filter((q) => q.n > 12)) remember(z.w, r.who, z.me.id, { kind: 'slight', act: 'v2_loud', w: 5 }); return 'You told it in the barber\'s, with your hands. The barber cut nobody\'s hair for an hour. By the evening there were children being you in the road.'; } },
});
export function regardView(z: Z) {
  const { w } = z, x = work(w);
  return {
    rates: [...(x.rates ?? [])].filter((r) => isAlive(w.people[r.who])).sort((a, b) => b.n * reach(w, w.people[b.who]) - a.n * reach(w, w.people[a.who])).slice(0, 8).map((r) => { const p = w.people[r.who], o = p.outfitId === null ? undefined : w.outfits[p.outfitId]; return { who: r.who, n: Math.round(r.n), what: o && !o.dissolved ? `${{ boss: 'the boss', capo: 'a captain', underboss: 'the underboss', consigliere: 'the consigliere' }[p.rank as string] ?? 'one'} of ${o.name}`.replace(/^one of/, 'with') : 'buys from you', why: `${He(p)} ${r.why}`, line: NIGHT[r.line].at }; }),
    regard: regardOf(w), called: x.called, acts: offers(z, 0, 'rg.speak'),
  };
}
export const regard: Part = { key: 'regard', wire: () => { director.hire(WISH_CALLS); }, month, keep: (w) => (v2(w).work?.rates ?? []).map((r) => r.who) };
