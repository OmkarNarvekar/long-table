// When somebody telephones. How long the police take, how many of them come, and what sort of mood they are in. The work asks
// this while a job is being planned and again on the night, so what the player has arranged with a captain can be felt with a
// watch in the hand. The work also tells us here when a policeman was hurt on a job.
import type { Outfit, Person } from '../types';
import { yearOf } from '../calendar';
import { P, remember, type Ctx } from '../world';
import { nm, his } from '../text';
import { addHeat, addOutrage } from '../law';
import { crackdownOn } from '../crackdown';
import { policeCover } from '../seats';
import { cap, dealOf, deskAt, holderOf, house9, lim, me, note, preOf, seePre, soreOf } from './kit';
import { felt } from './precinct';
import { copKilled, huntOn, theFallen, type Fallen } from './hunt';

export interface Response {
  /** From the call to the first of them at the door. */
  minutes: number;
  /** How many come at first. */
  men: number;
  /** The captain has agreed to see nothing tonight. */
  blind: boolean;
  /** A policeman is dead in this city and nobody has answered for it: they come fast and they come angry. */
  hot: boolean;
  captain?: Person;
  /** The man on the beat, when he is somebody. */
  beat?: Person;
  /** One line for the plan. */
  word: string;
  /** How ready they are to shoot, 0 to 1. */
  shoot: number;
  /** Minutes of warning somebody would give, when a friend is on the desk. */
  lead: number;
}

/** What would come, to this neighbourhood, for a job by this outfit. Changes nothing. */
export function policeResponse(w: Ctx['w'], hood: number, outfitId: number | null | undefined): Response {
  const s = deskAt(w, hood), h = s && holderOf(w, s), x = s && seePre(w, s), y = yearOf(w.day), rich = w.hoods[hood]?.wealth ?? 2;
  const hunt = huntOn(w), hot = !!hunt, sore = soreOf(w, outfitId), deal = dealOf(w, s), heat = w.hoodState[hood]?.heat ?? 0;
  const blind = !!x?.blind && x.blind.for === outfitId && x.blind.until > w.day;
  const cover = outfitId === null || outfitId === undefined ? 0 : Math.max(0, policeCover(w, outfitId, hood));
  // the rich get theirs quickly; the radio car comes in the thirties and the switchboard that finds the nearest one in the seventies
  let minutes = 10 - rich * 1.3 - (y >= 1932 ? 1.5 : 0) - (y >= 1970 ? 1 : 0) - Math.max(0, heat - 45) / 25;
  if (deal && deal.trust >= 40) minutes += 1; else if (cover >= 0.6) minutes += 0.8;
  if (hot) minutes -= 2;
  if (blind) minutes = Math.max(minutes, 0) + 10;
  minutes = lim(Math.round(minutes), 2, 20);
  const men = lim(Math.round(2 + rich * 0.7 + (y >= 1932 ? 1 : 0) + (hot ? 2 : 0) + (s?.crusade ? 1 : 0) + sore / 40 - (blind ? 2 : 0)), 1, 9);
  const shoot = lim(0.18 + (hot ? 0.35 : 0) + sore / 220 + (y < 1935 ? 0.05 : 0) - (blind ? 0.12 : 0), 0.03, 0.9);
  const lead = blind ? 3 : deal && deal.trust >= 55 ? 2 : (x?.ring ?? 0) > w.day ? 1 : 0;
  const name = h ? `Captain ${h.last}` : 'the captain', beat = P(w, x?.beat);
  const word = blind ? `${name} has promised you a quiet night here. Nobody will hear the telephone for ${minutes} minutes.`
    : hot ? `They buried ${theFallen(hunt!)} not long ago. ${minutes === 2 ? 'Two' : minutes} minutes, and ${men} of them, and they won't be shouting first.`
    : deal && deal.trust >= 40 ? `${cap(house9(s!))} is about ${minutes} minutes away, and ${name} walks everywhere.`
    : rich >= 4 ? `People here pay taxes and telephone about it. ${minutes} minutes, and ${men} men.`
    : `${s ? cap(house9(s)) : 'The precinct'} is about ${minutes} minutes away. ${men === 1 ? 'One man' : `${men} men`}, if they've finished eating.`;
  return { minutes, men, blind, hot, captain: h, beat, word, shoot, lead };
}

/** The night he promised has been used. Call it once, when a job is done under it. */
export function spentBlind(c: Ctx, hood: number, outfitId: number | null | undefined) {
  const { w } = c, s = deskAt(w, hood);
  if (!s) return;
  const x = preOf(w, s), h = holderOf(w, s);
  if (!x.blind || x.blind.for !== outfitId) return;
  x.blind = undefined;
  if (outfitId === me(w)?.outfitId && h) note(w, `Captain ${h.last}'s men were looking for a lost child in Tottenville the whole of that night. They found one, which surprised everybody.`, s.id);
}

export interface Hurt { hood: number; outfit: number | null | undefined; by?: Person | number; cop?: Person; dead: boolean; place?: string; seen?: boolean; /** Whoever calls has already told the player. */ told?: boolean }
/** A policeman was hurt or killed on a job, or anywhere else. Once for each of them. */
export function lawmanHurt(c: Ctx, o: Hurt) {
  const { w } = c, by = typeof o.by === 'number' ? P(w, o.by) : o.by, oid = o.outfit ?? null;
  if (o.dead) { copKilled(c, { hood: o.hood, outfit: oid, by, cop: o.cop, place: o.place, seen: o.seen ?? true } satisfies Fallen); return; }
  const s = deskAt(w, o.hood);
  felt(c, s, oid, 12);
  addOutrage(w, 3, oid);
  if (by) addHeat(by, 8);
  const h = s && holderOf(w, s);
  if (h && by && by.id === w.player.charId) remember(w, h.id, by.id, { kind: 'slight', act: 'hurt_my_man', w: 12 });
  if (oid !== null && oid === me(w)?.outfitId && s && !o.told) note(w, `${cap(house9(s))} has a man in ${w.day % 2 ? 'St. Vincent\'s' : 'a hospital bed'} because of you. ${h ? `Captain ${h.last} went to see him, and took ${his(h)} time.` : ''}`.trim(), s.id);
}
export const squadOn = (w: Ctx['w'], o: Outfit) => crackdownOn(w, o.id);
export { nm };
