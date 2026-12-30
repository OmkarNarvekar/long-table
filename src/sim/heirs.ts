// Who comes after the player. He names somebody, sends him to learn from one of the men at the table, and brings him round
// to the others; and the men he did not name watch him do it. When the chair falls empty the table seats the heir if enough
// of it is behind him, and otherwise seats who it likes. A son who was passed over can gather a faction, and walk out with it.
import { Caller } from './directors/caller';
import { raise } from './events';
import { canHold } from './crews';
import { enlist, splitOutfit, startFaction } from './family';
import { insideWhy } from './insidewhy';
import { fillSeat, members, scoreFor, womenRun } from './outfits';
import { seatsOf, touchHolds } from './seats';
import { practise, specialities } from './trades';
import { first, He, he, him, his, nm } from './text';
import type { Faction, HeirState, Outfit, Person, World } from './types';
import { age, chron, has, hatred, hoursLeft, houseMembers, isAlive, isInside, kinLabel, loyalty, noHours, P, remember, skill, spendHours, type Ctx } from './world';
import { clamp, liveUnions, unionBetween, wear } from './unions';

const me = (w: World) => w.people[w.player.charId];
const outfitOf = (w: World, p: Person | undefined): Outfit | undefined => (p && p.outfitId !== null ? w.outfits[p.outfitId] : undefined);
const manual = (w: World) => !w.player.auto && isAlive(me(w));
export const heirState = (w: World): HeirState => (w.player.heir ??= { since: w.day, passed: [] });
const FAR = 30.44;

/** The one the player has named, while he can still be the one. */
export function namedHeir(w: World): Person | undefined {
  const p = P(w, w.player.heir?.id);
  return isAlive(p) && p.id !== w.player.charId && (p.houseId === w.player.houseId || p.birthHouse === w.player.houseId) ? p : undefined;
}
/** Everyone who could be named: the player's own blood, his children first. */
export function heirsOpen(w: World): Person[] {
  const pl = me(w);
  const mine = (p: Person) => Number(p.father === pl.id || p.mother === pl.id);
  return houseMembers(w, pl.houseId).filter((p) => p.id !== pl.id && p.birthHouse === pl.houseId && p.id !== pl.father && p.id !== pl.mother)
    .sort((a, b) => mine(b) - mine(a) || a.born - b.born);
}

/** How ready a man is to sit down in it, 0 to 100: years, sense, a name, and what he has been taught. */
export function readiness(w: World, h: Person): number {
  const s = (skill(h, 'presence') + skill(h, 'cunning') + skill(h, 'acumen') + skill(h, 'nerve')) / 4;
  const taught = w.player.heir?.id === h.id ? Math.min(18, w.player.heir.served ?? 0) : 0;
  return Math.round(clamp(clamp((age(w, h) - 15) / 13, 0, 1) * 26 + s * 1.7 + Math.min(18, h.standing * 0.4) + (h.traits.includes('made') || ['capo', 'underboss', 'consigliere'].includes(h.rank) ? 10 : 0) + taught, 0, 100));
}
export const readyWord = (n: number) => (n < 30 ? 'nowhere near ready' : n < 48 ? 'green' : n < 64 ? 'coming along' : n < 80 ? 'ready' : 'as ready as you were');

/** Why the table could not seat him yet, whatever it thought of him. */
export function chairBar(w: World, o: Outfit | undefined, h: Person): string | undefined {
  if (!o) return undefined;
  if (h.outfitId !== o.id) return `${He(h)} is not in the outfit.`;
  if (h.sex === 'f' && !womenRun(w, o)) return 'The table will not seat a woman. Not this table, not yet.';
  if (age(w, h) < 21) return `${He(h)} is ${age(w, h)}. Nobody kisses the ring of a boy.`.replace('a boy', h.sex === 'm' ? 'a boy' : 'a girl');
  if (h.rank === 'associate') return o.kind === 'family' ? `${He(h)} has not been made.` : `${He(h)} is still running errands.`;
  return undefined;
}

// ---------------------------------------------------------------- where the table stands

export interface Stance { who: Person; for: 'heir' | 'other' | 'self' | 'open'; other?: Person; why: string }
/** The ones the player passed over who are still in the outfit and might want it. */
export function passedOver(w: World): Person[] {
  const pl = me(w);
  return (w.player.heir?.passed ?? []).filter((x) => !x.settled).map((x) => w.people[x.id]).filter((p) => isAlive(p) && p.outfitId !== null && p.outfitId === pl.outfitId && p.id !== w.player.heir?.id);
}
function tie(w: World, q: Person, h: Person): number {
  const sp = P(w, h.spouse);
  if (sp && (sp.birthHouse === q.houseId || sp.birthHouse === q.birthHouse)) return 24;   // his wife's people
  return q.houseId === h.houseId ? 10 : unionBetween(w, q.houseId, h.houseId) ? 8 : 0;
}
/** Who each man at the table would stand behind if the chair were empty tomorrow. */
export function stances(w: World, o: Outfit | undefined, h: Person | undefined): Stance[] {
  if (!o || !h) return [];
  const pl = me(w), st = w.player.heir;
  const others = passedOver(w);
  const r = readiness(w, h);
  return members(w, o).filter((q) => (q.rank === 'capo' || q.rank === 'underboss' || q.rank === 'consigliere') && q.id !== pl.id && q.id !== h.id && !others.includes(q))
    .sort((a, b) => b.standing - a.standing).map((q): Stance => {
      const t = tie(w, q, h), taught = st?.with === q.id || q.id === h.mentor;
      const mine = loyalty(w, q.id, h.id) + loyalty(w, q.id, pl.id) * 0.35 + r * 0.45 + t + (taught ? 22 : 0) - hatred(w, q.id, h.id) * 0.5;
      const best = others.map((x) => ({ x, v: loyalty(w, q.id, x.id) + x.standing * 0.35 + tie(w, q, x) + (has(q, 'oldschool') && x.born < h.born ? 12 : 0) + readiness(w, x) * 0.4 - hatred(w, q.id, x.id) * 0.5 + 8 })).sort((a, b) => b.v - a.v)[0];
      const wants = q.ambition.kind === 'chair' || q.ambition.kind === 'rise' || has(q, 'ambitious');
      const self = q.rank === 'consigliere' && !wants ? -99 : q.standing * 0.55 + (q.rank === 'underboss' ? 14 : 0) + (wants ? 16 : 0) - loyalty(w, q.id, pl.id) * 0.25;
      if (best && best.v > mine && best.v > self) return { who: q, for: 'other', other: best.x, why: tie(w, q, best.x) >= 20 ? 'family by marriage' : has(q, 'oldschool') && best.x.born < h.born ? 'thinks it goes to the elder' : `likes ${him(best.x)} better` };
      if (self > mine + 6) return { who: q, for: 'self', why: r < 40 ? 'does not see a boss there' : wants ? 'has wanted it for years' : 'thinks it is his turn'.replace('his', his(q)) };
      if (mine < self + 6 || mine < 38) return { who: q, for: 'open', why: r < 40 ? `thinks ${he(h)} is not ready` : 'is waiting to see' };
      return { who: q, for: 'heir', why: taught ? `taught ${him(h)}` : t >= 20 ? 'family by marriage' : loyalty(w, q.id, h.id) > 30 ? `likes ${him(h)}` : 'would do it for you' };
    });
}
/** The officials on the outfit's weekly who would go on taking it from the heir. */
export function officials(w: World, o: Outfit | undefined, h: Person | undefined): { stay: Person[]; go: Person[] } {
  const stay: Person[] = [], go: Person[] = [];
  if (o && h) for (const s of seatsOf(w)) {
    const x = P(w, s.holder);
    if (!isAlive(x) || s.payroll[o.id] === undefined) continue;
    (readiness(w, h) + loyalty(w, x.id, h.id) + (has(x, 'greedy') || has(x, 'crooked') ? 12 : 0) >= 46 ? stay : go).push(x);
  }
  return { stay, go };
}

// ---------------------------------------------------------------- naming him

/** The player says who. Whoever thought it would be him hears about it before supper. */
export function nameHeir(c: Ctx, id: number): string {
  const { w } = c;
  const pl = me(w), h = P(w, id), st = heirState(w);
  if (!h || !heirsOpen(w).some((x) => x.id === id)) return 'Not possible.';
  if (st.id === id) return `${first(h)} is the one already.`;
  const old = namedHeir(w);
  const again = old && w.day - st.since < 2 * 365;
  if (old) {
    remember(w, old.id, pl.id, { kind: 'humiliation', act: 'unnamed_heir', w: 20, witnesses: 4 });
    st.passed = st.passed.filter((x) => x.id !== old.id).concat({ id: old.id, day: w.day });
    // his wife's people married an heir, and now they have not
    for (const u of liveUnions(w)) if (u.m === old.id || u.f === old.id) wear(w, u, -18, `${first(old)} was put aside.`);
  }
  st.id = h.id; st.since = w.day; st.with = st.from = st.until = undefined; st.told = undefined; st.served = 0; st.met = {};
  st.passed = st.passed.filter((x) => x.id !== h.id);
  remember(w, h.id, pl.id, { kind: 'bond', act: 'named_heir', w: 16 });
  if (again) pl.standing = Math.max(0, pl.standing - 3);
  const sore = heirsOpen(w).filter((x) => x.id !== h.id && age(w, x) >= 16 && !x.legit && (x.sex === 'm' || x.outfitId !== null)
    && (x.father === pl.id || x.mother === pl.id || (x.outfitId !== null && x.outfitId === pl.outfitId)) && (x.born < h.born || x.rank !== 'none'));
  for (const x of sore) {
    if (st.passed.some((y) => y.id === x.id)) continue;
    st.passed.push({ id: x.id, day: w.day });
    remember(w, x.id, pl.id, { kind: 'humiliation', act: 'passed_over_heir', w: x.born < h.born ? 13 : 7, witnesses: 2 });
    remember(w, x.id, h.id, { kind: 'slight', act: 'got_the_chair', w: 10 });
  }
  chron(w, { kind: 'heir', head: `${first(h)} is the one`, text: `${nm(pl)} has let it be known that ${nm(h)} comes after ${him(pl)}. ${old ? `Last time it was ${first(old)}. People are being careful what they have engraved.` : sore.length ? `${nm(sore[0])} was in the next room.` : 'Nobody was surprised, or said so.'}`, people: [pl.id, h.id, ...sore.map((x) => x.id)], houses: [pl.houseId], weight: 2, public: true });
  const loud = sore.filter((x) => age(w, x) >= 17).sort((a, b) => Number(b.outfitId !== null) - Number(a.outfitId !== null) || a.born - b.born)[0] ?? (old && old.id !== h.id ? old : undefined);
  if (loud && manual(w)) raise(c, 'heir_passed', { who: loud.id, heir: h.id }, true);
  return `You said it at Sunday dinner, between the meat and the salad. "${first(h)}, when I'm gone." ${age(w, h) < 14 ? `${first(h)} asked if ${he(h)} could have the car, too.` : `${first(h)} went red to the ears, and somebody dropped a fork.`}${again ? ' It is the second time in two years, and the uncles have started a pool.' : ''}`;
}

/** The men who could teach him: whoever sits at the table and is on the street. */
export function teachers(w: World): Person[] {
  const pl = me(w), o = outfitOf(w, pl), h = namedHeir(w);
  if (!o || !h) return [];
  return members(w, o).filter((q) => (q.rank === 'capo' || q.rank === 'underboss' || q.rank === 'consigliere') && q.id !== h.id && !isInside(w, q) && q.id !== pl.id).sort((a, b) => b.standing - a.standing);
}
export const BEST = (p: Person) => (['nerve', 'cunning', 'acumen', 'presence', 'discretion'] as const).slice().sort((a, b) => skill(p, b) - skill(p, a))[0];
const MONTHS = 14;

export function teachBar(w: World): string | undefined {
  const h = namedHeir(w), o = outfitOf(w, me(w));
  if (!h) return 'Nobody is named.';
  if (!o) return 'You have no outfit to send anybody to.';
  if (isInside(w, h)) return `${first(h)} is behind bars.`;
  if (age(w, h) < 14) return `${first(h)} is ${age(w, h)}. Let ${him(h)} finish school.`;
  if (h.outfitId !== null && h.outfitId !== o.id) return `${first(h)} is with another outfit.`;
  return undefined;
}
export function sendToLearn(c: Ctx, id: number): string {
  const { w } = c;
  const h = namedHeir(w), pl = me(w), o = outfitOf(w, pl), st = heirState(w);
  const t = teachers(w).find((x) => x.id === id);
  const bar = teachBar(w);
  if (bar || !h || !o || !t) return bar ?? 'Not possible.';
  if (st.with === t.id) return `${first(h)} is with ${first(t)} already.`;
  if (isInside(w, pl)) return insideWhy(w, pl);
  if (hoursLeft(w) < 1) return noHours(1);
  spendHours(w, 1);
  if (h.outfitId === null && age(w, h) >= 16 && (h.sex === 'm' || o.kind !== 'family')) { h.legit = undefined; enlist(c, o, h); }
  if (t.rank === 'capo' && (h.rank === 'associate' || h.rank === 'soldier')) { h.capo = t.id; h.sponsor = undefined; }
  st.with = t.id; st.from = w.day; st.until = w.day + Math.round(MONTHS * FAR); st.told = undefined;
  remember(w, t.id, pl.id, { kind: 'esteem', act: 'trusted_with_heir', w: 10 });
  return `${nm(t)} said ${he(t)}'d treat ${him(h)} like anybody else, and you both knew what that was worth. ${first(h)} starts Monday. ${He(h)} has been told to bring the coffee and keep ${his(h)} mouth shut, in that order.`;
}

/** An evening with one man, so he can see for himself. */
export function bringRound(c: Ctx, id: number): string {
  const { w, rng } = c;
  const h = namedHeir(w), q = P(w, id), pl = me(w), st = heirState(w);
  const bar = roundBar(w, id);
  if (bar || !h || !q) return bar ?? 'Not possible.';
  spendHours(w, 2);
  (st.met ??= {})[q.id] = w.day;
  const good = rng.chance(clamp(0.35 + skill(h, 'presence') * 0.035 + loyalty(w, q.id, pl.id) / 250 + (tie(w, q, h) > 10 ? 0.1 : 0), 0.15, 0.95));
  if (good) {
    remember(w, q.id, h.id, { kind: 'bond', act: 'brought_round', w: 13 });
    remember(w, h.id, q.id, { kind: 'esteem', act: 'brought_round', w: 6 });
    return rng.pick([
      `${first(h)} let ${nm(q)} win at cards, and let ${him(q)} see it. ${first(q)} laughed till ${he(q)} coughed. "That's you," ${he(q)} said to you. "That's you all over."`,
      `${nm(q)} asked ${first(h)} what ${he(h)}'d do about a man who was short two weeks running. ${first(h)} asked how his kids were. ${first(q)} poured ${him(h)} the good stuff after that.`,
    ]);
  }
  remember(w, q.id, h.id, { kind: 'slight', act: 'brought_round', w: 5 });
  return rng.pick([
    `${first(h)} talked too much. ${nm(q)} looked at ${his(q)} watch, then at you, then at ${his(q)} watch.`,
    `${first(h)} sent back the wine. In ${nm(q)}'s cousin's restaurant. ${first(q)} said it was fine, and it was not fine.`,
  ]);
}
export function roundBar(w: World, id: number): string | undefined {
  const h = namedHeir(w), q = P(w, id), pl = me(w);
  if (!h || !isAlive(q)) return 'Not possible.';
  if (isInside(w, pl)) return insideWhy(w, pl);
  if (isInside(w, h)) return `${first(h)} is behind bars.`;
  if (isInside(w, q)) return `${first(q)} is behind bars.`;
  if (age(w, h) < 14) return `${first(h)} is too young to be out that late.`;
  const last = w.player.heir?.met?.[id];
  if (last !== undefined && w.day - last < 120) return `${first(q)} has seen enough of ${him(h)} for one season.`;
  return hoursLeft(w) < 2 ? noHours(2) : undefined;
}

// ---------------------------------------------------------------- the months

/** What the one he has named is learning at somebody's elbow. Once. */
export const HEIR_CALLS = new Caller('the one he has named', {
  often: 0.33,
  offers: ({ w, rng }) => {
    const st = w.player.heir, h = st && namedHeir(w), t = st && P(w, st.with);
    if (!st || !h || !isAlive(t) || st.told || st.from === undefined || w.day - st.from <= 110 || !manual(w) || isInside(w, h) || isInside(w, t)) return [];
    return [{ kind: 'heir_lesson', with: { heir: h.id, teacher: t.id, v: rng.int(0, 2) }, taken: () => { st.told = true; } }];
  },
});

export function heirsMonthly(c: Ctx) {
  const { w, rng } = c;
  const st = w.player.heir;
  if (!st) return;
  const pl = me(w), o = outfitOf(w, pl), h = namedHeir(w);
  if (st.id !== undefined && !h) { st.id = undefined; st.with = undefined; }
  st.passed = st.passed.filter((x) => isAlive(w.people[x.id]));
  if (h && st.with !== undefined) {
    const t = P(w, st.with);
    if (!isAlive(t) || !o || t.outfitId !== o.id || isInside(w, t)) st.with = undefined;
    else if (!isInside(w, h)) {
      st.served = (st.served ?? 0) + 1;
      const k = BEST(t);
      if (h.skills[k] < Math.min(18, skill(t, k)) && rng.chance(0.24)) h.skills[k]++;
      const trade = specialities(t, 1)[0];
      if (trade) practise(c, h, trade, 1.5, `at ${nm(t)}'s elbow`);
      remember(w, t.id, h.id, { kind: 'bond', act: 'taught_heir', w: 5, stack: 800 });
      remember(w, h.id, t.id, { kind: 'bond', act: 'learned_from', w: 5, stack: 800 });
      if (h.outfitId === o.id && h.standing < 32) h.standing = Math.min(100, h.standing + 0.7);
      if (st.until !== undefined && w.day >= st.until) {
        st.with = undefined;
        if (manual(w)) raise(c, 'notice', { title: `${first(h)} is back from ${nm(t)}`, text: `${nm(t)} brought ${first(h)} back ${his(t)} own self, fourteen months older and ten pounds heavier. "${He(h)}'ll do," ${he(t)} said, which from ${him(t)} is a parade. The table will have heard by tonight. What they make of it is on the House page.`, art: 'table' });
      }
    }
  }
  if (!manual(w) || !o || o.boss !== pl.id) return;
  for (const x of st.passed) {
    const p = w.people[x.id];
    if (p.outfitId !== o.id || p.rank === 'none' || isInside(w, p)) continue;
    // a crew that was promised and never came
    if (x.due !== undefined && w.day > x.due) {
      if (p.rank === 'capo' || p.rank === 'underboss' || p.rank === 'consigliere') { x.due = undefined; x.settled = true; continue; }
      x.due = undefined; x.settled = undefined;
      remember(w, p.id, pl.id, { kind: 'betrayal', act: 'broke_word', w: 16 });
    }
    if (x.settled || w.day - x.day < 200 || w.factions.some((f) => f.outfit === o.id && !f.ended && (f.kind === 'blood' || f.leader === p.id))) continue;
    const behind = stances(w, o, h).filter((s) => s.other === p).length;
    const temper = (has(p, 'proud') ? 1.6 : 1) * (has(p, 'ambitious') || p.ambition.kind === 'chair' || p.ambition.kind === 'rise' ? 1.5 : 1) * (has(p, 'humble') || has(p, 'forgiving') ? 0.4 : 1);
    if (hatred(w, p.id, pl.id) + behind * 12 < 14 || !rng.chance(0.02 * temper * (1 + behind))) continue;
    startFaction(c, o, 'blood', p);
  }
}

/** A faction for the son who was passed over gets the men who would back him: his own crew, and whoever at the table is his. */
export function bloodBackers(w: World, o: Outfit, f: Faction): Person[] {
  const l = w.people[f.leader], pl = me(w), h = namedHeir(w);
  const table = new Set(stances(w, o, h).filter((s) => s.other?.id === l.id).map((s) => s.who.id));
  return members(w, o).filter((p) => p.id !== pl.id && p.id !== l.id && p.id !== h?.id && (table.has(p.id) || (p.capo !== undefined && (table.has(p.capo) || p.capo === l.id)) || loyalty(w, p.id, l.id) > loyalty(w, p.id, pl.id)));
}
/** The boss gave way: it goes to the one who asked. */
export function giveWay(c: Ctx, leader: Person) { if (leader.houseId === c.w.player.houseId) nameHeir(c, leader.id); }

// ---------------------------------------------------------------- the empty chair

/** When the player dies in the chair: what being named is worth when the table counts. */
export function heirClaim(w: World, o: Outfit, dead: Person): { heir: Person; pull: number; leads: Map<number, number> } | undefined {
  if (dead.id !== w.player.charId || o.boss !== dead.id) return undefined;
  const h = namedHeir(w);
  if (!h || chairBar(w, o, h)) return undefined;
  const st = stances(w, o, h);
  const n = st.reduce((s, x) => s + (x.for === 'heir' ? (x.who.rank === 'capo' ? 22 : 28) : x.for === 'other' ? -12 : x.for === 'self' ? -6 : 0), 0);
  // and a crew votes with the man it eats with: who each of them at the table has settled on
  const leads = new Map<number, number>();
  for (const x of st) if (x.for !== 'open') leads.set(x.who.id, x.for === 'heir' ? h.id : x.for === 'other' ? x.other!.id : x.who.id);
  return { heir: h, pull: 38 + readiness(w, h) * 0.7 + n, leads };
}

/** After the funeral: what passes to the heir with the name, and who will not have it. */
export function afterSuccession(c: Ctx, dead: Person, heir: Person, chosen: boolean) {
  const { w } = c;
  const st = w.player.heir;
  // his own men, if the heir can hold men and is in the same outfit
  if (heir.outfitId !== null && heir.outfitId === dead.outfitId && canHold(heir)) for (const p of members(w, w.outfits[heir.outfitId])) if (p.pledge?.to === dead.id) p.pledge = { ...p.pledge, to: heir.id, last: w.day };
  const o = outfitOf(w, heir);
  if (chosen && o && o.boss === heir.id) {
    const go = officials(w, o, heir).go;
    for (const s of seatsOf(w)) if (s.payroll[o.id] !== undefined && go.some((x) => x.id === s.holder)) { delete s.payroll[o.id]; touchHolds(); }
  }
  const sore = (st?.passed ?? []).filter((x) => !x.settled && x.id !== heir.id).map((x) => w.people[x.id]).filter((p) => isAlive(p) && heir.outfitId !== null && p.outfitId === heir.outfitId && !isInside(w, p));
  w.player.heir = undefined;
  if (!chosen || !sore.length || w.player.auto || !o || o.boss !== heir.id) return;
  raise(c, 'heir_brother', { who: sore.sort((a, b) => b.standing - a.standing)[0].id });
}
/** One line for the letter that begins the new life: whether the table did what it was told. */
export function heirLine(w: World, h: Person, d: Person, named: boolean): string {
  if (!named) return '';
  const o = outfitOf(w, h);
  if (d.rank !== 'boss' || d.outfitId === null) return ` ${He(d)} named you, and nobody can say otherwise.`;
  if (o && o.boss === h.id) return ` ${He(d)} said it would be you, and the table did as it was told. You have the chair.`;
  const b = P(w, w.outfits[d.outfitId]?.boss);
  return ` ${He(d)} said it would be you. ${b && isAlive(b) ? `The table said ${nm(b)}.` : 'The table said nothing at all.'} A dead man's word goes as far as the cemetery gate.`;
}

/** He walks out, with whoever is behind him; alone, he only slams the door. */
export function walkOut(c: Ctx, p: Person): string {
  const { w } = c;
  const pl = me(w), o = outfitOf(w, pl);
  if (!o || p.outfitId !== o.id) return '';
  const men = members(w, o).filter((q) => q.id !== p.id && q.id !== pl.id && q.houseId !== pl.houseId && (q.capo === p.id || loyalty(w, q.id, p.id) > loyalty(w, q.id, pl.id) + 4)).slice(0, 14);
  if (men.length >= 2) { const n = splitOutfit(c, o, p, men, 'who got the chair'); return `${nm(p)} was gone by Thursday and took ${men.length} men with ${him(p)}. They call themselves ${n.name} now. Your mother has a picture of the two of you on a pony, and she's turned it to the wall.`; }
  p.outfitId = null; p.rank = 'none'; p.capo = undefined; p.sponsor = undefined;
  w.idx!.gen++;
  return `${nm(p)} left the club with ${his(p)} hat on and nobody behind ${him(p)}. ${He(p)} looked back once, to check.`;
}
export function giveCrew(c: Ctx, p: Person): string {
  const o = outfitOf(c.w, me(c.w));
  if (!o) return '';
  fillSeat(c, o, 'capo', p, true);
  const x = c.w.player.heir?.passed.find((y) => y.id === p.id); if (x) x.settled = true;
  return `${nm(p)} has a crew.`;
}
/** Of the same standing as the men who would be passed over for it? */
export const crewBar = (w: World, p: Person): string | undefined => { const o = outfitOf(w, me(w)); return !o || o.boss !== w.player.charId ? 'You are not the boss.' : p.outfitId !== o.id ? `${He(p)} is not in the outfit.` : p.rank === 'capo' ? `${He(p)} has one.` : p.rank !== 'soldier' ? `${He(p)} has not been made.` : scoreFor(w, o, p) < 20 ? 'The others would laugh.' : undefined; };
export const kinWord = (w: World, p: Person) => kinLabel(w, me(w), p) ?? 'blood';
