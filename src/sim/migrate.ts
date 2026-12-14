// Saves from earlier layers are brought forward: a layer 1 city gets its street.
import type { Outfit, World } from './types';
import { newMetrics, type Ctx } from './world';
import { seedHoldings, seedStreet } from './street';
import { assignCrews, outfitName } from './family';
import { HOODS } from './data/places';
import { ensureProprietors } from './proprietors';

export function migrate(c: Ctx) {
  const w = c.w as World & { version: number };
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
