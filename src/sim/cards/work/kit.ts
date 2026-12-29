// What the letters about the work share. A letter asks for a job of the player's that is over and still talked about (`Did`), one that is on
// his board (`Coming`), or one that somebody could tell him about (`Tip`), and says what it has to be like, never which: "at night, with a
// victim, and it went wrong". An answer can put a real job on the board (`OnBoard`), with the story it came with.
import { addFacts, Fact, Part, type Cast, type Ref } from '../../director';
import { NotePart, PersonPart, dollars, type AsksPerson } from '../../directors/parts';
import { JOB, type JobDef } from '../../data/jobs';
import { boardOf, bringJob, couldDo, jobNoun, liveDef, placeFit, reachOf } from '../../jobs';

import { memoryLine } from '../../text';
import type { Job, Person, Venue, World } from '../../types';
import { dateOf, MONTHS } from '../../calendar';
import { closeKin, ensureIndex, isJailed, P, type Ctx } from '../../world';
import { ext } from '../../ext';
import { Result } from '../results';
import { speak } from '../say';
import type { Stage } from '../stage';

const you = (w: World): Person => w.people[w.player.charId];
export const jobBy = (w: World, id: Ref | undefined): Job | undefined => (w.jobs ?? []).find((j) => j.id === Number(id));
const place = (w: World, id: number | undefined): Venue | undefined => (id === undefined ? undefined : w.venues.find((v) => v.id === id));
const hoodName = (w: World, h: number) => w.hoods[h]?.name ?? 'the neighbourhood';
/** What a place is called. "A storefront on Cask Street" is "the storefront" to anybody who works in it. */
const named = (w: World, id: number | undefined, h: number) => place(w, id)?.name.replace(/^an? /i, 'the ') ?? hoodName(w, h);

/** Nobody is stopped in the street, or has something left on his table, while he is inside. */
addFacts(new Fact('at liberty', ({ w, p }) => !isJailed(w, p)));
/** When it was over. A night that he goes out on himself (v2) has no day set for it. */
export const over = (j: Job) => j.due ?? j.started ?? j.offered;

// ---- what a job is like. A letter puts these together.
type Like = (d: JobDef, j: Job) => boolean;
/** Somebody had something taken from them, whatever the time of day. */
export const took: Like = (d) => d.cat === 'theft' || d.cat === 'heist';
/** It was done in the dark. */
export const inTheDark: Like = (d) => !!d.dark;
/** It was a building with the doors shut, and a peg to hang a hat on. */
export const shut: Like = (d) => !!d.shut;
/** The same, with a name to it, and not one of the big scores, which have a plan and an end of their own. */
export const shutPlace: Like = (d, j) => !!d.shut && d.cat !== 'heist' && j.venue !== undefined;
/** Somebody who had done nothing to anybody had it done to them, and was frightened. */
export const harmed: Like = (d, j) => d.victim === 'civilian' && !!d.approaches.find((a) => a.key === j.approach)?.harm;

/** A job of the player's that is over. */
export class Did extends Part {
  readonly of = 'job';
  constructor(private readonly q: { came?: boolean; how?: Job['result']; days?: number; like?: Like; also?: (j: Job, c: Ctx) => boolean } = {}) { super(); }
  fits(c: Ctx): [Ref, number][] {
    const { w } = c, { q } = this, you = w.player.charId;
    return (w.jobs ?? []).filter((j) => {
      const d = JOB[j.def], ago = w.day - over(j); if (!j.done || !d || d.war || j.leader !== you || j.held || ago < 5 || ago > (q.days ?? 300)) return false;
      const came = j.result === 'clean' || j.result === 'messy'; if (!came && j.result !== 'failed') return false;
      return (q.came === undefined || q.came === came) && (!q.how || q.how === j.result) && (!q.like || q.like(d, j)) && (!q.also || q.also(j, c));
    }).map((j): [Ref, number] => [j.id, 1]);
  }
  there(c: Ctx, id: Ref | undefined) { return !!jobBy(c.w, id); }
  say(c: Ctx, id: Ref, form = '') { return sayJob(c.w, jobBy(c.w, id)!, form); }
}
/** One that is on his board, and that nobody has started. */
export class Coming extends Part {
  readonly of = 'job';
  constructor(private readonly like: Like = () => true) { super(); }
  fits({ w }: Ctx): [Ref, number][] { return boardOf(w).filter((j) => !JOB[j.def].war && j.meant === undefined && j.expires > w.day + 25 && this.like(JOB[j.def], j)).map((j): [Ref, number] => [j.id, 1]); }
  there({ w }: Ctx, id: Ref | undefined) { return boardOf(w).some((j) => j.id === Number(id)); }
  say(c: Ctx, id: Ref, form = '') { return sayJob(c.w, jobBy(c.w, id)!, form); }
}
/** {job} is "the bank job", {job.place} where it was, {job.when} is "in March", {job.cargo} what was carried off. */
function sayJob(w: World, j: Job, form: string): string {
  const d = JOB[j.def], day = over(j), ago = w.day - day;
  switch (form) {
    case '': return jobNoun(j.def);
    case 'place': return named(w, j.venue, j.hood);
    case 'hood': return hoodName(w, j.hood);
    case 'when': return ago < 12 ? 'last week' : ago < 45 ? 'last month' : `in ${MONTHS[dateOf(day).m]}${ago > 320 ? ` of ${dateOf(day).y}` : ''}`;
    case 'cargo': return d.cargo ?? 'stuff';
    case 'take': return dollars(j.take ?? 0);
    default: throw new Error(`a job can't be said as "${form}"`);
  }
}

/** A job that somebody could tell him about: one that he could really do, where it really is. {what} is "the warehouse", {what.place} its name. */
export class Tip extends Part {
  readonly of = 'tip';
  /** `place`: it has to be somewhere with a door and a name. `where`: and there. */
  constructor(private readonly like: (d: JobDef) => boolean, private readonly q: { place?: boolean; where?: (v: Venue, c: Ctx, so: Cast) => boolean } = {}) { super(); }
  static of(ref: Ref | undefined): { def: string; hood: number; venue?: number } { const [def, hood, venue] = String(ref ?? '').split(':'); return { def, hood: Number(hood), venue: venue ? Number(venue) : undefined }; }
  fits(c: Ctx, so: Cast): [Ref, number][] {
    const { w } = c, p = you(w), mine = p.outfitId, { q } = this;
    // the scores have their own way in, and are never somebody's gossip
    return couldDo(w, p, (d) => d.cat !== 'heist' && this.like(d)).flatMap(({ def, hood, wt }): [Ref, number][] => {
      if (!q.place && !q.where) return [[`${def.key}:${hood}:`, wt]];
      const kinds = def.place.venues; if (q.place && !kinds) return [];
      // the nearest of the places that will do, wherever the work is best this month
      const far = def.victim === 'rival' ? undefined : reachOf(w, p), all = w.venues.flatMap((v): [Venue, number][] => {
        const near = far ? far.get(v.hood) ?? 0 : 1; if (near <= 0 || (kinds && !kinds.includes(v.kind)) || (mine !== null && v.owner === mine) || (v.closedUntil ?? 0) > w.day || (q.where && !q.where(v, c, so))) return [];
        return !far || placeFit(w, def, v.hood, mine === null ? undefined : w.outfits[mine]) > 0 ? [[v, near]] : [];
      }), sum = all.reduce((n, [, x]) => n + x, 0);
      return all.map(([v, near]): [Ref, number] => [`${def.key}:${v.hood}:${v.id}`, (wt * near) / sum]);
    });
  }
  /** It can still be done, and the place is still open, and still theirs. */
  holds(c: Ctx, ref: Ref, so: Cast) {
    const { w } = c, t = Tip.of(ref), v = place(w, t.venue), mine = you(w).outfitId;
    return this.there(c, ref) && (t.venue === undefined || (!!v && !((v.closedUntil ?? 0) > w.day) && (mine === null || v.owner !== mine) && (!this.q.where || this.q.where(v, c, so))));
  }
  there(c: Ctx, ref: Ref | undefined) { const t = Tip.of(ref), d = JOB[t.def], p = you(c.w); return !!d && liveDef(c.w, d, p.outfitId === null ? undefined : c.w.outfits[p.outfitId]) && !boardOf(c.w).some((j) => j.def === t.def); }
  say({ w }: Ctx, ref: Ref, form = '') {
    const t = Tip.of(ref);
    switch (form) {
      case '': return jobNoun(t.def);
      case 'place': return named(w, t.venue, t.hood);
      case 'hood': return hoodName(w, t.hood);
      default: throw new Error(`a job that he could do can't be said as "${form}"`);
    }
  }
}

// ---- the people
/** Nobody of the player's own: his mother isn't a woman he once called on about a debt. */
export const stranger = (w: World, p: Person) => { const him = you(w); return p.id !== him.id && p.houseId !== him.houseId && !closeKin(w, him).includes(p); };
/** Somebody who was on it with him, and isn't of his own house. */
export class CrewOf extends PersonPart {
  constructor(private readonly job = 'job', want: AsksPerson = {}) { super({ age: [16, 120], ...want }); }
  protected pool({ w }: Ctx, so: Cast) { return (jobBy(w, so[this.job])?.crew ?? []).map((id) => w.people[id]).filter((p) => !!p && p.outfitId === you(w).outfitId && stranger(w, p)); }
  protected weigh() { return 1; }
}
/** Whoever it was done to, if it wasn't somebody of his own. */
export class VictimOf extends PersonPart {
  constructor(private readonly job = 'job', want: AsksPerson = {}) { super({ age: [18, 120], life: false, ...want }); }
  protected pool({ w }: Ctx, so: Cast) { const p = P(w, jobBy(w, so[this.job])?.target); return p && stranger(w, p) ? [p] : []; }
  protected weigh() { return 1; }
}
/** Whoever told him about it. */
export class TellerOf extends PersonPart {
  constructor(private readonly job = 'job', want: AsksPerson = {}) { super({ age: [16, 120], ...want }); }
  protected pool({ w }: Ctx, so: Cast) { const p = P(w, jobBy(w, so[this.job])?.giver); return p ? [p] : []; }
  protected weigh() { return 1; }
}
const SORE = new Set(['slight', 'wound', 'humiliation']);
const sorest = (w: World, a: number, b: number) => (w.rels[`${a}>${b}`]?.mems ?? []).filter((m) => SORE.has(m.kind) && m.w >= 5).sort((x, y) => y.w - x.w)[0];
/** Somebody in another outfit who has done something to the player that he remembers. */
export class Foe extends PersonPart {
  constructor(want: AsksPerson = {}) { super({ age: [16, 120], life: true, ...want }); }
  protected pool({ w }: Ctx): Iterable<Person> { const him = you(w); return [...ensureIndex(w).alive].map((id) => w.people[id]).filter((p) => p.outfitId !== null && p.outfitId !== him.outfitId && !!sorest(w, him.id, p.id)); }
  protected weigh({ w }: Ctx, p: Person) { return sorest(w, w.player.charId, p.id)?.w ?? 0; }
}
/** Somebody the player has done something to, and who hasn't forgotten it. He isn't one of his own. */
export class Sore extends PersonPart {
  constructor(want: AsksPerson = {}) { super({ age: [18, 120], ...want }); }
  protected pool({ w }: Ctx): Iterable<Person> { const him = you(w); return [...ensureIndex(w).alive].map((id) => w.people[id]).filter((p) => p.houseId !== him.houseId && (p.outfitId === null || p.outfitId !== him.outfitId) && !!sorest(w, p.id, him.id)); }
  protected weigh({ w }: Ctx, p: Person) { return sorest(w, p.id, w.player.charId)?.w ?? 0; }
}
/** What it was, as the pages tell it: what they did to the player, or what the player did to them. */
export class What extends NotePart {
  constructor(who: string, whose: 'yours' | 'theirs') {
    super(({ w }, so) => {
      const him = you(w), p = P(w, Number(so[who])); if (!p) return '';
      const m = whose === 'yours' ? sorest(w, him.id, p.id) : sorest(w, p.id, him.id); return m ? memoryLine(w, whose === 'yours' ? him : p, m, whose === 'yours') : '';
    });
  }
}

// ---- what an answer does
/** What the job is on the board: the story in it, and what it does to the odds (added), the pay (multiplied) and the heat (added). */
interface Told { key: string; blurb: string; label?: string; after?: string; odds?: number; pay?: number; heat?: number }
/** The job goes on the board. `what` is a `Tip`, or a job that is over and can be done again in the same place. */
export class OnBoard extends Result {
  /** `by` told him, and `target` is whom it is against, wherever he is to be found. */
  constructor(readonly what: string, readonly told: Told, readonly by = 'who', readonly target?: string) { super(); }
  run(s: Stage) {
    const { blurb, label, after, key, ...rest } = this.told, was = jobBy(s.w, s.x[this.what]), t = was ? { def: was.def, hood: was.hood, venue: was.venue } : Tip.of(s.x[this.what]);
    if (!JOB[t.def] || boardOf(s.w).some((j) => j.def === t.def)) return;
    bringJob(s.c, JOB[t.def], t.hood, { key: `w_${key}`, blurb: speak(s, blurb), ...(label ? { label: speak(s, label) } : {}), ...(after ? { after: speak(s, after) } : {}), ...rest }, s.p(this.by), { venue: this.target ? null : t.venue, target: this.target ? s.p(this.target)?.id : undefined });
  }
}
/** Can he do the same thing again, in the same place? */
export const again = (j: Job, { w }: Ctx) => { const p = you(w), v = place(w, j.venue); return !!v && !((v.closedUntil ?? 0) > w.day) && (p.outfitId === null || v.owner !== p.outfitId) && couldDo(w, p, (d) => d.key === j.def).length > 0; };
/** It came from a letter, and this is the story that it came with. */
export const cameWith = (key: string): Like => (_d, j) => j.spin?.key === `w_${key}`;
/** One that is waiting on the board goes easier, or harder. */
export class Easier extends Result {
  constructor(readonly by: number, readonly job = 'job') { super(); }
  run(s: Stage) { const j = jobBy(s.w, s.x[this.job]); if (j) { j.mod = (j.mod ?? 0) + this.by; j.said = (j.said ?? 0) + this.by; } }
}
/** He lets it go. */
export class OffBoard extends Result {
  constructor(readonly job = 'job') { super(); }
  run(s: Stage) { const j = jobBy(s.w, s.x[this.job]); if (j && !j.done) { j.done = true; j.result = 'lapsed'; ext.jobLapsed(s.c, j); } }
}
