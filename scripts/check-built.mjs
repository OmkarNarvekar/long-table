// Fails when the committed builds (play.html and docs/index.html, the page GitHub Pages serves, and docs/v2/index.html, the second
// edition's own page) are not what the source builds to. Run it with `npm run check:built`. The fix is always `npm run build:play`,
// then commit the files.
import { execSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';

const PAGES = [
  { build: 'npx vite build', out: 'dist/index.html', kept: ['play.html', 'docs/index.html'] },
  { build: 'npx vite build --mode v2', out: 'dist-v2/index.html', kept: ['docs/v2/index.html'] },
];
const sha = (p) => (existsSync(p) ? createHash('sha256').update(readFileSync(p)).digest('hex') : 'missing');
const stale = [];
for (const p of PAGES) {
  execSync(p.build, { stdio: 'ignore' });
  const built = sha(p.out);
  stale.push(...p.kept.filter((f) => sha(f) !== built));
}
if (stale.length) {
  console.error(`Stale build: ${stale.join(' and ')} no longer match the source. Run \`npm run build:play\` and commit them.`);
  process.exit(1);
}
console.log('built pages are current');
