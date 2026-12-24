// The work: is there enough of it, and does the board show the same thing twice?
// Part A  the catalogue: kinds of work in every era, premises for every kind, how each one ends, and the prose of all of it.
// Part B  the board: twelve years of offers in five different eras, to a man who lets every one of them lapse.
// Part C  the endings: every way in, won and lost, reads as its own story and not the template.
// Part D  the loose ends: a finished job can leave another one on the board.
// Part E  the card the player sees.
// Usage: npx tsx src/headless/jobs.ts [seed=4242]
import { newWorld } from '../sim/gen';
import { ctxOf } from '../sim/world';
import { dateOf, dayOf, liveIn, yearOf } from '../sim/calendar';
import { ANY_BEATS, BEATS, JOB, JOBS, type JobDef, type Twist } from '../sim/data/jobs';
import { MORE_BEATS } from '../sim/data/jobs2';
import { ONE_MORE } from '../sim/data/onemore';
import { LEADS, TWISTS } from '../sim/data/twists';
import { TALES } from '../sim/data/tales';
import { boardOf, finishJob, makeJob, offerJobsMonthly, oddsOf, placeFit } from '../sim/jobs';
import { workView } from '../sim/view3';
import { wire } from '../sim/wire';
import { lint, report, type Slips } from './slips';
import type { Job, World } from '../sim/types';

const seed = Number(process.argv[2] ?? 4242);
wire();
let failures = 0;
const say = (ok: boolean, what: string, detail = '') => {
  console.log(`${ok ? '  ok  ' : '  FAIL'} ${what}${detail ? ` (${detail})` : ''}`);
  if (!ok) failures++;
};

const board = JOBS.filter((j) => !j.war);
const WORKING = new Set(['heist', 'theft', 'hustle', 'fix', 'muscle', 'paper', 'smuggling']);

// what a placeholder is, when a piece of writing is looked at by itself
const SAMPLE: Record<string, string> = {
  street: 'Pell Row', place: 'the Alhambra Bar', hood: 'The Rookery', owner: 'Sal Moretti', giver: 'Tony Barca', victim: 'Dan Rourke', where: 'the Alhambra Bar on Pell Row',
  crew: 'Joey and Lou', crew1: 'Joey', leader: 'Mickey', goods: 'furs', wrong: 'left shoes', paper: 'the Ledger', rival: 'the Corbin crew', lead: 'Ferris', approach: 'the back door',
};
// (a name dropped in at the start of a sentence still starts it, as the card does it)
const fillSample = (s: string) => s.replace(/\{([a-z0-9]+)\}/g, (_m, k: string) => SAMPLE[k] ?? `{${k}}`).replace(/(^|[.!?] )([a-z])/g, (_m, a: string, b: string) => a + b.toUpperCase());

// ---------------------------------------------------------------- A. the catalogue
console.log('A. the catalogue');
{
  // enough of every kind of work, in every era
  const MIN: Record<string, number> = { heist: 5, theft: 6, hustle: 6, fix: 4, muscle: 5, paper: 5, smuggling: 3, politics: 3, family: 4 };
  const thin: string[] = [];
  let thinnest = 999;
  for (let y = 1920; y < 2020; y += 5) {
    const live = board.filter((j) => y >= j.from && liveIn(j.to, y));
    thinnest = Math.min(thinnest, live.length);
    for (const [cat, n] of Object.entries(MIN)) { const have = live.filter((j) => j.cat === cat).length; if (have < n) thin.push(`${y} ${cat} ${have}/${n}`); }
  }
  say(thin.length === 0, 'every kind of work has enough to choose from in every era', thin.slice(0, 5).join(', '));
  say(thinnest >= 50, 'and no era is thin overall', `${thinnest} kinds live at the thinnest`);

  // the premises, the endings and the loose ends all belong to kinds that exist
  const stray = [...Object.keys(TWISTS), ...Object.keys(LEADS), ...Object.keys(TALES)].filter((k) => !JOB[k]);
  say(stray.length === 0, 'every premise, loose end and ending is for a kind that exists', stray.slice(0, 5).join(', '));

  // every kind turns up in more than one way, and in every era it is live
  const few = board.filter((j) => (j.twists?.length ?? 0) < (WORKING.has(j.cat) ? 3 : 2)).map((j) => j.key);
  say(few.length === 0, 'every kind of work turns up in several different ways', `${few.length} short: ${few.slice(0, 8).join(', ')}`);
  const bare: string[] = [];
  for (const j of board) for (let y = Math.max(1920, j.from); y <= Math.min(2019, j.to); y += 10) {
    const n = (j.twists ?? []).filter((t) => (t.from ?? 0) <= y && y <= (t.to ?? 9999)).length;
    if (n < 2) { bare.push(`${j.key} ${y}`); break; }
  }
  say(bare.length === 0, 'and in every era it is live, at least two of them are possible', bare.slice(0, 6).join(', '));
  const total = board.reduce((n, j) => n + (j.twists?.length ?? 0), 0);
  say(total >= 220, 'there are a great many premises in all', `${total}`);
  const titled = board.reduce((n, j) => n + (j.twists ?? []).filter((t) => t.label).length, 0);
  say(titled >= 40, 'and a good many of them have a title of their own', `${titled}`);

  // well made: unique keys, sensible eras and months, real complications, a way in that does not repeat the kind's own
  const bad: string[] = [];
  for (const j of board) {
    const keys = new Set<string>();
    for (const t of j.twists ?? []) {
      const at = `${j.key}.${t.key}`;
      if (keys.has(t.key)) bad.push(`${at} twice`);
      keys.add(t.key);
      if (!t.blurb || t.blurb.length < 40 || t.blurb.length > 330) bad.push(`${at} blurb of ${t.blurb?.length ?? 0} characters`);
      if (t.from !== undefined && t.from < j.from) bad.push(`${at} starts before the kind does`);
      if (t.to !== undefined && !liveIn(j.to, t.to) && t.to > j.to) bad.push(`${at} runs past the kind`);
      if ((t.months ?? []).some((m) => m < 0 || m > 11 || !Number.isInteger(m))) bad.push(`${at} has a month that is not one`);
      if (t.wt !== undefined && !(t.wt > 0)) bad.push(`${at} weight`);
      if (t.approach && j.approaches.filter((a) => a.key === t.approach!.key && !a.twist).length) bad.push(`${at} way in repeats the kind's`);
      for (const b of t.beats ?? []) if (!BEATS[b]) bad.push(`${at} complication ${b} does not exist`);
      if (t.venues && !t.venues.length) bad.push(`${at} empty venues`);
    }
    for (const b of j.beats) if (!BEATS[b]) bad.push(`${j.key} complication ${b} does not exist`);
    if (j.approaches.length < 2) bad.push(`${j.key} has one way in`);
  }
  say(bad.length === 0, 'every premise is well made', bad.slice(0, 5).join('; '));

  // how it ends: a line for every way in, and more than one way to lose
  const untold: string[] = [];
  for (const j of board) {
    const t = TALES[j.key];
    if (!t) { untold.push(j.key); continue; }
    const ways = j.approaches.filter((a) => !a.twist);
    const wins = Object.values(t.win).reduce((n, l) => n + l.length, 0);
    const own = new Set((j.twists ?? []).flatMap((x) => (x.win?.length && x.approach ? [x.approach.key] : [])));
    const ownWays = j.approaches.filter((a) => a.twist && !own.has(a.key));
    if (ways.some((a) => !(t.win[a.key]?.length || t.win['*']?.length)) || ownWays.some((a) => !(t.win[a.key]?.length || t.win['*']?.length)) || wins < 3 || t.mess.length < 2 || t.fail.length < 2) untold.push(j.key);
  }
  say(untold.length === 0, 'every kind of work has its own endings', `${untold.length} without: ${untold.slice(0, 8).join(', ')}`);

  // the prose: all of it, with the blanks filled in
  const slips: Slips = new Map();
  const L = (where: string, s: string | undefined) => {
    if (!s) return;
    const t = fillSample(s);
    lint(slips, where, t);
    if (/[—–]/.test(t)) lint(slips, where, t.replace(/[—–]/, ' ,, '));   // a long dash in game prose shows up as a slip
  };
  for (const j of JOBS) {
    L(`${j.key} blurb`, j.blurb); L(`${j.key} label`, j.label);
    for (const a of j.approaches) { L(`${j.key}/${a.key} label`, a.label); L(`${j.key}/${a.key} hint`, a.hint); }
    for (const t of j.twists ?? []) {
      L(`${j.key}.${t.key} blurb`, t.blurb); L(`${j.key}.${t.key} label`, t.label); L(`${j.key}.${t.key} note`, t.note);
      for (const x of [...(t.win ?? []), ...(t.mess ?? []), ...(t.fail ?? [])]) L(`${j.key}.${t.key} ending`, x);
    }
    for (const l of LEADS[j.key] ?? []) L(`${j.key} lead`, l.note);
    const t = TALES[j.key];
    if (t) { for (const [k, ls] of Object.entries(t.win)) for (const x of ls) L(`${j.key}/${k} won`, x); for (const x of t.mess) L(`${j.key} messy`, x); for (const x of t.fail) L(`${j.key} lost`, x); }
  }
  for (const b of Object.values(BEATS)) {
    L(`beat ${b.key} title`, b.title); L(`beat ${b.key} text`, b.text);
    for (const o of b.opts) { L(`beat ${b.key}/${o.key} label`, o.label); L(`beat ${b.key}/${o.key} hint`, o.hint); L(`beat ${b.key}/${o.key} ok`, o.okText); L(`beat ${b.key}/${o.key} bad`, o.badText); }
  }
  say(report(slips) === 0, 'and none of it has a slip in it');

  // the new complications are worth having, and somebody raises them
  const used = new Set<string>([...ANY_BEATS, ...JOBS.flatMap((j) => j.beats), ...JOBS.flatMap((j) => (j.twists ?? []).flatMap((t) => t.beats ?? []))]);
  const extra = new Set(ONE_MORE.map((b) => b.key)), troubles = MORE_BEATS.filter((b) => !extra.has(b.key));
  const lonely = troubles.filter((b) => !used.has(b.key)).map((b) => b.key);
  say(lonely.length === 0, 'every new complication is raised by some kind of work', lonely.join(', '));
  const thinBeat = troubles.filter((b) => b.opts.length < 3 || b.opts.some((o) => !o.hint || !o.okText) || b.text.length < 60).map((b) => b.key);
  say(thinBeat.length === 0, 'and has choices, each with something to say', thinBeat.join(', '));
  say(troubles.length >= 14, 'there are new complications', `${troubles.length}`);
  // the nights that go well, and offer more: each belongs to a kind of work, and to ways of doing it that exist, and one of its answers is always safe
  const odd = ONE_MORE.filter((b) => { const d = JOB[b.key.slice(5).replace(/2$/, '')]; return !d || (b.ways ?? []).some((i) => !d.approaches[i]) || b.opts.length < 2 || !b.opts.some((o) => o.base === undefined) || b.opts.some((o) => !o.hint || !o.okText || (o.base !== undefined && (!o.badText || !o.bad))) || b.text.length < 60; }).map((b) => b.key);
  say(!odd.length, 'every offer of more belongs to its work and can be turned down', `${ONE_MORE.length}${odd.length ? `: ${odd.join(', ')}` : ''}`);
}

// ---------------------------------------------------------------- B. the board
console.log('B. the board');
const RUNS: [number, number][] = [[4242, 1925], [7, 1946], [99, 1968], [1234, 1990], [5150, 2008]];
interface Offer { key: string; twist?: string; cat: string; day: number; id: number }
const cards = new Map<number, { label: string; blurb: string }>();
function offersOf(s: number, year: number, years: number): { offers: Offer[]; w: World } {
  const w = newWorld({ seed: s });
  const c = ctxOf(w);
  w.people[w.player.charId].rank = 'associate';
  w.day = dayOf(year);
  const seen = new Set<number>();
  const offers: Offer[] = [];
  for (let m = 0; m < years * 12; m++) {
    w.day += 30;
    offerJobsMonthly(c);
    const view = workView(w);
    for (const j of w.jobs ?? []) if (j.player && j.started === undefined && !j.done && !seen.has(j.id)) {
      seen.add(j.id);
      offers.push({ key: j.def, twist: j.twist, cat: JOB[j.def].cat, day: w.day, id: j.id });
      const card = view?.board.find((x) => x.id === j.id);
      if (card) cards.set(j.id, { label: card.label, blurb: card.blurb });
    }
  }
  return { offers, w };
}
{
  const slips: Slips = new Map();
  let fewest = 999, mostShare = 0, mostKey = '', repeats: string[] = [], backToBack: string[] = [], misfit: string[] = [], quiet: string[] = [], offered = 0, twisted = 0;
  const gaps: number[] = [];
  for (const [s, year] of RUNS) {
    const { offers, w } = offersOf(s, year, 12);
    offered += offers.length;
    const distinct = new Set(offers.map((o) => `${o.key}:${o.twist ?? ''}`));
    fewest = Math.min(fewest, distinct.size);
    const count: Record<string, number> = {};
    for (const o of offers) count[o.key] = (count[o.key] ?? 0) + 1;
    for (const [k, n] of Object.entries(count)) if (n / offers.length > mostShare) { mostShare = n / offers.length; mostKey = `${k} in ${year}`; }
    // the same premise, and the same kind, too soon
    offers.forEach((o, i) => {
      for (let b = Math.max(0, i - 12); b < i; b++) if (offers[b].key === o.key && (offers[b].twist ?? '') === (o.twist ?? '')) repeats.push(`${o.key}:${o.twist ?? ''} in ${year}`);
      for (let b = Math.max(0, i - 3); b < i; b++) if (offers[b].key === o.key) backToBack.push(`${o.key} in ${year}`);
      if (o.twist) twisted++;
    });
    // every year shows a spread of kinds of work
    for (let y = yearOf(offers[0].day); y < year + 12; y++) {
      const cats = new Set(offers.filter((o) => yearOf(o.day) === y).map((o) => o.cat));
      if (cats.size < 5) quiet.push(`${year}+${y - year} ${cats.size} kinds`);
    }
    // a premise keeps to its own era, months and places
    for (const o of offers) {
      const t = o.twist ? JOB[o.key].twists?.find((x) => x.key === o.twist) : undefined;
      if (o.twist && !t) { misfit.push(`${o.key}:${o.twist} is not a premise`); continue; }
      if (!t) continue;
      const yr = yearOf(o.day), m = dateOf(o.day).m;
      if ((t.from && yr < t.from) || (t.to && yr > t.to)) misfit.push(`${o.key}:${t.key} in ${yr}`);
      if (t.months && !t.months.includes(m)) misfit.push(`${o.key}:${t.key} in month ${m}`);
      const job = (w.jobs ?? []).find((j) => j.id === o.id);
      const h = job ? w.hoods[job.hood] : undefined;
      if (h && ((t.wealthMin && h.wealth < t.wealthMin) || (t.wealthMax && h.wealth > t.wealthMax) || (t.docks && !h.docks))) misfit.push(`${o.key}:${t.key} in ${h.name}`);
    }
    for (const o of offers) { const cd = cards.get(o.id); if (cd) { lint(slips, `${o.key}:${o.twist ?? ''} card`, cd.blurb); lint(slips, `${o.key}:${o.twist ?? ''} title`, cd.label); } }
    gaps.push(offers.length);
  }
  say(fewest >= 100, 'twelve years of offers show a hundred different premises', `${fewest} at the fewest (${gaps.join(', ')} offers a run)`);
  say(mostShare <= 0.07, 'and no kind of work is more than seven in a hundred of them', `${mostKey} ${Math.round(mostShare * 1000) / 10}%`);
  say(repeats.length === 0, 'the same premise is never shown twice within twelve offers', repeats.slice(0, 4).join(', '));
  say(backToBack.length === 0, 'and the same kind of work never twice within four', backToBack.slice(0, 4).join(', '));
  say(quiet.length === 0, 'every year shows at least five different kinds of work', quiet.slice(0, 4).join(', '));
  say(misfit.length === 0, 'a premise keeps to its own era, month and place', misfit.slice(0, 4).join(', '));
  say(twisted / Math.max(1, offered) >= 0.85, 'nearly every offer is a premise of its own', `${Math.round((100 * twisted) / Math.max(1, offered))}% of ${offered}`);
  say(report(slips) === 0, 'and every card reads cleanly');
}

// the board's memory of what it showed lives in a field of its own: the family actions keep their cooldowns in `recent`, and the two must never be one list
{
  const w = newWorld({ seed });
  const c = ctxOf(w);
  w.people[w.player.charId].rank = 'associate';
  w.day = dayOf(1950);
  (w.player as { recent?: unknown }).recent = { '5:visit': [w.day] };
  let threw = '';
  try { for (let m = 0; m < 6; m++) { w.day += 30; offerJobsMonthly(c); } } catch (e) { threw = String(e).slice(0, 120); }
  say(!threw, 'the board works beside the family actions\' cooldowns', threw);
  say(Array.isArray(w.player.boardSeen) && !Array.isArray((w.player as { recent?: unknown }).recent), 'and neither of them is the other\'s list');
}

// ---------------------------------------------------------------- C. the endings
console.log('C. the endings');
{
  const slips: Slips = new Map();
  const generic = /went the way you planned it|came to nothing|except a long night|It went wrong at/;
  let made = 0;
  const templated: string[] = [], same: string[] = [];
  const wonBy = new Map<string, string>();
  for (const def of board) {
    const to = Math.min(2019, def.to), year = Math.round((Math.max(1920, def.from) + to) / 2);
    const w = newWorld({ seed });
    const c = ctxOf(w);
    const pl = w.people[w.player.charId];
    w.day = dayOf(year) + 60;
    const o = pl.outfitId !== null ? w.outfits[pl.outfitId] : undefined;
    const hood = w.hoods.findIndex((_h, i) => placeFit(w, def, i, o) > 0);
    const at = hood >= 0 ? hood : pl.hood;
    const ways = def.approaches.filter((a) => !a.twist);
    for (const a of ways) for (const win of [true, false]) {
      const job: Job = makeJob(c, def, pl, at, 'own');
      job.approach = a.key; job.started = w.day; job.due = w.day;
      const text = finishJob(c, job, true, { ...oddsOf(w, job, a.key), p: win ? 1 : 0.0001 });
      made++;
      lint(slips, `${def.key}/${a.key} ${win ? 'won' : 'lost'}`, text);
      if (generic.test(text)) templated.push(`${def.key}/${a.key} ${win ? 'won' : 'lost'}`);
      if (win && job.result !== 'failed' && job.result !== 'busted') {
        const line = text.replace(/\$[\d,]+/g, '$').replace(/^[^.]*\./, '');
        const was = wonBy.get(line);
        if (was && was.split('/')[0] !== def.key) same.push(`${def.key}/${a.key} reads like ${was}`);
        wonBy.set(line, `${def.key}/${a.key}`);
      }
    }
    // the way in that only one premise has
    for (const t of def.twists ?? []) if (t.approach) {
      const job: Job = makeJob(c, def, pl, at, 'own');
      job.twist = t.key; job.approach = t.approach.key; job.started = w.day; job.due = w.day;
      const text = finishJob(c, job, true, { ...oddsOf(w, job, t.approach.key), p: 1 });
      made++;
      lint(slips, `${def.key}.${t.key} won`, text);
      if (generic.test(text)) templated.push(`${def.key}.${t.key} won`);
    }
  }
  say(made > 150, 'every way into every kind of work was tried, won and lost', `${made} endings`);
  say(templated.length === 0, 'none of them is the template', `${templated.length}: ${templated.slice(0, 5).join(', ')}`);
  say(same.length === 0, 'and no two kinds of work end in the same words', same.slice(0, 3).join('; '));
  say(report(slips) === 0, 'and every ending reads cleanly');
}

// ---------------------------------------------------------------- D. the loose ends
console.log('D. the loose ends');
{
  const bad: string[] = [];
  let n = 0;
  for (const [key, list] of Object.entries(LEADS)) {
    const def = JOB[key];
    if (!def) continue;
    for (const l of list) {
      n++;
      const to = JOB[l.def];
      if (!to) { bad.push(`${key} -> ${l.def} does not exist`); continue; }
      if (l.def === key) bad.push(`${key} leads to itself`);
      if (!(l.chance > 0 && l.chance <= 1)) bad.push(`${key} -> ${l.def} chance`);
      if (to.war || to.cat === 'family') bad.push(`${key} -> ${l.def} is not work for a board`);
      if (Math.max(def.from, to.from) > Math.min(def.to, to.to)) bad.push(`${key} -> ${l.def} never both live`);
      if (l.note.length < 40) bad.push(`${key} -> ${l.def} note`);
    }
  }
  say(n >= 14, 'there are loose ends to be left', `${n}`);
  say(bad.length === 0, 'each one leads somewhere real', bad.slice(0, 4).join('; '));

  // one is forced, and the job it leaves is on the board with its own words
  const key = Object.keys(LEADS).find((k) => JOB[k] && !JOB[k].war && LEADS[k].some((l) => l.on !== 'any'));
  if (key) {
    const def = JOB[key];
    const lead = LEADS[key].find((l) => l.on !== 'any')!;
    const was = lead.chance;
    lead.chance = 1;
    const to = JOB[lead.def];
    const year = Math.round((Math.max(def.from, to.from) + Math.min(def.to, to.to, 2019)) / 2);
    const w = newWorld({ seed });
    const c = ctxOf(w);
    const pl = w.people[w.player.charId];
    w.day = dayOf(year) + 60;
    const o = pl.outfitId !== null ? w.outfits[pl.outfitId] : undefined;
    const hood = Math.max(0, w.hoods.findIndex((_h, i) => placeFit(w, def, i, o) > 0 && placeFit(w, to, i, o) > 0));
    const job = makeJob(c, def, pl, hood, 'own');
    job.approach = def.approaches.find((a) => !a.twist)!.key; job.started = w.day; job.due = w.day;
    for (const x of boardOf(w)) if (x.id !== job.id) x.done = true;
    finishJob(c, job, true, { ...oddsOf(w, job, job.approach), p: 1 });
    lead.chance = was;
    const next = boardOf(w).find((x) => x.def === lead.def && x.note);
    say(!!next, `a finished ${key} can leave ${lead.def} on the board`, next ? '' : 'nothing was left');
    const card = next ? workView(w)?.board.find((x) => x.id === next.id) : undefined;
    say(!!card && card.blurb.length > 30 && !/[{}]/.test(card.blurb) && /loose end|last job|left over/i.test(card.sourceLine), 'with a card that says where it came from', card ? `${card.sourceLine} / ${card.blurb.slice(0, 50)}` : 'no card');
    const slips: Slips = new Map();
    if (card) lint(slips, 'lead card', card.blurb);
    say(report(slips) === 0, 'and reads cleanly');
  } else say(false, 'a finished job can leave another on the board', 'no kind has a loose end');
}

// ---------------------------------------------------------------- E. the card
console.log('E. the card');
{
  const w = newWorld({ seed });
  const c = ctxOf(w);
  w.people[w.player.charId].rank = 'associate';
  w.day = dayOf(1950);
  for (let m = 0; m < 24; m++) { w.day += 30; offerJobsMonthly(c); }
  const view = workView(w)!;
  const wrong: string[] = [];
  for (const card of view.board) {
    const job = (w.jobs ?? []).find((j) => j.id === card.id)!;
    const def = JOB[job.def];
    const tw: Twist | undefined = def.twists?.find((t) => t.key === job.twist);
    const allowed = new Set(def.approaches.filter((a) => !a.twist || a.twist === job.twist).map((a) => a.key));
    for (const a of card.approaches) if (!allowed.has(a.key)) wrong.push(`${def.key}.${job.twist ?? '-'} shows ${a.key}`);
    if (tw?.label && card.label !== tw.label) wrong.push(`${def.key}.${tw.key} title ${card.label}`);
    // the card tells this premise, and not the kind's plain account
    const head = tw ? tw.blurb.split('{')[0].slice(0, 24) : '';
    if (tw && head.length >= 12 && !card.blurb.toLowerCase().startsWith(head.toLowerCase())) wrong.push(`${def.key}.${tw.key} card says "${card.blurb.slice(0, 30)}"`);
  }
  say(view.board.length >= 3, 'a board was built', `${view.board.length} jobs`);
  say(wrong.length === 0, 'each card shows its own premise: its title and its ways in', wrong.slice(0, 4).join('; '));
  // a premise's own way in works like any other: it has odds
  let ways = 0, noOdds: string[] = [];
  for (const def of board) for (const t of def.twists ?? []) if (t.approach) {
    ways++;
    const job = { id: 1, def: def.key, leader: w.player.charId, crew: [], outfit: null, hood: 0, source: 'own', offered: w.day, expires: w.day + 40, twist: t.key } as unknown as Job;
    const o = oddsOf(w, job, t.approach.key, [], 'even', []);
    if (!(o.p > 0 && o.p < 1) || !o.pay[1]) noOdds.push(`${def.key}.${t.key}`);
  }
  say(noOdds.length === 0, 'and the way in that only a premise has comes with odds and a payoff', `${ways} of them; ${noOdds.slice(0, 4).join(', ')}`);
}

console.log(failures ? `\n${failures} FAILED` : '\nall ok');
process.exit(failures ? 1 : 0);
