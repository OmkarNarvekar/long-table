// What a man in an office can be asked for, and how it is paid: with what he owes, with the envelope (one thing a season), or with
// money on the day. An honest man takes no money. He may still pay a debt, and a priest will always take something for the poor.
import type { Outfit, Person, Seat, SeatKind, Venue } from '../types';
import { fmtMonth, YEAR } from '../calendar';
import { hatred, has, isAlive, isInside, P, recompute, rel, remember, type Ctx } from '../world';
import { nm, he, his, He, him } from '../text';
import { settleFavour } from '../favours';
import { members } from '../outfits';
import { AGENCY_LABEL, addHeat, addOutfitHeat, addOutrage, casesAgainst, closeCase, openCase } from '../law';
import { moveSentiment, venuesOf } from '../street';
import { releaseFromPrison } from '../prison';
import { fillSeat, payFor, touchHolds, vacate } from '../seats';
import { UNIONS } from '../data/seats';
import { JOB } from '../data/jobs';
import { ext } from '../ext';
import { makeJob } from '../jobs';
import { deskAt, cap, cost, covers, mine, money, owes, paper as print, short, spend, answersFor, type Mine } from '../force/kit';
import { raidOn } from '../force/precinct';
import type { Sub } from '../force/collar';
import type { Pay } from '../force/services';
import { called, cool, coolOn, fill, holderOf, log, offices, offOf, officeById, pays, rivals, rivalOwner, SEASON, seeOff, stands, warm } from './kit';

type W = Ctx['w'];
interface Ask {
  key: string; kinds: SeatKind[]; size: number; again: number; label: string; hint: string;
  /** An honest man would do it too. */ fair?: boolean;
  /** Only for the men who speak for the outfit. */ top?: boolean;
  /** He pays you, so there is no price. */ free?: boolean;
  subs?: (w: W, m: Mine, s: Seat, h: Person) => Sub[]; block?: (w: W, m: Mine, s: Seat, h: Person) => string | undefined; show?: (w: W, m: Mine, s: Seat) => boolean;
  run: (c: Ctx, m: Mine, s: Seat, h: Person, arg: string) => string;
}
const asSub = (p: Person, hint?: string): Sub => ({ key: String(p.id), label: nm(p), hint });
const openIn = (w: W, oid: number, ok: (v: Venue) => boolean): Venue[] => w.venues.filter((v) => v.owner === oid && v.racket && !((v.closedUntil ?? 0) > w.day) && ok(v)).sort((a, b) => b.tier - a.tier || a.id - b.id);
const trades = (s: Seat) => UNIONS.find((u) => u.key === s.key)?.rackets ?? [];
const foes = (w: W, m: Mine, ok: (v: Venue) => boolean): Sub[] => rivals(w, m).map((o) => ({ o, n: openIn(w, o.id, ok).length })).filter((x) => x.n > 0).slice(0, 5).map((x) => ({ key: String(x.o.id), label: cap(x.o.name), hint: `${x.n} ${x.n === 1 ? 'place' : 'places'} he could reach` }));
/** Somebody always finds out in the end, or does not. */
const wind = (c: Ctx, m: Mine, o: Outfit, p: number, n: number): string => { if (!c.rng.chance(p)) return ''; (o.grudges ??= {})[m.o.id] = (o.grudges[m.o.id] ?? 0) + n; return ` ${cap(o.name)} know who asked for it.`; };
const shut = (c: Ctx, vs: Venue[], lo: number, hi: number) => { for (const v of vs) v.closedUntil = Math.max(v.closedUntil ?? 0, c.w.day + c.rng.int(lo, hi)); };
const names = (vs: Venue[]) => (vs.length < 2 ? vs[0]?.name ?? 'nothing' : `${vs.slice(0, -1).map((v) => v.name).join(', ')} and ${vs[vs.length - 1].name}`);
const inside = (w: W, oid: number, key?: string) => members(w, w.outfits[oid]).filter((q) => q.inside && !q.inside.pretrial && (!key || q.inside.prison === key)).sort((a, b) => b.standing - a.standing);
const left = (w: W, q: Person) => { const y = (q.inside!.until - w.day) / YEAR; return y >= 1.5 ? `${Math.round(y)} years to go` : y >= 0.9 ? 'a year to go' : 'months to go'; };
const files = (w: W, m: Mine, fed: boolean) => casesAgainst(w, m.o.id).filter((v) => v.knownBy.includes(m.o.id) && (fed ? v.agency !== 'police' && v.agency !== 'da' : v.agency === 'police' || v.agency === 'da') && v.evidence.some((e) => !e.lost));
const fileSubs = (w: W, m: Mine, fed: boolean): Sub[] => files(w, m, fed).map((v) => ({ key: String(v.id), label: `The case ${AGENCY_LABEL[v.agency]} ${v.agency === 'tax' ? 'have' : 'has'}`, hint: v.why }));
const lose = (c: Ctx, m: Mine, arg: string, n: number, fed: boolean): string => {
  const { w } = c, v = files(w, m, fed).find((x) => x.id === Number(arg));
  if (!v) return 'There is nothing left in it worth losing.';
  const ev = v.evidence.filter((e) => !e.lost).sort((a, b) => b.w - a.w).slice(0, n);
  for (const e of ev) e.lost = true;
  if (!v.evidence.some((e) => !e.lost) && v.phase !== 'indicted') { closeCase(c, v, 'There was nothing left to bring.', false); return ' There is nothing left in the file, so there isn\'t a file.'; }
  return ` It was ${ev.map((e) => e.what).join(', and ')}. It isn't there now.`;
};

const ASKS: Ask[] = [
  // ---- the unions
  { key: 'strike', kinds: ['union'], size: 40, again: 200, label: 'Call a stoppage on somebody', hint: 'Every place they have in {his} trades that {he} can reach is shut for a month or more.', subs: (w, m, s) => foes(w, m, (v) => trades(s).includes(v.racket!)),
    run: (c, m, s, h, arg) => { const o = c.w.outfits[Number(arg)], vs = openIn(c.w, o.id, (v) => trades(s).includes(v.racket!)).slice(0, 4); shut(c, vs, 28, 55); paper(c, s, `The men walked out at ${names(vs)}. ${cap(o.name)} are said to be losing money by the hour. ${called(s, h)} says it is about the drinking water.`, [h]); return `The men put down their tools at ${names(vs)} at ten in the morning. It's about the drinking water. ${He(h)} thought of that in the cab.${wind(c, m, o, 0.4, 16)}`; } },
  { key: 'loan', kinds: ['union'], size: 0, again: 400, free: true, top: true, label: 'Borrow from the pension fund', hint: 'Ten months of {his} envelope, in cash, today. A year to pay it back with a fifth on top.', block: (w, m, s, h) => (seeOff(w, s).loan ? 'You owe the fund already.' : stands(w, m, s, h) < 45 ? `${He(h)} lends to friends, and you aren't there yet.` : undefined),
    run: (c, m, s, h) => { const n = payFor(c.w, s) * 10; m.o.cash += n; offOf(c.w, s).loan = { left: 12, per: Math.round(n * 1.2 / 12) }; (c.w.ledger ??= []).push({ day: c.w.day, line: 'a loan from the pension fund', amount: n }); return `${money(n)}, in a grip, from a room with a picture of a clipper ship. You signed for a mattress factory. It's ${money(Math.round(n * 1.2 / 12))} a month for a year, and ${called(s, h)} would like you to think about the widows.`; } },
  { key: 'books', kinds: ['union', 'ward', 'council'], size: 12, again: 120, label: 'Put a man of yours on the books', hint: 'A wage, a card and a reason to be up in the morning. He cools down, and he owes you.', subs: (w, m) => members(w, m.o).filter((q) => q.id !== m.p.id && !isInside(w, q) && (q.rank === 'associate' || q.rank === 'soldier') && (m.top || q.capo === m.p.capo || q.capo === m.p.id)).sort((a, b) => (b.heat ?? 0) - (a.heat ?? 0)).slice(0, 5).map((q) => asSub(q, (q.heat ?? 0) >= 25 ? 'the police know his name' : undefined)),
    run: (c, m, s, h, arg) => { const q = P(c.w, Number(arg))!; addHeat(q, -30); q.wealth += cost(c.w, 200); remember(c.w, q.id, m.p.id, { kind: 'debt', act: 'gave_work', w: 14 }); return `${nm(q)} is ${s.kind === 'union' ? 'a checker, second class' : 'an inspector of kerbs'}. ${He(q)} has a card with ${his(q)} photograph on it, and ${he(q)} has shown it to everybody, twice. When a policeman asks ${him(q)} what ${he(q)} does now, ${he(q)} can say.`; } },
  { key: 'load', kinds: ['union'], size: 10, again: 100, label: 'Where the good loads are', hint: 'A checker with a pencil. There will be a truck on your board, and nobody else will know about it.', show: (_w, _m, s) => trades(s).includes('hijacking'),
    run: (c, m, s, h) => { const j = makeJob(c, JOB.truck, m.p, m.p.hood, 'tip', h.id); j.expires = c.w.day + 60; return `A checker wrote a number on a matchbook and left the matchbook. It's a truck, and what's in it, and where the driver stops for pie. It is on your board.`; } },
  // ---- the wards and City Hall
  { key: 'padlocks', kinds: ['ward'], size: 20, again: 60, label: 'Get the padlocks off', hint: 'Every place of yours in the ward that is shut opens tomorrow.', subs: undefined, block: (w, m, s) => (venuesOf(w, m.o).some((v) => s.hoods.includes(v.hood) && (v.closedUntil ?? 0) > w.day) ? undefined : 'Nothing of yours is shut in {his} ward.'),
    run: (c, m, s) => { const vs = venuesOf(c.w, m.o).filter((v) => s.hoods.includes(v.hood) && (v.closedUntil ?? 0) > c.w.day); for (const v of vs) v.closedUntil = undefined; return `A man came with a bunch of keys and a form. It had been a clerical error, all of it. ${cap(names(vs))} ${vs.length === 1 ? 'is' : 'are'} open.`; } },
  { key: 'inspect', kinds: ['ward', 'council'], size: 30, again: 150, label: 'Send the inspectors to somebody', hint: 'Drains, wiring, exits. Two or three places shut until somebody finds the right form.', subs: (w, m, s) => foes(w, m, (v) => !s.hoods.length || s.hoods.includes(v.hood)),
    run: (c, m, s, _h, arg) => { const o = c.w.outfits[Number(arg)], vs = openIn(c.w, o.id, (v) => !s.hoods.length || s.hoods.includes(v.hood)).slice(0, 3); shut(c, vs, 21, 45); return `Four men with clipboards went into ${names(vs)} and found a drain. They have never seen a drain like it. It's all shut while they write to somebody about it.${wind(c, m, o, 0.35, 12)}`; } },
  { key: 'votes', kinds: ['ward', 'union'], size: 30, again: 200, label: 'Deliver the vote', hint: 'Worth more than any amount of posters.', show: (w) => races(w).length > 0, subs: (w) => races(w),
    run: (c, _m, s, h, arg) => { const e = (c.w.elections ?? []).find((x) => x.winner === -1 && x.candidates.some((y) => y.id === Number(arg))), cd = e?.candidates.find((x) => x.id === Number(arg)); if (cd) cd.share += s.kind === 'ward' ? 0.09 : 0.06; return `${called(s, h)} wrote the name on ${his(h)} cuff. They'll come out for ${nm(P(c.w, Number(arg)))}, the lame and the halt, and several who moved to Ohio.`; } },
  { key: 'licence', kinds: ['ward', 'council'], size: 26, again: 200, label: 'A licence for one of your places', hint: 'It becomes a business, with a till, and it can wash money from now on.', subs: (w, m, s) => venuesOf(w, m.o).filter((v) => v.racket && !v.front && answersFor(w, m, v) && (!s.hoods.length || s.hoods.includes(v.hood))).slice(0, 6).map((v) => ({ key: String(v.id), label: cap(v.name) })),
    run: (c, _m, _s, _h, arg) => { const v = c.w.venues.find((x) => x.id === Number(arg))!; v.front = true; v.heat *= 0.5; return `${cap(v.name)} has a licence in a frame. There's a seal on it. You could sell umbrellas in there, and for the look of the thing somebody ought to.`; } },
  { key: 'contract', kinds: ['council', 'mayor'], size: 34, again: 240, label: 'A city contract', hint: 'One of your places does the city\'s business for a season. A lump of clean money, and trade is up.', subs: (w, m) => venuesOf(w, m.o).filter((v) => v.racket && answersFor(w, m, v) && !((v.closedUntil ?? 0) > w.day)).sort((a, b) => b.tier - a.tier).slice(0, 6).map((v) => ({ key: String(v.id), label: cap(v.name) })),
    run: (c, m, _s, _h, arg) => { const v = c.w.venues.find((x) => x.id === Number(arg))!, n = cost(c.w, 700 * v.tier); v.boostUntil = Math.max(v.boostUntil ?? 0, c.w.day + 180); m.o.clean += n; (c.w.ledger ??= []).push({ day: c.w.day, line: 'a city contract (clean)', amount: n }); return `There were sealed bids. Yours was opened last, and it was a dollar under. ${cap(v.name)} is supplying the city with something, and the first cheque was ${money(n)}, with the city's crest on it.`; } },
  { key: 'phone', kinds: ['mayor', 'governor'], size: 50, again: 240, label: 'Make a telephone call about you', hint: 'Your outfit\'s heat comes down hard, and the papers find something else to be angry about.',
    run: (c, m, s, h) => { addOutfitHeat(m.o, -16); addHeat(m.p, -10); if (c.w.law) c.w.law.outrage = Math.max(0, c.w.law.outrage - 8); return `${called(s, h)} telephoned downtown and asked how the traffic was. ${cap(he(h))} asked about the traffic for ten minutes, and then ${he(h)} said your name once. Nobody's desk has your folder on it this morning.`; } },
  { key: 'name', kinds: ['mayor', 'governor'], size: 60, again: 700, top: true, label: 'Put a friend in an office', hint: 'Somebody is thanked for his service. Whoever comes next knows who to thank.', subs: (w, m, s) => offices(w).filter((x) => (s.kind === 'mayor' ? ['clerk', 'council', 'judge'] : ['parole', 'warden', 'judge']).includes(x.kind) && x.holder !== undefined && !pays(w, m, x)).slice(0, 6).map((x) => ({ key: String(x.id), label: x.title, hint: rivalOwner(w, m, x) ? `${cap(rivalOwner(w, m, x)!.name)} have him now` : undefined })),
    run: (c, m, _s, _h, arg) => { const { w } = c, x = officeById(w, arg)!, old = holderOf(w, x)!; const q = seatFriend(c, m, x, 'removed'); return `${called(x, old)} was given a dinner and a clock. ${nm(q)} has the office now, and came round the same evening to say thank you, with ${his(q)} hat in ${his(q)} hand.`; } },
  // ---- the church
  { key: 'rectory', kinds: ['priest'], size: 12, again: 45, fair: true, label: 'Hide somebody in the rectory', hint: 'Two months over the sacristy. Nobody kicks that door in, and the police forget a face.', subs: (w, m) => [m.p, ...members(w, m.o).filter((q) => q.id !== m.p.id && !isInside(w, q) && ((q.heat ?? 0) >= 25 || w.wars.some((x) => !x.ended && (x.a === m.o.id || x.b === m.o.id))) && (m.top || q.capo === m.p.capo || q.capo === m.p.id)).sort((a, b) => (b.heat ?? 0) - (a.heat ?? 0)).slice(0, 4)].map((q) => (q.id === m.p.id ? { key: String(q.id), label: 'Yourself' } : asSub(q))),
    run: (c, m, s, h, arg) => { const q = P(c.w, Number(arg))!; q.hiding = Math.max(q.hiding ?? 0, c.w.day + 60); addHeat(q, -22); if (q.id !== m.p.id) remember(c.w, q.id, m.p.id, { kind: 'debt', act: 'looked_after_me', w: 16 }); return `${q.id === m.p.id ? 'You have' : `${nm(q)} has`} the little room over the sacristy, with a cot and a picture of St. Sebastian. The housekeeper does a good soup. ${called(s, h)} rings the bell himself at six, right under the floor.`.replace('bell himself', h.sex === 'f' ? 'bell herself' : 'bell himself'); } },
  { key: 'peace', kinds: ['priest', 'bishop'], size: 22, again: 100, fair: true, label: 'Get a grudge against you dropped', hint: 'He sits with the man, and with the man\'s mother. Most of it goes.', subs: (w, m, s) => haters(w, m, s).map((q) => asSub(q, hatred(w, q.id, m.p.id) >= 40 ? 'wants you dead' : 'can\'t hear your name')),
    run: (c, m, s, h, arg) => { const { w } = c, q = P(w, Number(arg))!, r = rel(w, q.id, m.p.id); for (const x of r.mems) if (x.kind === 'wound' || x.kind === 'humiliation' || x.kind === 'slight' || x.kind === 'betrayal') x.w = Math.round(x.w * 0.45); recompute(r); if (q.vendetta?.target === m.p.id && hatred(w, q.id, m.p.id) < 40) q.vendetta = undefined; return `${called(s, h)} went to see ${nm(q)} three evenings running, and on the third ${his(q)} mother was there. ${He(q)} will nod to you in the street. ${He(q)} won't like it, but ${his(q)} mother will be watching ${his(q)} neck.`; } },
  { key: 'pulpit', kinds: ['priest', 'bishop'], size: 14, again: 120, fair: true, label: 'A kind word from the pulpit', hint: 'The parish hears that you are a good son. They complain less, and the street cools.',
    run: (c, m, s, h) => { const hs = s.hoods.length ? s.hoods : m.o.turf; for (const k of hs) { moveSentiment(c.w, k, m.o.id, s.kind === 'priest' ? 11 : 6, 0); if (c.w.hoodState[k]) c.w.hoodState[k].heat *= 0.75; } m.p.standing = Math.min(100, m.p.standing + 1); return `${called(s, h)} spoke on Sunday about the good Samaritan, and looked at your pew the whole way through. Eleven women have kissed you since. One of them has been trying to have you arrested for years.`; } },
  { key: 'witness', kinds: ['priest'], size: 34, again: 200, label: 'Speak to a witness', hint: 'Somebody saw something, and comes to Mass. A witness goes out of a case against you.', subs: (w, m) => casesAgainst(w, m.o.id).filter((v) => v.knownBy.includes(m.o.id) && v.evidence.some((e) => !e.lost && e.kind === 'witness')).map((v) => ({ key: String(v.id), label: `The case ${AGENCY_LABEL[v.agency]} ${v.agency === 'tax' ? 'have' : 'has'}` })),
    run: (c, _m, s, h, arg) => { const e = casesAgainst(c.w, mine(c.w)!.o.id).find((v) => v.id === Number(arg))?.evidence.filter((x) => !x.lost && x.kind === 'witness').sort((a, b) => b.w - a.w)[0]; if (e) e.lost = true; return `${called(s, h)} asked the witness what good it would do. It was dark, now that the witness thinks about it, and there was a hat. The District Attorney's man has been told about the hat.`; } },
  { key: 'wash', kinds: ['bishop'], size: 0, free: true, top: true, again: 200, label: 'Put cash through the building fund', hint: 'As much as {he} can take without a new cathedral. Ninety-four cents come back clean on the dollar.', block: (w, m, s, h) => (stands(w, m, s, h) < 45 ? `${He(h)} would want to know you better.` : m.o.cash < 4000 ? 'There isn\'t enough cash in the house to be worth a candle.' : undefined),
    run: (c, m, s, h) => { const n = Math.round(Math.min(m.o.cash - 2000, payFor(c.w, s) * 30)); m.o.cash -= n; m.o.clean += Math.round(n * 0.94); c.w.metrics.laundered += n; return `${money(n)} went in as pennies from the faithful, and came out as an invoice for marble. ${called(s, h)} has not asked where the pennies had been. There really is some marble.`; } },
  { key: 'letter', kinds: ['bishop'], size: 40, again: 240, fair: true, label: 'Write a letter for a man inside', hint: 'Good character, a sick mother. A quarter comes off his time.', subs: (w, m) => inside(w, m.o.id).slice(0, 5).map((q) => asSub(q, left(w, q))),
    run: (c, m, s, h, arg) => { const q = P(c.w, Number(arg))!, i = q.inside!; i.until = Math.round(c.w.day + (i.until - c.w.day) * 0.75); q.prisonUntil = i.until; if (i.parole !== undefined) i.parole = Math.min(i.parole, Math.round(c.w.day + (i.until - c.w.day) / 3)); remember(c.w, q.id, m.p.id, { kind: 'debt', act: 'got_me_out', w: 12 }); return `${called(s, h)} wrote two pages in ${his(h)} own hand about ${nm(q)}'s devotion. He has ${left(c.w, q)} now. He has asked what devotion, so as to have the story straight.`; } },
  { key: 'absolve', kinds: ['bishop'], size: 55, again: 400, fair: true, label: 'Call off a man with a cause', hint: 'Somebody in an office has made you his life\'s work. {He} asks him, as a Christian, to find another.', show: (w, m) => offices(w).some((x) => x.crusade?.against === m.o.id), subs: (w, m) => offices(w).filter((x) => x.crusade?.against === m.o.id && holderOf(w, x)).map((x) => ({ key: String(x.id), label: `${called(x, holderOf(w, x)!)}`, hint: x.title })),
    run: (c, _m, s, h, arg) => { const x = officeById(c.w, arg)!, q = holderOf(c.w, x)!; if (!c.rng.chance(0.65)) return `${called(x, q)} heard ${called(s, h)} out, and kissed the ring, and said no.`; x.crusade = undefined; touchHolds(); return `${called(s, h)} had ${called(x, q)} to lunch. It was fish. By the coffee ${he(q)} could see that there were other sinners in the city.`; } },
  // ---- the papers
  { key: 'kill', kinds: ['editor'], size: 26, again: 120, label: 'Lose a story about you', hint: 'Your outfit cools, and so does the city.',
    run: (c, m, s, h) => { addOutfitHeat(m.o, -10); if (c.w.law) c.w.law.outrage = Math.max(0, c.w.law.outrage - 6); return `It was set in type, with your name in capitals. ${called(s, h)} dropped the tray. You've been sent the capitals, in a cigar box.`; } },
  { key: 'print', kinds: ['editor', 'columnist'], size: 30, again: 140, label: 'Print something about somebody', hint: 'Photographs, addresses, and a question for the police. Heat for them.', subs: (w, m) => rivals(w, m).slice(0, 5).map((o) => ({ key: String(o.id), label: cap(o.name) })),
    run: (c, m, s, h, arg) => { const o = c.w.outfits[Number(arg)]; addOutfitHeat(o, s.kind === 'editor' ? 15 : 9); addOutrage(c.w, 3, o.id); const b = P(c.w, o.boss); if (b) { b.standing = Math.max(0, b.standing - 3); addHeat(b, 8); } paper(c, s, `Who are ${o.name}, and why does nobody ask? There was a photograph of ${b ? nm(b) : 'a man'} eating.`, [b, h]); return `It ran for three days, with a photograph of ${b ? nm(b) : 'one of them'} eating a lobster. The lobster was what did it. People wrote in.${wind(c, m, o, 0.4, 14)}`; } },
  { key: 'ruin', kinds: ['editor', 'columnist'], size: 48, again: 300, label: 'Finish a man in an office', hint: 'Somebody who takes another family\'s money. It is all true, which saves time.', subs: (w, m) => offices(w).filter((x) => rivalOwner(w, m, x) && holderOf(w, x) && x.weight < 9 && x.kind !== 'editor').slice(0, 6).map((x) => ({ key: String(x.id), label: called(x, holderOf(w, x)!), hint: `${x.title}. ${cap(rivalOwner(w, m, x)!.name)} pay for him.` })),
    run: (c, m, _s, _h, arg) => { const { w } = c, x = officeById(w, arg)!, q = holderOf(w, x)!, o = rivalOwner(w, m, x); if (!c.rng.chance(0.7)) return `They printed it, and ${called(x, q)} sued. ${He(q)} is still at the desk, and is putting up new curtains.${o ? wind(c, m, o, 0.7, 14) : ''}`; w.metrics.scandals++; vacate(c, x, 'removed'); fillSeat(c, x, 'appointed'); return `Every envelope was in it, with the dates. ${called(x, q)} said that the money was for a sick horse. There is a new name on the door.${o ? wind(c, m, o, 0.4, 16) : ''}`; } },
  { key: 'puff', kinds: ['columnist'], size: 12, again: 120, label: 'A few lines about you', hint: 'Your standing goes up, and the street reads it aloud.',
    run: (c, m, s, h) => { m.p.standing = Math.min(100, m.p.standing + 4); moveSentiment(c.w, m.p.hood, m.o.id, 6, 0); return `${called(s, h)} saw you at supper, in a grey suit, sending a bottle to an old lady. You weren't there, and don't own a grey suit. Three men have stood up for you since.`; } },
  // ---- the courts
  { key: 'evidence', kinds: ['judge', 'da'], size: 46, again: 180, label: 'Throw something out of a case', hint: 'The best thing they have on you turns out to have been got the wrong way.', subs: (w, m) => fileSubs(w, m, false),
    run: (c, m, s, h, arg) => `${called(s, h)} read it with ${his(h)} glasses on, and with ${his(h)} glasses off, and it wouldn't do.${lose(c, m, arg, s.kind === 'da' ? 2 : 1, false)}` },
  { key: 'free', kinds: ['judge'], size: 24, again: 60, label: 'Let one of your men go', hint: 'He is up before {him} in the morning, and home for lunch.', subs: (w, m) => members(w, m.o).filter((q) => q.id !== m.p.id && ((!q.inside && (q.prisonUntil ?? 0) > w.day + 3) || q.inside?.pretrial)).slice(0, 5).map((q) => asSub(q)),
    run: (c, m, s, h, arg) => { const q = P(c.w, Number(arg))!; if (q.inside) releaseFromPrison(c, q, 'bail'); q.prisonUntil = undefined; remember(c.w, q.id, m.p.id, { kind: 'debt', act: 'got_me_out', w: 14 }); return `${called(s, h)} asked ${nm(q)} if ${he(q)} was sorry, and ${he(q)} said what for, and ${he(h)} said that that would do.`; } },
  { key: 'warrant', kinds: ['judge'], size: 38, again: 180, label: 'Sign a warrant for somebody\'s place', hint: 'The police have to go. It has {his} name at the bottom.', subs: (w, m) => foes(w, m, () => true),
    run: (c, m, _s, _h, arg) => { const o = c.w.outfits[Number(arg)], v = openIn(c.w, o.id, () => true)[0], d = v && deskAt(c.w, v.hood); if (!v || !d) return 'They had nothing open.'; return `${raidOn(c, d, o, openIn(c.w, o.id, (x) => d.hoods.includes(x.hood)).slice(0, 2), { arrest: 0.85, days: [40, 90] }).text}${wind(c, m, o, 0.35, 14)}`; } },
  { key: 'interest', kinds: ['da'], size: 50, again: 300, label: 'Take an interest in somebody', hint: 'A case, a stenographer, and a room to keep them in.', subs: (w, m) => rivals(w, m).filter((o) => !casesAgainst(w, o.id).some((v) => v.agency === 'da')).slice(0, 5).map((o) => ({ key: String(o.id), label: cap(o.name) })),
    run: (c, m, s, h, arg) => { const o = c.w.outfits[Number(arg)]; openCase(c, 'da', o, 'a letter with no name on it'); addOutfitHeat(o, 8); return `${called(s, h)} has had a letter with no name on it. It was nine pages. ${He(h)} has given it to a young man with no friends, who has read it four times.${wind(c, m, o, 0.3, 14)}`; } },
  { key: 'list', kinds: ['clerk'], size: 16, again: 90, label: 'Read you the grand jury list', hint: 'Every file with your name in it, and whether somebody of yours is talking.',
    run: (c, m, _s, h) => { const { w } = c, all = casesAgainst(w, m.o.id), rat = all.flatMap((v) => v.sources).map((id) => P(w, id)).find((q) => q && isAlive(q) && q.outfitId === m.o.id); for (const v of all) if (!v.knownBy.includes(m.o.id)) v.knownBy.push(m.o.id); if (rat) { const l = w.law!; const x = (l.suspicion[m.o.id] ??= {}); x[rat.id] = Math.min(100, (x[rat.id] ?? 0) + 45); }
      return `${nm(h)} read it out in a churchyard with ${his(h)} back to you. ${all.length ? `There ${all.length === 1 ? 'is one file' : `are ${all.length} files`}.` : 'There is no file.'} ${rat ? `And somebody at your table has been in to see them. The page has only a letter on it, and the letter is ${rat.last[0]}.` : 'Nobody of yours has been in to see them.'}`; } },
  { key: 'page', kinds: ['clerk'], size: 30, again: 180, label: 'Lose a page', hint: 'It was there on Tuesday.', subs: (w, m) => fileSubs(w, m, false), run: (c, m, _s, h, arg) => `${nm(h)} had the file on a window sill, and there was a wind.${lose(c, m, arg, 1, false)}` },
  // ---- the prisons
  { key: 'cell', kinds: ['warden', 'guards'], size: 14, again: 60, label: 'Look after a man of yours', hint: 'A cell to himself, a job in the warm, and people stand up when he comes in.', subs: (w, m, s) => inside(w, m.o.id, s.key).slice(0, 5).map((q) => asSub(q, left(w, q))),
    run: (c, m, _s, _h, arg) => { const q = P(c.w, Number(arg))!; q.inside!.juice = Math.min(95, q.inside!.juice + 18); q.health = Math.min(100, q.health + 10); remember(c.w, q.id, m.p.id, { kind: 'debt', act: 'looked_after_inside', w: 14 }); return `${nm(q)} has the end cell, with a rug. ${He(q)} works in the library, which has eleven books. ${He(q)} has read one of them, and says ${he(q)} can see now why they're kept in there.`; } },
  { key: 'hard', kinds: ['warden', 'guards'], size: 20, again: 90, label: 'Make it hard for somebody else\'s man', hint: 'He loses his cell, his job and his friends.', subs: (w, m, s) => rivals(w, m).flatMap((o) => inside(w, o.id, s.key).slice(0, 2)).slice(0, 5).map((q) => asSub(q, cap(w.outfits[q.outfitId!].name))),
    run: (c, m, _s, _h, arg) => { const q = P(c.w, Number(arg))!, o = c.w.outfits[q.outfitId!]; q.inside!.juice = Math.max(0, q.inside!.juice - 25); q.health = Math.max(20, q.health - 15); return `They found something in ${nm(q)}'s mattress, and then they found something in the next mattress. ${He(q)} is in a cell by the boilers with a man who sings.${wind(c, m, o, 0.3, 10)}`; } },
  { key: 'hearing', kinds: ['parole'], size: 48, again: 150, label: 'Hear a man of yours early', hint: 'He must have done a fifth of his time. He wears a tie, and he is sorry.', subs: (w, m) => inside(w, m.o.id).filter((q) => q.id !== m.p.id && w.day - q.inside!.since >= (q.inside!.until - q.inside!.since) / 5).slice(0, 6).map((q) => asSub(q, left(w, q))),
    run: (c, m, _s, h, arg) => { const q = P(c.w, Number(arg))!; c.w.metrics.paroles++; releaseFromPrison(c, q, 'parole'); remember(c.w, q.id, m.p.id, { kind: 'debt', act: 'got_me_out', w: 24 }); return `The board sat for four minutes. ${nm(h)} asked ${nm(q)} what ${he(q)} had learned, and ${he(q)} said a trade. ${He(q)} was on the noon bus. Nobody asked which trade.`; } },
  { key: 'pardon', kinds: ['governor'], size: 95, again: 900, top: true, label: 'Pardon a man', hint: 'Whatever he did, he didn\'t.', subs: (w, m) => inside(w, m.o.id).filter((q) => q.id !== m.p.id).slice(0, 6).map((q) => asSub(q, left(w, q))),
    run: (c, m, s, h, arg) => { const q = P(c.w, Number(arg))!; c.w.metrics.pardons++; releaseFromPrison(c, q, 'pardon'); addOutrage(c.w, 6, m.o.id); remember(c.w, q.id, m.p.id, { kind: 'debt', act: 'got_me_out', w: 34 }); return `${called(s, h)} signed it at Christmas, with nine others, and a horse thief for balance. ${nm(q)} came home with the paper in ${his(q)} teeth, because ${he(q)} had a bag in each hand.`; } },
  // ---- the federal men
  { key: 'feds', kinds: ['usattorney', 'tax', 'narcotics', 'fbi'], size: 40, again: 200, label: 'What they have on you', hint: 'All of it, from the inside.',
    run: (c, m, _s, h) => { const all = casesAgainst(c.w, m.o.id).filter((v) => v.agency !== 'police' && v.agency !== 'da'); for (const v of all) if (!v.knownBy.includes(m.o.id)) v.knownBy.push(m.o.id); return all.length ? `${nm(h)} left a newspaper on a bench. Inside it: ${all.map((v) => `${AGENCY_LABEL[v.agency]}, over ${v.why}`).join('; ')}.` : `${nm(h)} left a newspaper on a bench. There was nothing in it but the news.`; } },
  { key: 'fedlose', kinds: ['usattorney', 'tax', 'narcotics', 'fbi'], size: 75, again: 300, label: 'Lose something of theirs', hint: 'They have a great many cabinets.', subs: (w, m) => fileSubs(w, m, true), run: (c, m, _s, h, arg) => `${nm(h)} had it sent to Baltimore for copying, and Baltimore has never heard of it.${lose(c, m, arg, 1, true)}` },
  { key: 'point', kinds: ['usattorney', 'tax', 'narcotics', 'fbi'], size: 50, again: 300, fair: true, label: 'Point them at somebody worse', hint: 'Names, dates and a map. {He} would have got there in the end.', subs: (w, m) => rivals(w, m).slice(0, 5).map((o) => ({ key: String(o.id), label: cap(o.name) })),
    run: (c, m, _s, h, arg) => { const o = c.w.outfits[Number(arg)]; addOutfitHeat(o, 18); return `${nm(h)} thanked you for the map. ${cap(o.name)} have two men in hats across the road now, and the men have brought a flask.${wind(c, m, o, 0.35, 18)}`; } },
];
export const ASK = Object.fromEntries(ASKS.map((x) => [x.key, x]));

/** The votes still to be counted. */
function races(w: W): Sub[] {
  return (w.elections ?? []).filter((e) => e.winner === -1 && e.day >= w.day - 5).flatMap((e) => e.candidates.filter((x) => P(w, x.id)).map((x) => ({ key: String(x.id), label: nm(P(w, x.id)), hint: `for ${e.office}` }))).slice(0, 8);
}
function haters(w: W, m: Mine, s: Seat): Person[] {
  const out: { q: Person; n: number }[] = [];
  for (const id of w.idx?.full ?? []) { const q = w.people[id]; if (!isAlive(q) || q.id === m.p.id || isInside(w, q) || (s.hoods.length && !s.hoods.includes(q.hood))) continue; const n = hatred(w, id, m.p.id); if (n >= 12) out.push({ q, n }); }
  return out.sort((a, b) => b.n - a.n || a.q.id - b.q.id).slice(0, 5).map((x) => x.q);
}
/** The office goes to somebody who knows who to thank. */
export function seatFriend(c: Ctx, m: Mine, x: Seat, how: string): Person {
  vacate(c, x, how);
  const q = fillSeat(c, x, 'appointed', true);
  q.traits = q.traits.filter((t) => t !== 'honest');
  x.payroll[m.o.id] = Math.round(payFor(c.w, x) * 0.6);
  touchHolds();
  warm(c.w, x, 25);
  return q;
}
const paper = (c: Ctx, s: Seat, text: string, who: (Person | undefined)[]) => print(c.w, text, who, 2, true, undefined, s.inst === 'press' ? 'press' : 'seat');

// ---------------------------------------------------------------- the price, and the asking

export const askPrice = (w: W, m: Mine, s: Seat, h: Person, size: number): number =>
  Math.max(cost(w, size * 6), Math.round(payFor(w, s) * size / 12 * (has(h, 'greedy') ? 1.25 : 1) * (1.4 - stands(w, m, s, h) / 160) / 10) * 10);
export const reach = (w: W, m: Mine, s: Seat, h: Person): string | undefined => {
  if (pays(w, m, s) || owes(w, h) || ((s.kind === 'priest' || s.kind === 'ward') && s.hoods.includes(m.p.hood))) return undefined;
  const r = m.top ? 9 : m.p.rank === 'capo' ? 5 : m.p.rank === 'soldier' ? 3 : 0;
  return s.weight <= r ? undefined : fill(h, m.p.rank === 'associate' ? '{He} doesn\'t know you from the coat stand.' : 'Your name isn\'t big enough for {him}. Your boss\'s is.');
};

export interface AskView { key: string; label: string; hint: string; block?: string; subs?: Sub[]; pays: Pay[] }
/** Everything he could do for the player today. */
export function asksFor(w: W, s: Seat): AskView[] {
  const m = mine(w), h = holderOf(w, s);
  if (!m || !h) return [];
  const far = reach(w, m, s, h), foe = s.crusade?.against === m.o.id, honest = has(h, 'honest'), st = stands(w, m, s, h), them = rivalOwner(w, m, s), on = pays(w, m, s), env = coolOn(w, `oe:${s.id}`), f = owes(w, h);
  return ASKS.filter((a) => a.kinds.includes(s.kind) && (!a.show || a.show(w, m, s))).map((a) => {
    const subs = a.subs?.(w, m, s, h), again = coolOn(w, `oa:${s.id}:${a.key}`), price = askPrice(w, m, s, h, a.size);
    const block = far ?? (foe ? '{He} has made you {his} business. {He} won\'t hear it.' : undefined) ?? (a.top && !m.top ? 'That is for the head of the house to ask.' : undefined) ?? (them && !on && !f ? `{He} is ${them.name}'s {man}.` : undefined)
      ?? (st < 8 ? '{He} has had enough of you.' : undefined) ?? (honest && !a.fair && !on ? '{He} would throw you down the stairs.' : undefined) ?? (subs && !subs.length ? 'There is nobody to ask it for.' : undefined) ?? a.block?.(w, m, s, h)
      ?? (again > w.day ? `{He} did that for you lately. Ask again in ${fmtMonth(again)}.` : undefined);
    const ways: Pay[] = [];
    if (!a.free) {
      if (on) ways.push({ key: 'account', label: 'It\'s what the envelope is for', block: env > w.day ? `One thing a season. Ask again in ${fmtMonth(env)}.` : st < Math.min(70, a.size * 0.7) ? fill(h, '{He} isn\'t that fond of you yet. See to what {he} wants.') : undefined });
      if (f) ways.push({ key: 'owed', label: fill(h, '{He} owes you'), block: covers(f.size) < a.size ? 'What you are owed doesn\'t stretch that far.' : undefined });
      if (!honest || s.inst === 'church') ways.push({ key: 'cash', label: `${money(price)}${s.inst === 'church' ? ', for the poor' : ''}`, block: short(w, price) });
      if (!ways.length) ways.push({ key: 'owed', label: 'Nothing you have', block: fill(h, '{He} takes no money, and {he} owes you nothing. See to what {he} wants first.') });
    }
    return { key: a.key, label: fill(h, a.label), hint: fill(h, h.sex === 'f' ? a.hint.replace(/^He sits/, 'She sits') : a.hint), block: block && fill(h, block), subs, pays: ways };
  });
}

/** Ask for it. */
export function askFor(c: Ctx, s: Seat, key: string, pay: string | undefined, arg: string | undefined): string {
  const { w } = c, m = mine(w), h = holderOf(w, s), a = ASK[key], v = asksFor(w, s).find((x) => x.key === key);
  if (!m || !h || !a || !v) return 'Not now.';
  if (v.block) return v.block;
  const t = arg ?? v.subs?.[0]?.key ?? '';
  if (v.subs && !v.subs.some((x) => x.key === t)) return 'Not that one.';
  if (!a.free) {
    const p = v.pays.find((x) => x.key === pay) ?? v.pays[0];
    if (p.block) return p.block;
    if (p.key === 'cash') { const n = askPrice(w, m, s, h, a.size); spend(w, n, `${nm(h)}, for a service`); if (s.inst !== 'church') h.wealth += n; }
    else if (p.key === 'account') { cool(w, `oe:${s.id}`, SEASON); warm(w, s, -a.size / 7); }
    else { const f = owes(w, h); if (!f) return 'Nothing is owed.'; settleFavour(c, f, true, h, m.p, 'did what was asked of them'); }
  }
  cool(w, `oa:${s.id}:${key}`, a.again);
  const text = a.run(c, m, s, h, t);
  if (!a.free) ext.leaned(c, h.id, a.size, v.label);
  log(w, `${called(s, h)}: ${v.label.charAt(0).toLowerCase()}${v.label.slice(1)}${v.subs ? ` (${v.subs.find((x) => x.key === t)?.label})` : ''}. It was done.`, s.id);
  return text;
}
