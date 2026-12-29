// Plots with other people in them. The player says what he means to do and to whom, and then he has to find who will do it
// with him, one man at a time, and every man he asks is a man who knows. Two kinds: a man is to be hurt or killed, and what
// counts is nerve and who can get near him; or a man is to be put out of his seat, and what counts is who would stand up in
// front of the old man and say so. Asking is an ordinary ask (asks.ts); this file is who could be asked, what it adds up
// to, and what happens on the day.
import type { Outfit, Person, Rank, Scheme, World } from '../types';
import { age, chron, closeKin, feel, getRel, has, hatred, hoursLeft, isAlive, isInside, isJailed, loyalty, noHours, P, remember, skill, spendHours, type Ctx } from '../world';
import { evOpt as opt, raise, registerSpecs } from '../events';
import { activeScheme, killOdds, nearHim, startScheme } from '../schemes';
import { fillSeat, members, rankValue } from '../outfits';
import { crewMen } from '../crews';
import { splitOutfit, stepAside } from '../family';
import { startOp } from '../ops';
import { warn } from '../acts';
import { definingMemory, swearVendetta } from '../hostility';
import { grantFavour, settleFavour } from '../favours';
import { VERBS } from '../approaches';
import { infl } from '../kit';
import { fmtMonth } from '../calendar';
import { first, He, he, him, his, nm, Cap, theirs } from '../text';
import { step } from '../career';
import { circleOf, outfitFor, isMade } from './wants';
import { wordOn, endWord } from './word';
import { registerAsks, luck, meOf, type Note } from './kit';
import { askSheet } from './asks';

const pct = (v: number) => Math.max(3, Math.min(97, Math.round(v)));
const list = (xs: string[]) => (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`);
const SEAT: Partial<Record<Rank, string>> = { capo: 'crew', underboss: 'seat', consigliere: 'seat', boss: 'chair' };
/** Is this a plot over a seat, and not over a man's skin? */
export const seatPlot = (s: Scheme) => s.kind === 'oust';
/** The player's own plot, if it is of the kind that other people come into. */
export function myPlot(w: World): Scheme | undefined {
  const s = activeScheme(w, w.player.charId);
  return s && (s.kind === 'murder' || s.kind === 'beating' || s.kind === 'oust') ? s : undefined;
}
export const backersOf = (w: World, s: Scheme) => s.accomplices.map((id) => w.people[id]).filter((q): q is Person => isAlive(q));

// ---------------------------------------------------------------- what it adds up to

/** What a man's voice is worth in the room. */
const say = (w: World, p: Person) => 4 + p.standing / 8 + (p.rank === 'capo' ? 3 + crewMen(w, p.id).length * 1.2 : p.rank === 'underboss' ? 8 : p.rank === 'consigliere' ? 7 : 0);

export interface Count { for: number; against: number; idle: number; pct: number; lean: number; boss?: Person }
/** How it would go if it were put to the table today. */
export function countVoices(w: World, s: Scheme): Count {
  const me = w.people[s.owner], t = w.people[s.target], o = outfitFor(w, t);
  if (!o || !me || !t) return { for: 0, against: 1, idle: 0, pct: 3, lean: 0 };
  const boss = P(w, o.boss), chair = o.boss === t.id, inIt = new Set(s.accomplices);
  let yes = say(w, me), no = chair ? say(w, t) + 6 : say(w, t), idle = 0;
  for (const q of members(w, o)) {
    if (q.id === me.id || q.id === t.id || q.id === o.boss || !isMade(q) || isJailed(w, q)) continue;
    if (inIt.has(q.id)) yes += say(w, q);
    else if (loyalty(w, q.id, t.id) > 20 || closeKin(w, t).some((k) => k.id === q.id)) no += say(w, q);
    else idle += say(w, q);
  }
  if (chair) return { for: yes, against: no, idle, pct: pct((yes / Math.max(1, yes + no + idle * 0.55)) * 100), lean: 0, boss };
  // below the chair it is the old man who says, and he looks at who is standing where before he says it
  const lean = boss ? (loyalty(w, boss.id, me.id) - loyalty(w, boss.id, t.id)) * 0.45 : 0;
  const known = t.secrets.some((q) => (q.kind === 'skim' || q.kind === 'informant') && q.knownBy.includes(me.id)) ? 26 : 0;
  const weak = (t.standing < 45 ? 6 : 0) + (isInside(w, t) ? 16 : 0) + (age(w, t) >= 68 ? 7 : 0);
  return { for: yes, against: no, idle, lean: Math.round(lean), boss, pct: pct(20 + lean + known + weak + ((yes - no) / Math.max(12, yes + no + idle * 0.4)) * 58) };
}

/** What each of them would bring to it. */
export function brings(w: World, s: Scheme, x: Person): string {
  const t = w.people[s.target], me = w.people[s.owner];
  if (seatPlot(s)) {
    const b = P(w, outfitFor(w, t)?.boss);
    if (x.rank === 'capo') { const n = crewMen(w, x.id).length; return n ? `${He(x)} speaks for ${n === 1 ? 'one man' : `${n} men`} besides ${x.sex === 'm' ? 'himself' : 'herself'}.` : `${Cap(his(x))} is a capo's voice.`; }
    if (x.rank === 'underboss' || x.rank === 'consigliere') return `${He(x)} sits next to the old man.`;
    if (b && b.id !== t.id && loyalty(w, b.id, x.id) > 22) return `The old man listens to ${him(x)}.`;
    return x.standing >= 40 ? `${He(x)} is thought well of. It would be noticed.` : 'One more voice in the room.';
  }
  if (x.spouse === t.id) return `${He(x)} knows which window sticks.`;
  if (x.houseId === t.houseId) return `${He(x)} sits at the same table on Sundays.`;
  if (nearHim(w, x, t)) return `${He(x)} knows where ${first(t)} eats, and with whom.`;
  const n = skill(x, 'nerve');
  if (x.kills > 0) return `${He(x)} has done it before.`;
  return n >= 13 ? `Nerve ${n}. ${He(x)} would do the heavy part.` : n >= 9 ? `Nerve ${n}. ${He(x)} would not run.` : `Nerve ${n}. ${He(x)} could sit in the car.`;
}
/** What the player is risking by asking him. Empty when there is nothing to say about it. */
export function riskOf(w: World, s: Scheme, x: Person): string {
  const t = w.people[s.target], me = w.people[s.owner];
  const a = loyalty(w, x.id, t.id), b = loyalty(w, x.id, me.id);
  if (a > b + 12) return `${He(x)} would go straight to ${him(t)}.`;
  if (a > b) return `${He(x)} might think it over out loud, and in front of ${first(t)}.`;
  if (has(x, 'drinker')) return `${He(x)} drinks.`;
  if (skill(x, 'discretion') <= 5) return `${He(x)} talks.`;
  return '';
}

export interface Could { x: Person; total: number; verdict: 'yes' | 'near' | 'no'; why: string; block?: string }
/** People who could be asked into it, likeliest first. */
export function couldAsk(w: World, me: Person, s: Scheme, max = 9): Could[] {
  const t = w.people[s.target], ids = new Set<number>();
  for (const q of circleOf(w, me)) ids.add(q.id);
  const o = outfitFor(w, me);
  if (o && seatPlot(s)) for (const q of members(w, o)) if (isMade(q)) ids.add(q.id);
  // people who hate him, and people who live with him, if the player has ever met them
  for (const id of w.idx?.relsBy.get(me.id) ?? []) { const q = w.people[id]; if (isAlive(q) && (hatred(w, id, t.id) >= 14 || q.houseId === t.houseId || nearHim(w, q, t))) ids.add(id); }
  const out: Could[] = [];
  for (const id of ids) {
    const x = w.people[id];
    if (!isAlive(x) || !joins(w, me, x, s)) continue;
    const sh = askSheet(w, x.id, 'join');
    if (!sh) continue;
    const no = sh.notes.filter((q) => q.n < 0 && !q.text.startsWith('It is ') && !q.text.startsWith('You are asking'))[0], yes = sh.notes.filter((q) => q.n > 0)[0];
    out.push({ x, total: sh.total, verdict: sh.verdict, why: (sh.verdict === 'yes' ? yes?.text : no?.text) ?? '', block: sh.block });
  }
  return out.sort((a, b) => b.total - a.total || a.x.id - b.x.id).slice(0, max);
}
/** Is he somebody who could be in it at all? */
function joins(w: World, me: Person, x: Person, s: Scheme): boolean {
  if (x.id === me.id || x.id === s.target || s.accomplices.includes(x.id) || s.knew?.includes(x.id) || age(w, x) < 17 || isInside(w, x)) return false;
  const t = w.people[s.target], o = outfitFor(w, t);
  if (seatPlot(s)) return !!o && x.outfitId === o.id && isMade(x) && x.id !== o.boss;
  // before the seventies nobody asks a woman to hold a gun; they do ask her to leave a door on the latch
  return x.sex === 'm' || nearHim(w, x, t) || x.rank !== 'none' || hatred(w, x.id, t.id) >= 30;
}

// ---------------------------------------------------------------- asking somebody in

registerAsks([{
  key: 'join', again: 200, private: true,
  label: (w) => { const s = myPlot(w), t = P(w, s?.target); return s && t ? (seatPlot(s) ? `Stand up with you against ${nm(t)}` : `Be with you against ${nm(t)}`) : 'Be with you in something'; },
  hint: (w, _m, x) => { const s = myPlot(w); return s ? `${brings(w, s, x)} ${riskOf(w, s, x)}`.trim() : undefined; },
  fits: (w, me, x) => { const s = myPlot(w); return !!s && joins(w, me, x, s); },
  size: (w, _m, x) => {
    const s = myPlot(w), t = P(w, s?.target);
    if (!s || !t) return 40;
    const top = t.rank === 'boss' ? 18 : t.rank === 'underboss' || t.rank === 'capo' ? 9 : has(t, 'made') ? 5 : 0;
    if (s.kind === 'oust') return 24 + (t.rank === 'boss' ? 20 : 6);
    if (s.kind === 'beating') return 17 + top;
    return (x.sex === 'f' || (nearHim(w, x, t) && skill(x, 'nerve') < 9) ? 32 : 38) + top;
  },
  notes: (w, me, x) => {
    const s = myPlot(w), t = P(w, s?.target), out: Note[] = [];
    if (!s || !t) return out;
    const h = hatred(w, x.id, t.id), l = loyalty(w, x.id, t.id), T = first(t);
    if (h >= 4) out.push({ n: Math.min(46, h * 0.8), text: h >= 36 ? `${He(x)} has wanted it for years` : `${He(x)} has something against ${T}` });
    if (l > 4) out.push({ n: -Math.min(46, l * 0.55), text: `${He(x)} thinks a good deal of ${T}` });
    if (x.spouse === t.id) out.push({ n: h >= 24 ? 6 : -28, text: h >= 24 ? `${He(x)} is married to ${him(t)}` : `${Cap(he(t))} is ${his(x)} ${t.sex === 'm' ? 'husband' : 'wife'}` });
    else if (closeKin(w, x).some((k) => k.id === t.id)) out.push({ n: -40, text: `It is ${his(x)} own blood` });
    if (wordOn(w, x.id, 'join', { to: me.id, who: t.id })) out.push({ n: 36, text: `You have ${his(x)} word on it` });
    const n = backersOf(w, s).length;
    if (n) out.push({ n: Math.min(18, n * 6), text: n === 1 ? 'Somebody is in it already' : 'There are others in it already' });
    if (s.kind === 'oust') {
      if (wordOn(w, x.id, 'back', { to: me.id })) out.push({ n: 24, text: `${He(x)} has promised to stand behind you` });
      if (x.id !== s.heir && (x.ambition.kind === 'chair' || x.want?.kind === 'chair' || (t.rank === 'capo' && x.want?.kind === 'crew'))) out.push({ n: -17, text: `${He(x)} would sooner it was ${x.sex === 'm' ? 'himself' : 'herself'}`, hide: true });
      const c = countVoices(w, s);
      out.push({ n: (c.pct - 38) * 0.45, text: c.pct >= 38 ? 'It looks like going your way' : 'It looks like losing' });
      const b = c.boss;
      if (t.rank !== 'boss' && b) { const v = loyalty(w, x.id, b.id); if (v > 30 && c.lean < 0) out.push({ n: -8, text: `${He(x)} does not go against what the old man wants` }); }
    } else {
      const nerve = skill(x, 'nerve');
      if (Math.abs(nerve - 9) >= 2) out.push({ n: (nerve - 9) * 1.7, text: nerve >= 9 ? `${He(x)} has the nerve for it` : `${He(x)} has not the stomach for it`, hide: true });
      if (s.kind === 'murder') {
        if (has(x, 'merciful') || has(x, 'devout')) out.push({ n: -10, text: `${He(x)} would have to live with it` });
        if (has(x, 'cruel') || x.kills > 0) out.push({ n: 7, text: `It would not cost ${him(x)} any sleep` });
        if (x.fear === 'prison') out.push({ n: -6, text: `${He(x)} is afraid of prison`, hide: true });
      }
    }
    return out;
  },
  cash: (w, _m, x) => { const s = myPlot(w); return !s || s.kind === 'oust' ? undefined : (s.kind === 'murder' ? 420 : 110) * infl(w) * (x.wealth > 4000 ? 2 : 1); },
  yes: (c, me, x) => {
    const { w } = c, s = myPlot(w), t = P(w, s?.target);
    if (!s || !t) return '';
    s.accomplices.push(x.id);
    remember(w, x.id, me.id, { kind: 'bond', act: 'in_it_together', w: 7, stack: 400 });
    if (seatPlot(s)) return c.rng.pick([
      `${first(x)} will stand up when you do. ${He(x)} asked who else, and you told ${him(x)}, and ${he(x)} said the names back to you like the stops on a train.`,
      `${first(x)} is with you. ${He(x)} wanted to know what day, so that ${he(x)} could wear the right ${x.sex === 'm' ? 'suit' : 'coat'}.`,
    ]);
    return s.kind === 'murder' ? c.rng.pick([
      `${first(x)} is in it. ${He(x)} did not ask what ${first(t)} had done. ${He(x)} asked about the street, and which way the doors opened.`,
      `${first(x)} said yes, and then said it was a pity, because ${he(x)} had always liked the way ${he(t)} told a story.`,
      `${first(x)} is in it. You shook hands on it, and ${his(x)} was dry.`,
    ]) : c.rng.pick([`${first(x)} is in it. ${He(x)} wanted to know if it was a leg or an arm.`, `${first(x)} said that ${he(x)} had nothing on that week.`]);
  },
  no: (c, me, x) => {
    const { w, rng } = c, s = myPlot(w), t = P(w, s?.target);
    if (!s || !t) return;
    const pledge = wordOn(w, x.id, 'join', { to: me.id, who: t.id });
    if (pledge) endWord(c, pledge, 'broken');
    (s.knew ??= []).push(x.id);
    const a = loyalty(w, x.id, t.id), b = loyalty(w, x.id, me.id);
    if (a > b + 12 && rng.chance(0.65)) {
      told(c, s, x);
      return `${first(x)} got up, and thanked you for the drink, and went out by the front. It took ${him(x)} under an hour. ${nm(t)} knows.`;
    }
    return a > b ? `${He(x)} said no. ${He(x)} said ${he(x)} had not heard you, either. You will have to hope so.` : `${He(x)} said no, and that you could rely on ${him(x)} to have heard nothing.`;
  },
}]);

/** Somebody has gone to the man it was against. */
export function told(c: Ctx, s: Scheme, by: Person) {
  const { w } = c, t = w.people[s.target], me = w.people[s.owner];
  s.done = true; s.exposed = true;
  w.metrics.schemesExposed++;
  warn(c, by, t, me);
  if (seatPlot(s)) remember(w, t.id, me.id, { kind: 'betrayal', act: 'moved_against', w: 18 });
  raise(c, 'plot_betrayed', { informer: by.id, target: t.id });
}

// ---------------------------------------------------------------- a seat

/** Who could sit there afterwards: the player, or a man of his. */
function heirsFor(w: World, me: Person, t: Person): Person[] {
  const need: Partial<Record<Rank, Rank[]>> = { capo: ['soldier'], underboss: ['capo', 'consigliere'], consigliere: ['capo', 'soldier'], boss: ['underboss', 'consigliere', 'capo'] };
  const from = need[t.rank] ?? [], o = outfitFor(w, me);
  if (!o) return [];
  const ok = (q: Person) => from.includes(q.rank) && isMade(q) && !isInside(w, q);
  const out = ok(me) ? [me] : [];
  if (t.rank === 'boss') return out;
  const mine = members(w, o).filter((q) => q.id !== me.id && q.id !== t.id && ok(q) && (loyalty(w, q.id, me.id) >= 20 || q.houseId === me.houseId)).sort((a, b) => loyalty(w, b.id, me.id) - loyalty(w, a.id, me.id));
  return [...out, ...mine.slice(0, 2)];
}
export const canOust = (w: World, me: Person, t: Person) => {
  const o = outfitFor(w, me);
  return !!o && t.outfitId === o.id && isMade(me) && me.id !== t.id && (t.rank === 'capo' || t.rank === 'underboss' || t.rank === 'consigliere' || t.rank === 'boss') && heirsFor(w, me, t).length > 0 && (t.rank !== 'boss' || rankValue(me.rank) >= rankValue('capo'));
};
function open(c: Ctx, me: Person, t: Person, heir: Person): string {
  const s = startScheme(c, 'oust', me, t, t.rank === 'boss' ? 'the chair' : `${his(t)} ${SEAT[t.rank]}`, { noRecruit: true });
  s.seat = t.rank; s.heir = heir.id;
  const n = countVoices(c.w, s);
  return t.rank === 'boss' ? `You have said it to yourself, in the car, with the engine off. If it were put to the table tonight you would have ${n.pct} in 100 of it. You will need to go round and ask, and the first one who tells ${him(t)} ends it.`
    : `${nm(t)} is to go, and ${heir.id === me.id ? 'you are' : `${nm(heir)} is`} to sit there. The old man decides, and he will look round to see who is standing with you. As it is, ${n.pct} in 100. It is a matter of asking.`;
}
VERBS.push({
  key: 'plot_oust', group: 'scheme', hours: 1,
  label: (x) => (x.t.rank === 'boss' ? 'Take the chair' : `Put ${him(x.t)} out of ${his(x.t)} ${SEAT[x.t.rank] ?? 'seat'}`),
  hint: (x) => (x.t.rank === 'boss' ? 'Nobody takes a chair alone. Find who would stand up with you.' : 'It is the old man\'s to take away. He does it when enough of the table is looking at him.'),
  show: (x) => canOust(x.w, x.pl, x.t),
  block: (x) => (x.busy ? 'You have something going already. It is on The Threads page.' : isInside(x.w, x.pl) ? 'Not from in here.' : undefined),
  opts: [
    { key: 'me', label: (x) => (x.t.rank === 'boss' ? 'Sit in it yourself' : 'And sit there yourself'), hint: 'It starts with you counting, and then with you asking.', show: (x) => heirsFor(x.w, x.pl, x.t).some((q) => q.id === x.pl.id), run: (c, x) => open(c, x.pl, x.t, x.pl) },
    ...[0, 1].map((i) => ({
      key: `man${i}`, label: (x: { w: World; pl: Person; t: Person }) => `And put ${nm(heirsFor(x.w, x.pl, x.t).filter((q) => q.id !== x.pl.id)[i])} there`, hint: 'He would know who to thank.',
      show: (x: { w: World; pl: Person; t: Person }) => !!heirsFor(x.w, x.pl, x.t).filter((q) => q.id !== x.pl.id)[i],
      run: (c: Ctx, x: { w: World; pl: Person; t: Person }) => open(c, x.pl, x.t, heirsFor(x.w, x.pl, x.t).filter((q) => q.id !== x.pl.id)[i]),
    })),
  ],
});

/** He is out, and somebody else sits there. */
function putOut(c: Ctx, o: Outfit, s: Scheme, me: Person, t: Person, heir: Person) {
  const { w, rng } = c, seat = t.rank, his2 = crewMen(w, t.id), with_ = backersOf(w, s);
  step(w, t, 'down', `soldier of ${o.name}`, `${nm(me)} put it to the table that he had to go, and enough men stood with ${him(me)}.`, { rank: 'soldier', of: o.id });
  t.rank = 'soldier'; t.standing = Math.max(0, t.standing - 22); t.capo = undefined;
  remember(w, t.id, me.id, { kind: 'humiliation', act: 'put_out', w: 30, witnesses: 6 });
  for (const q of with_) remember(w, t.id, q.id, { kind: 'betrayal', act: 'stood_up_against', w: 14 });
  fillSeat(c, o, seat, heir, true);
  if (seat === 'capo') { for (const q of his2) if (q.id !== heir.id) { q.capo = heir.id; if (loyalty(w, q.id, t.id) > loyalty(w, q.id, heir.id) + 14) remember(w, q.id, me.id, { kind: 'slight', act: 'put_out', w: 9, victim: t.id }); } t.capo = heir.id; }
  if (heir.id !== me.id) remember(w, heir.id, me.id, { kind: 'debt', act: 'gave_me_the_seat', w: 24 });
  for (const q of with_) if (q.id !== heir.id) remember(w, q.id, me.id, { kind: 'bond', act: 'stood_up_with_me', w: 10 });
  me.standing = Math.min(100, me.standing + 6);
  if ((has(t, 'proud') || has(t, 'hotblooded') || has(t, 'vindictive')) && !t.vendetta && rng.chance(0.4)) swearVendetta(c, t, me, definingMemory(w, t.id, me.id));
  chron(w, { kind: 'promotion', head: `${nm(t)} is put out`, text: `${nm(t)} no longer has a ${SEAT[seat] ?? 'seat'} at ${o.name}. ${nm(heir)} has it. It was done on a Thursday, between the soup and the meat.`, people: [t.id, heir.id, me.id], houses: [t.houseId, heir.houseId], weight: 3, public: true });
}

/** Put it to the table. */
export function putToTable(c: Ctx, id: number): string {
  const { w, rng } = c, s = w.schemes.find((q) => q.id === id && !q.done && q.owner === w.player.charId && q.kind === 'oust'), me = meOf(w), t = P(w, s?.target), o = outfitFor(w, t);
  if (!s || !me || !isAlive(t) || !o) return 'There is nothing to put to anybody.';
  if (isInside(w, me)) return 'Not from in here.';
  if (hoursLeft(w) < 2) return noHours(2);
  const n = countVoices(w, s), with_ = backersOf(w, s), heir = isAlive(P(w, s.heir)) ? P(w, s.heir)! : me, boss = n.boss;
  spendHours(w, 2);
  if (o.boss === t.id) {
    const soft = (age(w, t) >= 66 ? 12 : 0) + (t.health < 45 ? 12 : 0) + (isJailed(w, t) ? 14 : 0) + (has(t, 'patient') ? 4 : 0) - (has(t, 'proud') ? 8 : 0) - (has(t, 'hotblooded') ? 6 : 0) - (has(t, 'cruel') ? 5 : 0);
    s.done = true;
    if (rng.chance(pct((n.pct - 36) * 2.1 + soft) / 100)) {
      stepAside(c, o, t, me); me.capo = undefined;
      for (const q of with_) remember(w, q.id, me.id, { kind: 'bond', act: 'stood_up_with_me', w: 14 });
      return `You said it standing up. Nobody looked at ${nm(t)}. They looked at the bread.${with_.length ? ` ${list(with_.slice(0, 4).map(first))} got up as well, one after the other, and the chairs made a noise on the tiles.` : ''} ${first(t)} counted them. ${He(t)} has counted everything that ever came into that room. Then ${he(t)} asked if ${he(t)} could keep the car.\n\nThe chair is yours.`;
    }
    remember(w, t.id, me.id, { kind: 'betrayal', act: 'moved_against', w: 34 });
    raise(c, 'chair_refused', { boss: t.id, scheme: s.id });
    return `You said it standing up.${with_.length ? ` ${list(with_.slice(0, 4).map(first))} stood too.` : ' Nobody else did.'} ${nm(t)} finished what was on ${his(t)} fork.`;
  }
  s.done = true;
  if (rng.chance(n.pct / 100)) {
    putOut(c, o, s, me, t, heir);
    return `You put it to ${boss ? nm(boss) : 'the table'} on the Thursday${with_.length ? `, with ${list(with_.slice(0, 4).map(first))} sitting where ${boss ? he(boss) : 'everybody'} could see them` : ', on your own'}. ${first(t)} was asked to wait outside, and waited eleven minutes, and was told in four words. ${He(t)} left ${his(t)} hat.\n\n${heir.id === me.id ? `The ${SEAT[s.seat ?? 'capo']} is yours.` : `${nm(heir)} sat down in the chair while it was still warm, and looked across at you.`}`;
  }
  remember(w, t.id, me.id, { kind: 'wound', act: 'moved_against', w: 26 });
  if (boss) remember(w, boss.id, me.id, { kind: 'slight', act: 'made_trouble', w: 11 });
  for (const q of with_) { remember(w, q.id, me.id, { kind: 'slight', act: 'led_me_wrong', w: 9 }); remember(w, t.id, q.id, { kind: 'slight', act: 'stood_up_against', w: 9 }); }
  me.standing = Math.max(0, me.standing - 9);
  const lost = n.pct < 26 && me.rank === 'capo' && boss && loyalty(w, boss.id, me.id) < 12;
  if (lost) { const men = crewMen(w, me.id); me.rank = 'soldier'; const next = men.filter((q) => isMade(q)).sort((a, b) => b.standing - a.standing)[0]; if (next) { fillSeat(c, o, 'capo', next, true); for (const q of men) if (q.id !== next.id) q.capo = next.id; me.capo = next.id; } }
  return `You put it to ${boss ? nm(boss) : 'the table'}, and ${boss ? he(boss) : 'they'} let you get to the end of it. Then ${boss ? he(boss) : 'somebody'} opened the door to the next room, and ${nm(t)} was in there, with a cup of coffee, and had been the whole time.${lost ? `\n\nYou went in with a crew and came out without one.` : ''}`;
}

registerSpecs({
  chair_refused: {
    title: (c, x) => `${first(c.w.people[Number(x.boss)])} is still in the chair`,
    text: (c, x) => {
      const { w } = c, b = w.people[Number(x.boss)], s = w.schemes.find((q) => q.id === Number(x.scheme)), n = s ? backersOf(w, s).length : 0;
      return `${fmtMonth(w.day)}. ${nm(b)} looked round the table, and took ${his(b)} time over it. ${n === 0 ? 'Every one of them was looking at you.' : n === 1 ? 'One of them was on his feet, and wishing he was not.' : `${Cap(['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven'][n] ?? 'a number')} of them were on their feet with you. The rest had found something to look at.`} “Sit down,” ${he(b)} said. “The meat's getting cold.”`;
    },
    options: (c, x) => {
      const { w } = c, b = w.people[Number(x.boss)], s = w.schemes.find((q) => q.id === Number(x.scheme)), go = s ? backersOf(w, s) : [], me = meOf(w)!;
      return [
        { ...opt('sit', 'Sit down', `It is over. ${He(b)} will not forget it, and the ones who stood up will not either.`), off: false },
        { ...opt('walk', 'Walk out, and take them with you', go.length >= 2 ? `${list(go.slice(0, 4).map(first))} would come. You would have an outfit of your own, and theirs across the street from it.` : 'You would be walking out alone.', go.length < 2 ? 'Two men, at the least' : undefined), off: go.length < 2 },
        { ...opt('blood', `Sit down, and have it out of ${him(b)} another way`, `A murder plot, and ${he(b)} knows your face now. Nerve ${skill(me, 'nerve')} against ${skill(b, 'nerve')}.`), off: false },
      ];
    },
    auto: () => 'sit',
    resolve: (c, x, k) => {
      const { w, rng } = c, b = w.people[Number(x.boss)], s = w.schemes.find((q) => q.id === Number(x.scheme)), me = meOf(w), o = outfitFor(w, b), go = s ? backersOf(w, s) : [];
      if (!me || !o || !isAlive(b)) return;
      const angry = has(b, 'cruel') || has(b, 'paranoid') || has(b, 'hotblooded');
      if (k === 'walk' && go.length >= 2) {
        const n = splitOutfit(c, o, me, go, 'the chair');
        return `You took your hat, and there was a sound of chairs. ${list(go.slice(0, 4).map(first))} came down the stairs behind you, and stood about on the pavement, not knowing which way to walk. Nobody came after you that night. The new house has a name before it has a telephone: ${n.name}.`;
      }
      if (k === 'blood') {
        const p = startScheme(c, 'murder', me, b, 'the chair', { accomplices: go.filter((q) => skill(q, 'nerve') >= 8).slice(0, 4), noRecruit: true });
        p.progress = 45;
        if (angry && rng.chance(0.45)) startOp(c, o, 'hit', b, { target: me.id });
        return `You sat down. You ate the meat. ${first(b)} passed you the salt before you asked for it, and each of you knew.`;
      }
      me.standing = Math.max(0, me.standing - 12);
      for (const q of go) remember(w, q.id, me.id, { kind: 'slight', act: 'led_me_wrong', w: 11 });
      remember(w, me.id, b.id, { kind: 'humiliation', act: 'told_to_sit', w: 14, witnesses: 6 });
      if (angry && rng.chance(0.3)) startOp(c, o, 'hit', b, { target: me.id });
      return `You sat down. The others sat down after you, one at a time, and somebody asked for the peppers. ${go.length ? `${first(go[0])} did not look at you again that evening.` : ''}`.trim();
    },
  },
  plot_seen: {
    title: (c, x) => `${first(c.w.people[Number(x.target)])} knows`,
    text: (c, x) => { const t = c.w.people[Number(x.target)]; return `${fmtMonth(c.w.day)}. ${nm(t)} has changed ${his(t)} barber. ${He(t)} goes home by a different street, and there is a man with ${him(t)} now who walks on the outside. Nobody told ${him(t)}. ${He(t)} saw the same car twice, and could count. Whatever you were getting ready is finished, and ${he(t)} knows whose it was.`; },
    options: (c, x) => { const t = c.w.people[Number(x.target)]; return [opt('ok', 'Call them all off'), opt('go', `Go and see ${him(t)}, and say it was never so`, 'Your presence, and your face.')]; },
    auto: () => 'ok',
    resolve: (c, x, k) => {
      const { w, rng } = c, t = w.people[Number(x.target)], me = meOf(w);
      if (k !== 'go' || !me || !isAlive(t)) return;
      if (rng.chance(Math.max(0.05, Math.min(0.7, 0.18 + (skill(me, 'presence') + skill(me, 'cunning') - skill(t, 'cunning') * 1.4) * 0.025 + (has(t, 'trusting') ? 0.2 : 0) - (has(t, 'paranoid') ? 0.15 : 0))))) {
        for (const m of getRel(w, t.id, me.id)?.mems ?? []) if (m.act === 'plotted_murder') m.w *= 0.45;
        remember(w, t.id, me.id, { kind: 'slight', act: 'made_excuses', w: 4 });
        return `${first(t)} listened with ${his(t)} head on one side. You were asked where you had been on three different evenings, and you had been somewhere on all three. ${He(t)} half believes you, and has kept the man on the outside.`;
      }
      return `${first(t)} would not come to the door. A voice behind it said ${he(t)} was at Mass. It was a Tuesday, and it was ${his(t)} voice.`;
    },
  },
  asked_to_join: {
    replaces: true,
    title: (c, x) => `${nm(c.w.people[Number(x.owner)])} needs somebody`,
    text: (c, x) => {
      const { w } = c, o = w.people[Number(x.owner)], t = w.people[Number(x.target)], s = w.schemes.find((q) => q.id === Number(x.scheme)), debt = Number(x.favour) >= 0;
      const why = s?.reason && !/^(your order|pressure)$/.test(s.reason) ? ` ${He(o)} says it is for ${s.reason}.` : '';
      return `${fmtMonth(w.day)}. ${nm(o)} walked you twice round the block before ${he(o)} said it. ${s?.kind === 'beating' ? `${nm(t)} is to be hurt, and ${he(o)} wants somebody there who will know when to stop.` : `${nm(t)} is to die, and ${he(o)} is one short.`}${why}${debt ? ` ${He(o)} mentioned what your house owes ${theirs(o)}. ${He(o)} mentioned it to a lamp post, but you were standing next to it.` : wordOn(w, w.player.charId, 'join', { to: o.id, who: t.id }) ? ` You had told ${him(o)} you would be there.` : ''}`;
    },
    options: (c, x) => {
      const { w } = c, o = w.people[Number(x.owner)], t = w.people[Number(x.target)], debt = Number(x.favour) >= 0, pledge = wordOn(w, w.player.charId, 'join', { to: o.id, who: t.id });
      return [
        opt('join', `Tell ${him(o)} you are in it`, debt ? 'And the debt is paid. You will be part of whatever comes after.' : 'You will be part of it, and of whatever comes after.'),
        opt('price', 'Ask what is in it for you', debt || pledge ? 'It is an odd time to ask.' : `${He(o)} may think less of you. ${He(o)} may also have an envelope.`),
        opt('refuse', 'Say no', pledge ? 'You gave your word. It will be told.' : debt ? 'Refusing a debt is a betrayal, and will be written down.' : `${He(o)} will remember that you know.`),
        opt('warn', `Say yes, and go and tell ${nm(t)}`, `${first(t)} would owe you a life. ${first(o)} may work out who it was.`),
      ];
    },
    auto: (c, x) => (loyalty(c.w, c.w.player.charId, Number(x.owner)) > loyalty(c.w, c.w.player.charId, Number(x.target)) ? 'join' : 'refuse'),
    resolve: (c, x, k) => {
      const { w, rng } = c, me = meOf(w), o = w.people[Number(x.owner)], t = w.people[Number(x.target)], s = w.schemes.find((q) => q.id === Number(x.scheme)), f = w.favours.find((q) => q.id === Number(x.favour) && q.status === 'open');
      if (!me || !isAlive(o) || !isAlive(t)) return 'It came to nothing. One of them was dead before the month was out.';
      const pledge = wordOn(w, me.id, 'join', { to: o.id, who: t.id });
      const get = () => { if (s && !s.done && !s.accomplices.includes(me.id)) s.accomplices.push(me.id); if (f) settle(c, f.id, true, me, o); if (pledge) endWord(c, pledge, 'kept'); };
      if (k === 'join') { get(); remember(w, o.id, me.id, { kind: 'bond', act: 'in_it_together', w: 13 }); return `${first(o)} put a hand on the back of your neck and left it there a moment. You will be told the day on the day.`; }
      if (k === 'price') {
        const n = Math.round((has(o, 'greedy') ? 60 : 160) * infl(w) / 10) * 10;
        if (!f && !pledge && o.wealth > n * 2 && rng.chance(0.62 - (has(o, 'proud') ? 0.15 : 0))) { o.wealth -= n; me.wealth += n; (w.ledger ??= []).push({ day: w.day, line: `${nm(o)}, for being there`, amount: n }); get(); return `${first(o)} had it on ${him(o)} already: $${n.toLocaleString('en-US')}, in a tobacco tin. ${He(o)} had hoped you would not ask.`; }
        remember(w, o.id, me.id, { kind: 'slight', act: 'asked_the_price', w: 8 });
        if (f) settle(c, f.id, false, me, o); if (pledge) endWord(c, pledge, 'broken');
        return `“Forget it,” ${first(o)} said. “Forget I asked.” ${He(o)} walked back the other way.`;
      }
      if (k === 'refuse') {
        if (f) settle(c, f.id, false, me, o); else if (pledge) endWord(c, pledge, 'broken'); else remember(w, o.id, me.id, { kind: 'slight', act: 'refused_favour', w: 8 });
        return `${first(o)} said ${he(o)} understood. ${He(o)} asked you, twice, who you were seeing that night, and where.`;
      }
      if (s && !s.done) {
        s.done = true; s.exposed = true; warn(c, me, t, o); grantFavour(c, me, t, 'life', 'heard about it in time, and got word to him');
        if (rng.chance(0.35)) { remember(w, o.id, me.id, { kind: 'betrayal', act: 'gave_up_plot', w: 55 }); if (pledge) endWord(c, pledge, 'broken'); return `${first(t)} did not sleep at home that night, or for a month of nights. ${first(o)} went through everybody who had known, which was three people, and crossed off two.`; }
      }
      return `${first(t)} did not sleep at home that night. ${first(o)} does not know who it was. ${He(o)} is being very pleasant to everybody.`;
    },
  },
});
function settle(c: Ctx, id: number, ok: boolean, me: Person, o: Person) { const f = c.w.favours.find((q) => q.id === id); if (f && f.status === 'open') settleFavour(c, f, ok, me, o); }

/** Go now, ready or not. */
export function goNow(c: Ctx, id: number): string {
  const { w } = c, s = w.schemes.find((q) => q.id === id && !q.done && q.owner === w.player.charId);
  if (!s || s.kind === 'oust') return 'There is nothing to go ahead with.';
  if (s.progress < 50) return 'It is not half ready. You do not know yet where he sleeps.';
  raise(c, 'scheme_ready', { scheme: s.id }, true);
  return '';
}
/** Tell one of them he is out of it. He goes on knowing. */
export function leaveOut(c: Ctx, id: number, who: number): string {
  const { w } = c, s = w.schemes.find((q) => q.id === id && !q.done && q.owner === w.player.charId), x = P(w, who);
  if (!s || !isAlive(x) || !s.accomplices.includes(x.id)) return 'Not possible.';
  s.accomplices = s.accomplices.filter((q) => q !== x.id);
  (s.knew ??= []).push(x.id);
  remember(w, x.id, s.owner, { kind: 'slight', act: 'left_out', w: 6 });
  return `You told ${nm(x)} it was off. ${He(x)} said that was a relief, and did not look relieved. ${He(x)} still knows what ${he(x)} knows.`;
}
export { killOdds };
