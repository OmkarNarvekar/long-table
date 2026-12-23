// What the player can see and do about his family's marriages and about who comes after him: the two sections of the House
// page, and the table a match is bargained over.
import { fmtMonth, yearOf } from './calendar';
import { BEST, bringRound, chairBar, crewBar, giveCrew, heirsOpen, kinWord, nameHeir, namedHeir, officials, passedOver, readiness, readyWord, roundBar, sendToLearn, stances, teachBar, teachers } from './heirs';
import { playerHeir } from './life';
import { between, breakOff, candidatesFor, elderOf, evenable, givable, matchable, matchBar, MATCH_HOURS, proposeMatch, weigh, will } from './matches';
import { first, He, his, nm } from './text';
import type { MatchTerms, World } from './types';
import { age, isAlive, isInside, P, type Ctx } from './world';
import { askKin, era, holdWord, kinAsks, myUnions, ours, outfitOfHouse, speaker, theirHouse, theirsOf, type KinAsk, type KinAskView } from './unions';
import type { PersonRef } from './viewtypes';
import { ref } from './view';

export interface HeirCard {
  boss: boolean;
  named?: PersonRef; kin?: string; since?: number; ready?: number; word?: string; bar?: string;
  fallback?: PersonRef;
  open: { ref: PersonRef; line: string }[];
  learning?: { ref: PersonRef; until: string };
  teachBar?: string;
  teachers: { ref: PersonRef; line: string }[];
  table: { ref: PersonRef; stands: 'heir' | 'other' | 'self' | 'open'; other?: string; why: string; bar?: string }[];
  stay: number; go: PersonRef[];
  passed: { ref: PersonRef; line: string; crewBar?: string }[];
}
export interface UnionCard { id: number; ours: PersonRef; theirs: PersonRef; house: string; outfit?: string; head?: PersonRef; since: number; hold: number; word: string; pact: boolean; log: { date: string; text: string }[]; asks: KinAskView[] }
export interface KinView {
  heir: HeirCard;
  unions: UnionCard[];
  promised: { id: number; ours: PersonRef; theirs: PersonRef; when: string; terms: string; against: boolean }[];
  matchable: { ref: PersonRef; you: boolean }[];
}
const SKILL: Record<ReturnType<typeof BEST>, string> = { nerve: 'nerve', cunning: 'cunning', acumen: 'money', presence: 'handling people', discretion: 'keeping quiet' };
const dollars = (n: number) => `$${Math.round(n).toLocaleString()}`;

export function kinView(w: World): KinView | null {
  const pl = P(w, w.player.charId);
  if (!pl) return null;
  const o = pl.outfitId !== null ? w.outfits[pl.outfitId] : undefined;
  const boss = !!o && o.boss === pl.id;
  const h = namedHeir(w), st = w.player.heir;
  const fall = h ? undefined : playerHeir(w, pl);
  const off = officials(w, boss ? o : undefined, h);
  const mate = h && st?.with !== undefined ? P(w, st.with) : undefined;
  return {
    heir: {
      boss,
      named: h && ref(w, h), kin: h && kinWord(w, h), since: h && st ? yearOf(st.since) : undefined,
      ready: h && readiness(w, h), word: h && readyWord(readiness(w, h)), bar: h && boss ? chairBar(w, o, h) : undefined,
      fallback: fall && ref(w, fall),
      open: heirsOpen(w).filter((p) => p.id !== h?.id).map((p) => ({ ref: ref(w, p), line: `${kinWord(w, p)}, ${age(w, p)}, ${readyWord(readiness(w, p))}` })),
      learning: mate && st?.until !== undefined ? { ref: ref(w, mate), until: fmtMonth(st.until) } : undefined,
      teachBar: h ? teachBar(w) : undefined,
      teachers: teachers(w).map((t) => ({ ref: ref(w, t), line: `${t.rank}, best at ${SKILL[BEST(t)]}` })),
      table: (boss ? stances(w, o, h) : []).map((s) => ({ ref: ref(w, s.who), stands: s.for, other: s.other && nm(s.other), why: s.why, bar: roundBar(w, s.who.id) })),
      stay: off.stay.length, go: off.go.map((p) => ref(w, p)),
      passed: passedOver(w).map((p) => {
        const x = st?.passed.find((y) => y.id === p.id);
        return { ref: ref(w, p), line: x?.due !== undefined ? `You promised ${p.sex === 'm' ? 'him' : 'her'} a crew by ${fmtMonth(x.due)}.` : `${He(p)} has not forgotten it.`, crewBar: crewBar(w, p) };
      }),
    },
    unions: myUnions(w).sort((a, b) => b.hold - a.hold).map((u) => {
      const house = theirHouse(w, u), t = speaker(w, house), x = outfitOfHouse(w, house);
      return { id: u.id, ours: ref(w, ours(w, u)), theirs: ref(w, theirsOf(w, u)), house: w.houses[house].name, outfit: x?.name, head: t && ref(w, t), since: yearOf(u.day), hold: Math.round(u.hold), word: holdWord(u.hold), pact: !!u.pact, log: u.log.slice(-4).reverse().map((l) => ({ date: fmtMonth(l.day), text: l.text })), asks: kinAsks(w, u) };
    }),
    promised: (w.matches ?? []).filter((m) => isAlive(P(w, m.mine)) && isAlive(P(w, m.other))).map((m) => ({ id: m.id, ours: ref(w, w.people[m.mine]), theirs: ref(w, w.people[m.other]), when: fmtMonth(m.wed), terms: termsLine(w, m.terms), against: !!m.against })),
    matchable: matchable(w).map((p) => ({ ref: ref(w, p), you: p.id === pl.id })),
  };
}
function termsLine(w: World, t: MatchTerms): string {
  const v = t.place !== undefined ? w.venues.find((x) => x.id === t.place) : undefined;
  const out = [t.cash > 0 ? `you pay ${dollars(t.cash)}` : t.cash < 0 ? `they pay ${dollars(-t.cash)}` : '', v ? `${v.name} goes with it` : '', t.pact ? 'each stands with the other in a fight' : '', t.even ? 'what they owe you is forgotten' : '', t.bury ? 'the old quarrel is buried' : ''].filter(Boolean);
  return out.length ? `On the day, ${out.join('; ')}.` : 'Nothing changes hands.';
}

export interface MatchView {
  kid: PersonRef; you: boolean;
  others: { ref: PersonRef; line: string }[];
  other?: PersonRef; elder?: PersonRef;
  word: string; p: number; notes: { text: string; good: boolean }[];
  will: string; against: boolean;
  step: number; most: number; purse: number;
  places: { id: number; name: string }[];
  owed?: string; quarrel: boolean; pact: boolean;
  hours: number; bar?: string;
}
const oddsWord = (p: number) => (p < 0.15 ? 'They would laugh' : p < 0.35 ? 'Not likely' : p < 0.55 ? 'It could go either way' : p < 0.78 ? 'They are listening' : 'They would jump at it');

export function matchView(w: World, mine: number, other: number | undefined, t: MatchTerms): MatchView | null {
  const k = matchable(w).find((p) => p.id === mine), pl = P(w, w.player.charId);
  if (!k || !pl) return null;
  const list = candidatesFor(w, k);
  const o = list.find((p) => p.id === other) ?? list[0];
  const line = (p: typeof k) => { const x = outfitOfHouse(w, p.houseId), s = speaker(w, p.houseId); return [String(age(w, p)), x && s ? (s.id === p.id ? `${s.rank} in ${x.name}` : `${his(p)} family is ${s.rank === 'boss' ? 'at the head of' : `${s.rank === 'associate' || s.rank === 'underboss' ? 'an' : 'a'} ${s.rank}'s in`} ${x.name}`) : `the ${w.houses[p.houseId].name}s, out of the life now`].join(', '); };
  const step = era(w, 100);
  const base = { kid: ref(w, k), you: k.id === pl.id, others: list.map((p) => ({ ref: ref(w, p), line: line(p) })), step, most: step * 40, purse: Math.max(0, Math.round(pl.wealth)), places: givable(w).map((v) => ({ id: v.id, name: v.name })), hours: MATCH_HOURS };
  if (!o) return { ...base, word: 'Nobody suitable', p: 0, notes: [], will: '', against: false, quarrel: false, pact: false, bar: 'There is nobody of the right age in the other houses just now.' };
  const g = weigh(w, k, o, t), wl = will(w, k, o), f = evenable(w, o), them = outfitOfHouse(w, o.houseId), e = elderOf(w, o);
  return { ...base, other: ref(w, o), elder: ref(w, e), word: oddsWord(g.p), p: g.p, notes: g.notes, will: wl.word, against: wl.n < 0, owed: f ? `a ${f.size} favour` : undefined, quarrel: between(w, o) > 8, pact: !!them && pl.outfitId !== null && them.id !== pl.outfitId, bar: matchBar(w, k, o, t) };
}

// ---------------------------------------------------------------- what the player does there

export const cmdMatch = (c: Ctx, mine: number, other: number, t: MatchTerms): string => proposeMatch(c, mine, other, t);
export function cmdKin(c: Ctx, key: string, target: number): string {
  if (key === 'men' || key === 'word' || key === 'money') return askKin(c, target, key as KinAsk);
  const m = c.w.matches?.find((x) => x.id === target);
  if (key !== 'break' || !m) return 'Not possible.';
  const e = elderOf(c.w, c.w.people[m.other]);
  breakOff(c, target, false);
  return `You went and told ${nm(e)} yourself. It took four minutes, and somebody had time to bring out the good cups and take them away again.`;
}
export function cmdHeir(c: Ctx, key: string, target: number): string {
  const { w } = c, p = P(w, target);
  if (key === 'name') return nameHeir(c, target);
  if (key === 'send') return sendToLearn(c, target);
  if (key === 'round') return bringRound(c, target);
  if (key === 'recall') {
    const h = namedHeir(w), st = w.player.heir;
    if (!h || st?.with === undefined) return 'Not possible.';
    const t = w.people[st.with]; st.with = undefined; st.until = undefined;
    return `${first(h)} is home. ${nm(t)} said ${h.sex === 'm' ? 'he' : 'she'} was just getting the hang of the coffee.`;
  }
  if (key === 'crew' && p) {
    if (isInside(w, p)) return `${first(p)} is behind bars.`;
    return passedOver(w).includes(p) ? crewBar(w, p) ?? giveCrew(c, p) : 'Not possible.';
  }
  return 'Not possible.';
}
