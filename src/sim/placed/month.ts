// What happens to them by itself, once a month: the work gets noticed, the talk dies down, what was owed is slowly forgotten, a name goes on a
// list, and now and then two men come round with a ledger.
import type { Placed, World } from '../types';
import { raise } from '../events';
import { addHeat, addOutfitHeat } from '../law';
import { chron, has, hatred, isAlive, skill, type Ctx } from '../world';

import { He, he, his, nm } from '../text';
import { down, out, keep, read, ready, rise } from './climb';
import { earn, holdOn, ladderOf, man, many, move, nextOf, note, outfit, placed, price, rest, resting, rungOf, seatOfPerson, seatsOf, spend, short, you, yours } from './kit';
import { touchHolds } from '../seats';
import { age, kinWord } from '../world';

/** What the whole lot of them are worth to the player every month without being asked: how much less he is looked at. */
export function ease(w: World): number {
  return Math.min(2.4, placed(w).filter((m) => m.path !== 'union' && m.rung >= 1 && yours(w, m) >= 30).reduce((n, m) => n + m.rung * (m.path === 'prison' ? 0.04 : 0.13), 0));
}
/** What the society costs in a month. */
export const DUES = 14;
export const clubCost = (w: World) => price(w, 620);
/** It looks after them, and it gives everybody a reason to be seen in the same room. */
export function openClub(w: World, path: Placed['path']): string {
  const no = short(w, clubCost(w)); if (no) return no; if (!many(w, path, 3)) return 'There aren’t enough of them to fill a room.';
  spend(w, clubCost(w), 'a hall, and forty chairs'); (w.placed!.club ??= {})[path] = w.day;
  for (const m of placed(w, path)) { move(m, { tie: 6, talk: -6 }); note(w, m, 'Joined the society.'); }
  return 'There’s a hall now, over a furniture shop, with a flag and a piano and a burial fund. Anybody may come. They wear a little pin. When somebody asks one of them how he knows you, he can say that he met you at the society, and so he did.';
}

export function placedMonthly(c: Ctx) {
  const { w } = c, st = w.placed; if (!st?.men.length) return;
  if (st.you !== w.player.charId) inherited(w);
  for (const m of [...st.men]) if (!m.left) one(c, m);
  const o = outfit(w), n = ease(w); if (o && n) { addOutfitHeat(o, -n); addHeat(you(w), -n * 0.5); }
  for (const k in st.club) { const path = k as Placed['path']; if (!placed(w, path).length || short(w, price(w, DUES))) delete st.club![path]; else spend(w, price(w, DUES), 'the society: coal, and a wreath'); }
  // the ones who have been gone for years are only kept while somebody might want to read about them
  if (st.men.length > 40) st.men = st.men.filter((m) => !m.left || w.day - m.left.day < 3650);
}

/** There is somebody else at the head of the table. They were put there by the one before. */
function inherited(w: World) {
  const st = w.placed!; st.you = w.player.charId;
  for (const m of placed(w)) {
    if (m.who === st.you) { m.left = { day: w.day, how: 'took the chair at the table' }; continue; }
    const kin = kinWord(w, you(w), man(w, m)); move(m, { tie: kin ? -5 : -16 }); note(w, m, kin ? 'It was your turn at the table.' : 'The one who opened the door is gone, and now there’s you.'); keep(w, m);
  }
}

function one(c: Ctx, m: Placed) {
  const { w, rng } = c, p = man(w, m);
  // is he still there?
  if (!isAlive(p)) { m.left = { day: w.day, how: `died ${rungOf(m).is}` }; m.list = undefined; touchHolds(); return; }
  if (p.inside) { out(c, m, 'went to prison'); return; }
  if (p.away && p.away.until > w.day + 400) { out(c, m, 'left the city', p.role); return; }
  if (p.outfitId !== null && !ladderOf(m).sworn) { out(c, m, `went into the life, and had to hand back ${his(p)} keys`, p.role); return; }
  const r = rungOf(m), s = seatOfPerson(w, p.id);
  if (r.seat && s?.kind !== r.seat) { if (!lostIt(c, m)) return; }
  else if (!r.seat && p.role !== r.role && m.rung > 0) p.role = r.role;
  if (!r.seat && age(w, p) >= 66) { out(c, m, 'retired'); chron(w, { kind: 'career', head: `${nm(p)} retires`, text: `${nm(p)} has handed in ${his(p)} keys. There was a clock.`, people: [p.id], houses: [p.houseId], weight: 1, public: false }); return; }
  // the work, the talk and the debt
  const tier = holdOn(w, m.path).at, club = w.placed!.club?.[m.path] !== undefined;
  const wit = (skill(p, 'acumen') + skill(p, 'cunning') + skill(p, 'discretion')) / 3;
  move(m, {
    record: (0.2 + Math.max(0, wit - 6) * 0.03 + (has(p, 'climber') ? 0.25 : 0)) * (m.record > 70 ? 0.4 : 1),
    talk: -(1.1 + (tier >= 6 ? 1.1 : tier >= 3 ? 0.4 : 0) + (club ? 0.6 : 0) - (kinWord(w, you(w), p) ? 0.25 : 0)),
    tie: -(0.28 + m.rung * 0.07) + (club ? 0.4 : 0) + (kinWord(w, you(w), p) ? 0.15 : 0),
  });
  if (m.talk <= 0) m.talk = 0;
  if (m.pays) { if (m.pays.until <= w.day) m.pays = undefined; else earn(w, m.pays.n, `a job that nobody does, through ${nm(p)}`); }
  if (hatred(w, p.id, w.player.charId) > 40) { out(c, m, 'wanted nothing more to do with you', p.role); return; }
  keep(w, m);
  // the years at the bottom have nothing to do with a list
  if (m.rung === 0) { if ((w.day - m.since) / 365.25 >= r.years * (1 - m.record / 500)) { const now = nextOf(m)!; rise(c, m, undefined, false); m.record = Math.max(m.record, 12); chron(w, { kind: 'career', head: `${nm(p)} is ${now.is}`, text: `${nm(p)} is ${now.is} now. ${He(p)} came round to show you.`, people: [p.id, w.player.charId], houses: [p.houseId], weight: 2, public: false }); } return; }
  if (m.list !== undefined) { if (m.list <= w.day) settle(c, m); return; }
  if (ready(w, m) && !resting(w, m, 'list')) { m.list = w.day + rng.int(60, 120); raise(c, 'placed_list', { who: m.who }); return; }
  if (m.talk >= 38 && !resting(w, m, 'seen') && rng.chance((m.talk - 32) / 620)) { rest(w, m, 'seen', 420); raise(c, 'placed_seen', { who: m.who }); }
}
/** The list is read out, and he is on it or he isn't. */
export function settle(c: Ctx, m: Placed) {
  const { w } = c, p = man(w, m), next = nextOf(m); if (!next) { m.list = undefined; return; }
  if (read(c, m)) { if (next.seat === 'captain') { raise(c, 'placed_post', { who: m.who }); return; } rise(c, m); return; }
  chron(w, { kind: 'career', head: `${nm(p)} isn’t on the list`, text: `The list came out, and ${nm(p)} isn’t on it. ${He(p)} read it twice, in case they’d gone by first names. ${He(p)}’ll have to wait for the next.`, people: [p.id, w.player.charId], houses: [p.houseId], weight: 1, public: false });
}
/** The office has gone to somebody else. Captains are moved about, and the rest are voted out, or retire. False: he is off the ladder. */
function lostIt(c: Ctx, m: Placed): boolean {
  const { w } = c, p = man(w, m), r = rungOf(m), was = seatsOf(w).flatMap((s) => (s.kind === r.seat ? s.history.filter((h) => h.holder === p.id) : [])).sort((a, b) => b.to - a.to)[0];
  const now = seatOfPerson(w, p.id);
  if (now) { const at = ladderOf(m).rungs.findIndex((x) => x.seat === now.kind); if (at >= 0) { m.rung = at; m.since = w.day; m.list = undefined; keep(w, m); return true; } }
  if (was?.how === 'retired' || age(w, p) >= 66) { out(c, m, 'retired'); return false; }
  const how = was?.how === 'lost' ? 'Lost the vote.' : was?.how === 'rotated' ? 'Moved, when they moved everybody.' : 'They gave the chair to somebody else.';
  down(c, m, how); m.since = Math.round(w.day - rungOf(m).years * 365.25 * 0.5);
  chron(w, { kind: 'career', head: `${nm(p)} loses the chair`, text: `${nm(p)} is ${rungOf(m).is} again. ${how} ${He(p)} says ${he(p)}’s sleeping better.`, people: [p.id, w.player.charId], houses: [p.houseId], weight: 2, public: false });
  return true;
}
