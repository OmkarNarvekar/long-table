// What the screens show of all this. Everything here is pure: it may be asked for at any time, and as often as anybody likes.
import type { Person, Scheme, World } from '../types';
import type { AskView, BetweenView, PlotAct, PlotView, SeeRow, SitPlace, TalkView, WantView, WordRow } from '../viewtypes';
import { fmtMonth } from '../calendar';
import { feel, getRel, has, hatred, hoursLeft, isAlive, isInside, isJailed, isLawman, loyalty, noHours, P, skill, type Ctx, spendHours } from '../world';
import { intelOn, ref, sources } from '../view';
import { killOdds, nearHim } from '../schemes';
import { memoryLine, Cap, first, He, he, him, his, nm } from '../text';
import { progressWord, riskWord } from '../threads/view';
import { callOffScheme } from '../threads';
import { hasHeard, openTroubleOf, troubleLine, troubleTitle, waysToHelp } from '../troubles';
import { askList, askSheet } from './asks';
import { brings, couldAsk, countVoices, goNow, leaveOut, myPlot, putToTable, riskOf, seatPlot } from './plots';
import { payBack, takeBack } from './letters';
import { beyond, roadTo, towards } from './roads';
import { guardWord, placesFor, temperWord, whyNotSit } from './sitdown';
import { circleOf, endWant, giversOf, isMade, knowsWant, outfitFor, waysFor } from './wants';
import { openWords, wordLine, wordOn } from './word';
import { luck, meOf, PLACES, WANTS } from './kit';

const BAD = new Set(['wound', 'betrayal', 'humiliation', 'slight', 'dread']);
const knows = (w: World, x: Person) => intelOn(w, x.id).level >= 2 || x.houseId === w.player.houseId;

/** How he feels about the player, in a sentence. */
export function standLine(w: World, me: Person, x: Person, know = knows(w, x)): string {
  if (x.vendetta?.target === me.id) return `${He(x)} has sworn to see you dead.`;
  if (!know) return `You do not know ${him(x)} well enough to say what ${he(x)} thinks of you.`;
  const f = feel(w, x.id, me.id), h = hatred(w, x.id, me.id), a = f.affection;
  const like = h >= 45 ? 'hates you' : h >= 24 ? 'has it in for you' : a >= 60 ? 'would do most things for you' : a >= 34 ? 'is very fond of you' : a >= 16 ? 'likes you'
    : a >= 5 ? 'has nothing against you' : a > -5 ? 'has not made up his mind about you' : a > -18 ? 'does not much care for you' : 'dislikes you';
  const more: [number, string][] = [];
  if (f.fear >= 26) more.push([f.fear, f.fear >= 46 ? 'is afraid of you' : 'is a little afraid of you']);
  if (f.trust >= 30) more.push([f.trust, 'trusts you']); else if (f.trust <= -14) more.push([-f.trust + 12, 'does not trust you']);
  if (f.respect >= 42) more.push([f.respect, 'thinks a great deal of you']); else if (f.respect <= -14) more.push([-f.respect + 8, 'does not think much of you']);
  const xs = [like, ...more.sort((p, q) => q[0] - p[0]).slice(0, 2).map((q) => q[1])].map((s) => (x.sex === 'm' ? s : s.replace('his mind', 'her mind')));
  return `${He(x)} ${xs.length === 1 ? xs[0] : xs.length === 2 ? `${xs[0]}, and ${xs[1]}` : `${xs[0]}, ${xs[1]}, and ${xs[2]}`}.`;
}

const BADWORD = ['', 'He would like it.', 'It is on his mind.', 'He will not wait much longer.'];
const agree = (x: Person, s: string) => (x.sex === 'm' ? s : s.replace(/\bHe\b/g, 'She').replace(/\bhis\b/g, 'her'));
function wantView(w: World, me: Person, x: Person, src: Set<number>): WantView | undefined {
  const q = x.want, d = q ? WANTS[q.kind] : undefined;
  if (!q || !d) return undefined;
  if (!knowsWant(w, x)) {
    // you can see that something is up with a man you know; not what
    return q.bad >= 2 && knows(w, x) ? { known: false, bad: q.bad, badWord: `${He(x)} has something on ${his(x)} mind.`, ways: [], givers: [] } : undefined;
  }
  const r = roadTo(w, me, x), about = P(w, q.who);
  return {
    road: r && { n: r.n, line: r.line }, how: r?.how, about: isAlive(about) && about.id !== me.id && about.id !== x.id ? ref(w, about, src) : undefined,
    known: true, what: d.what(w, x, q), line: d.line(w, x, q), bad: q.bad, badWord: agree(x, BADWORD[q.bad] ?? ''), since: fmtMonth(q.since),
    ways: waysFor(w, me, x).map((y) => ({ key: y.key, label: y.label, hint: y.hint, hours: y.hours ?? 0, cost: Math.round(y.cost ?? 0), subs: y.subs,
      block: y.block ?? ((y.cost ?? 0) > me.wealth ? 'You do not have it.' : hoursLeft(w) < (y.hours ?? 0) ? noHours(y.hours ?? 0) : undefined) })),
    givers: giversOf(w, x, q).filter((g) => g.id !== me.id).slice(0, 3).map((g) => { const y = towards(w, me, x, g); return { who: ref(w, g, src), bar: y.bar, verdict: y.verdict, text: y.text }; }),
  };
}

function wordRows(w: World, me: Person, src: Set<number>, only?: number): WordRow[] {
  return openWords(w).filter((q) => (q.by === me.id && (only === undefined || q.to === only)) || (q.to === me.id && (only === undefined || q.by === only))).sort((a, b) => a.due - b.due).map((q) => {
    const mine = q.by === me.id, o = w.people[mine ? q.to : q.by];
    return { id: q.id, mine, who: ref(w, o, src), line: wordLine(w, q), until: fmtMonth(q.due), soon: q.due - w.day < 120, ...(mine && q.what === 'money' ? { pay: Math.round(q.amount ?? 0), can: me.wealth >= (q.amount ?? 0) } : {}), ...(mine && q.what === 'want' ? { back: beyond(w, me, o.id) ? `It was never yours to promise, and ${he(o)} knows it.` : `${He(o)} will think less of you, and less than if the day went by.` } : {}) };
  });
}

const pctWord = (n: number) => (n < 15 ? 'hopeless' : n < 35 ? 'poor' : n < 50 ? 'against you' : n < 65 ? 'better than even' : n < 82 ? 'good' : 'as good as done');
export function plotView(w: World, s: Scheme): PlotView | undefined {
  const me = meOf(w), t = P(w, s.target);
  if (!me || !t) return undefined;
  const src = sources(w), T = first(t), inn = s.accomplices.map((id) => w.people[id]).filter((q): q is Person => isAlive(q));
  const seat = seatPlot(s), hours = hoursLeft(w), stuck = isInside(w, me) ? 'Not from in here.' : undefined;
  const could = couldAsk(w, me, s, 8).map((q) => ({
    who: ref(w, q.x, src), verdict: knows(w, q.x) || q.verdict === 'yes' ? q.verdict : 'unknown' as const, why: knows(w, q.x) ? q.why : `You do not know ${him(q.x)} well enough to say.`,
    brings: brings(w, s, q.x), risk: riskOf(w, s, q.x), block: q.block,
  }));
  const base = { id: s.id, kind: s.kind, target: ref(w, t, src), in: inn.map((q) => ({ who: ref(w, q, src), brings: brings(w, s, q) })), could, knew: (s.knew ?? []).map((id) => w.people[id]).filter((q): q is Person => isAlive(q)).map((q) => ref(w, q, src)), risk: Cap(riskWord(w, s)) };
  const off: PlotAct = { key: 'off', label: 'Let it drop', hint: inn.length || s.knew?.length ? 'The people who know will go on knowing.' : 'Nobody else knows.', hours: 0 };
  if (seat) {
    const n = countVoices(w, s), chair = s.seat === 'boss', heir = P(w, s.heir), basis: string[] = [];
    if (!chair && n.boss) basis.push(n.lean >= 6 ? `${nm(n.boss)} would sooner have you than ${him(t)}.` : n.lean <= -6 ? `${nm(n.boss)} thinks more of ${him(t)} than of you.` : `${nm(n.boss)} does not mind much either way.`);
    if (t.secrets.some((q) => (q.kind === 'skim' || q.kind === 'informant') && q.knownBy.includes(me.id))) basis.push('You have something on him that the table would want to hear.');
    if (isInside(w, t)) basis.push(`${T} is inside, and nobody likes to wait for a man who is inside.`);
    else if (t.standing < 45) basis.push(`${T} is not what ${he(t)} was. People have noticed.`);
    basis.push(inn.length ? `${inn.length === 1 ? 'One other' : `${inn.length} others`} would stand up with you.` : 'So far there is only you.');
    if (n.idle > 0) basis.push('The rest are waiting to see which way it goes.');
    return {
      ...base, title: chair ? `The chair, and ${nm(t)} in it` : `${nm(t)}'s ${s.seat === 'capo' ? 'crew' : 'seat'}`,
      line: chair ? `If it were put to the table today.` : `If it were put to ${n.boss ? nm(n.boss) : 'the table'} today.`,
      room: { for: Math.round(n.for), idle: Math.round(n.idle), against: Math.round(n.against) }, heir: heir ? ref(w, heir, src) : undefined, pct: n.pct, pctWord: pctWord(n.pct), basis,
      acts: [{ key: 'table', label: chair ? 'Stand up and say it' : `Put it to ${n.boss ? nm(n.boss) : 'the table'}`, hint: chair ? `Two hours. If ${he(t)} will not go, you will be standing there.` : 'Two hours, and the answer the same evening.', hours: 2, off: stuck ?? (hours < 2 ? noHours(2) : undefined) }, off],
    };
  }
  const murder = s.kind === 'murder', now = murder ? Math.round(killOdds(w, s) * 100) : Math.round(Math.max(20, Math.min(95, 62 + (skill(me, 'nerve') - skill(t, 'nerve')) * 1.6 + inn.length * 8 - Math.max(0, 100 - s.progress) * 0.4)));
  const full = murder ? Math.round(killOdds(w, { ...s, progress: 100 }) * 100) : 0, close = inn.find((q) => nearHim(w, q, t));
  const basis = [`Your nerve is ${skill(me, 'nerve')}, and ${his(t)} ${skill(t, 'nerve')}.`, inn.length ? `${inn.length === 1 ? 'One man' : `${inn.length} people`} with you.` : 'Nobody with you yet.'];
  if (murder) basis.push(close ? `${first(close)} can get near ${him(t)}.` : `Nobody who is in it can get near ${him(t)}.`);
  if (has(t, 'paranoid')) basis.push(`${T} looks behind ${him(t)}.`);
  const wait = s.progress < 50 ? `You do not know yet where ${he(t)} sleeps.` : undefined;
  return {
    ...base, title: murder ? `${nm(t)} is to die` : `${nm(t)} is to be hurt`, line: murder ? (s.progress >= 100 ? 'It is ready.' : full > now ? `${now} in 100 if you went today. ${full} if you waited until it was ready.` : 'If you went today.') : 'If it were done today.',
    pct: now, pctWord: pctWord(now), ready: Math.min(100, Math.round(s.progress)), readyWord: Cap(progressWord(s.progress)), basis,
    acts: [{ key: 'go', label: s.progress >= 100 ? 'It is time' : 'Go now, ready or not', hint: `${now} in 100 as it stands.`, hours: 0, off: stuck ?? wait }, off],
  };
}

/** What a man's page says about him and the player. */
export function betweenView(w: World, id: number): BetweenView | undefined {
  const me = meOf(w), x = P(w, id);
  if (!me || !isAlive(x) || x.id === me.id) return undefined;
  const src = sources(w), know = knows(w, x), r = getRel(w, x.id, me.id);
  const m = know ? r?.mems.filter((q) => q.w >= 3).sort((a, b) => b.w - a.w)[0] : undefined;
  const s = myPlot(w), mine = w.schemes.find((q) => !q.done && q.owner === me.id && q.target === x.id && (q.kind === 'murder' || q.kind === 'beating' || q.kind === 'oust'));
  const against = s && s.target !== x.id ? P(w, s.target) : undefined;
  const sat = w.player.sat?.[x.id], bad = openTroubleOf(w, x), wrong = bad && hasHeard(w, bad, me) ? bad : undefined;
  return {
    trouble: wrong ? { title: troubleTitle(w, wrong), line: troubleLine(w, wrong), can: isInside(w, me) ? 0 : waysToHelp(w, me, wrong).filter((q) => !q.block).length } : undefined,
    stand: standLine(w, me, x, know), loyalty: know ? Math.round(loyalty(w, x.id, me.id)) : undefined,
    mem: m ? { text: memoryLine(w, x, m, false), bad: BAD.has(m.kind) } : undefined,
    want: wantView(w, me, x, src), words: wordRows(w, me, src, x.id), lastSat: sat !== undefined ? fmtMonth(sat) : undefined,
    no: whyNotSit(w, me, x), places: placesFor(w, me, x).filter((q) => !q.why).length, asks: askList(w, x.id).filter((q) => !q.off).length,
    plot: mine ? plotView(w, mine) : undefined,
    inIt: s && against && s.accomplices.includes(x.id) ? { id: s.id, against: ref(w, against, src) } : undefined,
    join: s && against && askList(w, x.id).some((q) => q.key === 'join') ? { id: s.id, against: ref(w, against, src) } : undefined,
  };
}
export function mineView(w: World): { words: WordRow[]; plots: PlotView[] } {
  const me = meOf(w);
  if (!me) return { words: [], plots: [] };
  return { words: wordRows(w, me, sources(w)), plots: w.schemes.filter((q) => !q.done && q.owner === me.id && (q.kind === 'murder' || q.kind === 'beating' || q.kind === 'oust')).map((q) => plotView(w, q)).filter((q): q is PlotView => !!q) };
}

const TASTE: Record<string, string> = { '-2': 'He will hate it.', '-1': 'It is not his kind of place.', '1': 'He likes it there.', '2': 'It is where he is happiest.' };
export function sitPlaces(w: World, id: number): SitPlace[] {
  const me = meOf(w), x = P(w, id);
  if (!me || !isAlive(x)) return [];
  const know = knows(w, x);
  return placesFor(w, me, x).map((q) => ({
    key: q.def.key, label: q.def.label(w, me, x), hint: q.def.hint(w, me, x), hours: q.hours, cost: Math.round(q.cost), taste: know ? Math.round(q.taste) : 0,
    tasteWord: know && TASTE[Math.round(q.taste)] ? agree(x, TASTE[Math.round(q.taste)]) : undefined, private: !!q.def.private, why: q.why,
  })).sort((a, b) => Number(!!a.why) - Number(!!b.why) || b.taste - a.taste);
}
export function talkView(w: World): TalkView | null {
  const t = w.player.talk, me = meOf(w), x = P(w, t?.who);
  if (!t || !me || !x) return null;
  return {
    who: ref(w, x), place: t.place, at: t.at, private: !!PLACES[t.place]?.private, stand: isAlive(x) ? standLine(w, me, x) : '', lines: t.lines, offer: t.offer, waiting: !!t.matter, came: !!t.came,
    guard: Math.round(t.guard), guardWord: guardWord(t.guard), temper: Math.round(t.temper), temperWord: temperWord(t.temper), left: Math.max(0, t.left),
    done: !!t.done, how: t.how, got: t.got, asks: t.done || t.matter ? 0 : askList(w, x.id).filter((q) => !q.off).length,
  };
}
export function askView(w: World, id: number, key: string, sub?: string, on: string[] = []): AskView | null {
  const x = P(w, id), sh = isAlive(x) ? askSheet(w, id, key, sub, on) : undefined;
  if (!sh || !x) return null;
  return { who: ref(w, x), key, sub: sh.sub, label: sh.label, notes: sh.notes.map((q) => ({ n: q.n, text: q.text })), hidden: sh.hidden, total: sh.total, known: sh.hidden === 0, sweets: sh.sweets, verdict: sh.verdict, block: sh.block, what: sh.what, hours: sh.hours };
}

/** Who the player ought to see: a promise running out, a man who wants something, one who is sore, one he has not sat with in a year. */
export function toSee(w: World, max = 7): SeeRow[] {
  const me = meOf(w);
  if (!me || w.player.auto) return [];
  const src = sources(w), out: { v: number; row: SeeRow }[] = [], seen = new Set<number>();
  const add = (v: number, x: Person, why: string, tone: SeeRow['tone'], soon?: boolean) => { if (seen.has(x.id)) return; seen.add(x.id); out.push({ v, row: { who: ref(w, x, src), why, tone, soon } }); };
  for (const q of openWords(w)) {
    if (q.by !== me.id && q.to !== me.id) continue;
    const left = q.due - w.day;
    if (left > 240 || (q.what !== 'want' && q.what !== 'money' && q.what !== 'house')) continue;
    const mine = q.by === me.id, o = P(w, mine ? q.to : q.by);
    if (isAlive(o)) add(mine ? 90 - left / 8 : 40 - left / 8, o, `${wordLine(w, q)} It runs out in ${fmtMonth(q.due)}.`, 'word', left < 120);
  }
  const s = myPlot(w), t = P(w, s?.target);
  if (s && t) add(86, t, `${seatPlot(s) ? 'You mean to put ' + him(t) + ' out' : s.kind === 'murder' ? `You mean to have ${him(t)} killed` : `You mean to have ${him(t)} hurt`}. ${s.accomplices.length ? `${s.accomplices.length === 1 ? 'One person is' : `${s.accomplices.length} people are`} in it with you.` : 'Nobody is in it with you yet.'}`, 'plot');
  for (const x of circleOf(w, me)) {
    if (isLawman(w, x) || (isJailed(w, x) && !x.want)) continue;
    const close = x.houseId === me.houseId || x.capo === me.id || !!me.friends?.includes(x.id) || (outfitFor(w, me)?.boss === me.id && isMade(x));
    const q = x.want, d = q ? WANTS[q.kind] : undefined;
    if (q && d && knowsWant(w, x) && !wordOn(w, me.id, 'want', { to: x.id })) {
      const r = roadTo(w, me, x);
      // what he can do nothing about is on the man's own page, and is not a thing to be reminded of
      if (!r || r.n < 2) continue;
      const y = waysFor(w, me, x).filter((z) => !z.block && (z.reach ?? 3) > 0 && (z.cost ?? 0) <= me.wealth).sort((a, b) => (b.reach ?? 3) - (a.reach ?? 3))[0], g = y ? undefined : giversOf(w, x, q).find((z) => z.id !== me.id && !d.bar?.(w, z, x, q));
      add(18 * q.bad + (r.n === 3 ? 14 : 4) + (close ? 10 : 0), x, `Wants ${d.what(w, x, q)}. ${y ? `You could ${y.label.charAt(0).toLowerCase()}${y.label.slice(1)}.` : r.how ?? (g ? `It is ${nm(g)}'s to give.` : agree(x, BADWORD[q.bad]))}`, 'want', q.bad >= 3);
      continue;
    }
    const h = knows(w, x) ? hatred(w, x.id, me.id) : 0;
    if (h >= 20 && close) { const m = getRel(w, x.id, me.id)?.mems.filter((y) => BAD.has(y.kind)).sort((a, b) => b.w - a.w)[0]; add(30 + h * 0.6, x, m ? memoryLine(w, x, m, false) : `${He(x)} has something against you.`, 'sore', h >= 40); continue; }
    if (q && q.bad >= 2 && close && knows(w, x)) { add(20 + 6 * q.bad, x, `${He(x)} has something on ${his(x)} mind. You have not asked.`, 'want'); continue; }
    const last = w.player.sat?.[x.id];
    if (close && isMade(x) && (last === undefined || w.day - last > 420)) add(8 + 6 * luck(w, x, 'see', 90), x, last === undefined ? `You have never sat down with ${him(x)}.` : `You have not sat down with ${him(x)} since ${fmtMonth(last)}.`, 'long');
  }
  return out.sort((a, b) => b.v - a.v).slice(0, max).map((q) => q.row);
}

// ---------------------------------------------------------------- what the screens may do

/** Do something about what he is after. */
export function takeWay(c: Ctx, id: number, key: string, sub?: string): { ok: boolean; text: string } {
  const { w } = c, me = meOf(w), x = P(w, id), q = x?.want;
  if (!me || !isAlive(x) || !q || !knowsWant(w, x)) return { ok: false, text: 'Not possible.' };
  const y = waysFor(w, me, x).find((z) => z.key === key);
  if (!y || y.block) return { ok: false, text: y?.block ?? 'Not possible.' };
  if (y.subs?.length && !y.subs.some((z) => z.key === sub && !z.off)) return { ok: false, text: 'Not possible.' };
  if ((y.cost ?? 0) > me.wealth) return { ok: false, text: 'You do not have it.' };
  if (hoursLeft(w) < (y.hours ?? 0)) return { ok: false, text: noHours(y.hours ?? 0) };
  if (y.hours) spendHours(w, y.hours);
  if (y.cost) { me.wealth -= y.cost; (w.ledger ??= []).push({ day: w.day, line: `for ${nm(x)}`, amount: -Math.round(y.cost) }); }
  const text = y.run(c, me, x, q, sub);
  if (x.want === q && WANTS[q.kind]?.met(w, x, q)) endWant(c, x, 'met');
  return { ok: true, text };
}
export function cmdPlot(c: Ctx, op: 'table' | 'go' | 'off' | 'out', id: number, who?: number): { ok: boolean; text: string } {
  const text = op === 'table' ? putToTable(c, id) : op === 'go' ? goNow(c, id) : op === 'out' && who !== undefined ? leaveOut(c, id, who) : op === 'off' ? callOffScheme(c, id) : 'Not possible.';
  return { ok: true, text };
}
export const cmdWord = (c: Ctx, id: number) => ({ ok: true, text: payBack(c, id) });
export const cmdTakeBack = (c: Ctx, id: number) => ({ ok: true, text: takeBack(c, id) });
