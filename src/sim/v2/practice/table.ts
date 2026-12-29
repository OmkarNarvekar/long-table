// The table. Two people want something, and each has brought somebody to write it down. The other side has written it first, their way. He
// puts a different line to them, and it costs him some of their patience, and more if it's one that they're afraid of. That's how he finds
// out what they know. When both of them have signed, the city does whatever it was going to do.
import { anew, era, lim, me, nid, P, pay, skill, yearOf, type Ctx, type World } from '../kit';
import { remember } from '../../world';
import { He, nm } from '../../text';
import { paperOf } from './data/papers';
import { natureOf, type NatureDef } from './data/foes';
import { fill, type Cast, type Paper, type TroubleDef } from './kit';
import { opponent } from './callers';
import { barred, foeOf, jot, practiceOf, rung, talk } from './state';
import type { CallerV2, DealV2, TableV2 } from './types';

export const castOf = (t: { client: number; other: number; foe: number }): Cast => ({ c: t.client, o: t.other, f: t.foe });
export const tell_ = (w: World, t: TableV2 | DealV2, s: string) => fill(w, castOf(t), s, t.words);
const ASKS = 2, PATIENCE = 0.62;

/** What is on its way. Two things, or three for somebody who's known to be good. The other side usually knows about one of them. */
function coming(c: Ctx, p: Paper): TroubleDef[] { const { w, rng } = c, b = practiceOf(w)!, all = p.troubles(yearOf(w.day)), out: TroubleDef[] = [], n = Math.min(all.length - 1, b.name > 40 || p.def.crooked ? 3 : 2); while (out.length < n) { const t = rng.weighted(all.filter((x) => !out.includes(x)), (x) => (x.years ? 1.6 : 1) * (b.had[`t:${p.key}.${x.key}`] ? 0.35 : 1)); if (!t) break; out.push(t); } return out; }

export function sit(c: Ctx, x: CallerV2): TableV2 {
  const { w, rng } = c, b = practiceOf(w)!, p = paperOf(x.paper!), own = !!p.def.death || !!p.def.crooked, foe = own ? undefined : opponent(c), who = p.def.death ? x.who : p.def.crooked ? x.other! : foe!.id, nature = foe?.nature ?? natureFor(c, who), n = natureOf(nature), on = coming(c, p);
  const minds = Object.fromEntries(p.def.heads.map((h) => [h.key, 0.85 + rng.next() * 0.3])); for (const [i, t] of on.entries()) if (i === 0 || rng.chance(0.55)) minds[t.digs] = 1.9 + rng.next() * 0.5;
  if (n.bluffs) { const h = rng.pick(p.def.heads.filter((q) => minds[q.key] < 1.5)); if (h) minds[`!${h.key}`] = 1; }
  const full = n.patience * PATIENCE + Math.min(3, Math.floor(skill(me(w), 'presence') / 6)) * 0.6 + (b.had.table ? 0 : 2);
  const t: TableV2 = { id: nid(w), paper: p.key, client: x.who, other: x.other!, foe: who, words: x.words, fee: x.fee, stake: era(w, p.def.stake * (0.8 + rng.next() * 0.5)), stage: 'table', lines: p.draft(), settled: [], patience: full, full, minds, nature, asks: ASKS + (b.clerks.some((k) => k.craft >= 40) ? 1 : 0), asked: [], heard: [], coming: on.map((q) => q.key), said: [], first: !b.had.table };
  b.had.table = w.day; if (foe) foe.met++; b.waiting = b.waiting.filter((q) => q !== x); b.seen.push(p.key); if (b.seen.length > 8) b.seen.shift(); b.table = t; nar(w, t, rng.pick([...n.sits])); return t;
}
const natureFor = (c: Ctx, id: number) => { const p = c.w.people[id], ks = ['patient', 'sharp', 'proud', 'tired']; return ks.find((k) => p.traits.some((q) => natureOf(k).traits.includes(q))) ?? ks[id % ks.length]; };
const nar = (w: World, t: TableV2, s: string, by: 'nar' | 'foe' | 'you' = 'nar', mood?: string) => { t.said.push({ by, t: tell_(w, t, s), mood }); if (t.said.length > 6) t.said.shift(); };

// ---------------------------------------------------------------- finding things out

/** What he can do before the light goes. Each of these uses up one of the few that he has. */
export const FINDS = {
  client: { label: 'Ask {c} what keeps {c.him} awake', tip: 'Clients worry about the right thing about three times in four.', run(c: Ctx, t: TableV2) { const p = paperOf(t.paper), real = c.rng.chance(0.75), pool = real ? t.coming.map((k) => p.trouble(k)) : p.troubles(yearOf(c.w.day)).filter((q) => !t.coming.includes(q.key)), q = c.rng.pick(pool.filter((z) => !t.heard.some((h) => h.by === z.key))) ?? p.trouble(t.coming[0]); return { by: q.key, t: q.frets }; } },
  look: { label: 'Go and look at {place}', tip: 'What you see with your own eyes is so.', run(c: Ctx, t: TableV2) { const p = paperOf(t.paper), left = t.coming.filter((k) => !t.heard.some((h) => h.by === k)), q = p.trouble(left.length ? c.rng.pick(left) : t.coming[0]); return { by: q.key, t: q.look }; } },
  ask: { label: 'Say nothing, and see what {f} says', tip: 'Most people can\'t bear it. {f.He}\'ll talk about the line that {f.he} minds most.', run(_c: Ctx, t: TableV2) { const p = paperOf(t.paper), h = p.def.heads.map((q) => q.key).filter((k) => !t.settled.includes(k)).sort((a, b) => t.minds[b] - t.minds[a])[0] ?? p.def.heads[0].key, q = t.coming.map((k) => p.trouble(k)).find((z) => z.digs === h); return q ? { by: `dig:${h}`, t: q.dig } : { by: `dig:${h}`, t: `"I only care about one thing in it," says {f}. {f.He} looks at the part that says "${p.head(h).label.toLowerCase()}", and then away.` }; } },
} as const;
export type Find = keyof typeof FINDS;

// ---------------------------------------------------------------- putting a line to them

export type Reply = { how: 'easy' | 'hard' | 'digs' | 'no' | 'given' | 'same' | 'stands' | 'out'; t?: string };
/** Whether they'd have it, and what it would do to them. */
function price(t: TableV2, p: Paper, n: NatureDef, h: string, l: string) { const now = p.line(h, t.lines[h]).asks, to = p.line(h, l).asks; return to > now ? (to - now) * t.minds[h] * n.minds : (to - now) * 0.7 * n.thanks; }
export function put(c: Ctx, h: string, l: string): Reply {
  const { w } = c, b = practiceOf(w)!, t = b.table!, p = paperOf(t.paper), n = natureOf(t.nature); if (t.stage !== 'table' || !p.has(`${h}.${l}`)) return { how: 'out' }; if (t.lines[h] === l) return { how: 'same' };
  const cost = price(t, p, n, h, l), say = (how: Reply['how'], xs: readonly string[], mood: string): Reply => { const s = anew(c, `v2:pr:${n.key}:${how}`, xs); nar(w, t, s, 'foe', mood); return { how, t: tell_(w, t, s) }; };
  t.patience -= n.hurry ?? 0;
  if (cost < 0) { t.lines[h] = l; if (!t.settled.includes(h)) t.settled.push(h); t.patience = Math.min(t.full, t.patience - cost); return say('given', n.given, 'warm'); }
  if (cost > t.patience + 0.01) { t.patience -= 1.2; if (t.patience <= 0) { say('stands', n.stands, 'hard'); t.stage = 'over'; end(c, false); return { how: 'stands' }; } return say('no', n.no, 'hard'); }
  t.patience -= cost; t.lines[h] = l; if (!t.settled.includes(h)) t.settled.push(h);
  const loud = t.minds[`!${h}`] !== undefined, digs = t.minds[h] > 1.5; if (digs) return say('digs', n.digs, 'uneasy'); return say(loud || cost >= 1.9 ? 'hard' : 'easy', loud || cost >= 1.9 ? n.hard : n.easy, loud ? 'angry' : 'calm');
}
/** Something to make them feel better. He can do it once. */
export function sweeten(c: Ctx) { const { w } = c, t = practiceOf(w)!.table!; if (t.sweet || t.stage !== 'table') return; t.sweet = true; t.patience = Math.min(t.full, t.patience + 3.2 * natureOf(t.nature).thanks); nar(w, t, paperOf(t.paper).def.death ? 'You sent out for a glass of something, and {c} told you about the war, and you listened to all of it.' : 'You found them a little more money. {c} went pale, and nodded. {f} was much warmer after that.', 'nar'); }
export function find(c: Ctx, k: Find) { const { w } = c, t = practiceOf(w)!.table!; if (t.asks < 1 || t.asked.includes(k) || t.stage !== 'table') return; t.asks--; t.asked.push(k); const x = FINDS[k].run(c, t); t.heard.push({ by: x.by, t: tell_(w, t, x.t) }); }

// ---------------------------------------------------------------- the fair copy, and the pen

/** It has been typed out again, by them. Now and then there's a line in it that isn't the line that was agreed. */
export function copy(c: Ctx) {
  const { w, rng } = c, t = practiceOf(w)!.table!, p = paperOf(t.paper), n = natureOf(t.nature); if (t.stage !== 'table') return; t.stage = 'copy'; if (p.def.death) return;
  const won = p.def.heads.filter((h) => t.lines[h.key] !== h.lines[0].key); if (won.length && !t.first && rng.chance(n.slips)) { const h = won.sort((a, b) => t.minds[b.key] - t.minds[a.key])[0]; t.slip = { head: h.key, line: h.lines[0].key }; }
}
export const shown = (t: TableV2, h: string) => (t.stage === 'copy' && t.slip && !t.slip.seen && t.slip.head === h ? t.slip.line : t.lines[h]);
/** He puts his finger on a line, and says that it isn't what they said. */
export function point(c: Ctx, h: string): 'caught' | 'wrong' | undefined {
  const { w } = c, t = practiceOf(w)!.table!; if (t.stage !== 'copy') return undefined;
  if (t.slip && !t.slip.seen && t.slip.head === h) { t.slip.seen = true; nar(w, t, natureOf(t.nature).caught, 'foe', 'afraid'); talk(w, 4); const f = foeOf(w, t.foe); if (f) f.lost++; jot(w, `Caught ${nm(w.people[t.foe])} with a line that nobody had agreed to.`); return 'caught'; }
  nar(w, t, '"I think you\'ll find that it is," said {f}. You found that it was.', 'foe', 'haughty'); talk(w, -1); return 'wrong';
}
/** They sign, or somebody goes home. */
export function end(c: Ctx, sign: boolean) {
  const { w } = c, b = practiceOf(w)!, t = b.table!, p = paperOf(t.paper), cl = w.people[t.client], g = (t.gains = [] as string[]); t.stage = 'over';
  if (!sign) { t.signed = false; talk(w, -5); remember(w, cl.id, me(w).id, { kind: 'slight', act: 'v2_law_walked', w: 7 }); g.push('You weren\'t paid.', 'People will hear that they walked out.'); t.ends = tell_(w, t, p.def.death ? '{c} got up, and found {c.his} stick. "I only wanted it written down," {c.he} said. {c.He} has gone to somebody who\'ll write down what {c.he} says.' : '{o} went after {f}, down the stairs, and {c} stood and looked at the chairs. They did it without you, in the end, on the terms that were on the table when they came.'); return; }
  const d = settle(c, t, p); t.signed = true; const fee = Math.round(t.fee * (t.sweet && !p.def.death ? 0.8 : 1)); pay(w, fee, `${nm(cl)}, for ${p.def.label.toLowerCase()}`); talk(w, 2.5 + (d.hard >= 4 ? 1.5 : 0)); if (p.def.crooked) { barred(w, 7); if (b.family) b.family.trust = lim(b.family.trust + 6); }
  remember(w, cl.id, me(w).id, { kind: 'esteem', act: 'v2_law_wrote', w: 7 }); if (d.hard >= 7) remember(w, t.other, me(w).id, { kind: 'slight', act: 'v2_law_hard', w: 6 });
  g.push(`${nm(cl)} paid you $${fee.toLocaleString('en-US')}.`, p.def.death ? 'It\'s in your drawer. Nobody will read it until the day that they have to.' : `It's in your drawer. It runs until ${yearOf(d.until)}, and now it's up to the city.`);
  if (t.slip && !t.slip.seen) d.lines[t.slip.head] = t.slip.line;
  t.ends = tell_(w, t, p.def.death ? '{c} signed it very carefully, and blew on it. "There," {c.he} said. {c.He} looked better than {c.he} had when {c.he} came in. {o} helped {c.him} with {c.his} coat.' : d.hard >= 7 ? '{c} signed it with a flourish. {o} read it through again first, moving {o.his} lips, and signed it, and didn\'t shake hands with anybody.' : '{c} signed it, and then {o} did, and they shook hands across the table, and {f} blotted it. For a minute everybody in the room liked each other.');
}
function settle(c: Ctx, t: TableV2, p: Paper): DealV2 {
  const { w, rng } = c, b = practiceOf(w)!, days = Math.round(p.def.long * 365), on = [...t.coming]; let at = w.day; const each = days / (on.length + 0.4);
  const d: DealV2 = { id: nid(w), paper: p.key, client: t.client, other: t.other, foe: p.def.death || p.def.crooked ? opponent(c).id : t.foe, words: t.words, stake: t.stake, lines: { ...t.lines }, hard: p.hard(t.lines), signed: w.day, until: p.def.death ? -1 : w.day + days, coming: on.map((key, i) => ({ key, ...(rng.chance(p.def.death ? (i ? 0 : 1) : [0.55, 0.22, 0.15][i] ?? 0.15) ? {} : { never: true }), at: p.def.death ? -1 : (at += Math.round(each * (0.45 + rng.next() * 0.6))) })), past: [] };
  for (const k of on) b.had[`t:${p.key}.${k}`] = w.day; b.deals.push(d); if (b.deals.length > 26) { const old = b.deals.find((x) => x.until >= 0 && x.until < w.day); if (old) b.deals.splice(b.deals.indexOf(old), 1); } return d;
}
/** A clerk does it, out of the book of forms. It'll be all right, if nothing much happens. */
export function byClerk(c: Ctx, x: CallerV2) {
  const { w, rng } = c, b = practiceOf(w)!, craft = Math.max(0, ...b.clerks.map((k) => k.craft)), t = sit(c, x), p = paperOf(t.paper); b.had.table = b.had.table ?? w.day;
  for (const h of p.def.heads) { const l = h.lines.filter((q) => q.asks === 1)[0]; if (l && rng.chance(0.25 + craft / 160)) put(c, h.key, l.key); if (b.table?.stage === 'over') break; }
  if (t.stage !== 'over') end(c, true); const signed = !!t.signed, d = signed ? b.deals[b.deals.length - 1] : undefined; if (d) d.clerk = true; b.table = undefined; const k = b.clerks[0]; if (k) k.craft = Math.min(100, k.craft + 4); return { signed, who: w.people[t.client] };
}
export function press(c: Ctx, arg: unknown): unknown {
  const { w } = c, b = practiceOf(w)!, t = b.table; if (!t) return undefined; const a = (typeof arg === 'string' ? { k: arg } : arg) as { k: string; h?: string; l?: string };
  if (a.k === 'put' && a.h && a.l) return put(c, a.h, a.l); if (a.k === 'find' && a.h && a.h in FINDS) { find(c, a.h as Find); return {}; } if (a.k === 'sweet') { sweeten(c); return {}; }
  if (a.k === 'copy') { copy(c); return {}; } if (a.k === 'point' && a.h) return { how: point(c, a.h) }; if (a.k === 'back' && t.stage === 'copy' && !t.slip?.seen) { return {}; }
  if (a.k === 'sign' && t.stage === 'copy') { end(c, true); return {}; } if (a.k === 'walk' && t.stage !== 'over') { end(c, false); return {}; }
  if (a.k === 'home' && t.stage === 'over') { if (t.signed) jot(w, tell_(w, t, `Wrote ${paperOf(t.paper).def.label.toLowerCase()} for {c.full}.`)); else jot(w, tell_(w, t, '{f.full} got up and left.')); b.table = undefined; } return {};
}
export const greeting = (w: World, id: number) => { const f = foeOf(w, id), p = P(w, id); return !f || !p ? '' : f.met <= 1 ? 'You haven\'t met before' : `You've met ${f.met} times${f.lost > f.won ? `, and ${He(p).toLowerCase()} remembers most of them` : ''}`; };
export { rung };
