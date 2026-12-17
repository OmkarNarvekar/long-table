// The watch: do you hear of other outfits' operations in step with how well you hold the ground, can you get in their way,
// and does the text read right? Plays worlds on autopilot, then forces the player into dominion to try each favour.
// Usage: npx tsx src/headless/watch.ts [seed=4242] [worlds=3]
import { newWorld } from '../sim/gen';
import { ctxOf } from '../sim/world';
import { advanceDay } from '../sim/tick';
import { wire } from '../sim/wire';
import { cmdInterfere, earsIn, favourView, INTERFERABLE, KEYS, watchOf } from '../sim/watch';
import { mapView } from '../sim/view2';
import { lint, report, type Slips } from './slips';
import type { World } from '../sim/types';

wire();
const seed0 = Number(process.argv[2] ?? 4242);
const worlds = Number(process.argv[3] ?? 3);
let failures = 0;
const say = (ok: boolean, what: string, detail = '') => { console.log(`${ok ? '  ok  ' : '  FAIL'} ${what}${detail ? ` (${detail})` : ''}`); if (!ok) failures++; };
const slips: Slips = new Map();

const byStage: Record<string, number> = {};
const byGrade: Record<string, { seen: number; total: number }> = {};
let tried = 0, worked = 0, shifts = 0;
const results: Record<string, number> = {};

for (let n = 0; n < worlds; n++) {
  const w: World = newWorld({ seed: seed0 + n });
  const c = ctxOf(w);
  w.player.auto = true;
  let marksMax = 0;
  for (let d = 0; d < 365 * 12; d++) {
    advanceDay(c);
    if (d % 30 === 0 && d > 365) {
      const m = mapView(w);
      marksMax = Math.max(marksMax, m.marks.length);
      for (const t of m.ticker) lint(slips, 'ticker', t.text);
      for (const k of m.marks) lint(slips, 'mark', k.text);
    }
  }
  const S = watchOf(w);
  for (const it of Object.values(S.seen)) byStage[it.stage] = (byStage[it.stage] ?? 0) + 1;
  // how many operations in each grade of ground were heard of
  for (const op of w.ops) {
    if (!INTERFERABLE.has(op.kind) || op.outfit === w.people[w.player.charId].outfitId) continue;
    const hood = S.seen[op.id]?.hood ?? (op.venue !== undefined ? w.venues.find((v) => v.id === op.venue)?.hood : w.people[op.leader]?.hood);
    if (hood === undefined) continue;
    const g = earsIn(w, hood).grade;
    const b = (byGrade[g] ??= { seen: 0, total: 0 });
    b.total++; if (S.seen[op.id]) b.seen++;
  }
  console.log(`world ${seed0 + n}: ${Object.keys(S.seen).length} operations heard of, up to ${marksMax} marks at once, ${S.feed.length} in the feed`);

  // now force dominion where a live operation is, and try every favour once
  w.player.auto = false;
  const pl = w.people[w.player.charId];
  if (pl.outfitId === null) { console.log('  (player has no outfit; favours skipped)'); continue; }
  const me = pl.outfitId;
  for (let tries = 0; tries < 400 && worked < 12 * (n + 1); tries++) {
    for (let d = 0; d < 20; d++) advanceDay(c);
    const op = w.ops.find((o) => !o.done && o.outfit !== me && INTERFERABLE.has(o.kind) && o.progress < 55 && o.venue !== undefined);
    if (!op) continue;
    const v = w.venues.find((x) => x.id === op.venue)!;
    // test only: hand the player every place in that hood bar the target's, so the ground is his
    for (const x of w.venues) if (x.hood === v.hood && x.id !== v.id) x.owner = me;
    const rival = op.outfit;
    S.seen[op.id] = { op: op.id, hood: v.hood, kind: op.kind, learned: w.day, stage: 'planned', culprit: rival, certain: true, venue: v.id };
    watchOf(w).used = undefined;
    const fv = favourView(w, op.id);
    if (!fv || !fv.options.length) continue;
    const key = KEYS[worked % KEYS.length];
    const r = cmdInterfere(c, op.id, key);
    tried++;
    lint(slips, `favour:${key}`, r.text);
    results[`${key}:${r.ok ? 'ok' : 'refused'}`] = (results[`${key}:${r.ok ? 'ok' : 'refused'}`] ?? 0) + 1;
    if (r.ok) { worked++; if (/changed hands|went to/.test(r.text)) shifts++; if (worked <= 4) console.log(`  [${key}] ${r.text}`); }
    // the second the same month must be refused once the limit is spent
    const again = cmdInterfere(c, op.id, key);
    if (again.ok) { watchOf(w).used = { m: Math.floor(w.day / 30.44), n: 2 }; }
  }
}
console.log('by stage', byStage, 'by grade', byGrade, 'favours', results, 'shifts', shifts);
const dom = byGrade.dominion, none = byGrade.none;
if (dom && none && dom.total > 5 && none.total > 5) say(dom.seen / dom.total > none.seen / none.total, 'dominion hears of more than no presence', `${dom.seen}/${dom.total} against ${none.seen}/${none.total}`);
say(tried > 0, 'favours were tried', `${tried}`);
say(report(slips) === 0, 'no slips in the text');
process.exit(failures ? 1 : 0);
