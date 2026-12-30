// Runs one of the headless checks without the five seconds that tsx takes to get out of bed: the script and everything it imports is made
// into one file first (a third of a second), and that's what is run. Same arguments, same environment, same exit code.
//   YEARS=1935,1943 STORY=v2_s_tram node scripts/quick.mjs src/headless/v2scenes.ts 4242 2 40
import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, join } from 'node:path';
import { buildSync } from 'esbuild';

const [file, ...args] = process.argv.slice(2); if (!file) { console.log('node scripts/quick.mjs <src/headless/script.ts> [arguments]'); process.exit(2); }
const dir = mkdtempSync(join(tmpdir(), 'quick-')), out = join(dir, `${basename(file, '.ts')}.mjs`);
let code = 1;
try { buildSync({ entryPoints: [file], bundle: true, platform: 'node', format: 'esm', outfile: out, sourcemap: 'inline', logLevel: 'error' }); code = spawnSync(process.execPath, ['--enable-source-maps', out, ...args], { stdio: 'inherit' }).status ?? 1; } finally { rmSync(dir, { recursive: true, force: true }); }
process.exit(code);
