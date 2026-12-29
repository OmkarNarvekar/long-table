// The times: what each decade does to a family on its block. Gin in the bathtub, the bank on the corner failing, the
// gold star in the window, the first television on the street, the city going dark, crack on the corner, the memoir.
// Each happens at most once to a house, in its own years.
import { addHeat } from '../law';
import { Cap, He, he, him, His, his, nm } from '../text';
import type { Person } from '../types';
import { bumpGen, feel, isJailed, P, remember, type Ctx } from '../world';
import { die } from '../life';
import { addHeat as hoodHeat, moveSentiment } from '../street';
import {
  ageOf, alive, bond, bossOf, civilians, crew, dread, esteem, health, inLife, isAlive, kids, mark, marked, me, money, note, off, opt, outfitOf, owes,
  pay, per, pickFrom, price, rep, short, sib, slight, spouseOf, standing, stories, variant, vary, wound, year, type Story, type Where, lads } from './kit';
import { drink, game, gran, mainStreet, sunday } from './flavor';
import { somebody } from '../somebody';
import { ensureIndex } from '../world';

const between = (c: Ctx, a: number, b: number) => year(c.w) >= a && year(c.w) <= b;
const once = (c: Ctx, k: string) => !marked(c.w, `era:${k}`);
const sentiment = (c: Ctx, p: Person, r: number, f: number) => { if (p.outfitId !== null) moveSentiment(c.w, p.hood, p.outfitId, r, f); };
/** An era scene: only in its years, only once to a house. */
function era(key: string, from: number, to: number, s: Omit<Story, 'key' | 'where' | 'every' | 'weight'> & { weight?: number; where?: Where }): Story {
  const cast = s.cast;
  return {
    ...s, key, where: s.where ?? 'era', every: 999,
    weight: (c) => (between(c, from, to) && once(c, key) ? s.weight ?? 2 : 0),
    cast: (c, p) => { if (!between(c, from, to) || !once(c, key)) return undefined; const x = cast(c, p); if (x) mark(c.w, `era:${key}`); return x; },
  };
}

export const TIMES: Story[] = stories([
  // ================================================================ the dry years
  era('bathtub', 1920, 1932, { needs: ['people of his own'],
    stamp: 'THE DRY YEARS', art: 'bar',
    cast: (c, p) => { const sp = spouseOf(c.w, p); const aunt = pickFrom(c, civilians(c.w, p, (q) => q.sex === 'f' && ageOf(c.w, q) >= 45, 30)); if (!aunt) return; return { woman: aunt.id, wife: sp?.id ?? '' }; },
    title: (c, x) => `${per(c, x.woman)!.first}'s bathtub`,
    text: (c, x) => { const a = per(c, x.woman)!; return `${a.first} ${a.last}, a widow on ${mainStreet(c.w, me(c))}, has been making gin in her bathtub since the law came in, and selling it by the jug from her kitchen window to half the block. It is terrible gin. It tastes of juniper and boot polish. This week two men from the next street went blind from it, or from whatever else was in the tub, and the butcher says it was hers, and the barber says it was hers and a sick cat. The block thinks it was hers. The police haven't decided what they think. The police are waiting to see who brings a ham.`; },
    options: () => [opt('shut', '"Tell her the bathtub is for bathing now. We\'ll sell her customers the real thing."', 'Her trade becomes yours, and nobody else goes blind on your block.'), opt('supply', '"Get her proper alcohol off our trucks. She keeps selling, and she pays us. Everybody eats."', 'A partner on the block, and a better gin.'), opt('leave', '"She\'s a widow. Leave the poor woman alone."', 'Mercy. The next man who goes blind will be on your conscience.')],
    resolve: (c, x, k) => {
      const p = me(c), a = per(c, x.woman);
      if (!a || !isAlive(a)) return;
      if (k === 'shut') { sentiment(c, p, 3, 2); p.wealth += price(c.w, 300); slight(c.w, a, p, 'took_venue', 10); return `${a.first} cried and called you names in the old language that made the men on the stoop laugh, and emptied the bathtub into the drain with you watching, and with a look at your mother's picture on the wall. Her customers buy from a back room on the avenue now, from your people, at a better price for worse company. Nobody else on the block went blind.`; }
      if (k === 'supply') { owes(c.w, a, p, 'gave_work', 12); p.wealth += price(c.w, 150); return `${a.first} sells good gin from her window now, from your trucks, with a label somebody's nephew printed that says IMPORTED, in letters a foot high. She is the most prosperous widow on the block. She sends a plate of something every Sunday, and the envelope every Friday, to the penny, and she has a new hat.`; }
      if (c.rng.chance(0.4)) { hoodHeat(c.w, p.hood, 4); return `A third man went blind in the spring. The police took ${a.first} away in a wagon, in her apron, with the ladle still in her hand, and she was gone a year. The block says you should have done something. The block is right, and the block isn't shy about it.`; }
      return 'Nobody else went blind. Maybe it wasn\'t hers. She went on selling terrible gin, and the block went on drinking it, and the law went on being the law, and the law went on collecting its cut from the man who collects.';
    },
  }),
  era('flapper', 1922, 1931, {
    stamp: 'THE DRY YEARS', art: 'stage',
    cast: (c, p) => { const d = pickFrom(c, kids(c.w, p).filter((k) => k.sex === 'f' && ageOf(c.w, k) >= 16 && ageOf(c.w, k) <= 21)); if (!d) return; return { daughter: d.id }; },
    title: (c, x) => `${per(c, x.daughter)!.first} cut her hair`,
    text: (c, x) => { const d = per(c, x.daughter)!; return `${d.first} came home from work on Saturday with her hair cut off to the ears, like the girls in the magazines, and a dress that stops at the knee, and lipstick. Lipstick! In your kitchen! ${gran(me(c).heritage)} took to her bed. It also turns out that ${d.first} has been going to a dance hall on Gaslight Row on Friday nights, a place with a band and a back room, which your own people supply.`; },
    options: () => [opt('forbid', '"No more dance halls. You\'re home by nine. By nine, I said."', 'She will obey, or she will learn to climb down a fire escape.'), opt('watch', '"Go. But the doorman is one of ours, and he\'ll be watching. Every step."', 'She dances. You know where she is. She knows you know.'), opt('laugh', '"It suits you. You look like a movie star. Don\'t tell your mother I said."', 'Your mother will not speak to you for a month. Your daughter will speak to you for the rest of your life.')],
    resolve: (c, x, k) => {
      const p = me(c), d = per(c, x.daughter);
      if (!d || !isAlive(d)) return;
      if (k === 'forbid') { wound(c.w, d, p, 'forbade', 10); return c.rng.chance(0.5) ? `${d.first} was home by nine every night for a month. Then a neighbour saw her on the fire escape at midnight in her dancing shoes, and told your wife, who did not tell you.` : `${d.first} stopped going to the dance hall. She sits by the window on Friday nights with the radio. It is worse than the hair.`; }
      if (k === 'watch') { bond(c.w, d, p, 'trusted_me', 6); return `${d.first} dances on Fridays under the eye of a doorman named Sal who is built like a stove and would kill any man who put a hand wrong. She calls him Uncle Sal. He brings her ginger ale and a look. Several young men have been shown the street, politely, by the collar.`; }
      bond(c.w, d, p, 'took_side', 12);
      return `${d.first} kissed you on both cheeks in front of everybody and did the Charleston in the kitchen. Your mother did not speak to you until Easter. Your daughter, a grown woman, will tell this story to her own daughters, as the moment she knew you were on her side.`;
    },
  }),
  era('bank_run', 1929, 1933, { needs: ['people of his own'],
    stamp: 'THE CRASH', art: 'vault',
    cast: (c, p) => (p.wealth > price(c.w, 500) ? { cost: Math.round(p.wealth * 0.4), bank: c.rng.pick(['the Mercantile Savings', 'the Borough Trust', 'the Bank of the United Wards', 'Halpern Brothers Savings']) } : undefined),
    title: (c, x) => `The line outside ${String(x.bank)}`,
    text: (c, x) => `There is a line around the block outside ${String(x.bank)} on ${mainStreet(c.w, me(c))}, old women in shawls and men in their work clothes, and a policeman at the door letting in two at a time, sweating through his collar, and somebody selling pretzels. Your money is in there: ${money(Number(x.cost))} of it, the clean part, the part that was supposed to be safe. The manager is a man you know. He has a daughter who wants to be married in the spring.`,
    options: () => [opt('front', '"Send two men to the front of the line. And then to the manager\'s office."', 'Your money comes out. Everybody in the line will see whose men walked past them.'), opt('line', '(Stand in the line like everybody else.)', 'You may get it. You may not. The block will see you standing with them.'), opt('buy', '"Tell the manager I will hold my money in, and put more in, in front of everybody, if he does something for me after."', 'You keep the bank open, maybe. A bank that owes you.')],
    resolve: (c, x, k) => {
      const p = me(c), cost = Number(x.cost), bank = String(x.bank);
      if (k === 'front') { sentiment(c, p, -5, 4); return `${lads(c)} walked past four hundred people to the door, and the policeman stepped aside, tipping his cap, and twenty minutes later they walked out again with a paper bag, whistling. ${bank} closed its doors at three o'clock. Four hundred people saw the paper bag.`; }
      if (k === 'line') { if (c.rng.chance(0.4)) { sentiment(c, p, 4, 0); return `You stood in the line for six hours, in the rain, between a baker and a woman with a baby, and got to the window at two-forty, and got out every cent. ${bank} closed at three. The baker didn't get his. You know his name. He knows yours, and he won't say it.`; } pay(p, cost); sentiment(c, p, 5, 0); return `You stood in the line for six hours between a baker and a woman with a baby who screamed the whole time. The doors closed at three, eleven people ahead of you. ${money(cost)}, gone, like everybody else's. The block won't forget you stood in that line with them. You won't forget the money, and the baker, who offered you a roll.`; }
      pay(p, cost / 2);
      if (c.rng.chance(0.5)) { p.wealth += cost; sentiment(c, p, 7, 1); rep(p, 'cunning', 3); note(c, p, `${nm(p)} walked into ${bank} in front of a crowd and deposited money, and the run on the bank stopped.`, [], 2, true); return `You walked to the front of the line with a briefcase and, in front of everyone, deposited cash. The line wavered. By evening it had gone home. ${bank} is still open, the only one on the avenue, and the manager has found, over the years, a great many ways to be grateful.`; }
      return `You deposited cash in front of everyone, and the line wavered, and then held. ${bank} closed two days later with your money and your gesture inside it. The manager wrote you a letter of apology from his sister's house in Ohio.`;
    },
  }),
  era('last_run', 1933, 1933, { needs: ['people of his own'],
    stamp: 'REPEAL', art: 'crane', weight: 4,
    cast: (c, p) => (inLife(p) ? {} : undefined),
    title: () => 'The last night of the Dry Years',
    text: () => 'In two weeks it will be legal. Every bar on the avenue is painting its name on its window for the first time in thirteen years, and every owner is already complaining about the license fee. Your people have one last shipment coming in off the ships, a big one, bought months ago at the old prices, and nobody to sell it to at the old prices ever again.',
    options: () => [opt('party', '"Open the club. Free drinks for the whole neighbourhood, the last night it\'s illegal. Let them remember."', 'Generosity the block will talk about for twenty years.'), opt('sell', '"Sell it to the new bars, cheap, before the legal stuff arrives."', 'Money, while it lasts.'), opt('hold', '"Put it in the warehouse. Somebody will always want it without the tax."', 'The habit of a lifetime. The stills are not dead yet.')],
    resolve: (c, x, k) => {
      const p = me(c);
      if (k === 'party') { sentiment(c, p, 9, 0); rep(p, 'generosity', 5); note(c, p, `On the last night of the Dry Years ${nm(p)} gave away a shipload of liquor to the whole neighbourhood.`, [], 3, true); return `The club was open until dawn and so was every window on the block. An old woman danced on a table with her shoes in her hand. A policeman sang "Sweet Adeline" with his badge off. The band played everything they knew twice, and the drummer fell off his stool. In twenty years people on the avenue will still be dating things from it. Before the party. After the party. Somebody's wedding was the Saturday after, and nobody remembers the groom.`; }
      if (k === 'sell') { p.wealth += price(c.w, 1500); return 'The new bars bought it at a third of the old price and poured it under the new licences, and nobody ever knew the difference. It was the last good money in it.'; }
      p.wealth += price(c.w, 400); addHeat(p, 3);
      return 'The cases went into the warehouse under a tarpaulin. Some of it was sold over the next few years to men who wanted it without the tax. Some of it is still there.';
    },
  }),
  // ================================================================ hard times
  era('breadline', 1931, 1939, { needs: ['people of his own'],
    stamp: 'HARD TIMES', art: 'church',
    cast: (c) => ({ cost: price(c.w, 600) }),
    title: () => 'The line at the church',
    text: (c) => `The line outside ${['St. Anthony\'s', 'the settlement house', 'the mission on the Bowery Row'][me(c).hood % 3]} starts at five in the morning now, for soup at noon. There are men in it who wore good suits two years ago and are still wearing them, shiny at the elbow, with the shirt collars turned. There are men from your own block. One of them used to sell you your newspaper, until there was nobody left to buy newspapers, and now he holds out a tin cup and looks at your shoes.`,
    options: (c, x) => [off('kitchen', '"Fund the kitchen. All winter. And put a sign up so they know."', `${money(Number(x.cost))}. A winter of soup with your name on it.`, short(me(c), Number(x.cost))), off('quiet', '"Fund the kitchen. No sign."', `${money(Number(x.cost))}. God will know. The block will find out anyway.`, short(me(c), Number(x.cost))), opt('jobs', '"Find work for the men from our block. Any work."', 'Your people need hands; the men need wages. Not all the work is honest.'), opt('none', '"Everybody has their own troubles."', 'True.')],
    resolve: (c, x, k) => {
      const p = me(c), cost = Number(x.cost);
      if (k === 'kitchen') { pay(p, cost); sentiment(c, p, 8, 0); rep(p, 'generosity', 5); return `The kitchen ran all winter with a painted sign over the door, your name in white letters, the J crooked. On the coldest mornings the men in the line took their hats off when your car went by. Some of them will be voting soon. Some of them will be on juries. Everybody's counting.`; }
      if (k === 'quiet') { pay(p, cost); sentiment(c, p, 5, 0); rep(p, 'honour', 3); rep(p, 'generosity', 3); return `The kitchen ran all winter on an envelope that came every Monday from nobody. By February the whole block knew whose envelope it was. They all pretended they didn't. That's what the whole block was loving you for.`; }
      if (k === 'jobs') { sentiment(c, p, 4, 1); standing(p, 2); const o = outfitOf(c.w, p); if (o) o.cash += price(c.w, 300); return `Forty men from the block went to work: unloading trucks, painting the club, standing on corners, carrying things they did not ask about. They were paid every Friday in cash. Some of them will be yours for life now. A few of them would rather have starved, and will not forgive you for being the reason they did not.`; }
      sentiment(c, p, -3, 0);
      return 'The line got longer through the winter. You walked past it every morning on the way to the club, in your good coat, and stopped looking at it after the first week.';
    },
  }),
  era('eviction', 1930, 1940, { men: ['man'], needs: ['people of his own'],
    stamp: 'HARD TIMES', art: 'street',
    cast: (c, p) => { const f = pickFrom(c, civilians(c.w, p, (q) => q.children.length >= 2 && ageOf(c.w, q) >= 30 && ageOf(c.w, q) <= 50, 40)); if (!f) return; return { man: f.id, cost: price(c.w, 120) }; },
    title: () => 'Furniture on the sidewalk',
    text: (c, x) => { const f = per(c, x.man)!; return `The marshals came for the ${f.last} family this morning: ${f.first}, the wife, four children. Their furniture is on the sidewalk on ${mainStreet(c.w, me(c))}: a bed, a table, a sewing machine, a picture of the Sacred Heart leaning against a lamppost. Every time the marshals carry something out, the neighbours carry it back in, and a woman in curlers is hitting a marshal with a rolled-up newspaper. The marshals have sent for the police.`; },
    options: (c, x) => [off('rent', '"Pay the landlord. Every month they are behind, and two in advance."', `${money(Number(x.cost))}. The marshals go home.`, short(me(c), Number(x.cost))), opt('carry', '(Send the men from the club to help carry it back in.)', 'The men on the side of the neighbours, against the law. The block will see it. So will the police.'), opt('none', '"It is not our fight."', 'The police come, and the furniture stays on the sidewalk.')],
    resolve: (c, x, k) => {
      const p = me(c), f = per(c, x.man);
      if (!f || !isAlive(f)) return;
      if (k === 'rent') { pay(p, Number(x.cost)); owes(c.w, f, p, 'favour_large', 18); sentiment(c, p, 6, 0); return `The marshals left at noon. The furniture went back up the stairs on the shoulders of the whole block, with the Sacred Heart carried last, like a procession. ${f.first} came to the club that night in his hat and could not speak, and he held your hand, and his wife sent a pie.`; }
      if (k === 'carry') { sentiment(c, p, 7, 2); hoodHeat(c.w, p.hood, 4); addHeat(p, 3); owes(c.w, f, p, 'stood_up', 12); return `${lads(c)} carried the furniture back in as fast as the marshals carried it out, all afternoon, laughing, while the block cheered from the windows. When the police came, the sergeant looked at the men, and at the crowd, and decided he had somewhere else to be. The family is still there.`; }
      sentiment(c, p, -4, 0);
      return 'The police came at four and stood in front of the door, and the furniture stayed on the sidewalk until dark. In the morning it was gone, and so were the family, to a relative in another borough or to the shelter. The picture of the Sacred Heart was left against the lamppost for a week.';
    },
  }),
  era('radio_fight', 1934, 1949, {
    stamp: 'THE FIGHT', art: 'ring', weight: 1.5,
    cast: (c) => ({ fighter: c.rng.pick(['Joe Kerrigan', 'the Brown Bomber of Detroit', 'Tony Galento-Ruiz', 'Kid Halloran']), cost: price(c.w, 50) }),
    title: () => 'The fight on the radio',
    text: (c, x) => `The heavyweight championship is on the radio tonight: ${String(x.fighter)} against the German. Your family has the best radio on the block, a cabinet set the size of an icebox, with a dial that glows green. The neighbours have been finding excuses to walk past your window all week, and one of them has brought a casserole, to be neighbourly, at nine at night.`,
    options: () => [opt('window', '"Put the radio in the window and turn it up. Everybody listens."', 'The whole block on your sidewalk, for one night.'), opt('family', '"Just the family. Close the curtains."', 'A family night. The block hears it through the walls anyway.'), opt('book', '"Take bets. On everything. Round by round."', 'Money, and a very loud night.')],
    resolve: (c, x, k) => {
      const p = me(c);
      if (k === 'window') { sentiment(c, p, 4, 0); return `By eight o'clock there were two hundred people on the sidewalk and the street, kids on the fire escapes, old men on kitchen chairs. When the German went down in the first round the whole block roared so loud that people in the next borough opened their windows to see what had happened. Somebody started singing. A baby woke up and joined in. It went on until two.`; }
      if (k === 'book') { p.wealth += price(c.w, 250); return `You took bets on the round, the knockdown, the count, the time. The German went down in the first, at two minutes and four seconds, and nobody had two minutes and four seconds except a ten-year-old boy who had picked it because it was his birthday. You paid him in front of everybody, in coins, and he counted them twice. It was the best money you ever lost.`; }
      return `You closed the curtains and sat with the family around the radio in the dark. When it was over ${isAlive(P(c.w, p.father)) ? 'your father' : 'the oldest man in the room'} stood up and shook everybody's hand, even the baby's, and went to bed without saying why.`;
    },
  }),
  // ================================================================ the war
  era('gold_star', 1942, 1945, {
    stamp: 'THE WAR', art: 'church', weight: 3,
    cast: (c, p) => { const m = pickFrom(c, civilians(c.w, p, (q) => q.sex === 'f' && ageOf(c.w, q) >= 40, 40)); if (!m) return; return { woman: m.id, cost: price(c.w, 300) }; },
    title: (c, x) => `A gold star in ${per(c, x.woman)!.first} ${per(c, x.woman)!.last}'s window`,
    text: (c, x) => { const m = per(c, x.woman)!; return `The telegram boy came up ${mainStreet(c.w, me(c))} on his bicycle this morning, and every woman on the block went to her window and watched him to see which door he stopped at. He stopped at ${m.first} ${m.last}'s. There is a gold star in her window now, where the blue one was. Her boy was twenty. He used to run errands for the club, whistling, before.`; },
    options: (c, x) => [off('mass', '"A Mass, and the funeral lunch, and the stone, when they send him home. All of it."', `${money(Number(x.cost))}. Done quietly. Known loudly.`, short(me(c), Number(x.cost))), opt('visit', '(Go and sit with her.)', 'An hour in a kitchen. Nothing anybody else will see.'), opt('none', '(Take your hat off when you pass the window.)', 'What everybody does.')],
    resolve: (c, x, k) => {
      const p = me(c), m = per(c, x.woman);
      if (!m || !isAlive(m)) return;
      if (k === 'mass') { pay(p, Number(x.cost)); owes(c.w, m, p, 'paid_funeral', 16); sentiment(c, p, 6, 0); return `The Mass was said with every pew full and the boy's photograph in uniform on an easel by the altar. There was a lunch afterwards, and a stone, when the time came, with an eagle on it. ${m.first} never asked who paid. She knew. She lit a candle for you every Sunday until she died.`; }
      if (k === 'visit') { owes(c.w, m, p, 'was_there', 10); return `You sat in ${m.first}'s kitchen for an hour while she made coffee neither of you drank, and she talked about her boy, about the errands, about how proud he was to be trusted with them, and how he never once ate a vegetable. When you left she held your face in both her hands, the way the old women do. You'll remember how heavy her hands were.`; }
      return 'You took your hat off when you passed the window, like every man on the block, every day, until the war was over. Then you kept doing it. Some men did it for years, and nobody laughed.';
    },
  }),
  era('ration_stamps', 1942, 1945, { needs: ['people of his own'],
    stamp: 'THE WAR', art: 'paper',
    cast: (c, p) => { const sp = spouseOf(c.w, p); return { wife: sp?.id ?? '' }; },
    title: () => 'Meat on the table',
    text: (c, x) => { const sp = per(c, x.wife); return `Everybody on the block is living on ration stamps: a few ounces of meat a week, sugar by the cup, no new shoes. Your people move more stamps than the government prints. ${sp ? `${sp.first} has been serving ${sunday(me(c).heritage)} every Sunday as if there were no war, and the woman downstairs, whose husband is in the Pacific, has noticed what comes up the stairs.` : 'There is a roast on your table every Sunday as if there were no war, and the woman downstairs, whose husband is in the Pacific, has noticed what comes up the stairs.'}`; },
    options: () => [opt('share', '"Send a parcel downstairs every week. And to every house with a blue star."', 'The block eats as well as you do, more or less. You are seen as a patriot, in your fashion.'), opt('hide', '"Eat in the back, and keep the curtains closed."', 'Nothing changes but the curtains.'), opt('stop', '"We live on the stamps like everybody else."', 'Your family eats like the block. Your people go on selling, to other families.')],
    resolve: (c, x, k) => {
      const p = me(c), sp = per(c, x.wife);
      if (k === 'share') { pay(p, price(c.w, 300)); sentiment(c, p, 7, 0); rep(p, 'generosity', 4); return 'Every Saturday a boy went round the block with parcels wrapped in butcher paper: a chicken, a pound of coffee, sugar, butter. No note. Every house with a blue star in the window. When the men came home in 1945, some of them came to the club to shake your hand before they went upstairs to their own families.'; }
      if (k === 'hide') { sentiment(c, p, -3, 0); return `The curtains stayed closed on Sundays. The woman downstairs stopped saying good morning. When her husband came home, she told him, and he looked at you on the stoop the way men who've been to the war look at men who haven't, which is the way you'd look at a rat in the soup.`; }
      if (sp && isAlive(sp)) slight(c.w, sp, p, 'forbade', 4);
      rep(p, 'honour', 3);
      return `You ate what the stamps allowed, for three years. ${sp ? `${sp.first} complained, and made soup out of a bone and a rumour, and was secretly proud, and told everybody.` : ''} The block knew what you could have had. It counted for something, after.`;
    },
  }),
  era('bond_rally', 1942, 1945, {
    stamp: 'THE WAR', art: 'stage',
    cast: (c, p) => (p.wealth > price(c.w, 1000) ? { cost: price(c.w, 2500), star: c.rng.pick(['Vivian Marlowe', 'Jack Devereaux', 'the Andrews-Kemp Sisters', 'Dolores Vane']) } : undefined),
    title: () => 'The bond rally',
    text: (c, x) => `There is a war bond rally on the steps of the borough hall on Saturday, with a band, and ${String(x.star)} from the pictures, and the mayor. Every business on the avenue is expected to buy, publicly, from the platform. The ward man has let it be known that it would look very well if somebody from your family stood up on the platform and bought the biggest bond of the day. It would also look very well in front of the photographers.`,
    options: (c, x) => [off('big', '"The biggest bond of the day. In my name."', `${money(Number(x.cost))}. A photograph beside a film star, in every newspaper.`, short(me(c), Number(x.cost))), off('company', '"In the name of the vending company. No photographs."', `${money(Number(x.cost) / 2)}. Patriotic, discreet.`, short(me(c), Number(x.cost) / 2)), opt('small', '"One. The twenty-five dollar one, like everybody."', 'You stand in the line with the bakers. Nobody takes your photograph.'), opt('none', '"I am not a man who stands on platforms."', 'The ward man will remember.')],
    resolve: (c, x, k) => {
      const p = me(c), cost = Number(x.cost);
      if (k === 'big') { pay(p, cost); rep(p, 'honour', 4); addHeat(p, 3); sentiment(c, p, 5, 0); note(c, p, `${nm(p)} bought the biggest war bond of the day at the borough hall, beside ${String(x.star)}.`, [], 2, true); return `${String(x.star)} kissed you on the cheek for the photographers and the band played the anthem and the crowd cheered your name, which most of them had never heard said out loud before. The photograph ran in three newspapers. A detective downtown cut it out and put it in a file. Your mother had it framed and hung it over the stove, next to the Pope.`; }
      if (k === 'company') { pay(p, cost / 2); rep(p, 'honour', 2); return 'The Northside Vending Company bought a very large bond, and the mayor thanked it by name. Nobody asked who owned it. Everybody knew.'; }
      if (k === 'small') { pay(p, price(c.w, 20)); return `You stood in the line behind the baker and bought the twenty-five dollar one, and ${String(x.star)} shook your hand while looking at the next man's. The ward man saw you there. He had hoped for more, and told you so, and then he remembered he had bought the same one himself.`; }
      rep(p, 'honour', -2);
      return `The biggest bond of the day was bought by the owner of a department store, who stood next to the film star for the photographers looking like he'd won the war personally, with his chest out and a flag in his lapel. The ward man mentioned, at Christmas, that he'd been disappointed. He mentioned it twice.`;
    },
  }),
  // ================================================================ the boom
  era('television', 1948, 1956, {
    stamp: 'THE BOOM', art: 'stage', weight: 2,
    cast: (c) => ({ cost: price(c.w, 400) }),
    title: () => 'The television set',
    text: (c, x) => `The appliance store on the avenue has a television set in the window, a wooden cabinet with a screen the size of a dinner plate, and every night a crowd stands on the sidewalk watching the wrestling through the glass. It costs ${money(Number(x.cost))}. Nobody on the block has one. ${kids(c.w, me(c)).some((q) => ageOf(c.w, q) < 18) ? 'Your children have' : 'Everybody who eats at your table has'} mentioned this every day for a month, at every meal, in every room, in their sleep.`,
    options: (c, x) => [off('buy', '"Buy it. And the antenna for the roof."', `${money(Number(x.cost))}. The first set on the block. Your front room will never be empty again.`, short(me(c), Number(x.cost))), off('club', '"Buy two. One for the club."', `${money(Number(x.cost) * 2)}. The men will watch the fights at the club, and stay later.`, short(me(c), Number(x.cost) * 2)), opt('hot', '"I know a man who has one with no box."', `${money(Number(x.cost) / 5)}, and no receipt. The number on the back has been filed off.`), opt('no', '"It is a fad. Like the radio was."', 'The children will go to the neighbours\' to watch.')],
    resolve: (c, x, k) => {
      const p = me(c), cost = Number(x.cost);
      if (k === 'no') { const nb = ['Russo', 'Feeney', 'Klein'][p.hood % 3]; for (const kd of kids(c.w, p).filter((q) => ageOf(c.w, q) < 16)) slight(c.w, kd, p, 'forbade', 3); return `The children watch the wrestling at the ${nb}s' now, on Tuesday nights, and come home talking about it, and about how nice the ${nb}s are, and what a good cook Mrs. ${nb} is.`; }
      if (k === 'hot') { pay(p, cost / 5); addHeat(p, 2); for (const kd of kids(c.w, p).filter((q) => ageOf(c.w, q) < 18)) bond(c.w, kd, p, 'generous', 2); return `It came at eleven at night, up the back stairs, under a tablecloth. It gets one station and a half. ${Cap(gran(p.heritage))} has worked out that it gets two if somebody stands at the window with a hand on the pipe, and there is a list on the wall of whose turn it is.`; }
      pay(p, k === 'club' ? cost * 2 : cost);
      for (const kd of kids(c.w, p).filter((q) => ageOf(c.w, q) < 18)) bond(c.w, kd, p, 'generous', 4);
      if (k === 'club') standing(p, 2);
      return `The set came on a truck, and two men carried it up the stairs while the whole block watched. That night there were nineteen people in your front room watching a man in a cape throw another man out of a ring, and ${gran(p.heritage)} sat closest, and shouted the loudest. ${k === 'club' ? 'At the club, the men watch the fights on Fridays and stay until two, and tell each other things they would not have said before there was something else to look at.' : ''}`;
    },
  }),
  era('veteran', 1946, 1952, { needs: ['people of his own'],
    stamp: 'HOME', art: 'bar',
    cast: (c, p) => { const v = pickFrom(c, [...crew(c.w, p, (q) => q.traits.includes('veteran')), ...civilians(c.w, p, (q) => q.sex === 'm' && q.traits.includes('veteran'), 30)]); if (!v) return; return { man: v.id }; },
    title: (c, x) => `${per(c, x.man)!.first} came home different`,
    text: (c, x) => { const v = per(c, x.man)!; return `${v.first} ${v.last} came home from the war in the winter with a medal he will not talk about. He does not sleep. He drinks at the bar on ${mainStreet(c.w, me(c))} until it closes and walks the streets until it is light. Last week he put a man through the bar's front window for dropping a tray. He is a very good shot, people say. He learned on islands nobody had heard of before.`; },
    options: () => [opt('help', '"Get him a doctor, the one for the nerves. And a job where he can be alone with his thoughts."', 'Patience, and some money. He may come back to himself.'), opt('use', '"A man who shoots like that ought to be working. For us."', 'Useful. Possibly dangerous to everyone, including you.'), opt('none', '"Every man who came back has his own war. Leave him to it. Buy him a drink."', 'He will find his own way, or he will not.')],
    resolve: (c, x, k) => {
      const p = me(c), v = per(c, x.man);
      if (!v || !isAlive(v)) return;
      if (v.tier !== 'full') { v.tier = 'full'; c.w.idx?.full.add(v.id); }
      if (k === 'help') { pay(p, price(c.w, 300)); owes(c.w, v, p, 'saved_life', 14); health(v, 10); return `The doctor for the nerves had been in the war himself, in a tank, and has a nervous cough. ${v.first} sees him on Wednesdays. He drives a delivery truck at night now, alone, on the long routes upstate, and sleeps in the day, and doesn't drink. He came to Sunday dinner once and ate everything, three plates of ${sunday(me(c).heritage)}, said nothing, and shook your hand at the door for a long time.`; }
      if (k === 'use') { if (v.outfitId === null && p.outfitId !== null) { const o = outfitOf(c.w, p); if (o) { v.outfitId = o.id; v.rank = 'associate'; v.role = 'enforcer'; v.capo = p.rank === 'capo' ? p.id : p.capo; bumpGen(c.w); } } dread(c.w, p, v, 'saw_kill', 4); rep(p, 'menace', 2); return `${v.first} works for your people now, when there is work of a certain kind. He does it without pleasure and without hesitation, and afterwards he goes home and doesn't sleep. The men are afraid of him. They keep their backs off his side of the room. So, to be honest, are you.`; }
      return c.rng.chance(0.5) ? `${v.first} found his own way, slowly: a job at the docks, a girl from the parish, a baby by the spring. He nods to you on the street. He has stopped walking at night.` : `${v.first} went under a subway train in the spring. The coroner called it an accident. The men from his old company came to the funeral in their uniforms, and stood at the back, with their hats in their hands, and left before the lunch.`;
    },
  }),
  era('suburbs', 1950, 1965, {
    stamp: 'THE BOOM', art: 'car',
    cast: (c, p) => { const sp = spouseOf(c.w, p); if (!sp || kids(c.w, p).filter((k) => ageOf(c.w, k) < 14).length === 0) return; return { wife: sp.id, cost: price(c.w, 4000), kin: sib(c.w, sp).filter((q) => ageOf(c.w, q) >= 21 && q.outfitId === null)[0]?.id ?? '' }; },
    title: () => 'A house with a lawn',
    text: (c, x) => { const sp = per(c, x.wife)!; return `${sp.first} has been out to the new houses past the airfield with ${his(sp)} sister: whole streets of them, all alike, with lawns and driveways and a school with a playing field, built on what was potato fields two years ago. ${He(sp)} brought home a brochure and left it on the kitchen table, open, with a coffee ring on the lawn. ${He(sp)} wants the children to grow up with grass. ${He(sp)} wants them to grow up somewhere nobody knows who their ${me(c).sex === 'm' ? 'father' : 'mother'} is, and where the grass doesn't have a cop in it.`; },
    options: (c, x) => [off('move', '"Buy it. We go in the spring. I\'ll learn to mow."', `${money(Number(x.cost))}. The children grow up on a lawn. You drive in to the old neighbourhood every morning.`, short(me(c), Number(x.cost))), off('paper', per(c, x.kin) ? `"A little down, and the bank for the rest. In ${per(c, x.kin)!.first}'s name."` : '"A little down, and the bank for the rest. In somebody else\'s name."', `${money(Number(x.cost) / 5)} now, and twenty years of paper. The bank likes a name with a job attached to it.`, short(me(c), Number(x.cost) / 5)), ...(me(c).wealth < Number(x.cost) / 5 ? [opt('later', '"Not this year. Keep the brochure."', 'You have not got it, and it is better said than not said.')] : []), opt('stay', '"The neighbourhood made us. We stay. Where am I going to get a decent sandwich out there?"', 'Your children grow up where you did, among the people who know you.')],
    resolve: (c, x, k) => {
      const p = me(c), sp = per(c, x.wife);
      if (!sp || !isAlive(sp)) return;
      if (k === 'later') { slight(c.w, sp, p, 'forbade', 2); return `${sp.first} put the brochure in the drawer with the string and the birthday candles. Every so often you hear the drawer.`; }
      if (k === 'paper') {
        const kin = per(c, x.kin), young = kids(c.w, p).filter((q) => ageOf(c.w, q) < 14);
        pay(p, Number(x.cost) / 5); bond(c.w, sp, p, 'listened', 13); standing(p, -1);
        for (const kd of young) { bond(c.w, kd, p, 'generous', 4); kd.legit = kd.legit || c.rng.chance(0.3); }
        note(c, p, `The ${c.w.houses[p.houseId]?.name ?? p.last}s moved out to the new houses past the airfield.`, [], 1, true);
        return `You moved in April. The children ran around the lawn in their socks until it was dark. As far as the county knows the house belongs to ${kin ? `${sp.first}'s ${kin.sex === 'm' ? 'brother' : 'sister'} ${kin.first}, who has begun to have views about the gutters` : `a cousin of ${sp.first}'s with a job at the gas company, who has begun to have views about the gutters`}.`;
      }
      if (k === 'move') { pay(p, Number(x.cost)); bond(c.w, sp, p, 'listened', 16); for (const kd of kids(c.w, p).filter((q) => ageOf(c.w, q) < 14)) { bond(c.w, kd, p, 'generous', 4); kd.legit = kd.legit || c.rng.chance(0.3); } standing(p, -1); note(c, p, `The ${c.w.houses[p.houseId]?.name ?? p.last}s moved out to the new houses past the airfield.`, [], 1, true); return `You moved in April. The children ran around the lawn in their socks until it was dark. The neighbours are a dentist, an insurance man and a pilot, who wave at you in the mornings with a rake and have no idea. The dentist asked what you do. You said import. You drive in to the old neighbourhood at seven and come home at midnight, and in between you're who you always were.`; }
      slight(c.w, sp, p, 'forbade', 10);
      return `You stayed. The brochure was in a kitchen drawer for years. The children grew up on the stoop, and on the roof in summer, and on the avenue, knowing everybody and known by everybody. ${sp.first} says it was the right decision, in a voice that means ${he(sp)} is still deciding, and has a brochure in the drawer, still.`;
    },
  }),
  // ================================================================ exposure
  era('hearings_home', 1957, 1967, { men: ['boss'],
    stamp: 'EXPOSURE', art: 'stage',
    cast: (c, p) => { const kid = pickFrom(c, kids(c.w, p).filter((k) => ageOf(c.w, k) >= 10 && ageOf(c.w, k) <= 18)); const b = bossOf(c.w, p) ?? (p.rank === 'boss' ? p : undefined); if (!kid || !b || !inLife(p)) return; return { kid: kid.id, boss: b.id }; },
    title: () => 'On television',
    text: (c, x) => { const k = per(c, x.kid)!, b = per(c, x.boss)!; return `The Senate hearings are on television every afternoon, and every afternoon the whole country watches men from families like yours take the Fifth. Today it was ${b.id === me(c).id ? 'you' : `${b.first} ${b.last}`}, under the lights, with his hands folded. ${k.first} watched it at a friend's house. ${He(k)} came home and stood in the kitchen doorway and asked you whether it was true, what they say on the television.`; },
    options: () => [opt('truth', '"Sit down. Some of it\'s true. Not all."', 'The truth, at last. Some of it.'), opt('deny', '"It\'s politics. They need somebody to blame, and it\'s always us."', 'The answer every family on the avenue gave that year.'), opt('silence', '"We don\'t talk about that in this house. Eat your dinner."', 'A wall. The child will climb it someday, or not.')],
    resolve: (c, x, k) => {
      const p = me(c), kid = per(c, x.kid);
      if (!kid || !isAlive(kid)) return;
      if (k === 'truth') { bond(c.w, kid, p, 'told_truth', 14); if (c.rng.chance(0.3)) kid.legit = true; return `You told ${him(kid)}, at the kitchen table, with the television off. ${kid.first} listened without interrupting, the way you listen to the boss, and at the end ${he(kid)} said, "I knew," which you had not expected, and then, "I don't care," which you had not expected either, and which you do not believe.`; }
      if (k === 'deny') { remember(c.w, kid.id, p.id, { kind: 'slight', act: 'lied_to', w: 8 }); return `${kid.first} said, "OK," and went to ${his(kid)} room and shut the door very gently, which was worse than slamming it. The next day ${he(kid)} watched the hearings again, all of them, at the friend's house, and took notes.`; }
      slight(c.w, kid, p, 'forbade', 6);
      return `${kid.first} never asked again. ${He(kid)} watched the hearings to the end, at other people's houses, and kept what ${he(kid)} learned to ${him(kid)}self, the way you taught ${him(kid)} to without meaning to.`;
    },
  }),
  era('march', 1961, 1970, {
    stamp: 'EXPOSURE', art: 'street',
    cast: (c, p) => { const kid = pickFrom(c, kids(c.w, p).filter((k) => ageOf(c.w, k) >= 17 && ageOf(c.w, k) <= 24)); if (!kid) return; return { kid: kid.id, what: year(c.w) < 1966 ? 'civil' : 'war' }; },
    title: (c, x) => `${per(c, x.kid)!.first} is marching`,
    text: (c, x) => { const k = per(c, x.kid)!; return String(x.what) === 'civil' ? `${k.first} is going south on a bus with a group from the college, to march, to sit at lunch counters, to be arrested in towns whose names you have never heard. ${He(k)} told you at dinner between mouthfuls of ${sunday(me(c).heritage)}, like it was the weather. Your wife dropped a fork. Men are being killed down there for less.` : `${k.first} has been marching against the war: downtown, on the avenue, in front of the draft board on the Concourse. ${His(k)} picture was in the newspaper, holding a sign, with long hair down to the shoulders. A capo at the club showed it to you, laughing, and slapped the table. You didn't laugh. You asked him for the clipping.`; },
    options: (c, x) => [opt('bless', '"Go. And call every night."', 'You let your child be brave in a way you never were.'), opt('forbid', '"Not while you live under my roof."', 'Your child may move out from under it.'), opt('quiet', `"${String(x.what) === 'civil' ? 'If anybody touches you down there, call me. I know people in every city.' : 'If the draft board wants you, the draft board can be talked to.'}"`, 'Protection, in your own way. Your child may not want it.')],
    resolve: (c, x, k) => {
      const p = me(c), kid = per(c, x.kid);
      if (!kid || !isAlive(kid)) return;
      if (k === 'bless') { bond(c.w, kid, p, 'took_side', 14); kid.skills.nerve = Math.min(20, kid.skills.nerve + 2); return String(x.what) === 'civil' ? `${kid.first} called every night from pay telephones in towns with names like a hymn. ${He(kid)} was arrested twice and beaten once and came home in the autumn thinner and older and sure of things. ${He(kid)} hugged you at the bus station for a long time, and you let ${him(kid)}, and the whole station watched, and you didn't care.` : `${kid.first} marched. You did not. But you went downtown once, on a Saturday, and stood across the street in your good coat and watched ${him(kid)} go by with the sign, and ${he(kid)} saw you, and ${he(kid)} has never forgotten it. You were wearing your hat. You took it off.`; }
      if (k === 'forbid') { wound(c.w, kid, p, 'forbade', 16); return `${kid.first} moved out in a week, to an apartment with four other students and a mattress on the floor and a poster of a man with a beard. ${He(kid)} went anyway. ${He(kid)} comes home at ${['Christmas', 'Easter'][kid.id % 2]} and is very polite, and eats everything, and leaves early.`; }
      slight(c.w, kid, p, 'kept_out', 4); rep(p, 'menace', 1);
      return String(x.what) === 'civil' ? `${kid.first} went. In one of the towns, a sheriff's deputy who had been very rough with the marchers on Monday was very polite on Tuesday, after a telephone call from a man in Chicago who owed a man in New Harrow. ${kid.first} never knew why. You hope.` : `The draft board on the Concourse lost ${kid.first}'s file, in a filing cabinet that also held an envelope. ${kid.first} found out, eventually. ${He(kid)} was furious. ${He(kid)} was also not in the jungle.`;
    },
  }),
  era('dark_city_65', 1965, 1965, { needs: ['people of his own'],
    stamp: 'THE BLACKOUT', art: 'street', weight: 6,
    cast: () => ({}),
    title: () => 'The lights go out',
    text: () => `At twenty-seven minutes past five on a Tuesday in November, every light in New Harrow went out at once: the avenue, the bridges, the towers on Exchange Hill, the subway in its tunnels. The whole city is dark under a full moon. People are directing traffic with flashlights and, in one case, a lit cigar. Nobody knows how long it will last. The men are at the club, in the dark, with the candles somebody's mother lent them, waiting to hear what you want.`,
    options: () => [opt('guard', '"Every man on the avenue, with flashlights. Nobody touches a store on our block."', 'The neighbourhood safe all night, under your protection.'), opt('help', '"Get the old people down from the top floors, and the people out of the subway."', 'A long night carrying strangers.'), opt('home', '"Everybody go home to their families. Eat something. Don\'t be heroes."', 'The night belongs to the city.')],
    resolve: (c, x, k) => {
      const p = me(c);
      if (k === 'guard') { sentiment(c, p, 6, 3); return `${lads(c)} stood on every corner of the avenue all night with flashlights, and not a window broke, and when the lights came back on at dawn the shopkeepers came out and shook their hands. The newspapers said the city had behaved beautifully. Your block behaved beautifully with some help.`; }
      if (k === 'help') { sentiment(c, p, 7, 0); rep(p, 'honour', 3); return `${lads(c)} carried an old man down eleven flights of stairs on a kitchen chair, complaining the whole way, and walked forty people out of a stuck subway train along the tracks with candles. One of the forty was a judge. He sent a case of good whiskey to the club with a card that said only "Thank you," and his name, and a number where he could be reached.`; }
      for (const m of alive(c.w, [p.spouse ?? -1, ...p.children])) bond(c.w, m, p, 'was_there', 4);
      return `You walked home by moonlight and sat in the kitchen with the family and every candle in the house, and played ${game(p.heritage)} until the lights came back at dawn. Nine months later the maternity wards were full. Nobody could explain it. Everybody could.`;
    },
  }),
  // ================================================================ the bad years
  era('heroin', 1966, 1982, {
    stamp: 'THE BAD YEARS', art: 'alley', weight: 2.5,
    cast: (c, p) => { const kid = pickFrom(c, [...kids(c.w, p), ...sib(c.w, p).flatMap((s) => kids(c.w, s))].filter((k) => ageOf(c.w, k) >= 16 && ageOf(c.w, k) <= 28 && !isJailed(c.w, k) && k.id !== p.id)); if (!kid) return; return { kid: kid.id, cost: price(c.w, 2000) }; },
    title: (c, x) => `${per(c, x.kid)!.first} is using`,
    text: (c, x) => { const k = per(c, x.kid)!; return `${k.first} has been thin since the summer, and sleepy, and borrowing money from everybody in the family and paying it back to nobody, and wearing long sleeves in July. Yesterday ${his(k)} mother found the needle, wrapped in a handkerchief, in the toe of a shoe, and sat down on the bed and didn't get up for an hour. The heroin on the corner of ${mainStreet(c.w, me(c))} comes, by a long road, from people who do business with people you do business with.`; },
    options: (c, x) => [off('farm', `"${per(c, x.kid)!.first} goes to the farm upstate. Tonight. For as long as it takes, I don\'t care what it costs."`, `${money(Number(x.cost))}. A clinic with locks on the doors, run by a doctor who owes you.`, short(me(c), Number(x.cost))), opt('dealer', '"Find out who sold it to the kid. Then I want him."', 'Vengeance on a corner. There will be another dealer on the corner by the weekend.'), opt('hard', `"${per(c, x.kid)!.first} comes off it here, in the back room, and I sit with them."`, 'The hardest week of two lives. It works, sometimes.')],
    resolve: (c, x, k) => {
      const { rng } = c;
      const p = me(c), kid = per(c, x.kid);
      if (!kid || !isAlive(kid)) return;
      if (k === 'farm') { pay(p, Number(x.cost)); if (rng.chance(0.65)) { health(kid, 15); bond(c.w, kid, p, 'saved_life', 16); return `${kid.first} spent seven months on the farm upstate, chopping wood and hating you, and writing you letters you never answered and kept. ${He(kid)} came home in the spring, clear-eyed and heavy and very quiet, and went to work at a job you found, and has not touched it since. ${He(kid)} thanked you once, at a wedding, drunk on champagne, which is allowed.`; } health(kid, -10); return `${kid.first} walked out of the farm upstate in the third month and hitchhiked back to the city and the corner. The doctor who owes you sent back half the money and a letter that said some people can't be helped until they decide to be. You read it twice in the car, with the engine off.`; }
      if (k === 'dealer') { rep(p, 'menace', 3); addHeat(p, 6); hoodHeat(c.w, p.hood, 5); if (rng.chance(0.4)) { health(kid, -20); if (kid.health < 15) { die(c, kid, 'an overdose'); return `The dealer on the corner was found in the river. The next one came on the Monday, with better heroin. ${kid.first} was found in a hallway on ${mainStreet(c.w, p)} in March, and the family buried ${him(kid)} at ${['St. Anthony\'s', 'the cemetery on the hill'][kid.id % 2]}, and you stood at the grave with your hat against your chest and understood exactly what you had done and what you hadn't.`; } } return `The dealer on the corner was found in the river. Another dealer was on the corner by Monday, in the same coat. Somewhere a man you'll never meet moved a little more weight through a different street. Your family is exactly where it was, and nobody sleeps.`; }
      bond(c.w, kid, p, 'nursed', 20);
      if (rng.chance(0.55)) { health(kid, 10); return `You sat with ${kid.first} in the back room of the club for nine days while ${he(kid)} sweated and shook and cursed you and begged you and threw up and slept, and woke up crying for ${his(kid)} mother. On the tenth day ${he(kid)} ate an egg. You've never been so tired, or so proud of anybody. It was a lousy egg.`; }
      return `You sat with ${kid.first} in the back room for nine days. On the tenth ${he(kid)} said ${he(kid)} was going for cigarettes, and did not come back until a month later, high, apologising. You will try again. You will go on trying.`;
    },
  }),
  era('garbage', 1968, 1981, { needs: ['people of his own'],
    stamp: 'THE BAD YEARS', art: 'truck',
    cast: (c, p) => (inLife(p) ? { cost: price(c.w, 800) } : undefined),
    title: () => 'The garbage strike',
    text: () => 'The sanitation men have been out for nine days and the garbage is piled to the second floor on every street in the borough. The rats are bold, and one of them has been seen riding the bus. The newspapers are calling it the end of the city. Your people have trucks, and men who will drive them, and a dump in the marshes that asks no questions.',
    options: (c, x) => [opt('sell', '"Every building that wants it gone pays by the bag."', 'Money from every landlord in the borough. The union will remember whose trucks crossed its line.'), off('free', '"Clear our block. Free. Every bag."', `${money(Number(x.cost))}. The only clean street in the city.`, short(me(c), Number(x.cost))), opt('union', '"We don\'t cross the union. Those boys are friends of ours."', 'The garbage stays. The union owes you.')],
    resolve: (c, x, k) => {
      const p = me(c);
      if (k === 'sell') { p.wealth += price(c.w, 1500); sentiment(c, p, -1, 2); return 'Your trucks worked the borough at night with their lights off, and every landlord paid, and some of them paid twice. When the strike ended, a man from the union came to the club in a short-sleeved shirt and said, politely, that he had a long memory, and you said, politely, that so did you. Then you both had coffee.'; }
      if (k === 'free') { pay(p, Number(x.cost)); sentiment(c, p, 7, 0); note(c, p, `During the garbage strike, ${mainStreet(c.w, p)} was the cleanest street in the city.`, [], 1, true); return `By the second night ${mainStreet(c.w, p)} was clean and swept and smelling of disinfectant, an island in a sea of garbage, and television crews came from downtown to film it. Nobody would say who'd done it. Everybody on the block told them anyway, at length, and one woman asked for a copy of the film.`; }
      standing(p, 1);
      return 'The garbage stayed for seventeen days. When the strike ended, the union local sent a man to the club with a bottle and an understanding. There will be fewer questions, from now on, about whose trucks go where.';
    },
  }),
  era('mugged', 1970, 1992, {
    stamp: 'THE BAD YEARS', art: 'alley',
    cast: (c, p) => { const old = [P(c.w, p.mother), P(c.w, p.father)].find((q) => q && isAlive(q) && ageOf(c.w, q) >= 65); if (!old) return; return { old: old.id }; },
    title: (c, x) => `${per(c, x.old)!.first} was robbed`,
    text: (c, x) => { const o = per(c, x.old)!; return `${o.first} was knocked down on the steps of the subway on ${mainStreet(c.w, me(c))} by two boys who took ${his(o)} purse and ran. ${He(o)} has a broken wrist and a black eye and is more angry than hurt. In the old days nobody would have dared, on this block, to touch anybody's mother, let alone yours. The block isn't what it was. Neither, the street is saying, are you, and the street is saying it loud, at the barber's.`; },
    options: () => [opt('hunt', '"Find them. Bring them to me. I want to see their faces."', 'The street will learn that the old rules still hold here.'), opt('move', '"You\'re coming to live with us, Ma. Out of this neighbourhood."', 'The old one safe, and leaving the block behind.'), opt('car', '"From now on a car takes you everywhere. And a man walks you to the door."', 'Safety, and a little of the old pride.')],
    resolve: (c, x, k) => {
      const p = me(c), o = per(c, x.old);
      if (!o || !isAlive(o)) return;
      if (k === 'hunt') { rep(p, 'menace', 3); sentiment(c, p, 2, 5); hoodHeat(c.w, p.hood, 3); return c.rng.chance(0.7) ? `It took three days. The boys were brought to the club, one at a time, and what happened to them there happened. ${o.first}'s purse came back with everything in it, and a note in a child's handwriting that said sorry, with the S backwards. Nobody on the block has been robbed since.` : `It took three weeks and they were never found. They weren't from the neighbourhood. Nobody is, any more. The men at the club stopped talking about it after a while and started talking about the Mets.`; }
      if (k === 'move') { bond(c.w, o, p, 'took_me_in', 14); return `${o.first} came to live in your back bedroom, furious, and complained about everything for a year, and then stopped complaining and started running the house. ${He(o)} still goes back to the old block on Sundays, in the car, to Mass, and looks at it all out of the window.`; }
      bond(c.w, o, p, 'generous', 8);
      return `A car takes ${o.first} to Mass, the market, the doctor, and a young man from the club walks ${him(o)} to the door and waits until it closes. ${He(o)} tells everybody on the block about the car. ${He(o)} is very proud of it.`;
    },
  }),
  era('dark_city_77', 1977, 1977, { needs: ['people of his own'],
    stamp: 'THE BLACKOUT', art: 'fire', weight: 6,
    cast: () => ({}),
    title: () => 'The lights go out again',
    text: () => `Lightning hit the lines upstate on a hot night in July, and the city went dark again. It is not like the last time. Within an hour there are fires in Northmoor and crowds pulling the grates off stores on every avenue, and a man is wheeling a sofa down the middle of the street like it's the most natural thing in the world, and the police are nowhere. The men are at the club with the lights from car headlamps, asking what you want.`,
    options: () => [opt('guard', '"Every man out with a bat. Nobody touches our block. Nobody."', 'Your block survives the night. Others will not.'), opt('take', '"There are warehouses full of televisions on the river road. Tonight they are anybody\'s."', 'Money in one night. A block that sees you looting with everyone else.'), opt('home', '"Everybody home. Lock the doors."', 'The night burns without you.')],
    resolve: (c, x, k) => {
      const p = me(c);
      if (k === 'guard') { sentiment(c, p, 8, 4); rep(p, 'honour', 2); return `${lads(c)} stood on the corners of the block with baseball bats until dawn, chewing gum, not talking. Two blocks away the avenue burned. Your block did not lose a window. The next week the shopkeepers paid early, every one, and some paid double, and the butcher cried.`; }
      if (k === 'take') { p.wealth += price(c.w, 2000); sentiment(c, p, -4, 2); addHeat(p, 5); return 'By dawn four trucks had emptied two warehouses on the river road of televisions, stereos and a container of something nobody could identify. The block saw the trucks go by, and who was in the first one. They are not sure, any more, what you are for.'; }
      return 'You stayed home with the doors locked and the family around the kitchen table, listening to the sirens. In the morning, smoke was rising from Northmoor like a city at war. Your block was intact. Your block will remember you were not on it.';
    },
  }),
  // ================================================================ the reckoning
  era('crack', 1984, 1994, { needs: ['people of his own'],
    stamp: 'THE RECKONING', art: 'alley', weight: 3,
    cast: (c, p) => ({ v: variant(c, 2), crew: c.rng.pick(['the Crown Street boys', 'a Dominican crew from Fort Ashe', 'the Ashgrove Posse', 'kids from the projects by the river']) }),
    title: () => 'The corner',
    text: (c, x) => vary(x, [
      `There are boys on the corner of ${mainStreet(c.w, me(c))} selling crack in little vials with coloured caps: ${String(x.crew)}, sixteen years old, with beepers and guns they hold sideways. In the old days the block was yours and nothing was sold on it without your word. These boys haven't heard of the old days. They think the old days is a radio station. The old women are afraid to go to Mass.`,
      `Somebody shot a nine-year-old girl on ${mainStreet(c.w, me(c))} last night, by accident, from a car, aiming at a boy on the corner who sells crack for ${String(x.crew)}. The girl will live. She had a pink ribbon in her hair and it was on the sidewalk for an hour. The block is looking at you the way it looked at your father, in the old days, when something had to be done.`,
    ]),
    options: () => [opt('clear', '"Clear the corner. Tonight. Whatever it takes. I\'m not asking."', 'The old rules. A war with kids who have nothing to lose and don\'t know your name.'), opt('tax', '"They sell, they pay. Like everybody else. Money is money."', 'Money from the poison. The old women will never forgive it.'), opt('cops', '"Tell the precinct exactly where they keep it. Make a phone call. Use a handkerchief."', 'The police do your work. It is not how it was done.')],
    resolve: (c, x, k) => {
      const p = me(c);
      if (k === 'clear') { rep(p, 'menace', 4); sentiment(c, p, 8, 6); addHeat(p, 8); hoodHeat(c.w, p.hood, 6); return c.rng.chance(0.6) ? `It was done in one night, the way things were done in the old days, with two cars and no talking, and it was in the newspapers for a week. The corner is empty. The old women walk to Mass again and one of them brought you a cake. On the next block over, two months later, the boys came back.` : `It was done, mostly. One of the boys from ${String(x.crew)} shot back, and one of the men is in the hospital with a bullet in his hip, complaining about the Jell-O. The corner is empty. The war isn't over. It just moved down the block, where it has more room.`; }
      if (k === 'tax') { p.wealth += price(c.w, 2500); sentiment(c, p, -9, 2); rep(p, 'honour', -6); return 'The boys pay on Fridays, a kid in a hooded jacket handing an envelope to a man who once ran numbers for your father, and neither of them looks up. The money is very good. The old women have stopped nodding to you on the street, and the priest has stopped asking for the roof, and your own wife has stopped asking where it came from.'; }
      rep(p, 'honour', -2); standing(p, -2); sentiment(c, p, 3, 0); addHeat(p, -2);
      return `You had it passed to the precinct through a lawyer: the apartment, the stash, the times. The raid was on the news with a captain standing in front of a table of vials like a man with a fish he caught. The corner was empty for three weeks. Some of the old men at the club know where the precinct got it, and they don't look at you the same. One of them has stopped sitting in your chair.`;
    },
  }),
  era('tabloid', 1982, 1999, {
    stamp: 'THE PAPERS', art: 'paper',
    cast: (c, p) => (inLife(p) && p.standing >= 30 ? { nick: c.rng.pick(['the Velvet Glove', 'the Gentleman', 'the Tailor', 'Sunday Best', 'the Teflon Man of the Avenue']) } : undefined),
    title: (c, x) => `"${String(x.nick)}"`,
    text: (c, x) => `The tabloid on the newsstand has your photograph on the front page, coming out of a restaurant in a good coat, with a headline: ${String(x.nick).toUpperCase()}. They've given you a name. People are using it: the doorman, the waiter, a man at the car wash who has never met you and says it like a prayer. Your lawyer thinks it's terrible and has said so, in writing, twice. Your grandchildren think it's wonderful and want it on a T-shirt.`,
    options: () => [opt('wear', '(Wave to the photographers. Wear the coat.)', 'Fame. Juries read newspapers too, and some of them are fans.'), opt('hide', '(Go in by the kitchen door from now on.)', 'The photographers will wait at the kitchen door.')],
    resolve: (c, x, k) => {
      const p = me(c);
      if (k === 'wear') { p.nick = String(x.nick).replace(/^the /i, 'the '); rep(p, 'menace', 2); standing(p, 2); addHeat(p, 8); return `You waved. The photograph ran the next day: you, smiling, a hand raised, like a man running for office, with a toothpick. Now they all call you ${String(x.nick)}, even the people who are trying to put you in prison. Especially them. A prosecutor said it on the courthouse steps and had to cough.`; }
      addHeat(p, 2);
      return `You went in by the kitchen door. The photograph of you going in by the kitchen door, past the dumpsters, with a cook in an apron holding it open, ran on page three under the headline HIDING. You can't win with these people. They've got a headline for everything, and the headline is always bigger than the story.`;
    },
  }),
  era('tapes', 1983, 1998, { men: ['boss'],
    stamp: 'THE RECKONING', art: 'telephone',
    cast: (c, p) => { const b = bossOf(c.w, p) ?? crew(c.w, p, (q) => ['capo', 'underboss'].includes(q.rank))[0]; if (!b || !inLife(p)) return; return { boss: b.id }; },
    title: () => 'The tapes',
    text: (c, x) => { const b = per(c, x.boss)!; return `At the pre-trial hearing the government played its tapes: four hundred hours, from a microphone in the back room of a social club. Most of it is men talking about food. On reel thirty-one, ${b.first} ${b.last}, in his own voice, talking about you: what you're worth, what you're not, how long you'll last, and a joke about your wife's cooking. Everybody in the courtroom heard it, including a nun in the second row. Your lawyer has a transcript. Everybody at the club has read it, twice, and some of them out loud.`; },
    options: (c, x) => [opt('swallow', '(Say nothing. Smile at him in the hallway.)', 'Dignity. He\'ll never know what you think. Neither will anybody.'), opt('confront', `"I heard reel thirty-one, ${per(c, x.boss)!.first}. You want to say it again, to my face?"`, 'Said to his face. He will respect it, or he will fear it.'), opt('remember', '(Write it down, somewhere, in your head, for later.)', 'A grudge with a recording. Patience.')],
    resolve: (c, x, k) => {
      const p = me(c), b = per(c, x.boss);
      if (!b || !isAlive(b)) return;
      if (k === 'swallow') { rep(p, 'honour', 2); esteem(c.w, b, p, 'humble', 6); return `You smiled at him in the hallway of the courthouse and asked after his wife. He looked at you the way a man looks at a dog that didn't bite, wondering when it will, and then he asked after yours.`; }
      if (k === 'confront') { if (c.rng.chance(0.5)) { esteem(c.w, b, p, 'stood_up', 10); return `He looked at you, and then he laughed, and put his arm around your shoulders and said that a man says all sorts of things over a plate of macaroni, and that you, of all people, ought to know how much he values you, you, of all people. Then he said it again, more slowly, so you would know he meant it this time.`; } dread(c.w, b, p, 'knows_past', 10); wound(c.w, b, p, 'made_demands', 8); return `He didn't laugh. He said, "Good," and nothing else, and walked away down the hall with his hands in his pockets. That was a month ago. You've started looking under your car before you start it.`; }
      wound(c.w, p, b, 'insulted', 18);
      return `You wrote it down, in your head, every word of reel thirty-one, and you know it by heart now, like the Hail Mary. You said it once in the shower, to the tiles. There'll be a time. There's always a time. You can wait. You've got the patience of a man with a long lease.`;
    },
  }),
  era('developer', 1985, 2012, { needs: ['people of his own'],
    stamp: 'THE CITY', art: 'crane',
    cast: (c) => { const q = somebody(c, { sex: 'm', roles: ['lawyer', 'clerk', 'landlord', 'politician', 'shopkeeper'], age: [32, 68], also: (z) => z.hood !== me(c).hood }); return q && { cost: price(c.w, 30000), who: q.id, name: nm(q) }; },
    title: () => 'An offer for the old block',
    text: (c, x) => `A developer, ${String(x.name)}, in a camel coat and a pair of shoes that have never met a puddle, wants the whole block: the tenements, the bakery, the old social club where your people have met since before you were born. There will be glass towers and a gym and a coffee shop that sells coffee for four dollars a cup, and nobody will know what a cannoli is. For the club alone the offer is ${money(Number(x.cost))}. The old men at the club say it's the end of the world. The young ones have already priced the boats.`,
    options: () => [opt('sell', '"Sell. Everything has its time. Even us."', 'A great deal of clean money. The old block becomes somebody else\'s, with a gym.'), opt('refuse', '"The club is not for sale. Not at any price. Tell him that."', 'The old place stays. The towers go up around it.'), opt('squeeze', '"Sell, but only after the developer understands about the concrete, and the carting, and the unions."', 'Clean money and dirty money both, from the same towers.')],
    resolve: (c, x, k) => {
      const p = me(c), cost = Number(x.cost);
      if (k === 'sell') { p.wealth += cost; for (const m of crew(c.w, p, (q) => ageOf(c.w, q) >= 60)) slight(c.w, m, p, 'sold_out', 6); note(c, p, `${nm(p)} sold the old social club to ${String(x.name)}.`, [], 2, true); return `The club closed on a Sunday night with a dinner for everybody who'd ever been a member and was still alive, and veal for ninety. The old men cried into their napkins. A year later there was a gym where the back room was, and women in tight pants running on machines where the card table stood, looking at television screens, going nowhere. Somebody's grandfather says it's the most honest thing that ever happened in that room.`; }
      if (k === 'refuse') { rep(p, 'honour', 3); sentiment(c, p, 4, 0); return `The towers went up on three sides of the club, glass and steel, forty storeys, and the club stayed in the middle of them, four storeys of brick with a striped awning and old men on folding chairs out front. The tourists take photographs of it. The old men wave. One of them has started charging a dollar.`; }
      p.wealth += cost * 1.5; addHeat(p, 6);
      return `${String(x.name)} learned about the concrete, and the carting, and the unions, and what it costs when steel arrives late, and in the end paid a great deal more than the price of the club, and thanked you, and sent a fruit basket. Your people poured the foundations. Your name is on nothing. Everything under it is yours.`;
    },
  }),
  // ================================================================ the long shadow
  era('memoir', 1995, 2019, {
    stamp: 'THE LONG SHADOW', art: 'paper',
    cast: (c, p) => { const r = pickFrom(c, crew(c.w, p, (q) => ageOf(c.w, q) >= 50)); return { man: r?.id ?? '', cost: price(c.w, 5000), v: r ? variant(c, 2) : 1 }; },
    title: () => 'The book',
    text: (c, x) => { const r = per(c, x.man); return vary(x, [`${r ? `${r.first} ${r.last}, who sat at your table for twenty years,` : 'A man who sat at your table for twenty years'} has written a book, or had one written for him by a man from a magazine who wears a scarf. It's called THE LIFE, and it's on the front table at every bookshop in the city, and your name is in the index eleven times, and not one of them is flattering. A television producer has called your lawyer.`, `A television producer from California wants to make a series about families like yours. He's been to the old neighbourhood with a camera, and talked to old women who remember your father, and one who remembers your father's dog. He'd like to talk to you. He'd pay ${money(Number(x.cost))} to "consult". He means it as a compliment. He's wearing sandals.`]); },
    options: (c, x) => [opt('consult', '"Tell him I\'ll consult. For the right money. And I want a say in the casting."', `${money(Number(x.cost))}. Your life, made into something with music over it.`), opt('sue', '"Get the lawyers. All of them. And the one who does the cousin\'s taxes."', 'Expensive. Slow. A great deal more publicity.'), opt('ignore', '"Nobody who knows anything reads those books. Ignore it."', 'True. Everybody else does.')],
    resolve: (c, x, k) => {
      const p = me(c), r = per(c, x.man);
      if (k === 'consult') { p.wealth += Number(x.cost); addHeat(p, 4); return `The series ran for five seasons. The man who plays the character who isn't you, and is, is very handsome and talks with an accent from nowhere, and his hair never moves. You watch it on Sunday nights with the family, who think it's hilarious, and you have to admit some of it is. You laughed at the funeral scene. You told nobody.`; }
      if (k === 'sue') { pay(p, price(c.w, 2000)); addHeat(p, 2); return 'The lawsuit lasted three years and put the book back on the bestseller list twice, which the lawyers say is a funny way to win. In the end the publisher settled for an amount neither side will discuss and a correction on page two hundred and twelve that nobody has ever read, including the lawyers.'; }
      if (r && isAlive(r)) wound(c.w, p, r, 'sold_out', 14);
      return `You never read it. ${kids(c.w, p).some((q) => kids(c.w, q).length) ? 'Your grandchildren' : 'The boys at the club'} did, and your ${kids(c.w, p).some((q) => q.sex === 'f') ? 'daughter' : 'barber'}, and the man at the newsstand, and the waiter at the restaurant, who brings your coffee now with a look that says he knows things about you, and some of them are even true. He tips his head at the cake. He's never done that before.`;
    },
  }),
  era('club_closes', 1998, 2019, {
    stamp: 'THE LONG SHADOW', art: 'bar', weight: 1.5,
    cast: (c, p) => { const o = pickFrom(c, crew(c.w, p, (q) => ageOf(c.w, q) >= 75)); return { old: o?.id ?? '' }; },
    title: () => 'The last of the old ones',
    text: (c, x) => { const o = per(c, x.old); return `${o ? `${o.first} ${o.last} died on Tuesday, at ninety, in his chair by the window of the club. He was the last of them, the last man alive who remembered the old days first-hand, the boats, the ships, the night on the river, and who would tell you the price of eggs in 1931 if you let him.` : 'The last of the old men from the club died on Tuesday, at ninety, in his chair by the window.'} At the funeral the priest was younger than your grandchildren, with a little beard, and the church was a third full, and half of those were looking at their phones. Outside a tour bus went by, and a guide with a microphone was pointing at the club and saying something that made the tourists laugh.`; },
    options: () => [opt('wake', '"A proper wake. The old way. Everybody who\'s left, and the good wine."', 'One more night like the old nights.'), opt('book', '"Somebody ought to write it all down before it\'s gone. I\'ll do it."', 'The family history, in your own words, for whoever comes after.'), opt('quiet', '(Go home. Sit by your own window.)', 'You are the old one now.')],
    resolve: (c, x, k) => {
      const p = me(c);
      if (k === 'wake') { for (const m of crew(c.w, p).slice(0, 6)) bond(c.w, m, p, 'attended_funeral', 4); return `It went on until three in the morning, at the club, with the old songs, the ones nobody under sixty knows the words to, and two men who hadn't spoken since 1974 singing the second verse together. Somebody brought out a photograph from 1946, all of them on the steps in their wide suits and wider ties, and passed it round, and it came back to you with damp fingerprints on it. You're in the front row. You were nineteen. You had a lot of hair.`; }
      if (k === 'book') { note(c, p, `${nm(p)} began writing down the history of the family, in longhand, in a ledger from the club.`, [], 2, false); return `You began that night, in longhand, in a ledger from the club with the old accounts still in the front of it, starting with your grandfather on the boat and the lice. It's not for publishing. It's for whoever in the family is going to need to know. You're on page two hundred now, and you've only got as far as the war, because you keep stopping to argue with yourself about the cheese.`; }
      return `You sat by your own window until it was dark, with a glass of ${drink(p.heritage)} and the lamp off, watching the street, the way the old men did when you were a boy and you thought they were only sitting.`;
    },
  }),
  era('cold_case', 1995, 2019, {
    stamp: 'THE LONG SHADOW', art: 'court',
    cast: (c, p) => (p.kills > 0 && ageOf(c.w, p) >= 55 ? { yr: year(c.w) - c.rng.int(25, 40) } : undefined),
    title: () => 'An old file',
    text: (c, x) => `Two detectives came to your door on a weekday morning, very polite, wiping their feet, one of them young enough to be your grandson. They're with a new squad that reopens old cases, and they have a new machine that reads things off old evidence that nobody could read before. They'd like to talk to you about a night in ${x.yr}. They have a coat from that night, in a plastic bag, in a warehouse in Ashgrove. The young one says it with his whole face, like he's been practising.`,
    options: () => [opt('lawyer', '"Talk to my lawyer. He\'s got a nice office. He\'s got a very nice office."', 'Correct. Expensive. They will come back.'), opt('tea', '(Invite them in. Make coffee. Tell them about the old neighbourhood, for two hours, and nothing else.)', 'Charm, at your age, is a weapon nobody expects.'), opt('coat', '"Find out who in that warehouse likes money. Somebody always does."', 'Evidence goes missing. It always has. It is harder now.')],
    resolve: (c, x, k) => {
      const p = me(c);
      if (k === 'lawyer') { pay(p, price(c.w, 1500)); addHeat(p, 4); return `The lawyer made them go away, for now, with a letter that used the word harassment four times and the word elderly twice, and sent you a bill that used the word retainer eleven times. They'll be back. The coat is still in the warehouse.`; }
      if (k === 'tea') { if (c.rng.chance(0.5 + p.skills.presence / 60)) { addHeat(p, -2); return `You gave them coffee and cake and told them about the feast, the ships, the way the avenue smelled of bread at five in the morning, and they listened, the way people listen to old men, and wrote nothing down. At the door the young one shook your hand and said his grandfather was from the old neighbourhood too. They haven't been back. Your wife says you were shameless. You were.`; } addHeat(p, 8); return `You gave them coffee and talked about the old days for two hours, and the young one listened and nodded and ate your cake, and at the end he said, very gently, wiping his fingers, that it was interesting you remembered the night so well when nobody had told you which night it was.`; }
      addHeat(p, 5);
      if (c.rng.chance(0.5)) return 'Somebody in the warehouse liked money. The coat in its plastic bag got mislaid during a move, along with three hundred other boxes, and the newspapers called it a scandal of incompetence. You read about it over your eggs, and turned to the crossword.';
      addHeat(p, 10);
      return 'Nobody in the warehouse liked money that much. The man you sent to ask is now a witness, with a lawyer and a very bad haircut. The coat has been sent to a laboratory in another state, in a box with a ribbon on it.';
    },
  }),
  era('newcomers', 1990, 2019, { needs: ['people of his own'],
    stamp: 'THE CITY', art: 'table', weight: 1.5,
    // one of the new outfits really has a young man like this, or nobody comes
    cast: (c, p) => { if (!inLife(p)) return undefined; const NEW = ['albanian', 'colombian', 'russian', 'dominican', 'puertorican']; const q = pickFrom(c, [...ensureIndex(c.w).alive].map((id) => c.w.people[id]).filter((z) => z.sex === 'm' && z.outfitId !== null && z.outfitId !== p.outfitId && NEW.includes(z.heritage) && !NEW.slice(0, 4).includes(p.heritage) && ageOf(c.w, z) >= 20 && ageOf(c.w, z) <= 42 && !isJailed(c.w, z))); const o = q && outfitOf(c.w, q); return q && o ? { man: q.id, who: o.name, name: nm(q) } : undefined; },
    title: () => 'Young men with old manners',
    text: (c, x) => `A young man named ${String(x.name)}, from ${String(x.who)}, asked for a meeting, through a lawyer, which is new. He came alone, in a suit better than yours, with a watch you'd have killed for in 1960, and kissed your hand, which is old. His people are taking over the streets your people have stopped caring about. He would like your blessing, and your advice, and he would pay for both. He would also, he said, very respectfully, like to know where your people's streets end.`,
    options: () => [opt('bless', '"Take what we don\'t use. Pay a share. Keep the peace, and keep the noise down."', 'The future pays rent to the past, for a while.'), opt('refuse', '"Every street in this borough is ours, whether we use it or not. Ask my grandfather."', 'The old claim. Somebody will test it.'), opt('teach', '"Sit. Eat something. Let me tell you how it was done."', 'An old man\'s advice. He may even listen.')],
    resolve: (c, x, k) => {
      const p = me(c), q = per(c, x.man);
      if (q && isAlive(q)) { if (k === 'bless') owes(c.w, q, p, 'favour', 10); else if (k === 'refuse') slight(c.w, q, p, 'refused_favour', 8); else esteem(c.w, q, p, 'gave_lunch', 10); }
      if (k === 'bless') { p.wealth += price(c.w, 1500); rep(p, 'cunning', 2); return `${String(x.name)} pays a share on the first of the month, in an envelope, through the lawyer, and the envelope smells of cologne. His people are on the streets your people left, and the peace has held. Some of the old men say you sold the borough. Some of those same old men have started buying from his people, at a discount.`; }
      if (k === 'refuse') { rep(p, 'menace', 2); standing(p, 2); return `${String(x.name)} thanked you very respectfully and left, and three weeks later a card game your people have run since the war was robbed by men in masks who spoke a language nobody at the table knew, and who took the sandwiches. The test has started.`; }
      rep(p, 'honour', 2); esteem2(c, p);
      return `You talked for three hours: the boats, the docks, the wars, the men who got greedy and the men who got scared. ${String(x.name)} listened to all of it, never interrupting, ate everything you put in front of him, and at the end asked one question, which was the right one. He sends a bottle at Christmas, and a card in your own language, badly spelled. One day he'll run this city, and he'll do it better than your people did, because he listened, and because he can read.`;
    },
  }),
]);

function esteem2(c: Ctx, p: Person) { rep(p, 'cunning', 1); void c; }
void feel; void owes; void he; void bossOf; void standing;
