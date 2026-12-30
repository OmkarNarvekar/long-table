// What the pages show. What's coming, how much the other side minds, and what a juror thinks never leave the sim: only what a face gives away.

import type { Mood } from '../../face';
import { isAlive, isInside, me, offers, P, yearOf, type World, type Z } from '../kit';
import { casesNow } from '../court/state';
import { era } from '../kit';
import { natureOf } from './data/foes';
import { paperOf } from './data/papers';
import { fill, type Paper } from './kit';
import { chairs } from './callers';
import { reachPrice, seatable } from './panel';
import { castOf, FINDS, greeting, shown, tell_, type Find } from './table';
import { month, rent, shutUntil, wages } from './practice';
import { foeOf, inForce, inPractice, LADDER, ownPractice, practiceOf, practises, rung, secrets } from './state';
import type { DealV2, TableV2 } from './types';

const date = (w: World, d: number) => ({ y: yearOf(d), left: Math.max(1, Math.ceil((d - w.day) / 30.4)) });
const written = (w: World, d: DealV2 | TableV2, p: Paper, line: (h: string) => string) => p.def.heads.map((h) => ({ key: h.key, label: tell_(w, d, h.label), tip: tell_(w, d, h.tip), t: tell_(w, d, p.line(h.key, line(h.key)).t), theirs: line(h.key) === h.lines[0].key }));
const TEMPER = (n: number) => (n > 0.72 ? 'Sitting back' : n > 0.45 ? 'Sitting up' : n > 0.22 ? 'Looking at the door' : 'Holding a hat');
const face = (n: number, last?: string): Mood => (last as Mood) ?? (n > 0.7 ? 'calm' : n > 0.4 ? 'wary' : n > 0.2 ? 'contempt' : 'hard');
const PLACE = (w: World, t: TableV2) => fill(w, castOf(t), paperOf(t.paper).def.place, t.words);

/** Whichever of the three he's in the middle of: the table, the day it's read out, or the jury. */
export function tableView(z: Z) {
  const { w } = z, b = practiceOf(w); if (!b || !practises(w)) return null;
  if (b.panel) { const p = b.panel, on = p.stage === 'over', d = casesNow(w).docket.find((x) => x.id === p.docket); return { kind: 'panel' as const, id: p.id, stage: p.stage, year: yearOf(w.day), who: p.who, own: p.who === me(w).id, crime: d?.matter.crime ?? '', asks: p.asks, homes: p.homes, chairs: p.chairs.map((x) => ({ id: x.id, role: job(w, x.id), plain: x.plain, more: x.asked ? x.more : undefined, asked: !!x.asked, home: !!x.home })), ends: p.ends, reached: p.reached, price: on && p.reached === undefined && me(w).wealth >= reachPrice(z.c) ? reachPrice(z.c) : undefined, inRoom: [...p.chairs.map((x) => x.id), p.who] }; }
  if (b.reading) {
    const r = b.reading, d = b.deals.find((x) => x.id === r.deal); if (!d) return null; const p = paperOf(d.paper), t = p.trouble(r.trouble);
    return { kind: 'reading' as const, id: r.id, stage: r.stage, year: yearOf(w.day), signed: yearOf(d.signed), label: p.def.label, comes: tell_(w, d, t.comes), client: { id: p.def.death ? d.other : d.client }, foe: { id: d.foe, mood: (r.how === 'held' ? 'grief' : r.how === 'argued' ? 'contempt' : r.how === 'lost' ? 'haughty' : 'haughty') as Mood }, other: { id: d.other }, tries: r.tries, laid: r.laid, lines: written(w, d, p, (h) => d.lines[h]), says: r.says.map((s) => ({ as: s.by, t: s.t })), how: r.how, line: r.line, ends: r.ends, gains: r.gains ?? [], stake: d.stake, half: Math.round(d.stake / 2), first: b.read < 2, crooked: !!p.def.crooked, inRoom: [d.client, d.other, d.foe] };
  }
  const t = b.table; if (!t) return null; const p = paperOf(t.paper), n = natureOf(t.nature), so = castOf(t), last = t.said[t.said.length - 1], left = t.patience / t.full, solo = t.foe === t.client || t.foe === t.other;
  return {
    kind: 'table' as const, id: t.id, stage: t.stage, year: yearOf(w.day), label: p.def.label, what: p.def.what, client: { id: t.client }, other: { id: t.other }, foe: { id: t.foe, mood: face(left, last?.by === 'foe' ? last.mood : undefined), nature: solo ? undefined : (foeOf(w, t.foe)?.met ?? 0) > 1 ? n.label : undefined, tip: solo ? undefined : (foeOf(w, t.foe)?.met ?? 0) > 1 ? fill(w, so, n.tip) : 'You\'ll know more about them when you\'ve met them twice.', met: solo ? (p.def.death ? 'It\'s their own will' : 'It\'s their own name') : greeting(w, t.foe) },
    temper: Math.max(0, Math.round(left * 100)), temperWord: TEMPER(left), fee: t.fee, stake: t.stake, first: t.first, sweet: !!t.sweet, sweetLabel: p.def.death ? 'Send out for a glass of something' : 'Find them a little more money', sweetHint: p.def.death ? 'They\'ll sit for longer. You can only do it once.' : 'They\'ll sit for longer. It comes out of your client\'s pocket, and a fifth of it out of yours. You can only do it once.',
    lines: written(w, t, p, (h) => shown(t, h)), heads: p.def.heads.map((h) => ({ key: h.key, settled: t.settled.includes(h.key), choices: h.lines.map((l) => ({ key: l.key, t: tell_(w, t, l.t), on: t.lines[h.key] === l.key, asks: l.asks })) })),
    asks: t.asks, finds: (Object.keys(FINDS) as Find[]).map((k) => ({ key: k, label: tell_(w, t, FINDS[k].label).replace('{place}', PLACE(w, t)), tip: tell_(w, t, FINDS[k].tip), done: t.asked.includes(k) })), heard: t.heard.map((x) => x.t), said: last && { as: last.by, t: last.t }, caught: !!t.slip?.seen, ends: t.ends, gains: t.gains ?? [], won: t.signed, solo, inRoom: [t.client, t.other, t.foe],
  };
}
const JOBS: Record<string, string> = { homemaker: 'Keeps house', shopkeeper: 'Keeps a shop', clerk: 'A clerk', teacher: 'A teacher', dockworker: 'Works on the docks', seamstress: 'Sews', baker: 'A baker', mechanic: 'A mechanic', teamster: 'Drives a lorry', landlord: 'A landlord', laborer: 'Digs', factory: 'Works at a factory', retired: 'Retired', politician: 'Something at City Hall', reporter: 'Writes for a newspaper', unionman: 'A union man', wardheeler: 'Knows a councilman' };
const job = (w: World, id: number) => { const r = P(w, id)?.role ?? ''; return JOBS[r] ?? (r ? r.charAt(0).toUpperCase() + r.slice(1) : 'In between jobs'); };

export function practiceView(z: Z) {
  const { w } = z, b = practiceOf(w); if (!b || !practises(w)) return null; const r = rung(w), next = LADDER[r + 1], shut = shutUntil(w), all = [...b.deals].reverse(), on = new Set(inForce(w)), f = b.family;
  return {
    year: yearOf(w.day), alone: ownPractice(w), open: inPractice(w), since: yearOf(b.since), rung: { label: LADDER[r].label, line: LADDER[r].line, next: next?.label }, name: Math.round(b.name), bar: Math.round(b.bar), held: b.held, read: b.read, shut: shut === undefined ? undefined : date(w, shut), bench: b.had.bench !== undefined, room: chairs(w),
    waiting: b.waiting.map((x) => ({ k: x.id, kind: x.kind, who: x.who, other: x.other, t: x.t, fee: x.fee, label: x.paper ? paperOf(x.paper).def.label : 'A case', what: x.paper ? paperOf(x.paper).def.what : x.words.crime, left: date(w, x.until).left, acts: offers(z, x.id, 'pr.sit', 'pr.clerk', 'pr.take', 'pr.no') })),
    cases: casesNow(w).docket.filter((d) => d.self).map((d) => ({ k: d.id, who: d.matter.who, crime: d.matter.crime, days: Math.max(0, d.day - w.day), seated: d.seated === undefined ? undefined : d.seated > 1 ? 'They\'d like to be told that it isn\'t so' : d.seated === 1 ? 'They look like people who\'d listen' : d.seated === 0 ? 'You couldn\'t tell anything from their faces' : 'None of them looked at you', acts: seatable(z.c, d.id) ? offers(z, d.id, 'pr.jury') : [] })),
    deals: all.filter((d) => on.has(d)).slice(0, 16).map((d) => deal(w, d)), past: all.filter((d) => !on.has(d)).slice(0, 8).map((d) => deal(w, d)),
    told: secrets(w).slice(-14).reverse().map((x) => ({ id: x.about, by: x.by === x.about ? undefined : x.by, t: x.t, y: yearOf(x.d), acts: offers(z, x.id, 'pr.told') })),
    foes: b.foes.filter((x) => x.met > 0 && isAlive(P(w, x.id))).map((x) => ({ id: x.id, nature: x.met > 1 ? natureOf(x.nature).label : 'You\'ve only met once', tip: x.met > 1 ? fill(w, { c: x.id, o: x.id, f: x.id }, natureOf(x.nature).tip) : 'You\'ll know more about them when you\'ve met them twice.', met: x.met, you: x.lost, them: x.won })),
    clerks: b.clerks.filter((x) => isAlive(P(w, x.id))).map((x) => ({ id: x.id, craft: ['Can spell', 'Reads it twice', 'Asks good questions', 'Nearly as good as you'][Math.min(3, Math.floor(x.craft / 25))] })), deskActs: offers(z, 0, 'pr.steps', 'pr.hire', 'pr.part'),
    family: f && P(w, f.boss) ? { boss: { id: f.boss }, name: w.outfits[f.outfit]?.name, trust: Math.round(f.trust), fee: f.fee, since: yearOf(f.since), inside: isInside(w, P(w, f.boss)!), acts: offers(z, 0, 'pr.leave') } : undefined,
    money: { small: b.small, smallPay: shut ? 0 : b.small * era(w, 7), family: shut ? 0 : f?.fee ?? 0, bench: b.had.bench !== undefined && !shut ? era(w, 60) : 0, rent: rent(w), wages: wages(w), net: month(w) }, log: [...b.log].reverse().slice(0, 12), inRoom: [...b.waiting.map((x) => x.who), ...b.clerks.map((x) => x.id), ...b.foes.map((x) => x.id), ...(f ? [f.boss] : [])],
  };
}
const HOW = { held: 'It held', argued: 'You talked them round', settled: 'They met in the middle', lost: 'It didn\'t say' } as const;
function deal(w: World, d: DealV2) { const p = paperOf(d.paper); return { k: d.id, label: p.def.label, who: d.client, other: d.other, y: yearOf(d.signed), until: d.until < 0 ? undefined : yearOf(d.until), clerk: !!d.clerk, lines: written(w, d, p, (h) => d.lines[h]).map((x) => ({ label: x.label, t: x.t, theirs: x.theirs })), past: d.past.map((x) => ({ how: HOW[x.how], bad: x.how === 'lost', y: yearOf(x.d) })) }; }

