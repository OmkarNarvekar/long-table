// The Commission: the city's major families at one table. It votes on the books, on narcotics, on seats,
// on wars between its members, and on the death of a boss who broke its one rule.
import { yearOf } from './calendar';
import type { CommissionVote, Outfit, Person } from './types';
import { chron, has, hatred, isAlive, loyalty, P, remember, type Ctx } from './world';
import { members } from './outfits';
import { liveOutfits, outfitStrength } from './family';
import { atWar, sitDown, startOp } from './ops';
import { nm, his } from './text';
import { raise } from './events';
import { rules } from './ext';

export const COMMISSION_YEAR = 1931;
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** After the founding wars, the families agree to a table. */
export function maybeFormCommission(c: Ctx) {
  const { w } = c;
  if (w.commission || yearOf(w.day) < COMMISSION_YEAR) return;
  const fams = liveOutfits(w).filter((o) => o.kind === 'family').sort((a, b) => outfitStrength(w, b) - outfitStrength(w, a));
  if (fams.length < 2) return;
  const seats = fams.slice(0, 5).map((o) => o.id);
  // the strongest outfit outside the families is given a chair, because it is better inside than out
  const ally = liveOutfits(w).filter((o) => o.kind === 'syndicate').sort((a, b) => outfitStrength(w, b) - outfitStrength(w, a))[0];
  if (ally && outfitStrength(w, ally) > outfitStrength(w, fams[fams.length - 1]) * 0.8) seats.push(ally.id);
  w.commission = { seats, chair: seats[0], booksOpen: true, narcotics: 'banned', formed: w.day, votes: [], sanctioned: [], grievances: [] };
  const names = seats.map((id) => w.outfits[id].name);
  chron(w, {
    kind: 'commission', head: 'A table for the families',
    text: `In a hotel in the mountains the heads of ${names.slice(0, -1).join(', ')} and ${names[names.length - 1]} sat down at one table and agreed to stop killing each other without asking first. ${cap(w.outfits[seats[0]].name)} has the chair. They call it the Commission, though never out loud.`,
    people: seats.map((id) => w.outfits[id].boss).filter((x): x is number => x !== undefined), houses: [], weight: 5, public: false,
  });
  const pl = w.people[w.player.charId];
  if (pl && isAlive(pl) && pl.outfitId !== null && seats.includes(pl.outfitId)) {
    chron(w, { kind: 'commission', text: 'Your family has a chair at the Commission. A made man is not to be touched now without the table\'s say. That rule binds everyone, including you.', people: [pl.id], houses: [pl.houseId], weight: 2, public: false });
  }
}

export interface Motion { kind: 'books' | 'narcotics' | 'sanction' | 'peace' | 'seat'; text: string; about?: number; war?: number; outfit?: number; killer?: number; victim?: number; man?: number }

export function prefer(c: Ctx, m: Motion, o: Outfit, boss: Person): number {
  const { w, rng } = c;
  const cm = w.commission!;
  const noise = (rng.next() - 0.5) * 3;
  switch (m.kind) {
    case 'books': {
      const waiting = members(w, o).filter((p) => p.rank === 'associate' && p.standing >= 12).length;
      const wantOpen = waiting * 1.5 - members(w, o).length / 15 - (has(boss, 'paranoid') ? 3 : 0) - (has(boss, 'oldschool') ? 1 : 0) + noise;
      return cm.booksOpen ? -wantOpen : wantOpen;
    }
    case 'narcotics': {
      const want = (has(boss, 'greedy') ? 3 : 0) + (o.narcotics ? 3 : 0) - (has(boss, 'oldschool') ? 3 : 0) - (has(boss, 'devout') ? 2 : 0) - (has(boss, 'cautious') ? 2 : 0) + noise;
      return cm.narcotics === 'banned' ? want : -want;
    }
    case 'sanction': {
      const kb = P(w, m.about);
      if (!kb) return -1;
      const killer = w.outfits[m.killer ?? -1];
      return (o.id === m.victim ? 6 : o.id === m.killer ? -10 : 0) + (hatred(w, boss.id, kb.id) - loyalty(w, boss.id, kb.id)) / 15 + (killer && outfitStrength(w, killer) > outfitStrength(w, o) * 1.5 ? 1.5 : 0) + noise;
    }
    case 'peace': {
      const war = w.wars.find((x) => x.id === m.war);
      return (war && (o.id === war.a || o.id === war.b) ? -1 : 2) + noise;
    }
    case 'seat': {
      const ob = P(w, w.outfits[m.outfit ?? -1]?.boss);
      return (ob ? loyalty(w, boss.id, ob.id) / 15 - hatred(w, boss.id, ob.id) / 15 : 0) + (atWar(w, o.id, m.outfit ?? -1) ? -6 : 0) + (cm.seats.length < 5 ? 1.5 : -0.5) + noise;
    }
  }
}

function apply(c: Ctx, m: Motion, passed: boolean): string {
  const { w } = c;
  const cm = w.commission!;
  switch (m.kind) {
    case 'books':
      if (!passed) return '';
      cm.booksOpen = !cm.booksOpen;
      return cm.booksOpen ? 'The books are open again. Every associate in the city knows it by morning.' : 'The books are closed. Nobody will be made until the table says otherwise.';
    case 'narcotics':
      if (!passed) return '';
      cm.narcotics = cm.narcotics === 'banned' ? 'tolerated' : 'banned';
      if (cm.narcotics === 'banned') for (const id of cm.seats) w.outfits[id].narcotics = false;
      return cm.narcotics === 'banned' ? 'Narcotics are forbidden to the families. Everyone at the table agreed, and some of them meant it.' : 'The families may deal. The old men at the table said nothing, which was a kind of vote.';
    case 'sanction': {
      const kb = P(w, m.about), victim = w.outfits[m.victim ?? -1], killer = w.outfits[m.killer ?? -1];
      if (!kb || !killer) return '';
      if (!passed) { if (victim) (victim.grudges ??= {})[killer.id] = (victim.grudges[killer.id] ?? 0) + 20; return `The table would not move against ${nm(kb)}. ${victim ? `${cap(victim.name)} took note of who voted how.` : ''}`; }
      cm.sanctioned.push(kb.id);
      const shooter = victim ? members(w, victim).filter((p) => p.rank === 'soldier' && p.id !== w.player.charId).sort((a, b) => b.skills.nerve - a.skills.nerve)[0] : undefined;
      if (victim && shooter) startOp(c, victim, 'hit', shooter, { target: kb.id });
      return `The table voted. ${nm(kb)} broke the rule, and the rule is older than ${his(kb)} family.`;
    }
    case 'peace': {
      const war = w.wars.find((x) => x.id === m.war);
      if (!passed || !war || war.ended) return '';
      sitDown(c, war, 'The Commission told them to stop.');
      return 'The war is over because the table said so.';
    }
    case 'seat': {
      const o = w.outfits[m.outfit ?? -1];
      if (!o || o.dissolved) return '';
      const ob = P(w, o.boss);
      if (!passed) return `${cap(o.name)} was not given a chair. ${ob ? `${nm(ob)} heard about it before the coffee was cold.` : ''}`;
      const weakest = cm.seats.map((id) => w.outfits[id]).sort((a, b) => outfitStrength(w, a) - outfitStrength(w, b))[0];
      if (cm.seats.length >= 6 && weakest) cm.seats = cm.seats.filter((x) => x !== weakest.id);
      cm.seats.push(o.id);
      return `${cap(o.name)} has a chair now.`;
    }
  }
}

/** Once a year the bosses meet. The motions come from what has happened since they last met. */
export function commissionYearly(c: Ctx) {
  const { w } = c;
  const cm = w.commission;
  if (!cm) return;
  cm.seats = cm.seats.filter((id) => w.outfits[id] && !w.outfits[id].dissolved);
  if (!cm.seats.length) return;
  cm.lastMeeting = w.day;
  const motions: Motion[] = [];
  const year = yearOf(w.day);
  motions.push({ kind: 'books', text: cm.booksOpen ? 'close the books' : 'open the books' });
  if (year >= 1950) motions.push({ kind: 'narcotics', text: cm.narcotics === 'banned' ? 'let the families deal in narcotics' : 'ban narcotics' });
  const g = cm.grievances.shift();
  if (g && w.outfits[g.killer] && !w.outfits[g.killer].dissolved) {
    const kb = P(w, w.outfits[g.killer].boss);
    if (kb && isAlive(kb)) motions.unshift({ kind: 'sanction', text: `sanction ${nm(kb)} for the killing of ${nm(w.people[g.man])}`, about: kb.id, killer: g.killer, victim: g.victim, man: g.man });
  }
  const war = w.wars.find((x) => !x.ended && cm.seats.includes(x.a) && cm.seats.includes(x.b));
  if (war) motions.unshift({ kind: 'peace', text: `end the war between ${w.outfits[war.a].name} and ${w.outfits[war.b].name}`, war: war.id });
  const outside = liveOutfits(w).filter((o) => !cm.seats.includes(o.id) && (o.kind === 'family' || o.kind === 'syndicate')).sort((a, b) => outfitStrength(w, b) - outfitStrength(w, a))[0];
  const weakest = cm.seats.map((id) => w.outfits[id]).sort((a, b) => outfitStrength(w, a) - outfitStrength(w, b))[0];
  if (outside && (cm.seats.length < 5 || (weakest && outfitStrength(w, outside) > outfitStrength(w, weakest) * 1.3))) motions.push({ kind: 'seat', text: `give ${outside.name} a chair`, about: outside.boss, outfit: outside.id });
  let nth = 0;
  for (const m of motions.slice(0, 3)) {
    const ayes: number[] = [], nays: number[] = [];
    let playerSeat = false;
    for (const id of cm.seats) {
      const o = w.outfits[id];
      const boss = P(w, o.boss);
      if (!boss || !isAlive(boss)) continue;
      if (boss.id === w.player.charId && !w.player.auto) { playerSeat = true; continue; }
      (prefer(c, m, o, boss) + rules.sway(w, m, o) > 0 ? ayes : nays).push(id);
    }
    if (playerSeat) raise(c, 'commission_vote', { motion: JSON.stringify(m), ayes: JSON.stringify(ayes), nays: JSON.stringify(nays), nth: nth++ });
    else settle(c, m, { day: w.day, motion: m.text, ayes, nays, passed: ayes.length > nays.length, about: m.about });
  }
  if (cm.votes.length > 60) cm.votes.splice(0, cm.votes.length - 60);
}

/** The player casts their vote: aye, nay or abstain. */
export function castPlayerVote(c: Ctx, motionJson: string, ayesJson: string, naysJson: string, vote: string): string {
  const { w } = c;
  const m = JSON.parse(motionJson) as Motion;
  const ayes = JSON.parse(ayesJson) as number[], nays = JSON.parse(naysJson) as number[];
  const pl = w.people[w.player.charId];
  if (pl && pl.outfitId !== null) { if (vote === 'aye') ayes.push(pl.outfitId); if (vote === 'nay') nays.push(pl.outfitId); }
  if (!w.commission) return '';
  return settle(c, m, { day: w.day, motion: m.text, ayes, nays, passed: ayes.length > nays.length, about: m.about });
}

function settle(c: Ctx, m: Motion, vote: CommissionVote): string {
  const { w } = c;
  const cm = w.commission!;
  cm.votes.push(vote);
  w.metrics.commissionVotes++;
  const result = apply(c, m, vote.passed);
  const about = P(w, m.about);
  if (about && isAlive(about) && m.kind === 'sanction') {
    for (const id of vote.ayes) { const b = P(w, w.outfits[id]?.boss); if (b && b.id !== about.id) remember(w, about.id, b.id, { kind: 'betrayal', act: 'voted_against', w: 20 }); }
  }
  const pl = w.people[w.player.charId];
  const seated = pl && pl.outfitId !== null && cm.seats.includes(pl.outfitId);
  if (result) chron(w, {
    kind: 'commission', text: `The Commission met. On the motion to ${m.text}: ${vote.ayes.length} for, ${vote.nays.length} against. ${result}`,
    people: [], houses: seated ? [w.player.houseId] : [], weight: 2, public: false,
  });
  return result;
}
