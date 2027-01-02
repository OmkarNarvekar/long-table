// What the corner brings its letters with (corner/name.ts, money.ts, places.ts, raids.ts), for npm run check:cards.
import type { Cast } from '../../sim/director';
import { cornerOf, oldMan } from '../../sim/corner/kit';
import { HOLDS } from '../../sim/data/holdings';
import { ANGLES } from '../../sim/corner/money';
import { ownerOf } from '../../sim/corner/places';
import { TYPE_KEYS, TYPES } from '../../sim/corner/types2';
import type { Person, Venue } from '../../sim/types';
import { age, isAlive, isInside, nid, type Ctx } from '../../sim/world';

const folk = (c: Ctx, p: Person, ok: (q: Person) => boolean = () => true) => { const all = Object.values(c.w.people).filter((q) => isAlive(q) && q.id !== p.id && age(c.w, q) >= 20 && !isInside(c.w, q) && ok(q)); return all.length ? c.rng.pick(all) : undefined; };
const theirs = (c: Ctx, p: Person) => folk(c, p, (q) => q.outfitId !== null && q.outfitId !== p.outfitId);
const place = (c: Ctx, p: Person, ok: (v: Venue) => boolean = () => true) => { const all = c.w.venues.filter((v) => v.racket && ok(v)), near = all.filter((v) => v.hood === p.hood); return near.length ? c.rng.pick(near) : all.length ? c.rng.pick(all) : undefined; };
const kind = (c: Ctx, n: number) => TYPE_KEYS[(n + c.rng.int(0, 2)) % TYPE_KEYS.length];
/** An angle of his, started or not, and every fourth time one that is gone. */
const angle = (c: Ctx, p: Person, n: number, open: boolean): Cast | undefined => {
  const who = folk(c, p, (q) => q.outfitId === null), v = who && place(c, who);
  if (!who || !v) return undefined;
  const d = ANGLES[n % ANGLES.length], a = { id: nid(c.w), k: d.k, who: who.id, place: v.name, venue: v.id, hood: who.hood, since: c.w.day, until: c.w.day + 120, ...(open ? { open: true, pay: 100, made: 900, copied: c.w.day } : {}) };
  cornerOf(c.w).angles = n % 4 === 3 ? [] : [a];
  return { k: a.id };
};

export const BROUGHT = {
  cn_fall: (c: Ctx, _p: Person, n: number): Cast => ({ t: kind(c, n) }),
  cn_played: (): Cast => ({ t: 'You sat at your table until four, and saw three people. Nobody cried.' }),
  cn_lost: (c: Ctx, p: Person, n: number): Cast | undefined => { const v = place(c, p), by = theirs(c, p), in_ = folk(c, p); return v && by && in_ && { venue: v.id, by: by.id, what: 'They have changed the lock, and the man behind the bar.', inside: n % 2 ? in_.id : -1 }; },
  cn_held: (c: Ctx, p: Person, n: number): Cast | undefined => {
    const v = place(c, p), by = theirs(c, p), stood = folk(c, p), dead = Object.values(c.w.people).find((q) => q.died !== undefined && q.id !== p.id);
    return v && by && stood && { venue: v.id, by: by.id, what: 'The best thing you had there was this: a steel door.', dead: n % 3 === 0 && dead ? dead.id : -1, stood: n % 3 === 2 ? -1 : stood.id, inside: -1, warned: 2 };
  },
  cn_name: (c: Ctx, _p: Person, n: number): Cast => { const t = kind(c, n); return { t, n: TYPES[t].nicks[n % TYPES[t].nicks.length], was: n % 2 ? kind(c, n + 1) : '' }; },
  cn_heir: (c: Ctx, p: Person, n: number): Cast | undefined => { const was = Object.values(c.w.people).find((q) => q.died !== undefined && q.id !== p.id), t = kind(c, n); return was && { t, n: n % 2 ? TYPES[t].nicks[0] : '', who: was.id }; },
  cn_ride: (): Cast => ({}),
  cn_dinner: (c: Ctx, p: Person): Cast | undefined => { const b = p.outfitId === null ? undefined : c.w.people[c.w.outfits[p.outfitId].boss ?? -1]; return b && b.id !== p.id && isAlive(b) ? { boss: b.id } : undefined; },
  cn_short: (c: Ctx, p: Person): Cast | undefined => { const old = oldMan(c.w); return old && old.id !== p.id ? { who: old.id, n: 60 } : undefined; },
  cn_angle: (c: Ctx, p: Person, n: number) => angle(c, p, n, false),
  cn_copied: (c: Ctx, p: Person, n: number) => angle(c, p, n, true),
  cn_chance: (c: Ctx, p: Person, n: number): Cast | undefined => {
    const who = folk(c, p, (q) => q.outfitId === null), v = who && place(c, who);
    if (!who || !v) return undefined;
    const d = HOLDS[n % HOLDS.length], o = { id: nid(c.w), k: d.k, who: who.id, place: v.name, hood: who.hood, since: c.w.day, until: c.w.day + 120, q: 0 as const };
    cornerOf(c.w).offers = n % 4 === 3 ? [] : [o];
    return { k: o.id };
  },
  cn_quiet: (c: Ctx, p: Person, n: number): Cast | undefined => {
    const who = folk(c, p, (q) => q.outfitId === null), v = who && place(c, who);
    if (!who || !v) return undefined;
    const d = HOLDS[n % HOLDS.length], h = { id: nid(c.w), k: d.k, who: who.id, place: v.name, hood: who.hood, since: c.w.day, q: 0 as const, put: 900, worth: 640, made: 210, size: 1 as const, ...(n % 3 === 0 ? { last: { d: c.w.day, t: 'The market fell 14 in 100 in a month. It went down with it.' } } : {}) };
    cornerOf(c.w).holds = n % 4 === 3 ? [] : [h];
    return { k: h.id };
  },
  cn_sold: (c: Ctx, p: Person): Cast | undefined => { const q = p.outfitId === null ? undefined : theirs(c, p); return q && { who: q.id }; },
  cn_table_found: (c: Ctx, p: Person): Cast | undefined => { const old = oldMan(c.w), q = folk(c, p, (r) => r.sex === 'm' && r.outfitId !== null && r.outfitId !== p.outfitId); if (!old || !q) return undefined; cornerOf(c.w).partners = [{ id: q.id, as: 'gun', trust: 60, since: c.w.day }]; return { who: q.id, old: old.id }; },
  cn_owner: (c: Ctx, p: Person, n: number): Cast | undefined => {
    const v = place(c, p, (q) => !!ownerOf(c.w, q)) ?? place(c, p);
    if (!v) return undefined;
    const q = ownerOf(c.w, v) ?? folk(c, p, (r) => r.outfitId === null);
    if (!q) return undefined;
    // one time in four he has gone from behind the counter by the time that it is read
    v.proprietor = n % 4 === 3 ? undefined : q.id;
    return { venue: v.id, who: q.id };
  },
  cn_theft: (c: Ctx, p: Person): Cast | undefined => { const v = place(c, p); return v && { venue: v.id }; },
};
