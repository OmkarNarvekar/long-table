// The Director. It asks the sub-directors what they have, chooses, picks the day and hands over. It doesn't know what a letter is, or a
// rank, or who works for it: all of that belongs to the ones it hires (`hire`). It never changes what happens. A scene that can wait is
// held for a quiet morning, and is told then if it is still true. Who is playing, what is lying in front of him, who knows whom and how much
// quiet there should be are all told to it from outside (`open`).
import type { World } from '../types';
import type { Ctx } from '../world';
import { CastingOffice } from './casting';
import type { Chooser } from './chooser';
import type { House } from './house';
import { notes, type Dir, type Pace } from './pace';
import type { Cast, Report, Scene, StandIn, SubDirector, Word } from './scene';

export class Director {
  private readonly byName = new Map<string, Scene>();
  private readonly subs: SubDirector[] = [];
  private readonly standIns: StandIn[] = [];
  private asking = false;
  /** Names that two scenes have used without either saying so: one has written over the other. */
  readonly clashes: string[] = [];
  readonly office = new CastingOffice((c) => this.inUse(c));
  private house!: House; private chooser!: Chooser; pace!: Pace;
  /** The house that it plays in, how much quiet there is to be, and how it makes up its mind. Before anything else. */
  open(x: { house: House; pace: Pace; chooser: Chooser }) { this.house = x.house; this.pace = x.pace; this.chooser = x.chooser; return this; }

  hire(...subs: SubDirector[]) {
    for (const s of subs) { if (this.subs.includes(s)) continue; this.subs.push(s); this.add(...s.scenes()); this.standIns.push(...s.standIns()); }
  }
  /** Whoever answers in the player's place, in the order that they are asked. */
  standBy(...xs: StandIn[]) { this.standIns.push(...xs); }
  add(...scenes: Scene[]) {
    for (const s of scenes) {
      const had = this.byName.get(s.id);
      if (had && !s.replaces) this.clashes.push(s.id);
      this.byName.set(s.id, s);
    }
  }
  scene(id: string): Scene | undefined { return this.byName.get(id); }
  names(): string[] { return [...this.byName.keys()]; }

  // ---------------------------------------------------------------- asking and choosing

  /** Is there room for something that nobody is waiting for? Whoever has a small thing of his own to say asks this, and not how full a desk is. */
  room(w: World): boolean { return this.house.seat(w) === 'here' && !this.full(w); }
  /** Has he as much in front of him already as he should have? */
  full(w: World): boolean { return this.house.lying(w).length >= this.pace.rules.desk; }
  /** Is there nothing in front of him at all? For the next step of something that wants him to itself. */
  clear(w: World): boolean { return !this.house.lying(w).length; }

  /** Once a month everybody is asked what they have. The best of it is played, and then the best of what is left, for as long as there is room. */
  askRound(c: Ctx) {
    const { w } = c;
    if (this.house.seat(w) === 'nobody') { for (const s of this.subs) s.alone(c); return; }
    if (!this.room(w)) return;
    this.steer(c);
    const willing = this.subs.filter((s) => s.ready(c));
    for (let i = 0; i < this.pace.rules.round && willing.length && this.room(w); i++) { const by = this.play(c, willing); if (!by) return; willing.splice(willing.indexOf(by), 1); }
  }
  /** Asks only these, and plays what is chosen. `now`: it isn't held for a quiet morning. False if they had nothing. */
  ask(c: Ctx, of: SubDirector[], now = false): boolean { return !!this.play(c, of.filter((s) => s.ready(c)), now); }
  private play(c: Ctx, of: SubDirector[], now = false): SubDirector | undefined {
    const x = this.chooser.choose(c, of, (by, pitch) => (by.cast ? by.cast(c, pitch) : this.office.fill(c, pitch.scene, pitch.given, true)));
    if (!x) return undefined;
    this.office.keep(c, x.pitch.scene, x.cast, x.pitch.given);
    if (x.why) notes(c.w).why = { kind: x.pitch.scene.id, day: c.w.day, because: x.why };
    x.by.chosen(c, x.pitch);
    this.bring(c, x.pitch.scene.id, x.cast, now);
    return x.by;
  }
  /** Once a month it looks at what is on its way already. In flat years the nearest of them comes sooner, and after too much the next one waits.
   *  It adds nothing and settles nothing: the trouble was coming, and how it ends is up to the people in it. One at a time, and seldom. */
  private steer(c: Ctx) {
    const { w } = c, d = notes(w), { rules } = this.pace, arc = this.pace.arc(w, d);
    if (w.day - (d.moved?.day ?? -999) < rules.steer) return;
    const flat = arc.phase === 'breaking' && w.day - d.quietSince >= rules.flat && !d.held.length, full = arc.phase === 'resting';
    if (!flat && !full) return;
    const all = this.subs.flatMap((s) => s.brewing(c)), gap = rules.shift;
    const x = flat ? all.filter((b) => b.day - w.day > gap / 2).sort((a, b) => a.day - b.day || b.size - a.size)[0] : all.filter((b) => b.day - w.day <= gap / 2).sort((a, b) => b.size - a.size)[0];
    if (!x) return;
    const to = flat ? w.day + c.rng.int(1, 9) : Math.max(x.day, w.day) + gap;
    d.moved = { what: x.what, day: w.day, from: x.day, to };
    x.move(c, to);
  }
  /** Says something to the room, and gathers what comes back, in the order that they were hired. One round: whoever answers can't call out in turn. */
  callOut(c: Ctx, word: Word, from?: SubDirector): { by: SubDirector; with: Cast }[] {
    if (this.asking) return [];
    this.asking = true;
    try { return this.subs.flatMap((by) => { const x = by === from ? undefined : by.hears(c, word); return x ? [{ by, with: x }] : []; }); } finally { this.asking = false; }
  }

  // ---------------------------------------------------------------- bringing a scene, now or later

  /** Something has happened, or been chosen. `now`: it has waited long enough. True if it is told, or kept for a quiet morning. */
  bring(c: Ctx, id: string, given: Cast, now = false): boolean {
    const { w } = c, scene = this.byName.get(id);
    if (!scene || !scene.reaches(c)) return false;
    if (this.house.seat(w) === 'nobody') { scene.alone(c, given); return true; }
    const cast = scene.ready(c, given);
    for (const s of this.standIns) if (s.takes(c, scene, cast)) return true;
    // the same thing is not asked twice at once
    if (this.house.lying(w).some((d) => d.kind === id && JSON.stringify(d.ctx) === JSON.stringify(cast))) return false;
    if (!now && this.holds(w, scene, cast)) return true;
    // it is open before it begins, so that one which is over at once has something to report on
    const open = { kind: id, ctx: cast };
    if (scene.runs) (notes(w).open ??= []).push(open);
    const told = scene.open(c, cast);
    if (told) this.shown(w, scene, cast);
    else if (scene.runs) this.shut(notes(w), open);
    return told;
  }
  private holds(w: World, scene: Scene, cast: Cast): boolean {
    if (scene.waits === undefined || scene.urgent(cast)) return false;
    const d = notes(w);
    if (d.forPlayer !== w.player.charId) { d.held = []; d.forPlayer = w.player.charId; }
    if (d.held.length >= this.pace.rules.held || (this.clear(w) && this.pace.quiet(w, d))) return false;
    d.held.push({ kind: scene.id, ctx: cast, day: w.day, urgency: w.day + scene.waits });
    w.metrics.directorHeld++;
    return true;
  }
  private shown(w: World, scene: Scene, cast: Cast) {
    const d = notes(w);
    if (scene.waits !== undefined) d.lastFlavour = w.day; else d.lastCrisis = w.day;
    d.longestQuiet = Math.max(d.longestQuiet, w.day - d.quietSince);
    d.quietSince = w.day;
    d.shown.push(w.day);
    if (d.shown.length > 24) d.shown.shift();
    const who = scene.who(cast).filter((x) => x !== w.player.charId);
    (d.told ??= []).push({ kind: scene.id, day: w.day, tone: scene.tone, size: scene.size, ...(scene.like.length ? { like: [...scene.like] } : {}), ...(who.length ? { who } : {}) });
    if (d.told.length > 40) d.told.shift();
  }
  /** Daily: if the desk is clear and the moment is right, or a held scene can't wait any longer, one is told. */
  daily(c: Ctx) {
    const { w } = c;
    if (!w.director?.held.length || !this.clear(w)) return;
    const seat = this.house.seat(w); if (seat === 'nobody') return;
    const d = notes(w);
    if (d.forPlayer !== w.player.charId) { d.held = []; d.forPlayer = w.player.charId; return; }
    if (seat === 'gone') return;
    d.held.sort((a, b) => a.urgency - b.urgency);
    const next = d.held[0];
    if (!this.pace.quiet(w, d) && w.day < next.urgency) return;
    d.held.shift();
    const scene = this.byName.get(next.kind);
    if (scene && !scene.still(c, next.ctx)) return;
    w.metrics.directorReleased++;
    this.bring(c, next.kind, next.ctx, true);
  }

  // ---------------------------------------------------------------- afterwards

  /** A scene that runs is over. How big it was decides how much quiet comes after it. */
  report(c: Ctx, id: string, cast: Cast, r: Report) {
    const { w } = c, d = notes(w);
    this.shut(d, d.open?.find((x) => x.kind === id && JSON.stringify(x.ctx) === JSON.stringify(cast)) ?? d.open?.find((x) => x.kind === id));
    d.quietUntil = Math.max(d.quietUntil ?? 0, w.day + Math.round((r.size ?? 0) * this.pace.rules.afterBig));
    (d.over ??= []).push({ kind: id, day: w.day, ...r });
    if (d.over.length > 24) d.over.shift();
  }
  private shut(d: Dir, x: { kind: string; ctx: Cast } | undefined) { if (x && d.open) { d.open = d.open.filter((y) => y !== x); if (!d.open.length) d.open = undefined; } }
  private inUse(c: Ctx): Set<string> {
    const { w } = c, out = new Set<string>();
    for (const x of [...this.house.lying(w), ...(w.director?.held ?? []), ...(w.director?.open ?? [])]) for (const u of this.byName.get(x.kind)?.uses(x.ctx) ?? []) out.add(u);
    // the player is in all of them, and is only cast in a part that says he can be
    out.delete(`person:${w.player.charId}`);
    return out;
  }

  // ---------------------------------------------------------------- the record

  /** Days since anything reached the desk. */
  quietFor(w: World): number { return w.director ? w.day - w.director.quietSince : 0; }
  /** Monthly: a month in which nothing did is counted, and a scene that was left open with its cast gone is let go. */
  tidy(c: Ctx) {
    const { w } = c;
    if (this.house.seat(w) === 'nobody') return;
    const d = notes(w);
    if (w.day - d.quietSince >= 28) w.metrics.quietMonths++;
    for (const x of d.open ?? []) if (!this.byName.get(x.kind)?.still(c, x.ctx)) this.shut(d, x);
  }
  /** What it is holding, and how it sees the story, for the Back Room's "see the reasoning". */
  view(w: World) {
    const d = notes(w);
    return { held: d.held.map((h) => ({ kind: h.kind, since: h.day, by: h.urgency })), quietDays: w.day - d.quietSince, longestQuiet: d.longestQuiet, arc: this.pace.arc(w, d), why: d.why, moved: d.moved };
  }
}
