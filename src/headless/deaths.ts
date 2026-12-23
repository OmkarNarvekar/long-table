// The dead are written down once, with where and how they went. Checks: a hitman shot by the man he came for is reported at the
// place of the hit (not somewhere at home) and counted once in the war; a man who dies on a job says so; the player can see his
// own killings and each war's dead; and a quarter of a century of real play leaves a ledger that agrees with the paper.
// Usage: npx tsx src/headless/deaths.ts [seed=4242] [years=25]
import { newWorld } from '../sim/gen';
import { ctxOf, isAlive } from '../sim/world';
import { advanceDay } from '../sim/tick';
import { failedHit, murder } from '../sim/acts';
import { declareWar, recordLoss } from '../sim/ops';
import { liveOutfits } from '../sim/family';
import { members } from '../sim/outfits';
import { die } from '../sim/life';
import { diedLine, jobDeathLine, warKillings } from '../sim/deaths';
import { dossier } from '../sim/view';
import { warRoomView } from '../sim/warroom';
import { lint, report, type Slips } from './slips';
import { wire } from '../sim/wire';
import type { Person, World } from '../sim/types';

const seed = Number(process.argv[2] ?? 4242);
const years = Number(process.argv[3] ?? 25);
wire();
let failures = 0;
const say = (ok: boolean, what: string, detail = '') => {
  console.log(`${ok ? '  ok  ' : '  FAIL'} ${what}${detail ? ` (${detail})` : ''}`);
  if (!ok) failures++;
};
const slips: Slips = new Map();

const w: World = newWorld({ seed });
const c = ctxOf(w);
w.player.auto = true;
for (let i = 0; i < 60; i++) advanceDay(c);
const pl = w.people[w.player.charId];

// ---- A. a hit that goes wrong
console.log('A. a hit that goes wrong');
const oa = w.outfits[pl.outfitId!];
const ob = liveOutfits(w).filter((o) => o.id !== pl.outfitId)[0];
const pick = (o: typeof oa, sex?: 'm' | 'f'): Person => members(w, o).find((m) => isAlive(m) && m.rank !== 'boss' && m.id !== pl.id && (!sex || m.sex === sex))!;
const shooter = pick(oa), target = pick(ob);
const war = declareWar(c, oa, ob, 'a check');
say(!!war && !!shooter && !!target, 'two outfits at war, a shooter and a target');
const place = 'at the bocce court on Mulberry Street';
const before = w.chronicle.length;
failedHit(c, shooter, target, place, true);
murder(c, target, shooter, { reason: 'self-defence', place, defence: true });
recordLoss(w, war!.id, shooter);
const texts = w.chronicle.slice(before).map((e) => e.text);
say(texts.some((t) => t.toLowerCase().includes(place.toLowerCase()) && t.includes(shooter.first)), 'one notice names the hitman and the place of the hit', texts[0]?.slice(0, 90));
say(!texts.some((t) => /survives|lived\. /.test(t)), 'and there is not a second notice that contradicts it');
say(shooter.death?.place === place && shooter.death?.scene === 'defence', 'the dead man carries where and how he died', JSON.stringify(shooter.death));
say(war!.dead?.length === 1 && war!.losses.a + war!.losses.b === 1, 'the war counts him once, not twice', `dead ${war!.dead?.length}, losses ${war!.losses.a + war!.losses.b}`);
say(warKillings(w, war!).some((k) => k.victim === shooter.id && k.killer === target.id), 'the ledger has the killing, killer and all');
say(/bocce/.test(diedLine(w, shooter)) && /hit/.test(diedLine(w, shooter)), 'his page says where and what', diedLine(w, shooter));
for (const t of texts) lint(slips, 'hit', t);

// ---- B. a man who dies on a job
console.log('B. dying on a job');
const mate = pick(oa, 'f') ?? pick(oa);
const n0 = w.killings?.length ?? 0;
die(c, mate, 'killed on a job', undefined, { place: 'at Gallo\'s Bakery on Mulberry Street', scene: 'job' });
say(mate.death?.scene === 'job' && /on a job/.test(diedLine(w, mate)), 'a job death says so', diedLine(w, mate));
say((w.killings?.length ?? 0) === n0 + 1 && w.killings![n0].killer === undefined, 'it is in the ledger with nobody\'s hand on it');
const line = jobDeathLine(c.rng, w, mate, false, 'at Gallo\'s Bakery on Mulberry Street');
say(mate.sex === 'm' || !/\b(he|his|him|He|His)\b/.test(line), 'the line about her is written about her', line.slice(0, 120));
lint(slips, 'jobdeath', line);

// ---- C. the player's own killings
console.log('C. what the player has done');
const victim = pick(ob);
murder(c, pl, victim, { place: 'in an alley behind the Roxy', scene: 'hit' });
const d = dossier(w, pl.id)!;
say(!!d.killed && d.killed.some((r) => r.ref.id === victim.id), 'the player\'s page lists who he killed', `${d.killed?.length ?? 0} listed, kills ${d.kills}`);
say((d.kills ?? 0) >= (d.killed?.length ?? 99), 'the count is never below the list');
const room = warRoomView(w);
const card = room?.wars.find((x) => x.id === war!.id);
say(!!card && card.fallen.ours.length + card.fallen.theirs.length >= 1, 'the war room lists the dead of the war', card ? `${card.fallen.ours.length} ours, ${card.fallen.theirs.length} theirs` : 'no card (player is not in that war)');

// ---- D. twenty-five years of real play
console.log(`D. ${years} years of play`);
w.player.auto = true;
for (let i = 0; i < years * 365; i++) advanceDay(c);
const ks = w.killings ?? [];
say(ks.length > 20, 'killings were written down', `${ks.length}`);
say(ks.every((k) => w.people[k.victim]?.died !== undefined), 'every victim in the ledger is dead');
const violent = Object.values(w.people).filter((p) => p.died !== undefined && p.died > 0 && (p.cause === 'murder' || p.cause === 'beating' || (p.cause ?? '').startsWith('killed')));
const missing = violent.filter((p) => !ks.some((k) => k.victim === p.id));
say(missing.length === 0, 'every violent death is in the ledger', missing.slice(0, 3).map((p) => `${p.first} ${p.last}: ${p.cause}`).join('; '));
const withPlace = violent.filter((p) => p.death?.place).length;
say(withPlace / Math.max(1, violent.length) > 0.8, 'nearly every violent death says where', `${withPlace} of ${violent.length}`);
const wl = w.wars.reduce((n, x) => n + x.losses.a + x.losses.b, 0), wd = w.wars.reduce((n, x) => n + (x.dead?.length ?? 0), 0);
say(wd === wl, 'each war\'s list of dead agrees with its count', `${wd} named, ${wl} counted`);
for (const p of violent.slice(0, 400)) lint(slips, 'died', diedLine(w, p));
for (const e of w.chronicle) if (e.kind === 'murder' || e.kind === 'death' || e.kind === 'attempt') lint(slips, e.kind, e.text);
const n = report(slips);
say(n === 0, 'no slips in the new text');
console.log(failures ? `\n${failures} FAILED` : '\nall ok');
process.exit(failures ? 1 : 0);
