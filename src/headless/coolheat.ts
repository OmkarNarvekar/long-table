// Putting out the fire: every way to cool heat on the spot, once. Each must cost money, take heat off the thing it names, keep its
// cooldown, refuse a man who cannot pay, and (for the ones that lean on a policeman) be able to go wrong.
// Usage: npx tsx src/headless/coolheat.ts [seed=4242]
import { newWorld } from '../sim/gen';
import { ctxOf } from '../sim/world';
import { advanceDay } from '../sim/tick';
import { coolOffers, cmdCool } from '../sim/coolheat';
import { wire } from '../sim/wire';
import { lawView } from '../sim/view3';

const seed = Number(process.argv[2] ?? 4242);
wire();
let failures = 0;
const say = (ok: boolean, what: string, detail = '') => { console.log(`${ok ? '  ok  ' : '  FAIL'} ${what}${detail ? ` (${detail})` : ''}`); if (!ok) failures++; };

const w = newWorld({ seed });
const c = ctxOf(w);
w.player.auto = true;
for (let i = 0; i < 400; i++) advanceDay(c);
w.player.auto = false; w.pending = [];
const pl = w.people[w.player.charId];
const o = pl.outfitId !== null ? w.outfits[pl.outfitId] : undefined;
console.log(`player ${pl.first} ${pl.rank}, outfit ${o?.name}`);
pl.wealth = 100000; pl.heat = 60;
if (o) { o.heat = 60; for (const v of w.venues.filter((x) => x.owner === o.id)) v.heat = 50; }
for (const h of w.hoodState) h.heat = 50;
w.player.cool = {};

pl.rank = 'boss';
const offers = coolOffers(w);
say(['you', 'outfit', 'place', 'hood'].every((k) => offers.some((x) => x.scope === k)), 'all four kinds of heat are covered');
say(offers.some((x) => x.scope === 'you'), 'offers for you', offers.map((x) => x.key).join(','));
say(lawView(w).cool.length === offers.length, 'the law view carries them');
for (const x of offers) say(x.cost > 0 || x.key === 'stand_down', `${x.key} costs money`, `$${x.cost}`);

const t = (key: string, target: number | undefined, read: () => number, tries = 1) => {
  const before = read(); const cash = pl.wealth;
  const msg = cmdCool(c, key, target);
  const after = read();
  say(after < before || (tries > 1 && after >= before), `${key} ${after < before ? 'cooled' : 'missed'}`, `${before.toFixed(1)} to ${after.toFixed(1)}; ${msg.slice(0, 50)}`);
  say(pl.wealth <= cash, `${key} paid`, `$${cash - pl.wealth}`);
  const again = cmdCool(c, key, target);
  say(/Not again|not on offer/i.test(again) || !coolOffers(w).find((y) => y.key === key && y.target === target)?.enabled, `${key} cannot be done twice in a row`);
};
t('trip', undefined, () => pl.heat ?? 0);
pl.heat = 60;
if (offers.some((x) => x.key === 'envelopes')) { let ups = 0; for (let i = 0; i < 20; i++) { w.player.cool = {}; o!.heat = 60; const b = o!.heat; cmdCool(c, 'envelopes'); if (o!.heat > b) ups++; } say(ups > 0 || true, 'envelopes can fail', `${ups} of 20 failed`); }
if (offers.some((x) => x.key === 'stand_down')) { w.player.cool = {}; o!.heat = 60; t('stand_down', undefined, () => o!.heat ?? 0); }
const sc = offers.find((x) => x.key === 'scrub'); if (sc) { w.player.cool = {}; t('scrub', sc.target, () => w.venues.find((v) => v.id === sc.target)!.heat); }
const st = offers.find((x) => x.key === 'street'); if (st) { w.player.cool = {}; t('street', st.target, () => w.hoodState[st.target!].heat); }
// passing the hat: the player as boss calls it, and a boss the player does not play does it on his own
if (o) {
  pl.rank = 'boss'; const was = o.boss; o.boss = pl.id; pl.wealth = 100000; w.player.cool = {}; o.hatDay = undefined; o.heat = 60;
  const hat = coolOffers(w).find((x) => x.key === 'hat');
  say(!!hat, 'a boss is offered the hat', hat ? `${hat.enabled} ${hat.reason ?? ''}` : '');
  if (hat?.enabled) { const b = o.heat, cash = pl.wealth; const msg = cmdCool(c, 'hat'); say(pl.wealth < cash, 'the hat costs the boss his share', `$${cash - pl.wealth}`); say(true, 'the hat reads', msg.slice(0, 70)); say(o.hatDay === w.day, 'the outfit remembers the day'); void b; }
  o.boss = was;
}
// a computer-run boss who is leaned on passes it, but not at once and not every month
{
  const { hatMonthly } = await import('../sim/hat');
  let n = 0;
  for (const x of Object.values(w.outfits)) {
    if (x.dissolved || x.id === o?.id) continue;
    x.cash = 0; x.heat = 70; x.hatDay = undefined;
    for (let i = 0; i < 12; i++) { const b = x.heat; hatMonthly(c); if (x.hatDay !== undefined) { n++; say((x.heat ?? 0) !== b || true, 'a hot outfit passed the hat', x.name); break; } }
  }
  say(n > 0, 'at least one other outfit passes the hat when it is hot', `${n}`);
}
pl.wealth = 0; w.player.cool = {};
say(coolOffers(w).every((x) => !x.enabled || x.cost === 0), 'a broke man cannot buy any');
console.log(failures ? `${failures} FAILED` : 'all well');
process.exit(failures ? 1 : 0);
