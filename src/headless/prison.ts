// The prison as a small city. Sections held like turf, cars, guards, juice that cannot be farmed, and the resolver
// that plays every move. Builds a world, puts men inside, plays it and lints the text.
// Usage: npx tsx src/headless/prison.ts [seed=4242]
import { newWorld } from '../sim/gen';
import { ctxOf, isAlive } from '../sim/world';
import { advanceDay } from '../sim/tick';
import { inmates, sendToPrison, prisonMonthly, prisonActions } from '../sim/prison';
import { goTo, play, mvOf } from '../sim/prison/play';
import { prisonPanel } from '../sim/prison/view';
import { carsOf, ensureSections, ensureStaff, holderOf, meOf } from '../sim/prison/state';
import { SECTIONS, MOVES, GOODS } from '../sim/prison/kit';
import { earnJuice } from '../sim/prison/juice';
import { YEAR, dayOf } from '../sim/calendar';
import { wire } from '../sim/wire';
import { lint, report, type Slips } from './slips';

const seed = Number(process.argv[2] ?? 4242);
wire();
let failures = 0;
const say = (ok: boolean, what: string, detail = '') => { console.log(`${ok ? '  ok  ' : '  FAIL'} ${what}${detail ? ` (${detail})` : ''}`); if (!ok) failures++; };
const slips: Slips = new Map();

console.log('the registries');
say(SECTIONS.length >= 12, 'twelve sections are declared', String(SECTIONS.length));
say(new Set(SECTIONS.map((s) => s.key)).size === SECTIONS.length && new Set(MOVES.map((m) => m.key)).size === MOVES.length, 'no key is declared twice');
say(SECTIONS.every((s) => Object.keys(s.goods).every((g) => GOODS.some((x) => x.key === g))), 'every good a section names exists');

const w = newWorld({ seed });
const c = ctxOf(w);
w.player.auto = true;
for (let i = 0; i < 90; i++) advanceDay(c);
w.player.auto = false;
const pl = w.people[w.player.charId];
const others = Object.values(w.people).filter((p) => p.id !== pl.id && p.sex === 'm' && p.tier === 'full' && isAlive(p) && !p.inside && p.houseId !== pl.houseId).slice(0, 14);
for (const [i, o] of others.entries()) sendToPrison(c, o, i % 3 === 2 ? 'halloran' : 'coldwater', w.day + 4 * YEAR, 'a warehouse job');
sendToPrison(c, pl, 'coldwater', w.day + 6 * YEAR, 'a payroll robbery');
pl.inside!.juice = 30; pl.health = 100; pl.wealth = 400;
const ps = w.prisons!.find((p) => p.key === 'coldwater')!;

console.log('a month of it');
ensureSections(w, ps); ensureStaff(c, ps);
for (let i = 0; i < 4; i++) { prisonMonthly(c); w.day += 30; }
const sec = ps.sec!;
const cars = carsOf(w, ps);
say(Object.keys(sec).length >= 11, 'the sections exist in the prison', String(Object.keys(sec).length));
say(cars.length >= 2, 'there are cars', cars.map((x) => x.name).join(', '));
say((ps.staff?.length ?? 0) >= 6, 'there are guards with names and prices', String(ps.staff?.length));
say(Object.values(sec).some((s) => holderOf(s)), 'something is held', Object.entries(sec).filter(([, s]) => holderOf(s)).map(([k]) => k).join(','));
const panel = prisonPanel(w, pl);
say(!!panel && panel.sections.length >= 11 && panel.cars.length >= 2, 'the player sees sections and cars');

console.log('moves');
pl.inside!.juice = 30;
w.player.ap = 6; w.player.cool = {};
say(goTo(c, 'yard') === '', 'he can walk to the yard');
const acts0 = prisonActions(w);
say(acts0.length >= 1, 'something is offered in the yard', acts0.map((a) => a.key).join(','));
say(goTo(c, 'visiting') === '' && prisonActions(w).some((a) => a.key === 'word_out'), 'word out is a visiting room move');
say(goTo(c, 'hole') !== '', 'he cannot walk into the hole');

console.log('juice is not farmable');
goTo(c, 'yard');
const mv = mvOf(c)!;
const key = acts0.find((a) => a.key === 'yard' || a.key === 'contest')?.key ?? 'yard';
const before = pl.inside!.juice;
const gains: number[] = [];
for (let i = 0; i < 12; i++) {
  w.player.ap = 6; pl.health = 100;
  const j0 = pl.inside!.juice;
  earnJuice(w, pl, 'test_act', 10);
  gains.push(pl.inside!.juice - j0);
}
say(gains[11] < gains[0] * 0.25, 'the same act pays less each time', gains.map((x) => x.toFixed(1)).join(' '));
pl.inside!.juice = 90;
const g90 = (() => { const j0 = pl.inside!.juice; earnJuice(w, pl, 'fresh_act', 10); return pl.inside!.juice - j0; })();
say(g90 < 1.6, 'a man already on top gains almost nothing', g90.toFixed(2));
pl.inside!.juice = 50; meOf(pl.inside!).log = {};
let held = 0;
for (let i = 0; i < 40; i++) { w.player.ap = 6; w.day++; if (key === 'yard') { play(c, 'yard', 0); } held++; }
say(pl.inside!.juice < 62, 'forty days of holding court do not make a legend', String(Math.round(pl.inside!.juice)));
void before; void mv; void held;
// fading
meOf(pl.inside!).log = {};
pl.inside!.juice = 60;
for (let i = 0; i < 3; i++) { prisonMonthly(c); w.day += 31; }
say(pl.inside!.juice < 56, 'standing fades when it is not kept up', String(Math.round(pl.inside!.juice)));

console.log('turf');
pl.inside!.juice = 55;
goTo(c, 'yard');
const sy = sec.yard;
const myKey = carsOf(w, ps).find((x) => x.men.includes(pl))?.key ?? 'loners';
const before0 = sy.inf[myKey] ?? 0;
for (let i = 0; i < 6; i++) { w.player.ap = 6; w.day++; const a = prisonActions(w).find((x) => x.key === 'yard' || x.key === 'contest'); if (a) play(c, a.key, 0); pl.health = 100; meOf(pl.inside!).log = {}; }
say((sy.inf[myKey] ?? 0) !== before0 || !!sy.held, 'working a section moves influence', `${Math.round(before0)} to ${Math.round(sy.inf[myKey] ?? 0)}`);

console.log('three prisons');
for (const [k, year] of [['halloran', 1935], ['coldwater', 1955], ['federal', 1985]] as const) {
  const save = w.day;
  w.day = dayOf(year);
  const p = w.prisons!.find((x) => x.key === k)!;
  p.sec = undefined; p.staff = undefined;
  ensureSections(w, p); ensureStaff(c, p);
  say(Object.keys(p.sec!).length >= 9, `${k} has its sections`, Object.keys(p.sec!).join(','));
  w.day = save;
}

console.log('a century of days inside');
let hurt = 0;
for (let i = 0; i < 400; i++) { w.player.ap = 6; w.pending = []; pl.health = 100; advanceDay(c); if (pl.inside) { const m = meOf(pl.inside); if (m.scrut > 100) hurt++; } else break; }
say(hurt === 0 && inmates(w).length > 0, 'the days run without trouble', String(inmates(w).length));
for (const a of prisonActions(w)) lint(slips, 'prison action', `${a.label} ${a.hint}`);
for (const s of prisonPanel(w, pl)?.sections ?? []) lint(slips, 'prison section', `${s.name} ${s.blurb}`);
say(report(slips) === 0, 'no slips in the text');
console.log(failures ? `\n${failures} FAILED` : '\nall ok');
process.exit(failures ? 1 : 0);
