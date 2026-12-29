// What a captain can be given. Money he can get anywhere. What he cannot get anywhere is an arrest with a face on it, and a
// house has plenty: one of its own who will do the time, the boy who robs its shops, a table it can spare, or somebody
// else's man. The last is worth the most, and it is also what an informer does. The street has one word for both.
import type { Outfit, Person, Seat, Venue } from '../types';
import { has, isAlive, isInside, loyalty, P, remember, skill, type Ctx } from '../world';
import { first, He, he, him, his, nm } from '../text';
import { grantFavour } from '../favours';
import { members } from '../outfits';
import { atWar } from '../ops';
import {
  cap, cost, dealOf, forceOf, holderOf, house9, lim, mine, money, note, owes, pinch, placesOn, preOf, answersFor, seePre, short, sideOf, spend, trustIn, youOwe, type Mine,
} from './kit';
import { marksOf, moveSentiment, raidOn } from './precinct';

export interface Sub { key: string; label: string; hint?: string }
export interface Give { key: string; label: string; hint: string; block?: string; cost?: number; subs?: Sub[] }

const cooling = (w: Ctx['w'], k: string) => (w.player.cool?.[k] ?? 0) > w.day;
const cool = (w: Ctx['w'], k: string, days: number) => { (w.player.cool ??= {})[k] = w.day + days; };

/** Men of his own the player could ask: the ones he brought in, his crew, or anybody at the bottom of the table if he runs it. */
export function volunteers(w: Ctx['w'], m: Mine, n = 3): Person[] {
  const guys = new Set(w.player.guys ?? []);
  return members(w, m.o).filter((q) => q.id !== m.p.id && (q.rank === 'associate' || q.rank === 'soldier') && !isInside(w, q) && q.houseId !== m.p.houseId && w.day - q.born > 18 * 365
    && (m.top || q.sponsor === m.p.id || q.pledge?.to === m.p.id || guys.has(q.id) || (m.p.rank === 'capo' && q.capo === m.p.id)))
    .sort((a, b) => (a.rank === 'associate' ? 0 : 20) + a.standing * 0.4 - loyalty(w, a.id, m.p.id) * 0.3 - ((b.rank === 'associate' ? 0 : 20) + b.standing * 0.4 - loyalty(w, b.id, m.p.id) * 0.3) || a.id - b.id).slice(0, n);
}
/** What it costs to keep a man's people while he is away for you. */
export const keepCost = (w: Ctx['w'], q: Person) => cost(w, 90 + (q.spouse !== undefined ? 60 : 0) + Math.min(4, q.children.length) * 25);

/** Outfits the player could give him instead: whoever has a door on his ground. */
export const others = (w: Ctx['w'], s: Seat, m: Mine): Outfit[] => marksOf(w, s, seePre(w, s)).map((k) => k.o).filter((o) => o.id !== m.o.id)
  .sort((a, b) => (m.o.grudges?.[b.id] ?? 0) - (m.o.grudges?.[a.id] ?? 0) || a.id - b.id).slice(0, 4);

/** Everything the player could put in front of this captain today. */
export function givesFor(w: Ctx['w'], s: Seat): Give[] {
  const m = mine(w), h = holderOf(w, s);
  if (!m || !h) return [];
  const out: Give[] = [], side = sideOf(h), short9 = m.p.rank === 'associate';
  const vs = volunteers(w, m), rs = others(w, s, m), ps = placesOn(w, m.o.id, s).filter((v) => answersFor(w, m, v));
  out.push({ key: 'own', label: 'One of your own, who will do the time', hint: `A few weeks inside for him, and you look after his people. ${cap(he(h))} will remember who sent him.`, block: vs.length ? undefined : 'You have nobody you could ask.', subs: vs.map((q) => ({ key: String(q.id), label: nm(q), hint: `${q.rank === 'soldier' ? 'a soldier' : 'an associate'}, ${money(keepCost(w, q))} for his people` })) });
  out.push({ key: 'nobody', label: 'The boy who has been robbing your shops', hint: 'Nobody will miss him but his mother. A small thing, and the shopkeepers will like it.', block: cooling(w, `fnob:${s.id}`) ? 'You have given him one of those already this season.' : undefined });
  if (rs.length) out.push({ key: 'rival', label: 'Somebody else\'s man', hint: `The best present there is. If it is traced to you, ${rs.length === 1 ? rs[0].name : 'they'} will not forget it, and your own table may start to wonder about your luck.`, block: short9 ? 'An associate who knows that much about other people\'s business should not say so.' : cooling(w, `friv:${s.id}`) ? 'He is still busy with the last one.' : undefined, subs: rs.map((o) => ({ key: String(o.id), label: cap(o.name), hint: atWar(w, o.id, m.o.id) ? 'you are at war with them' : undefined })) });
  if (ps.length && !short9) out.push({ key: 'staged', label: 'A table of your own, for the photographers', hint: 'You choose which door and what is behind it. The place is shut for about three weeks.', subs: ps.slice(0, 5).map((v) => ({ key: String(v.id), label: cap(v.name) })) });
  if (side === 'front' && !short9) { const n = cost(w, 420); out.push({ key: 'headline', label: 'A warehouse with something in it', hint: 'Forty crates and nobody home. He finds it himself, with a man from the paper beside him.', cost: n, block: short(w, n) ?? (cooling(w, `fhead:${s.id}`) ? 'He cannot find a warehouse every month.' : undefined) }); }
  const g = cost(w, 120);
  out.push({ key: 'gift', label: side === 'school' ? 'Something for the widows\' fund' : 'Something in an envelope, for no reason', hint: side === 'school' ? 'He will not touch it himself. The fund will.' : 'Christmas, or his daughter, or the boat.', cost: g, block: short(w, g) ?? (cooling(w, `fgift:${h.id}`) ? 'He had something from you not long ago. Twice would look like a reason.' : undefined) });
  return out;
}

/** It went over well: his numbers, his trust, and, when he needed it badly, a debt. */
function pleased(c: Ctx, s: Seat, m: Mine, need: number, trust: number, what: string, count = true): string {
  const { w } = c, x = preOf(w, s), h = holderOf(w, s)!, had = x.need, d = dealOf(w, s);
  x.need = lim(x.need - need);
  if (d) { d.trust = lim(d.trust + trust * (1 - d.trust / 130)); if (count) { d.gave = w.day; d.men = (d.men ?? 0) + 1; } }
  else remember(w, h.id, m.p.id, { kind: 'esteem', act: 'gave_an_arrest', w: trust * 0.8 });
  if (count) x.gave = w.day;
  const open = owes(w, h), big = had >= 62 && need >= 30;
  if (had < 34 && need < 40) return ` ${He(h)} did not need it this month, and took it anyway.`;
  if (open && (open.size !== 'small' || !big)) return ` ${He(h)} owes you already. ${He(h)} made a face, like a man adding.`;
  // the player owed him one, and this was it
  const debt = youOwe(w, h);
  grantFavour(c, m.p, h, big ? 'large' : 'small', what);
  if (debt && !owes(w, h)) return ` That squares what you owed ${him(h)}.`;
  return big ? c.rng.pick([` ${He(h)} slept that night, ${his(h)} wife says, for the first time since the figures came out. ${He(h)} owes you for this, and ${he(h)} knows how much.`.replace('his wife', h.sex === 'f' ? 'her husband' : 'his wife').replace('her wife', 'her husband'), ` Downtown rang to say well done, which they've never done before. ${He(h)} owes you for this, and ${he(h)} knows how much.`, ` That's a large thing to owe a man, and ${he(h)} didn't pretend it wasn't.`]) : ` ${He(h)} owes you one.`;
}

/** The player's own table counts how often the police have been lucky near him. */
export function whisper(w: Ctx['w'], n: number) { const f = forceOf(w), m = mine(w); if (m) f.whisper = lim((f.whisper ?? 0) + n * (m.p.rank === 'boss' ? 0.4 : 1)); }

export function give(c: Ctx, s: Seat, key: string, sub?: string): string {
  const { w, rng } = c, m = mine(w), h = holderOf(w, s);
  if (!m || !h) return 'There is nobody behind that desk to give anything to.';
  const g = givesFor(w, s).find((x) => x.key === key);
  if (!g || g.block) return g?.block ?? 'Not now.';
  const name = `Captain ${h.last}`;
  if (key === 'own') {
    const q = P(w, Number(sub ?? g.subs?.[0]?.key));
    if (!q || !isAlive(q) || !g.subs?.some((x) => x.key === String(q.id))) return 'He is not there to be asked.';
    const n = keepCost(w, q);
    const no = short(w, n);
    if (no) return no;
    spend(w, n, `${nm(q)}'s people, while ${he(q)} is away`);
    pinch(c, q, rng.int(55, 110));
    remember(w, q.id, m.p.id, { kind: 'debt', act: 'looked_after_inside', w: 9 });
    const tail = pleased(c, s, m, 38, 13, `brought him ${nm(q)} to arrest when his numbers were thin`);
    note(w, `${nm(q)} walked into ${house9(s)} for you, and was arrested on the stairs.`, s.id);
    return rng.pick([
      `${nm(q)} shaved, put on his good shirt and walked into ${house9(s)} with his hands out. ${name} had two men wrestle him to the floor for the photograph. ${first(q)} said he'd have lain down if they'd asked.${tail}`,
      `${first(q)} asked how long, and you told him. He asked who'd feed the dog. By Thursday he was the Tallow Street Bandit, in the newspapers, with his hair over one eye. His mother has bought six copies.${tail}`,
      `It took ${first(q)} an hour to say yes and four hours to say goodbye to his girl. ${name}'s men found him behind the counter they'd been told to look behind, with the gun they'd been told he'd have.${tail}`,
    ]);
  }
  if (key === 'nobody') {
    cool(w, `fnob:${s.id}`, 160);
    const hood = rng.pick(s.hoods), kin = rng.chance(0.18);
    moveSentiment(w, hood, m.o.id, kin ? -2.5 : 1.5, 0.5);
    const tail = pleased(c, s, m, 20, 6, 'gave him the boy who had been robbing the shops');
    return kin
      ? `Two of ${name}'s men picked the boy up with a pocketful of somebody's earrings. He turned out to be the nephew of the woman who does the altar flowers. She crosses the street now when she sees you coming, and she has a great many friends.${tail}`
      : rng.pick([`The boy was nineteen and had done eleven shops in ${w.hoods[hood].name} with the same brick. ${name} was photographed holding the brick.${tail}`, `They found him asleep in a stockroom, on top of what he was stealing. The druggist sent you a bottle of cologne. You gave it to somebody you don't like.${tail}`]);
  }
  if (key === 'rival') {
    const r = w.outfits[Number(sub ?? g.subs?.[0]?.key)];
    if (!r || r.dissolved) return 'They are not there to be given.';
    cool(w, `friv:${s.id}`, 100);
    return handOver(c, s, m, r);
  }
  if (key === 'staged') {
    const v = w.venues.find((q) => q.id === Number(sub ?? g.subs?.[0]?.key));
    if (!v || v.owner !== m.o.id) return 'That place is not yours to offer.';
    const b = raidOn(c, s, m.o, [v], { days: [16, 26], arrest: 0, staged: true });
    const tail = pleased(c, s, m, 4, 9, `let him raid ${v.name} for the photographers`);
    return `You had the good tables carried out of ${v.name} in the afternoon and two bad ones carried in. ${name} arrived at ten with ${rng.pick(['a man from the Ledger', 'an axe with a ribbon still on it', 'nine men and a lantern'])} and found ${b.seized ? money(b.seized) : 'eleven dollars'} and a deck with fifty-one cards. He was in the paper by breakfast, frowning at it.${tail}`;
  }
  if (key === 'headline') {
    spend(w, g.cost!, 'a warehouse, and what was in it');
    cool(w, `fhead:${s.id}`, 240);
    h.standing = Math.min(100, h.standing + 5);
    const tail = pleased(c, s, m, 34, 15, 'let him find a warehouse with forty crates in it');
    return `The padlock was new, so that it would photograph. ${name} broke it on the third swing, in his dress uniform, and discovered forty crates that you'd had to buy from a man in Fennel Meadow at a very poor price. ${rng.pick(['The headline had his name in it, spelled right.', 'He told the reporters it was the result of eight months\' patient work.', 'His wife has had it framed.'])}${tail}`;
  }
  // an envelope for no reason
  spend(w, g.cost!, sideOf(h) === 'school' ? 'the widows\' fund' : `something for ${nm(h)}`);
  cool(w, `fgift:${h.id}`, 180);
  const d = dealOf(w, s), t = trustIn(w, h, s);
  if (sideOf(h) === 'school') { if (d) d.trust = lim(d.trust + 5); else remember(w, h.id, m.p.id, { kind: 'esteem', act: 'gave_to_the_fund', w: 5 }); return `${money(g.cost!)} went into the box at the back of ${house9(s)}, for the widows. ${name} watched you do it. ${He(h)} said the fund was grateful. ${He(h)} did not say anybody else was.`; }
  if (d) d.trust = lim(d.trust + 8 * (1 - t / 120)); else remember(w, h.id, m.p.id, { kind: 'esteem', act: 'did_business', w: 6 });
  return rng.pick([
    `${name} opened the drawer, and the envelope went in, and ${he(h)} went on talking about ${his(h)} knees. It was a warm conversation, for that room.`,
    `You sent it with a ham. ${name} rang to say thank you for the ham. ${He(h)} said it was the best ham ${he(h)}'d ever had, twice, so that you'd know ${he(h)} had counted it.`,
  ]);
}

/** Somebody else's man, or their door, given to a captain. The most valuable thing on the table and the most dangerous. */
export function handOver(c: Ctx, s: Seat, m: Mine, r: Outfit): string {
  const { w, rng } = c, h = holderOf(w, s)!, x = preOf(w, s), d = dealOf(w, s);
  const places = placesOn(w, r.id, s).sort((a, b) => b.tier - a.tier || a.id - b.id).slice(0, rng.chance(0.4) ? 2 : 1);
  const wits = skill(m.p, 'cunning');
  if (!places.length) return `${r.name} had nothing open there by the time anybody looked.`;
  const need0 = x.need;
  const b = raidOn(c, s, r, places, { arrest: 0.85, days: [45, 120] });
  x.need = need0;   // what it was worth to him is counted below
  const tail = pleased(c, s, m, 46, 14, `handed him ${b.taken[0] ? nm(b.taken[0]) : `${places[0].name}, and everybody in it`}`);
  whisper(w, 13);
  const traced = rng.chance(lim(0.36 - wits * 0.014 - (d && d.trust >= 60 ? 0.08 : 0) + (has(h, 'drinker') ? 0.08 : 0), 0.06, 0.5));
  const boss = P(w, r.boss);
  let after = '';
  if (traced) {
    (r.grudges ??= {})[m.o.id] = (r.grudges[m.o.id] ?? 0) + 26;
    if (boss && isAlive(boss)) remember(w, boss.id, m.p.id, { kind: 'betrayal', act: 'gave_to_the_police', w: 30 });
    for (const q of b.taken) if (q.id !== m.p.id) remember(w, q.id, m.p.id, { kind: 'betrayal', act: 'gave_to_the_police', w: 34 });
    whisper(w, 8);
    after = ` A clerk at ${house9(s)} has a cousin, and ${r.name} know who rang.`;
  }
  note(w, `${cap(house9(s))} went through ${places.map((v) => v.name).join(' and ')} on your word.${traced ? ` ${cap(r.name)} know it was yours.` : ''}`, s.id);
  return `${rng.pick([
    `You gave Captain ${h.last} an address, a night and which window was painted shut.`,
    `It was written on the back of a race card, with no name on it. Captain ${h.last} read both sides.`,
    `You mentioned ${places[0].name} to Captain ${h.last} the way a man mentions a restaurant.`,
  ])} ${b.text}${tail}${after}`;
}
export type { Venue };
