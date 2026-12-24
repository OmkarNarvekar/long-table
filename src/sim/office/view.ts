// The offices as the player sees them: what each man takes, what he brought in, what he wants, and everything that can be done
// about him. As with the Department, the page and the command read the same lists, so the page cannot offer what would be refused.
import type { Institution, Person, Seat, World } from '../types';
import type { PersonRef } from '../viewtypes';
import { fmtMonth } from '../calendar';
import { has } from '../world';
import { He } from '../text';
import { intelOn, ref, sources } from '../view';
import { HOLD_LABEL, holdOf } from '../seats';
import { INSTITUTIONS, UNIONS } from '../data/seats';
import { RACKETS } from '../data/rackets';
import { cap, mine, money, type Mine } from '../force/kit';
import type { Choice, DeskView } from '../force/view';
import { called, holderOf, near, offices, pays, rivalOwner, seeOff, standWord, stands, sour } from './kit';
import { DOES } from './worth';
import { wantOf, waysFor } from './wants';
import { asksFor } from './asks';
import { blowOf } from './blows';
import { movesOn, termsOn, type Move } from './moves';

export type OfficeDesk = Omit<DeskView, 'sideKey'> & { yours: boolean; theirs: boolean; fee: number; gain: number; want?: string };
export interface OfficeView {
  shut?: string;
  insts: { key: Institution; label: string; blurb: string; desks: OfficeDesk[]; rest: { id: number; title: string; who?: PersonRef; line: string }[]; yours: number; n: number }[];
  /** Out and in, last month. */
  fees: number; gain: number;
  wants: { seat: number; inst: Institution; who: string; text: string; due: string; soon: boolean; yours: boolean }[];
  against: { who: string; by: string; could: string }[];
  log: { when: string; text: string }[];
}

const choice = (group: string, x: Move): Choice => ({ key: `${group}:${x.key}`, label: x.label, hint: x.hint, hours: x.hours, price: x.price, odds: x.odds, block: x.block, hard: x.hard });
export const termsC = (w: World, m: Mine, s: Seat, h: Person): Choice[] => termsOn(w, m, s, h).map((x) => choice('terms', x));
export const giveC = (w: World, s: Seat): Choice[] => waysFor(w, s).map((x) => ({ key: `give:${x.key}`, label: x.label, hint: x.hint, hours: 2, price: x.price, odds: x.odds, block: x.block }));
export const askC = (w: World, s: Seat): Choice[] => asksFor(w, s).map((x) => ({ key: `ask:${x.key}`, label: x.label, hint: x.hint, hours: 2, block: x.block, subs: x.subs, pays: x.pays }));
export const moveC = (w: World, m: Mine, s: Seat, h: Person): Choice[] => movesOn(w, m, s, h).map((x) => choice('move', x));
const order = (l: Choice[]) => [...l.filter((x) => !x.block), ...l.filter((x) => x.block)];

/** A quiet month, and why it was quiet. */
const IDLE: Record<string, string> = {
  judge: 'Nobody of yours came up in front of the bench.', clerk: 'No new file on you.', parole: 'Nobody of yours was up for a hearing.', governor: 'Nothing. That office is for the day you need a pardon.',
  warden: 'Nobody of yours is in the building.', guards: 'Nobody of yours is in the building.', priest: 'Nothing. You hold no ground in the parish.', bishop: 'Nothing. You hold no ground and had no cash to spare.',
  tax: 'Nobody has asked for your books.', narcotics: 'Nobody has asked about you.', fbi: 'Nobody has asked about you.',
};
/** What he does, with a union's own trades by name. */
const does = (s: Seat): string => {
  const trades = s.kind === 'union' ? UNIONS.find((u) => u.key === s.key)?.rackets.map((r) => RACKETS[r as keyof typeof RACKETS].label.toLowerCase()).join(' and ') : undefined;
  return (DOES[s.kind] ?? 'What the office allows').replace('these trades', trades ?? 'these trades');
};
const COULD = { strike: 'shut your places', inspect: 'send inspectors to your places', sermon: 'preach against you', series: 'print a series about you', hearing: 'hold a hearing about you' };

function desk(w: World, m: Mine, s: Seat, src: Set<number>): OfficeDesk {
  const h = holderOf(w, s)!, x = seeOff(w, s), on = pays(w, m, s), kin = s.kin === m.o.id, them = rivalOwner(w, m, s), fee = s.payroll[m.o.id] ?? 0, st = stands(w, m, s, h), want = wantOf(w, m, s, h), hold = holdOf(w, s, m.o.id);
  const v: OfficeDesk = {
    id: s.id, house: s.title, area: s.kind === 'union' ? undefined : s.area, who: ref(w, h, src, Math.max(1, intelOn(w, h.id, src).level)), called: called(s, h), side: on ? 'Yours' : them ? `${cap(them.name)} have ${h.sex === 'f' ? 'her' : 'him'}` : HOLD_LABEL[hold] === 'Neutral' ? 'Nobody\'s' : HOLD_LABEL[hold],
    quirk: want?.text ?? '', home: s.hoods.includes(m.p.hood) && s.hoods.length > 0, rows: [], notes: [], groups: [], yours: on, theirs: !!them && !on, fee, gain: x.gain ?? 0, want: want?.short,
  };
  v.rows.push({ k: 'Does', v: `${does(s)}.` });
  if (kin) v.rows.push({ k: 'Costs', v: 'Nothing. It\'s in the family' });
  else if (fee) v.rows.push({ k: 'Costs', v: `${money(fee)} a month` });
  else v.rows.push({ k: 'Takes', v: them ? `An envelope from ${them.name}` : has(h, 'honest') ? 'Nothing, from anybody' : 'Nothing from you', tone: them ? 'blood' : undefined });
  if (on && x.gain !== undefined && !x.lines?.length) v.rows.push({ k: 'Last month', v: IDLE[s.kind] ?? 'Nothing came up.' });
  if (x.lines?.length) v.rows.push({ k: 'Last month', v: `${x.gain ? `Brought ${money(x.gain)}. ` : ''}${x.lines.join('. ')}.` });
  if (want) v.rows.push({ k: 'Wants', v: `${want.short}, by ${want.due}`, tone: want.days < 40 ? 'law' : undefined });
  if (x.loan) v.rows.push({ k: 'You owe', v: `${money(x.loan.per)} a month to the pension fund, ${x.loan.left} more ${x.loan.left === 1 ? 'time' : 'times'}` });
  if (on || x.trust || st >= 30) v.trust = { n: Math.round(st), word: `${He(h)} ${standWord(st, h)}.` };
  if (s.crusade?.against === m.o.id) v.notes.push(`${He(h)} has made you ${h.sex === 'f' ? 'her' : 'his'} business: ${s.crusade.why}.`);
  if (them && !on && sour(w, m, them) >= 18) { const b = blowOf(w, s, m.o); if (b) v.notes.push(`${cap(them.name)} have it in for you, and ${h.sex === 'f' ? 'she' : 'he'} could ${COULD[b.k]}.`); }
  const add = (key: 'terms' | 'give' | 'ask' | 'move', label: string, choices: Choice[]) => { if (choices.length) v.groups.push({ key, label, choices: order(choices) }); };
  if (h.houseId !== m.p.houseId) add('terms', 'Terms', termsC(w, m, s, h));
  add('give', 'See to it', giveC(w, s));
  add('ask', 'Ask', askC(w, s));
  if (h.houseId !== m.p.houseId) add('move', 'Against', moveC(w, m, s, h));
  return v;
}

export function officeView(w: World): OfficeView {
  const m = mine(w), p = w.people[w.player.charId], src = sources(w);
  const v: OfficeView = { insts: [], fees: 0, gain: 0, wants: [], against: [], log: (w.office?.log ?? []).slice(-10).reverse().map((x) => ({ when: fmtMonth(x.day), text: x.text })) };
  if (!m) v.shut = !p || p.outfitId === null ? 'You need an outfit behind you before anybody downtown will see you.' : 'You can look at it from in here. You can\'t do anything about it.';
  for (const inst of INSTITUTIONS) {
    if (inst.key === 'police') continue;
    const all = offices(w).filter((s) => s.inst === inst.key);
    if (!all.length) continue;
    const row: OfficeView['insts'][number] = { key: inst.key, label: inst.label, blurb: inst.blurb, desks: [], rest: [], yours: 0, n: all.length };
    for (const s of all.sort((a, b) => b.weight - a.weight || a.id - b.id)) {
      const h = holderOf(w, s);
      // a boss sees every desk in the city; a man lower down sees the ones he could walk into
      if (m && h && (m.top || near(w, m, s) || (m.p.rank === 'capo' && s.weight <= 5) || (m.p.rank === 'soldier' && s.weight <= 3 && !s.hoods.length))) {
        const d = desk(w, m, s, src);
        row.desks.push(d);
        if (d.yours) { row.yours++; v.fees += d.fee; v.gain += d.gain; }
        const q = wantOf(w, m, s, h);
        if (q) v.wants.push({ seat: s.id, inst: inst.key, who: called(s, h), text: q.short, due: q.due, soon: q.days < 40, yours: d.yours });
        const r = rivalOwner(w, m, s), b = r && sour(w, m, r) >= 18 ? blowOf(w, s, m.o) : undefined;
        if (r && b && !d.yours) v.against.push({ who: called(s, h), by: r.name, could: COULD[b.k] });
      } else row.rest.push({ id: s.id, title: s.title, who: h ? ref(w, h, src) : undefined, line: h ? does(s) : 'The office is empty this month.' });
    }
    row.desks.sort((a, b) => Number(b.yours) - Number(a.yours) || Number(b.home) - Number(a.home) || Number(!!b.want) - Number(!!a.want));
    v.insts.push(row);
  }
  v.wants.sort((a, b) => Number(b.yours) - Number(a.yours));
  return v;
}
