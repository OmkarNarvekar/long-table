// The five kinds of night in v2, played for themselves, and what comes of being good at one.
// Part A  every job of each kind, in four years, by somebody with no taste and by somebody sensible: it ends, it can be won and it can be lost.
// Part B  what a crew learns: practice, lessons, somebody being shown, and somebody being bought.
// Part C  the few who rate it: being read, being asked for, saying no to a bad one, and one of them dying.
// Part D  a crew that rises with no corner at all.
// Part E  the awkward cases: alone, a man arrested or dead in the middle of it, a dead target, an old night with no play in it.
// Usage: npx tsx src/headless/v2plays.ts [seed=4242]
import { installV2 } from '../sim/v2';
import { SimHost } from '../sim/host';
import { JOB, JOBS } from '../sim/data/jobs';
import { dayOf, liveIn } from '../sim/calendar';
import { makeJob, crewCandidates } from '../sim/jobs';
import { die } from '../sim/life';
import { raise } from '../sim/events';
import { ctxOf, isAlive } from '../sim/world';
import { cred, me, members, mine, orgOf, v2, zOf } from '../sim/v2/kit';
import { director } from '../sim/director';
import { jobMade, work } from '../sim/v2/heard';
import { gameOf } from '../sim/v2/small';
import { foundGang, join, nextTier } from '../sim/v2/gangs';
import { goable, outingView, sense } from '../sim/v2/outing';
import { craftOf, kindOf, loreOf, practice } from '../sim/v2/craft';
import { rate, rates, regard, regardOf, WISH_CALLS } from '../sim/v2/regard';
import { orgs } from '../sim/v2/kit';
import { workPage } from '../sim/v2/workpage';
import { KINDS_OF_NIGHT } from '../sim/v2/plays/kit';
import { LESSONS } from '../sim/v2/data/craft';
import { Rng, seedRng } from '../sim/rng';
import { lint, report, type Slips } from './slips';

installV2();
const seed = Number(process.argv[2] ?? 4242), slips: Slips = new Map(), rng = new Rng(seedRng(seed)); let failures = 0;
const say = (ok: boolean, what: string, more = '') => { console.log(`${ok ? '  ok  ' : '  FAIL'} ${what}${more ? ` (${more})` : ''}`); if (!ok) failures++; };
function read(where: string, x: unknown) { if (typeof x === 'string') { if (/\s/.test(x)) lint(slips, where, x[0].toUpperCase() + x.slice(1)); } else if (Array.isArray(x)) x.forEach((y) => read(where, y)); else if (x && typeof x === 'object') for (const [k, y] of Object.entries(x)) if (k !== 'key') read(`${where}.${k}`, y); }
const press = (h: SimHost, key: string, arg?: string) => h.command({ c: 'ext', act: 'do', arg: { key, arg } } as never) as unknown;
const go = (h: SimHost, k: string) => h.command({ c: 'ext', act: 'outing', arg: k } as never) as unknown;
type View = NonNullable<ReturnType<typeof outingView>>;
const view = (h: SimHost) => outingView(zOf(ctxOf(h.w!)));
const letters = (h: SimHost) => { for (let i = 0; i < 20 && h.w!.pending.length; i++) { const d = h.w!.pending[0], os = d.options.filter((o) => !o.off); read('letter', { t: d.title, x: d.text }); h.command({ c: 'decide', id: d.id, key: (os[0] ?? d.options[0]).key }); if (h.w!.pending[0] === d) h.w!.pending.shift(); } };
const fit = (h: SimHost) => { const w = h.w!, p = me(w); p.health = 100; p.inside = undefined; w.player.ap = 24; p.wealth = Math.max(p.wealth, 20000); const x = work(w); x.out = undefined; x.outing = undefined; if (v2(w).small) v2(w).small!.night = undefined; for (const f of gameOf(w).friends) { const q = w.people[f.id]; q.health = 100; q.inside = undefined; } };
const start = (s = seed) => { const h = new SimHost(); h.command({ c: 'new', opts: { seed: s, path: 'street', heritage: 'italian' } as never }); return h; };
const keys = (o: View): string[] => (o.doing ? o.doing.opts.filter((x) => !x.block).map((x) => x.key) : o.goods ? ['sit'] : o.split ? ['even'] : ['done']);
interface Said { n: number; won: number; turned: number; home: number; steps: number[]; pay: number[]; noise: number[]; hour: number[] }
/** One job of a kind, to the end. Whoever isn't wise presses anything. */
function play(h: SimHost, def: string, wise: boolean, into?: Said, solo = false): View | undefined {
  const w = h.w!, c = ctxOf(w); fit(h); const job = makeJob(c, JOB[def], me(w), rng.int(0, w.hoods.length - 1), 'own'); jobMade(c, job); if (!goable(w, job)) return undefined;
  press(h, `out.go:${job.id}`); let o = view(h); if (!o?.who) return undefined;
  if (!solo) for (const m of o.who.men.slice(0, o.who.need[1])) if (!m.in && m.word !== 'no') go(h, `man:${m.id}`);
  const r = go(h, 'go'); if (typeof r === 'string' && r) { go(h, 'back'); return undefined; }
  let steps = 0, turned = false, won = false;
  for (let i = 0; i < 220; i++) {
    o = view(h); if (!o) return undefined; read(`play.${o.play?.k ?? o.stage}`, o);
    if (o.stage === 'turn' && !turned) turned = true; if (['man', 'more', 'goods', 'split'].includes(o.stage) && !turned) won = true;
    if (o.stage === 'morning') { if (into) { into.n++; if (turned) into.turned++; else if (won || o.end === 'clean' || o.end === 'messy') into.won++; else into.home++; into.steps.push(steps); into.pay.push(o.take); into.noise.push(o.noise); into.hour.push(o.hour); } go(h, 'done'); return o; }
    if (o.play) { steps++; go(h, wise ? wisest(h) : rng.pick(keys(o))); } else go(h, o.stage === 'turn' ? 'run' : rng.pick(keys(o)));
  }
  say(false, `${def} never ends`, view(h)?.stage); return undefined;
}
const wisest = (h: SimHost) => sense(ctxOf(h.w!));
const med = (a: number[]) => [...a].sort((x, y) => x - y)[a.length >> 1] ?? 0, pc = (a: number, b: number) => Math.round((100 * a) / Math.max(1, b));

// ---------------------------------------------------------------- A
const h = start(), w = h.w!, c = ctxOf(w), friends = () => gameOf(w).friends.map((f) => w.people[f.id]), blank = (): Said => ({ n: 0, won: 0, turned: 0, home: 0, steps: [], pay: [], noise: [], hour: [] });
const tally = Object.fromEntries(KINDS_OF_NIGHT.map((k) => [k, { any: blank(), wise: blank() }])) as Record<string, { any: Said; wise: Said }>, count: Record<string, number> = {};
for (const d of JOBS) count[kindOf(d)] = (count[kindOf(d)] ?? 0) + 1;
console.log('   jobs of each kind', JSON.stringify(count));
for (const y of [1924, 1948, 1972, 1996]) {
  me(w).born += dayOf(y, 0, 1) - w.day; w.day = dayOf(y, 0, 1); for (const p of Object.values(w.people)) if (p.died === undefined) p.born = dayOf(y - 22 - (p.id % 40), 0, 1);
  for (const def of JOBS) { const k = kindOf(def); if (k === 'quick' || def.war || def.months || y < def.from || !liveIn(def.to, y)) continue; work(w).craft = {}; work(w).lore = {}; for (const wise of [true, true, false]) play(h, def.key, wise, tally[k][wise ? 'wise' : 'any']); }
}
for (const k of KINDS_OF_NIGHT) for (const how of ['wise', 'any'] as const) { const t = tally[k][how]; console.log(`   ${k.padEnd(5)}${how.padEnd(5)} n ${String(t.n).padStart(3)}  came off ${pc(t.won, t.n)}%  turned ${pc(t.turned, t.n)}%  home ${pc(t.home, t.n)}%  things done ${med(t.steps)} (most ${Math.max(0, ...t.steps)})  noise ${Math.round(med(t.noise))}  hour ${med(t.hour)}`); }
for (const k of KINDS_OF_NIGHT) { const { wise, any } = tally[k]; say(wise.n > 8 && wise.won / wise.n > 0.35 && wise.won / wise.n < 0.95, `${k}: a green crew can win it and can lose it`, `${pc(wise.won, wise.n)}%`); say(wise.won / wise.n > any.won / Math.max(1, any.n) + 0.05, `${k}: thinking about it helps`, `${pc(any.won, any.n)}% without`); say(Math.max(...wise.steps) < 45, `${k}: nobody is there all week`); }

// ---------------------------------------------------------------- B
{
  work(w).craft = {}; work(w).lore = {}; me(w).born += dayOf(1931, 0, 1) - w.day; w.day = dayOf(1931, 0, 1); const said = blank(), hard = JOBS.filter((d) => kindOf(d) === 'in' && !d.war && !d.months && d.from <= 1931 && liveIn(d.to, 1931)).map((d) => d.key);
  const at: number[] = []; for (let i = 0; i < 36; i++) { play(h, rng.pick(hard), true, said); if (i % 6 === 5) at.push(Math.round(craftOf(w, [me(w), ...friends()], 'in'))); }
  const lore = new Set([me(w), ...friends()].flatMap((p) => loreOf(w, p))); say(at[1] > 8 && at[5] > at[1] && at[5] < 100, 'practice adds up, and slows down', at.join(' ')); say(lore.size >= 2, 'a crew learns things by name', [...lore].join(' '));
  say(practice(w, me(w), 'talk') < 5, 'and nothing about anything else');
  const p = friends().find((q) => isAlive(q)); if (p) { work(w).lore = { [p.id]: ['dogs', 'silence'] }; w.player.ap = 24; read('show', press(h, `cr.show:${p.id}`, 'dogs')); say(loreOf(w, me(w)).includes('dogs'), 'one of them can show the others'); (work(w).craft![p.id] ??= {}).in = 60; const to = orgs(w, 1)[0]; for (const k of ['word', 'show', 'match', 'go']) { raise(c, 'v2_hired', { who: p.id, to: to.id, line: 'in' }); const d = w.pending[w.pending.length - 1]; read('poach', d); const r = h.command({ c: 'decide', id: d.id, key: k }); read('poached', r); } say(p.outfitId === to.id && !gameOf(w).friends.some((f) => f.id === p.id), 'a man who is let go has gone'); }
  const before = craftOf(w, [me(w)], 'in'); me(w).born += dayOf(1956, 0, 5) - w.day; w.day = dayOf(1956, 0, 5); for (const x of KINDS_OF_NIGHT) (work(w).craft![me(w).id] ??= {})[x] = 60; void before;
}
say(Object.values(LESSONS).every((l) => l.how && l.does && l.label), 'every lesson says what it does');

// ---------------------------------------------------------------- C and D
{
  const g = start(seed + 7), W = g.w!, C = ctxOf(W), p = me(W), big1 = orgs(W, 1), men = big1.flatMap((o) => members(W, o).filter((q) => q.rank === 'capo')).slice(0, 7), z = () => zOf(ctxOf(W));
  say(regardOf(W) === 0, 'nobody rates a stranger'); men.forEach((q, i) => rate(W, q, 50 + i * 4, KINDS_OF_NIGHT[i % 5], 'heard about it, and said nothing.')); const n = regardOf(W); say(n > 25 && n < 80, 'six captains add up to a name', String(n));
  read('regard', workPage.pages!.work(z(), undefined as never)); let sound = 0, rotten = 0;
  for (let i = 0; i < 320; i++) { p.inside = undefined; work(W).asked = undefined; W.pending = []; if (!director.ask(C, [WISH_CALLS], true)) continue; const d = W.pending[W.pending.length - 1], r = rates(W).find((q) => q.who === Number((d.ctx as any).by))!, had = r.n; read('asked', { t: d.title, x: d.text, o: d.options }); const bad = !!(d.ctx as any)?.rotten; if (bad) rotten++; else sound++; const k = bad ? 'no' : i % 2 ? 'yes' : 'price', jobs = (W.jobs ?? []).length, said = g.command({ c: 'decide', id: d.id, key: k }); read('answer', said); if (bad) say((rates(W).find((q) => q.who === r.who)?.n ?? 0) > had, 'seeing through a bad one is respected'); else if (k === 'yes') say((W.jobs ?? []).length === jobs + 1, 'taking it puts it on the list'); }
  say(sound > 5 && rotten > 0, 'they ask, and some of it is rotten', `${sound} sound, ${rotten} not`); read('board', workPage.pages!.work(z(), undefined as never));
  const dead = W.people[[...rates(W)].sort((a, b) => b.n - a.n)[0].who], was = regardOf(W); die(C, dead, 'shot'); regard.month!(C, undefined as never); say(!rates(W).some((r) => r.who === dead.id) && regardOf(W) < was, 'what he thought died with him'); W.pending.length = 0; W.player.talk = undefined;
  // no corner, no fame, and up it goes
  let o = mine(W); if (!o) o = foundGang(C, { hood: p.hood, tier: 4, boss: p, n: 6, cash: 0, places: 0 }); for (let i = 0; i < 6; i++) { const kid = Object.values(W.people).find((q) => isAlive(q) && q.outfitId === null && q.role !== 'child' && q.sex === 'm' && q.id !== p.id && !members(W, o!).includes(q)); if (!kid) break; join(C, o, kid); }
  orgOf(W, o).presence = 2; p.wealth = 40000; for (const q of men.slice(1)) { const r = rates(W).find((x) => x.who === q.id); if (r) { r.n = 85; r.d = W.day; } } big1.slice(0, 5).forEach((b) => rate(W, W.people[b.boss!], 80, 'in', 'asked who it was.'));
  regard.month!(C, undefined as never); say(orgOf(W, o).tier === 3, 'five men in a rented room are counted', `regard ${regardOf(W)}, street cred ${cred(orgOf(W, o))}`); read('next', nextTier(W, o)); say(nextTier(W, o)!.rows.some((r) => r.k === 'Regard'), 'and the page says what counts'); let low = 0;
  for (let i = 0; i < 18; i++) { for (const r of rates(W)) r.d = W.day; g.step(30); letters(g); W.player.talk = undefined; W.player.room = undefined; if (W.ended || !isAlive(me(W)) || o.dissolved) break; if (orgOf(W, o).tier === 4) low++; } say(low === 0, 'and are not put down again for having no corner');
}

// ---------------------------------------------------------------- E
{
  let solo = 0; for (const k of KINDS_OF_NIGHT) for (const d of JOBS.filter((q) => kindOf(q) === k && q.crew[0] === 0 && !q.war && !q.months && q.from <= 1956 && liveIn(q.to, 1956)).slice(0, 4)) if (play(h, d.key, true, undefined, true)) solo++; say(solo > 5, 'one man can do it by himself', String(solo));
  const open = (k: string) => { for (const d of rng.shuffle(JOBS.filter((q) => kindOf(q) === k && !q.war && !q.months && q.from <= 1956 && liveIn(q.to, 1956)))) { fit(h); const j = makeJob(c, d, me(w), 3, 'own'); jobMade(c, j); if (!goable(w, j)) continue; press(h, `out.go:${j.id}`); if (go(h, 'go')) { go(h, 'back'); continue; } for (let i = 0; i < 12; i++) { const o = view(h); if (!o || o.stage === 'morning') break; if (o.play) return j; go(h, rng.pick(keys(o))); } work(w).outing = undefined; } return undefined; };
  for (const k of KINDS_OF_NIGHT) {
    const j = open(k); if (!j) { console.log('   nothing to open for', k); continue; } const o = work(w).outing!, s = o.play!.s as { who?: number; guard?: { who?: number } }, id = s.who ?? s.guard?.who; if (id !== undefined && isAlive(w.people[id])) die(c, w.people[id], 'heart'); for (const m of j.crew) if (isAlive(w.people[m])) { die(c, w.people[m], 'a fall'); break; }
    const saved = JSON.parse(JSON.stringify(o.play)); say(JSON.stringify(saved) === JSON.stringify(o.play), `${k}: a night in the middle can be saved`); go(h, 'auto'); const m = view(h); say(!m || m.stage === 'morning', `${k}: it goes on with two people dead in it`, m?.end ?? ''); go(h, 'done'); w.pending.length = 0;
  }
  const j = open('in'); if (j) { const o = work(w).outing!; o.play = undefined; o.stage = 'thing'; read('old', view(h)); go(h, 'plan'); go(h, 'auto'); say(!view(h) || view(h)!.stage === 'morning', 'a night begun before all this still ends'); go(h, 'done'); }
}
report(slips); console.log(failures ? `\n${failures} failed` : '\nall well'); process.exit(failures || slips.size ? 1 : 0);
