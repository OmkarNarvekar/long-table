// "Is she a he?" Plays the city and reads every clipping and letter the game writes: a sentence that names only women and
// then says he, his or him (or only men, and says she) has been written for the wrong sex. A report, not a gate: a sentence
// about a woman and the man she is talking to can read as a false alarm, so look at the examples before believing the count.
// Usage: npx tsx src/headless/gender.ts [seed=4242] [years=30]
import { newWorld } from '../sim/gen';
import { ctxOf } from '../sim/world';
import { advanceDay } from '../sim/tick';
import { wire } from '../sim/wire';
import { resolveDecision } from '../sim/events';
import type { World } from '../sim/types';

const seed = Number(process.argv[2] ?? 4242);
const years = Number(process.argv[3] ?? 30);
wire();
const w: World = newWorld({ seed });
const c = ctxOf(w);
w.player.auto = false;
const seen = new Map<string, { n: number; ex: string }>();
let texts = 0;
const MASC = /\b(he|him|his|himself|He|His)\b/;
const FEM = /\b(she|hers|herself|She)\b/;
function look(where: string, text: string, ids: number[]) {
  texts++;
  const named = new Map<string, 'm' | 'f'>();
  for (const id of ids) { const p = w.people[id]; if (p) { named.set(p.first, p.sex); } }
  for (const s of text.split(/(?<=[.!?”"])\s+/)) {
    const ms = new Set<string>();
    let at = -1;
    for (const [f, sx] of named) { const m = new RegExp(`\\b${f}\\b`).exec(s); if (m) { ms.add(sx); at = at < 0 ? m.index : Math.min(at, m.index); } }
    if (ms.size !== 1) continue;
    const sx = [...ms][0];
    const after = s.slice(at);   // a pronoun before the name belongs to somebody else
    const bad = sx === 'f' ? MASC.test(after) : FEM.test(after);
    if (!bad) continue;
    const key = `${where}:${sx}:${s.slice(0, 50)}`;
    const k = seen.get(key) ?? { n: 0, ex: s };
    k.n++; seen.set(key, k);
  }
}
let last = -1;
for (let d = 0; d < years * 365; d++) {
  advanceDay(c);
  for (let g = 0; g < 8 && w.pending.length; g++) {
    const dd = w.pending[0];
    const ids = Object.values(dd.ctx).filter((v): v is number => typeof v === 'number' && !!w.people[v]);
    look('letter:' + dd.kind, dd.title + '. ' + dd.text, ids);
    const live = dd.options.filter((o) => !o.off);
    const o = (live.length ? live : dd.options)[0];
    if (!o) { w.pending.shift(); continue; }
    resolveDecision(c, dd.id, o.key);
  }
  for (const e of w.chronicle) if (e.id > last) { look('chron:' + e.kind, e.text, e.people); last = Math.max(last, e.id); }
}
console.log(`${texts} clippings read, ${seen.size} suspect sentences`);
const byKind = new Map<string, number>();
for (const [k] of seen) { const kind = k.split(':').slice(0, 2).join(':'); byKind.set(kind, (byKind.get(kind) ?? 0) + 1); }
console.log([...byKind].sort((a, b) => b[1] - a[1]).map(([k, n]) => `${k} ${n}`).join('\n'));
let i = 0;
for (const [k, v] of seen) { if (i++ < 40) console.log(`- [${k.split(':').slice(0, 3).join(':')}] ${v.ex}`); }
