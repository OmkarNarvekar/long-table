// Who runs what. Each part of the business has a person whose job it is, and one of three ways: he asks first, he tells you
// afterwards, or he gets on with it. Built on the base game's own handing-over; v2 adds the names, and one page a month.
import { director } from '../director';
import { Notice } from '../cards/live';
import type { Delegation } from '../types';
import { holder as deskPerson } from './desks';
import { consOf, underOf } from './office';
import { anew, leads, orgOf, raise, v2, type Ctx, type Outfit, type Part, type Person, type World, type Z } from './kit';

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
/** Small news is only news if he has handed that over: otherwise he has read it himself. */
const lines = (w: World, since: number, news = true) => w.chronicle.filter((e) => e.day > since && (e.kind === 'delegated' || (news && e.kind === 'notice'))).map((e) => ({ d: e.day, t: e.text }));

/** What a line comes to without who it was and how much, so that the same matter twice is known for what it is. */
const gist = (t: string) => t.replace(/[“"][^”"]*[”"]/g, '').replace(/\b[A-Z][\w'’]*|[$\d,]+/g, '').replace(/[^a-z]+/g, ' ').trim().slice(0, 90);
const HEADS = ['What was done in your name', 'A page about the month', 'While you were busy', 'You were spared all this', 'Dealt with'];
const OPENS = [
  'It\'s one sheet of paper, folded twice, and nobody has signed it.', 'It was under your plate this morning.', 'Somebody has written it all down for you, with a pencil that wanted sharpening.',
  'You asked to be told afterwards. This is afterwards.', 'You read it standing up, with your coat on.', 'It smells of whoever\'s kitchen it was written in.', 'There were two pages. They\'ve told you what was on the other one, and you agreed that it could wait.', 'It was read to you over the coffee.',
];
const MORE = ['The rest was what it always is.', 'Everything else on the page you\'d read before, with other names in it.', 'There were some other matters, and they went the way that they went the last time.'];
/** The page for the month: each matter once, and only what he hasn't been shown before. Undefined when there's nothing on it worth a page. */
function page(c: Ctx, all: string[], late: boolean): string | undefined {
  const r = R(c.w), told = (r.told ??= []), fresh: { k: string; t: string }[] = []; let old = 0;
  for (const t of all) { const k = gist(t); if (told.includes(k) || fresh.some((x) => x.k === k)) old++; else fresh.push({ k, t }); }
  if (!fresh.length || (fresh.length < 2 && !late)) return undefined;
  const show = fresh.slice(-6); r.told = [...told, ...show.map((x) => x.k)].slice(-60);
  return [anew(c, 'v2:month:open', OPENS), ...show.map((x) => x.t), ...(old + fresh.length > show.length ? [anew(c, 'v2:month:more', MORE)] : [])].join('\n\n');
}

export const runsView = (z: Z) => ({ on: !!z.o && orgOf(z.w, z.o).tier <= 2, leads: leads(z.w, z.o), rows: DOMAINS.map((d) => ({ key: d.key, label: d.label, line: d.line, who: z.o ? d.who(z.w, z.o)?.id : undefined, else: d.else, mode: modeOf(z.w, d.key), off: !!d.ranks && !d.ranks.includes(z.me.rank) })), log: lines(z.w, z.w.day - 100).slice(-12).reverse() });
export const runs: Part = {
  key: 'runs', pages: { runs: runsView },
  wire: () => director.add(new Notice('v2_month', { stamp: 'THE MONTH', art: 'paper', domain: 'notices', title: (s) => anew(s.c, 'v2:month:t', HEADS), words: (s) => String(s.x.text) })),
  commands: { run: (c, arg) => { const a = arg as { key: keyof Delegation; mode: RunMode }, w = c.w; if (!DOMAINS.some((d) => d.key === a.key)) return undefined; R(w).mode[a.key] = a.mode; (w.player.delegate ??= {})[a.key] = a.mode !== 'ask'; return undefined; } },
  // a month with nothing new in it waits for the next one, for a quarter at the most
  month: (c: Ctx) => {
    const { w } = c, r = R(w); if (w.player.auto || !DOMAINS.some((d) => d.key !== 'notices' && modeOf(w, d.key) === 'after')) { r.seen = w.day; return; }
    const late = w.day - r.seen > 85, text = page(c, lines(w, r.seen, modeOf(w, 'notices') === 'after').map((x) => x.t).filter((t) => !/^You were overseas/.test(t)), late); if (text || late) r.seen = w.day;
    if (text) raise(c, 'v2_month', { text });
  },
};
