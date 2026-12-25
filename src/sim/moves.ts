// A move on a place: a shakedown, a takeover, a truck off the pier, or a message. The player sits down first and says who does what.
// One man goes in first, one watches the street, and one stays behind to run the place if it is won. The odds the planning table
// shows are the odds the move is settled by. Moves other people order are still picked and settled in ops.ts.
import type { MoveParts, OpKind, Operation, Outfit, Person, Venue, World } from './types';
import type { PersonRef } from './viewtypes';
import { chron, ctxOf, hoursFor, isAlive, isInside, loyalty, P, getRel, remember, skill, spendHours, type Ctx } from './world';
import { atWar, startOp } from './ops';
import { placeTakenBy } from './warbook';
import { outfitStrength } from './family';
import { addHeat, claimVenue, moveSentiment, venuesOf } from './street';
import { beating } from './acts';
import { crewCandidates, type CrewCand } from './jobs';
import { bump, crewOdds, leadOf, sawHim, towardAim } from './crews';
import { practise } from './trades';
import { yearOf } from './calendar';
import { groundDef, outNow } from './out';
import { manOut, manOutKnown } from './ground';
import { knowsView, noteMove, type KnowsView } from './knows';
import { RACKETS } from './data/rackets';
import { ref, sources } from './view';
import { venueActions } from './table';
import { raise } from './events';
import { first, his, nm } from './text';
import type { Job } from './types';

export type MoveKey = 'shakedown' | 'takeover' | 'hijack' | 'bombing';
export const MOVES: ReadonlySet<string> = new Set<MoveKey>(['shakedown', 'takeover', 'hijack', 'bombing']);
export type Part = keyof MoveParts;
/** Nobody stays behind when there is nothing to run. */
export const partsOf = (key: string): Part[] => (key === 'takeover' || key === 'shakedown' ? ['front', 'door', 'stay'] : ['front', 'door']);

const me = (w: World) => w.people[w.player.charId];
/** "Sal", "Sal and Vito", "Sal, Vito and Dom". */
const crewmatesLine = (names: string[]): string => (names.length < 2 ? names.join('') : `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`);
const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
const placeOf = (w: World, id: number | undefined): Venue | undefined => (id === undefined ? undefined : w.venues.find((x) => x.id === id));

// ---------------------------------------------------------------- the odds

/** The men who are still able to do the part they were given. */
function hands(w: World, parts: MoveParts): { front?: Person; door?: Person; stay?: Person } {
  const get = (id?: number) => { const p = P(w, id); return p && isAlive(p) && !isInside(w, p) ? p : undefined; };
  return { front: get(parts.front), door: get(parts.door), stay: get(parts.stay) };
}

export interface MoveOdds { p: number; word: string; talk: string; heat: string; notes: string[]; quiet: number }

/** How well men know each other's work: jobs done with the player, and what they remember of one another. */
function known(w: World, men: Person[]): number {
  let n = 0, pairs = 0;
  for (let i = 0; i < men.length; i++) for (let j = i + 1; j < men.length; j++) { pairs++; if (getRel(w, men[i].id, men[j].id)?.mems.some((m) => m.act === 'worked_together')) n++; }
  return pairs ? n / pairs : 0;
}

export function moveOdds(w: World, o: Outfit, key: OpKind, v: Venue, parts: MoveParts, leaked = false, tonight = false): MoveOdds {
  const { front, door, stay } = hands(w, parts);
  const men = [front, door, stay].filter((x): x is Person => !!x);
  const notes: string[] = [];
  const you = (x: Person) => (x.id === w.player.charId ? 'you' : first(x));
  const nerve = front ? skill(front, 'nerve') : 2;
  // what the men add, on the scale a takeover is fought on: three points for a man, one off for an empty place
  let team = 0;
  if (!front) { team -= 2; notes.push('nobody to go in first'); } else if (nerve >= 12) notes.push(`${you(front)} will not be talked out of the doorway`); else if (nerve <= 6) notes.push(front.id === w.player.charId ? 'you do not have the nerve for the door' : `${first(front)} does not have the nerve for the door`);
  if (door) { team += 3 + (skill(door, 'discretion') - 8) * 0.25; } else { team -= 1; notes.push('nobody watching the street'); }
  if (partsOf(key).includes('stay')) { if (stay) team += 3; else { team -= 1; notes.push('nobody to stay behind'); } }
  const k = known(w, men);
  if (k > 0) { team += k * 2.5; notes.push(k >= 0.6 ? 'they have worked together before' : 'some of them have worked together'); }
  const crew = crewOdds(w, men);
  if (crew.note) notes.push(crew.note);
  let p: number;
  if (key === 'takeover') {
    const d = v.owner !== undefined ? w.outfits[v.owner] : undefined;
    const dm = P(w, v.manager);
    const ground = groundDef(w, v, o.id);
    const gone = tonight ? manOut(w, v) : undefined;
    // going tonight means going without looking the place over, but nobody who matters is in it
    const att = nerve + team + outfitStrength(w, o) / 6 - (leaked ? 4 : 0) - (tonight ? 2 : 0);
    const def = (dm && isAlive(dm) && !isInside(w, dm) && !gone ? skill(dm, 'nerve') : 2) + ground + (d ? outfitStrength(w, d) / 6 : 0) + (d?.mattresses && d.mattresses > w.day ? 3 : 0);
    p = clamp(0.5 + (att - def) / 30, 0.12, 0.88);
    if (dm && isInside(w, dm)) notes.push('the man who runs it is locked up');
    if (gone) notes.push(`${first(gone)} is out, and nobody is minding it`, 'nobody has looked it over');
    if (ground > 0) notes.push('they are guarding it');
    if (ground < 0) notes.push('it has been softened up');
  } else if (key === 'shakedown') {
    const own = o.turf.includes(v.hood);
    p = clamp(0.86 - (own ? 0 : 0.2) - (v.tier - 1) * 0.07 + ((front ? (skill(front, 'nerve') + skill(front, 'presence')) / 2 : 2) - 9) * 0.015 + team * 0.012, 0.3, 0.97);
    if (!own) notes.push('it is not your outfit\'s ground');
    if (w.hoodState[v.hood].heat > 70) { p *= door ? 0.75 : 0.6; notes.push('the precinct is all over the street'); }
  } else if (key === 'hijack') {
    p = clamp(0.8 + ((front ? skill(front, 'cunning') : 2) - 8) * 0.015 + (nerve - 8) * 0.008 + team * 0.012, 0.35, 0.95);
  } else p = clamp(0.78 + (nerve - 8) * 0.015 + team * 0.012, 0.4, 0.96);
  p = clamp(p + crew.odds, 0.1, 0.97);
  const disc = door ? skill(door, 'discretion') : 2;
  return {
    p, word: p >= 0.8 ? 'near certain' : p >= 0.62 ? 'good odds' : p >= 0.45 ? 'even odds' : p >= 0.3 ? 'long odds' : 'a long shot',
    talk: disc >= 12 ? 'nobody will hear' : disc >= 7 ? 'word may get out' : 'word will likely get out', quiet: disc,
    heat: disc >= 12 ? 'hardly noticed' : disc >= 7 ? 'some notice' : 'the whole street looks out of the window', notes,
  };
}

/** The discretion that decides whether a move gets talked about: that of the man on the street, and next to none if there is nobody. */
export const doorLeak = (w: World, op: Operation): number => { const d = hands(w, op.parts ?? {}).door; return d ? skill(d, 'discretion') : 2; };

// ---------------------------------------------------------------- who can be asked

/** Asking a man onto a move is asking him onto a job: the same men, the same reasons, for work that can go wrong at the door. */
const asJob = (w: World, v: Venue): Job => ({ id: -1, def: 'windows', leader: w.player.charId, crew: [], outfit: me(w)?.outfitId ?? null, hood: v.hood, venue: v.id, source: 'own', offered: w.day, expires: w.day });
/** What the promise of a place of his own is worth to a man who is asked to come. */
const PLACE = 12;

export interface MoveCand extends CrewCand { nerve: number; discretion: number; acumen: number }
export function moveCandidates(w: World, v: Venue): MoveCand[] {
  const pl = me(w);
  if (!pl) return [];
  const out = outNow(w);
  return crewCandidates(w, asJob(w, v)).filter((x) => !out.has(x.id) && w.people[x.id].outfitId === pl.outfitId)
    .map((x) => { const p = w.people[x.id]; return { ...x, nerve: skill(p, 'nerve'), discretion: skill(p, 'discretion'), acumen: skill(p, 'acumen') }; });
}
const wordFor = (will: number): CrewCand['word'] => (will >= 15 ? 'yes' : will >= 0 ? 'maybe' : 'no');

/** The best men for it among those who would come, for when nobody sat down and chose. */
export function autoParts(w: World, key: string, v: Venue): MoveParts {
  const pl = me(w);
  const parts: MoveParts = {};
  const free = moveCandidates(w, v).filter((x) => x.word === 'yes');
  const used = new Set<number>();
  const best = (k: 'nerve' | 'discretion' | 'acumen') => free.filter((x) => !used.has(x.id)).sort((a, b) => b[k] - a[k])[0];
  const f = best('nerve');
  if (f && f.nerve > skill(pl, 'nerve')) { parts.front = f.id; used.add(f.id); } else { parts.front = pl.id; used.add(pl.id); }
  const d = best('discretion');
  if (d) { parts.door = d.id; used.add(d.id); } else if (!used.has(pl.id)) { parts.door = pl.id; used.add(pl.id); }
  if (partsOf(key).includes('stay')) { if (!used.has(pl.id)) parts.stay = pl.id; else { const s = best('acumen'); if (s) parts.stay = s.id; } }
  return parts;
}

// ---------------------------------------------------------------- the planning table

export interface MoveView {
  key: MoveKey; venue: number; title: string; place: string; line: string; hours: number; enabled: boolean; reason?: string;
  parts: { key: Part; label: string; hint: string }[];
  you: { ref: PersonRef; nerve: number; discretion: number; acumen: number };
  men: { ref: PersonRef; word: CrewCand['word']; stayWord: CrewCand['word']; why: string; rel: string; jobs: number; nerve: number; discretion: number; acumen: number; minds?: string; knows?: KnowsView }[];
  odds: MoveOdds;
  /** The man who runs it is out on other work, and the player has heard: it can be done tonight. */
  tonight?: { name: string; line: string };
}
const PART_TEXT: Record<Part, { label: string; hint: string }> = {
  front: { label: 'Goes in first', hint: 'Needs nerve. If it turns ugly, it turns ugly on him.' },
  door: { label: 'Watches the street', hint: 'Needs discretion. A quiet man keeps it from getting about, and keeps the precinct asleep.' },
  stay: { label: 'Stays to run it', hint: 'Needs a head for money. If it is won, the place is his to run, and he will remember who gave it to him.' },
};
const TITLE: Record<MoveKey, string> = { shakedown: 'Shake it down', takeover: 'Take it from them', hijack: 'Take a truck off it', bombing: 'Send a message to it' };

export function moveView(w: World, key: string, venue: number, parts: MoveParts, tonight = false): MoveView | undefined {
  const v = placeOf(w, venue), pl = me(w);
  if (!v || !pl || pl.outfitId === null || !MOVES.has(key)) return undefined;
  const o = w.outfits[pl.outfitId];
  const act = venueActions(w, v).find((a) => a.key === key);
  const src = sources(w);
  const owner = v.owner !== undefined ? w.outfits[v.owner] : undefined;
  const k = key as MoveKey;
  const line = k === 'takeover' ? `${owner ? `It belongs to ${owner.name}` : 'It belongs to somebody else'}. They will remember it, and may answer it.${owner && atWar(w, o.id, owner.id) ? ' You are at war with them already.' : ''}`
    : k === 'shakedown' ? 'It pays nobody. The owner will need it explained to him.' : k === 'hijack' ? 'Fast money in a lump, if the truck holds what they say it holds.' : 'In the small hours, with nobody inside. The whole street will understand it.';
  const gone = k === 'takeover' ? manOutKnown(w, v) : undefined;
  const c = ctxOf(w);
  return {
    ...(gone ? { tonight: { name: first(gone), line: `${nm(gone)}, who runs it, is out on a job and won't be back for a few days. Go tonight and there is nobody to stand in the door, but nobody will have looked the place over first.` } } : {}),
    key: k, venue, title: TITLE[k], place: `${v.name} on ${v.street}`, line, hours: hoursFor(key), enabled: !!act?.enabled, reason: act ? act.reason : 'It is too late for that.',
    parts: partsOf(key).map((p) => ({ key: p, ...PART_TEXT[p] })),
    you: { ref: ref(w, pl, src), nerve: skill(pl, 'nerve'), discretion: skill(pl, 'discretion'), acumen: skill(pl, 'acumen') },
    men: moveCandidates(w, v).map((x) => {
      const minds = w.venues.find((y) => y.manager === x.id && y.owner === o.id);
      return { ref: ref(w, w.people[x.id], src), word: x.word, stayWord: wordFor(x.will + PLACE), why: x.why, rel: x.rel, jobs: x.jobs, nerve: x.nerve, discretion: x.discretion, acumen: x.acumen, ...(minds ? { minds: minds.name } : {}), knows: knowsView(c, w.people[x.id]) };
    }),
    odds: moveOdds(w, o, k, v, parts, false, tonight && !!gone),
  };
}

/** It is settled at the table: the men are asked, and what is left of the plan goes ahead. */
export function planMove(c: Ctx, key: string, venue: number, want: MoveParts, tonight = false): string {
  const { w, rng } = c;
  const v = placeOf(w, venue), pl = me(w);
  if (!v || !pl || pl.outfitId === null || !MOVES.has(key)) return 'Not possible.';
  const o = w.outfits[pl.outfitId];
  const a = venueActions(w, v).find((x) => x.key === key);
  if (!a || !a.enabled) return a?.reason ?? 'Not possible.';
  const now = tonight && key === 'takeover' && !!manOutKnown(w, v);
  if (tonight && !now) return 'He is back already. It will have to be done the long way.';
  spendHours(w, hoursFor(key));
  const capo = P(w, pl.capo) ?? P(w, o.boss);
  const say = (msg: string) => { chron(w, { kind: 'action', text: msg, people: [pl.id], houses: [pl.houseId], weight: 1, public: false }); return msg; };
  if (key === 'takeover' && pl.rank === 'associate' && capo && loyalty(w, capo.id, pl.id) < 0) return say(`${first(capo)} told you to stay in your lane.`);
  const cands = new Map(moveCandidates(w, v).map((x) => [x.id, x]));
  const parts: MoveParts = {};
  const used = new Set<number>(), no: Person[] = [];
  for (const k of partsOf(key)) {
    const id = want[k];
    if (id === undefined || used.has(id)) continue;
    if (id === pl.id) { parts[k] = id; used.add(id); continue; }
    const x = cands.get(id), p = P(w, id);
    if (!x || !p) continue;
    const will = x.will + (k === 'stay' ? PLACE : 0);
    const word = wordFor(will);
    if (word === 'yes' || (word === 'maybe' && rng.chance(Math.min(0.85, (will + 6) / 24)))) { parts[k] = id; used.add(id); }
    else { no.push(p); remember(w, pl.id, p.id, { kind: 'slight', act: 'turned_down_job', w: 4 }); }
  }
  // somebody has to go through the door
  let stepped = false;
  if (parts.front === undefined && !used.has(pl.id)) { parts.front = pl.id; used.add(pl.id); stepped = no.length > 0; }
  const team = [...used].filter((id) => id !== pl.id).map((id) => w.people[id]);
  const op = startOp(c, o, key as OpKind, pl, { venue: v.id, player: true, team, parts });
  if (!op) return 'It is already in hand.';
  if (now) op.tonight = true;
  for (const x of team) sawHim(w, x);
  const refused = no.length ? ` ${crewmatesLine(no.map(first))} said no.${stepped ? ' So you will go in first yourself.' : ''}` : '';
  const names = team.length ? crewmatesLine(team.map(first)) : '';
  const msg = key === 'hijack' ? `You have a man inside the terminal who knows which truck.${names ? ` ${names} will be with you.` : ' You will do it alone.'}`
    : key === 'bombing' ? `A man who knows about these things has been sent for.${names ? ` ${names} will see to the rest.` : ''}`
      : `${names ? `You and ${names}` : 'You, and nobody else,'} will go and see about ${v.name}.`;
  if (now) {
    // it is settled before anybody is home
    let how = '';
    resolveMove(c, op, o, pl, v, (t) => { how = t; });
    return say(`${names ? `You and ${names}` : 'You, by yourself,'} went over to ${v.name} the same night.${refused} ${how}`);
  }
  return say(msg + refused);
}

// ---------------------------------------------------------------- how it comes out

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** Settles a move the player planned. False when it is no longer the thing that was planned, and ops.ts should see to it. */
export function resolveMove(c: Ctx, op: Operation, o: Outfit, leader: Person, v: Venue | undefined, tell?: (text: string) => void): boolean {
  const { w, rng } = c;
  if (!op.parts || !MOVES.has(op.kind)) return false;
  if (!v) { op.done = true; op.result = 'abandoned'; return true; }
  // it changed hands while they were getting ready
  if (op.kind === 'shakedown' && v.owner !== undefined && v.owner !== o.id) { op.kind = 'takeover'; op.progress = 40; return true; }
  if (op.kind === 'takeover' && (v.owner === undefined || w.outfits[v.owner]?.dissolved)) op.kind = 'shakedown';
  if (v.owner === o.id && op.kind !== 'hijack') { op.done = true; op.result = 'overtaken'; raise(c, 'op_result', { title: 'It is done already', text: `By the time you were ready, ${v.name} was already with ${o.name}. Nobody had thought to telephone.` }); return true; }
  const key = op.kind as MoveKey;
  if (key === 'bombing' && v.owner === undefined) { op.done = true; op.result = 'abandoned'; return true; }
  const { front, door, stay } = hands(w, op.parts);
  const men = [front, door, stay].filter((x): x is Person => !!x);
  const pl = leader;
  const f = front ?? pl;
  const odds = moveOdds(w, o, key, v, op.parts, op.leaked, op.tonight);
  const win = rng.chance(odds.p);
  const loud = clamp(1.35 - odds.quiet / 30, 0.75, 1.3);
  const fYou = f.id === pl.id;
  let text = '';
  const lost = () => { op.done = true; op.result = 'failed'; w.metrics.opsFailed++; };
  const won = () => { op.done = true; op.result = 'done'; };
  switch (key) {
    case 'shakedown': {
      if (win) {
        claimVenue(c, v, o);
        text = `${fYou ? 'You' : nm(f)} had a word with the owner of ${v.name}. ${v.racket ? `It runs ${RACKETS[v.racket].label} for ${o.name} now.` : 'There is an envelope on Fridays now.'}`;
        moveSentiment(w, v.hood, o.id, -2, 4);
        addHeat(w, v.hood, 3 * loud);
        pl.standing = Math.min(100, pl.standing + 2);
        won();
      } else { text = `The man who owns ${v.name} listened to ${fYou ? 'you' : first(f)}, poured a coffee, and said no. ${rng.pick(['His brother-in-law is a desk sergeant.', 'He has a nephew on the alderman\'s staff.', 'He keeps a shotgun under the counter and everybody on the street knows it.', 'The priest is his cousin, and the priest has a big parish.'])}`; lost(); }
      break;
    }
    case 'takeover': {
      const def = w.outfits[v.owner!];
      const dm = P(w, v.manager);
      const there = dm && isAlive(dm) && !isInside(w, dm) && !outNow(w).has(dm.id) ? dm : undefined;
      // done properly, most of these end with a man putting on his hat. It is the ones that were not thought about that end on the pavement
      const ugly = clamp(0.55 - (odds.p - 0.45) * 0.9, 0.15, 0.6);
      (def.grudges ??= {})[o.id] = (def.grudges[o.id] ?? 0) + (win ? 26 : 12);
      if (win) {
        let how = '';
        if (there) {
          if (rng.chance(ugly)) { beating(c, f, there, `outside ${v.name} on ${v.street}`); how = ` ${nm(there)} of ${def.name} had to be carried to ${his(there)} car.`; }
          else { remember(w, there.id, pl.id, { kind: 'humiliation', act: 'took_venue', w: 16 }); how = ` ${nm(there)} of ${def.name} looked at ${fYou ? 'you' : first(f)}, looked at the door, and got ${his(there)} hat.`; }
        }
        claimVenue(c, v, o);
        placeTakenBy(w, v, f.id);
        w.metrics.takeovers++;
        addHeat(w, v.hood, 6 * loud);
        moveSentiment(w, v.hood, o.id, -1, 6);
        moveSentiment(w, v.hood, def.id, -3, -4);
        pl.standing = Math.min(100, pl.standing + 4);
        text = `${cap(v.name)} on ${v.street} belongs to ${o.name} now.${how}`;
        won();
      } else {
        if (there && rng.chance(ugly)) { beating(c, there, f, `outside ${v.name} on ${v.street}`); text = `${fYou ? 'You' : nm(f)} went in first at ${v.name} and came out on ${fYou ? 'your' : his(f)} back. ${cap(def.name)} still have it.`; }
        else text = `${cap(def.name)} had too many men in the front room at ${v.name}. ${fYou ? 'You' : nm(f)} bought a pack of cigarettes and left.`;
        lost();
      }
      break;
    }
    case 'hijack': {
      addHeat(w, v.hood, 6 * loud);
      if (win) {
        const take = Math.round((800 + rng.next() * 3500) * (w.day > 9500 ? 1.4 : 1) * (op.spoiled ? 0.35 : 1));
        const crewCut = Math.round(take * (1 - o.kickup));
        o.cash += take - crewCut;
        const all = men.includes(pl) ? men : [pl, ...men];
        const share = Math.round(crewCut / all.length);
        for (const x of all) x.wealth += share;
        (w.ledger ??= []).push({ day: w.day, line: 'your end of a truck off the piers', amount: share });
        towardAim(w, pl, 'cash', take);
        pl.standing = Math.min(100, pl.standing + 2);
        text = `A truck left ${v.name} with ${rng.pick(['fur coats', 'cigarettes', 'table linen', 'Scotch in bond', 'radios', 'dental chairs'])} and arrived somewhere else. $${take.toLocaleString()} came off it.`;
        won();
      } else if (f.id !== pl.id || rng.chance(0.6)) {
        f.prisonUntil = w.day + rng.int(60, f.id === pl.id ? 180 : 360);
        text = `The truck was full of tinned peaches and two detectives from the safe-and-loft squad. ${fYou ? 'You are' : `${nm(f)} is`} in the Halloran lockup.`;
        lost();
      } else { text = 'The driver was a talker, and his cousin was a guard. You heard the whistle from the corner and kept walking.'; lost(); }
      break;
    }
    case 'bombing': {
      if (!win) { text = `It did not go off. Somebody on ${v.street} found it at six in the morning and rang the precinct, and ${v.name} opened at nine as usual.`; addHeat(w, v.hood, 12 * loud); lost(); break; }
      const victim = w.outfits[v.owner!];
      v.tier = Math.max(1, v.tier - 1);
      v.closedUntil = w.day + rng.int(90, 240);
      v.stash = 0;
      addHeat(w, v.hood, 30 * loud);
      moveSentiment(w, v.hood, o.id, -10, 12);
      if (victim) (victim.grudges ??= {})[o.id] = (victim.grudges[o.id] ?? 0) + 35;
      chron(w, { kind: 'bombing', head: `Explosion on ${v.street}`, text: `At ten past four in the morning ${v.name} on ${v.street} came apart. Windows went for half a block. Nobody was inside, which was the message, and everyone on ${v.street} understood it.`, people: [], houses: [], weight: 4, public: true });
      won();
      break;
    }
  }
  const got = win && (key === 'shakedown' || key === 'takeover');
  if (got) text += ` ${settle(c, v, pl, men, stay)}`;
  afterwards(c, pl, men, win);
  if (win) noteMove(w, op, men, v.name, v.hood, pl, men.includes(pl));
  // the door teaches a man to stand in doors, and the street teaches him to watch it
  const learnt = ([[front, 'muscle'], [door, 'eyes'], [stay, 'books']] as const).map(([x, role]) => (x && isAlive(x) ? practise(c, x, role, (win ? 2 : 1) + (role === 'muscle' && key === 'takeover' ? 1 : 0), `at ${v.name}, ${yearOf(w.day)}`) : undefined)).filter(Boolean);
  if (learnt.length) text += ` ${learnt.join(' ')}`;
  if (tell) tell(text); else raise(c, 'op_result', { title: key === 'shakedown' ? 'A shakedown' : key === 'takeover' ? 'A takeover' : key === 'hijack' ? 'A hijacking' : 'A bombing', text });
  return true;
}

/** Who gets it. A man who is given a place remembers it; the ones who went and got nothing remember a place kept for yourself. */
function settle(c: Ctx, v: Venue, pl: Person, men: Person[], stay: Person | undefined): string {
  const { w } = c;
  const to = stay ?? pl;
  v.manager = to.id;
  v.won = { day: w.day, by: men.filter((x) => x.id !== pl.id).map((x) => x.id) };
  towardAim(w, pl, 'take', 1, v.hood);
  if (to.id !== pl.id) {
    remember(w, to.id, pl.id, { kind: 'debt', act: 'given_place', w: 13 });
    return `${first(to)} stayed behind to run it, and had ${his(to)} own cup by the end of the week.`;
  }
  const kept = venuesOf(w, w.outfits[pl.outfitId!]).filter((x) => x.manager === pl.id).length;
  if (kept < 3 || men.length < 2) return 'It is yours to run.';
  for (const x of men) if (x.id !== pl.id) remember(w, x.id, pl.id, { kind: 'slight', act: 'kept_it_all', w: 3 });
  bump(w, leadOf(pl), -1);
  return `It is yours to run, which makes ${kept}. The men who went with you can count.`;
}

/** They did it together, and it went well or it did not. */
function afterwards(c: Ctx, pl: Person, men: Person[], win: boolean) {
  const { w } = c;
  for (const x of men) {
    if (x.id === pl.id) continue;
    (w.player.set ??= {})[x.id] = (w.player.set?.[x.id] ?? 0) + 1;
    sawHim(w, x);
    if (win) { remember(w, x.id, pl.id, { kind: 'bond', act: 'worked_together', w: 5 }); remember(w, pl.id, x.id, { kind: 'bond', act: 'worked_together', w: 4 }); }
    for (const y of men) if (win && y.id !== x.id && y.id !== pl.id) remember(w, x.id, y.id, { kind: 'bond', act: 'worked_together', w: 3 });
  }
  if (men.length > 1) bump(w, leadOf(pl), win ? 2 : -1);
}
