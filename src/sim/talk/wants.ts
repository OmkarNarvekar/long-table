// What people are after. Everybody the player deals with has one definite thing he wants just now: the button, a crew, a
// certain bakery, a man off his back, his boy kept out of it. It is worked out from his real circumstances and it is over
// when it has really happened, whoever did it; if the player did it, that is a debt and a bond that no envelope buys. The
// player does not know it until he is told. This file says what can be wanted, who could give it, and how it is given;
// `wantsMonthly` keeps it all up for the people around the player.
import type { Outfit, Person, Venue, Want, World } from '../types';
import { YEAR } from '../calendar';
import { age, chron, closeKin, ensureIndex, feel, getRel, has, hatred, houseMembers, isAlive, isInside, isJailed, isLawman, kinLabel, loyalty, P, remember, siblings, skill, type Ctx } from '../world';
import { booksOpen, enlist, makeMan } from '../family';
import { capoWant, fillSeat, members, womenRun } from '../outfits';
import { crewMen, isOwn } from '../crews';
import { friendsOf, rivalsOf } from '../ties';
import { grantFavour } from '../favours';
import { mentor, reconcile } from '../acts';
import { infl } from '../kit';
import { wedding } from '../life';
import { leaveLife } from '../stories/kit';
import { mayRun, setPlace } from '../ground';
import { shopsOf } from '../proprietors';
import { definingMemory } from '../hostility';
import { aptitude, hasRoom, schoolBar, schoolCost, specialities, startCourse, tradeLevel } from '../trades';
import { TRADE } from '../data/trades';
import type { Role } from '../data/jobs';
import { promised } from '../unions';
import { Cap, first, He, he, him, his, His, nm, numberWord, yearOfDay } from '../text';
import { CIRCLE, luck, registerWants, WANTS, type Seed, type Vars, type WantDef, type WantWay } from './kit';
import { about } from './voice';

const MADE = new Set(['soldier', 'capo', 'consigliere', 'underboss', 'boss']);
const TOP = new Set(['capo', 'consigliere', 'underboss', 'boss']);
export const isMade = (p: Person) => MADE.has(p.rank);
export const outfitFor = (w: World, x: Person | undefined): Outfit | undefined => { const o = x && x.outfitId !== null ? w.outfits[x.outfitId] : undefined; return o && !o.dissolved ? o : undefined; };
const sameOutfit = (a: Person, b: Person) => a.outfitId !== null && a.outfitId === b.outfitId;
/** A man who means to get on. */
const keen = (x: Person) => x.ambition.kind === 'rise' || x.ambition.kind === 'chair' || has(x, 'climber') || has(x, 'proud');
/** One of several ways of saying the same thing, always the same one for the same man. */
const turn = (w: World, x: Person, salt: string, xs: readonly string[]) => xs[Math.floor(luck(w, x, salt, 1e7) * xs.length)];
const yearsIn = (w: World, x: Person) => (x.joined === undefined ? 4 : Math.max(0, Math.floor((w.day - x.joined) / YEAR)));
export const placeOf = (w: World, id: number | undefined): Venue | undefined => (id === undefined ? undefined : w.venues.find((v) => v.id === id));
const alive = (w: World, id: number | undefined): Person | undefined => { const p = P(w, id); return isAlive(p) ? p : undefined; };
/** Out of the way: dead, gone, or locked up for a good while. */
const outOfTheWay = (w: World, y: Person | undefined) => !isAlive(y) || (y.prisonUntil ?? 0) > w.day + YEAR;

/** Whose word settles who runs a place: the capo of the man who has it now, and the boss. */
export function settlers(w: World, v: Venue): number[] {
  const o = v.owner !== undefined ? w.outfits[v.owner] : undefined;
  if (!o || o.dissolved) return [];
  const m = P(w, v.manager), k = m?.rank === 'capo' ? m : alive(w, m?.capo);
  return [...new Set([k?.id, o.boss].filter((id): id is number => id !== undefined && !!alive(w, id)))];
}

// ---------------------------------------------------------------- the list

const button: WantDef = {
  kind: 'button', size: 30,
  gen: (w, x) => {
    const o = outfitFor(w, x);
    if (!o || x.rank !== 'associate' || isLawman(w, x) || (x.sex !== 'm' && !womenRun(w, o))) return undefined;
    const a = age(w, x);
    if (a < 20 || a > 56 || (o.kind === 'family' && x.heritage !== o.heritage) || (x.noMakeUntil ?? 0) > w.day + 2 * YEAR) return undefined;
    return { bad: 1 + Number(yearsIn(w, x) >= 3) + Number(keen(x)) };
  },
  weight: (_w, x) => (keen(x) ? 3.2 : 1.8),
  met: (_w, x) => isMade(x),
  gone: (w, x) => !outfitFor(w, x) || x.rank === 'none',
  what: () => 'to be made',
  line: (w, x) => {
    const n = yearsIn(w, x);
    return turn(w, x, 'button', [
      `${He(x)} wants the button. ${n >= 2 ? `${Cap(numberWord(n))} years of carrying other men's envelopes, and ${he(x)} can tell you the months.` : `${He(x)} has not been around long enough to ask, so ${he(x)} hints.`}`,
      `${He(x)} wants to be made. ${He(x)} has already picked the suit.`,
      `${He(x)} wants ${his(x)} name in the book. When somebody else gets the call ${he(x)} shakes the man's hand and goes home early.`,
    ]);
  },
  givers: (w, x) => [outfitFor(w, x)?.boss],
  bar: (w, _g, x) => { const o = outfitFor(w, x); return !o || !booksOpen(w, o) ? 'The Commission has the books shut.' : (x.noMakeUntil ?? 0) > w.day ? `${He(x)} came in from outside. Not before ${yearOfDay(x.noMakeUntil!)}.` : age(w, x) < 21 ? `Nobody is made under twenty-one.` : undefined; },
  giveLabel: (_w, x) => `Make ${him(x)}`,
  give: (c, g, x) => {
    const o = outfitFor(c.w, x);
    if (!o) return '';
    makeMan(c, o, x, g);
    chron(c.w, { kind: 'made', text: `${nm(x)} was made in the back room of a place that sells hats. ${He(x)} burned the card in ${his(x)} hand and did not blow on it.`, people: [x.id, g.id], houses: [x.houseId], weight: 2, public: false });
    return `${nm(x)} took the oath in the back room. ${He(x)} burned the card and did not flinch.`;
  },
  did: (_w, x) => `got ${him(x)} made`,
};

const crew: WantDef = {
  kind: 'crew', size: 42,
  gen: (w, x) => {
    const o = outfitFor(w, x);
    if (!o || x.rank !== 'soldier' || x.standing < 30 || age(w, x) < 26 || isLawman(w, x)) return undefined;
    if (!keen(x) && x.standing < 42) return undefined;
    return { bad: 1 + Number(x.standing >= 42) + Number(x.ambition.kind === 'chair' || has(x, 'climber')) };
  },
  weight: (_w, x) => (x.ambition.kind === 'rise' || x.ambition.kind === 'chair' ? 3 : 1.4),
  met: (_w, x) => TOP.has(x.rank),
  gone: (w, x) => !outfitFor(w, x) || x.rank === 'none' || x.rank === 'associate',
  what: () => 'a crew of his own',
  line: (w, x) => turn(w, x, 'crew', [
    `${He(x)} wants a crew. ${He(x)} has been counting who would come with ${him(x)}, and the count goes up after dinner.`,
    `${He(x)} thinks ${he(x)} should be running men by now, and ${he(x)} thinks it loudest when ${his(x)} capo is talking.`,
    `${He(x)} wants the next captain's chair that comes empty. ${He(x)} asks after the captains' health.`,
  ]),
  givers: (w, x) => [outfitFor(w, x)?.boss],
  bar: (w, _g, x) => { const o = outfitFor(w, x); if (!o) return 'There is no crew to give.'; const m = members(w, o); return m.filter((q) => q.rank === 'capo').length > capoWant(m) ? 'There are more captains than crews already.' : undefined; },
  giveLabel: (_w, x) => `Give ${him(x)} a crew`,
  give: (c, _g, x) => { const o = outfitFor(c.w, x); if (!o) return ''; fillSeat(c, o, 'capo', x, true); return `${nm(x)} has a crew. By Sunday ${he(x)} had moved ${his(x)} chair to where ${he(x)} could see all of them.`; },
  did: (_w, x) => `got ${him(x)} a crew`,
};

const chair: WantDef = {
  kind: 'chair', size: 90,
  gen: (w, x) => {
    const o = outfitFor(w, x);
    if (!o || !(x.rank === 'capo' || x.rank === 'underboss' || x.rank === 'consigliere') || o.boss === x.id) return undefined;
    if (x.ambition.kind !== 'chair' && !(x.rank === 'underboss' && x.ambition.kind === 'rise')) return undefined;
    return { who: o.boss, bad: 1 + Number(loyalty(w, x.id, o.boss ?? -1) < 15) + Number(x.standing >= 62) };
  },
  weight: () => 3,
  met: (_w, x) => x.rank === 'boss',
  gone: (w, x) => !outfitFor(w, x) || !TOP.has(x.rank),
  what: () => 'the chair',
  line: (w, x, t) => {
    const b = P(w, t.who);
    return turn(w, x, 'chair', [
      `${He(x)} wants the chair. ${He(x)} is always the first to stand when ${b ? first(b) : 'the old man'} comes in, and ${he(x)} looks at the chair and not at the man.`,
      `${He(x)} wants to be boss, and ${he(x)} is willing to wait for it, up to a point. Nobody has found out where the point is.`,
    ]);
  },
  hidden: (_w, _x, t, me) => t.who === me.id,
  word: () => false,
  did: (_w, x) => `helped ${him(x)} to the chair`,
};

/** The place he would be likeliest to look at: near him, making money, and badly minded. */
function placeFor(w: World, x: Person): Venue | undefined {
  const o = outfitFor(w, x);
  if (!o) return undefined;
  let best: Venue | undefined, bv = 0;
  for (const v of w.venues) {
    if (v.owner !== o.id || !v.racket || v.manager === x.id || v.partner === x.id || (v.closedUntil ?? 0) > w.day) continue;
    const m = alive(w, v.manager);
    if (m && (m.id === o.boss || m.houseId === x.houseId || (TOP.has(m.rank) && x.rank === 'associate'))) continue;
    let n = (v.earned ?? 200) / 120 + v.tier + (v.hood === x.hood ? 4 : 0) + luck(w, x, `v${v.id}`, 1e7) * 3;
    if (!m || isJailed(w, m)) n += 5; else n += (skill(x, 'acumen') - skill(m, 'acumen')) * 0.4 + (m.capo === x.capo ? 1 : -2);
    if (n > bv) { bv = n; best = v; }
  }
  return best;
}
const place: WantDef = {
  kind: 'place', size: 28,
  gen: (w, x) => {
    if (!outfitFor(w, x) || !(x.rank === 'associate' || x.rank === 'soldier' || x.rank === 'capo') || isLawman(w, x) || age(w, x) < 19) return undefined;
    const has2 = w.venues.filter((v) => v.manager === x.id).length;
    if (has2 >= (has(x, 'greedy') ? 2 : 1)) return undefined;
    // most men are happy to be handed an envelope; it takes a head for money, or a taste for it, to want the counter as well
    const eager = has(x, 'greedy') || x.ambition.kind === 'wealth';
    if (!eager && skill(x, 'acumen') < 11 && luck(w, x, 'place', 1e7) > 0.22) return undefined;
    const v = placeFor(w, x);
    return v ? { venue: v.id, bad: 1 + Number(eager) + Number(has2 === 0 && x.wealth < 400) } : undefined;
  },
  weight: (_w, x) => (has(x, 'greedy') || x.ambition.kind === 'wealth' ? 2.4 : skill(x, 'acumen') >= 11 ? 1.5 : 0.9),
  met: (w, x, t) => { const v = placeOf(w, t.venue); return !!v && (v.manager === x.id || v.partner === x.id); },
  gone: (w, x, t) => { const v = placeOf(w, t.venue); return !v || v.owner !== x.outfitId || !outfitFor(w, x); },
  what: (w, _x, t) => { const v = placeOf(w, t.venue); return v ? `to run ${v.name}` : 'a place to run'; },
  line: (w, x, t) => {
    const v = placeOf(w, t.venue), m = alive(w, v?.manager);
    if (!v) return `${He(x)} wants a place to run.`;
    return `${He(x)} has ${his(x)} eye on ${v.name}${v.name.includes(v.street) ? '' : `, on ${v.street}`}. ${!m ? 'Nobody is minding it, and he has mentioned that.' : m.id === w.player.charId ? 'You run it. He has been polite about that.' : `${first(m)} runs it now, and in ${his(x)} opinion ${first(m)} could not run a bath.`}`.replace(/\bhe has mentioned\b/, `${he(x)} has mentioned`).replace('He has been polite', `${He(x)} has been polite`);
  },
  givers: (w, _x, t) => { const v = placeOf(w, t.venue), pl = w.player.charId; return !v ? [] : v.manager === pl ? [pl] : settlers(w, v); },
  bar: (w, g, _x, t) => { const v = placeOf(w, t.venue); return !v ? 'It is gone.' : g.id === w.player.charId && !mayRun(w, v) ? 'That is not yours to settle.' : (v.closedUntil ?? 0) > w.day ? 'It is padlocked.' : undefined; },
  giveLabel: (_w, x) => `Let ${him(x)} have it`,
  give: (c, g, x, t) => {
    const v = placeOf(c.w, t.venue);
    if (!v) return '';
    const old = alive(c.w, v.manager);
    if (g.id === c.w.player.charId && mayRun(c.w, v)) return setPlace(c, v.id, 'mind', x.id);
    v.manager = x.id; v.partner = undefined;
    remember(c.w, x.id, g.id, { kind: 'debt', act: 'given_place', w: 12 });
    if (old && old.id !== x.id) remember(c.w, old.id, x.id, { kind: 'slight', act: 'took_venue', w: 10 });
    return `${Cap(v.name)} is ${first(x)}'s to run.${old ? ` ${first(old)} handed over the keys one at a time.` : ''}`;
  },
  did: (w, x, t) => `got ${him(x)} ${placeOf(w, t.venue)?.name ?? 'a place to run'}`,
};

const rid: WantDef = {
  kind: 'rid', size: 26,
  gen: (w, x, me) => {
    const bs = ensureIndex(w).relsBy.get(x.id);
    if (!bs) return undefined;
    let best: Person | undefined, bv = 27;
    for (const id of bs) {
      if (id === me.id) continue;
      const y = w.people[id];
      if (!isAlive(y) || y.houseId === x.houseId || outOfTheWay(w, y) || y.tier !== 'full') continue;
      // one of a family says it for all of them
      if (houseMembers(w, x.houseId).some((q) => q.id !== x.id && q.want?.kind === 'rid' && q.want.who === id)) continue;
      const h = hatred(w, x.id, id) + (x.rivals?.includes(id) ? 12 : 0);
      if (h > bv) { bv = h; best = y; }
    }
    return best ? { who: best.id, bad: 1 + Number(bv >= 38) + Number(bv >= 58) } : undefined;
  },
  weight: (_w, x, s) => 0.4 + (s.bad ?? 1) * 0.65 + Number(has(x, 'vindictive')),
  met: (w, x, t) => outOfTheWay(w, P(w, t.who)) || hatred(w, x.id, t.who ?? -1) < 12 || (w.day - t.since > 60 && P(w, t.who)?.outfitId === null),
  what: (w, x, t) => `${nm(P(w, t.who))} off ${his(x)} back`,
  line: (w, x, t) => {
    const y = P(w, t.who), m = y ? definingMemory(w, x.id, y.id) : undefined;
    return `${He(x)} wants ${nm(y)} off ${his(x)} back. ${m ? `It goes back to ${yearOfDay(m.day)}, and ${he(x)} has not got tired of telling it.` : 'It started small, and the two of them have fed it.'}`;
  },
  givers: (_w, _x, t) => [t.who],
  bar: (w, g) => (isJailed(w, g) ? `${He(g)} is inside.` : undefined),
  give: (c, g, x) => { reconcile(c, g, x, 'in a back room, with the door open'); return `${first(g)} says it is finished, as far as ${he(g)} is concerned. ${He(g)} sent ${first(x)} a bottle to say so.`; },
  ways: (w, me, x, t) => {
    const y = alive(w, t.who);
    if (!y || y.id === me.id || isJailed(w, y) || isJailed(w, x)) return [];
    const p = tableOdds(w, me, x, y);
    return [{
      key: 'table', label: `Sit ${first(x)} and ${first(y)} down together`, hours: 3,
      hint: `Your table, your word that both of them walk out again. ${Math.round(p * 100)} in 100, by what each of them thinks of you.`,
      run: (c) => {
        const { rng } = c;
        if (rng.chance(p)) {
          reconcile(c, x, y, 'at a table you set');
          for (const q of [x, y]) remember(w, q.id, me.id, { kind: 'esteem', act: 'settled_it', w: 8 });
          return rng.pick([
            `It took until the fruit. Then ${first(y)} said what he had come to say, to the salt cellar, and ${first(x)} said the same to the bread. They shook hands because you were looking.`,
            `You let them shout for the first half hour, which was what they had both come for. After that there was not much left in it, and ${first(x)} poured ${first(y)} a glass.`,
          ]).replace('what he had come', `what ${he(y)} had come`);
        }
        for (const q of [x, y]) remember(w, q.id, me.id, { kind: 'slight', act: 'meddled', w: 4 });
        remember(w, x.id, y.id, { kind: 'slight', act: 'left_the_table', w: 5 });
        return rng.pick([
          `${first(y)} was twenty minutes late and kept ${his(y)} coat on. ${first(x)} counted the minutes out loud. You ate alone, more or less.`,
          `They were civil through the soup. Then somebody mentioned the year it started, and ${first(x)} went for ${his(x)} hat.`,
        ]);
      },
    }];
  },
  did: (w, x, t) => `got ${nm(P(w, t.who))} off ${his(x)} back`,
};
/** How likely two men are to shake hands because the player asked them to. */
export function tableOdds(w: World, me: Person, x: Person, y: Person): number {
  const deep = Math.max(hatred(w, x.id, y.id), hatred(w, y.id, x.id));
  const mild = (q: Person) => (has(q, 'forgiving') ? 0.1 : 0) + (has(q, 'merciful') ? 0.05 : 0) - (has(q, 'vindictive') ? 0.14 : 0) - (has(q, 'proud') ? 0.05 : 0);
  const v = 0.42 + (skill(me, 'presence') - 8) * 0.018 + (loyalty(w, x.id, me.id) + loyalty(w, y.id, me.id)) * 0.0035 + mild(x) + mild(y) - Math.max(0, deep - 25) * 0.007;
  return Math.max(0.05, Math.min(0.92, v));
}

const blood: WantDef = {
  kind: 'blood', size: 70,
  gen: (w, x, me) => {
    for (const id of ensureIndex(w).relsBy.get(x.id) ?? []) {
      const r = getRel(w, x.id, id), y = w.people[id];
      if (!r || !isAlive(y) || id === me.id || y.houseId === x.houseId) continue;
      const m = r.mems.find((q) => q.act === 'killed_kin' && q.w >= 40 && !q.inherited);
      if (m && (x.vendetta?.target === id || has(x, 'vindictive') || has(x, 'hotblooded') || x.ambition.kind === 'avenge')) return { who: id, n: m.victim, bad: 3 };
    }
    return undefined;
  },
  weight: () => 6,
  met: (w, _x, t) => !isAlive(P(w, t.who)),
  gone: (w, x, t) => hatred(w, x.id, t.who ?? -1) < 25,
  what: (w, _x, t) => `${nm(P(w, t.who))} in the ground`,
  line: (w, x, t) => {
    const v = P(w, t.n), y = P(w, t.who), k = v ? kinLabel(w, x, v) : undefined;
    return `${He(x)} wants ${nm(y)} dead. ${v ? `${Cap(his(x))} ${k ?? 'own'} ${first(v)} was killed in ${yearOfDay(v.died ?? w.day)}, and ${he(x)} knows who did it.` : `${He(x)} does not say it. ${He(x)} asks where the man eats.`}`;
  },
  word: (w, me, _x, t) => { const y = P(w, t.who); return isAlive(y) && (me.outfitId === null || y.outfitId !== me.outfitId) ? 540 : false; },
  did: (w, x, t) => `saw to ${nm(P(w, t.who))} for ${him(x)}`,
};

/** A son of his of an age for it. */
const sonsOf = (w: World, x: Person, lo: number, hi: number) => x.children.map((id) => P(w, id)).filter((q): q is Person => isAlive(q) && q.sex === 'm' && age(w, q) >= lo && age(w, q) <= hi);
const boyIn: WantDef = {
  kind: 'boy_in', size: 14,
  gen: (w, x) => {
    const o = outfitFor(w, x);
    if (!o || !isMade(x) || isLawman(w, x)) return undefined;
    if (!(has(x, 'oldschool') || has(x, 'proud') || has(x, 'connected') || luck(w, x, 'boyin', 1e7) < 0.3) || has(x, 'merciful')) return undefined;
    const s = sonsOf(w, x, 17, 26).find((q) => q.outfitId === null && !q.legit && !isLawman(w, q) && !isInside(w, q) && q.id !== w.player.charId);
    return s ? { who: s.id, bad: 1 + Number(has(x, 'proud')) } : undefined;
  },
  weight: () => 1.6,
  met: (w, _x, t) => P(w, t.who)?.outfitId !== null,
  gone: (w, _x, t) => { const s = P(w, t.who); return !isAlive(s) || !!s.legit; },
  what: (w, x, t) => `${his(x)} boy ${first(P(w, t.who))} taken on`,
  line: (w, x, t) => `${He(x)} wants ${his(x)} boy ${first(P(w, t.who))} taken on. ${turn(w, x, 'boyin2', [`${He(x)} says the kid is quick. The kid is outside, leaning on a car.`, 'His own father asked the same for him once, in the same kind of room.', `${He(x)} would like it to be somebody else who asks.`])}`.replace('His own father asked the same for him', `${His(x)} own father asked the same for ${him(x)}`),
  givers: (w, x) => { const o = outfitFor(w, x); return [x.rank === 'capo' ? undefined : x.capo, o?.boss].filter((id) => id !== x.id); },
  bar: (w, _g, _x, t) => { const s = P(w, t.who); return !isAlive(s) ? 'He is gone.' : isInside(w, s) ? 'The boy is not free to come.' : undefined; },
  giveLabel: (w, _x, t) => `Take ${first(P(w, t.who))} on`,
  give: (c, g, x, t) => { const s = P(c.w, t.who), o = outfitFor(c.w, x); if (!s || !o) return ''; enlist(c, o, s, g); return `${nm(s)} started on the Monday, in ${his(s)} father's second-best coat.`; },
  did: (w, x, t) => `took ${his(x)} boy ${first(P(w, t.who))} on`,
};
const boyOut: WantDef = {
  kind: 'boy_out', size: 20,
  gen: (w, x, me) => {
    const soft = has(x, 'familyman') || has(x, 'merciful') || has(x, 'devout') || x.ambition.kind === 'legit' || x.ambition.kind === 'children' || x.sex === 'f' || has(x, 'widower');
    if (!soft) return undefined;
    const s = x.children.map((id) => P(w, id)).find((q): q is Person => isAlive(q) && q.rank === 'associate' && outfitFor(w, q) !== undefined && age(w, q) <= 30 && q.id !== me.id && !isInside(w, q));
    return s ? { who: s.id, bad: 2 + Number(x.sex === 'f' || has(x, 'widower')) } : undefined;
  },
  weight: (_w, x) => (x.sex === 'f' ? 5 : 2.4),
  met: (w, _x, t) => P(w, t.who)?.outfitId === null,
  gone: (w, _x, t) => { const s = P(w, t.who); return !isAlive(s) || isMade(s); },
  what: (w, x, t) => `${his(x)} boy ${first(P(w, t.who))} out of it`,
  line: (w, x, t) => { const s = P(w, t.who); return `${He(x)} wants ${his(x)} ${s?.sex === 'f' ? 'girl' : 'boy'} ${first(s)} out of the life while ${s?.sex === 'f' ? 'she' : 'he'} can still get out. ${turn(w, x, 'boyout', [`${He(x)} has put money by for a school.`, `${He(x)} has stopped sleeping when the car comes for him.`, `${He(x)} has said so to a priest, and now ${he(x)} is saying it to people who can do something.`])}`; },
  givers: (w, _x, t) => { const s = P(w, t.who), o = outfitFor(w, s); return [s?.capo, o?.boss]; },
  bar: (w, _g, _x, t) => { const s = P(w, t.who); return !isAlive(s) || isMade(s) ? 'It is too late for that.' : undefined; },
  giveLabel: (w, _x, t) => `Let ${first(P(w, t.who))} go`,
  give: (c, _g, x, t) => { const s = P(c.w, t.who); if (!s) return ''; leaveLife(c, s, true); return `${nm(s)} is out. ${He(s)} was told on a corner, in two minutes, and ${his(s)} ${x.sex === 'f' ? 'mother' : 'father'} was told by telephone. There was a long quiet on the line, and then a chair being pulled out.`; },
  did: (w, x, t) => `got ${his(x)} ${P(w, t.who)?.sex === 'f' ? 'girl' : 'boy'} ${first(P(w, t.who))} out of the life`,
};
const letIn: WantDef = {
  kind: 'let_in', size: 14,
  gen: (w, x, me) => {
    const mine = x.father === me.id || x.mother === me.id || (x.houseId === me.houseId && !isAlive(P(w, x.father)));
    const o = outfitFor(w, me);
    if (!mine || !o || x.outfitId !== null || x.legit || isLawman(w, x) || age(w, x) < 16 || age(w, x) > 32 || (x.sex !== 'm' && !womenRun(w, o)) || isInside(w, x)) return undefined;
    if (!keen(x) && !has(x, 'hotblooded') && luck(w, x, 'letin', 1e7) > 0.35) return undefined;
    return { bad: 1 + Number(keen(x)) + Number(age(w, x) >= 20) };
  },
  weight: () => 3,
  met: (_w, x) => x.outfitId !== null,
  gone: (_w, x) => !!x.legit,
  what: () => 'to be let in on the business',
  line: (w, x) => turn(w, x, 'letin2', [
    `${He(x)} wants in. ${He(x)} has stopped asking what you do and started asking who with.`,
    `${He(x)} wants to work for you, and not in a shop. ${He(x)} has been practising the walk.`,
  ]),
  givers: (w, _x) => { const me = P(w, w.player.charId), o = outfitFor(w, me); return me && isMade(me) ? [me.id] : [me?.capo, o?.boss]; },
  giveLabel: (_w, x) => `Bring ${him(x)} in`,
  give: (c, g, x) => { const me = P(c.w, c.w.player.charId), o = outfitFor(c.w, me); if (!me || !o) return ''; enlist(c, o, x, me); remember(c.w, x.id, me.id, { kind: 'bond', act: 'brought_in', w: 14 }); return g.id === me.id ? `You gave ${first(x)} an address and a time. ${He(x)} was there an hour early, across the street, trying to look like somebody waiting for a bus.` : `${first(g)} will have ${him(x)}. ${He(x)} starts with coffee, like everybody.`; },
  ways: (_w, _me, x) => [{
    key: 'school', label: `Tell ${him(x)} no, and mean it`, hint: `${He(x)} will be kept out of it for good, and will hold it against you for a while.`,
    run: (c) => { x.legit = true; if (x.want) x.want.settled = true; remember(c.w, x.id, c.w.player.charId, { kind: 'slight', act: 'kept_out', w: 9 }); return `You told ${him(x)} once, and you did not raise your voice. ${He(x)} went up the stairs without taking ${his(x)} plate. You heard the door, and then you heard ${him(x)} open it again and shut it properly.`; },
  }],
  did: (_w, x) => `brought ${him(x)} in`,
};

/** Single men around the player who could be put in front of somebody's daughter. */
function bachelors(w: World, me: Person, girl: Person): Person[] {
  const out: Person[] = [], a = age(w, girl);
  const add = (q: Person | undefined) => {
    if (!isAlive(q) || q.sex === girl.sex || q.spouse !== undefined && isAlive(P(w, q.spouse)) || q.houseId === girl.houseId || q.last === girl.last || isInside(w, q) || out.includes(q)) return;
    const b = age(w, q);
    if (b < 19 || b > 42 || b - a > 14 || a - b > 5 || kinLabel(w, girl, q) || (q.heritage !== girl.heritage && w.day < 45 * YEAR)) return;
    out.push(q);
  };
  const o = outfitFor(w, me);
  if (o) for (const q of members(w, o)) if (q.capo === me.id || q.capo === me.capo || isOwn(w, q) || me.rank === 'boss') add(q);
  for (const q of friendsOf(w, me)) add(q);
  for (const q of houseMembers(w, me.houseId)) if (q.id !== me.id && !w.player.auto) add(q.father === me.id || q.mother === me.id ? undefined : q);
  return out.sort((p, q) => q.standing - p.standing || p.id - q.id).slice(0, 8);
}
/** What her father would make of him. */
function matchOdds(w: World, me: Person, x: Person, q: Person): number {
  const f = feel(w, x.id, q.id);
  return Math.max(0.08, Math.min(0.92, 0.38 + (q.standing - 20) * 0.008 + (f.affection + f.respect) * 0.003 + loyalty(w, x.id, me.id) * 0.004 + (skill(me, 'presence') - 8) * 0.015
    - (has(q, 'drinker') || has(q, 'gambler') ? 0.12 : 0) - (has(q, 'philanderer') ? 0.18 : 0) + (has(q, 'familyman') ? 0.08 : 0) - (hatred(w, x.id, q.id) > 8 ? 0.4 : 0)));
}
const match: WantDef = {
  kind: 'match',
  gen: (w, x) => {
    const late = 21 + (has(x, 'oldschool') ? -1 : 2);
    const g = x.children.map((id) => P(w, id)).find((q): q is Person => isAlive(q) && q.sex === 'f' && age(w, q) >= late && age(w, q) <= 33 && !(q.spouse !== undefined && isAlive(P(w, q.spouse))) && !promised(w, q.id));
    if (!g || g.houseId === w.player.houseId || !(has(x, 'oldschool') || has(x, 'familyman') || has(x, 'devout') || age(w, g) >= 25)) return undefined;
    return { who: g.id, bad: 1 + Number(age(w, g) >= 26) };
  },
  weight: () => 1.3,
  met: (w, _x, t) => isAlive(P(w, P(w, t.who)?.spouse)),
  gone: (w, _x, t) => !isAlive(P(w, t.who)),
  what: (w, x, t) => `a husband for ${his(x)} girl ${first(P(w, t.who))}`,
  line: (w, x, t) => { const g = P(w, t.who); return `${He(x)} wants ${his(x)} ${first(g)} married. She is ${g ? age(w, g) : 'grown'}, and ${turn(w, x, 'match', ['her mother has started lighting candles about it', 'she has said no to two of them, one of whom had a car', `the last young man to call was a trombone player, and ${he(x)} still talks about it`])}.`; },
  ways: (w, me, x, t) => {
    const g = alive(w, t.who);
    if (!g) return [];
    const men = bachelors(w, me, g);
    if (!men.length) return [{ key: 'intro', label: `Find somebody for ${first(g)}`, block: 'You know nobody who is free, near her age, and fit to bring to the house.', run: () => '' }];
    return [{
      key: 'intro', label: `Find somebody for ${first(g)}`, hours: 2, hint: `Bring a man to Sunday lunch and let the family look at him.`,
      subs: men.map((q) => ({ key: String(q.id), label: nm(q), hint: `${age(w, q)}, ${q.rank === 'none' ? 'outside the life' : q.rank}. ${Math.round(matchOdds(w, me, x, q) * 100)} in 100` })),
      run: (c, _me, _x, _t, sub) => {
        const q = alive(w, Number(sub));
        if (!q) return 'He could not come.';
        if (c.rng.chance(matchOdds(w, me, x, q))) {
          wedding(c, g.sex === 'm' ? g : q, g.sex === 'm' ? q : g);
          remember(w, q.id, me.id, { kind: 'debt', act: 'made_the_introduction', w: 10 });
          return `${first(q)} came in a collar that was too tight and called ${first(x)} sir. ${first(g)} walked him to the corner. It took her forty minutes to walk back from a corner you can see from the window. They were married that season.`;
        }
        remember(w, q.id, x.id, { kind: 'slight', act: 'turned_match_down', w: 4 });
        return `${first(q)} talked about himself through two courses. ${first(g)} cleared the plates while there was still food on his. ${first(x)} thanked you for the trouble.`;
      },
    }];
  },
  did: (w, x, t) => `found a husband for ${his(x)} girl ${first(P(w, t.who))}`,
};

const COOL = new Set(['apologised', 'reconciled', 'made_it_up', 'cleared_the_air']);
const amends: WantDef = {
  kind: 'amends',
  gen: (w, x, me) => {
    const r = getRel(w, x.id, me.id);
    if (!r || x.spouse === me.id && has(x, 'forgiving')) return undefined;
    const m = r.mems.filter((q) => (q.kind === 'slight' || q.kind === 'humiliation' || q.kind === 'betrayal') && q.w >= 7 && !q.inherited).sort((p, q) => q.w - p.w)[0];
    return m ? { n: m.id, bad: 1 + Number(m.w >= 14) + Number(m.w >= 24) } : undefined;
  },
  weight: (_w, x, s) => (s.bad ?? 1) * 1.2 + Number(has(x, 'proud')) * 1.5,
  met: (w, x, t) => { const r = getRel(w, x.id, w.player.charId); return !!r && r.mems.some((m) => COOL.has(m.act) && m.day >= t.since); },
  gone: (w, x, t) => { const r = getRel(w, x.id, w.player.charId); return !r || !r.mems.some((m) => m.id === t.n && m.w >= 4); },
  what: () => 'a word from you about what happened',
  line: (w, x, t) => { const m = getRel(w, x.id, w.player.charId)?.mems.find((q) => q.id === t.n); return `${He(x)} is waiting for you to say something about ${m ? yearOfDay(m.day) : 'it'}. ${has(x, 'proud') ? `${He(x)} will not bring it up. ${He(x)} will bring up everything next to it.` : `${He(x)} thinks you know what about.`}`; },
  word: () => false,
};

const HOMEY = new Set(['stayed_in', 'kitchen_table', 'put_to_bed', 'pictures_night', 'shore_day', 'sunday_dinner', 'street_feast']);
const home: WantDef = {
  kind: 'home',
  gen: (w, x, me) => {
    if (x.spouse !== me.id || me.spouse !== x.id || isInside(w, me)) return undefined;
    const r = getRel(w, x.id, me.id);
    if (r?.mems.some((m) => HOMEY.has(m.act) && w.day - m.day < 90)) return undefined;
    return { n: 0, bad: 1 + Number(has(x, 'familyman')) + Number((r?.f.affection ?? 0) < 25) };
  },
  weight: () => 2.2,
  met: (w, x, t) => (t.n ?? 0) >= 3 || (getRel(w, x.id, w.player.charId)?.mems.filter((m) => HOMEY.has(m.act) && m.day > t.since).length ?? 0) >= 3,
  gone: (w, x) => P(w, w.player.charId)?.spouse !== x.id,
  what: () => 'you home for dinner',
  line: (w, x, t) => { const n = Math.max(t.n ?? 0, getRel(w, x.id, w.player.charId)?.mems.filter((m) => HOMEY.has(m.act) && m.day > t.since).length ?? 0); return `${He(x)} wants you home some evenings. ${n ? `${Cap(numberWord(n))} so far. ${He(x)} is counting, and is not saying to what.` : `${He(x)} has started laying the table for one less, and leaving it where you can see.`}`; },
  ways: (w, me, x, t) => [{
    key: 'evening', label: 'Stay in tonight', hours: 3, hint: 'Three evenings would settle it.',
    run: (c) => {
      t.n = (t.n ?? 0) + 1;
      remember(w, x.id, me.id, { kind: 'bond', act: 'stayed_in', w: 7, stack: 200 });
      remember(w, me.id, x.id, { kind: 'bond', act: 'stayed_in', w: 5, stack: 200 });
      return c.rng.pick([
        `You sat in your own kitchen in your shirtsleeves. The telephone went twice and you let it. ${first(x)} pretended not to notice, both times.`,
        `There was a card game on somewhere without you. ${first(x)} beat you at gin instead, and took the forty cents.`,
        `Veal, the wireless, and ${first(x)}'s feet in your lap. You were asleep in the chair by ten. ${He(x)} put the light out and left you there.`,
      ]);
    },
  }],
  did: () => 'came home for dinner',
};

const ease: WantDef = {
  kind: 'ease', size: 16,
  gen: (w, x) => {
    const v = shopsOf(w, x.id).find((q) => q.owner !== undefined && q.racket && q.pace !== 'quiet');
    return v ? { venue: v.id, bad: 1 + Number(v.pace === 'squeeze') * 2 } : undefined;
  },
  weight: () => 4,
  met: (w, _x, t) => { const v = placeOf(w, t.venue); return !!v && (v.pace === 'quiet' || v.owner === undefined); },
  gone: (w, x, t) => placeOf(w, t.venue)?.proprietor !== x.id,
  what: (w, _x, t) => `an easier hand at ${placeOf(w, t.venue)?.name ?? 'the shop'}`,
  line: (w, x, t) => { const v = placeOf(w, t.venue); return `${He(x)} keeps ${v?.name ?? 'a shop'}, and the shop keeps ${v?.owner !== undefined ? w.outfits[v.owner]?.name ?? 'somebody' : 'somebody'}. ${v?.pace === 'squeeze' ? `${He(x)} has started weighing the bread twice.` : `${He(x)} would like the Friday envelope to be thinner, and would like not to have to say so.`}`; },
  givers: (w, _x, t) => { const v = placeOf(w, t.venue); return v ? [v.manager, ...settlers(w, v)] : []; },
  bar: (w, g, _x, t) => { const v = placeOf(w, t.venue); return !v ? 'It is gone.' : g.id === w.player.charId && !mayRun(w, v) ? 'That is not yours to settle.' : undefined; },
  giveLabel: (w, _x, t) => `Go easy on ${placeOf(w, t.venue)?.name ?? 'the shop'}`,
  give: (c, g, x, t) => {
    const v = placeOf(c.w, t.venue);
    if (!v) return '';
    if (g.id === c.w.player.charId && mayRun(c.w, v)) return setPlace(c, v.id, 'pace', 'quiet');
    v.pace = 'quiet';
    return `${Cap(v.name)} is to be left in peace, more or less. ${first(x)} found out on the Friday, when the boy took the envelope, opened it, and gave some back.`;
  },
  did: (w, x, t) => `got them to go easy on ${placeOf(w, t.venue)?.name ?? `${his(x)} shop`}`,
};

const over: WantDef = {
  kind: 'over', size: 30,
  gen: (w, x, me) => {
    const o = outfitFor(w, x), mine = outfitFor(w, me);
    if (!o || !mine || o.id === mine.id || !(x.rank === 'associate' || x.rank === 'soldier') || isLawman(w, x)) return undefined;
    const b = alive(w, o.boss);
    if (!b || b.houseId === x.houseId) return undefined;
    const sore = Math.max(hatred(w, x.id, b.id), hatred(w, x.id, x.capo ?? -1)) - loyalty(w, x.id, b.id);
    return sore > 6 ? { n: mine.id, bad: 1 + Number(sore > 20) + Number(sore > 40) } : undefined;
  },
  weight: () => 1.6,
  met: (_w, x, t) => x.outfitId === t.n,
  gone: (w, x, t) => !outfitFor(w, x) || TOP.has(x.rank) || w.outfits[t.n ?? -1]?.dissolved !== undefined,
  what: () => 'to be somewhere else',
  line: (w, x) => `${He(x)} is with ${outfitFor(w, x)?.name ?? 'another outfit'} and does not want to be. ${turn(w, x, 'over', [`${He(x)} did not say so. ${He(x)} asked what your capo is like to work for.`, `${He(x)} has not been paid what ${he(x)} was promised, and ${he(x)} has done the sum on a napkin.`])}`,
  hidden: (w, x, _t, me) => feel(w, x.id, me.id).trust < 5,
  givers: (w) => { const me = P(w, w.player.charId), o = outfitFor(w, me); return [o?.boss]; },
  giveLabel: (_w, x) => `Take ${him(x)} on`,
  give: (c, g, x) => { crossOver(c, x, g); return `${nm(x)} came over with a suitcase and a list. ${He(x)} kept hold of the suitcase.`; },
  did: (_w, x) => `took ${him(x)} in from the other side`,
};
/** A man leaves one outfit for another, and the one he left does not forget it. */
export function crossOver(c: Ctx, x: Person, to: Person) {
  const { w } = c;
  const from = outfitFor(w, x), o = outfitFor(w, to);
  if (!from || !o || from.id === o.id) return;
  const rank = x.rank, old = [alive(w, x.capo), alive(w, from.boss)];
  for (const v of w.venues) if (v.manager === x.id) v.manager = undefined;
  x.capo = undefined; x.sponsor = undefined; x.faction = undefined; x.pledge = undefined; x.rank = 'none'; x.outfitId = null;
  enlist(c, o, x, to);
  if (rank === 'soldier') x.rank = 'soldier';
  for (const q of old) if (q) remember(w, q.id, x.id, { kind: 'betrayal', act: 'left_him', w: 22 });
  for (const q of members(w, from).slice(0, 8)) remember(w, q.id, x.id, { kind: 'slight', act: 'turncoat', w: 6 });
  (from.grudges ??= {})[o.id] = (from.grudges[o.id] ?? 0) + 8;
  chron(w, { kind: 'defection', text: `${nm(x)} is with ${o.name} now. ${from.name} heard it from the barber.`, people: [x.id, to.id], houses: [x.houseId], weight: 2, public: true });
}

/** What a young man could be taught, and how he puts it. Contacts and fixing are not taught, they are inherited or bought. */
const LESSON: Partial<Record<Role, string>> = {
  wheelman: 'to drive the way the good ones do', muscle: 'to use his hands', gun: 'to shoot straight', talker: 'to talk to people', mechanic: 'locks', books: 'how the money is counted', eyes: 'to watch a street without being seen',
};
const LESSONS = Object.keys(LESSON) as Role[];
const lessonOf = (t: Seed): Role => LESSONS[t.n ?? 0] ?? 'wheelman';
const learn: WantDef = {
  kind: 'learn', size: 12,
  gen: (w, x) => {
    const a = age(w, x);
    if (!outfitFor(w, x) || !(x.rank === 'associate' || x.rank === 'soldier') || isLawman(w, x) || x.course || a < 17 || a > 32) return undefined;
    const r = LESSONS.filter((q) => tradeLevel(x, q) < 1 && !schoolBar(w, x, q)).sort((p, q) => aptitude(x, q) - aptitude(x, p) || LESSONS.indexOf(p) - LESSONS.indexOf(q))[0];
    if (!r || aptitude(x, r) < 9 || (specialities(x).length > 0 && aptitude(x, r) < 11)) return undefined;
    return { n: LESSONS.indexOf(r), bad: 1 + Number(specialities(x).length === 0) };
  },
  weight: (_w, x) => (specialities(x).length === 0 ? 2.1 : 1.2),
  met: (_w, x, t) => tradeLevel(x, lessonOf(t)) >= 1 || x.course?.role === lessonOf(t),
  gone: (w, x, t) => !outfitFor(w, x) || !hasRoom(x, lessonOf(t)),
  what: (_w, x, t) => `to be taught ${LESSON[lessonOf(t)]!.replace(/\bhis\b/, his(x))}`,
  line: (w, x, t) => `${He(x)} wants to be taught ${LESSON[lessonOf(t)]!.replace(/\bhis\b/, his(x))}. ${turn(w, x, 'learn', [`${He(x)} has asked two men already, and both of them laughed and then changed the subject.`, `${He(x)} is tired of being the one who holds the coats.`, `At the moment ${he(x)} is teaching ${x.sex === 'f' ? 'herself' : 'himself'}, and there have been complaints.`])}`,
  ways: (w, me, x, t) => {
    const r = lessonOf(t), can = tradeLevel(me, r) >= 2;
    const out: WantWay[] = [{
      key: 'school', label: 'Pay for him to be taught', hours: 1, cost: schoolCost(w, r), hint: `${TRADE[r].school.label}. Two or three months of evenings.`,
      run: () => {
        startCourse(w, x, r);
        remember(w, x.id, me.id, { kind: 'debt', act: 'paid_for_school', w: 9 });
        return `You gave ${first(x)} an address and an envelope to take to it. ${He(x)} read the address twice and asked if there would be a test.`;
      },
    }];
    if (can) out.push({
      key: 'show', label: `Show ${him(x)} yourself`, hours: 4, hint: 'Your evening, and your patience. He will not forget who it was.',
      run: () => {
        startCourse(w, x, r);
        remember(w, x.id, me.id, { kind: 'bond', act: 'taught_him', w: 16 });
        return r === 'wheelman' ? `You took ${him(x)} out on the river road after midnight and made ${him(x)} do it again until ${he(x)} stopped apologising to the car. You will need a clutch.`
          : r === 'mechanic' ? `You put five locks on the kitchen table and went and read the paper in the next room. At one in the morning ${he(x)} came in with all five open, and a cut thumb.`
          : r === 'gun' ? `Out to the quarry with a sack of bottles. By the end ${he(x)} was hitting one in three, and had stopped closing both eyes.`
          : r === 'books' ? `You gave ${him(x)} an old week's slips and told ${him(x)} there was forty dollars missing. ${He(x)} found it at eleven. You had not known about the other nine.`
          : r === 'muscle' ? `You moved the table back and showed ${him(x)} where to stand. Your ribs hurt on Thursday. You did not tell ${him(x)}.`
          : r === 'talker' ? `You sent ${him(x)} into a shop to come out with a hat ${he(x)} had not paid for, by asking. ${He(x)} came out with the hat, and an invitation to dinner.`
          : `You stood ${him(x)} on a corner for three hours and then asked what had gone by. ${He(x)} missed a hearse. By the third night ${he(x)} could have told you who was in it.`;
      },
    });
    return out;
  },
  did: (_w, x) => `had ${him(x)} taught a trade`,
};

const move: WantDef = {
  kind: 'move', size: 20,
  gen: (w, x, me) => {
    const o = outfitFor(w, x), k = alive(w, x.capo);
    if (!o || !k || k.id === me.id || !(x.rank === 'associate' || x.rank === 'soldier') || isLawman(w, x) || isOwn(w, x) || k.houseId === x.houseId) return undefined;
    const sore = hatred(w, x.id, k.id) - loyalty(w, x.id, k.id) * 0.6 + 14;
    if (sore < 5 || !members(w, o).some((q) => q.rank === 'capo' && q.id !== k.id)) return undefined;
    return { who: k.id, bad: 1 + Number(sore >= 16) + Number(sore >= 32) };
  },
  weight: (_w, _x, s) => 0.8 + (s.bad ?? 1) * 0.6,
  met: (_w, x, t) => x.capo !== t.who,
  gone: (w, x, t) => !outfitFor(w, x) || !isAlive(P(w, t.who)) || TOP.has(x.rank),
  what: (w, _x, t) => `out from under ${nm(P(w, t.who))}`,
  line: (w, x, t) => { const k = P(w, t.who); if (!k) return ''; return `${He(x)} wants to be in anybody's crew but ${nm(k)}'s. ${turn(w, x, 'move', [`${He(k)} takes the envelope and does not look up.`, `It is the small things. ${first(k)} has never once got ${his(x)} name right, and it is not a long name.`, `Twice this year ${he(x)} has been sent for sandwiches.`])}`; },
  givers: (w, x) => [outfitFor(w, x)?.boss],
  bar: (w, _g, x) => { const o = outfitFor(w, x); return !o || !members(w, o).some((q) => q.rank === 'capo' && q.id !== x.capo) ? 'There is no other crew to put him in.' : undefined; },
  giveLabel: (_w, x) => `Put ${him(x)} in another crew`,
  give: (c, _g, x, t) => {
    const { w } = c, o = outfitFor(w, x), k = P(w, t.who);
    const to = o && members(w, o).filter((q) => q.rank === 'capo' && q.id !== t.who).sort((p, q) => crewMen(w, p.id).length - crewMen(w, q.id).length || loyalty(w, x.id, q.id) - loyalty(w, x.id, p.id))[0];
    if (!to) return '';
    x.capo = to.id;
    return `${nm(x)} is with ${nm(to)} from Monday. ${nm(k)} was told in one sentence, and is still thinking about the sentence.`;
  },
  ways: (w, me, x, t) => {
    const k = P(w, t.who), o = outfitFor(w, me);
    if (me.rank !== 'capo' || !k || !o || o.id !== x.outfitId) return [];
    const price = Math.max(50, Math.round((80 + x.standing * 12) / 10) * 10);
    return [{
      key: 'take', label: `Take ${him(x)} into your own crew`, hours: 2, cost: price, hint: `An envelope to ${nm(k)} for the loss of him. ${He(k)} will take it, and count it, and think about you.`,
      run: () => {
        x.capo = me.id; x.sponsor = undefined; k.wealth += price;
        remember(w, x.id, me.id, { kind: 'bond', act: 'took_him_in', w: 12 });
        remember(w, k.id, me.id, { kind: 'slight', act: 'took_his_man', w: 7 });
        return `${nm(k)} put the envelope in ${his(k)} pocket without opening it. "He eats a lot," ${he(k)} said. ${first(x)} was at your table by four o'clock.`;
      },
    }];
  },
  did: (w, x, t) => `got ${him(x)} out of ${nm(P(w, t.who))}'s crew`,
};

const kidOf = (w: World, t: Seed) => alive(w, t.who);
const god: WantDef = {
  kind: 'god', size: 10, only: true,
  gen: (w, x, me) => {
    if (x.houseId === me.houseId || x.sex !== 'm' || isInside(w, x) || age(w, me) < 21) return undefined;
    const f = feel(w, x.id, me.id);
    if (f.affection + f.respect < 34 || hatred(w, x.id, me.id) > 5) return undefined;
    const kid = x.children.map((id) => alive(w, id)).find((q) => q && w.day - q.born < 400 && !(ensureIndex(w).rm.get(q.id) && [...ensureIndex(w).rm.get(q.id)!.values()].some((r) => r.mems.some((m) => m.act === 'godfather'))));
    return kid ? { who: kid.id, bad: 2 } : undefined;
  },
  weight: () => 6,
  met: (w, x, t) => !!getRel(w, t.who ?? -1, w.player.charId)?.mems.some((m) => m.act === 'godfather') || !!getRel(w, x.id, w.player.charId)?.mems.some((m) => m.act === 'godfather' && m.day >= t.since),
  gone: (w, _x, t) => { const k = kidOf(w, t); return !k || w.day - k.born > 540; },
  what: (w, x, t) => `you to stand up for ${his(x)} ${kidOf(w, t)?.sex === 'f' ? 'daughter' : 'son'} at the font`,
  line: (w, x, t) => { const k = kidOf(w, t); return `${He(x)} has a new ${k?.sex === 'f' ? 'daughter' : 'son'}, ${first(k)}, and wants ${w.people[w.player.charId]?.sex === 'f' ? 'a godmother' : 'a godfather'} for ${k?.sex === 'f' ? 'her' : 'him'}. ${He(x)} has not said that it is you. The priest has.`; },
  ways: (w, me, x, t) => {
    const k = kidOf(w, t);
    if (!k) return [];
    const cost = Math.max(20, Math.round((25 + x.standing) * Math.max(1, (yearOfDay(w.day) - 1920) / 12) / 5) * 5);
    return [{
      key: 'font', label: `Stand up for ${first(k)}`, hours: 3, cost, hint: 'A silver cup, an envelope, and a Sunday. It is for life.',
      run: (c) => {
        remember(w, x.id, me.id, { kind: 'bond', act: 'godfather', w: 20 });
        remember(w, me.id, x.id, { kind: 'bond', act: 'godfather', w: 16 });
        remember(w, k.id, me.id, { kind: 'bond', act: 'godfather', w: 12 });
        if (alive(w, x.spouse)) remember(w, x.spouse!, me.id, { kind: 'bond', act: 'godfather', w: 12 });
        chron(w, { kind: 'birth', text: `${nm(me)} stood up for ${nm(k)} at the font.`, people: [me.id, x.id, k.id], houses: [me.houseId, x.houseId], weight: 1, public: true });
        return c.rng.pick([
          `You held ${first(k)} while the priest poured the water. ${k.sex === 'f' ? 'She' : 'He'} looked at you the whole time with great suspicion and then went to sleep on your lapel. ${first(x)} calls you compare now, and there is nobody else ${he(x)} calls that.`,
          `You renounced Satan twice, because the priest was deaf on that side. ${first(k)} cried, ${first(x)} cried, and the cup had been engraved with the wrong year.`,
        ]);
      },
    }];
  },
  word: () => false,
};

const along: WantDef = {
  kind: 'along', size: 14, only: true,
  gen: (w, x, me) => {
    if (!outfitFor(w, x) || x.outfitId !== me.outfitId || !(x.rank === 'associate' || x.rank === 'soldier') || isLawman(w, x) || isInside(w, me) || isInside(w, x)) return undefined;
    if (!(keen(x) || has(x, 'hotblooded') || has(x, 'gambler') || skill(x, 'nerve') >= 11) || age(w, x) > 36 || x.standing > 38 || feel(w, x.id, me.id).respect < 8) return undefined;
    if ((w.player.set?.[x.id] ?? 0) >= 3) return undefined;
    return { n: w.player.set?.[x.id] ?? 0, bad: 1 + Number(x.ambition.kind === 'rise') };
  },
  weight: () => 1.5,
  met: (w, x, t) => (w.player.set?.[x.id] ?? 0) > (t.n ?? 0),
  gone: (w, x) => !outfitFor(w, x) || x.outfitId !== P(w, w.player.charId)?.outfitId || TOP.has(x.rank),
  what: () => 'to be taken along on something',
  line: (w, x) => `${He(x)} wants to be taken along the next time you have a piece of work. ${turn(w, x, 'along', [`${He(x)} has a coat for it.`, `So far ${he(x)} has been trusted with a car, parked.`, `${He(x)} mentions that ${he(x)} is free most evenings, and then lists them.`])}`,
  word: () => 240,
};

/** The men above him are not after a button or a bakery. They are after the envelope, a seat, a quiet boy and an easy Sunday. */
const above = (w: World, x: Person, me: Person) => { const o = outfitFor(w, me); return !!o && x.outfitId === o.id && (x.id === o.boss || x.id === me.capo); };
const fair = (w: World, x: Person) => Math.round((x.rank === 'boss' ? 190 : 90) * infl(w) * (has(x, 'greedy') ? 1.5 : 1) / 10) * 10;
const purse: WantDef = {
  kind: 'purse', only: true,
  gen: (w, x, me) => (above(w, x, me) && !isInside(w, me) && x.houseId !== me.houseId && (has(x, 'greedy') || has(x, 'spendthrift') || x.ambition.kind === 'wealth' || luck(w, x, 'purse', 900) < 0.4) ? { n: 0, bad: 1 + Number(has(x, 'greedy')) + Number(has(x, 'gambler')) } : undefined),
  weight: () => 1.5,
  met: (w, x, t) => (t.n ?? 0) >= fair(w, x),
  gone: (w, x) => !above(w, x, w.people[w.player.charId]),
  what: () => 'a thicker envelope out of you',
  line: (w, x, t) => (t.n ? `${He(x)} has had $${t.n.toLocaleString('en-US')} extra out of you, and is waiting to see if it was an accident.` : `${He(x)} thinks your envelope is thin. ${turn(w, x, 'purse', [`${He(x)} has not said it. ${He(x)} weighed it in ${his(x)} hand and asked how business was.`, `${He(x)} has said it to somebody else, which is how ${he(x)} says things.`, `${He(x)} remembers what the last man used to send up, to the dollar, or says ${he(x)} does.`])}`),
  ways: (w, _me, x, t) => {
    const left = Math.max(0, fair(w, x) - (t.n ?? 0)), bit = Math.max(10, Math.round(fair(w, x) / 30) * 10);
    const send = (n: number, text: string) => () => { t.n = (t.n ?? 0) + n; x.wealth += n; return text; };
    const out: WantWay[] = [];
    if (left > bit) out.push({ key: 'bit', label: 'Put something extra in it', hours: 0, cost: bit, hint: `It would take about $${left.toLocaleString('en-US')} before ${he(x)} called it handsome.`, run: send(bit, `You put it in with the rest and said nothing. ${first(x)} said nothing back, but ${he(x)} said it more warmly.`) });
    out.push({ key: 'whole', label: left > bit ? 'Send up all of it at once' : 'Send up the rest', hours: 0, cost: left, run: send(left, `The envelope would not close. ${first(x)} put it in the drawer standing up, where ${he(x)} could see it, and told the boy to bring you the good coffee.`) });
    return out;
  },
  word: () => 180,
};

const seat: WantDef = {
  kind: 'seat', size: 60,
  gen: (w, x) => {
    const o = outfitFor(w, x);
    if (!o || x.rank !== 'capo' || !(x.ambition.kind === 'rise' || has(x, 'climber') || has(x, 'proud')) || x.standing < 40 || o.boss === x.id) return undefined;
    const u = members(w, o).find((q) => q.rank === 'underboss');
    return { who: u?.id, bad: 1 + Number(x.standing >= 55) + Number(!u || age(w, u) >= 66) };
  },
  weight: () => 1.6,
  met: (_w, x) => x.rank === 'underboss' || x.rank === 'consigliere' || x.rank === 'boss',
  gone: (w, x) => !outfitFor(w, x) || x.rank !== 'capo',
  what: () => 'the seat next to the old man',
  line: (w, x, t) => { const u = alive(w, t.who); return u && u.rank === 'underboss' ? `${He(x)} wants to be underboss. ${nm(u)} is underboss. ${turn(w, x, 'seat', [`${He(x)} asks after ${first(u)}'s chest a good deal.`, `${He(x)} sends ${him(u)} pastries, with butter.`, `They are very polite to each other, and everybody has noticed.`])}` : `There is an empty seat next to the old man, and ${he(x)} has been standing near it.`; },
  givers: (w, x) => [outfitFor(w, x)?.boss],
  bar: (w, _g, x) => { const o = outfitFor(w, x), u = o && members(w, o).find((q) => q.rank === 'underboss'); return !o ? 'There is no seat to give.' : u ? `${nm(u)} is sitting in it.` : undefined; },
  giveLabel: (_w, x) => `Seat ${him(x)} next to you`,
  give: (c, _g, x) => { const o = outfitFor(c.w, x); if (!o) return ''; fillSeat(c, o, 'underboss', x, true); return `${nm(x)} is underboss. ${He(x)} had thought ${he(x)} would say something, and what ${he(x)} said was that it was a good chair.`; },
  did: (_w, x) => `got ${him(x)} the seat next to the old man`,
};

const boyEye: WantDef = {
  kind: 'boy_eye', size: 12,
  gen: (w, x, me) => {
    const o = outfitFor(w, me);
    if (!o || x.houseId === me.houseId || isInside(w, me)) return undefined;
    const s = sonsOf(w, x, 17, 30).find((q) => q.outfitId === o.id && (q.rank === 'associate' || q.rank === 'soldier') && q.id !== me.id && q.mentor === undefined && !isInside(w, q));
    return s ? { who: s.id, n: w.player.set?.[s.id] ?? 0, bad: 1 + Number(has(x, 'familyman') || x.sex === 'f') + Number(has(s, 'hotblooded') || has(s, 'gambler') || has(s, 'drinker') || has(s, 'addict')) } : undefined;
  },
  weight: (_w, x) => (has(x, 'familyman') || x.sex === 'f' ? 2.6 : 1.6),
  met: (w, _x, t) => { const s = P(w, t.who); return s?.mentor === w.player.charId || (w.player.set?.[t.who ?? -1] ?? 0) >= (t.n ?? 0) + 2; },
  gone: (w, _x, t) => { const s = P(w, t.who); return !isAlive(s) || s.outfitId === null || TOP.has(s.rank) || (s.mentor !== undefined && s.mentor !== w.player.charId); },
  what: (w, x, t) => `somebody to keep an eye on ${his(x)} boy ${first(P(w, t.who))}`,
  line: (w, x, t) => { const s = P(w, t.who); return `${His(x)} boy ${first(s)} is with the crew now, and ${he(x)} wants somebody steady to keep an eye on ${s ? him(s) : 'him'}. ${s && has(s, 'hotblooded') ? `${first(s)} has already hit somebody's cousin.` : s && has(s, 'gambler') ? `${first(s)} has found the card games.` : s && has(s, 'drinker') ? `${first(s)} has been brought home twice.` : `${first(s)} is a good boy. ${He(x)} says it a great many times.`}`; },
  ways: (w, me, x, t) => {
    const s = P(w, t.who);
    if (!isAlive(s) || !isMade(me) || age(w, me) < age(w, s) + 3) return [];
    return [{
      key: 'wing', label: `Take ${first(s)} under your wing`, hours: 3, hint: `He would be at your elbow from now on, and what he does would be yours to answer for.`,
      run: (c) => { mentor(c, me, s); return `You told ${first(s)} to be outside at nine. ${He(s)} was outside at eight, in ${his(x)} ${x.sex === 'f' ? 'husband' : 'own'}'s good coat. ${first(x)} watched from the window and thought you could not see ${him(x)}.`.replace(`${his(x)} own's good coat`, `${his(x)} good coat`); },
    }];
  },
  did: (w, x, t) => `looked after ${his(x)} boy ${first(P(w, t.who))}`,
  word: () => 300,
};

const company: WantDef = {
  kind: 'company', only: true,
  gen: (w, x, me) => {
    if (x.id === me.spouse || isInside(w, me) || isInside(w, x) || age(w, x) < 50 || !closeKin(w, me).some((q) => q.id === x.id)) return undefined;
    const alone = x.spouse === undefined || !isAlive(P(w, x.spouse)), r = getRel(w, x.id, me.id);
    if (!(alone || age(w, x) >= 62) || (r && w.day - r.contact < 45)) return undefined;
    return { n: 0, bad: 1 + Number(alone) + Number(age(w, x) >= 70) };
  },
  weight: (_w, _x, s) => 1 + (s.bad ?? 1) * 0.7,
  met: (_w, _x, t) => (t.n ?? 0) >= 2,
  what: () => 'to see more of you',
  line: (w, x, t) => (t.n ? `You have been round once. ${He(x)} has told the whole building.` : `${He(x)} would like to see you. ${turn(w, x, 'company', [`${He(x)} sets out a cup for you on Sundays, and washes it.`, `${He(x)} would not say so. ${He(x)} would say the drain is slow and ask if you know anybody.`, `${He(x)} has been telling the neighbours how busy you are.`])}`),
  ways: (w, _me, x, t) => [{
    key: 'round', label: 'Go round on Sunday', hours: 3, hint: t.n ? 'Once more, and it is a habit.' : 'An afternoon. It wants doing twice.',
    run: (c) => {
      t.n = (t.n ?? 0) + 1;
      return c.rng.pick([
        `You mended the drain. It had not been slow. ${He(x)} stood behind you with a plate the whole time and told you who had died.`,
        `${He(x)} had cooked for six. You ate for three of them. The other three went home with you in a pot, and ${he(x)} wants the pot back.`,
        `${He(x)} got the photographs out. There was one of you in a sailor suit, furious. ${He(x)} laughed until ${he(x)} had to sit down, and then ${he(x)} asked what it is that you do all day, and did not wait for the answer.`,
        `You were going to stay an hour. ${He(x)} fell asleep in the chair at four, and you sat there until dark so that ${he(x)} would not wake up to an empty room.`,
      ]);
    },
  }],
  word: () => 120,
};

registerWants([button, crew, chair, place, rid, blood, boyIn, boyOut, letIn, match, amends, home, ease, over, learn, move, god, along, purse, seat, boyEye, company]);

// ---------------------------------------------------------------- the people around the player

/** Everybody whose wants are kept up: the house, the friends and rivals, the men beside and above him, and whoever he has had dealings with lately. */
export function circleOf(w: World, me: Person): Person[] {
  const ids = new Set<number>();
  const add = (id: number | undefined) => { if (id !== undefined && id !== me.id && ids.size < 46) { const q = w.people[id]; if (isAlive(q) && age(w, q) >= 16 && q.tier === 'full') ids.add(id); } };
  for (const q of houseMembers(w, me.houseId)) add(q.id);
  for (const q of closeKin(w, me)) add(q.id);
  for (const q of [...friendsOf(w, me), ...rivalsOf(w, me)]) add(q.id);
  const o = outfitFor(w, me);
  if (o) {
    add(o.boss); add(me.capo); add(me.sponsor);
    const m = members(w, o);
    for (const q of m) if (isOwn(w, q) || q.capo === me.id) add(q.id);
    for (const q of m) if (q.rank === 'underboss' || q.rank === 'consigliere' || (q.rank === 'capo' && TOP.has(me.rank))) add(q.id);
    if (me.capo !== undefined) for (const q of crewMen(w, me.capo)) add(q.id);
  }
  for (const f of CIRCLE) for (const id of f(w, me)) add(id);
  const near: { id: number; n: number }[] = [];
  for (const id of ensureIndex(w).relsBy.get(me.id) ?? []) {
    if (ids.has(id)) continue;
    const r = getRel(w, me.id, id);
    if (r && w.day - r.contact < 540 && r.mems.length) near.push({ id, n: r.contact });
  }
  for (const x of near.sort((a, b) => b.n - a.n || a.id - b.id).slice(0, 10)) add(x.id);
  return [...ids].map((id) => w.people[id]);
}

/** Does the player know what he is after? */
export const knowsWant = (w: World, x: Person): boolean => !!x.want && w.player.wants?.[x.id] === x.want.since;
export function learnWant(w: World, x: Person) { if (x.want) (w.player.wants ??= {})[x.id] = x.want.since; }

function choose(w: World, x: Person, me: Person): Want | undefined {
  let best: Want | undefined, bv = 0;
  for (const kind in WANTS) {
    const d = WANTS[kind];
    const s = d.gen(w, x, me);
    if (!s) continue;
    const v = (d.weight ? d.weight(w, x, s) : 1) * (0.55 + 0.9 * luck(w, x, `want:${kind}`, 200));
    if (v > bv) { bv = v; best = { bad: 1, ...s, kind, since: w.day }; best.bad = Math.max(1, Math.min(3, Math.round(best.bad))); }
  }
  return best;
}

/** What he wants now, worked out if it has not been. For anybody the player sits down with, in his circle or not. */
export function tendWant(c: Ctx, x: Person, me: Person): Want | undefined {
  const { w } = c;
  const t = x.want;
  if (t) {
    const d = WANTS[t.kind];
    if (!d || t.settled) endWant(c, x, 'gone');
    else if (d.met(w, x, t)) endWant(c, x, 'met');
    else if (d.gone?.(w, x, t)) endWant(c, x, 'gone');
    // a thing that is not got gets heavier
    else if (w.day - t.since > 400 * t.bad && t.bad < 3 && !isInside(w, x)) t.bad++;
  }
  if (!x.want && (x.wantAt ?? 0) <= w.day && x.id !== me.id) {
    x.want = choose(w, x, me);
    x.wantAt = w.day + (x.want ? 0 : 90);
  }
  return x.want;
}

export const wantHooks: { met?: (c: Ctx, x: Person, t: Want) => void } = {};
/** It is over. If the player brought it about, it goes in the book, and in the man. */
export function endWant(c: Ctx, x: Person, how: 'met' | 'gone') {
  const { w } = c;
  const t = x.want, me = P(w, w.player.charId);
  if (!t) return;
  x.want = undefined;
  x.wantAt = w.day + 120 + Math.floor(luck(w, x, 'next', 30) * 300);
  const d = WANTS[t.kind];
  if (how !== 'met' || !isAlive(me) || !d || (!d.only && (t.helped === undefined || w.day - t.helped > 540))) return;
  if (x.houseId !== me.houseId && d.did) grantFavour(c, me, x, t.bad >= 3 ? 'large' : 'small', d.did(w, x, t));
  remember(w, x.id, me.id, { kind: 'bond', act: 'saw_to_it', w: 7 + 6 * t.bad });
  wantHooks.met?.(c, x, t);
}
/** The player has done something real towards it. */
export function helpWant(w: World, x: Person) { if (x.want) x.want.helped = w.day; }

export function wantsMonthly(c: Ctx) {
  const { w } = c, me = P(w, w.player.charId);
  if (!isAlive(me)) return;
  for (const x of circleOf(w, me)) tendWant(c, x, me);
}

/** The line he says it with, and what goes into it. */
export function wantSays(w: World, x: Person, t: Want): { key: string; vars: Vars } {
  const d = WANTS[t.kind], own = d?.says?.(w, x, t);
  if (own) return { key: own.key, vars: own.vars ?? {} };
  const y = P(w, t.who), v = placeOf(w, t.venue), vars: Vars = {};
  if (y) { Object.assign(vars, about(w, x, y)); vars.kid = first(y); vars.age = age(w, y); vars.boss = first(y); }
  if (t.kind === 'learn') vars.lesson = LESSON[lessonOf(t)]!.replace(/\bhis\b/, 'my');
  if (v) vars.v = v.name;
  if (t.kind === 'blood') vars.dead = first(P(w, t.n));
  if (t.kind === 'amends') { const m = getRel(w, x.id, w.player.charId)?.mems.find((q) => q.id === t.n); vars.year = m ? yearOfDay(m.day) : undefined; }
  if (t.kind === 'place' && v) { const m = alive(w, v.manager); if (m) Object.assign(vars, about(w, x, m)); return { key: !m ? 'want_place_open' : m.id === w.player.charId ? 'want_place_yours' : 'want_place', vars }; }
  return { key: `want_${t.kind}`, vars };
}

/** The people who could give it to him, alive and reachable. */
export function giversOf(w: World, x: Person, t: Want): Person[] {
  const d = WANTS[t.kind];
  const out: Person[] = [];
  for (const id of d?.givers?.(w, x, t) ?? []) { const g = alive(w, id); if (g && g.id !== x.id && !out.includes(g)) out.push(g); }
  return out;
}

/** What the player himself could do about it: give it, if it is his to give, or whatever else the want allows. */
export function waysFor(w: World, me: Person, x: Person): WantWay[] {
  const t = x.want, d = t ? WANTS[t.kind] : undefined;
  if (!t || !d) return [];
  const out: WantWay[] = [];
  if (d.give && giversOf(w, x, t).some((g) => g.id === me.id)) {
    out.push({
      key: 'give', label: d.giveLabel?.(w, x, t) ?? 'Give it to him', hours: 1, hint: 'It is yours to give.',
      block: isInside(w, me) ? 'Not from in here.' : d.bar?.(w, me, x, t),
      run: (c) => { helpWant(w, x); return d.give!(c, me, x, t); },
    });
  }
  for (const y of d.ways?.(w, me, x, t) ?? []) out.push({ ...y, block: y.block ?? (isInside(w, me) ? 'Not from in here.' : undefined), run: (c, a, b, u, sub) => { helpWant(w, x); return y.run(c, a, b, u, sub); } });
  return out;
}
export type { Seed };
export { siblings };
