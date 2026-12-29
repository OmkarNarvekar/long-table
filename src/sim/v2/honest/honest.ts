// An honest life: a start that belongs to nobody, the sub-director that brings what happens to somebody who keeps a shop, and whoever
// turns letters away that take it for granted that he's a crook. The shop is in shop.ts, Sundays in table.ts, the envelope in envelope.ts.
import { Card } from '../../cards/card';
import { HAPPENINGS, type Happening } from './happening';
import { addWords } from '../../cards/say';
import type { Stage } from '../../cards/stage';
import { director, SubDirector, type Pitch, type Scene, type StandIn } from '../../director';
import { beginLife } from '../../paths';
import { makePerson } from '../../gen';
import { age, bumpGen } from '../../world';
import type { NewGameOpts } from '../../gen';
import { acts, cap, era, free, isAlive, lim, me, mine, offers, P, pay, raise, tell, v2, yearOf, type Ctx, type Part, type World, type Z } from '../kit';
import { STAND } from './data/stand';
import { GUESTS } from './data/guests';
import { LIKES, PRICE, GOODS, WAGE, SIDES } from './data/words';
import { TRADE, UP } from './data/trades';
import { arrive, envelopeMonth, envelopeView, ENVELOPE_CARDS } from './envelope';
import './results';
import { draws, hire, isShut, limit, open, rate, seats, settled, share, shopActs, shopMonth, tradeOf, wayOf, weather, need, worth } from './shop';
import { did, first, honestOf, hooks, isHonest, jotShop, named, side } from './state';
import { fresh } from './fresh';
import { fade, invite } from './table';
import type { Side } from './types';

// ---------------------------------------------------------------- what happens

addWords({ thing: (s: Stage) => hooks(s.w).find((h) => h.knows === s.p('who')?.id)?.t ?? 'Something you did.', shopname: (s: Stage) => first(s.w)?.name ?? 'the shop' });

/** Letters that belong to the other trade: the Corner's, the night's, and errands for people with a boss. */
const CROOKED = /^(cn_|v2_carry|v2_begin|v2_gate|v2_taken|v2_teach|pl_|of_|op_|war|faction|commission|st_(tribute|kick_up|envelope_run|bathtub|drive_the_old_man|big_hit|legal_fund|sit_down|sent_for|out_of_town|alibi|pushcarts|dirty_cop|rival_drink|merchant_loan|hours|bail|cousin|nephew|old_friend)|sly_|v2_barrels|v2_job|job_)/;
const HIS_OWN: StandIn = { takes: (c, s) => isHonest(c.w) && CROOKED.test(s.id) };

class HonestLife extends SubDirector {
  readonly name = 'the honest life';
  readonly claim = 2;
  scenes(): Scene[] { return [...HAPPENINGS, ...ENVELOPE_CARDS, ...STAND.scenes()]; }
  standIns(): StandIn[] { return [HIS_OWN]; }
  ready(c: Ctx) { const h = honestOf(c.w); return isHonest(c.w) && !!first(c.w) && free(c.w, me(c.w)) && c.w.day - h!.since > 50 && c.w.day - (h!.had.last ?? -99) > 55; }
  pitches(c: Ctx): Pitch[] { return HAPPENINGS.filter((x) => x.open_(c)).map((x) => ({ scene: x, weight: x.weight(c) * 2.4, matters: 0.6 })); }
  chosen(c: Ctx, p: Pitch) { const h = honestOf(c.w)!; h.had.last = c.w.day; h.had[(p.scene as Happening).key] = c.w.day; }
}

// ---------------------------------------------------------------- the start, and the months

function start(c: Ctx, o: NewGameOpts, year?: number) {
  beginLife(c, { path: 'boat', heritage: o.heritage ?? 'italian', firstName: o.firstName, houseName: o.houseName }, year);
  const { w } = c, p = me(w); w.pending = []; p.born -= Math.round(6.3 * 365); p.role = 'shopkeeper'; p.traits = p.traits.filter((t) => t !== 'offtheboat'); p.skills.acumen = Math.max(p.skills.acumen, 10); p.skills.presence = Math.max(p.skills.presence, 9); p.standing = 6; p.ambition = { kind: 'legit', since: w.day };
  // the ones who came over with him are his brothers and sisters, and their mother came too
  const kin = Object.values(w.people).filter((q) => isAlive(q) && q.houseId === p.houseId), oldest = Math.max(...kin.map((q) => age(w, q)));
  const mother = makePerson(c, { sex: 'f', age: oldest + c.rng.int(19, 26), heritage: p.heritage, houseId: p.houseId, last: p.last, hood: p.hood, tier: 'full', role: 'homemaker' });
  for (const q of kin) { q.mother = mother.id; mother.children.push(q.id); }
  bumpGen(w);
  v2(w).start = 'shop'; const h = v2(w).honest = fresh(w), live = ['bakery', 'grocer', 'cafe', 'tailor', 'barber', 'ice'].filter((k) => (TRADE[k].to ?? 9999) > yearOf(w.day)), s = open(c, c.rng.pick(live.length ? live : ['coffee']), p.hood); p.wealth = era(w, 130);
  h.loan = { owed: era(w, 620), pays: era(w, 14), since: w.day, missed: 0 }; invite(c); raise(c, 'v2_h_begin', { shop: s.id }, true);
}
const BEGIN = new Card('v2_h_begin', {
  stamp: 'THE FIRST MORNING', art: 'door', waits: null, title: 'It\'s yours, and the bank\'s', words: `The key sticks. You've got {shopname}, a loan from a man with a pencil behind his ear, and enough in the tin for about nine weeks. It isn't light yet. Somebody has already looked in at the window, and gone away, and come back.\n\nYou don't belong to anybody. There are people in this city who'd like to change that, and some of them have very good manners.`,
  answers: { price: { say: `Be the cheapest on the street.`, hint: `People will come. You'll be tired.`, does: [(s) => { first(s.w)!.price = 0; first(s.w)!.custom *= 1.15; }], ends: `There was a queue by nine. You'd counted wrong, and you gave eleven people the wrong change, and nine of them told you.` }, good: { say: `Make something that people will talk about.`, hint: `It costs more. It gets round.`, does: [(s) => { first(s.w)!.goods = 2; named(first(s.w), 6); }], ends: `The first one through the door was an old woman. She tried it standing up, with her eyes shut, and then she went out without a word. She came back with her sister.` }, plain: { say: `Open the door, and say good morning.`, hint: `You can change anything about it later.`, does: [(s) => named(first(s.w), 3)], ends: `You said it forty times. By the evening some of them had begun to say it first.` } },
});

function monthly(c: Ctx) {
  const { w, rng } = c, h = honestOf(w), p = me(w); if (!h) return;
  if (h.over === undefined && p.outfitId !== null) { h.over = w.day; did(w, `Went in with ${mine(w)?.name ?? 'some people'}.`); }
  shopMonth(c); if (w.player.auto) { if (isHonest(w)) auto(c); return; }
  if (!isHonest(w)) return;
  fade(w); invite(c); if (h.had.till && h.had.till > w.day) pay(w, era(w, 65), 'Mondays and Fridays');
  if (!h.envelope && w.day - h.since > 24 && rng.chance(h.had.envelope ? 0.03 : 1)) { h.had.envelope = 1; arrive(c); } else envelopeMonth(c);
  const s = first(w), low = (Object.keys(h.sides) as Side[]).find((k) => h.sides[k] < 9);
  if (s && low && rng.chance(0.3)) { if (low === 'city') { s.shut = w.day + 12; side(w, 'city', 12); tell(c, 'There\'s a paper on the door', 'It was there when you got in. It has a stamp on it, and it says that you\'re shut for twelve days, for a reason that has a number. Nobody at City Hall can find the number. You haven\'t been anybody\'s friend down there for some time.'); } else if (low === 'trade') { h.supply = Math.min(2.2, h.supply + 0.35); side(w, 'trade', 10); jotShop(w, 'Your supplier was short this month, and it was you that he was short for.'); } else if (h.envelope) h.envelope.press = lim(h.envelope.press + 14); }
  if (h.had.seat && w.day - h.had.seat < 1460) side(w, 'city', 2);
}
/** Left to itself, the shop is minded sensibly. */
function auto(c: Ctx) { const { w } = c, h = honestOf(w)!; fade(w); for (const s of h.shops) while (s.hands.length < need(s)) hire(c, s); }

// ---------------------------------------------------------------- the other trade, the shop over the road, and the page

acts('hh', {
  leave: { label: 'Go into the other trade', hint: 'The Corner and The Work are there for anybody. You\'d keep the shop. People would know.', hard: true, hours: 2, tip: 'You can live your whole life without doing this. If you do, the pages for crews and night work open, and the three sides stop treating you as somebody who isn\'t in it.', can: (z) => (isHonest(z.w) ? undefined : ''), run: (z) => { const h = honestOf(z.w)!; h.over = z.w.day; did(z.w, 'Went into the other trade.'); return 'You told somebody that you were looking for something else to do in the evenings. He didn\'t ask what sort of thing. He looked at your hands, and then at your shop, and said that it was a pity.'; } },
  rival: { label: 'Do something about the shop across the road', hint: 'You know what it\'s for. You\'ve got the times written down.', hours: 2, can: (z) => (isHonest(z.w) && first(z.w)?.rival?.found ? undefined : ''), subs: () => [{ key: 'tax', label: 'Send it to the tax man', hint: 'They\'d be shut in a month. Somebody would wonder who can count.' }, { key: 'owner', label: 'Show it to their landlord', hint: 'He\'d want them out, and nobody would ever know why.' }, { key: 'keep', label: 'Tell them that you know, and that you\'ll keep it', hint: 'Their prices would go up overnight. You\'d have something on them, and they\'d have you.' }],
    run: (z, _t, a) => { const { w } = z, s = first(w)!; if (a === 'tax') { s.rival = undefined; side(w, 'city', 12); side(w, 'street', -18); named(s, 5); did(w, 'Told the tax man what the shop across the road was for.'); return 'Four men went in with briefcases, and came out with boxes. One of them bought something from you on the way back to the car, and asked for a receipt.'; } if (a === 'owner') { s.rival = undefined; side(w, 'trade', 6); return 'He read it twice, and then he asked if he could sit down. They were out by the end of the month. The sign is in your yard. You\'re not sure who put it there.'; } s.rival!.hard = 14; side(w, 'street', 10); side(w, 'city', -5); did(w, 'Knew what a shop was for, and kept it quiet.'); return 'He finished his apple first. The next morning everything over there cost what it costs. He waved, and it was a different sort of wave.'; } },
});
const WORDY = (n: number, xs: string[]) => xs[Math.min(xs.length - 1, Math.floor((n / 100) * xs.length))];
export function honestView(z: Z) {
  const { w } = z, h = honestOf(w); if (!h) return null; const y = weather(w), on = isHonest(w);
  return {
    on, since: yearOf(h.since), weather: y[2], supply: h.supply > 1.2 ? 'Dear, and getting talked about' : h.supply > 1.07 ? 'A little dear' : h.supply < 0.93 ? 'Cheap' : 'What it should be',
    sides: (['city', 'trade', 'street'] as Side[]).map((k) => ({ key: k, label: SIDES[k].label, n: Math.round(h.sides[k]), word: h.sides[k] > 62 ? SIDES[k].high : h.sides[k] < 20 ? SIDES[k].low : SIDES[k].mid })),
    bank: { owed: h.loan ? Math.round(h.loan.owed) : 0, pays: h.loan?.pays ?? 0, credit: Math.round(h.credit), word: WORDY(h.credit, ['They look at your shoes', 'They know your name', 'They\'d lend to you', 'They\'d lend to you over lunch', 'He stands up when you come in']), limit: Math.round(era(w, limit(w))), rate: (rate(w) * 100).toFixed(1), acts: offers(z, 0, 'hs.borrow', 'hs.repay', 'hs.open') },
    shops: h.shops.map((s) => { const t = tradeOf(s), sh = share(w, s), last = s.books[s.books.length - 1], k = P(w, s.keeper); return {
      id: s.id, name: cap(s.name), trade: t.label, hood: w.hoods[s.hood].name, since: yearOf(s.since), way: wayOf(s).label, wayLine: wayOf(s).line, price: PRICE[s.price].label, goods: GOODS[s.goods].label, wage: WAGE[s.wage].label, shut: isShut(w, s) ? Math.ceil((s.shut! - w.day) / 7) : 0, size: ['One room', 'Two rooms', 'The whole ground floor'][s.size - 1], owned: s.owned, worth: Math.round(era(w, worth(w, s))),
      fame: Math.round(s.name_), fameWord: WORDY(s.name_, ['Nobody has heard of it', 'It\'s there if you need it', 'People send their children', 'People cross town for it', 'They tell visitors about it']), custom: Math.round(s.custom), seats: Math.round(seats(s)), heading: sh * seats(s) > s.custom * 1.04 ? 'More every month' : sh * seats(s) < s.custom * 0.96 ? 'Fewer every month' : 'About the same',
      why: draws(w, s).sort((a, b) => Math.abs(b.n) - Math.abs(a.n)).map((f) => ({ t: f.t, n: Math.round(f.n * seats(s)) })), next: Math.round(era(w, Math.abs(settled(w, s))) * Math.sign(settled(w, s))),
      books: last ? { sales: last.sales, goods: last.goods, wages: last.wages, rent: last.rent, tax: last.tax, other: last.other, net: last.net, why: last.why } : undefined,
      keeper: s.keeper !== undefined && k ? { id: k.id } : undefined, mine: s === first(w) && s.keeper === undefined, hands: s.hands.map((q) => ({ id: q.id, craft: WORDY(q.craft, ['Learning', 'Does it well enough', 'Good', 'People ask for them']), glad: WORDY(q.glad, ['Looking for something else', 'Not very happy', 'Happy enough', 'Wouldn\'t work anywhere else']), low: q.glad < 25 })), need: need(s),
      regulars: s.regulars.map((r) => ({ id: r.id, likes: LIKES[r.likes].word, glad: WORDY(r.glad, ['Is thinking of going elsewhere', 'Comes in, and says so', 'Wouldn\'t go anywhere else']), low: r.glad < 33 })), ups: s.ups.map((u) => UP[u]?.label ?? u), rival: s.rival ? { name: cap(s.rival.name), found: !!s.rival.found, word: s.rival.hard > 35 ? 'Cheaper than you, and it doesn\'t seem to need the money' : 'Still there' } : undefined,
      acts: offers(z, s.id, ...shopActs), rivalActs: s === first(w) ? offers(z, 0, 'hh.rival') : [],
    }; }),
    table: { sat: h.table.sat !== undefined, asked: h.table.asked.filter((a) => isAlive(P(w, a.id))).map((a) => { const p = P(w, a.id)!, g = GUESTS.find((q) => q.side === a.side && q.is(w, p)) ?? GUESTS.find((q) => q.side === a.side && q.any)!; return { id: a.id, side: SIDES[a.side].label, who: cap(g.who(w, p)), offers: g.offers, heard: g.heard }; }), past: h.table.past.slice(-5).reverse().map((x) => ({ id: x.id, y: yearOf(x.d) })), acts: offers(z, 0, 'ht.sit') },
    envelope: envelopeOn(z), hands: [...h.hands].reverse().slice(0, 40).map((x) => ({ y: yearOf(x.d), t: x.t, crossed: !!x.crossed, out: !!x.out, by: x.crossed && !x.out && x.knows !== undefined && isAlive(P(w, x.knows)) ? x.knows : undefined })), clean: !h.hands.some((x) => x.crossed), handsActs: offers(z, 0, 'hh.leave'), log: [...h.log].reverse().slice(0, 14).map((x) => ({ d: x.d, t: x.t })),
  };
}
function envelopeOn(z: Z) { const v = envelopeView(z); return v && { ...v, police: honestOf(z.w)!.envelope!.police.map((x) => ({ id: x.id })), allies: v.allies.map((a) => ({ ...a, acts: a.acts.length ? offers(z, a.id, 'hn.talk') : [] })), acts: offers(z, 0, ...v.acts) }; }
/** What is said about it on every frame, for the menu. */
export const honestBrief = (w: World) => (honestOf(w) ? { on: isHonest(w), shops: honestOf(w)!.shops.length } : undefined);

export const honest: Part = {
  key: 'honest', wire: () => { director.hire(new HonestLife()); director.add(BEGIN); }, begin: (c, o, year) => { if ((o.path as string) !== 'shop') return false; start(c, o, year); return true; }, month: monthly, pages: { honest: honestView },
  keep: (w) => { const h = honestOf(w); return h ? [...h.shops.flatMap((s) => [...s.hands.map((x) => x.id), ...s.regulars.map((r) => r.id), ...(s.keeper !== undefined ? [s.keeper] : [])]), ...h.table.asked.map((a) => a.id), ...(h.envelope ? [h.envelope.who, ...h.envelope.allies.map((a) => a.id), ...h.envelope.police.map((x) => x.id)] : []), ...h.hands.flatMap((x) => (x.knows !== undefined ? [x.knows] : []))] : []; },
};
