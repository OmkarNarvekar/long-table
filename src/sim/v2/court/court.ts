// The Court: the sub-director that looks after everything that is heard in front of a jury. It answers when somebody has been arrested,
// keeps the list of what is coming up, and stages each case on its day. Nobody else knows how a case is played.
import { director, Scene, SubDirector, type Cast, type Pitch, type Word } from '../../director';
import { PersonPart, PlacePart } from '../../directors/parts';
import { isAlive, isAway, isInside } from '../../world';
import { caseFor, caseStrength } from '../../law';
import { seatsOf } from '../../seats';
import { thing } from '../../things';
import { He, him, his, nm } from '../../text';
import { anew, another, era, free, leads, me, mine, nid, P, tell, type Ctx, type Part, type Person, type World } from '../kit';
import { Hearing } from './case';
import { related } from './near';
import { deal, dealReckoning, knowsOf } from './deal';
import { crimeOf, list, wireLetters } from './letters';
import { matterOf } from './matters';
import { casesNow, inCourt, jobOf } from './state';
import type { Ask } from './kit';
import type { CaseV2, DocketV2 } from './types';
import { courtView } from './view';

const OFFICERS = ['patrolman', 'sergeant', 'detective', 'captain', 'judge', 'prosecutor', 'lawyer', 'child', 'agent', 'warden', 'guard', 'official', 'bishop', 'priest'];
const prosecutor = (w: World): Person | undefined => { const p = P(w, seatsOf(w).find((s) => s.kind === 'da')?.holder); return p && isAlive(p) && !isInside(w, p) && p.id !== w.player.charId && p.houseId !== w.player.houseId ? p : undefined; };
const entry = (w: World, so: Cast): DocketV2 | undefined => casesNow(w).docket.find((d) => d.id === Number(so.docket));
/** Nobody gives evidence twice running, and nobody's family is asked. */
const canSwear = (p: Person, { w }: Ctx, so: Cast) => { const d = entry(w, so), c = d && w.people[d.matter.who]; return !!d && !OFFICERS.includes(p.role) && p.id !== d.matter.who && !related(w, p, c) && !related(w, p, me(w)) && !related(w, p, prosecutor(w)) && !casesNow(w).past.slice(-3).some((x) => x.w === p.id || x.who === p.id) && !casesNow(w).docket.some((x) => x.matter.who === p.id); };

abstract class InCourt extends Scene {
  get runs() { return true; }
  get waits() { return undefined; }
  protected abstract dealt(c: Ctx, d: DocketV2, cast: Cast, da: number): CaseV2 | undefined;
  /** It stays on until the last page has been read. */
  still(c: Ctx, _cast: Cast) { return !!inCourt(c.w); }
  alone(c: Ctx, cast: Cast) { const d = entry(c.w, cast); if (d) unheard(c, d); }
  open(c: Ctx, cast: Cast): boolean {
    const { w } = c, x = casesNow(w), d = entry(w, cast), da = prosecutor(w); if (!d || !da) return false;
    const s = this.dealt(c, d, cast, da.id); if (!s) return false;
    x.docket = x.docket.filter((q) => q !== d); x.open = s; return true;
  }
}
class Trial extends InCourt {
  parts = {
    witness: new PersonPart({ age: [18, 82], life: false, also: canSwear, better: (p, { w }, so) => (p.hood === entry(w, so)?.matter.hood ? 25 : 1) * (w.rels[`${p.id}>${entry(w, so)?.matter.who}`]?.mems.length ? 5 : 1) }),
    other: new PersonPart({ age: [18, 82], life: false, also: (p, c, so) => canSwear(p, c, so) && p.id !== so.witness && p.houseId !== c.w.people[Number(so.witness)].houseId }),
    at: new PlacePart({ optional: true, also: (v) => /^[A-Z]/.test(v.street) && !v.name.includes(v.street), better: (v, { w }, so) => (v.hood === entry(w, so)?.matter.hood ? 30 : 0) }),
  };
  protected dealt(c: Ctx, d: DocketV2, cast: Cast, da: number) { return deal(c, d, cast, da); }
}
/** The prosecutor takes the chair. It can only happen to somebody who has kept two things for years. */
class Reckoning extends InCourt {
  parts = { other: new PersonPart({ age: [18, 82], life: false, also: canSwear }) };
  protected dealt(c: Ctx, d: DocketV2, cast: Cast, da: number) { return dealReckoning(c, d, cast, da); }
}
const TRIAL = new Trial('v2_trial'), RECKONING = new Reckoning('v2_reckoning');

// ---------------------------------------------------------------- the list

/** Nobody hears it out: he has handed the game over, or he is inside himself, or there is nobody to prosecute. */
function unheard(c: Ctx, d: DocketV2) {
  const { w } = c, x = casesNow(w), m = matterOf(d.matter); x.docket = x.docket.filter((q) => q !== d); if (!m.still(c, d.matter)) return;
  const won = c.rng.chance(Math.min(0.95, m.odds(c, d.matter) + d.grade * 0.15)), p = w.people[d.matter.who]; m.settle(c, d.matter, won);
  if (d.matter.key !== 'charge') tell(c, won ? `${p.first} walks` : `${p.first} goes down`, `${another(c, 'v2:court:away', [`The case about ${d.matter.crime} was heard this morning, and you weren't in the room.`, `They heard the case about ${d.matter.crime} today, without you.`])} ${won ? another(c, 'v2:court:won', ['The jury was back before the coffee was.', `One of the jury shook ${his(p)} hand on the way out.`, 'The prosecutor had brought the wrong box.']) : another(c, 'v2:court:lost', ['The jury didn\'t look at anybody.', 'It took them as long as it takes to eat a sandwich.', `${He(p)} took off ${his(p)} watch, and gave it to the lawyer to look after.`])}`);
}
function due(c: Ctx) {
  const { w } = c, x = w.v2?.court; if (!x || x.open || !x.docket.length || !isAlive(me(w))) return;
  x.docket = x.docket.filter((d) => matterOf(d.matter).still(c, d.matter) || (d.matter.key === 'pinch' && d.matter.who === me(w).id));
  const d = x.docket.find((q) => q.day <= w.day); if (!d) return;
  const own = d.matter.who === me(w).id;
  if (own && d.matter.key === 'pinch' && isInside(w, me(w))) { d.day = w.day + 30; return; }
  if (w.player.auto || isAway(w, me(w)) || (!own && isInside(w, me(w)))) { unheard(c, d); return; }
  if (!director.clear(w) || w.v2!.work?.outing || w.v2!.small?.night) return; // something else is going on: tomorrow will do
  const scene = director.scene(d.scene), cast = scene && prosecutor(w) && director.office.fill(c, scene, { docket: d.id });
  if (cast) director.bring(c, d.scene, cast, true);
  if (!x.open) unheard(c, d);
}
/** The law has set a day for one of its own cases. Whoever of ours matters most is the one that we sit next to. */
function charges(c: Ctx) {
  const { w } = c, o = mine(w), x = casesNow(w); if (!o || w.player.auto) return;
  for (const inv of w.cases ?? []) {
    if (inv.trialDay === undefined || inv.phase === 'closed' || inv.trialDay - w.day > 45 || x.docket.some((d) => d.matter.key === 'charge' && d.matter.inv === inv.id) || x.open) continue;
    const ds = (inv.defendants ?? []).filter((d) => !d.verdict && !d.plea && !d.cooperating && !d.fixed && isAlive(w.people[d.id])), d = ds.find((q) => q.id === me(w).id) ?? (leads(w, o) && inv.outfit === o.id ? ds.filter((q) => w.people[q.id].outfitId === o.id).sort((a, b) => caseStrength(w, inv, b.id) - caseStrength(w, inv, a.id))[0] : undefined);
    if (!d) continue; const p = w.people[d.id];
    x.docket.push({ id: nid(w), day: Math.max(w.day + 1, inv.trialDay - 3), matter: { key: 'charge', who: p.id, inv: inv.id, crime: d.charge, hood: p.hood }, grade: d.lawyer ?? 1, scene: TRIAL.id });
  }
}
/** The lawyer can be changed until the day. */
const refresh = (w: World) => { for (const d of w.v2?.court?.docket ?? []) if (d.matter.key === 'charge') { const m = d.matter, q = caseFor(w, m.inv)?.defendants?.find((y) => y.id === m.who); if (q?.lawyer !== undefined) d.grade = q.lawyer; } };

// ---------------------------------------------------------------- the sub-director

const REST = 200, FEW = 0.6;
class Court extends SubDirector {
  readonly name = 'court';
  readonly claim = 2;
  scenes() { return [TRIAL, RECKONING]; }
  ready({ w }: Ctx) { return !!w.v2 && free(w, me(w)) && !!prosecutor(w) && !inCourt(w); }
  /** What it could bring this month: a client, for somebody who is a lawyer, and a prosecutor who has had enough. */
  pitches(c: Ctx): Pitch[] {
    const { w } = c, x = casesNow(w), out: Pitch[] = [], add = (id: string, weight: number, given: Cast) => { const scene = director.scene(id); if (scene) out.push({ scene, weight, given }); }, da = prosecutor(w)!, k = x.knows[da.id];
    if (k && k.of === me(w).id && k.faced >= 4 && k.won >= 2 && thing(w, k.note) && thing(w, k.slip) && !x.docket.some((d) => d.scene === RECKONING.id)) add('v2_accused', 6, { da: da.id });
    if (me(w).role === 'lawyer' && !x.docket.length && w.day - (x.rest ?? -999) > 55) {
      const j = c.rng.pick((w.jobs ?? []).filter((q) => q.done && ['clean', 'messy'].includes(q.result ?? '') && q.leader !== me(w).id && w.day - (q.due ?? q.offered) < 90 && isAlive(w.people[q.leader]))), xs = j ? director.office.free(c, new PersonPart({ age: [18, 70], life: false, also: (p) => !OFFICERS.includes(p.role) && p.houseId !== me(w).houseId })) : [], p = c.rng.weighted(xs, ([, n]) => n)?.[0];
      if (j && p !== undefined) add('v2_client', 3, { who: p, job: j.id, fee: era(w, 45 + 15 * c.rng.int(0, 5)) });
    }
    return out;
  }
  cast(_c: Ctx, p: Pitch) { return p.given; }
  chosen(c: Ctx, p: Pitch) { if (p.scene.id === 'v2_client') casesNow(c.w).rest = c.w.day; }
  hears(c: Ctx, word: Word): Cast | undefined { return word.what === 'arrested' && c.w.v2 && word.about ? this.arrested(c, word.about) : undefined; }
  /** His own neck always comes to a jury. A friend's does now and then, so that it's still an occasion. */
  private arrested(c: Ctx, about: Cast): Cast | undefined {
    const { w } = c, x = casesNow(w), p = w.people[Number(about.who)], j = jobOf(w, Number(about.job)), years = Number(about.years); if (!prosecutor(w) || !p || years < 1) return undefined;
    if (p.id === me(w).id) { if (x.docket.some((d) => d.matter.who === p.id)) return undefined; director.bring(c, 'v2_picked_up', about); return about; }
    if (!j || j.leader !== me(w).id || !free(w, me(w)) || w.day - (x.rest ?? -999) < REST || !c.rng.chance(FEW)) return undefined;
    x.rest = w.day; director.bring(c, 'v2_friend_up', about); return about;
  }
}

// ---------------------------------------------------------------- the part

type Press = string | { k: string; a?: number; b?: number };
function press(c: Ctx, arg: Press) {
  const { w } = c, x = casesNow(w), s = x.open, [k, v] = typeof arg === 'string' ? arg.split(':') : [arg.k, ''], { a = 0, b = 0 } = typeof arg === 'string' ? {} : arg; if (!s) return { beats: [] };
  const h = new Hearing(c, s);
  if (k === 'home') { if (s.stage === 'over') { x.open = undefined; after(c, s); } return { beats: [] }; }
  if (k === 'hint') return { beats: [], line: h.hint() };
  return { beats: k === 'in' ? (s.stage === 'before' ? h.enter() : []) : k === 'leave' ? h.leave() : k === 'ask' ? h.ask(v as Ask) : k === 'lay' ? h.lay(a, b) : k === 'rest' ? h.rest() : k === 'why' ? h.why(v) : [] };
}
/** The door has shut behind him. A name that was said out loud is picked up in the morning. */
function after(c: Ctx, s: CaseV2) {
  const { w } = c, m = s.matter, b = P(w, s.f.b);
  director.report(c, s.scene, { docket: s.id }, { ending: s.won ? 'won' : 'lost', changed: [s.f.w, s.f.c], size: s.swift ? 0.3 : 0.8, unfinished: s.spared ? 'a question that nobody asked' : undefined });
  if (s.truth && s.motive === 'other' && b && free(w, b)) {
    if (b.outfitId !== null && b.outfitId === me(w).outfitId || jobOf(w, 'job' in m ? m.job : undefined)?.leader === me(w).id) list(c, { key: 'friend', who: b.id, job: 'job' in m ? m.job : undefined, years: 'years' in m ? m.years : 2, crime: m.crime, hood: m.hood }, { grade: 1, scene: TRIAL.id, from: s.id });
    else { b.heat = Math.min(100, (b.heat ?? 0) + 25); tell(c, anew(c, 'v2:named:title', ['They\'ve gone to see somebody', 'The name that you said']), another(c, 'v2:named', [`Two detectives went to find ${nm(b)} this morning, with the clerk's notes from yesterday. It was you who said the name.`, `Somebody on the public benches had written down what you said, and by breakfast there were two detectives on ${nm(b)}'s stairs.`, `${nm(b)} had visitors this morning, with your words typed out on a sheet of paper. They read them to ${him(b)}, twice.`])); }
  }
}
export const court: Part = {
  key: 'court', wire: () => { wireLetters(); director.hire(new Court()); },
  holding: (w) => !!inCourt(w), pages: { court: (z) => courtView(z.c) }, commands: { court: (c, a) => press(c, a as Press) },
  day: due, week: (c) => { charges(c); refresh(c.w); },
  keep: (w) => { const x = w.v2?.court; return x ? [...x.docket.map((d) => d.matter.who), ...x.past.slice(-12).map((p) => p.w), ...(x.open ? [x.open.f.w, x.open.f.c, x.open.f.x, x.open.f.da] : [])] : []; },
};
/** What is coming up, for the page about the law. */
export { docketView } from './view';
export { knowsOf, crimeOf, list, prosecutor };
