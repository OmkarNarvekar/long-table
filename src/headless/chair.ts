// The chair, the cell and the match. Rank comes before standing when a chair falls empty; the man who takes it is not
// asked to kiss his own ring; a man in a cell is not on the pier, and what he does have to do is his own; a prison job
// pays like a prison job; a man with no outfit is not visited by one; and a father does not bring a daughter to a nobody.
// Usage: npx tsx src/headless/chair.ts [seed=4242]
import { newWorld } from '../sim/gen';
import { age, ctxOf, isAlive, P } from '../sim/world';
import { advanceDay } from '../sim/tick';
import { members, outfitSuccession } from '../sim/outfits';
import { performPrisonAction, prisonActions, releaseFromPrison, sendToPrison } from '../sim/prison';
import { performAction, playerActions } from '../sim/player';
import { businessActions } from '../sim/table';
import { hasAName, raise, resolveDecision, seasonalPlayerEvents } from '../sim/events';
import { INSIDE } from '../sim/stories/inside';
import { castStory } from '../sim/scenekit';
import { seedRng } from '../sim/rng';
import { wire } from '../sim/wire';
import { lint, report, type Slips } from './slips';
import type { Person, Rank, World } from '../sim/types';

const seed = Number(process.argv[2] ?? 4242);
wire();
let failures = 0;
const say = (ok: boolean, what: string, detail = '') => {
  console.log(`${ok ? '  ok  ' : '  FAIL'} ${what}${detail ? ` (${detail})` : ''}`);
  if (!ok) failures++;
};
const slips: Slips = new Map();
const clone = (w: World): World => JSON.parse(JSON.stringify(w, (k, v) => (k === 'idx' ? undefined : v)));
const fresh = (w: World, n: number): World => { const t = clone(w); t.rng = seedRng(seed * 1000 + n); return t; };
const BAD = /undefined|NaN|\[object|—|–|\s{2,}|\$-|\bnull\b|\{[a-z]+\}/;

const base = newWorld({ seed });
const bc = ctxOf(base);
base.player.auto = true;
for (let i = 0; i < 120; i++) advanceDay(bc);
base.player.auto = false;

// ---------------------------------------------------------------- the chair
console.log('the chair');
{
  const table = Object.values(base.outfits).filter((o) => !o.dissolved && o.kind === 'family').map((o) => ({ o, m: members(base, o) }))
    .filter(({ o, m }) => !!P(base, o.boss) && m.some((p) => p.rank === 'underboss') && m.filter((p) => p.rank === 'capo').length >= 2 && m.filter((p) => p.rank === 'soldier' && p.traits.includes('made') && p.sex === 'm').length >= 3)
    .sort((a, b) => b.m.length - a.m.length)[0];
  say(!!table, 'a family with a boss, an underboss, capos and made soldiers to try it on');
  if (table) {
    const tally: Record<string, number> = {};
    let jumped = 0, replaced = 0, trials = 0;
    for (let i = 0; i < 40; i++) {
      const t = fresh(base, i + 1);
      const c = ctxOf(t);
      const o = t.outfits[table.o.id];
      const dead = t.people[o.boss!];
      // the best-liked man in the room is a soldier with a name nobody at the table can match
      const star = members(t, o).filter((p) => p.rank === 'soldier' && p.traits.includes('made') && p.sex === 'm' && age(t, p) >= 21)[0];
      star.standing = 95;
      const was = new Map<number, Rank>(members(t, o).map((p) => [p.id, p.rank]));
      const hadUnder = [...was.values()].includes('underboss');
      const hadCapos = [...was.values()].filter((r) => r === 'capo').length >= 2;
      outfitSuccession(c, o, dead);
      trials++;
      const winner = t.people[o.boss!];
      const from = was.get(winner.id) ?? 'none';
      tally[from] = (tally[from] ?? 0) + 1;
      if (from === 'soldier') jumped++;
      // the man who stepped up leaves a seat, and it goes to the rank just beneath it
      if (from === 'underboss' && hadCapos) {
        const next = members(t, o).find((p) => p.rank === 'underboss' && p.id !== winner.id);
        if (next && was.get(next.id) === 'soldier') replaced++;
      }
      void hadUnder;
    }
    console.log(`  winners by the rank they held: ${Object.entries(tally).map(([k, v]) => `${k} ${v}`).join(', ')}`);
    say(jumped === 0, 'a soldier with the best name in the room never takes the chair over the men above him', `${jumped} of ${trials}`);
    say((tally.underboss ?? 0) >= trials * 0.5, 'the underboss takes it more often than not', `${tally.underboss ?? 0} of ${trials}`);
    // with nobody above the capos, standing decides among them, and the soldier with the great name still waits
    let soldiers = 0, best = 0, runs = 0;
    for (let i = 0; i < 40; i++) {
      const t = fresh(base, 200 + i);
      const o = t.outfits[table.o.id];
      const dead = t.people[o.boss!];
      for (const p of members(t, o)) if (p.rank === 'underboss' || p.rank === 'consigliere') p.rank = 'soldier';
      const star = members(t, o).filter((p) => p.rank === 'soldier' && p.traits.includes('made') && p.sex === 'm' && age(t, p) >= 21)[0];
      star.standing = 95;
      const capos = members(t, o).filter((p) => p.rank === 'capo');
      capos.forEach((p, k) => { p.standing = k === 0 ? 78 : 40; });
      outfitSuccession(ctxOf(t), o, dead);
      runs++;
      const winner = t.people[o.boss!];
      if (winner.id === star.id || (winner.rank === 'boss' && !capos.some((p) => p.id === winner.id))) soldiers++;
      if (winner.id === capos[0].id) best++;
    }
    say(soldiers === 0, 'with no underboss the chair goes to a capo, and the soldier with the great name waits', `${soldiers} of ${runs}`);
    say(best >= runs * 0.5, 'and the capo with the biggest name gets it more often than not', `${best} of ${runs}`);
    say(replaced === 0, 'the seat he leaves is never filled by a soldier while there are capos', `${replaced} of ${trials}`);
  }

  // the chair comes to the player: nobody kisses anybody's ring but theirs
  const t = fresh(base, 77);
  const c = ctxOf(t);
  const pl = t.people[t.player.charId];
  const o = t.outfits[pl.outfitId!];
  const boss = t.people[o.boss!];
  const other = members(t, o).find((p) => p.id !== pl.id && p.id !== boss.id)!;
  raise(c, 'new_boss', { boss: pl.id, dead: boss.id, lost: other.id }, true);
  const mine = t.pending.find((d) => d.kind === 'new_boss');
  say(!!mine && mine.title === 'The chair is yours', 'when the chair is the player\'s the scene says so', mine?.title);
  say(!!mine && !mine.options.some((x) => x.key === 'kiss' || x.key === 'speak') && mine.options.length >= 2, 'and there is no ring to kiss', mine?.options.map((x) => x.key).join(','));
  say(!!mine && !/kiss/i.test(mine.text), 'in the text either');
  if (mine) {
    const seen = other.id;
    resolveDecision(c, mine.id, 'iron');
    say(!t.pending.some((d) => d.id === mine.id), 'and every way of answering it resolves');
    void seen;
  }
  t.pending = [];
  raise(c, 'new_boss', { boss: other.id, dead: boss.id, lost: '' }, true);
  const theirs = t.pending.find((d) => d.kind === 'new_boss');
  say(!!theirs && theirs.options.some((x) => x.key === 'kiss'), 'when the chair is somebody else\'s the ring is there to kiss', theirs?.options.map((x) => x.key).join(','));
  for (const d of [mine, theirs]) if (d) { lint(slips, `new_boss ${d.title}`, d.text); for (const x of d.options) lint(slips, 'new_boss option', `${x.label} ${x.hint ?? ''}`); }
}

// ---------------------------------------------------------------- the cell
console.log('the cell');
{
  const t = fresh(base, 5);
  const c = ctxOf(t);
  const pl = t.people[t.player.charId];
  const mine = t.outfits[pl.outfitId!];
  const men = (o: typeof mine) => members(t, o).filter((p) => p.id !== pl.id && p.sex === 'm' && age(t, p) >= 20 && p.tier === 'full');
  const crewmate = men(mine)[0];
  const rival = Object.values(t.outfits).filter((o) => !o.dissolved && o.id !== mine.id).map((o) => men(o)[0]).filter(Boolean)[0]!;
  const loner = Object.values(t.people).find((p) => isAlive(p) && p.sex === 'm' && p.outfitId === null && age(t, p) >= 22 && age(t, p) <= 40 && !p.inside && p.houseId !== pl.houseId)!;
  const outsider = Object.values(t.people).find((p) => isAlive(p) && p.houseId === pl.houseId && p.id !== pl.id && age(t, p) >= 16 && !p.inside)!;
  const until = t.day + 700;
  for (const p of [pl, crewmate, rival, loner]) sendToPrison(c, p, 'coldwater', until, 'a payroll robbery');
  pl.wealth = 1e6; t.player.ap = 6; pl.inside!.juice = 60;

  // outside: a letter, a parcel, a debt called in; everything else is closed, and says so
  const outside = playerActions(t, pl, outsider);
  const keys = outside.map((a) => a.key);
  say(outside.every((a) => ['in_letter', 'in_closed', 'gift', 'callin'].includes(a.key)), 'to somebody outside there is a letter, a parcel and a debt, and one card to say the rest is closed', keys.join(','));
  say(outside.some((a) => a.key === 'in_closed' && !a.enabled && !!a.reason), 'the card is shut and gives its reason');
  const walk = performAction(c, 'evening', outsider.id, 'drinks');
  say(!walk.ok, 'a walk along the pier is refused from a cell', walk.text.slice(0, 60));
  say(!performAction(c, 'plot_murder', outsider.id).ok && !performAction(c, 'threaten', outsider.id).ok, 'so are a threat and a murder');

  // the tier: the same categories, in the cell's own words
  const withRival = playerActions(t, pl, rival), withCrew = playerActions(t, pl, crewmate), withLoner = playerActions(t, pl, loner);
  const groups = (l: typeof withRival) => new Set(l.map((a) => a.group));
  say(['kind', 'hard', 'scheme'].every((g) => groups(withRival).has(g as 'kind')), 'a man from another outfit on the tier can be shared with, leaned on and asked about', [...groups(withRival)].join(','));
  say(withCrew.some((a) => a.group === 'crew') && !withCrew.some((a) => a.group === 'hard'), 'one of your own can be run the tier with, and is not leaned on', withCrew.map((a) => a.key).join(','));
  say(withLoner.some((a) => a.key === 'in_bring'), 'a man with no outfit can be brought in');
  say(withRival.every((a) => a.key.startsWith('in_')), 'and none of the verbs of the street are among them', withRival.map((a) => a.key).join(','));

  // none of them reads like a slip, and every way of doing each one works, won or lost
  const sweep: [string, string, Person][] = [
    ['in_share', 'smokes', rival], ['in_share', 'table', rival], ['in_share', 'papers', rival], ['in_back', 'stand', rival],
    ['in_lean', 'cut', rival], ['in_lean', 'stare', rival], ['in_lean', 'fists', rival], ['in_ask', 'yard', rival],
    ['in_bring', 'word', loner], ['in_tier', 'cards', crewmate], ['in_tier', 'cover', crewmate],
    ['in_letter', 'note', outsider], ['in_letter', 'long', outsider], ['in_letter', 'visit', outsider],
  ];
  let ran = 0, refused = 0;
  const badText: string[] = [];
  for (const [key, o, who] of sweep) {
    for (let k = 0; k < 6; k++) {
      pl.wealth = 1e6; pl.health = 100; who.health = 100; t.player.ap = 6; (t.player as { recent?: unknown }).recent = {};
      if (pl.inside) { pl.inside.until = until; pl.inside.juice = 60; }
      if (who.outfitId === pl.outfitId && key === 'in_bring') who.outfitId = null;
      const r = performAction(ctxOf(t), key, who.id, o);
      ran++;
      if (!r.ok) { refused++; badText.push(`${key}/${o}: ${r.text}`); continue; }
      if (BAD.test(r.text)) badText.push(`${key}/${o}: ${r.text.slice(0, 80)}`);
      lint(slips, `${key}/${o}`, r.text);
      if (key === 'in_bring') { who.outfitId = null; who.rank = 'none'; }
    }
  }
  say(refused === 0 && badText.length === 0, `${ran} ways of doing the cell's verbs all work and read cleanly`, badText.slice(0, 3).join(' | '));

  // the work
  pl.inside!.juice = 60; t.player.ap = 6; mine.cash = 0; const wealth0 = pl.wealth;
  const first = performPrisonAction(ctxOf(t), 'job', 0);
  say(pl.wealth - wealth0 <= 10 && mine.cash <= 30, 'a prison job pays like a prison job', `$${Math.round(pl.wealth - wealth0)} to the man, $${mine.cash} to the outfit`);
  t.player.ap = 6;
  const job = prisonActions(t).find((a) => a.key === 'job');
  say(!!job && !job.enabled && first.length > 0, 'and only one shift in five days');

  // the club, and the rest of the family business, wait until he is out
  const biz = businessActions(t);
  say(biz.length > 0 && biz.every((a) => !a.enabled && !!a.reason), 'the business of the outfit is shut for a man in a cell', `${biz.length} things`);
  const free = fresh(t, 3);
  const fp = free.people[free.player.charId];
  fp.outfitId = null; fp.rank = 'none';
  const ask = businessActions(free).find((a) => a.key === 'ask_in');
  say(!!ask && !ask.enabled, 'a man with no outfit cannot ask for work at the club from a cell', ask?.reason?.slice(0, 50));
  releaseFromPrison(ctxOf(free), fp, 'served');
  free.player.ap = 6;
  const out = businessActions(free).find((a) => a.key === 'ask_in');
  say(!!out && out.enabled, 'and can when he is out', out?.reason);
}

// ---------------------------------------------------------------- visiting day
console.log('visiting day');
{
  const story = director.scene('st_visiting_day') as Card, cast = (x: ReturnType<typeof ctxOf>) => { x.w.pending = []; x.w.director = undefined; return story.ready(x, director.office.fill(x, story) ?? {}); };
  const t = fresh(base, 9);
  const c = ctxOf(t);
  const pl = t.people[t.player.charId];
  sendToPrison(c, pl, 'coldwater', t.day + 700, 'a payroll robbery');
  // a man with an outfit gets a man from it
  const withOutfit = cast(c);
  say(withOutfit.man !== undefined, 'a man with an outfit is visited by somebody from it', String(withOutfit.man));
  say(/outfit/.test(story.text(c, withOutfit)), 'and the letter says so');
  // a man with none is not
  for (const married of [false, true]) {
    const u = fresh(t, married ? 12 : 11);
    const uc = ctxOf(u);
    const up = u.people[u.player.charId];
    up.outfitId = null; up.rank = 'none'; up.capo = undefined;
    if (!married) up.spouse = undefined;
    const x = cast(uc);
    const text = story.text(uc, x);
    const opts = story.options(uc, x);
    say(x.man === undefined && !/outfit/i.test(text), `a man with no outfit${married ? ' and a wife' : ''} is not visited by one`, text.slice(0, 60));
    say(opts.length >= 2 && !opts.some((o) => /outfit|business/i.test(o.label) || o.key === 'business'), 'and is not offered any business to do', opts.map((o) => o.key).join(','));
    for (const o of opts) {
      const r = story.resolve(uc, x, o.key);
      if (typeof r === 'string') { lint(slips, `visiting_day/${o.key}`, r); if (/outfit/i.test(r)) say(false, `no outfit in the answer to ${o.key}`, r.slice(0, 60)); }
      lint(slips, `visiting_day/${o.key} label`, `${o.label} ${o.hint ?? ''}`);
    }
    lint(slips, 'visiting_day text', text);
  }
}

// ---------------------------------------------------------------- the match
console.log('the match');
{
  const t = fresh(base, 21);
  const c = ctxOf(t);
  const pl = t.people[t.player.charId];
  pl.sex = 'm'; pl.born = t.day - 26 * 365; pl.spouse = undefined; pl.children = [];
  const offers = (n: number): number => {
    let got = 0;
    for (let i = 0; i < n; i++) { t.pending = []; t.director = undefined; seasonalPlayerEvents(c); if (t.pending.some((d) => d.kind === 'marriage_offer') || (t.director as { held: { kind: string }[] } | undefined)?.held.some((h) => h.kind === 'marriage_offer')) got++; }
    return got;
  };
  pl.standing = 8; pl.rep = { honour: 0, menace: 0, generosity: 0, cunning: 0 };
  say(!hasAName(pl), 'a young man with a name of 8 and no reputation has no name');
  say(offers(2000) === 0, 'and no father brings him a daughter', `${offers(0)} in 2000 seasons`);
  pl.standing = 40; pl.rep = { honour: 3, menace: 2, generosity: 2, cunning: 1 };
  say(hasAName(pl), 'a made man with a reputation has one');
  const got = offers(2000);
  say(got >= 40 && got <= 200, 'and the offers come to him, about one season in twenty', `${got} in 2000`);
  pl.standing = 40; pl.rep = { honour: 0, menace: 0, generosity: 0, cunning: 0 };
  say(!hasAName(pl), 'standing without any reputation is not enough');
  pl.standing = 10; pl.rep = { honour: 10, menace: 6, generosity: 5, cunning: 2 };
  say(!hasAName(pl), 'nor is a reputation without any standing');
}

failures += report(slips) > 0 ? 1 : 0;
console.log(failures ? `\n${failures} failed` : '\nchair: all well');
process.exit(failures ? 1 : 0);
