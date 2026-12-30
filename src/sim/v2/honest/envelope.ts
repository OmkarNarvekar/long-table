// The envelope. Somebody polite wants money every month so that nothing happens to the window. There are seven ways to answer him, and he's
// a real man, with a real boss. Refusing brings bad nights; a year of them, and they stop coming.
import type { Answer } from '../../cards/card';
import { Card } from '../../cards/card';
import { Later } from '../../directors/parts';
import { director } from '../../director';
import type { Offer } from '../../directors/caller';
import { jail } from '../../prison';
import { newcomer, somebody } from '../../somebody';
import { He, he, him, his, nm } from '../../text';
import { age, remember } from '../../world';
import { acts, boss, era, free, isAlive, lim, me, members, orgOf, orgs, P, pay, skill, tell, venuesOf, $, type Ctx, type Outfit, type Person, type World, type Z } from '../kit';
import { goodIn } from '../day/kit';
import { begin } from '../scenes/kit';
import { FEARS, SAYS, type SayKey } from './data/fears';
import { STAND } from './data/stand';
import { Bond, Name } from '../../cards/results';
import { Did, Fact_, Leans, Press, Shop, Stands, sum } from './results';
import { did, first, honestOf, isHonest, jotShop, named, side, standing } from './state';
import { safety } from './shop';
import type { EnvelopeV2, Fear } from './types';

export const envelopeOf = (w: World): EnvelopeV2 | undefined => honestOf(w)?.envelope;
/** Whoever has the most to say on that street. */
function whose(w: World, hood: number): Outfit | undefined {
  const all = orgs(w).filter((o) => !o.dissolved && members(w, o).some((p) => free(w, p) && p.id !== o.boss));
  return all.sort((a, b) => venuesOf(w, b).filter((v) => v.hood === hood).length * 4 + (orgOf(w, b).hood === hood ? 5 : 0) - orgOf(w, b).tier - (venuesOf(w, a).filter((v) => v.hood === hood).length * 4 + (orgOf(w, a).hood === hood ? 5 : 0) - orgOf(w, a).tier))[0];
}
const collectorOf = (c: Ctx, o: Outfit) => { const ms = members(c.w, o).filter((p) => free(c.w, p) && p.id !== o.boss && age(c.w, p) > 20 && p.houseId !== me(c.w).houseId); return ms.length ? c.rng.pick(ms.filter((p) => p.rank === 'associate' || p.rank === 'soldier').length ? ms.filter((p) => p.rank === 'associate' || p.rank === 'soldier') : ms) : undefined; };

export function arrive(c: Ctx) {
  const { w, rng } = c, h = honestOf(w)!, s = first(w); if (!s || h.envelope) return; const o = whose(w, s.hood), who = o && collectorOf(c, o); if (!o || !who) return;
  const e: EnvelopeV2 = h.envelope = { who: who.id, outfit: o.id, sum: era(w, 14), since: w.day, stands: 'new', months: 0, paid: 0, press: 30, allies: [], police: [] };
  const fears: Fear[] = rng.shuffle(['window', 'money', 'shame', 'alone', 'window', 'tied', 'money', 'alone'] as Fear[]), used: number[] = [who.id, ...s.hands.map((x) => x.id)];
  for (const fear of fears) { const p = somebody(c, { age: [24, 74], also: (q) => q.hood === s.hood && q.outfitId === null && ['shopkeeper', 'baker', 'seamstress', 'clerk'].includes(q.role) }, { hood: s.hood, not: used }) ?? newcomer(c, { role: 'shopkeeper', heritage: rng.pick(w.hoods[s.hood].heritage), years: rng.int(28, 66), hood: s.hood }); used.push(p.id); e.allies.push({ id: p.id, fear, with: false, tried: [] }); }
  for (let i = 0; i < 3; i++) { const p = somebody(c, { age: [24, 62], also: (q) => ['patrolman', 'sergeant', 'captain', 'detective'].includes(q.role) }, { hood: s.hood, not: used }) ?? newcomer(c, { role: 'patrolman', heritage: rng.pick(w.hoods[s.hood].heritage), years: rng.int(26, 55), hood: s.hood }); used.push(p.id); e.police.push({ id: p.id, straight: i === 0 }); }
  e.police = rng.shuffle(e.police); director.bring(c, 'v2_envelope', { who: who.id, sum: e.sum }, true);
}

const cast = { who: new Later(), hurt: new Later() };
const bad: Answer = { say: `Sweep it up, and open.`, hint: `They'll have seen that you did.`, does: [new Press(-4), new Name('honour', 2), new Shop(3), Did('Opened the shop the morning after.')], ends: `You opened at the usual time. People came in who'd never come in before, and bought something small, and didn't mention it.` };
const report: Answer = { say: `Tell the police what happened.`, hint: `You didn't see anybody. They'll write it down.`, does: [new Leans('city', 4), new Press(3)], ends: `He wrote it all down. He asked if you had any enemies, and you looked at each other for a while.` };
const give: Answer = { say: `Send word that you'll pay.`, hint: `It stops tonight. It won't be the old price.`, does: [(s) => { const e = envelopeOf(s.w)!; e.sum = Math.round(e.sum * 1.5); }, new Stands('paying', 'after a bad night'), new Shop(-4), new Fact_('Paid them, in the end.')], ends: `He came on the Friday and was very sorry to hear about it. He'd brought a man who could do you a good price on glass.` };
export const ENVELOPE_CARDS = [
  new Card('v2_envelope', {
    cast: { ...cast, sum: sum(14) }, stamp: 'FRIDAY', art: 'envelope', waits: null, title: 'He admires the window',
    words: `{who.name} came in at closing time, bought the last of everything, and admired the window. It's a good big one. {who.He} wondered what it would cost to replace. Then {who.he} told you what most people on the street find that it's worth, every month, not to have to find out. It's {sum}. {who.He} was very polite about it. {who.He}'s with {who.outfit}, and {who.he} has a cold.\n\nEverybody on the street knows what day it is. The place next door had its blind down by five.`,
    auto: 'pay',
    answers: {
      pay: { say: `Give {who.him} the {sum}.`, hint: `It isn't a crime to be robbed. {who.He}'ll be back in a month, and so will everybody's opinion of you.`, does: [new Stands('paying'), new Leans('street', 8), new Shop(-3), new Fact_('Paid the envelope.')], ends: `{who.He} didn't count it. {who.He} said that it was a pleasure, and turned the sign on the door round for you on {who.his} way out.` },
      no: { say: `"I'll take my chances with the window."`, hint: `There'll be bad nights. If you last a year, they'll stop coming.`, does: [new Stands('refusing', 'alone'), new Press(22), new Leans('street', -16), new Name('honour', 6), new Shop(4), Did('Said no to the envelope, the first time that it was asked.')], ends: `"It's a lovely window," {who.he} said, and went out, and closed the door with great care. By eight o'clock the whole street knew. Somebody left a cabbage on your step.` },
      think: { say: `"Come back on Friday."`, hint: `It gives you a week to find out what else there is. It's all in The Shop, with the envelope.`, does: [new Press(6)], ends: `{who.He} thought that was reasonable, and wrote it down. There are other people on this street who hand something over on a Friday. There are policemen. {who.He} has a boss, and the boss has a kitchen.` },
    },
  }),
  new Card('v2_env_window', { cast, stamp: 'FOUR IN THE MORNING', art: 'street', waits: null, title: 'It was a good big one', words: `It went at ten past four. You could hear it from your bed, and you knew which one it was. There's half a paving stone in the middle of the shop, and everything has glass in it.\n\nThe street is quiet. There's a face at every window, a little way back from it.`, answers: { sweep: bad, police: report, pay: give } }),
  new Card('v2_env_driver', { cast, stamp: 'THE HOSPITAL', art: 'door', waits: null, title: 'They stopped {hurt} on the way home', words: `There were three of them, and it took about a minute. {hurt.name} has two broken ribs and won't say who it was. {hurt.He} works for you, and that's all that {hurt.he} did.\n\n{hurt.He} says that {hurt.he}'ll be in on Monday. {hurt.He} can't lift {hurt.his} arm to say it.`, answers: {
    wages: { say: `Pay {hurt.him} until {hurt.he}'s better, and the doctor too.`, hint: `The others are watching what you do.`, does: [new Bond('hurt', 'v2_paid_doctor', 20), new Shop(5, 1, 10), (s) => pay(s.w, -era(s.w, 45), 'a doctor')], ends: `You told {hurt.him} not to come in. {hurt.He} came in on the Monday, and sat on a stool, and told everybody what they were doing wrong.` },
    police: { ...report, hint: `{hurt} won't thank you for it. It might do some good.` }, pay: { ...give, hint: `Nobody else would get hurt.` } } }),
  new Card('v2_env_fire', { cast, stamp: 'TWO IN THE MORNING', art: 'street', waits: null, title: 'The back of the shop', words: `[saved:1? Somebody shouted, and it was put out with eleven buckets and a coat. The back door is gone. The rest of it smells, and it's there.|It was the back door, and a can of something. By the time that the engine came there was nothing to do but stand in the road. The front is all right. It looks like a photograph of a shop.]\n\nYou saw {who.name} at the corner, under the lamp, with {who.his} hat on. {who.He} saw that you'd seen {who.him}. {who.He} touched the hat.`, answers: {
    stand: { say: `"I'd know that face anywhere, and I'll say so in court."`, hint: `You'd have to stand up and be asked about it, by somebody clever. They'll do what they can to stop you.`, does: [new Press(15), new Leans('street', -14), new Name('honour', 6), (s) => { begin(s.c, STAND, { who: s.x.who }, s.rng.int(20, 34)); }], ends: `The policeman stopped writing, and looked at you, and began again on a clean page. He asked if you had anybody that you could stay with.` },
    sweep: { ...bad, say: `Build it up again.`, hint: `It'll cost you. It's what they thought you wouldn't do.` }, pay: give } }),
  new Card('v2_env_mother', { cast: { ...cast, mother: new Later() }, stamp: 'THE COUNTER', art: 'door', waits: null, title: 'She would like a word about him', words: `{mother.name} has bought here every day since you opened, and today she waited until everybody else had gone. She's {who}'s mother. She says that {who.he} came to dinner on Sunday, and that she asked {who.him} where the money came from for the chicken, and that {who.he} told her.\n\n"{who.He} was a good {who.boy}," she said. "{who.He} had a weak chest." She has told {who.him} that {who.he} isn't to come in here again unless it's for bread.`, answers: { ok: { say: `Give her the loaf, and don't take the money.`, does: [new Stands('free', 'loved'), new Bond('mother', 'v2_sunday', 10), new Shop(6), Did('Was left alone, because people wouldn\'t have it.')], ends: `She put the money on the counter anyway. {who.name} walks past on the other side now. {who.He} lifts {who.his} hat.` } } }),
];

/** His mother, if she shops there, while the shop won't pay him and the street thinks well of it. */
export function herWord({ w, rng }: Ctx): Offer[] {
  const e = envelopeOf(w), s = first(w), who = e && P(w, e.who), m = P(w, who?.mother); if (!e || !s || ['free', 'agreed', 'new', 'paying'].includes(e.stands) || w.outfits[e.outfit]?.dissolved !== undefined) return [];
  return free(w, who) && isAlive(m) && m.sex === 'f' && standing(w) > 72 && goodIn(w, s.hood) > 25 && rng.chance(0.15) ? [{ kind: 'v2_env_mother', with: { who: who.id, mother: m.id }, matters: 0.7 }] : [];
}
/** What a month brings, by how he has answered. */
export function envelopeMonth(c: Ctx) {
  const { w, rng } = c, e = envelopeOf(w), s = first(w), p = me(w); if (!e || !s) return; let who = P(w, e.who); const o = w.outfits[e.outfit];
  if (!o || o.dissolved) { if (e.stands !== 'free') { e.stands = 'free'; e.how = 'gone'; jotShop(w, 'Nobody came on Friday. They say that there\'s nobody left to come.'); } return; }
  if (!free(w, who) || who.outfitId !== o.id) { const n = collectorOf(c, o); if (!n) return; e.who = n.id; who = n; if (e.stands !== 'free') jotShop(w, `Somebody else comes on Fridays now. ${He(n)}'s called ${nm(n)}.`); }
  e.months++; e.press = lim(e.press - 0.6); const h = honestOf(w)!;
  if (e.stands === 'free' || e.stands === 'agreed') { if (e.stands === 'free' && e.months > 150 && rng.chance(0.04)) { h.envelope = undefined; } return; }
  if (e.stands === 'new') { if (e.months >= 2) { e.stands = 'refusing'; e.how ??= 'alone'; e.press = lim(e.press + 12); jotShop(w, `${nm(who)} came back on the Friday, and the next one, and has stopped asking.`); } return; }
  if (e.stands === 'paying') { if (p.wealth >= e.sum) { pay(w, -e.sum, 'the envelope'); e.paid += e.sum; side(w, 'street', 1); if (e.months % 14 === 0) { e.sum = Math.round(e.sum * 1.22); jotShop(w, `The envelope has gone up. It's ${$(e.sum)} now. ${nm(who)} said that everything has.`); } } else { e.press = lim(e.press + 10); jotShop(w, `You were short on Friday. ${He(who)} said that ${he(who)}'d mention it.`); } return; }
  // he won't pay
  if (e.months >= 13 && e.press < 45) { e.stands = 'free'; e.how = 'a year'; named(s, 14); side(w, 'street', 18); did(w, 'Went a year without paying anybody for the window.'); tell(c, 'Nobody came on Friday', `It's been a year. ${nm(who)} walked past at closing time, and looked in, and kept walking. The woman from the shop next door came out to watch ${him(who)} go. Then she went in again, and you could hear her laughing through the wall.`); return; }
  const n = lim(0.15 + e.press / 230 - safety(w, s) * 0.022 - (e.guard && e.guard > w.day ? 0.12 : 0) - h.sides.city / 900, 0.02, 0.6);
  if (rng.chance(n)) {
    e.seen = w.day; const roll = rng.next() + safety(w, s) * -0.04 + e.press / 300, hand = s.hands.length ? rng.pick(s.hands) : undefined;
    if (roll > 0.95) { const saved = s.ups.includes('night') || s.ups.includes('shutter') || rng.chance(0.3), cost = era(w, saved ? 60 : 260), covered = s.ups.includes('cover'); s.shut = w.day + (saved ? 6 : 40); pay(w, -Math.round(covered ? cost * 0.2 : cost), covered ? 'a fire, mostly insured' : 'a fire'); director.bring(c, 'v2_env_fire', { who: who.id, ...(saved ? { saved: 'yes' } : {}) }, true); }
    else if (roll > 0.6 && hand && isAlive(P(w, hand.id))) { const q = P(w, hand.id)!; q.health = Math.max(20, q.health - 22); hand.glad = lim(hand.glad - 12); director.bring(c, 'v2_env_driver', { who: who.id, hurt: q.id }, true); }
    else { pay(w, -era(w, s.ups.includes('shutter') ? 8 : s.ups.includes('glass') ? 42 : 26), 'a window'); director.bring(c, 'v2_env_window', { who: who.id }, true); }
    e.press = lim(e.press - 5);
  }
}

// ---------------------------------------------------------------- the longer ways

const E = (z: Z) => envelopeOf(z.w)!, live = (z: Z) => { const e = envelopeOf(z.w); return isHonest(z.w) && e && e.stands !== 'free' && e.stands !== 'agreed' ? undefined : ''; };
const withHim = (e: EnvelopeV2, w: World) => e.allies.filter((a) => a.with && isAlive(P(w, a.id)));
export const fridayOdds = (w: World) => { const e = envelopeOf(w)!; return lim(0.08 + withHim(e, w).length * 0.115 + standing(w) / 500 + (e.guard && e.guard > w.day ? 0.12 : 0) - e.press / 500, 0.04, 0.94); };
const bossOdds = (z: Z) => lim(0.12 + skill(z.me, 'presence') * 0.025 + standing(z.w) / 260 + honestOf(z.w)!.sides.street / 400 - E(z).press / 400, 0.05, 0.88);
const win = (z: Z, how: string) => { const e = E(z); e.stands = 'free'; e.how = how; e.since = z.w.day; e.months = 0; };
acts('hn', {
  pay: { label: (z) => `Pay it: ${$(E(z).sum)} a month`, hint: 'It isn\'t a crime to be robbed. It goes up.', can: (z) => live(z) ?? (E(z).stands === 'paying' ? '' : undefined), run: (z) => { const e = E(z); e.stands = 'paying'; e.months = 0; e.press = lim(e.press - 20); named(first(z.w), -4); did(z.w, 'Paid the envelope.'); return `${nm(P(z.w, e.who)!)} was glad that it had been cleared up. So was next door, who'd been sleeping badly.`; } },
  stop: { label: 'Stop paying', hint: 'On Friday you\'ll be busy with something else. There\'ll be bad nights.', can: (z) => live(z) ?? (E(z).stands === 'refusing' ? '' : undefined), tip: 'If you get through a year without paying, they give up. Shutters, a night man, insurance, and a policeman who walks past all make it easier.', run: (z) => { const e = E(z); e.stands = 'refusing'; e.how = 'alone'; e.months = 0; e.press = lim(e.press + 24); named(first(z.w), 4); side(z.w, 'street', -14); return `You served somebody else until ${he(P(z.w, e.who)!)} went away. It took forty minutes.`; } },
  talk: { label: 'Talk to one of the others', hint: 'They all hand something over on Fridays. Each of them is afraid of a different thing.', hours: 1, tip: 'Read what each one is like, and work out what they\'re afraid of. Say the right thing and they\'ll stand with you. Say the wrong thing and they won\'t talk about it again for two months. One of them has a reason to tell somebody.', can: (z, t) => live(z) ?? (E(z).allies.some((a) => a.id === t && !a.with && isAlive(P(z.w, a.id))) ? ((E(z).allies.find((a) => a.id === t)!.until ?? 0) > z.w.day ? 'They don\'t want to talk about it at the moment.' : undefined) : ''),
    subs: (z, t) => (Object.keys(SAYS) as SayKey[]).filter((k) => !E(z).allies.find((a) => a.id === t)?.tried.includes(k)).map((k) => ({ key: k, label: SAYS[k].label, hint: SAYS[k].hint })),
    run: (z, t, a) => {
      const e = E(z), x = e.allies.find((q) => q.id === t)!, p = P(z.w, t)!, k = a as SayKey, f = FEARS[x.fear], put = (s: string) => s.replace(/\{n\}/g, nm(p)).replace(/\{he\}/g, he(p)).replace(/\{He\}/g, He(p)).replace(/\{his\}/g, his(p)).replace(/\{His\}/g, His(p)).replace(/\{him\}/g, him(p)); x.tried.push(k);
      if (x.fear === 'tied') { if (k === 'leave') { x.with = false; x.until = z.w.day + 1e4; return put('{n} said goodbye before you\'d said hello. {His} nephew was on a stool at the back, cleaning his nails with somebody else\'s knife. You talked about the weather, and you got out with all of it still in your pocket.'); } e.press = lim(e.press + 16); x.until = z.w.day + 60; jotShop(z.w, 'They know that you\'ve been asking people.'); return put('{n} listened to all of it, and asked who else had said yes. {He} asked that twice. On Friday the man who collects knew what you\'d had in your hand when you said it.'); }
      if (k === f.right) { x.with = true; remember(z.w, p.id, z.me.id, { kind: 'esteem', act: 'v2_stood_with', w: 12 }); side(z.w, 'trade', 3); return put(f.yes); }
      x.until = z.w.day + 60; return put(k === 'leave' ? 'You bought something that you didn\'t need, and said good evening. {n} looked as if {he}\'d been waiting for you to say something else.' : f.no);
    } },
  friday: { label: 'Nobody pays on Friday', hint: (z) => `${withHim(E(z), z.w).length} of them would stand with you.`, hours: 2, hard: true, tip: 'All of you, on the same day. The more there are, the better it goes. If it fails, somebody cracked, and they\'ll know whose idea it was.', odds: (z) => fridayOdds(z.w), can: (z) => live(z) ?? (withHim(E(z), z.w).length < 3 ? 'You\'d want at least three of them with you.' : undefined),
    run: (z) => {
      const { w, rng } = z, e = E(z), all = withHim(e, w), who = P(w, e.who)!;
      if (rng.chance(fridayOdds(w))) { win(z, 'together'); named(first(w), 18); side(w, 'trade', 25); side(w, 'city', 8); side(w, 'street', -10); did(w, `Stood on the pavement with ${all.length} others, and nobody paid.`); return `At five o'clock ${all.length + 1} shops had their lights on and their doors open, and somebody standing in each of them. ${nm(who)} started at the top of the street. ${He(who)} said good evening ${all.length + 1} times. At the last one ${he(who)} bought a newspaper, and paid for it.\n\nNobody cheered. ${nm(P(w, all[0].id)!)} went in and was sick, and came out again, and swept the step.`; }
      const x = rng.pick(all), q = P(w, x.id)!; x.with = false; x.until = w.day + 400; e.press = lim(e.press + 26); if (e.stands !== 'refusing') { e.stands = 'refusing'; e.months = 0; e.how = 'together'; } side(w, 'street', -12);
      return `It went well for four doors. At the fifth, ${nm(q)} had it ready, in a paper bag, and couldn't look at anybody. After that they all found that they had it ready.\n\nYou didn't pay. ${nm(who)} stood outside for a minute, looking up at your sign, and moving ${his(who)} lips.`;
    } },
  police: { label: 'Go to a policeman', hint: 'Three of them walk past this street. At least one of them is honest.', hours: 2, tip: 'Read what people say about each one before you choose. An honest one will look after you. The other kind will tell the man who collects.', can: (z) => live(z) ?? (E(z).guard && E(z).guard! > z.w.day ? 'You\'ve got one.' : undefined), subs: (z) => E(z).police.filter((x) => !x.tried && isAlive(P(z.w, x.id))).map((x, i) => ({ key: String(x.id), label: `${nm(P(z.w, x.id)!)}, ${P(z.w, x.id)!.role}`, hint: tellOf(x.id, x.straight, i) })),
    run: (z, _t, a) => { const e = E(z), x = e.police.find((q) => q.id === Number(a))!, p = P(z.w, x.id)!; x.tried = true; if (x.straight) { e.guard = z.w.day + 540; e.press = lim(e.press - 18); side(z.w, 'city', 14); side(z.w, 'street', -9); return `${nm(p)} let you finish, and asked you to say it again slowly. ${He(p)} walks home past your door now. It's eleven minutes out of ${his(p)} way.`; } e.press = lim(e.press + 22); side(z.w, 'city', -5); return `${nm(p)} was very kind about it, and asked for the names of anybody else who was unhappy. You'd got as far as the street door when you saw ${him(p)} pick up the telephone.`; } },
  boss: { label: (z) => { const o = z.w.outfits[E(z).outfit], b = boss(z.w, o); return `Go and see ${b ? nm(b) : 'whoever is in charge'}`; }, hint: 'It isn\'t a crime to sit in somebody\'s kitchen. It gets noticed.', hours: 2, odds: bossOdds, tip: 'A reasonable boss may not want trouble with somebody that a whole street likes. If he says yes you won\'t pay, and he\'ll think of you as somebody he did a favour for.', can: (z) => live(z) ?? (!free(z.w, boss(z.w, z.w.outfits[E(z).outfit])) ? 'There\'s nobody to see.' : (honestOf(z.w)!.had.boss ?? -1e4) > z.w.day - 365 ? 'You\'ve been this year.' : undefined),
    run: (z) => { const e = E(z), o = z.w.outfits[e.outfit], b = boss(z.w, o)!, who = P(z.w, e.who)!; honestOf(z.w)!.had.boss = z.w.day; side(z.w, 'city', -9); side(z.w, 'street', 12); if (z.rng.chance(bossOdds(z))) { e.stands = 'agreed'; e.how = 'boss'; e.months = 0; honestOf(z.w)!.had.owesboss = b.id; did(z.w, `Sat in ${nm(b)}'s kitchen, and wasn't asked for anything.`); return `${nm(b)} gave you coffee, and asked who made your window. ${He(b)} hadn't known about it, ${he(b)} said, and then ${he(b)} looked at somebody by the door, who had. "You won't be troubled," ${he(b)} said.\n\nYou were on the stairs when ${he(b)} called down after you. ${He(b)} only wanted to say that ${he(b)}'d remember you.`; } e.press = lim(e.press + 14); return `${nm(b)} gave you coffee, and let you talk. Then ${he(b)} told you a story about a man who had a shop. It wasn't a long story. ${nm(who)} showed you out, and held your coat.`; } },
});
const His = (p: Person) => (p.sex === 'm' ? 'His' : 'Her');
const STRAIGHT = ['Pays for the coffee, and people laugh about it.', 'Has been passed over twice, and has the same boots as last year.', 'Arrested a cousin of the alderman, and has been on nights ever since.'], BENT = ['Always has a kind word, and a new hat.', 'Lives in a house with a porch, on what they pay.', 'Knows everybody by name on a Friday.', 'Gets a free lunch on every street, and calls it keeping in touch.'];
const tellOf = (id: number, straight: boolean, i: number) => (straight ? STRAIGHT[id % STRAIGHT.length] : BENT[(id + i) % BENT.length]);
export const Jail = (c: Ctx, id: number, years: number, why: string) => { const p = P(c.w, id); if (p && isAlive(p)) jail(c, p, years, why); };
export function envelopeView(z: Z) {
  const { w } = z, e = envelopeOf(w); if (!e) return undefined; const who = P(w, e.who), o = w.outfits[e.outfit], s = first(w); if (!s) return undefined;
  const WORD = { new: 'You haven\'t given him an answer', paying: `You pay ${$(e.sum)} a month`, refusing: 'You don\'t pay', agreed: 'His boss has told him to leave you alone', free: 'Nobody comes any more' };
  return { who: who?.id, outfit: o?.name, stands: e.stands, word: who?.sex === 'f' ? WORD[e.stands].replace('him', 'her').replace('His', 'Her') : WORD[e.stands], paid: e.paid, months: e.months, press: Math.round(e.press), guard: !!e.guard && e.guard > w.day, over: e.stands === 'free' || e.stands === 'agreed',
    allies: e.allies.filter((a) => isAlive(P(w, a.id))).map((a) => ({ id: a.id, with: a.with, line: FEARS[a.fear].tells[a.id % FEARS[a.fear].tells.length].replace(/\{(\w+)\}/g, (_m, k: string) => { const p = P(w, a.id)!; return ({ he: he(p), He: He(p), his: his(p), him: him(p), His: His(p) } as Record<string, string>)[k] ?? ''; }), acts: a.with ? [] : [`hn.talk`] })),
    acts: ['hn.pay', 'hn.stop', 'hn.friday', 'hn.police', 'hn.boss'], odds: withHim(e, w).length };
}
