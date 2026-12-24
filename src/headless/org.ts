// The shape of an outfit as the player is allowed to see it: who runs it, who answers to whom, which men are in which crew,
// who the player reports to, and how much of a rival outfit he can put names to. Written before the view it tests.
// Usage: npx tsx src/headless/org.ts [seed=4242]
import { newWorld } from '../sim/gen';
import { ctxOf, isAlive, P } from '../sim/world';
import { advanceDay } from '../sim/tick';
import { members } from '../sim/outfits';
import { lineOfCommand } from '../sim/org';
import { wire } from '../sim/wire';
import { orgView, reach } from '../sim/orgview';
import { intelOn } from '../sim/view';
import { nm } from '../sim/text';
import type { OrgChart, OrgMan } from '../sim/viewtypes';
import type { Person, World } from '../sim/types';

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
for (let i = 0; i < 200; i++) advanceDay(c);
w.player.auto = false;
const pl = w.people[w.player.charId];
const mine = w.outfits[pl.outfitId!];

/** Every man the chart names, with the place it names him in. */
function named(ch: OrgChart): { id: number; where: string }[] {
  const out: { id: number; where: string }[] = [];
  const add = (r: { id: number } | undefined, where: string) => { if (r) out.push({ id: r.id, where }); };
  add(ch.boss, 'boss'); add(ch.underboss, 'underboss'); add(ch.consigliere, 'consigliere');
  for (const k of ch.crews) {
    if (!k.picked) add(k.capo, 'capo');     // the underboss and the consigliere are named at the top already
    for (const s of k.soldiers) { add(s.ref, `soldier of ${k.capo.id}`); for (const g of s.guys) add(g.ref, `guy of ${s.ref.id}`); }
    for (const l of k.loose) add(l.ref, `loose in ${k.capo.id}`);
  }
  for (const s of ch.stray.soldiers) add(s.ref, 'stray soldier');
  for (const a of ch.stray.associates) add(a.ref, 'stray associate');
  return out;
}
const mans = (ch: OrgChart): OrgMan[] => [
  ...ch.crews.flatMap((k) => [...k.soldiers, ...k.soldiers.flatMap((s) => s.guys), ...k.loose]),
  ...ch.stray.soldiers, ...ch.stray.associates,
];

// ---------------------------------------------------------------- your own outfit

const v = orgView(w);
const ch = v.chart;
say(!!ch, 'asking with no outfit gives the chart of your own');
if (!ch) { console.log('org: nothing more to check'); process.exit(1); }
say(ch.id === mine.id && ch.mine, 'it is your outfit and says so', `${ch.name}`);
say(ch.you === pl.id, 'it knows who you are');
const alive = members(w, mine).filter(isAlive);
const caposAlive = alive.filter((p) => p.rank === 'capo');
say(ch.crews.filter((k) => !k.picked).length === caposAlive.length, 'one crew for every living capo', `${ch.crews.length} of ${caposAlive.length}`);
say(ch.boss?.id === mine.boss, 'the boss is named');
say(ch.underboss?.id === alive.find((p) => p.rank === 'underboss')?.id, 'the underboss is named');

const seen = named(ch);
const ids = seen.map((s) => s.id);
say(new Set(ids).size === ids.length, 'nobody is on the chart twice', ids.length === new Set(ids).size ? '' : `${ids.length - new Set(ids).size} repeated`);
const missing = alive.filter((p) => !ids.includes(p.id));
say(missing.length === 0, 'in your own outfit every living man is on the chart', missing.length ? missing.slice(0, 4).map((p) => `${nm(p)} ${p.rank}`).join(', ') : `${alive.length} men`);
const stranger = ids.filter((id) => !alive.some((p) => p.id === id));
say(stranger.length === 0, 'nobody on the chart belongs to another outfit or is dead', stranger.length ? `${stranger.length} strangers` : '');

// crews: a man is in the crew his capo runs, and a soldier's guys are the associates he sponsors
let wrongCrew = 0, wrongGuy = 0, orphan = 0;
for (const k of ch.crews) {
  for (const s of k.soldiers) {
    const p = P(w, s.ref.id)!;
    if (p.rank !== 'soldier' || p.capo !== k.capo.id) wrongCrew++;
    for (const g of s.guys) {
      const a = P(w, g.ref.id)!;
      if (a.rank !== 'associate' || a.sponsor !== s.ref.id || a.capo !== k.capo.id) wrongGuy++;
    }
  }
  for (const l of k.loose) {
    const a = P(w, l.ref.id)!;
    if (a.rank !== 'associate' || a.capo !== k.capo.id) wrongCrew++;
    const sp = P(w, a.sponsor);
    if (sp && isAlive(sp) && sp.rank === 'soldier' && sp.capo === k.capo.id && sp.outfitId === mine.id) orphan++;
  }
}
say(ch.crews.every((k) => !k.picked || k.men <= 4) && ch.crews.some((k) => k.picked), 'the seconds keep a few picked men, never more than four', ch.crews.filter((k) => k.picked).map((k) => k.men).join(', '));
say(wrongCrew === 0, 'every man stands in the crew his capo runs', `${wrongCrew} wrong`);
say(wrongGuy === 0, 'an associate is listed under the soldier who sponsors him', `${wrongGuy} wrong`);
say(orphan === 0, 'an associate with a live soldier to answer to is not left loose', `${orphan} loose`);
for (const k of ch.crews) {
  const heads = k.soldiers.length + k.soldiers.reduce((n, s) => n + s.guys.length, 0) + k.loose.length + k.hidden;
  if (heads !== k.men) { say(false, `the crew of ${nm(P(w, k.capo.id)!)} adds up`, `${heads} on the page, ${k.men} in the crew`); break; }
}
say(ch.crews.every((k) => k.men === k.soldiers.length + k.soldiers.reduce((n, s) => n + s.guys.length, 0) + k.loose.length + k.hidden), 'each crew adds up: the names plus the men you cannot name are the crew');
say(ch.crews.every((k) => k.hidden === 0) && ch.stray.hidden === 0, 'inside your own outfit there is nobody you cannot name');
say(ch.crews[0]?.yours === true && ch.crews.filter((k) => k.yours).length === 1, 'your own crew is first, and the only one marked yours', ch.crews.filter((k) => k.yours).length ? '' : 'no crew is yours');
say(ch.crews.length < 2 || ch.crews.slice(2).every((k, i) => ch.crews[i + 1].men >= k.men), 'after yours, the crews run biggest first');

// sr. associate: one per sub-crew at most, an associate with a name, and never a made man
const srs = mans(ch).filter((m) => m.senior);
say(srs.length > 0, 'some associates are marked sr. associate', `${srs.length} of ${mans(ch).filter((m) => P(w, m.ref.id)!.rank === 'associate').length}`);
say(srs.every((m) => P(w, m.ref.id)!.rank === 'associate'), 'only associates are ever sr. associates');
say(srs.every((m) => P(w, m.ref.id)!.standing >= 10), 'a sr. associate has a name on the street', `lowest ${Math.min(...srs.map((m) => Math.round(P(w, m.ref.id)!.standing)))}`);
const perSub = (list: OrgMan[]) => list.filter((m) => m.senior).length;
say(ch.crews.every((k) => k.soldiers.every((s) => perSub(s.guys) <= 1) && perSub(k.loose) <= 1), 'no soldier has more than one sr. associate, and no capo more than one loose');
const asc = mans(ch).filter((m) => P(w, m.ref.id)!.rank === 'associate');
say(srs.length < asc.length, 'not every associate is senior', `${srs.length} of ${asc.length}`);

// ---------------------------------------------------------------- who you answer to

const line = lineOfCommand(w, pl);
say(ch.line.length === line.length && ch.line.every((l, i) => l.ref.id === line[i].id), 'your line of command is the one the sim uses', ch.line.map((l) => `${l.as}`).join(' > '));
say(ch.line.every((l) => !!l.as && !!l.note && !/undefined|NaN|\[object|—/.test(l.as + l.note)), 'each step in it says who he is to you and reads cleanly');
say(ch.line[ch.line.length - 1]?.ref.id === mine.boss, 'it ends at the boss', ch.line.map((l) => l.as).join(' > '));
say(pl.sponsor === undefined || ch.line[0]?.ref.id === pl.sponsor, 'if you are with a made man, he comes first');

// the men who run with you
const mates = alive.filter((p) => p.rank === 'associate' && p.id !== pl.id && p.capo === pl.capo).slice(0, 2);
w.player.guys = mates.map((p) => p.id);
const v2 = orgView(w).chart!;
say(mates.length > 0 && v2.guys.length === mates.length && mates.every((m) => v2.guys.some((g) => g.id === m.id)), 'the men who run with you are listed', `${v2.guys.length} of ${mates.length}`);
say(mates.every((m) => mans(v2).find((x) => x.ref.id === m.id)?.yours === true), 'and marked on the chart where they stand');
say(mans(v2).filter((m) => m.yours).length === mates.length, 'nobody else is marked');
w.player.guys = [];
say(orgView(w).chart!.guys.length === 0 && mans(orgView(w).chart!).every((m) => !m.yours), 'with nobody running with you, nothing is marked');
w.player.guys = [];

// a dead man is dropped from the list of your guys
const gone = mates[0];
if (gone) {
  w.player.guys = [gone.id];
  gone.died = w.day - 1;
  say(orgView(w).chart!.guys.length === 0, 'a dead man is not listed among those who run with you');
  gone.died = undefined;
  w.player.guys = [];
}

// ---------------------------------------------------------------- other outfits

const others = Object.values(w.outfits).filter((o) => !o.dissolved && o.id !== mine.id);
const rival = others.sort((a, b) => members(w, b).length - members(w, a).length)[0];
const rv = orgView(w, rival.id).chart!;
say(!!rv && rv.id === rival.id && !rv.mine, 'any other outfit has a chart too', rv?.name);
say(rv.line.length === 0 && rv.guys.length === 0, 'their chart carries nothing of your own line of command');
const ralive = members(w, rival).filter(isAlive);
say(rv.boss?.id === rival.boss, 'their boss is named');
say(rv.crews.filter((k) => !k.picked).length === ralive.filter((p) => p.rank === 'capo').length, 'every one of their capos is named', `${rv.crews.length}`);
const rnamed = named(rv);
say(new Set(rnamed.map((s) => s.id)).size === rnamed.length, 'nobody is on their chart twice');
const unfogged = rnamed.filter((s) => {
  const p = P(w, s.id)!;
  return p.rank === 'soldier' || p.rank === 'associate';
});
const unseen = unfogged.filter((s) => intelOn(w, s.id).level < 1 && P(w, s.id)!.standing < reach(pl.rank));
say(unseen.length === 0, 'in a rival outfit a soldier or an associate is named only if you could know him', `${unseen.length} named without cause`);
const unknown = ralive.filter((p) => (p.rank === 'soldier' || p.rank === 'associate') && intelOn(w, p.id).level < 1 && p.standing < reach(pl.rank));
say(unknown.every((p) => !unfogged.some((s) => s.id === p.id)), 'and a man you could not know is never named');
const hiddenSum = rv.crews.reduce((n, k) => n + k.hidden, 0) + rv.stray.hidden;
const rankAndFile = ralive.filter((p) => p.rank === 'soldier' || p.rank === 'associate').length;
say(unfogged.length + hiddenSum === rankAndFile, 'the men you can name and the men you cannot add up to the whole outfit', `${unfogged.length} + ${hiddenSum} = ${rankAndFile}`);
say(hiddenSum > 0, 'a stranger to that outfit cannot name all of it', `${hiddenSum} unnamed of ${rankAndFile}`);
for (const k of rv.crews) {
  const heads = k.soldiers.length + k.soldiers.reduce((n, s) => n + s.guys.length, 0) + k.loose.length + k.hidden;
  if (heads !== k.men) { say(false, `their crew under ${nm(P(w, k.capo.id)!)} adds up`, `${heads} vs ${k.men}`); break; }
}
say(rv.crews.every((k) => k.yours === false), 'none of their crews is marked yours');

// the same outfit, once you know a man in it, shows him
const target = ralive.find((p) => p.rank === 'soldier' && intelOn(w, p.id).level < 1);
if (target) {
  const before = named(orgView(w, rival.id).chart!).some((s) => s.id === target.id);
  target.standing = 60;
  const after = named(orgView(w, rival.id).chart!).some((s) => s.id === target.id);
  say(!before && after, 'a man who has made a name is on their chart, and was not before', `${nm(target)}`);
  target.standing = 25;
}

// the higher your own seat, the further you see: a made man knows the made men of other outfits by name
const sol = ralive.filter((p) => p.rank === 'soldier' && intelOn(w, p.id).level < 1);
if (sol.length) {
  const one = sol[0], was = { rank: pl.rank, st: one.standing };
  const seenAs = (rank: string, st: number) => { pl.rank = rank as Person['rank']; one.standing = st; return named(orgView(w, rival.id).chart!).some((s) => s.id === one.id); };
  say(reach('associate') > reach('soldier') && reach('soldier') > reach('capo') && reach('capo') > reach('boss'), 'the reach grows with every step up', `${reach('associate')} > ${reach('soldier')} > ${reach('capo')} > ${reach('boss')}`);
  say(!seenAs('associate', 40) && seenAs('soldier', 40), 'a soldier of another outfit with a name of 40 is a stranger to an associate and known to a made man');
  say(!seenAs('soldier', 30) && seenAs('capo', 30), 'one with a name of 30 is known to a capo and not to a soldier');
  say(!seenAs('capo', 25) && seenAs('underboss', 25), 'one with a name of 25 is known to an underboss and not to a capo');
  say(!seenAs('boss', 15), 'and a nobody is not known to anyone by his name alone');
  pl.rank = was.rank; one.standing = was.st;
}

// with the fog lifted the whole outfit is named
w.player.fog = false;
const open = orgView(w, rival.id).chart!;
const opened = named(open).filter((s) => ['soldier', 'associate'].includes(P(w, s.id)!.rank)).length;
say(open.crews.every((k) => k.hidden === 0) && open.stray.hidden === 0 && opened === rankAndFile, 'with the fog lifted nobody is hidden', `${opened} of ${rankAndFile}`);
w.player.fog = true;

// ---------------------------------------------------------------- the choice of outfit

const choices = orgView(w).choices;
say(choices[0]?.id === mine.id && choices[0].mine, 'the choice of outfits starts with your own');
say(choices.length === others.length + 1, 'and lists every outfit still standing', `${choices.length}`);
say(new Set(choices.map((x) => x.id)).size === choices.length, 'once each');
say(!choices.some((x) => w.outfits[x.id].dissolved), 'and none that has been broken up');
const dead = Object.values(w.outfits).find((o) => o.dissolved);
if (dead) say(orgView(w, dead.id).chart === undefined, 'a broken-up outfit has no chart');
say(orgView(w, 99999).chart === undefined, 'an outfit that was never there has no chart');

// ---------------------------------------------------------------- outside the life, and at the top

const saved = { outfit: pl.outfitId, rank: pl.rank, capo: pl.capo, sponsor: pl.sponsor };
pl.outfitId = null; pl.rank = 'none'; pl.capo = undefined; pl.sponsor = undefined;
const out = orgView(w);
say(out.chart === undefined && out.choices.length === others.length + 1, 'outside the life you have no chart of your own, and may look at any outfit', `${out.choices.length}`);
say(out.choices.every((x) => !x.mine), 'and none of them is yours');
say(orgView(w, rival.id).chart?.line.length === 0, 'looking at one gives you no line of command');
pl.outfitId = saved.outfit; pl.rank = saved.rank; pl.capo = saved.capo; pl.sponsor = saved.sponsor;

const boss: Person = P(w, mine.boss)!;
const was = { id: w.player.charId };
w.player.charId = boss.id;
const atTop = orgView(w).chart!;
say(atTop.line.length === 0, 'the boss answers to nobody', atTop.line.length ? atTop.line.map((l) => l.as).join(', ') : '');
say(atTop.you === boss.id && atTop.crews.every((k) => !k.yours), 'at the top no crew is "yours" in particular');
w.player.charId = was.id;

// ---------------------------------------------------------------- hygiene

const BAD = /undefined|NaN|\[object|—|\s{2,}/;
const strings: string[] = [];
for (const c0 of [v.chart!, rv]) {
  strings.push(c0.name, c0.kindLabel, ...c0.line.flatMap((l) => [l.as, l.note]));
  for (const k of c0.crews) strings.push(k.capo.role);
}
say(strings.every((s) => !BAD.test(s)), 'no stray words in anything the chart says');
say(JSON.stringify(orgView(w)).length < 60000, 'and the chart stays small enough to send', `${JSON.stringify(orgView(w)).length} bytes`);

console.log(failures ? `\norg: ${failures} FAILED` : '\norg: all well');
process.exit(failures ? 1 : 0);
