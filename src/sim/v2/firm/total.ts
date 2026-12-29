// What it came to. Two columns, as in any book. On one side there's what was made and what's still standing, and on the other there are names.
import { nm } from '../../text';
import { memoryLine } from '../../text';
import type { Memory } from '../../types';
import { isAlive, me, mine, P, yearOf, type Ctx, type World } from '../kit';
import { payOf } from '../openly';
import { honestOf } from '../honest/state';
import { LAWS } from './data/laws';
import { firm } from './state';

/** Every month, what came in at the front and what came in at the back. */
export function totalMonth(c: Ctx) {
  const { w } = c, t = firm(w).total, p = me(w), o = mine(w); if (!p) return; if (t.heads[t.heads.length - 1] !== p.id) t.heads.push(p.id); if (o && !t.outfits.includes(o.id)) t.outfits.push(o.id);
  const all = (w.ledger ?? []).filter((x) => x.amount > 0 && x.day > w.day - 30).reduce((a, x) => a + x.amount, 0), open = payOf(w).reduce((a, x) => a + x.n, 0), s = firm(w).straight, ours = s?.done !== undefined ? all : open; t.open += Math.min(all || ours, ours); t.other += Math.max(0, all - ours);
}
const good = new Set(['debt', 'bond', 'esteem']);
function people(w: World, heads: number[], kind: (m: Memory) => boolean, n: number) {
  const by = new Map<number, Memory>(); for (const r of Object.values(w.rels)) { if (!heads.includes(r.b) || heads.includes(r.a) || !P(w, r.a)) continue; for (const m of r.mems) if (kind(m) && m.subject === r.b && (m.w0 ?? m.w) >= 12) { const was = by.get(r.a); if (!was || (was.w0 ?? was.w) < (m.w0 ?? m.w)) by.set(r.a, m); } }
  return [...by].sort((a, b) => (b[1].w0 ?? b[1].w) - (a[1].w0 ?? a[1].w)).slice(0, n).map(([id, m]) => ({ id, t: memoryLine(w, w.people[id], m, false), dead: !isAlive(P(w, id)) }));
}
/** What's still there, and would be there if he wasn't. */
function stands(w: World, heads: number[]): string[] {
  const l = w.v2?.lives, out: string[] = []; for (const s of honestOf(w)?.shops ?? []) out.push(`${s.name}. It opens at ${yearOf(w.day) < 1960 ? 'seven' : 'eight'}.`);
  for (const b of l?.build?.stands ?? []) if (!b.gone) out.push(`${b.name}. There are people asleep in it.`); const paid = l?.bank?.loans.filter((x) => x.good).length ?? 0; if (paid) out.push(`${paid === 1 ? 'One person' : `${paid} people`} who asked for some money once, and didn't have to go away again.`);
  for (const x of l?.hall?.works ?? []) if (x.signed !== undefined && !x.shut) out.push(`${x.name}, where they go home at the right time.`); for (const f of (l?.press?.pages ?? []).filter((q) => q.good).slice(-3)) out.push(`"${f.head}." Somebody has kept it.`);
  for (const x of firm(w).laws) if (heads.includes(x.by)) out.push(`${LAWS[x.key].label}. It's still the law.`); const s = firm(w).straight; if (s?.done !== undefined && s.name) out.push(`${s.name}. It's on the glass.`); return out.slice(0, 14);
}
export function totalView(w: World) {
  const f = firm(w), t = f.total, heads = [...new Set([...t.heads, w.player.charId])], all = t.open + t.other, share = all > 0 ? Math.round((t.open / all) * 100) : undefined, ks = (w.killings ?? []).filter((k) => k.day >= t.since && ((k.killer !== undefined && heads.includes(k.killer)) || (k.killerOutfit !== null && t.outfits.includes(k.killerOutfit)))), dead = ks.map((k) => ({ id: k.victim, year: yearOf(k.day), own: k.killer !== undefined && heads.includes(k.killer), age: P(w, k.victim) ? Math.floor((k.day - P(w, k.victim)!.born) / 365.25) : 0 })).filter((x) => P(w, x.id));
  const lost = (w.killings ?? []).filter((k) => k.day >= t.since && !ks.includes(k) && P(w, k.victim)?.houseId === w.player.houseId).map((k) => ({ id: k.victim, year: yearOf(k.day) })), st = stands(w, heads), glad = people(w, heads, (m) => good.has(m.kind), 8), sore = people(w, heads, (m) => !good.has(m.kind), 8);
  return { since: yearOf(t.since), share, open: Math.round(t.open), other: Math.round(t.other), dead: dead.slice(-24).reverse(), deadAll: dead.length, own: dead.filter((x) => x.own).length, lost: lost.slice(-10), stands: st, glad, sore, line: verdict(share, dead.length, st.length, glad.length), ends: t.ends.map((e) => ({ id: e.id, year: yearOf(e.d), line: e.line })), inRoom: [...dead.map((x) => x.id), ...lost.map((x) => x.id), ...glad.map((x) => x.id), ...sore.map((x) => x.id), ...t.ends.map((e) => e.id)].slice(0, 70) };
}
/** What somebody would say if they had to say it in one go. */
export function verdict(share: number | undefined, dead: number, st: number, glad: number): string {
  if (share === undefined) return 'It hasn\'t come to anything yet. It\'s early.';
  if (!dead && share > 90) return st > 3 ? 'You could read it out in church. Somebody might ask you to.' : 'There\'s nothing in here that you\'d have to hide. There isn\'t very much in here.';
  if (!dead) return share > 45 ? 'Nobody\'s dead. There are some things that you\'d turn over quickly.' : 'It wasn\'t honest, and nobody has died of it.';
  if (share > 75) return dead < 4 ? 'It\'s nearly all honest. There are only the names on the other side, and you could say them without a piece of paper.' : 'It\'s a good firm. You\'d have to keep your thumb over part of the page.';
  if (dead > 15) return glad > 5 ? 'There are people who\'d cry for you. There\'s a longer list, and it can\'t.' : 'You\'d need another book for the right-hand side.';
  return share > 35 ? 'There are two columns, and you\'ve always been going to add them up.' : 'It came to a great deal of money. Most of it\'s gone. The names are still here.';
}
export const lastWord = (w: World, id: number): string => { const v = totalView(w), p = P(w, id); return `${p ? nm(p) : 'Whoever had it'}: ${v.share === undefined ? 'nothing yet' : `${v.share} in every hundred of it was honest`}, ${v.deadAll === 0 ? 'and nobody died of it' : v.deadAll === 1 ? 'and one person died of it' : `and ${v.deadAll} people died of it`}.`; };
