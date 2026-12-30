// The other way about: somebody has robbed the player's own street, and he is the one with the list. He asks, and people tell him
// things. Most of what they say is true.
import { He, he, his, nm } from '../text';
import { moveSentiment } from '../street';
import { pickVictim } from '../jobs';
import { Caller } from '../directors/caller';
import { director } from '../director';
import { CLUES, ROBBED, TAKEN } from './data/hunt';
import { heard, unheard } from '../again';
import { put } from './hunt';
import { bestAt } from './trail';
import { work } from './heard';
import { tellsYou } from './day/block';
import type { Robbed } from './types';
import { acts, cap, era, free, isAlive, known, leads, lim, me, members, mine, nid, offers, orgs, P, pay, skill, tell, v2, yearOf, $, type Ctx, type Outfit, type Part, type World, type Z } from './kit';

const at = (z: Z): Robbed | undefined => v2(z.w).work?.robbed;
const ear = (w: World, hood: number) => lim(0.55 + tellsYou(w, hood) + bestAt(w, 'eyes').n * 0.07 + (skill(me(w), 'cunning') - 8) * 0.02, 0.35, 0.9);

/** Who does it, what they take, and how he hears of it. Nothing has happened yet, until it is `done`. */
function robbery(c: Ctx, by?: Outfit): { title: string; text: string; done: () => void } | undefined {
  const { w, rng } = c, o = mine(w); if (!o?.turf.length) return undefined;
  const hood = rng.pick(o.turf), near = orgs(w, 2, 3, 4).filter((q) => q !== o && isAlive(P(w, q.boss))), who = by ?? rng.weighted(near, (q) => 1 + (q.turf.includes(hood) ? 5 : 0) + (q.grudges?.[o.id] ?? 0) / 4); if (!who) return undefined;
  const rest = rng.shuffle(near.filter((q) => q !== who)).slice(0, 3), take = era(w, rng.int(60, 260)), p = pickVictim(c, hood, 'civilian');
  // (nobody had a radio to be mended before there were radios)
  const what = unheard(c, 'v2:robbed:what', TAKEN.filter((t) => yearOf(w.day) >= 1928 || !t.includes('radio')));
  const lines = p ? ROBBED.told : ROBBED.alone, key = p ? 'v2:robbed' : 'v2:robbed:alone', title = unheard(c, 'v2:robbed:title', ROBBED.titles), line = unheard(c, key, lines), last = unheard(c, 'v2:robbed:last', ROBBED.last);
  const done = () => {
    who.cash += take; work(w).robbed = { id: nid(w), by: who.id, hood, take, what: TAKEN.indexOf(what), day: w.day, due: w.day + 50, names: rng.shuffle([who, ...rest]).map((q) => ({ org: q.id, n: 0, clues: [] })) }; moveSentiment(w, hood, o.id, -3, -2);
    heard(w, 'v2:robbed:what', TAKEN, what); heard(w, 'v2:robbed:title', ROBBED.titles, title); heard(w, key, lines, line); heard(w, 'v2:robbed:last', ROBBED.last, last);
  };
  const text = line.replace(/\{t\}/g, what).replace(/\{h\}/g, w.hoods[hood].name).replace(/\{p\}/g, p ? nm(p) : '').replace(/\{He\}/g, p ? He(p) : '').replace(/\{he\}/g, p ? he(p) : '').replace(/\{his\}/g, p ? his(p) : '');
  return { done, title, text: `${text} ${last}` };
}
export function robbedBy(c: Ctx, by?: Outfit) { const x = robbery(c, by); if (x) { x.done(); tell(c, x.title, x.text); } }
/** A bad night on the player's own street. */
const ROB_CALLS = new Caller('whoever would rob his street', {
  often: 0.04,
  offers: (c) => { const { w } = c, o = mine(w), x = w.v2 && leads(w, o) && free(w, me(w)) && !w.v2.work?.robbed ? robbery(c) : undefined; return x ? [{ kind: 'v2_note', with: { title: x.title, text: x.text }, matters: 0.8, taken: x.done }] : []; },
});
function week(c: Ctx) {
  const { w } = c, x = v2(w).work, r = x?.robbed, o = mine(w); if (!x || !r) return; r.names = r.names.filter((n) => w.outfits[n.org] && !w.outfits[n.org].dissolved);
  if (!o || !r.names.some((n) => n.org === r.by)) { x.robbed = undefined; return; }
  if (r.due > w.day) return; x.robbed = undefined; moveSentiment(w, r.hood, o.id, -4, -4); known(w, o, 0, -4); x.gone.push({ d: w.day, t: `Whoever took ${TAKEN[r.what]} was never found. People have begun to bolt their doors, and to look at you while they do it.` });
}
acts('rb', {
  ask: { label: 'Ask about it', hint: 'Up and down the street, with your hat in your hand.', hours: 2, can: (z) => (at(z) ? undefined : ''), tip: 'Each time, somebody tells you something. Most of it points the right way. Some of it was left there for you to find.',
    run: (z) => {
      const r = at(z)!, { w, rng } = z, right = rng.chance(ear(w, r.hood)), pool = r.names.filter((n) => (n.org === r.by) === right), n = pool.length ? rng.pick(pool) : r.names[0], had = new Set(r.names.flatMap((q) => q.clues)), left = CLUES.filter((s) => !r.names.some((q) => had.has(put(s, w.outfits[q.org])))), s = left.length ? put(rng.pick(left), w.outfits[n.org]) : 'Everybody has told you everything, and some of them twice.';
      if (left.length) { n.n++; n.clues.push(s); } return s;
    } },
  name: { label: 'Say who it was', hint: 'And go and see them about it.', hours: 3, hard: true, can: (z) => (at(z) ? undefined : ''), subs: (z) => at(z)!.names.map((n) => ({ key: String(n.org), label: cap(z.w.outfits[n.org].name), hint: n.n ? `${n.n} thing${n.n > 1 ? 's' : ''} said about them.` : 'Nobody has mentioned them.' })), tip: 'If you\'re right you get it back, and the street sees it. If you\'re wrong you\'ve hurt somebody for nothing, and whoever did it is laughing.',
    run: (z, _t, a) => {
      const r = at(z)!, { w, rng, o } = z, g = w.outfits[Number(a)], real = w.outfits[r.by]; work(w).robbed = undefined; if (!g || !o) return '';
      if (g === real) { g.cash -= r.take; pay(w, r.take, 'what was taken from your street, brought back'); (g.grudges ??= {})[o.id] = (g.grudges[o.id] ?? 0) + 6; moveSentiment(w, r.hood, o.id, 7, 5); known(w, o, 4, 6); return `You named it before they'd sat you down. ${cap(g.name)} looked at each other. Then somebody went to the back, and there it was, ${$(r.take)} worth, with the string still on it. You carried it home down the middle of the street.`; }
      const v = members(w, g).filter((p) => p.id !== g.boss && free(w, p)), p = v.length ? rng.pick(v) : undefined; if (p) p.health = Math.max(20, p.health - 22); (g.grudges ??= {})[o.id] = (g.grudges[o.id] ?? 0) + 24; known(w, o, 2, -5); moveSentiment(w, r.hood, o.id, -1, 3);
      return `${p ? `${nm(p)} kept saying that ${he(p)} didn't know what you were talking about. ${He(p)} said it to the end.` : `${cap(g.name)} said that they didn't know what you were talking about.`} On Sunday some of it was for sale outside a place that ${real.name} keep, cheap. ${cap(g.name)} have seen it as well.`;
    } },
});
export const robbedView = (z: Z) => { const r = at(z), { w } = z; return r ? { what: TAKEN[r.what], hood: w.hoods[r.hood].name, take: r.take, days: Math.max(1, r.due - w.day), names: r.names.map((n) => ({ name: cap(w.outfits[n.org]?.name ?? ''), n: n.n, clues: n.clues })).sort((a, b) => b.n - a.n), acts: offers(z, 0, 'rb.ask', 'rb.name') } : undefined; };
export const robbed: Part = { key: 'robbed', wire: () => { director.hire(ROB_CALLS); }, week };
