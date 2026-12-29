// What the cards of arrests and trials share: the case that they are about, the men who can be sent, the words that are worked out from
// the file, and a card that shows a price on an answer without closing it, and does nothing once the matter has gone.
import { AGENCY_LABEL, bestLawyer, caseFor, defendantOf } from '../../law';
import { members } from '../../outfits';
import { seatsOf } from '../../seats';
import { has } from '../../stories/kit';
import { nm, numberWord } from '../../text';
import { isAlive, skill, type Ctx } from '../../world';
import { dateOf } from '../../calendar';
import { jobNoun } from '../../jobs';
import { JOB } from '../../data/jobs';
import type { Cast } from '../../director';
import { NotePart } from '../../directors/parts';
import type { DecisionOption, Person } from '../../types';
import type { CardDef } from '../card';
import { EVENT } from '../formula';
import { SceneCard } from '../scene';
import { addWords } from '../say';
import type { Stage } from '../stage';

/** Something that whoever brings the letter always gives, and that is kept as it is. */
export const given = () => new NotePart(() => 0);

export const theCase = (s: Stage) => caseFor(s.w, s.n('inv'));
/** The player, in the dock. */
export const dock = (s: Stage) => { const i = theCase(s); return i ? defendantOf(i, s.you.id) : undefined; };
export const outfit = (s: Stage) => (s.you.outfitId !== null ? s.w.outfits[s.you.outfitId] : undefined);
/** The men who could be sent: soldiers and capos who are out, and are none of these. */
export const hands = (s: Stage, ...not: number[]): Person[] => { const o = outfit(s); return o ? members(s.w, o).filter((m) => (m.rank === 'soldier' || m.rank === 'capo') && !m.inside && m.id !== s.you.id && !not.includes(m.id)) : []; };
/** The one with the most nerve. */
export const best = (s: Stage, ...not: number[]) => hands(s, ...not).sort((a, b) => skill(b, 'nerve') - skill(a, 'nerve'))[0];
/** Where an answer's doing has got to, for its endings to ask. */
export const came = (what: string) => (s: Stage) => s.x.out === what;

const lead = (s: Stage) => { const i = s.x.inv === undefined ? undefined : theCase(s); return i ? s.w.people[i.lead] : undefined; };
/** The guard who makes the offer, if there is a name for him. */
const guard = (s: Stage) => { const id = seatsOf(s.w).find((y) => y.id === s.n('guard'))?.holder; return id === undefined ? undefined : s.w.people[id]; };
const job = (s: Stage) => (s.w.jobs ?? []).find((j) => j.id === s.n('job'));
const years = (s: Stage) => s.n('years');

addWords({
  /** By his surname: the best in the city is nobody who can be looked up. */
  triallawyer: (s) => bestLawyer(s.w).split(' ').pop()!,
  trialagency: (s) => { const i = theCase(s); return i ? AGENCY_LABEL[i.agency] : 'the law'; },
  trialfamily: (s) => { const i = theCase(s); return (i && s.w.outfits[i.outfit]?.name) || 'the family'; },
  trialleadfull: (s) => nm(lead(s)), trialleadname: (s) => { const q = lead(s); return q ? `${q.first} ${q.last}` : 'the man'; },
  trialleadhe: (s) => (lead(s)?.sex === 'f' ? 'she' : 'he'), trialleadhis: (s) => (lead(s)?.sex === 'f' ? 'her' : 'his'),
  trialdriver: (s) => (lead(s) ? nm(lead(s)) : 'A man in a grey suit'),
  trialcharge: (s) => dock(s)?.charge ?? 'something',
  trialmancharge: (s) => { const i = theCase(s), m = s.p('man'); return (i && m && defendantOf(i, m.id)?.charge) || 'something'; },
  /** The sentence, in words. */
  trialyears: (s) => `${numberWord(years(s))} ${years(s) === 1 ? 'year' : 'years'}`,
  /** and in figures. */
  trialterm: (s) => `${years(s)} ${years(s) === 1 ? 'year' : 'years'}`,
  trialjob: (s) => { const j = job(s), def = j ? JOB[j.def] : undefined; return def ? jobNoun(def.key) : 'the job'; },
  trialpleaded: (s) => `${s.n('plea')} ${s.n('plea') === 1 ? 'year' : 'years'}`,
  /** Whose cooking he ate at the alibi's table. */
  trialcook: (s) => { const q = s.p('alibi')!; return `${q.sex === 'm' ? 'his' : 'her'} ${isAlive(s.w.people[q.spouse ?? -1]) ? (q.sex === 'm' ? "wife's" : "husband's") : 'own'}`; },
  trialjobhood: (s) => s.w.hoods[job(s)?.hood ?? -1]?.name ?? 'the avenue',
  /** The year that an informer began. */
  trialsince: (s) => String(dateOf(s.w.informants?.find((i) => i.person === s.p('rat')?.id)?.since ?? s.w.day).y),
  trialguard: (s) => { const g = guard(s); return g ? `${nm(g)}, who has the guards on the late shift,` : 'A guard on the late shift'; },
  trialguardhe: (s) => (guard(s)?.sex === 'f' ? 'she' : 'he'),
  /** The men who knew, and the first of them who isn't the player. */
  trialnames: (s) => told(s).slice(0, 5).map((id) => nm(s.w.people[id])).join(', '),
  trialfirst: (s) => s.w.people[suspects(s)[0]]?.first ?? 'him',
  trialtold: (s) => String(s.x.told ?? ''),
  trialgone: (s) => s.w.people[s.n('gone')]?.first ?? 'he',
  trialgun: (s) => s.w.people[s.n('gun')]?.first ?? 'one of yours',
});
export const told = (s: Stage) => JSON.parse(String(s.x.names ?? '[]')) as number[];
export const suspects = (s: Stage) => told(s).filter((id) => id !== s.you.id);
export const merciful = (s: Stage) => has(s.you, 'merciful');

type Under = Record<string, (s: Stage) => string | undefined>;
interface How {
  /** What has to be left for an answer to do anything at all. */
  open?: (s: Stage) => boolean;
  /** What is written beside an answer that can still be given. */
  noted?: Under;
  /** And beside one that can't. */
  shut?: Under;
}
/** A letter of the law: news, which doesn't wait. */
export class Matter extends SceneCard {
  constructor(id: string, def: CardDef, private readonly how: How = {}) { super(id, { formula: EVENT, waits: null, ...def }); }
  options(c: Ctx, x: Cast): DecisionOption[] {
    const s = this.stage(c, x);
    return super.options(c, x).map((o) => {
      const no = this.how.shut?.[o.key]?.(s), note = this.how.noted?.[o.key]?.(s);
      return no !== undefined ? { ...o, req: no, off: true } : note !== undefined ? { ...o, req: note } : o;
    });
  }
  resolve(c: Ctx, x: Cast, key: string) { return this.how.open && !this.how.open(this.stage(c, x)) ? undefined : super.resolve(c, x, key); }
}
