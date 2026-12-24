// "Come and work for me", asked of the man himself. It is an ordinary ask (asks.ts), so he adds it up and the player sees the
// sum. A man with no outfit comes in under the player's name. A man in somebody else's crew has only answered half of it:
// whoever has him now has to be told, which is the letter crew_square (crewletters.ts), and one who is told nothing counts his
// men and comes round (crew_even). A man in another outfit is asked the same thing by the ask `over` in asks.ts.
import type { Person, World } from '../types';
import { YEAR } from '../calendar';
import { age, has, hatred, isAlive, isInside, isLawman, kinLabel, loyalty, P, remember, siblings } from '../world';
import { members, womenRun } from '../outfits';
import { enlist } from '../family';
import { infl } from '../kit';
import { isFriend } from '../ties';
import { crewHooks, crewMen, crewState, isOwn, joinYou, MAX_OWN, ownerOf, ownMen } from '../crews';
import { first, He, he, him, His, his, nm, numberWord } from '../text';
import { ASKS, meOf, registerAsks, type AskDef, type Note } from './kit';
import { askList, askSheet } from './asks';
import { outfitFor } from './wants';

/** Work a man does not leave to carry somebody else's envelopes. */
const CLOTH = new Set(['child', 'priest', 'bishop', 'judge', 'lawyer', 'politician', 'official', 'landlord', 'wardheeler', 'editor', 'reporter', 'warden']);
/** Halfway into the life already. */
const STREET = new Set(['runner', 'enforcer', 'earner', 'bookmaker']);

/** Is he somebody the player could take on himself: a man with no outfit, or one in another crew of his own? */
export function hireKind(w: World, me: Person, x: Person): 'street' | 'crew' | undefined {
  const o = outfitFor(w, me);
  if (!o || x.id === me.id || isLawman(w, x)) return undefined;
  if (x.outfitId === null) {
    if (me.rank === 'associate' && o.kind === 'family') return undefined;
    const a = age(w, x);
    return (x.sex === 'm' || womenRun(w, o)) && a >= 17 && a < 68 && !CLOTH.has(x.role) ? 'street' : undefined;
  }
  if (x.outfitId !== o.id) return undefined;
  if (me.rank === 'capo') return (x.rank === 'soldier' || x.rank === 'associate') && x.capo !== me.id ? 'crew' : undefined;
  return me.rank === 'soldier' && x.rank === 'associate' && !isOwn(w, x) && ownerOf(w, x)?.id !== me.id ? 'crew' : undefined;
}
/** Whoever has him now: the soldier an associate is with, or his capo. */
export function hasHim(w: World, x: Person): Person | undefined {
  const k = x.rank === 'associate' ? ownerOf(w, x) : P(w, x.capo);
  return k && isAlive(k) && k.outfitId === x.outfitId && k.id !== x.id ? k : undefined;
}

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const runs = (w: World, x: Person) => !!w.player.guys?.includes(x.id);
const oneOf = (x: Person, xs: string[]) => xs[x.id % xs.length];

function streetNotes(w: World, me: Person, x: Person): Note[] {
  const o = outfitFor(w, me), blood = siblings(w, x).concat([P(w, x.father)].filter((q): q is Person => !!q)).find((q) => isAlive(q) && q.id !== me.id && q.outfitId === o?.id);
  return [
    { n: x.wealth < 130 * infl(w) ? 10 : x.wealth > 2600 * infl(w) ? -12 : 0, text: x.wealth < 130 * infl(w) ? `${He(x)} could do with the money` : `${He(x)} does well enough as ${he(x)} is` },
    { n: STREET.has(x.role) ? 9 : -5, text: STREET.has(x.role) ? `${He(x)} is halfway into it already` : `${He(x)} has honest work` },
    { n: blood ? 7 : 0, text: blood ? `${His(x)} ${kinLabel(w, x, blood) ?? 'own blood'} is with you people already` : '' },
    { n: has(x, 'climber') ? 7 : 0, text: `${He(x)} wants to get on` },
    { n: has(x, 'honest') ? -18 : 0, text: `${He(x)} has never taken a cent that was not ${his(x)}` },
    { n: has(x, 'devout') ? -7 : 0, text: `${He(x)} would have to tell the priest` },
    { n: has(x, 'familyman') ? -6 : 0, text: `${He(x)} is home by six and likes it` },
    { n: has(x, 'didtime') || has(x, 'raisedinside') ? 6 : 0, text: `Nobody else will give ${him(x)} work` },
  ];
}

function crewNotes(w: World, me: Person, x: Person): Note[] {
  const h = hasHim(w, x), out: Note[] = [];
  if (h) {
    const l = loyalty(w, x.id, h.id), sore = hatred(w, x.id, h.id);
    if (x.father === h.id || x.mother === h.id) out.push({ n: -36, text: `${He(x)} is with ${his(x)} own ${x.father === h.id ? 'father' : 'mother'}` });
    else {
      out.push({ n: -clamp(l, -40, 50) * 0.3, text: l >= 0 ? `${He(x)} is all right where ${he(x)} is, with ${first(h)}` : `${He(x)} has no love for ${first(h)}` });
      if (siblings(w, x).some((q) => isAlive(q) && q.id !== me.id && q.capo !== undefined && q.capo === x.capo)) out.push({ n: -9, text: `${His(x)} own blood is in that crew` });
    }
    out.push({ n: sore > 6 ? Math.min(20, sore * 0.6) : 0, text: `${He(x)} cannot stand ${first(h)}`, hide: true });
    out.push({ n: x.want?.kind === 'move' ? 20 : 0, text: `${He(x)} wants out from under ${first(P(w, x.want?.who) ?? h)}`, hide: true });
    if (has(x, 'climber')) out.push({ n: me.standing > h.standing + 4 ? 7 : -5, text: me.standing > h.standing + 4 ? `You are going places, and ${first(h)} is not` : `${first(h)} is the better bet, from where ${he(x)} stands` });
  }
  const jobs = w.player.set?.[x.id] ?? 0, years = x.joined === undefined ? 4 : Math.floor((w.day - x.joined) / YEAR);
  out.push({ n: runs(w, x) ? 18 : 0, text: 'You run together' });
  out.push({ n: Math.min(10, jobs * 2.5), text: 'You have worked together' });
  if (h && years >= 4) out.push({ n: -Math.min(7, years * 0.6), text: `${He(x)} has sat at that table ${numberWord(years)} years` });
  out.push({ n: has(x, 'oldschool') ? -7 : 0, text: `${He(x)} thinks a man stays where he was put` });
  if (me.rank === 'capo') {
    const t = crewState(w, me.id)?.tight ?? 50, n = crewMen(w, me.id).filter((q) => q.id !== me.id).length;
    out.push({ n: (t - 50) * 0.14, text: t > 50 ? 'Your crew is a good one to be in' : 'Everybody knows your crew does not get on' });
    out.push({ n: n > 14 ? (14 - n) * 2.5 : 0, text: 'You have more men than chairs' });
  }
  return out;
}

const WORK: AskDef = {
  key: 'work', again: 240, voice: 'work',
  names: (w, _me, x) => { const h = hasHim(w, x); return h ? { capo: first(h) } : {} as Record<string, string>; },
  label: () => 'Come and work for you',
  hint: (w, me, x) => {
    if (hireKind(w, me, x) === 'street') return `${He(x)} would come in under your name. If ${he(x)} turns out wrong, some of that is yours.`;
    const h = hasHim(w, x);
    return h ? `${He(x)} is with ${nm(h)} today. If ${he(x)} says yes, somebody has to square it with ${first(h)}.` : `${He(x)} answers to nobody in particular. If ${he(x)} says yes, ${he(x)} is yours.`;
  },
  fits: (w, me, x) => !!hireKind(w, me, x),
  block: (w, me, x) => {
    if (me.rank !== 'soldier') return undefined;
    if (hireKind(w, me, x) === 'crew' && ownMen(w).filter((q) => q.rank === 'associate').length >= MAX_OWN) return `You have ${MAX_OWN} men of your own, which is as many as anybody can look after.`;
    const h = hireKind(w, me, x) === 'crew' ? hasHim(w, x) : undefined;
    return h && h.rank !== 'soldier' && h.id !== me.capo ? `${He(x)} answers to ${nm(h)}, who is above you. Those are not yours to take.` : undefined;
  },
  size: (w, me, x) => (hireKind(w, me, x) === 'street' ? 10 + Math.max(0, age(w, x) - 20) * 0.6 : x.rank === 'soldier' ? 22 : 18),
  notes: (w, me, x) => (hireKind(w, me, x) === 'street' ? streetNotes(w, me, x) : crewNotes(w, me, x)),
  cash: (w, me, x) => (hireKind(w, me, x) === 'street' ? 40 : x.rank === 'soldier' ? 130 : 60) * infl(w),
  yes: (c, me, x) => {
    const { w } = c, kind = hireKind(w, me, x), o = outfitFor(w, me)!;
    if (kind === 'street') {
      const old = age(w, x);
      enlist(c, o, x, me);
      const where = me.rank === 'capo' ? 'is in your crew from today' : me.rank === 'boss' ? `is with ${o.name} from today` : `is with ${o.name} from today, under your name`;
      return `${nm(x)} ${where}. ${old >= 42 ? `At ${old} ${he(x)}'ll be fetching coffee for boys half ${his(x)} age, and ${he(x)} says ${he(x)} has fetched worse.` : oneOf(x, [
        `${He(x)} asked what time, and where, and whether ${he(x)} should bring anything.`,
        `${He(x)} told them at home it was trucking.`,
        `${He(x)} had bought the hat already.`,
      ])}`;
    }
    const h = hasHim(w, x);
    if (!h || h.id === me.id) {
      joinYou(w, x);
      remember(w, x.id, me.id, { kind: 'bond', act: 'took_him_on', w: 9 });
      return `${nm(x)} is with you from today. ${He(x)} answered to nobody in particular, and nobody in particular will miss ${him(x)}.`;
    }
    crewHooks.raise?.(c, 'crew_square', { who: x.id, from: h.id });
    return oneOf(x, [
      `${He(x)} will come. “But somebody has to tell ${first(h)},” ${he(x)} said, “and it isn't going to be me.”`,
      `${He(x)} will come. Then ${he(x)} thought about ${first(h)}, and asked if you had.`,
      `${He(x)} will come. ${He(x)} would like to be in another county when ${first(h)} hears.`,
    ]);
  },
  no: (c, me, x) => {
    const h = hireKind(c.w, me, x) === 'crew' ? hasHim(c.w, x) : undefined;
    if (!h || h.id === me.id || h.rank === 'boss' || loyalty(c.w, x.id, h.id) < 20) return undefined;
    remember(c.w, h.id, me.id, { kind: 'slight', act: 'after_his_man', w: 4 });
    return `${He(x)} said no, and ${he(x)} told ${nm(h)} about it the same night.`;
  },
};
registerAsks([WORK]);
// what a captain wants of most men comes first in the list
for (const k of ['over', 'work']) { const i = ASKS.findIndex((d) => d.key === k); if (i > 0) ASKS.unshift(ASKS.splice(i, 1)[0]); }

// ---------------------------------------------------------------- for the page, and for the chart

/** The line at the top of his page: whose man he is, when the player could ask him today. For anybody in the outfit, and for friends and blood outside it. */
export function hireLine(w: World, x: Person): { key: string; text: string } | undefined {
  const me = meOf(w);
  if (!me || !x || !isAlive(x)) return undefined;
  const a = askList(w, x.id).find((q) => q.key === 'work' || q.key === 'over');
  if (!a || a.off) return undefined;
  const near = x.houseId === me.houseId || !!kinLabel(w, me, x) || isFriend(w, x.id, me.id) || loyalty(w, x.id, me.id) >= 20;
  if (a.key === 'over') return near ? { key: a.key, text: `${He(x)} is with ${outfitFor(w, x)?.name ?? 'other people'}.` } : undefined;
  if (hireKind(w, me, x) === 'street') return near ? { key: a.key, text: `${He(x)} is nobody's man.` } : undefined;
  const h = hasHim(w, x);
  return { key: a.key, text: h ? `${He(x)} answers to ${nm(h)}.` : `${He(x)} answers to nobody in particular.` };
}

/** Who would come if he asked today, or could be talked into it: for the crew chart. Only what a sheet would show him. */
export function wouldCome(w: World, max = 6): { who: Person; from?: Person; yes: boolean }[] {
  const me = meOf(w), o = outfitFor(w, me);
  if (!me || !o || (me.rank !== 'capo' && me.rank !== 'soldier') || isInside(w, me)) return [];
  const near = [...(me.friends ?? []), ...siblings(w, me).map((q) => q.id), ...me.children, ...Object.keys(w.player.sat ?? {}).map(Number)].map((id) => P(w, id)).filter((q): q is Person => isAlive(q) && q.outfitId === null);
  return [...new Set([...members(w, o), ...near])].filter((x) => hireKind(w, me, x))
    .map((x) => ({ x, s: askSheet(w, x.id, 'work') })).filter((q) => q.s && !q.s.block && q.s.verdict !== 'no')
    .sort((a, b) => b.s!.total - a.s!.total || a.x.id - b.x.id).slice(0, max)
    .map(({ x, s }) => ({ who: x, from: x.outfitId === null ? undefined : hasHim(w, x), yes: s!.verdict === 'yes' }));
}
