// The second edition of the sim, put together. Each system is a `Part`; this file only lists them and passes the clock, the
// queries and the commands round. To add a system: write the part, add it to PARTS.
import { TRAITS } from '../data/traits';
import { MORE_LINES } from '../text';
import { MEMORIES } from './data/memories';
import { extend, type Extension } from '../ext';
import { registerSpecs, evOpt } from '../events';
import type { CallCount } from '../viewtypes';
import type { World } from '../types';
import { above, teach, v2, zOf, perform, type Ctx, type Part } from './kit';
import { ctxOf } from '../world';
import { CYCLE_START } from './cycle';
import { income, isUp } from './office';
import { named } from './named';
import { reads } from './member';
import { coloursOf } from './colours';
import { successor } from './inherit';
import { guarded } from './warboard';
import { BOARD_MEMORY, idea, installWork, premise } from './work';
import { PARTS, brief, mayTake } from './parts';

const pages: Record<string, NonNullable<Part['pages']>[string]> = {}, commands: Record<string, NonNullable<Part['commands']>[string]> = {};
const each = (c: Ctx, on: 'day' | 'week' | 'quarter' | 'year') => { if (c.w.v2) for (const p of PARTS) p[on]?.(c); };

const second: Extension = {
  wire: () => {
    registerSpecs({
      v2_note: { title: (_c, x) => String(x.title), text: (_c, x) => String(x.text), options: () => [evOpt('ok', 'Put it away')], resolve: () => {} },
      v2_teach: { title: (_c, x) => String(x.title), text: (_c, x) => String(x.text), options: () => [evOpt('ok', 'I see'), evOpt('skip', 'I\'ll work it out', 'No more of these explanations.')], resolve: (c, _x, k) => { if (k === 'skip') (c.w.v2!.taught.all = c.w.day); } },
    }, { v2_note: 'notices' });
    for (const p of PARTS) { p.wire?.(); Object.assign(pages, p.pages); Object.assign(commands, p.commands); }
  },
  prepare: (o) => ({ ...o, lightPopulation: Math.max(o.lightPopulation ?? 0, 3300) }),
  found: (c, opts) => {
    c.w.v2 = { ver: 1, orgs: {}, deals: [], temp: {}, cycle: { ...CYCLE_START, since: c.w.day }, offices: {}, boards: [], feuds: [], killings: [], calls: [], rulings: [], law: { umbrellas: [], file: [], quietDone: [], scalps: [] }, taught: {}, start: opts.path ?? '' };
    for (const p of PARTS) p.found?.(c, opts);
  },
  begin: (c, opts, year) => PARTS.some((p) => p.begin?.(c, opts, year)),
  joined: (c, o, p) => { if (c.w.v2) for (const x of PARTS) x.joined?.(c, o, p); },
  day: (c) => each(c, 'day'), week: (c) => each(c, 'week'), quarter: (c) => each(c, 'quarter'), year: (c) => each(c, 'year'),
  month: (c, m) => { if (c.w.v2) for (const p of PARTS) p.month?.(c, m); },
  holding: (w) => !!w.v2 && PARTS.some((p) => p.holding?.(w)),
  query: (w, page, arg) => (w.v2 ? named(w, pages[page]?.(zOf(ctxOf(w)), arg)) : undefined),
  command: (c, act, arg) => {
    if (!c.w.v2) return undefined;
    if (act === 'do') { const a = arg as { key: string; arg?: string }; return perform(c, a.key, a.arg); }
    return commands[act]?.(c, arg);
  },
  calls: (w) => (w.v2 ? Object.assign({}, ...PARTS.map((p) => p.calls?.(w) ?? {})) as Record<string, CallCount | undefined> : {}),
  brief: (w) => (w.v2 ? brief(w) : undefined),
};

export function installV2() {
  Object.assign(MORE_LINES, MEMORIES);
  TRAITS.standup.label = 'Straight';                 // "stand-up guy" is a title in v2, and has to be earned
  installWork();
  extend(second, {
    boardMemory: BOARD_MEMORY, table: { fresh: [1, 2], most: 7 }, premise: (c, def, hood, usual, told) => (c.w.v2 ? premise(c, def, hood, usual, told) : undefined), idea: (w, def, month) => (w.v2 ? idea(w, def, month) : undefined),
    successor, reads, colours: (w: World) => (w.v2 ? coloursOf(w) : undefined), lightTarget: () => 3300, fullBudget: () => 520, ownGangs: (w: World) => !w.v2, ownQuarrels: (w: World) => !w.v2, guarded: (w, t, by) => guarded(w, t, by), above: (w) => (w.v2 ? above(w) : undefined), mayTake, income, offCrew: (w, p) => !!w.v2 && isUp(w, p),
    keep: (w) => (w.v2 ? PARTS.flatMap((p) => [...(p.keep?.(w) ?? [])]) : []),
  });
}
export { teach, v2 };
