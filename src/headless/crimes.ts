// The crimes (sim/data/crimes): is each sheet whole, does everything it points at exist, is everything about a crime on its sheet and
// nowhere else, and can a new one be added without touching the rest of the game? For the last, a crime nobody has heard of is put on
// the list and the city is played. (How the board and the odds behave is in jobs.ts.)
// Usage: npx tsx src/headless/crimes.ts [seed=4242]
import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { CRIMES } from '../sim/data/crimes';
import { FORMULA, Run, told, type Crime, type Ending, type Night } from '../sim/data/crimes/kit';
import { TRAIT_BEATS } from '../sim/data/beattraits';
import { BEATS, JOB, addWork } from '../sim/data/jobs';
import { SimHost } from '../sim/host';
import { RESULTS } from '../sim/jobresults';
import { boardOf, finishJob, jobNoun, makeJob, oddsOf, oneMoreFor, paceOf } from '../sim/jobs';
import { workView } from '../sim/view3';
import { lint, report, type Slips } from './slips';

const seed = Number(process.argv[2] ?? 4242);
let failures = 0;
const slips: Slips = new Map();
const say = (ok: boolean, what: string, detail = '') => { console.log(`${ok ? '  ok  ' : '  FAIL'} ${what}${detail ? ` (${detail})` : ''}`); if (!ok) failures++; };
const here = join(dirname(fileURLToPath(import.meta.url)), '..', 'sim');
const FOLDER: Record<Night, string> = { in: 'breakin', road: 'run', lean: 'lean', hold: 'hold', talk: 'talk' };
new SimHost();   // puts the game together, so that the war crimes have been taught their part

console.log('A. every sheet is whole');
{
  const holes: string[] = [], hole = (d: Crime, what: string) => holes.push(`${d.key}: ${what}`);
  for (const d of CRIMES) {
    if (!d.label || !d.blurb || !d.noun) hole(d, 'no name, no noun or no line about it');
    if (d.from > d.to) hole(d, 'its years are the wrong way round');
    if (!d.approaches.length || new Set(d.approaches.map((a) => a.key)).size !== d.approaches.length) hole(d, 'no way in, or two of the same name');
    if (d.crew[0] > d.crew[1] || (d.crew[1] > 0 && !d.roles.length) || !Object.keys(d.lead).length) hole(d, 'nobody to do it');
    if (d.pay[0] > d.pay[1] || !(d.base > 0 && d.base < 1) || !(d.danger >= 0 && d.danger < 1)) hole(d, 'its numbers');
    for (const b of [...d.beats, ...(d.twists ?? []).flatMap((t) => t.beats ?? [])]) if (!BEATS[b]) hole(d, `no such trouble as ${b}`);
    for (const l of d.leads ?? []) if (!JOB[l.def] || l.def === d.key) hole(d, `leads to ${l.def}`);
    for (const m of d.more) { if (BEATS[m.key] !== m) hole(d, `${m.key} is not on the list of moments`); if ((m.ways ?? []).some((i) => !d.approaches[i])) hole(d, `${m.key} is after a way in that it hasn't got`); }
    for (const k of Object.keys(d.tale.win)) if (!d.approaches.some((a) => a.key === k)) hole(d, `an ending for ${k}, which is not a way in`);
    if (d.approaches.some((a) => !a.twist && !d.tale.win[a.key]?.length)) hole(d, 'a way in with no ending');
    if (d.victim === 'civilian' && !d.approaches.some((a) => a.harm) && d.night === 'lean') hole(d, 'leans on somebody, and no way in says what it does to him');
    if (d.war && !(d.live && d.aim && d.after)) hole(d, 'war work that was never taught its part (warwork.ts)');
  }
  say(!holes.length, `${CRIMES.length} crimes, nothing left out`, holes.slice(0, 6).join('; '));
  say(new Set(CRIMES.map((d) => d.key)).size === CRIMES.length, 'no two of the same name');
  const files = (readdirSync(join(here, 'data/crimes'), { recursive: true }) as string[]).map((x) => x.split(sep).join('/')).filter((x) => x.includes('/')), want = CRIMES.map((d) => `${FOLDER[d.night]}/${d.key}.ts`);
  const lost = [...files.filter((f) => !want.includes(f)), ...want.filter((f) => !files.includes(f))];
  say(!lost.length, 'each has a file of its own, in the folder of its formula, and is on the list', lost.join(', '));
  for (const n of Object.keys(FORMULA) as Night[]) say(CRIMES.some((d) => d.night === n && d instanceof FORMULA[n]), `${CRIMES.filter((d) => d.night === n).length} ${FOLDER[n]}`);
}

{
  const named = new Map<string, string>(), all = [...Object.values(BEATS).flatMap((b) => b.opts.flatMap((o) => [o.ok, o.bad].map((x) => [x?.fx, b.key] as const))), ...Object.entries(TRAIT_BEATS).flatMap(([k, xs]) => xs.flatMap((o) => [o.ok, o.bad].map((x) => [x?.fx, k] as const)))];
  for (const [fx, k] of all) if (fx && !named.has(fx)) named.set(fx, k);
  const lost = [...named].filter(([fx]) => !RESULTS[fx]).map(([fx, k]) => `${k}: ${fx}`), idle = Object.keys(RESULTS).filter((k) => !named.has(k));
  say(!lost.length, `${named.size} kinds of result in the middle of a job, and each is an object (jobresults.ts)`, lost.join(', '));
  say(!idle.length, 'and none that no job uses', idle.join(', '));
}

console.log('B. an ending is true of the night it ends');
{
  const lost: string[] = [], few: string[] = [];
  for (const d of CRIMES) {
    const t = d.tale, turns = d.twists ?? [], names = new Set([...d.approaches.map((a) => a.key), ...turns.map((x) => x.key)]);
    const lines: Ending[] = [...Object.values(t.win).flat(), ...t.mess, ...t.fail, ...turns.flatMap((x) => [...(x.win ?? []), ...(x.mess ?? []), ...(x.fail ?? [])])];
    for (const x of lines) if (typeof x !== 'string') for (const k of [...(x.ways ?? []), ...(x.turns ?? []), ...(x.not ?? [])]) if (!names.has(k)) lost.push(`${d.key}: ${k}`);
    for (const a of d.approaches) for (const tw of [undefined, ...turns]) {
      if (a.twist && a.twist !== tw?.key) continue;
      const n = (from: Ending[] | undefined, own: Ending[] | undefined) => told(from, a.key, tw?.key).length + told(own, a.key, tw?.key).length;
      const at = `${d.key}/${a.key}${tw ? '/' + tw.key : ''}`, two = tw || a.twist ? 1 : 2;
      if (!n(t.win[a.key], tw?.win)) few.push(`${at} won`);
      if (!(d.war && !t.mess.length) && n(t.mess, tw?.mess) < two) few.push(`${at} loud`);
      if (n(t.fail, tw?.fail) < two) few.push(`${at} lost`);
    }
  }
  say(!lost.length, 'a line that belongs to one way in, or to one thing it turned up as, names one there is', lost.join(', '));
  say(!few.length, 'there are true endings for every way in and everything that it can turn up as', `${few.length}: ${few.slice(0, 60).join(', ')}`);
}

console.log('C. nobody else keeps a table of them');
{
  /** The second edition dresses the same crimes up for its own page, and the base game may not know of it. */
  const MAY = /^(v2\/data\/work\/|v2\/data\/casting|heist\/)/;
  /** Lines that go by a crime's name. They are to ask what it is like instead, so this number may only go down. */
  const NAMED = 4;
  const common = new Set('show book cards dice fight race points track still body guns scrap strike rally draft papers permit snow labels package driver relief numbers bank truck cars'.split(' '));   // words that mean other things too
  const odd = CRIMES.map((d) => d.key).filter((k) => !common.has(k)), all = CRIMES.map((d) => d.key).join('|');
  const keyed = new RegExp(`(?:^|[{,\\s])(${odd.join('|')}):`, 'g'), byName = new RegExp(`(?:\\bdef(?:\\.key)?|\\.def) ?(?:===|!==) ?'(?:${all})'|\\bJOB\\.(?:${all})\\b|\\bJOB\\['`);
  const tables: string[] = [], rules: string[] = [];
  const files = (readdirSync(here, { recursive: true }) as string[]).map((x) => x.split(sep).join('/'));
  for (const f of files.filter((x) => x.endsWith('.ts') && !x.startsWith('data/crimes/') && x !== 'warwork.ts' && !MAY.test(x))) {
    const code = readFileSync(join(here, f), 'utf8').replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, '');
    for (const part of code.split(/^(?=(?:export )?(?:const|function|let) )/m)) {
      const n = new Set([...part.matchAll(keyed)].map((m) => m[1])).size;
      if (n > 4) tables.push(`${f}: ${part.slice(0, 50).split('\n')[0]}… names ${n}`);
    }
    code.split('\n').forEach((l) => { if (byName.test(l)) rules.push(`${f}: ${l.trim().slice(0, 70)}`); });
  }
  say(!tables.length, 'no other table of crimes', tables.join('; '));
  say(rules.length <= NAMED, `${rules.length} lines go by a crime's name, and no more than ${NAMED} may`, rules.length > NAMED ? rules.join('; ') : '');
}

console.log('D. a crime nobody has heard of');
{
  let asked = 0, after = 0;
  const made = new Run({
    key: 'pianos', label: 'Move a piano that is not yours', noun: 'the piano', head: 'Piano gone in {hood}', blurb: 'It is on the fourth floor, and nobody has played it since the wedding.',
    cat: 'theft', from: 1920, to: 2019, pace: 'week', place: {}, theirs: true, cargo: 'a piano', crew: [1, 3], roles: ['muscle', 'wheelman'], lead: { nerve: 0.5, cunning: 0.5 }, fits: { robust: 0.05 },
    pay: [400, 1800], heat: 3, danger: 0.05, base: 0.7, respect: 1, beats: ['nerves', 'flat'],
    ways: [
      { key: 'stairs', label: 'Down the stairs', hint: 'Four flights, and it has opinions.', skill: 'nerve', win: ['It played a little on every landing.'] },
      { key: 'window', label: 'Out of the window', hint: '$200 for the crane.', skill: 'cunning', cost: 200, win: ['A small crowd applauded.'] },
    ],
    mess: ['Everybody in the building knows that tune now.'], fail: ['It is still on the third floor, and so was {crew1} until noon.'],
    turns: [{ key: 'grand', blurb: 'This one is a grand, and the man who owns it is only out until the interval.', pay: 1.3 }],
    leads: [{ def: 'truck', chance: 1, on: 'any', note: 'The man with the crane says that he knows about a truck, and that nobody has been to look at it since Thursday.' }],
    more: [{ title: 'There is a stool', text: 'It goes with the piano, and there is something heavy inside the seat of it.', opts: [
      { label: 'Take the stool', hint: 'It is only a stool.', skill: 'nerve', base: 0.6, ok: { pay: 1.4 }, bad: { heat: 4 }, okText: 'It was full of silver.', badText: 'It was full of music.' },
      { label: 'Leave the stool', hint: 'You came for a piano.', ok: {}, okText: 'You left it where it was.' },
    ] }],
    open: ({ p }) => { asked++; return p.rank !== 'boss'; }, after: ({ ok }) => { after++; return ok ? 'It is in the club now, and nobody can play it.' : ''; },
  });
  addWork([made]);
  const host = new SimHost(); host.command({ c: 'new', opts: { seed } as never });
  const run = (days: number) => { const w = host.w!, to = w.day + days; while (w.day < to) { w.pending = []; w.player.room = undefined; w.player.talk = undefined; host.step(10); } };
  const w = host.w!, c = host.c!; w.player.auto = true; run(4 * 365);
  say(asked > 0 && after > 0, 'men in the city do it by themselves, and what comes of it comes', `${after} of them in four years`);
  say(jobNoun(made.key) === 'the piano' && paceOf(made.key) === 'week' && made.approaches[1].cost! < 200 && made.approaches[1].hint.includes(`$${made.approaches[1].cost}`), 'its noun, its pace and its price are its own', made.approaches[1].hint);
  w.player.auto = false; const pl = w.people[w.player.charId]; pl.inside = undefined; pl.prisonUntil = undefined;
  const job = makeJob(c, made, pl, pl.hood, 'own'); job.twist = 'grand'; job.approach = 'stairs';
  const card = workView(w)?.board.find((x) => x.id === job.id);
  say(!!card && JSON.stringify(card).includes('interval'), 'it is on the board as the thing that it turned up as');
  say(oneMoreFor(w, job) === 'more_pianos' && BEATS.more_pianos.opts[1].key === 'o2', 'there can be more to be had');
  for (const x of boardOf(w)) if (x.id !== job.id) x.done = true;
  job.started = w.day; job.due = w.day;
  const story = finishJob(c, job, true, { ...oddsOf(w, job, 'stairs'), p: 1 });
  say(/every landing/.test(String(story)) && /nobody can play it/.test(String(story)), 'it ends in its own words', String(story).slice(0, 160));
  say(boardOf(w).some((x) => x.def === 'truck' && x.note), 'and it leads to something');
  for (const s of [story, card?.blurb]) if (s) lint(slips, made.key, String(s));
}

if (report(slips)) failures++;
console.log(failures ? `\n${failures} failures` : '\nall good');
process.exit(failures ? 1 : 0);
