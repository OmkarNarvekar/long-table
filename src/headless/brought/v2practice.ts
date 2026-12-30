// What a lawyer's letters are brought with (sim/v2/practice): a room over a bakery, some paper in the drawer, and somebody on the stairs.
import { director, type Cast } from '../../sim/director';
import type { Person } from '../../sim/types';
import { isAlive, type Ctx } from '../../sim/world';
import { casesNow } from '../../sim/v2/court/state';
import { seatsOf } from '../../sim/seats';
import { P } from '../../sim/v2/kit';
import { caseCaller, paperCaller } from '../../sim/v2/practice/callers';
import { PAPERS } from '../../sim/v2/practice/data/papers';
import { wants } from '../../sim/v2/practice/data/deck';
import { hire, openDoor, VISITS } from '../../sim/v2/practice/practice';
import { practiceOf } from '../../sim/v2/practice/state';
import { end, sit, tell_ } from '../../sim/v2/practice/table';

const room = (c: Ctx, n: number, family = false) => {
  const { w } = c; if (!w.v2) return undefined; openDoor(c); const b = practiceOf(w)!; b.name = 60; b.since = w.day - 2500; hire(c); for (const f of b.foes) { f.met = 4; f.lost = 2; }
  const x = paperCaller(c, PAPERS.filter((p) => !p.def.crooked && !p.def.death && p.open(1920 + w.day / 365.25))[n % 5]?.key); if (x) { sit(c, x); b.table!.stage = 'copy'; end(c, true); b.table = undefined; }
  const top = wants(w); if (family && top) b.family = { outfit: top.id, boss: top.boss!, since: w.day - 2000, trust: 70, fee: 80 }; return b;
};
const other = (c: Ctx, not: (number | undefined)[]) => c.rng.pick(Object.values(c.w.people).filter((q) => isAlive(q) && !q.inside && !not.includes(q.id) && q.tier === 'full'));
const boss = (c: Ctx, p: Person, n: number, family: boolean) => { const b = room(c, n, family), id = b && wants(c.w)?.boss; return id === undefined || id === p.id || !isAlive(P(c.w, id)) ? undefined : { who: id }; };
export const BROUGHT: Record<string, (c: Ctx, p: Person, n: number) => Cast | undefined> = {
  ...Object.fromEntries(VISITS.map((x) => [x.id, (c: Ctx, p: Person, n: number) => {
    const b = room(c, n, !!x.d.needs?.includes('a family\'s lawyer')); if (!b) return undefined; const o = other(c, [p.id]), da = P(c.w, seatsOf(c.w).find((s) => s.kind === 'da')?.holder); b.had[`ruin:${o.id}`] = c.w.day; b.had.bench = c.w.day; b.told.push({ id: 1, by: o.id, about: other(c, [p.id, o.id]).id, t: 'Knows who it was.', d: c.w.day - 400 });
    if (da) casesNow(c.w).past.push({ day: c.w.day - 20, who: o.id, w: 0, won: n % 2 === 0, how: 'jury', da: da.id }); return director.office.fill(c, x);
  }])),
  v2_p_begin: (c, _p, n) => room(c, n) && {},
  v2_p_heir: (c, p, n) => { const late = Object.values(c.w.people).find((q) => q.died !== undefined && q.id !== p.id); return late && room(c, n) && { dead: late.id }; },
  v2_p_trouble: (c, _p, n) => { const b = room(c, n), d = b?.deals[0], q = d && PAPERS.find((x) => x.key === d.paper)!; return d && q ? { who: d.client, deal: d.id, trouble: d.coming[0].key, come: tell_(c.w, d, q.trouble(d.coming[0].key).comes), label: q.def.label.toLowerCase(), year: '1920' } : undefined; },
  v2_p_truth: (c, _p, n) => { if (!room(c, n)) return undefined; const x = caseCaller(c, true); return x && { who: x.who, did: x.did!, kin: '', crime: x.words.crime }; },
  v2_p_family: (c, p, n) => boss(c, p, n, false), v2_p_company: (c, p, n) => boss(c, p, n, true), v2_p_errand: (c, p, n) => boss(c, p, n, true), v2_p_chair: (c, p, n) => boss(c, p, n, true),
  v2_p_bar: (c, _p, n) => { const b = room(c, n, true); if (!b) return undefined; b.bar = 70; return { who: b.foes[0].id }; },
  v2_p_juror: (c, p, n) => { if (!room(c, n)) return undefined; const a = other(c, [p.id]); return { who: a.id, for: other(c, [p.id, a.id]).id }; },
  v2_p_bench: (c, _p, n) => room(c, n) && {},
};
