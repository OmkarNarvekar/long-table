// The page about the story: who it's about, what is open, and how the ones that are over came out. It says what he could know: what they
// want if he has the measure of them, that there is something they'd rather he didn't know, and what they'd say of him.
import { fmtMonth } from '../../calendar';
import { intelOn } from '../../view';
import { secretPhrase } from '../../player';
import { his, nm } from '../../text';
import { ctxOf, getRel } from '../../world';
import { me, P, type Person, type World, type Z } from '../kit';
import { runOf } from '../scenes/kit';
import { byStory } from './asked';
import { onTheirMind, sayMemory } from './echo';
import { natures, storyOf, warmth, type Nature } from './people';

export interface LeadView { id: number; want?: string; hides?: string; told?: boolean; between?: string; warm: number; word: string; n: number }
export interface OpenView { who: number; other?: number; ask: string; tip: string; since: string; why: string; near: number; word: string; log: { when: string; t: string; a?: string; own?: boolean }[] }
export interface DoneView { who: number; ask: string; line?: string; when: string; left?: boolean; by?: string }
export interface StorylinesView { leads: LeadView[]; open: OpenView[]; done: DoneView[]; known: { key: Nature; line: string }[] }

const first = (w: World, id?: number) => P(w, id)?.first;
/** What they want, and it's never said as a plan. */
function wants(w: World, p: Person): string {
  const t = first(w, p.ambition.target), to = p.ambition.target === w.player.charId ? 'you' : t;
  switch (p.ambition.kind) {
    case 'rise': return 'To be somebody in the outfit';
    case 'chair': return 'The chair at the top of the table';
    case 'avenge': return to ? `To be even with ${to}` : 'To be even with somebody';
    case 'wealth': return 'Money, and not to have to ask for it';
    case 'legit': return 'To be out of all this, with a shop';
    case 'children': return 'Something better for the children';
    default: return 'To be left in peace';
  }
}
const KNOWN: Record<Nature, string> = { soft: 'People say that you let everybody off.', hard: 'People are afraid of you, and it has begun to show.', false: 'People say that your word isn\'t any good.' };
const NEAR = ['Only just asked', 'Early days', 'Something is going to happen', 'It won\'t be long', 'Any day now'];
const feel = (n: number, p: Person) => (n >= 30 ? 'would do a lot for you' : n >= 8 ? 'thinks well of you' : n > -8 ? `hasn't made up ${his(p)} mind` : n > -30 ? 'holds something against you' : 'hates you');

/** The book has him by name. On his own page it's told to him. */
function toHim(w: World, line: string): string {
  const y = me(w), names = [nm(y), `${y.first} ${y.last}`]; let out = line;
  for (const n of names) out = out.split(`${n}'s`).join('your').split(n).join('you');
  return out.replace(/\byou was\b/g, 'you were').replace(/(^|[.?!] )y(ou)/g, '$1Y$2');
}
export function storylines(z: Z): StorylinesView {
  const { w } = z, c = ctxOf(w), s = storyOf(w);
  return {
    leads: s.leads.filter((l) => P(w, l.id)).map((l): LeadView => {
      const p = w.people[l.id], deep = intelOn(w, l.id).level, warm = warmth(w, p, 3650), m = onTheirMind(c, p) ?? getRel(w, p.id, w.player.charId)?.mems[0], sec = p.secrets.find((x) => x.knownBy.includes(w.player.charId));
      return { id: l.id, warm: Math.round(Math.max(-60, Math.min(60, warm))), word: feel(warm, p), n: l.n, ...(deep >= 1 ? { want: wants(w, p) } : {}), ...(m ? { between: sayMemory(c, p, m) } : {}), ...(sec ? { hides: `${secretPhrase(w, p, sec.kind, sec.about)}.`, told: true } : p.secrets.length ? { hides: `There's something that ${p.first} would rather you didn't know.` } : {}) };
    }),
    open: s.open.map((q): OpenView => {
      const a = byStory(q.story), r = runOf(w, q.run), near = r?.at ? a?.near[r.at] ?? 1 : 0;
      // it isn't a question to him until somebody has asked it
      return { who: q.who, ...(q.other !== undefined && P(w, q.other) ? { other: q.other } : {}), ask: q.ask, tip: (a?.tip ?? '').replace(/\{who\}/g, first(w, q.who) ?? 'They'), since: fmtMonth(q.since), why: q.why, near, word: NEAR[near], log: q.log.slice(-8).reverse().map((b) => ({ when: fmtMonth(b.day), t: b.t, ...(b.a ? { a: b.a } : {}), ...(b.own ? { own: true } : {}) })) };
    }).filter((q) => q.near > 0),
    done: s.done.slice(-8).reverse().map((d): DoneView => ({ who: d.who, ask: d.ask, when: fmtMonth(d.day), ...(d.line ? { line: d.you === w.player.charId ? toHim(w, d.line) : d.line } : {}), ...(d.left ? { left: true } : {}), ...(d.you !== w.player.charId ? { by: first(w, d.you) } : {}) })),
    known: natures(w).map((k) => ({ key: k, line: KNOWN[k] })),
  };
}
