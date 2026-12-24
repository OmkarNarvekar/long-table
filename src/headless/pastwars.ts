// The history of past wars. Checks: a war fought to the end keeps its causes, its dead, its key men, the seats it emptied and who
// filled them; the street's version is told when the player could not know better; a war with no book (an old save's) says what is
// missing instead of making it up; and every finished war in a stretch of real play reads cleanly.
// Usage: npx tsx src/headless/pastwars.ts [seed=4242] [years=25] [show]
import { newWorld } from '../sim/gen';
import { ctxOf, isAlive } from '../sim/world';
import { advanceDay } from '../sim/tick';
import { murder } from '../sim/acts';
import { declareWar, sitDown } from '../sim/ops';
import { liveOutfits } from '../sim/family';
import { fillSeat, members } from '../sim/outfits';
import { pastWarsView, pastWarView, type PastWarView } from '../sim/warpast';
import { warRoomView } from '../sim/warroom';
import { lint, report, type Slips } from './slips';
import { wire } from '../sim/wire';

const seed = Number(process.argv[2] ?? 4242), years = Number(process.argv[3] ?? 25), show = process.argv[4] === 'show';
wire();
let failures = 0;
const say = (ok: boolean, what: string, detail = '') => { console.log(`${ok ? '  ok  ' : '  FAIL'} ${what}${detail ? ` (${detail})` : ''}`); if (!ok) failures++; };
const slips: Slips = new Map();
const linesOf = (v: PastWarView) => [...v.cause, ...v.end, ...v.players.map((p) => p.what), ...v.seats, ...v.feuds, ...v.ground, ...v.after, ...v.diary, ...v.sides.flatMap((s) => s.fallen.flatMap((d) => (d.by ? [d.by] : [])))].map((l) => l.text).concat(v.gaps);

const w = newWorld({ seed });
const c = ctxOf(w);
w.player.auto = true;
for (let i = 0; i < 60; i++) advanceDay(c);

console.log('A. one war, start to finish');
const pl = w.people[w.player.charId], ours = w.outfits[pl.outfitId!];
const them = liveOutfits(w).find((o) => o.id !== ours.id && members(w, o).some((m) => m.rank === 'capo') && !w.wars.some((x) => !x.ended && (x.a === o.id || x.b === o.id)))!;
const war = declareWar(c, ours, them, 'an old account')!;
const capo = members(w, them).find((m) => m.rank === 'capo')!, shooter = members(w, ours).find((m) => m.rank === 'soldier' && m.id !== pl.id)!;
murder(c, shooter, capo, { reason: 'the war', scene: 'hit', war: war.id });
fillSeat(c, them, 'capo');
const lost = members(w, ours).find((m) => m.rank === 'soldier' && m.id !== pl.id && m.id !== shooter.id)!, gun = members(w, them).find((m) => m.rank === 'soldier')!;
murder(c, gun, lost, { reason: 'the war', scene: 'hit', war: war.id });
sitDown(c, war);
const v = pastWarView(w, war.id)!;
const [us, other] = v.sides;
say(us.ours && !other.ours && us.dead === 1 && other.dead === 1, 'the two sides, ours first, one dead on each');
say(other.fallen[0]?.ref.id === capo.id && other.fallen[0].rank === 'capo' && !!other.fallen[0].by?.text.startsWith('By '), 'he is listed as a capo, and we know our own man did it', other.fallen[0]?.by?.text);
say(v.players.some((p) => p.ref.id === shooter.id && p.what.text.includes(capo.last)), 'the man who killed him is one of the men who counted');
say(v.seats.length === 1 && !!war.book?.chairs[0].next, 'his seat, and who was given it', v.seats[0]?.text);
const said = w.killings!.find((k) => k.victim === lost.id)?.said;
say(us.fallen[0]?.by?.who[0]?.id === undefined || us.fallen[0].by.text.startsWith('By ') || us.fallen[0].by.who[0].id === said || w.deeds.some((d) => d.target === lost.id && d.known[pl.id] === us.fallen[0].by!.who[0].id), 'who killed ours is told as you heard it', us.fallen[0]?.by?.text);
say(!!v.opening && !!v.closing && !!us.men && v.gaps.length === 0, 'both clippings, the count before and after, and nothing missing');
say(pastWarsView(w).rows.some((r) => r.id === war.id && r.ours) && warRoomView(w)!.past >= 1, 'it is on the list');

console.log('B. a war from before there was a book');
const kept = war.book; delete war.book;
for (const k of w.killings!) { delete k.rank; delete k.crew; delete k.said; }
const oldv = pastWarView(w, war.id)!;
say(oldv.gaps.length > 0 && !oldv.sides[0].men && /wasn't written down/.test(oldv.seats[0]?.text ?? ''), 'it says what is missing', oldv.seats[0]?.text);
say(oldv.sides[1].fallen[0]?.rank === 'capo' && !!oldv.opening && !!oldv.closing, 'and still has the dead and the clippings');
for (const t of linesOf(oldv)) lint(slips, 'old', t);
war.book = kept;

console.log(`C. ${years} years of play`);
for (let i = 0; i < years * 365; i++) advanceDay(c);
const rows = pastWarsView(w).rows;
say(rows.length > 0, 'wars were fought and finished', `${rows.length}`);
say(new Set(rows.map((r) => r.name)).size === rows.length, 'no two wars have the same name');
const t0 = Date.now(), all = rows.map((r) => pastWarView(w, r.id)!);
console.log(`       ${((Date.now() - t0) / Math.max(1, rows.length)).toFixed(1)} ms a page`);
say(all.every((x) => x.gaps.every((g) => !g.startsWith('This war was over'))), 'every one of them has its book');
say(all.every((x) => x.sides[0].dead + x.sides[1].dead === x.sides.reduce((n, s) => n + s.fallen.length + s.unnamed, 0)), 'the names and the counts agree');
const tally = (f: (x: PastWarView) => number) => all.filter((x) => f(x) > 0).length;
console.log(`       of ${all.length}: ${tally((x) => x.players.length)} with key men, ${tally((x) => x.seats.length)} with empty seats, ${tally((x) => x.feuds.length)} with bad blood, ${tally((x) => x.ground.length)} with ground moved, ${tally((x) => x.after.length)} with something later`);
const seats = w.wars.flatMap((x) => x.book?.chairs ?? []);
console.log(`       ${seats.length} seats emptied, ${seats.filter((x) => x.next !== undefined).length} filled`);
for (const x of all) for (const t of linesOf(x)) lint(slips, x.name, t);
for (const r of rows) { lint(slips, 'row', r.result); }
say(pastWarsView(w).rows.every((r) => isAlive(w.people[w.player.charId]) || !!r.name), 'the list opens whoever you are now');
if (show) for (const x of all.sort((p, q) => linesOf(q).length - linesOf(p).length).slice(0, 4)) console.log(`\n${x.name} | ${x.when} | ${x.sides.map((s) => `${s.name} ${s.dead}`).join(' v ')}\n${JSON.stringify({ c: x.cause, m: x.players.map((p) => ({ n: p.ref.name, s: p.side, w: p.what })), e: x.end, seats: x.seats, feuds: x.feuds, g: x.ground, a: x.after, d: x.sides.map((s) => s.fallen.map((d) => `${d.ref.name}, ${d.rank}: ${d.how}. ${d.by?.text ?? ''}`)) }, (k, y) => (k === 'who' ? undefined : y), 1)}`);
say(report(slips) === 0, 'no slips in the text');
console.log(failures ? `\n${failures} FAILED` : '\nall ok');
process.exit(failures ? 1 : 0);
