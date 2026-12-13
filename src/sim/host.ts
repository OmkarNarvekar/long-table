// The host owns the world and its clock. It runs inside a Web Worker, or on the main thread as a fallback.
import type { Delegation, World } from './types';
import { ctxOf, type Ctx } from './world';
import { newWorld, type NewGameOpts } from './gen';
import { advanceDay } from './tick';
import { boardView, cityView, dossier, houseView, search, summary, visibleChronicle } from './view';
import { performAction } from './player';
import { resolveDecision, sweepDelegated } from './events';
import { CONSOLE_HELP, parseConsole, runCheat, type CheatCmd } from './cheats';
import type { Summary } from './viewtypes';
import { familyView, ledgerView, mapView, venueDetail } from './view2';
import { performBusiness } from './table';
import { migrate } from './migrate';
import { wire } from './wire';
import { jobPlanView, lawView, seatsView, workView, yardView } from './view3';
import { cmdCutout, cmdDropJob, cmdOwnJob, cmdPlanJob, cmdSeat } from './playercmds';
import { performPrisonAction } from './prison';
import type { Job } from './types';
import { cmdWar, warRoomView } from './warroom';

export const SPEEDS = [0, 1, 3, 8, 20, 60]; // days per second

export type Query =
  | { q: 'dossier'; id: number }
  | { q: 'house'; id?: number }
  | { q: 'board'; id?: number }
  | { q: 'chronicle'; person?: number; house?: number; limit?: number; minWeight?: number; mineOnly?: boolean; before?: number }
  | { q: 'city' }
  | { q: 'search'; text: string }
  | { q: 'map' }
  | { q: 'family' }
  | { q: 'ledger' }
  | { q: 'venue'; id: number }
  | { q: 'save' }
  | { q: 'help' }
  | { q: 'work' }
  | { q: 'job'; id: number; approach?: string; crew?: number[]; cut?: Job['cut'] }
  | { q: 'seats' }
  | { q: 'law' }
  | { q: 'yard' }
  | { q: 'war' };

export type Command =
  | { c: 'new'; opts: NewGameOpts }
  | { c: 'load'; world: World }
  | { c: 'speed'; speed: number }
  | { c: 'pause'; paused: boolean }
  | { c: 'step'; days: number }
  | { c: 'decide'; id: number; key: string }
  | { c: 'act'; key: string; target: number; opt?: string }
  | { c: 'job_plan'; job: number; approach: string; crew: number[]; cut: Job['cut'] }
  | { c: 'job_own'; key: string; hood: number }
  | { c: 'job_drop'; job: number }
  | { c: 'cutout'; key: string; target: number }
  | { c: 'seat'; key: string; target: number }
  | { c: 'inside'; key: string; target: number }
  | { c: 'biz'; key: string; target: number }
  | { c: 'war'; key: string; target: number; arg?: number }
  | { c: 'cheat'; cmd: CheatCmd }
  | { c: 'console'; line: string }
  | { c: 'undo' }
  | { c: 'ironman' }
  | { c: 'snapshot' }
  | { c: 'delegate'; set: Partial<Delegation> };

export class SimHost {
  w?: World;
  c?: Ctx;
  speed = 2;
  paused = true;
  private acc = 0;
  private snaps: string[] = [];

  constructor() { wire(); }

  newGame(opts: NewGameOpts) { this.w = newWorld(opts); this.c = ctxOf(this.w); this.paused = true; this.snaps = []; }
  load(world: World) { this.w = world; delete (this.w as Partial<World>).idx; this.c = ctxOf(this.w); migrate(this.c); this.paused = true; this.snaps = []; }

  /** Advance by wall-clock time. Pauses itself when a decision is waiting. */
  frame(ms: number): boolean {
    if (!this.w || !this.c || this.paused || this.w.pending.length) return false;
    this.acc += (ms / 1000) * SPEEDS[this.speed];
    let moved = false;
    let guard = 0;
    while (this.acc >= 1 && guard++ < 90) {
      this.acc -= 1;
      advanceDay(this.c);
      moved = true;
      if (this.w.pending.length) { this.acc = 0; break; }
      const pl = this.w.people[this.w.player.charId];
      if (!pl || pl.died !== undefined) { this.paused = true; break; }
    }
    if (this.acc > 3) this.acc = 0;
    return moved;
  }

  step(days: number) {
    if (!this.w || !this.c) return;
    for (let i = 0; i < days; i++) { advanceDay(this.c); if (this.w.pending.length) break; }
  }

  summary(): Summary | undefined { return this.w ? summary(this.w, this.speed, this.paused) : undefined; }

  query(q: Query): unknown {
    const w = this.w;
    if (!w) return undefined;
    switch (q.q) {
      case 'dossier': return dossier(w, q.id);
      case 'house': return houseView(w, q.id ?? w.player.houseId);
      case 'board': return boardView(w, q.id);
      case 'chronicle': return visibleChronicle(w, q);
      case 'city': return cityView(w);
      case 'search': return search(w, q.text);
      case 'map': return mapView(w);
      case 'family': return familyView(w);
      case 'ledger': return ledgerView(w);
      case 'venue': return venueDetail(w, q.id);
      case 'save': return JSON.parse(JSON.stringify(w));
      case 'help': return CONSOLE_HELP;
      case 'work': return workView(w);
      case 'job': return jobPlanView(w, q.id, q.approach, q.crew, q.cut);
      case 'seats': return seatsView(w);
      case 'law': return lawView(w);
      case 'yard': return yardView(w);
      case 'war': return warRoomView(w);
    }
  }

  command(cmd: Command): unknown {
    switch (cmd.c) {
      case 'new': this.newGame(cmd.opts); return true;
      case 'load': this.load(cmd.world); return true;
      case 'speed': this.speed = Math.max(1, Math.min(5, cmd.speed)); this.paused = false; return true;
      case 'pause': this.paused = cmd.paused; return true;
      case 'step': this.step(cmd.days); return true;
    }
    if (!this.w || !this.c) return undefined;
    switch (cmd.c) {
      case 'decide': return resolveDecision(this.c, cmd.id, cmd.key) ?? '';
      case 'act': return performAction(this.c, cmd.key, cmd.target, cmd.opt);
      case 'job_plan': return cmdPlanJob(this.c, cmd.job, cmd.approach, cmd.crew, cmd.cut);
      case 'job_own': return cmdOwnJob(this.c, cmd.key, cmd.hood);
      case 'job_drop': return cmdDropJob(this.c, cmd.job);
      case 'cutout': return cmdCutout(this.c, cmd.key, cmd.target);
      case 'seat': return cmdSeat(this.c, cmd.key, cmd.target);
      case 'inside': return performPrisonAction(this.c, cmd.key, cmd.target);
      case 'biz': return performBusiness(this.c, cmd.key, cmd.target);
      case 'war': return cmdWar(this.c, cmd.key, cmd.target, cmd.arg);
      case 'cheat': this.snapshot(); return runCheat(this.c, cmd.cmd);
      case 'console': {
        const parsed = parseConsole(this.w, cmd.line);
        if ('error' in parsed) return { ok: false, msg: cmd.line.trim() === 'help' ? CONSOLE_HELP.join('\n') : parsed.error };
        this.snapshot();
        return runCheat(this.c, parsed);
      }
      case 'snapshot': this.snapshot(); return true;
      case 'delegate': {
        const d = (this.w.player.delegate ??= {});
        for (const [k, v] of Object.entries(cmd.set)) { if (v) d[k as keyof Delegation] = true; else delete d[k as keyof Delegation]; }
        sweepDelegated(this.c);
        return true;
      }
      case 'ironman': this.w.player.ironman = true; this.snaps = []; return true;
      case 'undo': {
        const s = this.snaps.pop();
        if (!s) return { ok: false, msg: 'Nothing to undo.' };
        this.load(JSON.parse(s));
        return { ok: true, msg: 'Rolled back.' };
      }
    }
    return undefined;
  }

  private snapshot() {
    if (!this.w) return;
    this.snaps.push(JSON.stringify(this.w));
    if (this.snaps.length > 8) this.snaps.shift();
  }
}
