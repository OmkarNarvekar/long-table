// A city that has lived through the years before a check wants it. Fifty years take a minute or so, so one that has been made is kept in
// the machine's own temporary folder for a day, and used again. FRESH=1 makes it again: do that after changing how a world is built.
import { existsSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { SimHost } from '../sim/host';
import type { World } from '../sim/types';

export function cityIn(year: number, seed: number, path: string, heritage: string, days = 300): SimHost {
  const h = new SimHost(), at = join(tmpdir(), `long-table-${year}-${seed}-${path}-${heritage}-${days}.json`);
  if (!process.env.FRESH && existsSync(at) && Date.now() - statSync(at).mtimeMs < 864e5) { h.load(JSON.parse(readFileSync(at, 'utf8')) as World); return h; }
  h.command({ c: 'new', opts: { seed, path, heritage, ...(year > 1920 ? { startYear: year } : {}) } } as never);
  if (year > 1920) while (h.history()?.done === false) { /* another year */ }
  h.w!.player.auto = true; for (let i = 0; i < days / 5; i++) { h.w!.pending = []; h.w!.player.talk = undefined; h.step(5); } h.w!.player.auto = false; h.w!.pending = []; h.w!.player.talk = undefined;
  writeFileSync(at, JSON.stringify({ ...h.w!, idx: undefined })); return h;
}
