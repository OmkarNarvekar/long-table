// The dead. Every violent death is written once in `w.killings` with who did it, where, what the man was doing and which war it
// belongs to, and the same facts ride on the dead man (`p.death`). The paper, the dossier, the war room and the ledger of a man's
// own killings all read from here, so a hitman shot by the man he came for is never reported as a quiet end at the bocce court.
import { lostMan } from './gripes';
import { fmtMonth } from './calendar';
import type { DeathNote, Killing, Person, War, World } from './types';
import type { Rng } from './rng';
import { Cap, first, He, he, him, His, his, nm } from './text';
import { chairEmptied } from './warbook';

/** What the dying man was doing, where, and what the killer says it was about. Passed to `die`. */
export interface Scene { place?: string; scene?: string; job?: string; reason?: string; war?: number; accomplices?: number[] }

/** Causes of death that are somebody's doing or a job's: these go in the ledger. */
const violentCause = (cause: string) => cause === 'murder' || cause === 'beating' || cause === 'self-defence' || cause.startsWith('killed') || cause.startsWith('shot');
export const isViolent = (cause: string | undefined) => !!cause && violentCause(cause);

/** The war two outfits are fighting, if they are. */
export function warBetween(w: World, a: number | null, b: number | null): War | undefined {
  if (a === null || b === null || a === b) return undefined;
  return w.wars.find((x) => !x.ended && ((x.a === a && x.b === b) || (x.a === b && x.b === a)));
}

/** Writes the death down. Called by `die` with whatever the caller knew about the scene. */
export function recordDeath(w: World, p: Person, cause: string, killerId: number | undefined, at?: Scene) {
  const killer = killerId !== undefined ? w.people[killerId] : undefined;
  if (!isViolent(cause) && !at?.scene) { if (at?.place) p.death = { place: at.place }; return; }
  const note: DeathNote = { place: at?.place, scene: at?.scene ?? (cause === 'beating' ? 'beating' : killer ? 'killing' : undefined), job: at?.job, reason: at?.reason, by: killerId };
  const war = at?.war !== undefined ? w.wars.find((x) => x.id === at.war) : warBetween(w, p.outfitId, killer?.outfitId ?? null);
  if (war) note.war = war.id;
  p.death = note;
  if (!isViolent(cause)) return;
  const k: Killing = { day: w.day, victim: p.id, killer: killerId, kind: cause, place: at?.place, scene: note.scene, war: war?.id, victimOutfit: p.outfitId, killerOutfit: killer?.outfitId ?? null, rank: p.rank };
  const crew = killer?.rank === 'capo' ? killer.id : killer?.capo;
  if (crew !== undefined) {
    k.crew = crew;
    const called = killer && killer.outfitId !== null ? w.outfits[killer.outfitId]?.crewNames?.[crew]?.name : undefined;
    if (called) k.crewName = called;
  }
  if (at?.accomplices?.length) k.accomplices = at.accomplices;
  if (at?.reason) k.reason = at.reason;
  (w.killings ??= []).push(k);
  if (war) countInWar(w, war, p);
}

/** Puts a man on the war's list of dead, once. Returns false if he was already there. */
export function countInWar(w: World, war: War, dead: Person): boolean {
  if (war.dead?.includes(dead.id)) return false;
  (war.dead ??= []).push(dead.id);
  const lead = dead.rank === 'capo' || dead.rank === 'underboss' || dead.rank === 'boss';
  if (dead.outfitId === war.a) { war.losses.a++; if (lead) war.leaders.a++; }
  else if (dead.outfitId === war.b) { war.losses.b++; if (lead) war.leaders.b++; }
  lostMan(war, dead);
  chairEmptied(w, war, dead);
  w.metrics.warKillings++;
  const k = [...(w.killings ?? [])].reverse().find((x) => x.victim === dead.id);
  if (k && k.war === undefined) k.war = war.id;
  return true;
}

/** The killings a man did with his own hand, or stood by for. */
export function killingsBy(w: World, id: number): Killing[] { return (w.killings ?? []).filter((k) => k.killer === id); }
export function killingsWith(w: World, id: number): Killing[] { return (w.killings ?? []).filter((k) => k.killer !== id && k.accomplices?.includes(id)); }
/** Everyone who died in a war, from either side, in the order it happened. */
export function warKillings(w: World, war: War): Killing[] {
  const ids = new Set(war.dead ?? []);
  return (w.killings ?? []).filter((k) => k.war === war.id || ids.has(k.victim));
}

// ---------------------------------------------------------------- the words

const SCENE_NAME: Record<string, string> = { hit: 'a hit', defence: 'a hit that went wrong', job: 'a job', war: 'the war', beating: 'a beating', rat: 'a reckoning', prison: 'prison', riot: 'a riot' };

/** A short phrase for a dossier or a list: "shot outside Gallo's on Mulberry Street". */
export function deathPhrase(cause: string | undefined, note: DeathNote | undefined): string {
  const place = note?.place ? ` ${note.place}` : '';
  if (note?.scene === 'job') return `killed on a job${place}`;
  if (note?.scene === 'defence') return `shot dead${place}, on a hit that went wrong`;
  if (cause === 'beating') return `beaten to death${place}`;
  if (cause === 'murder') return `shot${place}`;
  if (cause === 'shot by the police') return `shot by the police${place}`;
  if (cause === 'killed in a robbery') return `killed in a robbery${place}`;
  if (cause === 'killed on a job') return `killed on a job${place}`;
  if (cause?.startsWith('killed') || cause?.startsWith('shot')) return `${cause}${place}`;
  return cause ?? 'died';
}

/** "Died March 1934, shot outside Gallo's" for the line under a dead man's name. */
export function diedLine(w: World, p: Person): string {
  if (p.died === undefined) return '';
  const when = fmtMonth(p.died);
  const c = p.cause;
  if (isViolent(c) || p.death?.scene) return `Died ${when}, ${deathPhrase(c, p.death)}.`;
  if (c === 'age') return `Died ${when}, of old age.`;
  if (c === 'illness') return `Died ${when}, of illness.`;
  if (c === 'war') return `Died ${when}, in the war.`;
  if (c === 'accident') return `Died ${when}, in an accident.`;
  return `Died ${when}.`;
}

/** What a man's death is called in a list of the dead: the scene he died in, if there was one. */
export function sceneLabel(w: World, k: Killing): string {
  const v = w.people[k.victim];
  const place = k.place ? ` ${k.place}` : '';
  if (k.scene === 'job') return `on a job${place}`;
  if (k.scene === 'defence') return `on a hit that went wrong${place}`;
  if (v?.cause === 'beating') return `beaten${place}`;
  return k.place ? `${k.kind === 'murder' ? 'shot' : 'killed'}${place}` : (SCENE_NAME[k.scene ?? ''] ?? 'killed');
}

/** The line the crew reads when a man does not come home from a job. */
export function jobDeathLine(rng: Rng, w: World, p: Person, you: boolean, place: string): string {
  if (you) return rng.pick([
    `You went down ${place}, and the job went on without you for about a minute.`,
    `${Cap(place)}, on the job, you took one that nobody could do anything about.`,
  ]);
  return rng.pick([
    `${first(p)} did not come home. ${He(p)} died ${place}, on the job, and the others carried ${him(p)} to the car and did not talk on the way back.`,
    `${first(p)} was killed ${place}. It took less time than the planning had. ${His(p)} hat stayed where it fell, because nobody wanted to be seen going back for it.`,
    `Somebody in the crew said ${first(p)} was hit. Somebody else said ${he(p)} was dead. Both of them were right, ${place}, by the time the car turned the corner.`,
    `${nm(p)} died ${place}, on the job. The money was good. Nobody counted it that night.`,
  ]);
}

/** Where a job was done, in a form that reads after "died": "at Gallo's Bakery on Mulberry Street" or "in the Rookery". */
export function jobPlace(w: World, job: { venue?: number; hood: number }): string {
  const v = job.venue !== undefined ? w.venues.find((x) => x.id === job.venue) : undefined;
  return v ? `at ${v.name} on ${v.street}` : `in ${w.hoods[job.hood]?.name ?? 'the neighbourhood'}`;
}

/** The paper's line for a hitman shot dead by the man he came for, who held his ground and shot back. */
export function defenceText(w: World, rng: Rng, hitman: Person, target: Person, place: string): string {
  const crew = hitman.outfitId !== null ? w.outfits[hitman.outfitId]?.name : undefined;
  const who = crew ? `${nm(hitman)}, a man of ${crew},` : nm(hitman);
  return rng.pick([
    `Two men came for ${nm(target)} ${place}. ${Cap(he(target))} did not run. ${Cap(he(target))} had a gun under ${his(target)} coat and used it, and ${who} was dead on the ground before the second man had finished turning round. ${nm(target)} walked away from it, which is the part the street keeps repeating.`,
    `${Cap(place)}, ${nm(target)} stood where ${he(target)} was and shot back. ${who} went down and did not get up. The other man was gone before anyone could say what he looked like. By morning the block knew whose man the dead one was, and whose idea.`,
    `They tried for ${nm(target)} ${place}, and ${nm(target)} was not where the plan needed ${him(target)} to be. ${Cap(who)} took the bullet meant for nobody. ${nm(target)} is telling it as a story about luck. It was not luck.`,
  ]);
}
