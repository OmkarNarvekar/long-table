// The city from any man's chair, as far as the player has found out. Everything he knows is what was so on the day he heard it. From here
// he can ask, tell a man something that isn't true, sell what he knows, offer terms, and see to whatever is in his coat.
import { ownChair, waitingHigh } from '../high/page';
import { age } from '../../world';
import { director } from '../../director';
import { atWar, warsOf } from '../../ops';
import { He, he, him, nm } from '../../text';
import { remember } from '../../world';
import { BENT, NOTHING, PACTS, POLICY, ROWS, SOURCES, TALE_BAD, TALES } from '../data/chairs';
import { rate, regardOf } from '../regard';
import type { PactKind, RowKey } from '../types';
import { acts, boss, cap, cred, era, free, has, isAlive, isInside, known, leads, lim, loyalty, me, members, mine, offers, orgOf, P, pay, skill, $, type Ctx, type Outfit, type Part, type Person, type World, type Z } from '../kit';
import { atPeace, between, breaks, chance, city, grudge, headOf, hurt, isBossOf, isPower, jot, livePacts, mineIn, near, otherIn, pactsOf, powers, seems, strength, what } from './kit';
import * as reckons from './reckon';
import * as pacts from './pacts';
import * as captains from './captains';
import * as errand from './errand';

const { capos, captain, borderOf, borderLine, policyLine } = captains;
const KEYS = Object.keys(ROWS) as RowKey[];
/** Everybody with a chair: the bosses, and the captains that the player would know of. */
export function sitters(w: World): { p: Person; o: Outfit; boss: boolean }[] {
  const u = mine(w), home = new Set([...(u?.turf ?? []), me(w).hood]);
  return powers(w).sort((a, b) => strength(w, b) - strength(w, a)).flatMap((o) => [{ p: boss(w, o)!, o, boss: true }, ...capos(w, o).filter((p) => o === u || o.turf.some((h) => home.has(h)) || city(w).known[p.id]).slice(0, 7).map((p) => ({ p, o, boss: false }))]).filter((x) => x.p.id !== me(w).id);
}
const sitter = (z: Z, id: number) => { const p = P(z.w, id), o = p && p.outfitId !== null ? z.w.outfits[p.outfitId] : undefined; return isAlive(p) && isPower(z.w, o) && p.id !== z.me.id && (o.boss === p.id || p.rank === 'capo') ? { p, o, boss: o.boss === p.id } : undefined; };
const NAMED_PACT = (id: number) => `pact${id}`;

/** What there still is to find out about him. */
export function hidden(w: World, x: { p: Person; o: Outfit; boss: boolean }): string[] {
  const k = city(w).known[x.p.id] ?? {}, fresh = (r: RowKey | 'own') => (k[r] ? w.day - k[r]!.d < 300 : false);
  if (!x.boss) return [...(captain(w, x.p) && !fresh('own') ? ['own'] : []), ...(borderOf(w, x.p.id) && !city(w).seen.includes(borderOf(w, x.p.id)!.id) ? ['border'] : [])];
  const h = headOf(w, x.o); return [...(h ? KEYS.filter((r) => h.rows[r] && !fresh(r)) : []), ...pactsOf(w, x.o.id).filter((p) => p.secret && !city(w).seen.includes(p.id)).map((p) => NAMED_PACT(p.id))];
}
/** Find out one thing. */
export function findOut(c: Ctx, x: { p: Person; o: Outfit; boss: boolean }, key: string, how: string): string {
  const { w } = c, ct = city(w), k = (ct.known[x.p.id] ??= {});
  if (key.startsWith('pact')) { const p = livePacts(w).find((q) => NAMED_PACT(q.id) === key); if (!p) return ''; ct.seen.push(p.id); return `${pacts.line(w, p)}. Nobody is supposed to know.`; }
  if (key === 'border') { const b = borderOf(w, x.p.id); if (!b) return ''; ct.seen.push(b.id); return borderLine(w, x.p, b); }
  if (key === 'own') { const cp = captain(w, x.p); if (!cp) return ''; k.own = { d: w.day, t: policyLine(w, x.p, cp), how }; return k.own.t; }
  const r = headOf(w, x.o)?.rows[key as RowKey]; if (!r) return ''; k[key as RowKey] = { d: w.day, t: r.t, how }; return `${ROWS[key as RowKey].label}: ${r.t.charAt(0).toLowerCase() === r.t.charAt(0) ? r.t : r.t}`;
}
const askOdds = (z: Z, t: number) => { const x = sitter(z, t); return x ? lim(0.42 + (skill(z.me, 'cunning') - 8) * 0.025 + (x.o === z.o ? 0.18 : 0) + regardOf(z.w) / 400 + (members(z.w, x.o).some((p) => loyalty(z.w, p.id, z.me.id) > 30) ? 0.15 : 0) - (has(x.p, 'paranoid') ? 0.1 : 0), 0.12, 0.93) : 0; };
const taleOdds = (z: Z, t: number) => { const x = sitter(z, t); return x ? lim(0.3 + (skill(z.me, 'cunning') + skill(z.me, 'presence') - 16) * 0.02 + loyalty(z.w, x.p.id, z.me.id) / 200 + regardOf(z.w) / 350 + (has(x.p, 'trusting') ? 0.15 : 0) + (has(x.p, 'paranoid') ? 0.08 : 0) - (has(x.p, 'sharp') ? 0.12 : 0), 0.08, 0.9) : 0; };
/** What the player knows that this one doesn't, and would pay for. */
function news(z: Z, x: { p: Person; o: Outfit; boss: boolean }): { key: string; label: string; n: number }[] {
  const { w } = z, ct = city(w), out: { key: string; label: string; n: number }[] = []; if (!x.boss) return out;
  for (const p of livePacts(w)) if (p.secret && ct.seen.includes(p.id) && !p.out.includes(x.o.id) && p.a !== x.o.id && p.b !== x.o.id && !mineIn(w, p)) out.push({ key: String(p.id), label: pacts.line(w, p), n: p.against === x.o.id ? 320 : 110 });
  for (const b of ct.borders) if (ct.seen.includes(b.id)) for (const id of [b.a, b.b]) if (P(w, id)?.outfitId === x.o.id && id !== z.me.id) out.push({ key: String(b.id), label: `${nm(P(w, id)!)} has a quiet deal in ${w.hoods[b.hood].name}`, n: 160 });
  return out.sort((a, b) => b.n - a.n).slice(0, 6);
}
const fee = (w: World, n: number) => era(w, n);
/** Can the player's outfit make terms at all? */
const speaks = (z: Z) => !!z.o && leads(z.w, z.o) && isPower(z.w, z.o);
function terms(z: Z, o: Outfit): { key: string; label: string; hint: string; t: pacts.Terms }[] {
  const { w } = z, u = z.o!, out: { key: string; label: string; hint: string; t: pacts.Terms }[] = [], word = (t: pacts.Terms) => { const n = pacts.willing(w, o, u, t); return n > 0.65 ? 'He would, probably.' : n > 0.4 ? 'He might.' : n > 0.2 ? 'He\'d have to be in a good mood.' : 'He\'d laugh.'; }, add = (key: string, label: string, t: pacts.Terms) => out.push({ key, label, hint: word(t), t });
  if (!between(w, u.id, o.id, 'leave')) add('leave', PACTS.leave.label, { k: 'leave' });
  for (const h of u.turf.filter((q) => o.turf.includes(q)).slice(0, 2)) if (!between(w, u.id, o.id, 'share')) add(`share${h}`, `Share ${w.hoods[h].name}`, { k: 'share', hood: h });
  for (const s of (w.seats ?? []).filter((q) => (q.payroll[u.id] !== undefined) && q.payroll[o.id] === undefined && q.kin === undefined).slice(0, 2)) if (!between(w, u.id, o.id, 'share')) add(`seat${s.id}`, `Share ${what(w, { seat: s.id })}`, { k: 'share', seat: s.id });
  for (const x of powers(w).filter((q) => q !== o && q !== u && !between(w, u.id, q.id)).sort((a, b) => grudge(o, b) + (headOf(w, o)?.rows.fears?.o === b.id ? 40 : 0) - grudge(o, a) - (headOf(w, o)?.rows.fears?.o === a.id ? 40 : 0)).slice(0, 4)) if (!pactsOf(w, u.id).some((p) => p.k === 'stand' && p.against === x.id && otherIn(w, p, u.id) === o)) add(`stand${x.id}`, `Stand together against ${x.name}`, { k: 'stand', against: x.id });
  const sum = fee(w, 2000); if (u.cash > sum && !between(w, u.id, o.id, 'lend')) out.push({ key: 'lend', label: `Lend them ${$(sum)}`, hint: 'You\'d get it back with a quarter on top, or you\'d have been told something about them.', t: { k: 'lend', sum } });
  return out;
}

acts('ch', {
  ask: { label: 'Ask about him', hint: 'Of somebody who sees him every day.', hours: 1, tip: 'You find out one thing that you didn\'t know. It\'s true on the day that you hear it, and he may change his mind afterwards. Cunning helps, and so does having a friend among his men.', can: (z, t) => { const x = sitter(z, t); return !x ? '' : hidden(z.w, x).length ? undefined : 'You know as much as his wife does. Give it a few months.'; }, odds: askOdds, run: (z, t) => {
    const x = sitter(z, t)!; if (!z.rng.chance(askOdds(z, t))) { const s = z.rng.pick(NOTHING); return x.p.sex === 'f' ? s.replace(/\bHe\b/g, 'She').replace(/\bhe\b/g, 'she').replace(/\bHis\b/g, 'Her').replace(/\bhis\b/g, 'her') : s; }
    const how = z.rng.pick(SOURCES), h = hidden(z.w, x), first = h.filter((k) => k === 'next' || k === 'fears'), key = z.rng.chance(0.4) && first.length ? z.rng.pick(first) : z.rng.pick(h); return `${findOut(z.c, x, key, x.p.sex === 'f' ? how.replace(/\bhis\b/g, 'her').replace(/\bhe\b/g, 'she').replace(/\bhim\b/g, 'her') : how)} You had it ${x.p.sex === 'f' ? how.replace(/\bhis\b/g, 'her').replace(/\bhe\b/g, 'she').replace(/\bhim\b/g, 'her') : how}.`;
  } },
  tale: { label: 'Tell him something', hint: 'It needn\'t be so.', hours: 1, tip: 'A boss goes by what he believes. Make a rival look strong, and he looks for friends. Make them look weak, and he looks for his coat. If he doesn\'t believe it, he\'ll wonder why you said it.', can: (z, t) => { const x = sitter(z, t); return !x || !x.boss ? '' : undefined; }, odds: taleOdds, subs: (z, t) => { const x = sitter(z, t)!; return powers(z.w).filter((o) => o !== x.o && o !== z.o).slice(0, 7).flatMap((o) => (Object.keys(TALES) as (keyof typeof TALES)[]).map((k) => ({ key: `${k}.${o.id}`, label: `${cap(o.name)}: ${TALES[k].label.toLowerCase()}`, hint: TALES[k].hint }))); }, run: (z, t, a) => {
    const { w, rng } = z, x = sitter(z, t)!, [k, id] = a.split('.') as [keyof typeof TALES, string], r = headOf(w, x.o) ?? reckons.reckon(z.c, x.o), q = w.outfits[Number(id)];
    if (!rng.chance(taleOdds(z, t))) { remember(w, x.p.id, z.me.id, { kind: 'slight', act: 'v2_tale', w: 7 }); return rng.pick(TALE_BAD).replace(/^He\b/, He(x.p)).replace(/ he /g, ` ${he(x.p)} `); }
    if (k === 'lunch') { r.sour[q.id] = Math.min(40, (r.sour[q.id] ?? 0) + 26); } else r.told[q.id] = { x: k === 'strong' ? 1.45 : 0.62, until: w.day + 540 };
    reckons.reckon(z.c, x.o); jot(w, x.o, `${nm(x.p)} has changed ${he(x.p) === 'he' ? 'his' : 'her'} mind about ${q.name}`, `${nm(z.me)} had told ${him(x.p)} something, and it wasn't so.`); return rng.pick(TALES[k].ok).replace(/\bHe\b/g, He(x.p)).replace(/\bhe\b/g, he(x.p)).replace(/ his /g, x.p.sex === 'f' ? ' her ' : ' his ');
  } },
  sell: { label: 'Sell him something true', hint: 'He\'d pay to know it.', hours: 1, tip: 'What you\'ve found out is worth money to whoever it\'s about. It stops being worth anything once they all know.', can: (z, t) => { const x = sitter(z, t); return !x || !x.boss || !news(z, x).length ? '' : undefined; }, subs: (z, t) => news(z, sitter(z, t)!).map((n) => ({ key: n.key, label: n.label, hint: `About ${$(fee(z.w, n.n))}.` })), run: (z, t, a) => {
    const { w, rng } = z, x = sitter(z, t)!, n = news(z, x).find((q) => q.key === a)!, p = livePacts(w).find((q) => q.id === Number(a)), b = city(w).borders.find((q) => q.id === Number(a)), got = fee(w, n.n); pay(w, got, `${x.o.name}, for something that you knew`); x.o.cash -= got; rate(w, x.p, 10, 'talk', 'told him something true, before anybody else did');
    if (p) { pacts.learns(z.c, x.o, p, 'You told them.'); reckons.reckon(z.c, x.o); if (rng.chance(0.22)) { for (const id of [p.a, p.b]) { const o = w.outfits[id], q = boss(w, o); if (q && q.id !== z.me.id) remember(w, q.id, z.me.id, { kind: 'betrayal', act: 'v2_sold_it', w: 18 }); } known(w, z.o, 2, -6); return `He paid you ${$(got)}. He asked how you came to know it, and you said that people talk. They do. By the weekend, somebody had told them that it was you.`.replace(/^He\b/, He(x.p)).replace(/ He asked/, ` ${He(x.p)} asked`); } }
    else if (b) { const q = P(w, P(w, b.a)?.outfitId === x.o.id ? b.a : b.b); if (q) { captains.found(z.c, b, q); remember(w, q.id, z.me.id, { kind: 'betrayal', act: 'v2_told_boss', w: 22 }); } }
    return `${He(x.p)} paid you ${$(got)}, and thanked you, and went to stand by the window.`;
  } },
  terms: { label: 'Offer him terms', hint: 'An understanding, between your people and his.', hours: 2, tip: 'Leave each other alone, share something, stand together against somebody, or lend. How likely he is to say yes depends on whom he\'s afraid of, and on how you\'ve kept your word before.', can: (z, t) => { const x = sitter(z, t); return !x || !x.boss || !speaks(z) || x.o === z.o ? '' : !atPeace(z.w, z.o!, x.o) ? 'You\'re at war with him. That\'s a different sort of talk.' : undefined; }, subs: (z, t) => terms(z, sitter(z, t)!.o).map(({ key, label, hint }) => ({ key, label, hint })), run: (z, t, a) => {
    const { w, rng } = z, x = sitter(z, t)!, it = terms(z, x.o).find((q) => q.key === a)!, n = it.t.k === 'lend' ? 0.95 : pacts.willing(w, x.o, z.o!, it.t); if (!rng.chance(n)) { hurt(x.o, z.o!, 2); return `${He(x.p)} heard you out. ${He(x.p)} said that ${he(x.p)} would think about it, in the voice that people use for that.`; }
    const p = pacts.agree(z.c, z.o!, x.o, it.t, 'You went and asked.'); return `${pacts.line(w, p)}. ${p.secret ? 'Nobody is to know. You left by the kitchen.' : `${He(x.p)} walked you to the door, so that the street could see it.`}`;
  } },
  border: { label: 'Leave each other\'s streets alone', hint: 'You and him, and neither of your bosses.', hours: 1, tip: 'A quiet deal between two captains. Your places in that neighbourhood and his are left alone. If your boss finds out, you\'ll have to explain it.', can: (z, t) => { const x = sitter(z, t); return !x || x.boss || z.me.rank !== 'capo' || !z.o || !isPower(z.w, z.o) || x.o === z.o || !near(z.w, z.o, x.o) ? '' : borderOf(z.w, z.me.id) ? 'You\'ve got one of those already, and one is enough to hide.' : borderOf(z.w, x.p.id) ? 'He seems to be suited already.' : undefined; }, odds: (z, t) => { const x = sitter(z, t)!, k = captain(z.w, x.p)?.k; return chance(0.4 + loyalty(z.w, x.p.id, z.me.id) / 150 + (k === 'safe' || k === 'son' || k === 'own' ? 0.25 : 0) - (k === 'street' ? 0.2 : 0)); }, run: (z, t) => {
    const x = sitter(z, t)!, k = captain(z.w, x.p)?.k; if (!z.rng.chance(chance(0.4 + loyalty(z.w, x.p.id, z.me.id) / 150 + (k === 'safe' || k === 'son' || k === 'own' ? 0.25 : 0) - (k === 'street' ? 0.2 : 0)))) return `${He(x.p)} said that ${he(x.p)} hadn't heard that, and that you hadn't said it.`;
    const h = x.o.turf.find((q) => z.o!.turf.includes(q)) ?? x.p.hood, b = captains.strikeBorder(z.w, z.me, x.p, h); city(z.w).seen.push(b.id); return `You shook hands over a plate of clams. ${z.w.hoods[h].name} is going to be a very quiet place.`;
  } },
  break: { label: 'Break it', hint: 'Before the day. Everybody will hear.', hard: true, tip: 'You\'re free of it, and so are they. Whoever gave his word for you looks a fool, your own word is worth less for ten years, and the next man will want to know why he should believe you.', can: (z, t) => { const p = livePacts(z.w).find((q) => q.id === t); return p && speaks(z) && mineIn(z.w, p) ? undefined : ''; }, run: (z, t) => { const p = livePacts(z.w).find((q) => q.id === t)!; pacts.breakIt(z.c, p, z.o!, 'You had your reasons.'); return 'You sent a boy to say so. He came back faster than he went.'; } },
});

const SIZE = (n: number, mid: number) => (n > mid * 1.6 ? 'far bigger than most' : n > mid * 1.15 ? 'one of the big ones' : n > mid * 0.8 ? 'middling' : 'on the small side');
export function chairsView(z: Z, arg?: unknown) {
  const { w } = z, ct = city(w), all = sitters(w), who = Number((arg as { who?: number } | undefined)?.who), x = all.find((q) => q.p.id === who) ?? (Number.isFinite(who) ? sitter(z, who) : undefined) ?? all.find((q) => q.boss && Object.keys(ct.known[q.p.id] ?? {}).length) ?? all[0], str = powers(w).map((o) => strength(w, o)).sort((a, b) => a - b), mid = str[Math.floor(str.length / 2)] ?? 1;
  const when = (d: number) => { const m = Math.round((w.day - d) / 30.44); return m < 1 ? 'this month' : m === 1 ? 'a month ago' : m < 18 ? `${m} months ago` : 'long ago'; };
  const chair = x && (() => {
    const k = ct.known[x.p.id] ?? {}, h = x.boss ? headOf(w, x.o) : undefined, knows = Object.keys(k).length, seen = pactsOf(w, x.o.id).filter((p) => !p.secret || ct.seen.includes(p.id) || mineIn(w, p)), b = borderOf(w, x.p.id);
    const rows = x.boss ? KEYS.map((r) => ({ key: r, label: ROWS[r].label, tip: ROWS[r].tip, text: k[r]?.t, how: k[r]?.how, when: k[r] && when(k[r]!.d), old: !!k[r] && w.day - k[r]!.d > 300 })) : [{ key: 'own', label: 'Wants for himself', tip: 'It needn\'t suit his boss. A captain can be worked on when his boss can\'t be.', text: k.own?.t, how: k.own?.how, when: k.own && when(k.own.d), old: !!k.own && w.day - k.own.d > 900 }];
    const bent = BENT.find(([t]) => has(x.p, t));
    return {
      id: x.p.id, of: x.o.name, isBoss: x.boss, age: age(w, x.p), inside: isInside(w, x.p), size: SIZE(strength(w, x.o), mid), wars: warsOf(w, x.o.id).map((q) => w.outfits[q.a === x.o.id ? q.b : q.a]?.name).filter(Boolean) as string[], bent: x.boss && knows > 1 && bent ? (x.p.sex === 'f' ? bent[1].replace(/\bHe\b/g, 'She').replace(/\bhe\b/g, 'she').replace(/\bhim\b/g, 'her') : bent[1]) : undefined,
      rows: x.p.sex === 'f' ? rows.map((r) => ({ ...r, label: r.label.replace('himself', 'herself').replace(' he ', ' she ') })) : rows, hidden: hidden(w, x).length, broke: x.boss ? breaks(w, x.o) : 0,
      border: b && ct.seen.includes(b.id) ? borderLine(w, x.p, b) : undefined,
      pacts: x.boss ? seen.map((p) => pactRow(z, p)) : [],
      did: ct.log.filter((l) => (x.boss ? l.o === x.o.id : l.who === x.p.id) && (l.open || k.next || k.own)).slice(-7).reverse().map((l) => ({ d: l.d, t: l.t, why: knows > 2 || !x.boss && k.own ? l.why : undefined })),
      acts: offers(z, x.p.id, 'ch.ask', 'ch.tale', 'ch.sell', 'ch.terms', 'ch.border'), known: !!h || !x.boss,
    };
  })();
  const wars = w.wars.filter((q) => !q.ended && !ct.beside.some((b) => b.war === q.id && w.wars.some((m) => m.id === b.main && !m.ended)) && w.outfits[q.a] && w.outfits[q.b] && !w.outfits[q.a].small && !w.outfits[q.b].small).map((q) => ({ id: q.id, left: [w.outfits[q.a].name, ...pacts.besides(w, q, q.a).map((y) => y.o.name)], right: [w.outfits[q.b].name, ...pacts.besides(w, q, q.b).map((y) => y.o.name)], months: Math.round((w.day - q.started) / 30.44), dead: q.losses.a + q.losses.b, over: q.cause, selling: powers(w).filter((o) => headOf(w, o)?.line.k === 'bleed' && [q.a, q.b].includes(headOf(w, o)!.line.o ?? -1) && ct.known[o.boss!]?.next).map((o) => o.name) }));
  return {
    chairs: all.map((q) => ({ id: q.p.id, of: q.o.name, org: q.o.id, isBoss: q.boss, n: Object.keys(ct.known[q.p.id] ?? {}).length, war: warsOf(w, q.o.id).length > 0 })), chair, wars, errands: errand.errandsView(z).map((e) => ({ ...e, acts: offers(z, e.id, 'er.give', 'er.read', 'er.change', 'er.sell', 'er.lose') })),
    carried: ct.carried, lost: ct.lost, mine: z.o && isPower(w, z.o) ? pactsOf(w, z.o.id).map((p) => ({ ...pactRow(z, p), acts: offers(z, p.id, 'ch.break') })) : [], secrets: livePacts(w).filter((p) => p.secret && ct.seen.includes(p.id) && !mineIn(w, p)).map((p) => pactRow(z, p)),
    inRoom: all.map((q) => q.p.id), own: ownChair(z),
  };
}
function pactRow(z: Z, p: Parameters<typeof otherIn>[1]) { const { w } = z; return { key: `p${p.id}`, k: p.k as PactKind, label: PACTS[p.k].label, tip: PACTS[p.k].tip, text: pacts.line(w, p), until: new Date(Date.UTC(1920, 0, 1) + p.until * 864e5).getUTCFullYear(), secret: p.secret, by: p.voucher !== undefined && isAlive(P(w, p.voucher)) ? p.voucher : undefined }; }

export const chairs: Part = {
  key: 'chairs', wire: () => { director.hire(errand.ERRAND_CALLS); },
  day: errand.daily, week: (c) => { if (c.w.v2?.city) pacts.weekly(c); },
  month: (c) => { if (!c.w.v2?.city?.heads || !Object.keys(c.w.v2.city.heads).length) { reckons.quarter(c); captains.quarter(c); } captains.monthly(c); pacts.monthly(c); },
  quarter: (c) => { captains.quarter(c); reckons.quarter(c); },
  pages: { chairs: chairsView }, calls: (w) => { const e = w.v2?.city?.errands ?? [], a = waitingHigh.ask(w); return { chairs: e.length + a.length ? { n: e.length + a.length, soon: e.some((x) => x.due - w.day < 3) || a.some((x) => x.days < 10), lines: [...a.map((x) => ({ who: x.who, text: x.text })), ...e.map((x) => ({ who: nm(w.people[x.from]), text: `a letter for ${nm(w.people[x.to])}` }))] } : undefined }; },
};
/** The rules that the base game asks about (see ext.ts). */
export const rulesOfChairs = {
  grudge: (w: World, o: Outfit, x: Outfit, n: number) => { if (!w.v2?.city) return n; const k = reckons.weighs(w, o, x, n); return k > 20 ? k * captains.council(w, o, x) : k; },
  allies: (w: World, o: Outfit, x: Outfit) => reckons.brings(w, o, x),
  covets: (w: World, o: Outfit, v: { owner?: number }) => (w.v2?.city ? reckons.wants(w, o, v.owner) : 0),
  seatWorth: (w: World, s: Parameters<typeof reckons.worth>[1], o: Outfit) => (w.v2?.city ? reckons.worth(w, s, o) : 0),
  sway: (w: World, m: { kind: string; outfit?: number; killer?: number; war?: number }, o: Outfit) => (w.v2?.city ? reckons.sways(w, m, o) : 0),
};
/** An understanding, or two captains with a quiet deal there: his places are left alone. */
export function leftAlone(w: World, o: Outfit, owner: number, hood: number): boolean {
  const ct = w.v2?.city; if (!ct) return false; if (between(w, o.id, owner)) return true;
  return ct.borders.some((b) => { const x = P(w, b.a)?.outfitId, y = P(w, b.b)?.outfitId; return b.hood === hood && ((x === o.id && y === owner) || (y === o.id && x === owner)); });
}
