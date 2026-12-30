// A boss's line, when the boss is the player. The others have had one since they were given chairs. He says what the family is for this year,
// and with whose name in it. Then his captains go home and each of them decides how hard he is going to try.
import { findWork, labelOf } from '../../jobs';
import { nm } from '../../text';
import { remember } from '../../world';
import type { Job } from '../../types';
import { capos, captain, policyLine, stake } from '../chairs/captains';
import { atPeace, city, grudge, headOf, hurt, isPower, jot, powers, strength } from '../chairs/kit';
import { BOUGHT, BROUGHT, BROUGHT_ANY, CORNER, LINE_DONE, MYLINES, NOT_ROUND, PROMISED, TALKED_ROUND, VIEW } from '../data/high';
import { jobMade, work } from '../heard';
import { rate } from '../regard';
import { pledge } from '../town/promises';
import type { LineKey } from '../types';
import { acts, anew, boss, cap, era, free, has, heeds, isAlive, known, leads, lim, me, members, mine, noise, offers, P, skill, tell, type Ctx, type Outfit, type Person, type World, type Z } from '../kit';
import { ownOver, wanted } from './captain';
import { flipActs, high, hitOf, jobAgainst, jotHigh, say } from './kit';

const HOSTILE = new Set<LineKey>(['hold', 'repay', 'swallow']);
export const speaks = (z: Z) => !!z.o && leads(z.w, z.o) && isPower(z.w, z.o);
/** What one of them makes of the line, above nothing if he likes it. */
export function view(w: World, p: Person): number {
  const h = high(w), l = h.line, x = l?.o !== undefined ? w.outfits[l.o] : undefined, k = captain(w, p)?.k, said = h.said[p.id], extra = said && said.until > w.day ? said.n : 0; if (!l) return extra;
  const own = l.k === 'court' && x ? 4 - (stake(w, p, x) - extra) * 0.7 : HOSTILE.has(l.k) && x ? stake(w, p, x) - extra : l.k === 'quiet' ? (k === 'safe' || k === 'son' ? 22 : 0) - (k === 'street' || k === 'own' ? 16 : 0) - (has(p, 'greedy') ? 12 : 0) - (has(p, 'hotblooded') ? 8 : 0) : 6 + (k === 'street' ? 8 : 0) + (has(p, 'greedy') ? 6 : 0);
  return own + extra + (heeds(w, p, me(w)) - 45) / 4;
}
const viewWord = (n: number, p: Person) => { const s = VIEW.find(([at]) => n >= at)![1]; return p.sex === 'f' ? s.replace('he\'s', 'she\'s') : s; };

/** A job is over, whoever did it. What it did to the family that he has his eye on, and to the one that the man above has. */
export function landed(c: Ctx, job: Job, came: boolean, loud: boolean): string[] {
  const { w } = c, h = high(w), x = hitOf(w, job), out = [...wanted(c, job, came, loud, x), ...ownOver(c, job, came)], l = h.line;
  if (came && x && l && l.o === x.id && HOSTILE.has(l.k) && leads(w, mine(w))) {
    l.hits = (l.hits ?? 0) + 1; l.took = (l.took ?? 0) + (job.take ?? 0); out.push(`That's one more against ${x.name}.`);
    for (const q of powers(w)) if (q !== x && q !== mine(w) && (headOf(w, q)?.rows.fears?.o === x.id || headOf(w, q)?.rows.rising?.o === x.id) && c.rng.chance(0.35)) rate(w, boss(w, q), 5, 'talk', `is afraid of ${x.name}, and has seen what you're doing to them.`);
  }
  return out;
}
export function setLine(z: Z, k: LineKey, o?: number) {
  const { w } = z, x = o !== undefined ? w.outfits[o] : undefined; high(w).line = { k, o, since: w.day, was: x && strength(w, x), hits: 0, took: 0 };
  const r = headOf(w, z.o!); if (r) r.line = { k, o, since: w.day }; jot(w, z.o!, `${cap(z.o!.name)} are to ${say(MYLINES[k]!.label, { x: x?.name }).replace(/^./, (s) => s.toLowerCase())}`, 'You said so.');
}
const talkOdds = (z: Z, t: number) => { const p = P(z.w, t)!; return lim(0.3 + heeds(z.w, p, z.me) / 160 + (skill(z.me, 'presence') - 8) * 0.025 - (has(p, 'proud') || has(p, 'stubborn') ? 0.12 : 0), 0.08, 0.93); };
const swing = (w: World, p: Person, n: number, days = 540) => { const h = high(w), s = h.said[p.id]; h.said[p.id] = { n: lim((s && s.until > w.day ? s.n : 0) + n, -40, 60), until: w.day + days }; };
const mineIs = (z: Z, t: number) => { const p = P(z.w, t); return speaks(z) && isAlive(p) && p.outfitId === z.o!.id && p.rank === 'capo' ? (free(z.w, p) ? undefined : 'He isn\'t here.') : ''; };
acts('yr', {
  line: {
    label: 'Say what the family is for this year', hint: 'With a name in it, if there\'s a name.', hours: 1, tip: 'Every other boss has a line that he holds for years. This is yours. Your captains hear it, and each decides how hard to try. The ones who like it bring you work.', can: (z) => (speaks(z) ? undefined : ''),
    subs: (z) => { const { w } = z, l = high(w).line, near = powers(w).filter((x) => x !== z.o).sort((a, b) => grudge(z.o!, b) + strength(w, b) / 6 - grudge(z.o!, a) - strength(w, a) / 6).slice(0, 6), row = (k: LineKey, x?: Outfit) => ({ key: `${k}.${x?.id ?? ''}`, label: say(MYLINES[k]!.label, { x: x?.name }), hint: MYLINES[k]!.hint }); return [row('grow'), row('quiet'), ...near.flatMap((x) => [...(grudge(z.o!, x) > 30 ? [row('repay', x)] : strength(w, x) < strength(w, z.o!) * 0.85 ? [row('swallow', x)] : [row('hold', x)]), ...(atPeace(w, z.o!, x) ? [row('court', x)] : [])])].filter((s) => s.key !== `${l?.k}.${l?.o ?? ''}`); },
    run: (z, _t, a) => { const [k, o] = a.split('.') as [LineKey, string], id = o ? Number(o) : undefined; setLine(z, k, id); const caps = capos(z.w, z.o!).map((p) => ({ p, n: view(z.w, p) })).sort((x, y) => x.n - y.n), no = caps[0]; return `${say(MYLINES[k]!.said, { x: id !== undefined ? z.w.outfits[id].name : undefined })}${no && no.n < -8 ? ` ${nm(no.p)} studied the tablecloth.` : ''}`; },
  },
  talk: { label: 'Talk him round', hint: 'Twice round the garden, with his arm in yours.', hours: 2, can: mineIs, odds: talkOdds, tip: 'He\'ll try harder, for a year or more. It goes better if he listens to you already.', run: (z, t) => { const p = P(z.w, t)!; if (z.rng.chance(talkOdds(z, t))) { swing(z.w, p, 16); return say(anew(z.c, 'v2:round', TALKED_ROUND), { n: p }); } swing(z.w, p, -3); return say(anew(z.c, 'v2:notround', NOT_ROUND), { n: p }); } },
  buy: { label: 'Make it worth his while', hint: 'An envelope, and no speech.', hours: 1, price: (z) => era(z.w, 260), can: mineIs, tip: 'It works on anybody. A greedy man is delighted, and will expect it the next time.', run: (z, t) => { const p = P(z.w, t)!; p.wealth += era(z.w, 260); swing(z.w, p, has(p, 'greedy') ? 28 : 18, has(p, 'greedy') ? 300 : 540); return say(BOUGHT, { n: p }); } },
  word: { label: 'Promise him something out of it', hint: 'It costs nothing today.', hours: 1, can: mineIs, tip: 'He\'ll be for it. The promise goes on The Talk page, with the day on it, and he\'ll be the first to notice if you miss it.', run: (z, t) => { const p = P(z.w, t)!; pledge(z.c, p, 'money', { sum: era(z.w, 420), due: z.w.day + 300 }); swing(z.w, p, 24); return say(PROMISED, { n: p }); } },
  corner: { label: 'Give him your worst street', hint: 'So that the others can see what it looks like.', hours: 1, hard: true, can: mineIs, tip: 'He\'ll hate you for it, and he has men of his own. Every other captain will agree with you for half a year.', run: (z, t) => { const { w } = z, p = P(w, t)!; p.standing = Math.max(0, p.standing - 14); remember(w, p.id, z.me.id, { kind: 'humiliation', act: 'v2_worst_street', w: 16 }); swing(w, p, -12); for (const q of capos(w, z.o!)) if (q !== p && q.id !== z.me.id) swing(w, q, 12, 180); return say(CORNER, { n: p }); } },
});

export function month(c: Ctx) {
  const { w, rng } = c, h = high(w), o = mine(w), l = h.line; if (!l) return;
  if (!o || !leads(w, o) || w.player.auto || !isPower(w, o)) { h.line = undefined; return; }
  const x = l.o !== undefined ? w.outfits[l.o] : undefined;
  for (const k of Object.keys(h.said)) if (h.said[Number(k)].until <= w.day) delete h.said[Number(k)];
  if (l.o !== undefined && (!x || x.dissolved || !isPower(w, x) || (l.was && HOSTILE.has(l.k) && strength(w, x) < l.was * 0.62))) {
    const t = x ? say(anew(c, 'v2:linedone', LINE_DONE), { x: x.name }) : 'There\'s nobody left to do it to.'; if (HOSTILE.has(l.k) && (l.hits ?? 0) > 0) known(w, o, 7, 4);
    tell(c, anew(c, 'v2:linedone:title', ['You said that you would', 'It has come to what you said']), `${t}${l.hits ? ` Your people took something from them ${l.hits === 1 ? 'once' : `${l.hits} times`}.` : ''}`); jotHigh(w, t); h.line = { k: 'grow', since: w.day }; const r = headOf(w, o); if (r) r.line = { k: 'grow', since: w.day }; return;
  }
  if (l.k === 'court' && x) { if (o.grudges) o.grudges[x.id] = Math.max(0, grudge(o, x) - 2); x.grudges && (x.grudges[o.id] = Math.max(0, grudge(x, o) - 4)); const b = boss(w, x); if (b && rng.chance(0.25)) remember(w, b.id, me(w).id, { kind: 'bond', act: 'v2_hams', w: 5, stack: 300 }); }
  if (l.k === 'quiet') { noise(w, o, 'jobs', -5); noise(w, o, 'rackets', -4); }
  if (HOSTILE.has(l.k) && x) hurt(x, o, 0.6);
  for (const p of capos(w, o)) {
    if (p.id === w.player.charId || !free(w, p)) continue; const n = view(w, p);
    if (n < -22 && rng.chance(0.06) && x) { const b = city(w).borders.find((q) => q.a === p.id || q.b === p.id); if (b) jotHigh(w, `${nm(p)} was seen having lunch with one of ${x.name}. ${p.sex === 'f' ? 'She' : 'He'} says that it was only soup.`); }
    if (n < 5 || l.k === 'quiet' || l.k === 'court' || !rng.chance(Math.min(0.6, 0.16 + n / 90))) continue;
    const j = HOSTILE.has(l.k) && x ? jobAgainst(c, x, p.id) : give(c, p); if (j) jotHigh(w, `${say(anew(c, HOSTILE.has(l.k) ? 'v2:brought' : 'v2:broughtany', HOSTILE.has(l.k) ? BROUGHT : BROUGHT_ANY), { n: p, x: x?.name })} “${labelOf(j)}” is on The Work page.`);
  }
}
/** Something that one of his captains has heard of, with the captain's name on it. */
function give(c: Ctx, p: Person): Job | undefined { const { w } = c, j = findWork(c, p.hood); if (!j) return undefined; if (!(w.jobs ??= []).includes(j)) w.jobs.push(j); jobMade(c, j); const f = work(w).faces[j.id]; if (f) { f.by = p.id; f.want = undefined; } return j; }

export function lineView(z: Z) {
  if (!speaks(z)) return undefined; const { w } = z, h = high(w), l = h.line, x = l?.o !== undefined ? w.outfits[l.o] : undefined;
  return {
    now: l ? { label: say(MYLINES[l.k]!.label, { x: x?.name }), tip: MYLINES[l.k]!.tip, months: Math.floor((w.day - l.since) / 30.44), hits: l.hits ?? 0, took: l.took ?? 0, size: x && l.was && HOSTILE.has(l.k) ? Math.round((strength(w, x) / l.was) * 100) : undefined, name: x?.name } : undefined,
    caps: capos(w, z.o!).filter((p) => p.id !== z.me.id).map((p) => { const n = view(w, p), k = captain(w, p), known2 = city(w).known[p.id]?.own; return { id: p.id, n: Math.round(lim(50 + n)), word: viewWord(n, p), wants: known2 && k ? policyLine(w, p, k) : undefined, men: members(w, z.o!).filter((q) => q.capo === p.id).length, acts: flipActs(p, offers(z, p.id, 'yr.talk', 'yr.buy', 'yr.word', 'yr.corner')) }; }).sort((a, b) => b.n - a.n),
    acts: offers(z, 0, 'yr.line'),
  };
}
