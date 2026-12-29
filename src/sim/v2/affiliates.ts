// Who stands behind whom. A gang belongs to one capo under a deal with parts, or pays and nothing more; an outfit's real
// weight is the gangs that would come if it called. This file keeps the deals, the leash, the poaching, the gangs that decide
// they have had enough together, and the day a family sends for you.
import { nameOf } from './regard';
import { evOpt as opt, registerSpecs } from '../events';
import { yearsAgo, He, he, him, his, nm, rankPhrase } from '../text';
import { bumpGen, remember } from '../world';
import { KINDS } from './data/kinds';
import { TIERS } from './data/tiers';
import { fold } from './gangs';
import type { Deal, PolicyKey } from './types';
import { acts, anew, big, boss, cap, cred, era, free, hands, has, isAlive, known, lean, leads, lim, loyalty, me, members, mine, nid, note, noise, offers, officeOf, orgOf, orgs, P, pay, raise, skill, teach, tell, v2, venuesOf, $, type Ctx, type Outfit, type Part, type Person, type World, type Z } from './kit';

export const dealOf = (w: World, gang: number): Deal | undefined => v2(w).deals.filter((d) => d.gang === gang).sort((a, b) => DEPTH[b.depth] - DEPTH[a.depth])[0];
const DEPTH = { paying: 0, record: 1, close: 2 } as const;
export const DEPTHS: Record<Deal['depth'], { label: string; hint: string }> = {
  paying: { label: 'Paying', hint: 'They hand over a cut and are left alone. Nobody will come for them, and they will come for nobody.' },
  record: { label: 'On record', hint: 'They deal with this outfit and no other. They get work, a lawyer and somebody to complain to.' },
  close: { label: 'Close', hint: 'Their men fight in the family\'s wars. The best of them can be made, and they are heard at sit-downs.' },
};
export const POLICIES: Record<PolicyKey, { label: string; hint: string }> = { us: { label: 'Only us', hint: 'A gang that pays somebody else as well has betrayed you. Fewer gangs, and you can count on them.' }, tell: { label: 'Tell us first', hint: 'They may pay another outfit if they say so beforehand.' }, open: { label: 'We don\'t mind', hint: 'So long as they pay on time. You will have a great many gangs and few of them in a war.' } };
export const patronOf = (w: World, o: Outfit | undefined): Outfit | undefined => { if (!o) return undefined; const d = dealOf(w, o.id), p = d && w.outfits[d.to]; return p && !p.dissolved ? p : undefined; };
/** The gangs that answer to a man: to a capo by name, or to the underboss when nobody is named. */
export const gangsOf = (w: World, p: Person): Deal[] => v2(w).deals.filter((d) => d.to === p.outfitId && contact(w, d)?.id === p.id);
export const under = (w: World, o: Outfit): Deal[] => v2(w).deals.filter((d) => d.to === o.id && w.outfits[d.gang] && !w.outfits[d.gang].dissolved);
export function contact(w: World, d: Deal): Person | undefined { const p = P(w, d.capo), o = w.outfits[d.to]; if (isAlive(p) && p.outfitId === d.to) return p; return members(w, o).find((x) => x.rank === 'underboss') ?? boss(w, o); }
/** How much a gang adds to whoever it stands behind. */
export const weightOf = (w: World, o: Outfit) => under(w, o).reduce((s, d) => s + TIERS[orgOf(w, w.outfits[d.gang]).tier].weight * (DEPTH[d.depth] + 1) * d.leash / 100, 0);
/** An outfit's name as a patron: fair cuts and answered calls build it, and it is what other gangs hear. */
export const patronName = (w: World, o: Outfit) => { const ds = under(w, o); return ds.length ? Math.round(ds.reduce((s, d) => s + d.leash, 0) / ds.length) : Math.round(40 + orgOf(w, o).word * 0.2); };

export function strike(c: Ctx, gang: Outfit, to: Outfit, o: Partial<Deal> = {}): Deal {
  const { w, rng } = c, capos = members(w, to).filter((p) => p.rank === 'capo' && free(w, p)), hood = orgOf(w, gang).hood;
  const capo = o.capo ?? (capos.length ? rng.weighted(capos, (p) => (p.hood === hood ? 4 : 1) + skill(p, 'presence') / 4 - gangsOf(w, p).length * 0.6)?.id : undefined);
  const d: Deal = { id: nid(w), gang: gang.id, to: to.id, capo, depth: 'paying', cut: 0.15, war: false, since: w.day, leash: 48, ...o };
  v2(w).deals = v2(w).deals.filter((x) => !(x.gang === gang.id && (x.to === to.id || orgOf(w, to).policy === 'us')));
  v2(w).deals.push(d);
  const b = boss(w, gang), k = contact(w, d); if (b && k) remember(w, b.id, k.id, { kind: 'bond', act: 'did_business', w: 6, stack: 400 });
  return d;
}
const drop = (w: World, d: Deal) => { v2(w).deals = v2(w).deals.filter((x) => x !== d); };

// ------------------------------------------------------------------ months

function monthly(c: Ctx) {
  const { w, rng } = c, v = v2(w);
  v.deals = v.deals.filter((d) => { const g = w.outfits[d.gang], t = w.outfits[d.to]; return g && t && !g.dissolved && !t.dissolved && orgOf(w, g).tier > 1; });
  for (const d of v.deals.slice()) {
    const g = w.outfits[d.gang], to = w.outfits[d.to], k = contact(w, d), gb = boss(w, g);
    // a deal belongs to the man who made it: if he is gone, it may go with him
    if (d.capo !== undefined && k?.id !== d.capo) { d.capo = k?.rank === 'capo' ? k.id : undefined; d.leash = lim(d.leash - rng.int(8, 26)); if (hands(w, g)) tell(c, 'The man you dealt with', `Your man at ${to.name} is gone, and what he had promised you was in his head. ${k ? `You are to talk to ${nm(k)} from now on. ${He(k)} says that ${he(k)}'ll look into it.` : 'Nobody has said who you are to talk to now.'}`); }
    const due = Math.max(4, members(w, g).length * 6 + venuesOf(w, g).length * 40) * d.cut * (g.small ? 1 : 2);
    const paid = Math.min(Math.max(0, g.cash), due); g.cash -= paid; to.cash += paid * 0.6; if (k) { if (k.id === w.player.charId) pay(w, paid * 0.4, `from ${g.name}`); else k.wealth += paid * 0.4; }
    const many = k ? gangsOf(w, k).length : 0;
    d.leash = lim(d.leash + (52 - d.leash) * 0.02 + (d.cut > 0.2 ? -1.2 : d.cut < 0.13 ? 0.7 : 0) - Math.max(0, many - 3) * 0.35 + (k && has(k, 'just') ? 0.5 : 0) - (k && (has(k, 'greedy') || has(k, 'cruel')) ? 0.5 : 0) + (d.insult && w.day - d.insult < 400 ? -0.8 : 0));
    if (hands(w, g) || hands(w, to) && k?.id === w.player.charId && d.leash > 25) continue;
    if (d.depth === 'paying' && d.leash > 66 && rng.chance(0.06)) d.depth = 'record';
    else if (d.depth === 'record' && d.leash > 76 && orgOf(w, g).tier <= 3 && rng.chance(0.05)) { d.depth = 'close'; d.war = true; }
    if (d.leash < 18 && rng.chance(0.14) && !hands(w, g)) { drop(w, d); if (gb && k) remember(w, k.id, gb.id, { kind: 'betrayal', act: 'walked_out', w: 12 }); if (mine(w) === to) tell(c, 'One fewer', `${cap(g.name)} have stopped paying. ${gb ? `${nm(gb)} sent back the last man with his hat on backwards.` : ''}`); }
  }
  // the ones that answer to nobody look for somebody, and somebody looks for them
  for (const g of orgs(w, 2, 3)) {
    if (hands(w, g) || dealOf(w, g.id) || g.small === undefined && orgOf(w, g).tier === 1) continue;
    const need = 0.012 + orgOf(w, g).noise.jobs / 1600 + (v.cycle.phase === 'blood' ? 0.03 : 0) - (has(boss(w, g) ?? me(w), 'proud') ? 0.006 : 0);
    if (rng.chance(need)) { const t = suitor(c, g); if (t) strike(c, g, t, { depth: rng.chance(0.4) ? 'record' : 'paying' }); }
  }
  poaching(c); together(c); senses(c); probation(c); proxies(c);
}
/** Whose door a gang goes to: near, well spoken of, and of its own people if it can be. */
function suitor(c: Ctx, g: Outfit, not?: number): Outfit | undefined {
  const { w, rng } = c, h = orgOf(w, g).hood;
  return rng.weighted(orgs(w, 1, 2).filter((o) => o.id !== g.id && o.id !== not && orgOf(w, o).tier < orgOf(w, g).tier && !hands(w, o) && patronOf(w, o)?.id !== g.id), (o) => (orgOf(w, o).tier === 1 ? 3 : 1) * (o.turf.includes(h) ? 3 : 1) * (o.heritage === g.heritage ? 2 : 1) * (0.4 + patronName(w, o) / 80) * (KINDS[orgOf(w, o).kind].policy === 'open' ? 1.5 : 1));
}
function poaching(c: Ctx) {
  const { w, rng } = c;
  for (const d of v2(w).deals.slice()) {
    if (d.leash > 42 || !rng.chance(0.025 * (45 - d.leash) / 20)) continue;
    const g = w.outfits[d.gang], from = w.outfits[d.to], to = suitor(c, g, from.id); if (!to || hands(w, g)) { if (to && hands(w, g) && big(w)) raise(c, 'v2_poach', { from: to.id, now: from.id }); continue; }
    const k = contact(w, d);
    if (k?.id === w.player.charId && !w.player.auto) { raise(c, 'v2_poached', { gang: g.id, to: to.id }); continue; }
    drop(w, d); strike(c, g, to, { depth: 'record', cut: 0.12, leash: 55 });
    (from.grudges ??= {})[to.id] = (from.grudges[to.id] ?? 0) + 9; const nk = contact(w, dealOf(w, g.id)!); if (k && nk) remember(w, k.id, nk.id, { kind: 'slight', act: 'poached_man', w: 10 });
    // when one goes, its neighbours think again
    for (const x of under(w, from)) if (orgOf(w, w.outfits[x.gang]).hood === orgOf(w, g).hood) x.leash = lim(x.leash - 6);
    if (rng.chance(0.3)) note(w, `${cap(g.name)} have a new friend. They used to send their envelope to ${from.name}, and now they send it to ${to.name}, by the same boy.`, [], 2);
  }
}
/** Squeezed gangs with the same patron begin to talk. It becomes something when one of them leads it. */
function together(c: Ctx) {
  const { w, rng } = c;
  for (const to of orgs(w, 1, 2)) {
    const sour = under(w, to).filter((d) => d.leash < 36); if (sour.length < 3 || !rng.chance(0.05)) continue;
    const lead = sour.map((d) => boss(w, w.outfits[d.gang])).filter((p): p is Person => isAlive(p)).sort((a, b) => skill(b, 'presence') - skill(a, 'presence'))[0]; if (!lead) continue;
    if (hands(w, to)) { raise(c, 'v2_together', { who: lead.id, n: sour.length }); continue; }
    if (rng.chance(0.55)) for (const d of sour) { d.cut = Math.max(0.08, d.cut - 0.05); d.leash = lim(d.leash + 18); }
    else { const t2 = suitor(c, w.outfits[sour[0].gang], to.id); for (const d of sour) { drop(w, d); if (t2 && rng.chance(0.7)) strike(c, w.outfits[d.gang], t2, { depth: 'record', cut: 0.12 }); } note(w, `${nm(lead)} got ${sour.length} gangs into one room, and none of them pays ${to.name} any more. ${cap(to.name)} found out when nobody came on Friday.`, [lead], 3, true, `${cap(to.name)} loses ${sour.length} gangs in a day`); }
  }
}

// ------------------------------------------------------------------ bringing a gang in

/** Three opinions about how long new men should wait. The boss's is the one that counts, and the other two work on him. */
export const PROBATION = { underboss: 1, boss: 2, consigliere: 3 } as const;
export function bringIn(c: Ctx, gang: Outfit, to: Outfit, by: Person | undefined, years?: number) {
  const { w, rng } = c, men = members(w, gang).map((p) => p.id), b = boss(w, to), ub = members(w, to).find((p) => p.rank === 'underboss'), co = members(w, to).find((p) => p.rank === 'consigliere');
  const pull = b ? (ub ? loyalty(w, b.id, ub.id) : -20) - (co ? loyalty(w, b.id, co.id) : -20) + (w.wars.some((x) => !x.ended && (x.a === to.id || x.b === to.id)) ? 25 : 0) - (has(b, 'paranoid') ? 25 : 0) : 0;
  const yrs = years ?? (pull > 18 + rng.int(-8, 8) ? PROBATION.underboss : pull < -18 + rng.int(-8, 8) ? PROBATION.consigliere : PROBATION.boss);
  fold(c, gang, 'Everybody who mattered had already been to the dinner.', to);
  for (const id of men) { const p = w.people[id]; if (by && by.outfitId === to.id) { p.capo = by.rank === 'capo' ? by.id : p.capo; remember(w, id, by.id, { kind: 'bond', act: 'vouched', w: 12 }); } }
  (v2(w).newmen ??= []).push({ outfit: to.id, by: by?.id, men, since: w.day, until: w.day + Math.round(yrs * 365), name: gang.name });
  if (co && yrs === 1) remember(w, co.id, (ub ?? b!).id, { kind: 'slight', act: 'went_over_head', w: 6 });
  if (ub && yrs === 3) remember(w, ub.id, (co ?? b!).id, { kind: 'slight', act: 'went_over_head', w: 6 });
  bumpGen(w); lean(w, to, -3);
  return yrs;
}
/** A man brought in with his gang, who has not served his time yet: he earns and fights, and has no vote and no chair. */
export const onProbation = (w: World, id: number) => (v2(w).newmen ?? []).some((n) => n.until > w.day && n.men.includes(id));
function probation(c: Ctx) {
  const { w, rng } = c, v = v2(w);
  for (const n of v.newmen ?? []) {
    if (n.until > w.day && w.day - n.since > 700 && rng.chance(0.03)) { const p = P(w, rng.pick(n.men)); if (isAlive(p) && p.outfitId === n.outfit) { const b = boss(w, w.outfits[n.outfit]); if (b) remember(w, p.id, b.id, { kind: 'slight', act: 'made_wait', w: 9, stack: 400 }); } }
    if (n.until <= w.day && mine(w)?.id === n.outfit) tell(c, 'They are one of us now', `The men who came over with ${n.name} have done their time on the bench. They vote, they can sit down, and one of them has already sat down in the wrong chair.`);
  }
  v.newmen = (v.newmen ?? []).filter((n) => n.until > w.day);
}
/** Two gangs fight while the families behind them say that they know nothing about it. It climbs. */
function proxies(c: Ctx) {
  const { w, rng } = c;
  for (const o of orgs(w, 1)) for (const [id, n] of Object.entries(o.grudges ?? {})) {
    const r = w.outfits[Number(id)]; if (!r || r.dissolved || n < 28 || !rng.chance(0.02)) continue;
    const a = under(w, o).find((d) => d.depth !== 'paying'), b = under(w, r).find((d) => d.depth !== 'paying'); if (!a || !b) continue;
    const A = contact(w, a), B = contact(w, b); if (!A || !B) continue;
    if (!v2(w).feuds.some((f) => !f.done && f.kind === 'proxy' && f.ao === a.gang)) v2(w).feuds.push({ id: nid(w), a: A.id, b: B.id, ao: a.gang, bo: b.gang, kind: 'proxy', since: w.day, round: 0, next: w.day + 14, score: 0, patience: 100, over: `a street that ${o.name} and ${r.name} both say they have no interest in`, log: [], deal: a.id, push: rng.chance(0.3) ? 'sent' : 'theirs' });
  }
}

// ------------------------------------------------------------------ the day a family sends for you

const SIGNS = ['A man you do not know has counted the doors on your street. He did it twice, with his lips moving.', 'Somebody asked your barber how you like your hair, then asked how many of you there were.', 'A car has gone by four times. The fourth time it was washed.', 'The priest has been asked if you are a good boy. He said that he had said yes, and that he had crossed his fingers.'];
function senses(c: Ctx) {
  const { w, rng } = c, o = mine(w), g = v2(w).small;
  if (!g || !o || !leads(w, o) || w.player.auto) return;
  const org = orgOf(w, o); if (org.tier === 1) return;
  if (!g.invited && !dealOf(w, o.id) && w.day - (g.refused ?? -900) > 500 && (nameOf(w, o) > 20 || org.noise.jobs > 45) && rng.chance(0.03 + nameOf(w, o) / 900)) { const t = suitor(c, o); if (t && orgOf(w, t).tier === 1) g.invited = { from: t.id, stage: 0, since: w.day }; }
  const v = g.invited; if (!v || w.pending.length) return;
  const t = w.outfits[v.from]; if (!t || t.dissolved || dealOf(w, o.id)?.to === t.id) { g.invited = undefined; return; }
  if (v.stage === 0) { v.stage = 1; tell(c, 'Somebody has been asking', anew(c, 'v2:signs', SIGNS)); return; }
  if (v.stage === 1 && w.day - v.since > 25) { v.stage = 2; return; }
  if (v.stage === 2 && big(w)) { const capo = members(w, t).filter((p) => p.rank === 'capo' && free(w, p)).sort((a, b) => Number(b.hood === org.hood) - Number(a.hood === org.hood) || b.standing - a.standing)[0] ?? boss(w, t); if (capo) { const kind = org.noise.jobs > 45 ? 'warning' : org.tier <= 3 && cred(org) > 34 ? 'offer' : 'price'; raise(c, 'v2_lunch', { who: capo.id, from: t.id, kind }); } }
}

function wire() {
  registerSpecs({
    v2_lunch: {
      title: (c) => anew(c, 'v2:lunch', ['Lunch', 'He got your name right', 'You are to have the fish']),
      text: (c, x) => { const w = c.w, p = w.people[Number(x.who)], t = w.outfits[Number(x.from)], o = mine(w)!, d = $(era(w, 40 + members(w, o).length * 6)); return `The boy who brought the message said your name properly, both halves of it. So on Tuesday you're in the back of a restaurant in a borrowed tie, and ${nm(p)}, ${rankPhrase(w, p)} in ${t.name}, is cutting up a sole for the two of you. ${He(p)} talks about the sole. ${({ offer: `Then ${he(p)} says that ${he(p)} has been hearing about ${o.name}, that a young man can get tired of looking over his own shoulder, and that ${he(p)} knows some people who could look over it for him.`, price: `Then ${he(p)} says that ${o.name} have been working on a street where ${t.name} have always had friends, and that friends generally send something. ${He(p)} thinks ${d} a month. ${He(p)} has bones on the side of his plate in a very neat row.`, warning: `Then ${he(p)} says that there has been a great deal of noise. Policemen have been waking up. ${He(p)} puts down the knife. "I'd hate for them to be told whose noise it is," ${he(p)} says.` } as Record<string, string>)[String(x.kind)]}`; },
      options: (c, x) => { const kind = String(x.kind); return [opt('yes', kind === 'offer' ? '"I\'d be glad of it."' : '"What does it take?"', 'You are on record with them. A cut every month, and somebody who comes when you call. They will expect you to come, too.'), opt('bargain', '"Ten per cent, and we pick our own work."', 'A lighter hand, if you have the name to ask for it.'), opt('stall', '"I\'d have to talk to my friends."', 'It buys a season. It also uses up his patience.'), opt('no', '"We\'re doing all right."', 'Nobody has a hold on you, and nobody will pick up the telephone for you either.'), opt('join', '"Take us in. All of us."', cred(orgOf(c.w, mine(c.w)!)) > 38 ? 'You go in as somebody, with your own men and your own places.' : 'You go in at the bottom, with your friends beside you.')]; },
      auto: () => 'yes',
      resolve: (c, x, k) => {
        const { w, rng } = c, g = v2(w).small!, p = w.people[Number(x.who)], t = w.outfits[Number(x.from)], o = mine(w)!, mePl = me(w); g.invited = undefined; if (!isAlive(p)) return 'He was dead by the weekend, so it did not come up.';
        teach(c, 'affiliate', 'What it means to have a friend', `Your friend with the good memory explains it on the way home. A gang can pay a family and be left alone. It can be on record, which means that they come when you are in trouble. Or it can be close, and then their wars are your wars. What you have is a deal with one man, ${nm(p)}. If ${he(p)} goes, some of it may go with ${him(p)}. You'll find it under The Corner.`);
        if (k === 'yes' || k === 'bargain') { const good = k === 'yes' || rng.chance(lim(0.25 + cred(orgOf(w, o)) / 90 + skill(mePl, 'presence') * 0.015, 0.1, 0.85)); const d = strike(c, o, t, { capo: p.rank === 'capo' ? p.id : undefined, depth: 'record', cut: k === 'bargain' && good ? 0.1 : 0.17, leash: k === 'yes' ? 58 : good ? 52 : 40 }); if (k === 'bargain' && good) orgOf(w, o).word = lim(orgOf(w, o).word + 6); known(w, o, 5, 2); return k === 'yes' ? `${He(p)} poured you some wine, and told you about ${his(p)} daughter's teeth. ${Math.round(d.cut * 100)} per cent, on the first of the month. You walked home down the middle of the pavement.` : good ? `${He(p)} looked at you for the time it takes to butter bread. "Ten," ${he(p)} said. "For the first year. Because I liked how you asked."` : `"No," ${he(p)} said, quite kindly. "Seventeen." And ${he(p)} gave you ${his(p)} potato.`; }
        if (k === 'join') { const strong = cred(orgOf(w, o)) > 38, friends = members(w, o).filter((q) => q.id !== mePl.id); const yrs = bringIn(c, o, t, p); mePl.rank = 'associate'; mePl.capo = p.rank === 'capo' ? p.id : undefined; mePl.standing = Math.max(mePl.standing, strong ? 19 : 6); mePl.joined = w.day; for (const q of friends) { q.rank = 'associate'; q.sponsor = undefined; if (strong) q.sponsor = mePl.id; } return `${He(p)} put down the fork and shook your hand with the fish still on ${his(p)} fingers. You are with ${t.name} now, all of you. ${strong ? 'You keep your places and your own few men, and you answer to him.' : 'You start where everybody starts, by the door, holding coats.'} It'll be ${yrs === 1 ? 'a year' : `${yrs === 2 ? 'two' : 'three'} years`} before any of you has a say in anything.`; }
        if (k === 'stall') { g.invited = { from: t.id, stage: 1, since: w.day + 70 }; remember(w, p.id, mePl.id, { kind: 'slight', act: 'kept_waiting', w: 5 }); return `"Talk to your friends," ${he(p)} said. "Give them my regards." ${He(p)} paid for the fish and let you see what it had cost.`; }
        g.refused = w.day; known(w, o, 4, 7); remember(w, p.id, mePl.id, { kind: 'slight', act: 'refused_hand', w: 9 }); (t.grudges ??= {})[o.id] = (t.grudges[o.id] ?? 0) + 8;
        return `${He(p)} nodded for some time. "That's a shame," ${he(p)} said, "because I was going to say yes to the pudding." You had the bus fare, and you walked anyway.`;
      },
    },
    v2_poach: {
      title: () => 'Somebody else would like you',
      text: (c, x) => { const w = c.w, t = w.outfits[Number(x.from)], n = w.outfits[Number(x.now)], b = boss(w, t); return `A man has bought your whole table a drink. He is with ${t.name}. He's heard that ${n.name} take seventeen in the hundred and never send a card at Christmas. ${b ? nm(b) : 'His boss'} would take ten. There was some talk of getting a cousin of yours out of Coldwater, and some talk of one of you being made one day. He left his number on a matchbook.`; },
      options: () => [opt('go', 'Ring the number', 'A lighter cut and new friends. The old ones will hear within the week.'), opt('tell', 'Take the matchbook to your own man', 'He\'ll be pleased with you. He may even do something about the seventeen.'), opt('both', 'Pay both of them, and tell neither', 'Two umbrellas. Some outfits don\'t mind, and some mind a great deal.'), opt('burn', 'Light a cigarette with it', 'You gave your word.')],
      auto: () => 'burn',
      resolve: (c, x, k) => {
        const { w } = c, o = mine(w); if (!o) return; const t = w.outfits[Number(x.from)], n = w.outfits[Number(x.now)], d = v2(w).deals.find((q) => q.gang === o.id && q.to === n?.id), man = d && contact(w, d);
        if (!d) return 'By the time you rang, the number belonged to a dentist.';
        if (k === 'go') { drop(w, d); strike(c, o, t, { depth: 'record', cut: 0.1, leash: 56 }); (n.grudges ??= {})[o.id] = (n.grudges[o.id] ?? 0) + 16; if (man) remember(w, man.id, w.player.charId, { kind: 'betrayal', act: 'walked_out', w: 18 }); known(w, o, 3, -5); return 'It was a woman who answered. She said, "Oh good." There has been a different car at the end of the street since then, and the first car has not left.'; }
        if (k === 'tell') { d.leash = lim(d.leash + 14); d.cut = Math.max(0.1, d.cut - 0.03); if (man) remember(w, man.id, w.player.charId, { kind: 'esteem', act: 'told_the_truth', w: 14 }); return `${man ? nm(man) : 'Your man'} read the matchbook on both sides. "Seventeen," he said. "Did we say seventeen?" It's ${Math.round(d.cut * 100)} now.`; }
        if (k === 'both') { v2(w).deals.push({ id: nid(w), gang: o.id, to: t.id, depth: 'paying', cut: 0.1, war: false, since: w.day, leash: 45 }); return `You pay on the first and the fifteenth, with two different boys. ${orgOf(w, n).policy === 'us' ? `${cap(n.name)} have a rule about that.` : `${cap(n.name)} have never said that you couldn't.`}`; }
        known(w, o, 0, 3); return 'It burnt very well. The man had gone by then, and he had paid for the drinks.';
      },
    },
    v2_poached: {
      title: () => 'One of your gangs has been offered more',
      text: (c, x) => { const w = c.w, g = w.outfits[Number(x.gang)], t = w.outfits[Number(x.to)], b = boss(w, g); return `${b ? nm(b) : 'Their leader'} has come to see you with ${b ? his(b) : 'his'} hat in ${b ? his(b) : 'his'} hands, and it's the hat that worries you. ${cap(t.name)} have offered ${g.name} ten in the hundred and somebody to call at night. ${b ? He(b) : 'He'} thought you should hear it from ${b ? him(b) : 'him'}. ${b ? He(b) : 'He'} is looking at the hat.`; },
      options: (c) => [opt('match', 'Take less from them', 'They stay. The others will hear what you gave.'), opt('gift', `${$(era(c.w, 250))}, and your arm round his shoulders`, 'Money once instead of every month.', me(c.w).wealth < era(c.w, 250) ? 'You haven\'t got it.' : undefined), opt('scare', '"And who walks you home?"', 'It works on some people.'), opt('let', '"Go on, then. No hard feelings."', 'You lose them, and they never forget that you said it.')],
      auto: () => 'match',
      resolve: (c, x, k) => {
        const { w, rng } = c, g = w.outfits[Number(x.gang)], t = w.outfits[Number(x.to)], d = v2(w).deals.find((q) => q.gang === g?.id && q.to === mine(w)?.id), b = boss(w, g); if (!d || !b || !t) return 'They had already gone.';
        const go = () => { drop(w, d); strike(c, g, t, { depth: 'record', cut: 0.1 }); };
        if (k === 'match') { d.cut = Math.max(0.08, d.cut - 0.05); d.leash = lim(d.leash + 20); return `${nm(b)} put the hat on. ${He(b)} was humming by the time ${he(b)} got to the stairs.`; }
        if (k === 'gift') { pay(w, -era(w, 250), `something for ${g.name}`); d.leash = lim(d.leash + 30); remember(w, b.id, me(w).id, { kind: 'debt', act: 'generous', w: 14 }); return 'He tried to give some of it back. You both pretended that he was going to.'; }
        if (k === 'scare') { if (rng.chance(0.35 + skill(me(w), 'nerve') * 0.025)) { d.leash = lim(d.leash + 9); remember(w, b.id, me(w).id, { kind: 'dread', act: 'threatened', w: 12 }); return `${He(b)} said that ${he(b)} had only come to tell you. ${He(b)} left by the back, and somebody saw ${him(b)} running.`; } go(); return `${He(b)} thought about that. The next envelope went to ${t.name}, with a note in it about you.`; }
        go(); remember(w, b.id, me(w).id, { kind: 'esteem', act: 'fair_end', w: 16 }); return `${nm(b)} shook your hand for a long time. ${He(b)} still sends you a bottle on your birthday.`;
      },
    },
    v2_together: {
      title: () => 'Nobody has come',
      text: (c, x) => { const p = c.w.people[Number(x.who)]; return `It is Friday, and there are no envelopes. At ten ${nm(p)} came in alone, sat down without being asked, and said that ${he(p)} was speaking for ${String(x.n)} gangs. They want what they were promised, and they want the cut down. "They're all sitting in a cinema," ${he(p)} said. "It's a musical. I said I'd be back before the end."`; },
      options: () => [opt('give', 'Give them the better cut', 'They pay on Monday, all of them. So does everybody else who hears, at the new price.'), opt('buy', `Offer him something for himself`, 'He may take it. The others may find out.'), opt('split', 'Send a car to the cinema for one of them', 'You don\'t need all of them. You need the first one to break.'), opt('hard', 'Make an example of him', 'They will all pay. Some of them will pay you back.')],
      auto: () => 'give',
      resolve: (c, x, k) => {
        const { w, rng } = c, o = mine(w)!, p = w.people[Number(x.who)], ds = under(w, o).filter((d) => d.leash < 40), all = (n: number, cut = 0) => { for (const d of ds) { d.leash = lim(d.leash + n); d.cut = Math.max(0.08, d.cut - cut); } };
        if (k === 'give') { all(24, 0.05); known(w, o, 0, 5); return 'He shook hands, looked at the clock and ran. He missed the last song.'; }
        if (k === 'buy') { const ok = has(p, 'greedy') || rng.chance(0.45); if (ok) { all(6); o.cash -= era(w, 400); return 'He was a long time putting it in his coat. He told them that he had got the best deal there was.'; } all(-8); return 'He left it on the table. He told them how much it was, too.'; }
        if (k === 'split') { const n = ds.slice(1); for (const d of n) d.leash = lim(d.leash + 14); if (ds[0]) drop(w, ds[0]); return `By midnight there were ${n.length} envelopes on the table and one name that nobody would say.`; }
        p.health = Math.max(8, p.health - 45); remember(w, p.id, w.player.charId, { kind: 'wound', act: 'beaten_for_it', w: 24 }); for (const d of ds) { d.leash = lim(d.leash - 6); } known(w, o, 3, -4); noise(w, o, 'rackets', 8); return 'They heard about it as they were coming out of the cinema. The envelopes came, every one of them, and not one of the boys who brought them sat down.';
      },
    },
  });
}

// ------------------------------------------------------------------ what can be pressed

const deal = (z: Z, t: number) => v2(z.w).deals.find((d) => d.id === t);
const theirs = (z: Z, t: number) => { const d = deal(z, t); return d && z.o && d.to === z.o.id && (contact(z.w, d)?.id === z.me.id || z.me.rank === 'boss' || z.me.rank === 'underboss') ? undefined : ''; };
const gb = (z: Z, t: number) => { const d = deal(z, t); return d && boss(z.w, z.w.outfits[d.gang]); };
acts('af', {
  visit: { label: 'Go and see them', hint: 'Drink their terrible coffee. A gang that sees you is a gang that remembers whose it is.', hours: 2, can: theirs, run: (z, t) => { const d = deal(z, t)!, b = gb(z, t); d.leash = lim(d.leash + 9); if (b) remember(z.w, b.id, z.me.id, { kind: 'bond', act: 'kept_in_touch', w: 5, stack: 200 }); return anew(z.c, 'v2:visit', ['They had put out a tablecloth. It was a sheet.', 'They showed you a motorcycle. It has no engine. They are proud of it.', 'Somebody\'s mother made you eat twice.', 'They had an argument in front of you about who should sit nearest.']); } },
  ease: { label: 'Take less from them', hint: 'Five in the hundred off their cut.', can: (z, t) => theirs(z, t) ?? ((deal(z, t)?.cut ?? 0) <= 0.08 ? 'It could hardly be less.' : undefined), run: (z, t) => { const d = deal(z, t)!; d.cut = Math.max(0.08, d.cut - 0.05); d.leash = lim(d.leash + 13); known(z.w, z.o, 0, 1); return `It's ${Math.round(d.cut * 100)} in the hundred now. They sent a cake.`; } },
  more: { label: 'Take more from them', hint: 'Five in the hundred on top. They have to swallow it, and they will taste it.', hard: true, can: (z, t) => theirs(z, t) ?? ((deal(z, t)?.cut ?? 0) >= 0.35 ? 'There is nothing left to take.' : undefined), run: (z, t) => { const d = deal(z, t)!; d.cut += 0.05; d.leash = lim(d.leash - 17); return `${Math.round(d.cut * 100)} in the hundred. The one who brings it now is the smallest of them.`; } },
  deeper: { label: (z, t) => (deal(z, t)?.depth === 'paying' ? 'Put them on record' : 'Bring them close'), hint: (z, t) => DEPTHS[deal(z, t)?.depth === 'paying' ? 'record' : 'close'].hint, hours: 1, can: (z, t) => theirs(z, t) ?? (deal(z, t)?.depth === 'close' ? 'They are as close as a gang can be.' : (deal(z, t)?.leash ?? 0) < 45 ? 'They don\'t trust you enough yet.' : undefined), run: (z, t) => { const d = deal(z, t)!; d.depth = d.depth === 'paying' ? 'record' : 'close'; if (d.depth === 'close') d.war = true; d.leash = lim(d.leash + 6); return d.depth === 'record' ? 'It has been said out loud, in front of somebody who will repeat it. They are with you.' : 'Your wars are theirs now. The young ones are delighted. Their mothers aren\'t.'; } },
  gift: { label: 'Look after one of theirs', hint: 'A lawyer, a doctor, a brother out of a cell. It is what they pay for, and nobody ever does it.', hours: 1, price: (z) => era(z.w, 140), can: theirs, run: (z, t) => { const d = deal(z, t)!; d.leash = lim(d.leash + 19); const b = gb(z, t); if (b) remember(z.w, b.id, z.me.id, { kind: 'debt', act: 'came_through', w: 14 }); known(z.w, z.o, 0, 2); return 'You sent the lawyer at two in the morning. By breakfast every gang on that side of town had heard how fast he drove.'; } },
  take: { label: 'Bring the whole gang in', hint: 'They stop being a gang and become men of the family, on probation. Yours, if they are anybody\'s. The Office will count them.', hours: 2, can: (z, t) => { const no = theirs(z, t); if (no !== undefined) return no; const d = deal(z, t)!; return d.depth !== 'close' ? 'Only a gang that is close to you.' : orgOf(z.w, z.w.outfits[d.gang]).tier < 3 ? 'They are too big to swallow.' : undefined; }, subs: (z) => (z.me.rank === 'boss' ? [{ key: '1', label: 'A year on probation', hint: 'The underboss would like it: hungry men do not stay loyal.' }, { key: '2', label: 'Two years', hint: 'What it has always been.' }, { key: '3', label: 'Three years', hint: 'The consigliere would like it: nobody has looked at them properly yet.' }] : [{ key: '0', label: 'Ask the boss for them', hint: 'He sets how long they wait.' }]), run: (z, t, a) => { const d = deal(z, t)!, g = z.w.outfits[d.gang], n = members(z.w, g).length, y = bringIn(z.c, g, z.o!, z.me, Number(a) || undefined); if (z.me.rank === 'underboss') { const co = members(z.w, z.o!).find((p) => p.rank === 'consigliere'); if (co) remember(z.w, co.id, z.me.id, { kind: 'slight', act: 'brought_in', w: 12 }); } return `${n} of them came to the club in ${n} new hats. They have ${y === 1 ? 'a year' : `${y} years`} to serve before they have a vote or a chair, and they've already eaten everything.`; } },
  hand: { label: 'Give them to another capo', hint: 'It pleases him. To the one who loses them it is an insult, and to them it is a bit like being sold.', can: (z, t) => (z.me.rank === 'boss' && deal(z, t)?.to === z.o?.id ? undefined : ''), subs: (z, t) => members(z.w, z.o!).filter((p) => p.rank === 'capo' && p.id !== contact(z.w, deal(z, t)!)?.id && p.id !== z.me.id).map((p) => ({ key: String(p.id), label: nm(p) })), run: (z, t, a) => { const d = deal(z, t)!, was = contact(z.w, d), to = z.w.people[Number(a)]; d.capo = to.id; d.insult = z.w.day; d.leash = lim(d.leash - 12); if (was && was.id !== z.me.id) remember(z.w, was.id, z.me.id, { kind: 'humiliation', act: 'given_away', w: 14 }); remember(z.w, to.id, z.me.id, { kind: 'debt', act: 'given_place', w: 12 }); return `${nm(to)} has them now. ${was && was.id !== z.me.id ? `${nm(was)} said that it was fine, and has said so to eleven different people.` : ''}`; } },
  drop: { label: 'Let them go', hint: 'They owe you nothing, and you owe them nothing.', can: theirs, run: (z, t) => { const d = deal(z, t)!; drop(z.w, d); return 'You shook hands on it. Two other cars were outside before you had got to yours.'; } },
});
const free3 = (z: Z, t: number) => { const g = z.w.outfits[t]; return z.o && g && !g.dissolved && orgOf(z.w, z.o).tier < orgOf(z.w, g).tier && orgOf(z.w, z.o).tier <= 2 && ['capo', 'underboss', 'boss', 'consigliere'].includes(z.me.rank) && patronOf(z.w, g)?.id !== z.o.id ? undefined : ''; };
const courtOdds = (z: Z, t: number, office = 0) => { const g = z.w.outfits[t], d = dealOf(z.w, t); return lim(0.3 + (patronName(z.w, z.o!) - 45) / 120 + (skill(z.me, 'presence') - 8) * 0.025 + (g.heritage === z.o!.heritage ? 0.08 : 0) - (d ? (d.leash - 30) / 110 : -0.12) + office, 0.04, 0.92); };
acts('ct', {
  court: { label: 'Offer them a friend', hint: 'Yourself. If they have one already, he will hear about it.', hours: 2, can: (z, t) => free3(z, t) ?? ((z.v.tried?.[t] ?? 0) > z.w.day ? 'You asked not long ago.' : undefined), odds: (z, t) => courtOdds(z, t), run: (z, t) => win(z, t, courtOdds(z, t), 0.15) },
  office: { label: 'Offer them what a capo can\'t', hint: 'A dropped case, a brother home, a loan. It is paid for out of the consigliere\'s book.', hours: 2, can: (z, t) => free3(z, t) ?? (officeOf(z.w, z.o!).book < 1 ? 'There are no favours left in the book.' : (z.v.tried?.[t] ?? 0) > z.w.day ? 'You asked not long ago.' : undefined), odds: (z, t) => courtOdds(z, t, 0.24), run: (z, t) => { officeOf(z.w, z.o!).book--; return win(z, t, courtOdds(z, t, 0.24), 0.13); } },
  scare: { label: 'Make staying as they are look dangerous', hint: 'A burnt car says it well. It wins some gangs and none of their friends.', hours: 2, hard: true, can: (z, t) => free3(z, t) ?? ((z.v.tried?.[t] ?? 0) > z.w.day ? 'They are still sweeping up from the last time.' : undefined), odds: (z, t) => lim(courtOdds(z, t) + (skill(z.me, 'nerve') - 10) * 0.03 + 0.05, 0.05, 0.9), run: (z, t) => { noise(z.w, z.o, 'rackets', 7); known(z.w, z.o, 2, -3); return win(z, t, lim(courtOdds(z, t) + (skill(z.me, 'nerve') - 10) * 0.03 + 0.05, 0.05, 0.9), 0.2, 34); } },
});
function win(z: Z, t: number, p: number, cut: number, leash = 52): string {
  const { w } = z, g = w.outfits[t], had = dealOf(w, t), from = had && w.outfits[had.to], man = had && contact(w, had), b = boss(w, g); (z.v.tried ??= {})[t] = w.day + 90;
  if (!z.rng.chance(p)) { if (man && z.rng.chance(0.6)) { remember(w, man.id, z.me.id, { kind: 'slight', act: 'poached_man', w: 9 }); return `${b ? nm(b) : 'He'} said that ${b ? he(b) : 'he'}'d think about it, and thought about it out loud to ${nm(man)}.`; } return `${b ? nm(b) : 'He'} was very polite. ${b ? He(b) : 'He'} said that they were not looking.`; }
  if (had) { drop(w, had); if (from) (from.grudges ??= {})[z.o!.id] = (from.grudges[z.o!.id] ?? 0) + 12; if (man) remember(w, man.id, z.me.id, { kind: 'slight', act: 'poached_man', w: 14 }); }
  strike(z.c, g, z.o!, { capo: z.me.rank === 'capo' ? z.me.id : undefined, depth: 'record', cut, leash }); known(w, z.o, 1, 1);
  return `${cap(g.name)} are with you. ${from ? `They used to be with ${from.name}, who have not been told yet, and will be.` : 'They had been with nobody, and one of them asked if there was a badge.'}`;
}
const patron = (z: Z) => (leads(z.w, z.o) && dealOf(z.w, z.o!.id) ? undefined : '');
const pd = (z: Z) => dealOf(z.w, z.o!.id)!;
acts('pt', {
  visit: { label: 'Pay your respects', hint: 'Go in person, with something in a box.', hours: 1, price: (z) => era(z.w, 15), can: patron, run: (z) => { const d = pd(z), k = contact(z.w, d); d.leash = lim(d.leash + 7); if (k) remember(z.w, k.id, z.me.id, { kind: 'bond', act: 'paid_respects', w: 6, stack: 200 }); return `${k ? nm(k) : 'He'} opened the box, and shut it, and offered you one of your own cakes.`; } },
  deeper: { label: (z) => (pd(z).depth === 'paying' ? 'Ask to be on record' : 'Ask to be close'), hint: (z) => DEPTHS[pd(z).depth === 'paying' ? 'record' : 'close'].hint, hours: 1, can: (z) => patron(z) ?? (pd(z).depth === 'close' ? '' : pd(z).leash < 50 ? 'He does not think that well of you yet.' : undefined), run: (z) => { const d = pd(z); d.depth = d.depth === 'paying' ? 'record' : 'close'; if (d.depth === 'close') d.war = true; d.cut += 0.02; return d.depth === 'record' ? 'He said it in front of the barber, so it is official.' : 'He put his hand on the back of your neck and left it there. When they fight, you fight. When there are chairs, one of you may get one.'; } },
  short: { label: 'Send a thin envelope', hint: 'Keep half of it this month. They count.', hard: true, can: patron, run: (z) => { const d = pd(z), n = Math.max(era(z.w, 20), members(z.w, z.o!).length * 6 * d.cut * 4); z.o!.cash += n; d.leash = lim(d.leash - 14); if (z.rng.chance(0.4)) { const k = contact(z.w, d); if (k) remember(z.w, k.id, z.me.id, { kind: 'slight', act: 'thin_envelope', w: 9 }); return 'He weighed it in his hand and asked after your health.'; } return `Nobody said a word. There is ${$(n)} more in the box, and you have gone off your food.`; } },
  cut: { label: 'Ask him to take less', hint: 'You need a reason, or a name.', hours: 1, can: (z) => patron(z) ?? (pd(z).cut <= 0.1 ? 'He would laugh.' : undefined), odds: (z) => lim(0.15 + pd(z).leash / 170 + cred(orgOf(z.w, z.o!)) / 200, 0.05, 0.85), run: (z) => { const d = pd(z); if (z.rng.chance(lim(0.15 + d.leash / 170 + cred(orgOf(z.w, z.o!)) / 200, 0.05, 0.85))) { d.cut = Math.max(0.1, d.cut - 0.04); return `"${Math.round(d.cut * 100)}," he said, "and you never tell the others."`; } d.leash = lim(d.leash - 5); return 'He told you a story about a dog that asked for less leash. It wasn\'t a long story, and the dog did not come out of it well.'; } },
  leave: { label: 'Stop paying', hint: 'You answer to nobody, from today. So does he.', hard: true, can: patron, run: (z) => { const d = pd(z), t = z.w.outfits[d.to], k = contact(z.w, d); drop(z.w, d); if (k) remember(z.w, k.id, z.me.id, { kind: 'betrayal', act: 'walked_out', w: 16 }); (t.grudges ??= {})[z.o!.id] = (t.grudges[z.o!.id] ?? 0) + 14; known(z.w, z.o, 6, 5); if (v2(z.w).small) v2(z.w).small!.refused = z.w.day; return 'On the first of the month nobody went. You all sat there and listened to the clock. At six o\'clock somebody said, "Well, that\'s that," and opened a bottle.'; } },
});
acts('po', { set: { label: 'Change the rule on paying two families', hint: 'What a gang of yours may pay to other people.', can: (z) => (leads(z.w, z.o) && orgOf(z.w, z.o!).tier <= 2 ? undefined : ''), subs: () => (Object.keys(POLICIES) as PolicyKey[]).map((k) => ({ key: k, ...POLICIES[k] })), run: (z, _t, a) => { orgOf(z.w, z.o!).policy = a as PolicyKey; return `${POLICIES[a as PolicyKey].label}. It went round the gangs in a day, and was slightly different by the end of it.`; } } });

export function gangsView(z: Z) {
  const { w, o } = z; if (!o) return { mine: [], patron: null, court: [] };
  const row = (d: Deal) => { const g = w.outfits[d.gang], b = boss(w, g), org = orgOf(w, g), k = contact(w, d); return { id: d.id, gang: g.id, name: g.name, boss: b?.id, who: k?.id, tier: TIERS[org.tier].label, men: members(w, g).length, places: venuesOf(w, g).length, hood: w.hoods[org.hood].name, depth: DEPTHS[d.depth], cut: Math.round(d.cut * 100), leash: Math.round(d.leash), word: leashWord(d.leash), since: yearsAgo(w, d.since), acts: offers(z, d.id, 'af.visit', 'af.gift', 'af.deeper', 'af.ease', 'af.more', 'af.take', 'af.hand', 'af.drop') }; };
  const top = z.me.rank === 'boss' || z.me.rank === 'underboss' || z.me.rank === 'consigliere', all = under(w, o), d = leads(w, o) ? dealOf(w, o.id) : undefined, k = d && contact(w, d);
  return {
    mine: orgOf(w, o).tier <= 2 ? (top ? all : all.filter((x) => contact(w, x)?.id === z.me.id)).map(row) : [], name: patronName(w, o), policy: { key: orgOf(w, o).policy, ...POLICIES[orgOf(w, o).policy] }, set: offers(z, 0, 'po.set'),
    patron: d ? { to: w.outfits[d.to].name, id: d.to, who: k?.id, depth: DEPTHS[d.depth], cut: Math.round(d.cut * 100), word: leashWord(d.leash), leash: Math.round(d.leash), two: v2(w).deals.filter((x) => x.gang === o.id).length > 1, acts: offers(z, 0, 'pt.visit', 'pt.deeper', 'pt.cut', 'pt.short', 'pt.leave') } : null,
    court: ['capo', 'underboss', 'boss', 'consigliere'].includes(z.me.rank) && orgOf(w, o).tier <= 2 ? orgs(w, 2, 3).filter((g) => orgOf(w, g).tier > orgOf(w, o).tier && patronOf(w, g)?.id !== o.id && (o.turf.includes(orgOf(w, g).hood) || orgOf(w, g).presence > 40)).slice(0, 10).map((g) => ({ gang: g.id, name: g.name, boss: boss(w, g)?.id, tier: TIERS[orgOf(w, g).tier].label, men: members(w, g).length, hood: w.hoods[orgOf(w, g).hood].name, with: patronOf(w, g)?.name, acts: offers(z, g.id, 'ct.court', 'ct.office', 'ct.scare') })) : [],
  };
}
export const leashWord = (n: number) => (n > 80 ? 'would walk into the river for you' : n > 62 ? 'solid' : n > 45 ? 'content enough' : n > 28 ? 'looking about' : 'one bad month from gone');

export const affiliates: Part = {
  key: 'affiliates', wire,
  found: (c) => { const { w, rng } = c; for (const g of orgs(w, 2, 3)) if (rng.chance(orgOf(w, g).tier === 2 ? 0.6 : 0.62)) { const t = suitor(c, g); if (t) strike(c, g, t, { depth: rng.chance(0.25) ? 'close' : rng.chance(0.6) ? 'record' : 'paying', leash: rng.int(34, 74), cut: rng.pick([0.1, 0.15, 0.15, 0.2]) }); } for (const d of v2(w).deals) if (d.depth === 'close') d.war = true; },
  month: monthly, pages: { gangs: gangsView },
};
