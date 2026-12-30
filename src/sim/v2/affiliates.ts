// Who stands behind whom. A gang belongs to one capo under a deal with parts, or pays and nothing more; an outfit's real
// weight is the gangs that would come if it called. This file keeps the deals, the leash, the poaching, the gangs that decide
// they have had enough together, and the day a family sends for you.
import { nameOf } from './regard';
import { yearsAgo, He, he, nm } from '../text';
import { bumpGen, remember } from '../world';
import { director } from '../director';
import { Caller, type Offer } from '../directors/caller';
import { heard, unheard } from '../again';
import { KINDS } from './data/kinds';
import { TIERS } from './data/tiers';
import { fold } from './gangs';
import type { Deal, PolicyKey } from './types';
import { acts, anew, another, big, boss, cap, cred, era, free, hands, has, isAlive, known, lean, leads, lim, loyalty, me, members, mine, nid, note, noise, offers, officeOf, orgOf, orgs, P, pay, raise, skill, tell, v2, venuesOf, $, type Ctx, type Outfit, type Part, type Person, type World, type Z } from './kit';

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
export const drop = (w: World, d: Deal) => { v2(w).deals = v2(w).deals.filter((x) => x !== d); };

// ------------------------------------------------------------------ months

function monthly(c: Ctx) {
  const { w, rng } = c, v = v2(w);
  v.deals = v.deals.filter((d) => { const g = w.outfits[d.gang], t = w.outfits[d.to]; return g && t && !g.dissolved && !t.dissolved && orgOf(w, g).tier > 1; });
  for (const d of v.deals.slice()) {
    const g = w.outfits[d.gang], to = w.outfits[d.to], k = contact(w, d), gb = boss(w, g);
    // a deal belongs to the man who made it: if he is gone, it may go with him
    if (d.capo !== undefined && k?.id !== d.capo) { d.capo = k?.rank === 'capo' ? k.id : undefined; d.leash = lim(d.leash - rng.int(8, 26)); if (hands(w, g)) tell(c, anew(c, 'v2:yourman:title', ['The man you dealt with', 'You\'ll be dealing with somebody else']), `${another(c, 'v2:yourman', [`Your man at ${to.name} is gone, and what he had promised you was in his head.`, `You rang ${to.name} and asked for your man, and somebody put a hand over the receiver. He's gone. Nothing that he told you was ever written down.`, `${cap(to.name)} sent a boy to say that your man there won't be coming any more. The boy didn't know what you'd been promised, and didn't want to.`])} ${k ? another(c, 'v2:yourman:next', [`You are to talk to ${nm(k)} from now on. ${He(k)} says that ${he(k)}'ll look into it.`, `It's ${nm(k)} now. ${He(k)} has your name down with the wrong initial.`, `${nm(k)} will see you instead. ${He(k)} has asked what you pay, and looked surprised at it.`]) : anew(c, 'v2:yourman:none', ['Nobody has said who you are to talk to now.', 'They\'ll let you know whom to see. They didn\'t say when.'])}`); }
    const due = Math.max(4, members(w, g).length * 6 + venuesOf(w, g).length * 40) * d.cut * (g.small ? 1 : 2);
    const paid = Math.min(Math.max(0, g.cash), due); g.cash -= paid; to.cash += paid * 0.6; if (k) { if (k.id === w.player.charId) pay(w, paid * 0.4, `from ${g.name}`); else k.wealth += paid * 0.4; }
    const many = k ? gangsOf(w, k).length : 0;
    d.leash = lim(d.leash + (52 - d.leash) * 0.02 + (d.cut > 0.2 ? -1.2 : d.cut < 0.13 ? 0.7 : 0) - Math.max(0, many - 3) * 0.35 + (k && has(k, 'just') ? 0.5 : 0) - (k && (has(k, 'greedy') || has(k, 'cruel')) ? 0.5 : 0) + (d.insult && w.day - d.insult < 400 ? -0.8 : 0));
    if (hands(w, g) || hands(w, to) && k?.id === w.player.charId && d.leash > 25) continue;
    if (d.depth === 'paying' && d.leash > 66 && rng.chance(0.06)) d.depth = 'record';
    else if (d.depth === 'record' && d.leash > 76 && orgOf(w, g).tier <= 3 && rng.chance(0.05)) { d.depth = 'close'; d.war = true; }
    if (d.leash < 18 && rng.chance(0.14) && !hands(w, g)) { drop(w, d); if (gb && k) remember(w, k.id, gb.id, { kind: 'betrayal', act: 'walked_out', w: 12 }); if (mine(w) === to) tell(c, anew(c, 'v2:fewer:title', ['One fewer', 'They have stopped paying']), another(c, 'v2:fewer', [`${cap(g.name)} have stopped paying. ${gb ? `${nm(gb)} sent back the last man with his hat on backwards.` : 'The last man you sent came back without his hat.'}`, `${cap(g.name)} were to have paid on Friday. Your man came back with the envelope, and there was a button in it.`, `${cap(g.name)} don't pay any more. It's painted on their shutter, so that nobody has to go in and ask.`])); }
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
const suitor = (c: Ctx, g: Outfit, not?: number): Outfit | undefined => c.rng.weighted(suitors(c.w, g, not), (x) => x.n)?.o;
function suitors(w: World, g: Outfit, not?: number): { o: Outfit; n: number }[] {
  const h = orgOf(w, g).hood;
  return orgs(w, 1, 2).filter((o) => o.id !== g.id && o.id !== not && orgOf(w, o).tier < orgOf(w, g).tier && !hands(w, o) && patronOf(w, o)?.id !== g.id).map((o) => ({ o, n: (orgOf(w, o).tier === 1 ? 3 : 1) * (o.turf.includes(h) ? 3 : 1) * (o.heritage === g.heritage ? 2 : 1) * (0.4 + patronName(w, o) / 80) * (KINDS[orgOf(w, o).kind].policy === 'open' ? 1.5 : 1) }));
}
/** How likely it is that somebody has a word with a gang that isn't happy where it is. */
const poached = (d: Deal) => (0.025 * (45 - d.leash)) / 20;
function poaching(c: Ctx) {
  const { w, rng } = c;
  for (const d of v2(w).deals.slice()) {
    const g = w.outfits[d.gang], from = w.outfits[d.to]; if (d.leash > 42 || hands(w, g) || !rng.chance(poached(d))) continue; // the player's own is asked himself (SUIT_CALLS)
    const to = suitor(c, g, from.id); if (!to) continue;
    const k = contact(w, d);
    if (k?.id === w.player.charId && !w.player.auto) { const b = boss(w, g); raise(c, 'v2_poached', { gang: g.id, to: to.id, ...(b ? { head: b.id } : {}) }); continue; }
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
    if (n.until <= w.day && mine(w)?.id === n.outfit) tell(c, 'They are one of us now', another(c, 'v2:bench', [`The men who came over with ${n.name} have done their time on the bench. They vote, they can sit down, and one of them has already sat down in the wrong chair.`, `It has been long enough. The men who came over with ${n.name} have keys and a vote now. One of them cried, and put it down to the smoke.`]));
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
  const { w } = c, o = mine(w), g = v2(w).small;
  if (!g || !o || !leads(w, o) || w.player.auto) return;
  const org = orgOf(w, o); if (org.tier === 1) return;
  const v = g.invited; if (!v || !director.clear(w)) return;
  const t = w.outfits[v.from]; if (!t || t.dissolved || dealOf(w, o.id)?.to === t.id) { g.invited = undefined; return; }
  if (v.stage === 0) { v.stage = 1; tell(c, 'Somebody has been asking', anew(c, 'v2:signs', SIGNS)); return; }
  if (v.stage === 1 && w.day - v.since > 25) { v.stage = 2; return; }
  if (v.stage === 2 && big(w)) { const capo = members(w, t).filter((p) => p.rank === 'capo' && free(w, p)).sort((a, b) => Number(b.hood === org.hood) - Number(a.hood === org.hood) || b.standing - a.standing)[0] ?? boss(w, t); if (capo) { const kind = org.noise.jobs > 45 ? 'warning' : org.tier <= 3 && cred(org) > 34 ? 'offer' : 'price'; raise(c, 'v2_lunch', { who: capo.id, from: t.id, kind }); } }
}

/** What comes to the player from the ones who would like his gang: a better friend than the one it has, or, if it has none, the first sign that a family
 *  has been asking about him. The rest of that follows by itself (`senses`). */
const SUIT_CALLS = new Caller('the ones who would like his gang', {
  offers: (c): Offer[] => {
    const { w, rng } = c, o = mine(w), g = w.v2?.small, out: Offer[] = []; if (!w.v2 || !o || !hands(w, o)) return out;
    for (const d of v2(w).deals) if (d.gang === o.id && w.outfits[d.to] && d.leash <= 42 && rng.chance(poached(d) * 1.1)) for (const { o: to, n } of suitors(w, o, d.to)) { const b = boss(w, to); out.push({ kind: 'v2_poach', with: { from: to.id, now: d.to, ...(b ? { head: b.id } : {}) }, weight: n, matters: 0.7 }); }
    const org = orgOf(w, o), name = nameOf(w, o); if (!g || org.tier === 1 || g.invited || dealOf(w, o.id) || w.day - (g.refused ?? -900) <= 500 || (name <= 20 && org.noise.jobs <= 45) || !rng.chance(0.05 + name / 550)) return out;
    const t = suitor(c, o), text = unheard(c, 'v2:signs', SIGNS); if (t && orgOf(w, t).tier === 1) out.push({ kind: 'v2_note', with: { title: 'Somebody has been asking', text }, matters: 0.8, taken: () => { heard(w, 'v2:signs', SIGNS, text); g.invited = { from: t.id, stage: 1, since: w.day }; } });
    return out;
  },
});

// ------------------------------------------------------------------ what can be pressed

const deal = (z: Z, t: number) => v2(z.w).deals.find((d) => d.id === t);
const theirs = (z: Z, t: number) => { const d = deal(z, t); return d && z.o && d.to === z.o.id && (contact(z.w, d)?.id === z.me.id || z.me.rank === 'boss' || z.me.rank === 'underboss') ? undefined : ''; };
const gb = (z: Z, t: number) => { const d = deal(z, t); return d && boss(z.w, z.w.outfits[d.gang]); };
acts('af', {
  visit: { label: 'Go and see them', hint: 'Drink their terrible coffee. A gang that sees you is a gang that remembers whose it is.', hours: 2, can: theirs, run: (z, t) => { const d = deal(z, t)!, b = gb(z, t); d.leash = lim(d.leash + 9); if (b) remember(z.w, b.id, z.me.id, { kind: 'bond', act: 'kept_in_touch', w: 5, stack: 200 }); return anew(z.c, 'v2:visit', ['They had put out a tablecloth. It was a sheet.', 'They showed you a motorcycle. It has no engine. They are proud of it.', 'Somebody\'s mother made you eat twice.', 'They had an argument in front of you about who should sit nearest.']); } },
  ease: { label: 'Take less from them', hint: 'Your share goes down by 5%.', can: (z, t) => theirs(z, t) ?? ((deal(z, t)?.cut ?? 0) <= 0.08 ? 'It could hardly be less.' : undefined), run: (z, t) => { const d = deal(z, t)!; d.cut = Math.max(0.08, d.cut - 0.05); d.leash = lim(d.leash + 13); known(z.w, z.o, 0, 1); return `It's ${Math.round(d.cut * 100)}% now. They sent a cake.`; } },
  more: { label: 'Take more from them', hint: 'Your share goes up by 5%. They have to swallow it, and they\'ll taste it.', hard: true, can: (z, t) => theirs(z, t) ?? ((deal(z, t)?.cut ?? 0) >= 0.35 ? 'There is nothing left to take.' : undefined), run: (z, t) => { const d = deal(z, t)!; d.cut += 0.05; d.leash = lim(d.leash - 17); return `It's ${Math.round(d.cut * 100)}% now. The one who brings it now is the smallest of them.`; } },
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
    mine: orgOf(w, o).tier <= 2 ? all.map((x) => ({ ...row(x), yours: top || contact(w, x)?.id === z.me.id })).sort((a, b) => Number(b.yours) - Number(a.yours)) : [], name: patronName(w, o), policy: { key: orgOf(w, o).policy, ...POLICIES[orgOf(w, o).policy] }, set: offers(z, 0, 'po.set'),
    patron: d ? { to: w.outfits[d.to].name, id: d.to, who: k?.id, depth: DEPTHS[d.depth], cut: Math.round(d.cut * 100), word: leashWord(d.leash), leash: Math.round(d.leash), two: v2(w).deals.filter((x) => x.gang === o.id).length > 1, acts: offers(z, 0, 'pt.visit', 'pt.deeper', 'pt.cut', 'pt.short', 'pt.leave') } : null,
    court: ['capo', 'underboss', 'boss', 'consigliere'].includes(z.me.rank) && orgOf(w, o).tier <= 2 ? orgs(w, 2, 3).filter((g) => orgOf(w, g).tier > orgOf(w, o).tier && patronOf(w, g)?.id !== o.id && (o.turf.includes(orgOf(w, g).hood) || orgOf(w, g).presence > 40)).slice(0, 10).map((g) => ({ gang: g.id, name: g.name, boss: boss(w, g)?.id, tier: TIERS[orgOf(w, g).tier].label, men: members(w, g).length, hood: w.hoods[orgOf(w, g).hood].name, with: patronOf(w, g)?.name, acts: offers(z, g.id, 'ct.court', 'ct.office', 'ct.scare') })) : [],
  };
}
export const leashWord = (n: number) => (n > 80 ? 'would walk into the river for you' : n > 62 ? 'solid' : n > 45 ? 'content enough' : n > 28 ? 'looking about' : 'one bad month from gone');

export const affiliates: Part = {
  key: 'affiliates', wire: () => { director.hire(SUIT_CALLS); },
  found: (c) => { const { w, rng } = c; for (const g of orgs(w, 2, 3)) if (rng.chance(orgOf(w, g).tier === 2 ? 0.6 : 0.62)) { const t = suitor(c, g); if (t) strike(c, g, t, { depth: rng.chance(0.25) ? 'close' : rng.chance(0.6) ? 'record' : 'paying', leash: rng.int(34, 74), cut: rng.pick([0.1, 0.15, 0.15, 0.2]) }); } for (const d of v2(w).deals) if (d.depth === 'close') d.war = true; },
  month: monthly, pages: { gangs: gangsView },
};
