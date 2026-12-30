// Carrying messages. Big men don't telephone each other: somebody walks across the city with the words. He can deliver them, read them,
// change them, sell them, arrive a day late or lose them. What is in the envelope is real, and so is what comes of it.
import { director, type Cast } from '../../director';
import { Caller, type Offer } from '../../directors/caller';
import { declareWar } from '../../ops';
import { He, he, him, nm } from '../../text';
import { remember } from '../../world';
import { DELIVERED, ERRANDS, NO, READ_BADLY, READ_WELL, YES } from '../data/chairs';
import { rate, regardOf } from '../regard';
import type { Errand, ErrandKind } from '../types';
import { acts, anew, boss, cap, era, free, has, isAlive, known, lim, loyalty, me, mine, nid, orgOf, P, pay, skill, tell, $, type Ctx, type Outfit, type Person, type World, type Z } from '../kit';
import { atPeace, chance, city, grudge, headOf, hurt, isPower, jot, powers, put, standing } from './kit';
import { borderOf, found } from './captains';
import { agree, askLine, comeIn, type Terms, willing } from './pacts';

const E = (w: World, id: number) => city(w).errands.find((x) => x.id === id);
const ends = (w: World, x: Errand) => { city(w).errands = city(w).errands.filter((y) => y !== x); };
/** Would anybody hand him an envelope? He has to be free, small enough not to matter, and either known for it or not known at all. */
export function usable(w: World): boolean { const o = mine(w), p = me(w); return free(w, p) && !w.player.auto && (!o || orgOf(w, o).tier >= 3) && city(w).errands.length < 2 && w.day >= city(w).next && !w.pending.some((l) => l.kind === 'v2_carry'); }
/** The envelope, if the one who sends it would trust him with it at all. */
function envelope(c: Ctx, k: ErrandKind, from: Person, to: Person, more: Partial<Errand> = {}): Cast | undefined {
  const { w, rng } = c; if (from.outfitId === null || to.outfitId === null || loyalty(w, from.id, me(w).id) < -20) return undefined;
  const x: Errand = { id: nid(w), k, from: from.id, to: to.id, fo: from.outfitId, ao: to.outfitId, day: w.day, due: w.day + rng.int(5, 9), pay: era(w, 30 + rng.int(0, 5) * 5 + regardOf(w) * 1.5 + city(w).carried * 4), sold: [], ...more };
  return { e: JSON.stringify(x) };
}
const hush = (c: Ctx) => { city(c.w).next = c.w.day + c.rng.int(20, 45); };
/** Somebody has an offer to make. More often than not it goes by hand, and the hand may be the player's. */
export function courier(c: Ctx, o: Outfit, q: Outfit, t: Terms): boolean {
  const a = boss(c.w, o), b = boss(c.w, q); if (!a || !b || mine(c.w) === o || mine(c.w) === q || !c.rng.chance(0.6) || !usable(c.w)) return false;
  const x = envelope(c, 'offer', a, b, { pact: t }); if (!x || !director.bring(c, 'v2_carry', x)) return false;
  hush(c); return true;
}

/** What it says inside. */
export function inside(w: World, x: Errand): string {
  const c0 = P(w, x.about), b = c0 && borderOf(w, c0.id), e = x.pact?.against !== undefined ? w.outfits[x.pact.against] : undefined;
  return put(w, ERRANDS[x.k].inside, { m: P(w, x.to), n: P(w, x.from), c: c0, h: b?.hood, x: e, p: x.pact ? askLine(w, x.pact as Terms) : '' }, P(w, x.from));
}
/** Who has something to be carried this month, for the Director to choose from: a word about a captain, a last warning, a man who needs help. */
export const ERRAND_CALLS = new Caller('letters to be carried', {
  often: 0.45,
  offers: (c) => {
    const { w, rng } = c, out: Offer[] = []; if (!w.v2?.city || !usable(w)) return out;
    const ct = city(w), all = powers(w).filter((o) => o !== mine(w)), put = (k: ErrandKind, from: Person | undefined, to: Person | undefined, more?: Partial<Errand>) => { const x = from && to && envelope(c, k, from, to, more); if (x) out.push({ kind: 'v2_carry', with: x, taken: hush }); };
    { const b = rng.pick(ct.borders.filter((y) => [y.a, y.b].every((id) => id !== me(w).id))), p = b && P(w, b.a), o = p && p.outfitId !== null ? w.outfits[p.outfitId] : undefined, to = boss(w, o), from = o && boss(w, rng.pick(all.filter((q) => q !== o && q.id !== P(w, b!.b)?.outfitId && atPeace(w, q, o)))); if (p) put('warn', from, to, { about: p.id }); }
    { const o = rng.pick(all.filter((q) => { const l = headOf(w, q)?.line; return !!l && l.o !== undefined && ['repay', 'swallow', 'hold'].includes(l.k) && isPower(w, w.outfits[l.o]) && w.outfits[l.o] !== mine(w) && atPeace(w, q, w.outfits[l.o]) && grudge(q, w.outfits[l.o]) > 30; })), q = o && w.outfits[headOf(w, o)!.line.o!]; if (o && q) put('last', boss(w, o), boss(w, q)); }
    { const war = rng.pick(w.wars.filter((y) => !y.ended && isPower(w, w.outfits[y.a]) && isPower(w, w.outfits[y.b]))), o = war && w.outfits[rng.chance(0.5) ? war.a : war.b], e = war && o && w.outfits[war.a === o.id ? war.b : war.a], q = o && e && rng.pick(all.filter((y) => y !== o && y !== e && atPeace(w, y, o) && atPeace(w, y, e) && grudge(y, o) < 30)); if (o && e && q) put('call', boss(w, o), boss(w, q), { pact: { k: 'stand', against: e.id } }); }
    return out;
  },
});
function daily(c: Ctx) {
  const { w } = c, ct = w.v2?.city; if (!ct) return;
  for (const x of [...ct.errands]) { const a = P(w, x.from), b = P(w, x.to); if (!isAlive(a) || !isAlive(b)) { ends(w, x); tell(c, 'Nobody to give it to', `${isAlive(a) ? nm(b!) : nm(a!)} is dead, and you've still got the envelope. You burned it in the sink.`); } else if (x.due < w.day) late(c, x); }
}
/** The day went by, and it was still in his coat. */
function late(c: Ctx, x: Errand, lost = false): string {
  const { w, rng } = c, ct = city(w), a = P(w, x.from)!, b = P(w, x.to)!, o = w.outfits[x.fo], q = w.outfits[x.ao], believed = rng.chance(lim(0.3 + skill(me(w), 'cunning') / 40 + regardOf(w) / 300, 0.1, 0.85)); ends(w, x); ct.lost++; let s = '';
  if (x.k === 'offer' || x.k === 'call') { hurt(o, q, 9); jot(w, o, `${o.name} waited for a word from ${q.name}, and it didn't come`, `It was in an envelope, and the envelope was in ${nm(me(w))}'s coat.`); s = `${nm(a)} waited for an answer, and thinks that ${nm(b)} didn't trouble to send one.`; }
  if (x.k === 'last') { hurt(o, q, 22); s = `${nm(a)} had asked for an answer by a day, and it went by. ${He(a)} has drawn ${he(a) === 'he' ? 'his' : 'her'} own conclusion.`; }
  if (x.k === 'warn') s = `${nm(b)} never heard what ${he(b)} should have heard.`;
  const l = x.lose && P(w, x.lose.who); if (x.lose && isAlive(l)) { pay(w, x.lose.pay, `${nm(l)}, for a lost hat`); remember(w, l.id, me(w).id, { kind: 'debt', act: 'v2_lost_it', w: 18 }); rate(w, l, 14, 'talk', 'lost something, at the right moment, and never mentioned it again'); s += ` ${nm(l)} paid you ${$(x.lose.pay)}, and there's exactly one person who could ruin ${him(l)}. It's you.`; }
  if (!believed) { remember(w, a.id, me(w).id, { kind: 'slight', act: 'v2_lost_letter', w: 12 }); rate(w, a, -18, 'talk', ''); known(w, mine(w), 0, -4); s += ` ${He(a)} looked at you for a long time when you told ${him(a)} about the tram.`; } else s += ` You told ${him(a)} about the tram, and ${he(a)} believed it.`;
  if (!lost) tell(c, 'It\'s still in your coat', s); return s;
}
function deliver(c: Ctx, x: Errand): string {
  const { w, rng } = c, ct = city(w), a = P(w, x.from)!, b = P(w, x.to)!, o = w.outfits[x.fo], q = w.outfits[x.ao], out = [put(w, anew(c, 'v2:gave_it', DELIVERED), { m: b }, b)]; ends(w, x); if (!isPower(w, o) || !isPower(w, q)) return 'There was nobody there but a man packing plates.';
  const tight = x.torn && rng.chance(0.65), sum = x.pay * (tight ? 0.4 : 1); ct.carried++;
  if (tight) { out.push(`${He(b)} looked at the flap, and then at you.`); remember(w, b.id, me(w).id, { kind: 'slight', act: 'v2_read_it', w: 8 }); rate(w, a, -10, 'talk', ''); } else { rate(w, a, 9, 'talk', 'carried something across the city, and it got there, and nobody heard'); rate(w, b, 4, 'talk', 'came to the right door, and didn\'t stay'); known(w, mine(w), 0.5, 2); }
  if (x.k === 'offer' || x.k === 'call') {
    const t = x.pact as Terms, yes = !(x.bent === 'sour') && rng.chance(chance(willing(w, q, o, t, x.bent === 'sweet' ? 22 : 6)));
    if (yes) { out.push(put(w, rng.pick(YES), {}, b)); const e = t.against !== undefined ? w.outfits[t.against] : undefined, war = x.k === 'call' && e ? w.wars.find((y) => !y.ended && ((y.a === o.id && y.b === e.id) || (y.b === o.id && y.a === e.id))) : undefined; if (war) comeIn(c, q, war, o, 'He had been asked in writing, and the please was crossed out.'); else { const p = agree(c, o, q, t, x.k === 'call' ? 'He was in trouble, and had asked.' : 'It was put to him in a letter.', {}); if (x.read) ct.seen.push(p.id); } if (x.bent === 'sweet') { hurt(q, o, 6); out.push('He\'ll find out one day that it was never offered quite like that.'); } }
    else { out.push(x.bent === 'sour' ? `${He(b)} went red, from the collar up. "He says that to me?" It wasn't what had been written. It was what ${he(b)} read.` : rng.pick(NO)); if (x.bent === 'sour') { hurt(q, o, 26); hurt(o, q, 10); jot(w, q, `${q.name} have taken offence at something in a letter`, `It had been written again on the way, by ${nm(me(w))}.`); } }
  }
  if (x.k === 'warn') { const p = P(w, x.about), k = p && borderOf(w, p.id); if (p && k && x.bent !== 'sweet') { found(c, k, p); hurt(q, o, -10); out.push(`${He(b)} sent for ${nm(p)}. You passed ${him(p)} on the stairs.`); } else out.push(`${He(b)} said that it was very kind of them, and that it was nonsense.`); }
  if (x.k === 'last') { if (x.bent === 'sweet' || (x.bent !== 'sour' && rng.chance(lim(0.42 + (has(b, 'coward') ? 0.3 : 0) - (has(b, 'proud') ? 0.25 : 0), 0.08, 0.9)))) { hurt(o, q, -30); hurt(q, o, -6); out.push(`${He(b)} put on ${he(b) === 'he' ? 'his' : 'her'} coat. ${He(b)} was going to say that ${he(b)} was sorry, and was practising it.`); jot(w, q, `${nm(b)} went to see ${nm(a)}, and said that ${he(b)} was sorry`, 'There had been a letter, and it had a date in it.', true); } else { hurt(o, q, 34); out.push(`${He(b)} laughed until ${he(b)} had to sit down.`); if (rng.chance(0.55)) declareWar(c, o, q, 'an answer to a letter'); } }
  const got = Math.round(sum / 5) * 5; pay(w, got, `carrying something for ${nm(a)}`); out.push(tight ? `You were paid ${$(got)} of it.` : `You were paid ${$(got)}, and nobody said for what.`);
  const l = x.lose && P(w, x.lose.who); if (isAlive(l)) { remember(w, l.id, me(w).id, { kind: 'slight', act: 'v2_wouldnt_lose', w: 10 }); out.push(`${nm(l)} has heard that it got there.`); }
  return out.join(' ');
}

const x0 = (z: Z, t: number) => E(z.w, t);
const readOdds = (z: Z) => lim(0.48 + (skill(z.me, 'discretion') + skill(z.me, 'cunning') - 16) * 0.025, 0.12, 0.92);
/** Who would pay to know: the one it is about first, then whoever is no friend of either. */
function buyers(z: Z, x: Errand): Outfit[] { const { w } = z, own = [x.fo, x.ao], first = x.pact?.against ?? (x.about !== undefined ? P(w, borderOf(w, x.about)?.b)?.outfitId ?? undefined : undefined); return powers(w).filter((o) => !own.includes(o.id) && !x.sold.includes(o.id) && o !== mine(w) && (o.id === first || grudge(o, w.outfits[x.fo]) > 25 || grudge(o, w.outfits[x.ao]) > 25 || headOf(w, o)?.rows.fears?.o === x.fo || headOf(w, o)?.rows.fears?.o === x.ao)).sort((a, b) => Number(b.id === first) - Number(a.id === first)).slice(0, 4); }
const price = (w: World, x: Errand, o: Outfit) => Math.round((era(w, 90) * (x.pact?.against === o.id ? 3 : 1)) / 5) * 5;

acts('er', {
  give: { label: 'Take it to him', hint: 'Into the hand, and then leave.', hours: 1, can: (z, t) => (x0(z, t) ? undefined : ''), run: (z, t) => deliver(z.c, x0(z, t)!) },
  read: { label: 'Read it', hint: 'It\'s only stuck down.', hours: 1, tip: 'Discretion and cunning. Do it badly and he\'ll see that somebody has been at it. He\'ll pay you less, and he\'ll remember.', can: (z, t) => (x0(z, t) && !x0(z, t)!.read ? undefined : ''), odds: readOdds, run: (z, t) => { const x = x0(z, t)!; x.read = true; const ok = z.rng.chance(readOdds(z)); if (!ok) x.torn = true; return `${anew(z.c, `v2:read${ok}`, ok ? READ_WELL : READ_BADLY)} ${inside(z.w, x)}`; } },
  change: { label: 'Write it again', hint: 'A word here and there. It\'s his handwriting that takes the time.', hours: 2, tip: 'You need to have read it. Make it sweeter, and it\'s likelier to be agreed to. Make it an insult, and two people will fall out over something that neither of them wrote.', can: (z, t) => { const x = x0(z, t); return !x ? '' : !x.read ? 'You\'d have to know what it says.' : x.bent ? 'You\'ve done that. It\'s as good as you can make it.' : undefined; }, odds: (z) => lim(readOdds(z) + 0.08), subs: () => [{ key: 'sweet', label: 'Make it kinder', hint: 'He gives more than he meant to.' }, { key: 'sour', label: 'Make it an insult', hint: 'About the man\'s mother. It usually is.' }], run: (z, t, a) => { const x = x0(z, t)!; if (z.rng.chance(lim(readOdds(z) + 0.08))) { x.bent = a as 'sweet' | 'sour'; return a === 'sweet' ? 'You found a "gladly" for him, and an "always". It reads like a man who has been ill, and got better.' : 'You put in one word, about his mother. You were rather proud of the g.'; } x.torn = true; return 'It looked like a letter from a child. You put the old one back, with thumbprints on it.'; } },
  sell: { label: 'Sell what\'s in it', hint: 'There\'s somebody who\'d like to know.', hours: 1, tip: 'You need to have read it. Whoever it\'s about pays the most. The letter can still be delivered afterwards. If it ever comes out that it was you, it will be remembered.', can: (z, t) => { const x = x0(z, t); return !x ? '' : !x.read ? 'You\'d have to know what it says.' : undefined; }, subs: (z, t) => buyers(z, x0(z, t)!).map((o) => ({ key: String(o.id), label: cap(o.name), hint: `About ${$(price(z.w, x0(z, t)!, o))}.` })), run: (z, t, a) => {
    const { w, rng } = z, x = x0(z, t)!, o = w.outfits[Number(a)], b = boss(w, o)!, n = price(w, x, o), us = nm(z.me); x.sold.push(o.id); pay(w, n, `${o.name}, for something that you'd read`); for (const id of [x.fo, x.ao]) { hurt(o, w.outfits[id], x.pact?.against === o.id ? 20 : 6); const r = headOf(w, o); if (r) r.sour[id] = Math.min(40, (r.sour[id] ?? 0) + 14); }
    jot(w, o, `${o.name} have started to count the men who go in and out of ${w.outfits[x.fo].name}'s door`, `${us} had read a letter, and had sold them what was in it.`); rate(w, b, 8, 'talk', 'knows things, and has a price for them'); const traced = rng.chance(lim(0.3 - skill(z.me, 'cunning') / 60, 0.05, 0.3)); if (traced) { for (const id of [x.from, x.to]) if (isAlive(P(w, id))) remember(w, id, z.me.id, { kind: 'betrayal', act: 'v2_sold_it', w: 24 }); rate(w, P(w, x.from), -40, 'talk', ''); known(w, z.o, 2, -10); }
    return `${nm(b)} listened with ${he(b) === 'he' ? 'his' : 'her'} eyes shut, and then counted out ${$(n)}. "You were never here," ${he(b)} said.${traced ? ` Somebody had seen you go in, though, and ${nm(P(w, x.from)!)} has been told.` : ''}`;
  } },
  lose: { label: 'Lose it', hint: 'Down a drain. These things happen.', hard: true, tip: 'It never gets there. Whoever was waiting will draw his own conclusions, and he\'ll want to know what became of it.', can: (z, t) => (x0(z, t) ? undefined : ''), run: (z, t) => late(z.c, x0(z, t)!, true) },
});

export function errandsView(z: Z) {
  const { w } = z; return city(w).errands.map((x) => ({ id: x.id, from: x.from, who: x.to, fromOf: w.outfits[x.fo]?.name, toOf: w.outfits[x.ao]?.name, days: Math.max(0, x.due - w.day), pay: x.pay, inside: x.read ? inside(w, x) : undefined, torn: !!x.torn, bent: x.bent, lose: x.lose && { by: x.lose.who, pay: x.lose.pay } }));
}
export { daily, standing };
