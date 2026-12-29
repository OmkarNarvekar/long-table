// Runs another check with the reader on (truth.ts), and says what it found: `npm run read -- street 4242 3`. The check does what it
// always does; this only listens. Half of the men with nobody at home are made women first, so that a scene that never asks is caught.
import { writeFileSync } from 'node:fs';
import { ears } from '../sim/ears';
import { watch } from './truth';

const [name] = process.argv.splice(2, 1);
const seen = watch({ mixed: true }), no: Record<string, number> = {};
ears.refused = (_w, k, n) => { for (const x of n) { const q = `${k}: ${x}`; no[q] = (no[q] ?? 0) + 1; } };
process.on('exit', () => {
  const l = [...seen.values()].sort((a, b) => a.what.localeCompare(b.what) || a.where.localeCompare(b.where));
  if (process.env.READ_TO) writeFileSync(process.env.READ_TO, [...l, { what: 'refused', no }].map((x) => JSON.stringify(x)).join('\n') + '\n');
  else for (const f of l) console.log(`${f.what} [${f.where}, ${f.rank || 'nobody'}] ${f.why}: ${f.text.slice(0, 200)}`);
  console.log(`read: ${l.length} to look at`);
});
void import(`./${name}.ts`);
