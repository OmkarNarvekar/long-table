// A letter that only says "Go on" is not a choice. Answering one must not write "You answered, 'Continue'" into the record: it
// carries the news itself (what the shakedown came to), and a real choice still reads as a choice. The paper on the right leaves
// out what the letter has just said (headless/paper.ts has the rest of its rules).
// Part A builds the letters by hand (a shakedown report, a letter with two answers). Part B plays a real shakedown through the
// same host the screens use, and reads the paper on the right afterwards. Part C lets six years of real letters come and
// answers every one the way a player would.
// Usage: npx tsx src/headless/notices.ts [seed=4242]
import { readdirSync, readFileSync, statSync } from 'fs';
import { join } from 'path';
import { newWorld } from '../sim/gen';
import { SimHost } from '../sim/host';
import { venueActions } from '../sim/table';
import { ctxOf, nid } from '../sim/world';
import { advanceDay } from '../sim/tick';
import { choiceLine, raise, resolveDecision } from '../sim/events';
import { visibleChronicle } from '../sim/view';
import { wire } from '../sim/wire';
import type { Decision, DecisionOption, World } from '../sim/types';
import type { PaperMore } from '../sim/viewtypes';

const seed = Number(process.argv[2] ?? 4242);
wire();
let failures = 0;
const say = (ok: boolean, what: string, detail = '') => {
  console.log(`${ok ? '  ok  ' : '  FAIL'} ${what}${detail ? ` (${detail})` : ''}`);
  if (!ok) failures++;
};
const opt = (key: string, label: string): DecisionOption => ({ key, label });
/** The clips the paper on the right would show, newest first, as the player sees them. */
const paper = (w: World, since: number) => visibleChronicle(w, { limit: 50 }).filter((e) => e.id > since).map((e) => e.text);
const lastId = (w: World) => (w.chronicle.length ? w.chronicle[w.chronicle.length - 1].id : -1);
const ACK = /You answered, “(Go on|Continue|Carry on|Read it|OK|Ok)\.?”/i;

function fresh(): World {
  const w = newWorld({ seed });
  const c = ctxOf(w);
  w.player.auto = true;
  for (let i = 0; i < 45; i++) advanceDay(c);
  w.player.auto = false;
  w.pending = [];
  return w;
}

// ---------------------------------------------------------------- A. by hand
console.log('A. by hand');
{
  const w = fresh();
  const c = ctxOf(w);
  const said = 'The man who owns Gallo\'s Bakery listened, poured a coffee, and said no. His brother-in-law is a desk sergeant.';
  const before = lastId(w);
  raise(c, 'op_result', { title: 'A shakedown', text: said }, true);
  const d = w.pending[w.pending.length - 1];
  say(!!d && d.options.length === 1, 'the shakedown report is a letter with one button', d ? `"${d.options[0].label}"` : 'no letter');
  if (d) resolveDecision(c, d.id, d.options[0].key);
  const clips = paper(w, before);
  say(!clips.some((t) => ACK.test(t)), 'the paper does not say "You answered, Continue"', clips.find((t) => ACK.test(t)) ?? '');
  say(clips.some((t) => t.includes('said no') && t.includes('Gallo')), 'the paper says what the shakedown came to', clips.map((t) => t.slice(0, 70)).join(' | ') || 'nothing');
  say(clips.filter((t) => t.includes('shakedown')).length === 1, 'and says it once');

  // a letter with two answers still records the answer
  const two: Decision = { id: nid(w), day: w.day, kind: 'notice', title: 'A man at the door', text: 'He wants a word.', options: [opt('in', '"Let him in."'), opt('out', '"Tell him I am out."')], ctx: { title: 'x', text: 'y' } };
  w.pending.push(two);
  const b2 = lastId(w);
  resolveDecision(c, two.id, 'in');
  const k = paper(w, b2);
  say(k.some((t) => t.includes('You answered, “Let him in.”')), 'a real choice is still written down as a choice', k[0] ?? 'nothing');
}

// ---------------------------------------------------------------- B. a real shakedown, start to finish
console.log('B. a real shakedown, start to finish');
{
  const host = new SimHost();
  host.command({ c: 'new', opts: { seed } as never });
  const w = host.w!;
  // the way a capo with a free evening does it: pick a place nobody has, lean on it, wait for the word, press the button
  host.command({ c: 'cheat', cmd: { op: 'rank', rank: 'capo' } });
  const answerOthers = () => { for (let g = 0; w.pending.length && g < 30; g++) { const d = w.pending.find((x) => x.kind !== 'op_result') ?? w.pending[0]; if (d.kind === 'op_result') return; const o = d.options.find((x) => !x.off) ?? d.options[0]; host.command({ c: 'decide', id: d.id, key: o.key }); } };
  answerOthers();
  w.player.ap = 6;
  const v = w.venues.find((x) => x.owner === undefined && venueActions(w, x).some((a) => a.key === 'shakedown' && a.enabled));
  say(!!v, 'a place nobody has, to lean on', v ? `${v.name}, ${w.hoods[v.hood].name}` : 'none');
  if (v) {
    const said = host.command({ c: 'biz', key: 'shakedown', target: v.id }) as string;
    say(typeof said === 'string' && said.length > 0, 'the shakedown is under way', String(said).slice(0, 70));
    let days = 0;
    while (!w.pending.some((d) => d.kind === 'op_result') && days++ < 400) { host.step(1); answerOthers(); }
    const d = w.pending.find((x) => x.kind === 'op_result');
    say(!!d, 'the report came back as a letter', `${days} days`);
    if (d) {
      const body = d.text.replace(/^[A-Z][a-z]+ \d{4}\. /, '');
      host.command({ c: 'decide', id: d.id, key: d.options[0].key });
      const record = visibleChronicle(w, { limit: 12 }).map((e) => e.text), p = host.summary()!.paper!, came = (l: string[]) => l.some((t) => t.includes(body.slice(0, 40)));
      const news = [p.lead, ...p.parts.flatMap((x) => x.items)].flatMap((x) => (x ? [x.text, ...(x.more ?? []).map((y) => y.text)] : []));
      const did = ((host.query({ q: 'paper', key: 'did' }) as PaperMore).items ?? []).map((x) => x.text);
      console.log('    the record now reads:', record.slice(0, 2).map((t) => t.slice(0, 110)).join(' | '));
      say(![...record, ...news, ...did].some((t) => ACK.test(t)), 'nothing on the right or in the record says "You answered, Continue"');
      say(came(record) && came(did), 'the record says what the shakedown came to, and so does "What you did"');
      say(!came(news), 'and the news does not tell him again what the letter has just told him');
    }
  }
}

// ---------------------------------------------------------------- C. six years of letters
console.log('C. six years of letters');
{
  const w = fresh();
  const c = ctxOf(w);
  const end = w.day + 6 * 365;
  const bad: string[] = [];
  let answered = 0, oneButton = 0;
  while (w.day < end) {
    advanceDay(c);
    let guard = 0;
    while (w.pending.length && guard++ < 30) {
      const d = w.pending[0];
      const live = d.options.filter((o) => !o.off);
      const o = (live.length ? live : d.options)[0];
      if (!o) { w.pending.shift(); continue; }
      const before = lastId(w);
      const single = d.options.length === 1;
      resolveDecision(c, d.id, o.key);
      answered++;
      if (single) oneButton++;
      const clips = w.chronicle.filter((e) => e.id > before && e.kind === 'choice').map((e) => e.text);
      if (single && clips.length) bad.push(`${d.kind}: ${clips[0].slice(0, 90)}`);
      if (clips.some((t) => ACK.test(t))) bad.push(`${d.kind}: ${clips.find((t) => ACK.test(t))!.slice(0, 90)}`);
    }
  }
  console.log(`  ${answered} letters answered, ${oneButton} of them with a single button`);
  say(bad.length === 0, 'no one-button letter wrote a "You answered" line into the paper', `${bad.length} did`);
  for (const b of bad.slice(0, 4)) console.log('    e.g.', b);
}

// ---------------------------------------------------------------- D. every written choice reads like a sentence
console.log('D. every choice in the game, as the paper would write it up');
{
  const files: string[] = [];
  const walk = (dir: string) => { for (const f of readdirSync(dir)) { const q = join(dir, f); if (statSync(q).isDirectory()) walk(q); else if (q.endsWith('.ts')) files.push(q); } };
  walk(join(process.cwd(), 'src', 'sim'));
  const rx = /\b(?:opt|off|evOpt)\(\s*'[a-z_0-9]+'\s*,\s*(['"`])((?:\\.|(?!\1).)*)\1/g;
  const oddities: string[] = [];
  let n = 0;
  for (const f of files) {
    const src = readFileSync(f, 'utf8');
    for (const m of src.matchAll(rx)) {
      if (m[2].includes('${')) continue;
      const label = m[2].replace(/\\'/g, "'").replace(/\\"/g, '"');
      n++;
      const line = choiceLine(label);
      const why = /to\s*$/.test(line) ? 'it ends on "to"' : /You chose to\s*[.,;]/.test(line) ? 'nothing after "chose to"' : /“\s*”/.test(line) ? 'an empty quote' : /“["“]|["”]”/.test(line) ? 'a doubled quote mark' : /\(|\)/.test(line) ? 'a stray bracket' : '';
      if (why) oddities.push(`${f.split('/src/')[1]}: [${label.slice(0, 50)}] reads "${line.slice(0, 70)}" (${why})`);
    }
  }
  say(n > 300, 'the audit looked at the game\'s own choices', `${n} labels`);
  say(oddities.length === 0, 'none of them reads as a fragment in the paper', `${oddities.length} do`);
  for (const o of oddities.slice(0, 20)) console.log('    e.g.', o);
  // and the plain cases come out the way a person would say them
  say(choiceLine('(Throw the drink in his face.)') === 'You chose to throw the drink in his face.', 'a stage direction reads as what he did', choiceLine('(Throw the drink in his face.)'));
  say(choiceLine('(Nerve) "I will say it to their faces."') === 'You answered, “I will say it to their faces.”', 'a spoken line is quoted once', choiceLine('(Nerve) "I will say it to their faces."'));
  say(choiceLine('"I will take the one." ($1,200)') === 'You answered, “I will take the one.”', 'a price after the quote is left out', choiceLine('"I will take the one." ($1,200)'));
  say(choiceLine('"(Cunning) Put it on someone else."') === 'You answered, “Put it on someone else.”', 'a skill note inside the quote is left out', choiceLine('"(Cunning) Put it on someone else."'));
  say(choiceLine('"Hear the terms. End it."') === 'You answered, “Hear the terms. End it.”', 'a plain answer is quoted', choiceLine('"Hear the terms. End it."'));
}

if (failures) { console.log(`\nnotices: ${failures} FAILED`); process.exit(1); }
console.log('\nnotices: all well');
