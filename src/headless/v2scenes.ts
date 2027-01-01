// The set pieces, played from the first chapter to the last, with other people in them each time. Everything that is said is linted, every
// chapter and every answer has to turn up, nobody in it may be made up, and the save has to stay plain.
//   npx tsx src/headless/v2scenes.ts [seed=4242] [cities=4] [lives in each=30]      (twice as quick: node scripts/quick.mjs, and the same)
import { installV2 } from '../sim/v2';
import { cityIn } from './aged';
import { isAlive } from '../sim/world';
import { dinnerOf, dining } from '../sim/v2/dinner/kit';
import { onAir } from '../sim/v2/tape/kit';
import { answersOf, byItself, choose, goHome, keeping, Opens, playOf } from '../sim/v2/vigils/kit';
import { free, me, mine, v2, yearOf, type Ctx } from '../sim/v2/kit';
import { ASKS } from '../sim/v2/annex/asks';
import { LONG_STORIES } from '../sim/v2/annex/long';
import { annexOf } from '../sim/v2/annex/state';
import { VISIT } from '../sim/v2/annex/data/visit';
import { asksFor } from '../sim/cards/say';
import { begin, scenesNow, STORIES, type Chapter, type Story } from '../sim/v2/scenes/kit';
import type { World } from '../sim/types';
import { QUESTIONS } from '../sim/v2/story/asked';
import { SET_PIECES } from '../sim/v2/scenes/shelves';
import { lint, report, type Slips } from './slips';

installV2();
const [seed, cities, lives] = [4242, 4, 30].map((d, i) => Number(process.argv[2 + i] ?? d)), slips: Slips = new Map(), seen: Record<string, number> = {}, ends: Record<string, number> = {};
/** The questions that the story asks (v2/story/) are played by themselves, with STORY=v2_q_: `npm run check:questions`. */
const asked = process.env.STORY?.startsWith('v2_q_') ? QUESTIONS.map((q) => q.story) : [];
const told = new Set<string>(); let bad = 0, short = 0; const no = (what: string) => { bad++; if (bad < 30) console.log(`  NO  ${what}`); }, count = (r: Record<string, number>, k: string) => { r[k] = (r[k] ?? 0) + 1; };
/** The years that the cities are in, so that every story has some of its own. */
const YEARS = (process.env.YEARS ?? '1920,1970,1943,1952,1929,1992').split(',').map(Number);
const PATHS = ['soldier', 'married', 'born', 'godson'], HERITAGE = ['italian', 'irish', 'jewish'];
/** ONLY=1 plays one of the cities, so that they can be played side by side. */
const only = process.env.ONLY;
/** The answers that put on a night by the hour. A dozen different things can come of one, so they're chosen far more often than the others. */
const opens = new Set([...STORIES.values()].flatMap((s) => Object.values(s.chapters).flatMap((ch) => Object.entries(ch.own.answers).filter(([, a]) => [a, ...(a.goes ?? [])].some((o) => o.does?.some((d) => d instanceof Opens))).map(([k]) => `${ch.id}:${k}`))));
/** A city is used for a few lives before it's read again, because reading it takes longer than a life in it. Whatever one life did to it is
 *  there in the next, as it would be. It's read again at once if the player is dead, locked up, or isn't what he was. */
const REUSE = Number(process.env.REUSE ?? 5);
const often = (k: string) => (seen[k] ?? 0) / (opens.has(k) ? 8 : 1);
for (let n = 0; n < cities; n++) {
  if (only !== undefined && Number(only) !== n) continue;
  const h = cityIn(YEARS[n % YEARS.length], seed + n, PATHS[n % PATHS.length], HERITAGE[n % 3]);
  const start = h.w!, fresh = JSON.stringify({ ...start, idx: undefined });
  const ours = [...SET_PIECES, ...ASKS, ...LONG_STORIES, ...asked].filter((s) => { if (process.env.STORY && !s.id.startsWith(process.env.STORY)) return false; const y = yearOf(start.day), [a, b] = s.def.years ?? [0, 9999]; return y >= a && y <= b; }); if (!ours.length) continue;
  const day0 = start.day, was = me(start), before = [was.id, was.rank, was.outfitId].join(), v2Before = JSON.stringify([start.v2?.scenes, start.v2?.annex]);
  for (let life = 0; life < lives; life++) {
    const now = me(h.w!); if (life % REUSE === 0 || !isAlive(now) || !free(h.w!, now) || [now.id, now.rank, now.outfitId].join() !== before) h.load(JSON.parse(fresh) as World);
    else { const [scenes, annex] = JSON.parse(v2Before.replace(/undefined/g, 'null')) as unknown[]; Object.assign(h.w!.v2!, { scenes: scenes ?? undefined, annex: annex ?? undefined, vigil: undefined, tape: undefined, dinner: undefined }); h.w!.player.talk = undefined; h.w!.day = day0; }
    const w = h.w!, c = (h as unknown as { c: Ctx }).c, rng = c.rng; for (let i = 0; i < life * 3 + n; i++) rng.next();
    for (const p of Object.values(w.people)) if (p.id === me(w).id) { p.wealth = 50000; if (life % 2 === 0) p.rep.honour = 40; }
    const story: Story = ours[Math.floor(life / 2 + (life % 2) * (ours.length > 1 ? 1 : 0)) % ours.length]; if (w.pending.length) w.pending = [];
    // one of them is about somebody under him, so he has to have somebody under him
    if (story.id === 'v2_q_rise') { const o = mine(w); if (o) { o.boss = me(w).id; me(w).rank = 'boss'; } }
    story.def.arranges?.(c); if (!begin(c, story)) { short++; continue; } told.add(story.id);
    // half of the lives go straight to the chapter that has been told least, of those that have everybody they need
    const run = scenesNow(w).open[0]; if (!run) { short++; continue; }   // it was over at once: somebody that its first chapter needs had gone
    const settled = (ch: Chapter, k: string) => run.cast[k] !== undefined || !!ch.own.meets?.includes(k) || !!ch.own.brings;
    // whoever a night or an answer would have found has to be there, or it couldn't have come to this chapter
    const could = (ch: Chapter) => (ch.own.with ?? []).every((k) => settled(ch, k)) && ch.written().every((l) => asksFor(l.line, ch.parts).uses.every((u) => ch.parts[u.key].of !== 'person' || settled(ch, u.key) || u.under.includes(u.key)));
    const rare = Object.values(story.chapters).filter(could).sort((x, y) => (seen[x.id] ?? 0) - (seen[y.id] ?? 0))[0];
    const night = Object.values(story.chapters).some((ch) => Object.keys(ch.own.answers).some((k) => opens.has(`${ch.id}:${k}`)));
    if (life >= Number(process.env.READ ?? 0) && life % (night ? 4 : 2) === 1 && rare && (life > lives / 4 || !seen[rare.id])) {
      w.pending = []; run.next = rare.key; run.day = w.day;
      // and as if whatever one of its answers asks for ("knows:yes") had been so
      const asks = Object.entries(rare.own.answers).sort(([x], [y]) => (seen[`${rare.id}:${x}`] ?? 0) - (seen[`${rare.id}:${y}`] ?? 0)).flatMap(([, a]) => [a.if ?? []].flat()).filter((q): q is string => typeof q === 'string' && /^\w+:\w+$/.test(q)).map((q) => q.split(':'));
      if (life % 8 < 4) for (const [k, as] of asks.slice(0, 1)) run.cast[k] = as;
    }
    const read: string[] = []; let still = 0;
    for (let day = 0; day < 400 && (scenesNow(w).open.length || w.pending.length) && still < 3; day++) {
      const mine_ = w.pending.filter((d) => [...STORIES.keys()].some((id) => d.kind.startsWith(`${id}_`)));
      for (const d of w.pending.filter((q) => !mine_.includes(q))) w.pending = w.pending.filter((q) => q !== d);
      for (const d of mine_) {
        lint(slips, d.kind, d.title); lint(slips, d.kind, d.text); for (const o of d.options) { lint(slips, `${d.kind}:${o.key}`, o.label); if (o.hint) lint(slips, `${d.kind}:${o.key}`, o.hint); }
        count(seen, d.kind); const open = d.options.filter((o) => !o.off), least = Math.min(...open.map((o) => often(`${d.kind}:${o.key}`))), o = rng.pick(open.filter((q) => often(`${d.kind}:${q.key}`) <= least)); count(seen, `${d.kind}:${o.key}`);
        const out = h.command({ c: 'decide', id: d.id, key: o.key } as never) as { text?: string } | string | undefined, t = typeof out === 'string' ? out : out?.text; if (t) lint(slips, `${d.kind}:${o.key} after`, t);
        read.push(`[${String(d.ctx.stamp ?? '')}] ${d.title}\n${d.text}\n > ${o.label}\n${t ?? ''}`); w.pending = w.pending.filter((q) => q.id !== d.id);
      }
      // whatever a chapter has opened is played by a machine: there are other checks for how that goes
      for (let g = 0; g < 80 && onAir(w); g++) { if (g % 2) h.command({ c: 'ext', act: 'tape', arg: { do: ['rise', 'home', 'close'][g % 3] } } as never); else h.command({ c: 'ext', act: 'tape', arg: { do: 'auto' } } as never); }
      const table = dinnerOf(w); if (table && dining(w)) { h.command({ c: 'ext', act: 'dinner', arg: { do: 'auto' } } as never); if (table.peace) table.end = ['found', 'quiet', 'shot', 'broke'][life % 4]; else if (life % 5 === 4) table.end = '0'; }
      // a night by the hour, by somebody sensible, or by somebody who does whatever has been done least (v2vigils.ts has more to say about those)
      for (let g = 0; g < 260 && keeping(w); g++) {
        const p = playOf(c)!; if (p.v.end || life % 3 === 0) { byItself(c); read.push(`   *** ${p.vigil.def.name}: ${w.v2!.vigil!.end} ***`); goHome(c); break; }
        const open_ = answersOf(p).filter((o) => !o.off).map((o) => o.key), least = Math.min(...open_.map((k) => seen[`(${p.vigil.key} ${p.v.beat}:${k})`] ?? 0)), k = rng.pick(open_.filter((q) => (seen[`(${p.vigil.key} ${p.v.beat}:${q})`] ?? 0) <= least)); count(seen, `(${p.vigil.key} ${p.v.beat}:${k})`); choose(c, k);
      }
      // and sometimes it goes as well as it can, which a machine wouldn't manage by itself
      const tape = w.v2!.tape; if (tape && life % 3 === 0) { if (tape.play) tape.play.end = 'rival'; else tape.reel = tape.reel.filter((l) => l.how !== 'plain').slice(0, 1); }
      w.player.talk = undefined; if (!isAlive(me(w))) break;
      // an evening out, a job by the hour and a trial have checks of their own, and nothing else goes on while they do
      const v = w.v2!; if (v.small?.night) v.small.night = undefined; if (v.work?.outing) v.work.outing = undefined; if (v.court?.open) v.court.open = undefined;
      const r = scenesNow(w).open[0]; if (r && r.next !== undefined && r.day > w.day + 1) w.day = r.day - 1;   // nothing happens in between, but the dates are true
      h.step(1);
    }
    for (const r of scenesNow(w).open) if (isAlive(me(w))) no(`${r.story} never ended (at ${r.at}, next ${r.next}, over ${r.over})`);
    if (JSON.stringify(w.v2) !== JSON.stringify(JSON.parse(JSON.stringify(w.v2))) || /null/.test(JSON.stringify([w.v2!.scenes, w.v2!.annex ?? 0]))) no(`the save isn't plain: ${JSON.stringify([w.v2!.scenes, w.v2!.annex ?? 0]).slice(0, 300)}`);
    const a = annexOf(w); count(ends, a ? `Annex ${a.how}, ${a.stands}` : 'no Annex'); for (const l of [...(a?.file ?? []), ...(a?.on ?? [])]) lint(slips, 'annex file', l.t);
    h.query({ q: 'ext', page: 'law' } as never);
    if (process.env.READ && life < Number(process.env.READ)) console.log(`\n######## city ${n} life ${life} (${me(w).first}, ${mine(w)?.name})\n${read.join('\n\n')}`);
  }
}
for (const s of [...SET_PIECES, ...ASKS, ...LONG_STORIES, ...asked, VISIT].filter((x) => (only === undefined && !process.env.STORY && !process.env.YEARS) || told.has(x.id))) for (const ch of Object.values(s.chapters)) { if (!seen[ch.id]) no(`${ch.id} was never told`); else for (const a of Object.keys(ch.own.answers)) if (!seen[`${ch.id}:${a}`]) no(`${ch.id}:${a} was never chosen (${seen[ch.id]} tellings)`); }
console.log(`${cities * lives} lives, ${short} had nobody for it. ${Object.entries(ends).map(([k, v]) => `${k} ${v}`).join(', ')}`);
if (process.env.ALL) console.log(Object.entries(seen).map(([k, v]) => `${k} ${v}`).join('\n'));
void v2; bad += report(slips) as unknown as number || 0; process.exit(bad ? 1 : 0);
