#!/usr/bin/env node
// The blacklist from docs/VOICE.md, as a grep. It reads the game's text (src/sim, src/ui) and counts the tics
// that make prose read like a machine wrote it. It is a smell test, not a gate: a hit is a place to look.
//
//   node scripts/voice-lint.mjs                  summary per rule, whole game
//   node scripts/voice-lint.mjs --files src/sim/variety.ts,src/sim/text.ts   only those files
//   node scripts/voice-lint.mjs --show           also print every hit (file:line and the match)
//   node scripts/voice-lint.mjs --max N          exit 1 if the hard rules (dash, banned phrase) exceed N hits (default: no gate)
//
// Soft rules (tricolon, as-if) are counted and shown but never gate; they are only wrong in bulk.
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

const args = process.argv.slice(2);
const flag = (n) => args.includes(n);
const val = (n) => { const i = args.indexOf(n); return i >= 0 ? args[i + 1] : undefined; };

// [name, regex, hard?]
const RULES = [
  ['em or en dash', /[\u2014\u2013]/, true],
  ['banned phrase', /something (?:shifted|changed|passed between|in (?:his|her|their) (?:face|eyes|voice))|\ba beat\b|the weight of|the silence (?:stretched|settled|hung)|hung in the air|let that sit|for a long moment|in that moment|settled over|a quiet (?:kind|dignity|strength|kind of)|the kind of (?:man|woman) who|with the (?:certainty|calm) of|knew, with|\bsomehow\b|\bperhaps\b|\bseemed to\b|\ba kind of\b|something like|\bwordless(?:ly)?\b|unspoken|unsaid|\btestament\b|\btapestry\b|\bechoed? (?:in|through)\b/i, true],
  ['not X but Y', /\bnot (?:just |only |merely |so much )?[^.;"]{1,40}, but\b|\bnot because [^.;"]{1,60}, but because\b|\b(?:is|was|are|were) not [^.;"]{1,40}\. (?:It|He|She|They) (?:is|was|are|were)\b|\bless [^.;"]{1,30} than\b|\bnot so much\b/i, true],
  ['neat-moral ending', /which is (?:how|what|why|to say)\b|that was the (?:point|lesson|price|message)\b|nobody (?:needed|had) to (?:say|write|ask)\b|nobody says it twice|and (?:both|all) of (?:you|them|us) knew it\b|it was enough\. |that was (?:all|enough)\.$/i, true],
  ['feeling named as a noun', /\b(?:a|the|with|of) (?:grief|sorrow|loyalty|dignity|shame|pride|dread|longing|resentment|unease|sadness|regret|fear|guilt)\b/i, false],
  ['tricolon (three in a row)', /\b[a-z]{3,}, [a-z]{3,}, (?:and|or) [a-z]{3,}\b/i, false],
  ['hedge', /\b(?:almost|nearly|slightly|a little|a bit|rather|quite|faintly|vaguely)\b/i, false],
  ['as if / as though', /\bas (?:if|though)\b/i, false],
];

function walk(d, out = []) {
  for (const f of readdirSync(d)) {
    const p = join(d, f);
    const s = statSync(p);
    if (s.isDirectory()) { if (f !== 'headless' && f !== 'node_modules') walk(p, out); }
    else if (/\.(ts|tsx)$/.test(f)) out.push(p);
  }
  return out;
}

const files = val('--files') ? val('--files').split(',') : [...walk('src/sim'), ...walk('src/ui')];
const tally = new Map(RULES.map((r) => [r[0], { n: 0, by: new Map(), hits: [] }]));
let words = 0;
for (const f of files) {
  const lines = readFileSync(f, 'utf8').split('\n');
  lines.forEach((line, i) => {
    const t = line.trim();
    if (t.startsWith('//') || t.startsWith('*') || t.startsWith('/*') || t.startsWith('import ')) return;
    // only the quoted parts of the line, so identifiers and operators are not scanned
    const strs = line.match(/'(?:[^'\\]|\\.)*'|"(?:[^"\\]|\\.)*"|`(?:[^`\\]|\\.)*`/g);
    if (!strs) return;
    const text = strs.join(' \n ');
    words += text.split(/\s+/).length;
    for (const [name, re, ] of RULES) {
      const g = new RegExp(re.source, re.flags.includes('g') ? re.flags : re.flags + 'g');
      for (const m of text.matchAll(g)) {
        const h = tally.get(name);
        h.n++; h.by.set(f, (h.by.get(f) ?? 0) + 1);
        h.hits.push(`${f}:${i + 1}  ${m[0]}`);
      }
    }
  });
}

console.log(`voice-lint: ${files.length} files, about ${words.toLocaleString()} words of quoted text`);
let hard = 0;
for (const [name, , isHard] of RULES) {
  const h = tally.get(name);
  if (isHard) hard += h.n;
  const per = words ? ((h.n / words) * 1000).toFixed(2) : '0';
  console.log(`  ${isHard ? 'HARD' : 'soft'}  ${String(h.n).padStart(5)}  ${per.padStart(6)}/1k words  ${name}`);
  if (flag('--show')) for (const x of h.hits) console.log('        ' + x);
  else if (files.length <= 6) for (const x of h.hits.slice(0, 5)) console.log('        ' + x);
}
const max = val('--max');
if (max !== undefined && hard > Number(max)) { console.log(`FAIL: ${hard} hard hits, limit ${max}`); process.exit(1); }
