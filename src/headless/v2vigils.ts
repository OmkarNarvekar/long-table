// The nights that are played by the hour (sim/v2/vigils), each of them many times over, by itself: by somebody sensible, by somebody who
// tries whatever has been tried least, and by a player who is good at nothing and at everything. Everything that is said is linted, every
// beat, answer and ending has to turn up, there is always something to do, and the save has to stay plain.
//   npx tsx src/headless/v2vigils.ts [seed=4242] [cities=3] [lives in each=60]
//   VIGIL=tram   only that one      YEARS=1931,1948   the years that the cities are in      READ=2   prints the first two of each city
//   KEEP=/tmp/tram.json   writes the pages of the lives that were printed, for scripts/stand (see "A drawing" in docs/STORIES.md)
import { writeFileSync } from 'node:fs';
import { installV2 } from '../sim/v2';
import { cityIn } from './aged';
import { isAlive } from '../sim/world';
import { free, me, mine, type Ctx } from '../sim/v2/kit';
import type { Page } from '../sim/v2/named';
import { SET_PIECES } from '../sim/v2/scenes/writer';
import { openVigil, playOf, VIGILS, vigilOf, type VigilView } from '../sim/v2/vigils/kit';
import type { World } from '../sim/types';
import { oddsWord } from '../sim/v2/oddsword';
import { lint, report, type Slips } from './slips';

installV2(); void SET_PIECES;
const [seed, cities, lives] = [4242, 3, 60].map((d, i) => Number(process.argv[2 + i] ?? d)), slips: Slips = new Map(), seen: Record<string, number> = {}, kept: { label: string; page: unknown }[] = [];
let bad = 0, short = 0; const said = new Set<string>(), no = (what: string) => { bad++; if (!said.has(what) && said.size < 40) { said.add(what); console.log(`  NO  ${what}`); } }, count = (k: string) => { seen[k] = (seen[k] ?? 0) + 1; };
const PATHS = ['soldier', 'married', 'born', 'godson'], HERITAGE = ['italian', 'irish', 'jewish'], only = process.env.ONLY, read = Number(process.env.READ ?? 0), WAYS = ['sensible', 'curious', 'poor', 'good'] as const, REUSE = Number(process.env.REUSE ?? 8);
const which = [...VIGILS.values()].filter((v) => !process.env.VIGIL || v.key === process.env.VIGIL), ends: Record<string, Record<string, number>> = {};
/** The years that a vigil can be in, from the story that puts it on. */
const yearsOf = (key: string): number[] => { const set = process.env.YEARS?.split(',').map(Number); if (set) return set; const s = SET_PIECES.find((x) => JSON.stringify(Object.values(x.def.chapters).flatMap((ch) => Object.values(ch.answers).flatMap((a) => [...a.does ?? [], ...(a.goes ?? []).flatMap((o) => o.does ?? [])])).map((d) => (typeof d === 'object' && 'vigil' in d ? (d.vigil as { key: string }).key : ''))).includes(`"${key}"`)), [a, b] = s?.def.years ?? [1920, 2010]; return [a, Math.round((a + b) / 2), b].map((y) => Math.max(1920, Math.min(2015, y))); };
for (const vigil of which) for (let n = 0; n < cities; n++) {
  if (only !== undefined && Number(only) !== n) continue;
  const years = yearsOf(vigil.key), h = cityIn(years[n % years.length], seed + n, PATHS[n % PATHS.length], HERITAGE[n % 3]), fresh = JSON.stringify({ ...h.w!, idx: undefined });
  // a city is used for a few nights before it's read again, because reading it takes far longer than a night (see v2scenes.ts)
  const was = me(h.w!), before = [was.id, was.rank, was.outfitId].join(), skills = { ...was.skills };
  for (let life = 0; life < lives; life++) {
    const now = me(h.w!); if (life % REUSE === 0 || !isAlive(now) || !free(h.w!, now) || [now.id, now.rank, now.outfitId].join() !== before) h.load(JSON.parse(fresh) as World); else { h.w!.v2!.vigil = undefined; h.w!.player.talk = undefined; }
    const w = h.w!, c = (h as unknown as { c: Ctx }).c, rng = c.rng, way = WAYS[life % WAYS.length]; for (let i = 0; i < life * 7 + n; i++) rng.next();
    const you = me(w); you.wealth = way === 'poor' ? 40 : 60000; Object.assign(you.skills, skills); for (const k of Object.keys(you.skills) as (keyof typeof you.skills)[]) if (way === 'poor' || way === 'good') you.skills[k] = way === 'poor' ? 3 : 17;
    w.pending = []; vigil.def.arranges?.(c); if (!openVigil(c, vigil)) { short++; continue; }
    const text: string[] = [], page = () => h.query({ q: 'ext', page: 'vigil' } as never) as Page<VigilView> | null; let was = '';
    for (let step = 0; ; step++) {
      const v = page(), at = `${vigil.key}/${v?.beat?.key ?? v?.end?.key}`; if (!v) { no(`${at} has no page`); break; }
      if (step > 250) { no(`${vigil.key} never ends (${way})`); break; }
      const L = (what: string, t?: string) => { if (t) lint(slips, `${at} ${what}`, t); };
      L('title', v.title); L('where', v.where); L('came', v.came?.t); L('words', v.beat?.words); L('says', v.beat?.says?.t); L('heading', v.beat?.title); for (const g of v.gauges) { L('gauge', g.tip); L('gauge', `He's ${g.word}.`); } for (const t of v.have) { L('thing', t.tip); if (!t.tip) no(`${vigil.key} has no helper on "${t.key}"`); count(`${vigil.key} thing ${t.key}`); } for (const t of v.notes) L('note', t.t); for (const t of v.log) L('log', t);
      for (const q of [...v.people.map((p) => p.id), v.beat?.who?.id, v.beat?.says?.who.id]) if (q !== undefined && !v.refs[q]) no(`${at}: nobody is number ${q}`);
      if ((v.beat?.words.length ?? 0) > 760) no(`${at} says too much at once (${v.beat!.words.length} letters)`);
      if (read && life < read) { kept.push({ label: `${life}.${step} ${at}`, page: JSON.parse(JSON.stringify(v)) }); text.push(`${v.came ? `   = ${v.came.t}\n` : ''}\n[${v.clock.list[v.clock.at]}] ${v.gauges.map((g) => `${g.label}: ${g.n} ${g.word}`).join(' | ')}${v.have.length ? ` | has ${v.have.map((t) => t.label).join(', ')}` : ''}\n${v.end ? `*** ${v.end.word} ***\n${v.end.words}\n${v.end.marks.map((m) => ` + ${m}`).join('\n')}` : `${v.beat!.words}${v.beat!.says ? `\n"${v.beat!.says.t}"` : ''}\n${v.answers.map((a) => `   - ${a.say}  (${a.off ? `CAN'T: ${a.off}` : [a.hint, a.money ? `$${a.money}` : '', a.odds === undefined ? '' : oddsWord(a.odds)].filter(Boolean).join(' · ')})`).join('\n')}`}`); }
      if (v.end) { L('end', v.end.words); L('word', v.end.word); for (const m of v.end.marks) L('mark', m); count(`${vigil.key} end ${v.end.key}`); const r = (ends[vigil.key] ??= {}); r[`${v.end.key}|${way}`] = (r[`${v.end.key}|${way}`] ?? 0) + 1; break; }
      count(`${vigil.key} beat ${v.beat!.key}`); for (const a of v.answers) { L(`${a.key}`, a.say); L(`${a.key}`, a.hint); L(`${a.key}`, a.off); L(`${a.key}`, a.why); L(`${a.key}`, a.sure); }
      if (v.answers.length > 9) no(`${at} has ${v.answers.length} answers, and there are nine keys`);
      const open = v.answers.filter((a) => !a.off), key = (k: string) => `${vigil.key} ${v.beat!.key}:${k}`; if (!open.length) { no(`${at}: there's nothing that he can do (${way})`); break; }
      // two pages in a row that are the same page, whatever he does, is a night that has stopped
      const same = JSON.stringify([v.beat!.key, v.clock.at, v.gauges.map((g) => g.n), v.notes.length, v.have.length, open.map((a) => a.key)]); if (same === was && step > 60) no(`${at} goes round and round`); was = same;
      if (step === 4 && life % 9 === 8) { h.command({ c: 'ext', act: 'vigil', arg: { do: v.walk && life % 2 ? 'walk' : 'auto' } } as never); if (!page()?.end) { no(`${at}: it can't be left to them`); break; } continue; }
      const least = Math.min(...open.map((a) => seen[key(a.key)] ?? 0)), sense = way === 'sensible' || (way !== 'curious' && life % 3 !== 0), k = sense ? vigil.def.sense(playOf(c)!, open.map((a) => a.key)) : rng.pick(open.filter((a) => (seen[key(a.key)] ?? 0) <= least + 1)).key;
      if (sense && !open.some((a) => a.key === k)) no(`${at}: the sensible one wants "${k}", and it isn't there`);
      const pick = open.some((a) => a.key === k) ? k : open[0].key; count(key(pick)); if (read && life < read) text.push(` > ${v.answers.find((a) => a.key === pick)!.say}`);
      h.command({ c: 'ext', act: 'vigil', arg: { do: 'go', key: pick } } as never);
    }
    if (read && life < read) console.log(`\n######## ${vigil.key}, ${w.day ? years[n % years.length] : ''}, city ${n} life ${life}, ${way} (${me(w).first}, ${mine(w)?.name ?? 'no outfit'})\n${text.join('\n')}`);
    const v = vigilOf(w)!; h.command({ c: 'ext', act: 'vigil', arg: { do: 'home' } } as never); if (v.end && !vigilOf(w)?.over) no(`${vigil.key} can't be left`);
    if (JSON.stringify(w.v2) !== JSON.stringify(JSON.parse(JSON.stringify(w.v2))) || /null/.test(JSON.stringify(v))) no(`the save isn't plain: ${JSON.stringify(v).slice(0, 300)}`);
    if (isAlive(me(w))) h.step(2);
  }
}
for (const v of which) if (Object.keys(ends[v.key] ?? {}).length) {
  for (const [k, b] of Object.entries(v.def.beats)) { if (!seen[`${v.key} beat ${k}`]) no(`${v.key}: "${k}" never came up`); else if (typeof b.answers !== 'function') for (const a of Object.keys(b.answers)) if (!seen[`${v.key} ${k}:${a}`]) no(`${v.key}: ${k}:${a} was never chosen (${seen[`${v.key} beat ${k}`]} times there)`); }
  for (const k of Object.keys(v.def.ends)) if (!seen[`${v.key} end ${k}`]) no(`${v.key} never ended with "${k}"`);
  for (const k of Object.keys(v.def.things ?? {})) if (!seen[`${v.key} thing ${k}`]) no(`${v.key}: nobody ever had "${k}"`);
  console.log(`${v.key}: ${Object.keys(v.def.ends).map((k) => `${k} ${WAYS.map((way) => ends[v.key][`${k}|${way}`] ?? 0).join('/')}`).join(', ')}   (${WAYS.join('/')})`);
} else no(`${v.key} was never played`);
console.log(`${short} had nobody for it.`); if (process.env.ALL) console.log(Object.entries(seen).map(([k, v]) => `${k} ${v}`).join('\n'));
if (process.env.KEEP) writeFileSync(process.env.KEEP, JSON.stringify(kept));
bad += report(slips) as unknown as number || 0; process.exit(bad ? 1 : 0);
