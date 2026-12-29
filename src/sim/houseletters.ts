// What comes up at a place that is in hand (house.ts): the small matters that land on the man who is running it, and the day it
// has been good for so long that people have started calling it something. Registered at startup (see wire.ts).
import { evOpt as opt, raise, registerSpecs } from './events';
import { allowWait } from './directors/old';
import { isAlive, P, skill, type Ctx } from './world';
import { Cap, first, He, he, his, nm } from './text';
import { infl } from './kit';
import type { DecisionOption, Person, Venue } from './types';
import { NAMES, SPORTING, type NameKind } from './data/houses';
import { giveName, houseHooks, payFrom, sortOf } from './house';
import { addHeat, moveSentiment } from './street';

type X = Record<string, number | string>;
export const place = (c: Ctx, x: X): Venue | undefined => c.w.venues.find((v) => v.id === Number(x.venue) && v.book?.on);
const $ = (n: number) => `$${Math.round(n).toLocaleString('en-US')}`;
export const era = (c: Ctx, n: number) => Math.max(10, Math.round((n * infl(c.w)) / 10) * 10);
export const lim = (n: number) => Math.max(0, Math.min(100, n));
export const minder = (c: Ctx, v: Venue): Person | undefined => { const m = P(c.w, v.manager); return isAlive(m) && m.id !== c.w.player.charId ? m : undefined; };
export const cond = (v: Venue, n: number) => { v.book!.cond = lim(v.book!.cond + n); };
export const reg = (v: Venue, n: number) => { v.book!.reg = Math.max(v.book!.name === 'straight' ? 60 : 0, lim(v.book!.reg + n)); };
/** Has the place and the player got this much between them? */
export const short = (c: Ctx, v: Venue, n: number) => v.book!.till + c.w.people[c.w.player.charId].wealth < n;

interface Matter {
  key: string; title: string; when: (c: Ctx, v: Venue) => boolean;
  text: (c: Ctx, v: Venue) => string;
  opts: (c: Ctx, v: Venue) => DecisionOption[];
  auto: string;
  run: (c: Ctx, v: Venue, k: string) => string;
}
const costs = (c: Ctx, v: Venue, n: number, o: DecisionOption): DecisionOption => (short(c, v, n) ? { ...o, off: true, req: 'Neither the till nor your pocket has it.' } : o);

const MATTERS: Matter[] = [
  {
    key: 'ceiling', title: 'The ceiling', auto: 'patch', when: (_c, v) => v.book!.cond < 80,
    text: (c, v) => `About a third of the ceiling at ${v.name} is on the floor. It came down at ten past four, with nobody under it except a coat. ${minder(c, v) ? `${first(minder(c, v)!)} says it's the pipe. ` : ''}The plumber says it's the plaster, and the plasterer says it's the plumber.`,
    opts: (c, v) => [costs(c, v, era(c, 130 * v.tier), opt('mend', `Do it properly (${$(era(c, 130 * v.tier))})`, 'Condition up 10. The till pays first.')), opt('patch', 'Nail a board over it', 'Condition down 8.'), opt('up', 'Send the bill to the landlord', `It goes by your nerve. He pays and condition goes up 6, or he goes to the precinct about you.`)],
    run: (c, v, k) => {
      if (k === 'mend') { payFrom(c, v, era(c, 130 * v.tier), `a ceiling at ${v.name}`); cond(v, 10); return 'Four men and a week of dust. It\'s a better ceiling than the one in your own house, and your wife has been told about it.'; }
      if (k === 'patch') { cond(v, -8); return 'The board is up. Somebody has hung a picture of a horse on it.'; }
      if (c.rng.chance(0.3 + skill(c.w.people[c.w.player.charId], 'nerve') * 0.035)) { cond(v, 6); return 'The landlord read the bill twice, looked at who had brought it, and paid. He sent a ham as well.'; }
      cond(v, -4); addHeat(c.w, v.hood, 4); return 'The landlord went round to the precinct with the bill in an envelope. They kept the bill.';
    },
  },
  {
    key: 'sharp', title: 'A man who keeps winning', auto: 'out', when: (_c, v) => !!v.racket && SPORTING.includes(v.racket),
    text: (_c, v) => `There's a man at ${v.name} in a brown suit who has won eleven nights out of twelve. He tips the kid who brings the coffee. The regulars have noticed, and two of them have stopped sitting down when he does.`,
    opts: () => [opt('out', 'Walk him to the corner', 'Regulars up 6. A little heat on the place.'), opt('house', 'Let him play for the house', 'Trade is up for two months. Regulars down 10, once they work it out.'), opt('leave', 'Maybe he is lucky', 'Regulars down 5.')],
    run: (c, v, k) => {
      if (k === 'out') { reg(v, 6); v.heat = lim(v.heat + 4); return 'He went quietly as far as the door. The two regulars held it open for him, and one of them kept his hat.'; }
      if (k === 'house') { v.boostUntil = Math.max(v.boostUntil ?? 0, c.w.day + 60); reg(v, -10); return 'He plays for you now, four nights a week, in a different suit. He still tips the kid.'; }
      reg(v, -5); return 'He was lucky again on Thursday, and on Friday, and then he was lucky in some other part of town.';
    },
  },
  {
    key: 'tab', title: 'The butcher\'s tab', auto: 'half', when: (_c, v) => sortOf(v) === 'counter',
    text: (c, v) => `The butcher owes ${v.name} ${$(era(c, 240))}. He's been coming in since the week it opened, and now he crosses the street so he won't have to walk past the window. His wife has been in. She brought chops.`,
    opts: (c) => [opt('all', 'All of it, by Friday', `${$(era(c, 240))} for the till. Regulars down 7.`), opt('half', 'Half, and he comes back in', `${$(era(c, 120))} for the till. Regulars up 2.`), opt('tear', 'Tear it up in front of people', 'Regulars up 9, and the street hears about it.')],
    run: (c, v, k) => {
      if (k === 'all') { v.book!.till += era(c, 240); reg(v, -7); return 'He paid on the Friday, in small bills that smelled of the shop. He buys his papers somewhere else now, and so do his brothers.'; }
      if (k === 'half') { v.book!.till += era(c, 120); reg(v, 2); return 'He paid half and sat down in his old chair, and lost nine dollars before ten o\'clock.'; }
      reg(v, 9); if (v.owner !== undefined) moveSentiment(c.w, v.hood, v.owner, 3, 0);
      return 'You tore it in four and put it in the ashtray. He cried, which nobody had asked for. There was a queue on Saturday.';
    },
  },
  {
    key: 'column', title: 'A man from the newspaper', auto: 'feed', when: (_c, v) => sortOf(v) === 'counter' && v.book!.reg > 50,
    text: (_c, v) => `A columnist has found ${v.name}. He's had the corner table twice this week, and he writes on his cuff. He says he'd like to do half a page on it: the characters, the smoke, the old man with the parrot. There isn't an old man with a parrot. He says there will be.`,
    opts: (c, v) => [opt('print', 'Let him print it', 'Regulars up 14. The place draws a lot of heat.'), costs(c, v, era(c, 60), opt('feed', `Feed him, and ask him not to (${$(era(c, 60))})`, 'Regulars up 3, and nothing in the paper.')), opt('bar', 'He\'s barred', 'Nothing gained. Heat on the place goes down a little.')],
    run: (c, v, k) => {
      if (k === 'print') { reg(v, 14); v.heat = lim(v.heat + 16); return 'Half a page, with a drawing. There were taxis outside on Saturday, and across the street there was a grey Ford with two men in it, eating sandwiches.'; }
      if (k === 'feed') { payFrom(c, v, era(c, 60), `dinners for a newspaperman at ${v.name}`); reg(v, 3); return 'He had the steak, and then the other steak. He\'s writing about a restaurant uptown instead, and he brings his friends to you.'; }
      v.heat = lim(v.heat - 5); return 'He said it was a free country. He was shown which part of it.';
    },
  },
  {
    key: 'captain', title: 'The captain\'s birthday', auto: 'whisky', when: (_c, v) => v.heat > 12,
    text: (c, v) => `The captain has a birthday on Thursday. You know this because the sergeant came into ${v.name} and said so, and then said it again, slower. ${minder(c, v) ? `${first(minder(c, v)!)} thinks he had one in the spring as well.` : 'He had one in the spring as well.'}`,
    opts: (c, v) => [costs(c, v, era(c, 90), opt('whisky', `A case of the good stuff (${$(era(c, 90))})`, 'Takes nearly half the heat off the place.')), opt('card', 'A card, signed by everybody', 'The place gets hotter.'), opt('party', 'Have the party here', 'Half the heat goes. Regulars down 9: nobody plays cards next to forty policemen.')],
    run: (c, v, k) => {
      if (k === 'whisky') { payFrom(c, v, era(c, 90), 'whisky for a captain'); v.heat *= 0.55; return 'The sergeant carried the case out himself, and came back for the receipt, and tore it up. Everybody is very happy for the captain.'; }
      if (k === 'card') { v.heat = lim(v.heat + 9); return 'It had a boat on it. On Friday a patrolman stood outside the door from six till midnight, and wished everybody a good evening by name.'; }
      v.heat *= 0.5; reg(v, -9); return 'They sang till two. A lieutenant was sick in the coal cellar. The captain said it was the best birthday he\'d had since the last one.';
    },
  },
  {
    key: 'lot', title: 'He wants the lot', auto: 'some', when: (_c, v) => sortOf(v) === 'goods',
    text: (c, v) => `A man came to ${v.name} on Tuesday with a cousin, a truck, and an envelope with ${$(era(c, 320 * v.tier))} in it. He'll take everything that comes in this month, no counting and no questions. The people who usually buy from you would get nothing.`,
    opts: (c, v) => [opt('sell', 'Sell him the lot', `${$(era(c, 320 * v.tier))} into the till. Steady buyers down 14.`), opt('some', 'He can have a third', `${$(era(c, 100 * v.tier))} into the till. Steady buyers down 3.`), opt('no', 'It\'s spoken for', 'Steady buyers up 7.')],
    run: (c, v, k) => {
      if (k === 'sell') { v.book!.till += era(c, 320 * v.tier); reg(v, -14); return 'It took them four trips. Your usual people came on the Thursday, looked at an empty floor, and asked each other where else there was.'; }
      if (k === 'some') { v.book!.till += era(c, 100 * v.tier); reg(v, -3); return 'He took his third and complained about it. The cousin complained too, and he isn\'t even in the business.'; }
      reg(v, 7); return 'The usual people heard about it by the weekend. One of them has paid in advance, which he has never done for anybody, including the doctor.';
    },
  },
  {
    key: 'cousin', title: 'Somebody\'s nephew', auto: 'desk', when: (_c, v) => sortOf(v) === 'paper',
    text: (_c, v) => `The man who signs the contracts for ${v.name} has a nephew. The nephew is twenty-six and has been asked to leave two colleges. He wants an office with his name on the door, and he doesn't say what he would do in it.`,
    opts: (c, v) => [costs(c, v, era(c, 180), opt('desk', `Give him a desk (${$(era(c, 180))})`, 'Standing contracts up 9.')), opt('shovel', 'Give him a shovel', 'It goes by your presence. The uncle laughs and contracts go up 6, or he doesn\'t and they go down 8.'), opt('no', 'No nephews', 'Standing contracts down 5.')],
    run: (c, v, k) => {
      if (k === 'desk') { payFrom(c, v, era(c, 180), `a nephew at ${v.name}`); reg(v, 9); return 'He has a desk, a lamp and a blotter. He comes in at eleven. The uncle signed three things on Monday without reading any of them.'; }
      if (k === 'shovel') { if (c.rng.chance(0.25 + skill(c.w.people[c.w.player.charId], 'presence') * 0.04)) { reg(v, 6); return 'The uncle laughed until he had to sit down. The nephew lasted nine days, and they\'ve both told the story since.'; } reg(v, -8); return 'The nephew showed his mother the blisters. The mother telephoned the uncle.'; }
      reg(v, -5); return 'The uncle said he understood. He has started reading things before he signs them.';
    },
  },
  {
    key: 'poach', title: 'An offer for your man', auto: 'raise', when: (c, v) => !!minder(c, v) && v.book!.cond > 60,
    text: (c, v) => { const m = minder(c, v)!; return `Somebody across town has seen how ${v.name} is run, and has offered ${nm(m)} a place of ${his(m)} own at twice the money. ${He(m)} told you about it ${he(m) === 'he' ? 'himself' : 'herself'}, looking at the floor. ${He(m)} says ${he(m)} isn't asking for anything. ${He(m)} has said it four times.`; },
    opts: (c, v) => { const n = era(c, 220); return [costs(c, v, n, opt('raise', `Put ${$(n)} in ${his(minder(c, v)!)} hand`, 'Condition up 5. He stays, and works like it.'.replace('He', He(minder(c, v)!)))), opt('talk', 'Talk about loyalty', 'Condition down 6. You both hear how it sounds.'), opt('joke', 'Ask who made the offer, and where he lives', 'Nobody makes another. The neighbourhood fears you a little more, and the place gets hotter.')]; },
    run: (c, v, k) => {
      const m = minder(c, v);
      if (k === 'raise') { const n = era(c, 220); payFrom(c, v, n, `a present for the man who runs ${v.name}`); if (m) m.wealth += n; cond(v, 5); return `${m ? first(m) : 'He'} put it away without counting it. The brass on the door was polished by noon.`; }
      if (k === 'talk') { cond(v, -6); return `You talked for twenty minutes. ${m ? first(m) : 'He'} nodded at all of it, and has taken every Sunday off since.`; }
      v.heat = lim(v.heat + 6); if (v.owner !== undefined) moveSentiment(c.w, v.hood, v.owner, 0, 4);
      return 'It turned out to be a misunderstanding. The man across town sent a letter to say so, and then a cake.';
    },
  },
  {
    key: 'inspector', title: 'The building inspector', auto: 'pay', when: (_c, v) => v.book!.fit.length >= 5,
    text: (c, v) => `An inspector with a cold has been all over ${v.name} with a tape measure. He's found a wall that isn't on the plans, and a door that isn't on them either. He says a place with this much in it ought to have a certificate, and that a certificate is ${$(era(c, 150 * v.tier))}, or it's a hearing.`,
    opts: (c, v) => [costs(c, v, era(c, 150 * v.tier), opt('pay', `Buy the certificate (${$(era(c, 150 * v.tier))})`, 'Heat on the place down 8. The till pays first.')), opt('hearing', 'See him at the hearing', 'It goes by your head for money. He drops it, or condition goes down 8 and the place gets hotter.'), opt('soup', 'Give him something for the cold', 'Custom down 3. He stays all week.')],
    run: (c, v, k) => {
      if (k === 'pay') { payFrom(c, v, era(c, 150 * v.tier), `a certificate for ${v.name}`); v.heat = lim(v.heat - 8); return 'It has a gold seal on it, and it\'s for a bakery in another borough. It hangs by the door.'; }
      if (k === 'hearing') { if (c.rng.chance(0.25 + skill(c.w.people[c.w.player.charId], 'acumen') * 0.04)) return 'You asked him to show the board his tape measure. It was missing the first four inches.'; cond(v, -8); v.heat = lim(v.heat + 8); return 'They made you take the door out and put the wall back, and then a different man came and asked where the door was.'; }
      reg(v, -3); return 'He had the soup, and the brandy, and the good chair until Friday. He coughed on everybody. His report says the place is very comfortable.';
    },
  },
  {
    key: 'pianist', title: 'The piano player', auto: 'raise', when: (_c, v) => v.book!.fit.includes('piano'),
    text: (_c, v) => `The man who plays the piano at ${v.name} has been offered a hotel. It has a white piano and a view of the park. He'd rather stay, he says, and then he plays you something slow, and looks at you all the way through it.`,
    opts: (c, v) => [costs(c, v, era(c, 110), opt('raise', `Match the hotel (${$(era(c, 110))})`, 'Custom up 6.')), opt('sing', 'Let him sing as well', 'It goes by luck. Custom goes up 9 or down 7.'), opt('go', 'Tell him to enjoy the view', 'Custom down 8.')],
    run: (c, v, k) => {
      if (k === 'raise') { payFrom(c, v, era(c, 110), `a piano player at ${v.name}`); reg(v, 6); return 'He bought a jacket with it. He still won\'t play the one everybody asks for.'; }
      if (k === 'sing') { if (c.rng.chance(0.5)) { reg(v, 9); return 'It turned out he could. A woman at the back put her glass down and cried, and then ordered for the table.'; } reg(v, -7); return 'He has been waiting eleven years to sing for people, and it all came out on one night.'; }
      reg(v, -8); return 'The new man knows two songs, and one of them is a hymn.';
    },
  },
  {
    key: 'pigeons', title: 'The boy on the roof', auto: 'shoes', when: (_c, v) => v.book!.fit.includes('lookout'),
    text: (_c, v) => `The boy on the roof of ${v.name} let the pigeons up at nine on Thursday. The place was empty in a minute and a half, by three different doors. It was a cat. He's been crying since, and he wants to know if he's fired.`,
    opts: (c, v) => [costs(c, v, era(c, 20), opt('shoes', `Buy him a pair of shoes (${$(era(c, 20))})`, 'Heat on the place down 7. The street likes it.')), opt('cat', 'Give him the cat', 'Custom up 3. It makes a good story.'), opt('fire', 'Send him home', 'The place gets hotter while the next one learns.')],
    run: (c, v, k) => {
      if (k === 'shoes') { payFrom(c, v, era(c, 20), 'shoes for a boy'); v.heat = lim(v.heat - 7); if (v.owner !== undefined) moveSentiment(c.w, v.hood, v.owner, 2, 0); return 'He wears them on the roof and takes them off to walk home, so they\'ll last. He hasn\'t missed a patrol car since.'; }
      if (k === 'cat') { reg(v, 3); return 'The cat\'s name is Captain. Men ask after it on the way in, and somebody has bought it a dish.'; }
      v.heat = lim(v.heat + 9); return 'The next boy was afraid of heights, and nobody thought to ask him.';
    },
  },
  {
    key: 'corner', title: 'The man at the corner table', auto: 'rent', when: (_c, v) => !!v.book!.sides?.includes('lender'),
    text: (c, v) => `The lender at the corner table in ${v.name} has lent ${$(era(c, 190))} to a man who sells brushes, and the man who sells brushes has gone to live with his sister. The lender would like to know if you'd have a word with the sister. He's asked for more milk.`,
    opts: (c) => [opt('rent', 'He pays for the table either way', `${$(era(c, 60))} for the till.`), opt('word', 'Go and see the sister', `It goes by your nerve. ${$(era(c, 190))} for the till, or custom down 6.`), opt('out', 'Find another table', 'He goes, and custom goes up 7.')],
    run: (c, v, k) => {
      if (k === 'rent') { v.book!.till += era(c, 60); return 'He paid in ones, wetting his thumb for each of them.'; }
      if (k === 'word') { if (c.rng.chance(0.3 + skill(c.w.people[c.w.player.charId], 'nerve') * 0.035)) { v.book!.till += era(c, 190); return 'The sister had the money on the table before you\'d sat down. She wants you to take the brother too.'; } reg(v, -6); return 'The sister hit you with a brush. It was a good brush, and the whole landing came out to see it.'; }
      v.book!.sides = v.book!.sides?.filter((x) => x !== 'lender'); reg(v, 7); return 'He took his glass with him. Three men have come back who used to go the long way round.';
    },
  },
  {
    key: 'toomuch', title: 'Which door is it', auto: 'signs', when: (_c, v) => (v.book!.sides?.length ?? 0) >= 3,
    text: (_c, v) => `There's so much going on at ${v.name} now that a man who came in to pay what he owed went home with a coat and a tip on a horse. He hasn't paid. The coat doesn't fit, and the horse came fourth.`,
    opts: (c, v) => [costs(c, v, era(c, 80), opt('signs', `Put a man by the door to point (${$(era(c, 80))})`, 'Custom up 6.')), opt('leave', 'He got a coat, didn\'t he', 'Custom down 4.'), opt('cut', 'Drop the last thing you started', 'It stops, and condition and custom go up 5.')],
    run: (c, v, k) => {
      if (k === 'signs') { payFrom(c, v, era(c, 80), `a man to point at ${v.name}`); reg(v, 6); return 'He used to direct traffic. He has kept the gloves.'; }
      if (k === 'cut') { v.book!.sides?.pop(); cond(v, 5); reg(v, 5); return 'You can see the floor again. Somebody had left a bicycle under all of it.'; }
      reg(v, -4); return 'He comes in wearing the coat, to make a point about the sleeves.';
    },
  },
  {
    key: 'architect', title: 'A man with drawings', auto: 'no', when: (_c, v) => Object.values(v.book!.grade ?? {}).some((n) => (n ?? 1) >= 3),
    text: (c, v) => `An architect has asked to see ${v.name}. He has heard about it from a dentist. He walked round with his hat off, touching things, and now he'd like to put it in a magazine. He'd leave out where it is, and he'd pay ${$(era(c, 150))}.`,
    opts: (c) => [opt('yes', 'Let him draw it', `${$(era(c, 150))} for the till and custom up 8. The place gets a good deal hotter.`), opt('no', 'No drawings', 'Heat on the place down 3.'), opt('hire', 'Ask him what he would change', 'Condition up 9. He doesn\'t charge, and he doesn\'t leave.')],
    run: (c, v, k) => {
      if (k === 'yes') { v.book!.till += era(c, 150); reg(v, 8); v.heat = lim(v.heat + 14); return 'Six pages, with arrows. One of the arrows says "to street", and there is a very good drawing of the way out.'; }
      if (k === 'no') { v.heat = lim(v.heat - 3); return 'He understood. He asked if he could just stand in it for a minute.'; }
      cond(v, 9); return 'He moved one door eleven inches, and nobody has walked into it since. He comes on Sundays to look at it.';
    },
  },
];
const byKey = (k: unknown) => MATTERS.find((m) => m.key === k);

export const MATTER_KEYS = MATTERS.map((m) => m.key);
/** Does this one fit the place today? For the check, which sets each of them up. */
export const matterFits = (c: Ctx, v: Venue, k: string) => !!byKey(k)?.when(c, v);

export function wireHouses() {
  houseHooks.raise = (c, kind, ctx) => {
    if (kind !== 'house_matter' || ctx.m) { raise(c, kind, ctx); return; }
    const v = place(c, ctx);
    if (!v) return;
    const seen = (c.w.player.cool ??= {});
    const list = MATTERS.filter((m) => m.when(c, v) && (seen[`house:${m.key}`] ?? 0) <= c.w.day);
    if (!list.length) return;
    const m = c.rng.pick(list);
    seen[`house:${m.key}`] = c.w.day + 1100;
    raise(c, kind, { ...ctx, m: m.key });
  };
  registerSpecs({
    house_matter: {
      title: (_c, x) => byKey(x.m)?.title ?? 'A matter at the place',
      text: (c, x) => { const v = place(c, x), m = byKey(x.m); return v && m ? m.text(c, v) : 'It sorted itself out before you got there.'; },
      options: (c, x) => { const v = place(c, x), m = byKey(x.m); return v && m ? m.opts(c, v) : [opt('ok', 'Go home')]; },
      auto: (_c, x) => byKey(x.m)?.auto ?? 'ok',
      resolve: (c, x, k) => { const v = place(c, x), m = byKey(x.m); return v && m ? m.run(c, v, k) : 'You went home.'; },
    },
    house_name: {
      title: () => 'What they say about it',
      text: (c, x) => { const v = place(c, x); return v ? `A cab driver told you about ${v.name} on Tuesday, and he told it to you as news. He doesn't know whose it is. It has been good for a year now, every night of it, and a place that is good for a year gets talked about. What gets said is still up to you.` : 'Nobody is saying anything about it any more.'; },
      options: (c, x) => (place(c, x) ? [...(['straight', 'money', 'blind'] as NameKind[]).map((k) => opt(k, `Known ${NAMES[k].label.charAt(0).toLowerCase()}${NAMES[k].label.slice(1)}`, `${NAMES[k].hint} It lasts as long as you keep the place in hand.`)), opt('none', 'Let them say nothing', 'You will be asked again in a year.')] : [opt('none', 'Go home')]),
      auto: () => 'straight',
      resolve: (c, x, k) => {
        const v = place(c, x);
        if (!v || !(k in NAMES)) return 'You told the driver you had never heard of it.';
        giveName(v, k as NameKind);
        return k === 'straight' ? `${Cap(v.name)}: they pay what they owe there, and they pay it the same night. A priest has been heard to say it.` : k === 'money' ? `${Cap(v.name)}: that's where the real money goes. Men who have never been in it say they were there on the night.` : `${Cap(v.name)}: ask anybody who was there, and there was nobody there.`;
      },
    },
  }, { house_name: 'street', house_matter: 'street' });
  allowWait('house_name', 60); allowWait('house_matter', 40);
}
