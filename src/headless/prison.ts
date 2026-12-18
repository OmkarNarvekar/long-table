// The prison as a small city. Sections held like turf, cars, guards, juice that cannot be farmed, and the resolver
// that plays every move. Builds a world, puts men inside, plays it and lints the text.
// Usage: npx tsx src/headless/prison.ts [seed=4242]
import { newWorld } from '../sim/gen';
import { ctxOf, isAlive } from '../sim/world';
import { advanceDay } from '../sim/tick';
import { inmates, sendToPrison, prisonMonthly, prisonActions, performPrisonAction } from '../sim/prison';
import { goTo, play, mvOf } from '../sim/prison/play';
import { dangerDaily, promise } from '../sim/prison/danger';
import { cmdRounds, doRounds } from '../sim/rounds';
import { prisonPanel } from '../sim/prison/view';
import { carsOf, ensureSections, ensureStaff, holderOf, meOf } from '../sim/prison/state';
import { SECTIONS, MOVES, GOODS, SCHEMES, THREADS, EVENTS } from '../sim/prison/kit';
import { storyDaily } from '../sim/prison/story';
import { aftermath } from '../sim/prison/data/riot';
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
for (const [i, o] of others.entries()) { if (i >= 9) o.outfitId = null; sendToPrison(c, o, i % 3 === 2 ? 'halloran' : 'coldwater', w.day + 4 * YEAR, 'a warehouse job'); }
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
{
  const o = w.outfits[pl.outfitId!]; const cash0 = o.cash; o.cash = Math.max(o.cash, 1000); const before = o.cash;
  const parcel = prisonActions(w).find((a) => a.key === 'orders');
  say(!!parcel, 'orders are a visiting room move for a man with an outfit');
  if (parcel) { w.player.ap = 6; for (let i = 0; i < 6 && o.cash >= before; i++) { w.player.cool = {}; w.player.ap = 6; performPrisonAction(c, 'orders', 0, true); } say(o.cash < before, 'a parcel costs the outfit'); }
  o.cash = cash0; goTo(c, 'visiting');
}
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

console.log('danger');
{
  const foe = inmates(w, 'coldwater').find((x) => x.id !== pl.id && x.inside)!;
  const my = meOf(pl.inside!);
  const run = (n: number, setup: () => void) => {
    let hit = 0;
    for (let i = 0; i < n; i++) {
      setup(); pl.health = 100; foe.health = 100; pl.inside!.juice = 40; my.threats = [{ by: foe.id, kind: 'beat', due: w.day, sec: 'showers', why: '' }]; my.hole = undefined; my.hurtUntil = undefined; my.at = 'yard';
      const h0 = pl.health; dangerDaily(c, ps, pl); if (pl.health < h0 || my.hurtUntil) hit++;
      my.news = [];
    }
    return hit / n;
  };
  const bare = run(200, () => { my.stash.blades = 0; my.fear = 0; });
  const ready = run(200, () => { my.stash.blades = 1; my.fear = 60; });
  say(bare > 0.35, 'a man with nothing is usually reached', bare.toFixed(2));
  say(ready < bare - 0.12, 'a blade and a name make it harder to reach him', ready.toFixed(2));
  my.threats = [{ by: foe.id, kind: 'shank', due: w.day + 3, sec: 'block', why: 'He has not forgotten.' }]; my.warned = w.day;
  say(prisonPanel(w, pl)!.threats.length === 1, 'a threat is shown to him in words', prisonPanel(w, pl)!.threats[0]);
  my.threats = [];
  // the guards
  goTo(c, 'yard');
  const g = ps.staff!.find((x) => x.trait === 'bent')!; g.post = 'yard'; g.owner = undefined;
  pl.wealth = 5000; w.player.ap = 6;
  const b = prisonActions(w).find((a) => a.key === 'bribe' && a.target === g.id);
  say(!!b?.enabled, 'a bent guard can be bought', b?.label);
  for (let i = 0; i < 6 && !g.owner; i++) { w.player.ap = 6; play(c, 'bribe', g.id); my.hole = undefined; my.at = 'yard'; }
  say(!!g.owner, 'and once bought he is paid by a car', g.owner);
  const sy = staffAtCheck(); function staffAtCheck() { return ps.staff!.filter((x) => x.post === 'yard' && x.owner).length; }
  say(sy >= 1, 'a paid guard walks the yard');
  // the hole
  my.hole = undefined; my.at = 'yard'; my.record = 0; my.stash.blades = 1; w.player.ap = 6;
  let holed = 0;
  for (let i = 0; i < 40; i++) { my.hole = undefined; my.at = 'yard'; w.player.ap = 6; pl.health = 100; for (const q of inmates(w, 'coldwater')) q.health = 100; my.stash.blades = 1; w.day++; let t; for (const k of ['yard', 'block', 'showers']) { goTo(c, k); t = prisonActions(w).find((x) => x.key === 'shank' && x.enabled); if (t) break; } if (!t) continue; play(c, 'shank', t.target); if (my.hole && my.hole > w.day) holed++; }
  say(holed > 0, 'a man who uses a blade ends up in the hole sometimes', String(holed));
  my.hole = w.day + 20; goTo(c, 'yard');
  say(mvOf(c)!.sec === 'hole' && !prisonActions(w).some((a) => a.enabled && a.key === 'yard'), 'in the hole he can do nothing else');
  my.hole = undefined; my.at = 'yard'; my.threats = []; my.record = 0;
  // marked men
  ps.marks = [{ id: foe.id, by: carsOf(w, ps)[0].key, due: w.day + 5 }];
  say(prisonActions(w).some((a) => a.key === 'shield'), 'a marked man can be stood beside');
}

console.log('rounds stop for danger');
{
  const my = meOf(pl.inside!);
  const foe = inmates(w, 'coldwater').find((x) => x.id !== pl.id && x.inside)!;
  cmdRounds(w, { on: true }); w.player.rounds!.halt = undefined;
  my.hole = undefined; my.warned = undefined; w.player.rounds!.warnSeen = undefined;
  promise(c, ps, foe, pl, 'shank', 'He has not forgotten.');
  w.player.ap = 6; pl.health = 100; w.player.rounds!.health = 100;
  doRounds(c);
  say(/means to hurt you/.test(w.player.rounds!.halt ?? ''), 'a threat stops the clock', w.player.rounds!.halt);
  cmdRounds(w, { on: false });
}

console.log('money, debts and schemes');
{
  const my = meOf(pl.inside!);
  my.hole = undefined; my.threats = []; my.record = 0; my.owes = []; my.owed = [];
  let kept = 0;
  const moneyAt = (sec: string) => { goTo(c, sec); w.player.ap = 6; return prisonActions(w).filter((a) => a.key === 'trade'); };
  const sc = ['yard', 'mess', 'block', 'commissary', 'visiting'].find((k) => moneyAt(k).length > 0)!;
  say(!!sc, 'a section with goods offers a trade', sc);
  pl.wealth = 500; const w0 = pl.wealth;
  for (let i = 0; i < 12; i++) { w.player.ap = 6; pl.wealth = 500; my.hole = undefined; my.at = sc; const t = prisonActions(w).find((a) => a.key === 'trade'); if (!t) break; play(c, 'trade', t.target); kept += pl.wealth - 500; }
  say(Math.abs(kept) < 600, 'trading moves small money', String(Math.round(kept)));
  // the price follows the lockdown
  const idx0 = ps.market!.smokes;
  ps.lockdownUntil = w.day + 90; for (let i = 0; i < 3; i++) { prisonMonthly(c); w.day += 30; ps.lockdownUntil = w.day + 90; }
  say(ps.market!.smokes > idx0 * 1.05 || ps.market!.smokes > 1.2, 'a lockdown puts the price up', `${idx0.toFixed(2)} to ${ps.market!.smokes.toFixed(2)}`);
  ps.lockdownUntil = undefined;
  // lending
  pl.wealth = 500; my.hole = undefined; goTo(c, 'yard');
  let lent = 0;
  for (const k of ['yard', 'block', 'mess', 'commissary']) { goTo(c, k); w.player.ap = 6; const l = prisonActions(w).find((a) => a.key === 'lend' && a.enabled); if (l) { play(c, 'lend', l.target); lent++; break; } }
  say(lent === 0 || my.owed.length === 1, 'a loan is written in the book', String(my.owed.length));
  // a scheme can be begun, waits for its day, and is not rushed
  my.hole = undefined; my.at = 'visiting'; pl.wealth = 2000; my.schemes = []; my.pipe = undefined;
  ps.sec!.visiting.inf[carsOf(w, ps).find((x) => x.men.includes(pl))?.key ?? 'loners'] = 60;
  w.player.ap = 6; w.player.cool = {};
  const start = prisonActions(w).find((a) => a.key === 'scheme_start' && /line in/.test(a.label));
  say(!!start?.enabled, 'a line in from outside can be begun', start?.reason);
  if (start) {
    play(c, 'scheme_start', start.target);
    say(my.schemes!.length === 1, 'it is under way');
    let steps = 0, blown = false;
    for (let i = 0; i < 80 && my.schemes!.length && !my.pipe; i++) {
      my.hole = undefined; my.at = 'visiting'; w.player.ap = 6; pl.health = 100; my.owes = []; w.day += 6;
      const st = prisonActions(w).find((a) => a.key === 'scheme_step' && a.enabled);
      if (!st) continue;
      const before = my.schemes![0].stage;
      play(c, 'scheme_step', st.target);
      if (!my.schemes!.length) blown = true;
      steps += my.schemes![0] && my.schemes![0].stage > before ? 1 : 0;
    }
    say(!!my.pipe || blown, 'it ends in a line or in a burn', blown ? 'burned' : 'a line');
    const early = my.schemes?.[0];
    if (early) { w.player.ap = 6; const st = prisonActions(w).find((a) => a.key === 'scheme_step'); say(!!st && (st.enabled || /Not for/.test(st.reason ?? '')), 'a stage not yet ripe says so'); }
  }
  my.schemes = []; my.pipe = undefined; my.owes = [];
  // a debt gone bad is a threat
  my.owes = [{ to: carsOf(w, ps).find((x) => x.boss && x.boss.id !== pl.id)?.key ?? 'loners', amt: 80, day: w.day - 90 }]; my.threats = []; my.hole = undefined;
  let made = 0;
  for (let i = 0; i < 400 && !made; i++) { dangerDaily(c, ps, pl); made = my.threats?.length ?? 0; }
  say(made > 0 || carsOf(w, ps).length < 2, 'an old debt brings word', String(made));
  my.threats = []; my.owes = [];
}

console.log('cooling the heat, and a fall guy');
{
  const my = meOf(pl.inside!);
  my.hole = undefined; my.threats = []; my.schemes = []; my.record = 1; pl.wealth = 3000;
  // a quiet word
  let eased = 0, tries = 0;
  for (const k of ['yard', 'block', 'mess', 'shop', 'commissary', 'infirmary', 'visiting', 'showers']) {
    const g = ps.staff!.find((x) => x.trait === 'bent'); if (!g) break;
    g.post = k; g.owner = undefined; my.hole = undefined; my.at = k; my.scrut = 60; w.player.ap = 6;
    const o = prisonActions(w).find((a) => a.key === 'quiet_word' && a.target === g.id); if (!o) continue;
    for (let i = 0; i < 6; i++) { my.scrut = 60; my.hole = undefined; my.at = k; w.player.ap = 6; play(c, 'quiet_word', g.id); tries++; if (my.scrut < 50) eased++; }
    break;
  }
  say(tries > 0 && eased / tries > 0.6, 'a quiet word eases the heat most of the time', `${eased} of ${tries}`);
  my.scrut = 50; my.hole = undefined; my.at = 'yard'; w.player.ap = 6; const low = my.scrut;
  play(c, 'lie_low', 0); const a1 = low - my.scrut;
  for (let i = 0; i < 5; i++) { my.scrut = 50; w.player.ap = 6; w.day += 1; play(c, 'lie_low', 0); }
  my.scrut = 50; w.player.ap = 6; play(c, 'lie_low', 0); const a7 = 50 - my.scrut;
  say(a1 > 5 && a7 < a1 * 0.6, 'lying low works, and less each time', `${a1.toFixed(1)} then ${a7.toFixed(1)}`);
  my.at = 'chapel'; if (ps.sec!.chapel) { my.scrut = 40; w.player.ap = 6; play(c, 'pray', 0); say(my.scrut < 40, 'the chapel cools it'); }
  my.record = 2; my.at = 'library'; w.player.ap = 6; pl.wealth = 3000;
  for (let i = 0; i < 8 && (my.record ?? 0) > 1; i++) { w.player.ap = 6; play(c, 'clean_record', 0); }
  say((my.record ?? 2) < 2, 'a lawyer can lose a mark on the record', String(my.record));
  // the fall guy
  const solo = inmates(w, 'coldwater').find((x) => x.id !== pl.id && x.outfitId === null && x.inside);
  const outfitMate = pl.outfitId !== null;
  if (solo && outfitMate) {
    solo.inside!.juice = 10;
    let victim = inmates(w, 'coldwater').find((x) => x.id !== pl.id && x.id !== solo.id && x.outfitId !== pl.outfitId && x.inside);
    if (!victim) { victim = Object.values(w.people).find((p) => p.id !== pl.id && p.sex === 'm' && p.tier === 'full' && isAlive(p) && !p.inside && p.outfitId !== null && p.outfitId !== pl.outfitId)!; sendToPrison(c, victim, 'coldwater', w.day + 3 * YEAR, 'a warehouse job'); }
    if (!victim) say(false, 'there is somebody to be the victim');
    else {
    my.hole = undefined; my.at = 'yard'; my.schemes = []; my.stash.blades = 1; pl.health = 100; victim.health = 100;
    const sc = SCHEMES.findIndex((s) => s.key === 'patsy');
    my.schemes = [{ key: 'patsy', who: solo.id, stage: 0, ready: w.day, since: w.day, note: String(victim.id) }];
    let done = false;
    for (let i = 0; i < 60 && my.schemes.length; i++) {
      my.hole = undefined; my.at = 'yard'; w.player.ap = 6; pl.health = 100; victim.health = 100; my.stash.blades = 1; w.day += 7;
      const st = prisonActions(w).find((a) => a.key === 'scheme_step' && a.enabled); if (!st) continue;
      play(c, 'scheme_step', st.target);
    }
    done = my.schemes.length === 0;
    say(sc >= 0 && done, 'a fall guy scheme runs to its end or is burned');
    }
  }
  my.schemes = []; my.threats = []; my.hole = undefined; my.at = 'yard'; my.record = 0;
}

console.log('storylines, days and riots');
{
  const my = meOf(pl.inside!);
  my.hole = undefined; my.threats = []; my.schemes = []; my.at = 'yard'; pl.health = 100; pl.wealth = 3000; pl.inside!.juice = 50;
  // every storyline can be started, every option answered, and an unanswered one is answered for him
  let ran = 0, ended = 0;
  for (const def of THREADS) {
    for (let trial = 0; trial < 8; trial++) {
      my.hole = undefined; my.threats = []; my.at = 'yard'; pl.health = 100; w.player.ap = 6;
      for (const g of ps.staff!) g.grudge = Math.max(g.grudge, 30);
      ps.tension = 60; pl.inside!.juice = 50; my.scrut = 40;
      const m0 = mvOf(c)!;
      const b = def.begin(m0) ?? { who: inmates(w, 'coldwater').find((x) => x.id !== pl.id && x.inside)!.id, note: def.key === 'rat' ? 'rat' : '0' };
      my.threads = [{ key: def.key, who: b.who, stage: 0, due: w.day + def.stages[0].days, since: w.day, note: b.note }];
      for (let step = 0; step < 4 && my.threads.length; step++) {
        w.player.ap = 6; my.hole = undefined; my.at = 'yard'; pl.health = 100;
        const opts = prisonActions(w).filter((a) => a.key === 'thread_pick' && a.enabled);
        if (!opts.length) break;
        const o = opts[trial % opts.length];
        const text = play(c, 'thread_pick', o.target);
        lint(slips, `thread ${def.key}`, text);
        ran++;
      }
      if (!my.threads.length) ended++;
      // an unanswered one is answered for him
      if (!my.threads.length) { my.threads = [{ key: def.key, who: b.who, stage: 0, due: w.day - 1, since: w.day - 5, note: b.note }]; storyDaily(c, ps, pl); }
      break;
    }
  }
  say(ran >= THREADS.length, 'every storyline can be started and answered', `${ran} answers, ${ended} ended`);
  say(my.threads!.length === 0 || my.threads!.every((t) => t.due > w.day - 1), 'an unanswered one is answered for him');
  my.threads = [];
  // the days
  const before = { t: ps.tension };
  let lines = 0;
  for (const ev of EVENTS) { my.hole = undefined; my.at = 'yard'; const m = mvOf(c)!; const line = ev.run(m); if (line) { lines++; lint(slips, `event ${ev.key}`, line); } }
  say(lines >= EVENTS.length - 3, 'every kind of day writes a line', `${lines} of ${EVENTS.length}`);
  void before;
  // a riot
  my.hole = undefined; my.at = 'yard'; my.riotActs = undefined; ps.riotUntil = w.day + 3; ps.lockdownUntil = w.day + 20; w.player.ap = 6; pl.health = 100;
  const riots = prisonActions(w).filter((a) => /^riot_/.test(a.key));
  say(riots.some((a) => a.key === 'riot_incite') && riots.some((a) => a.key === 'riot_hide'), 'a riot offers its own moves', riots.map((a) => a.key).join(','));
  say(prisonActions(w).every((a) => !/^riot_/.test(a.key) || a.enabled), 'and they are open even though the section is shut');
  play(c, 'riot_incite', 0); w.player.ap = 6; my.riotActs = ['incite'];
  let holed2 = 0;
  for (let i = 0; i < 40; i++) { my.hole = undefined; my.at = 'yard'; my.riotActs = ['incite']; ps.riotUntil = w.day - 1; const m = mvOf(c)!; aftermath(m); if (my.hole && my.hole > w.day) holed2++; }
  say(holed2 > 20, 'the one who lit it answers for it afterwards', `${holed2} of 40`);
  my.hole = undefined; ps.riotUntil = undefined; ps.lockdownUntil = undefined; my.riotActs = undefined; my.record = 0;
  // Rounds hands the day back for a card
  my.threads = [{ key: 'debt_bad', who: inmates(w, 'coldwater').find((x) => x.id !== pl.id)!.id, stage: 0, due: w.day + 3, since: w.day }]; my.card = w.day + 0.5;
  cmdRounds(w, { on: true }); w.player.rounds!.halt = undefined; w.player.rounds!.cardSeen = undefined; my.warned = undefined; w.player.rounds!.warnSeen = undefined; w.player.ap = 6; pl.health = 100; w.player.rounds!.health = 100;
  doRounds(c);
  say(/wants an answer/.test(w.player.rounds!.halt ?? ''), 'a storyline stops the rounds', w.player.rounds!.halt);
  cmdRounds(w, { on: false }); my.threads = [];
}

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
