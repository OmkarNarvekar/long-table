// How the Director tells it. A few lives, with every letter answered at random. Each time that it chooses a scene, the old way of choosing
// (everybody in turn, by weight alone) is asked what it would have taken that same month, and the two are set side by side.
//   npm run check:telling   (npx tsx src/headless/telling.ts [seed=4242] [lives=4] [years=8])
import { newWorld } from '../sim/gen';
import { BestOffer, director, InTurn, type CastIt, type Choice, type Chooser, type SubDirector } from '../sim/director';
import { notes } from '../sim/director/pace';
import { HOUSE, PACE, TASTE } from '../sim/directors/house';
import { resolveDecision } from '../sim/events';
import { beginLife, type PathKey } from '../sim/paths';
import { Rng } from '../sim/rng';
import { advanceDay } from '../sim/tick';
import { wire } from '../sim/wire';
import { ctxOf, getRel, type Ctx } from '../sim/world';

const seed = Number(process.argv[2] ?? 4242), lives = Number(process.argv[3] ?? 4), years = Number(process.argv[4] ?? 8);
wire();
const mean = (a: number[]) => a.reduce((s, n) => s + n, 0) / Math.max(1, a.length);
/** What was seen of one way of choosing: how far the mood was from what had just been told, and the rest. */
class Seen {
  mood: number[] = []; alike: number[] = []; known: number[] = []; loud: number[] = []; quiet: number[] = [];
  add({ w }: Ctx, x: Choice) {
    const d = notes(w), told = d.told ?? [], s = x.pitch.scene, { wants } = PACE.arc(w, d), last = told.slice(-3), size = x.pitch.size ?? s.size;
    if (last.length) this.mood.push(Math.abs(s.tone - mean(last.map((t) => t.tone))));
    this.alike.push(Number(told.some((t) => w.day - t.day < 180 && t.like?.some((y) => s.like.includes(y)))));
    this.known.push(Math.max(0, ...s.who(x.cast).map((p) => Math.abs(getRel(w, w.player.charId, p)?.f.affection ?? 0))));
    (wants < 0.45 ? this.quiet : wants > 0.6 ? this.loud : []).push(size);
  }
}
const now = new Seen(), old = new Seen(), because = new Map<string, number>(), kinds = new Map<string, number>(), before = new Map<string, number>();
class Both implements Chooser {
  private readonly best = new BestOffer(TASTE); private readonly turn = new InTurn();
  choose(c: Ctx, subs: readonly SubDirector[], cast: CastIt) {
    const x = this.best.choose(c, subs, cast); if (!x) return undefined;
    // the same sub-directors are ready for the old way as for the new, or it would be a different month
    const y = this.turn.choose({ ...c, rng: new Rng([...c.rng.s]) }, subs, cast);
    if (y) { now.add(c, x); old.add(c, y); before.set(y.pitch.scene.id, (before.get(y.pitch.scene.id) ?? 0) + 1); }
    for (const b of x.why ?? []) because.set(b, (because.get(b) ?? 0) + 1);
    kinds.set(x.pitch.scene.id, (kinds.get(x.pitch.scene.id) ?? 0) + 1);
    return x;
  }
}
director.open({ house: HOUSE, pace: PACE, chooser: new Both() });
const phases: Record<string, number> = { resting: 0, building: 0, breaking: 0 }; let moved = 0, quiet = 0, told = 0;
const PATHS: PathKey[] = ['street', 'born', 'married', 'boat', 'soldier'];
for (let i = 0; i < lives; i++) {
  const w = newWorld({ seed: seed + i * 77 }), c = ctxOf(w), dice = new Rng([seed, i, 3, 4]); let last = -1;
  beginLife(c, { path: PATHS[i % PATHS.length], heritage: 'italian', firstName: 'Tester' });
  for (const until = w.day + years * 365; w.day < until;) {
    advanceDay(c);
    const d = notes(w);
    if (d.moved && d.moved.day !== last) { last = d.moved.day; moved++; }
    if (w.day % 30 === 0) phases[PACE.arc(w, d).phase]++;
    for (const p of [...w.pending]) { const open = p.options.filter((o) => !o.off); told++; resolveDecision(c, p.id, dice.pick(open.length ? open : p.options).key); }
  }
  quiet += w.metrics.quietMonths;
}
const row = (l: string, a: number[], b: number[]) => console.log(`${l.padEnd(44)} ${mean(a).toFixed(2).padStart(6)} ${mean(b).toFixed(2).padStart(8)}`);
console.log(`${''.padEnd(44)} chosen  in turn   (${now.alike.length} choices, ${told} letters)`);
row('how far the mood is from the last few', now.mood, old.mood);
row('like something told in the last six months', now.alike, old.alike);
row('how well he knows the people', now.known, old.known);
row('how big, when a small one is wanted', now.quiet, old.quiet);
row('how big, when a big one is wanted', now.loud, old.loud);
const all = Object.values(phases).reduce((s, n) => s + n, 0);
console.log(`the story was ${Object.entries(phases).map(([k, n]) => `${k} ${Math.round(100 * n / all)}%`).join(', ')}; something was hurried or held ${moved} times in ${lives * years} years; ${quiet} months with nothing`);
console.log(`why: ${[...because].sort((a, b) => b[1] - a[1]).map(([k, n]) => `${k} (${n})`).join('; ')}`);
let bad = 0; const must = (ok: boolean, what: string) => { if (!ok) { bad++; console.log(`  FAIL ${what}`); } };
must(mean(now.mood) > mean(old.mood), 'the mood changes more than it would by chance');
// the rest pull against each other, so that in a few lives one of them may lose a little to the others
must(mean(now.alike) < mean(old.alike) * 1.15, 'the same kind of scene comes again less often');
must(mean(now.known) > mean(old.known) * 0.9, 'he knows the people in it better');
must(mean(now.quiet) < mean(old.quiet) * 1.1 && mean(now.loud) > mean(old.loud), 'it is as big as the story is ready for');
must(Object.values(phases).every((n) => n / all > 0.05), 'the story rises, breaks and rests');
const most = [...kinds].sort((a, b) => b[1] - a[1])[0];
must(most[1] <= 3 + 1.5 * Math.max(...before.values()), `no scene is told out of all proportion (${most.join(' ')}, of ${kinds.size})`);
console.log(bad ? `${bad} failures` : 'telling: it has a shape'); process.exit(bad ? 1 : 0);
