// "Who is this?" Every letter and every clipping that names someone the player should be able to place says who they are
// to him: the boss, his capo, his father, the boss of another family. Checks the tags on a letter and on the paper.
// Usage: npx tsx src/headless/who.ts [seed=4242]
import { newWorld } from '../sim/gen';
import { ctxOf, nid, P } from '../sim/world';
import { advanceDay } from '../sim/tick';
import { summary, visibleChronicle } from '../sim/view';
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

console.log(failures ? `FAILURES: ${failures}` : 'who: all well');
process.exit(failures ? 1 : 0);
