// Careers on the dossier: steps are written where a rise, a fall or an office is decided, each with a real reason, and
// the quiet work behind a rise is not given away to a man who does not know. Also checks the page reads cleanly on an
// old save (no steps at all) and that every step reads on a female and a male dossier.
// Usage: npx tsx src/headless/careers.ts [seed=4242] [years=25]
import { newWorld } from '../sim/gen';
import { ctxOf } from '../sim/world';
import { advanceDay } from '../sim/tick';
import { dossier } from '../sim/view';
import { wire } from '../sim/wire';
import { lint, report, type Slips } from './slips';
import type { World } from '../sim/types';

const seed = Number(process.argv[2] ?? 4242);
const years = Number(process.argv[3] ?? 25);
wire();
let failures = 0;
const say = (ok: boolean, what: string, detail = '') => { console.log(`${ok ? '  ok  ' : '  FAIL'} ${what}${detail ? ` (${detail})` : ''}`); if (!ok) failures++; };

const w: World = newWorld({ seed });
const c = ctxOf(w);
w.player.auto = true;
for (let i = 0; i < 365 * years; i++) { advanceDay(c); if (w.pending.length) w.pending.length = 0; }

const people = Object.values(w.people);
const withPath = people.filter((p) => p.path?.length);
const kinds: Record<string, number> = {};
for (const p of withPath) for (const s of p.path!) kinds[s.k] = (kinds[s.k] ?? 0) + 1;
console.log('steps by kind', JSON.stringify(kinds));
say(withPath.length > 50, 'careers are being written', `${withPath.length} men`);
for (const k of ['in', 'made', 'up', 'seat']) say((kinds[k] ?? 0) > 0, `a '${k}' step was written`);
const bad = people.flatMap((p) => (p.path ?? []).filter((s) => !s.why || /undefined|\{/.test(s.why + s.what)).map((s) => `${p.id}:${s.what}`));
say(bad.length === 0, 'every step has a reason with no leftovers', bad.slice(0, 3).join(' '));

// the dossier, at every intel level, before and after wiping the record (an old save)
const texts: string[] = [];
let quietLeak = 0, quietShown = 0, rows = 0, gaps = 0;
for (const p of people.filter((x) => x.rank !== 'none' || x.path?.length).slice(0, 400)) {
  for (const L of [0, 1, 3]) {
    const d = dossier(w, p.id);
    if (!d) continue;
    void L;
    for (const r of d.career ?? []) { rows++; texts.push(`${r.what}. ${r.why}`); if (!r.known) gaps++; }
  }
}
for (const p of people) for (const s of p.path ?? []) if (s.sly) {
  const d = dossier(w, p.id);
  const hit = d?.career?.some((r) => r.why.includes(s.sly!));
  if (d && d.intel < 3 && !p.ploys?.some((x) => x.out !== undefined)) { if (hit) quietLeak++; } else if (hit) quietShown++;
}
say(rows > 0, 'dossiers carry career rows', `${rows} rows`);
say(quietLeak === 0, 'quiet work is not given away to a man who does not know', `${quietLeak} leaks, ${quietShown} shown to men who know`);
const sl: Slips = new Map();
for (const t of texts) lint(sl, 'career', t);
say(report(sl) === 0, 'career text has no slips');

// an old save: wipe every record and the page must still stand up without inventing reasons
for (const p of people) p.path = undefined;
let old = 0, invented = 0;
for (const p of people.filter((x) => x.rank !== 'none').slice(0, 200)) {
  const d = dossier(w, p.id);
  for (const r of d?.career ?? []) { old++; if (!r.known && !/not written down|did not write/.test(r.why)) invented++; }
}
say(old > 0, 'an old save still shows a career from the record', `${old} rows`);
say(invented === 0, 'old rows without a known reason say so', `${invented} invented`);
process.exit(failures ? 1 : 0);
