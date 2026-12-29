// Rounds: an auto mode for the days inside, for the player who plays prison on fast forward.
// Each day, with the hours the player has not spent himself, it does one thing for the man (hold court, work a shift)
// and one thing with one other man (a word, a stand, a carton), then writes one short line in a log.
// It uses the same actions and the same hours as the buttons do, so it can never do more than a player could by hand,
// and it only ever picks from a short list of safe ones: never a fight, a killing, an escape or a recruit.
// It stops the clock, and hands the day back, for anything that is a decision.
// What it does goes in its own log and not in the city's: on the right of the screen the whole of it is one line (`ROUNDS`).
import { dateOf, MONTHS, yearOf } from './calendar';
import { atWar } from './ops';
import { approachActions, runApproach } from './approaches';
import { inmates, performPrisonAction, prisonShort } from './prison';
import { prisonActionsAuto } from './prison/play';
import { meOf } from './prison/state';
import { seatsOf } from './seats';
import { numberWord } from './text';
import type { Routine } from './paper';
import { feel, hatred, isAlive, writing, type Ctx } from './world';
import type { Person, RoundsEntry, RoundsFocus, RoundsState, RoundsTreat, World } from './types';

export const FOCUS: { key: RoundsFocus; label: string; hint: string }[] = [
  { key: 'balanced', label: 'Balanced', hint: 'A little of everything, whatever the day calls for.' },
  { key: 'quiet', label: 'Keep your head down', hint: 'Steady work, no show, and the parole board in mind.' },
  { key: 'standing', label: 'Build standing', hint: 'Be seen. Juice is what keeps a man safe in here.' },
  { key: 'earn', label: 'Earn', hint: 'Shifts first. It is a prison wage, but it adds up.' },
  { key: 'safe', label: 'Stay safe', hint: 'Spend the day where it protects you most.' },
];
export const TREATS: { key: RoundsTreat; label: string }[] = [
  { key: 'protect', label: 'Protective' },
  { key: 'neutral', label: 'Neutral' },
  { key: 'fawn', label: 'Fawning' },
  { key: 'aloof', label: 'Standoffish' },
  { key: 'threaten', label: 'Threatening' },
  { key: 'leave', label: 'Leave alone' },
];
export const PRIORITY_WORD: Record<number, string> = { 3: 'high', 2: 'normal', 1: 'low' };

export function ensureRounds(w: World): RoundsState {
  return (w.player.rounds ??= { on: false, focus: 'balanced', treat: {}, last: {}, log: [] });
}

/** Everyone the rounds can deal with: the men on the tier, and the man who holds the guards. */
export function rosterOf(w: World): { p: Person; guard: boolean }[] {
  const pl = w.people[w.player.charId];
  if (!pl?.inside) return [];
  const out = inmates(w, pl.inside.prison).filter((x) => x.id !== pl.id && isAlive(x)).sort((a, b) => b.inside!.juice - a.inside!.juice).slice(0, 24).map((p) => ({ p, guard: false }));
  const seat = seatsOf(w).find((s) => s.kind === 'guards' && s.key === pl.inside!.prison && s.holder !== undefined);
  const g = seat ? w.people[seat.holder!] : undefined;
  if (g && isAlive(g) && !out.some((x) => x.p.id === g.id)) out.push({ p: g, guard: true });
  return out;
}

/** What a man gets until the player says otherwise: friends are looked after, rivals are given room, guards are civil. */
export function defaultTreat(w: World, pl: Person, t: Person, guard: boolean): RoundsTreat {
  if (guard) return 'neutral';
  const f = feel(w, pl.id, t.id);
  const mine = pl.outfitId !== null && t.outfitId === pl.outfitId;
  if (mine || t.houseId === pl.houseId || f.affection + f.trust >= 40) return 'protect';
  const rival = pl.outfitId !== null && t.outfitId !== null && t.outfitId !== pl.outfitId && (atWar(w, pl.outfitId, t.outfitId) || (w.outfits[pl.outfitId]?.grudges?.[t.outfitId] ?? 0) > 40);
  if (rival || hatred(w, pl.id, t.id) >= 20) return 'aloof';
  return 'leave';
}

export function treatOf(w: World, pl: Person, t: Person, guard: boolean): { t: RoundsTreat; pri: 1 | 2 | 3; custom: boolean } {
  const r = w.player.rounds?.treat[t.id];
  return r ? { ...r, custom: true } : { t: defaultTreat(w, pl, t, guard), pri: 2, custom: false };
}

// ---------------------------------------------------------------- the commands

export interface RoundsCmd { on?: boolean; focus?: RoundsFocus; who?: number; treat?: RoundsTreat | 'default'; pri?: 1 | 2 | 3 }

export function cmdRounds(w: World, cmd: RoundsCmd): boolean {
  const r = ensureRounds(w);
  if (cmd.on !== undefined) { r.on = cmd.on; r.halt = undefined; if (cmd.on) r.health = w.people[w.player.charId]?.health; }
  if (cmd.focus && FOCUS.some((f) => f.key === cmd.focus)) r.focus = cmd.focus;
  if (cmd.who !== undefined && w.people[cmd.who]) {
    if (cmd.treat === 'default') delete r.treat[cmd.who];
    else {
      const pl = w.people[w.player.charId];
      const t = w.people[cmd.who];
      const cur = pl ? treatOf(w, pl, t, rosterOf(w).some((x) => x.guard && x.p.id === t.id)) : { t: 'leave' as RoundsTreat, pri: 2 as const };
      const next = { t: (cmd.treat && TREATS.some((x) => x.key === cmd.treat) ? cmd.treat : cur.t) as RoundsTreat, pri: (cmd.pri ?? cur.pri) as 1 | 2 | 3 };
      r.treat[cmd.who] = next;
    }
  }
  return true;
}

// ---------------------------------------------------------------- a day of rounds

const OVERALL = ['yard', 'job', 'word_out', 'parole'];
const clamp01 = (n: number) => Math.max(0, Math.min(1, n));

const WEIGHTS: Record<RoundsFocus, Record<string, number>> = {
  balanced: { yard: 1, job: 1, word_out: 0.25, parole: 0 },
  quiet: { yard: 0.5, job: 1.2, word_out: 0.1, parole: 0 },
  standing: { yard: 1.6, job: 0.5, word_out: 0.2, parole: 0 },
  earn: { yard: 0.5, job: 1.7, word_out: 0.15, parole: 0 },
  safe: { yard: 1.3, job: 0.7, word_out: 0.1, parole: 0 },
};

/** Which of the day's actions is worth the hours, by the focus and by what the man needs. */
function chooseOverall(c: Ctx, pl: Person, r: RoundsState): string | undefined {
  const { w, rng } = c;
  const ins = pl.inside!;
  const acts = prisonActionsAuto(c);
  const ps = w.prisons?.find((x) => x.key === ins.prison);
  const scale = 1 + Math.max(0, yearOf(w.day) - 1945) / 60;
  const standingNeed = clamp01((70 - ins.juice) / 70);
  const safetyNeed = clamp01((45 - ins.juice) / 45) + ((ps?.tension ?? 0) > 60 ? 0.3 : 0);
  const moneyNeed = clamp01(1 - pl.wealth / (300 * scale));
  const recent = new Map<string, number>();
  for (const e of r.log) if (e.a && w.day - e.d < 6) recent.set(e.a, (recent.get(e.a) ?? 0) + 1);
  let best: { k: string; s: number } | undefined;
  for (const k of OVERALL) {
    const a = acts.find((x) => x.key === k && x.target === 0);
    if (!a || !a.enabled) continue;
    let s = WEIGHTS[r.focus][k] ?? 0;
    if (k === 'yard') s += standingNeed * 0.9 + safetyNeed * 0.9 + (ins.juice >= 90 ? -1 : 0);
    if (k === 'job') s += moneyNeed * 0.9 + (r.focus === 'quiet' ? 0.2 : 0);
    if (k === 'word_out') s += pl.rank === 'boss' ? 0.6 : 0;
    // the parole board: only after the clock has been stopped for it once, so the player has been told
    if (k === 'parole') { if (r.paroleSeen !== ins.parole) continue; s = 3; }
    s -= (recent.get(k) ?? 0) * 0.4;
    s += rng.next() * 0.15;
    if (!best || s > best.s) best = { k, s };
  }
  return best && best.s >= 0.25 ? best.k : undefined;
}

/** For each treatment, what the rounds are willing to do, in order of preference, and how sure it must be. */
const PLAN: Record<Exclude<RoundsTreat, 'leave'>, { verb: string; opt: string; min: number }[]> = {
  protect: [{ verb: 'in_tier', opt: 'cards', min: 0 }, { verb: 'in_tier', opt: 'cover', min: 0.6 }, { verb: 'in_back', opt: 'stand', min: 0.6 }],
  neutral: [{ verb: 'in_pass', opt: 'word', min: 0 }],
  fawn: [{ verb: 'in_share', opt: 'table', min: 0.6 }, { verb: 'in_share', opt: 'smokes', min: 0 }],
  aloof: [{ verb: 'in_aloof', opt: 'distance', min: 0 }],
  threaten: [{ verb: 'in_lean', opt: 'stare', min: 0.55 }, { verb: 'in_lean', opt: 'cut', min: 0.65 }],
};

const PRI_RANK: Record<number, number> = { 3: 3, 2: 2, 1: 1 };

function chooseOne(c: Ctx, pl: Person, r: RoundsState): { t: Person; verb: string; opt: string } | undefined {
  const { w, rng } = c;
  const hours = w.player.ap ?? 0;
  if (hours < 1) return undefined;
  const limit = Math.max(0, Math.min(pl.wealth * 0.25, pl.wealth - 20));
  const cands: { p: Person; pri: number; last: number; options: { verb: string; opt: string }[] }[] = [];
  for (const { p, guard } of rosterOf(w)) {
    const tr = treatOf(w, pl, p, guard);
    if (tr.t === 'leave') continue;
    // never lean on a man with more weight than you: that is how a fight starts
    if (tr.t === 'threaten' && (p.inside?.juice ?? 0) > (pl.inside?.juice ?? 0) + 15) continue;
    if (tr.t === 'threaten' && guard) continue;
    const acts = approachActions(w, pl, p, hours, 0);
    const options: { verb: string; opt: string }[] = [];
    for (const step of PLAN[tr.t]) {
      const v = acts.find((a) => a.key === step.verb);
      const o = v?.opts?.find((x) => x.key === step.opt);
      if (!v || !o || !o.enabled) continue;
      if ((o.oddsN ?? 100) / 100 < step.min) continue;
      const cost = Number(/\$([\d,]+)/.exec(o.stat ?? '')?.[1]?.replace(/,/g, '') ?? 0);
      if (cost > limit) continue;
      options.push({ verb: step.verb, opt: step.opt });
    }
    if (options.length) cands.push({ p, pri: PRI_RANK[tr.pri] ?? 2, last: r.last[p.id] ?? -1e9, options });
  }
  if (!cands.length) return undefined;
  // highest priority first; among equals, the one the rounds have not dealt with for longest
  cands.sort((a, b) => b.pri - a.pri || a.last - b.last || a.p.id - b.p.id);
  const top = cands[0];
  const o = rng.pick(top.options);
  return { t: top.p, ...o };
}

/** For this many days a riot, what he got in it and the lockdown after it are one piece of trouble, and the clock stops for it once. */
const TROUBLE = 10;
function stop(w: World, r: RoundsState, why: string) {
  r.halt = why;
  r.log.push({ d: w.day, stop: why });
}

/** Called at the end of each day, before the next one starts: spends the hours the player left. */
export function doRounds(c: Ctx) {
  const { w } = c;
  const r = w.player.rounds;
  if (!r?.on || w.player.auto) return;
  const pl = w.people[w.player.charId];
  if (!pl || !isAlive(pl) || !pl.inside) return;
  const ins = pl.inside;
  // the things that are a decision are not the rounds' to make
  const ps = w.prisons?.find((x) => x.key === ins.prison), my = meOf(ins);
  const hurt = r.health !== undefined && pl.health <= r.health - 8, shut = (ps?.lock ?? 0) >= 2 && (r.lockSeen ?? 0) < 2;
  const since = ps?.lastRiot === undefined ? Infinity : w.day - ps.lastRiot, riot = since <= 1 && r.riotSeen !== ps!.lastRiot;
  r.health = pl.health; r.lockSeen = ps?.lock ?? 0;
  if (riot) { r.riotSeen = ps!.lastRiot; stop(w, r, `There is a riot at ${prisonShort(ins.prison)}${hurt ? ', and you were hurt in it' : ''}.`); return; }
  if (hurt) { stop(w, r, since <= 4 ? 'You were hurt in the riot.' : 'You were hurt. Somebody has made a point of you.'); return; }
  if (shut && since > TROUBLE) { stop(w, r, 'The block is on lockdown.'); return; }
  // (while the yard is his to play, a threat comes as yard time and a storyline waits on the page, and neither stops the days)
  // danger is a decision: word of a threat, the hole
  if (!w.player.pen && my.warned !== undefined && my.warned !== r.warnSeen) { r.warnSeen = my.warned; stop(w, r, 'Word has reached you that somebody means to hurt you. The rounds will not answer that for you.'); return; }
  if (!w.player.pen && my.card !== undefined && my.card !== r.cardSeen && (my.threads?.length ?? 0) > 0) { r.cardSeen = my.card; stop(w, r, 'Something on the block wants an answer from you.'); return; }
  if (my.hole && my.hole > w.day && r.holeSeen !== my.hole) { r.holeSeen = my.hole; stop(w, r, 'You are in the hole.'); return; }
  if (!ins.pretrial && ins.parole !== undefined && w.day >= ins.parole && r.paroleSeen !== ins.parole) { r.paroleSeen = ins.parole; stop(w, r, 'The parole board will hear you now. Work on it yourself, or let the rounds try.'); return; }

  const entry: RoundsEntry = { d: w.day };
  const k = chooseOverall(c, pl, r);
  if (k) { writing('quiet', () => performPrisonAction(c, k, 0, true)); entry.a = k; }
  const pick = chooseOne(c, pl, r);
  if (pick && pl.inside) {
    const res = writing('quiet', () => runApproach(c, pick.verb, pick.opt, pick.t, 0));
    if (res.ok) { entry.p = { id: pick.t.id, k: `${pick.verb}:${pick.opt}` }; r.last[pick.t.id] = w.day; }
  }
  if (pl.inside) entry.j = Math.round(pl.inside.juice);
  if (entry.a || entry.p) r.log.push(entry);
  if (r.log.length > 150) r.log.splice(0, r.log.length - 150);
}

// ---------------------------------------------------------------- what the log says

const ACT: Record<string, (job?: string) => string> = {
  yard: () => 'Held court in the yard',
  job: (job) => `Worked the ${job ?? 'kitchen'}`,
  word_out: () => 'Sent word out',
  parole: () => 'Worked on the parole board',
};
/** What he did with a man, or with several: the names come after it. */
const WITH: Record<string, string> = {
  'in_lean:cut': 'Took a cut from',
  'in_lean:stare': 'Stared at',
  'in_back:stand': 'Stood with',
  'in_tier:cover': 'Looked out for',
  'in_tier:cards': 'Played cards with',
  'in_aloof:distance': 'Kept clear of',
  'in_pass:word': 'Passed the time with',
  'in_share:table': 'Shared a table with',
  'in_share:smokes': 'Gave cigarettes to',
};
/** Each of them once, with how many there were, the commonest first. */
const counted = <K,>(l: K[]) => { const n = new Map<K, number>(); for (const x of l) n.set(x, (n.get(x) ?? 0) + 1); return [...n].sort((a, b) => b[1] - a[1]); };
const times = (n: number) => (n === 1 ? '' : n === 2 ? ' twice' : ` ${numberWord(n)} times`);
const short = (d: number) => { const t = dateOf(d); return `${MONTHS[t.m].slice(0, 3)} ${t.d}`; };

export interface RoundsLogLine { head: string; text: string }

/** Men are called by their last names in there. Two of the same name are told apart. */
function namer(l: (Person | undefined)[]): (p: Person | undefined) => string {
  const n = new Map<string, number>();
  for (const p of new Set(l)) if (p) n.set(p.last, (n.get(p.last) ?? 0) + 1);
  return (p) => (!p ? 'a man' : (n.get(p.last) ?? 0) > 1 ? `${p.first} ${p.last}` : p.last);
}
/** "Scarpaci twice, Bascomb and Farrell". After three of them the rest are counted. */
const listed = (l: string[]) => { const x = l.length > 4 ? [...l.slice(0, 3), `${numberWord(l.length - 3)} others`] : l; return x.length > 1 ? `${x.slice(0, -1).join(', ')} and ${x[x.length - 1]}` : x[0]; };
/** Everything with men in it over some days. The same thing done with several is said once. */
function withMen(es: RoundsEntry[], name: (id: number) => string): string[] {
  const by = new Map<string, Map<number, number>>();
  for (const { p } of es) if (p && WITH[p.k]) { const m = by.get(p.k) ?? new Map<number, number>(); by.set(p.k, m.set(p.id, (m.get(p.id) ?? 0) + 1)); }
  return [...by].map(([k, m]) => `${WITH[k]} ${listed([...m].sort((a, b) => b[1] - a[1]).map(([id, n]) => `${name(id)}${times(n)}`))}`);
}
/** What some days came to, against the last one before them. */
function cameTo(log: RoundsEntry[], es: RoundsEntry[]): string[] {
  const j = (l: RoundsEntry[]) => l.filter((e) => e.j !== undefined).pop()?.j, to = j(es), from = j(log.slice(0, log.indexOf(es[0])));
  return to === undefined || from === undefined || to === from ? [] : [`Juice ${to > from ? 'up' : 'down'} ${Math.abs(to - from)}`];
}
/** The last week day by day, and everything before that a week at a time. */
export function roundsLog(w: World, job?: string): RoundsLogLine[] {
  const r = w.player.rounds;
  if (!r) return [];
  const call = namer(r.log.map((e) => (e.p ? w.people[e.p.id] : undefined))), name = (id: number) => call(w.people[id]);
  const when = new Map<string, RoundsEntry[]>();
  for (const e of r.log) { const old = w.day - e.d >= 7, k = old ? `Week of ${short(e.d - (e.d % 7))}` : short(e.d); when.set(k, [...(when.get(k) ?? []), e]); }
  const lines = [...when].map(([head, es]) => {
    const acts = [...counted(es.flatMap((e) => (e.a && ACT[e.a] ? [ACT[e.a](job)] : [])))].map(([t, n], i) => `${i ? t[0].toLowerCase() + t.slice(1) : t}${times(n)}`).join(', ');
    // (why the clock was stopped, without what he was told he could do about it)
    const stops = es.flatMap((e) => (e.stop ? [e.stop.split(/(?<=[.!?]) /)[0].replace(/\.$/, '')] : []));
    return { head, text: [...stops, acts, ...withMen(es, name), ...cameTo(r.log, es)].filter(Boolean).map((x) => `${x}.`).join(' ') };
  }).filter((l) => l.text);
  return lines.reverse();
}

// ---------------------------------------------------------------- the one line on the right of the screen

const DOES: Record<string, (job?: string) => string> = {
  yard: () => 'hold court in the yard',
  job: (job) => `work the ${job ?? 'kitchen'}`,
  word_out: () => 'send word out',
  parole: () => 'work on the parole board',
};
const KEEPS: Record<string, (n: string) => string> = {
  'in_lean:cut': (n) => `take a cut from ${n}`,
  'in_lean:stare': (n) => `let ${n} see you looking`,
  'in_back:stand': (n) => `stand with ${n}`,
  'in_tier:cover': (n) => `look out for ${n}`,
  'in_tier:cards': (n) => `play cards with ${n}`,
  'in_aloof:distance': (n) => `keep clear of ${n}`,
  'in_pass:word': (n) => `pass the time with ${n}`,
  'in_share:table': (n) => `have ${n} at your table`,
  'in_share:smokes': (n) => `keep ${n} in cigarettes`,
};
const often = (share: number) => (share >= 0.65 ? 'most days' : share >= 0.35 ? 'every other day' : share >= 0.12 ? 'some days' : 'now and then');

/** A month of it in two or three sentences. They are worked out afresh once a week, so that they don't change under his eye. Only the juice
 *  is today's. */
export function roundsLine(w: World): string | undefined {
  const r = w.player.rounds, pl = w.people[w.player.charId];
  if (!r?.on || !pl?.inside) return undefined;
  const upTo = w.day - (w.day % 7), done = r.log.filter((e) => !e.stop && w.day - e.d <= 35), month = done.filter((e) => e.d <= upTo && upTo - e.d < 28), days = month.length > 3 ? month : done;
  if (!days.length) return 'They begin when the clock does.';
  const out: string[] = [], acts = counted(days.flatMap((e) => (e.a && DOES[e.a] ? [e.a] : []))).slice(0, 2);
  if (acts.length) out.push(`You ${acts.map(([a, n]) => `${DOES[a](pl.inside!.job)} ${often(n / days.length)}`).join(' and ')}.`);
  const men = counted(days.flatMap((e) => (e.p && KEEPS[e.p.k] && w.people[e.p.id] ? [`${e.p.id}|${e.p.k}`] : [])));
  const by = new Map<string, Person[]>(), had = new Set<string>();
  for (const [x] of men) { const [id, k] = x.split('|'); if (had.has(id)) continue; had.add(id); by.set(k, [...(by.get(k) ?? []), w.people[Number(id)]]); }
  const call = namer([...by.values()].flat()), names = (l: Person[]) => (l.length > 2 ? `${numberWord(l.length)} ${l.every((p) => p.sex === 'm') ? 'men' : l.every((p) => p.sex === 'f') ? 'women' : 'others'}` : l.map(call).join(' and '));
  // (the two he does most, but always in the same order, or the sentence would turn round every other week)
  const kept = Object.keys(KEEPS).filter((k) => [...by.keys()].slice(0, 2).includes(k)).map((k) => KEEPS[k](names(by.get(k)!)));
  if (kept.length) out.push(`You ${kept.join(', and ')}.`);
  const j = Math.round(pl.inside.juice), was = days.find((e) => e.j !== undefined)?.j;
  out.push(`Juice ${j}${was !== undefined && was !== j ? `, ${j > was ? 'up' : 'down'} ${Math.abs(j - was)} in a month` : ''}.`);
  return out.join(' ');
}
export const ROUNDS: Routine = {
  key: 'rounds', label: 'Your rounds', page: { key: 'yard', at: ['time', 'yard-rounds'], label: 'Set your rounds' }, terms: { Juice: 'juice' },
  tip: 'The days inside are being spent for you. Whatever the rounds do is summed up in this line, and kept day by day in their own log. When they stop the clock, the reason is at the top of this page. Turn them off, or tell them how to treat a man, at the Yard.',
  line: roundsLine,
  stop: (w) => w.player.rounds?.halt,
  goOn: (w) => { if (w.player.rounds) w.player.rounds.halt = undefined; },
  log: (w) => roundsLog(w, w.people[w.player.charId]?.inside?.job),
};
