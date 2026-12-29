// Is the game the same as it was? Runs another check with fixed dice and writes down every letter, answer, refusal and line of the
// chronicle, with a mark of the city's own dice beside each, so that two versions of the code can be compared word for word:
//   npx tsx src/headless/same.ts before.txt playtest 2 12      then change the code, write after.txt, and diff the two
import { closeSync, openSync, writeSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { ears } from '../sim/ears';
import { Rng, seedRng } from '../sim/rng';
import type { World } from '../sim/types';

const [out, name] = process.argv.splice(2, 2);
const dice = new Rng(seedRng(77)); Math.random = () => dice.next();
const fd = openSync(out, 'w'); let n = 0, last: World | undefined;
const put = (w: World, s: string) => { last = w; n++; writeSync(fd, `${w.day} ${(w as unknown as { rng?: number[] }).rng?.join('.') ?? ''} ${s}\n`); };
ears.letter = (w, d) => put(w, `LETTER ${JSON.stringify(d)}`);
ears.answer = (w, d, s) => put(w, `ANSWER ${d.kind} ${s}`);
ears.line = (w, e) => put(w, `LINE ${JSON.stringify(e)}`);
ears.refused = (w, k, no) => put(w, `REFUSED ${k} ${no.join(', ')}`);
process.on('exit', () => {
  // what is left of the last city, apart from the clocks that time the code
  const city = last && createHash('sha1').update(JSON.stringify({ ...last, idx: undefined, metrics: { ...last.metrics, threadMs: 0 } })).digest('hex');
  writeSync(fd, `END ${n} ${city}\n`); closeSync(fd); console.log(`same: ${n} lines, city ${city}`);
});
void import(`./${name}.ts`);
