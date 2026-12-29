// What a choice in the middle of a job can do, besides its money and its odds. Each is one object: the words for it, before the player
// chooses, and what it does, in the same small results that the letters use (cards/results.ts) wherever they mean the same thing. A crime
// gives it by name (`fx: 'mercy'`). A new one is a new entry here, and nothing in jobs.ts changes.
import { Bond, Dread, Esteem, Heat, Name, Owes, Result, Rises, Slight, Standing, Wound, type Does } from './cards/results';
import { Stage } from './cards/stage';
import { JOB } from './data/jobs';
import { jobDeathLine, jobPlace } from './deaths';
import { hooks, pickVictim, pinch } from './jobs';
import { windfall } from './standing';
import { first, He, nm } from './text';
import type { Job, Outfit, Person } from './types';
import { chron, isAlive, P, remember, type Ctx } from './world';

/** The job, as the results see it. The parts are `you`, who leads it; `victim`, whoever is in the way of it; `mate`, the first of the crew; and `boss`. */
export class Night extends Stage {
  readonly crew: Person[]; readonly o?: Outfit;
  private found?: { p?: Person };
  constructor(c: Ctx, readonly job: Job) {
    super(c, {}, {}); (this as { you: Person }).you = c.w.people[job.leader];
    this.crew = job.crew.map((id) => c.w.people[id]).filter(isAlive); this.o = job.outfit !== null ? c.w.outfits[job.outfit] : undefined;
  }
  /** Whoever the trouble is with, or whom the job is done to, or somebody who happened to be there. Only looked for when a result asks. */
  private victim(): Person | undefined {
    const { w, job } = this, named = P(w, job.about), v = P(w, job.target);
    return (this.found ??= { p: named && isAlive(named) ? named : v && isAlive(v) ? v : pickVictim(this.c, job.hood, 'civilian') }).p;
  }
  p(key: string): Person | undefined {
    if (key === 'you') return this.you; if (key === 'victim') return this.victim(); if (key === 'mate') return this.crew[0];
    const b = key === 'boss' && this.o ? P(this.w, this.o.boss) : undefined; return b && b.id !== this.you.id ? b : undefined;
  }
  get where() { return this.w.hoods[this.job.hood]?.name; }
}

// ---- the ones that only a job has. Each may say a sentence.
abstract class OnNight extends Result { abstract on(n: Night): string | void; run(s: Stage) { if (s instanceof Night) this.line = this.on(s) || ''; } line = ''; }
class Beaten extends OnNight { constructor(readonly who: string) { super(); } on(n: Night) { const v = n.p(this.who); if (v) hooks.beating?.(n.c, n.you, v); } }
class Killed extends OnNight { on(n: Night) { const v = n.p('victim'); if (v) { hooks.murder?.(n.c, n.you, v); hooks.outrage?.(n.w, 8, n.job.outfit); } } }
class Outrage extends OnNight { constructor(readonly by: number) { super(); } on(n: Night) { hooks.outrage?.(n.w, this.by, n.job.outfit); } }
class OnTheHouse extends OnNight { constructor(readonly by: number) { super(); } on(n: Night) { if (n.o) hooks.outfitHeat?.(n.o, this.by); } }
/** He owes one that can be called in. */
class Favour extends OnNight { constructor(readonly size: 'small' | 'large', readonly what: string) { super(); } on(n: Night) { const v = n.p('victim'); if (v) hooks.favour?.(n.c, n.you, v, this.size, this.what); } }
class Printed extends OnNight { constructor(readonly kind: 'fire' | 'law', readonly weight: number, readonly head: (n: Night) => string, readonly text: (n: Night) => string) { super(); } on(n: Night) { chron(n.w, { kind: this.kind, head: this.head(n), text: this.text(n), people: [], houses: [], weight: this.weight, public: true }); } }
class Hurt extends OnNight { on(n: Night) { const x = n.crew.length ? n.rng.pick(n.crew) : undefined; if (!x) return; x.health -= n.rng.int(15, 40); return `${first(x)} was hurt.`; } }
class Taken extends OnNight { on(n: Night) { const x = n.crew.length ? n.rng.pick(n.crew) : n.you; pinch(n.c, x, JOB[n.job.def], n.job); return x.id === n.you.id ? '' : `${first(x)} was picked up.`; } }
/** The odds of the rest of it. */
class Worse extends OnNight { constructor(readonly mod: number, readonly heat: number) { super(); } on(n: Night) { n.job.mod = (n.job.mod ?? 0) + this.mod; n.job.heatMod = (n.job.heatMod ?? 0) + this.heat; } }
class Shootout extends OnNight {
  on(n: Night) {
    const { w, rng, job, you } = n;
    if (rng.chance(0.35)) {
      const x = [you, ...n.crew].filter((y) => y.id !== w.player.charId || rng.chance(0.3)), v = x.length ? rng.pick(x) : undefined;
      if (v) {
        v.health -= rng.int(20, 55); if (v.health > 0 || !hooks.die) return `${first(v)} was hit.`;
        const where = jobPlace(w, job); hooks.die(n.c, v, 'killed in a robbery', { place: where, scene: 'job', job: job.def });
        return jobDeathLine(rng, w, v, v.id === w.player.charId, where);
      }
    }
    if (rng.chance(0.25)) { hooks.outrage?.(w, 10, job.outfit); return 'A guard died on the sidewalk. It was in every paper.'; }
  }
}
/** Shots on the avenue, with the player at the wheel. */
class Shots extends OnNight {
  constructor(readonly o: { memory?: Does; you?: boolean; boss?: boolean; life?: boolean; standing?: number }) { super(); }
  on(n: Night) {
    const { w, rng, you: pl } = n, boss = n.p('boss'); if (!boss) return;
    if (this.o.boss) boss.health -= rng.int(20, 40);
    if (this.o.you) pl.health -= rng.int(20, 40);
    if (this.o.memory instanceof Result) this.o.memory.run(n);
    if (this.o.life) hooks.lifeDebt?.(n.c, pl, boss);
    if (this.o.standing === undefined) return;
    windfall(w, pl, this.o.standing);
    chron(w, { kind: 'attempt', head: 'Shots on the avenue', text: `Somebody tried for ${nm(boss)} at a red light. ${nm(pl)} was driving. ${He(boss)} is alive.`, people: [boss.id, pl.id], houses: [boss.houseId, pl.houseId], weight: 3, public: true });
  }
}

/** `words` is what the player is told before he chooses. */
export interface JobResult { words: string; does: Does[] }
const crew = (s: Stage) => (s as Night).crew;
const beaten: JobResult['does'] = [new Beaten('victim')], known = [new Heat(10)], afraid = [new Dread('victim', 'threatened', 22)];
export const RESULTS: Record<string, JobResult> = {
  beat_civ: { words: 'a civilian is beaten', does: beaten },
  beat_victim: { words: 'the mark is beaten', does: beaten },
  kill_civ: { words: 'a dead civilian and a front page', does: [new Killed()] },
  civ_die: { words: 'people die', does: [new Outrage(14), new Printed('fire', 3, (n) => `Fire on ${n.where ?? 'the avenue'}`, (n) => `A fire in the night on ${n.where ?? 'the avenue'}. Two people on the top floor did not get out. The fire marshal has found the gasoline can.`)] },
  cop_shot: { words: 'a policeman is shot and the whole city comes down on you', does: [new Outrage(18), new Heat(40), new OnTheHouse(15), new Printed('law', 4, () => 'Patrolman shot', (n) => `A patrolman was shot on ${n.where ?? 'the avenue'} in the early hours. The commissioner has cancelled all leave.`)] },
  dread_civ: { words: 'a witness is frightened', does: afraid },
  dread_victim: { words: 'the mark is frightened', does: afraid },
  seen: { words: 'somebody has your face', does: known },
  witness: { words: 'there is a witness', does: known },
  menace: { words: 'a harder name on the street', does: [new Name('menace', 3)] },
  mercy: { words: 'somebody owes you for it', does: [new Name('generosity', 3), new Name('honour', 2), new Owes('victim', 'showed_mercy', 20), new Favour('small', 'let them off with what they had, on a job')] },
  hard: { words: 'a name for hardness', does: [new Name('menace', 2), new Name('honour', -2), new Wound('victim', 'took_rent', 14)] },
  honour: { words: 'a little honour', does: [new Name('honour', 3)] },
  outrage: { words: 'the neighbourhood is angry', does: [new Outrage(6)] },
  standing: { words: 'standing for the whole crew', does: [new Standing(3), new Rises(crew, 2)] },
  'standing-': { words: 'a little standing lost', does: [new Standing(-2)] },
  boss_esteem: { words: 'the boss hears who did it', does: [new Esteem('boss', 'kicked_up', 10)] },
  crew1_bond: { words: 'a man of yours is in your debt', does: [new Bond('mate', 'fair_end', 10)] },
  crew1_slight: { words: 'a man of yours resents it', does: [new Slight('mate', 'short_end', 8)] },
  crew1_grudge: { words: 'a man of yours will not forget it', does: [(s) => { const x = s.p('mate'); if (x) remember(s.w, x.id, s.you.id, { kind: 'humiliation', act: 'short_end', w: 18, witnesses: crew(s).length }); }] },
  crew1_beaten: { words: 'you put one of your own on the floor', does: [new Beaten('mate'), new Dread((s) => crew(s).slice(1), 'saw_beating', 10)] },
  hurt_crew: { words: 'one of the crew is hurt', does: [new Hurt()] },
  shootout: { words: 'shooting, and not everybody walks away', does: [new Shootout()] },
  arrest_one: { words: 'one of the crew is picked up', does: [new Taken()] },
  bust: { words: 'the police are waiting', does: [new Worse(-0.6, 6)] },
  debtor: { words: 'a man owes the family', does: [new Favour('large', 'left them their money, on a night when nobody else would have')] },
  /** What it does is to the calendar, and resolveBeat sees to it. */
  delay: { words: 'it happens later', does: [] },
  boss_hurt: { words: '', does: [new Shots({ boss: true, memory: new Esteem('boss', 'stood_by_me', 8) })] },
  boss_saved: { words: '', does: [new Shots({ memory: new Esteem('boss', 'stood_by_me', 24), standing: 6 })] },
  boss_life: { words: '', does: [new Shots({ memory: new Owes('boss', 'saved_life', 45), life: true, standing: 10 })] },
  boss_life_hurt: { words: '', does: [new Shots({ you: true, memory: new Owes('boss', 'saved_life', 45), life: true, standing: 10 })] },
};

/** Taught to jobs.ts at startup (wire.ts). */
export function wireResults() {
  hooks.resultWords = (fx) => RESULTS[fx]?.words ?? '';
  hooks.result = (c, job, fx) => {
    const n = new Night(c, job), out: string[] = [];
    for (const d of RESULTS[fx]?.does ?? []) { if (typeof d === 'function') d(n); else { d.run(n); if (d instanceof OnNight && d.line) out.push(d.line); } }
    return out.join(' ');
  };
}
