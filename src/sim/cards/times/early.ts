// The times, the first half: what each decade does to a family on its block, from gin in the bathtub to the house with a
// lawn. Each happens at most once to a house, in its own years.
import { sagaOf } from '../../directors/saga';
import { die } from '../../life';
import { NotePart, PersonPart, ReasonPart, SumPart } from '../../directors/parts';
import { Close, RING } from '../../directors/close';
import { civilians, crew, me, outfitOf, price } from '../../scenekit';
import { numberWord } from '../../text';
import type { Person } from '../../types';
import { age, bumpGen, isAlive, P, type Ctx } from '../../world';
import { Child, Parent, Spouse } from '../family/kin';
import { EVENT, Kindness, Plea } from '../formula';
import { Mates, Neighbour } from '../people';
import { Block, Bond, Dread, Gain, Health, Heat, HoodHeat, Name, Owes, Pay, Slight, Standing, Wound, Written } from '../results';
import { costs } from '../scene';
import type { Stage } from '../stage';
import { era, gets, hasSister, spends, young } from './earlykit';

const catholic = (p: Person) => ['italian', 'irish', 'puertorican', 'dominican', 'colombian', 'albanian'].includes(p.heritage);
const nobodyAtHisSide = (q: Person, { w }: Ctx) => !isAlive(P(w, q.spouse));

// ---------------------------------------------------------------- the dry years

const bathtub = era('bathtub', 1920, 1932, {
  mood: 'tense', size: 0.45,
  formula: EVENT, stamp: 'THE DRY YEARS', art: 'bar', needs: ['people of his own'],
  cast: { woman: new Neighbour({ sex: 'f', age: [45, 120], also: nobodyAtHisSide, better: (q) => (q.spouse === undefined ? 1 : 8) }) },
  title: `{woman}'s bathtub`,
  words: `{woman.name}, a widow on {street}, has been making gin in her bathtub since the law came in, and selling it by the jug from her kitchen window to half the block. It is terrible gin. It tastes of juniper and boot polish. This week two men from the next street went blind from it, or from whatever else was in the tub, and the butcher says it was hers, and the barber says it was hers and a sick cat. The block thinks it was hers. The police haven't decided what they think. The police are waiting to see who brings a ham.`,
  answers: {
    shut: {
      say: `"Tell her the bathtub is for bathing now. We'll sell her customers the real thing."`, hint: `Her trade becomes yours, and nobody else goes blind on your block.`,
      does: [new Block(3, 2), gets(300), new Slight('woman', 'took_venue', 10)],
      ends: `{woman} cried and called you names in the old language that made the men on the stoop laugh, and emptied the bathtub into the drain with you watching, and with a look at your mother's picture on the wall. Her customers buy from a back room on the avenue now, from your people, at a better price for worse company. Nobody else on the block went blind.`,
    },
    supply: {
      say: `"Get her proper alcohol off our trucks. She keeps selling, and she pays us. Everybody eats."`, hint: `A partner on the block, and a better gin.`,
      does: [new Owes('woman', 'gave_work', 12), gets(150)],
      ends: `{woman} sells good gin from her window now, from your trucks, with a label somebody's nephew printed that says IMPORTED, in letters a foot high. She is the most prosperous widow on the block. She sends a plate of something every Sunday, and the envelope every Friday, to the penny, and she has a new hat.`,
    },
    leave: {
      say: `"She's a widow. Leave the poor woman alone."`, hint: `Mercy. The next man who goes blind will be on your conscience.`,
      goes: [
        { odds: 0.4, does: [new HoodHeat(4)], ends: `A third man went blind in the spring. The police took {woman} away in a wagon, in her apron, with the ladle still in her hand, and she was gone a year. The block says you should have done something. The block is right, and the block isn't shy about it.` },
        { ends: `Nobody else went blind. Maybe it wasn't hers. She went on selling terrible gin, and the block went on drinking it, and the law went on being the law, and the law went on collecting its cut from the man who collects.` },
      ],
    },
  },
});

const flapper = era('flapper', 1922, 1931, {
  mood: 'light', size: 0.25,
  formula: EVENT, stamp: 'THE DRY YEARS', art: 'stage', needs: ['people of his own'],
  cast: {
    daughter: new Child({ sex: 'f', age: [16, 21] }),
    wife: new Spouse({ sex: 'f', optional: true }),
    /** The man on the door, if there is one of his who would do for it. */
    door: new Mates({ sex: 'm', optional: true, also: (q) => q.rank === 'associate' || q.rank === 'soldier' }),
  },
  title: `{daughter} cut her hair`,
  words: `{daughter} came home from work on Saturday with her hair cut off to the ears, like the girls in the magazines, and a dress that stops at the knee, and lipstick. Lipstick! In your kitchen! {Gran} took to her bed. It also turns out that {daughter} has been going to a dance hall on Gaslight Row on Friday nights, a place with a band and a back room, which your own people supply.`,
  answers: {
    forbid: {
      say: `"No more dance halls. You're home by nine. By nine, I said."`, hint: `She will obey, or she will learn to climb down a fire escape.`,
      does: [new Wound('daughter', 'forbade', 10)],
      goes: [
        { odds: 0.5, ends: `{daughter} was home by nine every night for a month. Then a neighbour saw her on the fire escape at midnight in her dancing shoes, and told [wife? {wife}, who did not tell you|you, a week late].` },
        { ends: `{daughter} stopped going to the dance hall. She sits by the window on Friday nights with the radio. It is worse than the hair.` },
      ],
    },
    watch: {
      say: `"Go. But the doorman is one of ours, and he'll be watching. Every step."`, hint: `She dances. You know where she is. She knows you know.`,
      does: [new Bond('daughter', 'trusted_me', 6)],
      ends: `{daughter} dances on Fridays under the eye of [door? a doorman named {door}|a doorman] who is built like a stove and would kill any man who put a hand wrong. She calls him [door? Uncle {door}|Uncle]. He brings her ginger ale and a look. Several young men have been shown the street, politely, by the collar.`,
    },
    laugh: {
      say: `"It suits you. You look like a movie star. Don't tell your [a man? mother|father] I said."`, hint: `[a mother living? Your mother|{Gran}] will not speak to you for a month. Your daughter will speak to you for the rest of your life.`,
      does: [new Bond('daughter', 'took_side', 12)],
      ends: `{daughter} kissed you on both cheeks in front of everybody and did the Charleston in the kitchen. [a mother living? Your mother|{Gran}] did not speak to you until Easter. Your daughter, a grown woman, will tell this story to her own daughters, as the moment she knew you were on her side.`,
    },
  },
});

// ---------------------------------------------------------------- the crash

const bankRun = era('bank_run', 1929, 1933, {
  mood: 'tense', size: 0.55,
  formula: EVENT, stamp: 'THE CRASH', art: 'vault', needs: ['people of his own'],
  only: (s) => s.you.wealth > price(s.w, 500),
  cast: {
    cost: new SumPart(({ w }) => Math.round(w.people[w.player.charId].wealth * 0.4)),
    bank: new ReasonPart(['the Mercantile Savings', 'the Borough Trust', 'the Bank of the United Wards', 'Halpern Brothers Savings']),
  },
  title: `The line outside {bankname}`,
  words: `There is a line around the block outside {bankname} on {street}, old women in shawls and men in their work clothes, and a policeman at the door letting in two at a time, sweating through his collar, and somebody selling pretzels. Your money is in there: {cost} of it, the clean part, the part that was supposed to be safe. The manager is a man you know. He has a daughter who wants to be married in the spring.`,
  answers: {
    front: {
      say: `"Send two men to the front of the line. And then to the manager's office."`, hint: `Your money comes out. Everybody in the line will see whose men walked past them.`,
      does: [new Block(-5, 4)],
      ends: `{Lads} walked past four hundred people to the door, and the policeman stepped aside, with a tip of the cap, and twenty minutes later they walked out again with a paper bag, whistling. {bankname} closed its doors at three o'clock. Four hundred people saw the paper bag.`,
    },
    line: {
      say: `(Stand in the line like everybody else.)`, hint: `You may get it. You may not. The block will see you standing with them.`,
      goes: [
        { odds: 0.4, does: [new Block(4)], ends: `You stood in the line for six hours, in the rain, between a baker and a woman with a baby, and got to the window at two-forty, and got out every cent. {bankname} closed at three. The baker didn't get his. You know his name. He knows yours, and he won't say it.` },
        { does: [new Pay('cost'), new Block(5)], ends: `You stood in the line for six hours between a baker and a woman with a baby who screamed the whole time. The doors closed at three, eleven people ahead of you. {cost}, gone, like everybody else's. The block won't forget you stood in that line with them. You won't forget the money, and the baker, who offered you a roll.` },
      ],
    },
    buy: {
      say: `"Tell the manager I will hold my money in, and put more in, in front of everybody, if he does something for me after."`, hint: `You keep the bank open, maybe. A bank that owes you.`,
      does: [new Pay('cost', 2)],
      goes: [
        { odds: 0.5, does: [new Gain('cost'), new Block(7, 1), new Name('cunning', 3), new Written(`{you} walked into {bankname} in front of a crowd and deposited money, and the run on the bank stopped.`, undefined, { weight: 2, public: true })], ends: `You walked to the front of the line with a briefcase and, in front of everyone, deposited cash. The line wavered. By evening it had gone home. {bankname} is still open, the only one on the avenue, and the manager has found, over the years, a great many ways to be grateful.` },
        { ends: `You deposited cash in front of everyone, and the line wavered, and then held. {bankname} closed two days later with your money and your gesture inside it. The manager wrote you a letter of apology from a sister's house in Ohio.` },
      ],
    },
  },
});

const lastRun = era('last_run', 1933, 1933, {
  // whoever had a still of his own has his own last night (cards/dry)
  only: (s) => !sagaOf(s.w, 'dry'),
  mood: 'plain', size: 0.45,
  formula: EVENT, stamp: 'REPEAL', art: 'crane', weight: 4, needs: ['people of his own', 'in the life'],
  title: `The last night of the Dry Years`,
  words: `In two weeks it will be legal. Every bar on the avenue is painting its name on its window for the first time in thirteen years, and every owner is already complaining about the license fee. Your people have one last shipment coming in off the ships, a big one, bought months ago at the old prices, and nobody to sell it to at the old prices ever again.`,
  answers: {
    party: {
      say: `"Open the club. Free drinks for the whole neighbourhood, the last night it's illegal. Let them remember."`, hint: `Generosity the block will talk about for twenty years.`,
      does: [new Block(9), new Name('generosity', 5), new Written(`On the last night of the Dry Years {you} gave away a shipload of liquor to the whole neighbourhood.`, undefined, { weight: 3, public: true })],
      ends: `The club was open until dawn and so was every window on the block. An old woman danced on a table with her shoes in her hand. A policeman sang "Sweet Adeline" with his badge off. The band played everything they knew twice, and the drummer fell off his stool. In twenty years people on the avenue will still be dating things from it. Before the party. After the party. Somebody's wedding was the Saturday after, and nobody remembers the groom.`,
    },
    sell: { say: `"Sell it to the new bars, cheap, before the legal stuff arrives."`, hint: `Money, while it lasts.`, does: [gets(1500)], ends: `The new bars bought it at a third of the old price and poured it under the new licences, and nobody ever knew the difference. It was the last good money in it.` },
    hold: { say: `"Put it in the warehouse. Somebody will always want it without the tax."`, hint: `The habit of a lifetime. The stills are not dead yet.`, does: [gets(400), new Heat(3)], ends: `The cases went into the warehouse under a tarpaulin. Some of it was sold over the next few years to men who wanted it without the tax. Some of it is still there.` },
  },
});

// ---------------------------------------------------------------- hard times

const breadline = era('breadline', 1931, 1939, {
  mood: 'dark', size: 0.4,
  formula: EVENT, stamp: 'HARD TIMES', art: 'church', needs: ['people of his own'],
  cast: {
    cost: costs(600),
    church: new NotePart(({ w }) => ['St. Anthony\'s', 'the settlement house', 'the mission on the Bowery Row'][w.people[w.player.charId].hood % 3]),
    /** The letter of his name that the sign painter got wrong. */
    letter: new NotePart(({ w }) => w.people[w.player.charId].last.charAt(0)),
  },
  title: `The line at the church`,
  words: `The line outside {church} starts at five in the morning now, for soup at noon. There are men in it who wore good suits two years ago and are still wearing them, shiny at the elbow, with the shirt collars turned. There are men from your own block. One of them used to sell you your newspaper, until there was nobody left to buy newspapers, and now he holds out a tin cup and looks at your shoes.`,
  answers: {
    kitchen: {
      say: `"Fund the kitchen. All winter. And put a sign up so they know."`, cost: 'cost', hint: `{cost}. A winter of soup with your name on it.`,
      does: [new Block(8), new Name('generosity', 5)],
      ends: `The kitchen ran all winter with a painted sign over the door, your name in white letters, the {letter} crooked. On the coldest mornings the men in the line took their hats off when your car went by. Some of them will be voting soon. Some of them will be on juries. Everybody's counting.`,
    },
    quiet: {
      say: `"Fund the kitchen. No sign."`, cost: 'cost', hint: `{cost}. God will know. The block will find out anyway.`,
      does: [new Block(5), new Name('honour', 3), new Name('generosity', 3)],
      ends: `The kitchen ran all winter on an envelope that came every Monday from nobody. By February the whole block knew whose envelope it was. They all pretended they didn't. That's what the whole block was loving you for.`,
    },
    jobs: {
      say: `"Find work for the men from our block. Any work."`, hint: `Your people need hands; the men need wages. Not all the work is honest.`,
      does: [new Block(4, 1), new Standing(2), (s) => { const o = outfitOf(s.w, s.you); if (o) o.cash += price(s.w, 300); }],
      ends: `Forty men from the block went to work: unloading trucks, painting the club, standing on corners, carrying things they did not ask about. They were paid every Friday in cash. Some of them will be yours for life now. A few of them would rather have starved, and will not forgive you for being the reason they did not.`,
    },
    none: { say: `"Everybody has their own troubles."`, hint: `True.`, does: [new Block(-3)], ends: `The line got longer through the winter. You walked past it every morning on the way to the club, in your good coat, and stopped looking at it after the first week.` },
  },
});

const living = (w: Ctx['w'], p: Person) => p.children.filter((k) => isAlive(w.people[k])).length;
const eviction = era('eviction', 1930, 1940, {
  mood: 'warm', size: 0.45,
  formula: new Kindness('man'), stamp: 'HARD TIMES', art: 'street', needs: ['people of his own'],
  cast: {
    man: new Neighbour({ sex: 'm', age: [30, 50], also: (q, { w }) => living(w, q) >= 2 && P(w, q.spouse)?.sex === 'f' && isAlive(P(w, q.spouse)) }),
    cost: costs(120),
    many: new NotePart(({ w }, x) => numberWord(living(w, w.people[Number(x.man)]))),
    /** A family with a saint on the wall. */
    holy: new ReasonPart({ yes: ({ w }, x) => catholic(w.people[Number(x.man)]) }, true),
  },
  title: `Furniture on the sidewalk`,
  words: `The marshals came for the {man.last} family this morning: {man}, the wife, {many} children. Their furniture is on the sidewalk on {street}: a bed, a table, a sewing machine, [holy? a picture of the Sacred Heart|a picture of somebody's grandmother] leaning against a lamppost. Every time the marshals carry something out, the neighbours carry it back in, and a woman in curlers is hitting a marshal with a rolled-up newspaper. The marshals have sent for the police.`,
  answers: {
    rent: {
      is: 'give', say: `"Pay the landlord. Every month they are behind, and two in advance."`, cost: 'cost', hint: `{cost}. The marshals go home.`,
      does: [new Owes('man', 'favour_large', 18), new Block(6)],
      ends: `The marshals left at noon. The furniture went back up the stairs on the shoulders of the whole block, with [holy? the Sacred Heart|the grandmother] carried last, like a procession. {man} came to the club that night in his hat and could not speak, and he held your hand, and his wife sent a pie.`,
    },
    carry: {
      is: 'give', say: `(Send the men from the club to help carry it back in.)`, hint: `The men on the side of the neighbours, against the law. The block will see it. So will the police.`,
      does: [new Block(7, 2), new HoodHeat(4), new Heat(3), new Owes('man', 'stood_up', 12)],
      ends: `{Lads} carried the furniture back in as fast as the marshals carried it out, all afternoon, laughing, while the block cheered from the windows. When the police came, the sergeant looked at the men, and at the crowd, and decided he had somewhere else to be. The family is still there.`,
    },
    none: {
      is: 'pass', say: `"It is not our fight."`, hint: `The police come, and the furniture stays on the sidewalk.`,
      does: [new Block(-4)],
      ends: `The police came at four and stood in front of the door, and the furniture stayed on the sidewalk until dark. In the morning it was gone, and so were the family, to a relative in another borough or to the shelter. [holy? The picture of the Sacred Heart|The picture of the grandmother] was left against the lamppost for a week.`,
    },
  },
});

const radioFight = era('radio_fight', 1934, 1949, {
  mood: 'light', size: 0.15,
  formula: EVENT, stamp: 'THE FIGHT', art: 'ring', weight: 1.5,
  cast: { fighter: new ReasonPart(['Joe Kerrigan', 'the Brown Bomber of Detroit', 'Tony Galento-Ruiz', 'Kid Halloran']), pa: new Parent({ sex: 'm', optional: true }) },
  title: `The fight on the radio`,
  words: `The heavyweight championship is on the radio tonight: {fighter} against the German. Your family has the best radio on the block, a cabinet set the size of an icebox, with a dial that glows green. The neighbours have been finding excuses to walk past your window all week, and one of them has brought a casserole, to be neighbourly, at nine at night.`,
  answers: {
    window: {
      say: `"Put the radio in the window and turn it up. Everybody listens."`, hint: `The whole block on your sidewalk, for one night.`,
      does: [new Block(4)],
      ends: `By eight o'clock there were two hundred people on the sidewalk and the street, kids on the fire escapes, old men on kitchen chairs. When the German went down in the first round the whole block roared so loud that people in the next borough opened their windows to see what had happened. Somebody started singing. A baby woke up and joined in. It went on until two.`,
    },
    family: {
      say: `"Just the family. Close the curtains."`, hint: `A family night. The block hears it through the walls anyway.`,
      ends: `You closed the curtains and sat with the family around the radio in the dark. When it was over [pa? your father|the oldest man in the room] stood up and shook everybody's hand, even the baby's, and went to bed without saying why.`,
    },
    book: {
      say: `"Take bets. On everything. Round by round."`, hint: `Money, and a very loud night.`,
      does: [gets(250)],
      ends: `You took bets on the round, the knockdown, the count, the time. The German went down in the first, at two minutes and four seconds, and nobody had two minutes and four seconds except a ten-year-old boy who had picked it because it was his birthday. You paid him in front of everybody, in coins, and he counted them twice. It was the best money you ever lost.`,
    },
  },
});

// ---------------------------------------------------------------- the war

const goldStar = era('gold_star', 1942, 1945, {
  mood: 'dark', size: 0.65,
  formula: new Kindness('woman'), stamp: 'THE WAR', art: 'church', weight: 3,
  cast: { woman: new Neighbour({ sex: 'f', age: [40, 120], also: (q) => catholic(q) }), cost: costs(300) },
  title: `A gold star in {woman.name}'s window`,
  words: `The telegram boy came up {street} on his bicycle this morning, and every woman on the block went to her window and watched him to see which door he stopped at. He stopped at {woman.name}'s. There is a gold star in her window now, where the blue one was. Her boy was twenty. He used to run errands for the club, whistling, before.`,
  answers: {
    mass: {
      is: 'give', say: `"A Mass, and the funeral lunch, and the stone, when they send the boy home. All of it."`, cost: 'cost', hint: `{cost}. Done quietly. Known loudly.`,
      does: [new Owes('woman', 'paid_funeral', 16), new Block(6)],
      ends: `The Mass was said with every pew full and the boy's photograph in uniform on an easel by the altar. There was a lunch afterwards, and a stone, when the time came, with an eagle on it. {woman} never asked who paid. She knew. She lit a candle for you every Sunday until she died.`,
    },
    visit: {
      is: 'give', say: `(Go and sit with her.)`, hint: `An hour in a kitchen. Nothing anybody else will see.`,
      does: [new Owes('woman', 'was_there', 10)],
      ends: `You sat in {woman}'s kitchen for an hour while she made coffee neither of you drank, and she talked about her boy, about the errands, about how proud he was to be trusted with them, and how he never once ate a vegetable. When you left she held your face in both her hands, the way the old women do. You'll remember how heavy her hands were.`,
    },
    none: { is: 'pass', say: `(Take your hat off when you pass the window.)`, hint: `What everybody does.`, ends: `You took your hat off when you passed the window, like [a man? every man|the men] on the block, every day, until the war was over. Then you kept doing it. Some men did it for years, and nobody laughed.` },
  },
});

const rationStamps = era('ration_stamps', 1942, 1945, {
  mood: 'plain', size: 0.2,
  formula: EVENT, stamp: 'THE WAR', art: 'paper', needs: ['people of his own'],
  cast: { wife: new Spouse({ optional: true }) },
  title: `Meat on the table`,
  words: [
    ['wife', `Everybody on the block is living on ration stamps: a few ounces of meat a week, sugar by the cup, no new shoes. Your people move more stamps than the government prints. {wife} has been serving {sunday} every Sunday as if there were no war, and the woman downstairs, whose husband is in the Pacific, has noticed what comes up the stairs.`],
    ['!wife', `Everybody on the block is living on ration stamps: a few ounces of meat a week, sugar by the cup, no new shoes. Your people move more stamps than the government prints. There is a roast on your table every Sunday as if there were no war, and the woman downstairs, whose husband is in the Pacific, has noticed what comes up the stairs.`],
  ],
  answers: {
    share: {
      say: `"Send a parcel downstairs every week. And to every house with a blue star."`, hint: `The block eats as well as you do, more or less. You are seen as a patriot, in your fashion.`,
      does: [spends(300), new Block(7), new Name('generosity', 4)],
      ends: `Every Saturday a boy went round the block with parcels wrapped in butcher paper: a chicken, a pound of coffee, sugar, butter. No note. Every house with a blue star in the window. When the men came home in 1945, some of them came to the club to shake your hand before they went upstairs to their own families.`,
    },
    hide: {
      say: `"Eat in the back, and keep the curtains closed."`, hint: `Nothing changes but the curtains.`,
      does: [new Block(-3)],
      ends: `The curtains stayed closed on Sundays. The woman downstairs stopped saying good morning. When her husband came home, she told him, and he looked at you on the stoop the way men who've been to the war look at men who haven't, which is the way you'd look at a rat in the soup.`,
    },
    stop: {
      say: `"We live on the stamps like everybody else."`, hint: `Your family eats like the block. Your people go on selling, to other families.`,
      does: [new Slight('wife', 'forbade', 4), new Name('honour', 3)],
      ends: `You ate what the stamps allowed, for three years. [wife? {wife} complained, and made soup out of a bone and a rumour, and was secretly proud, and told everybody.|] The block knew what you could have had. It counted for something, after.`,
    },
  },
});

const bondRally = era('bond_rally', 1942, 1945, {
  mood: 'light', size: 0.3,
  formula: EVENT, stamp: 'THE WAR', art: 'stage',
  only: (s) => s.you.wealth > price(s.w, 1000),
  cast: { cost: costs(2500), half: new SumPart((_c, x) => Number(x.cost) / 2), star: new ReasonPart(['Vivian Marlowe', 'Jack Devereaux', 'the Andrews-Kemp Sisters']) },
  title: `The bond rally`,
  words: `There is a war bond rally on the steps of the borough hall on Saturday, with a band, and {starname} from the pictures, and the mayor. Every business on the avenue is expected to buy, publicly, from the platform. The ward man has let it be known that it would look very well if somebody from your family stood up on the platform and bought the biggest bond of the day. It would also look very well in front of the photographers.`,
  answers: {
    big: {
      say: `"The biggest bond of the day. In my name."`, cost: 'cost', hint: `{cost}. A photograph beside a film star, in every newspaper.`,
      does: [new Name('honour', 4), new Heat(3), new Block(5), new Written(`{you} bought the biggest war bond of the day at the borough hall, beside {starname}.`, undefined, { weight: 2, public: true })],
      ends: `{starname} kissed you on the cheek for the photographers and the band played the anthem and the crowd cheered your name, which most of them had never heard said out loud before. The photograph ran in three newspapers. A detective downtown cut it out and put it in a file. [a mother living? Your mother|The family] had it framed and hung it over the stove[catholic? , next to the Pope].`,
    },
    company: { say: `"In the name of the vending company. No photographs."`, cost: 'half', hint: `{half}. Patriotic, discreet.`, does: [new Name('honour', 2)], ends: `The Northside Vending Company bought a very large bond, and the mayor thanked it by name. Nobody asked who owned it. Everybody knew.` },
    small: {
      say: `"One. The twenty-five dollar one, like everybody."`, hint: `You stand in the line with the bakers. Nobody takes your photograph.`,
      does: [spends(20)],
      ends: `You stood in the line behind the baker and bought the twenty-five dollar one, and {starname} shook your hand while looking at the next man's. The ward man saw you there. He had hoped for more, and told you so, and then he remembered he had bought the same one himself.`,
    },
    none: {
      say: `"I am not [a man? a man|a woman] who stands on platforms."`, hint: `The ward man will remember.`,
      does: [new Name('honour', -2)],
      ends: `The biggest bond of the day was bought by the owner of a department store, who stood next to the film star for the photographers looking like he'd won the war personally, with his chest out and a flag in his lapel. The ward man mentioned, at Christmas, that he'd been disappointed. He mentioned it twice.`,
    },
  },
});

// ---------------------------------------------------------------- the boom

const kidsAtHome = (s: Stage) => young(s, 18).length > 0, noKids = (s: Stage) => !kidsAtHome(s);
const forTheSet = (s: Stage) => young(s, 18);
const television = era('television', 1948, 1956, {
  mood: 'light', size: 0.2,
  formula: EVENT, stamp: 'THE BOOM', art: 'stage',
  cast: { cost: costs(400), two: new SumPart((_c, x) => Number(x.cost) * 2), nb: new Neighbour({ sex: 'f', age: [25, 65], optional: true, also: (q, { w }) => isAlive(P(w, q.spouse)) }) },
  title: `The television set`,
  words: [
    [kidsAtHome, `The appliance store on the avenue has a television set in the window, a wooden cabinet with a screen the size of a dinner plate, and every night a crowd stands on the sidewalk watching the wrestling through the glass. It costs {cost}. Nobody on the block has one. Your children have mentioned this every day for a month, at every meal, in every room, in their sleep.`],
    [noKids, `The appliance store on the avenue has a television set in the window, a wooden cabinet with a screen the size of a dinner plate, and every night a crowd stands on the sidewalk watching the wrestling through the glass. It costs {cost}. Nobody on the block has one. Everybody who eats at your table has mentioned this every day for a month, at every meal, in every room, in their sleep.`],
  ],
  answers: {
    buy: {
      say: `"Buy it. And the antenna for the roof."`, cost: 'cost', hint: `{cost}. The first set on the block. Your front room will never be empty again.`,
      does: [new Bond(forTheSet, 'generous', 4)],
      ends: `The set came on a truck, and two men carried it up the stairs while the whole block watched. That night there were nineteen people in your front room watching a man in a cape throw another man out of a ring, and {gran} sat closest, and shouted the loudest.`,
    },
    club: {
      say: `"Buy two. One for the club."`, cost: 'two', hint: `{two}. The men will watch the fights at the club, and stay later.`,
      does: [new Bond(forTheSet, 'generous', 4), new Standing(2)],
      ends: `The set came on a truck, and two men carried it up the stairs while the whole block watched. That night there were nineteen people in your front room watching a man in a cape throw another man out of a ring, and {gran} sat closest, and shouted the loudest. At the club, the men watch the fights on Fridays and stay until two, and tell each other things they would not have said before there was something else to look at.`,
    },
    hot: {
      say: `"I know a man who has one with no box."`, hint: `{cost/5}, and no receipt. The number on the back has been filed off.`,
      does: [new Pay('cost', 5), new Heat(2), new Bond(forTheSet, 'generous', 2)],
      ends: `It came at eleven at night, up the back stairs, under a tablecloth. It gets one station and a half. {Gran} has worked out that it gets two if somebody stands at the window with a hand on the pipe, and there is a list on the wall of whose turn it is.`,
    },
    no: {
      say: `"It is a fad. Like the radio was."`,
      hint: [[kidsAtHome, `The children will go to the neighbours' to watch.`], [noKids, `They will all go to the neighbours' to watch.`]],
      does: [new Slight((s) => young(s, 16), 'forbade', 3)],
      ends: [
        [['nb', kidsAtHome], `The children watch the wrestling at Mrs. {nb.last}'s now, on Tuesday nights, and come home talking about it, and about how nice it is over there, and what a good cook Mrs. {nb.last} is.`],
        [['!nb', kidsAtHome], `The children watch the wrestling at the neighbours' now, on Tuesday nights, and come home talking about it, and about how nice it is over there, and what good cooks they are.`],
        [['nb', noKids], `They all watch the wrestling at Mrs. {nb.last}'s now, on Tuesday nights, and come home talking about it, and about how nice it is over there, and what a good cook Mrs. {nb.last} is.`],
        [['!nb', noKids], `They all watch the wrestling at the neighbours' now, on Tuesday nights, and come home talking about it, and about how nice it is over there, and what good cooks they are.`],
      ],
    },
  },
});

/** A man of his outfit, or from his own streets, who was in the war. */
class Veteran extends PersonPart {
  constructor() { super({ sex: 'm', age: [16, 120] }); }
  protected pool(c: Ctx): Iterable<Person> { const p = me(c), was = (q: Person) => q.traits.includes('veteran'); return [...crew(c.w, p, was), ...civilians(c.w, p, (q) => q.sex === 'm' && was(q), 30)]; }
  protected weigh() { return 1; }
}
/** He is somebody from now on. */
const known = (s: Stage) => { const v = s.p('man')!; if (v.tier !== 'full') { v.tier = 'full'; s.w.idx?.full.add(v.id); } };
const hire = (s: Stage) => {
  const v = s.p('man')!, p = s.you;
  if (v.outfitId !== null || p.outfitId === null) return;
  const o = outfitOf(s.w, p); if (o) { v.outfitId = o.id; v.rank = 'associate'; v.role = 'enforcer'; v.capo = p.rank === 'capo' ? p.id : p.capo; bumpGen(s.w); }
};
const veteran = era('veteran', 1946, 1952, {
  mood: 'dark', size: 0.6,
  formula: new Kindness('man'), stamp: 'HOME', art: 'bar', needs: ['people of his own'],
  cast: { man: new Veteran() },
  title: `{man} came home different`,
  words: `{man.name} came home from the war in the winter with a medal he will not talk about. He does not sleep. He drinks at the bar on {street} until it closes and walks the streets until it is light. Last week he put a man through the bar's front window for dropping a tray. He is a very good shot, people say. He learned on islands nobody had heard of before.`,
  answers: {
    help: {
      is: 'give', say: `"Get him a doctor, the one for the nerves. And a job where he can be alone with his thoughts."`, hint: `Patience, and some money. He may come back to himself.`,
      does: [known, spends(300), new Owes('man', 'saved_life', 14), new Health('man', 10)],
      ends: `The doctor for the nerves had been in the war himself, in a tank, and has a nervous cough. {man} sees him on Wednesdays. He drives a delivery truck at night now, alone, on the long routes upstate, and sleeps in the day, and doesn't drink. He came to Sunday dinner once and ate everything, three plates of {sunday}, said nothing, and shook your hand at the door for a long time.`,
    },
    use: {
      is: 'pass', say: `"A man who shoots like that ought to be working. For us."`, hint: `Useful. Possibly dangerous to everyone, including you.`,
      does: [known, hire, new Dread('you', 'saw_kill', 4, 'man'), new Name('menace', 2)],
      ends: `{man} works for your people now, when there is work of a certain kind. He does it without pleasure and without hesitation, and afterwards he goes home and doesn't sleep. The men are afraid of him. They keep their backs off his side of the room. So, to be honest, are you.`,
    },
    none: {
      is: 'pass', say: `"Every man who came back has his own war. Leave him to it. Buy him a drink."`, hint: `He will find his own way, or he will not.`,
      does: [known],
      goes: [
        { odds: 0.5, ends: `{man} found his own way, slowly: a job at the docks, a girl from the parish, a baby by the spring. He nods to you on the street. He has stopped walking at night.` },
        { does: [(s) => die(s.c, s.p('man')!, 'a subway train, late at night')], ends: `{man} went under a subway train. The coroner called it an accident. The men from his old company came to the funeral in their uniforms, and stood at the back, with their hats in their hands, and left before the lunch.` },
      ],
    },
  },
});

const HOUSE_LINE = `The {house}s moved out to the new houses past the airfield.`;
/** The children grow up on a lawn, and some of them go straight. */
const lawn = (s: Stage) => { for (const k of young(s, 14)) k.legit = k.legit || s.rng.chance(0.3); };
const onTheLawn = [new Bond((s) => young(s, 14), 'generous', 4), lawn, new Standing(-1), new Written(HOUSE_LINE, undefined, { public: true })];
const suburbs = era('suburbs', 1950, 1965, {
  mood: 'warm', size: 0.45,
  formula: new Plea('wife'), stamp: 'THE BOOM', art: 'car',
  cast: {
    wife: new Spouse({ also: (_q, { w }) => w.people[w.player.charId].children.some((k) => isAlive(w.people[k]) && age(w, w.people[k]) < 14) }),
    cost: costs(4000),
    /** Somebody of the other family with no record, whose name can go on the paper. */
    kin: new Close([RING.siblings], { to: 'wife', age: [21, 120], life: false, optional: true, never: [] }),
  },
  title: `A house with a lawn`,
  words: [
    [(s) => hasSister(s, 'wife'), `{wife} has been out to the new houses past the airfield with {wife.his} sister: whole streets of them, all alike, with lawns and driveways and a school with a playing field, built on what was potato fields two years ago. {wife.He} brought home a brochure and left it on the kitchen table, open, with a coffee ring on the lawn. {wife.He} wants the children to grow up with grass. {wife.He} wants them to grow up somewhere nobody knows who their {you.father} is, and where the grass doesn't have a cop in it.`],
    [(s) => !hasSister(s, 'wife'), `{wife} has been out to the new houses past the airfield with a woman from the next floor: whole streets of them, all alike, with lawns and driveways and a school with a playing field, built on what was potato fields two years ago. {wife.He} brought home a brochure and left it on the kitchen table, open, with a coffee ring on the lawn. {wife.He} wants the children to grow up with grass. {wife.He} wants them to grow up somewhere nobody knows who their {you.father} is, and where the grass doesn't have a cop in it.`],
  ],
  answers: {
    move: {
      is: 'help', say: `"Buy it. We go in the spring. I'll learn to mow."`, cost: 'cost', hint: `{cost}. The children grow up on a lawn. You drive in to the old neighbourhood every morning.`,
      does: [new Bond('wife', 'listened', 16), ...onTheLawn],
      ends: `You moved in April. The children ran around the lawn in their socks until it was dark. The neighbours are a dentist, an insurance man and a pilot, who wave at you in the mornings with a rake and have no idea. The dentist asked what you do. You said import. You drive in to the old neighbourhood at seven and come home at midnight, and in between you're who you always were.`,
    },
    paper: {
      is: 'half', say: `"A little down, and the bank for the rest. In [kin? {kin}'s|somebody else's] name."`, cost: ['cost', 5], hint: `{cost/5} now, and twenty years of paper. The bank likes a name with a job attached to it.`,
      does: [new Bond('wife', 'listened', 13), ...onTheLawn],
      ends: `You moved in April. The children ran around the lawn in their socks until it was dark. As far as the county knows the house belongs to [kin? {wife}'s {kin.brother} {kin}|a cousin of {wife}'s with a job at the gas company], who has begun to have views about the gutters.`,
    },
    later: {
      is: 'refuse', if: (s) => s.you.wealth < s.n('cost') / 5, say: `"Not this year. Keep the brochure."`, hint: `You have not got it, and it is better said than not said.`,
      does: [new Slight('wife', 'forbade', 2)],
      ends: `{wife} put the brochure in the drawer with the string and the birthday candles. Every so often you hear the drawer.`,
    },
    stay: {
      is: 'refuse', say: `"The neighbourhood made us. We stay. Where am I going to get a decent sandwich out there?"`, hint: `Your children grow up where you did, among the people who know you.`,
      does: [new Slight('wife', 'forbade', 10)],
      ends: `You stayed. The brochure was in a kitchen drawer for years. The children grew up on the stoop, and on the roof in summer, and on the avenue, knowing everybody and known by everybody. {wife} says it was the right decision, in a voice that means {wife.he} is still deciding, and has a brochure in the drawer, still.`,
    },
  },
});

export const EARLY_CARDS = [bathtub, flapper, bankRun, lastRun, breadline, eviction, radioFight, goldStar, rationStamps, bondRally, television, veteran, suburbs];
