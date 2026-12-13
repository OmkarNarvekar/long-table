// The last chapter, read on real centuries. Plays several houses for a hundred years in auto mode (one of them ended
// early by hand), then reads the epilogue and the bound Chronicle off each and checks the words.
// Usage: npx tsx src/headless/epilogue.ts [worlds=4] [show=2]   (show = how many epilogues to print in full)
import { newWorld } from '../sim/gen';
import { ctxOf, houseMembers, isAlive } from '../sim/world';
import { advanceDay } from '../sim/tick';
import { beginLife } from '../sim/paths';
import { die } from '../sim/life';
import { dayOf, yearOf } from '../sim/calendar';
import { END_DAY } from '../sim/ending';
import { bookView, epilogueView } from '../sim/epilogue';
import type { Heritage } from '../sim/types';
import { lint, report, type Slips } from './slips';

const N = Number(process.argv[2] ?? 4);
const SHOW = Number(process.argv[3] ?? 2);
const CASES: { path: string; heritage: Heritage }[] = [
  { path: 'soldier', heritage: 'italian' }, { path: 'street', heritage: 'irish' }, { path: 'boat', heritage: 'jewish' },
  { path: 'born', heritage: 'black' }, { path: 'married', heritage: 'puertorican' }, { path: 'professional', heritage: 'anglo' },
  { path: 'godson', heritage: 'chinese' }, { path: 'recognised', heritage: 'italian' }, { path: 'defector', heritage: 'irish' },
];
const BAD = /undefined|NaN|\[object|\{[a-z]+\}|null\b|\bundefined\b|  +\./;

const slips: Slips = new Map();
function lintChronicle(w: Parameters<typeof epilogueView>[0]) {
  for (const e of w.chronicle) {
    lint(slips, `${e.kind}/text`, e.text);
    if (e.head) lint(slips, `${e.kind}/head`, e.head);
  }
}

let problems = 0;
const bad = (what: string, s: string) => { if (BAD.test(s)) { problems++; console.log(`  PROBLEM in ${what}: ${s.slice(0, 160)}`); } };
const seen = new Map<string, number>();

function check(label: string, w: Parameters<typeof epilogueView>[0], show: boolean) {
  const e = epilogueView(w);
  const b = bookView(w);
  const texts = [...e.prose, e.verdict.label, e.verdict.line, e.clipping.head, e.clipping.text, e.when, e.span, ...e.line.flatMap((l) => [l.name, l.years, l.chair, l.role, l.fate]), ...e.figures.flatMap((f) => [f.label, f.value, f.note ?? '']), ...e.feuds.flatMap((f) => [f.other, f.years, f.how]), ...e.city.standing.map((c) => c.name)];
  for (const t of texts) bad(label, t);
  for (const c of b.chapters) { bad(`${label} chapter ${c.name}`, `${c.head} ${c.opening} ${c.stance ?? ''}`); }
  for (const m of b.memoriam) bad(`${label} memoriam`, `${m.name} ${m.what} ${m.how}`);
  seen.set(e.verdict.key, (seen.get(e.verdict.key) ?? 0) + 1);
  console.log(`${label}: ${e.mode}, "${e.verdict.label}" (${e.verdict.key}); ${e.prose.length} paragraphs, ${e.line.length} in the chair, ${e.feuds.length} feuds; book ${b.chapters.length} chapters, ${b.counts.shown} of ${b.counts.all} entries (${b.counts.mine} the house's, ${b.counts.front} front page), ${b.memoriam.length} in memoriam`);
  if (show) {
    console.log(`\n  EPILOGUE  The ${e.house} house (${e.heritage}), ${e.when}, ${e.span}\n  ${e.verdict.label} ${e.verdict.line}\n`);
    for (const p of e.prose) console.log('  ' + p + '\n');
    for (const l of e.line) console.log(`    ${l.name} (${l.years}), chair ${l.chair}, ${l.role}: ${l.fate}`);
    console.log('');
    for (const f of e.figures) console.log(`    ${f.label}: ${f.value}${f.note ? ` (${f.note})` : ''}`);
    console.log('');
    for (const f of e.feuds) console.log(`    the ${f.other}s ${f.years}, ${f.dead} dead, ${f.how}`);
    console.log(`\n    THE CITY ${e.city.year}: ${e.city.standing.map((c) => `${c.name}${c.mine ? '*' : ''} ${c.places}`).join(', ')}; ${e.city.fallen} of ${e.city.total} fallen`);
    console.log(`\n    CLIPPING ${e.clipping.date}, ${e.clipping.paper}: ${e.clipping.head}\n    ${e.clipping.text}\n`);
  }
}

for (let i = 0; i < N; i++) {
  const t0 = Date.now();
  const cs = CASES[i % CASES.length];
  const w = newWorld({ seed: 31 + i * 977 });
  const c = ctxOf(w);
  beginLife(c, { path: cs.path as never, heritage: cs.heritage });
  w.player.auto = true;
  const early = i === 1; // this house is ended by hand in 1974
  const stop = early ? dayOf(1974) : END_DAY + 30;
  // read the book as it stands along the way, in its first years and in the middle
  const peeks = i === 0 ? [1922, 1946, 1982] : [];
  for (const y of peeks) {
    while (w.day < dayOf(y)) advanceDay(c);
    const e = epilogueView(w);
    for (const t of [...e.prose, e.verdict.label, e.verdict.line, e.clipping.head, e.clipping.text]) { bad(`as it stood in ${y}`, t); lint(slips, `as it stood in ${y}`, t); }
    for (const t of [e.when, e.span, ...e.line.flatMap((l) => [l.name, l.years, l.chair, l.role, l.fate]), ...e.figures.flatMap((f) => [f.label, f.value, f.note ?? '']), ...e.feuds.flatMap((f) => [f.other, f.years, f.how])]) bad(`as it stood in ${y}`, t);
    if (e.mode !== 'sofar') { problems++; console.log(`  PROBLEM: in ${y} the book read as ${e.mode}`); }
    console.log(`  as it stood in ${y}: "${e.verdict.label}" ${e.prose.length} paragraphs`);
  }
  while (w.day < stop) advanceDay(c);
  if (early) {
    const hid = w.player.houseId;
    // orphans are taken in by whoever is left, so keep going until nobody is
    const homes = [...new Set([hid, w.people[w.player.charId].houseId])];
    for (let k = 0; k < 8; k++) {
      const rest = homes.flatMap((h) => houseMembers(w, h)).filter((p) => p.id !== w.player.charId);
      if (!rest.length) break;
      for (const p of rest) die(c, p, 'illness');
    }
    const was = w.player.charId;
    die(c, w.people[was], 'murder', undefined);
    if (!w.ended) {
      const heir = w.people[w.player.charId];
      console.log(`  (the house did not end when its head was killed: ${w.people[was].first} was succeeded by ${heir?.first} #${heir?.id}, of house ${heir?.houseId} (${w.houses[heir?.houseId]?.name}), alive ${heir ? isAlive(heir) : '?'}; the house was ${hid}, ${w.houses[hid]?.name}; members now ${houseMembers(w, hid).map((p) => `${p.first}#${p.id}`).join(', ')})`);
    }
    for (let d = 0; d < 5; d++) advanceDay(c);
  }
  const label = `world ${i + 1} (${cs.path}, ${cs.heritage}, ${yearOf(w.day)}${early ? ', ended by hand' : ''}) ${((Date.now() - t0) / 1000).toFixed(0)}s`;
  if (!w.ended) { problems++; console.log(`  PROBLEM: no ending by ${yearOf(w.day)}`); }
  if (early && w.ended?.kind !== 'house') { problems++; console.log(`  PROBLEM: the house ended but the book says ${w.ended?.kind}`); }
  // in auto mode a house can die out on its own before the hundred years are up; that is a fine ending too
  if (!early && w.ended?.kind === 'house') console.log(`  (the house ran out by itself in ${yearOf(w.ended.day)}; reading that ending)`);
  if (!early && w.ended?.kind === 'century' && yearOf(w.ended.day) !== 2020) { problems++; console.log(`  PROBLEM: the century closed in ${yearOf(w.ended.day)}`); }
  check(label, w, i < SHOW || early);
  // "let the years run on": the world has to keep working past the end of the tables
  if (i === 0 && w.ended?.kind === 'century') {
    for (const y of [2030, 2040]) {
      while (w.day < dayOf(y)) advanceDay(c);
      const e = epilogueView(w);
      const b = bookView(w);
      for (const t of [...e.prose, e.verdict.label, e.verdict.line, e.clipping.head, e.clipping.text]) { bad(`run on to ${y}`, t); lint(slips, `run on to ${y}`, t); }
      for (const t of [e.when, e.span]) bad(`run on to ${y}`, t); // captions: the page sets them in its own sentence
      for (const c2 of b.chapters) bad(`run on to ${y} chapter ${c2.name}`, `${c2.head} ${c2.opening} ${c2.years}`);
      const last = b.chapters[b.chapters.length - 1];
      const earning = w.venues.filter((v) => v.racket && v.owner !== undefined && (v.earned ?? 0) > 0).length;
      if (e.mode !== 'sofar') { problems++; console.log(`  PROBLEM: in ${y} the book read as ${e.mode}`); }
      if (earning < 50) { problems++; console.log(`  PROBLEM: in ${y} only ${earning} places are earning`); }
      if (!last || !last.years.endsWith(String(y))) { problems++; console.log(`  PROBLEM: in ${y} the last chapter reads ${last?.years}`); }
      console.log(`  running on, ${y}: "${e.verdict.label}", ${earning} places earning, last chapter ${last?.years}, ${e.prose.length} paragraphs`);
    }
  }
  lintChronicle(w);
  if (w.ended?.kind === 'house' && isAlive(w.people[w.player.charId])) { problems++; console.log('  PROBLEM: the house has ended but the player is alive'); }
}
console.log('');
problems += report(slips);
console.log(`\nverdicts: ${[...seen.entries()].map(([k, n]) => `${k} ${n}`).join(', ')}`);
console.log(problems ? `\n${problems} problems` : '\nevery page reads cleanly');
process.exit(problems ? 1 : 0);
