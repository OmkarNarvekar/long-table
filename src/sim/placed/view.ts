// The page about the player's people inside the system (ui/screens/Placed.tsx), and the list of everything that can be done on it. The page and
// the command read the same lists, so the page can't offer what would be refused.
import { fmtMonth, yearOf } from '../calendar';
import type { Choice } from '../force/view';
import type { Ladder, Person, Placed, World } from '../types';
import type { PersonRef } from '../viewtypes';
import { ref, sources } from '../view';
import { age, has, isInside } from '../world';
import { He, him } from '../text';
import { seatsOf } from '../seats';
import { asks } from './asks';
import { alreadyIn, blockFor, causes, doorFor, examOdds, feeFor, full, hopefuls, openers, takeUpBlock, upOdds, type Cause, type From } from './climb';
import { LADDER_KEYS, LADDERS } from './data';
import { helps, type Deed } from './help';
import { clubCost, DUES, ease } from './month';
import { holderOf, holdOn, ladderOf, man, many, money, nextOf, outfit, placed, placedAs, price, recordWord, rungOf, serves, short, talkWord, tieTo, you, yours, yoursWord } from './kit';

export interface PlacedMan {
  ref: PersonRef; path: Ladder; rung: number; is: string; ladder: string; tie: string; since: string; clean: boolean;
  record: { n: number; word: string }; yours: { n: number; word: string }; talk: { n: number; word: string }; bent: { n: number; word: string };
  /** The next rung: what it is, and when his name can go on a list, or the day the list is read, and how it stands. */
  next?: { is: string; line: string; odds?: number; causes: Cause[] };
  behind?: PersonRef; help: Choice[]; ask: Choice[]; log: { when: string; text: string }[];
}
export interface PlacedLadder { key: Ladder; label: string; tip: string; hold: { label: string; tip: string; n: number }; rungs: { name: string; is: string; years: number; seat: boolean; who?: PersonRef; men: number[] }[]; club: { on: boolean; choice?: Choice } }
export interface PlacedView {
  /** Why nothing can be done here today. */
  shut?: string; full?: string;
  men: PlacedMan[]; ladders: PlacedLadder[]; ease: string; pays: number; dues: number;
  gone: { ref: PersonRef; line: string; when: string }[];
}
export interface PlacedFor { ref: PersonRef; from: From; what: string; line: string; choices: Choice[] }

const bentWord = (n: number) => (n >= 60 ? 'enough to hang them' : n >= 30 ? 'a page or two' : n >= 10 ? 'a few small things' : 'nothing to speak of');
const shutNow = (w: World): string | undefined => (isInside(w, you(w)) ? 'Nobody in an office comes to see a man in a cell.' : undefined);
const choice = (group: string, d: Deed & { odds?: number }): Choice => ({ key: `${group}:${d.key}`, label: d.label, hint: d.hint, hours: d.hours, price: d.price, odds: d.odds === undefined ? undefined : String(Math.round(d.odds * 100)), block: d.block, hard: d.hard, subs: d.subs?.length ? d.subs : undefined });

export const helpC = (w: World, m: Placed): Choice[] => helps(w, m).map((d) => choice('help', d));
export const askC = (w: World, m: Placed): Choice[] => asks(w, m).map((d) => choice('ask', d));
export function clubC(w: World, path: Ladder): Choice | undefined {
  if (!placed(w, path).length || w.placed?.club?.[path] !== undefined) return undefined;
  const n = clubCost(w);
  return { key: `club:${path}`, label: 'Open a society for them', hint: `A hall, a flag and a burial fund, and ${money(price(w, DUES))} a month. They’ve a reason to know each other, and to know you.`, hours: 2, price: n, block: !many(w, path, 3) ? 'It takes three of them.' : short(w, n) };
}

/** Everything that could be done to start somebody off: a ladder, and then which way in. */
export function startsC(w: World, p: Person): Choice[] {
  const at = alreadyIn(w, p), most = full(w);
  if (at) return [{ key: 'take:up', label: `Give ${him(p)} a hand up`, hint: `${He(p)}’s ${LADDERS[at.path].rungs[at.rung].is}, and got there without you. From now on you’d be helping.`, hours: 1, block: takeUpBlock(w, p) }];
  const o = outfit(w), leaves = p.outfitId !== null;
  return LADDER_KEYS.map((k): Choice => {
    const d = LADDERS[k], odds = examOdds(w, p, k), tried = (w.player.cool?.[`plx:${p.id}:${k}`] ?? 0) > w.day, fee = feeFor(w, k), door = doorFor(w, p, k), held = openers(w, k).slice(0, 4);
    return {
      key: `in:${k}`, label: d.label, hours: 2, block: blockFor(w, p, k) ?? most,
      hint: `${leaves && !d.sworn && o ? `${He(p)}’d leave ${o.name} for it. ` : ''}${door > 0.05 ? 'They don’t like the sound of the name there yet.' : `Starts ${/^an? /.test(d.rungs[0].is) ? 'as ' : ''}${d.rungs[0].is}.`}`,
      subs: [
        ...(tried ? [] : [{ key: 'exam', label: 'By the front door', hint: `Free, and nobody can say a word about it. About ${Math.round(odds * 100)} in 100. ${d.exam}` }]),
        ...(short(w, fee) ? [] : [{ key: 'fee', label: `${money(fee)}, to ${d.feeFor}`, hint: `Certain. ${He(p)}’ll know who paid, and so will somebody else.` }]),
        ...held.map((h) => ({ key: `w${h.id}`, label: `${h.p.first} ${h.p.last} holds the door`, hint: `Certain, and free. ${h.as[0].toUpperCase()}${h.as.slice(1)}, who can’t do it again for half a year.` })),
      ],
    };
  });
}

function manView(w: World, m: Placed, src: ReturnType<typeof sources>): PlacedMan {
  const p = man(w, m), n = nextOf(m), y = yours(w, m), due = m.since + serves(m) * 365.25, rested = m.cool?.list ?? 0;
  return {
    ref: ref(w, p, src), path: m.path, rung: m.rung, is: rungOf(m).is, ladder: ladderOf(m).label, tie: tieTo(w, p), since: fmtMonth(m.since), clean: has(p, 'honest'),
    record: { n: Math.round(m.record), word: recordWord(m.record) }, yours: { n: y, word: yoursWord(y) }, talk: { n: Math.round(m.talk), word: talkWord(m.talk) }, bent: { n: Math.round(m.bent), word: bentWord(m.bent) },
    next: n && { is: n.is, line: m.list !== undefined ? `On the list. It’s read out in ${fmtMonth(m.list)}.` : m.rung === 0 ? `${He(p)}’ll be ${n.is} around ${fmtMonth(Math.max(w.day + 20, due))}.` : `${He(p)} can go on a list ${Math.max(due, rested) <= w.day ? 'as soon as there’s a place' : `around ${fmtMonth(Math.max(due, rested))}`}.`, odds: m.rung === 0 ? undefined : upOdds(w, m), causes: m.rung === 0 ? [] : causes(w, m).sort((a, b) => Math.abs(b.n) - Math.abs(a.n)) },
    behind: m.behind !== undefined ? ref(w, w.people[m.behind], src) : undefined,
    help: helpC(w, m), ask: askC(w, m), log: m.log.slice().reverse().map((l) => ({ when: fmtMonth(l.day), text: l.text })),
  };
}
export function placedView(w: World): PlacedView {
  const src = sources(w), men = placed(w), n = ease(w);
  return {
    shut: shutNow(w), full: full(w), men: men.map((m) => manView(w, m, src)).sort((a, b) => Number(!!b.next?.line.startsWith('On')) - Number(!!a.next?.line.startsWith('On')) || b.rung - a.rung),
    ladders: LADDER_KEYS.map((k) => {
      const d = LADDERS[k], h = holdOn(w, k), here = placed(w, k);
      return {
        key: k, label: d.label, tip: d.tip, hold: { label: h.label, tip: h.tip, n: here.length },
        rungs: d.rungs.map((r, i) => {
          const chairs = r.seat ? seatsOf(w).filter((s) => s.kind === r.seat) : [], top = chairs.length === 1 ? holderOf(w, chairs[0]) : undefined;
          return { name: r.name, is: r.is, years: r.years, seat: !!r.seat, who: top && !placedAs(w, top.id) ? ref(w, top, src) : undefined, men: here.filter((m) => m.rung === i).map((m) => m.who) };
        }),
        club: { on: w.placed?.club?.[k] !== undefined, choice: clubC(w, k) },
      };
    }),
    ease: n >= 1.4 ? 'a good deal' : n >= 0.5 ? 'something' : n > 0 ? 'a little' : 'nothing yet', pays: men.reduce((t, m) => t + (m.pays?.n ?? 0), 0), dues: Object.keys(w.placed?.club ?? {}).length * price(w, DUES),
    gone: (w.placed?.men ?? []).filter((m) => m.left).sort((a, b) => b.left!.day - a.left!.day).slice(0, 8).map((m) => ({ ref: ref(w, man(w, m), src), line: m.left!.how, when: String(yearOf(m.left!.day)) })),
  };
}
export function placedFor(w: World): PlacedFor[] {
  const src = sources(w);
  return hopefuls(w).slice(0, 36).map((h) => { const at = alreadyIn(w, h.p); return { ref: ref(w, h.p, src), from: h.from, what: h.what, line: at ? `${LADDERS[at.path].rungs[at.rung].is} already` : `${age(w, h.p)}, ${ref(w, h.p, src).role}`, choices: startsC(w, h.p) }; });
}
