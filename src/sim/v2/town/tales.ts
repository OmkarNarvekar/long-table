// Street cred is made of stories. Each is a thing that somebody did, who was there, and which streets it has got to. It goes from one
// to the next with a person, and it grows, and sometimes it's told about the wrong man. The shops, the buyers, the other crews, the big
// men and the police hear the same story and draw different conclusions. The best work leaves none, unless somebody tells it.
import { pickVictim } from '../../jobs';
import { nm } from '../../text';
import type { Job } from '../../types';
import { labelOf } from '../../jobs';
import { remember } from '../../world';
import { hurt } from '../chairs/kit';
import { AUDIENCES, DENIED, PINNED, SPREAD, TALES, TOLD, UNDENIED, UNPINNED, type Audience } from '../data/tales';
import type { Tale, TaleKey } from '../types';
import { acts, anew, boss, cap, free, isAlive, known, leads, lim, me, mine, nid, noise, offers, orgs, P, skill, v2, type Ctx, type Outfit, type World, type Z } from '../kit';
import { isHome, near, outfitAt, town, usId, work } from './kit';

const yours = (w: World, t: Tale) => t.of === -1 || (t.of >= 0 && t.of === mine(w)?.id && leads(w, mine(w)));
const KEEP = 90;
/** Something worth telling has happened. `of` is -2 when it is about one man and no outfit. */
export function tell(c: Ctx, x: { k: TaleKey; of?: number; who?: number; what: string; hood: number; saw?: number; quiet?: boolean }): Tale {
  const { w } = c, t = town(w), it: Tale = { id: nid(w), k: x.k, of: x.of ?? usId(w), who: x.who ?? (x.of === undefined ? me(w).id : undefined), saw: x.saw, d: w.day, what: x.what, at: x.quiet ? [] : [x.hood], grew: 0, quiet: x.quiet, from: w.hoods[x.hood]?.name };
  t.tales.push(it); if (t.tales.length > KEEP) { const old = t.tales.findIndex((y) => y.of >= 0 && !yours(w, y)); t.tales.splice(Math.max(0, old), 1); } return it;
}
const NEXT = new WeakMap<World, Map<number, number[]>>();
/** The three neighbourhoods that are nearest to it. */
function beside(w: World, h: number): number[] {
  let m = NEXT.get(w); if (!m) NEXT.set(w, (m = new Map())); let n = m.get(h); if (!n) { const a = w.hoods[h]; m.set(h, (n = w.hoods.filter((x) => x.id !== h).sort((x, y) => Math.hypot(x.x - a.x, x.y - a.y) - Math.hypot(y.x - a.x, y.y - a.y)).slice(0, 3).map((x) => x.id))); } return n;
}
/** What one sort of person makes of all that he has heard about somebody, -100 to 100. */
export function standing(w: World, of: number, who: Audience, hood?: number): number {
  const all = (v2(w).town?.tales ?? []).filter((t) => t.of === of && !t.quiet && (hood === undefined || t.at.includes(hood))); let n = 0;
  for (const t of all) n += TALES[t.k].does[who] * (0.6 + t.grew * 0.2) * Math.min(1.6, 0.5 + t.at.length * 0.22) * Math.max(0.15, 1 - (w.day - t.d) / 2600); return Math.round(lim(n * 1.15, -100, 100));
}
export const standingOfPlayer = (w: World, who: Audience, hood?: number) => { const o = usId(w), a = standing(w, o, who, hood); return o >= 0 && leads(w, mine(w)) ? Math.round(lim(a + standing(w, -1, who, hood), -100, 100)) : a; };
/** How a story is told in the street today. */
export function told(w: World, t: Tale): string {
  const k = TALES[t.k], o = t.of === -2 ? P(w, t.who) && nm(P(w, t.who)!) : t.of === -1 ? 'you' : yours(w, t) ? 'you' : outfitAt(w, t.of)?.name ?? 'somebody', s = (t.grew ? k.big : k.say)[t.id % (t.grew ? k.big : k.say).length];
  const you = o === 'you' ? s.replace(/their own/g, 'your own').replace(/\bthey'd\b/g, 'you\'d').replace(/kept their word/g, 'kept your word').replace(/\{o\}'s/g, 'your') : t.of === -2 ? s.replace(/their word/g, P(w, t.who)?.sex === 'f' ? 'her word' : 'his word').replace(/\bthey'd\b/g, P(w, t.who)?.sex === 'f' ? 'she\'d' : 'he\'d') : s;
  const v = you.replace(/\{o\}/g, o ?? 'somebody').replace(/\{w\}/g, t.what); return cap(v);
}
export function spread(c: Ctx) {
  const { w, rng } = c, t = town(w);
  for (const x of t.tales) {
    if (x.quiet || !x.at.length || w.day - x.d > 1500) continue; const juicy = Math.max(...Object.values(TALES[x.k].does).map(Math.abs)) / 11, age = (w.day - x.d) / 365;
    if (!rng.chance(lim(0.34 * juicy * (age < 0.5 ? 1.5 : age < 1.5 ? 0.8 : 0.3), 0, 0.8))) continue;
    const from = rng.pick(x.at), to = rng.pick(beside(w, from).filter((h) => !x.at.includes(h))); if (to === undefined) continue; x.at.push(to); const p = yours(w, x) ? pickVictim(c, to, 'civilian') : undefined; if (p) x.saw = p.id;
    if (rng.chance(0.2)) x.grew = 1; const o = x.of >= 0 ? outfitAt(w, x.of) : undefined; if (o) { const d = TALES[x.k].does; known(w, o, 1.2, (d.bosses + d.street) / 14); if (yours(w, x)) noise(w, o, 'jobs', Math.max(0, -d.police) / 8); }
    // sometimes the name gets changed on the way
    if (!x.false && x.of >= 0 && rng.chance(0.03)) { const q = rng.pick(orgs(w).filter((y) => y.id !== x.of && isAlive(boss(w, y)))); if (q) { x.of = q.id; x.false = true; x.who = undefined; } }
  }
  t.tales = t.tales.filter((x) => w.day - x.d < 2600 && (x.of < 0 || outfitAt(w, x.of)));
  // the city has other people in it
  if (rng.chance(0.5)) { const o = rng.pick(orgs(w).filter((q) => q !== mine(w) && isAlive(boss(w, q)))); if (o) { const k = rng.pick<TaleKey>(['took', 'coming', 'crooks', 'lost', 'kept', 'broke', 'leaned', 'mercy']), h = o.turf[0] ?? boss(w, o)!.hood; tell(c, { k, of: o.id, what: rng.pick(SOME[k] ?? ['a thing with a truck']), hood: h }); } }
}
const SOME: Partial<Record<TaleKey, string[]>> = { took: ['the furrier\'s on the hill', 'two trucks and a trailer', 'a bank with its lights on'], coming: ['a landlord who\'d had it coming', 'a man who hit his mother'], crooks: ['a card game that wasn\'t theirs', 'a warehouse with somebody else\'s name on it'], lost: ['a safe that turned out to be a stove', 'a truck full of ice, in August'], kept: ['a boat', 'a cousin\'s wedding', 'the loan on a bakery'], broke: ['a promise about a pier', 'a promise to a widow', 'an understanding about a corner'], leaned: ['a man who sells umbrellas', 'a dentist'], mercy: ['a waiter', 'a boy who\'d taken the wrong car'] };

/** The morning after: what people will say about it, if anybody saw. */
export function jobTale(c: Ctx, job: Job, came: boolean, loud: boolean, din: number) {
  const { w, rng } = c, f = work(w).faces[job.id]; if (!f || w.player.auto) return; const big = (job.take ?? 0) > 0, saw = pickVictim(c, job.hood, 'civilian')?.id, what = `“${labelOf(job)}”`;
  if (f.hire && came) return tell(c, { k: 'hired', what, hood: job.hood, saw: f.hire.for, quiet: !loud && rng.chance(0.4) });
  if (!came) { if (loud || rng.chance(0.25)) tell(c, { k: 'lost', what, hood: job.hood, saw }); return; }
  const k: TaleKey = f.whose === 'own' ? 'own' : f.whose === 'coming' ? 'coming' : f.whose === 'crooks' ? 'crooks' : 'took';
  if (loud || rng.chance(lim(din / 150, 0.05, 0.7))) tell(c, { k, what, hood: job.hood, saw }); else if (big && rng.chance(0.6)) { const t = tell(c, { k: 'vanished', what, hood: job.hood, saw }); t.of = -3; t.who = me(w).id; } return undefined;
}

// ------------------------------------------------------------------ what can be done about a story

const at = (z: Z, id: number) => town(z.w).tales.find((t) => t.id === id);
const rivals = (z: Z): Outfit[] => orgs(z.w).filter((o) => o !== z.o && isAlive(boss(z.w, o)) && (o.turf.some((h) => near(z.w, h)) || (z.o?.grudges?.[o.id] ?? 0) > 0)).slice(0, 10);
const lies = (z: Z) => lim(0.34 + (skill(z.me, 'cunning') + skill(z.me, 'presence') - 16) * 0.025, 0.1, 0.88);
acts('tl', {
  tell: { label: 'Tell it somewhere else', hint: 'Carry it to another part of town yourself.', hours: 1, tip: 'More people hear it, and it\'s one more thing that the police have heard as well.', can: (z, t) => { const x = at(z, t); return x && yours(z.w, x) && !x.quiet ? undefined : ''; }, subs: (z, t) => z.w.hoods.filter((h) => !at(z, t)!.at.includes(h.id)).map((h) => ({ key: String(h.id), label: h.name, hint: isHome(z.w, h.id) ? 'Home.' : '' })), run: (z, t, a) => { const x = at(z, t)!; x.at.push(Number(a)); if (z.rng.chance(0.35)) x.grew = 1; known(z.w, z.o, 2, 0.5); noise(z.w, z.o, 'jobs', Math.max(0, -TALES[x.k].does.police) / 3); return anew(z.c, 'v2:toldit', TOLD); } },
  claim: { label: 'Say that it was you', hint: 'It may even be true.', hours: 1, hard: true, tip: 'It becomes a story about you, for good and ill. If it wasn\'t you, whoever did it may have something to say.', can: (z, t) => { const x = at(z, t); return !x || yours(z.w, x) || !['vanished', 'took', 'coming', 'crooks'].includes(x.k) || x.of === -2 ? '' : undefined; }, odds: (z, t) => { const x = at(z, t); return x?.of === -3 && x.who === z.me.id ? 0.95 : lies(z); }, run: (z, t) => {
    const { w } = z, x = at(z, t)!, truth = x.of === -3 && x.who === z.me.id, was = outfitAt(w, x.of); if (!truth && !z.rng.chance(lies(z))) { tell(z.c, { k: 'lost', what: 'taking the credit for something', hood: z.me.hood }); if (was) hurt(was, z.o ?? was, 8); return `Somebody asked you what colour the door was.${was ? ` ${cap(was.name)} have heard that you've been saying it.` : ''}`; }
    x.of = usId(w); x.who = z.me.id; x.quiet = undefined; if (!x.at.length) x.at.push(z.me.hood); x.false = !truth; noise(w, z.o, 'jobs', 8); known(w, z.o, 5, truth ? 2 : 0); if (was && z.o) hurt(was, z.o, 12); return truth ? 'You told them, and nobody believed you until you told them about the drain. Now nobody will stop talking about it.' : 'You told it as if you\'d been there. You\'ve told it so often now that you can remember the smell.'; } },
  deny: { label: 'Say that it wasn\'t you', hint: 'With your hand on your heart.', hours: 1, can: (z, t) => { const x = at(z, t); return x && yours(z.w, x) && !x.quiet ? undefined : ''; }, odds: lies, run: (z, t) => { const x = at(z, t)!; if (z.rng.chance(lies(z))) { x.at = x.at.slice(0, Math.floor(x.at.length / 2)); if (!x.at.length) town(z.w).tales = town(z.w).tales.filter((y) => y !== x); return anew(z.c, 'v2:denied', DENIED); } x.grew = 1; const to = beside(z.w, x.at[0] ?? z.me.hood).find((h) => !x.at.includes(h)); if (to !== undefined) x.at.push(to); return UNDENIED[0]; } },
  pin: { label: 'Tell it with another name in it', hint: 'Somebody else can have this one.', hours: 2, hard: true, tip: 'It stops being about you, and it\'s about them. If it doesn\'t take, they\'ll hear who tried.', can: (z, t) => { const x = at(z, t); return x && yours(z.w, x) && !x.quiet ? undefined : ''; }, odds: (z) => lies(z) - 0.08, subs: (z) => rivals(z).map((o) => ({ key: String(o.id), label: cap(o.name) })), run: (z, t, a) => {
    const { w } = z, x = at(z, t)!, o = w.outfits[Number(a)], b = boss(w, o); if (z.rng.chance(lies(z) - 0.08)) { x.of = o.id; x.false = true; x.who = undefined; known(w, o, 2, (TALES[x.k].does.bosses + TALES[x.k].does.street) / 5); return anew(z.c, 'v2:pinned', PINNED).replace(/\{b\}/g, o.name); }
    if (z.o) hurt(o, z.o, 11); if (b && free(w, b)) remember(w, b.id, z.me.id, { kind: 'slight', act: 'v2_pinned', w: 8 }); return `${UNPINNED[0].replace(/\{b\}/g, o.name)} ${cap(o.name)} would like to know as well.`; } },
});
export function talesView(z: Z) {
  const { w } = z, us = usId(w), all = town(w).tales, row = (t: Tale) => { const s = P(w, t.saw), k = TALES[t.k]; return { id: t.id, t: told(w, t), glad: k.glad, grew: t.grew > 0, false: !!t.false && t.of === us, who: isAlive(s) && t.saw !== z.me.id ? t.saw : undefined, how: isAlive(s) && t.saw !== z.me.id ? cap(SPREAD[t.id % SPREAD.length].replace('{p}', nm(s)).replace('her sister', s.sex === 'f' ? 'her sister' : 'his sister')) : undefined, at: t.at.map((h) => w.hoods[h]?.name).filter(Boolean), of: w.hoods.length, does: (Object.keys(AUDIENCES) as Audience[]).filter((a) => Math.abs(k.does[a]) >= 3).map((a) => ({ a: AUDIENCES[a].label, n: k.does[a] })), acts: offers(z, t.id, 'tl.tell', 'tl.deny', 'tl.pin', 'tl.claim') }; };
  return {
    says: (Object.keys(AUDIENCES) as Audience[]).map((a) => ({ key: a, ...AUDIENCES[a], n: standingOfPlayer(w, a) })), mine: all.filter((t) => yours(w, t)).slice(-14).reverse().map(row),
    untold: all.filter((t) => t.of === -3 && t.who === z.me.id).slice(-5).reverse().map(row), others: all.filter((t) => !yours(w, t) && t.of !== -3 && t.at.some((h) => near(w, h))).slice(-7).reverse().map(row),
  };
}
