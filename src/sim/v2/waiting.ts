// The numbers beside the pages in the menu: who is waiting for the player to say something, and how soon. One row for each page.
import type { CallCount } from '../viewtypes';
import { waitingHigh } from './high/page';
import { waitingInTown } from './town/page';
import { ctxOf } from '../world';
import { nm } from '../text';
import { DESKS } from './data/desks';
import { COMMUNITIES, communityOf } from './data/tables';
import { me, mine, officeOf, P, v2, zOf, type Part, type World } from './kit';
import { mayOffice, mayVote } from './office';
import { ISSUE } from './tables';

type Line = CallCount['lines'][number] & { days: number };
const who = (w: World, id?: number) => { const p = P(w, id); return p ? nm(p) : 'Somebody'; };
const WAITING: Partial<Record<string, (w: World) => Line[]>> = {
  family: (w) => {
    const o = mine(w), p = me(w); if (!o) return [];
    const f = officeOf(w, o), runs = mayOffice(zOf(ctxOf(w)));
    return [
      ...f.matters.filter((m) => runs || f.up[p.id]?.desk === m.desk).map((m) => ({ who: who(w, m.who), text: `about something for ${DESKS[m.desk].label}`, days: m.due - w.day })),
      ...waitingHigh.ask(w),
      ...(f.vote && f.vote.back === undefined && mayVote(w, o, p) ? [{ who: 'The Pencil', text: 'the men are voting, and you haven\'t', days: f.vote.day - w.day }] : []),
    ];
  },
  town: (w) => [...waitingInTown(w), ...((): { who: string; text: string; days: number }[] => { const o = mine(w), k = o && communityOf(o.heritage); return o && o.boss === w.player.charId ? v2(w).calls.filter((t) => t.who === k && !t.said).map((t) => ({ who: COMMUNITIES[t.who].label, text: ISSUE(t).label, days: t.day - w.day })) : []; })()],
  work: (w) => [...waitingHigh.ladders(w), ...(v2(w).work?.loose ?? []).filter((l) => l.step > 0).map((l) => ({ who: who(w, l.who), text: `is making trouble about “${l.label}”`, days: l.next - w.day })),
    ...(v2(w).work?.cases ?? []).filter((k) => k.hunt && k.hunt.due - w.day < 21).map((k) => ({ who: who(w, k.hunt!.man), text: `has nearly made up his mind about “${k.label}”`, days: k.hunt!.due - w.day })),
    ...(v2(w).work?.robbed ? [{ who: 'Your street', text: 'is waiting to hear who robbed it', days: v2(w).work!.robbed!.due - w.day }] : [])],
  mywars: (w) => { const o = mine(w); return o ? v2(w).killings.filter((k) => !k.answer && (k.from === o.id || k.to === o.id)).map((k) => ({ who: who(w, k.dead), text: 'is dead, and somebody has to answer for it', days: k.due - w.day })) : []; },
};

export const waiting: Part = {
  key: 'waiting',
  calls: (w) => Object.fromEntries(Object.entries(WAITING).flatMap(([k, f]) => { const l = f!(w).sort((a, b) => a.days - b.days); return l.length ? [[k, { n: l.length, soon: l[0].days < 5, lines: l.slice(0, 4).map(({ who: x, text }) => ({ who: x, text })) }]] : []; })),
};
