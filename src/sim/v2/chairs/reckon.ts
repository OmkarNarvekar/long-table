// How a boss sees the city. Once a quarter he asks himself who could finish him, who is growing too fast, whom he needs, who would come,
// and who gains if he moves. The answers give him a line, with a name in it, and he holds it for years. Then he does something about it.
import { KEYS, myScore } from '../town/trades';
import { holdOf, ownerOf, seatOpen, seatsOf, seatValue, vacate } from '../../seats';
import { outfitHold } from '../../unions';
import { atWar, warsOf } from '../../ops';
import { age, remember } from '../../world';
import type { Seat } from '../../types';
import { under } from '../affiliates';
import { nameOf, rates } from '../regard';
import { CALLS_NOBODY, FEARS, FEARS_NOBODY, GAINS, GAINS_NOBODY, LINES, NEEDS, RISING, RISING_NOBODY, YOU } from '../data/chairs';
import type { Line, LineKey, Reckoning, RowKey } from '../types';
import { boss, cap, era, hands, has, isAlive, isInside, list, loyalty, me, mine, orgOf, P, type Ctx, type Outfit, type Person, type World } from '../kit';
import { atPeace, between, breaks, chance, city, grudge, headOf, hurt, jot, kinOrPatron, near, officeOf, pactsOf, powers, put, seems, standing, strength } from './kit';
import { ask, sellsTo } from './pacts';

/** How far somebody worries him. */
function threat(w: World, o: Outfit, q: Outfit): number {
  const ratio = seems(w, o, q) / Math.max(1, seems(w, o, o));
  return (ratio - 0.65) * (near(w, o, q) ? 34 : 17) + grudge(q, o) * 0.45 + (atWar(w, o.id, q.id) ? 24 : 0) + (headOf(w, o)?.sour[q.id] ?? 0) - outfitHold(w, o.id, q.id) * 32 - (between(w, o.id, q.id) ? 14 : 0);
}
/** This year's strength over last year's. */
export function growth(w: World, q: Outfit): number { const s = city(w).sizes[q.id] ?? []; const was = s[Math.max(0, s.length - 5)]; return s.length > 2 && was ? strength(w, q) / Math.max(6, was) : 1; }
const pick = <T,>(xs: T[], n: (x: T) => number): T | undefined => { let b: T | undefined, bn = -1e9; for (const x of xs) { const k = n(x); if (k > bn) { bn = k; b = x; } } return b; };

/** The office that a rival has or is after, and that he would rather nobody had. */
function chairToKeep(w: World, o: Outfit, x: Outfit): Seat | undefined {
  return pick(seatsOf(w).filter((s) => seatOpen(w, s) && s.holder !== undefined && !['owned', 'crusader'].includes(holdOf(w, s, o.id)) && (ownerOf(w, s) === x.id || ownerOf(w, s) === undefined)), (s) => seatValue(w, s, x) + (ownerOf(w, s) === x.id ? 2 : 0));
}
const weak = (w: World, q: Outfit) => { const b = boss(w, q); return (b && age(w, b) >= 70 ? 1 : 0) + (b && isInside(w, b) ? 1.4 : 0) + (q.cash < 0 ? 0.8 : 0) + (q.shaky && q.shaky.until > w.day ? 1.2 : 0) + warsOf(w, q.id).length * 0.5; };

/** What he says about the player when the player isn't there. */
function ofYou(c: Ctx, o: Outfit, b: Person): { o?: number; t: string } {
  const { w, rng } = c, p = me(w), u = mine(w), like = loyalty(w, b.id, p.id), r = rates(w).find((x) => x.who === b.id)?.n ?? 0, say = (k: keyof typeof YOU) => ({ o: u?.id, t: put(w, rng.pick(YOU[k]), {}, b) });
  if (u === o) return say('own');
  if (like < -25 || (u && grudge(o, u) > 40)) return say('hated');
  if (u && orgOf(w, u).tier <= 2 && seems(w, o, u) > strength(w, o) * 0.95) return say('big');
  if (like > 25) return say('liked');
  if (r > 25 || KEYS.some((k) => myScore(w, k) >= 40)) return say(has(b, 'paranoid') || r > 75 ? 'wary' : 'useful');
  return say(u && nameOf(w, u) > 18 ? 'small' : 'none');
}

export function reckon(c: Ctx, o: Outfit, all = powers(c.w)): Reckoning {
  const { w, rng } = c, b = boss(w, o)!, ct = city(w), had = headOf(w, o), rows: Reckoning['rows'] = {}, others = all.filter((q) => q !== o);
  const r: Reckoning = (ct.heads[b.id] = { of: o.id, d: w.day, line: had?.line ?? { k: 'grow', since: w.day }, rows, told: had?.told ?? {}, sour: had?.sour ?? {} });
  for (const k of Object.keys(r.told)) if (r.told[Number(k)].until <= w.day) delete r.told[Number(k)];
  for (const k of Object.keys(r.sour)) if ((r.sour[Number(k)] -= 3) <= 0) delete r.sour[Number(k)];
  const row = (k: RowKey, q: Outfit | undefined, lines: readonly string[], none: readonly string[] = [], more = {}) => { rows[k] = { o: q?.id, t: put(w, rng.pick(q ? lines : none.length ? none : lines), { x: q, ...more }, b) }; };
  const worry = new Map(others.map((q) => [q.id, threat(w, o, q)])), fears = pick(others.filter((q) => worry.get(q.id)! > 13), (q) => worry.get(q.id)!);
  row('fears', fears, FEARS, FEARS_NOBODY);
  const mid = [...all].map((q) => strength(w, q)).sort((x, y) => x - y)[Math.floor(all.length / 2)] ?? 1;
  const loud = (q: Outfit) => (growth(w, q) - 1) * 2.4 + Math.max(0, seems(w, o, q) / mid - 1.45);
  const rising = pick(others.filter((q) => loud(q) > 0.42 && seems(w, o, q) > mid * 0.95 && !kinOrPatron(w, o, q)), loud);
  row('rising', rising, growth(w, rising ?? o) > 1.12 ? [RISING[0]] : [RISING[1]], RISING_NOBODY, { pct: `${Math.round((growth(w, rising ?? o) - 1) * 100)}%` });
  const foe = rising ?? fears, foes = foe && others.filter((q) => q !== foe && atPeace(w, o, q) && !kinOrPatron(w, q, foe)), friend = foe && pick(foes!, (q) => (headOf(w, q)?.rows.fears?.o === foe.id ? 30 : 0) + (headOf(w, q)?.rows.rising?.o === foe.id ? 22 : 0) + grudge(q, foe) * 0.5 - grudge(q, o) * 0.6 - grudge(o, q) * 0.4 + strength(w, q) * 0.2 - (r.sour[q.id] ?? 0));
  const best = pick(seatsOf(w).filter((s) => seatOpen(w, s) && s.holder !== undefined && !['owned', 'crusader'].includes(holdOf(w, s, o.id))), (s) => seatValue(w, s, o));
  const rich = pick(others.filter((q) => atPeace(w, o, q)), (q) => q.cash), hot = o.turf.reduce((n, h) => n + w.hoodState[h].heat, 0) / Math.max(1, o.turf.length);
  if (o.cash < era(w, 300)) row('needs', rich, NEEDS.money); else if (foe && friend && !standing(w, o.id, foe.id).length) row('needs', friend, NEEDS.ally); else if (hot > 55) row('needs', undefined, NEEDS.quiet); else if (best && seatValue(w, best, o) > 3) row('needs', undefined, NEEDS.seat, [], { s: officeOf(best) }); else row('needs', undefined, NEEDS.none);
  // who would come: those who have said so, those who married in, and the gangs that answer to him
  const come = others.filter((q) => pactsOf(w, o.id).some((p) => p.k === 'stand' && (p.a === q.id || p.b === q.id)) || outfitHold(w, o.id, q.id) > 0.4), gangs = under(w, o).filter((d) => d.leash > 45).length;
  rows.calls = { o: come[0]?.id, t: come.length || gangs ? cap(`${list([...come.map((q) => q.name), ...(gangs ? [`${gangs === 1 ? 'the gang' : `${gangs} gangs`} that ${gangs === 1 ? 'answers' : 'answer'} to him`] : [])])}.${has(b, 'proud') ? ' He says that there are more.' : ''}`) : rng.pick(CALLS_NOBODY) };
  if (b.sex === 'f') rows.calls.t = put(w, rows.calls.t, {}, b);
  const at = foe ?? others.find((q) => atWar(w, o.id, q.id));
  row('gains', at && pick(others.filter((q) => q !== at && near(w, q, o) && near(w, q, at)), (q) => strength(w, q)), GAINS, GAINS_NOBODY);
  rows.you = ofYou(c, o, b);
  r.line = choose(c, o, b, r, { fears, rising, others, hot, worry }); says(c, o, r); return r;
}

function choose(c: Ctx, o: Outfit, b: Person, r: Reckoning, x: { fears?: Outfit; rising?: Outfit; others: Outfit[]; hot: number; worry: Map<number, number> }): Line {
  if (hands(c.w, o) && c.w.v2?.high?.line) { const l = c.w.v2.high.line; return { k: l.k, o: l.o, since: l.since }; }   // he chooses his own
  const { w, rng } = c, me0 = strength(w, o), t = (k: string, n: number) => (has(b, k) ? n : 0), out: [Line, number][] = [], add = (k: LineKey, n: number, q?: Outfit, seat?: number) => { if (n > 0) out.push([{ k, o: q?.id, seat, since: w.day }, n]); };
  if (x.rising) add('hold', 1.5 + t('ambitious', 0.4) - t('coward', 0.8) + (standing(w, o.id, x.rising.id).length ? 0.8 : 0), x.rising);
  if (x.fears) { add('hold', 0.9 + t('hotblooded', 0.5) + t('paranoid', 0.4) - t('coward', 0.7), x.fears); if (atPeace(w, o, x.fears) && grudge(o, x.fears) < 60) add('court', 0.7 + t('coward', 0.9) + t('shy', 0.7) + t('patient', 0.3) - t('proud', 0.6), x.fears); }
  const acc = pick(x.others, (q) => grudge(o, q)), n = acc ? grudge(o, acc) : 0; if (acc && n > 40) add('repay', n / 55 + t('vindictive', 0.8) - t('forgiving', 0.7), acc);
  const fight = w.wars.find((q) => !q.ended && q.a !== o.id && q.b !== o.id && x.others.some((y) => y.id === q.a) && x.others.some((y) => y.id === q.b)); if (fight) add('bleed', 0.7 + t('patient', 0.6) + t('greedy', 0.5) + t('shy', 0.3), pick(x.others.filter((q) => q.id === fight.a || q.id === fight.b), (q) => x.worry.get(q.id)!));
  const prey = pick(x.others.filter((q) => near(w, o, q) && !kinOrPatron(w, o, q) && !between(w, o.id, q.id) && seems(w, o, q) < me0 * 0.85), (q) => weak(w, q) + (1 - seems(w, o, q) / me0)); if (prey) add('swallow', 0.45 + weak(w, prey) * 0.45 + t('ambitious', 0.5) + t('greedy', 0.4) - t('merciful', 0.3), prey);
  const rival = x.rising ?? x.fears, s = rival && chairToKeep(w, o, rival); if (s) add('deny', 0.5 + t('patient', 0.4) + t('oldschool', 0.2), rival, s.id);
  add('quiet', x.hot / 60 + t('shy', 0.4) + t('coward', 0.3) + ((o.heat ?? 0) > 60 ? 0.6 : 0) - 0.3); add('grow', 0.55 + t('ambitious', 0.3));
  // a line is held for years, while there is still something at the other end of it
  const l = r.line, q = l.o !== undefined ? w.outfits[l.o] : undefined, same = out.find(([k]) => k.k === l.k && k.o === l.o), good = l.k === 'grow' || l.k === 'quiet' ? !!same : x.others.includes(q!) && (l.k !== 'bleed' || !!fight) && (l.k !== 'repay' || n > 25) && (l.k !== 'deny' || (w.seats?.some((z) => z.id === l.seat && holdOf(w, z, o.id) !== 'owned') ?? false)) && (l.k !== 'swallow' || !between(w, o.id, l.o!));
  if (good && w.day - l.since < 1600 && !(same === undefined && rng.chance(0.2)) && !rng.chance(l.k === 'grow' || l.k === 'quiet' ? 0.3 : 0.05)) return l;
  const next = rng.weighted(out, ([, n0]) => Math.max(0.02, n0) ** 2)?.[0] ?? { k: 'grow' as const, since: w.day }; return next.k === l.k && next.o === l.o ? l : next;
}
/** Puts the line into words, for whoever finds out. */
export function says(c: Ctx, o: Outfit, r: Reckoning) { const { w } = c, l = r.line, s = w.seats?.find((x) => x.id === l.seat); r.rows.next = { o: l.o, t: put(w, c.rng.pick(LINES[l.k].t), { x: l.o !== undefined ? w.outfits[l.o] : undefined, s: s && officeOf(s) }, boss(w, o)) }; }

/** The ordinary business between neighbours, whatever else is going on: a border that costs them both money, or an official they both want. */
function neighbours(c: Ctx, o: Outfit, r: Reckoning) {
  const { w, rng } = c; if (!rng.chance(0.16)) return; const l = r.line, q = rng.pick(powers(w).filter((x) => x !== o && x.id !== (['hold', 'swallow', 'repay'].includes(l.k) ? l.o : -1) && atPeace(w, o, x) && near(w, o, x) && !between(w, o.id, x.id) && grudge(o, x) < 45)); if (!q) return;
  const s = rng.pick((w.seats ?? []).filter((x) => x.kin === undefined && x.payroll[o.id] !== undefined && x.payroll[q.id] === undefined && seatValue(w, x, q) > 2.5)), h = rng.pick(o.turf.filter((x) => q.turf.includes(x)));
  if (s && rng.chance(0.4)) ask(c, o, q, { k: 'share', seat: s.id }, `Both of them wanted ${officeOf(s)}, and it was cheaper to have half each than to bid.`);
  else if (h !== undefined && rng.chance(0.45)) ask(c, o, q, { k: 'share', hood: h }, `They had been spoiling each other's trade in ${w.hoods[h].name}, and had both noticed.`);
  else ask(c, o, q, { k: 'leave' }, 'It was costing both of them more to watch each other than there was to steal.');
}
/** A season's work on the line. */
function pursue(c: Ctx, o: Outfit, r: Reckoning) {
  const { w, rng } = c, l = r.line, x = l.o !== undefined ? w.outfits[l.o] : undefined, all = powers(w), why = LINES[l.k].label; if (hands(w, o)) return;
  if (o.cash < era(w, 300)) { const q = pick(all.filter((y) => y !== o && atPeace(w, o, y) && y.cash > era(w, 3000) && grudge(y, o) < 25), (y) => y.cash); if (q && rng.chance(0.4)) ask(c, q, o, { k: 'lend', sum: Math.round(Math.min(q.cash * 0.3, era(w, 4000)) / 50) * 50 }, 'He was short, and it was that or sell somebody.'); return; }
  if (!x) { if (l.k === 'quiet' && r.rows.fears?.o !== undefined && rng.chance(0.3)) ask(c, o, w.outfits[r.rows.fears.o], { k: 'leave' }, 'He wanted one thing less to listen for at night.'); return; }
  if (x.dissolved) return;
  if (l.k === 'hold') {
    const have = standing(w, o.id, x.id);
    if (!have.length || (have.length < 2 && rng.chance(0.25))) { const q = pick(all.filter((y) => y !== o && y !== x && !have.includes(y) && atPeace(w, o, y) && !kinOrPatron(w, y, x) && !between(w, y.id, x.id)), (y) => (headOf(w, y)?.rows.fears?.o === x.id ? 25 : 0) + (headOf(w, y)?.rows.rising?.o === x.id ? 25 : 0) + (r.rows.needs?.o === y.id ? 12 : 0) + grudge(y, x) * 0.4 - grudge(y, o) * 0.6 + rng.next() * 12); if (q && rng.chance(0.75)) ask(c, o, q, { k: 'stand', against: x.id }, `${cap(x.name)} were getting too big for either of them.`); }
    else if (atPeace(w, o, x) && strength(w, o) + have.reduce((n, q) => n + strength(w, q) * 0.7, 0) > seems(w, o, x) * 1.1 && rng.chance(0.35)) { hurt(o, x, 14); jot(w, o, `${o.name} have started to pick quarrels with ${x.name}`, 'He had somebody beside him at last, and it was this year or never.'); }
  } else if (l.k === 'court') {
    if (!between(w, o.id, x.id) && rng.chance(0.6)) { const h = o.turf.find((k) => x.turf.includes(k)); ask(c, o, x, h !== undefined && rng.chance(0.4) ? { k: 'share', hood: h } : { k: 'leave' }, `He was afraid of ${x.name}, and thought that it would be cheaper to be liked.`); }
    else if (o.cash > era(w, 2000)) { const n = Math.min(o.cash * 0.08, era(w, 600)), b = boss(w, x); o.cash -= n; x.cash += n; hurt(x, o, -8); if (b && o.boss !== undefined) remember(w, b.id, o.boss, { kind: 'esteem', act: 'v2_gift', w: 6 }); jot(w, o, `${o.name} sent ${x.name} a present, and a card with it`, why); }
  } else if (l.k === 'bleed') { const war = w.wars.find((q) => !q.ended && (q.a === x.id || q.b === x.id)); if (war) sellsTo(c, o, war); }
  else if (l.k === 'swallow') { hurt(o, x, 7); if (rng.chance(0.3)) jot(w, o, `men from ${o.name} have been measuring the windows of a place that belongs to ${x.name}`, `${cap(x.name)} looked weak, and it had been noticed.`); }
  else if (l.k === 'deny') { const s = w.seats?.find((q) => q.id === l.seat); if (s && ownerOf(w, s) === x.id && s.kin === undefined && rng.chance(0.14)) { const p = P(w, s.holder); vacate(c, s, 'removed'); jot(w, o, `${p ? `${p.first} ${p.last}` : 'somebody'} had to give up being ${officeOf(s)}, after a photograph`, `${cap(x.name)} owned that chair. Now nobody does, and ${o.name} paid for the photographer.`, true); hurt(x, o, 6); } }
  else if (l.k === 'repay') hurt(o, x, 5);
}

/** Everybody reckons, and then everybody moves. The first time, they only reckon. */
export function quarter(c: Ctx) {
  const { w } = c, ct = city(w), all = powers(w), first = !Object.keys(ct.heads).length;
  for (const o of all) (ct.sizes[o.id] = [...(ct.sizes[o.id] ?? []), Math.round(strength(w, o) * 10) / 10].slice(-8));
  for (const id of Object.keys(ct.heads)) { const p = P(w, Number(id)), h = ct.heads[Number(id)]; if (!isAlive(p) || w.outfits[h.of]?.boss !== p.id || w.outfits[h.of].dissolved) delete ct.heads[Number(id)]; }
  for (const id of Object.keys(ct.sizes)) if (!w.outfits[Number(id)] || w.outfits[Number(id)].dissolved) delete ct.sizes[Number(id)];
  for (const o of c.rng.shuffle([...all])) { const r = reckon(c, o, all); if (!first) { pursue(c, o, r); if (!hands(w, o)) neighbours(c, o, r); } }
}
export { chance, breaks };

// ------------------------------------------------------------------ what the base game asks
/** What an account is worth when he thinks about war: his line, his captains, and what he has promised. */
export function weighs(w: World, o: Outfit, x: Outfit, n: number): number {
  const r = headOf(w, o); if (!r || n <= 0) return n; const p = between(w, o.id, x.id), l = r.line, on = l.o === x.id;
  return Math.max(0, (n + (on && l.k === 'hold' ? 17 : on && l.k === 'swallow' ? 10 : on && l.k === 'repay' ? 10 : 0)) * (p ? 0.25 : 1) * (on && l.k === 'court' ? 0.4 : 1) * (r.rows.fears?.o === x.id && !standing(w, o.id, x.id).length ? 0.75 : 1));
}
export const brings = (w: World, o: Outfit, x: Outfit): number => (v2City(w) ? standing(w, o.id, x.id).reduce((n, q) => n + strength(w, q) * 0.6, 0) : 0);
const v2City = (w: World) => w.v2?.city;
export function wants(w: World, o: Outfit, owner: number | undefined): number { const l = headOf(w, o)?.line; return !l || owner === undefined || l.o !== owner ? 0 : l.k === 'swallow' ? 5 : l.k === 'hold' ? 3 : l.k === 'repay' ? 2 : l.k === 'court' ? -8 : 0; }
export function worth(w: World, s: Seat, o: Outfit): number { const r = headOf(w, o); if (!r) return 0; const l = r.line, x = r.rows.rising?.o ?? r.rows.fears?.o, q = x !== undefined ? w.outfits[x] : undefined; return (l.k === 'deny' && l.seat === s.id ? 12 : 0) + (q && !q.dissolved ? seatValue(w, s, q) * 0.3 : 0); }
export function sways(w: World, m: { kind: string; outfit?: number; killer?: number; war?: number }, o: Outfit): number {
  const l = headOf(w, o)?.line; if (!l) return 0; const war = w.wars.find((x) => x.id === m.war);
  if (m.kind === 'seat') return l.o === m.outfit ? (l.k === 'court' ? 3 : -4) : between(w, o.id, m.outfit ?? -1) ? 2 : 0;
  if (m.kind === 'sanction') return l.o === m.killer ? (l.k === 'court' ? -4 : 4) : between(w, o.id, m.killer ?? -1) ? -3 : 0;
  if (m.kind === 'peace' && war) return l.k === 'bleed' && (l.o === war.a || l.o === war.b) ? -5 : 0;
  return 0;
}
