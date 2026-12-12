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
  | { q: 'help' };

export type Command =
  | { c: 'new'; opts: NewGameOpts }
  | { c: 'load'; world: World }
  | { c: 'speed'; speed: number }
  | { c: 'pause'; paused: boolean }
  | { c: 'step'; days: number }
  | { c: 'decide'; id: number; key: string }
  | { c: 'act'; key: string; target: number }
  | { c: 'biz'; key: string; target: number }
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
      case 'act': return performAction(this.c, cmd.key, cmd.target);
      case 'biz': return performBusiness(this.c, cmd.key, cmd.target);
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
