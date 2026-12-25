// The season's aim (crews.ts): plays worlds as a soldier and as a capo and counts how often each kind of aim is met. An aim that
// nobody can meet is a broken promise, so each kind must come off at least two seasons in five.
// Usage: npx tsx src/headless/aims.ts [seeds=4] [years=20]
import { SimHost } from '../sim/host';
import { fillSeat, } from '../sim/outfits';
import { assignCrews } from '../sim/family';
import { isAlive } from '../sim/world';
const seeds = Number(process.argv[2] ?? 4), years = Number(process.argv[3] ?? 20);
let failures = 0;
for (const rank of ['soldier', 'capo'] as const) {
  const tot: Record<string,[number,number]> = {};
  for (let sd = 1; sd <= seeds; sd++) {
    const host = new SimHost(); host.command({ c: 'new', opts: { seed: 9000 + sd } as never });
    const w = host.w!, c = host.c!; w.player.auto = true;
    for (let i = 0; i < 6; i++) host.step(60);
    const pl = w.people[w.player.charId], o = w.outfits[pl.outfitId!];
    if (pl.rank !== 'boss') { pl.rank = 'soldier'; pl.standing = 45; if (!pl.traits.includes('made')) pl.traits.push('made'); if (rank === 'capo') fillSeat(c, o, 'capo', pl, true); assignCrews(c, o); }
    pl.cheat = { immortal: true };
    const end = w.day + years * 365; for (let g = 0; g < 100000 && w.day < end && isAlive(pl); g++) { host.step(15); w.player.talk = undefined; w.player.room = undefined; w.pending = []; }
    for (const [k, v] of Object.entries(w.metrics.aims ?? {})) { (tot[k] ??= [0,0]); tot[k][0]+=v[0]; tot[k][1]+=v[1]; }
  }
  console.log(rank);
  for (const k of ['cash', 'work', 'cool', 'take']) { const v = tot[k] ?? [0, 0], ok = v[0] >= 5 && v[1] / v[0] >= 0.4; if (!ok) failures++; console.log(`  ${ok ? 'ok  ' : 'FAIL'} ${k.padEnd(5)} asked ${v[0]}, met ${v[1]} (${v[0] ? Math.round((100 * v[1]) / v[0]) : 0}%)`); }
}
console.log(failures ? `aims: ${failures} failed` : 'aims: all well');
process.exit(failures ? 1 : 0);
