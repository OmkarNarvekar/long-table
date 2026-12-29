// A dead policeman. The Department has buried men before and knows how it goes: white gloves, a few thousand of them walking,
// a widow with a flag she doesn't know how to hold. After that every door in the city that belongs to anybody is kicked in
// until some house gives up some man. It can't be won, and nobody is asked to win it. It can be ended, by about eight roads,
// and there's a toll on each of them. It ends by itself in eight months, because they have other work, and they keep his name.
import { counsel } from '../somebody';
import type { ForceHunt, Outfit, Person } from '../types';
import { YEAR, yearOf } from '../calendar';
import { chron, closeKin, has, isAlive, isInside, isJailed, P, remember, skill, type Ctx } from '../world';
import { first, He, he, him, his, nm, numberWord, theirs } from '../text';
import { raise } from '../events';
import { die } from '../life';
import { jail } from '../prison';
import { liveOutfits } from '../family';
import { members } from '../outfits';
import { outfitStrength } from '../family';
import { atWar } from '../ops';
import { grantFavour } from '../favours';
import { addEvidence, addHeat, addOutfitHeat, addOutrage, casesAgainst, openCase } from '../law';
import { activeCrackdowns, crackdownOn, startCrackdown } from '../crackdown';
import { pressCover } from '../seats';
import { brew } from '../brew';
import {
  addSore, answersFor, cap, chairSide, cost, dealOf, deskAt, desks, forceOf, groundOf, holderOf, lim, me, mine, money, note, paper, placesOn, preOf, running, short, spend,
  struck, trustIn, type Mine,
} from './kit';
import { doors, known, officer, raidOn, visit } from './precinct';
import { whisper, type Sub } from './collar';

export const RANK_NAME: Record<string, string> = { patrolman: 'Patrolman', sergeant: 'Sergeant', detective: 'Detective', captain: 'Captain', official: 'Commissioner' };
/** The offices and jobs a manhunt is for. Anybody else in public life is the prosecutor's business (law.ts). */
export const POLICEMEN = new Set(['patrolman', 'sergeant', 'detective', 'captain']);
/** The longest one lasts, in months. */
const LONG = 8;

export const huntOn = (w: Ctx['w']): ForceHunt | undefined => (w.force?.hunt && !w.force.hunt.ended ? w.force.hunt : undefined);
const eye = (h: ForceHunt, oid: number, n: number) => { h.eyes[oid] = lim((h.eyes[oid] ?? 0) + n); };
const byOf = (w: Ctx['w'], h: ForceHunt) => P(w, h.by);
export const theFallen = (h: ForceHunt) => `${h.what} ${h.name}`;
const lastName = (h: ForceHunt) => h.name.split(' ').slice(-1)[0];

// ---------------------------------------------------------------- it happens

export interface Fallen { hood: number; outfit: number | null; by?: Person; cop?: Person; seen?: boolean; place?: string }
/** A policeman is dead. Whoever killed him, everybody pays. If he is not a person yet he becomes one here, because he has to be buried. */
export function copKilled(c: Ctx, o: Fallen): ForceHunt | undefined {
  const { w, rng } = c, f = forceOf(w), s = deskAt(w, o.hood);
  let cop = o.cop;
  if (!cop) {
    if (!s) return undefined;
    // one time in four it is the man everybody on the block knew
    const x = preOf(w, s), local = P(w, x.beat);
    cop = local && isAlive(local) && local.role === 'patrolman' && rng.chance(0.25) ? local : officer(c, s, 'patrolman');
    die(c, cop, 'shot', o.by?.id, { place: o.place });
    if (o.by) o.by.kills++;
  }
  const what = RANK_NAME[cop.role] ?? 'Patrolman', name = `${cop.first} ${cop.last}`;
  w.metrics.copsKilled++;
  f.dead.push({ day: w.day, name, rank: what, hood: o.hood, outfit: o.outfit, by: o.by?.id });
  if (f.dead.length > 60) f.dead.shift();
  addSore(w, o.outfit, 30);
  addOutrage(w, 14, o.outfit);
  if (o.by) addHeat(o.by, 20);
  // a squad already has this outfit: it is the squad's dead man, and they need no other reason (crackdown.ts)
  if (o.outfit !== null && crackdownOn(w, o.outfit)) return undefined;
  const old = huntOn(w);
  if (old) {
    if (o.outfit !== null) eye(old, o.outfit, 30);
    old.turns = Math.max(0, old.turns - 2);
    paper(w, `${what} ${name} was killed in ${w.hoods[o.hood].name}, with ${theFallen(old)} not ${rng.pick(['a season', 'long'])} in the ground. The Department has stopped sending men home at the end of their shifts.`, [cop], 4, true, `Second officer slain`, 'hunt');
    return old;
  }
  const eyes: Record<number, number> = {};
  for (const x of liveOutfits(w)) eyes[x.id] = lim(6 + (x.heat ?? 0) / 8 + (s ? Math.min(16, placesOn(w, x.id, s).length * 4) : 0) + (f.sore[x.id] ?? 0) / 6);
  if (o.outfit !== null) eyes[o.outfit] = lim((eyes[o.outfit] ?? 0) + (o.seen ? 45 : 16));
  const h: ForceHunt = {
    id: w.nextId++, since: w.day, hood: o.hood, dead: cop.id, name, what, by: o.by?.id, outfit: o.outfit, eyes, raids: 0, turns: 0,
    dirty: has(cop, 'crooked') || (!has(cop, 'honest') && rng.chance(0.25)) || undefined, kids: cop.children.length || rng.int(0, 4), took: [],
  };
  f.hunt = h;
  const m = mine(w), did = o.by;
  if (m && did && (did.id === m.p.id || (did.outfitId === m.o.id && (m.top || did.capo === m.p.id || did.pledge?.to === m.p.id || did.houseId === m.p.houseId)))) h.known = true;
  const place = w.hoods[o.hood].name;
  paper(w, rng.pick([
    `${what} ${name} was shot dead ${o.place ?? `on ${pickStreet(c, o.hood)}`} in ${place}. ${h.kids ? `He leaves ${h.kids === 1 ? 'a child' : `${numberWord(h.kids)} children`}.` : 'He was to have been married in the spring.'} By midnight there were policemen on that block who don't work in that borough.`,
    `They found ${what} ${name} ${o.place ?? `in a doorway on ${pickStreet(c, o.hood)}`}, in ${place}, with his flashlight still lit. The commissioner told the newspapers there'd be no sleep in this city until somebody answered for it. He meant other people's.`,
  ]).replace(/\bHe leaves\b/, `${He(cop)} leaves`).replace(/\bHe was to have\b/, `${He(cop)} was to have`).replace(/\bwith his flashlight still lit\b/, what === 'Captain' || what === 'Commissioner' ? `with ${his(cop)} gloves on` : what === 'Detective' ? `with ${his(cop)} notebook out` : `with ${his(cop)} flashlight still lit`), [cop], 5, true, `${what} slain in ${place}`, 'hunt');
  if (m) raise(c, 'fp_hunt', { id: h.id, n: 1 });
  return h;
}
function pickStreet(c: Ctx, hood: number): string { const vs = c.w.venues.filter((v) => v.hood === hood); return vs.length ? c.rng.pick(vs).street : 'a corner by the river'; }

// ---------------------------------------------------------------- how it ends

const GAVE = ['the back steps of the precinct', 'a parked car with the keys in it', 'the bench outside the sergeant\'s office'];
/** What becomes of the man they wanted. */
function answerFor(c: Ctx, q: Person, h: ForceHunt, alive = 0.8) {
  const { w, rng } = c;
  if (!isAlive(q)) return '';
  if (isJailed(w, q) || q.id === w.player.charId || rng.chance(alive)) {
    if (q.id === w.player.charId) return '';
    q.away = undefined;
    jail(c, q, rng.int(18, 32), `the murder of ${theFallen(h)}`);
    w.metrics.arrests++;
    return ` ${He(q)} got ${q.prisonUntil ? numberWord(Math.round((q.prisonUntil - w.day) / 365.25)) : 'thirty'} years.`;
  }
  die(c, q, 'shot by the police', undefined, { place: 'in the back of a police car' });
  return ` ${He(q)} never got to the precinct. The report says ${he(q)} reached for something, and that ${his(q)} hands were cuffed at the time isn't in it.`;
}

/** The house that hid him is not forgiven: the one road out of a manhunt that leads to a squad. The player's house has word of it first (brew.ts). */
function squadFor(c: Ctx, o: Outfit, why: string) {
  const { w } = c;
  if (w.brew || members(w, o).length < 4 || activeCrackdowns(w).length >= (yearOf(w.day) < 1935 ? 1 : 2)) return;
  if ((w.crackdowns ?? []).some((x) => x.target === o.id && w.day - (x.ended ?? w.day) < 4 * YEAR)) return;
  if (!brew(c, o, 'city', why)) startCrackdown(c, o, 'city', why);
}

/** It is over. What it leaves behind depends on who ended it and how. */
export function endHunt(c: Ctx, how: NonNullable<ForceHunt['how']>, to?: number, say = true): string {
  const { w, rng } = c, f = forceOf(w), h = huntOn(w), m = mine(w);
  if (!h) return '';
  h.ended = w.day; h.how = how; h.to = to;
  f.past = [h, ...(f.past ?? [])].slice(0, 12);
  f.hunt = undefined;
  const q = byOf(w, h), o = h.outfit !== null ? w.outfits[h.outfit] : undefined, who = to !== undefined ? w.outfits[to] : undefined;
  const wall = f.dead.find((x) => x.name === h.name && x.day >= h.since - 1);
  if (wall) wall.how = how;
  let text = '';
  const fate = (how === 'given' || how === 'found') && q ? answerFor(c, q, h, how === 'given' ? 0.75 : 0.6) : '';
  if (how === 'given') { if (o) { f.sore[o.id] = (f.sore[o.id] ?? 0) * 0.4; addOutfitHeat(o, 4); } text = `${q ? nm(q) : 'A man'} was left on ${rng.pick(GAVE)} with ${q ? his(q) : 'his'} name pinned to ${q ? his(q) : 'his'} coat.${fate} The raids stopped the same night, all over the city, like a tap being turned off.`; }
  if (how === 'found') { if (o) { addSore(w, o.id, 12); addOutfitHeat(o, 14); if (rng.chance(0.4)) squadFor(c, o, `${theFallen(h)}, and the house that hid the man who did it`); } text = `They found ${q ? nm(q) : 'him'} ${rng.pick(['in a rooming house by the ferry', 'at his sister\'s, under the sink', 'asleep in a cinema', 'on a train that hadn\'t left yet'])}.${fate} ${o ? `${cap(o.name)} will be paying for ${theFallen(h)} for some time.` : ''}`.replace('his sister', `${q ? his(q) : 'his'} sister`); }
  if (how === 'stand_in') { if (o) f.sore[o.id] = (f.sore[o.id] ?? 0) * 0.7; text = `A man named ${rng.pick(['Dugan', 'Pratt', 'Lonergan', 'Weems', 'Kubiak'])}, with a cough and four daughters, walked into the precinct and said it was him. He had the street right and the coat wrong. They took the confession anyway. It was a long time since anybody had been home for dinner.`; }
  if (how === 'dirt') text = `Nobody at headquarters wants to talk about ${theFallen(h)} any more. The paper printed the name of his boat. The raids got shorter, and then there was a week with none in it.`;
  if (how === 'dead') { if (o) addOutfitHeat(o, 4); text = `${q ? nm(q) : 'The man they wanted'} is dead, and they can't do any more to him than that. A detective went to the funeral to be sure. ${theFallen(h)}'s file was tied up with string.`.replace('to him', `to ${q ? him(q) : 'him'}`); }
  if (how === 'cold') {
    text = `It's eight months. ${theFallen(h)} has a brass plate on the wall at headquarters with his name on it and no other name. They've gone back to stealing apples. Nobody has forgotten it, they say, and they say it to you.`;
    for (const k of Object.keys(h.eyes)) { const x = w.outfits[Number(k)]; if (x && !x.dissolved && h.eyes[Number(k)] >= 45) { addSore(w, x.id, 10); addOutfitHeat(x, h.eyes[Number(k)] >= 65 ? 16 : 7); } }
    // they never proved it, and they know
    if (o && h.eyes[o.id] >= 70) squadFor(c, o, `${theFallen(h)}, whom nobody has answered for`);
  }
  if (how === 'worn' && who) {
    const man = members(w, who).filter((x) => (x.rank === 'associate' || x.rank === 'soldier') && !isInside(w, x) && x.id !== w.player.charId).sort((a, b) => (b.heat ?? 0) - (a.heat ?? 0))[0];
    if (man) { jail(c, man, rng.int(15, 25), `the murder of ${theFallen(h)}`); w.metrics.arrests++; }
    addSore(w, who.id, 22); addOutfitHeat(who, 16);
    text = `They have their man. ${man ? `${nm(man)} of ${who.name} was in bed with a cold the night ${theFallen(h)} died, and has eleven people who'll say so, all of them related to ${him(man)}.` : `It was somebody from ${who.name}, they've decided.`} The gun was in a flowerpot on the fire escape. It's a good clean gun. Nobody's asked why.`;
  }
  if (how === 'named') {
    const you = me(w);
    if (o && q) {
      const inv = casesAgainst(w, o.id).find((v) => v.agency === 'police' || v.agency === 'da') ?? openCase(c, 'police', o, `the killing of ${theFallen(h)}`);
      if (inv) { if (!inv.targets.includes(q.id)) inv.targets = [q.id, ...inv.targets].slice(0, 7); addEvidence(inv, 'witness', q.id, rng.int(11, 16), w.day, `a man who puts ${q.id === you?.id ? 'you' : nm(q)} in the doorway`, undefined, true); if (you?.outfitId === o.id && !inv.knownBy.includes(o.id)) inv.knownBy.push(o.id); }
      addOutfitHeat(o, 12); addHeat(q, 30);
    }
    text = `The raids have stopped. They don't need them. ${q?.id === you?.id ? 'Your name' : q ? `${nm(q)}'s name` : 'A name'} is on a sheet of paper in the prosecutor's tray, with one witness clipped to it, and from here on it's lawyers.`;
  }
  text = fix(w, h, text);
  if (say) paper(w, text, [q], 4, true, how === 'cold' ? undefined : how === 'dirt' ? 'What the patrolman owned' : 'Arrest in police killing', 'hunt');
  note(w, `${cap(theFallen(h))}: ${HOW[how]}.`);
  if (m && say) raise(c, 'fp_hunt_end', { text });
  return text;
}
const HOW: Record<NonNullable<ForceHunt['how']>, string> = {
  given: 'the man was handed over, and it stopped', found: 'they found the man themselves', stand_in: 'somebody confessed to it, and they let him', dirt: 'the papers printed what he was, and it died down',
  cold: 'nobody was ever charged', named: 'it went to the prosecutor with a name on it', dead: 'the man who did it is dead', worn: 'the wrong man went down for it',
};
export const howEnded = (h: ForceHunt) => (h.how ? HOW[h.how] : 'still open');
/** The dead man may have been a woman, after 1975. */
function fix(w: Ctx['w'], h: ForceHunt, t: string): string { const d = P(w, h.dead); return d && d.sex === 'f' ? t.replace(/the name of his boat/, 'the name of her boat').replace(/with his name on it/, 'with her name on it') : t; }

// ---------------------------------------------------------------- the roads out

export interface HuntOpt { key: string; label: string; hint: string; block?: string; cost?: number; subs?: Sub[] }
const tried = (h: ForceHunt, k: string) => (h.took ?? []).includes(k);
const mark = (h: ForceHunt, k: string) => { (h.took ??= []).push(k); };
/** Did his own side do it, as far as he knows? */
export const ours = (h: ForceHunt, m: Mine) => !!h.known && h.outfit === m.o.id;
/** May he decide about this man? */
const hisToGive = (m: Mine, q: Person) => q.outfitId !== m.o.id || m.top || q.capo === m.p.id || q.pledge?.to === m.p.id;

/** What the player can do about it today. The first five are the ones a letter offers. */
export function huntOpts(w: Ctx['w']): HuntOpt[] {
  const h = huntOn(w), m = mine(w);
  if (!h || !m) return [];
  const out: HuntOpt[] = [], q = byOf(w, h), me1 = q?.id === m.p.id, o = h.outfit !== null ? w.outfits[h.outfit] : undefined;
  const loose = q && isAlive(q) && !isJailed(w, q);
  if (h.known && loose && !me1 && hisToGive(m, q)) {
    if (o?.id === m.o.id) out.push({ key: 'give', label: `Give them ${nm(q)}`, hint: `It stops tonight, everywhere. ${He(q)} gets thirty years, and your own people learn what you do with a man when he costs too much.`, block: q.houseId === m.p.houseId ? `${He(q)} is your own blood.` : undefined });
    else out.push({ key: 'give', label: `Give them ${nm(q)}`, hint: `It stops tonight, and a captain owes you a great deal. If ${o ? o.name : 'his friends'} find out who telephoned, they'll want more than an apology.` });
  }
  if (h.known && o && o.id !== m.o.id && m.p.rank !== 'associate' && m.p.rank !== 'soldier' && !tried(h, 'lean')) out.push({ key: 'lean', label: `Tell ${o.name} to give him up`, hint: 'Every table in the city is losing money on their account, and somebody has to say it to them. It goes better the longer this has lasted.' });
  if (ours(h, m) && loose && !h.away) out.push(me1
    ? { key: 'away', label: 'Disappear for four months', hint: 'A back room over a bakery. They are much less likely to find you, and the city goes on being raided in your name.' }
    : { key: 'away', label: `Put ${first(q)} on a train`, hint: `A cousin in ${yearOf(w.day) < 1950 ? 'Cleveland' : 'Fort Lauderdale'}, for as long as it takes. They are much less likely to find ${him(q)}. The raids go on.`, block: hisToGive(m, q) ? undefined : `${He(q)} is not yours to send anywhere.` });
  if (ours(h, m) && !tried(h, 'stand')) { const n = cost(w, 1300); out.push({ key: 'stand', label: 'Find somebody to confess to it', hint: 'There is a man with a cough and four daughters. It works if the captain is tired enough to want it to.', cost: n, block: short(w, n) }); }
  if (h.dirty && !tried(h, 'dirt')) { const ok = pressCover(w, m.o.id) > 0.15, n = cost(w, ok ? 90 : 340); out.push({ key: 'dirt', label: `Print what ${lastName(h)} was`, hint: `He had a boat, on a patrolman's pay. The papers would enjoy the boat. ${ok ? 'You have a man at the paper.' : 'You have nobody at the paper, so it will take money.'} The widow will read it too.`, cost: n, block: short(w, n) }); }
  if (!tried(h, 'wear') && (m.top || m.p.rank === 'capo')) { const rs = liveOutfits(w).filter((x) => x.id !== m.o.id && x.id !== h.outfit && members(w, x).length >= 3).sort((a, b) => (m.o.grudges?.[b.id] ?? 0) - (m.o.grudges?.[a.id] ?? 0) || a.id - b.id).slice(0, 4); if (rs.length) out.push({ key: 'wear', label: 'Let somebody else wear it', hint: 'A gun in the right flowerpot. If it is done well, that is the end of it for everybody but them. If it is done badly, they will know who was near the flowerpot, and so will the police.', subs: rs.map((x) => ({ key: String(x.id), label: x.name })) }); }
  if (!h.known) { const n = cost(w, 110); out.push({ key: 'who', label: 'Find out who did it', hint: 'Somebody saw. Somebody always wants a new coat.', cost: n, block: short(w, n) }); }
  if (!tried(h, 'shut') && groundOf(w, m).some((g) => g.places.length)) out.push({ key: 'shut', label: 'Close your places for six weeks', hint: 'You earn nothing, and there is nothing to raid.' });
  return out;
}

export function answerHunt(c: Ctx, key: string, sub?: string): string {
  const { w, rng } = c, h = huntOn(w), m = mine(w);
  if (!h || !m) return 'It is over already.';
  const opt = huntOpts(w).find((x) => x.key === key);
  if (key === 'sit') return sitLine(c, h, m);
  if (!opt) return 'Not any more.';
  if (opt.block) return opt.block;
  const q = byOf(w, h), o = h.outfit !== null ? w.outfits[h.outfit] : undefined, s = deskAt(w, h.hood), capt = s && holderOf(w, s), wits = skill(m.p, 'cunning');
  if (opt.cost) spend(w, opt.cost, key === 'stand' ? 'a man with four daughters' : key === 'dirt' ? 'a story for the papers' : 'asking who saw what');
  if (key === 'who') {
    if (rng.chance(lim(0.42 + wits * 0.018 + (capt && trustIn(w, capt, s) >= 45 ? 0.15 : 0), 0.3, 0.92)) && q) {
      h.known = true;
      raise(c, 'fp_hunt', { id: h.id, n: 2 }, true);
      return h.outfit === m.o.id
        ? `It cost you a coat and two drinks. It was one of yours. It was ${nm(q)}. ${He(q)} hadn't mentioned it to anybody, and ${he(q)}'d been very quiet at dinner.`
        : `A woman who sells pretzels saw all of it, and she'd like a fur collar. It was ${nm(q)}${o ? `, of ${o.name}` : ''}. ${He(q)} dropped ${his(q)} hat and went back for it.`;
    }
    return rng.pick(['Eleven people saw nothing, and one of them saw nothing in so much detail that you gave him the money.', 'Everybody you asked wanted to know why you were asking. You\'re out the money, and there\'s a rumour now that you\'re looking.']);
  }
  if (key === 'give' && q) {
    mark(h, 'give');
    const own = q.outfitId === m.o.id;
    if (own) {
      const kin = closeKin(w, q).filter((x) => isAlive(x) && x.tier === 'full');
      for (const k of kin) remember(w, k.id, m.p.id, { kind: 'betrayal', act: 'gave_to_the_police', w: 26, victim: q.id });
      remember(w, q.id, m.p.id, { kind: 'betrayal', act: 'gave_to_the_police', w: 45 });
      for (const x of members(w, m.o).filter((y) => y.id !== m.p.id && y.id !== q.id && !kin.includes(y)).slice(0, 14)) remember(w, x.id, m.p.id, { kind: 'slight', act: 'gave_up_our_own', w: 7, victim: q.id });
      m.p.rep.honour = Math.max(-100, m.p.rep.honour - 12);
      addSore(w, m.o.id, -12);
    }
    if (capt && s) { const d = dealOf(w, s); if (d) { d.trust = lim(d.trust + 16); d.gave = w.day; } preOf(w, s).need = 0; if (!own) grantFavour(c, m.p, capt, 'large', `gave him the man who killed ${theFallen(h)}`); }
    const text = endHunt(c, 'given', undefined, false);
    paper(w, text, [q], 4, true, 'Arrest in police killing', 'hunt');
    if (own) return `${text} You told ${first(q)} it was only for the night. ${He(q)} looked at the car, and at who was driving it, and gave you ${his(q)} watch to mind. Nobody at the table has said a word about it. They've stopped talking when you come in.`;
    whisper(w, 12);
    if (rng.chance(lim(0.4 - wits * 0.016, 0.08, 0.4)) && o) {
      (o.grudges ??= {})[m.o.id] = (o.grudges[m.o.id] ?? 0) + 35;
      const b = P(w, o.boss);
      if (b && isAlive(b)) remember(w, b.id, m.p.id, { kind: 'betrayal', act: 'gave_to_the_police', w: 32, victim: q.id });
      return `${text} ${capt ? `Captain ${capt.last} shook your hand with both of ${theirs(capt)}.` : ''} ${cap(o.name)} had three telephone numbers it could've come from, and they've crossed out two.`;
    }
    return `${text} ${capt ? `Captain ${capt.last} hasn't asked how you knew. ${He(capt)} said that if there was ever anything, anything at all, and ${he(capt)} wrote ${his(capt)} home number on the back of a mass card.` : ''}`;
  }
  if (key === 'lean' && o) {
    mark(h, 'lean');
    const ratio = outfitStrength(w, m.o) / Math.max(1, outfitStrength(w, o));
    if (q && isAlive(q) && !isInside(w, q) && rng.chance(lim(0.2 + skill(m.p, 'presence') * 0.018 + h.turns * 0.06 + (ratio - 1) * 0.12 - (atWar(w, m.o.id, o.id) ? 0.35 : 0) - (q.rank === 'capo' || q.rank === 'underboss' ? 0.2 : q.rank === 'boss' ? 1 : 0), 0.04, 0.85))) {
      for (const x of liveOutfits(w)) if (x.id !== m.o.id && x.id !== o.id && x.grudges?.[m.o.id]) x.grudges[m.o.id] *= 0.75;
      m.p.standing = Math.min(100, m.p.standing + 3);
      endHunt(c, 'given', undefined, true);
      return `You told them what it was costing, by the night, by the table, for every house in the city, and you had it written down. ${cap(o.name)} asked for the paper. In the morning ${nm(q)} was on the precinct steps. Four different families have sent you wine.`;
    }
    (o.grudges ??= {})[m.o.id] = (o.grudges[m.o.id] ?? 0) + 8;
    return `They said they'd no idea what you were talking about, and that ${q ? nm(q) : 'the man'} was in the country, and that if your tables were hurting they'd be glad to buy them.`;
  }
  if (key === 'away' && q) {
    h.away = true;
    if (q.id === m.p.id) { q.hiding = Math.max(q.hiding ?? 0, w.day + 120); return `You left by the coal chute. It's a room over a bakery with a cot, and the ovens go on at three. Your picture's in every squad room in the city, and it's a bad one, from a wedding.`; }
    q.away = { since: w.day, until: w.day + 300, why: 'lying low', where: yearOf(w.day) < 1950 ? 'Cleveland, with somebody\'s cousin' : 'Fort Lauderdale, with somebody\'s cousin' };
    (w.upstate ??= []).push(q.id);
    remember(w, q.id, m.p.id, { kind: 'debt', act: 'got_me_out', w: 20 });
    return `${first(q)} went out on the 6.10 with a suitcase of somebody else's shirts. ${He(q)} kissed you on both cheeks and left a wet place on each. ${He(q)}'ll never be able to do enough for you, ${he(q)} says, and ${he(q)}'s right.`;
  }
  if (key === 'stand') {
    mark(h, 'stand');
    const t = capt ? trustIn(w, capt, s) : 20, tired = h.turns * 0.07 + (chairSide(w) === 'front' ? -0.06 : 0.05);
    if (rng.chance(lim(0.3 + t / 260 + tired - (h.eyes[m.o.id] ?? 0) / 500, 0.15, 0.85))) { const text = endHunt(c, 'stand_in', undefined, false); paper(w, text, [], 4, true, 'Man confesses in police killing', 'hunt'); return `${text} The daughters have been told he's gone to sea. You've got the rent on the flat for ten years, and the youngest wants piano lessons.`; }
    eye(h, m.o.id, 22);
    return `He got as far as the gun. He said it was a revolver. It wasn't. ${capt ? `Captain ${capt.last}` : 'The captain'} gave him a cup of coffee and asked who was paying for the daughters, and he cried. He didn't say. They're looking at your side of the street now, though.`;
  }
  if (key === 'dirt') {
    mark(h, 'dirt');
    const widow = P(w, P(w, h.dead)?.spouse);
    if (widow && isAlive(widow)) remember(w, widow.id, m.p.id, { kind: 'slight', act: 'printed_about_him', w: 12, victim: h.dead });
    addOutrage(w, -10);
    h.turns += 3;
    h.hush = w.day + 120;
    if (rng.chance(0.3)) { addSore(w, m.o.id, 10); }
    if (h.turns >= LONG || rng.chance(0.4)) { const text = endHunt(c, 'dirt', undefined, false); paper(w, text, [], 3, true, 'What the patrolman owned', 'hunt'); return text; }
    return `There's a photograph of the boat on page three. It's called the Overtime. The commissioner wouldn't take questions on it, and the men who were kicking doors for ${theFallen(h)} have been kicking them a good deal more softly.`;
  }
  if (key === 'wear') {
    const r = w.outfits[Number(sub ?? opt.subs?.[0]?.key)];
    if (!r || r.dissolved) return 'They\'re not there to wear it.';
    mark(h, 'wear');
    if (rng.chance(lim(0.26 + wits * 0.024 + skill(m.p, 'discretion') * 0.008 + (r.heat ?? 0) / 400, 0.2, 0.82))) {
      h.eyes[r.id] = 100;
      if (h.outfit !== null) h.eyes[h.outfit] = (h.eyes[h.outfit] ?? 0) * 0.35;
      h.to = r.id;
      return `It took a gun, a flowerpot and a boy who can climb. ${cap(r.name)} had forty policemen in their kitchens by Sunday. They're shouting that somebody did this to them. Everybody who's raided shouts that.`;
    }
    eye(h, m.o.id, 28);
    (r.grudges ??= {})[m.o.id] = (r.grudges[m.o.id] ?? 0) + 30;
    const b = P(w, r.boss);
    if (b && isAlive(b)) remember(w, b.id, m.p.id, { kind: 'betrayal', act: 'gave_to_the_police', w: 26 });
    return `The boy fell off the fire escape with the gun in his shirt. He's all right. He landed on a man from ${r.name}. They've got the gun, they know whose boy he is, and somebody's been kind enough to tell the precinct as well.`;
  }
  if (key === 'shut') {
    mark(h, 'shut');
    let n = 0;
    for (const v of w.venues) if (answersFor(w, m, v) && running(w, v)) { v.closedUntil = w.day + 42; n++; }
    struck(w);
    for (const g of groundOf(w, m)) { const d = dealOf(w, g.s); if (d) d.trust = lim(d.trust + 5); }
    addOutfitHeat(m.o, m.top ? -6 : -2);
    return `${n === 1 ? 'Your place has' : `Your ${numberWord(n)} places have`} a card in the window that says CLOSED FOR PAINTING. Somebody did paint one. The dealers are home, getting to know their children, and two of them have asked when they can come back.`;
  }
  return '';
}
function sitLine(c: Ctx, h: ForceHunt, m: Mine): string {
  return c.rng.pick([
    `You went to work. There was a policeman on the corner, and one on the next corner, and none of them were eating.`,
    `You lit a candle for ${theFallen(h)}, for the look of it, and the woman who sells the candles gave you a look back.`,
    ours(h, m) ? `Nobody at your table brought it up. Nobody asked for the bread, either.` : `It'll blow over. That's what they said about the last one, and it did, in the spring.`,
  ]);
}

// ---------------------------------------------------------------- the month

const listed = (xs: string[]) => (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`);
/** A month of doors, as the paper has it. Read in order, so that no hunt says the same thing twice. */
const MONTHS_OF = (who: string, names: string[], raids: number, last: string): string[] => [
  `The police went through ${listed(names)} looking for whoever killed ${who}. They found a roulette wheel, a goat and a judge.`,
  `They have been in ${numberWord(raids)} places over ${who} so far. This month it was ${listed(names)}. Nobody was charged with anything that had to do with it.`,
  `Another month of it. ${cap(names[0])} had the doors taken off, and a sergeant said they could have them back when somebody remembered something about ${who}.`,
  `A bookmaker on the East Side says he has been arrested so often over ${who} that the desk sergeant has started asking after his mother. ${cap(listed(names))} had it worst this month.`,
  `There was nobody to take a bet from on Saturday. ${cap(listed(names))} had men on the pavement in their socks at four in the morning. The dealers have taken up fishing.`,
  `Every man brought in from ${listed(names)} was asked the same question about ${last}. Then he was asked it again by somebody larger.`,
  `The collection for ${last}'s family has passed four thousand dollars. Eight hundred of it came from ${names[0]}, in an envelope, with a card. It was sent back.`,
  `${cap(names[0])} closed on its own account this month and saved them the trouble. They raided it anyway, to look at the wallpaper.`,
];
/** They go through the city, one house after another. */
export function huntMonthly(c: Ctx) {
  const { w, rng } = c, f = forceOf(w), h = huntOn(w), m = mine(w);
  if (!h) return stray(c);
  h.turns++;
  const q = byOf(w, h), o = h.outfit !== null ? w.outfits[h.outfit] : undefined;
  if (q && !isAlive(q)) { endHunt(c, 'dead'); return; }
  if (h.to !== undefined && w.outfits[h.to] && !w.outfits[h.to].dissolved && rng.chance(0.5)) { endHunt(c, 'worn', h.to); return; }
  if (h.turns > LONG) { endHunt(c, 'cold'); return; }
  // the doors
  const soft = h.hush !== undefined && h.hush > w.day, n = Math.max(1, 4 - Math.floor(h.turns / 3) - (soft ? 1 : 0));
  const hit: Outfit[] = [];
  for (let i = 0; i < n; i++) {
    const x = rng.weighted(liveOutfits(w).filter((y) => !hit.includes(y) && !crackdownOn(w, y.id)), (y) => 3 + (h.eyes[y.id] ?? 0));
    if (!x) break;
    hit.push(x);
    const at = rng.shuffle(desks(w).filter((d) => placesOn(w, x.id, d).length))[0];
    if (!at) continue;
    if (m && x.id === m.o.id) { visit(c, at, x); continue; }
    raidOn(c, at, x, doors(c, at, placesOn(w, x.id, at)), { arrest: 0.5, days: [20, 60], quiet: true });
    h.raids++;
  }
  const names = hit.filter((x) => x.id !== m?.o.id).map((x) => x.name);
  if (names.length) { const say = MONTHS_OF(theFallen(h), names, h.raids, lastName(h)); paper(w, say[(h.id + h.turns) % say.length], [], 2, true, undefined, 'hunt'); }
  // have they got him?
  if (q && !isInside(w, q)) {
    const p = (0.02 + (h.outfit !== null ? h.eyes[h.outfit] ?? 0 : 20) / 1100 + h.turns * 0.007) * (h.away ? 0.2 : 1) * (soft ? 0.5 : 1);
    if (rng.chance(p)) { endHunt(c, q.id === w.player.charId ? 'named' : 'found'); return; }
  }
  if (h.outfit !== null) eye(h, h.outfit, 3);
  // the house that did it has a look at what it is costing
  const theirs = !!o && !o.dissolved && !(m && m.o.id === o.id);
  if (theirs && q && isAlive(q) && h.turns >= 2) {
    const boss = P(w, o!.boss), blood = !!boss && boss.houseId === q.houseId, big = q.rank === 'capo' || q.rank === 'underboss' || q.rank === 'consigliere' || q.rank === 'boss';
    const p = blood || big ? 0.02 : 0.08 + h.turns * 0.035 + (q.rank === 'associate' ? 0.07 : 0);
    if (rng.chance(p)) {
      if (boss) for (const k of closeKin(w, q)) if (isAlive(k) && k.tier === 'full') remember(w, k.id, boss.id, { kind: 'betrayal', act: 'gave_to_the_police', w: 18, victim: q.id });
      endHunt(c, 'given'); return;
    }
    if (rng.chance(0.05)) { endHunt(c, 'stand_in'); return; }
  }
  if (o === undefined && h.turns >= 3 && rng.chance(0.3)) { endHunt(c, q ? 'found' : 'cold'); return; }
  if (!m) return;
  // two months, his boss said, and he can count
  const due = w.player.cool?.fboss;
  if (due !== undefined && due <= w.day) { delete w.player.cool!.fboss; if (ours(h, m) && !m.top && q) { if (q.id === m.p.id) addHeat(q, 10); note(w, 'Two months, your boss said, and then it would be done another way. It was two months on Friday.'); endHunt(c, q.id === m.p.id ? 'named' : 'given'); return; } }
  // the player hears about it again: from the other houses, or from his own boss
  if (ours(h, m) && !m.top && q && h.asked === undefined && h.turns >= 2 && (q.id === m.p.id || hisToGive(m, q))) { h.asked = m.o.id; raise(c, 'fp_hunt_boss', { id: h.id }); return; }
  if (h.turns === 3 || h.turns === 6) raise(c, 'fp_hunt', { id: h.id, n: h.turns });
}

/** The boss has done his sums about the player, or the player's man. The answers are in letters.ts. */
export function bossGives(c: Ctx): string {
  const { w } = c, h = huntOn(w), m = mine(w), q = h && byOf(w, h);
  if (!h || !m || !q) return '';
  const b = P(w, m.o.boss), B = b ? He(b) : 'He', hb = b ? he(b) : 'he';
  if (q.id === m.p.id) { addHeat(q, 10); endHunt(c, 'named', undefined, false); return `${B} gave them your name. ${B} gave you four hours first, and an envelope with a train ticket in it, which ${hb} thought was handsome. There's a warrant. ${counsel(w)} says one witness is a coin toss, and that you'd better start being nice to coins.`; }
  const t = endHunt(c, 'given', undefined, false);
  paper(w, t, [q], 4, true, 'Arrest in police killing', 'hunt');
  return `${t} Your boss did it without asking you. ${B} says ${hb}'s sorry you had to hear it from the paper.`;
}

/** Somebody else's trouble: a robbery that went wrong, a collector who lost his head. Two to four a century. */
function stray(c: Ctx) {
  const { w, rng } = c, f = forceOf(w), last = f.past?.[0];
  if (!rng.chance(0.0036 * (yearOf(w.day) > 1995 ? 0.5 : 1)) || (last && w.day - (last.ended ?? 0) < 4 * 365) || w.brew) return;
  const you = me(w)?.outfitId;
  const o = rng.weighted(liveOutfits(w).filter((x) => x.id !== you && !crackdownOn(w, x.id) && members(w, x).length >= 5), (x) => 8 + (x.heat ?? 0) + (x.kind === 'gang' ? 14 : x.kind === 'crew' ? 8 : 0));
  if (!o) return;
  const who = members(w, o).filter((x) => (x.rank === 'associate' || x.rank === 'soldier') && !isInside(w, x) && x.houseId !== w.player.houseId).sort((a, b) => (has(b, 'hotblooded') ? 12 : 0) + skill(a, 'discretion') - (has(a, 'hotblooded') ? 12 : 0) - skill(b, 'discretion'))[0];
  if (!who) return;
  const hood = rng.pick(o.turf.length ? o.turf : [who.hood]);
  copKilled(c, { hood, outfit: o.id, by: who, seen: rng.chance(0.35) });
}

/** What the page and the letters say about it today. */
export function huntLine(w: Ctx['w'], m: Mine): string {
  const h = huntOn(w);
  if (!h) return '';
  const q = byOf(w, h), o = h.outfit !== null ? w.outfits[h.outfit] : undefined, e = h.eyes[m.o.id] ?? 0;
  const who = !h.known ? 'You don\'t know who did it.' : q?.id === m.p.id ? 'It was you.' : q ? `It was ${nm(q)}${o && o.id !== m.o.id ? `, of ${o.name}` : ''}.` : '';
  const look = e >= 65 ? 'They think it was your side, and they\'re saying so.' : e >= 40 ? 'Your outfit is near the top of the list.' : e >= 20 ? 'Your outfit is on the list, with everybody else\'s.' : 'They\'ve hardly looked at your outfit.';
  return `${who} ${look}${h.away && ours(h, m) ? ` ${q?.id === m.p.id ? 'You\'re' : q ? `${first(q)} is` : 'He\'s'} out of reach, for now.` : ''}`.trim();
}
export { money, chron, known, addOutfitHeat };
