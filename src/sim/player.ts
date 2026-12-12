// What the player can do to another person. The same acts the AI uses, chosen by hand.
import type { Person, World } from './types';
import type { ActionView } from './viewtypes';
import { age, chron, feel, getRel, has, hatred, isAlive, P, remember, skill, type Ctx } from './world';
import { befriend, doFavour, gift, insult, mentor, slap, threaten } from './acts';
import { activeScheme, startScheme, executeScheme } from './schemes';
import { dig } from './mind';
import { decideCallIn, owedBy, settleFavour } from './favours';
import { activeFeud, swearVendetta, definingMemory } from './hostility';
import { reconcile } from './acts';
import { wedding } from './life';
import { nm, his, him, he, He } from './text';
import { performPersonBusiness, personBusiness } from './table';

export type FreeWhy = 'family' | 'close' | 'respect' | 'fear';
export const FREE_WORDS: Record<FreeWhy, string> = {
  family: 'Family makes time for family.', close: 'They make time for you.', respect: 'They come when you ask.', fear: 'They come when you call.',
};
/** One evening a month with someone who is family, close, respects you or fears you does not come out of your own. */
export function freeEvening(w: World, pl: Person, t: Person): FreeWhy | undefined {
  if (w.player.freeUsed?.[t.id]) return undefined;
  if (t.houseId === pl.houseId) return 'family';
  const f = feel(w, t.id, pl.id);
  if (f.affection >= 35 || f.trust >= 45) return 'close';
  if (f.respect >= 45) return 'respect';
  if (f.fear >= 40) return 'fear';
  return undefined;
}

export function playerActions(w: World, pl: Person, t: Person): ActionView[] {
  const free = freeEvening(w, pl, t) !== undefined;
  const ap = (w.player.ap ?? 0) + (free ? 1 : 0);
  const out: ActionView[] = [];
  const busy = activeScheme(w, pl.id);
  const a = age(w, t);
  const h = hatred(w, pl.id, t.id);
  const owed = owedBy(w, pl.houseId, t.houseId);
  const add = (key: string, label: string, hint: string, group: ActionView['group'], enabled = true, reason?: string) =>
    out.push({ key, label, hint, group, enabled: enabled && ap > 0, reason: ap <= 0 ? 'No evenings left this month.' : reason, free });
  if (a >= 12) {
    add('befriend', 'Spend time together', 'Dinner, cards, a walk along the piers. Builds affection on both sides.', 'kind');
    add('gift', 'Send an envelope ($150)', 'A gift with no request attached. They will remember it, for a while.', 'kind', pl.wealth >= 150, 'You cannot spare it.');
    add('favour', 'Do them a favour ($100)', 'They will owe your house. Debts outlive people.', 'kind', pl.wealth >= 100, 'You cannot spare it.');
    if (owed.length) add('callin', `Call in a debt`, `${owed.length === 1 ? 'Their family owes yours: ' + owed[0].what + '.' : `Their family owes yours ${owed.length} times.`} Hard to refuse; a refusal is remembered.`, 'kind');
    if (t.standing > pl.standing + 10) add('askfavour', 'Ask for a favour', 'Ask them to help you. If they do, you will owe them.', 'kind');
    if (h > 10) add('reconcile', 'Offer to make peace', 'Send a priest with the message. They may refuse.', 'kind');
    if (age(w, pl) >= 35 && a >= 12 && a <= 22 && t.mentor === undefined) add('mentor', 'Take under your wing', 'Teach them. A bond that lasts, and a young one who owes you.', 'family');
  }
  if (a >= 16) {
    add('insult', 'Insult them', 'Privately. A small wound.', 'hard');
    add('slap', 'Humiliate them in public', `Nerve ${skill(pl, 'nerve')}. Witnesses make it heavier. The room will remember.`, 'hard');
    add('threaten', 'Threaten them', 'Fear, which can be pressed on. Resentment, which grows.', 'hard');
    if (t.children.length) add('threaten_kids', 'Ask after their children', 'A threat that names the children. It works on some. It is never forgotten.', 'hard');
    add('dig', 'Find out what they hide', `Cunning ${skill(pl, 'cunning')}. Everyone has something.`, 'scheme');
    add('plot_beating', 'Have them beaten', 'A scheme: takes weeks, needs men, and can leak.', 'scheme', !busy, 'You are already running a scheme.');
    add('plot_murder', 'Have them killed', 'A murder scheme. Takes months; every man you ask is a leak. Their family will want blood.', 'scheme', !busy, 'You are already running a scheme.');
    const knows = t.secrets.some((s) => s.knownBy.includes(pl.id));
    add('plot_ruin', 'Ruin them', 'Let the street know what they hide.', 'scheme', !busy && knows, knows ? 'You are already running a scheme.' : 'You know nothing about them yet.');
    if (t.sex !== pl.sex && a >= 18 && t.spouse !== pl.id && (t.spouse !== undefined || pl.spouse !== undefined)) add('seduce', 'Seduce them', 'A secret, and a betrayal, if anyone finds out.', 'scheme', !busy, 'You are already running a scheme.');
    if (!pl.vendetta && h >= 40) add('vendetta', 'Swear vengeance on them', 'Make them your nemesis, in front of the family. It cannot be taken back lightly.', 'hard');
  }
  // marriage: the player, or the player's sons and daughters
  if (t.sex !== pl.sex && a >= 17 && a <= 40 && !isAlive(P(w, t.spouse)) && !isAlive(P(w, pl.spouse)) && Math.abs(age(w, pl) - a) <= 16 && t.houseId !== pl.houseId) add('propose', 'Propose marriage', 'To their family, properly, through a priest.', 'family');
  for (const kid of pl.children.map((id) => w.people[id])) {
    if (!isAlive(kid) || kid.sex === t.sex || isAlive(P(w, kid.spouse)) || isAlive(P(w, t.spouse))) continue;
    const ka = age(w, kid);
    if (ka >= 17 && a >= 17 && Math.abs(ka - a) <= 14 && t.houseId !== kid.houseId) add(`match:${kid.id}`, `Propose a match with ${kid.first}`, `Marry ${kid.first} into their family. Alliances, debts, and an end to blood, sometimes.`, 'family');
  }
  out.push(...personBusiness(w, pl, t, ap, free));
  return out;
}

export function performAction(c: Ctx, key: string, targetId: number): string {
  const { w, rng } = c;
  const pl = w.people[w.player.charId];
  const t = w.people[targetId];
  if (!isAlive(pl) || !isAlive(t)) return 'Nothing to be done.';
  const avail = playerActions(w, pl, t).find((a) => a.key === key);
  if (!avail || !avail.enabled) return avail?.reason ?? 'Not possible.';
  if (freeEvening(w, pl, t)) (w.player.freeUsed ??= {})[t.id] = 1;
  else w.player.ap = Math.max(0, (w.player.ap ?? 0) - 1);
  let msg = '';
  if (key === 'order_hit' || key === 'bring_in' || key === 'propose_made') {
    msg = performPersonBusiness(c, key, t);
    chron(w, { kind: 'action', text: msg, people: [pl.id, t.id], houses: [pl.houseId], weight: 1, public: false });
    return msg;
  }
  switch (key) {
    case 'befriend': {
      befriend(c, pl, t);
      const r = getRel(w, t.id, pl.id);
      msg = r && r.f.affection > 20 ? `${t.first} stayed late. ${He(t)} laughed at your stories.` : `${t.first} was polite. It is a start.`;
      break;
    }
    case 'gift': gift(c, pl, t, 150); msg = `The envelope went by way of ${his(t)} mother. ${t.first} will know who sent it.`; break;
    case 'favour': doFavour(c, pl, t, 'small'); msg = `${t.first} owes your house now.`; break;
    case 'callin': {
      const f = owedBy(w, pl.houseId, t.houseId)[0];
      const yes = decideCallIn(c, f, t, pl, 15);
      settleFavour(c, f, yes, t, pl);
      if (yes) { pl.wealth += f.size === 'small' ? 200 : f.size === 'large' ? 1000 : 3000; pl.standing = Math.min(100, pl.standing + 2); msg = `${t.first} paid what ${his(t)} family owed, in full, and did not meet your eye.`; }
      else msg = `${t.first} refused. It has been written down, in the only book that matters.`;
      break;
    }
    case 'askfavour': {
      const r = getRel(w, t.id, pl.id);
      const yes = (r?.f.affection ?? 0) + (r?.f.respect ?? 0) * 0.4 + (has(t, 'generous') ? 15 : 0) + skill(pl, 'presence') + rng.gauss() * 10 > 22;
      if (yes) { doFavour(c, t, pl, 'small'); msg = `${t.first} made a call for you. You owe ${him(t)}.`; }
      else { remember(w, pl.id, t.id, { kind: 'slight', act: 'refused_favour', w: 6 }); msg = `${t.first} said ${he(t)} would see what ${he(t)} could do. Nothing was done.`; }
      break;
    }
    case 'reconcile': {
      const back = hatred(w, t.id, pl.id);
      const yes = back < 45 || (has(t, 'forgiving') || has(t, 'merciful')) && back < 80 || rng.chance(0.12 + skill(pl, 'presence') * 0.01);
      if (yes && !(t.vendetta?.target === pl.id && has(t, 'vindictive'))) { reconcile(c, pl, t, rng.pick(['in a priest\'s study', 'at a christening', 'in the back room of a restaurant'])); msg = `${t.first} came. You shook hands.`; }
      else { remember(w, pl.id, t.id, { kind: 'slight', act: 'refused_favour', w: 8 }); msg = `The priest came back alone.`; }
      break;
    }
    case 'mentor': mentor(c, pl, t); msg = `${t.first} will learn from you now.`; break;
    case 'insult': insult(c, pl, t); msg = `It will get back to ${him(t)}. You made sure of that.`; break;
    case 'slap': {
      const fear = getRel(w, pl.id, t.id)?.f.fear ?? 0;
      if (rng.chance(0.85 - fear * 0.004)) { slap(c, pl, t); msg = `${t.first} took it. Everyone saw ${him(t)} take it.`; }
      else { slap(c, t, pl); msg = `${t.first} did not take it. It was you who ended up on the floor.`; }
      break;
    }
    case 'threaten': threaten(c, pl, t, false); msg = `${t.first} heard you.`; break;
    case 'threaten_kids': threaten(c, pl, t, true); msg = `${t.first} went very pale.`; break;
    case 'dig': {
      const found = dig(c, pl, t) || dig(c, pl, t);
      const s = t.secrets.find((x) => x.knownBy.includes(pl.id));
      msg = found && s ? `You learned something: ${secretPhrase(w, t, s.kind, s.about)}.` : t.secrets.length ? 'Nothing yet. There is something; you can feel it.' : 'Nothing. Either there is nothing, or it is buried deep.';
      break;
    }
    case 'plot_beating': startScheme(c, 'beating', pl, t, 'your order'); msg = 'Your men are finding out where he drinks.'; break;
    case 'plot_murder': { const s = startScheme(c, 'murder', pl, t, 'your order'); msg = s.accomplices.length ? `${s.accomplices.map((id) => w.people[id].first).join(' and ')} said yes. Every man who says yes is a man who knows.` : 'Nobody you asked would do it. You will do it yourself.'; break; }
    case 'plot_ruin': startScheme(c, 'ruin', pl, t, 'your order', { noRecruit: true }); msg = 'You have begun to let it be known.'; break;
    case 'seduce': startScheme(c, 'seduce', pl, t, 'desire', { noRecruit: true }); msg = 'It begins with a look across a room.'; break;
    case 'vendetta': swearVendetta(c, pl, t, definingMemory(w, pl.id, t.id)); msg = `You said it in front of the family. ${nm(t)}.`; break;
    case 'propose': case 'match': default: {
      const groom = key.startsWith('match:') ? w.people[Number(key.split(':')[1])] : pl;
      const bride = t;
      const elder = P(w, bride.father) ?? P(w, w.houses[bride.houseId]?.head) ?? bride;
      const r = getRel(w, elder.id, pl.id);
      const feud = activeFeud(w, groom.houseId, bride.houseId);
      const score = (r?.f.affection ?? 0) + (r?.f.respect ?? 0) * 0.5 + pl.standing * 0.3 + skill(pl, 'presence') + (feud ? -10 : 0) + rng.gauss() * 10;
      const [g, b] = groom.sex === 'm' ? [groom, bride] : [bride, groom];
      if (score > 12) { wedding(c, g, b); msg = `${nm(elder)} said yes. The banns will be read on Sunday.`; }
      else { remember(w, pl.id, elder.id, { kind: 'slight', act: 'refused_favour', w: 8 }); msg = `${nm(elder)} sent back a polite refusal and a bottle of wine.`; }
      break;
    }
  }
  chron(w, { kind: 'action', text: msg, people: [pl.id, t.id], houses: [pl.houseId], weight: 1, public: false });
  return msg;
}

export function secretPhrase(w: World, owner: Person, kind: string, about?: number): string {
  const a = P(w, about);
  switch (kind) {
    case 'affair': return `${owner.first} has been seeing ${a ? nm(a) : 'someone'}${owner.spouse !== undefined ? ' behind ' + his(owner) + ' spouse\'s back' : ''}`;
    case 'skim': return `${owner.first} has been skimming from ${a ? nm(a) : 'the boss'}`;
    case 'body': return `${owner.first} knows where a body is buried, because ${he(owner)} buried it`;
    case 'debt': return `${owner.first} owes money to ${a ? nm(a) : 'the wrong people'}`;
    case 'informant': return `${owner.first} has been talking to the police`;
    case 'second_family': return `${owner.first} keeps a second family across the river`;
    case 'vice': return `${owner.first} has a habit ${he(owner)} cannot afford`;
    default: return `${owner.first} has a sealed record`;
  }
}

export function triggerScheme(c: Ctx, schemeId: number) {
  const s = c.w.schemes.find((x) => x.id === schemeId);
  if (s && !s.done) executeScheme(c, s);
}
