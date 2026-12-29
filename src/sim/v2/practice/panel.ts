// Choosing who sits. Nine people have been sent a letter by the city, and six of them will be half of the jury. He can send three home, and
// ask a few of them something first. What they think of it all goes by who they really are.
import { closeKin } from '../../world';
import { He, he, him, his, nm } from '../../text';
import { age, ensureIndex, isInside } from '../../world';
import { era, free, lim, me, nid, P, pay, skill, type Ctx, type Person } from '../kit';
import { casesNow } from '../court/state';
import { related } from '../court/near';
import { LEANINGS, type Seen } from './data/leanings';
import { NEVER } from './callers';
import { barred, jot, practiceOf } from './state';
import type { ChairV2, PanelV2 } from './types';

const CALLED = 9, HOMES = 3, ASKS = 3;
const OFFICERS = ['patrolman', 'sergeant', 'detective', 'captain', 'warden', 'guard', 'agent', 'prosecutor'];
export const seatable = (c: Ctx, id: number) => { const { w } = c, d = casesNow(w).docket.find((q) => q.id === id); return d && d.self && d.seated === undefined && d.scene === 'v2_trial' ? d : undefined; };
function chair(c: Ctx, j: Person, who: Person, hood: number): ChairV2 {
  const { w, rng } = c, s: Seen = { w, j, who, hood, officer: (p) => OFFICERS.includes(p.role), inside: (p) => isInside(w, p), kin: (p) => closeKin(w, p) }, on = LEANINGS.filter((l) => l.is(s)), say = (t: string) => t.replace(/\{(\w+)\}/g, (_, k: string) => ({ who: who.id === me(w).id ? 'you' : who.first, He: He(j), he: he(j), him: him(j), his: his(j) })[k] ?? k);
  const plain = on.find((l) => l.plain), more = on.filter((l) => !l.plain).sort((a, b) => Math.abs(b.lean) - Math.abs(a.lean))[0], mood = more ? 0 : rng.pick([-1, 0, 0, 1]);
  return { id: j.id, lean: lim((plain?.lean ?? 0) + (more?.lean ?? mood), -3, 3), plain: plain ? say(plain.says) : `${age(w, j)}, and has brought a sandwich.`, more: more ? say(more.says) : mood < 0 ? `Looked at ${who.id === me(w).id ? 'you' : who.first}, and looked away.` : mood > 0 ? `Smiled at ${who.id === me(w).id ? 'you' : who.first}, and then remembered not to.` : 'Would like to know if there\'s a parking place.'.replace('a parking place', w.day < 12000 ? 'somewhere to hang a coat' : 'somewhere to park') };
}
export function call(c: Ctx, docket: number): PanelV2 | undefined {
  const { w, rng } = c, d = seatable(c, docket), who = d && P(w, d.matter.who); if (!d || !who) return undefined; const pool: Person[] = []; for (const id of ensureIndex(w).alive) { const q = w.people[id]; if (age(w, q) >= 21 && age(w, q) <= 78 && q.outfitId === null && !NEVER.includes(q.role) && q.houseId !== w.player.houseId && free(w, q) && !related(w, q, who)) pool.push(q); }
  const xs: Person[] = []; while (xs.length < CALLED && pool.length) { const q = rng.weighted(pool, (p) => (p.hood === d.matter.hood ? 5 : 1) * (p.traits.length > 1 ? 3 : 1) * (p.role === 'homemaker' ? 0.35 : 1))!; pool.splice(pool.indexOf(q), 1); xs.push(q); }
  const p: PanelV2 = { id: nid(w), docket, who: who.id, chairs: xs.map((q) => chair(c, q, who, d.matter.hood)), asks: ASKS + (skill(me(w), 'presence') >= 13 ? 1 : 0), homes: HOMES, stage: 'pick' }; practiceOf(w)!.panel = p; return p;
}
/** What six of them come to, as so many more jurors at the start of the day. */
export const worth = (p: PanelV2) => { const in_ = p.chairs.filter((x) => !x.home).slice(0, 6); return Math.max(-1, Math.min(3, Math.round(in_.reduce((a, x) => a + x.lean, 0) / 2.6))); };
export const reachPrice = (c: Ctx) => era(c.w, 140);
export function pressPanel(c: Ctx, arg: unknown): unknown {
  const { w } = c, b = practiceOf(w)!, p = b.panel; if (!p) return undefined; const a = (typeof arg === 'string' ? { k: arg } : arg) as { k: string; id?: number }, x = p.chairs.find((q) => q.id === a.id);
  if (p.stage === 'pick') {
    if (a.k === 'ask' && x && !x.asked && !x.home && p.asks > 0) { x.asked = true; p.asks--; }
    if (a.k === 'home1' && x && !x.home && p.homes > 0) { x.home = true; p.homes--; }
    if (a.k === 'swear') { const d = casesNow(w).docket.find((q) => q.id === p.docket), n = worth(p); p.stage = 'over'; if (d) d.seated = n; const y = p.chairs.filter((q) => !q.home).slice(0, 6), top = [...y].sort((q, z) => Math.abs(z.lean) - Math.abs(q.lean))[0], tp = P(w, top?.id); p.ends = `They put their hands up, and swore, one after another. ${n >= 2 ? 'You could feel it from where you were sitting. They\'d like to be told that it isn\'t so.' : n === 1 ? 'They looked like people who\'d listen.' : n === 0 ? 'You couldn\'t tell anything from their faces. They\'d all put on the same one.' : 'None of them looked at you. You\'ve got work to do.'}${tp ? ` ${nm(tp)} is in the front row, and ${he(tp)}'s the one that the others look at.` : ''}`; b.had.jury = w.day; }
  } else {
    if (a.k === 'reach' && x && !x.home && p.reached === undefined && me(w).wealth >= reachPrice(c)) { const d = casesNow(w).docket.find((q) => q.id === p.docket), j = P(w, x.id)!; p.reached = x.id; pay(w, -reachPrice(c), 'something for somebody\'s mother'); if (d) d.seated = (d.seated ?? 0) + 2; b.reached.push({ id: x.id, d: w.day, for: p.who }); barred(w, 5); p.ends = `It was ${nm(j)}'s mother that you went to see. You talked about ${his(j)} teeth when ${he(j)} was small. You left something under the plate. Nobody said a word about a jury, and you'll be able to swear to that, for as long as ${nm(j)} doesn't.`; jot(w, `Went to see somebody's mother, about nothing.`); }
    if (a.k === 'home') b.panel = undefined;
  }
  return {};
}
