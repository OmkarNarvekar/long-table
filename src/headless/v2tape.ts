// The microphone, without its story: the meeting, the Thursdays and the day in court, played well, badly and by a machine. Everything that
// is said is linted, everything that can be said has to turn up, and the page may never give away what the player isn't supposed to know.
//   npx tsx src/headless/v2tape.ts [seed=4242] [cities=2] [evenings in each=42]
import { installV2 } from '../sim/v2';
import { cityIn } from './aged';
import { ctxOf } from '../sim/world';
import { isInside, me, mine, venuesOf, type Ctx } from '../sim/v2/kit';
import { BUSINESS } from '../sim/v2/tape/data/business';
import { EARS } from '../sim/v2/tape/data/ears';
import { IDIOMS } from '../sim/v2/tape/data/idioms';
import { LIES } from '../sim/v2/tape/data/lines';
import { openHearing, plead, rise } from '../sim/v2/tape/hearing';
import { tapeNow } from '../sim/v2/tape/kit';
import { byItself, businessOf, goOn, openMeeting, repeat, say } from '../sim/v2/tape/meeting';
import { releaseFromPrison } from '../sim/prison';
import { best, give, guess, next, openPlay, perform, start, tellThem } from '../sim/v2/tape/thursday';
import { lint, report, type Slips } from './slips';

installV2();
const [seed, cities, lives] = [4242, 2, 42].map((d, i) => Number(process.argv[2 + i] ?? d)), slips: Slips = new Map(); let bad = 0; const no = (t: string) => { bad++; if (bad < 25) console.log(`  NO  ${t}`); };
const tally: Record<string, Record<string, number>> = {}, add = (a: string, b: string) => { (tally[a] ??= {})[b] = (tally[a][b] ?? 0) + 1; };
// what's in the tables, before anybody says any of it
for (const b of BUSINESS) { for (const i of IDIOMS) if (!b.def.side[i.key]) no(`${b.key} can't be said as ${i.key}`); for (const i of IDIOMS) if (!Object.values(i.def.accounts).some((a) => a.because[b.def.odd])) no(`${i.key} has nothing to say about ${b.def.odd}`); }
{ const pairs = EARS.map((e) => Object.keys(e.def.minds).sort().join('+')); if (new Set(pairs).size !== pairs.length) no('two listeners mind the same two things'); }
const strings = (x: unknown, at: string) => { if (typeof x === 'string') { if (/\s/.test(x)) lint(slips, at, x.charAt(0).toUpperCase() + x.slice(1)); } else if (x && typeof x === 'object') for (const v of Object.values(x)) strings(v, at); };
for (let n = 0; n < cities; n++) {
  const h = cityIn(1970, seed + n, ['soldier', 'godson', 'married'][n % 3], ['italian', 'irish', 'jewish'][n % 3]);
  const first = h.w!;
  if (!mine(first) || !venuesOf(first, mine(first)!).length) { console.log(`  city ${n}: nobody to have veal with`); continue; }
  for (let life = 0; life < lives; life++) {
    const w = first, c: Ctx = ctxOf(w); w.v2!.tape = undefined; if (isInside(w, me(w))) releaseFromPrison(c, me(w), 'served');
    const kin = Object.values(w.people).find((p) => p.houseId === me(w).houseId && p.id !== me(w).id && p.died === undefined && w.day - p.born > 7000)?.id, look = () => { const v = h.query({ q: 'ext', page: 'tape' } as never); strings(v ? { ...v as object, refs: 0 } : v, 'page'); const s = JSON.stringify(v ?? ''); if (/insider|"sort"|"faith"/.test(s)) no('the page says too much'); return v as never; };
    const read = process.env.READ && life < Number(process.env.READ), out: string[] = [];
    const how = ['plain', 'fish', 'wedding', 'house', 'mixed', 'auto'][life % 6];
    if (!openMeeting(c, kin)) { no('nobody came'); continue; } look();
    if (how === 'auto') byItself(c); else for (let g = 0; g < 40 && !tapeNow(w).meeting!.over; g++) { const m = tapeNow(w).meeting!; if (m.again) { out.push(m.again.t); repeat(c, life % 2 ? 'plain' : 'look'); } else if (m.heard) { out.push(`   ${m.heard.t}`); goOn(c); } else { say(c, how === 'mixed' ? c.rng.pick(['hand', 'fish', 'plain', 'house', 'wedding', 'wait']) : how); const s = tapeNow(w).meeting!.said.at(-1); if (s) { out.push(s.t); add('said', `${s.k}:${s.how}`); } } look(); }
    const lines = tapeNow(w).meeting!.said; h.command({ c: 'ext', act: 'tape', arg: { do: 'home' } } as never); if (tapeNow(w).reel !== lines && tapeNow(w).reel.length !== lines.length) no('the reel isn\'t what was said');
    // the day that it's played
    if (openHearing(c, life % 3)) { look(); if (life % 2) { h.command({ c: 'ext', act: 'tape', arg: { do: 'ready' } } as never); for (let g = 0; g < 20 && !tapeNow(w).hearing!.end; g++) { const v = look() as { now?: { asked: string; answers: { key: string; label: string }[] } }, a = c.rng.pick(v.now!.answers); out.push(`Q. ${v.now!.asked}  A. ${a.label}`); h.command({ c: 'ext', act: 'tape', arg: { do: 'answer', key: a.key } } as never); out.push(`   ${tapeNow(w).hearing!.went.at(-1)!.t}`); } } else plead(c); look(); const e = tapeNow(w).hearing!.end!; add(`court, ${how}, ${life % 2 ? 'at random' : 'with care'}`, e); if (life % 5) tapeNow(w).hearing = undefined; else { rise(c); if (e === 'lost' && !isInside(w, me(w))) no('nobody took him away'); } }
    else add(`court, ${how}`, 'nothing to play');
    
    // the Thursdays
    const sort = EARS[(life + n) % EARS.length].key, good = life % 3; if (!openPlay(c, me(w).id === 1 ? 2 : 1, sort, kin)) { no('nobody for a Thursday'); continue; } const p = tapeNow(w).play!; look();
    if (good === 0) { for (let g = 0; g < 30 && !p.end; g++) { if (p.stage === 'guess') { const seen = p.script.filter((s) => s.kind === 'small' && s.acted).map((s) => s.card), fit = p.guesses.filter((k) => { const m = EARS.find((e) => e.key === k)!.def.minds; return seen.every((x) => m[x]); }); add('known by the end', fit.length === 1 ? 'yes' : 'not sure'); guess(c, fit.length === 1 ? fit[0] : ''); } else best(c); if (p.stage === 'after') out.push(...p.signs.map((s) => `   ${s.t}`)); look(); } }
    else { if (good === 1) for (const id of p.men) tellThem(c, id); start(c); for (let g = 0; g < 30 && !p.end; g++) { if (p.stage === 'evening') { const lie = good === 1 ? [...p.hand].sort((a, b) => Number(b.kind === 'lie') - Number(a.kind === 'lie')) : c.rng.shuffle([...p.hand]); for (const x of lie.slice(0, 3)) give(c, x.id, me(w).id); look(); perform(c); for (const s of p.script.slice(-3)) out.push(`${s.t}  [${s.note}]`); out.push(...p.signs.map((s) => `   ${s.t}`)); } else if (p.stage === 'after') next(c); else guess(c, c.rng.pick(p.guesses)); look(); } }
    if (!p.end) no('the Thursdays never ended'); add(`Thursdays, ${['with care', 'all lies, all told', 'at random'][good]}`, p.end ?? 'never'); for (const s of p.script) add('performed', s.kind === 'true' || s.kind === 'dead' ? s.kind : s.card);
    tapeNow(w).pages = true; look();
    if (/null/.test(JSON.stringify(w.v2!.tape))) no('the save isn\'t plain'); if (read) console.log(`\n#### ${how}, ${sort}\n${out.join('\n')}`);
  }
}
for (const b of BUSINESS) for (const i of ['plain', 'hand', ...IDIOMS.map((x) => x.key)]) if (!tally.said?.[`${b.key}:${i}`]) { if (lives >= 40) console.log(`  never said: ${b.key}:${i}`); void businessOf; }
for (const k of Object.keys(LIES)) if (!tally.performed?.[k]) no(`${k} was never told`);
for (const [k, v] of Object.entries(tally)) if (k !== 'said') console.log(`${k}: ${Object.entries(v).map(([a, b]) => `${a} ${b}`).join(', ')}`);
bad += report(slips) as unknown as number || 0; process.exit(bad ? 1 : 0);
