// An honest life: a start that belongs to nobody, the sub-director that brings what happens to somebody who keeps a shop, and whoever
// turns letters away that take it for granted that he's a crook. The shop is in shop.ts, Sundays in table.ts, the envelope in envelope.ts.
import { Card } from '../../cards/card';
import { HAPPENINGS, type Happening } from './happening';
import { addWords } from '../../cards/say';
import type { Stage } from '../../cards/stage';
import { director, SubDirector, type Pitch, type Scene, type StandIn } from '../../director';
import { Caller } from '../../directors/caller';
import { beginLife } from '../../paths';
import { makePerson } from '../../gen';
import { age, bumpGen } from '../../world';
import type { NewGameOpts } from '../../gen';
import { acts, bornTo, cap, era, free, isAlive, lim, me, mine, offer, pay, perform, raise, tell, v2, yearOf, zOf, type Ctx, type Part, type World } from '../kit';
import { gameOf } from '../small';
import { STAND } from './data/stand';
import { starters } from './data/trades';
import { arrive, envelopeMonth, ENVELOPE_CARDS, herWord } from './envelope';
import { whispers } from './market';
import { KNOWN_CALLS, KNOWN_CARDS } from './known';
import { wireOrders } from './orders';
import { minder } from './owner';
import './results';
import { wireStores } from './stores';
import { yearsLeft } from './turn';
import { honestView } from './view';
import { hire, open, settled, shopMonth, need } from './shop';
import { did, first, honestOf, hooks, isHonest, jotShop, named, side } from './state';
import { CROOKED } from '../crooked';
import { addPay } from '../openly';
import { fresh } from './fresh';
import { fade, invite } from './table';
import type { Side } from './types';

// ---------------------------------------------------------------- what happens

addWords({ thing: (s: Stage) => hooks(s.w).find((h) => h.knows === s.p('who')?.id)?.t ?? 'Something you did.', shopname: (s: Stage) => first(s.w)?.name ?? 'the shop' });

const HIS_OWN: StandIn = { takes: (c, s) => isHonest(c.w) && CROOKED.test(s.id) };

class HonestLife extends SubDirector {
  readonly name = 'the honest life';
  readonly claim = 2;
  scenes(): Scene[] { return [...HAPPENINGS, ...ENVELOPE_CARDS, ...KNOWN_CARDS, ...STAND.scenes()]; }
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
  for (const q of bornTo(kin)) { q.mother = mother.id; mother.children.push(q.id); }
  bumpGen(w);
  v2(w).start = 'shop'; gameOf(w).quiet = w.day + 1; /* nobody asks somebody like this to climb over a wall */ const h = v2(w).honest = fresh(w), s = open(c, c.rng.pick(starters(yearOf(w.day))).key, p.hood); p.wealth = era(w, 130);
  h.loan = { owed: era(w, 620), pays: era(w, 14), since: w.day, missed: 0 }; invite(c); raise(c, 'v2_h_begin', { shop: s.id }, true);
}
const BEGIN = new Card('v2_h_begin', {
  stamp: 'THE FIRST MORNING', art: 'door', waits: null, title: 'It\'s yours, and the bank\'s', words: `The key sticks. You've got {shopname}, a loan from a man with a pencil behind his ear, and enough in the tin for about nine weeks. It isn't light yet. Somebody has already looked in at the window, and gone away, and come back.\n\nYou don't belong to anybody. There are people in this city who'd like to change that, and some of them have very good manners.`,
  answers: { price: { say: `Be the cheapest on the street.`, hint: `People will come. You'll be tired.`, does: [(s) => { first(s.w)!.price = 0; first(s.w)!.custom *= 1.15; }], ends: `There was a queue by nine. You'd counted wrong, and you gave eleven people the wrong change, and nine of them told you.` }, good: { say: `Make something that people will talk about.`, hint: `It costs more. It gets round.`, does: [(s) => { first(s.w)!.goods = 2; named(first(s.w), 6); }], ends: `The first one through the door was an old woman. She tried it standing up, with her eyes shut, and then she went out without a word. She came back with her sister.` }, plain: { say: `Open the door, and say good morning.`, hint: `You can change anything about it later.`, does: [(s) => named(first(s.w), 3)], ends: `You said it forty times. By the evening some of them had begun to say it first.` } },
});

/** Whoever stays behind until the others have gone: somebody who has heard what a thing is going to cost, or the collector's mother. */
const COUNTER_CALLS = new Caller('what is said over the counter', { offers: (c) => (honestOf(c.w) ? [...whispers(c), ...(isHonest(c.w) ? herWord(c) : [])] : []) });
function monthly(c: Ctx) {
  const { w, rng } = c, h = honestOf(w), p = me(w); if (!h) return;
  if (h.over === undefined && p.outfitId !== null) { h.over = w.day; did(w, `Went in with ${mine(w)?.name ?? 'some people'}.`); }
  shopMonth(c); if (w.player.auto) { auto(c); return; }
  if (!isHonest(w)) return;
  fade(w); invite(c); if (h.had.till && h.had.till > w.day) pay(w, era(w, 65), 'Mondays and Fridays');
  if (!h.envelope && w.day - h.since > 24 && rng.chance(h.had.envelope ? 0.03 : 1)) { h.had.envelope = 1; arrive(c); } else envelopeMonth(c);
  const s = first(w), low = (Object.keys(h.sides) as Side[]).find((k) => h.sides[k] < 9);
  if (s && low && rng.chance(0.3)) { if (low === 'city') { s.shut = w.day + 12; side(w, 'city', 12); tell(c, 'There\'s a paper on the door', 'It was there when you got in. It has a stamp on it, and it says that you\'re shut for twelve days, for a reason that has a number. Nobody at City Hall can find the number. You haven\'t been anybody\'s friend down there for some time.'); } else if (low === 'trade') { h.supply = Math.min(2.2, h.supply + 0.35); side(w, 'trade', 10); jotShop(w, 'Your supplier was short this month, and it was you that he was short for.'); } else if (h.envelope) h.envelope.press = lim(h.envelope.press + 14); }
  if (h.had.seat && w.day - h.had.seat < 1460) side(w, 'city', 2);
}
/** Left to itself, the shop is minded sensibly. */
function auto(c: Ctx) {
  const { w } = c, h = honestOf(w)!; if (isHonest(w)) fade(w);
  const press = (key: string, t: number, spare: number, arg?: string) => { const a = offer(zOf(c), key, t); if (a.block === undefined && me(w).wealth > (a.price ?? 0) * spare) perform(c, `${key}:${t}`, arg ?? a.subs?.[0]?.key ?? ''); };
  for (const s of h.shops) { while (s.hands.length < need(s)) hire(c, s); if (s.keeper === undefined && (h.owner || s !== first(w))) minder(w, s); if ((yearsLeft(w, s) ?? 9) <= 2) press('hs.turn', s.id, 1.5); else press('hg.grow', s.id, 6); press('hg.work', s.id, 1); }
}

// ---------------------------------------------------------------- the other trade, and the shop over the road

acts('hh', {
  leave: { label: 'Go into the other trade', hint: 'The Corner and The Work are there for anybody. You\'d keep the shop. People would know.', hard: true, hours: 2, tip: 'You can live your whole life without doing this. If you do, the pages for crews and night work open, and the three sides stop treating you as somebody who isn\'t in it.', can: (z) => (isHonest(z.w) ? undefined : ''), run: (z) => { const h = honestOf(z.w)!; h.over = z.w.day; did(z.w, 'Went into the other trade.'); return 'You told somebody that you were looking for something else to do in the evenings. He didn\'t ask what sort of thing. He looked at your hands, and then at your shop, and said that it was a pity.'; } },
  rival: { label: 'Do something about the shop across the road', hint: 'You know what it\'s for. You\'ve got the times written down.', hours: 2, can: (z) => (isHonest(z.w) && first(z.w)?.rival?.found ? undefined : ''), subs: () => [{ key: 'tax', label: 'Send it to the tax man', hint: 'They\'d be shut in a month. Somebody would wonder who can count.' }, { key: 'owner', label: 'Show it to their landlord', hint: 'He\'d want them out, and nobody would ever know why.' }, { key: 'keep', label: 'Tell them that you know, and that you\'ll keep it', hint: 'Their prices would go up overnight. You\'d have something on them, and they\'d have you.' }],
    run: (z, _t, a) => { const { w } = z, s = first(w)!; if (a === 'tax') { s.rival = undefined; side(w, 'city', 12); side(w, 'street', -18); named(s, 5); did(w, 'Told the tax man what the shop across the road was for.'); return 'Four men went in with briefcases, and came out with boxes. One of them bought something from you on the way back to the car, and asked for a receipt.'; } if (a === 'owner') { s.rival = undefined; side(w, 'trade', 6); return 'He read it twice, and then he asked if he could sit down. They were out by the end of the month. The sign is in your yard. You\'re not sure who put it there.'; } s.rival!.hard = 14; side(w, 'street', 10); side(w, 'city', -5); did(w, 'Knew what a shop was for, and kept it quiet.'); return 'He finished his apple first. The next morning everything over there cost what it costs. He waved, and it was a different sort of wave.'; } },
});
export const honest: Part = {
  key: 'honest', wire: () => { director.hire(new HonestLife(), KNOWN_CALLS, COUNTER_CALLS); director.add(BEGIN); wireStores(); wireOrders(); addPay((w) => (honestOf(w)?.shops ?? []).map((s) => ({ t: cap(s.name), n: Math.max(0, settled(w, s)) }))); }, begin: (c, o, year) => { if ((o.path as string) !== 'shop') return false; start(c, o, year); return true; }, month: monthly, pages: { honest: honestView },
  keep: (w) => { const h = honestOf(w); return h ? [...h.shops.flatMap((s) => [...s.hands.map((x) => x.id), ...s.regulars.map((r) => r.id), ...(s.keeper !== undefined ? [s.keeper] : []), ...(s.from ? [s.from.id] : []), ...(s.known ? [s.known.by] : [])]), ...Object.values(h.market?.from ?? {}).flatMap((l) => l!.map((x) => x.id)), ...(h.market?.news ?? []).flatMap((n) => (n.who !== undefined ? [n.who] : [])), ...h.table.asked.map((a) => a.id), ...(h.envelope ? [h.envelope.who, ...h.envelope.allies.map((a) => a.id), ...h.envelope.police.map((x) => x.id)] : []), ...h.hands.flatMap((x) => (x.knows !== undefined ? [x.knows] : []))] : []; },
};
