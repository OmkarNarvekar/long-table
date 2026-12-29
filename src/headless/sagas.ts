// The headline stories (directors/saga.ts), lived through. Each kind of start in 1920 is played until the year after the story is over, with
// every letter answered at random, or as asked for this story. Does it begin, does it come round often enough, is it never told out of order,
// and does it end on the night that it should?
//   npm run check:sagas   (npx tsx src/headless/sagas.ts [seed=4242] [starts, with commas] [show])
import { newWorld } from '../sim/gen';
import { yearOf } from '../sim/calendar';
import { SAGAS } from '../sim/directors/subjects';
import { saidIn } from '../sim/directors/saga';
import { resolveDecision } from '../sim/events';
import { PATHS } from '../sim/data/paths';
import { beginLife, type PathKey } from '../sim/paths';
import { Rng } from '../sim/rng';
import { advanceDay } from '../sim/tick';
import { wire } from '../sim/wire';
import { ctxOf, isJailed } from '../sim/world';
import { lint, report, type Slips } from './slips';

const seed = Number(process.argv[2] ?? 4242), only = (process.argv[3] ?? '').split(',').filter(Boolean), show = process.argv[4] === 'show';
wire();
let bad = 0; const fail = (s: string) => { bad++; console.log(`  FAIL ${s}`); };
const slips: Slips = new Map(), [saga] = SAGAS, last = Math.max(...saga.def.chapters.map((x) => x.own.to)), paths = PATHS.map((p) => p.key).filter((k) => !only.length || only.includes(k));
let begun = 0, ended = 0, lives = 0; const counts: number[] = [];
for (const [i, path] of paths.entries()) {
  const w = newWorld({ seed: seed + i * 131 }), c = ctxOf(w), dice = new Rng([seed, i, 9, 1]);
  beginLife(c, { path: path as PathKey, heritage: 'italian', firstName: 'Tester' });
  const first = w.player.charId; let st: ReturnType<typeof saga.state>, seen = 0, wealth = 0, inLife = 0;
  while (yearOf(w.day) <= last && w.player.charId === first && w.people[first].died === undefined) {
    advanceDay(c);
    for (const p of [...w.pending]) {
      const open = p.options.filter((o) => !o.off), mine = saga.def.chapters.find((x) => x.id === p.kind);
      // a life that turns the story down at the door has nothing to check
      const pick = dice.pick(mine && open.length > 1 ? open.filter((o) => !(mine.key === 'still' && mine.own.ends?.includes(o.key))) : open.length ? open : p.options);
      const said = resolveDecision(c, p.id, pick.key);
      if (!mine) continue;
      seen++; for (const t of [p.title, p.text, pick.label, said]) if (typeof t === 'string') lint(slips, p.kind, t);
      if (show) console.log(`\n--- ${path}, ${yearOf(w.day)}: ${p.title}\n${p.text}\n  > ${pick.label}  (${pick.hint ?? ''})\n${said}`);
      st = saga.state(w)!;
      for (const need of mine.own.after ?? []) if (!saidIn(st, need)) fail(`${path}: ${mine.id} came before ${need}`);
      if (yearOf(w.day) < mine.own.from || yearOf(p.day) > mine.own.to) fail(`${path}: ${mine.id} in ${yearOf(w.day)}`);
    }
    if (w.day % 30 === 0) { if (yearOf(w.day) < 1927 && w.people[first].rank !== 'none' && !isJailed(w, w.people[first])) inLife++; wealth = Math.max(wealth, w.people[first].wealth); }
  }
  const lived = w.player.charId === first && w.people[first].died === undefined; lives++;
  if (st) { begun++; counts.push(seen); }
  if (st?.over) ended++;
  console.log(`${path.padEnd(13)} ${st ? `${seen} chapters, ${st.said.join(' ')}; paid $${st.paid} (the most he ever had was $${Math.round(wealth)})` : 'never began'}${lived ? '' : `; he was gone by ${yearOf(w.day)}`}`);
  if (!st && inLife > 24) fail(`${path}: he was in the life for ${inLife} months of it, and it never began`);
  if (lived && st && !st.over) fail(`${path}: it never ended`);
}
console.log(`${begun} of ${lives} lives began it, ${ended} saw the end of it, ${(counts.reduce((a, b) => a + b, 0) / Math.max(1, counts.length)).toFixed(1)} chapters each`);
if (report(slips)) bad++;
console.log(bad ? `${bad} to put right` : 'sagas: told in order, and to the end'); process.exit(bad ? 1 : 0);
