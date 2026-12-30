// The Department as the player sees it: how big it is, whose turn it is downtown, where he stands with them, the captains on his own
// ground and what each will take, and whatever is going on now. Everything he can do about any of it is a Choice, and the same list is
// read again when he presses one (cmds.ts), so the page can never offer what the engine would refuse.
import type { ForceSide, Person, Seat, World } from '../types';
import type { CastRow, PersonRef } from '../viewtypes';
import { fmtMonth, yearOf } from '../calendar';
import { P } from '../world';
import { He, he, him, his, nm, numberWord } from '../text';
import { intelOn, ref, sources } from '../view';
import { members } from '../outfits';
import { crackdownOn } from '../crackdown';
import { ownerOf, payFor } from '../seats';
import { patternOf } from '../view2';
import { seatReach } from '../view3';
import {
  answersFor, BREATH, calmUntil, cap, chair, chairSide, dealOf, desks, handles, headcount, holderOf, house9, LADDER, mine, money, needWord, oweLine, pad, placesOn, quirkOf, rungOf, running,
  seatsOf, seePre, short, SIDE, sideCounts, sideOf, soreOf, tooSmall, trustIn, trustWord, WEATHER, type Mine,
} from './kit';
import { RULE } from './precinct';
import { givesFor, type Sub } from './collar';
import { servicesFor, type Pay } from './services';
import { movesOn, styled } from './moves';
import { huntLine, huntOn, huntOpts } from './hunt';
import { chanceOf, named, raceActs, raceOn } from './chair';
import { captainFlag, captainsCalling, cardsOn, type Caller, type Flag } from '../office/calls';

/** One thing the player can do. `subs`: to whom, or which. `pays`: with what. */
export interface Choice { key: string; label: string; hint: string; hours: number; price?: number; odds?: string; block?: string; hard?: boolean; subs?: Sub[]; pays?: Pay[] }
export interface DeskGroup { key: 'terms' | 'give' | 'ask' | 'move' | 'care'; label: string; choices: Choice[] }
export interface DeskView {
  id: number; house: string; area?: string; who?: PersonRef; called: string; side: string; sideKey: ForceSide; quirk: string; home: boolean;
  /** What he is waiting on the player for. */
  flag?: Flag;
  places?: string; rows: { k: string; v: string; tone?: 'blood' | 'law'; tip?: string }[]; trust?: { n: number; word: string; tip?: string }; notes: string[]; groups: DeskGroup[];
  /** The other people in what he is asking. */
  cast?: CastRow[];
  /** What the office can do, for whoever doesn't know. */
  does?: string;
  /** He takes nothing from anybody. */
  clean?: boolean;
  /** Whether he is the player's, or whose he is: the name, and the pattern on the map. */
  yours?: boolean; whose?: { id: number; name: string; pattern: number };
}
export interface ForceView {
  /** Why there is nothing he can do on this page today. */
  shut?: string; left?: string;
  size: { men: string; yours: number; name: string; pad: string };
  chair?: { who: PersonRef; called: string; side?: ForceSide; line: string; since: string };
  sides: { key: ForceSide; name: string; n: number; lives: string }[];
  stand?: { rung: number; rungs: string[]; line: string; calm: string; sore?: string };
  hunt?: { title: string; line: string; since: string; raids: string; choices: Choice[] };
  squad?: string;
  race?: { days: number; line: string; no?: string; men: { id: number; who: PersonRef; called: string; side: string; chance: number; money: string; yours: boolean; choices: Choice[] }[] };
  wants: Caller[];
  ground: DeskView[]; downtown: DeskView[];
  rest: { id: number; house: string; area?: string; who?: PersonRef; side: string }[];
  wall: { when: string; text: string }[];
  log: { when: string; text: string }[];
}

// ---------------------------------------------------------------- what he can do

const HARD = new Set(['hurt', 'kill', 'ruin', 'squeeze', 'shame', 'sell']);

export function termsChoices(w: World, m: Mine, s: Seat, h: Person): Choice[] {
  const out: Choice[] = [], small = tooSmall(m.p, s.kind), d = dealOf(w, s), foe = s.crusade?.against === m.o.id, x = seePre(w, s);
  if (h.houseId === m.p.houseId) return out;
  if (s.kind === 'captain') {
    if (d) out.push({ key: 'terms:drop', label: d.pay ? 'Stop the envelope' : 'Tell him it is off'.replace('him', him(h)), hint: `You save ${d.pay ? `${money(d.pay)} a month` : 'yourself the trouble'}. The telephone stops as well, and ${he(h)} knows which doors are yours.`, hours: 1, hard: true });
    else out.push({ key: 'terms:sit', label: 'Sit down with him'.replace('him', him(h)), hint: 'Hear what he takes, and what he won\'t have on his ground.'.replace('he takes', `${he(h)} takes`).replace('he won', `${he(h)} won`).replace('his ground', `${his(h)} ground`), hours: 2, block: small ?? (foe ? `${He(h)} has made you ${his(h)} business.` : (w.player.cool?.[`fsit:${s.id}`] ?? 0) > w.day ? `You saw ${him(h)} not long ago. Let ${him(h)} miss you.` : undefined) });
    if (!x.beat || !x.sarge || !P(w, x.beat) || !P(w, x.sarge)) out.push({ key: 'terms:beat', label: 'Get to know the men at the house', hint: 'The patrolman on the street, and the sergeant who writes the list. They cost less than a captain, and they know first.', hours: 1 });
  } else {
    const pays = s.payroll[m.o.id], reach = seatReach(m.p, s), n = payFor(w, s);
    if (pays) out.push({ key: 'terms:stop', label: 'Stop the envelope', hint: `You save ${money(pays)} a month, and ${he(h)} notices.`, hours: 1, hard: true });
    else out.push({ key: 'terms:envelope', label: `Offer ${him(h)} an envelope`, hint: `${money(n)} a month, for as long as ${he(h)} takes it.`, hours: 2, block: small ?? reach ?? (sideOf(h) === 'school' ? `${He(h)} would arrest you for asking.` : foe ? `${He(h)} has made you ${his(h)} business.` : short(w, n)) });
  }
  return out;
}
export const giveChoices = (w: World, s: Seat): Choice[] => (s.kind === 'captain' ? givesFor(w, s).map((g) => ({ key: `give:${g.key}`, label: g.label, hint: g.hint, hours: 2, price: g.cost, block: g.block, subs: g.subs })) : []);
export const askChoices = (w: World, cop: Person, tail = ''): Choice[] => servicesFor(w, cop).map((x) => ({ key: `ask:${cop.id}:${x.key}`, label: x.label, hint: `${tail}${x.hint}`, hours: 2, block: x.block, subs: x.subs, pays: x.pays }));
export const moveChoices = (w: World, s: Seat): Choice[] => movesOn(w, s).map((x) => ({ key: `move:${x.key}`, label: x.label, hint: x.hint, hours: x.hours, price: x.cost, odds: x.odds, block: x.block, subs: x.subs, hard: HARD.has(x.key) }));
export const huntChoices = (w: World): Choice[] => huntOpts(w).map((x) => ({ key: `hunt:${x.key}`, label: x.label, hint: x.hint, hours: 2, price: x.cost, block: x.block, subs: x.subs, hard: x.key === 'give' || x.key === 'wear' }));
export const raceChoices = (w: World, id: number): Choice[] => raceActs(w, id).map((x) => ({ key: `race:${id}:${x.key}`, label: x.label, hint: x.hint, hours: x.hours, price: x.cost, odds: x.odds, block: x.block }));

/** The men at the house he has got to know. */
export const houseMen = (w: World, s: Seat): Person[] => { const x = seePre(w, s); return [P(w, x.sarge), P(w, x.beat)].filter((p): p is Person => !!p && p.died === undefined); };

// ---------------------------------------------------------------- one desk

/** A man with a desk has his photograph in the paper. */
const seen = (w: World, p: Person, src: Set<number>): PersonRef => ref(w, p, src, Math.max(1, intelOn(w, p.id, src).level));
/** What is open first, and nothing that a man of his rank would be laughed at for asking. */
const order = (list: Choice[], small?: string): Choice[] => (small ? list.filter((x) => !x.block) : [...list.filter((x) => !x.block), ...list.filter((x) => x.block)]);

function deskView(w: World, m: Mine, s: Seat, src: Set<number>, home: boolean): DeskView {
  const h = holderOf(w, s), d = dealOf(w, s), x = seePre(w, s), own = ownerOf(w, s), kin = !!h && h.houseId === m.p.houseId, side = h ? sideOf(h) : 'friday';
  const base: DeskView = { id: s.id, house: s.kind === 'captain' ? s.title : s.kind === 'commissioner' ? 'Headquarters' : s.title, area: s.area, called: h ? styled(s, h) : 'Nobody', side: cap(SIDE[side].one), sideKey: side, quirk: '', home, rows: [], notes: [], groups: [] };
  if (!h) return { ...base, notes: ['The desk is empty. It will not be for long.'] };
  const yours = placesOn(w, m.o.id, s).length, all = w.venues.filter((v) => v.owner === m.o.id && v.racket && s.hoods.includes(v.hood)), mine9 = all.filter((v) => answersFor(w, m, v)), shut = all.filter((v) => !running(w, v)).length;
  const v: DeskView = { ...base, who: seen(w, h, src), quirk: `${He(h)} ${quirkOf(h)}.` };
  if (s.kind === 'captain' && all.length) v.places = `${cap(numberWord(all.length))} of ${m.top ? 'your' : 'the family\'s'} places${!m.top && mine9.length ? `, ${mine9.length === all.length ? 'all yours' : `${numberWord(mine9.length)} of them yours`}` : ''}${shut ? `, ${numberWord(shut)} padlocked` : yours ? '' : ', none open'}`;
  const pays = s.kind === 'captain' ? d?.pay : s.payroll[m.o.id], theirs = own !== undefined && own !== m.o.id ? w.outfits[own]?.name : undefined;
  if (kin) v.notes.push(`${He(h)} is one of yours.`);
  else if (pays || theirs) v.rows.push({ k: 'Takes', v: pays ? `${money(pays)} a month from you` : `An envelope from ${theirs}`, tone: pays ? undefined : 'blood' });
  v.yours = kin || !!pays || !!d; v.clean = !kin && !pays && !theirs && side === 'school';
  if (!v.yours && theirs) v.whose = { id: own!, name: theirs, pattern: patternOf(w).get(own!) ?? 0 };
  if (d) {
    v.rows.push({ k: `Won't have`, v: d.rules.map((r) => RULE[r].short).join('. ') || 'Anything stupid' });
    if (d.strikes) v.rows.push({ k: 'Holds against you', v: `${cap(numberWord(d.strikes))} ${d.strikes === 1 ? 'thing' : 'things'}. The third is the last`, tone: 'blood' });
  }
  if (s.kind === 'captain') { v.flag = captainFlag(w, m, s, h); if (!v.flag) v.rows.push({ k: 'Wants', v: needWord(x.need, h) }); }
  const debt = oweLine(w, h);
  if (debt) v.notes.push(debt);
  const t = trustIn(w, h, s);
  if (!kin && (d || x.met || pays)) v.trust = { n: Math.round(t), word: `${He(h)} ${trustWord(t, h)}.` };
  if (s.crusade?.against === m.o.id) v.notes.push(`${He(h)} has made you ${his(h)} business: ${s.crusade.why}.`);
  if (x.aim && x.aim.until > w.day && x.aim.at === m.o.id) { const by = x.aim.by !== undefined ? w.outfits[x.aim.by] : undefined; if (x.aim.known && by) v.notes.push(`${cap(by.name)} pay ${him(h)}, and have asked ${him(h)} to look at you.`); }
  if (x.blind && x.blind.for === m.o.id && x.blind.until > w.day) v.notes.push(`You have a night with nobody on the street, to be used before ${fmtMonth(x.blind.until)}.`);
  if ((x.ring ?? 0) > w.day) v.notes.push(`Somebody at the house has promised to ring before the wagons come, until ${fmtMonth(x.ring!)}.`);
  if ((x.shy ?? 0) > w.day) v.notes.push(`${His0(h)} men are going round your doors until ${fmtMonth(x.shy!)}.`);
  if (x.fed?.known && w.day - x.fed.day < 700) { const by = w.outfits[x.fed.by], q = P(w, x.fed.who); if (by && q) v.notes.push(`${cap(by.name)} gave ${him(h)} ${nm(q)}, who was yours.`); }
  // the four things a man can do about a policeman
  const small = kin ? undefined : tooSmall(m.p, s.kind);
  if (small) v.notes.push(small);
  const terms = order(termsChoices(w, m, s, h), small), gives = order(giveChoices(w, s)), asks = order([...askChoices(w, h), ...(s.kind === 'captain' ? houseMen(w, s).flatMap((q) => askChoices(w, q, `${q.role === 'sergeant' ? 'Sergeant' : 'Patrolman'} ${q.last}. `)) : [])], small), moves = order(moveChoices(w, s), small);
  if (terms.length) v.groups.push({ key: 'terms', label: 'Terms', choices: terms });
  if (gives.length && !kin) v.groups.push({ key: 'give', label: 'Give', choices: gives });
  if (asks.length) v.groups.push({ key: 'ask', label: 'Ask', choices: asks });
  if (moves.length && !kin) v.groups.push({ key: 'move', label: 'Against', choices: moves });
  return v;
}
const His0 = (p: Person) => cap(his(p));

// ---------------------------------------------------------------- the page

const ago = (w: World, day: number) => { const n = Math.round((w.day - day) / 30); return n <= 0 ? 'this month' : n === 1 ? 'a month now' : `${numberWord(n)} months now`; };

export function forceView(w: World): ForceView {
  const m = mine(w), p = w.people[w.player.charId], o = p && p.outfitId !== null ? w.outfits[p.outfitId] : undefined, src = sources(w);
  const top = chair(w), boss = top && holderOf(w, top), side = chairSide(w), n = sideCounts(w), race = raceOn(w);
  const v: ForceView = {
    size: { men: headcount(w).toLocaleString('en-US'), yours: o ? members(w, o).length : 0, name: o ? cap(o.name) : 'Your family', pad: money(pad(w)) },
    sides: (Object.keys(SIDE) as ForceSide[]).map((k) => ({ key: k, name: cap(SIDE[k].name), n: n[k], lives: SIDE[k].lives })),
    wants: m ? captainsCalling(w, m) : [], ground: [], downtown: [], rest: [],
    wall: (w.force?.dead ?? []).slice(-6).reverse().map((x) => ({ when: fmtMonth(x.day), text: `${cap(x.rank)} ${x.name}, in ${w.hoods[x.hood]?.name ?? 'the city'}.${x.how ? ` ${x.how}` : ''}` })),
    log: (w.force?.log ?? []).slice(-8).reverse().map((x) => ({ when: fmtMonth(x.day), text: x.text })),
  };
  const restOf = (list: ReturnType<typeof desks>) => list.map((s) => { const q = holderOf(w, s); return { id: s.id, house: s.kind === 'captain' ? cap(house9(s)) : s.title, area: s.area, who: q ? ref(w, q, src) : undefined, side: q ? SIDE[sideOf(q)].one : '' }; });
  if (top && boss) v.chair = { who: seen(w, boss, src), called: `${race ? 'Acting commissioner' : 'Commissioner'} ${boss.last}`, side: race ? undefined : side, line: race ? 'An old man is minding the chair, and has been told not to touch anything.' : WEATHER[side].line, since: String(yearOf(top.since ?? w.day)) };
  if (!m) { v.shut = !p || p.outfitId === null ? 'You need an outfit behind you before the police will bother with you.' : 'You can look at it from in here. You can\'t do anything about it.'; }
  if (!o && p) { const r = rungOf(p.heat ?? 0); v.stand = { rung: r, rungs: LADDER.map((x) => x.label), line: LADDER[r].line, calm: '' }; }
  if (m && !handles(w)) v.left = 'You have left the police to somebody else to answer. Their letters go to him, and you hear about it afterwards.';
  if (m) {
    const heat = m.o.heat ?? 0, r = rungOf(heat), until = calmUntil(w), sore = soreOf(w, m.o.id);
    v.stand = {
      rung: r, rungs: LADDER.map((x) => x.label), line: LADDER[r].line,
      calm: until > w.day ? `They have had their turn at you. You'll be left in peace until about ${fmtMonth(until)}.` : `Nobody has touched you for ${w.force?.breath !== undefined ? 'a season' : 'as long as anybody remembers'}, so somebody might.`,
      sore: sore >= 12 ? sore >= 45 ? 'They haven\'t forgiven you for the men they have buried. It is on every price they give you.' : 'They remember what was done to one of theirs, and it\'s on the bill.' : undefined,
    };
    const h = huntOn(w);
    if (h) v.hunt = { title: `They are looking for whoever killed ${h.name}`, line: huntLine(w, m), since: ago(w, h.since), raids: h.raids ? `${cap(numberWord(h.raids))} ${h.raids === 1 ? 'door has' : 'doors have'} gone in over it, all across the city.` : 'The doors have not started going in yet.', choices: huntChoices(w) };
    const cd = crackdownOn(w, m.o.id);
    if (cd) v.squad = `${cap(cd.name)} has an office and a list, and you are what is on it.`;
    if (race) {
      const men = race.men.map((x) => ({ x, p: P(w, x.id)! })).filter((q) => !!q.p);
      v.race = {
        days: Math.max(0, race.due - w.day), line: `City Hall will choose${race.due - w.day > 45 ? ` by ${fmtMonth(race.due)}` : ' within weeks'}. It listens to money, to the papers, and to whoever is holding the biggest arrest.`,
        men: men.sort((a, b) => chanceOf(race, b.x.id) - chanceOf(race, a.x.id)).map(({ x, p: q }) => {
          const from = Object.keys(x.from).map(Number), others = from.filter((k) => k !== m.o.id).length, yours = race.mine === x.id || !!race.both;
          return { id: x.id, who: seen(w, q, src), called: named(w, x), side: SIDE[x.side].one, chance: Math.round(chanceOf(race, x.id) * 100), yours, money: yours ? others ? `Your money, and ${others === 1 ? 'another family\'s' : `${numberWord(others)} other families'`}` : 'Your money' : others ? `${cap(others === 1 ? 'one family has' : `${numberWord(others)} families have`)} something on ${him(q)}` : `Nobody has put anything on ${him(q)}`, choices: raceChoices(w, x.id) };
        }),
      };
    }
    if (v.race) { const all = v.race.men.flatMap((x) => x.choices), why = all[0]?.block; if (why && all.every((x) => x.block === why)) { v.race.no = why; for (const x of v.race.men) x.choices = []; } }
    const g = cardsOn(w, m), near = new Set(g.map((x) => x.s.id));
    v.ground = g.map((x) => deskView(w, m, x.s, src, x.home));
    for (const k of ['commissioner', 'detectives', 'vice'] as const) { const s = seatsOf(w).find((x) => x.kind === k); if (s && !(k === 'commissioner' && race)) v.downtown.push(deskView(w, m, s, src, false)); }
    v.rest = restOf(desks(w).filter((s) => !near.has(s.id)));
  }
  // whoever has no outfit deals with none of them, and can still see who they are
  else v.rest = restOf(seatsOf(w).filter((s) => s.kind === 'commissioner' || desks(w).includes(s)));
  return v;
}
export { BREATH };
