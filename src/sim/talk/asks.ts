// Asking a man for something. He adds it up: what he thinks of you, what he owes, what it would cost him, how often you have
// asked lately, how the evening has gone. The player sees the sum (as much of it as he knows the man well enough to see),
// and can put something on the other side: money, a debt, his word on what the man is after, or something less friendly.
// Yes is yes when it comes to nought or better. There are no dice in it; if it is refused, the reasons are on the page.
import type { Favour, Person, TalkMove, World } from '../types';
import { YEAR } from '../calendar';
import { age, chron, closeKin, ctxOf, ensureIndex, feel, getRel, has, hatred, hoursLeft, isAlive, isAway, isInside, isJailed, isLawman, kinLabel, loyalty, noHours, P, rel, remember, skill, spendHours, type Ctx } from '../world';
import { rankValue, members } from '../outfits';
import { bookWords, collects, owedBy, settleFavour } from '../favours';
import { infl } from '../kit';
import { isFriend } from '../ties';
import { crewMen, isOwn, joinYou, roomForOwn } from '../crews';
import { hush, hushPrice, knowsView } from '../knows';
import { secretPhrase } from '../player';
import { intelOn } from '../view';
import { bumpGen } from '../world';
import { madeChecks, missing, proved } from '../oath';
import { Cap, first, He, he, him, his, nm, yearOfDay } from '../text';
import { after, whyNotSit } from './sitdown';
import { sorest } from './topics';
import { plotOn, toldOf } from './tells';
import { line } from './voice';
import { giveWord, promiseWant, wordOn, wordsBetween } from './word';
import { roadTo } from './roads';
import { proofOf, proofToCome } from './ways';
import { crossOver, giversOf, helpWant, isMade, knowsWant, outfitFor, placeOf, settlers, tendWant } from './wants';
import { ASKS, got, hear, meOf, PLACES, registerAsks, registerTopics, shift, spoke, WANTS, type AskDef, type Note } from './kit';

const cash$ = (n: number) => `$${Math.round(n).toLocaleString('en-US')}`;
const round = (n: number) => (n >= 1000 ? Math.round(n / 100) * 100 : n >= 200 ? Math.round(n / 25) * 25 : Math.max(5, Math.round(n / 5) * 5));

// ---------------------------------------------------------------- the sum

/** How often he has been asked for things in the last three months. */
const times = (w: World, x: Person, key = 'ask') => w.player.asked?.[`${x.id}:${key}`] ?? [];
const askedLately = (w: World, x: Person) => times(w, x).filter((d) => w.day - d < 90).length;
function note(w: World, x: Person, key: string) {
  const r = (w.player.asked ??= {}), k = `${x.id}:${key}`;
  r[k] = [...(r[k] ?? []).filter((d) => w.day - d < 400), w.day];
  const ks = Object.keys(r);
  if (ks.length > 240) for (const q of ks) if (!r[q].some((d) => w.day - d < 400)) delete r[q];
}
function unnote(w: World, x: Person, key: string) { w.player.asked?.[`${x.id}:${key}`]?.pop(); }
/** He has already said no to this, not long ago. */
const refusedAt = (w: World, x: Person, d: AskDef, sub?: string) => { const t = times(w, x, `no:${d.key}${sub ? `:${sub}` : ''}`); return t.length ? t[t.length - 1] : undefined; };

const SIZE = (n: number) => (n <= 12 ? 'It is a small thing' : n <= 22 ? 'It is something to ask' : n <= 36 ? 'It is a good deal to ask' : n <= 54 ? 'It is a great deal to ask' : 'You are asking for his neck');

export interface Sweet { key: string; label: string; n: number; hint?: string; off?: boolean; req?: string }
export interface AskSheet {
  key: string; sub?: string; label: string; notes: Note[]; hidden: number; total: number; sweets: Sweet[];
  block?: string; verdict: 'yes' | 'near' | 'no'; /** What would turn him, when he would say no. */ tip?: string; what: string; hours: number;
}

/** What he is thinking about, for and against, before anything is put on the table. */
export function notesFor(w: World, me: Person, x: Person, d: AskDef, sub?: string): Note[] {
  const out: Note[] = [], f = feel(w, x.id, me.id), h = hatred(w, x.id, me.id);
  const add = (n: number, text: string, hide?: boolean) => { const v = Math.round(n); if (v) out.push({ n: v, text, hide }); };
  add(-d.size(w, me, x, sub), SIZE(d.size(w, me, x, sub)).replace(' his ', ` ${his(x)} `));
  add(f.affection * 0.3, f.affection > 0 ? `${He(x)} is fond of you` : `${He(x)} does not care for you`);
  add(f.trust * 0.24, f.trust > 0 ? `${He(x)} trusts you` : `${He(x)} does not trust you`, true);
  add(f.respect * 0.2, f.respect > 0 ? `${He(x)} thinks well of you` : `${He(x)} does not think much of you`);
  add(f.fear * 0.24, `${He(x)} is afraid of you`, true);
  const m = sorest(w, x, me);
  if (h >= 4) add(-h * 0.6, m ? `${He(x)} has not forgotten ${yearOfDay(m.day)}` : `${He(x)} has something against you`);
  if (isFriend(w, x.id, me.id)) add(20, 'You are sworn friends');
  const k = kinLabel(w, me, x);
  if (k) add(closeKin(w, me).some((q) => q.id === x.id) ? 18 : 10, `${Cap(he(x))} is your ${k}`); else if (x.houseId === me.houseId) add(9, `${He(x)} is of your house`);
  const same = me.outfitId !== null && me.outfitId === x.outfitId;
  if (same && outfitFor(w, me)?.boss === me.id) add(20, 'You are the boss');
  else if (same && x.capo === me.id) add(14, `${He(x)} is in your crew`);
  else if (isOwn(w, x)) add(14, `${He(x)} is your man`);
  if (x.sponsor === me.id && !isOwn(w, x)) add(9, `You put your name up for ${him(x)}`);
  const gap = same ? rankValue(x.rank) - rankValue(me.rank) : 0;
  if (gap >= 2) add(-4 * (gap - 1), `${He(x)} is a good way above you`);
  if (!same && x.outfitId !== null && me.outfitId !== null) add(-9, `${He(x)} is with other people`);
  const n = askedLately(w, x);
  if (n) add(-11 * n, n === 1 ? 'You asked for something only lately' : 'You keep asking');
  if (getRel(w, x.id, me.id)?.mems.some((q) => q.act === 'saw_to_it' && q.w > 5)) add(12, `You got ${him(x)} what ${he(x)} wanted once`);
  if ((w.words ?? []).some((q) => q.by === me.id && q.end === 'broken' && w.day - (q.done ?? 0) < 8 * YEAR)) add(-14, 'You have broken your word before'); else add(me.rep.honour * 0.1, me.rep.honour > 0 ? 'Your word is good on the street' : 'Your word is not worth much on the street');
  if (owedBy(w, x.houseId, me.houseId).some((q) => q.creditor === x.id)) add(-7, `You already owe ${him(x)} one`);
  if (has(x, 'generous')) add(6, `${He(x)} likes to say yes`);
  if (has(x, 'lonewolf')) add(-8, `${He(x)} does not do things for people`);
  if (has(x, 'greedy')) add(-6, `${He(x)} does nothing for nothing`);
  const t = w.player.talk;
  if (t && !t.done && t.who === x.id) {
    const v = Math.max(-30, Math.min(26, t.warm / 2.6 - t.temper / 2.2 + (44 - t.guard) / 4));
    add(v, v > 0 ? 'It has been a good evening' : t.temper > 40 ? `${He(x)} is in no mood` : `${He(x)} is on ${his(x)} guard`);
  } else if (x.houseId !== me.houseId) add(-7, 'You came straight out with it');
  out.push(...(d.notes?.(w, me, x, sub) ?? []).filter((q) => Math.round(q.n) !== 0).map((q) => ({ ...q, n: Math.round(q.n) })));
  return out.sort((p, q) => Math.abs(q.n) - Math.abs(p.n));
}

/** What the player could put on the other side of the scale. */
export function sweetsFor(w: World, me: Person, x: Person, d: AskDef, sub?: string, plain = false): Sweet[] {
  const out: Sweet[] = [];
  const fair = d.cash?.(w, me, x, sub);
  if (fair !== undefined && fair > 0 && !kinLabel(w, me, x)) {
    const k = (has(x, 'greedy') ? 1.5 : 1) * (has(x, 'proud') ? 0.6 : 1) * (has(x, 'honest') ? 0.25 : 1) * (has(x, 'crooked') ? 1.35 : 1) * (x.wealth > fair * 25 ? 0.55 : 1);
    for (const [key, mult, n, label] of [['cash1', 0.5, 9, 'A thin envelope'], ['cash2', 1, 17, 'A fair envelope'], ['cash3', 2.2, 27, 'A thick one']] as const) {
      const v = round(fair * mult);
      out.push({ key, label: `${label}, ${cash$(v)}`, n: Math.round(n * k), ...(me.wealth < v ? { off: true, req: 'You do not have it.' } : {}) });
    }
  }
  for (const f of owedBy(w, me.houseId, x.houseId)) if (f.debtor === x.id && collects(w, me, f)) { out.push({ key: `debt:${f.id}`, label: `Call in what ${he(x)} owes you`, n: f.size === 'life' ? 80 : f.size === 'large' ? 42 : 22, hint: `You ${bookWords(f.what, x)}, in ${yearOfDay(f.day)}. That will be the end of it.` }); break; }
  const q = x.want, wd = q ? WANTS[q.kind] : undefined;
  if (q && wd && knowsWant(w, x) && (plain ? (wd.word ? wd.word(w, me, x, q) !== false : true) : !!roadTo(w, me, x)?.days)) {
    const on = wordOn(w, me.id, 'want', { to: x.id });
    out.push({ key: 'word', label: `Your word on what ${he(x)} wants`, n: 9 + 8 * q.bad, hint: `${Cap(wd.what(w, x, q))}. ${he(x) === 'he' ? 'He' : 'She'} will be counting.`, ...(on ? { off: true, req: 'You have given it already.' } : {}) });
  }
  const s = x.secrets.filter((y) => y.knownBy.includes(me.id) && y.about !== me.id).sort((a, b) => b.severity - a.severity)[0];
  if (s) out.push({ key: `secret:${s.id}`, label: `Mention what you know about ${him(x)}`, n: 12 + 13 * s.severity, hint: `${Cap(secretPhrase(w, x, s.kind, s.about))}. It works, and it is a wound.` });
  if (x.houseId !== me.houseId) {
    const n = Math.round(Math.max(3, Math.min(34, 6 + me.rep.menace * 0.22 + skill(me, 'nerve') * 0.9 - skill(x, 'nerve') * 0.9 - (has(x, 'hardened') || has(x, 'raisedinside') ? 6 : 0) + (x.fear === 'bullet' ? 5 : 0) - Math.max(0, rankValue(x.rank) - rankValue(me.rank)) * 3)));
    out.push({ key: 'threat', label: `Let ${him(x)} see what happens otherwise`, n, hint: `${He(x)} will do it, and ${he(x)} will not forgive it.` });
  }
  return out;
}

/** The bare sum for a thing asked, without asking whether it could be asked today. For working out how far off it is (roads.ts). */
export function sumFor(w: World, me: Person, x: Person, key: string, sub?: string): { total: number; notes: Note[]; sweets: Sweet[] } | undefined {
  const d = ASKS.find((q) => q.key === key);
  if (!d) return undefined;
  const notes = notesFor(w, me, x, d, sub);
  return { notes, total: notes.reduce((n, q) => n + q.n, 0), sweets: sweetsFor(w, me, x, d, sub, true) };
}

const list = (xs: string[]) => (xs.length < 2 ? xs[0] ?? '' : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`);
export interface Tipping { verdict: 'yes' | 'near' | 'no'; /** The fewest things that would turn him, or nothing would. */ xs?: string[]; /** The most that could be put on the scale. */ most: number; /** The same in words, when he would say no. */ tip?: string }
/** He names his price himself when he is no further than this from it. */
const HAGGLES = 28;
/** How far somebody is from yes, and what it would take. The one judge of it: his own page, the sheet and a plot all ask here.
 *  `on` is what is on the table already, and `proof` something that the player could bring him about this very thing. */
export function tipping(w: World, me: Person, x: Person, total: number, sweets: Sweet[], on: string[] = [], proof?: { n: number; text: string }): Tipping {
  if (total >= 0) return { verdict: 'yes', most: 0 };
  const need = -total, open = sweets.filter((q) => !q.off && !on.includes(q.key)), more: { n: number; text: string }[] = [];
  if (!inTalk(w, x)) more.push({ n: x.houseId === me.houseId ? 10 : 17, text: 'a good evening first' });
  const debt = open.find((q) => q.key.startsWith('debt:')), word = open.find((q) => q.key === 'word'), paid = sweets.find((q) => q.key.startsWith('cash') && on.includes(q.key))?.n ?? 0;
  if (proof) more.push(proof);
  if (debt) more.push({ n: debt.n, text: `what ${he(x)} owes you` });
  if (word) more.push({ n: word.n, text: `your word on what ${he(x)} wants ${x.sex === 'm' ? 'himself' : 'herself'}` });
  // one envelope takes the place of another
  const envs = [{ n: 0, text: '' }, ...open.filter((q) => q.key.startsWith('cash') && q.n > paid).map((q) => ({ n: q.n - paid, text: q.label.toLowerCase().replace(/ one, /, ' envelope, ').replace(/, \$/, ' of $') }))];
  let best: { k: number; xs: string[] } | undefined, most = 0;
  for (let i = 0; i < envs.length; i++) for (let m = 0; m < 1 << more.length; m++) {
    const xs = more.filter((_, j) => m & (1 << j)), sum = envs[i].n + xs.reduce((n, q) => n + q.n, 0), k = xs.length * 1.1 + (i ? 0.8 + i * 0.1 : 0);
    most = Math.max(most, sum);
    if (sum >= need && (!best || k < best.k)) best = { k, xs: [...(i ? [envs[i].text] : []), ...xs.map((q) => q.text)] };
  }
  const xs = best?.xs;
  return {
    verdict: xs && xs.length < 3 ? 'near' : 'no', xs, most,
    tip: xs ? `${Cap(list(xs))} ${xs.length === 1 && !xs[0].startsWith('a good evening') ? 'would' : 'might'} do it.` : 'You haven\'t got enough to put on the scale.',
  };
}

/** The whole sheet for one thing asked of one person. */
export function askSheet(w: World, id: number, key: string, sub?: string, on: string[] = []): AskSheet | undefined {
  const me = meOf(w), x = P(w, id), d = ASKS.find((q) => q.key === key);
  if (!me || !isAlive(x) || !d || !d.fits(w, me, x)) return undefined;
  if (d.subs && !d.subs(w, me, x).some((q) => q.key === sub)) sub = undefined;
  const all = notesFor(w, me, x, d, sub), sweets = sweetsFor(w, me, x, d, sub);
  const total = all.reduce((n, q) => n + q.n, 0) + sweets.filter((s) => on.includes(s.key) && !s.off).reduce((n, s) => n + s.n, 0);
  const know = intelOn(w, x.id).level >= 2 || x.houseId === me.houseId;
  const notes = all.filter((q) => know || !q.hide), hidden = all.length - notes.length;
  const about = key === 'for_him' ? P(w, Number(sub)) : undefined, proof = about?.want ? proofToCome(w, me, about, about.want) : undefined;
  const { verdict, tip } = tipping(w, me, x, total, total >= 0 ? [] : sweetsFor(w, me, x, d, sub, true), on, proof);
  return { key, sub, label: askedFor(w, me, x, d, sub), notes, hidden, total, sweets, block: askBlock(w, me, x, d, sub), verdict, tip, what: d.hint?.(w, me, x) ?? '', hours: inTalk(w, x) ? 0 : 1 };
}
const inTalk = (w: World, x: Person) => !!w.player.talk && !w.player.talk.done && w.player.talk.who === x.id;

/** Why it cannot be asked today at all. */
export function askBlock(w: World, me: Person, x: Person, d: AskDef, sub?: string): string | undefined {
  const t = w.player.talk;
  if (t && !t.done && t.who !== x.id) return 'You are in the middle of something.';
  if (isAway(w, me) || isAway(w, x)) return 'There is an ocean in the way.';
  if (!inTalk(w, x)) {
    const no = whyNotSit(w, me, x);
    if (no) return no;
    if (isJailed(w, x) !== isJailed(w, me)) return `Not through a wall. Sit down with ${him(x)} on visiting day.`;
    if (hoursLeft(w) < 1) return noHours(1);
  } else if (t?.matter) return `${He(x)} is waiting for an answer.`;
  if (d.private && inTalk(w, x) && t && !PLACES[t.place]?.private) return 'Not in front of other people.';
  const r = refusedAt(w, x, d, sub);
  if (r !== undefined && w.day - r < (d.again ?? 120)) return `${He(x)} has said no to that. Give it time.`;
  return d.block?.(w, me, x, sub);
}

/** Everything that could be asked of him now, for the list. */
export function askList(w: World, id: number): TalkMove[] {
  const me = meOf(w), x = P(w, id);
  if (!me || !isAlive(x)) return [];
  const out: TalkMove[] = [];
  for (const d of ASKS) {
    if (!d.fits(w, me, x)) continue;
    const subs = d.subs?.(w, me, x);
    if (subs && !subs.length) continue;
    const why = askBlock(w, me, x, d) ?? (subs?.length && subs.every((q) => q.off) ? subs[0].req ?? 'Not now.' : undefined);
    out.push({ key: d.key, label: d.label(w, me, x), hint: d.hint?.(w, me, x), subs, ...(why ? { req: why, off: true } : {}) });
  }
  return out;
}

// ---------------------------------------------------------------- asking

/** Ask it, with whatever has been put on the table. */
export function ask(c: Ctx, id: number, key: string, sub: string | undefined, on: string[]): { ok: boolean; text: string; yes?: boolean } {
  const { w } = c;
  const me = meOf(w), x = P(w, id), d = ASKS.find((q) => q.key === key);
  if (!me || !isAlive(x) || !d || !d.fits(w, me, x)) return { ok: false, text: 'Not possible.' };
  if (d.subs && !d.subs(w, me, x).some((q) => q.key === sub && !q.off)) return { ok: false, text: 'Not possible.' };
  const why = askBlock(w, me, x, d, sub);
  if (why) return { ok: false, text: why };
  const sh = askSheet(w, id, key, sub, on);
  if (!sh) return { ok: false, text: 'Not possible.' };
  const used = sh.sweets.filter((s) => on.includes(s.key) && !s.off);
  // two envelopes are one envelope
  const envelopes = used.filter((s) => s.key.startsWith('cash'));
  if (envelopes.length > 1) return { ok: false, text: 'One envelope at a time.' };
  const t = inTalk(w, x) ? w.player.talk : undefined;
  const what = askedFor(w, me, x, d, sub);
  if (!t) spendHours(w, 1);
  else { t.turn++; t.left--; }
  note(w, x, 'ask');
  if (t) spoke(t, `You ask ${him(x)} to ${what}.${used.length ? ` ${withIt(x, used)}` : ''}`);
  let said: string, text: string, yes = false;
  const words = (k: 'yes' | 'no') => (d.voice ? line(c, x, `${d.voice}_${k}`, d.names?.(w, me, x)) : '') || line(c, x, `ask_${k}`);
  if (sh.total >= 0) {
    yes = true;
    for (const s of used) spend(c, me, x, d, sub, s);
    said = words('yes');
    text = d.yes(c, me, x, sub);
    if (t) { hear(t, said); if (text) t.lines.push({ by: 'room', text }); got(t, text || `${first(x)} said yes.`); shift(t, -4, -4, 3); }
  } else {
    const never = sh.total < -62;
    note(w, x, `no:${d.key}${sub ? `:${sub}` : ''}`);
    // the ones that leave a mark leave it whether they worked or not
    for (const s of used) if (s.key === 'threat' || s.key.startsWith('secret')) spend(c, me, x, d, sub, s);
    const near = sh.total >= -HAGGLES ? price(w, me, x, d, sub, -sh.total, on) : undefined;
    said = never || near ? line(c, x, never ? 'ask_never' : 'ask_price') : words('no');
    text = near ?? d.no?.(c, me, x, sub) ?? whyNot(x, sh.notes);
    // he has named his price: it is still open, and the asking does not count against you until you have heard the end of it
    if (near) { unnote(w, x, `no:${d.key}${sub ? `:${sub}` : ''}`); unnote(w, x, 'ask'); }
    if (never) remember(w, x.id, me.id, { kind: 'slight', act: 'nerve_to_ask', w: 5 });
    if (t) { hear(t, said); if (text) t.lines.push({ by: 'room', text }); if (!near) shift(t, never ? 14 : 4, never ? 18 : 3, -4); }
  }
  if (t) after(c, me, x, t);
  else chron(w, { kind: 'action', text: `You asked ${nm(x)} to ${what}. ${yes ? text : `${He(x)} said no.`}`, people: [me.id, x.id], houses: [me.houseId], weight: 1, public: false });
  return { ok: true, yes, text: t ? '' : `“${said}” ${text}`.trim() };
}
const lower = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);
/** What is being asked, to follow "You asked him to". */
export const askedFor = (w: World, me: Person, x: Person, d: AskDef, sub?: string) => (sub !== undefined && d.asked ? d.asked(w, me, x, sub) : lower(d.label(w, me, x)));
/** What was put on the table with it. */
function withIt(x: Person, used: Sweet[]): string {
  const k = used.map((s) => s.key);
  const out: string[] = [];
  if (k.some((q) => q.startsWith('cash'))) out.push('There is an envelope under your hand, and then it is under ' + his(x) + '.');
  if (k.some((q) => q.startsWith('debt'))) out.push(`You mention what ${he(x)} owes you, once, and look at something else.`);
  if (k.includes('word')) out.push(`You give ${him(x)} your word on the other thing.`);
  if (k.some((q) => q.startsWith('secret'))) out.push(`You say one name, and one date, and watch ${him(x)} work out how you got them.`);
  if (k.includes('threat')) out.push('You say it quietly, and you do not say it twice.');
  return out.join(' ');
}

/** The heaviest reason against, said plainly. */
function whyNot(x: Person, notes: Note[]): string { const n = notes.filter((q) => q.n < 0 && !q.text.startsWith('It is') && !q.text.startsWith('You are asking'))[0]; return n ? `${n.text}. That was most of it.` : `It was more than ${he(x)} would do for you.`; }
/** What would turn it: he names it himself, when he is near enough to yes to be bought. */
function price(w: World, me: Person, x: Person, d: AskDef, sub: string | undefined, short: number, on: string[]): string | undefined {
  const left = sweetsFor(w, me, x, d, sub).filter((s) => !on.includes(s.key) && s.key !== 'threat' && !s.key.startsWith('secret') && s.n >= short);
  const s = left.sort((a, b) => a.n - b.n)[0];
  if (!s) return undefined;
  return s.key === 'word' ? `${He(x)} would do it for your word on the other thing: ${x.want ? WANTS[x.want.kind]?.what(w, x, x.want) : ''}.` : s.key.startsWith('debt') ? `${He(x)} would do it, and call it square between you.` : `${He(x)} would do it for ${s.label.split(', ')[1] ?? 'money'}.`;
}
function spend(c: Ctx, me: Person, x: Person, d: AskDef, sub: string | undefined, s: Sweet) {
  const { w } = c;
  if (s.key.startsWith('cash')) {
    const v = round((d.cash?.(w, me, x, sub) ?? 0) * (s.key === 'cash1' ? 0.5 : s.key === 'cash2' ? 1 : 2.2));
    me.wealth -= v; x.wealth += v;
    (w.ledger ??= []).push({ day: w.day, line: `an envelope for ${nm(x)}`, amount: -v });
  } else if (s.key.startsWith('debt:')) { const f = w.favours.find((q: Favour) => q.id === Number(s.key.slice(5))); if (f && f.status === 'open') settleFavour(c, f, true, x, me); }
  else if (s.key === 'word') {
    const days = roadTo(w, me, x)?.days;
    if (days) promiseWant(c, me, x, days);
  } else if (s.key.startsWith('secret:')) { remember(w, x.id, me.id, { kind: 'wound', act: 'blackmailed', w: 15 }); remember(w, x.id, me.id, { kind: 'dread', act: 'blackmailed', w: 12 }); }
  else if (s.key === 'threat') { remember(w, x.id, me.id, { kind: 'dread', act: 'threatened', w: 11 }); remember(w, x.id, me.id, { kind: 'wound', act: 'threatened', w: 8 }); me.rep.menace = Math.min(100, me.rep.menace + 1); }
}

// ---------------------------------------------------------------- what can be asked

const same = (me: Person, x: Person) => me.outfitId !== null && me.outfitId === x.outfitId;
/** Whose good opinion the player needs next: his capo while he is an associate, the boss after that. */
const ear = (w: World, me: Person) => (me.rank === 'associate' && me.capo !== undefined ? P(w, me.capo) : bossOf(w, me));
const bossOf = (w: World, p: Person) => P(w, outfitFor(w, p)?.boss);
const who = (w: World, s?: string) => { const p = P(w, s === undefined ? undefined : Number(s)); return isAlive(p) ? p : undefined; };
const own = (w: World, me: Person): Person[] => { const o = outfitFor(w, me); return o ? members(w, o).filter((q) => q.id !== me.id && (q.capo === me.id || isOwn(w, q))) : []; };

const LIST: AskDef[] = [
  {
    key: 'speak', again: 200,
    label: (w, me) => `Put in a good word with ${nm(ear(w, me))}`,
    hint: (_w, _m, x) => `${He(x)} is listened to. What ${he(x)} says about you is what will be thought.`,
    fits: (w, me, x) => { const b = ear(w, me); return same(me, x) && isMade(x) && isAlive(b) && b.id !== x.id && b.id !== me.id; },
    size: () => 15,
    notes: (w, me, x) => { const b = ear(w, me), n = b ? loyalty(w, b.id, x.id) : 0; return [{ n: n < 6 ? -8 : 0, text: `${He(x)} is not in favour with ${first(b)} just now` }, { n: Math.min(12, me.standing * 0.25), text: 'There is something to say about you' }]; },
    cash: (w) => 45 * infl(w),
    yes: (c, me, x) => {
      const { w } = c, b = ear(w, me);
      if (!b) return '';
      const n = 6 + x.standing / 7 + Math.max(0, loyalty(w, b.id, x.id)) * 0.12;
      remember(w, b.id, me.id, { kind: 'esteem', act: 'spoken_for', w: n, victim: x.id });
      me.standing = Math.min(100, me.standing + 2);
      return `${first(x)} had a word with ${nm(b)}. You could tell which day it was, because ${first(b)} looked at you for a second longer than usual.`;
    },
  },
  {
    key: 'sponsor', again: 300,
    label: (_w, _m, x) => `Put ${his(x)} name up for you when they make the next one`,
    hint: (w, me, x) => { const o = outfitFor(w, me), m = o ? missing(madeChecks(w, o, me)) : []; return `${He(x)} would be answering for you.${m.length ? ` You would still be short of ${m.join(', ')}.` : ''}`; },
    fits: (w, me, x) => me.rank === 'associate' && same(me, x) && isMade(x) && me.sponsor !== x.id && !!outfitFor(w, me),
    size: () => 34,
    notes: (w, me, x) => [{ n: proved(me) ? 12 : -14, text: proved(me) ? 'They can point to something you have done' : 'Nobody can point to anything you have done' }, { n: Math.min(16, me.standing * 0.5) - 4, text: me.standing >= 8 ? 'The street has heard of you' : 'The street has not heard of you' }, { n: me.sponsor !== undefined && isAlive(P(w, me.sponsor)) ? -6 : 0, text: `You are ${first(P(w, me.sponsor))}'s already` }, { n: has(x, 'oldschool') ? 4 : 0, text: `${He(x)} thinks it is how things should be done` }],
    yes: (c, me, x) => { const { w } = c; me.sponsor = x.id; remember(w, me.id, x.id, { kind: 'debt', act: 'put_name_up', w: 14 }); remember(w, x.id, me.id, { kind: 'bond', act: 'put_name_up', w: 6 }); return `${nm(x)} will put ${his(x)} name up for you. If you turn out badly, it turns out badly for ${him(x)}.`; },
  },
  {
    key: 'back', again: 240, private: true,
    label: () => 'Stand behind you when a seat opens', hint: (_w, _m, x) => `${Cap(his(x))} word, for two years. When a crew or a chair comes empty, ${he(x)} says your name.`,
    fits: (w, me, x) => same(me, x) && isMade(me) && isMade(x) && me.rank !== 'boss' && bossOf(w, me)?.id !== x.id && !wordOn(w, x.id, 'back', { to: me.id }),
    size: () => 30,
    notes: (w, me, x) => {
      const rival = x.ambition.kind === 'chair' || x.want?.kind === 'crew' || x.want?.kind === 'chair';
      const above = rankValue(x.rank) >= rankValue(me.rank);
      return [{ n: rival && above ? -26 : 0, text: `${He(x)} would like it to be ${x.sex === 'm' ? 'himself' : 'herself'}`, hide: true }, { n: (me.standing - 34) * 0.4, text: me.standing >= 34 ? 'You look like a man who will get it' : 'You do not look like getting it' }, { n: crewMates(w, me, x) ? 6 : 0, text: 'You have worked the same streets' }];
    },
    cash: (w, _m, x) => (60 + x.standing * 3) * infl(w),
    yes: (c, me, x) => { giveWord(c, { by: x.id, to: me.id, what: 'back', days: 730 }); return `${nm(x)} gave you ${his(x)} word. When a seat opens, ${he(x)} will say your name first.`; },
  },
  {
    key: 'leave', again: 200,
    label: () => 'Leave somebody alone, for your sake',
    asked: (w, me, _x, sub) => { const y = who(w, sub); return y && y.id !== me.id ? `leave ${nm(y)} alone, for your sake` : 'let the thing between you lie'; },
    hint: (_w, _m, x) => `${Cap(his(x))} word, for three years.`,
    fits: () => true,
    subs: (w, me, x) => {
      const ids = new Set<number>([me.id, ...closeKin(w, me).map((q) => q.id), ...(me.friends ?? []), ...own(w, me).map((q) => q.id)]);
      return [...ids].map((id) => w.people[id]).filter((q) => isAlive(q) && q.id !== x.id && q.houseId !== x.houseId && hatred(w, x.id, q.id) >= 9 && !wordOn(w, x.id, 'leave', { who: q.id })).sort((a, b) => hatred(w, x.id, b.id) - hatred(w, x.id, a.id)).slice(0, 6)
        .map((q) => ({ key: String(q.id), label: q.id === me.id ? 'You' : nm(q), hint: q.id === me.id ? undefined : kinLabel(w, me, q) ? `Your ${kinLabel(w, me, q)}` : undefined }));
    },
    size: (w, _m, x, sub) => 16 + (sub ? hatred(w, x.id, Number(sub)) * 0.55 : 0),
    notes: (w, _m, x, sub) => { const s = sub ? w.schemes.find((q) => !q.done && q.owner === x.id && q.target === Number(sub)) : undefined; return [{ n: has(x, 'forgiving') ? 12 : has(x, 'vindictive') ? -18 : 0, text: has(x, 'forgiving') ? `${He(x)} is a forgiving ${x.sex === 'm' ? 'man' : 'woman'}` : `${He(x)} does not let things go` }, { n: s ? -12 : 0, text: `${He(x)} has gone further with it than you know`, hide: true }, { n: x.vendetta?.target === Number(sub) ? -30 : 0, text: `${He(x)} has sworn it` }]; },
    cash: (w) => 120 * infl(w),
    yes: (c, me, x, sub) => {
      const { w } = c, y = who(w, sub);
      if (!y) return '';
      giveWord(c, { by: x.id, to: me.id, what: 'leave', days: 1095, who: y.id });
      const s = w.schemes.find((q) => !q.done && q.owner === x.id && q.target === y.id);
      if (s) s.done = true;
      return y.id === me.id ? `${nm(x)} gave you ${his(x)} word that ${he(x)} would let it lie.${s ? ` ${He(x)} looked relieved, or tired.` : ''}` : `${nm(x)} gave you ${his(x)} word that ${he(x)} would leave ${nm(y)} alone, because it was you who asked.`;
    },
  },
  {
    key: 'calloff', again: 200,
    label: (_w, _m, x) => `Call one of ${his(x)} people off you`,
    asked: (w, _m, _x, sub) => `call ${nm(who(w, sub))} off you`,
    hint: (_w, _m, x) => `${He(x)} has the rank to say it, and they have to hear it.`,
    fits: (w, me, x) => { const o = outfitFor(w, x); return !!o && x.houseId !== me.houseId && (o.boss === x.id || x.rank === 'capo' || x.rank === 'underboss'); },
    subs: (w, me, x) => { const o = outfitFor(w, x); return !o ? [] : members(w, o).filter((q) => q.id !== x.id && q.id !== me.id && (o.boss === x.id || x.rank === 'underboss' || q.capo === x.id) && rankValue(q.rank) < rankValue(x.rank) && (hatred(w, q.id, me.id) >= 18 || !!me.rivals?.includes(q.id)) && !wordOn(w, q.id, 'leave', { who: me.id })).sort((a, b) => hatred(w, b.id, me.id) - hatred(w, a.id, me.id)).slice(0, 5).map((q) => ({ key: String(q.id), label: nm(q) })); },
    size: () => 24,
    notes: (w, me, x, sub) => { const y = who(w, sub); return y ? [{ n: -loyalty(w, x.id, y.id) * 0.25, text: `${He(x)} is close to ${first(y)}` }, { n: same(me, x) ? 8 : -6, text: same(me, x) ? 'It is bad for the outfit' : 'It is none of their affair' }] : []; },
    cash: (w) => 90 * infl(w),
    yes: (c, me, x, sub) => { const { w } = c, y = who(w, sub); if (!y) return ''; giveWord(c, { by: y.id, to: me.id, what: 'leave', days: 900, who: me.id }); const s = plotOn(w, y, me); if (s) s.done = true; remember(w, y.id, x.id, { kind: 'slight', act: 'called_me_off', w: 6 }); return `${nm(x)} sent for ${nm(y)}, and it took four minutes. ${first(y)} is to leave you alone. ${He(y)} did not like being told.`; },
  },
  {
    key: 'for_him', again: 200,
    label: () => 'Do something for somebody else',
    asked: (w, _m, _x, sub) => { const y = who(w, sub), q = y?.want; return y && q ? `do something for ${nm(y)}, who wants ${WANTS[q.kind]?.what(w, y, q) ?? 'something'}` : 'do something for somebody'; },
    hint: (_w, _m, x) => `You know what they want, and it is ${his(x)} to give.`,
    fits: (w, me, x) => forWhom(w, me, x).length > 0,
    subs: (w, me, x) => forWhom(w, me, x).map((y) => { const q = y.want!, d = WANTS[q.kind]; const bar = d.bar?.(w, x, y, q); return { key: String(y.id), label: `${nm(y)}: ${d.what(w, y, q)}`, ...(bar ? { off: true, req: bar } : {}) }; }),
    size: (w, _m, _x, sub) => { const y = who(w, sub), q = y?.want, d = q ? WANTS[q.kind] : undefined; return y && q && d ? d.weighs?.(w, y, q) ?? d.size ?? 28 : 28; },
    block: (w, _m, x, sub) => { const y = who(w, sub), q = y?.want; return y && q ? WANTS[q.kind]?.bar?.(w, x, y, q) : undefined; },
    notes: (w, me, x, sub) => {
      const y = who(w, sub), q = y?.want;
      if (!y || !q) return [];
      const out: Note[] = [{ n: Math.max(-26, Math.min(22, loyalty(w, x.id, y.id) * 0.4)), text: loyalty(w, x.id, y.id) >= 0 ? `${He(x)} thinks well of ${first(y)}` : `${He(x)} has no use for ${first(y)}` }, { n: -hatred(w, x.id, y.id) * 0.5, text: `There is something between ${him(x)} and ${first(y)}` }];
      if (q.kind === 'button' || q.kind === 'crew') out.push({ n: Math.max(-22, Math.min(20, (y.standing - (q.kind === 'crew' ? 40 : 16)) * 0.8)), text: y.standing >= (q.kind === 'crew' ? 40 : 16) ? `${first(y)} has earned it` : `${first(y)} has not earned it yet` });
      if (q.kind === 'button') { const n = y.joined === undefined ? 2 : (w.day - y.joined) / YEAR; out.push({ n: n < 2 ? -14 : 0, text: `${first(y)} has not been around long enough` }); }
      if (q.kind === 'place') out.push({ n: (skill(y, 'acumen') - 9) * 1.6, text: skill(y, 'acumen') >= 9 ? `${first(y)} can count` : `${first(y)} cannot count` });
      if ((q.kind === 'button' || q.kind === 'crew' || q.kind === 'seat') && !isMade(me)) out.push({ n: -34, text: 'You are not made yourself' });
      const proof = proofOf(w, y, q);
      if (proof) out.push(proof);
      if (q.kind === 'rid') out.push({ n: has(x, 'forgiving') ? 12 : has(x, 'vindictive') ? -18 : 0, text: has(x, 'forgiving') ? `${He(x)} never liked having it` : `${He(x)} does not let things go` });
      return out;
    },
    cash: (w, _m, _x, sub) => { const y = who(w, sub), q = y?.want; return q && q.kind !== 'rid' ? (WANTS[q.kind]?.size ?? 28) * 5 * infl(w) : undefined; },
    yes: (c, _m, x, sub) => {
      const { w } = c, y = who(w, sub), q = y?.want, d = q ? WANTS[q.kind] : undefined;
      if (!y || !q || !d?.give) return '';
      helpWant(w, y);
      const s = d.give(c, x, y, q), over = q.kind === 'over';
      const me = meOf(w);
      // he came over on the player's word, so he comes to the player
      const yours = over && !!me && y.outfitId === me.outfitId && (me.rank === 'capo' || (me.rank === 'soldier' && y.rank === 'associate' && roomForOwn(w)));
      if (yours) { y.capo = undefined; joinYou(w, y); }
      if (me) tendWant(c, y, me);
      return yours ? `${s} ${He(y)} is with you.` : s;
    },
  },
  {
    key: 'place', again: 240,
    label: () => 'Let you have a place to run',
    asked: (w, _m, _x, sub) => `let you have ${placeOf(w, Number(sub))?.name ?? 'a place'} to run`,
    hint: () => 'Whoever settles who runs it has to be asked. Whoever runs it now will hear about it.',
    fits: (w, me, x) => same(me, x) && x.houseId !== me.houseId && me.rank !== 'boss' && placesOf(w, me, x).length > 0,
    subs: (w, me, x) => placesOf(w, me, x).map((v) => { const m = P(w, v.manager); return { key: String(v.id), label: `${Cap(v.name)}, ${v.street}`, hint: isAlive(m) ? `${nm(m)} runs it. ${v.earned ? `${cash$(v.earned)} a month.` : ''}` : 'Nobody is minding it.' }; }),
    size: (w, _m, _x, sub) => { const v = placeOf(w, Number(sub)); return v ? 24 + (v.tier - 1) * 8 + (isAlive(P(w, v.manager)) ? 8 : 0) : 28; },
    notes: (w, me, x, sub) => { const v = placeOf(w, Number(sub)), m = P(w, v?.manager), n = w.venues.filter((q) => q.manager === me.id).length; return [{ n: (skill(me, 'acumen') - 9) * 1.7, text: skill(me, 'acumen') >= 9 ? 'You can count' : 'You are not known for counting' }, { n: -9 * n, text: 'You have a place already' }, { n: isAlive(m) ? -loyalty(w, x.id, m.id) * 0.2 : 0, text: `${He(x)} is content with ${first(m)}` }]; },
    cash: (w, _m, _x, sub) => { const v = placeOf(w, Number(sub)); return ((v?.earned ?? 120) * 1.2 + 60) * (v?.earned ? 1 : infl(w)); },
    yes: (c, me, x, sub) => {
      const { w } = c, v = placeOf(w, Number(sub));
      if (!v) return '';
      const m = P(w, v.manager);
      v.manager = me.id; v.partner = undefined;
      remember(w, me.id, x.id, { kind: 'debt', act: 'given_place', w: 12 });
      if (isAlive(m) && m.id !== me.id) remember(w, m.id, me.id, { kind: 'slight', act: 'took_venue', w: 11 });
      return `${Cap(v.name)} is yours to run.${isAlive(m) && m.id !== me.id ? ` ${first(m)} left the keys with the barman, and a message with the keys.` : ''}`;
    },
  },
  {
    key: 'man', again: 240,
    label: (_w, _m, x) => `Let you have one of ${his(x)} men`,
    asked: (w, _m, _x, sub) => `let you have ${nm(who(w, sub))}`,
    hint: () => 'He would answer to you from then on.',
    fits: (w, me, x) => same(me, x) && me.rank === 'capo' && (x.rank === 'capo' || bossOf(w, me)?.id === x.id),
    subs: (w, me, x) => { const o = outfitFor(w, me); return !o ? [] : members(w, o).filter((q) => q.id !== me.id && q.capo !== undefined && q.capo !== me.id && (x.rank === 'capo' ? q.capo === x.id : q.capo !== undefined) && (q.rank === 'soldier' || q.rank === 'associate')).sort((a, b) => loyalty(w, b.id, me.id) - loyalty(w, a.id, me.id)).slice(0, 7).map((q) => ({ key: String(q.id), label: nm(q), hint: `${Cap(q.rank)}, with ${nm(P(w, q.capo))}` })); },
    size: (w, _m, _x, sub) => 20 + (who(w, sub)?.standing ?? 20) * 0.35,
    notes: (w, me, x, sub) => { const y = who(w, sub); return y ? [{ n: Math.min(16, loyalty(w, y.id, me.id) * 0.3), text: `${first(y)} would come gladly` }, { n: -Math.max(0, loyalty(w, x.id, y.id)) * 0.25, text: `${He(x)} would miss ${him(y)}` }, { n: crewMen(w, me.id).length < 5 ? 7 : 0, text: 'You are short of men' }] : []; },
    cash: (w) => 150 * infl(w),
    yes: (c, me, _x, sub) => { const { w } = c, y = who(w, sub); if (!y) return ''; y.capo = me.id; y.sponsor = undefined; y.pledge = undefined; bumpGen(w); return `${nm(y)} is in your crew now. ${He(y)} was at your table by the evening, and ${he(y)} had brought ${his(y)} own cup.`; },
  },
  {
    key: 'over', again: 300, private: true, voice: 'work',
    label: (w, _m, x) => `Come and work for you, and leave ${outfitFor(w, x)?.name ?? `${his(x)} people`}`, hint: (_w, _m, x) => `If ${he(x)} says yes, the people ${he(x)} leaves will not forget it, and will not forget you.`,
    fits: (w, me, x) => { const o = outfitFor(w, x); return !!o && isMade(me) && me.outfitId !== null && o.id !== me.outfitId && (x.rank === 'associate' || x.rank === 'soldier') && !isLawman(w, x); },
    size: (_w, _m, x) => (x.rank === 'soldier' ? 62 : 44),
    notes: (w, _m, x) => { const b = bossOf(w, x), k = P(w, x.capo); return [{ n: b ? -Math.max(-40, Math.min(40, loyalty(w, x.id, b.id) * 0.5)) : 0, text: b && loyalty(w, x.id, b.id) >= 0 ? `${He(x)} is loyal to ${nm(b)}` : `${He(x)} has no love for ${b ? nm(b) : 'his boss'}` }, { n: k && hatred(w, x.id, k.id) > 6 ? Math.min(26, hatred(w, x.id, k.id) * 0.7) : 0, text: `${He(x)} cannot stand ${his(x)} capo`, hide: true }, { n: x.want?.kind === 'over' ? 34 : 0, text: `${He(x)} wants to be somewhere else`, hide: true }, { n: has(x, 'oldschool') ? -16 : has(x, 'modern') ? 5 : 0, text: has(x, 'oldschool') ? `${He(x)} thinks a ${x.sex === 'm' ? 'man' : 'woman'} dies where ${he(x)} swore` : `${He(x)} does not believe in oaths` }]; },
    cash: (w, _m, x) => (260 + x.standing * 8) * infl(w),
    yes: (c, me, x) => { crossOver(c, x, me); return `${nm(x)} is with you now. ${He(x)} came at night, with one suitcase, and slept in ${his(x)} shoes.`; },
    no: (c, me, x) => { const b = bossOf(c.w, x); if (isAlive(b) && loyalty(c.w, x.id, b.id) > 12) { remember(c.w, b.id, me.id, { kind: 'slight', act: 'tried_to_turn', w: 14, victim: x.id }); return `${He(x)} said no, and ${he(x)} told ${nm(b)} what ${he(x)} had said no to.`; } },
  },
  {
    key: 'hush', again: 300,
    label: (_w, _m, x) => `Keep what ${he(x)} knows to ${x.sex === 'm' ? 'himself' : 'herself'}`, hint: (w, _m, x) => { const k = knowsView(ctxOf(w), x); return k ? `${He(x)} knows about ${k.list}. ${Cap(he(x))} ${k.word}.` : undefined; },
    fits: (w, _m, x) => { const k = knowsView(ctxOf(w), x); return !!k && (x.hush?.until ?? 0) <= w.day; },
    size: () => 16, cash: (w, _m, x) => hushPrice(w, x),
    notes: (_w, _m, x) => [{ n: has(x, 'oldschool') ? 14 : 0, text: `${He(x)} would sooner bite ${his(x)} tongue off` }, { n: has(x, 'drinker') ? -6 : 0, text: `${He(x)} talks when ${he(x)} drinks` }],
    yes: (c, _m, x) => { hush(c.w, x, 15, 420); return `${first(x)} knows nothing, saw nothing, and has forgotten your name. It should hold for a year or so.`; },
  },
  {
    key: 'intro', again: 120,
    label: () => 'Introduce you to somebody',
    asked: (w, _m, _x, sub) => `introduce you to ${nm(who(w, sub))}`,
    hint: () => 'A name opens a door that a knock does not.',
    fits: (w, me, x) => x.houseId !== me.houseId || x.outfitId !== me.outfitId,
    subs: (w, me, x) => [...(ensureIndex(w).relsBy.get(x.id) ?? [])].map((id) => w.people[id]).filter((q) => isAlive(q) && q.id !== me.id && q.houseId !== me.houseId && q.tier === 'full' && age(w, q) >= 20 && !getRel(w, q.id, me.id) && !isInside(w, q) && feel(w, x.id, q.id).affection >= 10 && (q.standing >= 26 || isLawman(w, q) || q.rank === 'capo' || q.rank === 'boss'))
      .sort((a, b) => b.standing - a.standing || a.id - b.id).slice(0, 6).map((q) => ({ key: String(q.id), label: nm(q), hint: isLawman(w, q) ? Cap(q.role) : q.outfitId !== null ? `${Cap(q.rank)}, ${outfitFor(w, q)?.name ?? ''}` : Cap(q.role) })),
    size: (w, _m, _x, sub) => 12 + (who(w, sub)?.standing ?? 20) * 0.16,
    cash: (w) => 30 * infl(w),
    yes: (c, me, x, sub) => { const { w } = c, y = who(w, sub); if (!y) return ''; rel(w, y.id, me.id); rel(w, me.id, y.id); remember(w, y.id, me.id, { kind: 'bond', act: 'introduced', w: 9, victim: x.id }); remember(w, me.id, y.id, { kind: 'bond', act: 'introduced', w: 4, victim: x.id }); toldOf(w, y.id); return `${first(x)} had the two of you to the same table and found something to do in the kitchen. ${nm(y)} knows your name now, and who it came from.`; },
  },
  {
    key: 'loan', again: 200,
    label: () => 'Lend you some money',
    asked: (_w, _m, _x, sub) => `lend you ${cash$(Number(sub ?? 0))}`,
    hint: (_w, _m, x) => `Your word that ${he(x)} has it back in ten months.`,
    fits: (w, me, x) => x.wealth >= 60 * infl(w) && !wordOn(w, me.id, 'money', { to: x.id }) && !isLawman(w, x),
    subs: (w, _m, x) => [0.08, 0.2, 0.4].map((k) => round(Math.min(x.wealth * k, 1500 * infl(w)))).filter((n, i, a) => n >= 10 && a.indexOf(n) === i).map((n) => ({ key: String(n), label: cash$(n) })),
    size: (_w, _m, x, sub) => 12 + (Number(sub ?? 0) / Math.max(1, x.wealth)) * 70,
    notes: (w, me, x) => [{ n: me.wealth < 30 * infl(w) ? -6 : 0, text: 'You have nothing to pay it back with' }, { n: wordsBetween(w, me.id, x.id).some((q) => q.by === me.id && q.what === 'money' && q.end === 'kept') ? 14 : 0, text: 'You paid back the last one' }],
    yes: (c, me, x, sub) => { const { w } = c, n = Number(sub ?? 0); x.wealth -= n; me.wealth += n; (w.ledger ??= []).push({ day: w.day, line: `borrowed from ${nm(x)}`, amount: n }); giveWord(c, { by: me.id, to: x.id, what: 'money', days: 300, amount: n }); return `${nm(x)} counted out ${cash$(n)}, and then counted it again into your hand. You have ten months.`; },
  },
];
const crewMates = (w: World, a: Person, b: Person) => a.capo !== undefined && a.capo === b.capo;
/** People the player knows are after something this man could give. */
function forWhom(w: World, me: Person, x: Person): Person[] {
  const out: Person[] = [];
  for (const id of Object.keys(w.player.wants ?? {})) {
    const y = P(w, Number(id));
    if (!isAlive(y) || y.id === x.id || !y.want || !knowsWant(w, y) || !WANTS[y.want.kind]?.give) continue;
    if (giversOf(w, y, y.want).some((g) => g.id === x.id)) out.push(y);
  }
  void me;
  return out.slice(0, 6);
}
/** Places whose keeper this man could change: the weakly minded first. */
function placesOf(w: World, me: Person, x: Person) {
  const o = outfitFor(w, me);
  if (!o) return [];
  return w.venues.filter((v) => v.owner === o.id && v.racket && v.manager !== me.id && v.manager !== x.id && (v.closedUntil ?? 0) <= w.day && settlers(w, v).includes(x.id) && !(isAlive(P(w, v.manager)) && (P(w, v.manager)!.id === o.boss || (rankValue(P(w, v.manager)!.rank) > rankValue(me.rank)))))
    .sort((a, b) => Number(isAlive(P(w, a.manager))) - Number(isAlive(P(w, b.manager))) || Number(b.hood === me.hood) - Number(a.hood === me.hood) || (b.earned ?? 0) - (a.earned ?? 0)).slice(0, 5);
}
registerAsks(LIST);

/** Across the table, it is one more thing to say; the page opens the sheet for it (Talk.tsx) and the asking comes back through `ask`. */
registerTopics([{
  key: 'ask', tone: 'biz', again: true, label: (_w, _m, x) => `Ask ${him(x)} for something`, hint: (_w, _m, x) => `You will see what ${he(x)} weighs, and what might tip it.`,
  weight: (w, _m, x, t) => (askList(w, x.id).some((q) => !q.off) ? 1.7 + Math.min(1, t.warm / 30) : 0),
  run: () => { /* the sheet does it */ },
}]);
