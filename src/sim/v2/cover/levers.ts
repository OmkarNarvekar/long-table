// The Back Room's levers for the courthouse, the umbrella and the storm.
import type { CheatDef } from '../cheats';
import { boss, cap, free, me, members, mine, officeOf, orgOf, orgs, raise, type Z } from '../kit';
import { bailOf, nightOn } from '../bail/kit';
import { newHouseFor } from '../../family';
import { makePerson } from '../../gen';
import { taken } from '../room';
import { agree } from '../slips/slips';
import { ASKS_C } from './data/asks';
import { POSTS_C, postOf } from './data/posts';
import { befriend, open } from './friends';
import { coverOf, friends, titleOf } from './state';
import { brew, weekly } from './storm';

const DID = { raid: ['Rang you before a raid', 'Sent somebody else to your door', 'Told you which night'], bench: ['Lost a page about one of yours', 'Spoke to a magistrate', 'Said that somebody was in bed that night'], paper: ['Took a page out of a file', 'Changed a date', 'Said that there wasn\'t any file'], print: ['Kept your name out of a newspaper', 'Lost a photograph', 'Spelt it wrong'], hall: ['Got a padlock taken off', 'Sent an inspector to the wrong street', 'Found a licence that you\'d never asked for'] };
const out = (z: Z) => (!z.o ? 'You need an outfit first.' : !free(z.w, z.me) ? 'Not from where you are.' : nightOn(z.w) ? 'There\'s one on already.' : undefined);
const men = (z: Z) => (z.o ? members(z.w, z.o).filter((p) => free(z.w, p) && p.id !== z.me.id) : []);
const some = (z: Z) => (friends(z.w).length ? undefined : 'You don\'t know anybody yet. Press "Friends in useful places".');
const stranger = (z: Z, sex?: 'm' | 'f') => { const h = newHouseFor(z.c, 'irish', z.me.hood), p = makePerson(z.c, { sex: sex ?? (z.rng.chance(0.5) ? 'm' : 'f'), age: z.rng.int(30, 55), heritage: 'irish', houseId: h.id, last: h.name, hood: z.me.hood, tier: 'full', role: 'clerk' }); h.head = p.id; return p; };
export const coverLevers: { key: string; label: string; tip: string; cheats: Record<string, CheatDef> } = {
  key: 'cover', label: 'THE COURTHOUSE AND THE UMBRELLA', tip: 'Nights at the courthouse, the people who keep the rain off you, and the storms.', cheats: {
    night: { label: 'A night at the courthouse', hint: 'Up to four of yours are in the cage, now.', can: (z) => out(z) ?? (men(z).length ? undefined : 'There\'s nobody to take but you.'), run: (z) => (taken(z.c, z.rng.shuffle(men(z)).slice(0, 4).map((p) => p.id), 'raid', orgOf(z.w, z.o!).hood) ? 'They\'re all in there.' : 'Nobody would take the case.') },
    raid: { label: 'The police are on the stairs', hint: 'The letter about a raid. If somebody in your umbrella can warn you, they may.', can: out, run: (z) => { raise(z.c, 'v2_sweep', { from: -1 }); return 'You can hear them counting the steps.'; } },
    friends: { label: 'Friends in useful places', hint: 'Six of them, and they like you.', run: (z) => { for (const d of z.rng.shuffle(POSTS_C.filter((x) => open(z.w, x))).slice(0, 6)) if (!friends(z.w).some((f) => f.post === d.key)) { const f = befriend(z.c, d, stranger(z, d.sex), z.rng.int(50, 85)); for (let i = 0; i < 3; i++) f.did.push({ d: z.w.day - 200 + i * 60, t: DID[d.keeps[i % d.keeps.length]][i % 3] }); f.load = z.rng.int(20, 60); } return `You know ${friends(z.w).length} of them now.`; } },
    bend: { label: 'One of them wants to stop', hint: 'Whoever\'s carrying the most.', can: some, run: (z) => { const f = [...friends(z.w)].sort((a, b) => b.load - a.load)[0]; f.load = 88; raise(z.c, 'v2_friend_bends', { who: f.id }); return `${titleOf(z.w, f)} would like a word.`; } },
    ask: { label: 'One of them wants something', hint: 'Choose what.', can: some, subs: () => ASKS_C.map((a) => ({ key: a.key, label: cap(a.key) })), run: (z, a) => { const d = ASKS_C.find((x) => x.key === a)!, f = friends(z.w).find((x) => !d.posts || d.posts.includes(x.post)) ?? friends(z.w)[0]; raise(z.c, 'v2_friend_asks', { who: f.id, a }); return 'It\'s in the letters.'; } },
    clouds: { label: 'It smells like rain', hint: 'Somebody downtown starts to wonder who your friends are.', can: (z) => some(z) ?? (coverOf(z.w).storm || coverOf(z.w).clouds ? 'It\'s raining already, or about to.' : undefined), run: (z) => (brew(z.c, 50) ? 'You\'ve got seven weeks.' : 'They\'ve done nothing for you yet that anybody would ask about.') },
    storm: { label: 'And it breaks', hint: 'The first of them is sent for this week.', can: (z) => some(z) ?? (coverOf(z.w).storm ? 'It\'s raining.' : undefined), run: (z) => { const x = coverOf(z.w); if (!x.clouds && !brew(z.c, 1)) return 'They\'ve done nothing for you yet that anybody would ask about.'; x.clouds!.at = z.w.day; weekly(z.c); return 'You\'d better find your hat.'; } },
    dry: { label: 'Everybody\'s had a rest', hint: 'Nobody\'s carrying anything, and they\'re all glad to see you.', can: some, run: (z) => { for (const f of friends(z.w)) { f.load = 0; f.warm = 85; f.south = undefined; } return 'They\'ve all been to the sea.'; } },
    names: { label: 'Names in the book', hint: 'Five more favours, and whoever owes them.', can: (z) => (z.o ? undefined : 'You need an outfit first.'), run: (z) => { officeOf(z.w, z.o!).book += 5; agree(z.c); return 'Five people were surprised to see you.'; } },
    sold: { label: 'Somebody buys one of your bonds', hint: 'If anybody of yours is out on one.', can: (z) => (z.w.v2?.bail?.bonds.some((b) => b.theirs === undefined && b.held === undefined && b.ran === undefined) ? undefined : 'Nobody of yours is out on a bond.'), run: (z) => { const b = bailOf(z.w).bonds.find((q) => q.theirs === undefined && q.held === undefined && q.ran === undefined)!, o = orgs(z.w, 1, 2).find((q) => q !== mine(z.w) && free(z.w, boss(z.w, q))); if (!o) return 'There\'s nobody who\'d want it.'; b.held = o.id; raise(z.c, 'v2_bond_sold', { b: b.id, who: b.who, by: b.by, o: o.id }); return 'It\'s in another drawer.'; } },
    ran: { label: 'Somebody doesn\'t come to court', hint: 'If anybody of yours is out on a bond.', can: (z) => (z.w.v2?.bail?.bonds.some((b) => b.theirs === undefined && b.ran === undefined) ? undefined : 'Nobody of yours is out on a bond.'), run: (z) => { const b = bailOf(z.w).bonds.find((q) => q.theirs === undefined && q.ran === undefined)!; b.ran = z.w.day; z.w.people[b.who].hiding = z.w.day + 90; raise(z.c, 'v2_bond_ran', { b: b.id, who: b.who }); return 'They\'ve called the name three times.'; } },
  },
};
void me; void postOf;
