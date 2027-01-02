// The host owns the world and its clock. It runs inside a Web Worker, or on the main thread as a fallback.
import { MANNERS, mannerOf } from './manner';
import type { Role } from './data/jobs';
import { cmdTrade } from './trades';
import { cmdInterfere } from './watch';
import { gripeAct, gripesView } from './gripeletters';
import type { Delegation, GripeKey, MatchTerms, MoveParts, World } from './types';
import { setPrecaution } from './precautions';
import { cmdCool } from './coolheat';
import { ctxOf, writing, type Ctx } from './world';
import { newWorld, type NewGameOpts } from './gen';
import { advanceDay, livingCost } from './tick';
import { callsNow } from './office/calls';
import { outsideView, yardCount } from './yard/view';
import { penAct } from './pen';
import { penCount, penView } from './pen/view';
import { yardAct } from './yard';
import { cornerAct, cornerView } from './corner';
import { raidOf, strikeOdds } from './corner/raids';
import { racketAct, racketsCount, racketsView } from './rackets';
import { boardView, cityView, dossier, houseView, search, summary, visibleChronicle } from './view';
import { carryOn, paperMore, paperView, readAlready, stopped } from './paper';
import { performAction } from './player';
import { resolveDecision, sweepDelegated } from './events';
import { realKin } from './realkin';
import { ownWords } from './text';
import { forgetStanding, governStanding } from './standing';
import { CONSOLE_HELP, parseConsole, runCheat, type CheatCmd, type CheatResult } from './cheats';
import type { Summary } from './viewtypes';
import { supplyAct } from './supply/acts';
import { placeLine, supplyView } from './supply/view';
import { ordersAll, houseAct, inHandView, type HouseAct } from './house';
import { familyView, ledgerView, mapView, venueDetail } from './view2';
import { orgView } from './orgview';
import { performBusiness } from './table';
import { moveView, planMove } from './moves';
import { cmdHeir, cmdKin, cmdMatch, kinView, matchView } from './kinview';
import { setPlace, type PlaceSetting } from './ground';
import { migrate } from './migrate';
import { wire } from './wire';
import { ext } from './ext';
import { install } from '../edition/sim';
import { cmdHand } from './chainletters';
import { cmdRounds, type RoundsCmd } from './rounds';
import { jobPlanView, lawView, seatsView, workView, yardView } from './view3';
import { forceView } from './force/view';
import { forceAct } from './force/cmds';
import { officeView } from './office/view';
import { placedFor, placedView } from './placed/view';
import { placedAct } from './placed/cmds';
import { officeAct } from './office/cmds';
import { callOffScheme, performThreadAct } from './threads';
import { threadsView, withStories } from './threads/view';
import { startPlan } from './threads/plan';
import { cmdSendJob, cmdCutout, cmdDropJob, cmdOwnJob, cmdPlanJob, cmdSeat } from './playercmds';
import { performPrisonAction } from './prison';
import { goTo } from './prison/play';
import type { Job } from './types';
import { cmdWar, warRoomView } from './warroom';
import { pastWarsView, pastWarView } from './warpast';
import { beginLife } from './paths';
import { otherSideView } from './legit';
import { dayOf, fmtDate, yearOf } from './calendar';
import { bookView, epilogueView } from './epilogue';
import { hoodView } from './hoodview';
import { doDeed } from './hoodwork';
import { cmdScore, isNightAct, ordersView, scoreJob, scoreScreen, type ScoreAct } from './heist';
import { cmdCrewName } from './crewnames';
import { buy, letGo, putOnWeekly, spendView } from './spend';
import { askView, betweenView, cmdPlot, cmdTakeBack, cmdWord, mineView, sitPlaces, talkView, takeWay, toSee } from './talk/view';
import { ask, askList } from './talk/asks';
import { closeTalk, openSitdown, say } from './talk/sitdown';
import { backToRoom, cmdRoom, roomView } from './gather';

export const SPEEDS = [0, 1, 3, 8, 20, 60]; // days per second

export interface HistoryStep { year: number; to: number; done: boolean }

export type Query =
  | { q: 'dossier'; id: number }
  | { q: 'house'; id?: number }
  | { q: 'board'; id?: number }
  | { q: 'org'; id?: number }
  | { q: 'paper'; key: string }   // what is folded away on it: `key` is a part, 'did', or 'run:' and a routine
  | { q: 'chronicle'; person?: number; house?: number; limit?: number; minWeight?: number; mineOnly?: boolean; noJobs?: boolean; before?: number }
  | { q: 'city' }
  | { q: 'search'; text: string }
  | { q: 'map' }
  | { q: 'placenames' }
  | { q: 'family' }
  | { q: 'ledger' }
  | { q: 'spend' }
  | { q: 'venue'; id: number }
  | { q: 'hood'; id: number }
  | { q: 'save' }
  | { q: 'help' }
  | { q: 'work' }
  | { q: 'score'; job: number; look?: string }
  | { q: 'score_orders'; job: number; man: number }
  | { q: 'job'; id: number; approach?: string; crew?: number[]; cut?: Job['cut']; cautions?: string[] }
  | { q: 'move'; key: string; venue: number; parts: MoveParts; tonight?: boolean }
  | { q: 'kin' }
  | { q: 'match'; mine: number; other?: number; terms: MatchTerms }
  | { q: 'seats' }
  | { q: 'law' }
  | { q: 'force' }
  | { q: 'offices' } | { q: 'placed' } | { q: 'placedfor' }
  | { q: 'gripes' }
  | { q: 'yard' }
  | { q: 'rackets'; id?: number; hood?: number }
  | { q: 'corner'; hood?: number; venue?: number }
  | { q: 'manner' }
  | { q: 'strike'; op: number; how: 'warn' | 'beat' | 'kill'; ids: number[]; self: boolean }
  | { q: 'outside' }
  | { q: 'pen' }
  | { q: 'threads' }
  | { q: 'war' }
  | { q: 'pastwars' }
  | { q: 'pastwar'; id: number }
  | { q: 'otherside' }
  | { q: 'epilogue' }
  | { q: 'book'; level?: 'front' | 'news' | 'all'; noJobs?: boolean }
  | { q: 'kept' }
  | { q: 'inhand'; id: number }
  | { q: 'supply' }
  | { q: 'onaline'; id: number }
  // between two people (talk/)
  | { q: 'places'; id: number }
  | { q: 'talk' }
  | { q: 'room' }
  | { q: 'asks'; id: number }
  | { q: 'ask'; id: number; key: string; sub?: string; on?: string[] }
  | { q: 'tosee' }
  | { q: 'ext'; page: string; arg?: unknown };

export type Command =
  | { c: 'new'; opts: NewGameOpts }
  | { c: 'history' }
  | { c: 'load'; world: World }
  | { c: 'speed'; speed: number }
  | { c: 'pause'; paused: boolean }
  | { c: 'read' }   // the player has read what came of a letter
  | { c: 'step'; days: number }
  | { c: 'epilogue_seen' }
  | { c: 'decide'; id: number; key: string }
  | { c: 'act'; key: string; target: number; opt?: string }
  | { c: 'interfere'; op: number; key: 'break' | 'spoil' | 'tip' | 'cut' }
  | { c: 'precaution'; key: string; on: boolean }
  | { c: 'cool'; key: string; target?: number }
  | { c: 'spend'; key: string; opt?: string }
  | { c: 'weekly'; target: number; on: boolean }
  | { c: 'letgo'; key: string }
  | { c: 'job_send'; job: number }
  | { c: 'hand'; id?: number }
  | { c: 'crew_name'; name: string }
  | { c: 'job_plan'; job: number; approach: string; crew: number[]; cut: Job['cut']; cautions?: string[] }
  | { c: 'score'; job: number; act: ScoreAct }
  | { c: 'job_own'; key: string; hood: number }
  | { c: 'job_drop'; job: number }
  | { c: 'trade'; op: 'learn' | 'drop'; role: Role }
  | { c: 'cutout'; key: string; target: number }
  | { c: 'seat'; key: string; target: number }
  | { c: 'force'; key: string; seat?: number; arg?: string; pay?: string }
  | { c: 'corner'; key: string; seat?: number; arg?: string; pay?: string }
  | { c: 'racket'; key: string; seat?: number; arg?: string; pay?: string }
  | { c: 'yard'; key: string; seat?: number; arg?: string; pay?: string }
  | { c: 'placed'; key: string; seat?: number; arg?: string; pay?: string }
  | { c: 'office'; key: string; seat?: number; arg?: string; pay?: string }
  | { c: 'inside'; key: string; target: number }
  | { c: 'prisonGo'; sec: string }
  | { c: 'pen'; key: string }
  | ({ c: 'rounds' } & RoundsCmd)
  | { c: 'thread'; id: number; key: string }
  | { c: 'scheme_off'; id: number }
  | { c: 'plan'; target: number }
  | { c: 'biz'; key: string; target: number }
  | { c: 'deed'; key: string; hood: number }
  | { c: 'gripe'; who: number; key: GripeKey; fix: string }
  | { c: 'move'; key: string; venue: number; parts: MoveParts; tonight?: boolean }
  | { c: 'match'; mine: number; other: number; terms: MatchTerms }
  | { c: 'kin'; key: string; target: number }
  | { c: 'heir'; key: string; target: number }
  | { c: 'orders'; key?: string }
  | { c: 'supply'; key: string; arg?: string }
  | { c: 'house'; id: number; act: HouseAct; key?: string; who?: number }
  | { c: 'place'; id: number; set: PlaceSetting; value?: string | number }
  | { c: 'war'; key: string; target: number; arg?: number }
  | { c: 'cheat'; cmd: CheatCmd }
  | { c: 'console'; line: string }
  | { c: 'undo' }
  | { c: 'ironman' }
  | { c: 'snapshot' }
  | { c: 'keep' }
  | { c: 'rollback' }
  | { c: 'delegate'; set: Partial<Delegation> }
  // between two people (talk/)
  | { c: 'sit'; who: number; place: string }
  | { c: 'say'; key: string; sub?: string }
  | { c: 'talk_close' }
  | { c: 'room'; op: 'do' | 'answer' | 'plan' | 'close' | 'auto'; key?: string; who?: number; sub?: string }
  | { c: 'ask'; who: number; key: string; sub?: string; on: string[] }
  | { c: 'way'; who: number; key: string; sub?: string }
  | { c: 'plot'; op: 'table' | 'go' | 'off' | 'out'; id: number; who?: number }
  | { c: 'payback'; id: number }
  | { c: 'takeback'; id: number }
  | { c: 'ext'; act: string; arg?: unknown };

export class SimHost {
  w?: World;
  c?: Ctx;
  speed = 2;
  paused = true;
  /** What came of the last letter is still on the desk, and the clock waits until it has been read. */
  private reading = false;
  private acc = 0;
  private snaps: string[] = [];
  private noticedEnd?: number;
  /** A moment the player chose to keep in the Back Room, to come back to after trying something wild. */
  private kept?: { json: string; day: number };

  constructor() { install(); wire(); }

  /** A later start waiting for the city to live through the years before it. */
  private start?: { opts: NewGameOpts; target: number; year: number };

  newGame(given: NewGameOpts) {
    const opts = ext.prepare(given);
    this.w = newWorld(opts); this.c = ctxOf(this.w); ext.found(this.c, opts); this.paused = true; this.reading = false; this.snaps = []; this.start = undefined; this.noticedEnd = undefined;
    const year = opts.startYear && opts.startYear > 1920 ? Math.round(opts.startYear) : 0;
    if (year) { this.w.player.auto = true; this.start = { opts, target: dayOf(year), year }; return; }
    if (ext.begin(this.c, opts)) return;
    beginLife(this.c, { path: opts.path ?? 'soldier', heritage: opts.heritage ?? 'italian', firstName: opts.firstName, houseName: opts.houseName });
  }

  /** A later start: the city lives through the years before it, about a year a call, every house (the one the game
   *  was built with too) run by its own people. At the bookmark the player's life begins. */
  history(): HistoryStep | undefined {
    const { w, c, start } = this;
    if (!w || !c || !start) return undefined;
    const stop = Math.min(start.target, w.day + 365);
    while (w.day < stop) advanceDay(c);
    w.pending = [];
    if (w.day < start.target) return { year: yearOf(w.day), to: start.year, done: false };
    w.player.auto = false;
    const o = start.opts;
    if (!ext.begin(c, o, start.year)) beginLife(c, { path: o.path ?? 'soldier', heritage: o.heritage ?? 'italian', firstName: o.firstName, houseName: o.houseName }, start.year);
    this.start = undefined;
    return { year: start.year, to: start.year, done: true };
  }
  load(world: World) { this.w = world; delete (this.w as Partial<World>).idx; this.c = ctxOf(this.w); migrate(this.c); this.paused = true; this.reading = false; this.snaps = []; this.noticedEnd = this.w.ended?.day; }

  /** The player is in the middle of something the clock waits for. */
  private held(): boolean { const p = this.w!.player; return !!(p.talk || p.room || p.pen?.hour) || ext.holding(this.w!); }

  /** Advance by wall-clock time. Pauses itself when a decision is waiting. */
  frame(ms: number): boolean {
    // the clock stands still while the player is sitting down with somebody
    if (!this.w || !this.c || this.paused || this.reading || this.w.pending.length || this.held()) return false;
    this.acc += (ms / 1000) * SPEEDS[this.speed];
    let moved = false;
    let guard = 0;
    while (this.acc >= 1 && guard++ < 90) {
      this.acc -= 1;
      advanceDay(this.c);
      moved = true;
      // something that runs by itself hands the day back: a hearing, a hurt, a riot, a release. A letter on the same day doesn't start it again
      if (stopped(this.w)) { this.paused = true; this.acc = 0; break; }
      if (this.w.pending.length || this.held()) { this.acc = 0; break; }
      // the book is full, or the house is finished: stop the clock once, so the last chapter can be read
      if (this.w.ended && this.w.ended.day !== this.noticedEnd) { this.noticedEnd = this.w.ended.day; this.paused = true; this.acc = 0; break; }
      const pl = this.w.people[this.w.player.charId];
      if (!pl || pl.died !== undefined) { this.paused = true; break; }
    }
    if (this.acc > 3) this.acc = 0;
    return moved;
  }

  step(days: number) {
    if (!this.w || !this.c) return;
    for (let i = 0; i < days; i++) { advanceDay(this.c); if (this.w.pending.length || this.held() || stopped(this.w)) break; }
  }

  summary(): Summary | undefined { return this.w ? { ...summary(this.w, this.speed, this.paused), calls: { ...callsNow(this.w), yard: penCount(this.w) ?? yardCount(this.w), rackets: racketsCount(this.w), ...ext.calls(this.w) }, ext: ext.brief(this.w), paper: paperView(this.w) } : undefined; }

  query(q: Query): unknown {
    const w = this.w;
    if (!w) return undefined;
    switch (q.q) {
      case 'dossier': { const d = withStories(dossier(w, q.id), w); if (d) { d.between = betweenView(w, q.id); if (q.id === w.player.charId) d.mine = mineView(w); } return d; }
      case 'house': return houseView(w, q.id ?? w.player.houseId);
      case 'board': return boardView(w, q.id);
      case 'chronicle': return visibleChronicle(w, q);
      case 'paper': return paperMore(w, q.key);
      case 'city': return cityView(w);
      case 'search': return search(w, q.text);
      case 'map': return mapView(w);
      case 'placenames': return w.venues.map((v) => ({ id: v.id, name: v.name, hood: v.hood, hoodName: w.hoods[v.hood]?.name ?? '', kind: v.kind, street: v.street }));
      case 'family': return familyView(w);
      case 'org': return orgView(w, q.id);
      case 'inhand': return inHandView(w, q.id);
      case 'supply': return supplyView(w);
      case 'onaline': return placeLine(w, q.id);
      case 'ledger': return ledgerView(w);
      case 'spend': { const v = spendView(w); const pl = w.people[w.player.charId]; if (pl) v.living = livingCost(w, pl); return v; }
      case 'venue': return venueDetail(w, q.id);
      case 'hood': return hoodView(w, q.id);
      case 'save': return JSON.parse(JSON.stringify(w));
      case 'help': return CONSOLE_HELP;
      case 'work': return workView(w);
      case 'score': { const j = scoreJob(w, q.job); return j ? scoreScreen(w, j, { map: true, look: q.look }) : undefined; }
      case 'score_orders': { const j = scoreJob(w, q.job); return j ? ordersView(w, j, q.man) : []; }
      case 'job': return jobPlanView(w, q.id, q.approach, q.crew, q.cut, q.cautions);
      case 'move': return moveView(w, q.key, q.venue, q.parts, q.tonight);
      case 'kin': return kinView(w);
      case 'match': return matchView(w, q.mine, q.other, q.terms);
      case 'seats': return seatsView(w);
      case 'law': return lawView(w);
      case 'force': return forceView(w);
      case 'offices': return officeView(w);
      case 'placed': return placedView(w);
      case 'placedfor': return placedFor(w);
      case 'gripes': return gripesView(w);
      case 'yard': return yardView(w);
      case 'rackets': return racketsView(w, q.id, q.hood);
      case 'corner': return cornerView(w, q.hood, q.venue);
      case 'manner': { const m = MANNERS[mannerOf(w)]; return { label: m.label, hint: m.hint }; }
      case 'strike': { const r = raidOf(w, q.op); return r ? strikeOdds(w, r, q.how, q.ids, q.self) : undefined; }
      case 'outside': return outsideView(w);
      case 'pen': return penView(w);
      case 'threads': return { ...threadsView(w), plots: mineView(w).plots };
      case 'war': return warRoomView(w);
      case 'pastwars': return pastWarsView(w);
      case 'pastwar': return pastWarView(w, q.id);
      case 'otherside': return otherSideView(w);
      case 'epilogue': return epilogueView(w);
      case 'book': return bookView(w, { level: q.level, noJobs: q.noJobs });
      case 'places': return sitPlaces(w, q.id);
      case 'talk': return talkView(w);
      case 'room': return roomView(w);
      case 'asks': return askList(w, q.id);
      case 'ask': return askView(w, q.id, q.key, q.sub, q.on);
      case 'tosee': return toSee(w);
      case 'ext': return ext.query(w, q.page, q.arg);
      case 'kept': return this.kept ? { day: this.kept.day, label: fmtDate(this.kept.day) } : null;
    }
  }

  /** A turn of the clock on a night's work, four or five times a second: it touches nothing outside its own plan, so nothing else is told. */
  quiet(cmd: Command): boolean { return cmd.c === 'score' && isNightAct(cmd.act); }

  command(cmd: Command): unknown {
    const r = this.dispatch(cmd);
    if (this.quiet(cmd)) return r;
    if (this.w) governStanding(this.w);
    return typeof r === 'string' && this.w ? ownWords(this.w, realKin(this.w, r)) : r;   // whatever the player reads back is about people he has
  }

  private dispatch(cmd: Command): unknown {
    switch (cmd.c) {
      case 'new': this.newGame(cmd.opts); this.kept = undefined; return true;
      case 'history': return this.history();
      case 'load': this.load(cmd.world); this.kept = undefined; return true;
      case 'speed': this.speed = Math.max(1, Math.min(5, cmd.speed)); this.paused = false; this.reading = false; carryOn(this.w!); return true;
      case 'pause': this.paused = cmd.paused; if (!cmd.paused) { this.reading = false; carryOn(this.w!); } return true;
      case 'read': this.reading = false; return true;
      case 'step': this.step(cmd.days); return true;
      case 'epilogue_seen': if (this.w?.ended) this.w.ended.shown = true; return true;
    }
    // everything below is something the player does and is told about there and then, so it is not news to him afterwards
    return writing('told', () => this.deed(cmd));
  }

  private deed(cmd: Command): unknown {
    if (!this.w || !this.c) return undefined;
    switch (cmd.c) {
      // a letter answered: the clock goes back to the slowest speed, so the next month does not arrive before it is read
      case 'decide': { const d = this.w.pending.find((x) => x.id === cmd.id); const r = resolveDecision(this.c, cmd.id, cmd.key) ?? ''; if (d) { this.speed = 1; this.reading = !!r; readAlready(this.w, d, r); } return r; }
      case 'act': return performAction(this.c, cmd.key, cmd.target, cmd.opt);
      case 'sit': return openSitdown(this.c, cmd.who, { place: cmd.place }) ?? '';
      case 'say': { say(this.c, cmd.key, cmd.sub); return talkView(this.w); }
      case 'talk_close': { const t = this.w.player.talk; closeTalk(this.w); if (!this.w.player.talk) backToRoom(this.c, t); return true; }
      case 'room': return cmdRoom(this.c, cmd.op, cmd);
      case 'ask': return ask(this.c, cmd.who, cmd.key, cmd.sub, cmd.on);
      case 'way': return takeWay(this.c, cmd.who, cmd.key, cmd.sub);
      case 'plot': return cmdPlot(this.c, cmd.op, cmd.id, cmd.who);
      case 'ext': return ext.command(this.c, cmd.act, cmd.arg);
      case 'payback': return cmdWord(this.c, cmd.id);
      case 'takeback': return cmdTakeBack(this.c, cmd.id);
      case 'interfere': return cmdInterfere(this.c, cmd.op, cmd.key);
      case 'precaution': return setPrecaution(this.c, cmd.key, cmd.on);
      case 'cool': return cmdCool(this.c, cmd.key, cmd.target);
      case 'spend': return buy(this.c, cmd.key, cmd.opt);
      case 'weekly': return putOnWeekly(this.c, cmd.target, cmd.on);
      case 'letgo': return letGo(this.c, cmd.key);
      case 'job_send': return cmdSendJob(this.c, cmd.job);
      case 'hand': return cmdHand(this.c, cmd.id);
      case 'crew_name': return cmdCrewName(this.c, cmd.name);
      case 'job_plan': return cmdPlanJob(this.c, cmd.job, cmd.approach, cmd.crew, cmd.cut, cmd.cautions);
      case 'score': return cmdScore(this.c, cmd.job, cmd.act);
      case 'job_own': return cmdOwnJob(this.c, cmd.key, cmd.hood);
      case 'trade': return cmdTrade(this.c, cmd.op, cmd.role);
      case 'job_drop': return cmdDropJob(this.c, cmd.job);
      case 'cutout': return cmdCutout(this.c, cmd.key, cmd.target);
      case 'seat': return cmdSeat(this.c, cmd.key, cmd.target);
      case 'force': return forceAct(this.c, cmd);
      case 'yard': return yardAct(this.c, cmd);
      case 'corner': return cornerAct(this.c, cmd.key, cmd.arg);
      case 'racket': return racketAct(this.c, cmd.key, cmd.seat, cmd.arg);
      case 'office': return officeAct(this.c, cmd);
      case 'placed': return placedAct(this.c, cmd);
      case 'pen': return penAct(this.c, cmd.key);
      case 'inside': return performPrisonAction(this.c, cmd.key, cmd.target);
      case 'prisonGo': return goTo(this.c, cmd.sec);
      case 'rounds': return cmdRounds(this.w, cmd);
      case 'thread': return performThreadAct(this.c, cmd.id, cmd.key);
      case 'scheme_off': return callOffScheme(this.c, cmd.id);
      case 'plan': { const x = this.w.outfits[cmd.target]; return x ? startPlan(this.c, x) : 'There is nobody to plan against.'; }
      case 'gripe': return gripeAct(this.c, cmd);
      case 'biz': return performBusiness(this.c, cmd.key, cmd.target);
      case 'deed': return doDeed(this.c.w, cmd.key, cmd.hood);
      case 'move': return planMove(this.c, cmd.key, cmd.venue, cmd.parts, cmd.tonight);
      case 'match': return cmdMatch(this.c, cmd.mine, cmd.other, cmd.terms);
      case 'kin': return cmdKin(this.c, cmd.key, cmd.target);
      case 'heir': return cmdHeir(this.c, cmd.key, cmd.target);
      case 'orders': return ordersAll(this.c, cmd.key);
      case 'supply': return supplyAct(this.c, cmd.key, cmd.arg);
      case 'house': return houseAct(this.c, cmd.id, cmd.act, cmd.key, cmd.who);
      case 'place': return setPlace(this.c, cmd.id, cmd.set, cmd.value);
      case 'war': return cmdWar(this.c, cmd.key, cmd.target, cmd.arg);
      case 'cheat': { this.snapshot(); const r = runCheat(this.c, cmd.cmd); forgetStanding(this.w); return r; }
      case 'keep': return this.keep();
      case 'rollback': return this.rollback();
      case 'console': {
        const verb = cmd.line.trim().toLowerCase();
        if (verb === 'keep') return this.keep();
        if (verb === 'rollback' || verb === 'go back') return this.rollback();
        const parsed = parseConsole(this.w, cmd.line);
        if ('error' in parsed) return { ok: false, msg: cmd.line.trim() === 'help' ? CONSOLE_HELP.join('\n') : parsed.error };
        this.snapshot();
        const r = runCheat(this.c, parsed);
        forgetStanding(this.w);
        return r;
      }
      case 'snapshot': this.snapshot(); return true;
      case 'delegate': {
        const d = (this.w.player.delegate ??= {});
        for (const [k, v] of Object.entries(cmd.set)) { if (v) d[k as keyof Delegation] = true; else delete d[k as keyof Delegation]; }
        sweepDelegated(this.c);
        return true;
      }
      case 'ironman': this.w.player.ironman = true; this.snaps = []; this.kept = undefined; return true;
      case 'undo': {
        const s = this.snaps.pop();
        if (!s) return { ok: false, msg: 'Nothing to undo.' };
        const rest = this.snaps;
        this.load(JSON.parse(s));
        this.snaps = rest;
        return { ok: true, msg: rest.length ? `Undone. ${rest.length} more ${rest.length === 1 ? 'change' : 'changes'} can be undone.` : 'Undone.' };
      }
    }
    return undefined;
  }

  private keep(): CheatResult {
    if (!this.w) return { ok: false, msg: 'There is no game to keep.' };
    if (this.w.player.ironman) return { ok: false, msg: 'Ironman: the Back Room is closed.' };
    this.kept = { json: JSON.stringify(this.w), day: this.w.day };
    return { ok: true, msg: `Kept: ${fmtDate(this.w.day)}. Try something wild; you can come back to this moment.` };
  }

  private rollback(): CheatResult {
    if (!this.w || !this.kept) return { ok: false, msg: 'There is no moment kept to go back to.' };
    if (this.w.player.ironman) return { ok: false, msg: 'Ironman: the Back Room is closed.' };
    const before = JSON.stringify(this.w);
    const snaps = this.snaps;
    this.load(JSON.parse(this.kept.json));
    this.snaps = [...snaps, before].slice(-8);
    return { ok: true, msg: `Back to ${fmtDate(this.kept.day)}, as if none of it happened. Undo brings it all back.` };
  }

  private snapshot() {
    if (!this.w) return;
    this.snaps.push(JSON.stringify(this.w));
    if (this.snaps.length > 8) this.snaps.shift();
  }
}
