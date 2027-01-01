// The story that makes itself, in whole lives: who it's about, which scenes were worked together, which questions were opened, and if they
// were ever answered. Every answer is thrown, so it's a worse player than anybody. What is added to a letter is linted, and so is the page.
//   npx tsx src/headless/v2story.ts [seed=4242] [years=8] [path=all]
import { director } from '../sim/director';
import { PACE } from '../sim/directors/house';
import { notes } from '../sim/director/pace';
import { resolveDecision } from '../sim/events';
import { SimHost } from '../sim/host';
import { Rng } from '../sim/rng';
import { installV2 } from '../sim/v2';
import { QUESTIONS } from '../sim/v2/story/asked';
import { OPEN } from '../sim/v2/story/ask';
import { storyLevers } from '../sim/v2/story/levers';
import type { StorylinesView } from '../sim/v2/story/page';
import { MOST, storyOf } from '../sim/v2/story/people';
import { zOf } from '../sim/v2/kit';
import { ctxOf } from '../sim/world';
import { lint, report, type Slips } from './slips';

installV2();
const seed = Number(process.argv[2] ?? 4242), years = Number(process.argv[3] ?? 8), only = process.argv[4], slips: Slips = new Map(); let bad = 0;
const say = (ok: boolean, what: string) => { console.log(`${ok ? '  ok  ' : '  FAIL'} ${what}`); if (!ok) bad++; };
for (const [i, path] of ['street', 'boat', 'soldier', 'born'].entries()) {
  if (only && only !== path) continue;
  const h = new SimHost(); h.command({ c: 'new', opts: { seed: seed + i, path, heritage: 'italian' } as never });
  const w = () => h.w!, dice = new Rng([seed + i, 9, 7, 5]), start = w().day, phases: Record<string, number> = {}, opened = new Set<number>(), people: Record<number, number> = {};
  let woven = 0, last = -1, echoes = 0, most = 0, leads = 0, month = -1, back = 0, letters = 0;
  while (w().day < start + years * 365 && !w().ended) {
    h.step(1); const v = w().v2!;
    // an evening, a job by the hour and a trial are other checks' business, and nothing else goes on while they do
    if (v.small?.night) v.small.night = undefined; if (v.work?.outing) v.work.outing = undefined; if (v.court?.open) v.court.open = undefined;
    const s = storyOf(w()), d = notes(w()); for (const q of s.open) opened.add(q.run); most = Math.max(most, s.open.length); leads = Math.max(leads, s.leads.length);
    if (d.woven && d.woven.day !== last) { last = d.woven.day; woven++; }
    const m = Math.floor(w().day / 30); if (m !== month) { month = m; const k = PACE.arc(w(), d).phase; phases[k] = (phases[k] ?? 0) + 1; const page = h.query({ q: 'ext', page: 'storylines' } as never) as StorylinesView; for (const t of [...page.leads.flatMap((l) => [l.want, l.hides, l.between, `They ${l.word}.`]), ...page.open.flatMap((q) => [q.ask, q.tip, q.why, q.word]), ...page.done.flatMap((q) => [q.ask, q.line])]) if (t) lint(slips, 'the page', t); }
    for (let k = 0; k < 20 && w().pending.length; k++) {
      const p = w().pending[0], open = p.options.filter((x) => !x.off), scene = director.scene(p.kind); letters++;
      if (scene && !scene.post) for (const id of scene.who(p.ctx)) if (id !== w().player.charId) people[id] = (people[id] ?? 0) + 1;
      if (Object.values(s.echo ?? {}).some((e) => e.d === w().day) && !p.kind.startsWith('v2_q_')) { echoes++; lint(slips, `${p.kind} echo`, p.text); }
      if (scene && !p.kind.startsWith('v2_q_') && !scene.post && s.open.some((q) => scene.who(p.ctx).includes(q.who))) back++;
      resolveDecision(ctxOf(w()), p.id, dice.pick(open.length ? open : p.options).key);
    }
  }
  const s = storyOf(w()), months = Object.values(phases).reduce((a, b) => a + b, 0), lived = (w().day - start) / 365, once = Object.values(people).filter((n) => n === 1).length / Math.max(1, Object.keys(people).length), over = opened.size - s.open.length, told = s.done.filter((q) => q.line).length;
  console.log(`\n${path}, ${lived.toFixed(1)} years, ${letters} letters: ${opened.size} questions opened, ${told} answered, ${s.done.length - told} left; ${woven} pairs worked together; ${echoes} letters that bring up the past; ${back} letters about something else with somebody from an open question in them; ${Math.round(once * 100)}% of people seen once; ${Object.entries(phases).map(([k, n]) => `${k} ${Math.round(n / months * 100)}%`).join(', ')}`);
  for (const q of s.done) console.log(`      ${q.ask} ${q.line ?? '(never settled)'}`);
  say(opened.size >= lived * 0.5, 'questions are asked, one in two years at the least'); say(over === 0 || told >= over * 0.6, 'most of them are answered');
  say(most <= OPEN, `no more than ${OPEN} at once`); say(leads >= 3 && leads <= MOST + 1, `it's about a few people (${leads})`);
  say(woven > 0, 'scenes are worked together'); say(echoes > 0, 'what was done comes back'); say((phases.resting ?? 0) / months < 0.5, 'the story isn\'t always resting');
  const plain = JSON.stringify(w().v2!.story); say(JSON.stringify(JSON.parse(plain)) === plain && !/null/.test(plain), 'the save is plain');
  // somebody else has the house: what was open is left to him
  const z = zOf(ctxOf(w())); let asked = 0; storyOf(w()).open = []; w().v2!.scenes!.open = [];
  for (const q of QUESTIONS) { const t = storyLevers.cheats[q.key]; if (t.can?.(z)) continue; lint(slips, `lever ${q.key}`, t.run(z, '')); if (storyOf(w()).open.length) asked++; if (q !== QUESTIONS[QUESTIONS.length - 1]) { storyOf(w()).open = storyOf(w()).open.slice(0, 1); } }
  lint(slips, 'why joined', storyLevers.cheats.why.run(z, '')); const open = storyOf(w()).open.length, had = s.done.length, other = Object.values(w().people).find((p) => p.died === undefined && p.id !== w().player.charId)!;
  w().player.charId = other.id; const next = storyOf(w()); say(next.you === other.id && !next.open.length && next.done.length === had + open && next.done.filter((q) => q.left).length >= open, `an heir is left what was open (${open}), and ${asked} levers asked something`);
}
bad += Number(report(slips)) || 0; process.exit(bad ? 1 : 0);
