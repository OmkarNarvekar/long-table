// The consigliere's book, with names in it. The number that every desk counts by (`office.book`) stays as it is; this keeps a list of real
// people in step with it. When the number goes up somebody new owes, and when it goes down the oldest slip has been paid.
import { director, SubDirector, type Cast, type Word } from '../../director';
import { newHouseFor } from '../../family';
import { makePerson } from '../../gen';
import { nm, ownWords } from '../../text';
import { age } from '../../world';
import { anew, free, isAlive, me, mine, nid, officeOf, offers, P, v2, yearOf, type Ctx, type Part, type Person, type World, type Z } from '../kit';
import { KEEPS } from '../cover/data/posts';
import type { Need } from '../room';
import { SLIPS, type SlipKind } from './data/kinds';
import type { SlipsV2, SlipV2 } from './types';

const MOST = 14, TOP = ['boss', 'underboss', 'consigliere'];
const slipsOf = (w: World): SlipsV2 | undefined => { const o = mine(w); if (!o) return undefined; const s = v2(w).slips; return s && s.of === o.id ? s : undefined; };
const kindOf = (s: SlipV2) => SLIPS.find((k) => k.key === s.kind) ?? SLIPS[0];
const mayUse = (w: World) => TOP.includes(me(w).rank);
const fill = (w: World, t: string, p: Person) => ownWords(w, t.replace(/\{n\}/g, nm(p)));

/** Whoever it was for: the last person that a desk did something for, or somebody in the city with that sort of job. */
function debtor(c: Ctx, k: SlipKind, had: number[]): Person {
  const { w, rng } = c, you = me(w), y = yearOf(w.day), ok = (p: Person) => free(w, p) && p.tier === 'full' && p.outfitId === null && p.houseId !== you.houseId && !had.includes(p.id) && age(w, p) > 20 && age(w, p) < 66 && (!k.sex || p.sex === k.sex);
  const xs = Object.values(w.people).filter((p) => ok(p) && k.roles.includes(p.role)), fresh = xs.filter((p) => (w.rels[`${p.id}>${you.id}`]?.mems ?? []).some((m) => m.act === 'a_favour' && w.day - m.day < 60)), p = rng.pick(fresh) ?? (rng.chance(0.8) ? rng.pick(xs) : undefined); if (p) return p;
  const hood = rng.pick(w.hoods)!, her = rng.pick(hood.heritage)!, h = newHouseFor(c, her, hood.id), q = makePerson(c, { sex: k.sex ?? (y < 1950 || rng.chance(0.6) ? 'm' : 'f'), age: rng.int(26, 52), heritage: her, houseId: h.id, last: h.name, hood: hood.id, tier: 'full', role: k.roles[0] }); h.head = q.id; return q;
}
function write(c: Ctx, s: SlipsV2) {
  const { w, rng } = c, y = yearOf(w.day), k = rng.weighted(SLIPS.filter((x) => y >= (x.from ?? 0) && y <= (x.to ?? 9999)), (x) => 1 / (1 + 3 * s.list.filter((q) => q.kind === x.key).length))!, p = debtor(c, k, s.list.map((x) => x.who)); s.list.push({ id: nid(w), who: p.id, kind: k.key, since: w.day });
}
function strike(w: World, s: SlipsV2, x: SlipV2, t?: string) { s.list = s.list.filter((q) => q !== x); const p = P(w, x.who); if (p) { s.used.push({ d: w.day, t: `${nm(p)}: ${(t ?? kindOf(x).paid).charAt(0).toLowerCase()}${(t ?? kindOf(x).paid).slice(1)}` }); if (s.used.length > 16) s.used.shift(); } }
/** The list and the number agree. It's done at the end of every week, so it doesn't matter who moved the number. */
export function agree(c: Ctx) {
  const { w } = c, o = mine(w); if (!o || w.player.auto) return; const f = v2(w).offices[o.id]; if (!f) return; let s = slipsOf(w); if (!s) { if (f.book < 1) return; s = v2(w).slips = { of: o.id, list: [], used: [], had: {} }; }
  s.list = s.list.filter((x) => isAlive(P(w, x.who))); const want = Math.min(MOST, Math.floor(f.book + 1e-6)); while (s.list.length < want) write(c, s); while (s.list.length > want) strike(w, s, s.list[0]);
}
class Slips extends SubDirector {
  readonly name = 'the book of favours';
  hears(c: Ctx, word: Word): Cast | undefined {
    const { w } = c, x = word.about, s = slipsOf(w), o = mine(w); if (!x || !s || !o || !mayUse(w)) return undefined;
    if (word.what === 'who could') { const need = x.need as Need, q = s.list.find((y) => kindOf(y).can.includes(need) && free(w, P(w, y.who))); if (!q) return undefined; const p = w.people[q.who], k = kindOf(q); return { key: `s:${q.id}`, who: p.id, sure: 0.9, t: need === 'raid' ? '' : fill(w, k.does[need] ?? '', p), how: `${k.label}. It'd use up the favour: ${why(c.w, q).charAt(0).toLowerCase()}${why(c.w, q).slice(1)}.` }; }
    if (word.what !== 'was asked' || !String(x.key).startsWith('s:')) return undefined; const q = s.list.find((y) => y.id === Number(String(x.key).slice(2))); if (!q) return undefined;
    const p = w.people[q.who], k = kindOf(q); officeOf(w, o).book = Math.max(0, officeOf(w, o).book - 1); strike(w, s, q, String(x.did)); return { t: x.need === 'raid' ? fill(w, k.does.raid ?? '', p) : `${nm(p)} doesn't owe you anything now.` };
  }
}
const why = (w: World, x: SlipV2) => { const k = kindOf(x), t = k.why[x.id % k.why.length], p = P(w, x.who); return p?.sex === 'f' ? t.replace(/\bHis\b/g, 'Her').replace(/\bhis\b/g, 'her').replace(/\bHe\b/g, 'She').replace(/\bhe\b/g, 'she').replace(/\bhim\b/g, 'her') : t; };
export function slipsView(z: Z) {
  const { w } = z, s = slipsOf(w), o = z.o; if (!o || !s || !mayUse(w)) return null; void offers; void anew;
  return { n: Math.floor(officeOf(w, o).book), list: s.list.map((x) => ({ id: x.id, who: x.who, label: kindOf(x).label, why: why(w, x), y: yearOf(x.since), can: kindOf(x).can.map((k) => KEEPS[k].label) })), used: s.used.slice(-5).reverse().map((u) => ({ y: yearOf(u.d), t: u.t })) };
}
export const slips: Part = { key: 'slips', wire: () => { director.hire(new Slips()); }, week: agree, begin: (c) => { delete c.w.v2!.slips; return false; }, pages: { slips: slipsView }, keep: (w) => v2(w).slips?.list.map((x) => x.who) ?? [] };
