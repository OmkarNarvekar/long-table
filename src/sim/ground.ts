// Places, run your way, and the work that changes them. How hard a place is run, who minds it and what it runs are set on its own
// card; and a job done at a place, or gone wrong there, leaves the place better or worse for a season.
import { runner } from './connected';
import type { Job, Outfit, Person, RacketKind, Venue, World } from './types';
import type { PersonRef } from './viewtypes';
import { yearOf } from './calendar';
import { RACKET_KEYS, RACKETS, racketLive } from './data/rackets';
import { JOB, type JobDef } from './data/jobs';
import { chron, has, hoursFor, isAlive, isInside, loyalty, noHours, P, remember, skill, spendHours, type Ctx } from './world';
import { mindCap } from './minding';
import { members } from './outfits';
import { addHeat, claimVenue, narcoticsAllowed, releaseVenue, usualGross } from './street';
import { delegated } from './events';
import { atWar } from './ops';
import { bump, helpedCool, isOwn, leadOf, leads, capRank, sawHim } from './crews';
import { outNow } from './out';
import { earsIn } from './watch';
import { first, He, nm } from './text';
import { ref } from './view';
import { houseFactors, houseLost, housesMonthly, houseTurned, watched } from './house';

export type PlaceSetting = 'pace' | 'racket' | 'mind' | 'drop' | 'callin';
const me = (w: World) => w.people[w.player.charId];
const placeOf = (w: World, id: number | undefined): Venue | undefined => (id === undefined ? undefined : w.venues.find((x) => x.id === id));
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** How hard a place is run: what it makes, and what it costs in heat and in what the street thinks of you. */
export const PACE = {
  quiet: { take: 0.75, heat: 0.4, respect: 0.1, label: 'Quiet', hint: 'Three quarters of the money, and hardly any heat.' },
  steady: { take: 1, heat: 1, respect: 0, label: 'Steady', hint: 'What a place like this makes.' },
  squeeze: { take: 1.3, heat: 1.9, respect: -0.5, label: 'Squeezed', hint: 'A third more money, twice the heat, and the street resents it.' },
} as const;
export const paceOfPlace = (v: Venue) => PACE[v.pace ?? 'steady'];
/** Days a place earns nothing while it is turned to something else. */
const TURNING = 30;
/** Days a job's mark on a place lasts. */
export const SEASON = 90;
const LIFT = 1.25;

/** What the state of a place does to its month: the money, and the heat it draws. */
export function placeFactors(w: World, v: Venue, mgr: Person | undefined): { take: number; heat: number } {
  const p = paceOfPlace(v), h = houseFactors(w, v, mgr);
  return {
    take: p.take * ((v.boostUntil ?? 0) > w.day ? LIFT : 1) * h.take,
    // a man who talks draws eyes to the place he stands in, and a quiet one does not
    heat: h.heat * p.heat * (mgr ? 1 + (7 - skill(mgr, 'discretion')) / 30 : 1.1),
  };
}
/** Does the man who runs it keep some back? Only in the player's outfit, where somebody might look at the figures. */
export function skims(w: World, v: Venue, mgr: Person): boolean {
  const pl = me(w);
  if (!pl || mgr.id === pl.id || mgr.outfitId !== pl.outfitId || v.owner !== pl.outfitId || !has(mgr, 'greedy')) return false;
  if (watched(w, v)) return false;
  const over = P(w, mgr.capo) ?? P(w, w.outfits[v.owner!]?.boss);
  return !!over && loyalty(w, mgr.id, (isOwn(w, mgr) ? pl : over).id) < 18;
}
export const SKIM = 0.14;

// ---------------------------------------------------------------- whose word goes

/** Can the player settle how this place is run? A man settles his own, a capo his crew's, and the top of the table all of them. */
export function mayRun(w: World, v: Venue): boolean {
  const pl = me(w);
  if (!pl || pl.outfitId === null || v.owner !== pl.outfitId) return false;
  if (v.manager === pl.id || pl.rank === 'boss' || pl.rank === 'underboss' || pl.rank === 'consigliere') return true;
  const m = P(w, v.manager);
  return (leads(pl) && m?.capo === pl.id) || (!!m && isOwn(w, m));
}

/** What an outfit could run from this place. */
export function racketsAt(w: World, v: Venue, o: Outfit): RacketKind[] {
  const h = w.hoods[v.hood];
  return RACKET_KEYS.filter((k) => racketLive(k, yearOf(w.day)) && RACKETS[k].hosts.includes(v.kind)
    && !(k === 'narcotics' && !narcoticsAllowed(w, o)) && !((k === 'docks' || k === 'fish') && !h.docks) && !(k === 'garment' && h.wealth < 2));
}

/** How many places each man is minding. */
function loads(w: World): Map<number, number> {
  const load = new Map<number, number>();
  for (const x of w.venues) if (x.manager !== undefined) load.set(x.manager, (load.get(x.manager) ?? 0) + 1);
  return load;
}
/** Why the player can't leave this man in charge of it, if he can't. The card lists only a dozen, so a man who isn't on the list may still be the man. */
export function mindBar(w: World, v: Venue, x: Person, load = loads(w)): string | undefined {
  const pl = me(w), top = pl.rank === 'boss' || pl.rank === 'underboss' || pl.rank === 'consigliere';
  if (!isAlive(x) || x.outfitId === null || x.outfitId !== v.owner) return `${He(x)} is not one of yours to put there.`;
  if (isInside(w, x)) return `${He(x)} is in no position to mind anything.`;
  if (x.id === pl.id) return undefined;
  if (!(top || x.capo === pl.id || isOwn(w, x) || (w.player.guys ?? []).includes(x.id))) { const k = P(w, x.capo); return `${He(x)} answers to ${isAlive(k) ? nm(k) : 'somebody else'}, and not to you.`; }
  if (!(x.rank === 'associate' || x.rank === 'soldier' || (top && x.rank === 'capo'))) return `${He(x)} is above that kind of thing.`;
  const cap = mindCap(skill(x, 'acumen'), capRank(w, x));
  return (load.get(x.id) ?? 0) >= cap ? `${He(x)} is minding ${cap === 1 ? 'a place' : `${(['', '', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight'][cap] ?? cap)} places`} already, and has the head for no more.` : undefined;
}
/** The men the player could leave in charge of it, for the list on its card: himself, whoever has asked for it, and the best heads for money. */
function minders(w: World, v: Venue): Person[] {
  const pl = me(w), load = loads(w);
  const at = (x: Person) => Number(x.id === pl.id) * 2 + Number(x.want?.kind === 'place' && x.want.venue === v.id);
  return members(w, w.outfits[v.owner!]).filter((x) => x.id !== v.manager && (x.id === pl.id || x.rank !== 'capo' || at(x) > 0) && !mindBar(w, v, x, load))
    .sort((a, b) => at(b) - at(a) || skill(b, 'acumen') - skill(a, 'acumen')).slice(0, 12);
}
/** Put a man in charge of a place. The player has said so, and what it cost him in hours is somebody else's sum. */
export function handPlace(c: Ctx, v: Venue, x: Person): string {
  const { w } = c, pl = me(w), m = P(w, v.manager), was = isAlive(m) && m.id !== pl.id && m.id !== x.id ? m : undefined;
  v.manager = x.id;
  if (was) remember(w, was.id, pl.id, { kind: 'slight', act: 'took_venue', w: 8 });
  if (x.id === pl.id) return `You run ${v.name} yourself now.${was ? ` ${first(was)} was told at the club, in front of people.` : ''}`;
  remember(w, x.id, pl.id, { kind: 'debt', act: 'given_place', w: 12 });
  sawHim(w, x);
  // the ones who went to get it, and watched it go to a man who did not
  let sore = '';
  if (v.won && w.day - v.won.day < 120 && !v.won.by.includes(x.id)) {
    const by = v.won.by.map((y) => P(w, y)).filter((y): y is Person => !!y && isAlive(y));
    for (const y of by) remember(w, y.id, pl.id, { kind: 'slight', act: 'passed_over_place', w: 4 });
    if (by.length) { bump(w, leadOf(x), -1); sore = ` ${by.length === 1 ? `${first(by[0])}, who went to get it, heard` : 'The men who went to get it heard'} about it from somebody else.`; }
  }
  v.won = undefined;
  return `${nm(x)} runs ${v.name} now.${was ? ` ${first(was)} gave the keys back and kept the ashtray.` : ''}${sore}`;
}

export interface PlaceView {
  pace: 'quiet' | 'steady' | 'squeeze'; paces: { key: string; label: string; hint: string }[];
  rackets: { key: string; label: string; pays: string }[]; racket?: string;
  minders: { ref: PersonRef; acumen: number; discretion: number; nerve: number; you: boolean }[];
  /** What a place like this ought to make in an ordinary month, run the way it is run. */
  should?: number;
  locked?: string;
}
/** The place's own settings, for the card. Nothing when it is not his to settle. */
export function placeView(w: World, v: Venue, src?: Set<number>): PlaceView | undefined {
  const pl = me(w);
  if (!pl || !isAlive(pl) || !mayRun(w, v)) return undefined;
  const o = w.outfits[v.owner!];
  const locked = isInside(w, pl) ? 'You are locked up. It runs the way you left it.' : pl.rank === 'boss' && w.player.delegate?.street ? 'Your underboss sees to the street.' : undefined;
  return {
    pace: v.pace ?? 'steady', paces: (['quiet', 'steady', 'squeeze'] as const).map((k) => ({ key: k, label: PACE[k].label, hint: PACE[k].hint })),
    rackets: racketsAt(w, v, o).map((k) => ({ key: k, label: RACKETS[k].label, pays: RACKETS[k].income >= 900 ? 'pays well' : RACKETS[k].income >= 450 ? 'pays' : 'pays a little' })), racket: v.racket,
    minders: locked ? [] : minders(w, v).map((x) => ({ ref: ref(w, x, src), acumen: skill(x, 'acumen'), discretion: skill(x, 'discretion'), nerve: skill(x, 'nerve'), you: x.id === pl.id })),
    should: v.racket ? usualTake(w, v) : undefined, locked,
  };
}
const usualTake = (w: World, v: Venue) => { const n = usualGross(w, v); return n >= 200 ? Math.round(n / 50) * 50 : Math.round(n / 10) * 10; };

/** What stands out about a place, in a few words, for the card. */
export function placeNotes(w: World, v: Venue): string[] {
  const pl = me(w), out: string[] = [];
  const o = pl?.outfitId;
  if (o === null || o === undefined) return out;
  if (v.owner === o) {
    const m = runner(w, v);
    if ((v.turning ?? 0) > w.day) out.push('shut while it is turned over to the new trade');
    if (m && isInside(w, m)) out.push(`nobody is minding it: ${first(m)} is inside`);
    else if (m && outNow(w).has(m.id)) out.push(`${first(m)} is out on other work, and it shows`);
    if ((v.guardUntil ?? 0) > w.day) out.push('watched, for now');
    if ((v.boostUntil ?? 0) > w.day) out.push('trade is up');
    if (mayRun(w, v) && v.skim) out.push('takes in less than it should');
  } else if (manOutKnown(w, v)) out.push(`${first(manOut(w, v)!)}, who runs it, is out on a job. Nobody is minding it tonight`);
  else if (v.weak && v.weak.by === o && v.weak.until > w.day) out.push('softened up: easier to take, for now');
  else if (v.owes && v.owes.outfit === o && v.owes.until > w.day) out.push('the owner owes you a good turn');
  return out;
}

/** Sets something about a place. */
export function setPlace(c: Ctx, id: number, set: PlaceSetting, value?: string | number): string {
  const { w } = c;
  const v = placeOf(w, id), pl = me(w);
  if (!v || !pl || !isAlive(pl) || pl.outfitId === null) return 'Not possible.';
  if (isInside(w, pl)) return 'You are locked up. It will wait.';
  const o = w.outfits[pl.outfitId];
  if (set === 'callin') return callIn(c, v, pl, o);
  if (!mayRun(w, v)) return 'That is not yours to settle.';
  if (pl.rank === 'boss' && w.player.delegate?.street) return 'Your underboss sees to the street.';
  const say = (msg: string) => { chron(w, { kind: 'action', text: msg, people: [pl.id], houses: [pl.houseId], weight: 1, public: false }); return msg; };
  const m = P(w, v.manager);
  switch (set) {
    case 'pace': {
      if (value !== 'quiet' && value !== 'steady' && value !== 'squeeze') return 'Not possible.';
      if ((v.pace ?? 'steady') === value) return '';
      v.pace = value === 'steady' ? undefined : value;
      return say(value === 'quiet' ? `${cap(v.name)} goes quiet: the good customers, the back door, and home by midnight.` : value === 'squeeze' ? `${cap(v.name)} is to bring in more. The street will pay it, and swear about it.` : `${cap(v.name)} goes back to running the way it always did.`);
    }
    case 'racket': {
      const k = value as RacketKind;
      if (!racketsAt(w, v, o).includes(k)) return 'You could not run that from there.';
      if (v.racket === k) return '';
      if ((v.turning ?? 0) > w.day) return 'They are still carrying the last lot out.';
      v.racket = k; v.turning = w.day + TURNING; v.earned = 0; houseTurned(v);
      return say(`${cap(v.name)} will run ${RACKETS[k].label}. It makes nothing for a month while they carry the old things out and the new things in.`);
    }
    case 'mind': {
      const x = P(w, Number(value));
      if (!x || x.id === v.manager) return 'Not possible.';
      const why = mindBar(w, v, x);
      if (why) return why;
      if ((w.player.ap ?? 0) < hoursFor('take_over_running')) return noHours(hoursFor('take_over_running'));
      spendHours(w, hoursFor('take_over_running'));
      return say(handPlace(c, v, x));
    }
    case 'drop': {
      const was = v.name;
      if (m && isAlive(m) && m.id !== pl.id) remember(w, m.id, pl.id, { kind: 'slight', act: 'took_venue', w: 7 });
      releaseVenue(w, v); clearPlace(w, v);
      w.metrics.venueChanges++;
      return say(`You let ${was} go. The owner sent a cake, and nobody knew what to do with it.`);
    }
  }
  return 'Not possible.';
}

/** A man who owes you a good turn is asked for it: no shakedown, no heat, and an owner who thinks well of you. */
function callIn(c: Ctx, v: Venue, pl: Person, o: Outfit): string {
  const { w } = c;
  if (v.owner !== undefined || !v.owes || v.owes.outfit !== o.id || v.owes.until <= w.day) return 'He does not owe you anything.';
  if ((w.player.ap ?? 0) < 1) return noHours(1);
  spendHours(w, 1);
  v.owes = undefined;
  claimVenue(c, v, o);
  v.manager = pl.id;
  const msg = `The man at ${v.name} said he'd been wondering when you would come by. There was no need to lean on anything. ${v.racket ? `It runs ${RACKETS[v.racket].label} for ${o.name} now, and it's yours to look after.` : 'It is with you now.'}`;
  chron(w, { kind: 'action', text: msg, people: [pl.id], houses: [pl.houseId], weight: 1, public: false });
  return msg;
}

/** A place that changes hands starts clean. */
export function clearPlace(w: World, v: Venue) { houseLost(w, v); v.pace = undefined; v.turning = undefined; v.guardUntil = undefined; v.boostUntil = undefined; v.weak = undefined; v.owes = undefined; v.skim = undefined; v.won = undefined; }

/** Monthly: an underboss who has been given the street runs the hot places quietly and the rest as they are. */
export function groundMonthly(c: Ctx) {
  const { w } = c;
  for (const v of w.venues) {
    if (v.weak && v.weak.until <= w.day) v.weak = undefined;
    if (v.owes && v.owes.until <= w.day) v.owes = undefined;
  }
  housesMonthly(c);
  const pl = me(w);
  if (!pl || pl.outfitId === null || pl.rank !== 'boss' || w.player.auto || !delegated(w, 'street')) return;
  for (const v of w.venues) if (v.owner === pl.outfitId) {
    const hot = v.heat > 45 || w.hoodState[v.hood].heat > 60;
    v.pace = hot ? 'quiet' : v.pace === 'quiet' && v.heat > 25 ? 'quiet' : undefined;
  }
}

// ---------------------------------------------------------------- work moves the ground

type Mark = 'cool' | 'guard' | 'lift' | 'owe' | 'weaken';
/** What a job at this place would do to it, if the place is more than somewhere for it to happen. */
export function markOf(w: World, job: Job): { mark: Mark; v: Venue } | undefined {
  const def = JOB[job.def], v = placeOf(w, job.venue);
  if (!def || !v || job.outfit === null || def.war || v.kind === 'track') return undefined;
  if (v.owner === job.outfit) return def.cat === 'fix' ? { mark: 'cool', v } : def.cat === 'muscle' ? { mark: 'guard', v } : def.cat === 'hustle' || def.cat === 'smuggling' ? { mark: 'lift', v } : undefined;
  if (v.owner === undefined) return def.victim !== 'shop' && (def.cat === 'fix' || def.cat === 'muscle' || def.cat === 'hustle') ? { mark: 'owe', v } : undefined;
  return def.victim === 'rival' || def.cat === 'muscle' || def.cat === 'theft' || def.cat === 'hustle' ? { mark: 'weaken', v } : undefined;
}
const LINE: Record<Mark, (v: Venue, them: string) => string> = {
  cool: (v) => `${cap(v.name)} is yours. Done clean, it cools off. Done loud, the heat lands on it.`,
  guard: (v) => `${cap(v.name)} is yours. Done clean, nobody tries it for a season. Done loud, the heat lands on it.`,
  lift: (v) => `${cap(v.name)} is yours. Done clean, its takings go up for a season. Done loud, the heat lands on it.`,
  owe: (v) => `${cap(v.name)} pays nobody. Done clean, the owner may come in with you without being leaned on. Done badly, he goes to somebody else.`,
  weaken: (v, them) => `${cap(v.name)} belongs to ${them}. Done clean, it's easier to take for a season. Done badly, they'll know who it was and guard it.`,
};
export function groundLine(w: World, job: Job): string | undefined {
  const m = markOf(w, job);
  return m && LINE[m.mark](m.v, m.v.owner !== undefined ? w.outfits[m.v.owner]?.name ?? 'somebody else' : '');
}

/** The job is over: what it did to the place. Only the player's own work counts, so other men's jobs do not churn the map. */
export function applyMark(c: Ctx, job: Job, leader: Person): string | undefined {
  const { w, rng } = c;
  const m = markOf(w, job);
  if (!m || job.outfit === null) return undefined;
  const { mark, v } = m;
  const clean = job.result === 'clean', loud = job.result === 'messy', busted = job.result === 'busted';
  const until = w.day + SEASON;
  if (mark === 'cool' || mark === 'guard' || mark === 'lift') {
    if (!clean) { v.heat = Math.min(100, v.heat + (busted ? 22 : loud ? 14 : 9)); if (!loud) return `The precinct has written down the name of ${v.name}.`; return `Half the street saw it, and saw it was ${v.name}.`; }
    if (mark === 'cool') { v.heat *= 0.35; addHeat(w, v.hood, -Math.min(10, w.hoodState[v.hood].heat * 0.2)); helpedCool(w, leader, v.hood); return `Nobody is looking at ${v.name} now.`; }
    if (mark === 'guard') { v.guardUntil = until; return `Nobody will try ${v.name} for a while.`; }
    v.boostUntil = until; return `Trade is up at ${v.name}.`;
  }
  if (mark === 'owe') {
    if (clean || (loud && rng.chance(0.3))) { v.owes = { outfit: job.outfit, until: w.day + 150 }; return `The man at ${v.name} says he owes you one. He'd come in with you now, if you asked.`; }
    if (loud) return undefined;
    const near = Object.values(w.outfits).filter((x) => !x.dissolved && x.id !== job.outfit && x.turf.includes(v.hood));
    if (near.length && rng.chance(0.35)) { const x = rng.pick(near); claimVenue(c, v, x); return `The man at ${v.name} went to ${x.name} about it, and pays them now.`; }
    addHeat(w, v.hood, 5);
    return `The man at ${v.name} went to the precinct about it.`;
  }
  if (clean) { v.weak = { by: job.outfit, until }; return `${cap(v.name)} is wide open for a while.`; }
  if (loud) return undefined;
  v.weak = undefined; v.guardUntil = until;
  return `They know at ${v.name} who it was, and there are two men on the door now.`;
}

/** The man who runs a place, when he is out on other work tonight and not in it. */
export function manOut(w: World, v: Venue): Person | undefined {
  const m = P(w, v.manager);
  return m && isAlive(m) && !isInside(w, m) && outNow(w).has(m.id) ? m : undefined;
}
/** The same, for another outfit's place, when the player would have heard: he lives there, or has anybody there at all. */
export function manOutKnown(w: World, v: Venue): Person | undefined {
  if (v.owner === undefined || v.owner === me(w)?.outfitId) return undefined;
  const m = manOut(w, v);
  return m && (!w.player.fog || v.hood === me(w)?.hood || (me(w)?.outfitId != null && w.outfits[me(w).outfitId!].turf.includes(v.hood)) || earsIn(w, v.hood).score >= 0.05) ? m : undefined;
}

/** The places of the player's that are in trouble, and the sort of work that would help: the board leans that way. */
export function troubled(w: World): { hot: Venue[]; pressed: Venue[] } {
  const pl = me(w);
  if (!pl || pl.outfitId === null) return { hot: [], pressed: [] };
  const o = w.outfits[pl.outfitId];
  const mine = w.venues.filter((v) => v.owner === o.id && mayRun(w, v));
  const sore = new Set(Object.entries(o.grudges ?? {}).filter(([, n]) => n > 15).map(([k]) => Number(k)));
  const rivals = (h: number) => Object.values(w.outfits).some((x) => !x.dissolved && x.id !== o.id && x.turf.includes(h) && (sore.has(x.id) || (x.grudges?.[o.id] ?? 0) > 25 || atWar(w, x.id, o.id)));
  return { hot: mine.filter((v) => v.heat > 40 || w.hoodState[v.hood].heat > 50), pressed: mine.filter((v) => !((v.guardUntil ?? 0) > w.day) && rivals(v.hood)) };
}
/** Work the board would sooner offer, by place. */
export function helpAt(w: World, def: JobDef, t = troubled(w)): Venue | undefined {
  const list = def.cat === 'fix' ? t.hot : def.cat === 'muscle' && def.victim !== 'rival' ? t.pressed : [];
  const kinds = def.place.venues;
  return list.filter((v) => !kinds || kinds.includes(v.kind)).sort((a, b) => b.heat - a.heat)[0];
}
