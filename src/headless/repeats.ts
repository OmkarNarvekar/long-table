// Is he told the same thing twice? Plays lives of the second edition, answers everything, and compares each letter with all that he has read in
// the two years before it, with the names, the sums and he or she taken out. A letter that says again, in the same words, what he read in the last
// year has come round too soon. `npx tsx src/headless/repeats.ts <seed> <years> <paths,comma> [json]`
// It fails above 3 in 100 letters or 8 in 100 endings, or when one kind of letter keeps coming back in the words it had.
// With `show:<kind>,<kind>` instead of json, every letter of those kinds is printed in full, and what he had read before is in ‹brackets›.
import { SimHost } from '../sim/host';
import { advanceDay } from '../sim/tick';
import { resolveDecision } from '../sim/events';
import { Rng } from '../sim/rng';
import { installV2 } from '../sim/v2';

/** What is left of a sentence without who, how much and when. */
const bare = (t: string) => t.replace(/\b(?:January|February|March|April|May|June|July|August|September|October|November|December) \d{4}\. ?/g, '')
  .replace(/[“”]/g, '"').replace(/\b(?:He|She)\b/g, 'Q').replace(/\b(?:he|she|him|her|his|hers|himself|herself|man|woman|son|daughter|brother|sister|husband|wife)\b/gi, 'q')
  .replace(/\$?\d[\d,.]*/g, '#').replace(/(?<=[a-z,;:"'] ?)(?:[A-Z][\w'.-]*)(?: (?:of |the )?[A-Z][\w'.-]*)*/g, 'N').replace(/^(?:[A-Z][\w'-]+ )+(?=[a-z])/, 'N ').toLowerCase();
export const sentences = (t: string) => t.split(/(?<=[.!?]["']?)\s+|\n+/).map((s) => bare(s.trim())).filter((s) => s.split(' ').length >= 5);

const [seed = '4242', years = '4', paths = 'street,soldier,boss,shop,law,books', how = ''] = process.argv.slice(2);
installV2();
const show = how.startsWith('show:') ? how.slice(5).split(',') : [];
interface Row { kind: string; n: number; again: number; soon: number; ends: number; endsAgain: number; gap: number[]; eg?: string }
const rows: Record<string, Row> = {}; let letters = 0, again = 0, days = 0;
for (const [i, path] of paths.split(',').entries()) {
  const h = new SimHost(); h.command({ c: 'new', opts: { seed: Number(seed) + i * 77, path: path === 'boss' ? 'soldier' : path, heritage: 'italian', firstName: 'Tester' } as never });
  const w = h.w!, c = h.c!, dice = new Rng([Number(seed), i + 1, 9, 77]), end = w.day + Number(years) * 365, from = w.day;
  if (path === 'boss') { const p = w.people[w.player.charId], o = w.outfits[p.outfitId!], was = w.people[o.boss!]; was.rank = 'capo'; o.boss = p.id; p.rank = 'boss'; p.capo = undefined; p.traits.push('made'); p.wealth = 30000; o.heat = 40; }
  const read = new Map<string, number>(), told = new Map<string, number>();
  const brackets = (t: string, into: Map<string, number>) => t.split(/(?<=[.!?]["”’]?)\s+/).map((x) => (sentences(x).some((y) => into.has(y)) ? `‹${x}›` : x)).join(' ');
  /** How much of this he has read before, and how long ago. */
  const seen = (into: Map<string, number>, t: string, within: number) => { const all = sentences(t); let had = 0, last = 0, size = 0; for (const s of all) { size += s.length; const d = into.get(s); if (d !== undefined && w.day - d <= within) { had += s.length; last = Math.max(last, d); } } for (const s of all) into.set(s, w.day); return { share: size ? had / size : 0, gap: w.day - last }; };
  while (w.day < end && !w.ended) {
    const v2 = w.v2 as { books?: { open?: unknown }; practice?: { open?: unknown } } | undefined; if (v2?.books?.open) v2.books.open = undefined; if (v2?.practice?.open) v2.practice.open = undefined;
    advanceDay(c);
    for (const d of [...w.pending]) {
      const name = d.kind + (d.kind === 'thread_beat' ? `:${w.threads?.find((t) => t.id === d.ctx.th)?.kind}.${d.ctx.st}` : d.kind === 'petition' ? `:${d.ctx.kind}` : ''), told_ = show.some((k) => name === k || name.startsWith(`${k}:`) || name.startsWith(`${k}.`));
      if (told_) console.log(`\n${name} [${path}] ${d.title}\n  ${brackets(d.text, read)}\n  ${d.options.map((o) => `(${o.label}${o.hint ? ` | ${o.hint}` : ''})`).join(' ')}`);
      const r = (rows[name] ??= { kind: d.kind, n: 0, again: 0, soon: 0, ends: 0, endsAgain: 0, gap: [] });
      const x = seen(read, d.text, 730); letters++; r.n++; if (x.share >= 0.6) { again++; r.again++; r.gap.push(x.gap); if (x.gap <= 365) r.soon++; r.eg ??= d.text.slice(0, 160).replace(/\n/g, ' '); }
      const open = d.options.filter((o) => !o.off); let out: unknown;
      try { out = resolveDecision(c, d.id, dice.pick(open.length ? open : d.options).key); } catch (e) { console.log('FAIL', d.kind, String(e).slice(0, 160)); w.pending = w.pending.filter((q) => q !== d); }
      if (typeof out === 'string' && out) { if (told_) console.log(`  > ${brackets(out, told)}`); r.ends++; if (seen(told, out, 730).share >= 0.6) r.endsAgain++; }
    }
  }
  days += w.day - from;
}
if (how === 'json') console.log(JSON.stringify({ rows, letters, again, days }));
else if (!show.length) {
  const all = Object.entries(rows), ends = all.reduce((n, [, r]) => n + r.ends, 0), same = all.reduce((n, [, r]) => n + r.endsAgain, 0);
  for (const [k, r] of all.sort((a, b) => b[1].again + b[1].endsAgain - a[1].again - a[1].endsAgain).slice(0, 40).filter(([, r]) => r.again + r.endsAgain)) console.log(`${k}: ${r.again} of ${r.n} in words he knew (${r.soon} within a year), endings ${r.endsAgain} of ${r.ends}${r.eg ? `\n    ${r.eg}` : ''}`);
  console.log(`${letters} letters in ${(days / 365).toFixed(1)} years: ${(100 * again / letters).toFixed(1)}% in words he had read in the two years before, and ${(100 * same / Math.max(1, ends)).toFixed(1)}% of what came of them`);
  // one that comes back in the same words more often than not is written too thinly for how often it comes, whatever the rest are like
  const thin = all.filter(([, r]) => r.again >= 3 && r.again >= r.n / 3).map(([k]) => k), bad = [again > letters * 0.03 && 'too many letters come back in the same words', same > ends * 0.08 && 'too many of the endings do', thin.length && `these need more tellings, or a rest: ${thin.join(', ')}`].filter(Boolean);
  for (const b of bad) console.log(`FAIL ${b}`);
  console.log(bad.length ? 'repeats: something is told twice' : 'repeats: he is not told the same thing twice');
  if (bad.length) process.exitCode = 1;
}
