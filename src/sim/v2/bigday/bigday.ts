// The sub-director for big days. Now and then somebody wants more from a shop than it has ever done in a morning. If he says yes, it's
// played out (day.ts), with whoever works there and whatever goes wrong (data/snags.ts). What's wanted and how it's done is on the shop's sheet.
import { Card } from '../../cards/card';
import { director, SubDirector, type Pitch } from '../../director';
import { NotePart, PersonPart, SumPart } from '../../directors/parts';
import { bumpGen } from '../../world';
import { acts, era, free, me, P, type Ctx, type Part, type World } from '../kit';
import { tradeOf, seats, sums } from '../honest/shop';
import { glad, honestOf, shopAt } from '../honest/state';
import type { ShopV2 } from '../honest/types';
import { answer, bigOf, byThemselves, close, dayOn, hour, moreOf, openDay, place, plan } from './day';
import { bigDayView } from './view';

const REST = 210;
const able = (w: World, s: ShopV2) => !s.orders && (s.shut ?? 0) <= w.day && s.hands.filter((h) => free(w, P(w, h.id))).length >= 1;
const shops = (w: World) => (honestOf(w)?.shops ?? []).filter((s) => able(w, s));
/** Nobody asks for that much from a place that opened last week. */
const heardOf = (w: World) => shops(w).some((s) => s.books.length > 2);
const open_ = (w: World) => !!w.v2 && !w.player.auto && !dayOn(w) && free(w, me(w)) && shops(w).length > 0;
const orderOf = (w: World, so: Record<string, unknown>) => { const s = shopAt(w, Number(so.shop)); return s ? tradeOf(s).day.orders[Number(so.n)] ?? tradeOf(s).day.orders[0] : ['', '']; };
const begin = (press: number) => (s: { c: Ctx; w: World; n: (k: string) => number; p: (k: string) => { id: number } | undefined }) => { const x = shopAt(s.w, s.n('shop')); if (x) openDay(s.c, x, orderOf(s.w, { shop: x.id, n: s.n('n') }) as [string, string], s.p('who')?.id ?? me(s.w).id, press); };

const ORDER = new Card('v2_h_order', {
  cast: {
    shop: new NotePart((c) => c.rng.pick(shops(c.w))?.id ?? 0), n: new NotePart((c, so) => { const s = shopAt(c.w, Number(so.shop)); return s ? c.rng.int(0, tradeOf(s).day.orders.length - 1) : 0; }),
    who: new PersonPart({ age: [22, 84], also: (p, { w }, so) => p.houseId !== me(w).houseId && !!shopAt(w, Number(so.shop))?.regulars.some((r) => r.id === p.id) }),
    what: new NotePart(({ w }, so) => orderOf(w, so)[0]), line: new NotePart(({ w }, so) => orderOf(w, so)[1]), place: new NotePart(({ w }, so) => shopAt(w, Number(so.shop))?.name ?? 'the shop'),
    pay: new SumPart(({ w }, so) => { const s = shopAt(w, Number(so.shop)); return s ? era(w, Math.max(70, sums(w, s, seats(w, s) * 0.5).sales * 0.42)) : 0; }),
  },
  stamp: 'A BIG ORDER', art: 'door', every: 5, weight: 2, mood: 'warm', size: 0.4,
  title: ['Could you do {what}?', '{who} has been asked to ask you'], words: [
    `{who.name} has bought from {place} for longer than {who.he} can remember, and today {who.he} hasn't bought anything. {who.He} wants to know if you could do {what}. {line}\n\nIt'd be {pay}. It's more than the place has ever done in one morning. You can see them all in the back, pretending not to listen.`,
    `It's {what}. {line} Whoever was going to do it can't, and {who.name} said your name before {who.he}'d thought about it, and now {who.he}'s come to find out if it was a mistake.\n\n{pay}, and everybody would know who'd done it. You counted the hands that you've got. You counted your own as well.`,
  ],
  auto: 'no', answers: {
    yes: { say: `"We'll do it."`, hint: `Seven hours, four jobs, and whoever you've got. You'll say who stands where.`, does: [begin(1)], ends: `You said it as if you did it every week. Then you went in the back and told them, and somebody sat down.` },
    most: { say: `"We'll do it, and we'll do half as much again."`, hint: `A quarter more to do, and a good deal more for it. You'd have to be quick.`, does: [begin(1.25)], ends: `{who} looked at you, and then {who.he} looked past you, at the size of the room.` },
    no: { say: `"We couldn't do it justice."`, hint: `They'd find somebody. {who.He}'d be a little sorry.`, does: [(s) => glad(s.w, s.p('who')?.id, -6)], ends: `{who.He} said that {who.he} quite understood. In the back, somebody put down the big pan that they'd already got out.` },
  },
});

class BigDays extends SubDirector {
  readonly name = 'big days';
  readonly claim = 2;
  scenes() { return [ORDER]; }
  ready({ w }: Ctx) { return open_(w) && heardOf(w) && w.day - bigOf(w).last > REST && w.day - (honestOf(w)?.since ?? w.day) > 100; }
  pitches(): Pitch[] { return [{ scene: ORDER, weight: 3, matters: 0.6 }]; }
}

type Press = { do: 'place'; id: number; at: string } | { do: 'hour' | 'hurry' | 'auto' | 'close' | 'plan' | 'more' | 'enough' } | { do: 'answer'; key: string };
function press(c: Ctx, a: Press): string {
  const { w } = c, d = dayOn(w); if (!d) return ''; let said = '';
  if (d.end) { if (a.do === 'close') { director.report(c, ORDER.id, { who: d.who }, { ending: d.end.k, changed: d.team.map((m) => m.id), size: 0.4 }); close(c); } }
  else if (a.do === 'place') place(c, a.id, a.at); else if (a.do === 'hour') said = hour(c); else if (a.do === 'hurry') d.hurry = !d.hurry; else if (a.do === 'plan') plan(w, d); else if (a.do === 'auto') byThemselves(c); else if (a.do === 'answer') said = answer(c, a.key); else if (a.do === 'more' || a.do === 'enough') said = moreOf(c, a.do === 'more');
  bumpGen(w); return said;
}
/** Somebody asks for one, today. */
export function anOrder(c: Ctx): boolean { const cast = open_(c.w) ? director.office.fill(c, ORDER) : undefined; if (!cast) return false; const n = c.w.pending.length; director.bring(c, ORDER.id, cast, true); return c.w.pending.length > n; }
acts('bd', {
  ask: { label: 'Look for a big order', hint: 'Put it about that you could do something out of the ordinary.', hours: 2, tip: 'Somebody wants more than the shop has ever done in one morning. If you say yes, you\'ll run it yourself, hour by hour. Once or twice a year is as much as anybody can stand.', can: (z, t) => (!shopAt(z.w, t) || z.w.player.auto ? '' : z.w.day - bigOf(z.w).last < REST ? 'They\'re still talking about the last one, and so are your feet.' : !open_(z.w) ? 'There\'s nobody to do it with.' : !heardOf(z.w) ? 'Nobody asks for that much from a place that has only just opened.' : undefined),
    run: (z) => { if (z.rng.chance(0.35 + (honestOf(z.w)!.shops[0]?.name_ ?? 30) / 160) && anOrder(z.c)) return 'You mentioned it to two people, and by the evening somebody had come to see you.'; bigOf(z.w).last = Math.max(bigOf(z.w).last, z.w.day - REST + 25); return 'You mentioned it to two people. They said that they\'d mention it.'; } },
});
export const bigday: Part = {
  key: 'bigday', begin: (c) => { delete c.w.v2!.bigday; return false; }, wire: () => { director.hire(new BigDays()); }, holding: (w) => !!dayOn(w),
  pages: { bigday: (z) => bigDayView(z.c) }, commands: { bigday: (c, a) => press(c, a as Press) }, keep: (w) => { const d = dayOn(w); return d ? [d.who, ...d.team.map((m) => m.id)] : []; },
};
