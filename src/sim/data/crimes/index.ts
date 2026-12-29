// Every kind of crime. Each has a file of its own, in the folder of its formula, and what a sheet can say is in kit.ts. A new one is its
// file, a line here and its name on the list. The order is what the dice go by, so add at the end.
import type { Crime } from './kit';
import { payroll } from './breakin/payroll';
import { bank } from './breakin/bank';
import { jeweller } from './breakin/jeweller';
import { loft } from './breakin/loft';
import { airfield } from './breakin/airfield';
import { cars } from './breakin/cars';
import { warehouse } from './breakin/warehouse';
import { stamps } from './breakin/stamps';
import { pilfer } from './breakin/pilfer';
import { torch } from './breakin/torch';
import { ballots } from './breakin/ballots';
import { track } from './breakin/track';
import { gallery } from './breakin/gallery';
import { scrap } from './breakin/scrap';
import { chop } from './breakin/chop';
import { pawn } from './breakin/pawn';
import { crowd } from './breakin/crowd';
import { boosters } from './breakin/boosters';
import { cards } from './hold/cards';
import { dice } from './hold/dice';
import { afterhours } from './hold/afterhours';
import { strike } from './hold/strike';
import { union_vote } from './hold/union_vote';
import { marathon } from './hold/marathon';
import { bingo } from './hold/bingo';
import { streetgames } from './hold/streetgames';
import { show } from './hold/show';
import { rally } from './hold/rally';
import { fight } from './lean/fight';
import { race } from './lean/race';
import { points } from './lean/points';
import { collect } from './lean/collect';
import { lesson } from './lean/lesson';
import { evict } from './lean/evict';
import { shapeup } from './lean/shapeup';
import { inspector } from './lean/inspector';
import { windows } from './lean/windows';
import { war_hit } from './lean/war_hit';
import { war_burn } from './lean/war_burn';
import { war_hold } from './lean/war_hold';
import { war_drive } from './lean/war_drive';
import { war_snatch } from './lean/war_snatch';
import { cd_witness } from './lean/cd_witness';
import { cd_bail } from './lean/cd_bail';
import { jukebox } from './lean/jukebox';
import { nightclub } from './lean/nightclub';
import { jury } from './lean/jury';
import { licence } from './lean/licence';
import { carting } from './lean/carting';
import { armored } from './run/armored';
import { bonds } from './run/bonds';
import { truck } from './run/truck';
import { shotgun } from './run/shotgun';
import { fuel } from './run/fuel';
import { rumrun } from './run/rumrun';
import { still } from './run/still';
import { cigs } from './run/cigs';
import { guns } from './run/guns';
import { parcel } from './run/package';
import { body } from './run/body';
import { driver } from './run/driver';
import { rail } from './run/rail';
import { gems } from './run/gems';
import { labels } from './run/labels';
import { knockoffs } from './run/knockoffs';
import { taxstamp } from './run/taxstamp';
import { hearse } from './run/hearse';
import { ferry } from './run/ferry';
import { reefer } from './run/reefer';
import { escort } from './run/escort';
import { book } from './talk/book';
import { bustout } from './talk/bustout';
import { queer } from './talk/queer';
import { plastic } from './talk/plastic';
import { stock } from './talk/stock';
import { bid } from './talk/bid';
import { pension } from './talk/pension';
import { gas } from './talk/gas';
import { war_find } from './talk/war_find';
import { cd_books } from './talk/cd_books';
import { cd_tail } from './talk/cd_tail';
import { cd_story } from './talk/cd_story';
import { cd_plant } from './talk/cd_plant';
import { tally } from './talk/tally';
import { shylock } from './talk/shylock';
import { numbers } from './talk/numbers';
import { padlock } from './talk/padlock';
import { draft } from './talk/draft';
import { permit } from './talk/permit';
import { papers } from './talk/papers';
import { medicinal } from './talk/medicinal';
import { bucket } from './talk/bucket';
import { foreclosure } from './talk/foreclosure';
import { relief } from './talk/relief';
import { collision } from './talk/collision';
import { sweetheart } from './talk/sweetheart';
import { skimmer } from './talk/skimmer';
import { snow } from './talk/snow';

export const CRIMES: Crime[] = [
  payroll, bank, armored, jeweller, loft, airfield, bonds, truck, cars, warehouse, stamps, pilfer,
  cards, dice, afterhours, book, fight, race, points, collect, lesson, strike, union_vote, evict,
  shapeup, shotgun, torch, bustout, queer, plastic, stock, fuel, bid, pension, gas, rumrun,
  still, cigs, guns, parcel, ballots, inspector, windows, body, driver, war_hit, war_burn, war_hold,
  war_drive, war_snatch, war_find, cd_books, cd_witness, cd_tail, cd_story, cd_plant, cd_bail, rail, track, gallery,
  gems, scrap, chop, pawn, tally, crowd, boosters, shylock, marathon, bingo, jukebox, nightclub,
  streetgames, numbers, padlock, draft, permit, jury, papers, licence, show, carting, medicinal, bucket,
  labels, foreclosure, relief, collision, knockoffs, sweetheart, skimmer, taxstamp, hearse, ferry, reefer, snow,
  rally, escort,
];
