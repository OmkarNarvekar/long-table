// Startup wiring. Several modules need pieces of others that would make the import graph circular if imported at
// the top, so they expose hook objects and this binds them once, at runtime, after every module has evaluated.
import type { Job, Outfit, Person, World } from './types';
import { remember, type Ctx } from './world';
import { wireResults } from './jobresults';
import { hooks as jobHooks, bindRaise, jobWith } from './jobs';
import { denHooks } from './approaches';
import { eligibleCutout, freeDeniable, proxy, pullIn } from './deniables';
import { raise } from './events';
import { beating, doFavour, murder } from './acts';
import { die } from './life';
import { addHeat, addOutfitHeat, addOutrage, openCase } from './law';
import { addHeat as hoodHeat, moveSentiment } from './street';
import { grantFavour } from './favours';
import { jail } from './prison';
import { secretPhrase } from './player';
import { seatsOf, touchHolds } from './seats';
import { first, nm } from './text';
import { JOB } from './data/jobs';
import { teachWarWork } from './warwork';
import { director } from './director';
import { OPEN } from './directors/house';
import { AS_USUAL, HANDED_OVER, OVERSEAS } from './directors/standins';
import { WORK_DIRECTOR } from './directors/work';
import { Company, roomForOne } from './directors/company';
import { BROUGHT_LETTERS, SAGAS, SMALL_SCENES } from './directors/subjects';
import { LONG_STORIES } from './directors/longstories';
import { ORDERS_DIRECTOR } from './directors/orders';
import { wireThreads } from './threads';
import type { Scene } from './deaths';
import { wireTies } from './tieletters';
import { wireCrews } from './crewletters';
import { wireHouses } from './houseletters';
import { CONN_CALLS, wireConnected } from './connletters';
import { wireFronts } from './places/front';
import { wireLists } from './lists';
import { wireSupply } from './supply/line';
import { wireCorner } from './corner/letters';
import { PLACE_CALLS, wireFeared } from './fearedletters';
import { wireGripes } from './gripeletters';
import { wireHat } from './hat';
import { wirePoach } from './poachletters';
import { wireSchemers } from './schemerletters';
import { wireChainLetters } from './chainletters';
import { wireSchism } from './schism';
import { wireKnows } from './knowletters';
import { wireTurnings } from './turnings';
import { wireTalk } from './talk';
import { wireGather } from './gather';
import { FILE_CALLS, wireForce } from './force';
import { OFFICE_CALLS, wireOffices } from './office';
import { wireYard } from './yard';
import { wirePen } from './pen';
import { CHAIR } from './pen/home';
import { wireScores } from './heist';
import { paper } from './paper';
import { IN_YOUR_NAME } from './paper/inyourname';
import { ROUNDS } from './rounds';
import { WORD } from './troubles/word';
import { WAR_CALLS } from './war';
import { CRACK_CALLS } from './crackdown';
import { CAPTAIN_CALLS } from './force/precinct';
import { HOUSE_CALLS } from './house';
import { NAME_CALLS } from './corner/name';
import { OWED_CALLS } from './troubles/letters';
import { DOOR_CALLS } from './letters';
import { MATCH_CALLS, SCHOOL_CALLS } from './directors/household';
import { HEIR_CALLS } from './heirs';
import { ext } from './ext';

let done = false;

export function wire() {
  if (done) return;
  done = true;
  director.open(OPEN);
  bindRaise((c, kind, ctx) => raise(c, kind, ctx));
  teachWarWork();
  wireResults();
  Object.assign(jobHooks, {
    beating: (c: Ctx, a: Person, b: Person, place?: string) => beating(c, a, b, place),
    murder: (c: Ctx, a: Person, b: Person, at?: { place: string }) => murder(c, a, b, { reason: 'a job that went wrong', ...at }),
    die: (c: Ctx, p: Person, cause: string, at?: Scene) => die(c, p, cause, undefined, at),
    outrage: (w: World, n: number, oid: number | null) => addOutrage(w, n, oid),
    addHeat: (p: Person, n: number) => addHeat(p, n),
    outfitHeat: (o: Outfit, n: number) => addOutfitHeat(o, n),
    hoodHeat: (w: World, hood: number, n: number) => hoodHeat(w, hood, n),
    favour: (c: Ctx, giver: Person, receiver: Person, size: 'small' | 'large' = 'small', what = 'did him a good turn on a job') => doFavour(c, giver, receiver, size, what),
    lifeDebt: (c: Ctx, saver: Person, saved: Person) => { grantFavour(c, saver, saved, 'life', 'pulled him out of a job gone wrong'); remember(c.w, saved.id, saver.id, { kind: 'debt', act: 'saved_life', w: 40 }); },
    sendToPrison: (c: Ctx, p: Person, years: number, crime: string) => jail(c, p, years, crime),
    pinched: (c: Ctx, p: Person, job: Job, years: number) => { void p; raise(c, 'pinched', { job: job.id, years }); },
    arrested: (c: Ctx, p: Person, job: Job, years: number) => director.callOut(c, { what: 'arrested', about: { who: p.id, job: job.id, years } }).length > 0,
    openCase: (c: Ctx, o: Outfit, why: string) => { openCase(c, 'police', o, why); },
    sentiment: (w: World, hood: number, oid: number, respect: number, fear: number) => moveSentiment(w, hood, oid, respect, fear),
    union: (c: Ctx, o: Outfit) => {
      const s = seatsOf(c.w).find((x) => x.kind === 'union' && x.holder !== undefined && !x.crusade && x.payroll[o.id] === undefined);
      if (s) { s.payroll[o.id] = Math.round(s.weight * 60); touchHolds(); }
    },
    election: (c: Ctx, o: Outfit) => {
      for (const e of c.w.elections ?? []) {
        if (e.day < c.w.day) continue;
        const cand = e.candidates.find((x) => x.backers.includes(o.id));
        if (cand) cand.share = Math.min(0.95, cand.share + 0.08);
      }
    },
  });
  Object.assign(denHooks, {
    eligible: eligibleCutout,
    pull: pullIn,
    free: freeDeniable,
    proxy: (c: Ctx, by: Person, target: Person, kind: 'beat' | 'kill') => proxy(c, by, target, kind),
    secret: secretPhrase,
    jobWith: (c: Ctx, other: Person) => {
      const j = jobWith(c, other);
      if (!j) return `You and ${first(other)} talked it over and could not find anything worth doing right now.`;
      return `${nm(other)} has an idea: ${JOB[j.def].label.charAt(0).toLowerCase() + JOB[j.def].label.slice(1)}. It is on your board, with ${first(other)} in mind for the crew.`;
    },
  });
  wireThreads();
  wireTies();
  wireCrews();
  wireHouses();
  wireConnected();
  wireFronts(raise);
  wireLists(raise);
  wireSupply();
  wireCorner();
  wireFeared();
  wireSchism();
  wirePoach();
  wireSchemers();
  wireChainLetters();
  wireGripes();
  wireHat();
  wireKnows();
  wireTurnings();
  wireTalk();
  wireGather();
  wireForce();
  wireOffices();
  wireYard();
  wirePen();
  wireScores();
  // the Director's company. A new mechanic with a sub-director of its own is hired here, or in ext.wire for v2
  director.standBy(OVERSEAS, HANDED_OVER, AS_USUAL);
  director.hire(WAR_CALLS, CRACK_CALLS, OFFICE_CALLS, CAPTAIN_CALLS, FILE_CALLS, PLACE_CALLS, HOUSE_CALLS, CONN_CALLS, NAME_CALLS, OWED_CALLS, DOOR_CALLS, SCHOOL_CALLS, MATCH_CALLS, HEIR_CALLS);
  director.hire(ORDERS_DIRECTOR, WORK_DIRECTOR, new Company('small scenes', roomForOne, SMALL_SCENES), ...BROUGHT_LETTERS, ...SAGAS, LONG_STORIES);
  // what runs by itself, each with its one line on the paper down the right of the screen
  paper.hire(ROUNDS, CHAIR, WORD, IN_YOUR_NAME);
  ext.wire();
}
