// Money that the old man may or may not hear about: what comes of the envelope each month, the angles (a person, a place and a need,
// put together before anybody else does it), and the young men in other outfits who he shouldn't be having supper with.
import { YEAR } from '../calendar';
import { murder } from '../acts';
import { addHeat as manHeat } from '../law';
import { addHeat } from '../street';
import { first, He, he, him, His, his, nm } from '../text';
import type { Person, Venue, World } from '../types';
import { age, ensureIndex, has, hoursFor, isAlive, isInside, loyalty, nid, noHours, P, remember, skill, spendHours, type Ctx } from '../world';
import { tell } from './court';
import { $, busy, cap, cornerOf, deed, earn, era, lim, mark, me, monthNo, myOutfit, odds, oldMan, once, pct, purse, rest, rested, say, spendQuiet, yr } from './kit';
import { ownPlaces } from './raids';
import type { Angle, Partner } from './types';

type Raise = (c: Ctx, kind: string, ctx: Record<string, string | number>) => void;
export const moneyHooks: { raise?: Raise } = {};

// ---------------------------------------------------------------- the envelope

/** Once a month, after the places have paid. */
export function envelopeMonthly(c: Ctx) {
  const { w, rng } = c, k = cornerOf(w), e = k.env, old = oldMan(w), pl = me(w), due = e.due, gave = e.gave;
  e.due = 0; e.gave = 0; e.was = { due, gave };
  if (!old || due <= 0) { e.sus = Math.max(0, e.sus - 2); return; }
  const light = 1 - gave / due, sharp = 0.6 + skill(old, 'acumen') / 16;
  if (light > 0.02) { e.sus = lim(e.sus + light * 13 * sharp, 0, 100); e.credit = Math.max(0, e.credit - light * 5); }
  else { e.sus = Math.max(0, e.sus - 2.5); e.credit = lim(e.credit + (light < -0.02 ? 3 : 0.8), 0, 100); if (light < -0.02) e.expect = Math.max(e.expect, gave); }
  // he gets used to it: a man who has been given a quarter over for a year thinks that it is the price
  if (e.expect > 0) { if (gave < e.expect * 0.82) e.sus = lim(e.sus + 1.2, 0, 100); e.expect *= 0.985; }
  if (light < -0.02 && monthNo(w) % 6 === 0) {
    remember(w, old.id, pl.id, { kind: 'esteem', act: 'paid_over', w: 6 });
    const peers = [...ensureIndex(w).alive].map((id) => w.people[id]).filter((p) => p.outfitId === pl.outfitId && p.rank === pl.rank && p.id !== pl.id && !has(p, 'humble'));
    if (peers.length) remember(w, rng.pick(peers).id, pl.id, { kind: 'slight', act: 'showed_them_up', w: 5 });
  }
  if (e.sus > 45 && (e.warned ?? -9999) < w.day - 240 && rng.chance((e.sus - 40) / 200)) { e.warned = w.day; moneyHooks.raise?.(c, 'cn_short', { who: old.id, n: Math.round(e.sus) }); }
}
/** Taking the stash out in the open. It is his own money, and people have eyes. */
export function openStash(c: Ctx): string {
  const { w } = c, e = cornerOf(w).env, n = e.stash;
  if (n <= 0) return 'There is nothing in it.';
  e.stash = 0; earn(w, n, 'out of the tin'); e.sus = lim(e.sus + lim(n / era(w, 90), 2, 16), 0, 100); deed(w, { show: 3, self: 2 });
  return say(w, `You had ${$(n)} in a biscuit tin and now you've got it in your pocket. You bought a coat. Four people have told you how well it hangs, and one of them works for ${oldMan(w) ? nm(oldMan(w)!) : 'nobody in particular'}.`);
}

// ---------------------------------------------------------------- the angles

interface AngleDef { k: string; name: string; from?: number; to?: number; who: (w: World, p: Person) => boolean; tell: string; do: string; skill: 'cunning' | 'presence' | 'acumen' | 'nerve'; cost: number; pay: number; won: string; lost: string; copy: string }
const role = (...r: string[]) => (_w: World, p: Person) => r.includes(p.role), widow = (w: World, p: Person) => p.sex === 'f' && age(w, p) > 38 && !isAlive(P(w, p.spouse)) && p.role !== 'child';
/** {n} and the rest is the person it turns on, {p} the place, {h} the neighbourhood. */
export const ANGLES: AngleDef[] = [
  { k: 'ice', name: 'The ice', to: 1945, who: role('dockworker', 'shopkeeper'), tell: '{n} pays three times what ice costs on the other side of the river. So does everybody in {h}. There\'s an ice house by {p} that\'s been shut since the owner drowned.', do: 'Open the ice house', skill: 'acumen', cost: 160, pay: 42, won: 'There\'s sawdust on the pavement and a horse called Winter. In August they\'d have paid you in children.', lost: 'It melted. It turns out that there was a reason for the roof.', copy: 'Three more ice carts have turned up, and one of the horses is also called Winter.' },
  { k: 'widow_barn', name: 'The widow\'s warehouse', who: widow, tell: '{n} has been left a warehouse and doesn\'t know what to do with it. It\'s got a rail siding and no neighbours, two streets from {p}. She thinks that it might do for dances.', do: 'Rent it from her, and be very kind', skill: 'presence', cost: 120, pay: 46, won: 'She\'s had flowers every Friday. Things come in by rail at two in the morning, and she believes that it\'s cheese.', lost: 'Her son came home. He\'s a customs officer.', copy: 'There\'s another man sending her flowers, and his are bigger.' },
  { k: 'night_school', name: 'Papers for sale', who: role('clerk', 'teacher'), tell: '{n} fills in forms all day at the licence office, and is owed four months\' pay. Everybody in {h} needs a paper of some kind, and they\'re all queueing at the one window.', do: 'Open a second window', skill: 'cunning', cost: 70, pay: 34, won: 'It\'s round the back of {p}, from eight till midnight. The queue\'s shorter, and the stamp is the same stamp.', lost: '{f} got frightened and stamped everything “void”, including {his} own hand.', copy: 'The first window has started charging as well.' },
  { k: 'flowers', name: 'Flowers for the dead', who: (_w, p) => p.role === 'shopkeeper' || p.role === 'seamstress', tell: 'There are eleven funerals a week in this part of town, and they all want lilies by nine. {n} has worked out that there\'s only the one man who sells them, and he hates getting up.', do: 'Get up earlier than he does', skill: 'acumen', cost: 90, pay: 32, won: 'You own the lilies. They go out on Friday in the hearse and they come back on Saturday in the hearse, and nobody has counted.', lost: 'It was a very good week for health.', copy: 'The undertakers have clubbed together and bought a field.' },
  { k: 'strike', name: 'The other side of the strike', to: 1985, who: role('unionman', 'dockworker'), tell: '{n} says they\'ll be out by the first of the month, and that everything on the pier is going to sit there. There\'s fruit on it. There\'s a shed at {p} with a door on the wrong side of the picket line.', do: 'Use the door', skill: 'nerve', cost: 110, pay: 60, won: 'You moved nine thousand bananas by hand, in the dark. Both sides think that you were with them.', lost: 'It was settled in an afternoon. You\'re the owner of some very ripe bananas.', copy: 'They\'ve found the door.' },
  { k: 'judge', name: 'The judge\'s bad knee', who: role('judge', 'lawyer'), tell: '{n} can\'t manage the stairs at the club any more, and still likes a game. There\'s a room on the ground floor at {p}. {He} knows six others with knees.', do: 'Fit out a quiet room for seven old men', skill: 'presence', cost: 210, pay: 44, won: 'They play for matches until ten, and then they don\'t. You\'ve never heard so much law in your life.', lost: '{f} came once, looked at the wallpaper, and said that {he} had sentenced a man for less.', copy: 'Somebody has opened a room with a lift.' },
  { k: 'rags', name: 'What the factory throws away', to: 1990, who: role('seamstress', 'homemaker'), tell: '{n} sews collars at the factory, and says that what gets swept up at night would dress a family. They pay a man to burn it. The man drinks at {p}.', do: 'Buy the sweepings', skill: 'acumen', cost: 80, pay: 36, won: 'Forty women in {h} are sewing for you. It says “Paris” on the label. It doesn\'t say which one.', lost: 'It was mostly buttons.', copy: 'The factory has worked out what it was burning.' },
  { k: 'milk', name: 'The milk round', to: 1965, who: role('shopkeeper', 'homemaker', 'baker'), tell: '{n} says that the milk\'s blue. It\'s half water by the time that it gets to {h}, and there are babies. There\'s a farmer, a cousin of somebody at {p}, who tips his down the drain because nobody will truck it.', do: 'Truck it', skill: 'nerve', cost: 170, pay: 40, won: 'It comes at five, and it\'s got cream on. The mothers bless you, and you\'re making a cent and a half a quart.', lost: 'The milk trust tipped the truck over. There were cats there for a week.', copy: 'The milk trust has cut its price, and the milk\'s white all of a sudden.' },
  { k: 'song', name: 'The song on the jukebox', from: 1938, to: 1985, who: (w, p) => age(w, p) < 32 && !['child', 'student'].includes(p.role), tell: '{n} has a cousin who has made a record, and nobody\'ll play it. You know someone with machines. There\'s one in {p}, and it only takes nickels, and it only plays what\'s in it.', do: 'Put the record in all of them', skill: 'presence', cost: 100, pay: 45, won: 'They hated it for a week, and now you can hear it through walls. You own a third of it, and the cousin has bought a scarf.', lost: 'There\'s a trombone on it. People have been kicking the machines.', copy: 'Everybody has got a cousin with a record.' },
  { k: 'tyres', name: 'What you can\'t get', from: 1942, to: 1946, who: () => true, tell: 'There\'s not a tyre in the city, says {n}, except on the hearses. The hearses are kept behind {p}, and they only go out in the mornings.', do: 'Borrow them in the afternoons', skill: 'cunning', cost: 60, pay: 70, won: 'They\'re back by six, a little warm. There\'s a doctor in {h} who\'s never been late since.', lost: 'There was a late funeral. The widow had to be taken on a tram.', copy: 'Somebody has found out how to do it with an ambulance.' },
  { k: 'gas', name: 'The nickel on the gallon', from: 1974, to: 1990, who: role('clerk', 'shopkeeper', 'landlord'), tell: 'The tax on a gallon gets paid by whoever sold it last. {n} does the books for three pumps, and {he} has noticed that if a company sells it and then closes, nobody did.', do: 'Open a company, and close it', skill: 'cunning', cost: 260, pay: 95, won: 'You\'ve opened eleven of them, and they\'ve all been very sad failures. The president of the last one was the dog at {p}.', lost: 'The state sent a man to see the president. The dog bit him.', copy: 'There are nineteen people at it, and the state has bought a bigger calculator.' },
  { k: 'video', name: 'Films by the night', from: 1980, to: 2002, who: (w, p) => age(w, p) < 50, tell: '{n} went to the pictures, and sat with a coat on {his} lap, and there was a camera in the coat. It\'s a bit crooked, and somebody gets up in the middle. There\'s a wall at {p} with nothing on it.', do: 'Put shelves on the wall', skill: 'acumen', cost: 130, pay: 55, won: 'They\'re out before the film is. People have got fond of the man who gets up.', lost: 'It was upside down, and nobody noticed till the Monday.', copy: 'There\'s a shop with a carpet, and they give you popcorn.' },
  { k: 'cards_phone', name: 'Calling home', from: 1988, to: 2010, who: () => true, tell: '{n} spends more on ringing {his} mother than on rent. So does everybody who gets off the bus at {p}. You can buy the minutes by the ton, it seems, if you know who to ask.', do: 'Sell them by the card', skill: 'acumen', cost: 200, pay: 62, won: 'Twenty minutes for five dollars. It cuts off at nineteen, and they always ring back.', lost: 'They were all for the one island. It has eleven telephones on it.', copy: 'They\'re in every shop, and they\'ve got flags on.' },
  { k: 'bootleg_bake', name: 'The bakery at night', to: 1933, who: role('baker', 'shopkeeper'), tell: 'Yeast, sugar and a good chimney, says {n}, and nobody ever asked a baker why he was up at three. {p} is only round the corner, and very thirsty.', do: 'Bake something else at three', skill: 'nerve', cost: 140, pay: 58, won: 'The rolls have never been better, and there\'s a line for them at midnight.', lost: 'It went up at ten past three. {f} is all right. You\'ll have to buy {him} some eyebrows.', copy: 'Every chimney in {h} is going by midnight.' },
  { k: 'parking', name: 'The empty lot', from: 1950, who: role('landlord', 'homemaker', 'retired'), tell: 'There\'s nothing on the lot by {p} but a mattress. {n} thinks that it belongs to the city, and the city thinks that it belongs to {him}. There are four hundred cars going round and round it every Saturday.', do: 'Put a boy on it with a flag', skill: 'presence', cost: 50, pay: 38, won: 'He\'s got a hut now, and a hat. When people ask whose it is, he points up.', lost: 'It belonged to the bishop.', copy: 'The city has found the deed. It was in the hut.' },
  { k: 'tickets', name: 'The front row', from: 1955, who: (w, p) => age(w, p) < 60, tell: '{n} cleans the box office. Six hundred seats are never put on sale, {he} says. They\'re in a drawer, for people who might be offended. Nobody\'s been offended since the spring.', do: 'Empty the drawer', skill: 'cunning', cost: 110, pay: 52, won: 'They go for four times the price, outside {p}, to people who tell you that you\'re a crook. They say it while they\'re paying.', lost: 'You had the whole of row A for a lecture upon drains.', copy: 'They\'ve got a machine that sells them, and it\'s more of a crook than you are.' },
  { k: 'nurse', name: 'The bills nobody reads', from: 1967, who: role('clerk', 'homemaker', 'teacher'), tell: 'The government pays for wheelchairs, says {n}. {He} types up the forms. Nobody goes to see if there\'s anybody in the chair.', do: 'Order some wheelchairs', skill: 'cunning', cost: 150, pay: 74, won: 'You\'ve got two hundred of them. They\'re all one wheelchair. It\'s at {p}, and people sit in it to play cards.', lost: 'They sent the wheelchairs. All of them. They\'re in the street.', copy: 'There was something on the television about wheelchairs.' },
  { k: 'fish', name: 'Friday\'s fish', to: 1995, who: role('dockworker', 'shopkeeper', 'homemaker'), tell: 'It\'s off the boat at four and it\'s on the stall at nine, and {n} has been wondering what happens to it for five hours. It sits in the one shed, waiting for a man to say that it can go.', do: 'Be the man', skill: 'nerve', cost: 100, pay: 43, won: 'You stand there at four, in boots, and you say, “It can go.” It\'s the best job that you\'ve ever had.', lost: 'He was already the man. He had a hook.', copy: 'They\'ve built another shed.' },
  { k: 'baby', name: 'The insured building', who: role('landlord', 'shopkeeper'), tell: '{n} has a building that\'s worth a good deal more when it isn\'t there. {He} said it to the ceiling. It\'s two doors from {p}, and there\'s nobody living in it, {he} made a point of that.', do: 'See to the wiring', skill: 'nerve', cost: 40, pay: 50, won: 'You\'ve been told of four more with terrible wiring. You went round first, each time, and knocked on every door.', lost: 'It rained. You\'ve never seen such rain.', copy: 'The insurance company has hired a man with a nose.' },
];
const ADEF = new Map(ANGLES.map((x) => [x.k, x]));
const seat = (w: World) => { const o = me(w).outfitId; return new Set([...ownPlaces(w).map((v) => v.hood), cornerOf(w).hood, ...(o === null ? [] : [])]); };
export const angleText = (w: World, a: Angle, t: string) => tell(t.replace(/(^|[.!?] )\{p\}/g, (_, q: string) => q + cap(a.place)).replace(/\{p\}/g, a.place).replace(/\{h\}/g, w.hoods[a.hood]?.name ?? 'the neighbourhood'), P(w, a.who)!);
/** Once a month: somebody has seen something, and what is running pays, and gets copied. */
export function anglesMonthly(c: Ctx) {
  const { w, rng } = c, k = cornerOf(w), old = oldMan(w);
  for (const a of [...k.angles]) {
    const d = ADEF.get(a.k), p = P(w, a.who);
    if (!d || !p) { k.angles = k.angles.filter((x) => x !== a); continue; }
    if (!a.open) { if (a.until <= w.day || !isAlive(p)) { k.angles = k.angles.filter((x) => x !== a); if (isAlive(p)) { const who = rivalIn(c, a.hood); if (who && rng.chance(0.6)) { k.near.push({ d: w.day, t: `${d.name}: you'd thought about it. ${nm(who)} did it.` }); if (k.near.length > 14) k.near.shift(); } } } continue; }
    if (isInside(w, me(w)) && rng.chance(0.5)) continue;
    const brain = k.partners.some((x) => x.as === 'brain') ? 1.25 : 1, n = Math.round(a.pay! * brain * (k.type === 'earner' ? 1.15 : 1) * (0.75 + rng.next() * 0.5) * (a.copied ? 0.45 : 1));
    a.made = (a.made ?? 0) + n;
    if (a.told && old) { const up = Math.round(n * 0.35); old.wealth += up; earn(w, n - up, d.name.toLowerCase()); k.env.credit = lim(k.env.credit + 0.6, 0, 100); }
    else { k.env.stash += n; if (old) k.env.sus = lim(k.env.sus + 0.55, 0, 100); }
    if (!a.copied && w.day > a.until) { a.copied = w.day; mark(w, angleText(w, a, d.copy)); moneyHooks.raise?.(c, 'cn_copied', { k: a.id }); }
    else if (a.copied && w.day - a.copied > 1.5 * YEAR) { k.angles = k.angles.filter((x) => x !== a); mark(w, `${d.name} was finished. It had made ${$(a.made)}.`); }
  }
  if (!ownPlaces(w).length && me(w).rank === 'associate') return;
  if (k.angles.filter((x) => !x.open).length >= 2 || k.angles.length >= 5 || !rested(w, 'angle') || !rng.chance(0.4)) return;
  const hs = seat(w), had = new Set(k.angles.map((x) => x.k)), y = yr(w), folk = rng.shuffle([...ensureIndex(w).alive].map((id) => w.people[id]).filter((p) => hs.has(p.hood) && p.outfitId === null && p.houseId !== me(w).houseId && age(w, p) >= 20 && !isInside(w, p)));
  for (const d of rng.shuffle(ANGLES.filter((x) => (x.from ?? 0) <= y && (x.to ?? 9999) >= y && !had.has(x.k) && rested(w, `an:${x.k}`)))) {
    const p = folk.find((x) => d.who(w, x)); if (!p) continue;
    const near = w.venues.filter((v) => v.hood === p.hood); if (!near.length) continue;
    const v = rng.pick(near);
    k.angles.push({ id: nid(w), k: d.k, who: p.id, place: v.name, venue: v.id, hood: p.hood, since: w.day, until: w.day + rng.int(100, 170) });
    rest(w, 'angle', rng.int(90, 200)); rest(w, `an:${d.k}`, 14 * YEAR);
    if (!w.player.manner?.on || rng.chance(0.5)) moneyHooks.raise?.(c, 'cn_angle', { k: k.angles[k.angles.length - 1].id });
    return;
  }
}
const rivalIn = (c: Ctx, hood: number): Person | undefined => { const { w, rng } = c, o = me(w).outfitId, l = w.venues.filter((v) => v.owner !== undefined && v.owner !== o && v.hood === hood).map((v) => P(w, v.manager)).filter((p): p is Person => isAlive(p)); return l.length ? rng.pick(l) : undefined; };
export const angleOf = (w: World, id: number) => { const a = cornerOf(w).angles.find((x) => x.id === id), d = a && ADEF.get(a.k); return a && d && P(w, a.who) ? { a, d } : undefined; };
export const angleOdds = (w: World, d: AngleDef) => lim(odds(w, d.skill, 0.4) + (cornerOf(w).partners.some((x) => x.as === 'brain') ? 0.1 : 0), 0.1, 0.94);
export function angleAct(c: Ctx, id: number, what: string): string {
  const { w, rng } = c, k = cornerOf(w), x = angleOf(w, id), no = busy(w), old = oldMan(w);
  if (no) return no;
  if (!x) return 'Somebody else has thought of it.';
  const { a, d } = x, p = P(w, a.who)!;
  if (what === 'go' || what === 'tellgo') {
    const cost = era(w, d.cost), h = hoursFor('racket_word');
    if (a.open) return 'It is running already.';
    if (k.moved === monthNo(w)) return 'You have done your one big thing this month. It will keep until the next.';
    if (purse(w) < cost) return `It would take ${$(cost)}, and you haven't got it.`;
    if ((w.player.ap ?? 0) < h) return noHours(h);
    spendHours(w, h); spendQuiet(w, cost, d.name.toLowerCase()); k.moved = monthNo(w);
    if (!rng.chance(angleOdds(w, d))) { k.angles = k.angles.filter((y) => y !== a); deed(w, { reach: 1 }); return say(w, angleText(w, a, d.lost), p); }
    a.open = true; a.pay = era(w, d.pay); a.until = w.day + rng.int(420, 1000); a.told = what === 'tellgo'; deed(w, { money: 5, reach: 4, self: a.told ? 0 : 3 });
    if (a.told && old) { k.env.credit = lim(k.env.credit + 10, 0, 100); a.until += 300; remember(w, old.id, me(w).id, { kind: 'esteem', act: 'brought_him_in', w: 8 }); }
    remember(w, p.id, me(w).id, { kind: 'debt', act: 'table_helped', w: 6 });
    once(w, 'angle', `The first thing that you thought of by yourself: ${d.name.toLowerCase()}.`);
    return say(w, `${angleText(w, a, d.won)} ${a.told && old ? `You told ${nm(old)} before you did it, and ${he(old)} pinched your cheek. ${He(old)} takes a third.` : old ? `${nm(old)} doesn't know about it.` : ''}`.trim(), p);
  }
  if (!a.open) return 'It isn\'t running yet.';
  if (what === 'told') { if (!old) return 'There is nobody to tell.'; if (a.told) return 'He knows.'; a.told = true; a.until += 200; k.env.credit = lim(k.env.credit + 6, 0, 100); k.env.sus = Math.max(0, k.env.sus - 12); deed(w, { family: 3 }); return say(w, `You told ${nm(old)} about it as if you'd only started it that week. ${He(old)} asked how long, and you said. ${He(old)} said, “As long as that,” and let it lie. ${He(old)} takes a third from now on.`, old); }
  if (what === 'sell') { const n = Math.round(a.pay! * (a.copied ? 4 : 11)); k.angles = k.angles.filter((y) => y !== a); earn(w, n, `${d.name.toLowerCase()}, sold`); deed(w, { money: 3 }); return say(w, `A man from uptown gave you ${$(n)} for it, and asked you how it worked. You told him most of it.`); }
  return '';
}

// ---------------------------------------------------------------- his own table

export const AS: Record<Partner['as'], { label: string; tip: string; skill: string }> = {
  brain: { label: 'The brain', tip: 'He sees how things fit. Your angles are likelier to work, and they pay a quarter more.', skill: 'acumen' },
  gun: { label: 'The gun', tip: 'He comes when you ring. Hitting first is a safer business, and so is a certain kind of dinner.', skill: 'nerve' },
  talker: { label: 'The talker', tip: 'He knows somebody in every room. You hear about it when his own people, or their friends, are coming for a place of yours.', skill: 'presence' },
};
const asOf = (p: Person): Partner['as'] => { const s = [['brain', (skill(p, 'acumen') + skill(p, 'cunning')) / 2], ['gun', skill(p, 'nerve')], ['talker', skill(p, 'presence')]] as [Partner['as'], number][]; return s.sort((a, b) => b[1] - a[1])[0][0]; };
/** Hungry young men in other people's outfits, who might like to have supper. */
export function hungry(w: World): { p: Person; as: Partner['as']; odds: number }[] {
  const k = cornerOf(w), pl = me(w), o = pl.outfitId, had = new Set(k.partners.map((x) => x.as));
  if (o === null) return [];
  return [...ensureIndex(w).alive].map((id) => w.people[id]).filter((p) => p.outfitId !== null && p.outfitId !== o && p.sex === 'm' && age(w, p) >= 20 && age(w, p) <= 38 && (p.rank === 'soldier' || p.rank === 'associate' || p.rank === 'capo') && !isInside(w, p) && loyalty(w, p.id, pl.id) > -10 && !(w.wars ?? []).some((x) => !x.ended && [x.a, x.b].includes(p.outfitId!) && [x.a, x.b].includes(o)))
    .map((p) => ({ p, as: asOf(p) })).filter((x) => !had.has(x.as)).map((x) => ({ ...x, odds: lim(odds(w, 'presence', 0.15) + (has(x.p, 'ambitious') ? 0.15 : 0) - (has(x.p, 'oldschool') || has(x.p, 'standup') ? 0.2 : 0) + loyalty(w, x.p.id, pl.id) / 150 + (k.type === 'lion' ? 0.15 : 0), 0.05, 0.9), n: Math.max(skill(x.p, 'acumen'), skill(x.p, 'nerve'), skill(x.p, 'presence')) }))
    .sort((a, b) => b.n * b.odds - a.n * a.odds || a.p.id - b.p.id).filter((x, i, l) => l.slice(0, i).filter((y) => y.as === x.as).length < 2).slice(0, 6);
}
export function partnersMonthly(c: Ctx) {
  const { w, rng } = c, k = cornerOf(w), old = oldMan(w);
  for (const p of [...k.partners]) {
    const x = P(w, p.id);
    if (!isAlive(x) || x.outfitId === me(w).outfitId || x.outfitId === null) { k.partners = k.partners.filter((y) => y !== p); if (x && !isAlive(x)) mark(w, `${nm(x)} was dead, and you couldn't go to the funeral.`); continue; }
    p.trust = lim(p.trust - 0.8 + (isInside(w, x) ? -1 : 0), 0, 100);
    if (p.trust < 22 && (has(x, 'twofaced') || has(x, 'greedy') || p.trust < 8) && rng.chance(0.06)) { k.partners = k.partners.filter((y) => y !== p); moneyHooks.raise?.(c, 'cn_sold', { who: x.id }); return; }
  }
  if (k.partners.length && old && rested(w, 'found') && rng.chance(0.006 * k.partners.length + k.env.sus / 9000)) { rest(w, 'found', 3 * YEAR); moneyHooks.raise?.(c, 'cn_table_found', { who: rng.pick(k.partners).id, old: old.id }); }
}
const SUPPER = ['You had the back room at a Chinese place where nobody would look for either of you. {f} eats with {his} elbow round the plate. By the oranges you were finishing each other\'s sentences.', 'You met on the ferry, twice across and twice back. {f} said that when they\'re all dead there\'ll be nobody left to tell you that you can\'t. You both looked at the water.', 'It was in a car with the lights off. {f} had brought sandwiches. {He} said, “My uncle would kill me for this,” and then {he} said that {he} didn\'t mean it as a figure of speech.', 'You bumped into each other at the zoo, by arrangement, in front of the bears. {f} knows a surprising amount about bears.'];
export function partnerAct(c: Ctx, what: string, id: number): string {
  const { w, rng } = c, k = cornerOf(w), no = busy(w), p = P(w, id), cur = k.partners.find((x) => x.id === id), h = hoursFor('racket_word');
  if (no) return no;
  if (!isAlive(p)) return 'He is not there to be asked.';
  if (what === 'ask') {
    const x = hungry(w).find((q) => q.p.id === id); if (!x) return 'Not with him.';
    if (!rested(w, `sup:${id}`)) return 'You have asked him once. Let him think.';
    if ((w.player.ap ?? 0) < h) return noHours(h);
    spendHours(w, h); rest(w, `sup:${id}`, 400);
    if (rng.chance(x.odds)) { k.partners.push({ id, as: x.as, since: w.day, trust: 45 }); deed(w, { friends: 10, self: 3, family: -3 }); remember(w, id, me(w).id, { kind: 'bond', act: 'night_out', w: 14 }); once(w, 'partner', `Supper with ${nm(p)}, who you weren't supposed to know.`); return say(w, tell(rng.pick(SUPPER), p), p); }
    if (rng.chance(0.25)) k.env.sus = lim(k.env.sus + 9, 0, 100);
    return say(w, tell('{n} listened to it all and folded {his} napkin. {He} said that {he} hadn\'t been there, and neither had you, and that it was a very nice idea for some other year.', p), p);
  }
  if (!cur) return 'He isn\'t one of yours.';
  if (what === 'drop') { k.partners = k.partners.filter((x) => x !== cur); remember(w, id, me(w).id, { kind: 'slight', act: 'cut_loose', w: 8 }); deed(w, { friends: -8, family: 3 }); return say(w, `You told ${nm(p)} that it was getting to be a risk. ${He(p)} said that it had always been a risk. ${He(p)} thought that that was what you both liked about it.`, p); }
  if (!rested(w, `par:${id}`)) return 'You saw each other last month. Twice would be noticed.';
  if (what === 'dine') { if ((w.player.ap ?? 0) < h) return noHours(h); spendHours(w, h); rest(w, `par:${id}`, 58); cur.trust = lim(cur.trust + 11, 0, 100); deed(w, { friends: 2 }); if (rng.chance(0.05)) k.env.sus = lim(k.env.sus + 8, 0, 100); return say(w, tell(rng.pick(SUPPER), p), p); }
  if (what === 'lend') { const n = era(w, 130); if (purse(w) < n) return `It would take ${$(n)}.`; rest(w, `par:${id}`, 58); spendQuiet(w, n, `a loan to ${nm(p)}`); p.wealth += n; cur.trust = lim(cur.trust + 20, 0, 100); return say(w, `${nm(p)} needed ${$(n)} and hadn't said so. You left it in ${his(p)} hat. ${He(p)} put the hat on, and it was some time before ${he(p)} said anything.`, p); }
  return '';
}
/** One of them has talked, and what comes of it. */
export function soldOut(c: Ctx, id: number, key: string): string {
  const { w, rng } = c, k = cornerOf(w), p = P(w, id), pl = me(w);
  if (!isAlive(p)) return 'He was dead by the weekend, and it wasn\'t you.';
  if (key === 'kill') { if (rng.chance(odds(w, 'nerve', 0.3))) { murder(c, pl, p, { reason: 'what he told them', place: 'a parked car', scene: 'hit' }); deed(w, { fear: 6, friends: -6 }); return `You rang ${him(p)} and said that you needed ${his(p)} advice. ${He(p)} was pleased to be asked. ${His(p)} hat was still on the seat when they found the car.`; } k.env.sus = lim(k.env.sus + 25, 0, 100); return `${first(p)} saw it in your face, and went out by the kitchen. ${He(p)} will be sitting a long way from windows for a while, and telling it to anybody who'll listen.`; }
  if (key === 'pay') { const n = era(w, 260); spendQuiet(w, Math.min(n, purse(w)), 'to have it forgotten'); k.env.sus = lim(k.env.sus + 5, 0, 100); return `${first(p)} said that it wasn't about money, and counted it. ${He(p)} told them that ${he(p)}'d been thinking of another man altogether, with the same hat.`; }
  k.env.sus = lim(k.env.sus + 24, 0, 100); manHeat(pl, 2); return 'You said nothing. It has gone all the way round the city, and come back with extra people in it.';
}
export function found(c: Ctx, id: number, key: string): string {
  const { w } = c, k = cornerOf(w), p = P(w, id), old = oldMan(w), pl = me(w);
  if (key === 'swear') { const l = [...k.partners]; k.partners = []; for (const x of l) remember(w, x.id, pl.id, { kind: 'betrayal', act: 'cut_loose', w: 10 }); k.env.sus = Math.max(0, k.env.sus - 10); deed(w, { family: 8, friends: -20 }); return `You swore to it on your mother. ${old ? `${nm(old)} let you get to the end of the oath, and corrected a word.` : ''} You haven't rung any of them. The telephone looks at you.`; }
  if (key === 'lie') { if (c.rng.chance(odds(w, 'cunning', 0.25))) { deed(w, { secrets: 4 }); return `You said that he'd been trying to buy a horse. You described the horse. ${old ? `${nm(old)} has asked twice since how it's running.` : ''}`; } k.env.sus = lim(k.env.sus + 28, 0, 100); pl.standing = Math.max(0, pl.standing - 5); return `You said that he'd been trying to buy a horse. ${old ? `${nm(old)} asked what colour, and wrote it down, and then sent somebody to ask him.` : ''} He said brown. You'd said grey.`; }
  deed(w, { friends: 10, family: -6, self: 4 }); k.env.sus = lim(k.env.sus + 16, 0, 100); if (old) remember(w, old.id, pl.id, { kind: 'slight', act: 'spoke_up', w: 7 }); for (const x of k.partners) x.trust = lim(x.trust + 25, 0, 100);
  return `“He's a friend of mine,” you said, “and he can count, and he's never once told me what they wore in the old country.” ${old ? `${nm(old)} looked at you for so long that somebody dropped a spoon.` : ''} ${p ? `${first(p)} heard about it by the evening.` : ''}`;
}
export { addHeat };
export type { Venue };
export { myOutfit };
