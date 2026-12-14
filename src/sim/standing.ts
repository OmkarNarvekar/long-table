// Standing is what the street thinks of a man. It comes quickly to a man with no name and slowly to a man who has one,
// because the street has seen the deed before. The player's gains are measured once a day and eased by what he
// already has; the big moments (the oath, a life saved, a chair) land whole through `windfall`.
import type { Person, World } from './types';

/** What a gain is still worth to a man at this level: all of it up to a name, then less and less, never under a quarter. */
export const worth = (level: number) => (level < 14 ? 1 : Math.max(0.25, 1 - (level - 14) * 0.02));

/** What a man can earn, net of what he loses, in thirty days before the rest of his deeds count for a sliver. */
export const allowance = (level: number) => (level < 14 ? 3.5 : level < 24 ? 1.2 : level < 40 ? 0.8 : level < 60 ? 0.6 : 0.4);

/** Past the allowance, a deed still counts for this much of what it was worth. */
const SLIVER = 0.02;

/** A day that moves a man this far at once is a position, not a deed (a chair, a promotion, a succession): it lands whole. */
const JUMP = 14;

/** Call once a day, after everything that can change the player's standing has had its say. */
export function governStanding(w: World) {
  const p = w.people[w.player.charId];
  if (!p) return;
  const s = w.player.stand;
  if (!s || s.id !== p.id) { w.player.stand = { id: p.id, last: p.standing, from: w.day, got: 0, carry: 0 }; return; }
  if (w.day - s.from >= 30) { s.from = w.day; s.got = 0; }
  const d = p.standing - s.last;
  if (d > 0 && d < JUMP) {
    const raw = d * worth(s.last);
    const room = Math.max(0, allowance(s.last) - s.got);
    const eff = Math.min(raw, room) + Math.max(0, raw - room) * SLIVER;
    s.got += eff;
    s.carry += eff;
    const whole = Math.floor(s.carry);
    s.carry -= whole;
    p.standing = s.last + whole;
  } else if (d < 0) {
    // a name is lost faster than it is made, but what was lost can be earned back at the going rate: the month's
    // allowance is counted net, so a man who keeps losing ground is not also kept from recovering it
    s.got = Math.max(-12, s.got + d);
  }
  s.last = p.standing;
}

/** A moment that is worth what it says: the oath, a life saved. It goes round the governor. */
export function windfall(w: World, p: Person, n: number) {
  p.standing = Math.max(0, Math.min(100, p.standing + n));
  const s = w.player.stand;
  if (s && s.id === p.id) s.last = p.standing;
}

/** After a cheat or a new life: forget what was seen, so nothing is clawed back and nothing is counted twice. */
export function forgetStanding(w: World) { w.player.stand = undefined; }
