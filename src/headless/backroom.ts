// The Back Room, every lever once: builds a game, lets some years pass, then pulls each cheat by the screen's command
// and by the console, checks that each did what it says, that undo puts the world back, that ironman closes the room,
// and that the city still runs for a few years afterwards. Usage: npx tsx src/headless/backroom.ts [seed=4242]
import { SimHost } from '../sim/host';
import type { CheatCmd, CheatResult } from '../sim/cheats';
import { activeInformant } from '../sim/informants';
import { holdOf, seatsOf } from '../sim/seats';
import { members } from '../sim/outfits';
import { eraKey } from '../sim/era';
import { yearOf } from '../sim/calendar';
import { isAlive } from '../sim/world';
import { nm } from '../sim/text';
import type { World } from '../sim/types';
import { advanceDay } from '../sim/tick';
import { sentiment } from '../sim/street';
import { VENUE_KINDS } from '../sim/data/rackets';
import { age, houseMembers } from '../sim/world';

const seed = Number(process.argv[2] ?? 4242);
const h = new SimHost();
h.newGame({ seed });
const W = (): World => h.w!;
let failures = 0;
const check = (ok: boolean, what: string, detail = '') => {
  if (!ok) failures++;
  console.log(`  ${ok ? 'ok  ' : 'FAIL'} ${what}${detail ? `: ${detail}` : ''}`);
};
const msg = (r: unknown) => (r && typeof r === 'object' && 'msg' in r ? String((r as CheatResult).msg) : String(r));
const okOf = (r: unknown) => !!r && typeof r === 'object' && (r as CheatResult).ok !== false;
const cheat = (cmd: CheatCmd) => h.command({ c: 'cheat', cmd });
const say = (line: string) => h.command({ c: 'console', line });

/** Lets time pass with every letter answered by the house's own judgement. */
function pass(days: number) {
  const w = W();
  const auto = w.player.auto; w.player.auto = true;
  for (let i = 0; i < days; i++) advanceDay(h.c!);
  w.player.auto = auto;
  w.pending = [];
}

pass(365 * 8);
const w0 = W();
const me = () => W().people[W().player.charId];
console.log(`Back Room, seed ${seed}, ${yearOf(w0.day)}: playing ${nm(me())}${me().outfitId !== null ? ` of ${W().outfits[me().outfitId!].name}` : ''}`);
if (me().outfitId === null) {
  // the Back Room needs an outfit for most levers: put the player in the biggest one
  const big = Object.values(W().outfits).filter((o) => !o.dissolved).sort((a, b) => members(W(), b).length - members(W(), a).length)[0];
  me().outfitId = big.id; me().rank = 'soldier';
}
const oid = () => me().outfitId!;
const outfit = () => W().outfits[oid()];
const ours = () => members(W(), outfit()).filter((m) => m.id !== me().id && isAlive(m));

// ---------------------------------------------------------------- loyalty and informants
{
  const r = say('rats');
  check(okOf(r), 'rats', msg(r).split('\n')[0]);
  const mark = ours().find((m) => !activeInformant(W(), m.id) && !m.cheat?.unflippable);
  if (mark) {
    const name = `${mark.first} ${mark.last}`;
    const f = say(`flip "${name}"`);
    check(okOf(f) && !!activeInformant(W(), mark.id), `flip "${name}"`, msg(f));
    const ratsNow = msg(say('rats'));
    check(ratsNow.includes(mark.last), 'rats names the new informant');
    const u = say(`unflip "${name}"`);
    check(okOf(u) && !activeInformant(W(), mark.id), `unflip "${name}"`, msg(u));
    const fc = cheat({ op: 'flip', id: mark.id, on: true });
    check(okOf(fc) && !!activeInformant(W(), mark.id), 'flip by command');
    cheat({ op: 'flip', id: mark.id, on: false });
  } else check(false, 'flip', 'nobody of ours to flip');
  const un = say('unflippable');
  check(okOf(un) && ours().every((m) => m.cheat?.unflippable === true), 'unflippable', msg(un));
  say('unflippable off');
  check(ours().every((m) => !m.cheat?.unflippable), 'unflippable off');
}

// ---------------------------------------------------------------- money
{
  // adding money adds exactly that much, even to a stash that is in the red, and taking it away stops at nothing
  outfit().cash = -8000;
  const red = say('dirty 5000');
  check(okOf(red) && Math.round(outfit().cash) === -3000, 'dirty 5000 on a stash that owes 8000 leaves it owing 3000', msg(red));
  const leave = say('dirty -999999');
  check(okOf(leave) && Math.round(outfit().cash) === -3000, 'taking money away from a stash in the red leaves it alone', msg(leave));
  outfit().cash = 800;
  const gone = say('dirty -999999');
  check(okOf(gone) && Math.round(outfit().cash) === 0, 'and taking it all away from one in the black stops at nothing', msg(gone));
  outfit().cash = 800;
  const before = { cash: outfit().cash, clean: outfit().clean };
  const d = say('dirty 5000');
  check(okOf(d) && Math.round(outfit().cash - before.cash) === 5000, 'dirty 5000', msg(d));
  const cl = cheat({ op: 'cash', clean: 10000 });
  check(okOf(cl) && Math.round(outfit().clean - before.clean) === 10000, 'clean by command', msg(cl));
  const u = h.command({ c: 'undo' });
  check(u === true || okOf(u), 'undo');
  check(Math.round(outfit().clean - before.clean) === 0 && Math.round(outfit().cash - before.cash) === 5000, 'undo puts the clean money back, and keeps the dirty', `${Math.round(outfit().cash - before.cash)} / ${Math.round(outfit().clean - before.clean)}`);
  const debtor = Object.values(W().people).find((p) => isAlive(p) && p.outfitId === null && p.houseId !== me().houseId && (yearOf(W().day) - yearOf(p.born)) > 25);
  if (debtor) {
    const name = `${debtor.first} ${debtor.last}`;
    const o = say(`owe "${name}" large`);
    const fav = W().favours.find((f) => f.creditor === me().id && f.debtor === debtor.id && f.status === 'open' && f.size === 'large');
    check(okOf(o) && !!fav, `owe "${name}" large`, msg(o));
  }
}

{
  const db = say('debts');
  check(okOf(db) && !W().favours.some((f) => f.status === 'open' && f.debtorHouse === me().houseId), 'debts', msg(db));
  const po = say('police'); check(okOf(po) && !Object.keys(W().force?.sore ?? {}).length, 'police', msg(po));
  const pa = say('party'); check(okOf(pa), 'party', msg(pa));
  const fr = say('fronts');
  check(okOf(fr) && !W().venues.some((v) => v.owner === oid() && !v.front && VENUE_KINDS[v.kind]?.front), 'fronts', msg(fr));
  const c0 = outfit().clean;
  say('clean 100'); say('clean 200');
  h.command({ c: 'undo' }); h.command({ c: 'undo' });
  check(Math.round(outfit().clean) === Math.round(c0), 'two changes, two undos', `${Math.round(outfit().clean - c0)} left over`);
  const cash0 = outfit().cash, clean0 = outfit().clean;
  const k = h.command({ c: 'keep' });
  check(okOf(k) && !!h.query({ q: 'kept' }), 'keep this moment', msg(k));
  say('dirty 99999');
  pass(60);
  const rb = say('rollback');
  check(okOf(rb) && Math.round(outfit().cash) === Math.round(cash0), 'go back to it', msg(rb));
  const un = h.command({ c: 'undo' });
  check(okOf(un) && outfit().cash + outfit().clean - cash0 - clean0 > 90000, 'undo the going back', `${msg(un)} (${Math.round(outfit().cash + outfit().clean - cash0 - clean0)} more than before)`);
  h.command({ c: 'rollback' });
}

// ---------------------------------------------------------------- the heart, and the family
{
  const a = say('ambition chair');
  check(okOf(a) && me().ambition.kind === 'chair', 'ambition chair', msg(a));
  const f = say('fear god');
  check(okOf(f) && me().fear === 'god', 'fear god', msg(f));
  const kid = Object.values(W().people).find((p) => isAlive(p) && p.houseId !== me().houseId && age(W(), p) < 12 && W().houses[p.houseId]?.head !== p.id);
  if (kid) {
    const ad = cheat({ op: 'adopt', id: kid.id });
    const k2 = W().people[kid.id];
    check(okOf(ad) && k2.houseId === me().houseId && (k2.father === me().id || k2.mother === me().id) && me().children.includes(kid.id) && houseMembers(W(), me().houseId).some((m) => m.id === kid.id), `adopt ${nm(kid)}`, msg(ad));
  } else check(false, 'adopt', 'no child to adopt');
  const old = Object.values(W().people).find((p) => isAlive(p) && p.houseId !== me().houseId && age(W(), p) > age(W(), me()));
  if (old) check(!okOf(cheat({ op: 'adopt', id: old.id })), 'nobody adopts someone older');
  for (const kind of ['insulted', 'favour_asked', 'family', 'peace_offered', 'warned_of_plot', 'plot_found']) {
    const n0 = W().pending.length + W().chronicle.length;
    const ev = cheat({ op: 'event', kind });
    check(okOf(ev) && (kind === 'favour_asked' || kind === 'family' || W().pending.length + W().chronicle.length > n0), `make something happen: ${kind}`, msg(ev));
  }
  W().pending = [];
}

// ---------------------------------------------------------------- turf
{
  const hood = W().hoods.find((x) => W().venues.some((v) => v.hood === x.id && v.owner !== oid()))!;
  const t = say(`take "${hood.name}"`);
  const left = W().venues.filter((v) => v.hood === hood.id && v.owner !== oid() && !(v.closedUntil && v.closedUntil > W().day));
  check(okOf(t) && left.length === 0, `take "${hood.name}"`, msg(t));
  const other = W().hoods.find((x) => x.id !== hood.id && sentiment(W(), x.id, oid()).respect < 50) ?? hood;
  const r0 = sentiment(W(), other.id, oid()).respect;
  const s = cheat({ op: 'sentiment', hood: other.id, respect: 40, fear: 10 });
  const r1 = sentiment(W(), other.id, oid()).respect;
  check(okOf(s) && r1 > r0, `win the heart of ${other.name}`, `respect ${Math.round(r0)} to ${Math.round(r1)}`);
  const rival = Object.values(W().outfits).find((o) => !o.dissolved && o.id !== oid());
  if (rival) {
    const g = say(`give "${hood.name}" to "${rival.name.replace(/^the /, '')}"`);
    const notTheirs = W().venues.filter((v) => v.hood === hood.id && v.owner !== rival.id && !(v.closedUntil && v.closedUntil > W().day));
    check(okOf(g) && notTheirs.length === 0, `give "${hood.name}" to ${rival.name}`, msg(g));
  }
}

// ---------------------------------------------------------------- seats
{
  const seats = seatsOf(W()).filter((s) => s.holder !== undefined);
  const one = seats.find((s) => holdOf(W(), s, oid()) !== 'owned');
  if (one) {
    const o = cheat({ op: 'ownSeat', seat: one.id });
    check(okOf(o) && holdOf(W(), one, oid()) === 'owned', `own "${one.title}"`, msg(o));
  }
  const all = say('own all');
  const notOwned = seatsOf(W()).filter((s) => s.holder !== undefined && holdOf(W(), s, oid()) !== 'owned');
  check(okOf(all) && notOwned.length === 0, 'own all', `${msg(all)}${notOwned.length ? `; not owned: ${notOwned.map((s) => s.title).join(', ')}` : ''}`);
  const seat = seatsOf(W()).find((s) => s.holder !== undefined && s.weight >= 2) ?? seatsOf(W())[0];
  const cand = Object.values(W().people).find((p) => isAlive(p) && p.outfitId === null && !seatsOf(W()).some((s) => s.holder === p.id) && (yearOf(W().day) - yearOf(p.born)) > 35);
  if (cand) {
    const name = `${cand.first} ${cand.last}`;
    const a = say(`appoint "${name}" as "${seat.title}"`);
    check(okOf(a) && seat.holder === cand.id, `appoint "${name}" as "${seat.title}"`, msg(a));
  }
  const r = say('rig');
  const open = (W().elections ?? []).filter((e) => e.winner === -1);
  check(okOf(r) && open.every((e) => e.fixed !== undefined), 'rig', msg(r));
  if (open.length) {
    const watch = open.map((e) => ({ e, fixed: e.fixed! }));
    pass(365 * 2);
    const done = watch.filter((x) => x.e.winner !== -1);
    const won = done.filter((x) => x.e.winner === x.fixed);
    check(done.length === 0 || won.length === done.length, 'rigged elections go the right way', `${won.length} of ${done.length} decided`);
  }
  // the player in a seat: an odd thing to do, but the Back Room allows it and the city must survive it
  const mayor = seatsOf(W()).find((s) => s.weight >= 3) ?? seatsOf(W())[0];
  const ps = cheat({ op: 'seat', seat: mayor.id, id: me().id });
  check(okOf(ps) && mayor.holder === me().id, `put yourself in "${mayor.title}"`, msg(ps));
}

// ---------------------------------------------------------------- the law
{
  const hz = say('heat 0');
  check(okOf(hz) && me().heat === 0 && outfit().heat === 0, 'heat 0', msg(hz));
  cheat({ op: 'crackdown', level: 'city' });
  const dr = say('drop');
  const openCases = (W().cases ?? []).filter((x) => x.phase !== 'closed' && (x.outfit === oid() || x.targets.includes(me().id)));
  check(okOf(dr) && openCases.length === 0, 'drop every case', msg(dr));
  const aq = say('acquit');
  check(okOf(aq), 'acquit', msg(aq));
  const inside = Object.values(W().people).find((p) => isAlive(p) && p.inside && !p.inside.pretrial);
  if (inside) {
    const name = `${inside.first} ${inside.last}`;
    const rl = say(`release "${name}"`);
    check(okOf(rl) && !W().people[inside.id].inside, `release "${name}"`, msg(rl));
  }
  const rm = cheat({ op: 'release' });
  check(okOf(rm) && !me().inside, 'pardon me', msg(rm));
}

// ---------------------------------------------------------------- the world
{
  const why = say('why');
  const text = msg(why);
  const live = Object.values(W().outfits).filter((o) => !o.dissolved);
  check(okOf(why) && text.split('\n').length >= 4 && live.slice(0, 3).every((o) => text.toLowerCase().includes(o.name.toLowerCase())), 'why', `${text.split('\n').length} lines`);
  const before = eraKey(W());
  const next = before === 'dry' ? 'boom' : before === 'boom' ? 'cold' : 'bad';
  const t0 = Date.now();
  const e = say(`era ${next}`);
  check(okOf(e) && eraKey(W()) === next, `era ${next}`, `${msg(e)} (${((Date.now() - t0) / 1000).toFixed(1)}s)`);
  // an election is called sooner or later: rig it and watch the count
  let open = (W().elections ?? []).filter((x) => x.winner === -1);
  for (let i = 0; i < 48 && !open.length; i++) { pass(30); open = (W().elections ?? []).filter((x) => x.winner === -1); }
  if (open.length) {
    const rg = say('rig');
    const watch = open.map((x) => ({ x, fixed: x.fixed }));
    check(okOf(rg) && watch.every((y) => y.fixed !== undefined), 'rig an election that has been called', msg(rg));
    for (let i = 0; i < 36 && watch.some((y) => y.x.winner === -1); i++) pass(30);
    const done = watch.filter((y) => y.x.winner !== -1);
    check(done.length > 0 && done.every((y) => y.x.winner === y.fixed), 'the count goes the way it was fixed', `${done.filter((y) => y.x.winner === y.fixed).length} of ${done.length}`);
  } else check(false, 'rig', 'no election was called in four years');
  const onTrial = () => (W().cases ?? []).flatMap((x) => (x.phase === 'indicted' ? (x.defendants ?? []).filter((d) => !d.verdict && isAlive(W().people[d.id]) && !W().people[d.id].fugitive && !d.cooperating).map((d) => d.id) : []));
  let ids = onTrial();
  for (let i = 0; i < 36 && ids.length < 2; i++) { pass(30); ids = onTrial(); }
  if (ids.length) {
    const p = W().people[ids[0]];
    const cv = say(`convict "${p.first} ${p.last}"`);
    const conv = /guilty/.test(msg(cv)) ? cv : cheat({ op: 'verdict', id: p.id, guilty: true });
    check(okOf(conv) && !!W().people[p.id].inside, `convict ${nm(p)}`, msg(conv));
    const q = ids[1] !== undefined ? W().people[ids[1]] : undefined;
    if (q && onTrial().includes(q.id)) {
      const aq = cheat({ op: 'verdict', id: q.id, guilty: false });
      check(okOf(aq) && /acquitted/.test(msg(aq)), `acquit ${nm(q)}`, msg(aq));
    }
  } else console.log(`  --   a verdict: nobody went to trial in three years, so there was no verdict to fix (cases by phase: ${JSON.stringify((W().cases ?? []).reduce((a: Record<string, number>, x) => { a[x.phase] = (a[x.phase] ?? 0) + 1; return a; }, {}))})`);
  const back = cheat({ op: 'era', key: 'dry' });
  check(!okOf(back), 'no jumping backwards', msg(back));
  const help = say('help');
  check(msg(help).split('\n').length >= 15, 'help lists the verbs');
  const bad = say('frobnicate');
  check(!okOf(bad), 'an unknown verb is refused', msg(bad));
}

// ---------------------------------------------------------------- the presets, then the city has to go on
for (const p of ['legend', 'patriarch', 'untouchable', 'owns', 'feared', 'beloved']) {
  const r = say(p);
  check(okOf(r), p, msg(r));
}
{
  const t0 = Date.now();
  let err = '';
  try { pass(365 * 3); } catch (e) { err = String((e as Error).stack ?? e); }
  check(!err, 'three more years after all of it', err || `${yearOf(W().day)}, ${((Date.now() - t0) / 1000).toFixed(1)}s`);
  for (const q of ['dossier', 'house', 'city', 'map', 'family', 'ledger', 'seats', 'law', 'war', 'otherside', 'work'] as const) {
    try { h.query({ q, id: me().id } as never); } catch (e) { check(false, `query ${q} after the Back Room`, String(e)); }
  }
}

// ---------------------------------------------------------------- ironman closes the room
{
  h.command({ c: 'ironman' });
  const r = say('money 5000');
  check(!okOf(r), 'ironman: the Back Room is closed', msg(r));
}

console.log(failures ? `\n${failures} failed` : '\nThe Back Room: every lever works.');
process.exit(failures ? 1 : 0);
