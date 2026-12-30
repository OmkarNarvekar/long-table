// The long table: everybody who is waiting for the player to say something, whatever page they belong to, in the order that they run out.
// It is the menu's own numbers with the names put to them: each page's list here is as long as the number beside that page, and if a page
// ever counts somebody that this file doesn't know how to draw, he still gets a chair, from the line in the menu.
import { fmtMonth } from '../../calendar';
import { answersTo, story, waitingCount, type AnsView } from '../../corner/court';
import { cornerCalls } from '../../corner/view';
import { ext } from '../../ext';
import { mine as outfitOf } from '../../force/kit';
import { callsNow, captainsCalling, officesCalling, type Caller } from '../../office/calls';
import { penCount } from '../../pen/view';
import { racketsCalling, racketsCount } from '../../rackets';
import { nm } from '../../text';
import type { CallCount } from '../../viewtypes';
import { yardCalling, yardCount } from '../../yard/view';
import { afterView } from '../after';
import { errandsView } from '../chairs/errand';
import { COMMUNITIES, communityOf } from '../data/tables';
import { deskView } from '../desks';
import { ASKS } from '../data/high';
import { laddersView } from '../high/stand';
import { isAlive, leads, me, mine, offers, officeOf, P, v2, type Act, type World, type Z } from '../kit';
import { mayVote } from '../office';
import { isSmall } from '../small';
import { ISSUE } from '../tables';
import { robbedView } from '../robbed';
import { waitingInTown } from '../town/page';
import { blockView } from './block';

/** The pages that somebody can be waiting on. The key is the number in the menu that he is counted in. */
export type Desk = 'day' | 'rackets' | 'law' | 'seats' | 'yard' | 'family' | 'town' | 'work' | 'mywars' | 'chairs';
export interface Chair {
  key: string; desk: string; who?: number; name: string;
  /** What he wants, in a line. */
  text: string;
  /** The whole of it, when it can be read here. */
  tale?: string; tie?: string;
  /** For the order round the table. `when` is what is said. */
  days: number; when?: string; soon: boolean;
  /** The tab or the fold of the page that it is on. */
  at: string[];
  acts?: Act[]; court?: { id: number; answers: AnsView[] };
}
type Made = Omit<Chair, 'desk'>;
const left = (days: number) => (days <= 0 ? 'Today' : days === 1 ? 'Tomorrow' : `${days} days left`);
const month = (w: World, day: number) => (day - w.day < 45 ? left(day - w.day) : `By ${fmtMonth(day)}`);
const caller = (w: World, tab: string) => (x: Caller): Made => ({ key: `${x.inst}.${x.man ? 'm' : 's'}${x.seat}`, who: x.man ? x.seat : w.seats?.find((s) => s.id === x.seat)?.holder ?? undefined, name: x.who, text: x.text, tie: x.tie, days: x.soon ? 25 : 60, when: x.due ? `By ${x.due}` : x.soon ? 'This month' : undefined, soon: x.soon, at: [tab, `${x.man ? 'man' : 'desk'}-${x.seat}`] });

const DESKS: Record<Desk, (z: Z) => Made[]> = {
  day: (z) => blockView(z).goings.filter((g) => isAlive(z.w.people[g.who])).map((g) => ({ key: `go${g.id}`, who: g.who, name: nm(z.w.people[g.who]), text: g.title, tale: g.text, days: g.days, when: left(g.days), soon: g.days < 7, at: [], acts: g.acts })),
  rackets: ({ w }) => {
    const k = w.player.corner, known = cornerCalls(w), raids = (k?.raids ?? []).filter((r) => r.known && r.told !== 9), court = known.length > raids.length && k && waitingCount(w).n ? k.waiting : [];
    return [
      ...court.map((x) => { const s = story(w, x), d = x.until - w.day; return { key: `court${x.id}`, who: x.who, name: nm(P(w, x.who)!), text: s.title, tale: s.text, days: d, when: month(w, x.until), soon: d <= 32, at: ['court', 'corner.court'], court: { id: x.id, answers: answersTo(w, x) } }; }),
      ...(known.length ? raids : []).map((r) => { const v = w.venues.find((q) => q.id === r.venue); return { key: `raid${r.op}`, name: v?.name ?? 'One of your places', text: r.known >= 3 ? 'They’re coming for it soon' : 'Somebody has been looking at it', days: r.known >= 3 ? 3 : 20, when: r.known >= 3 ? 'Any night now' : undefined, soon: r.known >= 3, at: ['corner.raids'] }; }),
      ...racketsCalling(w).map((x) => ({ key: `staff${x.venue}.${x.who}`, who: x.who, name: `${x.name}, ${x.place}`, text: x.text, days: x.soon ? 25 : 60, when: `By ${x.due}`, soon: x.soon, at: ['wants', 'rackets.wants'] })),
    ];
  },
  law: ({ w }) => { const m = outfitOf(w); return m ? captainsCalling(w, m).map(caller(w, 'force')) : []; },
  seats: ({ w }) => { const m = outfitOf(w); return m ? officesCalling(w, m).filter((x) => x.inst !== 'prison').map(caller(w, 'seats')) : []; },
  yard: ({ w }) => { const m = outfitOf(w); return m && !penCount(w) ? yardCalling(w, m).map(caller(w, 'yard')) : []; },
  family: (z) => {
    const { w, o } = z; if (!o) return []; const f = officeOf(w, o), a = w.v2?.high?.ask;
    return [
      ...(a ? [{ key: 'high', who: a.by, name: nm(w.people[a.by]), text: ASKS[a.k].label, days: a.due - w.day, when: left(a.due - w.day), soon: a.due - w.day < 10, at: ['above', 'own'], acts: offers(z, 0, 'as.pay', 'as.lend', 'as.tell', 'as.no') }] : []),
      ...deskView(z).matters.map((m) => ({ key: `matter${m.id}`, who: m.who, name: m.who === undefined ? m.desk : nm(w.people[m.who]), text: m.title, tale: m.text, days: m.days, when: left(m.days), soon: m.days < 5, at: ['up'], acts: m.acts })),
      ...(f.vote && f.vote.back === undefined && mayVote(w, o, me(w)) ? [{ key: 'vote', who: f.pencil, name: 'The Pencil', text: 'The men are voting, and you haven’t', days: f.vote.day - w.day, when: left(f.vote.day - w.day), soon: f.vote.day - w.day < 5, at: ['up'] }] : []),
    ];
  },
  town: (z) => {
    const { w, o } = z, t = w.v2?.town, k = o && leads(w, o) ? communityOf(o.heritage) : undefined, lines = waitingInTown(w);
    const asked = (t?.questions ?? []).filter((q) => q.said && q.due - w.day < 14 && q.due >= w.day), given = (t?.promises ?? []).filter((p) => p.mine && !p.over && p.k !== 'voice' && p.due - w.day < 14 && isAlive(P(w, p.who)));
    return [
      ...asked.map((q, i) => ({ key: `ask${q.id}`, name: 'The city', text: lines[i]?.text ?? '', days: q.due - w.day, when: left(q.due - w.day), soon: q.due - w.day < 5, at: ['questions'] })),
      ...given.map((p, i) => ({ key: `word${p.id}`, who: p.who, name: nm(P(w, p.who)!), text: lines[asked.length + i]?.text ?? '', days: Math.max(0, p.due - w.day), when: left(p.due - w.day), soon: p.due - w.day < 5, at: ['promises'], acts: offers(z, p.id, 'pr.pay', 'pr.off') })),
      ...v2(w).calls.filter((c) => c.who === k && !c.said).map((c) => ({ key: `call${c.id}`, who: w.outfits[c.by]?.boss ?? undefined, name: COMMUNITIES[c.who].label, text: ISSUE(c).label, days: c.day - w.day, when: left(c.day - w.day), soon: c.day - w.day < 5, at: ['tables'], acts: offers(z, c.id, 'tb.yes', 'tb.no') })),
    ];
  },
  work: (z) => {
    const { w } = z, x = v2(w).work, robbed = x?.robbed && robbedView(z);
    return [
      ...laddersView(z).map((l) => { const p = P(w, l.rungs[l.at]); return { key: `ladder${l.id}`, who: p?.id, name: p ? nm(p) : 'Somebody', text: `They’ll ask about “${l.label}” again`, tale: `${l.word}.`, days: l.days, when: left(l.days), soon: l.days < 5, at: ['trail'], acts: l.acts }; }),
      ...((x?.loose ?? []).some((l) => l.step > 0) ? afterView(z).loose.filter((l) => l.step > 0) : []).map((l) => { const d = (x!.loose.find((q) => q.id === l.id)?.next ?? w.day) - w.day; return { key: `loose${l.id}`, who: l.who, name: nm(w.people[l.who]), text: l.title, tale: l.line, days: d, when: left(d), soon: d < 5, at: ['after'], acts: l.acts }; }),
      ...(x?.cases ?? []).filter((c) => c.hunt && c.hunt.due - w.day < 21).map((c) => ({ key: `hunt${c.job}`, who: c.hunt!.man, name: nm(w.people[c.hunt!.man]), text: `He has nearly made up his mind about “${c.label}”`, days: c.hunt!.due - w.day, when: left(c.hunt!.due - w.day), soon: c.hunt!.due - w.day < 5, at: ['trail'] })),
      ...(robbed ? [{ key: 'robbed', name: 'Your street', text: `They want to know who robbed ${robbed.hood}`, days: robbed.days, when: left(robbed.days), soon: robbed.days < 5, at: ['robbed'], acts: robbed.acts }] : []),
    ];
  },
  mywars: ({ w, o }) => (o ? v2(w).killings.filter((k) => !k.answer && (k.from === o.id || k.to === o.id)).map((k) => ({ key: `dead${k.dead}`, who: k.dead, name: nm(w.people[k.dead]), text: 'He’s dead, and somebody has to answer for it', days: k.due - w.day, when: left(k.due - w.day), soon: k.due - w.day < 5, at: [] })) : []),
  chairs: (z) => {
    const { w } = z;
    return [
      ...errandsView(z).map((e) => ({ key: `errand${e.id}`, who: e.from, name: nm(w.people[e.from]), text: `A letter for ${nm(w.people[e.who])}`, days: e.days, when: left(e.days), soon: e.days < 3, at: ['errands'], acts: offers(z, e.id, 'er.give', 'er.read', 'er.change', 'er.sell', 'er.lose') })),
    ];
  },
};

/** The numbers beside the pages, as the menu has them. */
export const counted = (w: World): Record<string, CallCount | undefined> => ({ ...callsNow(w), yard: penCount(w) ?? yardCount(w), rackets: racketsCount(w), ...ext.calls(w) });
export function chairsAt(z: Z): Chair[] {
  return Object.entries(counted(z.w)).flatMap(([desk, c]) => {
    if (!c) return [];
    const made = (DESKS[desk as Desk]?.(z) ?? []).map((x) => ({ ...x, desk }));
    return made.length === c.n ? made : Array.from({ length: c.n }, (_, i): Chair => { const l = c.lines[i]; return { key: `${desk}.${i}`, desk, name: l?.who ?? 'Somebody', text: l?.text ?? 'He’s waiting with the others', tie: l?.tie, days: c.soon ? 6 : 30, soon: c.soon && !i, at: [] }; });
  }).sort((a, b) => a.days - b.days || Number(b.soon) - Number(a.soon));
}
/** How much of a table he has: a step with boys on it, a kitchen, the back room, the long one. */
export function sizeOfTable(z: Z): 0 | 1 | 2 | 3 {
  const { w, o } = z, p = z.me, r = p.rank;
  if (isSmall(w)) return 0;
  if (o && (r === 'boss' || r === 'underboss' || r === 'consigliere')) return 3;
  return o && r === 'capo' ? 2 : 1;
}
export function tableView(z: Z) {
  const chairs = chairsAt(z);
  return { day: z.w.day, year: Number(fmtMonth(z.w.day).slice(-4)), size: sizeOfTable(z), chairs, evening: z.w.player.corner?.seats ?? 0, inside: !!z.me.inside, you: { who: z.me.id }, inRoom: [z.me.id, ...chairs.flatMap((c) => (c.who === undefined ? [] : [c.who]))] };
}
