// Fails when the committed builds (play.html and docs/index.html, the page GitHub Pages serves) are not what the source builds to.
// Run it with `npm run check:built`. The fix is always `npm run build:play`, then commit both files.
import { execSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';

const sha = (p) => createHash('sha256').update(readFileSync(p)).digest('hex');
execSync('npx vite build', { stdio: 'ignore' });
const built = sha('dist/index.html');
const stale = ['play.html', 'docs/index.html'].filter((f) => sha(f) !== built);
if (stale.length) {
  console.error(`Stale build: ${stale.join(' and ')} no longer match the source. Run \`npm run build:play\` and commit them.`);
  process.exit(1);
}
console.log('built pages are current');
