// What a policeman can be asked for, and how it is paid: with what he owes, with money if he takes money, or on account, which
// means an arrest by a day he will remember. An honest man is not a wall either. He pays his debts, up to a point, and he will
// always act on a word about somebody worse than you.
import type { Outfit, Person, Seat } from '../types';
import { fmtMonth } from '../calendar';
import { has, isAlive, P, remember, skill, type Ctx } from '../world';
import { first, he, He, him, his, nm } from '../text';
import { settleFavour } from '../favours';
import { members } from '../outfits';
import { AGENCY_LABEL, addOutfitHeat, casesAgainst } from '../law';
import { crackdownOn } from '../crackdown';
import { ext } from '../ext';
import { fillSeat, ownerOf, touchHolds, vacate } from '../seats';
import { giveWord, wordOn } from '../talk/word';
import {
  answersFor, cap, chair, chairSide, cost, covers, dealOf, deskById, desks, groundOf, holderOf, house9, lim, mine, money, note, ofHer, owes, placesOn, preOf, seatsOf, seePre,
  short, SIDE, sideOf, soreOf, spend, tooSmall, trustIn, type Mine,
} from './kit';
import { others, whisper, type Sub } from './collar';
import type { CopHook } from '../troubles/services';
import { cool as coolStreets, raidOn } from './precinct';
import { fedOn, hinder } from './feds';

export type PayKey = 'owed' | 'cash' | 'account' | 'free';
export interface Pay { key: PayKey; label: string; block?: string }
export interface Service { key: string; label: string; hint: string; size: number; block?: string; pays: Pay[]; subs?: Sub[] }

export type Post = 'commissioner' | 'captain' | 'vice' | 'detectives' | 'detective' | 'sarge' | 'beat';
/** Where a policeman stands: his office, and the house he works out of. */
export function postOf(w: Ctx['w'], cop: Person): { post: Post; seat?: Seat; desk?: Seat } | undefined {
  const s = seatsOf(w).find((x) => x.holder === cop.id);
  if (s?.kind === 'captain') return { post: 'captain', seat: s, desk: s };
  if (s && (s.kind === 'commissioner' || s.kind === 'vice' || s.kind === 'detectives')) return { post: s.kind, seat: s };
  for (const d of desks(w)) { const x = w.force?.pre[d.id]; if (x?.beat === cop.id) return { post: 'beat', desk: d }; if (x?.sarge === cop.id) return { post: 'sarge', desk: d }; }
  if (cop.role === 'patrolman') return { post: 'beat', desk: deskOfHood(w, cop.hood) };
  if (cop.role === 'sergeant') return { post: 'sarge', desk: deskOfHood(w, cop.hood) };
  if (cop.role === 'detective' || cop.role === 'captain') return { post: 'detective', desk: deskOfHood(w, cop.hood) };
  return undefined;
}
const deskOfHood = (w: Ctx['w'], hood: number) => desks(w).find((s) => s.hoods.includes(hood));

/** What he would want for a thing of this size, in money. */
export const priceOf = (w: Ctx['w'], cop: Person, size: number, s?: Seat): number =>
  cost(w, size * 11 * (has(cop, 'greedy') ? 1.25 : 1) * (1 + soreOf(w, mine(w)?.o.id) / 90) * (1.35 - trustIn(w, cop, s) / 220) * (chairSide(w) === 'school' ? 1.3 : 1));

/** The ways it could be paid. */
export function paysFor(w: Ctx['w'], cop: Person, size: number, s: Seat | undefined, tip = false): Pay[] {
  const out: Pay[] = [], f = owes(w, cop), clean = sideOf(cop) === 'school', m = mine(w);
  if (tip && clean) return [{ key: 'free', label: 'He acts on it, or he does not' }];
  if (f) out.push({ key: 'owed', label: `${He(cop)} owes you for ${f.size === 'small' ? 'something small' : f.size === 'large' ? 'a good turn' : `${his(cop)} life`}`, block: covers(f.size) < size ? `It is worth more than ${he(cop)} owes you.` : clean && size > 26 ? `${He(cop)} pays what ${he(cop)} owes, but not with that.` : undefined });
  if (!clean) {
    const n = priceOf(w, cop, size, s);
    out.push({ key: 'cash', label: money(n), block: short(w, n) });
    const t = trustIn(w, cop, s);
    if (s?.kind === 'captain' && m && m.p.rank !== 'associate') out.push({ key: 'account', label: 'On account: an arrest within four months', block: t < 45 ? `${He(cop)} does not know you well enough for that.` : wordOn(w, m.p.id, 'fp_arrest', { to: cop.id }) ? `You owe ${him(cop)} an arrest already.` : undefined });
  }
  return out;
}

const cooled = (w: Ctx['w'], cop: Person, key: string) => { const d = w.player.cool?.[`fask:${cop.id}:${key}`] ?? 0; return d > w.day ? `${He(cop)} has done that for you lately. Ask again in ${fmtMonth(d)}.` : undefined; };

/** Everything this policeman could do for the player today. */
export function servicesFor(w: Ctx['w'], cop: Person): Service[] {
  const m = mine(w), at = postOf(w, cop);
  if (!m || !at || !isAlive(cop)) return [];
  const { post, seat, desk } = at, small = seat ? tooSmall(m.p, seat.kind) : undefined, foe = seat?.crusade?.against === m.o.id;
  const out: Service[] = [];
  const add = (key: string, size: number, label: string, hint: string, o: { subs?: Sub[]; block?: string; tip?: boolean } = {}) => {
    const block = small ?? (foe ? `${He(cop)} has made you ${his(cop)} business. ${He(cop)} will not hear it.` : undefined) ?? o.block ?? cooled(w, cop, key) ?? (o.subs && !o.subs.length ? 'There is nobody to ask it for.' : undefined);
    out.push({ key, size, label: ofHer(cop, label), hint: ofHer(cop, hint), block: block && ofHer(cop, block), pays: paysFor(w, cop, size, seat, o.tip), subs: o.subs });
  };
  const clean = sideOf(cop) === 'school';
  if (post === 'beat' || post === 'sarge') {
    const x = desk && seePre(w, desk);
    add('ring', post === 'beat' ? 10 : 14, 'Ring you before the wagons come', post === 'beat' ? 'For a year. He does not always know which door, but he knows the night.' : 'For a year. He writes the list, so he knows which door.', { block: (x?.ring ?? 0) > w.day + 60 ? 'He has promised it already.' : clean ? `${He(cop)} says ${he(cop)} would sooner give ${his(cop)} badge back.` : undefined });
    add('ears', 8, 'What is being said at the house', 'Who has been asking about you, who has been paying, and what the captain is short of.');
    if (post === 'sarge') { const cells = cellmates(w, m, desk, 70); if (cells.length) add('free', 16, 'Lose the paper on a man in the cells', 'Only the small ones, and only from this house.', { subs: cells.map(sub) }); }
    return out;
  }
  if (post === 'captain' && desk) {
    const rs = others(w, desk, m);
    if (rs.length) add('raid', 34, 'Put his men through somebody else\'s door', clean ? 'He will not do it for you. He might do it because it is true.' : 'This week, and nobody asks him why.', { subs: rs.map((o) => ({ key: String(o.id), label: cap(o.name) })), tip: true });
    add('blind', 26, 'One night with nobody on the street', 'You choose the night, within two months. If a job calls the police, they will be a long time finding their hats.', { block: seePre(w, desk).blind ? 'He has promised you a night already, and is waiting for you to use it.' : clean ? 'He does not have nights like that.' : undefined });
    const cells = cellmates(w, m);
    if (cells.length) add('free', 24, 'Let one of your men go', 'The arresting officer turns out to have been mistaken.', { subs: cells.map(sub) });
    add('quiet', 18, 'Let the neighbourhood cool', 'He walks his men round the other way for a month, and the complaints go in the wrong drawer. Heat in his precinct falls by half.');
    const ps = placesOn(w, m.o.id, desk).filter((v) => answersFor(w, m, v) && !(v.guardUntil && v.guardUntil > w.day));
    if (ps.length) add('guard', 16, 'A policeman outside one of your places', 'Three months of a man in uniform yawning on the step. Nobody comes to break it up.', { subs: ps.slice(0, 5).map((v) => ({ key: String(v.id), label: cap(v.name) })) });
  }
  if (post === 'vice') {
    const rs = Object.values(w.outfits).filter((o) => !o.dissolved && o.id !== m.o.id && w.venues.some((v) => v.owner === o.id && (v.racket === 'gambling' || v.racket === 'numbers' || v.racket === 'narcotics'))).sort((a, b) => (m.o.grudges?.[b.id] ?? 0) - (m.o.grudges?.[a.id] ?? 0) || a.id - b.id).slice(0, 5);
    add('raid', 40, 'Send the squad to somebody\'s card room', 'Anywhere in the city. They like a long drive.', { subs: rs.map((o) => ({ key: String(o.id), label: cap(o.name) })), tip: true });
  }
  if (post === 'detectives' || post === 'detective' || post === 'captain') {
    const paper = casesAgainst(w, m.o.id).filter((v) => v.agency === 'police' && v.knownBy.includes(m.o.id) && v.evidence.some((e) => !e.lost));
    if (paper.length) add('file', post === 'detectives' ? 40 : 46, 'Lose something out of a file', 'The case the Detective Bureau has on your people. A page, a photograph, a witness\'s address.', { block: clean ? 'He would arrest you for asking.' : undefined });
    const hid = hidden(w, m);
    if (hid.length) add('find', 28, 'Find a man who does not want to be found', 'He has nine hundred men and a telephone. You have a photograph.', { subs: hid.map(sub) });
  }
  // for a federal man they'll put themselves out: it's next to nothing, and they'd half do it for the pleasure (feds.ts)
  if (fedOn(w, m.o)) add('feds', post === 'captain' ? 9 : 13, 'Get in the federal men\'s way', 'They\'ve got an office over the post office, and no manners. It\'d be a pleasure, so it\'s cheap.', { block: clean ? `${He(cop)} doesn't like them either, but ${he(cop)} won't do that.` : undefined });
  if (post === 'commissioner') {
    const cd = crackdownOn(w, m.o.id);
    if (cd) add('calloff', cd.level === 'federal' ? 80 : 55, 'Starve the squad that is on you', cd.level === 'federal' ? 'It is not his squad. He can lose their telephone messages.' : 'He sends its detectives back to their precincts, two at a time, for reasons of economy.', { block: clean ? 'He gave them the office himself.' : undefined });
    const ds = groundOf(w, m).map((g) => g.s).filter((s) => { const h = holderOf(w, s); return h && h.houseId !== w.player.houseId; }).slice(0, 5);
    if (ds.length) add('transfer', 40, 'Move a captain somewhere with more fresh air', 'Whoever comes next will have heard why there was a vacancy.', { subs: ds.map((s) => ({ key: String(s.id), label: `Captain ${holderOf(w, s)!.last}, ${house9(s)}` })) });
  }
  add('ears', 14, 'What is being said downtown', 'Who has been asking about you, and who has been paying.');
  return out;
}
const sub = (p: Person): Sub => ({ key: String(p.id), label: nm(p) });

/** The player's men in a city cell for something small. */
function cellmates(w: Ctx['w'], m: Mine, desk?: Seat, most = 400): Person[] {
  return members(w, m.o).filter((q) => q.id !== m.p.id && !q.inside && q.prisonUntil !== undefined && q.prisonUntil > w.day + 3 && q.prisonUntil - w.day <= most && (!desk || desk.hoods.includes(q.hood)))
    .sort((a, b) => b.prisonUntil! - a.prisonUntil!).slice(0, 5);
}
/** Men of a house the player is at war with, or who have sworn to kill him, and have gone to ground. */
function hidden(w: Ctx['w'], m: Mine): Person[] {
  const foes = new Set(w.wars.filter((x) => !x.ended && (x.a === m.o.id || x.b === m.o.id)).map((x) => (x.a === m.o.id ? x.b : x.a)));
  const out: Person[] = [];
  for (const id of w.idx?.full ?? []) { const q = w.people[id]; if (q.hiding !== undefined && q.hiding > w.day && q.outfitId !== null && (foes.has(q.outfitId) || q.vendetta?.target === m.p.id)) out.push(q); if (out.length > 5) break; }
  return out;
}

/** Settle the bill. Returns why not. */
function settle(c: Ctx, m: Mine, cop: Person, sv: Service, pay: PayKey, seat?: Seat): string | undefined {
  const { w } = c, p = sv.pays.find((x) => x.key === pay) ?? sv.pays[0];
  if (!p) return `${first(cop)} has nothing to gain by it.`;
  if (p.block) return p.block;
  if (p.key === 'cash') { const n = priceOf(w, cop, sv.size, seat); spend(w, n, `${nm(cop)}, for a service`); cop.wealth += n; }
  else if (p.key === 'owed') { const f = owes(w, cop); if (!f) return `${first(cop)} owes you nothing.`; settleFavour(c, f, true, cop, m.p, USED[sv.key]); }
  else if (p.key === 'account') giveWord(c, { by: m.p.id, to: cop.id, what: 'fp_arrest', days: 122, ref: seat?.id });
  return undefined;
}

/** The most useful thing a policeman could tell him that he does not know. */
export function hears(c: Ctx, m: Mine, cop: Person, desk?: Seat): string {
  const { w } = c, quiet = casesAgainst(w, m.o.id).find((v) => !v.knownBy.includes(m.o.id));
  if (quiet) {
    quiet.knownBy.push(m.o.id);
    const lead = P(w, quiet.lead);
    return `${AGENCY_LABEL[quiet.agency].charAt(0).toUpperCase() + AGENCY_LABEL[quiet.agency].slice(1)} ${quiet.agency === 'tax' ? 'have' : 'has'} opened a file on ${m.o.name}. ${lead ? `${nm(lead)} is carrying it around under ${his(lead)} arm.` : ''} It has ${quiet.evidence.filter((e) => !e.lost).length || 'nothing'} in it so far${quiet.evidence.length ? ' that anybody could read out in court' : ''}.`;
  }
  const near = desk ? [desk] : groundOf(w, m).map((g) => g.s);
  for (const s of near) {
    const x = w.force?.pre[s.id], h = holderOf(w, s);
    if (!x || !h || x.who !== h.id) continue;
    if (x.aim && x.aim.at === m.o.id && x.aim.by !== undefined && !x.aim.known) { x.aim.known = true; const by = w.outfits[x.aim.by]; if (by) return `Captain ${h.last} of ${house9(s)} has been asked to look at you, by somebody who pays ${him(h)}. It is ${by.name}.`; }
    if (x.fed && !x.fed.known && w.day - x.fed.day < 900) { x.fed.known = true; const by = w.outfits[x.fed.by], q = P(w, x.fed.who); if (by && q) return `It was ${by.name} who gave ${nm(q)} to ${house9(s)}. They telephoned from a drugstore and asked for the captain by ${his(h)} first name.`; }
  }
  for (const s of near) {
    const h = holderOf(w, s), own = ownerOf(w, s), o = own !== undefined ? w.outfits[own] : undefined, x = seePre(w, s);
    if (!h) continue;
    if (o && o.id !== m.o.id) return `Captain ${h.last} of ${house9(s)} gets an envelope from ${o.name} every month, and thinks nobody knows. ${x.need >= 55 ? `${He(h)} is short of an arrest, too. It will not be one of theirs.` : ''}`.trim();
    if (x.need >= 58) return `Captain ${h.last} is short of an arrest, and downtown has noticed. ${He(h)} would be very fond of anybody who brought ${him(h)} one.`;
  }
  const r = w.force?.race;
  if (r && r.men[0]) { const a = P(w, r.men.slice().sort((p, q) => q.push - p.push)[0].id); if (a) return `The money at the house is on ${nm(a)} for the chair. It is mostly sergeants' money, but they are seldom wrong.`; }
  const side = chairSide(w);
  return `Nobody is asking about you. ${cap(SIDE[side].name)} have the chair, and the men at the house are talking about ${side === 'front' ? 'their numbers' : side === 'school' ? 'who will be moved next' : 'a boat'}.`;
}

/** Ask for it. */
export function ask(c: Ctx, cop: Person, key: string, pay: PayKey, arg?: string): string {
  const { w, rng } = c, m = mine(w), at = postOf(w, cop);
  if (!m || !at) return 'Not now.';
  const sv = servicesFor(w, cop).find((x) => x.key === key);
  if (!sv) return `That is not something ${first(cop)} could do.`;
  if (sv.block) return sv.block;
  if (sv.subs && arg !== undefined && !sv.subs.some((x) => x.key === arg)) return 'Not that one.';
  const target = arg ?? sv.subs?.[0]?.key;
  const no = settle(c, m, cop, sv, pay, at.seat);
  if (no) return no;
  rests(w, cop, key); if (USED[key]) ext.leaned(c, cop.id, 40, `${USED[key].charAt(0).toUpperCase()}${USED[key].slice(1)}`);
  return perform(c, m, cop, key, target, pay);
}

/** Days before he would do the same again. */
const AGAIN: Record<string, number> = { raid: 110, blind: 90, free: 30, quiet: 150, guard: 90, ears: 60, ring: 20, file: 150, find: 45, calloff: 120, transfer: 400, feds: 75 };
const rests = (w: Ctx['w'], cop: Person, key: string) => { (w.player.cool ??= {})[`fask:${cop.id}:${key}`] = w.day + (AGAIN[key] ?? 60); };
/** What he did for it, as the book of debts puts it. */
const USED: Record<string, string> = {
  ring: 'promised to ring before the wagons came', ears: 'passed on what was being said at headquarters', free: 'lost the paper on a man in the cells', raid: 'took his men through somebody else\'s door',
  blind: 'promised a night with nobody on the street', quiet: 'let the neighbourhood cool', guard: 'left a policeman on a step', file: 'lost a page out of a file', find: 'found a man who didn\'t want to be found',
  feds: 'got in the federal men\'s way', calloff: 'starved a squad', transfer: 'had a captain moved',
};
/** The same list for the favour book and for his own page (bound in index.ts, read by troubles/services.ts): what he'd do to be quits.
 *  Where there is a choice of man or place it is the first, by name; the Department page asks which. */
export const quits: CopHook = {
  keys: Object.keys(USED),
  list: (w, cop) => servicesFor(w, cop).flatMap((s) => {
    const owed = s.pays.find((x) => x.key === 'owed'), one = s.subs?.[0];
    return owed ? [{ key: s.key, label: one ? `${s.label}: ${one.label}` : s.label, hint: s.hint, block: s.block ?? owed.block, used: USED[s.key] }] : [];
  }),
  run: (c, cop, key) => {
    const m = mine(c.w), s = servicesFor(c.w, cop).find((x) => x.key === key);
    if (!m || !s) return 'Not now.';
    rests(c.w, cop, key);
    return perform(c, m, cop, key, s.subs?.[0]?.key);
  },
};

/** Do it, paid for already. */
export function perform(c: Ctx, m: Mine, cop: Person, key: string, arg: string | undefined, pay: PayKey = 'owed'): string {
  const { w, rng } = c, at = postOf(w, cop), desk = at?.desk, who = at?.post === 'captain' ? `Captain ${cop.last}` : nm(cop);
  if (key === 'ring' && desk) {
    preOf(w, desk).ring = w.day + 365;
    remember(w, cop.id, m.p.id, { kind: 'esteem', act: 'did_business', w: 5 });
    return rng.pick([`${who} says ${he(cop)} will ring twice and hang up. If it rings three times it's ${his(cop)} mother, who has the same idea about telephones.`, `${who} won't write anything down. ${He(cop)} will come in for a pack of cigarettes, and if ${he(cop)} pays for them, get everybody out.`]);
  }
  if (key === 'ears') return hears(c, m, cop, desk);
  if (key === 'free') {
    const q = P(w, Number(arg));
    if (!q || !isAlive(q) || !q.prisonUntil || q.inside) return 'He is out already.';
    q.prisonUntil = w.day;
    remember(w, q.id, m.p.id, { kind: 'debt', act: 'got_me_out', w: 14 });
    return rng.pick([`The paper on ${nm(q)} was put down on a radiator, and when it was picked up again it was a different paper. ${first(q)} was home for supper.`, `The arresting officer looked at ${nm(q)} for a long time and said it was a different fellow, with a different nose. ${first(q)} walked out past the desk and asked for his belt back.`]);
  }
  if (key === 'raid') {
    const r = w.outfits[Number(arg)];
    if (!r || r.dissolved) return 'They are out of business already.';
    const mine9 = w.venues.filter((v) => v.owner === r.id && v.racket && !(v.closedUntil && v.closedUntil > w.day) && (at?.post === 'vice' ? v.racket === 'gambling' || v.racket === 'numbers' || v.racket === 'narcotics' : desk?.hoods.includes(v.hood))).sort((a, b) => b.tier - a.tier || a.id - b.id);
    if (!mine9.length) return `${r.name} had nothing open by the time they got there.`;
    if (pay === 'free' && !rng.chance(lim(0.4 + (r.heat ?? 0) / 120 + skill(m.p, 'presence') / 60 - (m.o.heat ?? 0) / 200, 0.2, 0.9))) return `${who} listened, and wrote it down, and asked how you came to know so much about it. Then ${he(cop)} did nothing at all.`;
    const home = desk ?? desks(w).find((s) => s.hoods.includes(mine9[0].hood))!;
    const b = raidOn(c, home, r, mine9.filter((v) => home.hoods.includes(v.hood)).slice(0, 2), { arrest: 0.7, days: [45, 110] });
    whisper(w, 6);
    if (rng.chance(0.14)) { (r.grudges ??= {})[m.o.id] = (r.grudges[m.o.id] ?? 0) + 18; note(w, `${cap(r.name)} have worked out who asked for the raid on ${b.places[0].name}.`, home.id); return `${b.text} ${cap(r.name)} have friends at ${house9(home)} as well, and they know who asked for it.`; }
    return b.text;
  }
  if (key === 'blind' && desk) { preOf(w, desk).blind = { for: m.o.id, until: w.day + 62 }; return `${who} says there is a night coming when every man ${he(cop)} has will be looking for a lost child in Tottenville. ${He(cop)} says to pick one before ${fmtMonth(w.day + 62)}.`; }
  if (key === 'quiet' && desk) { coolStreets(c, desk, 0.5); addOutfitHeat(m.o, -2); preOf(w, desk).need = lim(preOf(w, desk).need + 4); return `${who} put four of ${his(cop)} loudest men on school crossings. The complaints about ${w.hoods[desk.hoods[0]].name} are going into a drawer with a broken handle.`; }
  if (key === 'guard') { const v = w.venues.find((q) => q.id === Number(arg)); if (!v) return 'That place is gone.'; v.guardUntil = Math.max(v.guardUntil ?? 0, w.day + 92); return `There is a policeman outside ${v.name} from noon to midnight. He has found a chair. Two men in a grey car came round on Friday, looked at him, and went for a drive in the country.`; }
  if (key === 'find') {
    const q = P(w, Number(arg));
    if (!q || !isAlive(q)) return 'He has been found already, by somebody else.';
    q.hiding = undefined;
    return `${who} had it in nine days. ${nm(q)} is in a rooming house on ${rng.pick(w.hoods[q.hood] ? ['the third floor back', 'the second floor, over a laundry', 'the top floor, with the blinds down'] : ['the third floor'])}, sending out for sandwiches. ${He(q)} tips badly, which is how they found ${him(q)}.`.replace('He tips', `${He(q)} tips`);
  }
  if (key === 'file') {
    const v = casesAgainst(w, m.o.id).find((x) => x.agency === 'police' && x.evidence.some((e) => !e.lost));
    if (!v) return 'There was nothing left in the file worth losing.';
    const ev = v.evidence.filter((e) => !e.lost).sort((a, b) => b.w - a.w).slice(0, rng.int(1, 3));
    for (const e of ev) { e.lost = true; e.what += ' (it was not in the file when they looked)'; }
    if (rng.chance(0.12)) { addOutfitHeat(m.o, 5); return `${who} took ${ev.length === 1 ? 'a page' : `${ev.length} pages`} out of the file, and somebody noticed the gap. They don't know whose hand it was. They know whose file it was.`; }
    return `${who} carried the file from one floor to another, and it weighed less when it got there. ${cap(ev[0].what.replace(/ \(it was not.*$/, ''))} is not in it any more.`;
  }
  if (key === 'feds') return hinder(c, m, cop, who);
  if (key === 'calloff') {
    const cd = crackdownOn(w, m.o.id);
    if (!cd) return 'The squad had packed up already.';
    cd.will = lim(cd.will - (cd.level === 'federal' ? 9 : 24));
    return cd.level === 'federal' ? `${cap(cd.name)} asked the Department for forty men and was sent eleven, two of them on crutches. The federal people wrote a letter about it.` : `Six of the detectives on ${cd.name} went back to their precincts on Monday, for reasons of economy. The ones who are left have been told to share a car.`;
  }
  if (key === 'transfer') {
    const s = deskById(w, arg), old = s && holderOf(w, s);
    if (!s || !old) return 'There is nobody at that desk to move.';
    vacate(c, s, 'rotated');
    fillSeat(c, s, 'appointed', true);
    touchHolds();
    const now = holderOf(w, s);
    return `Captain ${old.last} has been given the harbour launch, which leaks. ${cap(house9(s))} has ${now ? `a Captain ${now.last}` : 'a new man'} now, who has already asked the sergeant who had it done.`;
  }
  return 'He said he would see what he could do.';
}

/** For the page: is this man's precinct on terms with the player? */
export const onTerms = (w: Ctx['w'], cop: Person): boolean => { const at = postOf(w, cop); return !!at?.desk && at.post === 'captain' && !!dealOf(w, at.desk); };
export const chairMan = (w: Ctx['w']): Person | undefined => { const s = chair(w); return s && holderOf(w, s); };
export type { Outfit };
