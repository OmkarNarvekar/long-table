// A man's word. A promise made across a table has a name on each end and a day on it, and somebody is counting. Kept, it
// is worth more than money; broken, it is told in every kitchen on the street. The player's own promises are here, and
// the ones made to him. What can be promised is a list (WORDS in kit.ts), so other systems may add their own kinds and,
// if they know better than the calendar, call `endWord` themselves.
import type { Person, Want, Word, World } from '../types';
import { fmtMonth } from '../calendar';
import { chron, feel, hatred, isAlive, isJailed, nid, P, remember, type Ctx } from '../world';
import { first, he, him, his, nm } from '../text';
import { registerWords, WANTS, WORDS, type WordDef } from './kit';

/** What kinds of memory mean that somebody was hurt. */
const HURT = new Set(['wound', 'humiliation', 'betrayal']);

export const openWords = (w: World): Word[] => (w.words ?? []).filter((x) => x.done === undefined);
/** Is there a promise like this standing? */
export function wordOn(w: World, by: number, what: string, o: { to?: number; who?: number } = {}): Word | undefined {
  return (w.words ?? []).find((x) => x.done === undefined && x.by === by && x.what === what && (o.to === undefined || x.to === o.to) && (o.who === undefined || x.who === o.who));
}
/** Promises between two people, newest first; the ones that are over stay for ten years. */
export function wordsBetween(w: World, a: number, b: number): Word[] {
  return (w.words ?? []).filter((x) => (x.by === a && x.to === b) || (x.by === b && x.to === a)).sort((x, y) => y.day - x.day);
}

export interface Give { by: number; to: number; what: string; days: number; want?: string; since?: number; who?: number; amount?: number; ref?: number; n?: number }
export function giveWord(c: Ctx, g: Give): Word {
  const { w } = c;
  const old = wordOn(w, g.by, g.what, { to: g.to, who: g.who });
  // the same promise again only moves the day
  if (old && old.want === g.want) { old.due = Math.max(old.due, w.day + g.days); old.warned = false; return old; }
  const x: Word = { id: nid(w), by: g.by, to: g.to, what: g.what, day: w.day, due: w.day + g.days, want: g.want, since: g.since, who: g.who, amount: g.amount, ref: g.ref, ...(g.n !== undefined ? { n: g.n } : {}) };
  w.words = [...(w.words ?? []), x];
  if (w.words.length > 80) w.words = w.words.filter((y) => y.done === undefined || w.day - y.done < 10 * 365).slice(-80);
  return x;
}

/** How a promise reads on its own: "to see him made". */
export const wordText = (w: World, x: Word) => WORDS[x.what]?.text(w, x) ?? 'something';
/** The line for a page or a list. */
export function wordLine(w: World, x: Word): string {
  const you = w.player.charId;
  const o = P(w, x.by === you ? x.to : x.by);
  if (!o) return '';
  const t = wordText(w, x), when = fmtMonth(x.due);
  const lead = x.by === you ? `You gave ${first(o)} your word ${t}` : `${first(o)} gave you ${his(o)} word ${t}`;
  if (x.end === 'kept') return `${lead}, and ${x.by === you ? 'you' : he(o)} kept it.`;
  if (x.end === 'broken') return `${lead}, and ${x.by === you ? 'you' : he(o)} did not keep it.`;
  if (x.end === 'void') return `${lead}. Nobody holds ${x.by === you ? 'you' : him(o)} to it now.`;
  return WORDS[x.what]?.kept ? `${lead} by ${when}.` : `${lead}. It holds until ${when}.`;
}

/** How badly a broken word of this kind is taken. */
const heavy = (x: Word) => WORDS[x.what]?.size ?? 2;

/** It is over: kept, broken, or nobody's fault. Everything a promise leaves behind is written here. */
export function endWord(c: Ctx, x: Word, end: 'kept' | 'broken' | 'void') {
  const { w } = c;
  if (x.done !== undefined) return;
  x.done = w.day; x.end = end;
  const by = P(w, x.by), to = P(w, x.to);
  if (!isAlive(by) || !isAlive(to) || end === 'void') return;
  const n = heavy(x), you = w.player.charId;
  const honour = (p: Person, d: number) => { p.rep.honour = Math.max(-100, Math.min(100, p.rep.honour + d)); };
  if (end === 'kept') {
    remember(w, to.id, by.id, { kind: 'bond', act: 'kept_word', w: 5 + 4 * n });
    honour(by, n);
    WORDS[x.what]?.onKept?.(c, x);
    if (by.id === you && n >= 2) chron(w, { kind: 'life', text: `You had given ${nm(to)} your word ${wordText(w, x)}, and you kept it.`, people: [by.id, to.id], houses: [by.houseId], weight: 1, public: false });
    return;
  }
  remember(w, to.id, by.id, { kind: 'betrayal', act: 'broke_word', w: 7 + 5 * n });
  honour(by, -3 * n);
  WORDS[x.what]?.onBroken?.(c, x);
  // a broken word is told: the two or three people closest to the man it was given to think less of whoever gave it
  let told = 0;
  for (const id of w.idx?.relsBy.get(to.id) ?? []) {
    if (told >= 3) break;
    const q = w.people[id];
    if (id === by.id || !isAlive(q) || q.tier !== 'full' || feel(w, id, to.id).affection < 20) continue;
    remember(w, id, by.id, { kind: 'slight', act: 'broke_word_to_kin', w: 2 + 2 * n, victim: to.id });
    told++;
  }
  chron(w, { kind: 'life', text: `${by.id === you ? 'You' : nm(by)} gave ${to.id === you ? 'you' : nm(to)} ${by.id === you ? 'your' : his(by)} word ${wordText(w, x)}. The day came and went.`, people: [by.id, to.id], houses: [by.houseId, to.houseId], weight: n >= 2 ? 2 : 1, public: false });
}

/** Hooks the letters bind (letters.ts), so this file stays at the bottom of the pile. */
export const wordHooks: { due?: (c: Ctx, x: Word) => void; broken?: (c: Ctx, x: Word) => void; kept?: (c: Ctx, x: Word) => void } = {};

/** Has something been done to him by this person since that day? */
export function hurtSince(w: World, victim: number, by: number, day: number): boolean {
  return (w.idx?.rm.get(victim)?.get(by)?.mems ?? []).some((m) => m.day > day && HURT.has(m.kind) && m.inherited === undefined);
}

/** Once a month: what has been kept, what has been broken, and whose day is nearly here. */
export function wordsMonthly(c: Ctx) {
  const { w } = c, you = w.player.charId;
  for (const x of openWords(w)) {
    const d = WORDS[x.what], by = P(w, x.by), to = P(w, x.to);
    if (!d || !isAlive(by) || !isAlive(to)) { endWord(c, x, 'void'); continue; }
    if (d.broken?.(w, x)) { endWord(c, x, 'broken'); wordHooks.broken?.(c, x); continue; }
    if (d.kept?.(w, x)) { endWord(c, x, 'kept'); wordHooks.kept?.(c, x); continue; }
    if (d.void?.(w, x)) { endWord(c, x, 'void'); continue; }
    if (w.day >= x.due) {
      // a word that is only broken by an act has been kept when its time is up, unless nothing ever called on it
      if (!d.kept) { endWord(c, x, d.lapses ? 'void' : 'kept'); continue; }
      // he has seen the player at it, and a man who is trying is given a little longer, once
      if (x.by === you && x.what === 'want' && !x.moved && to.want?.kind === x.want && w.day - (to.want?.helped ?? -9999) < 300) {
        x.moved = true; x.warned = false; x.due = w.day + 300;
        chron(w, { kind: 'life', text: `${nm(to)} had seen that you were at it, and moved the day. You have until ${fmtMonth(x.due)}.`, people: [to.id, you], houses: [by.houseId], weight: 1, public: false });
        continue;
      }
      endWord(c, x, 'broken'); wordHooks.broken?.(c, x); continue;
    }
    if (d.kept && x.by === you && !x.warned && x.due - w.day <= 45) { x.warned = true; wordHooks.due?.(c, x); }
  }
}

// ---------------------------------------------------------------- the ordinary promises

const about = (w: World, x: Word) => P(w, x.who);
/** What he wanted when it was promised, if he has it still: how far along it is lives there, and not in the promise. */
const live = (w: World, x: Word): Want | undefined => { const t = P(w, x.to)?.want; return t && t.kind === x.want && (x.since === undefined || t.since === x.since) ? t : undefined; };
const wantOf = (w: World, x: Word): Want => live(w, x) ?? { kind: x.want ?? '', since: x.since ?? x.day, bad: 2, who: x.who, venue: x.ref, n: x.n };
/** The player's word that he will see to what somebody wants. */
export const promiseWant = (c: Ctx, me: Person, x: Person, days: number): Word | undefined => (x.want ? giveWord(c, { by: me.id, to: x.id, what: 'want', days, want: x.want.kind, since: x.want.since, who: x.want.who, ref: x.want.venue, n: x.want.n }) : undefined);
/** What was promised is done, or he has stopped wanting it. Called when the want itself ends (see wants.ts), so that a man who did what he said is not told a year later that he didn't. */
export function wantOver(c: Ctx, me: Person, x: Person, t: Want, how: 'kept' | 'void') {
  const y = openWords(c.w).find((q) => q.by === me.id && q.to === x.id && q.what === 'want' && q.want === t.kind && (q.since === undefined || q.since === t.since));
  if (!y) return;
  endWord(c, y, how);
  if (how === 'kept') wordHooks.kept?.(c, y);
}
/** The player saw to something of his since the promise was made (promises from before the line above was written). */
const sawTo = (w: World, x: Word) => (w.idx?.rm.get(x.to)?.get(x.by)?.mems ?? []).some((m) => m.act === 'saw_to_it' && m.day >= x.day);
const LIST: WordDef[] = [
  {
    what: 'want', size: 3,
    text: (w, x) => { const to = P(w, x.to), d = x.want ? WANTS[x.want] : undefined; return to && d ? `to see to what ${he(to)} wants (${d.what(w, to, wantOf(w, x))})` : 'to see to something'; },
    kept: (w, x) => { const to = P(w, x.to), d = x.want ? WANTS[x.want] : undefined; return !!to && !!d && (d.met(w, to, wantOf(w, x)) || (!live(w, x) && sawTo(w, x))); },
    void: (w, x) => { const to = P(w, x.to), d = x.want ? WANTS[x.want] : undefined; return !!to && !!d && (!live(w, x) || !!d.gone?.(w, to, wantOf(w, x))); },
  },
  {
    // paying it is an act of its own (see letters.ts); the calendar can only break it
    what: 'money', size: 2,
    text: (_w, x) => `to pay back $${(x.amount ?? 0).toLocaleString('en-US')}`,
    kept: () => false,
  },
  {
    // called in when a seat opens (see backing.ts); if none ever does, the time runs out and nobody is the worse for it
    what: 'back', size: 3, lapses: true,
    text: (w, x) => { const to = P(w, x.to); return `to stand behind ${!to || to.id === w.player.charId ? 'you' : him(to)} when a seat opens`; },
  },
  {
    // called in when they come for him (see letters.ts)
    what: 'house', size: 3, lapses: true,
    text: (w, x) => { const to = P(w, x.to); return to ? `to look after ${his(to)} house if they take ${him(to)}` : 'to look after a house'; },
  },
  {
    what: 'leave', size: 3,
    text: (w, x) => { const q = about(w, x); return !q ? 'to leave it alone' : q.id === w.player.charId ? 'to let the thing between you lie' : `to leave ${nm(q)} alone`; },
    broken: (w, x) => x.who !== undefined && hurtSince(w, x.who, x.by, x.day),
    void: (w, x) => !isAlive(about(w, x)),
  },
  { what: 'quiet', size: 2, text: () => 'to say nothing about what was seen' },
  {
    what: 'join', size: 3,
    text: (w, x) => { const q = about(w, x); return q ? `to be with you against ${nm(q)}` : 'to be with you'; },
    void: (w, x) => !isAlive(about(w, x)) || isJailed(w, P(w, x.by)),
  },
];
registerWords(LIST);

/** Does his word keep him off somebody? Men with a name for honour keep it; men who hate enough do not. */
export function heldBack(w: World, p: Person, target: number): boolean {
  const x = wordOn(w, p.id, 'leave', { who: target });
  if (!x) return false;
  return hatred(w, p.id, target) < 60 + p.rep.honour * 0.6 + feel(w, p.id, x.to).fear * 0.3;
}
