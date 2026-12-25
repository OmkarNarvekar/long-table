// What people know, and what it does when it is passed on. Nothing here is made up: a man can tell the player about a plot
// because he is in it, about a quarrel because it is there, about a killing because it is what he believes, which may be
// wrong. And what the player tells him changes what he believes, and so whom he hates.
import type { Deed, Person, Scheme, Secret, World } from '../types';
import { masked } from '../world';
import { YEAR } from '../calendar';
import { TRAITS } from '../data/traits';
import { closeKin, ensureIndex, feel, getRel, hatred, isAlive, loyalty, P, recompute, remember, skill, type Ctx } from '../world';
import { learn } from '../rumour';
import { activeScheme } from '../schemes';
import { entryVisible, intelOn } from '../view';
import { secretPhrase } from '../player';
import { Cap, first, He, he, him, his, memoryLine, nm, yearOfDay } from '../text';
import { luck, WANTS } from './kit';
import { knowsWant, learnWant, outfitFor } from './wants';

export interface Tell {
  key: string;
  /** He says it only when his guard is at or below this. */
  guard: number;
  weight: number;
  text: string;
  /** The line for the list of what the player came away with. */
  got?: string;
  learn?: (c: Ctx) => void;
  /** Something that need only be said once: nobody else tells the player this for three years. */
  once?: string;
}
const isNews = (w: World, k: string) => w.day - (w.player.marks?.[k] ?? -9e9) > 3 * YEAR;

/** The player has been told about somebody: for a good while he knows him as a friend of a friend would. */
export function toldOf(w: World, id: number) { (w.player.hasFile ??= {})[id] = w.day; }
export const knowsPlot = (w: World, s: Scheme) => w.player.plots?.[s.id] !== undefined;
export function learnPlot(w: World, s: Scheme) { (w.player.plots ??= {})[s.id] = w.day; }
export function learnSecret(w: World, s: Secret) { const me = w.player.charId; if (!s.knownBy.includes(me)) s.knownBy.push(me); }

const DOES: Record<string, string> = { murder: 'dead', beating: 'hurt', ruin: 'ruined', smear: 'talked about', frame: 'put away', torch: 'burned out', rig: 'cleaned out', turn: 'bought', seduce: 'courted', skim: 'robbed' };
/** What a scheme is after, in five or six words: "wants Sal Moretti dead". */
export const schemeWords = (w: World, s: Scheme, you = false) => {
  const t = P(w, s.target);
  if (s.kind === 'seduce') return `has been seeing to it that ${he(P(w, s.owner)!)} is alone with ${nm(t)}`;
  if (s.kind === 'skim') return `has been taking a little off the top from ${nm(t)}`;
  return `wants ${you ? 'you' : nm(t)} ${DOES[s.kind] ?? 'out of the way'}`;
};
/** Would he know about it? He is in it, or he is close enough to the man whose it is. */
export function knowsOf(w: World, x: Person, s: Scheme): boolean {
  if (s.owner === x.id || s.accomplices.includes(x.id)) return true;
  const f = feel(w, s.owner, x.id);
  const o = P(w, s.owner);
  if (!o) return false;
  return (f.trust >= 26 && luck(w, x, `s${s.id}`, 1e7) < 0.55) || (x.outfitId !== null && x.outfitId === o.outfitId && skill(x, 'cunning') >= 12 && luck(w, x, `s${s.id}`, 1e7) < 0.18);
}

const feared: Record<string, string> = { prison: 'going back inside, or going at all', poverty: 'ending up poor', bullet: 'a bullet, from behind, on an ordinary day', disgrace: 'being laughed at', god: 'God, who has been keeping a list', children: 'something happening to the children' };
export const fearOf = (x: Person) => feared[x.fear] ?? 'dying alone';

/** The person he has most against, if it is worth mentioning. */
export function worstEnemy(w: World, y: Person, not: number[] = []): { who: Person; h: number } | undefined {
  let best: { who: Person; h: number } | undefined;
  for (const id of ensureIndex(w).relsBy.get(y.id) ?? []) {
    if (not.includes(id)) continue;
    const q = w.people[id];
    if (!isAlive(q) || q.houseId === y.houseId) continue;
    const h = hatred(w, y.id, id);
    if (h >= 22 && h > (best?.h ?? 0)) best = { who: q, h };
  }
  return best;
}
const topAgainst = (w: World, holder: number, about: number) => getRel(w, holder, about)?.mems.filter((m) => m.kind === 'wound' || m.kind === 'betrayal' || m.kind === 'humiliation' || m.kind === 'slight').sort((a, b) => b.w - a.w)[0];

/** What x could tell the player about y, the best of it first. */
export function tellsAbout(w: World, me: Person, x: Person, y: Person): Tell[] {
  const out: Tell[] = [];
  const lean = loyalty(w, x.id, me.id) - loyalty(w, x.id, y.id);
  const near = feel(w, x.id, y.id).affection >= 14 || x.houseId === y.houseId || (x.outfitId !== null && x.outfitId === y.outfitId);
  for (const s of w.schemes) {
    if (s.done || s.owner !== y.id || knowsPlot(w, s) || !knowsOf(w, x, s)) continue;
    const you = s.target === me.id;
    out.push({ key: `plot:${s.id}`, guard: Math.min(70, 34 + lean * 0.6), weight: you ? 12 : 6, text: `${nm(y)} ${schemeWords(w, s, you)}. ${you ? `${He(x)} did not look at you when ${he(x)} said it.` : `It is further along than talk.`}`, got: `${nm(y)} ${schemeWords(w, s, you)}.`, learn: () => { learnPlot(w, s); toldOf(w, y.id); } });
  }
  for (const s of y.secrets) {
    if (s.knownBy.includes(me.id) || !(s.knownBy.includes(x.id) || s.about === x.id) || s.kind === 'informant') continue;
    const t = secretPhrase(w, y, s.kind, s.about);
    out.push({ key: `secret:${s.id}`, guard: Math.min(60, 26 + lean * 0.5), weight: 5 + s.severity, text: `${Cap(t)}.`, got: `${Cap(t)}.`, learn: () => { learnSecret(w, s); toldOf(w, y.id); } });
  }
  if (y.want && near && !knowsWant(w, y) && !WANTS[y.want.kind]?.hidden?.(w, y, y.want, me)) {
    const d = WANTS[y.want.kind];
    if (d) out.push({ key: 'want', guard: 50, weight: 4, text: d.line(w, y, y.want), got: `${first(y)} wants ${d.what(w, y, y.want)}.`, learn: () => { learnWant(w, y); toldOf(w, y.id); } });
  }
  const you = topAgainst(w, y.id, me.id);
  if (you && you.w >= 8 && isNews(w, `you${y.id}:${you.id}`)) out.push({ key: 'you', once: `you${y.id}:${you.id}`, guard: 56, weight: 5, text: `${first(y)} has something against you, and ${he(x)} knows what it is. ${memoryLine(w, y, you, false)}`, got: `${first(y)} holds ${yearOfDay(you.day)} against you.`, learn: () => toldOf(w, y.id) });
  const foe = worstEnemy(w, y, [me.id, x.id]);
  if (foe && isNews(w, `foe${y.id}:${foe.who.id}`)) { const m = topAgainst(w, y.id, foe.who.id); out.push({ key: `foe:${foe.who.id}`, once: `foe${y.id}:${foe.who.id}`, guard: 62, weight: 3, text: `${first(y)} cannot be put in a room with ${nm(foe.who)}. ${m ? memoryLine(w, y, m, false) : ''}`, got: `${first(y)} and ${nm(foe.who)} are not to be seated together.`, learn: () => toldOf(w, y.id) }); }
  if (near && isNews(w, `fear${y.id}`)) out.push({ key: 'fear', once: `fear${y.id}`, guard: 36, weight: 1.6, text: `What ${first(y)} is afraid of, ${he(x)} says, is ${fearOf(y)}.`, got: `What frightens ${first(y)} is ${fearOf(y)}.`, learn: () => toldOf(w, y.id) });
  // what a two-faced man or a coward does not show: your people have a file on him, and it is not in it (schemers.ts)
  const mask = y.id !== x.id && intelOn(w, y.id).level < 3 && !w.player.marks?.[`face${y.id}`] ? y.traits.find((k) => masked(y, k)) : undefined;
  if (mask) out.push({ key: 'face', once: `face${y.id}`, guard: 52, weight: 3.5, text: `${Cap(he(x))} has known ${first(y)} a long time. ${agree(TRAITS[mask].desc, y)}`, got: `${first(y)} is ${mask === 'coward' ? 'a coward' : 'two-faced'}, by ${first(x)}'s account.`, learn: () => toldOf(w, y.id) });
  if (intelOn(w, y.id).level < 2) {
    const tr = y.traits.map((k) => TRAITS[k]).filter((d) => d && (d.group === 'temperament' || d.group === 'vice' || d.group === 'code'));
    if (tr.length && isNews(w, `nature${y.id}`)) { const d = tr[Math.floor(luck(w, x, `nature:${y.id}`, 1e7) * tr.length)]; out.push({ key: 'nature', once: `nature${y.id}`, guard: 66, weight: 1.2, text: `${first(y)} is ${d.label.toLowerCase()}, as ${he(x)} tells it. ${agree(d.desc, y)}`, got: `${first(y)} is ${d.label.toLowerCase()}.`, learn: () => toldOf(w, y.id) }); }
  }
  return out.sort((a, b) => b.weight - a.weight);
}
/** The trait descriptions are written about a man. */
const agree = (s: string, y: Person) => (y.sex === 'm' ? s : s.replace(/\bhis\b/g, 'her').replace(/\bhe\b/g, 'she').replace(/\bhim\b/g, 'her').replace(/\bwife\b/g, 'husband'));

const TOLD_KINDS = new Set(['plot', 'warning', 'affair', 'skim', 'faction', 'threat', 'insult', 'table', 'made', 'mentor', 'beating', 'slap', 'nemesis', 'defection', 'debt', 'life', 'thread', 'family', 'promotion', 'romance']);
/** What he has been hearing that the player has not: plots, quarrels, who is after what. */
export function hearsay(w: World, me: Person, x: Person): Tell[] {
  const out: Tell[] = [];
  for (const s of w.schemes) {
    if (s.done || s.owner === x.id || s.owner === me.id || knowsPlot(w, s) || !knowsOf(w, x, s)) continue;
    const y = P(w, s.owner);
    if (!isAlive(y) || !isAlive(P(w, s.target))) continue;
    const you = s.target === me.id, lean = loyalty(w, x.id, me.id) - loyalty(w, x.id, y.id);
    out.push({ key: `plot:${s.id}`, guard: Math.min(70, 34 + lean * 0.6), weight: you ? 14 : 7, text: `${nm(y)} ${schemeWords(w, s, you)}. ${Cap(he(x))} has it from somebody who has been asked to help.`, got: `${nm(y)} ${schemeWords(w, s, you)}.`, learn: () => { learnPlot(w, s); toldOf(w, y.id); } });
  }
  const mine = outfitFor(w, me), his2 = outfitFor(w, x);
  if (his2) for (const f of w.factions) {
    if (f.ended || f.outfit !== his2.id || !f.behind || f.leader === me.id || f.leader === x.id) continue;
    const l = P(w, f.leader);
    if (!isAlive(l) || (mine?.id === his2.id && (me.rank === 'boss' || me.faction === f.id))) continue;
    if (!f.members.includes(x.id) && loyalty(w, x.id, l.id) < 22) continue;
    out.push({ key: `faction:${f.id}`, guard: 48, weight: 5, text: `${f.behind} That is ${nm(l)}, and it is not what they are telling people.`, got: `You know what ${nm(l)}'s crowd is really about.`, learn: () => toldOf(w, l.id) });
  }
  // the things that happened and never got into the paper
  const rels = ensureIndex(w).relsBy.get(x.id);
  let n = 0;
  for (let i = w.chronicle.length - 1; i >= 0 && n < 5; i--) {
    const e = w.chronicle[i];
    if (w.day - e.day > 240) break;
    if (e.public || !TOLD_KINDS.has(e.kind) || !e.people.length || e.people.includes(me.id) || entryVisible(w, e)) continue;
    if (!e.people.some((id) => id === x.id || (rels?.has(id) && luck(w, x, `e${e.id}`, 1e7) < 0.6))) continue;
    // nobody tells a story against himself
    if (e.people[0] === x.id && (e.kind === 'skim' || e.kind === 'affair' || e.kind === 'plot')) continue;
    n++;
    out.push({ key: `news:${e.id}`, guard: 58, weight: 1.5 + e.weight, text: e.text, got: undefined, learn: () => { const o = (w.player.overheard ??= []); if (!o.includes(e.id)) o.push(e.id); if (o.length > 160) o.splice(0, o.length - 160); for (const id of e.people.slice(0, 2)) toldOf(w, id); } });
  }
  for (const id of rels ?? []) {
    const y = w.people[id];
    if (!isAlive(y) || id === me.id || !y.want || y.want.bad < 2 || knowsWant(w, y) || feel(w, x.id, id).affection < 10 || y.outfitId === null) continue;
    const d = WANTS[y.want.kind];
    if (!d || d.hidden?.(w, y, y.want, me)) continue;
    out.push({ key: `want:${id}`, guard: 54, weight: 2 + luck(w, x, `w${id}`, 60), text: d.line(w, y, y.want).replace(/^(He|She)\b/, nm(y)), got: `${nm(y)} wants ${d.what(w, y, y.want)}.`, learn: () => { learnWant(w, y); toldOf(w, id); } });
    if (out.length > 14) break;
  }
  return out.sort((a, b) => b.weight - a.weight);
}

// ---------------------------------------------------------------- who killed whom

export const murderOf = (w: World, victim: number): Deed | undefined => w.deeds.find((d) => d.act === 'murder' && d.target === victim);
/** Whoever this person thinks did it, if he thinks anything. */
export const blames = (d: Deed, who: number): number | undefined => d.known[who];

/** The dead whose killer the player might ask this man about: his own first, then the man's, then the outfit's. */
export function deadToAsk(w: World, me: Person, x: Person): { who: Person; deed: Deed }[] {
  const out: { who: Person; deed: Deed; n: number }[] = [];
  const mine = new Set(closeKin(w, me).map((k) => k.id)), theirs = new Set(closeKin(w, x).map((k) => k.id));
  for (const d of w.deeds) {
    if (d.act !== 'murder' || d.public || w.day - d.day > 15 * YEAR || d.known[me.id] !== undefined || d.actor === me.id) continue;
    const v = P(w, d.target);
    if (!v) continue;
    const n = (mine.has(v.id) || v.houseId === me.houseId ? 6 : 0) + (theirs.has(v.id) ? 2 : 0) + (me.outfitId !== null && v.outfitId === me.outfitId ? 2 : 0) + (v.standing >= 45 ? 1 : 0) - (w.day - d.day) / (6 * YEAR);
    if (n > 1) out.push({ who: v, deed: d, n });
  }
  return out.sort((a, b) => b.n - a.n).slice(0, 5);
}

/** He comes to believe that somebody else did it, and what he carried against the one man he carries against the other. */
export function rethink(c: Ctx, d: Deed, who: Person, culprit: number) {
  const { w } = c;
  const was = d.known[who.id];
  if (was === culprit) return;
  if (was === undefined) { learn(c, d, who, culprit); return; }
  d.known[who.id] = culprit;
  if (culprit !== d.actor) w.metrics.wrongBeliefs++;
  const r = getRel(w, who.id, was);
  const m = r?.mems.find((q) => (q.act === 'killed_kin' || q.act === 'tried_to_kill') && q.victim === d.target);
  if (r && m) {
    r.mems = r.mems.filter((q) => q !== m);
    recompute(r);
    remember(w, who.id, culprit, { kind: 'wound', act: m.act, w: Math.max(m.w, 40), victim: d.target, place: d.place, deed: d.id, day: d.day });
    if (who.vendetta?.target === was) who.vendetta = undefined;
  }
}

/** Would he take the player's word for it that this man did it? Better odds from a man he trusts, about a man he already dislikes. */
export function beliefOdds(w: World, me: Person, x: Person, culprit: Person, lie: boolean): number {
  const f = feel(w, x.id, me.id);
  const v = 0.42 + f.trust * 0.005 + f.respect * 0.002 + me.rep.honour * 0.002 + hatred(w, x.id, culprit.id) * 0.006 - loyalty(w, x.id, culprit.id) * 0.006
    + (lie ? (skill(me, 'cunning') - skill(x, 'cunning')) * 0.03 - 0.12 : 0.1) + (x.traits.includes('trusting') ? 0.12 : 0) - (x.traits.includes('paranoid') ? (lie ? 0.14 : 0.02) : 0);
  return Math.max(0.04, Math.min(0.95, v));
}

/** His own plot against the player, whatever the player knows of it. */
export const plotOn = (w: World, x: Person, me: Person): Scheme | undefined => { const s = activeScheme(w, x.id); return s && s.target === me.id ? s : undefined; };
export { him, his };
