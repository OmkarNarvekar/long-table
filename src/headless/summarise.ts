// Aggregates per-seed century reports written by scripts/check-centuries.sh
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { CenturyReport } from './century';

const dir = process.argv[2];
const reports: CenturyReport[] = readdirSync(dir).filter((f) => f.endsWith('.json')).map((f) => JSON.parse(readFileSync(join(dir, f), 'utf8')));
reports.sort((a, b) => a.seed - b.seed);
let failures = 0;
for (const r of reports) {
  const failed = r.checks.filter((c) => !c.pass);
  failures += failed.length;
  console.log(`seed ${String(r.seed).padStart(6)}: ${(r.ms / 1000).toFixed(0)}s  murders ${r.metrics.murders}  nemeses ${r.metrics.nemesesFormed}+${r.metrics.nemesesInherited}  feuds ${r.metrics.feudsStarted}/${r.metrics.feudsEnded}  wars ${r.metrics.wars}  outfits +${r.metrics.outfitsFounded}/-${r.metrics.outfitsDissolved}  tick ${r.avgMonthMs.toFixed(1)}ms  ${failed.length ? 'FAIL: ' + failed.map((f) => `${f.name} (${f.value})`).join('; ') : 'all checks pass'}`);
}
console.log('\nchecks across all seeds:');
for (const name of reports[0].checks.map((c) => c.name)) {
  const passes = reports.filter((r) => r.checks.find((c) => c.name === name)!.pass).length;
  console.log(`  ${passes === reports.length ? '✓' : '✗'} ${name}: ${passes}/${reports.length}`);
}
process.exitCode = failures ? 1 : 0;
