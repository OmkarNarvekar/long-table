// What the player can do to another person: the verbs and their approaches live in approaches.ts; family business
// (marriage, mentoring, a job together) and the Family's business with a person are added here.
import type { Person, World } from './types';
import type { ActionView } from './viewtypes';
import { chron, feel, hoursFor, isAlive, isInside, noHours, P, spendHours, type Ctx } from './world';
import { executeScheme } from './schemes';
import { approachActions, axFor, familyActions, runApproach, runFamily } from './approaches';
import './approaches2';   // more verbs, added to the list in approaches.ts
import './approaches3';   // the slice of life: at home, with the crew, between the families
import { INSIDE_VERBS, insideName, onTheTier, REACHES_OUT } from './approachesInside';   // what a man in a cell can do
import { his, he, nm } from './text';
import { performPersonBusiness, personBusiness } from './table';

export type FreeWhy = 'family' | 'close' | 'respect' | 'fear';
export const FREE_WORDS: Record<FreeWhy, string> = {
  family: 'Family makes time for family: everything with them takes an hour less.',
  close: 'They make time for you: everything with them takes an hour less.',
  respect: 'They come when you ask: everything with them takes an hour less.',
  fear: 'They come when you call: everything with them takes an hour less.',
};

/** Family, friends, and the people who respect or fear you make time: an hour less for anything with them. */
export function freeEvening(w: World, pl: Person, t: Person): FreeWhy | undefined {
  if (t.houseId === pl.houseId) return 'family';
  const f = feel(w, t.id, pl.id);
  if (f.affection >= 35 || f.trust >= 45) return 'close';
  if (f.respect >= 45) return 'respect';
  if (f.fear >= 40) return 'fear';
  return undefined;
}
export const discountFor = (w: World, pl: Person, t: Person) => (freeEvening(w, pl, t) ? 1 : 0);

const BUSINESS = new Set(['order_hit', 'bring_in', 'propose_made']);
const FAMILY = (k: string) => k === 'mentor' || k === 'propose' || k === 'vendetta' || k === 'job_with' || k.startsWith('match:');

/** Why most of the dossier is closed to a man who is locked up, or away. */
export function insideWhy(w: World, pl: Person): string {
  if (pl.inside) return `You are in ${insideName(pl.inside.prison)}. From a cell a man can write, send a parcel and call in what he is owed, and that is all. The rest waits until he is out.`;
  return 'You are away. It will wait until you are home.';
}

/** Whether a man who is locked up can do this, to this person: his own verbs, and the few that reach through a wall. */
function allowedInside(w: World, pl: Person, t: Person, key: string): boolean {
  if (INSIDE_VERBS.has(key)) return true;
  return REACHES_OUT.has(key) && !onTheTier(axFor(w, pl, t));
}

export function playerActions(w: World, pl: Person, t: Person): ActionView[] {
  const d = discountFor(w, pl, t);
  const hours = w.player.ap ?? 0;
  if (isInside(w, pl)) {
    // no pier to walk along and no table to book: the verbs of a cell, and one card to say what is closed
    const open = approachActions(w, pl, t, hours, d).filter((a) => allowedInside(w, pl, t, a.key));
    const why = insideWhy(w, pl);
    if (!onTheTier(axFor(w, pl, t))) open.unshift({ key: 'in_closed', label: 'Not from in here', hint: why, enabled: false, reason: why, group: 'kind' });
    return open;
  }
  return [...approachActions(w, pl, t, hours, d), ...familyActions(w, pl, t, hours, d), ...personBusiness(w, pl, t, hours, d)];
}

/** Do it. `opt` is the approach picked from the dropdown; without one, the default. */
export interface ActResult { ok: boolean; text: string }

export function performAction(c: Ctx, key: string, targetId: number, opt?: string): ActResult {
  const { w } = c;
  const pl = w.people[w.player.charId];
  const t = w.people[targetId];
  if (!isAlive(pl) || !isAlive(t)) return { ok: false, text: 'Nothing to be done.' };
  const d = discountFor(w, pl, t);
  if (isInside(w, pl) && !allowedInside(w, pl, t, key)) return { ok: false, text: insideWhy(w, pl) };
  if (BUSINESS.has(key)) {
    const a = personBusiness(w, pl, t, w.player.ap ?? 0, d).find((x) => x.key === key);
    if (!a || !a.enabled) return { ok: false, text: a?.reason ?? 'Not possible.' };
    const h = Math.max(1, hoursFor(key) - d);
    if ((w.player.ap ?? 0) < h) return { ok: false, text: noHours(h) };
    spendHours(w, h);
    const msg = performPersonBusiness(c, key, t);
    chron(w, { kind: 'action', text: msg, people: [pl.id, t.id], houses: [pl.houseId], weight: 1, public: false });
    return { ok: true, text: msg };
  }
  if (FAMILY(key)) {
    const a = familyActions(w, pl, t, w.player.ap ?? 0, d).find((x) => x.key === key);
    if (!a || !a.enabled) return { ok: false, text: a?.reason ?? 'Not possible.' };
    return runFamily(c, key, t, d);
  }
  const r = runApproach(c, key, opt, t, d);
  return { ok: r.ok, text: r.text };
}

export function secretPhrase(w: World, owner: Person, kind: string, about?: number): string {
  const a = P(w, about);
  switch (kind) {
    case 'affair': return `${owner.first} has been seeing ${a ? nm(a) : 'someone'}${owner.spouse !== undefined ? ' behind ' + his(owner) + ' spouse\'s back' : ''}`;
    case 'skim': return `${owner.first} has been skimming from ${a ? nm(a) : 'the boss'}`;
    case 'body': return `${owner.first} knows where a body is buried, because ${he(owner)} buried it`;
    case 'debt': return `${owner.first} owes money to ${a ? nm(a) : 'the wrong people'}`;
    case 'informant': return `${owner.first} has been talking to the police`;
    case 'second_family': return `${owner.first} keeps a second family across the river`;
    case 'romance': return `${owner.first} has been meeting ${a ? nm(a) : 'someone'} in secret`;
    case 'vice': return `${owner.first} has a habit ${he(owner)} cannot afford`;
    default: return `${owner.first} has a sealed record`;
  }
}

export function triggerScheme(c: Ctx, schemeId: number): string | void {
  const s = c.w.schemes.find((x) => x.id === schemeId);
  if (s && !s.done) return executeScheme(c, s);
}
