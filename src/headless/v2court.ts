// Cases in court, heard a few hundred times in five different decades by two players: one who thinks, and one with a habit. Everything that
// is said is linted, every piece has to turn up, and a verdict has to do what it says.
//   npx tsx src/headless/v2court.ts [seed=4242] [cases in each decade=60]
import { installV2 } from '../sim/v2';
import { SimHost } from '../sim/host';
import { dayOf, yearOf } from '../sim/calendar';
import { director } from '../sim/director';
import { kinLabel, ctxOf, isAlive, isInside, remember } from '../sim/world';
import { me, P } from '../sim/v2/kit';
import { casesNow } from '../sim/v2/court/state';
import { keep, knowsOf } from '../sim/v2/court/deal';
import { list, prosecutor } from '../sim/v2/court/court';
import type { Beat } from '../sim/v2/court/kit';
import type { CaseV2, MatterV2 } from '../sim/v2/court/types';
import { MOTIVES, HIS_OWN, extras } from '../sim/v2/court/data/motives';
import { NATURES } from '../sim/v2/court/data/natures';
import { PAPERS, CLOCKS } from '../sim/v2/court/data/papers';
import { TURNS } from '../sim/v2/court/data/turns';
import { WRINKLES } from '../sim/v2/court/data/wrinkles';
import type { courtView } from '../sim/v2/court/view';
import { related, wedTo } from '../sim/v2/court/near';
import type { World } from '../sim/types';
import { lint, report, type Slips } from './slips';

installV2();
const seed = Number(process.argv[2] ?? 4242), each = Number(process.argv[3] ?? 60), slips: Slips = new Map(), seen: Record<string, number> = {};
let bad = 0; const say = (ok: boolean, what: string) => { if (!ok) { bad++; console.log(`  NO  ${what}`); } else if (process.env.ALL) console.log(`  ok  ${what}`); };
const count = (k: string) => { seen[k] = (seen[k] ?? 0) + 1; };
type View = NonNullable<ReturnType<typeof courtView>>;
function comb(where: string, x: unknown) { if (typeof x === 'string') { if (/[a-z] /i.test(x) && !/^[a-z]/.test(x)) lint(slips, where, x); else if (/undefined|NaN|\{|\}/.test(x)) lint(slips, where, `X ${x}`); } else if (Array.isArray(x)) x.forEach((y) => comb(where, y)); else if (x && typeof x === 'object') for (const [k, y] of Object.entries(x)) if (k !== 'refs' && k !== 'key') comb(`${where}.${k}`, y); }

/** The city as it would be if everybody in it had been born that much later. */
function decade(year: number): SimHost {
  const h = new SimHost(); h.command({ c: 'new', opts: { seed: seed + year, path: 'soldier', heritage: 'italian' } as never }); h.w!.player.auto = true; for (let i = 0; i < 40 && h.w!.day < 60; i++) { h.w!.pending = []; h.w!.player.talk = undefined; h.step(5); } h.w!.player.auto = false; const w = h.w!, add = dayOf(year, 2, 3) - w.day;
  w.day += add; for (const p of Object.values(w.people)) { p.born += add; if (p.died !== undefined) p.died += add; if (p.wedOn) p.wedOn += add; for (const s of p.secrets) s.day += add; }
  for (const r of Object.values(w.rels)) for (const m of r.mems) m.day += add; for (const j of w.jobs ?? []) { j.offered += add; j.expires += add; if (j.due) j.due += add; } w.pending = []; return h;
}
const tellAll = (h: SimHost, bs: Beat[]) => { for (const b of bs) { const n = 'who' in b ? P(h.w!, b.who)?.last : ''; if (b.k === 'say') console.log(`   ${n} (${b.mood}): ${b.t}`); else if (b.k === 'you' || b.k === 'nar' || b.k === 'banner') console.log(`   ${b.k === 'you' ? 'YOU: ' : b.k === 'banner' ? '== ' : ''}${b.t}`); else if (b.k === 'jury') console.log(`   [jury ${b.from} to ${b.to}]`); else if (b.k === 'slam') console.log(`   [${b.word}] ${b.paper.name}: ${b.paper.text}`); } };
const press = (h: SimHost, arg: unknown) => { const r = h.command({ c: 'ext', act: 'court', arg } as never) as { beats: Beat[]; line?: number }; comb('said', r.beats); if (process.env.READ) { console.log(` > ${JSON.stringify(arg)}`); tellAll(h, r.beats); } return r; };
const look = (h: SimHost) => h.query({ q: 'ext', page: 'court' } as never) as View | null;
/** Plays one to the end. `think` shuts the ways out of the right paper, slowly; the other always asks the same two things. */
function play(h: SimHost, think: boolean): CaseV2 {
  const w = h.w!, s = casesNow(w).open!; comb('before', look(h)); if (process.env.READ) { const v = look(h)!; console.log(`\n#### ${v.year} ${v.title} (${s.nature}, ${s.wrinkle})\n${v.brief}\n${v.notes.join('\n')}\n${s.lines.map((l) => `- ${l.t}`).join('\n')}\n${s.papers.map((p) => `* ${p.name}: ${p.text}`).join('\n')}\n? ${s.reasons.map((r) => r.key).join()}`); } press(h, 'in');
  for (let i = 0; i < 40 && s.stage === 'court'; i++) {
    const v = look(h)!; comb('court', v); say(!/"use"|"lie"/.test(JSON.stringify(v)), 'the page gives the game away');
    if (s.wrinkle === 'honest') { if (think) press(h, 'ask:mind'); else press(h, { k: 'lay', a: 0, b: s.papers.findIndex((p) => !p.gone) }); continue; }
    const key = s.round === 1 ? s.lie : 'new', use = s.round === 1 ? 'first' : 'second', line = s.lines.findIndex((l) => l.key === key), paper = s.papers.findIndex((p) => p.use === use && !p.gone); if (line < 0 || paper < 0) { say(false, `nothing to break the ${key} with`); break; }
    const doors = s.papers[paper].doors.filter((d) => !s.shut.includes(d)), spare = NATURES.get(s.nature).spare(s.papers[paper].doors.length);
    if (think) {
      const cost = (d: string) => NATURES.get(s.nature).frightens(d as never, s.pointed) + (s.wary.includes(d as never) ? 1 : 0), next = [...doors].sort((a, b) => cost(a) - cost(b))[0];
      if (doors.length > spare && s.left > 0) { press(h, s.fright + cost(next) >= s.nerve && s.left > doors.length ? 'ask:chat' : `ask:${next}`); continue; }
    } else { const q = ['time', 'mind'].find((d) => !s.shut.includes(d as never)); if (q && s.left > 0) { press(h, `ask:${q}`); continue; } }
    press(h, { k: 'lay', a: line, b: paper });
  }
  if (s.stage === 'why') { const v = look(h)!; comb('why', v); say(v.why!.opts.length === 3 || s.scene === 'v2_reckoning', `${v.why!.opts.length} reasons to choose from (${s.motive})`); press(h, think ? (s.jury >= 7 && s.id % 2 && s.scene !== 'v2_reckoning' ? 'why:none' : `why:${s.motive}`) : `why:${s.reasons[0].key}`); }
  comb('over', look(h)); if (process.env.READ) console.log(JSON.stringify(look(h)!.news)); say(s.stage === 'over' && !!s.news, 'it came to an end'); return s;
}
const tally = { think: [0, 0], habit: [0, 0] } as Record<string, number[]>;
for (const year of [1922, 1938, 1955, 1978, 2004]) {
  const h = decade(year), w = h.w!, c = ctxOf(w), rng = c.rng; let lone = 0;
  for (const o of Object.values(w.outfits)) if (o.id !== me(w).outfitId && o.id % 2) (o.grudges ??= {})[me(w).outfitId!] = 30;
  for (let i = 0; i < each; i++) {
    const x = casesNow(w), you = me(w), think = i % 2 === 0, da = prosecutor(w); if (!da) { say(false, 'nobody to prosecute'); break; } w.pending = [];
    if (!w.jobs?.length) w.jobs = [0, 1, 2, 3].map((n) => ({ id: 9e6 + n, def: 'furs', leader: you.id, crew: [], outfit: you.outfitId, hood: you.hood, source: 'own', offered: w.day - 60, expires: w.day, due: w.day - 40, done: true, result: 'busted', player: true, take: n % 2 * 400 }) as unknown as NonNullable<typeof w.jobs>[number]);
    const jobs = (w.jobs ?? []), folk = Object.values(w.people).filter((p) => isAlive(p) && p.outfitId === you.outfitId && p.id !== you.id && !isInside(w, p)), other = rng.pick(folk), kinds: MatterV2[] = [
      { key: 'pinch', who: you.id, job: rng.pick(jobs).id, years: rng.int(1, 6), crime: 'the furs job', hood: you.hood }, { key: 'friend', who: other.id, years: 2, crime: 'the payroll job', hood: other.hood },
      { key: 'client', who: rng.pick(Object.values(w.people).filter((p) => isAlive(p) && p.outfitId === null && w.day - p.born > 8000 && w.day - p.born < 25000 && p.houseId !== you.houseId)).id, years: 1, crime: 'the fur warehouse', hood: rng.int(0, w.hoods.length - 1), fee: 90, did: other.id },
      { key: 'bought', who: you.id, years: 3, crime: 'a juror who was paid', hood: you.hood }];
    const m = kinds[i % 9 === 8 ? 3 : i % 3], mark = m.key === 'bought'; if (mark) { const k = knowsOf(c, da.id); k.faced = 5; k.won = 3; k.first ??= w.day - 5000; keep(c, da.id, 'note', '“You fought well today.”', 'Note, 1922'); keep(c, da.id, 'slip', '“Fifty dollars.”', 'Receipt, 1925'); }
    if (i % 5 === 4) { const p = rng.pick(Object.values(w.people).filter((q) => isAlive(q) && q.outfitId === null && q.hood === you.hood)); remember(w, p.id, you.id, { kind: 'slight', act: 'v2_leant', w: 14 }); }
    x.docket = []; const d = list(c, m, { grade: rng.int(0, 2), self: m.key === 'client', scene: mark ? 'v2_reckoning' : 'v2_trial', days: 0 }), cast = director.office.fill(c, director.scene(d.scene)!, { docket: d.id }); if (!cast) { lone++; continue; }
    director.bring(c, d.scene, cast, true); const s = x.open; if (!s) { lone++; continue; }
    say(!!h.query({ q: 'summary' } as never) || true, ''); for (const k of [`nature ${s.nature}`, `paper ${s.paper}`, `turn ${s.turn}`, `motive ${s.motive}`, `wrinkle ${s.wrinkle}`, `clock ${s.f.clock}`]) count(k);
    const back = structuredClone(JSON.parse(JSON.stringify(s))) as CaseV2; say(JSON.stringify(back) === JSON.stringify(s), 'a case is plain JSON');
    if (s.wrinkle !== 'honest') { say(s.papers.length === 6, `${s.papers.length} papers`); say(s.papers.filter((p) => p.use === 'first').length === 1 && s.papers.filter((p) => p.use === 'second').length === 1, 'one paper for each story'); say(new Set(s.papers.map((p) => p.name)).size === 6, 'two papers with one name'); }
    // everybody in it exists, and makes sense where he is
    const man = (id?: number) => (id === undefined ? undefined : w.people[id]), wit = w.people[s.f.w], o = man(s.f.o), all = JSON.stringify([s.papers, s.lines, s.second, s.notes]);
    if (!mark) {
      for (const [what, q] of [['the accused', man(s.f.c)], ['the player', you], ['the prosecutor', man(s.f.da)]] as const) say(!related(w, wit, q), `the witness is family to ${what}`);
      if (['paid', 'licence', 'leant'].includes(s.motive ?? '')) say(!!o && !related(w, wit, o), `${s.motive}: it was somebody of the witness's own`);
      if (s.motive === 'affair') say(!!wedTo(w, o) && wedTo(w, o)!.id !== wit.id, 'an affair with nobody to stand up at the back');
      if (s.motive === 'other') say(!related(w, wit, man(s.f.b)), 'it was the witness\'s own family, and he didn\'t know them');
      if (s.f.k === undefined) say(!/know where your|Halifax/.test(all), 'a relative who isn\'t there'); else say(related(w, wit, man(s.f.k)), 'a relative who is no relation');
      { const alone = extras(w, { ...s.f, k: undefined }); say(alone.threat === 'you live' && /^They came to my house/.test(alone.visit), 'words for a witness with nobody'); }
      count(`kin ${s.f.k === undefined ? 'nobody' : kinLabel(w, wit, man(s.f.k)!)}`);
    }
    const inside = isInside(w, w.people[m.who]); play(h, think); const t = tally[think ? 'think' : 'habit']; t[0]++; if (s.won) t[1]++;
    if (!inside) say(isInside(w, w.people[m.who]) === !s.won, `${m.key}: ${s.won ? 'won' : 'lost'}, and ${isInside(w, w.people[m.who]) ? 'inside' : 'free'}`);
    if (mark && s.won) say(prosecutor(w)?.id !== da.id, 'the prosecutor is still there'); if (mark && s.won) { const seat = w.seats!.find((q) => q.kind === 'da')!; seat.holder = Object.values(w.people).find((p) => isAlive(p) && p.role === 'prosecutor' && p.id !== da.id)?.id ?? da.id; }
    press(h, 'home'); say(!casesNow(w).open, 'it is over when he goes home');
    for (const p of [you, w.people[m.who]]) { p.inside = undefined; p.prisonUntil = undefined; }
    w.day += 40; for (const dd of w.pending) { comb(`letter.${dd.kind}`, [dd.title, dd.text, dd.options.map((o) => [o.label, o.hint])]); } w.pending = [];
  }
  if (lone) say(lone < each / 10, `${year}: ${lone} of ${each} could not be cast`);
  // the way in: arrested on a job, answered, and heard on the day
  const x = casesNow(w), j = (w.jobs ?? [])[0]; x.docket = []; x.open = undefined; w.pending = []; w.player.auto = false; me(w).inside = undefined;
  const heard = director.callOut(c, { what: 'arrested', about: { who: me(w).id, job: j?.id ?? 0, years: 2 } }).length, l = w.pending.find((q) => q.kind === 'v2_picked_up'); say(heard === 1 && !!l, `${year}: picked up, and a letter comes`);
  if (l) { comb('letter.picked_up', [l.title, l.text, l.options.map((o) => [o.label, o.hint])]); h.command({ c: 'decide', id: l.id, key: 'court' } as never); say(x.docket.length === 1, `${year}: it is on the list (${w.pending.length} letters)`); }
  void P; void yearOf;
}
for (const [name, t] of [['nature', NATURES], ['paper', PAPERS], ['turn', TURNS], ['motive', MOTIVES], ['motive', HIS_OWN.all.slice(0, 1)], ['wrinkle', WRINKLES], ['clock', CLOCKS]] as const) for (const p of 'all' in t ? t.all : t) if (!seen[`${name} ${p.key}`]) { console.log(`  never seen: ${name} ${p.key}`); if (each >= 60) bad++; }
console.log(`somebody who thinks won ${tally.think[1]} of ${tally.think[0]}; somebody with a habit won ${tally.habit[1]} of ${tally.habit[0]}`);
console.log(Object.entries(seen).sort().map(([k, n]) => `${k} ${n}`).join(', '));
report(slips); void (0 as unknown as World);
console.log(bad ? `${bad} things wrong` : 'All good.'); process.exit(bad || slips.size ? 1 : 0);
