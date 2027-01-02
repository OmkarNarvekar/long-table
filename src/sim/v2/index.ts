// The second edition of the sim, put together. Each system is a `Part`; this file only lists them and passes the clock, the
// queries and the commands round. To add a system: write the part, add it to PARTS.
import { TRAITS } from '../data/traits';
import { MORE_LINES } from '../text';
import { MEMORIES } from './data/memories';
import { extend, type Extension } from '../ext';
import { Live, Notice } from '../cards/live';
import type { Stage } from '../cards/stage';
import { director } from '../director';
import { V2_LETTERS } from './letters';
import { paper } from '../paper';
import type { CallCount } from '../viewtypes';
import type { World } from '../types';
import { above, orgOf, teach, v2, zOf, perform, type Ctx, type Part } from './kit';
import { ctxOf } from '../world';
import { CYCLE_START } from './cycle';
import { income, isUp } from './office';
import { named } from './named';
import { reads } from './member';
import { coloursOf } from './colours';
import { successor } from './inherit';
import { guarded } from './warboard';
import { BOARD_MEMORY, idea, installWork, premise } from './work';
import { follows, jobOver } from './after';
import { sentOver } from './high/stand';
import { jobLapsed, jobMade, knows } from './heard';
import { wears } from './own/wears';
import { rulesOfChairs } from './chairs/page';
import { castNow, named as namedScene } from './casting';
import { answered } from './outing';
import { atTheDoor } from './homes/homes';
import { ground, local } from './homes/ground';
import { addressOf } from './homes/where';
import { PARTS, brief, mayTake } from './parts';
import { roadIncome } from './road/road';

const pages: Record<string, NonNullable<Part['pages']>[string]> = {}, commands: Record<string, NonNullable<Part['commands']>[string]> = {};
const each = (c: Ctx, on: 'day' | 'week' | 'quarter' | 'year') => { if (c.w.v2) for (const p of PARTS) p[on]?.(c); };

// News that any part of the second edition has to give, and the once that somebody explains a thing. Whoever raises them writes them.
const titled = (s: Stage) => String(s.x.title), written = (s: Stage) => String(s.x.text);
const note = new Notice('v2_note', { post: true, stamp: 'A NOTE', art: 'paper', domain: 'notices', title: titled, words: written, ok: 'Put it away' });
class Lesson extends Live<true> { protected matter(): true { return true; } }
const lesson = new Lesson('v2_teach', {
  stamp: 'A WORD', art: 'paper', waits: null, title: titled, words: written, auto: 'ok',
  choices: () => [{ key: 'ok', label: 'I see' }, { key: 'skip', label: 'I\'ll work it out', hint: 'No more of these explanations.' }],
  chosen: (s, _m, k) => { if (k === 'skip') s.w.v2!.taught.all = s.w.day; },
});

const second: Extension = {
  wire: () => {
    director.add(note, lesson);
    director.add(...V2_LETTERS);
    paper.knows({
      politics: { one: 'a turn in politics', many: 'turns in politics' },
      cycle: { one: 'a change in the weather', many: 'changes in the weather' },
    });
    for (const p of PARTS) { p.wire?.(); Object.assign(pages, p.pages); Object.assign(commands, p.commands); }
  },
  prepare: (o) => ({ ...o, lightPopulation: Math.max(o.lightPopulation ?? 0, 3300) }),
  found: (c, opts) => {
    c.w.v2 = { ver: 1, orgs: {}, deals: [], temp: {}, cycle: { ...CYCLE_START, since: c.w.day }, offices: {}, boards: [], feuds: [], killings: [], calls: [], rulings: [], law: { umbrellas: [], file: [], quietDone: [], scalps: [] }, taught: {}, start: opts.path ?? '' };
    for (const p of PARTS) p.found?.(c, opts);
  },
  // a later start: whoever the city was lived through before is nobody to this player, who hasn't inherited anything from him
  begin: (c, opts, year) => { const v = c.w.v2; if (v) { delete v.was; delete v.days; delete v.owed; delete v.story; } return PARTS.some((p) => p.begin?.(c, opts, year)); },
  joined: (c, o, p) => { if (c.w.v2) for (const x of PARTS) x.joined?.(c, o, p); },
  day: (c) => each(c, 'day'), week: (c) => each(c, 'week'), quarter: (c) => each(c, 'quarter'), year: (c) => each(c, 'year'),
  month: (c, m) => { if (c.w.v2) for (const p of PARTS) p.month?.(c, m); },
  jobMade: (c, job) => { if (c.w.v2) jobMade(c, job); }, jobOver: (c, job) => (c.w.v2 ? [...jobOver(c, job), ...PARTS.flatMap((p) => p.jobOver?.(c, job) ?? [])] : []), sentOver: (c, job, caught) => sentOver(c, job, caught), jobLapsed: (c, job) => { if (c.w.v2) jobLapsed(c, job); },
  charged: (c, inv) => { if (c.w.v2) for (const p of PARTS) p.charged?.(c, inv); }, leaned: (c, who, size, what) => { if (c.w.v2) for (const p of PARTS) p.leaned?.(c, who, size, what); },
  beatRaised: (c, job) => { if (c.w.v2 && job.beat) job.about = castNow(c, job, job.beat)?.id; },
  beatAnswered: (c, job, beat, key, r) => { if (!c.w.v2) return undefined; job.about = undefined; return answered(c, job, beat, key, r); },
  lettered: (c, d) => { if (c.w.v2) for (const p of PARTS) p.lettered?.(c, d); }, lettersAnswered: (c, d, label) => { if (c.w.v2) for (const p of PARTS) p.lettersAnswered?.(c, d, label); },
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
  TRAITS.blinded = { key: 'blinded', label: 'Blind', group: 'earned', desc: 'Drank something at a party. Knows everybody by their feet.', skills: { discretion: 1, nerve: -2 } };
  installWork();
  extend(second, {
    ground: (w, o, v) => (w.v2 ? ground(w, o, v) : 0), local: (w, p, hood) => (w.v2 ? local(w, p, hood) : 0),
    address: (w, p) => (w.v2 ? addressOf(w, p) : undefined), atTheDoor: (w) => (w.v2?.homes ? atTheDoor(w) : 1),
    elsewhere: (w) => (w.v2 ? ['kit', 'home'] : []),
    // nothing on the board or on his plate is counted for him: hours, hurt men and people are the only limits
    boardMost: Infinity, carry: (w) => (w.v2 ? 999 : undefined), follows: (w, job) => (w.v2 ? follows(w, job) : 1), trespass: (w, job) => !w.v2 || !!w.player.auto || !w.v2.work?.faces[job.id],
    // work turns up all over the city. How near it is counts for less than how well he knows the streets
    scene: (w, job, beat, text) => (w.v2 ? namedScene(w, job, beat, text) : text),
    reach: (w, p, hood, near) => (w.v2 && p.id === w.player.charId ? Math.max(near, 0.12 + knows(w, hood) * 0.005) : near),
    boardMemory: BOARD_MEMORY, table: { fresh: [1, 2], most: 7 }, premise: (c, def, hood, usual, told) => (c.w.v2 ? premise(c, def, hood, usual, told) : undefined), idea: (w, def, month) => (w.v2 ? idea(w, def, month) : undefined),
    ...rulesOfChairs, wears, successor, reads, colours: (w: World) => (w.v2 ? coloursOf(w) : undefined), lightTarget: () => 3300, fullBudget: () => 520, ownGangs: (w: World) => !w.v2, ownQuarrels: (w: World) => !w.v2, guarded: (w, t, by) => guarded(w, t, by), above: (w) => (w.v2 ? above(w) : undefined), mayTake, income: (w, o, racket, hood) => income(w, o, racket, hood) * roadIncome(w, racket, hood), offCrew: (w, p) => !!w.v2 && isUp(w, p),
    // the oath belongs to the two bigger sizes: a street gang has friends, and nobody in it is made
    mayMake: (w, o) => !w.v2 || orgOf(w, o).tier <= 2,
    keep: (w) => (w.v2 ? PARTS.flatMap((p) => [...(p.keep?.(w) ?? [])]) : []),
  });
}
export { teach, v2 };
