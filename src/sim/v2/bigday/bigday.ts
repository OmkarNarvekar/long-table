// The sub-director for big days. Now and then somebody wants more from a shop than it has ever done in a morning. If he says yes, it's
// played out (day.ts), with whoever works there and whatever goes wrong (data/snags.ts). What's wanted and how it's done is on the shop's sheet.
import { heard, unheard } from '../../again';
import { Card } from '../../cards/card';
import { director, SubDirector, type Cast, type Pitch } from '../../director';
import { NotePart, PersonPart, SumPart } from '../../directors/parts';
import { bumpGen } from '../../world';
import { acts, era, free, me, P, type Ctx, type Part, type World } from '../kit';
import { tradeOf, seats, sums } from '../honest/shop';
import { glad, honestOf, shopAt } from '../honest/state';
import type { ShopV2 } from '../honest/types';
import { answer, bigOf, byThemselves, close, dayOn, hour, moreOf, openDay, place, plan } from './day';
import { bigDayView } from './view';

const REST = 210;
/** If he has said no, they ask somebody else for a while. */
const NO = 120;
const able = (w: World, s: ShopV2) => !s.orders && (s.shut ?? 0) <= w.day && s.hands.filter((h) => free(w, P(w, h.id))).length >= 1;
const shops = (w: World) => (honestOf(w)?.shops ?? []).filter((s) => able(w, s));
/** Nobody asks for that much from a place that opened last week. */
const heardOf = (w: World) => shops(w).some((s) => s.books.length > 2);
const open_ = (w: World) => !!w.v2 && !w.player.auto && !dayOn(w) && free(w, me(w)) && shops(w).length > 0;
const orderOf = (w: World, so: Record<string, unknown>) => { const s = shopAt(w, Number(so.shop)); return s ? tradeOf(s).day.orders[Number(so.n)] ?? tradeOf(s).day.orders[0] : ['', '']; };
/** What would be wanted today, and of which shop. What they asked for last waits its turn. */
const wanted = (c: Ctx): Cast => { const s = c.rng.pick(shops(c.w)), l = tradeOf(s).day.orders.map((x) => x[0]); return { shop: s.id, n: l.indexOf(unheard(c, `bd:${s.trade}`, l)) }; };
const noted = (w: World, so: Cast = {}) => { const s = shopAt(w, Number(so.shop)); if (s) { const l = tradeOf(s).day.orders.map((x) => x[0]); heard(w, `bd:${s.trade}`, l, l[Number(so.n)]); } };
const begin = (press: number) => (s: { c: Ctx; w: World; n: (k: string) => number; p: (k: string) => { id: number } | undefined }) => { const x = shopAt(s.w, s.n('shop')); if (x) openDay(s.c, x, orderOf(s.w, { shop: x.id, n: s.n('n') }) as [string, string], s.p('who')?.id ?? me(s.w).id, press); };

const ORDER = new Card('v2_h_order', {
  cast: {
    shop: new NotePart((c) => c.rng.pick(shops(c.w))?.id ?? 0),
    who: new PersonPart({ age: [22, 84], also: (p, { w }, so) => p.houseId !== me(w).houseId && !!shopAt(w, Number(so.shop))?.regulars.some((r) => r.id === p.id) }),
    n: new NotePart((c, so) => { const s = shopAt(c.w, Number(so.shop)); return s ? c.rng.int(0, tradeOf(s).day.orders.length - 1) : 0; }),
    what: new NotePart(({ w }, so) => orderOf(w, so)[0]), line: new NotePart(({ w }, so) => orderOf(w, so)[1]), place: new NotePart(({ w }, so) => shopAt(w, Number(so.shop))?.name ?? 'the shop'),
    pay: new SumPart(({ w }, so) => { const s = shopAt(w, Number(so.shop)); return s ? era(w, Math.max(70, sums(w, s, seats(w, s) * 0.5).sales * 0.42)) : 0; }),
  },
  stamp: 'A BIG ORDER', art: 'door', every: 5, weight: 2, mood: 'warm', size: 0.4,
  title: ['Could you do {what}?', '{who} has been asked to ask you', 'It\'s more than you\'ve ever done', 'Nobody else will say yes'], words: [
    `{who.name} has bought from {place} for longer than {who.he} can remember, and today {who.he} hasn't bought anything. {who.He} wants to know if you could do {what}. {line}\n\nIt'd be {pay}. It's more than the place has ever done in one morning. You can see them all in the back, pretending not to listen.`,
    `It's {what}. {line} Whoever was going to do it can't, and {who.name} said your name before {who.he}'d thought about it, and now {who.he}'s come to find out if it was a mistake.\n\n{pay}, and everybody would know who'd done it. You counted the hands that you've got. You counted your own as well.`,
    `{who.name} came in with a list, and didn't read it out. {who.He} gave it to you, and watched your face. It's {what}. {line}\n\nIt'd come to {pay}. In the back, somebody has stopped whistling.`,
    `"How many of you are there?" says {who.name}. You tell {who.him}, and {who.he} looks past you, and counts for {who.self}. It's {what}. {line}\n\nThere'd be {pay} in it for whoever could do it, {who.he} says. {who.He} has tried everywhere else.`,
    `They had a meeting about it, and nobody could think of anybody, and then {who.name} thought of {place}. It's {what}. {line}\n\n{who.He} has been sent to say {pay}, and to see if you laugh.`,
  ],
  auto: 'no', answers: {
    yes: { say: `"We'll do it."`, hint: `Seven hours, four jobs, and whoever you've got. You'll say who stands where.`, does: [begin(1)], ends: [`You said it as if you did it every week. Then you went in the back and told them, and somebody sat down.`, `{who.He} shook your hand with both of {who.his}, and went out quickly, before you could ask {who.him} anything else.`, `You said yes, and then you asked how many it was again. {who} told you again. It hadn't got any smaller.`] },
    most: { say: `"We'll do it, and we'll do half as much again."`, hint: `A quarter more to do, and a good deal more for it. You'd have to be quick.`, does: [begin(1.25)], ends: [`{who} looked at you, and then {who.he} looked past you, at the size of the room.`, `"And half as much again," said {who}, and wrote it down, and underlined it, so that it'd be you who had said so.`] },
    no: { say: `"We couldn't do it justice."`, hint: `They'd find somebody. {who.He}'d be a little sorry.`, does: [(s) => { glad(s.w, s.p('who')?.id, -6); const x = bigOf(s.w); x.last = Math.max(x.last, s.w.day - REST + NO); }], ends: [`{who.He} said that {who.he} quite understood. In the back, somebody put down something heavy that they'd already picked up.`, `You watched {who.him} go into the next place along, and the one after that, and come out, and stand there.`, `"That's what I told them that you'd say," said {who}. You found that you minded.`] },
  },
});

class BigDays extends SubDirector {
  readonly name = 'big days';
  readonly claim = 2;
  scenes() { return [ORDER]; }
  ready({ w }: Ctx) { return open_(w) && heardOf(w) && w.day - bigOf(w).last > REST && w.day - (honestOf(w)?.since ?? w.day) > 100; }
  pitches(c: Ctx): Pitch[] { return [{ scene: ORDER, weight: 3, matters: 0.6, given: wanted(c) }]; }
  chosen({ w }: Ctx, p: Pitch) { noted(w, p.given); }
}

type Press = { do: 'place'; id: number; at: string } | { do: 'hour' | 'hurry' | 'auto' | 'close' | 'plan' | 'more' | 'enough' } | { do: 'answer'; key: string };
function press(c: Ctx, a: Press): string {
  const { w } = c, d = dayOn(w); if (!d) return ''; let said = '';
  if (d.end) { if (a.do === 'close') { director.report(c, ORDER.id, { who: d.who }, { ending: d.end.k, changed: d.team.map((m) => m.id), size: 0.4 }); close(c); } }
  else if (a.do === 'place') place(c, a.id, a.at); else if (a.do === 'hour') said = hour(c); else if (a.do === 'hurry') d.hurry = !d.hurry; else if (a.do === 'plan') plan(w, d); else if (a.do === 'auto') byThemselves(c); else if (a.do === 'answer') said = answer(c, a.key); else if (a.do === 'more' || a.do === 'enough') said = moreOf(c, a.do === 'more');
  bumpGen(w); return said;
}
/** Somebody asks for one, today. */
export function anOrder(c: Ctx): boolean { const so = open_(c.w) ? wanted(c) : undefined, cast = so && director.office.fill(c, ORDER, so); if (!cast) return false; noted(c.w, so); return director.bring(c, ORDER.id, cast, true); }
acts('bd', {
  ask: { label: 'Look for a big order', hint: 'Put it about that you could do something out of the ordinary.', hours: 2, tip: 'Somebody wants more than the shop has ever done in one morning. If you say yes, you\'ll run it yourself, hour by hour. Once or twice a year is as much as anybody can stand.', can: (z, t) => (!shopAt(z.w, t) || z.w.player.auto ? '' : z.w.day - bigOf(z.w).last < REST ? 'They\'re still talking about the last one, and so are your feet.' : !open_(z.w) ? 'There\'s nobody to do it with.' : !heardOf(z.w) ? 'Nobody asks for that much from a place that has only just opened.' : undefined),
    run: (z) => { if (z.rng.chance(0.35 + (honestOf(z.w)!.shops[0]?.name_ ?? 30) / 160) && anOrder(z.c)) return 'You mentioned it to two people, and by the evening somebody had come to see you.'; bigOf(z.w).last = Math.max(bigOf(z.w).last, z.w.day - REST + 25); return 'You mentioned it to two people. They said that they\'d mention it.'; } },
});
export const bigday: Part = {
  key: 'bigday', begin: (c) => { delete c.w.v2!.bigday; return false; }, wire: () => { director.hire(new BigDays()); }, holding: (w) => !!dayOn(w),
  pages: { bigday: (z) => bigDayView(z.c) }, commands: { bigday: (c, a) => press(c, a as Press) }, keep: (w) => { const d = dayOn(w); return d ? [d.who, ...d.team.map((m) => m.id)] : []; },
};
