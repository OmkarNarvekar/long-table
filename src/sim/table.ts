// The player's side of the Family: the Sunday table when they sit at the head of it, and the business they can
// do at every rank, from asking for a corner to declaring a war.
import { cmdLegit } from './legit';
import { yearOf } from './calendar';
import { RACKETS } from './data/rackets';
import type { Outfit, Person, Venue, World } from './types';
import type { ActionView } from './viewtypes';
import { age, chron, hoursFor, isAlive, isInside, isLawman, loyalty, noHours, P, remember, skill, spendHours, type Ctx } from './world';
import { members } from './outfits';
import { aiRuling, booksOpen, crewOf, enlist, makeMan, petitionsFor, rulePetition } from './family';
import { atWar, declareWar, startOp, warsOf } from './ops';
import { claimVenue } from './street';
import { raise } from './events';
import { nm, first } from './text';

const me = (w: World) => w.people[w.player.charId];

/** Monthly. A boss hears petitions on the first Sunday; a capo hears his own crew each season. */
export function playerTable(c: Ctx, month: number) {
  const { w, rng } = c;
  if (w.player.auto) return;
  const p = me(w);
  if (!p || !isAlive(p) || p.outfitId === null) return;
  const o = w.outfits[p.outfitId];
  if (!o || o.dissolved) return;
  if (o.boss === p.id) {
    for (const pet of petitionsFor(c, o, rng.chance(0.45) ? 2 : 1)) raise(c, 'petition', { outfit: o.id, kind: pet.kind, a: pet.a, b: pet.b ?? -1, venue: pet.venue ?? -1, amount: pet.amount ?? 0 });
    o.lastTable = w.day;
    return;
  }
  if (p.rank === 'capo' && month % 3 === 1) {
    const crew = crewOf(w, p.id);
    const cand = crew.filter((x) => x.rank === 'associate' && x.standing >= 12 && age(w, x) >= 20).sort((a, b) => b.standing - a.standing)[0];
    if (cand && o.kind === 'family' && booksOpen(w, o) && rng.chance(0.5)) raise(c, 'propose_made', { man: cand.id, outfit: o.id });
  }
}

// ---------------------------------------------------------------- business actions

import type { BizView } from './viewtypes';
const capFirst = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
export type { BizView };

/** A man in a cell cannot go to the club, shake down a corner or sit at the head of a table. */
const lockedWhy = (p: Person) => (p.inside ? 'You are locked up. It will wait until you are out. If it cannot wait, send word through the yard.' : 'You are away. It will wait until you are home.');
/** Everything on a list is shut for a man who is locked up, and says why. */
function frozen(w: World, list: BizView[]): BizView[] {
  const p = me(w);
  if (p && isAlive(p) && isInside(w, p)) for (const a of list) { a.enabled = false; a.reason = lockedWhy(p); }
  return list;
}

/** What the player can do about the family's business, given their rank. */
export function businessActions(w: World): BizView[] { return frozen(w, openBusinessActions(w)); }

function openBusinessActions(w: World): BizView[] {
  const p = me(w);
  const out: BizView[] = [];
  if (!p || !isAlive(p)) return out;
  const ap = w.player.ap ?? 0;
  const o = p.outfitId !== null ? w.outfits[p.outfitId] : undefined;
  const add = (key: string, label: string, hint: string, target: number, ok = true, reason?: string) => { const h = hoursFor(key); out.push({ key, label, hint, target, enabled: ok && ap >= h, reason: ok && ap < h ? noHours(h) : reason, hours: h }); };
  if (!o || o.dissolved) {
    if (age(w, p) >= 16 && (p.sex === 'm' || yearOf(w.day) >= 1975)) for (const want of outfitsToAsk(w, p)) add('ask_in', `Ask ${want.name} for work`, `Go to the club and ask to be put to work. ${want.boss !== undefined ? 'They will look at who your people are, and what you have done.' : ''}`, want.id);
    return out;
  }
  const running = w.venues.filter((v) => v.manager === p.id);
  if (!running.length && p.rank !== 'boss') add('ask_racket', 'Ask for something to run', 'Your capo decides. A man with a racket earns, and is seen to earn.', o.id);
  add('kickup', 'Kick up something extra ($500)', 'Money nobody asked for. The men above you notice who brings it.', o.id, p.wealth >= 500, 'You do not have it.');
  if (o.kind === 'family' && p.rank === 'associate') add('ask_made', 'Ask to be made', booksOpen(w, o) ? 'The boss rules at the table. Ask too early and you will be remembered for asking.' : 'The books are closed. You can ask. You will be told no.', o.id);
  if (p.rank === 'boss') {
    add('kickup_up', 'Raise the kick-up', `Now ${Math.round(o.kickup * 100)}%. More for the family's stash; the capos will do their own arithmetic.`, o.id, o.kickup < 0.6, 'It cannot go higher.');
    add('kickup_down', 'Lower the kick-up', `Now ${Math.round(o.kickup * 100)}%. Rich, loyal capos, for a while. Rich, independent capos, after that.`, o.id, o.kickup > 0.1, 'It cannot go lower.');
    if (!(o.mattresses && o.mattresses > w.day) && warsOf(w, o.id).length) add('mattresses', 'Go to the mattresses', 'The men sleep in safe houses. Fewer losses; less money; the waiting wears on everyone.', o.id);
    if (o.mattresses && o.mattresses > w.day) add('mattresses_off', 'Send the men home', 'End the mattresses. Back to business, and to being easy to find.', o.id);
    add('narcotics', o.narcotics ? 'Forbid narcotics' : 'Allow narcotics', o.narcotics ? 'The old men will be pleased. The young ones will not.' : 'Enormous money, and the federal government at the door. The Commission may have a view.', o.id, yearOf(w.day) >= 1950, 'Not yet: there is no trade to speak of before the war.');
  }
  return out;
}

/** What the player can do about a venue, from the street map or the ledger. */
export function venueActions(w: World, v: Venue): BizView[] { return frozen(w, openVenueActions(w, v)); }

function openVenueActions(w: World, v: Venue): BizView[] {
  const p = me(w);
  const out: BizView[] = [];
  if (!p || !isAlive(p) || p.outfitId === null) return out;
  const o = w.outfits[p.outfitId];
  const ap = w.player.ap ?? 0;
  const add = (key: string, label: string, hint: string, ok = true, reason?: string) => { const h = hoursFor(key); out.push({ key, label, hint, target: v.id, enabled: ok && ap >= h, reason: ok && ap < h ? noHours(h) : reason, hours: h }); };
  const busy = w.ops.some((x) => !x.done && x.leader === p.id);
  if (v.owner === undefined) add('shakedown', 'Shake it down', `Nerve ${skill(p, 'nerve')}. Put the place on an envelope for ${o.name}. It will be yours to run.`, !busy, 'You are already running an operation.');
  else if (v.owner !== o.id) {
    const rank = p.rank === 'associate' ? 'Your capo has to approve it.' : p.rank === 'boss' ? 'Your word is enough.' : 'You will tell your capo after.';
    add('takeover', 'Take it from them', `${rank} ${w.outfits[v.owner]?.name ?? 'They'} will remember it, and may answer it.`, !busy, 'You are already running an operation.');
    if (p.rank === 'boss' || p.rank === 'capo' || p.rank === 'underboss') add('bombing', 'Send a message to it', 'In the small hours, with nobody inside. A message to its owners, and to the whole street.', !busy && (yearOf(w.day) >= 1930), busy ? 'You are already running an operation.' : 'Not in these years.');
  } else {
    if (v.manager !== p.id && (p.rank === 'boss' || p.rank === 'underboss' || (p.rank === 'capo' && P(w, v.manager)?.capo === p.id))) add('take_over_running', 'Run it yourself', 'Take it off the man running it now. He will remember who took it.');
    if (!v.front && o.clean >= 2500 * v.tier && (p.rank === 'boss' || p.rank === 'underboss')) add('front', `Buy it outright ($${(2500 * v.tier).toLocaleString()} clean)`, 'A legitimate business that can wash money through its books.');
  }
  if ((v.kind === 'pier' || v.kind === 'garage' || v.kind === 'warehouse') && (v.owner === o.id || v.owner === undefined)) add('hijack', 'Take a truck off it', 'Fast money in a lump, if the truck holds what they said it holds.', !busy, 'You are already running an operation.');
  return out;
}

/** What the player, as a boss, can do about another outfit. */
export function outfitActions(w: World, other: Outfit): BizView[] { return frozen(w, openOutfitActions(w, other)); }

function openOutfitActions(w: World, other: Outfit): BizView[] {
  const p = me(w);
  const out: BizView[] = [];
  if (!p || !isAlive(p) || p.outfitId === null || p.rank !== 'boss' || other.id === p.outfitId || other.dissolved) return out;
  const o = w.outfits[p.outfitId];
  const ap = w.player.ap ?? 0;
  const add = (key: string, label: string, hint: string, ok = true, reason?: string) => { const h = hoursFor(key); out.push({ key, label, hint, target: other.id, enabled: ok && ap >= h, reason: ok && ap < h ? noHours(h) : reason, hours: h }); };
  const war = atWar(w, o.id, other.id);
  if (!war) add('declare_war', 'Go to war with them', 'Every man on both sides will be counting doors. The police will be counting bodies.');
  else add('ask_sitdown', 'Ask for a sit-down', 'Send the consigliere with an offer. They may not be ready to stop.');
  return out;
}

/** The outfits a man outside the life can go and ask, best first: his father's, then those on his own streets, then
 *  his own people, then the rest of the city: every live outfit. Any of them may turn him away. */
function outfitsToAsk(w: World, p: Person): Outfit[] {
  const dad = P(w, p.father);
  const live = Object.values(w.outfits).filter((o) => !o.dissolved);
  const size = (o: Outfit) => members(w, o).length;
  const rank = (o: Outfit) => (dad && dad.outfitId === o.id ? 0 : o.turf.includes(p.hood) ? 1 : o.heritage === p.heritage ? 2 : 3);
  return live.sort((a, b) => rank(a) - rank(b) || size(b) - size(a) || a.id - b.id);
}

export function performBusiness(c: Ctx, key: string, target: number): string {
  const { w, rng } = c;
  if (key.startsWith('lg_')) return cmdLegit(c, key, target);
  const p = me(w);
  if (!p || !isAlive(p)) return 'You are not in a position to.';
  if (p.outfitId === null) {
    const want = w.outfits[target];
    const a = businessActions(w).find((x) => x.key === key && x.target === target);
    if (key !== 'ask_in' || !want || !a || !a.enabled) return a?.reason ?? 'You are not in a position to.';
    spendHours(w, hoursFor(key));
    const boss = P(w, want.boss);
    const score = (boss ? loyalty(w, boss.id, p.id) : 0) + p.standing / 2 + skill(p, 'nerve') + skill(p, 'presence') + (P(w, p.father)?.outfitId === want.id ? 20 : 0) + (p.heritage === want.heritage ? 8 : -10) + rng.gauss() * 6;
    let msg: string;
    if (score > 18) { enlist(c, want, p); msg = `${boss ? first(boss) : 'They'} looked you over for a long minute and said you could start Monday. You work for ${want.name} now.`; }
    else msg = `They kept you waiting an hour, and then a man you did not know told you there was nothing. ${rng.pick(['Come back when people know your name.', 'Come back with somebody to vouch for you.', 'Maybe next year.'])}`;
    chron(w, { kind: 'action', text: msg, people: [p.id], houses: [p.houseId], weight: 1, public: false });
    return msg;
  }
  const o = w.outfits[p.outfitId];
  const v = w.venues.find((x) => x.id === target);
  const other = w.outfits[target];
  const list = v && !['kickup', 'ask_racket', 'ask_made', 'kickup_up', 'kickup_down', 'mattresses', 'mattresses_off', 'narcotics'].includes(key) ? venueActions(w, v) : other && (key === 'declare_war' || key === 'ask_sitdown') ? outfitActions(w, other) : businessActions(w);
  const a = list.find((x) => x.key === key);
  if (!a || !a.enabled) return a?.reason ?? 'Not possible.';
  spendHours(w, hoursFor(key));
  const capo = P(w, p.capo) ?? P(w, o.boss);
  const boss = P(w, o.boss);
  let msg = '';
  switch (key) {
    case 'ask_racket': {
      const free = w.venues.filter((x) => x.owner === o.id && x.manager === undefined);
      const fromCrew = w.venues.filter((x) => x.owner === o.id && x.manager !== undefined && P(w, x.manager)?.capo === capo?.id && P(w, x.manager)?.id !== capo?.id);
      const yes = capo && (loyalty(w, capo.id, p.id) + p.standing / 3 + skill(p, 'presence') + rng.gauss() * 6 > 8);
      const pick = free[0] ?? (yes ? fromCrew.sort((a, b) => a.tier - b.tier)[0] : undefined);
      if (yes && pick) {
        const old = P(w, pick.manager);
        if (old && old.id !== p.id) remember(w, old.id, p.id, { kind: 'slight', act: 'took_venue', w: 10 });
        pick.manager = p.id;
        msg = `${capo ? first(capo) : 'Your capo'} gave you ${pick.name} on ${pick.street}${pick.racket ? `, where ${RACKETS[pick.racket].label} runs` : ''}. ${old ? `${first(old)} used to run it.` : ''}`;
      } else msg = `${capo ? first(capo) : 'Your capo'} said there was nothing right now. There is always something. There was nothing for you.`;
      break;
    }
    case 'kickup': {
      p.wealth -= 500; o.cash += 500; p.standing = Math.min(100, p.standing + 3);
      if (capo && capo.id !== p.id) remember(w, capo.id, p.id, { kind: 'esteem', act: 'kicked_up', w: 8 });
      if (boss && boss.id !== p.id) remember(w, boss.id, p.id, { kind: 'esteem', act: 'kicked_up', w: 6 });
      msg = 'The envelope went up the stairs. It will be talked about at the table, which is what it was for.';
      break;
    }
    case 'ask_made': {
      if (!boss || !isAlive(boss)) { msg = 'There is nobody at the head of the table to ask.'; break; }
      const pet = { kind: 'made' as const, a: p.id };
      const yes = booksOpen(w, o) && aiRuling(w, o, boss, pet);
      msg = rulePetition(c, o, boss, pet, yes);
      break;
    }
    case 'kickup_up': o.kickup = Math.min(0.6, Math.round((o.kickup + 0.05) * 100) / 100); for (const k of members(w, o)) if (k.rank === 'capo') remember(w, k.id, p.id, { kind: 'slight', act: 'raised_kickup', w: 6 }); msg = `The kick-up is ${Math.round(o.kickup * 100)}% now. The capos heard it at the table and did not say anything.`; break;
    case 'kickup_down': o.kickup = Math.max(0.1, Math.round((o.kickup - 0.05) * 100) / 100); for (const k of members(w, o)) if (k.rank === 'capo') remember(w, k.id, p.id, { kind: 'esteem', act: 'lowered_kickup', w: 6 }); msg = `The kick-up is ${Math.round(o.kickup * 100)}% now. The capos bought the next round.`; break;
    case 'mattresses': o.mattresses = w.day + 120; msg = 'The men are sleeping in rooms over a laundry and a funeral parlour. Nobody goes home.'; break;
    case 'mattresses_off': o.mattresses = undefined; msg = 'The men went home to their wives. Some of them noticed how quiet the street was.'; break;
    case 'narcotics': {
      o.narcotics = !o.narcotics;
      if (!o.narcotics) for (const x of w.venues) if (x.owner === o.id && x.racket === 'narcotics') x.racket = undefined;
      for (const k of members(w, o)) if (age(w, k) >= 50) remember(w, k.id, p.id, { kind: o.narcotics ? 'slight' : 'esteem', act: o.narcotics ? 'allowed_narcotics' : 'forbade_narcotics', w: 8 });
      msg = o.narcotics ? 'The family will deal. The old men at the table looked at their plates.' : 'No narcotics. You said it at the table, so it is a rule.';
      break;
    }
    case 'shakedown': case 'takeover': case 'hijack': case 'bombing': {
      const op = startOp(c, o, key, p, { venue: v?.id, player: true });
      msg = op ? `${key === 'hijack' ? 'You have a man inside the terminal who knows which truck.' : key === 'bombing' ? 'A man who knows about these things has been sent for.' : `You and ${op.team.length ? op.team.map((id) => first(w.people[id])).join(' and ') : 'nobody else'} will go and see about ${v?.name}.`}` : 'It is already in hand.';
      if (key === 'takeover' && p.rank === 'associate' && capo && loyalty(w, capo.id, p.id) < 0) { if (op) op.done = true; msg = `${first(capo)} told you to stay in your lane.`; }
      break;
    }
    case 'take_over_running': {
      if (!v) break;
      const old = P(w, v.manager);
      if (old) remember(w, old.id, p.id, { kind: 'humiliation', act: 'took_venue', w: 14 });
      v.manager = p.id;
      msg = `You run ${v.name} yourself now. ${old ? `${first(old)} was told at the club, in front of people.` : ''}`;
      break;
    }
    case 'front': {
      if (!v) break;
      startOp(c, o, 'front', p, { venue: v.id, player: true });
      msg = `The lawyers are drawing up the papers for ${v.name}.`;
      break;
    }
    case 'declare_war': {
      if (!other) break;
      declareWar(c, o, other, 'your word');
      msg = `It is said. ${capFirst(other.name)} will know by tonight.`;
      break;
    }
    case 'ask_sitdown': {
      const war = other ? atWar(w, o.id, other.id) : undefined;
      if (war) { raise(c, 'sitdown', { war: war.id }); msg = 'Your consigliere went with an offer. They have agreed to listen.'; }
      break;
    }
  }
  chron(w, { kind: 'action', text: msg, people: [p.id], houses: [p.houseId], weight: 1, public: false });
  return msg;
}

/** From a dossier: business you can do with or about a person. */
export function personBusiness(w: World, pl: Person, t: Person, hours?: number, discount = 0): ActionView[] {
  const out: ActionView[] = [];
  if (pl.outfitId === null || !isAlive(t) || t.id === pl.id) return out;
  const o = w.outfits[pl.outfitId];
  const ap = hours ?? w.player.ap ?? 0;
  const add = (key: string, label: string, hint: string, ok = true, reason?: string) => { const h = Math.max(1, hoursFor(key) - discount); out.push({ key, label, hint, group: 'family', enabled: ok && ap >= h, reason: ok && ap < h ? noHours(h) : reason, free: discount > 0, hours: h }); };
  const senior = pl.rank === 'boss' || pl.rank === 'underboss' || pl.rank === 'capo';
  if (senior && t.outfitId !== null && t.outfitId !== pl.outfitId) {
    const made = t.traits.includes('made');
    const sanctioned = w.commission?.sanctioned.includes(t.id);
    add('order_hit', 'Give the contract to your men', `Your crew does it; you are insulated. ${made && !sanctioned && w.commission?.seats.includes(t.outfitId) ? 'He is a made man of a Commission family. Killing him without the table\'s say is a crime against all of them.' : 'His people will want to know who.'}`, !w.ops.some((x) => !x.done && x.target === t.id && x.outfit === o.id), 'Your men already have that contract.');
  }
  if ((pl.rank !== 'associate' || o.kind !== 'family') && t.outfitId === null && t.sex === 'm' && age(w, t) >= 17 && age(w, t) <= 34) add('bring_in', 'Bring him in', `Vouch for him. He will work for ${o.name}, and if he turns out wrong, it is on you.`, !isLawman(w, t), 'He carries a badge, or answers to one. Nobody swears in a man like that.');
  if (senior && o.kind === 'family' && t.outfitId === pl.outfitId && t.rank === 'associate' && age(w, t) >= 19) add('propose_made', pl.rank === 'boss' ? 'Make him' : 'Put him up to be made', booksOpen(w, o) ? 'The oath. A made man cannot be touched without the table\'s say.' : 'The books are closed.', booksOpen(w, o), 'The books are closed.');
  return out;
}

export function performPersonBusiness(c: Ctx, key: string, t: Person): string {
  const { w } = c;
  const pl = me(w);
  if (pl.outfitId === null) return '';
  const o = w.outfits[pl.outfitId];
  const boss = P(w, o.boss);
  switch (key) {
    case 'order_hit': {
      const shooters = members(w, o).filter((x) => (x.capo === pl.id || (pl.rank === 'boss' && x.rank === 'soldier')) && x.id !== pl.id && !(x.prisonUntil && x.prisonUntil > w.day));
      const leader = shooters.sort((a, b) => skill(b, 'nerve') - skill(a, 'nerve'))[0];
      if (!leader) return 'You have nobody to give it to.';
      startOp(c, o, 'hit', leader, { target: t.id, player: true });
      remember(w, leader.id, pl.id, { kind: 'bond', act: 'trusted_with', w: 8 });
      return `${nm(leader)} has the contract. You will not hear about it again until it is done, or until it goes wrong.`;
    }
    case 'bring_in': {
      if (isLawman(w, t)) return `${nm(t)} is sworn to the state. Nobody at ${o.name} will have him, and you cannot ask.`;
      enlist(c, o, t, pl);
      return `${nm(t)} works for ${o.name} now. You vouched for him. Whatever he turns out to be, he is partly yours.`;
    }
    case 'propose_made': {
      if (!boss) return '';
      if ((t.noMakeUntil ?? 0) > w.day) return `${nm(t)} came in from outside. The old men will not hear of making ${t.sex === 'm' ? 'him' : 'her'} until ${yearOf(t.noMakeUntil!)}.`;
      if (pl.id === boss.id) { makeMan(c, o, t, pl); return `${nm(t)} took the oath in the back room. He burned the card and did not flinch.`; }
      const yes = aiRuling(w, o, boss, { kind: 'made', a: t.id }) || loyalty(w, boss.id, pl.id) > 30;
      const r = rulePetition(c, o, boss, { kind: 'made', a: t.id }, yes);
      if (yes) remember(w, t.id, pl.id, { kind: 'debt', act: 'vouched', w: 18 });
      return r;
    }
  }
  return '';
}

export { claimVenue };
