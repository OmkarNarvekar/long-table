// What the street calls him. Every month what he is and what he has done pull at a few lines (love, fear, money and the rest), the
// kind of man that fits best becomes his name, and each kind has something waiting for it. Also the road for the ones who reach:
// the car that pulls up, the dinner, and the rules the winner writes for the whole city.
import { Caller, type Offer } from '../directors/caller';
import { YEAR } from '../calendar';
import { murder } from '../acts';
import { crewMen } from '../crews';
import { enlistable, washesFor } from './reach';
import { liveOutfits, outfitStrength, splitOutfit } from '../family';
import { addHeat as manHeat } from '../law';
import { fillSeat } from '../outfits';
import { sentiment } from '../street';
import { first, he, him, his, nm } from '../text';
import type { Person, World } from '../types';
import { age, chron, gainTrait, isAlive, isInside, loyalty, P, remember, skill, type Ctx } from '../world';
import { cap, cornerOf, deed, earn, era, lim, mark, me, myOutfit, odds, oldMan, once, say, spend } from './kit';
import { ownPlaces } from './raids';
import type { Axis, TypeKey } from './types';
import { fitsOf, TYPES } from './types2';

type Raise = (c: Ctx, kind: string, ctx: Record<string, string | number>) => void;
export const nameHooks: { raise?: Raise } = {};

/** What he plainly is, pulling slowly at what he is taken for. */
function drift(w: World) {
  const k = cornerOf(w), pl = me(w), a = k.axis, own = ownPlaces(w), o = myOutfit(w), s = o ? sentiment(w, k.hood, o.id) : undefined, old = oldMan(w);
  const to = (x: Axis, n: number, by = 0.05) => { a[x] = lim((a[x] ?? 0) + (lim(n, 0, 100) - (a[x] ?? 0)) * by, 0, 100); };
  const t = (key: string, n: number) => (pl.traits.includes(key) ? n : 0);
  to('love', 12 + (s?.respect ?? 0) * 0.7 + t('generous', 18) + t('merciful', 10) + t('familyman', 6) - t('cruel', 15));
  to('fear', 6 + (s?.fear ?? 0) * 0.6 + Math.min(45, pl.kills * 7) + t('cruel', 15) + t('hotblooded', 8) + t('hardened', 8));
  to('money', 8 + own.length * 5 + (pl.wealth > era(w, 3000) ? 12 : 0) + (pl.wealth > era(w, 15000) ? 15 : 0) + k.angles.filter((x) => x.pay).length * 8 + (k.holds?.length ?? 0) * 4 + t('greedy', 12) + skill(pl, 'acumen'));
  to('secrets', 5 + skill(pl, 'cunning') + k.regs.length * 5 + own.filter((v) => k.rooms[v.id] === 'listen').length * 8 + t('patient', 5) + (w.deniables ?? []).filter((id) => P(w, id)?.cutout?.by === pl.id).length * 4);
  to('family', old ? 10 + loyalty(w, pl.id, old.id) * 0.5 + pl.standing * 0.3 + t('oldschool', 12) + t('standup', 10) - k.env.sus * 0.3 : 22);
  to('friends', 5 + k.partners.length * 20 + (pl.friends?.length ?? 0) * 6);
  to('self', 5 + t('ambitious', 14) + t('twofaced', 25) + t('lonewolf', 8) + t('envious', 6) + (k.env.give === 'half' ? 18 : k.env.give === 'less' ? 9 : 0));
  to('reach', own.length * 7 + new Set(own.map((v) => v.hood)).size * 10 + (pl.rank === 'boss' ? 30 : pl.rank === 'underboss' ? 18 : pl.rank === 'capo' ? 10 : 0));
  to('show', own.filter((v) => v.kind === 'nightclub' || v.kind === 'track').length * 18 + skill(pl, 'presence') * 0.8 + t('proud', 8) + t('handsome', 6) + t('spendthrift', 12) - own.filter((v) => v.pit !== undefined).length * 8 + 6);
  to('clean', washesFor(w, own) * 9 + (k.holds ?? []).filter((x) => !x.gone).length * 5 + t('honest', 15) + t('collegeman', 5) + (pl.legit ? 40 : 0) - pl.kills * 4);
}

/** Once a month. */
export function nameMonthly(c: Ctx) {
  const { w, rng } = c, k = cornerOf(w), pl = me(w);
  if (k.char !== pl.id) return heirs(c);
  drift(w);
  const [top] = fitsOf(k.axis), now = k.type ? fitsOf(k.axis).find((x) => x.k === k.type)!.n : 0;
  if (top.n >= 24 && top.k !== k.type && top.n > now + (k.type ? 7 : 0) && w.day - (k.typeSince ?? -9999) > 300 && w.day - k.since > 240 && !isInside(w, pl)) {
    const t = TYPES[top.k], used = new Set((k.names ?? []).map((x) => x.n)), free = t.nicks.filter((n) => !used.has(n)), n = rng.pick(free.length ? free : t.nicks), was = k.type;
    k.type = top.k; k.typeSince = w.day; k.nick = n; (k.names ??= []).push({ t: top.k, n, d: w.day });
    mark(w, `They started calling you “${n}”. ${t.name}.`);
    nameHooks.raise?.(c, 'cn_name', { t: top.k, n, was: was ?? '' });
    return;
  }
}
/** What his name brings to the door, for the Director to choose from. */
export const NAME_CALLS = new Caller('his name on the street', {
  offers: (c) => {
    const { w, rng } = c, k = cornerOf(w), pl = me(w), t = k.type;
    if (!isAlive(pl) || w.player.auto || k.char !== pl.id || isInside(w, pl)) return [];
    if (t && w.day - (k.typeSince ?? 0) > 2.5 * YEAR && w.day - (k.fell?.[t] ?? -99999) > 12 * YEAR && rng.chance(0.035)) return [{ kind: 'cn_fall', with: { t }, taken: () => { (k.fell ??= {})[t] = w.day; } }];
    return road(c);
  },
});
/** The name passes to whoever comes next: half of what people felt, and what they expect of him. */
function heirs(c: Ctx) {
  const { w } = c, k = cornerOf(w), was = P(w, k.char), pl = me(w), t = k.type;
  for (const x of Object.keys(k.axis) as Axis[]) k.axis[x] = (k.axis[x] ?? 0) * (x === 'love' || x === 'fear' ? 0.6 : 0.3);
  k.char = pl.id; k.typeSince = w.day - 200; k.type = undefined; const nick = k.nick; k.nick = undefined;
  k.env = { ...k.env, sus: 0, expect: 0, credit: 0, give: 'all' }; k.partners = []; k.waiting = []; k.night = undefined; k.road = undefined; k.theft = undefined; k.moved = undefined;
  if (was) mark(w, `${nm(was)} was gone, and the table was yours.`);
  if (was && t && !w.player.auto) nameHooks.raise?.(c, 'cn_heir', { t, n: nick ?? '', who: was.id });
}
/** What the paper and the street say when he dies. */
export function epitaph(w: World, p: Person): string { const k = w.player.corner; return k && k.char === p.id && k.type ? `${TYPES[k.type].epitaph}` : ''; }

// ---------------------------------------------------------------- the road

/** Too much, too soon, and somebody above him has begun to count. */
function road(c: Ctx): Offer[] {
  const { w, rng } = c, k = cornerOf(w), pl = me(w), o = myOutfit(w), a = k.axis, r = (k.road ??= {});
  if (!o || age(w, pl) < 21) return [];
  const boss = P(w, o.boss), top = o.boss === pl.id;
  if (top) { if (r.rules === undefined && !(w.rules ?? []).some((x) => x.by === pl.id) && ruler(w) && rng.chance(0.13)) return [{ kind: 'cn_rules', taken: () => { r.rules = w.day; } }]; return []; }
  if (!isAlive(boss) || boss.houseId === pl.houseId) return [];
  const tall = (a.reach ?? 0) + (a.self ?? 0) * 0.7 + (a.money ?? 0) * 0.5 + k.env.sus * 0.6;
  if (r.ride === undefined && tall > 95 && w.day - k.since > 3 * YEAR && rng.chance(0.045)) return [{ kind: 'cn_ride', matters: 0.9, taken: () => { r.ride = w.day; } }];
  const ready = pl.rank !== 'associate' && (k.partners.length > 0 || (a.friends ?? 0) > 45) && (a.reach ?? 0) > 34 && pl.standing >= 30;
  if (ready && w.day - (r.dinner ?? -99999) > 9 * YEAR && w.day - k.since > 5 * YEAR && w.day - (r.ride ?? -99999) > 200 && !isInside(w, boss) && rng.chance(0.035)) return [{ kind: 'cn_dinner', with: { boss: boss.id }, matters: 0.9, taken: () => { r.dinner = w.day; } }];
  return [];
}
/** Does his word go further than anybody else's? */
export const ruler = (w: World): boolean => { const o = myOutfit(w); return !!o && o.boss === me(w).id && liveOutfits(w).every((x) => x.id === o.id || outfitStrength(w, x) <= outfitStrength(w, o) * 1.05); };

export const rideOdds = (w: World, how: string) => (how === 'run' ? lim(0.2 + skill(me(w), 'nerve') * 0.02 + skill(me(w), 'cunning') * 0.015, 0.1, 0.8) : odds(w, 'presence', 0.12));
export function ride(c: Ctx, how: string): string {
  const { w, rng } = c, k = cornerOf(w), pl = me(w), old = oldMan(w), scar = (n: number) => { pl.health = Math.max(8, pl.health - n); gainTrait(w, pl, 'scarred', 'a ride in somebody\'s car'); once(w, 'ride', 'The night of the car. You walked home from it.'); };
  k.env.sus = Math.max(0, k.env.sus - 40);
  if (how === 'talk' && rng.chance(rideOdds(w, 'talk'))) { deed(w, { friends: 10, reach: 6, fear: 4 }); return 'You talked from the bridge to the gasworks. You talked about his brother. The driver pulled over and sat with his hands on the wheel, and then he took you home. He\'ll say that you got away. You owe him a good deal, and he knows how much.'; }
  if (how === 'run' && rng.chance(rideOdds(w, 'run'))) { deed(w, { reach: 5, fear: 3, self: 4 }); manHeat(pl, 4); return 'You went over a wall and through somebody\'s washing. They drove round for an hour with the windows down, calling your name quite nicely. You\'ve still got a pillowcase.'; }
  scar(how === 'in' ? 32 : 45); deed(w, { fear: 10, reach: 5, family: how === 'in' ? 4 : -4 }); pl.standing = Math.min(100, pl.standing + (how === 'in' ? 5 : 2));
  return `${how === 'in' ? 'You got in, and nobody said anything until the river.' : 'It didn\'t work, and it made them angry.'} They did it on a beach with their coats off. You were told that you were a clever ${pl.sex === 'f' ? 'girl, and that clever girls' : 'boy, and that clever boys'} wait. Then they left you there, and you walked eleven miles. There's a mark on your face that people will ask about once. ${old ? `${nm(old)} sent soup.` : 'Somebody sent soup.'}`;
}

/** Who would go with him if he walked. */
export const wouldFollow = (w: World): Person[] => { const o = myOutfit(w), pl = me(w), boss = P(w, o?.boss); return boss ? crewMen(w, pl.id).concat(enlistable(w)).filter((p, i, l) => l.indexOf(p) === i && isAlive(p) && !isInside(w, p) && loyalty(w, p.id, pl.id) > loyalty(w, p.id, boss.id)) : []; };
export const dinnerOdds = (w: World): number => { const k = cornerOf(w), g = k.partners.find((p) => p.as === 'gun'); return lim(0.28 + k.partners.length * 0.08 + (g ? 0.1 : 0) + skill(me(w), 'nerve') * 0.012 + skill(me(w), 'cunning') * 0.01 + wouldFollow(w).length * 0.015 - k.env.sus / 300, 0.1, 0.85); };
export function dinner(c: Ctx, how: string, bossId: number): string {
  const { w, rng } = c, k = cornerOf(w), pl = me(w), o = myOutfit(w), boss = P(w, bossId);
  if (!o || !isAlive(boss) || o.boss !== boss.id) return 'The table had been cleared by the time that you got there.';
  if (how === 'loyal') { k.env.sus = 0; k.env.credit = Math.min(100, k.env.credit + 40); pl.standing = Math.min(100, pl.standing + 6); deed(w, { family: 20, friends: -20, self: -8 }); for (const p of k.partners) remember(w, p.id, pl.id, { kind: 'betrayal', act: 'cut_loose', w: 14 }); k.partners = []; remember(w, boss.id, pl.id, { kind: 'debt', act: 'took_my_part', w: 24 }); mark(w, `You told ${nm(boss)} everything, over the fish.`); return `You told ${him(boss)} all of it over the fish: the names, the lunches, the date they'd picked. ${nm(boss)} went on eating. When you'd finished ${he(boss)} took your face in ${his(boss)} hands and kissed you, and said that you should have the last clam.`; }
  if (how === 'walk') {
    const men = wouldFollow(w);
    if (men.length < 2) return `You counted who'd come with you, and it was one, and he wanted to ask his wife. You finished your dinner.`;
    const n = splitOutfit(c, o, pl, men, 'who had to wait for whom'); deed(w, { self: 8, reach: 10, family: -20 }); mark(w, `You walked out with ${men.length} men behind you, and they called it ${n.name}.`);
    return `You put your napkin down, and said that you'd enjoyed it very much and that you wouldn't be coming again. ${men.length} men stood up when you did. They're calling it ${n.name}, and by the morning there'll be shooting.`;
  }
  const gun = k.partners.map((p) => ({ p, x: P(w, p.id) })).find((q) => q.p.as === 'gun' && isAlive(q.x))?.x;
  if (rng.chance(dinnerOdds(w))) {
    const name = nm(boss), mr = him(boss);
    murder(c, gun ?? pl, boss, { reason: 'the chair', place: 'a restaurant by the water', scene: 'hit' });
    if (isAlive(pl)) fillSeat(c, o, 'boss', pl);
    deed(w, { fear: 14, reach: 14, self: 10, family: -10 }); mark(w, `You had dinner with ${name}, and got up to wash your hands.`);
    return `You had the clams. You talked about ${his(boss)} garden. At ten past three you got up to wash your hands, and you ran the water for a long time, and you heard all four of them over it. There was sauce on the cloth. When you came out they'd put a napkin on ${mr}, and nobody would look at you, and somebody pulled out the chair.`;
  }
  pl.health = Math.max(6, pl.health - 50); pl.standing = Math.max(0, pl.standing - 22); k.env.sus = 100; remember(w, boss.id, pl.id, { kind: 'wound', act: 'tried_to_kill', w: 55 }); deed(w, { fear: 6, family: -25 });
  if (k.partners.length) k.partners.splice(rng.int(0, k.partners.length - 1), 1);
  mark(w, `You had dinner with ${nm(boss)}, and it went wrong.`);
  return `You got up to wash your hands, and ${first(boss)} got up too. ${cap(he(boss))} said that at ${his(boss)} age you go when you can. There was one shot, through the window, and it hit the coat stand. They took you out through the kitchen. You're alive because somebody wanted to ask you who else, and then the police came about the noise.`;
}

// ---------------------------------------------------------------- the rules

export const RULES: Record<string, { label: string; hint: string; line: string }> = {
  table: { label: '"Nobody goes to war until everybody has sat down."', hint: 'About half the wars in the city never start.', line: 'nobody goes to war until everybody has sat down' },
  bosses: { label: '"No boss is touched. Not by anybody, for anything."', hint: 'In a war, the bosses are left alone. That means you as well.', line: 'no boss is touched' },
  share: { label: '"A quarter goes up. Nobody pays more than that."', hint: 'No family takes more than 25% from its men. They will love you, and the bosses will not.', line: 'nobody pays more than a quarter' },
  quiet: { label: '"No noise in the street. We\'re businessmen."', hint: 'Every racket in the city draws a quarter less heat.', line: 'no noise in the street' },
  powder: { label: '"Nobody touches the powder."', hint: 'No outfit starts selling narcotics. Some of them will hate it.', line: 'nobody touches the powder' },
};
export function writeRule(c: Ctx, k: string): string {
  const { w } = c, x = RULES[k];
  if (!x) return 'Nothing was written down.';
  (w.rules ??= []).push({ k, day: w.day, by: me(w).id, until: w.day + 32 * YEAR });
  deed(w, { reach: 15, love: k === 'share' ? 8 : 0, clean: k === 'quiet' || k === 'powder' ? 5 : 0 });
  mark(w, `The families sat down, and it was agreed: ${x.line}.`);
  chron(w, { kind: 'commission', head: 'The heads of the families agree on a rule', text: `The heads of the families met at a hotel in the mountains, and the snow was bad, and it was settled that ${x.line}. It was ${nm(me(w))} who said it, and the others who nodded.`, people: [me(w).id], houses: [me(w).houseId], weight: 4, public: true });
  return `There were nine of them, and the hotel had run out of veal. You said it once, in an ordinary voice. The eldest looked round the table to see who'd argue, and nobody was looking at him. They were looking at you. It's a rule now, and it'll outlive some of you.`;
}
/** What it cost, for a letter that ends in money. */
export function applyFall(c: Ctx, t: TypeKey, key: string): string {
  const { w } = c, o = TYPES[t].fall.opts.find((x) => x.k === key), pl = me(w), k = cornerOf(w);
  if (!o) return '';
  if (o.cost) { if (o.cost > 0) spend(w, Math.min(Math.max(0, pl.wealth), era(w, o.cost)), low(TYPES[t].fall.title)); else earn(w, era(w, -o.cost), low(TYPES[t].fall.title)); }
  deed(w, o.deed); if (o.standing) pl.standing = lim(pl.standing + o.standing, 0, 100); if (o.heat) manHeat(pl, o.heat); if (o.sus) k.env.sus = lim(k.env.sus + o.sus, 0, 100);
  return pl.sex === 'f' ? o.out.replace('a good boy', 'a good girl') : o.out;
}
const low = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);
export { say };
