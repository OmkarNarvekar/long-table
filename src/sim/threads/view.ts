// What the Threads page shows: the player's own schemes, the road up, the stories he is in, the ones he hears of, and the
// ones that have ended lately.
import { raceProgress } from './ladder';
import { fmtMonth } from '../calendar';
import type { Person, Scheme, Thread, World } from '../types';
import type { Dossier, DossierScheme, PersonRef, PlotView } from '../viewtypes';
import { ref, sources } from '../view';
import { ctxOf, ensureIndex, getRel, has, hatredOf, hoursLeft, isAlive, loyalty, skill } from '../world';
import { describeScheme } from '../schemes';
import { outfitStrength } from '../family';
import { atWar } from '../ops';
import { SAGAS } from '../directors/subjects';
import { ARCS, heatWord, live, me, threadsOf } from './kit';
import { circleOf } from './index';
import { roadFor, type RoadView } from './ladder';

export interface ThreadActView { key: string; label: string; hint: string; enabled: boolean; reason?: string; hours: number; price?: number }
export interface ThreadCardView {
  id: number; kind: string; noun: string; name: string; line: string; heat: number; heatWord: string; since: string;
  /** The race for a chair is not a quarrel, so it shows how far along it is in place of how hot it is. */
  progress?: { word: string; pct: number };
  /** The one or two it is between, the player first when he is one of them, and anybody else who is in it. */
  ends: PersonRef[]; people: PersonRef[]; log: { when: string; text: string }[]; acts: ThreadActView[]; mine: boolean; waiting: boolean;
}
export interface SchemeCardView { id: number; label: string; target: PersonRef; word: string; progress: number; accomplices: PersonRef[]; since: string; risk: string; ready: boolean; why: string }
export interface PlanTargetView { id: number; name: string; kind: string; grudge: number; weight: string; war: boolean }
export interface SagaView { key: string; name: string; line: string; since: string; over: boolean; monthly: number; owing: number; paid: number; people: PersonRef[]; told: { when: string; text: string }[] }
export interface ClosedView { name: string; noun: string; outcome: string; when: string; last?: string }
export interface GoneView { who: PersonRef; as: 'kin' | 'friend' | 'enemy' }
export interface ThreadsView {
  /** The player's plots with other people in them (talk/view.ts), which have cards of their own. */
  plots?: PlotView[];
  /** The headline stories he is in (directors/saga.ts). */
  sagas: SagaView[];
  /** People who mattered to him, one way or the other, and are dead: the newest first. */
  gone: GoneView[];
  schemes: SchemeCardView[]; road?: RoadView; mine: ThreadCardView[]; around: ThreadCardView[]; closed: ClosedView[]; plans: PlanTargetView[]; hours: number;
}

export const progressWord = (n: number) => (n >= 100 ? 'ready' : n >= 75 ? 'nearly ready' : n >= 50 ? 'well along' : n >= 25 ? 'taking shape' : 'only begun');

/** How likely this is to get out in a month, in words: the target noticing, and each man who knows. */
export function riskWord(w: World, s: Scheme): string {
  const owner = w.people[s.owner], target = w.people[s.target];
  if (!owner || !target) return 'unknown';
  const notice = 0.01 + skill(target, 'cunning') * 0.0025 + (has(target, 'paranoid') ? 0.02 : 0) - skill(owner, 'discretion') * 0.0015;
  const leaks = s.accomplices.reduce((n, id) => { const a = w.people[id]; return n + (a ? 0.006 + (10 - skill(a, 'discretion')) * 0.002 : 0); }, 0)
    + (s.knew ?? []).reduce((n, id) => { const a = w.people[id]; return n + (isAlive(a) ? (loyalty(w, a.id, s.target) > loyalty(w, a.id, s.owner) + 10 ? 0.1 : 0.004 + (10 - skill(a, 'discretion')) * 0.0015) : 0); }, 0);
  const total = Math.max(0.002, notice) + leaks;
  return total < 0.03 ? `quiet: ${target.sex === 'm' ? 'he' : 'she'} suspects nothing` : total < 0.06 ? 'some risk of it getting out' : 'it could get out any month';
}

/** A long line cut at the end of a sentence, never in the middle of one. */
/** Would the player have heard of this story? His house, his outfit, anybody close, or anything loud enough to be the talk of the town. */
const heardOf = (p: Person | undefined, circle: Set<number>, t: Thread) => circle.has(t.a) || (t.b !== undefined && circle.has(t.b)) || (t.outfit !== undefined && p?.outfitId === t.outfit) || t.heat >= 45;

const ellipsis = (s: string, max = 240) => {
  if (s.length <= max) return s;
  const cut = s.slice(0, max);
  const end = Math.max(cut.lastIndexOf('. '), cut.lastIndexOf('! '), cut.lastIndexOf('? '));
  return end >= 60 ? cut.slice(0, end + 1) : s;
};

/** The dead he would still know by name: his own house, whoever he was fond of, and whoever he hated. */
function goneFor(w: World, p: Person): { who: Person; as: GoneView['as'] }[] {
  const out = new Map<number, { who: Person; as: GoneView['as'] }>();
  const add = (x: Person | undefined, as: GoneView['as']) => { if (x && x.id !== p.id && x.died !== undefined && !out.has(x.id)) out.set(x.id, { who: x, as }); };
  for (const id of [p.father, p.mother, p.spouse, ...p.children]) if (id !== undefined && id !== null) add(w.people[id], 'kin');
  for (const id of ensureIndex(w).relsBy.get(p.id) ?? []) {
    const x = w.people[id], r = getRel(w, p.id, id);
    if (!x || x.died === undefined || !r) continue;
    if (hatredOf(r) >= 22) add(x, 'enemy'); else if (r.f.affection >= 28) add(x, x.houseId === p.houseId ? 'kin' : 'friend');
  }
  return [...out.values()].sort((a, b) => (b.who.died ?? 0) - (a.who.died ?? 0)).slice(0, 8);
}

export function threadsView(w: World): ThreadsView {
  const c = ctxOf(w);
  const p = me(c);
  const src = sources(w);
  const rf = (x: Person) => ref(w, x, src);
  const card = (t: Thread, mine: boolean): ThreadCardView | undefined => {
    const arc = ARCS[t.kind];
    if (!arc) return undefined;
    const seen = new Set<number>(), all = [t.a, t.b, t.c].map((id) => (id !== undefined ? w.people[id] : undefined)).filter((x): x is Person => !!x && !seen.has(x.id) && !!seen.add(x.id));
    all.sort((x, y) => Number(y.id === w.player.charId) - Number(x.id === w.player.charId));
    const ends = all.slice(0, 2);
    return {
      id: t.id, kind: t.kind, noun: arc.noun, name: arc.name(c, t), line: arc.line(c, t), heat: Math.round(t.heat), heatWord: heatWord(t.heat), since: fmtMonth(t.since),
      ends: ends.map(rf), people: all.slice(2).map(rf),
      log: t.log.slice(-4).reverse().map((l) => ({ when: fmtMonth(l.day), text: ellipsis(l.text) })).filter((l) => l.text),
      acts: (arc.acts?.(c, t) ?? []).map((a) => ({ key: a.key, label: a.label, hint: a.hint.replace(/\s*\b\d+h\.?$/, ''), enabled: !a.off, reason: a.req, hours: a.hours ?? 2, price: a.price })),
      mine, waiting: w.pending.some((d) => d.kind === 'thread_beat' && d.ctx.th === t.id),
      progress: t.kind === 'race' ? raceProgress(c, t) : undefined,
    };
  };
  const schemes: SchemeCardView[] = [];
  if (p) {
    for (const s of w.schemes) {
      if (s.done || s.owner !== p.id) continue;
      const t = w.people[s.target];
      if (!t) continue;
      schemes.push({
        id: s.id, label: describeScheme(w, s), target: rf(t), word: progressWord(s.progress), progress: Math.min(100, Math.round(s.progress)),
        accomplices: s.accomplices.map((id) => w.people[id]).filter((x): x is Person => isAlive(x)).map(rf), since: fmtMonth(s.started), risk: riskWord(w, s), ready: s.progress >= 100,
        why: s.reason,
      });
    }
  }
  const live1 = live(w);
  const circle = p ? circleOf(c) : new Set<number>();
  const mine: ThreadCardView[] = [], around: ThreadCardView[] = [];
  for (const t of live1) {
    const arc = ARCS[t.kind];
    if (!arc) continue;
    if (arc.mine?.(c, t)) { const cd = card(t, true); if (cd) mine.push(cd); continue; }
    if (!heardOf(p, circle, t)) continue;
    const cd = card(t, false);
    if (cd) around.push(cd);
  }
  // what is open in the outfit goes at the head of the page, before the quarrels and the cousins
  const notice = (x: ThreadCardView) => Number(x.kind === 'race' || x.kind === 'place');
  mine.sort((a, b) => notice(b) - notice(a));
  around.sort((a, b) => b.heat - a.heat);
  const closed: ClosedView[] = threadsOf(w).filter((t) => t.done && w.day - t.done < 2 * 365 && (t.kind !== 'place' || (p !== undefined && (t.vars.in === p.id || t.a === p.id))) && (circle.has(t.a) || (t.b !== undefined && circle.has(t.b)) || ARCS[t.kind]?.mine?.(c, t))).sort((a, b) => (b.done ?? 0) - (a.done ?? 0)).slice(0, 6).map((t) => ({
    name: ARCS[t.kind]?.name(c, t) ?? t.kind, noun: ARCS[t.kind]?.noun ?? t.kind, outcome: t.outcome ?? 'ended', when: fmtMonth(t.done ?? t.since), last: t.log.length ? ellipsis(t.log[t.log.length - 1].text) : undefined,
  }));
  const plans: PlanTargetView[] = [];
  if (p && p.outfitId !== null && ['boss', 'underboss', 'consigliere', 'capo'].includes(p.rank) && !live(w, 'plan').some((t) => t.a === p.id)) {
    const mineO = w.outfits[p.outfitId];
    for (const x of Object.values(w.outfits)) {
      if (x.dissolved || x.id === mineO.id) continue;
      const ratio = outfitStrength(w, mineO) / Math.max(1, outfitStrength(w, x));
      plans.push({ id: x.id, name: x.name, kind: x.kind, grudge: Math.round(mineO.grudges?.[x.id] ?? 0), weight: ratio >= 1.15 ? 'weaker than you' : ratio >= 0.85 ? 'about your size' : 'stronger than you', war: !!atWar(w, mineO.id, x.id) });
    }
    plans.sort((a, b) => b.grudge - a.grudge);
    plans.length = Math.min(plans.length, 6);
  }
  const sagas = SAGAS.flatMap((s) => { const v = s.view(w); return v ? [{ ...v, people: v.people.map(rf) }] : []; });
  return { sagas, gone: p ? goneFor(w, p).map((g) => ({ who: rf(g.who), as: g.as })) : [], schemes, road: roadFor(c), mine, around: around.slice(0, 8), closed, plans, hours: hoursLeft(w) };
}

/** How a scheme of the player's stands, in words: used by the page and by the dossier of the man it is against. */
function schemeLine(w: World, s: Scheme): DossierScheme { return { id: s.id, label: describeScheme(w, s), word: progressWord(s.progress), risk: riskWord(w, s), ready: s.progress >= 100 }; }

/** What a file adds when the player reads it: the stories this man is in that the player would know of, and any scheme of his own against him. */
export function withStories(d: Dossier | undefined, w: World): Dossier | undefined {
  if (!d) return d;
  const p = w.people[w.player.charId];
  if (!p) return d;
  const c = ctxOf(w);
  const id = d.ref.id;
  const circle = circleOf(c);
  const rows = live(w)
    .filter((t) => (t.a === id || t.b === id || t.c === id) && ARCS[t.kind] && heardOf(p, circle, t))
    .sort((x, y) => y.heat - x.heat).slice(0, 5)
    .map((t) => { const arc = ARCS[t.kind]!; return { id: t.id, noun: arc.noun, name: arc.name(c, t), line: arc.line(c, t), heat: heatWord(t.heat), mine: !!arc.mine?.(c, t) }; });
  if (rows.length) d.stories = rows;
  // name the quarrel or the friendship that is running behind a grudge or a bond
  const tag = (q: number) => { const t = live(w).filter((x) => ARCS[x.kind] && ((x.a === id && x.b === q) || (x.b === id && x.a === q)) && heardOf(p, circle, x)).sort((x, y) => y.heat - x.heat)[0]; return t ? ARCS[t.kind]!.noun : undefined; };
  for (const g of d.grudges ?? []) g.quarrel = tag(g.who.id);
  for (const b of d.bonds ?? []) b.quarrel = tag(b.who.id);
  if (id !== p.id) { const s = w.schemes.find((x) => !x.done && x.owner === p.id && x.target === id); if (s) d.scheme = schemeLine(w, s); }
  return d;
}
