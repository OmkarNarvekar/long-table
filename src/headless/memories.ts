// Memories are read aloud on a dossier, so each one has to say who did what to whom and never the same person twice.
// A sweep of every memory in a world that has run for years, and the one act that went wrong: taking a boy under your wing.
// Usage: npx tsx src/headless/memories.ts [seed=4242] [years=8]
import { newWorld } from '../sim/gen';
import { age, ctxOf, getRel, isAlive, remember } from '../sim/world';
import { advanceDay } from '../sim/tick';
import { mentor } from '../sim/acts';
import { dossier } from '../sim/view';
import { wire } from '../sim/wire';
import { memoryLine, nm } from '../sim/text';
import type { Person, World } from '../sim/types';

const seed = Number(process.argv[2] ?? 4242);
const years = Number(process.argv[3] ?? 8);
wire();
let failures = 0;
const say = (ok: boolean, what: string, detail = '') => {
  console.log(`${ok ? '  ok  ' : '  FAIL'} ${what}${detail ? ` (${detail})` : ''}`);
  if (!ok) failures++;
};

const w: World = newWorld({ seed });
const c = ctxOf(w);
w.player.auto = true;
for (let i = 0; i < 365 * years; i++) { advanceDay(c); if (w.pending.length) w.pending.length = 0; }
w.player.auto = false;
const pl = w.people[w.player.charId];

// ---------------------------------------------------------------- every memory in the world

let total = 0, selfVictim = 0, aboutSelf = 0, twice = 0, bare = 0;
const first: Record<string, string> = {};
const BAD = /undefined|NaN|\[object|—|\s{2,}|\bnull\b/;
for (const r of Object.values(w.rels)) {
  const holder = w.people[r.a];
  for (const m of r.mems) {
    total++;
    if (m.victim !== undefined && m.victim === m.subject) { selfVictim++; first[`self:${m.act}`] ??= memoryLine(w, holder, m, false); }
    if (m.subject === r.a) { aboutSelf++; first[`me:${m.act}`] ??= m.act; }
    const line = memoryLine(w, holder, m, false);
    if (BAD.test(line) || !line.trim()) { bare++; first[`bare:${m.act}`] ??= line; }
    for (const id of new Set([m.subject, m.victim, m.orig])) {
      if (id === undefined || !w.people[id]) continue;
      if (line.split(nm(w.people[id])).length - 1 >= 2) { twice++; first[`twice:${m.act}`] ??= line; }
    }
  }
}
console.log(`${total} memories in ${years} years`);
say(selfVictim === 0, 'no memory has a man doing something to himself', selfVictim ? `${selfVictim}, e.g. ${Object.entries(first).find(([k]) => k.startsWith('self:'))?.[1]}` : '');
say(aboutSelf === 0, 'no man remembers something about himself');
say(twice === 0, 'no line names the same person twice', twice ? `${twice}, e.g. ${Object.entries(first).find(([k]) => k.startsWith('twice:'))?.[1]}` : '');
say(bare === 0, 'every line is a sentence', bare ? `${bare}, e.g. ${Object.entries(first).find(([k]) => k.startsWith('bare:'))?.[1]}` : '');

// ---------------------------------------------------------------- taking a boy under your wing

const youth = Object.values(w.people).filter((p) => isAlive(p) && p.id !== pl.id && p.sex === 'm' && age(w, p) >= 13 && age(w, p) <= 20 && p.mentor === undefined);
const boy: Person = youth.find((p) => p.outfitId === pl.outfitId) ?? youth[0];
say(!!boy, 'there is a boy to take under a wing');
mentor(c, pl, boy);
const theirs = getRel(w, boy.id, pl.id)!.mems.filter((m) => m.act === 'mentored' || m.act === 'took_a_pupil');
const yours = getRel(w, pl.id, boy.id)!.mems.filter((m) => m.act === 'mentored' || m.act === 'took_a_pupil');
const theirLine = theirs.map((m) => memoryLine(w, boy, m, false))[0] ?? '';
const myLine = yours.map((m) => memoryLine(w, pl, m, true))[0] ?? '';
console.log(`  on his page, about you:  ${theirLine}`);
console.log(`  on his page, from you:   ${myLine}`);
say(theirLine.includes(nm(pl)) && !theirLine.includes(nm(boy)), 'his side: you took him under your wing', theirLine);
say(/under (his|her|their) wing/.test(theirLine), 'and it says wing');
say(myLine.includes(nm(boy)) && myLine.split(nm(boy)).length === 2, 'your side names the boy once', myLine);
say(/\byou\b|\byour\b/.test(myLine) && !/took .* under/.test(myLine), 'and does not say he took anybody under a wing', myLine);
const d = dossier(w, boy.id)!;
const shown = [...(d.towardYou?.memories ?? []), ...(d.youToward?.memories ?? [])].map((m) => m.line);
say(shown.length > 0 && shown.every((l) => l.split(nm(boy)).length <= 2), 'on his dossier no line says he did it to himself', shown.length ? '' : 'no memories shown');

// an older save has the wrong memory in it already: it must still read properly
const other = youth.find((p) => p.id !== boy.id)!;
remember(w, pl.id, other.id, { kind: 'bond', act: 'mentored', w: 14, victim: other.id });
const old = getRel(w, pl.id, other.id)!.mems.find((m) => m.act === 'mentored')!;
const oldLine = memoryLine(w, pl, old, true);
say(oldLine.includes(nm(other)) && oldLine.split(nm(other)).length === 2 && !/took .* under/.test(oldLine), 'a memory from an older save reads properly too', oldLine);

console.log(failures ? `\nmemories: ${failures} FAILED` : '\nmemories: all well');
process.exit(failures ? 1 : 0);
