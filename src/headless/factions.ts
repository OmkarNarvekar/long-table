// Factions as a foot soldier meets them: why the men banded together, what they want, where it stands, and the talk that
// reaches the bottom of the outfit, with how much a man is told depending on where he sits. Written before the view it tests.
// Usage: npx tsx src/headless/factions.ts [seed=4242]
import { newWorld } from '../sim/gen';
import { age, ctxOf, isAlive, P } from '../sim/world';
import { advanceDay } from '../sim/tick';
import { members } from '../sim/outfits';
import { wire } from '../sim/wire';
import { putDemand, startFaction, endFaction, demandText } from '../sim/family';
import { familyView } from '../sim/view2';
import { entryVisible, visibleChronicle } from '../sim/view';
import type { Faction, FactionKind, Person, World } from '../sim/types';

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
for (let i = 0; i < 120; i++) advanceDay(c);
w.player.auto = false;
const pl = w.people[w.player.charId];
const o = w.outfits[pl.outfitId!];
const boss = P(w, o.boss)!;
const BAD = /undefined|NaN|\[object|—|\s{2,}|\bnull\b/;
const mine = () => w.factions.filter((f) => f.outfit === o.id && !f.ended);
const seen = () => familyView(w).outfit!.factions;

// a man with the presence to lead, who is not the boss and not the player
const pool = members(w, o).filter((p) => p.id !== boss.id && p.id !== pl.id && isAlive(p) && (p.rank === 'soldier' || p.rank === 'capo'));
const lead = (i: number): Person => pool[i % pool.length];
for (const f of w.factions) if (f.outfit === o.id && !f.ended) { f.ended = w.day; f.outcome = 'faded'; }   // start clean

// ---------------------------------------------------------------- why they formed

const kinds: FactionKind[] = ['young', 'old_guard', 'narcotics', 'claimant', 'legit'];
const made: Faction[] = [];
const whys = new Set<string>();
kinds.forEach((k, i) => {
  const f = startFaction(c, o, k, lead(i));
  made.push(f);
  whys.add(f.why ?? '');
  say(!!f.why && f.why.length > 30 && !BAD.test(f.why), `${k}: it was formed for something specific`, f.why);
  say(!!f.behind && f.behind.length > 20 && !BAD.test(f.behind), `${k}: and the leader has his own stake`, f.behind);
  say((f.talk?.length ?? 0) >= 1 && f.talk!.every((t) => !BAD.test(t.text)), `${k}: the first talk about it is on record`, f.talk?.[0]?.text);
});
say(whys.size === kinds.length, 'five kinds, five different reasons');

// the reason follows the facts of the outfit
const f0: Faction = { id: 9001, outfit: o.id, kind: 'young', leader: lead(0).id, members: [lead(0).id], since: w.day };
const keepKick = o.kickup, keepBooks = o.booksShut;
o.kickup = 0.45; o.booksShut = undefined;
const kickWhy = startFaction(c, o, 'young', lead(5)).why ?? '';
say(/45/.test(kickWhy) || /off the top|stairs/.test(kickWhy), 'young men with the kick-up at 45 percent say so', kickWhy);
o.booksShut = w.day + 400;
const booksWhy = startFaction(c, o, 'young', lead(6)).why ?? '';
say(/made|books|turn/.test(booksWhy), 'young men with the books shut ask about being made', booksWhy);
o.kickup = keepKick; o.booksShut = keepBooks;
void f0;
const old = { born: boss.born, prison: boss.prisonUntil, health: boss.health };
boss.born = w.day - Math.round(74.4 * 365.25);
const agedWhy = startFaction(c, o, 'claimant', lead(7)).why ?? '';
say(agedWhy.includes('74'), 'a claimant to an old boss says how old the boss is', agedWhy);
boss.born = old.born; boss.prisonUntil = w.day + 500;
const prisonWhy = startFaction(c, o, 'claimant', lead(8)).why ?? '';
say(/away|inside|prison|cell/i.test(prisonWhy), 'a claimant to a boss in prison says where the boss is', prisonWhy);
boss.prisonUntil = old.prison; boss.health = old.health;
for (const f of w.factions) if (f.outfit === o.id && !f.ended) { f.ended = w.day; f.outcome = 'faded'; }

// ---------------------------------------------------------------- the talk that reaches the bottom

const f1 = startFaction(c, o, 'young', lead(1));
const births = w.chronicle.filter((e) => e.kind === 'faction' && e.outfit === o.id);
say(births.length > 0, 'the first talk is in the chronicle, marked for the outfit', `${births.length}`);
say(births.every((e) => !e.public), 'and is not public');
const e0 = births[births.length - 1];
say(entryVisible(w, e0), 'a man of the outfit hears it, whoever the leader is');
const keepOutfit = pl.outfitId;
const other = Object.values(w.outfits).find((x) => x.id !== o.id && !x.dissolved)!;
pl.outfitId = other.id;
say(!entryVisible(w, e0), 'a man of another outfit does not');
pl.outfitId = keepOutfit;
say(visibleChronicle(w, { limit: 50 }).some((e) => e.id === e0.id), 'and it shows on the chronicle page');

// a demand, and the boss's answer, are talked about too
const before = f1.talk?.length ?? 0;
for (let i = 0; i < 4; i++) f1.members.push(lead(10 + i).id);
for (const id of f1.members) w.people[id].faction = f1.id;
// a boss with no temper for it says no, and the faction stays together
const traitsKept = boss.traits.slice();
boss.traits = boss.traits.filter((t) => !['just', 'ruthless', 'hotblooded', 'paranoid', 'cautious', 'merciful', 'cruel', 'patient'].includes(t));
putDemand(c, o, f1, 0.05);
boss.traits = traitsKept;
say(!!f1.demand && f1.demanded !== undefined && f1.outcome === 'refused' && !f1.ended, 'a demand is put to the boss, and refused');
say((f1.talk?.length ?? 0) >= before + 2, 'the demand and the answer are both talked about', `${f1.talk?.length} lines`);
const said = (f1.talk ?? []).map((t) => t.text).join(' | ');
say(said.toLowerCase().includes(demandText(f1).split(',')[0].slice(0, 12).toLowerCase()) || /asked|put it|demand/i.test(said), 'the talk says what they asked for', said.slice(0, 140));
say((f1.talk ?? []).every((t) => t.day <= w.day && !BAD.test(t.text)), 'every line is dated and reads cleanly');

// ---------------------------------------------------------------- what a man is told, by where he sits

const rankOf = pl.rank;
const asRank = (r: Person['rank']) => { pl.rank = r; return seen().find((x) => x.id === f1.id); };
const fresh = startFaction(c, o, 'old_guard', lead(2));
fresh.talk = [{ day: w.day - 10, text: 'The old men met after a funeral.' }];
const a = asRank('associate');
say(!!a, 'a foot soldier is told about a faction even when he knows none of its men');
say(!!a && !!a.why && !BAD.test(a.why), 'he hears what it is about', a?.why);
say(!!a && a.leader !== undefined, 'he hears whose crowd it is');
say(!!a && a.behind === undefined, 'but not what the leader wants for himself');
say(!!a && a.members === undefined && /handful|few|good|quarter|third|half/.test(a.size), 'he hears how big it is in words, not in numbers', a?.size);
say(!!a && a.news.length > 0 && a.news.every((n) => !!n.date && !BAD.test(n.text)), 'he gets the news that has come down', `${a?.news.length}`);
say(!!a && !!a.demand && /\w/.test(a.demand), 'and what they asked for, once they have asked', a?.demand);
const s = asRank('soldier');
say(!!s && typeof s.members === 'number' && s.behind === undefined, 'a made man is given the head count');
const k = asRank('capo');
say(!!k && typeof k.members === 'number' && k.known.length >= (a?.known.length ?? 0), 'a capo knows at least as many of them by name');
const b = asRank('boss');
say(!!b && !!b.behind && !BAD.test(b.behind), 'the boss is told what the leader wants', b?.behind);
say(!!b && !!b.leader && b.known.length + 1 === b.members, 'and names every one of them, the leader and the rest', `${(b?.known.length ?? 0) + 1} of ${b?.members}`);
pl.rank = rankOf;
const tied = seen().find((x) => x.id === f1.id)!;
say(tied.known.every((x) => typeof x.id === 'number' && !!w.people[x.id]), 'the names are real people');

// where it stands
const stages = new Set<string>();
const stageOf = (f: Faction) => { pl.rank = 'soldier'; const v = seen().find((x) => x.id === f.id); pl.rank = rankOf; return v?.stage ?? ''; };
const fx: Faction = startFaction(c, o, 'narcotics', lead(3));
stages.add(stageOf(fx));
fx.demanded = w.day; fx.demand = 'narcotics';
stages.add(stageOf(fx));
fx.outcome = 'refused';
stages.add(stageOf(fx));
fx.ultimatum = w.day;
const ult = stageOf(fx);
stages.add(ult);
say(stages.size === 4 && [...stages].every((t) => t.length > 20 && !BAD.test(t)), 'four stages, each in its own words', [...stages].map((t) => t.slice(0, 30)).join(' / '));
say(/month|season|waiting/i.test(ult), 'an ultimatum says it is running out', ult);

// ---------------------------------------------------------------- how they end

const gone = startFaction(c, o, 'legit', lead(4));
const lines = (gone.talk ?? []).length;
w.day += 1;
endFaction(w, gone, 'scattered');
say((gone.talk ?? []).length > lines, 'a faction that scatters is talked about as it goes', gone.talk?.[gone.talk.length - 1]?.text);
const v = familyView(w).outfit!;
say(!v.factions.some((x) => x.id === gone.id), 'it is no longer among the live ones');
say(v.past.some((x) => x.label && /scatter|gone|drifted|fell/i.test(x.outcome)), 'but is among those that have been', v.past.map((x) => `${x.label}: ${x.outcome}`).slice(0, 2).join(' / '));
say(v.past.every((x) => !BAD.test(x.label + x.outcome)), 'and reads cleanly');

// an old save has factions with none of this on them
const plain: Faction = { id: 9100, outfit: o.id, kind: 'claimant', leader: lead(9).id, members: [lead(9).id, lead(10).id], since: w.day - 200 };
w.factions.push(plain);
const o2 = seen().find((x) => x.id === plain.id);
say(!!o2 && !!o2.why && o2.news.length === 0 && !BAD.test(o2.why), 'a faction from an older save still says what it is about', o2?.why);

// the player in a faction knows everything about it
const ours = startFaction(c, o, 'young', lead(11));
pl.faction = ours.id; ours.members.push(pl.id);
pl.rank = 'associate';
const me = seen().find((x) => x.id === ours.id)!;
say(me.yours && typeof me.members === 'number' && !!me.behind, 'a man who is one of them is told everything', `${me.members} members`);
pl.faction = undefined; ours.members = ours.members.filter((id) => id !== pl.id);
pl.rank = rankOf;
void age;

console.log(failures ? `\nfactions: ${failures} FAILED` : '\nfactions: all well');
process.exit(failures ? 1 : 0);
