// The story that makes itself. Nobody has written it: it is made out of what people want, what he did, and who remembers. This part keeps the
// few people it is about (people.ts), works two scenes together when one of them could be in both (weave, below), asks a question out of it
// (ask.ts) that stays open until it has been answered, and brings up what was done before (echo.ts).
import { director, SubDirector, type Brewing, type Scene, type Weaver } from '../../director';
import { type Ctx, type Part } from '../kit';
import { runOf } from '../scenes/kit';
import { askAfter, askAnew } from './ask';
import { byStory, QUESTIONS } from './asked';
import { echo } from './echo';
import { storylines } from './page';
import { cast, enter, storyOf } from './people';
import { pull, themeOf } from './themes';

const on = (c: Ctx) => !!c.w.v2 && !c.w.player.auto;

export const WEAVER: Weaver = {
  on, again: 0.65, joins: 0.6,
  // whoever a question is open about, and then the rest of the five, the ones he has seen least of first
  faces: (c) => { const s = storyOf(c.w), asked = s.open.flatMap((q) => [q.who, ...(q.other !== undefined ? [q.other] : [])]); return [...new Set([...asked, ...[...s.leads].sort((a, b) => a.n - b.n).map((l) => l.id)])]; },
  // one that he has had lately, whatever it's about, is the last to be tried
  worth: (c, first, then) => (then.scene.post || then.scene.runs || first.pitch.scene.runs ? 0 : pull(themeOf(first.pitch.scene.id), themeOf(then.scene.id)) / (1 + 2 * (c.w.director?.told ?? []).filter((t) => t.kind === then.scene.id).length)),
  joined: (c, first, then, who) => { const p = c.w.people[who]; enter(c, p); askAfter(c, p, first.pitch.scene.id, then.pitch.scene.id); },
};

/** The sub-director with the questions. It offers nothing by itself: they're asked when there is a reason. What it has is what is on its way. */
class Questions extends SubDirector {
  readonly name = 'the questions';
  scenes(): Scene[] { return QUESTIONS.flatMap((q) => q.story.scenes()); }
  brewing({ w }: Ctx): Brewing[] {
    if (!w.v2 || w.v2.story?.you !== w.player.charId) return [];
    return w.v2.story.open.flatMap((q) => { const r = runOf(w, q.run); return !r || r.next === undefined || r.day <= w.day || r.at === undefined ? [] : [{ what: q.story, day: r.day, size: 0.3 + (byStory(q.story)?.near[r.at] ?? 1) * 0.15, move: (_c: Ctx, day: number) => { r.day = day; } }]; });
  }
}

/** Whatever has run its course is written down. */
function close(c: Ctx) {
  const { w } = c, s = storyOf(w);
  for (const q of s.open.filter((o) => !runOf(w, o.run))) {
    const past = [...(w.v2!.scenes?.past ?? [])].reverse().find((x) => x.story === q.story && x.day >= q.since && x.cast.who === q.who);
    s.open = s.open.filter((o) => o !== q);
    // one that was never so much as asked is no loss to anybody
    if (past) s.done.push({ story: q.story, who: q.who, you: s.you, since: q.since, day: w.day, ask: q.ask, ...(past.line ? { line: past.line } : { left: true }) });
    if (s.done.length > 60) s.done.shift();
  }
}

export const story: Part = {
  key: 'story',
  wire: () => { director.hire(new Questions()); director.weave(WEAVER); },
  day: (c) => { if (on(c) && c.w.v2!.story) close(c); },
  month: (c) => { if (!on(c)) return; cast(c); askAnew(c); },
  lettered: echo,
  lettersAnswered: (c, d, label) => {
    if (!on(c)) return;
    const s = storyOf(c.w), scene = director.scene(d.kind), who = new Set(scene && !scene.post ? scene.who(d.ctx) : []);
    for (const l of s.leads) if (who.has(l.id)) l.n++;
    for (const q of s.open) { const own = Number(d.ctx.run) === q.run && d.kind.startsWith(q.story); if (!own && !who.has(q.who)) continue; q.log.push({ day: c.w.day, t: d.title, ...(label ? { a: label } : {}), ...(own ? { own: true } : {}) }); if (q.log.length > 16) q.log.shift(); }
  },
  // whoever it's about stays in the city's books
  keep: (w) => { const s = w.v2?.story; return s ? [...s.leads.map((l) => l.id), ...s.open.flatMap((q) => [q.who, ...(q.other !== undefined ? [q.other] : [])]), ...s.done.flatMap((d) => [d.who, d.you])].filter((id) => w.people[id] !== undefined) : []; },
  pages: { storylines },
};
