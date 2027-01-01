// The systems of the second edition, in the order the month runs them.
import { after } from './after';
import { heard } from './heard';
import { hunt } from './hunt';
import { outing } from './outing';
import { robbed } from './robbed';
import { trail } from './trail';
import { workPage } from './workpage';
import { waiting } from './waiting';
import type { Outfit, Venue, World } from '../types';
import { affiliates, patronOf } from './affiliates';
import { annex } from './annex/annex';
import { court } from './court/court';
import { scenes } from './scenes/writer';
import { story } from './story/story';
import { craft } from './craft';
import { regard } from './regard';
import { highPart } from './high/page';
import { chairs, leftAlone } from './chairs/page';
import { townPart } from './town/page';
import { best } from './town/trades';
import { cheats } from './cheats';
import { aimPart } from './day/aim';
import { blockPart } from './day/block';
import { dayPage } from './day/page';
import { postPart } from './day/post';
import { cycle } from './cycle';
import { gangs } from './gangs';
import { inherit } from './inherit';
import { law } from './law';
import { bail } from './bail/bail';
import { owed } from './owed/owed';
import { fiddle } from './fiddle/fiddle';
import { bigday } from './bigday/bigday';
import { cover } from './cover/cover';
import { patron } from './cover/patron';
import { slips } from './slips/slips';
import { member } from './member';
import { mywars } from './mywars';
import { night } from './night';
import { smallGame } from './small';
import { office } from './office';
import { runs } from './runs';
import { starts } from './starts';
import { honest } from './honest/honest';
import { back } from './honest/back';
import { books } from './books/books';
import { practice } from './practice/practice';
import { lives } from './lives/lives';
import { homes } from './homes/homes';
import { own } from './own/own';
import { theFirm } from './firm/firm';
import { tape } from './tape/tape';
import { dinner } from './dinner/dinner';
import { joining } from './joining/joining';
import { vigils } from './vigils/vigils';
import { roadPart } from './road/road';
import { tables } from './tables';
import { warboard } from './warboard';
import { briefOf, views } from './views';
import type { Part } from './kit';
import { orgOf, v2 } from './kit';

export const PARTS: Part[] = [gangs, cycle, affiliates, office, tables, chairs, highPart, mywars, warboard, law, bail, cover, patron, slips, court, scenes, story, annex, inherit, honest, back, fiddle, bigday, books, practice, lives, theFirm, own, homes, owed, tape, dinner, joining, vigils, roadPart, starts, postPart, blockPart, aimPart, dayPage, smallGame, member, night, heard, outing, after, trail, hunt, robbed, craft, regard, townPart, workPage, runs, views, waiting, cheats];
export const brief = briefOf;

/** Big outfits do not look down: a small gang's place is left alone until it is loud, or rude, or worth having, and one with
 *  a friend is his friend's business. */
export function mayTake(w: World, o: Outfit, v: Venue): boolean {
  if (!w.v2 || v.owner === undefined) return true;
  if (leftAlone(w, o, v.owner, v.hood)) return false;
  const g = w.outfits[v.owner]; if (!g) return true;
  const pat = patronOf(w, g);
  if (pat?.id === o.id || patronOf(w, o)?.id === g.id) return false;
  // a crew that everybody hires is worth more to them where it is
  if ((best(w, g.id)?.n ?? 0) >= 45 && (o.grudges?.[g.id] ?? 0) < 30) return false;
  if (!g.small) return true;
  if (pat) return (o.grudges?.[pat.id] ?? 0) > 35;
  const org = orgOf(w, g);
  return org.noise.jobs + org.noise.rackets > 55 || (o.grudges?.[g.id] ?? 0) > 12 || v.tier >= 2 || v2(w).cycle.phase === 'blood';
}
