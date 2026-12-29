// Places with a front and a back (sim/places, and v2/honest/back.ts). Part A puts a shop in front of a racket, reads every word of it, runs it
// and has it raided until City Hall takes the licence. Part B puts something behind an honest shop, by every kind that fits, and does the
// same: the shop goes at the third raid, and the honest life goes on. Both have to come to the same thing, because they are the same rules.
// Usage: npx tsx src/headless/fronts.ts [seed=4242]
import { yearOf } from '../sim/calendar';
import { shopsFor } from '../sim/data/shops';
import { RACKETS } from '../sim/data/rackets';
import { SimHost } from '../sim/host';
import { houseAct, inHandView } from '../sim/house';
import { frontOf, frontShows } from '../sim/places/front';
import { allKept, LICENCE } from '../sim/places/kept';
import { afterRaid } from '../sim/places/raided';
import { claimVenue } from '../sim/street';
import { isAlive } from '../sim/world';
import { installV2 } from '../sim/v2';
import { offer, perform, zOf } from '../sim/v2/kit';
import { backed, raided } from '../sim/v2/honest/back';
import { settled } from '../sim/v2/honest/shop';
import { honestOf, isHonest } from '../sim/v2/honest/state';
import { lint, report, type Slips } from './slips';

installV2();
const seed = Number(process.argv[2] ?? 4242);
let failures = 0;
const slips: Slips = new Map();
const say = (ok: boolean, what: string, detail = '') => { console.log(`${ok ? '  ok  ' : '  FAIL'} ${what}${detail ? ` (${detail})` : ''}`); if (!ok) failures++; };
const read = (where: string, x: unknown): void => { if (typeof x === 'string') { if (x.includes(' ')) lint(slips, where, x); } else if (x && typeof x === 'object') Object.values(x).forEach((y) => read(where, y)); };
const run = (h: SimHost, days: number, each?: () => void) => { const w = h.w!, to = w.day + days; while (w.day < to && !w.ended) { w.pending = []; w.player.room = undefined; w.player.talk = undefined; each?.(); h.step(15); } };

console.log('A. a shop in front of a racket');
{
  const h = new SimHost(); h.command({ c: 'new', opts: { seed } } as never);
  const w = h.w!, c = h.c!;
  w.player.auto = true; run(h, 500); w.player.auto = false;
  const p = w.people[w.player.charId], o = Object.values(w.outfits).find((x) => !x.dissolved && x.kind === 'family')!, year = yearOf(w.day);
  const v = w.venues.find((x) => shopsFor(x.kind, year).length && !((x.closedUntil ?? 0) > w.day) && x.owner !== undefined && x.racket)!;
  const hold = () => { if (v.owner !== o.id) claimVenue(c, v, o, true); v.manager = p.id; p.prisonUntil = undefined; p.inside = undefined; if (!v.book?.on) houseAct(c, v.id, 'take'); };
  p.outfitId = o.id; p.rank = 'capo'; p.wealth = 9000; w.player.ap = 60; v.racket ??= 'numbers'; v.turning = undefined; hold();
  const before = inHandView(w, v.id)!; read('nothing yet', before.front);
  say(before.front.could.length > 0 && !before.front.bar && frontShows(w, v) === 1, 'there is something that could stand there, and it hides nothing yet', before.front.could.map((x) => x.label).join(', '));
  const said = houseAct(c, v.id, 'shop', before.front.could[0].key); read('opened', said);
  say(!!v.shop && !!frontOf(w, v)?.keeper, 'it opens, with somebody behind the counter', said);
  run(h, 540, hold);
  const f = frontOf(w, v), now = inHandView(w, v.id)?.front.now; read('its page', now);
  say(!!f && !!now && now.custom > 40 && (now.net ?? 0) > 0, 'in a year and a half people buy there, and it pays its way', now && `${now.custom} of ${now.seats} households, $${now.net}, name ${now.name}`);
  say(!!f && f.shows < 0.95, 'and it hides some of the attention', now && `${now.hidden}%`);
  for (const x of now?.ways ?? []) read('a way', houseAct(c, v.id, 'shopway', x.key));
  const was = { custom: v.shop?.custom ?? 0, name: v.shop?.name ?? 0, hits: v.shop?.hits.length ?? 0 }; w.pending = []; afterRaid(c, v);
  say(!!v.shop && v.shop.hits.length === was.hits + 1 && v.shop.custom < was.custom && v.shop.name < was.name && w.pending.some((d) => d.kind === 'front_raided'), 'a raid goes through the front: a mark, fewer customers, a letter');
  for (const d of w.pending) read(d.kind, [d.title, d.text, d.options.map((x) => [x.label, x.hint])]);
  while (v.shop && v.shop.hits.length < LICENCE.hits) { w.pending = []; w.day += 40; afterRaid(c, v); }
  say(!v.shop && v.racket !== undefined && w.pending.some((d) => d.kind === 'front_licence'), `at ${LICENCE.hits} the licence goes, and the back is still there with nothing in front of it`);
  const after = inHandView(w, v.id)?.front; read('barred', after?.bar);
  say(!!after?.bar, 'and City Hall won\'t give that address another for a while', after?.bar);
}

console.log('B. something behind an honest shop');
{

  for (const r of Object.values(RACKETS)) if (r.behind) read(r.key, r.behind);
  const h = new SimHost(); h.command({ c: 'new', opts: { seed, path: 'shop', heritage: 'italian' } } as never);
  const w = h.w!, c = h.c!, z = () => zOf(c), s = honestOf(w)!.shops[0];
  const act = (k: string, arg = '') => { w.player.ap = 60; read(k, offer(z(), k, s.id)); const r = perform(c, `${k}:${s.id}`, arg); read(`${k} after`, r); return r; };
  type Back = { now?: { earned?: number; heat: number; hidden: number }; marks: number };
  const page = () => { const x = (h.query({ q: 'ext', page: 'honest' } as never) as { shops: { id: number; back?: Back }[] }).shops.find((q) => q.id === s.id)?.back; read('its page', { ...x, now: { ...x?.now, share: '' } }); return x; };
  run(h, 200);
  const can = offer(z(), 'hb.start', s.id).subs?.map((x) => x.key) ?? [];
  say(can.length > 2, 'there is more than one thing to put there', can.join(', '));
  console.log(`      the shop makes about $${Math.round(settled(w, s))} a month by itself, and the back would bring ${can.map((k) => `${k} $${backed(w, s).kept(k as never)}`).join(', ')}`);
  for (const k of can) { act('hb.start', k); run(h, 95); page(); act('hb.stop'); }
  act('hb.start', 'gambling');
  say(s.back?.racket === 'gambling' && isHonest(w), 'a card game behind it, and he is still somebody who keeps a shop');
  say(honestOf(w)!.hands.some((x) => x.crossed && x.knows !== undefined), 'it is written in red, and somebody knows');
  run(h, 120, () => { s.shut = undefined; });
  const now = page()?.now; say((now?.earned ?? 0) > 0 && (now?.heat ?? 0) > 8, 'it pays, and somebody has begun to look', JSON.stringify({ earned: now?.earned, heat: now?.heat, hides: now?.hidden }));
  say(allKept(w).some((k) => k.own), 'its letters can find it');
  const { knock } = backed(w, s); say(knock > 0.005 && knock < 0.12, 'a raid comes every few years', `${(knock * 100).toFixed(1)}% a month`);
  s.hits = []; w.pending = []; const had = s.custom; raided(c, s);
  say(s.hits.length === 1 && s.custom < had && (s.shut ?? 0) > w.day && w.pending.some((d) => d.kind === 'front_raided'), 'a raid shuts the shop for a while, and marks it, and brings a letter'); page();
  for (const d of w.pending) read(d.kind, [d.title, d.text, d.options.map((x) => [x.label, x.hint])]);
  act('hb.stop'); say(!s.back && page()?.marks === 1, 'clearing it out doesn\'t clean the licence'); s.shut = undefined; act('hb.start', 'numbers');
  while (honestOf(w)!.shops.includes(s) && s.hits.length < LICENCE.hits) { w.pending = []; w.day += 40; raided(c, s); }
  say(!honestOf(w)!.shops.includes(s) && w.pending.some((d) => d.kind === 'front_licence'), `at ${LICENCE.hits} he loses the shop itself`);
  say(!/null|NaN/.test(JSON.stringify(honestOf(w))), 'the save is plain');
  run(h, 400); say(isHonest(w) || !isAlive(w.people[w.player.charId]), 'and the honest life goes on');
}
if (report(slips)) failures++;
console.log(failures ? `\n${failures} failures` : '\nall good');
process.exit(failures ? 1 : 0);
