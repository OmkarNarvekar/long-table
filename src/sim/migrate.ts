// Saves from earlier layers are brought forward: a layer 1 city gets its street.
import type { Favour, Outfit, World } from './types';
import { newMetrics, type Ctx } from './world';
import { renameTwins, seedHoldings, seedStreet } from './street';
import { assignCrews, outfitName } from './family';
import { HOODS } from './data/places';
import { ensureProprietors } from './proprietors';

export function migrate(c: Ctx) {
  const w = c.w as World & { version: number };
  if (w.venues) renameTwins(w);
  if (w.version < 2 || !w.venues) migrateTwo(c);
  if (w.version < 3 || !w.seats) {
    w.metrics = { ...newMetrics(), ...w.metrics };
    ensureLaw(w);
    ensurePrisons(w);
    seedSeats(c);
    w.version = 3;
  }
  if (w.version < 4) {
    w.metrics = { ...newMetrics(), ...w.metrics };
    w.jobs ??= []; w.proxyJobs ??= []; w.deniables ??= [];
    w.player.ap = Math.min(6, w.player.ap ?? 6);
    w.favours = w.favours.filter((f) => f.creditorHouse !== f.debtorHouse);
    w.version = 4;
  }
  if (w.version < 5) {
    w.metrics = { ...newMetrics(), ...w.metrics };
    w.crackdowns ??= [];
    w.version = 5;
  }
  if (w.version < 6) {
    w.metrics = { ...newMetrics(), ...w.metrics };
    seedStances(c);
    w.version = 6;
  }
  // every shop has a family behind its counter, whatever the save was made with
  ensureProprietors(w);
  forgetUnasked(w);
  alreadyTold(w);
}

/** Everything the player did used to be written up as news. An older save is let off the last few months of it, so that the paper opens clean. */
function alreadyTold(w: World) {
  if (w.chronicle.some((e) => e.told)) return;
  for (let i = w.chronicle.length - 1; i >= 0 && w.day - w.chronicle[i].day <= 140; i--) {
    const e = w.chronicle[i];
    if (e.weight <= 1 && !e.public && (e.kind === 'action' || e.kind === 'choice')) e.told = true;
    if (e.weight <= 2 && e.people[0] === w.player.charId) e.told = true;
  }
}

/** The good turns the game once handed out at random, about landlords and cousins nobody had. Nobody asked for them, so nobody owes. */
const NEVER_HAPPENED = new Set([
  'kept his son out of the Halloran lockup', 'found his brother work on the piers', 'paid off the doctor', 'made a landlord reconsider',
  'found a job for a cousin off the boat', 'settled his debt with a bookmaker', 'spoke to a magistrate about a summons', 'got a liquor licence through',
  'found a bed at St. Vincent\'s for his mother', 'got his nephew into the seminary', 'had a parking ticket fixed, and then a warrant',
  'found his daughter a place at the telephone exchange', 'had his pushcart licence renewed', 'made the ice company deliver to his block again',
  'got his father the pension the city had refused', 'found him a lawyer who would work for nothing', 'had his son\'s name taken off a precinct list',
  'put in a word for him at the union hall', 'had the gas turned back on in his building', 'got his cousin\'s boy into a good school',
  'made a grand jury summons go away', 'hid him for a month when the Rookery men were looking for him', 'paid for his daughter\'s wedding',
  'got his brother transferred off the Coldwater tiers', 'lent him four thousand dollars and never asked when', 'kept his name out of a murder inquiry',
]);
/** An old save is let off them, and off the letters that came about them. */
function forgetUnasked(w: World) {
  // and one debt stands between two people: the biggest of the old ones
  const best = new Map<string, Favour>(), rank = { small: 0, large: 1, life: 2 };
  for (const f of w.favours) { const k = `${f.creditor}>${f.debtor}`, b = best.get(k); if (f.status === 'open' && (!b || rank[f.size] > rank[b.size])) best.set(k, f); }
  w.favours = w.favours.filter((f) => !NEVER_HAPPENED.has(f.what) && (f.status !== 'open' || best.get(`${f.creditor}>${f.debtor}`) === f));
  const stands = (kind: string, x: Record<string, unknown>): boolean => {
    if (kind === 'favour_called') return w.favours.some((f) => f.id === x.favour && f.status === 'open');
    if (kind === 'neighbour' || kind === 'favour_asked') return x.trouble !== undefined;
    return kind !== 'priest_visit' || x.who !== undefined;
  };
  w.pending = w.pending.filter((d) => stands(d.kind, d.ctx));
  if (w.director) w.director.held = w.director.held.filter((h) => stands(h.kind, h.ctx));
}

function migrateTwo(c: Ctx) {
  const w = c.w as World & { version: number };
  // neighbourhoods learned where they are on the map
  w.hoods = HOODS.map((h, i) => ({ ...(w.hoods[i] ?? {}), id: i, name: h.name, borough: h.borough, heritage: h.heritage, wealth: h.wealth, x: h.x, y: h.y, pop: h.pop, docks: !!h.docks, night: !!h.night }));
  w.metrics = { ...newMetrics(), ...w.metrics };
  w.wars = []; w.factions = []; w.ops = []; w.ledger = []; w.history = [];
  for (const o of Object.values(w.outfits) as Outfit[]) {
    o.kind ??= o.heritage === 'italian' ? 'family' : o.heritage === 'irish' ? 'crew' : 'syndicate';
    o.cash ??= 4000; o.clean ??= 1000; o.kickup ??= 0.35; o.narcotics ??= false;
    if (o.boss !== undefined && w.people[o.boss]) o.name = outfitName(o, w.people[o.boss]);
  }
  seedStreet(c);
  seedHoldings(c);
  for (const o of Object.values(w.outfits)) if (!o.dissolved) assignCrews(c, o);
  w.version = 2;
}

import { seedSeats } from './seats';
import { ensureLaw } from './law';
import { ensurePrisons } from './prison';
import { seedStances } from './eras';
