// Friends and rivals: they form through history, they are limited, they break, they are marked, and the stoop boys start as friends.
// Usage: npx tsx src/headless/ties.ts [seed=4242] [years=15]
import { newWorld } from '../sim/gen';
import { ctxOf, getRel, isAlive } from '../sim/world';
import { advanceDay } from '../sim/tick';
import { dossier } from '../sim/view';
import { wire } from '../sim/wire';
import { MAX_FRIENDS, MAX_RIVALS, friendBar, makeFriends, tieOf } from '../sim/ties';
import { nm } from '../sim/text';
import { beginLife } from '../sim/paths';
import type { World } from '../sim/types';

const seed = Number(process.argv[2] ?? 4242);
const years = Number(process.argv[3] ?? 15);
wire();
let failures = 0;
const say = (ok: boolean, what: string, detail = '') => { console.log(`${ok ? '  ok  ' : '  FAIL'} ${what}${detail ? ` (${detail})` : ''}`); if (!ok) failures++; };

// the off-the-streets start: three friends, marked
const s: World = newWorld({ seed });
beginLife(ctxOf(s), { path: 'street', heritage: 'italian', firstName: 'Tester' });
const hero = s.people[s.player.charId];
console.log(`start: ${nm(hero)}, friends ${hero.friends?.length ?? 0}`);
say((hero.friends?.length ?? 0) === 3, 'the stoop boys start as three real friends');
say((hero.friends ?? []).every((id) => s.people[id]?.friends?.includes(hero.id)), 'and it runs both ways');
const d0 = dossier(s, hero.id);
say((d0?.friends?.length ?? 0) === 3, 'the dossier lists them as friends');
if (hero.friends?.[0] !== undefined) say(dossier(s, hero.friends[0])?.ref.tie === 'friend', 'a friend carries the friend mark', '');

// a long world
const w: World = newWorld({ seed });
const c = ctxOf(w);
w.player.auto = true;
for (let i = 0; i < 365 * years; i++) { advanceDay(c); if (w.pending.length) w.pending.length = 0; }
let f = 0, r = 0, over = 0, oneWay = 0, kin = 0;
for (const p of Object.values(w.people)) {
  if (!isAlive(p)) continue;
  f += p.friends?.length ?? 0; r += p.rivals?.length ?? 0;
  if ((p.friends?.length ?? 0) > MAX_FRIENDS || (p.rivals?.length ?? 0) > MAX_RIVALS) over++;
  for (const id of p.friends ?? []) if (isAlive(w.people[id]) && !w.people[id].friends?.includes(p.id)) oneWay++;
  for (const id of p.friends ?? []) if (p.houseId === w.people[id]?.houseId) kin++;
}
console.log(`after ${years} years: ${f / 2} friendships, ${r / 2} rivalries among the living`);
say(over === 0, 'nobody is over the limit');
say(oneWay === 0, 'every friendship runs both ways');
say(kin === 0, 'no friendship inside a house');
say(f > 0, 'friendships form among the men on their own');
const pl = w.people[w.player.charId];
const any = Object.values(w.people).find((p) => isAlive(p) && p.friends?.length);
if (any) {
  const q = w.people[any.friends![0]];
  const rl = getRel(w, any.id, q.id);
  say(!!rl && rl.f.affection >= 0, 'friends do not hate each other', `${nm(any)} / ${nm(q)} affection ${rl?.f.affection}`);
  const d = dossier(w, any.id);
  say(!!d && (d.intel < 2 || (d.friends?.length ?? 0) > 0), 'a friend shows on the file at intel 2');
}
void pl; void friendBar; void makeFriends; void tieOf;
if (failures) { console.log(`\n${failures} FAILED`); process.exit(1); }
console.log('\nall ok');
