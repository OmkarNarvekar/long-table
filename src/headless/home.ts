// At home, with the crew, and between families: what the dossier offers besides "pull a job". Checks who is offered what,
// that each thing costs and pays what it says, that it cannot be ground out, and that every scene reads cleanly.
// Usage: npx tsx src/headless/home.ts [seed=4242]
import { newWorld } from '../sim/gen';
import { age, closeKin, ctxOf, ensureIndex, feel, houseMembers, isAlive, isInside, P, recompute, rel, remember } from '../sim/world';
import { dateOf, dayOf, yearOf } from '../sim/calendar';
import { advanceDay } from '../sim/tick';
import { performAction, playerActions } from '../sim/player';
import { members } from '../sim/outfits';
import { wire } from '../sim/wire';
import { JOB } from '../sim/data/jobs';
import { willCome } from '../sim/jobs';
import { memoryLine, nm } from '../sim/text';
import { addSecret, revealSecret } from '../sim/acts';
import { resolveDecision } from '../sim/events';
import type { Person, World } from '../sim/types';
import type { ActionView } from '../sim/viewtypes';

const seed = Number(process.argv[2] ?? 4242);
wire();
let failures = 0;
const say = (ok: boolean, what: string, detail = '') => {
  console.log(`${ok ? '  ok  ' : '  FAIL'} ${what}${detail ? ` (${detail})` : ''}`);
  if (!ok) failures++;
};

const w: World = newWorld({ seed });
const c = ctxOf(w);
w.player.auto = true;
for (let i = 0; i < 150; i++) advanceDay(c);
w.player.auto = false;
const pl = w.people[w.player.charId];
pl.wealth = 50000;
const start = w.day;

// ---------------------------------------------------------------- helpers

const acts = (t: Person): ActionView[] => playerActions(w, pl, t);
const verb = (t: Person, key: string) => acts(t).find((a) => a.key === key);
const opt = (t: Person, key: string, o: string) => verb(t, key)?.opts?.find((x) => x.key === o);
const clean = () => { w.player.ap = 6; (w.player as { recent?: unknown }).recent = {}; };
const BAD = /undefined|NaN|\[object|\s—\s|—|\s{2,}|\$-|\bnull\b/;
const costOf = (stat?: string) => { const m = /\$([\d,]+)/.exec(stat ?? ''); return m ? Number(m[1].replace(/,/g, '')) : 0; };
const hoursOf = (stat?: string) => { const m = /^(\d+)h/.exec(stat ?? ''); return m ? Number(m[1]) : 0; };
const homeOf = (t: Person) => acts(t).filter((a) => a.group === 'home');
const crewOf = (t: Person) => acts(t).filter((a) => a.group === 'crew');
const texts: string[] = [];
const aged = (t: Person, years: number) => { t.born = w.day - Math.round(years * 365.25) - 3; };
const setDate = (m: number, d: number) => { w.day = dayOf(yearOf(w.day), m, d); };
const gain = (t: Person) => { const f = feel(w, t.id, pl.id); return f.affection + f.trust; };

/** Do one thing with a clean slate; returns what it did to the purse, the hours and the man's feelings. */
function run(t: Person, key: string, o: string) {
  clean();
  rel(w, t.id, pl.id); rel(w, pl.id, t.id);
  const a = opt(t, key, o);
  const before = { money: pl.wealth, hours: w.player.ap ?? 0, g: gain(t) };
  const r = performAction(c, key, t.id, o);
  texts.push(r.text);
  return { a, r, spent: before.money - pl.wealth, hours: before.hours - (w.player.ap ?? 0), d: gain(t) - before.g };
}

// ---------------------------------------------------------------- the household

const kin = [...new Set([...closeKin(w, pl), ...houseMembers(w, pl.houseId)])].filter((k) => k.id !== pl.id && isAlive(k) && !isInside(w, k));
const adults = kin.filter((k) => age(w, k) >= 16);
console.log(`${kin.length} in the household: ${kin.map((k) => `${k.first} ${age(w, k)}`).join(', ')}`);
clean();
const union = new Set<string>();
let thin = 0;
for (const k of adults) { const h = homeOf(k); for (const a of h) union.add(a.key); if (h.length < 2) thin++; }
console.log(`  at home, offered somewhere: ${[...union].join(', ') || 'nothing'}`);
say(adults.length >= 2 && thin === 0, 'every grown relative has at least two kinds of time at home on offer', `${thin} of ${adults.length} have fewer`);
say(union.size >= 4, 'there is real variety at home: four kinds of thing or more', `${union.size}`);

const stranger = [...ensureIndex(w).full].map((id) => w.people[id]).find((p) => isAlive(p) && p.houseId !== pl.houseId && !closeKin(w, pl).includes(p) && age(w, p) >= 30 && p.outfitId === null);
say(!!stranger && homeOf(stranger!).length === 0, 'a stranger is not offered a Sunday at home', stranger ? `${stranger.first}: ${homeOf(stranger).map((a) => a.key).join(',')}` : 'no stranger');

// coffee at the kitchen table
const mate = adults[0];
let sumD = 0, n = 0, lastRun: ReturnType<typeof run> | undefined;
for (let i = 0; i < 8; i++) { const r = run(mate, 'athome', 'kitchen'); lastRun = r; if (r.r.ok) { sumD += r.d; n++; } w.day += 31; }
say(n >= 6 && sumD / Math.max(1, n) > 0, 'coffee at the kitchen table works, and warms the relationship on average', `${n} of 8 ran, mean +${(sumD / Math.max(1, n)).toFixed(1)}`);
say(!!lastRun?.a && lastRun.hours === Math.max(1, hoursOf(lastRun.a.stat)), 'and takes the hours it says', `says ${lastRun?.a?.stat}, took ${lastRun?.hours}h`);

// the same coffee, every day, is worth less each time
{
  (w.player as { recent?: unknown }).recent = {};
  rel(w, mate.id, pl.id);
  const per: number[] = [];
  for (let i = 0; i < 5; i++) { w.day += 1; w.player.ap = 6; const before = gain(mate); performAction(c, 'athome', mate.id, 'kitchen'); per.push(gain(mate) - before); }
  say(per[0] > 0 && per[4] < per[0] * 0.5, 'the same coffee five days running is worth less each time', per.map((v) => v.toFixed(1)).join(', '));
  (w.player as { recent?: unknown }).recent = {};
}

// the old stories belong to the old
const elder = adults.find((k) => k !== mate) ?? mate;
const keepAge = elder.born;
aged(elder, 72);
say(!!opt(elder, 'athome', 'stories'), 'a man of seventy-two is asked for the old stories');
aged(elder, 30);
say(!opt(elder, 'athome', 'stories'), 'a man of thirty is not');
elder.born = keepAge;

// a child is put to bed; a wife is stayed in with
const kid = kin.find((k) => age(w, k) < 13) ?? (() => { const k = kin[kin.length - 1]; k.born = w.day - Math.round(6 * 365.25); return k; })();
say(!!opt(kid, 'athome', 'bedtime') && !opt(kid, 'athome', 'kitchen'), 'a child of six is put to bed, not given coffee', `${kid.first} ${age(w, kid)}`);
const bedtime = run(kid, 'athome', 'bedtime');
say(bedtime.r.ok && bedtime.d >= 0, 'bedtime works', bedtime.r.text.slice(0, 60));

const wife = Object.values(w.people).find((p) => isAlive(p) && p.sex !== pl.sex && age(w, p) >= 20 && age(w, p) <= 40 && p.spouse === undefined && p.houseId !== pl.houseId)!;
const oldSpouse = { s: pl.spouse, ws: wife.spouse, wh: wife.houseId };
rel(w, wife.id, pl.id); rel(w, pl.id, wife.id);
pl.spouse = wife.id; wife.spouse = pl.id; wife.houseId = pl.houseId;
say(!!opt(wife, 'athome', 'stayin'), 'a spouse can be stayed in with');
const stay = run(wife, 'athome', 'stayin');
say(stay.r.ok && stay.d > 0, 'and it brings you closer', `+${stay.d.toFixed(1)}`);
pl.spouse = oldSpouse.s; wife.spouse = oldSpouse.ws; wife.houseId = oldSpouse.wh;

// days out follow the seasons
setDate(0, 14);
say(!opt(mate, 'daysout', 'shore'), 'nobody goes to the shore in January');
setDate(6, 14);
const shore = opt(mate, 'daysout', 'shore');
say(!!shore, 'in July the shore is on offer');
if (shore) {
  const before = houseMembers(w, pl.houseId).filter((m) => m.id !== mate.id && m.id !== pl.id && age(w, m) >= 4 && isAlive(m)).map((m) => [m, gain(m)] as const);
  const r = run(mate, 'daysout', 'shore');
  say(r.r.ok && r.spent === costOf(shore.stat) && r.spent > 0, 'a day at the shore costs what it says', `says ${shore.stat}, spent ${r.spent}`);
  const warmer = before.filter(([m, g]) => gain(m) > g).length;
  say(before.length === 0 || warmer >= 1, 'and the whole house is warmer for it, not only the one you asked', `${warmer} of ${before.length}`);
}
setDate(11, 20);
say(!!opt(mate, 'provide', 'present'), 'at Christmas there are presents to give');
setDate(5, 10);
say(!opt(mate, 'provide', 'present'), 'and in June there are not');

// providing is a way to spend money, and means something when it is needed
mate.wealth = 5000;
say(!opt(mate, 'provide', 'rent'), 'nobody is paid the rent who can pay it');
mate.wealth = 0;
const rent = opt(mate, 'provide', 'rent');
say(!!rent, 'a relative with nothing is offered the rent');
if (rent) { const r = run(mate, 'provide', 'rent'); say(r.r.ok && r.spent === costOf(rent.stat) && r.spent >= 100, 'the rent is paid out of your pocket, exactly', `says ${rent.stat}, spent ${r.spent}`); }

// lessons: a skill can be learned from someone better, not ground out
const teacher = adults[0];
const SK = ['nerve', 'cunning', 'acumen', 'presence', 'discretion'] as const;
const sk = 'cunning';
teacher.skills[sk] = 16; pl.skills[sk] = 5;
(w.player as { taught?: Record<string, number> }).taught = {};
const lesson = opt(teacher, 'lessons', sk);
say(!!lesson, 'a man of sixteen cunning will teach a man of five');
let learned = 0, tries = 0;
for (; tries < 14 && !learned; tries++) { const before = pl.skills[sk]; run(teacher, 'lessons', sk); learned = pl.skills[sk] - before; w.day += 9; }
say(learned === 1, 'a lesson that takes teaches exactly one point', `+${learned} after ${tries} tries`);
w.player.ap = 6; w.day += 1;
const again = opt(teacher, 'lessons', sk);
say(!again || !again.enabled, 'he will not teach the same thing again for months', again ? (again.reason ?? 'on offer') : 'not offered');
w.day += 130; w.player.ap = 6;
const later = opt(teacher, 'lessons', sk);
say(!!later && later.enabled, 'after four months he will');
(w.player.taught ??= {})['*'] = 6;
const capped = opt(teacher, 'lessons', sk);
say(!capped || !capped.enabled, 'six lessons in a lifetime is as much as a man can take from others', capped ? (capped.reason ?? 'on offer') : 'not offered');
w.player.taught = {};
for (const k of SK) { teacher.skills[k] = 8; pl.skills[k] = 8; }
say(SK.every((k) => !opt(teacher, 'lessons', k)), 'nobody teaches what they do not know better');

// birthdays
const bd = adults[0];
bd.born = dayOf(yearOf(w.day) - 50, dateOf(w.day).m, dateOf(w.day).d);
w.day = dayOf(yearOf(w.day), dateOf(w.day).m, dateOf(w.day).d);
say(!!opt(bd, 'birthday', 'card'), 'on the day itself, a birthday is there to be remembered');
// a relative who already thinks the world of you has no room to think better: start from a plain regard
{ const r = rel(w, bd.id, pl.id); r.mems = []; recompute(r); }
const bday = run(bd, 'birthday', 'card');
say(bday.r.ok && bday.d > 0, 'remembering it brings you closer', `+${bday.d.toFixed(1)}`);
w.day += 1; clean();
const second = opt(bd, 'birthday', 'card');
say(!second || !second.enabled, 'once is enough: it cannot be remembered twice in a year', second ? (second.reason ?? 'on offer') : 'not offered');
w.day += 100; clean();
say(!opt(bd, 'birthday', 'card'), 'and a hundred days later it is not their birthday');
const party = (() => { bd.born = dayOf(yearOf(w.day) - 50, dateOf(w.day).m, dateOf(w.day).d); w.player.taught = w.player.taught ?? {}; return opt(bd, 'birthday', 'party'); })();
say(!!party && costOf(party.stat) > costOf(opt(bd, 'birthday', 'card')?.stat), 'there is a party to throw, and it costs more than a card');

// knocking heads together
const [ka, kb] = adults;
if (ka && kb && ka !== kb) {
  remember(w, ka.id, kb.id, { kind: 'wound', act: 'insulted', w: 60 });
  const knock = opt(ka, 'knock', 'sitdown');
  say(!!knock, 'when two of the family are not speaking, you can knock their heads together', `${ka.first} and ${kb.first}`);
  const kk = run(ka, 'knock', 'sitdown');
  say(kk.r.ok && kk.hours >= 1, 'and it takes an evening of your time', kk.r.text.slice(0, 60));
} else say(false, 'two adults in the household to quarrel');

// ---------------------------------------------------------------- the crew

console.log('');
const o = pl.outfitId !== null ? w.outfits[pl.outfitId] : undefined;
const RANKS = ['none', 'associate', 'soldier', 'capo', 'consigliere', 'underboss', 'boss'];
const crew = o ? members(w, o).filter((m) => m.id !== pl.id && isAlive(m) && !isInside(w, m) && !kin.includes(m) && age(w, m) >= 18) : [];
const peers = crew.filter((m) => RANKS.indexOf(m.rank) <= RANKS.indexOf(pl.rank));
const seniors = crew.filter((m) => RANKS.indexOf(m.rank) > RANKS.indexOf(pl.rank));
console.log(`${crew.length} in the outfit: ${peers.length} peers or juniors, ${seniors.length} above you`);
const crewUnion = new Set<string>();
let thinCrew = 0;
for (const m of crew) { const h = crewOf(m); for (const a of h) crewUnion.add(a.key); if (h.length < 2) thinCrew++; }
console.log(`  with the crew, offered somewhere: ${[...crewUnion].join(', ') || 'nothing'}`);
say(crew.length >= 10 && thinCrew <= crew.length * 0.1, 'nearly every man in the outfit has at least two kinds of dealing on offer', `${thinCrew} of ${crew.length} have fewer`);
say(crewUnion.size >= 5, 'there is variety in the crew: five kinds or more', `${crewUnion.size}`);
// a relative can be taught a trade, or teach one; nothing else that belongs to the crew is for the family
const TRADE_TALK = ['teachtrade', 'asktrade', 'schooltrade'];
say(!!stranger && crewOf(stranger).length === 0 && !!mate && crewOf(mate).every((a) => TRADE_TALK.includes(a.key)), 'outsiders and your own family are not the crew', '');

const pal = peers.find((m) => !!opt(m, 'runwith', 'ask')) ?? peers[0];
const boss = seniors.find((m) => m.rank === 'boss') ?? seniors[0];
say(!!boss && !opt(boss, 'runwith', 'ask'), 'you do not ask a boss to run with you', boss ? `${boss.rank}` : 'no senior');
say(!!pal && !!opt(pal, 'runwith', 'ask'), 'a peer can be asked to run with you', pal ? `${pal.first} ${pal.rank}` : 'no peer');
const def = JOB.collect ?? Object.values(JOB)[0];
if (pal) {
  w.player.guys = [];
  const base = willCome(w, pl, pal, def, 'even').will;
  let joined = false, tries2 = 0;
  for (; tries2 < 16 && !joined; tries2++) { run(pal, 'runwith', 'ask'); joined = (w.player.guys ?? []).includes(pal.id); w.day += 9; }
  say(joined, 'he agrees, in the end', `${tries2} asks`);
  if (joined) {
    const now = willCome(w, pl, pal, def, 'even');
    say(now.will - base >= 15, 'and he is more willing to come on a job after', `${base} to ${now.will}: ${now.why}`);
    say(/runs with you/.test(now.why), 'and the reason given is that he runs with you', now.why);
    const rel1 = opt(pal, 'runwith', 'release');
    say(!!rel1, 'and he can be let go');
    const rr = run(pal, 'runwith', 'release');
    say(rr.r.ok && !(w.player.guys ?? []).includes(pal.id), 'letting him go takes him off the list');
  }
  w.player.guys = peers.slice(0, 6).map((m) => m.id);
  const seventh = peers.find((m) => !w.player.guys!.includes(m.id) && !!acts(m).find((a) => a.key === 'runwith'));
  const blocked = seventh ? opt(seventh, 'runwith', 'ask') : undefined;
  say(!seventh || !blocked || !blocked.enabled, 'six is as many as a man can run with', seventh ? (blocked ? (blocked.reason ?? 'on offer') : 'not offered') : 'no seventh');
  w.player.guys = [];
}

// standing a round, and a word for a man
const rnd = peers[0];
const round = rnd ? opt(rnd, 'club', 'round') : undefined;
say(!!round, 'you can stand a round for the table');
if (rnd && round) { const r = run(rnd, 'club', 'round'); say(r.r.ok && r.spent === costOf(round.stat) && r.spent > 0, 'and it costs what it says', `says ${round.stat}, spent ${r.spent}`); }

const keepStanding = pl.standing;
pl.standing = 40;
const vouchable = peers.filter((m) => !!opt(m, 'vouch', 'table'));
say(vouchable.length >= 3, 'a man with a name can put in a word for most of the men below him', `${vouchable.length} of ${peers.length}`);
const vouchFor = peers.find((m) => m.standing <= 38 && !!opt(m, 'vouch', 'capo'));
say(!!vouchFor, 'and one of them has a capo to say it to');
if (vouchFor) {
  const s0 = vouchFor.standing;
  const r = run(vouchFor, 'vouch', 'capo');
  say(r.r.ok && vouchFor.standing > s0 && vouchFor.standing < pl.standing, 'it raises him, but never to your own level', `${s0} to ${vouchFor.standing} (you are ${pl.standing})`);
  w.day += 5; clean();
  const v2 = opt(vouchFor, 'vouch', 'capo');
  say(!v2 || !v2.enabled, 'and cannot be spent on the same man again for months', v2 ? (v2.reason ?? 'on offer') : 'not offered');
}
pl.standing = keepStanding;
const high = crew.find((m) => m.standing >= pl.standing && RANKS.indexOf(m.rank) <= RANKS.indexOf(pl.rank));
say(!high || !opt(high, 'vouch', 'capo'), 'nobody vouches for a man who stands as high as he does', high ? `${high.first} ${high.standing} vs ${pl.standing}` : 'no such man');
const boss1 = seniors[0];
say(!!boss1 && !!opt(boss1, 'errand', 'carry'), 'a man above you can be made use of: an errand carried for him');
if (boss1) {
  const first1 = run(boss1, 'errand', 'carry');
  say(first1.r.ok, 'an errand is run', first1.r.text.slice(0, 50));
  w.day += 2;
  const again1 = opt(boss1, 'errand', 'carry');
  say(!again1 || !again1.enabled, 'but the same man has nothing else for you for ten days', again1 ? (again1.reason ?? 'on offer') : 'not offered');
  w.day += 10;
  const later1 = opt(boss1, 'errand', 'carry');
  say(!!later1 && later1.enabled, 'after that he may');
  // an errand is not a wage: a dozen of them across a dozen days pay a few tips, not a living
  const m0 = pl.wealth;
  let done = 0, fumbled = 0, locked = 0;
  const dozen = seniors.slice(1, 13);
  for (const m of dozen) {
    const r = run(m, 'errand', 'carry');
    if (r.r.ok) done++;
    if (/forty minutes late/.test(r.r.text)) fumbled++;
    w.day += 1;
    // whether it went well or not, the same man has nothing else for you the next day
    const again = opt(m, 'errand', 'carry');
    if (!again || !again.enabled) locked++;
  }
  say(done >= 6 && pl.wealth - m0 <= 3 * 25, 'a dozen errands pay a few tips, not a wage', `${done} run, +$${pl.wealth - m0}`);
  say(fumbled >= 1, 'and some of them go wrong', `${fumbled} of ${dozen.length} fumbled`);
  say(locked === dozen.length, 'a man who watched you fumble one has nothing else for you the next day either', `${locked} of ${dozen.length} are shut for now`);
}

// teaching a junior
const pupil = peers.find((m) => !!m);
if (pupil) {
  pl.skills.nerve = 15; pupil.skills.nerve = 6;
  w.player.taught = {};
  const t1 = opt(pupil, 'ropes', 'nerve');
  say(!!t1, 'a man of fifteen nerve can show a man of six the ropes');
  let got = 0, k = 0;
  for (; k < 14 && !got; k++) { const b = pupil.skills.nerve; run(pupil, 'ropes', 'nerve'); got = pupil.skills.nerve - b; w.day += 9; }
  say(got === 1, 'the lesson gives him one point', `+${got} after ${k}`);
  w.player.ap = 6; w.day += 1;
  const again2 = opt(pupil, 'ropes', 'nerve');
  say(!again2 || !again2.enabled, 'and not again for months', again2 ? (again2.reason ?? 'on offer') : 'not offered');
  pupil.skills.nerve = 14;
  say(!opt(pupil, 'ropes', 'nerve'), 'nobody is taught up to your own level');
}

// an alibi is for a man who is hot
const hot = peers.find((m) => m !== pupil) ?? peers[0];
if (hot) {
  hot.heat = 0;
  say(!opt(hot, 'cover', 'alibi'), 'a man with no heat has no need of an alibi');
  hot.heat = 40;
  say(!!opt(hot, 'cover', 'alibi'), 'a man with heat does');
  let cooled = 0;
  for (let i = 0; i < 10 && !cooled; i++) { hot.heat = 40; run(hot, 'cover', 'alibi'); cooled = hot.heat < 40 ? 1 : 0; w.day += 9; }
  say(cooled === 1, 'covering for him takes the heat off him');
}

// ---------------------------------------------------------------- between the families

console.log('');
const rivalHouse = (t: Person) => houseMembers(w, t.houseId).some((m) => m.outfitId !== null && m.outfitId !== pl.outfitId);
const cands = Object.values(w.people).filter((t) => isAlive(t) && t.sex !== pl.sex && t.houseId !== pl.houseId && age(w, t) >= 17 && age(w, t) <= 38 && t.spouse === undefined && t.outfitId === null && rivalHouse(t));
console.log(`${cands.length} unmarried people in rival families`);
pl.spouse = undefined;
const girl = cands.find((t) => !!opt(t, 'court', 'openly'));
say(!!girl, 'a rival\'s daughter can be courted', girl ? `${nm(girl)}, ${age(w, girl)}` : 'none offered');
const childRival = Object.values(w.people).find((t) => isAlive(t) && age(w, t) < 15 && t.houseId !== pl.houseId && rivalHouse(t));
say(!childRival || !verb(childRival, 'court'), 'a child is not courted');
const own = crew.find((m) => m.sex !== pl.sex && age(w, m) >= 17 && age(w, m) <= 38);
say(!own || !verb(own, 'court'), 'and neither is a woman of your own outfit');
if (girl) {
  const open = run(girl, 'court', 'openly');
  say(open.r.ok && open.d > 0 && open.spent > 0, 'courting openly costs money and brings her closer', `spent ${open.spent}, +${open.d.toFixed(1)}`);
  const father = girl.father !== undefined ? w.people[girl.father] : undefined;
  if (father && isAlive(father)) say(rel(w, father.id, pl.id).mems.some((m) => m.act === 'courted_properly' || m.act === 'unwelcome_suit'), 'her father has an opinion of it, one way or the other');
  w.day += 12;
  let sec = run(girl, 'court', 'secretly');
  let mine = pl.secrets.find((s) => s.kind === 'romance' && s.about === girl.id);
  for (let i = 0; i < 10 && !mine; i++) { w.day += 7; sec = run(girl, 'court', 'secretly'); mine = pl.secrets.find((s) => s.kind === 'romance' && s.about === girl.id); }
  const hers = girl.secrets.find((s) => s.kind === 'romance' && s.about === pl.id);
  say(sec.r.ok && !!mine && !!hers, 'seeing her in secret gives each of you a secret about the other', sec.r.text.slice(0, 50));
  if (mine) {
    const pre = w.pending.length;
    revealSecret(c, pl, mine, undefined, true);
    const angry = [...houseMembers(w, girl.houseId)].filter((m) => m.sex === 'm' && age(w, m) >= 16 && feel(w, m.id, pl.id).affection < 0 && rel(w, m.id, pl.id).mems.some((x) => x.act === 'courted_my_daughter')).length;
    say(angry >= 1, 'when it comes out, the men of her house take it personally', `${angry} men`);
    say(w.pending.length > pre && w.pending.some((d) => d.kind === 'romance_found'), 'and a letter comes to you about it');
  }
}
// a death in a rival family
const mourner = Object.values(w.people).find((t) => isAlive(t) && age(w, t) >= 25 && t.houseId !== pl.houseId && t.outfitId === null && rivalHouse(t) && isAlive(P(w, t.father)));
say(!!mourner, 'there is a rival family with a living father to bury');
if (mourner) {
  const father = P(w, mourner.father)!;
  say(!verb(mourner, 'wake'), 'nobody is at a wake before there is a death');
  father.died = w.day - 10;
  const wk = opt(mourner, 'wake', 'respects');
  say(!!wk, 'ten days after a death, you can go to the wake', wk ? wk.hint.slice(0, 40) : '');
  if (wk) {
    const r = run(mourner, 'wake', 'respects');
    say(r.r.ok && r.spent === costOf(wk.stat), 'flowers cost what they say', `${wk.stat}, spent ${r.spent}`);
    const wake2 = opt(mourner, 'wake', 'respects');
    say(!wake2 || !wake2.enabled, 'once is enough');
  }
  father.died = w.day - 100;
  say(!verb(mourner, 'wake'), 'and a hundred days on it is too late');
  father.died = undefined;
}

// calling on the wife of a rival man
const matron = Object.values(w.people).find((t) => isAlive(t) && t.sex === 'f' && age(w, t) >= 33 && t.houseId !== pl.houseId && t.outfitId === null && rivalHouse(t) && (isAlive(P(w, t.spouse)) || t.children.length > 0));
say(!!matron && !!opt(matron, 'go_between', 'visit'), 'the wife of a rival can be called upon, with something for the children', matron ? nm(matron) : 'none');
if (matron) {
  const men = houseMembers(w, matron.houseId).filter((m) => m.sex === 'm' && age(w, m) >= 16 && m.id !== matron.id);
  for (const m of men) remember(w, m.id, pl.id, { kind: 'wound', act: 'insulted', w: 40 });
  const weight = () => men.reduce((sum, m) => sum + rel(w, m.id, pl.id).mems.filter((x) => x.kind === 'wound').reduce((a, x) => a + x.w, 0), 0);
  const before = weight();
  let softened = false;
  for (let i = 0; i < 10 && !softened; i++) { run(matron, 'go_between', 'visit'); softened = weight() < before; w.day += 31; }
  say(men.length === 0 || softened, 'and when it goes well, the men of the house think a little better of you', `${before.toFixed(0)} to ${weight().toFixed(0)}`);
}

// when it comes out: every answer to the letter works, and reads cleanly
{
  const keys = ['marry', 'end', 'brazen'];
  const pool = cands.filter((t) => t !== girl && !!rivalHouse(t)).slice(0, 8);
  for (const k of keys) {
    const t = pool.shift();
    if (!t) { say(false, `a second and third girl to test ${k} with`); continue; }
    pl.spouse = undefined; t.spouse = undefined;
    addSecret(w, pl, { kind: 'romance', about: t.id, severity: 2 });
    const mineSecret = pl.secrets.find((q) => q.kind === 'romance' && q.about === t.id)!;
    addSecret(w, t, { kind: 'romance', about: pl.id, severity: 2 });
    revealSecret(c, pl, mineSecret, undefined, true);
    const d = w.pending.find((q) => q.kind === 'romance_found' && q.ctx.lover === t.id);
    say(!!d && d.options.length === 3, `the letter offers three answers (${k})`, d ? d.options.map((o) => o.key).join(',') : 'no letter');
    if (d) {
      const out = resolveDecision(c, d.id, k);
      say(typeof out === 'string' && out.length > 40 && !BAD.test(out), `and "${k}" is answered in a paragraph`, String(out).slice(0, 60));
      if (typeof out === 'string') texts.push(out);
      texts.push(d.text);
    }
  }
}

// ---------------------------------------------------------------- hygiene

console.log('');
const bad = texts.filter((t) => BAD.test(t));
say(bad.length === 0, 'every scene reads cleanly', bad[0]?.slice(0, 90));
const odd = new Set<string>();
for (const r of Object.values(w.rels)) for (const m of r.mems) {
  if (m.day < start) continue;
  const holder = w.people[r.a];
  if (!holder) continue;
  const line = memoryLine(w, holder, m, false);
  const fallback = `${nm(w.people[m.subject])} ${m.act.replace(/_/g, ' ')} in ${yearOf(m.day)}.`;
  if (line === fallback || BAD.test(line)) odd.add(`${m.act}: ${line.slice(0, 70)}`);
}
say(odd.size === 0, 'every memory these leave has a sentence of its own', [...odd].slice(0, 3).join(' | '));

console.log(failures === 0 ? '\nhome: all well' : `\nhome: ${failures} FAIL`);
process.exit(failures === 0 ? 0 : 1);
