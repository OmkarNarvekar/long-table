// Every storylet, many times over: lets one city run from 1920 to 2016, stopping in every decade to try each scene
// on many different people as the player (so each finds somebody it fits), answers its options in turn, and checks
// that the letters read cleanly (no "undefined", no NaN, no stray braces) and that nothing throws. Prints which scenes
// never found anybody to happen to. Usage: npx tsx src/headless/stories.ts [seed=4242] [tries=6]
import { SimHost } from '../sim/host';
import { advanceDay } from '../sim/tick';
import { allStories, castStory, tell } from '../sim/stories';
import { resolveDecision } from '../sim/events';
import { yearOf } from '../sim/calendar';
import { age, isAlive, isJailed } from '../sim/world';
import type { Person, World } from '../sim/types';
import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { lint, report, type Slips } from './slips';

// every memory a scene writes must have its own line in the family's telling (text.ts), not the bare fallback
{
  const here = dirname(fileURLToPath(import.meta.url));
  const textSrc = readFileSync(join(here, '../sim/text.ts'), 'utf8');
  const known = new Set([...textSrc.matchAll(/^\s{4}([a-z_]+): /gm)].map((m) => m[1]));
  const dir = join(here, '../sim/stories');
  const missing: string[] = [];
  for (const f of readdirSync(dir).filter((x) => x.endsWith('.ts'))) {
    const src = readFileSync(join(dir, f), 'utf8');
    const acts = [...src.matchAll(/\b(?:bond|esteem|slight|wound|owes|dread)\(w, [^,]+, [^,]+, '([a-z_]+)'/g), ...src.matchAll(/act: '([a-z_]+)'/g)].map((m) => m[1]);
    for (const a of acts) if (!known.has(a)) missing.push(`${f}: ${a}`);
  }
  if (missing.length) { console.log(`memories with no line of their own: ${[...new Set(missing)].join(', ')}`); process.exitCode = 1; }
}

const seed = Number(process.argv[2] ?? 4242);
const tries = Number(process.argv[3] ?? 4);
let failures = 0;
const fired = new Map<string, number>();
const answered = new Map<string, Set<string>>();
const bad = (s: string) => /undefined|NaN|\[object|\{[a-z]+\}|null\b/.test(s);

function pass(h: SimHost, days: number) {
  const w = h.w!;
  w.player.auto = true;
  for (let i = 0; i < days; i++) advanceDay(h.c!);
  w.player.auto = false;
  w.pending = [];
}


const slips: Slips = new Map();
function check(w: World, what: string, text: string) {
  if (bad(text)) { failures++; console.log(`  FAIL ${what}: ${text.slice(0, 220)}`); }
  lint(slips, what, text);
  void w;
}

const CHECKPOINTS = process.argv[4] === 'quick' ? [1927] : [1927, 1931, 1933, 1937, 1943, 1949, 1953, 1960, 1965, 1971, 1977, 1981, 1986, 1993, 1997, 2008, 2016];
const h = new SimHost();
h.newGame({ seed });
for (const target of CHECKPOINTS) {
  const w = h.w!, c = h.c!;
  const until = Math.round((target - 1920) * 365.25 + (target % 2 ? 15 : 200));
  if (w.day < until) pass(h, until - w.day);
  const yr = yearOf(w.day);
  const keep = { charId: w.player.charId, houseId: w.player.houseId };
  // candidates: grown people with full lives, in and out of the life, free and inside
  const all = Object.values(w.people).filter((p) => isAlive(p) && p.tier === 'full' && age(w, p) >= 16) as Person[];
  const shuffle = <T>(xs: T[]) => c.rng.shuffle(xs);
  console.log(`${yr}: ${all.length} people to try the scenes on`);
  for (const s of allStories()) {
    let n = 0;
    const pool = shuffle(all.filter((p) => (s.where === 'inside') === isJailed(w, p)));
    for (const p of pool) {
      if (n >= tries) break;
      if (!isAlive(p) || isJailed(w, p) !== (s.where === 'inside')) continue;
      w.player.charId = p.id; w.player.houseId = p.houseId; w.player.auto = false; w.pending = [];
      p.away = undefined;
      for (const k of Object.keys(w.player.marks ?? {})) if (k.startsWith('era:')) delete w.player.marks![k];
      let x;
      const wt = typeof s.weight === 'function' ? s.weight(c, p) : s.weight ?? 1;
      if (wt <= 0 && s.weight !== 0) continue;
      try { x = castStory(c, s, p); } catch (e) { failures++; console.log(`  FAIL ${s.key} cast threw: ${(e as Error).stack?.split('\n').slice(0, 3).join(' | ')}`); break; }
      if (!x) continue;
      n++;
      fired.set(s.key, (fired.get(s.key) ?? 0) + 1);
      try {
        tell(c, s, x, true);
        const d = w.pending.find((q) => q.kind === `st_${s.key}`);
        if (!d) { failures++; console.log(`  FAIL ${s.key}: cast but no letter reached the desk`); continue; }
        check(w, `${s.key} title`, d.title);
        check(w, `${s.key} text`, d.text);
        for (const o of d.options) { check(w, `${s.key} option`, o.label); if (o.hint) check(w, `${s.key} hint`, o.hint); }
        const open = d.options.filter((o) => !o.off);
        if (!open.length) { failures++; console.log(`  FAIL ${s.key}: every option is closed`); continue; }
        const used = answered.get(s.key) ?? new Set<string>();
        const o = open.find((q) => !used.has(q.key)) ?? open[n % open.length];
        const out = resolveDecision(c, d.id, o.key);
        answered.set(s.key, used.add(o.key));
        if (typeof out === 'string') check(w, `${s.key}/${o.key} result`, out);
        // follow-ups (a second scene that comes straight after the first)
        for (const f of [...w.pending]) {
          if (!f.kind.startsWith('st_')) continue;
          check(w, `${f.kind} follow-up`, f.title + ' ' + f.text);
          const fo = f.options.find((q) => !q.off);
          if (fo) { const r = resolveDecision(c, f.id, fo.key); if (typeof r === 'string') check(w, `${f.kind}/${fo.key} result`, r); }
        }
      } catch (e) {
        failures++;
        console.log(`  FAIL ${s.key} threw: ${(e as Error).stack?.split('\n').slice(0, 4).join(' | ')}`);
      }
    }
  }
  w.player.charId = keep.charId; w.player.houseId = keep.houseId; w.pending = [];
}

const never = allStories().filter((s) => !fired.has(s.key) && s.weight !== 0).map((s) => s.key);
const total = allStories().length;
console.log(`\n${total} scenes; ${total - never.length - allStories().filter((s) => s.weight === 0).length} found somebody to happen to.`);
if (never.length) console.log(`never cast: ${never.join(', ')}`);
const partly = allStories().filter((s) => fired.has(s.key)).map((s) => `${s.key} ${fired.get(s.key)}x [${[...(answered.get(s.key) ?? [])].join(' ')}]`);
console.log(partly.join('\n'));
failures += report(slips);
console.log(failures ? `\n${failures} problems` : '\nevery scene reads cleanly');
process.exit(failures || process.exitCode ? 1 : 0);
