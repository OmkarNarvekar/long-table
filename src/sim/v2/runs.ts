// Who runs what. Each part of the business has a person whose job it is, and one of three ways: he asks first, he tells you
// afterwards, or he gets on with it. Built on the base game's own handing-over; v2 adds the names, and one page a month.
import { evOpt as opt, registerSpecs } from '../events';
import type { Delegation } from '../types';
import { holder as deskPerson } from './desks';
import { consOf, underOf } from './office';
import { leads, orgOf, raise, v2, type Ctx, type Outfit, type Part, type Person, type World, type Z } from './kit';

export type RunMode = 'ask' | 'after' | 'handle';
interface Domain { key: keyof Delegation; label: string; line: string; who: (w: World, o: Outfit) => Person | undefined; else: string; ranks?: string[] }
const DOMAINS: Domain[] = [
  { key: 'table', label: 'The Sunday table', line: 'Petitions, quarrels, and who gets made.', who: consOf, else: 'your consigliere', ranks: ['boss', 'capo'] },
  { key: 'street', label: 'The street', line: 'Which places to go after this season, and what the crews kick up.', who: underOf, else: 'your underboss', ranks: ['boss'] },
  { key: 'war', label: 'Wars', line: 'Where the men go, and when to sit down.', who: underOf, else: 'your underboss' },
  { key: 'law', label: 'Your men and the law', line: 'Lawyers, witnesses, and what to do about somebody who talks.', who: (w, o) => deskPerson(w, o, 'fix') ?? consOf(w, o), else: 'your consigliere' },
  { key: 'seats', label: 'The envelopes', line: 'Who is on the weekly, and elections.', who: (w, o) => deskPerson(w, o, 'wards') ?? consOf(w, o), else: 'your consigliere' },
  { key: 'commission', label: 'The Commission', line: 'How your chair votes.', who: consOf, else: 'your consigliere', ranks: ['boss'] },
  { key: 'factions', label: 'Men with demands', line: 'When half the table comes to see you at once.', who: underOf, else: 'your underboss' },
  { key: 'notices', label: 'Small news', line: 'Jobs done, and who has had a baby.', who: () => undefined, else: 'whoever is in' },
];
const R = (w: World) => (v2(w).runs ??= { mode: {}, seen: w.day });
const modeOf = (w: World, k: keyof Delegation): RunMode => (w.player.delegate?.[k] ? (R(w).mode[k] === 'handle' ? 'handle' : 'after') : 'ask');
const lines = (w: World, since: number) => w.chronicle.filter((e) => e.day > since && (e.kind === 'delegated' || e.kind === 'notice')).map((e) => ({ d: e.day, t: e.text }));

export const runsView = (z: Z) => ({ on: !!z.o && orgOf(z.w, z.o).tier <= 2, leads: leads(z.w, z.o), rows: DOMAINS.map((d) => ({ key: d.key, label: d.label, line: d.line, who: z.o ? d.who(z.w, z.o)?.id : undefined, else: d.else, mode: modeOf(z.w, d.key), off: !!d.ranks && !d.ranks.includes(z.me.rank) })), log: lines(z.w, z.w.day - 100).slice(-12).reverse() });
export const runs: Part = {
  key: 'runs', pages: { runs: runsView },
  wire: () => registerSpecs({ v2_month: { title: () => 'What was done in your name', text: (_c, x) => String(x.text), options: () => [opt('ok', 'Good')], resolve: () => {} } }, { v2_month: 'notices' }),
  commands: { run: (c, arg) => { const a = arg as { key: keyof Delegation; mode: RunMode }, w = c.w; if (!DOMAINS.some((d) => d.key === a.key)) return undefined; R(w).mode[a.key] = a.mode; (w.player.delegate ??= {})[a.key] = a.mode !== 'ask'; return undefined; } },
  month: (c: Ctx) => { const { w } = c, r = R(w), since = r.seen; r.seen = w.day; if (w.player.auto || !DOMAINS.some((d) => d.key !== 'notices' && modeOf(w, d.key) === 'after')) return; const t = lines(w, since).filter((x) => !/^You were overseas/.test(x.t)); if (t.length >= 2) raise(c, 'v2_month', { text: t.slice(-7).map((x) => x.t).join('\n\n') }); },
};
