// Who lives where in one neighbourhood, for the model of it on the City page: the front doors the player could put a name to, each with its
// street, how big a place it is and who sleeps behind it. His own door is always there. Everybody else is counted and never named.
import { HOODS } from './data/places';
import { rules } from './ext';
import { members } from './outfits';
import { reach } from './orgview';
import { intelOn, ref, sources } from './view';
import { patternOf } from './view2';
import type { BlockHome, HoodBlock } from './viewtypes';
import { age, ensureIndex, grudgeLevel, isAlive, P } from './world';
import type { Person, World } from './types';

const MOST = 44;
/** Still at home with a parent: a child, or grown and single and not in the life. */
const atHome = (w: World, p: Person) => p.spouse === undefined && p.outfitId === null && age(w, p) < 25;
/** Whose name is on the door, when the edition keeps no addresses of its own. */
function doorOf(w: World, p: Person, deep = 0): Person {
  if (deep < 3 && atHome(w, p)) { const up = [P(w, p.father), P(w, p.mother)].find((q) => isAlive(q) && q.hood === p.hood); if (up) return doorOf(w, up, deep + 1); }
  const s = P(w, p.spouse);
  if (isAlive(s) && s.hood === p.hood) return s.id === w.player.charId || (p.id !== w.player.charId && s.id < p.id) ? s : p;
  return p;
}
const GRADES: [number, 0 | 1 | 2][] = [[1400, 2], [220, 1], [-Infinity, 0]];
const WORD = ['A room', 'A flat', 'A house', 'A big house'];
/** How big the player's own place is, by what he has bought: two rooms, a flat, a house, a big house. */
const own = (w: World): 0 | 1 | 2 | 3 => { const h = w.player.spend?.home ?? []; return h.includes('address3') ? 3 : h.includes('address2') ? 2 : h.includes('address1') ? 1 : 0; };

export function blockView(w: World, id: number): HoodBlock {
  const def = HOODS[id], pl = w.people[w.player.charId], src = sources(w), pat = patternOf(w), fog = w.player.fog, far = pl ? reach(pl.rank) : 50;
  const here = [...ensureIndex(w).alive].map((x) => w.people[x]).filter((p) => p.hood === id);
  const friends = new Set(pl?.friends ?? []), rivals = new Set(pl?.rivals ?? []);
  const keeps = new Set(w.venues.filter((v) => v.hood === id).flatMap((v) => [v.proprietor, v.manager]).filter((x): x is number => x !== undefined));
  /** Why the player would know this door, strongest first. Nothing: he wouldn't. */
  const toneOf = (p: Person): BlockHome['tone'] | undefined => {
    if (pl && p.id === pl.id) return 'you';
    if (pl && p.houseId === pl.houseId) return 'kin';
    if (friends.has(p.id)) return 'friend';
    if (rivals.has(p.id) || (pl && grudgeLevel(w, p.id, pl.id) !== 'none' && intelOn(w, p.id, src).level >= 1)) return 'rival';
    if (p.outfitId !== null) {
      const mine = pl?.outfitId === p.outfitId, lead = p.rank === 'boss' || p.rank === 'underboss' || p.rank === 'consigliere' || p.rank === 'capo';
      if (mine) return 'ours';
      if (!fog || lead || p.standing >= far || intelOn(w, p.id, src).level >= 1) return 'theirs';
      return undefined;
    }
    if (p.role === 'patrolman' || p.role === 'detective') return intelOn(w, p.id, src).level >= 1 ? 'law' : undefined;
    if (keeps.has(p.id)) return 'shop';
    return intelOn(w, p.id, src).level >= 2 ? 'known' : undefined;
  };
  const RANK: Record<NonNullable<BlockHome['tone']>, number> = { you: 0, kin: 1, ours: 2, friend: 3, rival: 4, theirs: 5, law: 6, shop: 7, known: 8 };
  const doors = new Map<string, { door: Person; at: string; all: Person[]; tone?: BlockHome['tone'] }>();
  for (const p of here) {
    const said = rules.address(w, p), door = said ? undefined : doorOf(w, p);
    // the edition's own address already says whose door it is: everybody behind it has the same one
    const street = def.streets[((door ?? p).id * 7 + id * 3) % def.streets.length];
    const at = said ?? `${WORD[door!.id === pl?.id ? own(w) : GRADES.find(([k]) => door!.wealth >= k)![1]]} ${street.startsWith('the ') ? `behind ${street}` : `at ${1 + (((door!.id * 37 + id * 11) % 180 + 180) % 180)} ${street}`}`;
    const key = at.replace(/^.*? (at|behind) /, '$1 ');
    const row = doors.get(key) ?? { door: door ?? p, at, all: [] };
    const tone = toneOf(p);
    if (tone && (!row.tone || RANK[tone] < RANK[row.tone])) { row.tone = tone; row.door = p; if (tone === 'you' || !/spare room/.test(at)) row.at = at; }
    row.all.push(p); doors.set(key, row);
  }
  const homes: BlockHome[] = [];
  let unknown = 0;
  for (const [key, d] of doors) {
    if (!d.tone) { unknown++; continue; }
    const street = def.streets.find((s) => d.at.endsWith(s)) ?? def.streets[0];
    const grade = d.tone === 'you' ? own(w) : /big house/i.test(d.at) ? 3 : /house/i.test(d.at) ? 2 : /flat/i.test(d.at) ? 1 : 0;
    // behind a known door, the player knows the ones he would know anyway, and the rest are counted
    const named = d.all.filter((p) => p.id === d.door.id || toneOf(p) || p.spouse === d.door.id).sort((a, b) => Number(b.id === d.door.id) - Number(a.id === d.door.id) || b.standing - a.standing || a.id - b.id).slice(0, 6);
    const o = d.door.outfitId !== null ? w.outfits[d.door.outfitId] : undefined;
    homes.push({ key, at: d.at, street, grade, tone: d.tone, people: named.map((p) => ref(w, p, src)), more: d.all.length - named.length, pattern: o && !o.dissolved ? pat.get(o.id) : undefined, outfit: o && !o.dissolved ? o.name : undefined });
  }
  homes.sort((a, b) => RANK[a.tone] - RANK[b.tone] || b.people[0].standing - a.people[0].standing || a.people[0].id - b.people[0].id);
  const shown = homes.slice(0, MOST);
  const men = Object.values(w.outfits).filter((o) => !o.dissolved).reduce((n, o) => n + members(w, o).filter((p) => p.hood === id).length, 0);
  return { streets: [...def.streets], pop: def.pop, homes: shown, others: unknown + homes.length - shown.length, men };
}
