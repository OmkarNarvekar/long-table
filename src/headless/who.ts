// "Who is this?" Every letter and every clipping that names someone the player should be able to place says who they are
// to him: the boss, his capo, his father, the boss of another family. Checks the tags on a letter and on the paper, and that
// what a page says about somebody is still so: whose boss he is, what his outfit is called, and that he's alive.
// Usage: npx tsx src/headless/who.ts [seed=4242]
import { newWorld } from '../sim/gen';
import { age, ctxOf, isAlive, nid, P } from '../sim/world';
import { advanceDay } from '../sim/tick';
import { approachActions } from '../sim/approaches';
import { allOutfits, foundOutfit, splitOutfit } from '../sim/family';
import { die } from '../sim/life';
import { sendToPrison } from '../sim/prison';
import { dossier, summary, visibleChronicle } from '../sim/view';
import { yardView } from '../sim/view3';
import { nm } from '../sim/text';
import { wire } from '../sim/wire';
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
for (let i = 0; i < 45; i++) advanceDay(c);
w.player.auto = false;
w.pending = [];
const pl = w.people[w.player.charId];
const o = w.outfits[pl.outfitId!];
const boss = P(w, o.boss)!;
const capo = P(w, pl.capo)!;
const father = P(w, pl.father)!;
const rival = Object.values(w.outfits).find((x) => x.id !== o.id && !x.dissolved && x.kind === 'family' && P(w, x.boss))!;
const rivalBoss = P(w, rival.boss)!;
const stranger = Object.values(w.people).find((p) => p.outfitId === null && p.houseId !== pl.houseId && p.tier === 'full' && p.died === undefined && p.role === 'baker') as Person | undefined;

console.log(`you ${nm(pl)}; boss ${nm(boss)}; capo ${nm(capo)}; father ${nm(father)}; rival boss ${nm(rivalBoss)} of ${rival.name}${stranger ? `; a baker, ${nm(stranger)}` : ''}`);

// a letter that names the boss, the capo, the father, a rival boss and a baker, and one that names someone only by first name
w.pending.push({
  id: nid(w), day: w.day, kind: 'notice', title: 'A word at the club',
  text: `${nm(capo)} caught you at the door. "${nm(boss)} wants to see you Thursday," ${capo.first} said. ${nm(father)} had already been told. ${nm(rivalBoss)} would be there too.${stranger ? ` Afterwards ${nm(stranger)} sent over a tray.` : ''} Nobody mentioned Nobody Atall.`,
  options: [{ key: 'ok', label: '"I will be there."' }], ctx: { capo: capo.id },
});
w.pending.push({
  id: nid(w), day: w.day, kind: 'notice', title: 'Later',
  text: `${capo.first} came back at midnight and said it again, slower.`,
  options: [{ key: 'ok', label: '"Understood."' }], ctx: { capo: capo.id },
});

const s = summary(w, 1, true);
const first = s.pending[0] as typeof s.pending[0] & { who?: { id: number; name: string; tag: string }[] };
const who = first.who ?? [];
const tag = (p: Person) => who.find((x) => x.id === p.id)?.tag;
say(who.length > 0, 'a letter carries a list of the people it names', `${who.length} named`);
say(tag(boss) === 'the boss', 'the boss is "the boss"', `${tag(boss)}`);
say(tag(capo) === 'your capo', 'the capo is "your capo"', `${tag(capo)}`);
say(tag(father) === 'your father', 'the father is "your father"', `${tag(father)}`);
say(!!tag(rivalBoss) && /boss/.test(tag(rivalBoss)!) && tag(rivalBoss)!.includes(rival.name), 'a rival boss is placed in his own outfit', `${tag(rivalBoss)}`);
if (stranger) say(!!tag(stranger), 'a baker is placed too', `${tag(stranger)}`);
say(!who.some((x) => x.name.includes('Atall')), 'a name that is nobody is left alone');
say(!who.some((x) => x.id === pl.id), 'the player is not told who he is');
const second = s.pending[1] as typeof s.pending[1] & { who?: { id: number; name: string; tag: string }[] };
say(second.who?.some((x) => x.id === capo.id && x.tag === 'your capo') === true, 'a first name alone is placed when the letter was written about him', `${second.who?.map((x) => `${x.name}: ${x.tag}`).join('; ')}`);

// the paper
w.chronicle.push({ id: nid(w), day: w.day, kind: 'notice', text: `${nm(capo)} and ${nm(rivalBoss)} were seen at the same table on Pell Row.`, people: [capo.id, rivalBoss.id], houses: [capo.houseId, rivalBoss.houseId], weight: 3, public: true } as never);
const clip = visibleChronicle(w, { limit: 1 })[0] as ReturnType<typeof visibleChronicle>[number] & { who?: { id: number; tag: string }[] };
say(clip?.who?.some((x) => x.id === capo.id && x.tag === 'your capo') === true, 'a clipping that names the capo says so', `${clip?.who?.map((x) => x.tag).join('; ')}`);

// ---------------------------------------------------------------- what a page says about somebody

const priced = approachActions(w, pl, rivalBoss, 24, 0).filter((a) => /Cross (him|her) and you/.test(a.hint));
say(priced.length > 0 && priced.every((a) => a.hint.includes(`the boss of ${rival.name}`)), 'whoever crosses a rival boss is told whose boss he is', priced[0]?.hint.slice(-90));

// somebody walks out, and calls it something: never what another outfit in the city goes by
const spare = Object.values(w.people).filter((p) => isAlive(p) && p.tier === 'full' && p.outfitId === null && !p.inside && p.houseId !== pl.houseId && age(w, p) > 18);
for (const [kind, heritage] of [['gang', 'chinese'], ['gang', 'irish'], ['gang', 'italian'], ['family', 'italian'], ['crew', 'russian'], ['syndicate', 'black']] as const) {
  const [head, ...men] = spare.splice(0, 7), from = foundOutfit(c, { kind, heritage, boss: head, men, venues: [], hood: 0 });
  const names = [from.name, ...men.map((m) => { m.last = head.last; m.heritage = heritage; m.hood = 0; return splitOutfit(c, from, m, [], 'the money').name; })];
  const others = allOutfits(w).map((x) => x.name), twice = names.filter((n) => others.filter((x) => x === n).length > 1);
  say(!twice.length, `six men walk out of ${from.name}, and no two outfits share a name`, [...new Set(twice.length ? twice : names)].join(', '));
}

// the dead have no chair, no crew, no places to mind and no health to speak of
const LIVING = ['seat', 'picked', 'crewed', 'runs', 'course', 'health', 'wealth'] as const, fog = w.player.fog; w.player.fog = false;
const says = (p: Person) => LIVING.filter((k) => dossier(w, p.id)![k] !== undefined);
const gone = [rivalBoss, capo], alive = gone.flatMap(says); for (const p of gone) die(c, p, 'his heart');
say(alive.length > 4 && !gone.flatMap(says).length, 'a dead man\'s page says nothing that he would have to be alive for', `alive ${alive.join(', ')}; dead ${gone.flatMap(says).join(', ') || 'none of it'}`);
w.player.fog = fog;

// the board: a day that has gone by isn't given as if it were to come
sendToPrison(c, pl, 'coldwater', w.day + 3000, 'extortion');
const board = () => { const y = yardView(w).you!; return { month: y.parole, now: y.board }; };
pl.inside!.parole = w.day + 200; const before = board(); pl.inside!.parole = w.day - 40; const after = board();
say(!!before.month && !before.now && !after.month && !!after.now, 'the Yard gives the month of the parole board until it comes, and then says that they\'ll hear him', JSON.stringify({ before, after }));

console.log(failures ? `FAILURES: ${failures}` : 'who: all well');
process.exit(failures ? 1 : 0);
