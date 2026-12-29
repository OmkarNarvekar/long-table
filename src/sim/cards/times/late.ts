// The times, from the hearings on the television to the young men from the new outfits. Each in its own years, and once to a house.
import { die } from '../../life';
import { NotePart, PersonPart } from '../../directors/parts';
import { Caught, EVENT, Kindness, Offer, Plea } from '../formula';
import { Child, Spouse } from '../family/kin';
import { Office } from '../people';
import { Block, Bond, Dread, Esteem, Gain, Health, Heat, HoodHeat, Learns, Name, Owes, Slight, Standing, Wound, Written } from '../results';
import { costs, scenes, type SceneCard } from '../scene';
import type { Stage } from '../stage';
import { alive, ageOf, crew, outfitOf, price, spouseOf, year } from '../../scenekit';
import { isJailed, P } from '../../world';
import { BossOrCapo, BossOrYou, inYears, motherAbout, OldParent, OwnOrNephew, wasThere } from './latekit';

const scene = scenes({ every: 999 });

const sum = (n: number, f: (s: Stage, sum: number) => void) => (s: Stage) => f(s, price(s.w, n));
const get = (n: number) => sum(n, (s, k) => { s.you.wealth += k; });
const spend = (n: number) => sum(n, (s, k) => { s.you.wealth = Math.max(0, s.you.wealth - k); });
const bossIsYou = (s: Stage) => s.p('boss') === s.you;
const mine = () => new Spouse({ optional: true });

// ---------------------------------------------------------------- exposure

const hearingsHome = scene('hearings_home', {
  mood: 'tense', size: 0.65,
  formula: new Plea('kid'),
  stamp: 'EXPOSURE', art: 'stage', weight: inYears(1957, 1967), needs: ['in the life'],
  cast: { kid: new Child({ age: [10, 18] }), boss: new BossOrYou() },
  title: `On television`,
  words: [
    [(s) => bossIsYou(s), `The Senate hearings are on television every afternoon, and every afternoon the whole country watches men from families like yours take the Fifth. Today it was you, under the lights, with his hands folded. {kid} watched it at a friend's house. {kid.He} came home and stood in the kitchen doorway and asked you whether it was true, what they say on the television.`],
    [(s) => !bossIsYou(s), `The Senate hearings are on television every afternoon, and every afternoon the whole country watches men from families like yours take the Fifth. Today it was {boss.name}, under the lights, with his hands folded. {kid} watched it at a friend's house. {kid.He} came home and stood in the kitchen doorway and asked you whether it was true, what they say on the television.`],
  ],
  answers: {
    truth: {
      is: 'help', say: `"Sit down. Some of it's true. Not all."`, hint: `The truth, at last. Some of it.`,
      does: [new Bond('kid', 'told_truth', 14), (s) => { if (s.rng.chance(0.3)) s.p('kid')!.legit = true; }],
      ends: `You told {kid.him}, at the kitchen table, with the television off. {kid} listened without interrupting, the way [a boss over him?you listen to the boss|men listen to a boss], and at the end {kid.he} said, "I knew," which you had not expected, and then, "I don't care," which you had not expected either, and which you do not believe.`,
    },
    deny: {
      is: 'refuse', say: `"It's politics. They need somebody to blame, and it's always us."`, hint: `The answer every family on the avenue gave that year.`,
      does: [new Slight('kid', 'lied_to', 8)],
      ends: `{kid} said, "OK," and went to {kid.his} room and shut the door very gently, which was worse than slamming it. The next day {kid.he} watched the hearings again, all of them, at the friend's house, and took notes.`,
    },
    silence: {
      is: 'refuse', say: `"We don't talk about that in this house. Eat your dinner."`, hint: `A wall. The child will climb it someday, or not.`,
      does: [new Slight('kid', 'forbade', 6)],
      ends: `{kid} never asked again. {kid.He} watched the hearings to the end, at other people's houses, and kept what {kid.he} learned to {kid.him}self, the way you taught {kid.him} to without meaning to.`,
    },
  },
});

const march = scene('march', {
  mood: 'tense', size: 0.6,
  formula: EVENT,
  stamp: 'EXPOSURE', art: 'street', weight: inYears(1961, 1970),
  cast: { kid: new Child({ age: [17, 24] }), what: new NotePart(({ w }) => (year(w) < 1966 ? 'civil' : 'war')), mate: mine() },
  title: `{kid} is marching`,
  words: [
    ['what:civil', `{kid} is going south on a bus with a group from the college, to march, to sit at lunch counters, to be arrested in towns whose names you have never heard. {kid.He} told you at dinner between mouthfuls of {sunday}, like it was the weather. [mate?Your {mate.wife} dropped a fork.|A fork hit the floor.] Men are being killed down there for less.`],
    ['what:war', `{kid} has been marching against the war: downtown, on the avenue, in front of the draft board on the Concourse. {kid.His} picture was in the newspaper, holding a sign, with long hair down to the shoulders. [capos in his outfit?A capo at the club|A man at the barber's] showed it to you, laughing, and slapped the table. You didn't laugh. You asked him for the clipping.`],
  ],
  answers: {
    bless: {
      say: `"Go. And call every night."`, hint: `You let your child be brave in a way you never were.`,
      does: [new Bond('kid', 'took_side', 14), new Learns('kid', 'nerve', 2)],
      goes: [
        { when: 'what:civil', ends: `{kid} called every night from pay telephones in towns with names like a hymn. {kid.He} was arrested twice and beaten once and came home in the autumn thinner and older and sure of things. {kid.He} hugged you at the bus station for a long time, and you let {kid.him}, and the whole station watched, and you didn't care.` },
        { ends: `{kid} marched. You did not. But you went downtown once, on a Saturday, and stood across the street in your good coat and watched {kid.him} go by with the sign, and {kid.he} saw you, and {kid.he} has never forgotten it. You were wearing your hat. You took it off.` },
      ],
    },
    forbid: {
      say: `"Not while you live under my roof."`, hint: `Your child may move out from under it.`,
      does: [new Wound('kid', 'forbade', 16)],
      ends: `{kid} moved out in a week, to an apartment with four other students and a mattress on the floor and a poster of a man with a beard. {kid.He} went anyway. {kid.He} comes home at {marchhome} and is very polite, and eats everything, and leaves early.`,
    },
    quiet: {
      say: [
        ['what:civil', `"If anybody touches you down there, call me. I know people in every city."`],
        [['what:war', (s) => s.p('kid')!.sex === 'm'], `"If the draft board wants you, the draft board can be talked to."`],
        [['what:war', (s) => s.p('kid')!.sex === 'f'], `"If the police pick you up, the police can be talked to."`],
      ],
      hint: `Protection, in your own way. Your child may not want it.`,
      does: [new Slight('kid', 'kept_out', 4), new Name('menace', 1)],
      goes: [
        { when: 'what:civil', ends: `{kid} went. In one of the towns, a sheriff's deputy who had been very rough with the marchers on Monday was very polite on Tuesday, after a telephone call from a man in Chicago who owed a man in New Harrow. {kid} never knew why. You hope.` },
        { when: (s) => s.p('kid')!.sex === 'm', ends: `The draft board on the Concourse lost {kid}'s file, in a filing cabinet that also held an envelope. {kid} found out, eventually. {kid.He} was furious. {kid.He} was also not in the jungle.` },
        { ends: `The police on the Concourse lost {kid}'s arrest sheet, in a filing cabinet that also held an envelope. {kid} found out, eventually. {kid.He} was furious. {kid.He} was also not in a cell.` },
      ],
    },
  },
});

const darkCity65 = scene('dark_city_65', {
  mood: 'plain', size: 0.5,
  formula: EVENT,
  stamp: 'THE BLACKOUT', art: 'street', weight: inYears(1965, 1965, 6), needs: ['people of his own'],
  title: `The lights go out`,
  words: `At twenty-seven minutes past five on a Tuesday in November, every light in New Harrow went out at once: the avenue, the bridges, the towers on Exchange Hill, the subway in its tunnels. The whole city is dark under a full moon. People are directing traffic with flashlights and, in one case, a lit cigar. Nobody knows how long it will last. The men are at the club, in the dark, with the candles somebody's mother lent them, waiting to hear what you want.`,
  answers: {
    guard: {
      say: `"Every man on the avenue, with flashlights. Nobody touches a store on our block."`, hint: `The neighbourhood safe all night, under your protection.`, does: [new Block(6, 3)],
      ends: `{lads} stood on every corner of the avenue all night with flashlights, and not a window broke, and when the lights came back on at dawn the shopkeepers came out and shook their hands. The newspapers said the city had behaved beautifully. Your block behaved beautifully with some help.`,
    },
    help: {
      say: `"Get the old people down from the top floors, and the people out of the subway."`, hint: `A long night carrying strangers.`, does: [new Block(7, 0), new Name('honour', 3)],
      ends: `{lads} carried an old man down eleven flights of stairs on a kitchen chair, complaining the whole way, and walked forty people out of a stuck subway train along the tracks with candles. One of the forty was a judge. He sent a case of good whiskey to the club with a card that said only "Thank you," and his name, and a number where he could be reached.`,
    },
    home: {
      say: `"Everybody go home to their families. Eat something. Don't be heroes."`, hint: `The night belongs to the city.`,
      does: [new Bond((s) => alive(s.w, [s.you.spouse ?? -1, ...s.you.children]), 'was_there', 4)],
      ends: `You walked home by moonlight and sat in the kitchen with the family and every candle in the house, and played {game} until the lights came back at dawn. Nine months later the maternity wards were full. Nobody could explain it. Everybody could.`,
    },
  },
});

// ---------------------------------------------------------------- the bad years

const heroin = scene('heroin', {
  mood: 'dark', size: 0.8,
  formula: new Kindness('kid'),
  stamp: 'THE BAD YEARS', art: 'alley', weight: inYears(1966, 1982, 2.5),
  cast: { kid: new OwnOrNephew({ age: [16, 28], also: (p, { w }) => !isJailed(w, p) }), cost: costs(2000) },
  title: `{kid} is using`,
  words: [
    [(s) => !!motherAbout(s), `{kid} has been thin since the summer, and sleepy, and borrowing money from everybody in the family and paying it back to nobody, and wearing long sleeves in July. Yesterday {kid.his} mother found the needle, wrapped in a handkerchief, in the toe of a shoe, and sat down on the bed and didn't get up for an hour. The heroin on the corner of {street} comes, by a long road, from people who do business with people you do business with.`],
    [(s) => P(s.w, s.p('kid')!.mother) === s.you, `{kid} has been thin since the summer, and sleepy, and borrowing money from everybody in the family and paying it back to nobody, and wearing long sleeves in July. Yesterday you found the needle, wrapped in a handkerchief, in the toe of a shoe, and sat down on the bed and didn't get up for an hour. The heroin on the corner of {street} comes, by a long road, from people who do business with people you do business with.`],
    [(s) => !motherAbout(s) && P(s.w, s.p('kid')!.mother) !== s.you, `{kid} has been thin since the summer, and sleepy, and borrowing money from everybody in the family and paying it back to nobody, and wearing long sleeves in July. Yesterday the needle turned up, wrapped in a handkerchief, in the toe of a shoe, and you sat down on the bed and didn't get up for an hour. The heroin on the corner of {street} comes, by a long road, from people who do business with people you do business with.`],
  ],
  answers: {
    farm: {
      say: `"{kid} goes to the farm upstate. Tonight. For as long as it takes, I don't care what it costs."`, hint: `{cost}. A clinic with locks on the doors, run by a doctor who owes you.`, cost: 'cost',
      goes: [
        { odds: 0.65, is: 'give', does: [new Health('kid', 15), new Bond('kid', 'saved_life', 16)], ends: `{kid} spent seven months on the farm upstate, chopping wood and hating you, and writing you letters you never answered and kept. {kid.He} came home in the spring, clear-eyed and heavy and very quiet, and went to work at a job you found, and has not touched it since. {kid.He} thanked you once, at a wedding, drunk on champagne, which is allowed.` },
        { is: 'pass', does: [new Health('kid', -10)], ends: `{kid} walked out of the farm upstate in the third month and hitchhiked back to the city and the corner. The doctor who owes you sent back half the money and a letter that said some people can't be helped until they decide to be. You read it twice in the car, with the engine off.` },
      ],
    },
    dealer: {
      is: 'pass', say: `"Find out who sold it to the kid. Then I want him."`, hint: `Vengeance on a corner. There will be another dealer on the corner by the weekend.`,
      does: [new Name('menace', 3), new Heat(6), new HoodHeat(5)],
      goes: [
        { when: (s) => s.p('kid')!.health - 20 < 15, odds: 0.4, does: [new Health('kid', -20), (s) => die(s.c, s.p('kid')!, 'an overdose')], ends: `The dealer on the corner was found in the river. The next one came on the Monday, with better heroin. {kid} was found in a hallway on {street} in March, and the family buried {kid.him} at {heroingrave}, and you stood at the grave with your hat against your chest and understood exactly what you had done and what you hadn't.` },
        { when: (s) => s.p('kid')!.health - 20 >= 15, odds: 0.4, does: [new Health('kid', -20)], ends: `The dealer on the corner was found in the river. Another dealer was on the corner by Monday, in the same coat. Somewhere a man you'll never meet moved a little more weight through a different street. Your family is exactly where it was, and nobody sleeps.` },
        { ends: `The dealer on the corner was found in the river. Another dealer was on the corner by Monday, in the same coat. Somewhere a man you'll never meet moved a little more weight through a different street. Your family is exactly where it was, and nobody sleeps.` },
      ],
    },
    hard: {
      is: 'give', say: `"{kid} comes off it here, in the back room, and I sit with them."`, hint: `The hardest week of two lives. It works, sometimes.`,
      does: [new Bond('kid', 'nursed', 20)],
      goes: [
        { odds: 0.55, does: [new Health('kid', 10)], ends: `You sat with {kid} in the back room [in the life?of the club|] for nine days while {kid.he} sweated and shook and cursed you and begged you and threw up and slept, and woke up crying for {kid.his} mother. On the tenth day {kid.he} ate an egg. You've never been so tired, or so proud of anybody. It was a lousy egg.` },
        { ends: `You sat with {kid} in the back room for nine days. On the tenth {kid.he} said {kid.he} was going for cigarettes, and did not come back until a month later, high, apologising. You will try again. You will go on trying.` },
      ],
    },
  },
});

const garbage = scene('garbage', {
  mood: 'plain', size: 0.35,
  formula: EVENT,
  stamp: 'THE BAD YEARS', art: 'truck', weight: inYears(1968, 1981), needs: ['people of his own', 'in the life'],
  cast: { cost: costs(800) },
  title: `The garbage strike`,
  words: `The sanitation men have been out for nine days and the garbage is piled to the second floor on every street in the borough. The rats are bold, and one of them has been seen riding the bus. The newspapers are calling it the end of the city. Your people have trucks, and men who will drive them, and a dump in the marshes that asks no questions.`,
  answers: {
    sell: {
      say: `"Every building that wants it gone pays by the bag."`, hint: `Money from every landlord in the borough. The union will remember whose trucks crossed its line.`,
      does: [get(1500), new Block(-1, 2)],
      ends: `Your trucks worked the borough at night with their lights off, and every landlord paid, and some of them paid twice. When the strike ended, a man from the union came to the club in a short-sleeved shirt and said, politely, that he had a long memory, and you said, politely, that so did you. Then you both had coffee.`,
    },
    free: {
      say: `"Clear our block. Free. Every bag."`, hint: `{cost}. The only clean street in the city.`, cost: 'cost',
      does: [new Block(7, 0), new Written('During the garbage strike, {street} was the cleanest street in the city.', () => [], { public: true })],
      ends: `By the second night {street} was clean and swept and smelling of disinfectant, an island in a sea of garbage, and television crews came from downtown to film it. Nobody would say who'd done it. Everybody on the block told them anyway, at length, and one woman asked for a copy of the film.`,
    },
    union: {
      say: `"We don't cross the union. Those boys are friends of ours."`, hint: `The garbage stays. The union owes you.`,
      does: [new Standing(1)],
      ends: `The garbage stayed for seventeen days. When the strike ended, the union local sent a man to the club with a bottle and an understanding. There will be fewer questions, from now on, about whose trucks go where.`,
    },
  },
});

const mugged = scene('mugged', {
  mood: 'tense', size: 0.35,
  formula: new Kindness('old'),
  stamp: 'THE BAD YEARS', art: 'alley', weight: inYears(1970, 1992),
  cast: { old: new OldParent({ age: [65, 120] }) },
  title: `{old} was robbed`,
  words: `{old} was knocked down on the steps of the subway on {street} by two boys who took {old.his} {oldbag} and ran. {old.He} has a broken wrist and a black eye and is more angry than hurt. In the old days nobody would have dared, on this block, to touch anybody's mother, let alone yours. The block isn't what it was. Neither, the street is saying, are you, and the street is saying it loud, at the barber's.`,
  answers: {
    hunt: {
      is: 'give', say: `"Find them. Bring them to me. I want to see their faces."`, hint: `The street will learn that the old rules still hold here.`,
      does: [new Name('menace', 3), new Block(2, 5), new HoodHeat(3)],
      goes: [
        { odds: 0.7, ends: `It took three days. The boys were brought to the club, one at a time, and what happened to them there happened. {old}'s {oldbag} came back with everything in it, and a note in a child's handwriting that said sorry, with the S backwards. Nobody on the block has been robbed since.` },
        { ends: `It took three weeks and they were never found. They weren't from the neighbourhood. Nobody is, any more. The men at the club stopped talking about it after a while and started talking about the Mets.` },
      ],
    },
    move: {
      is: 'give', say: `"You're coming to live with us, {oldcall}. Out of this neighbourhood."`, hint: `The old one safe, and leaving the block behind.`,
      does: [new Bond('old', 'took_me_in', 14)],
      ends: `{old} came to live in your back bedroom, furious, and complained about everything for a year, and then stopped complaining and started running the house. {old.He} still goes back to the old block on Sundays, in the car, [catholic?to Mass|to pray], and looks at it all out of the window.`,
    },
    car: {
      is: 'give', say: `"From now on a car takes you everywhere. And a man walks you to the door."`, hint: `Safety, and a little of the old pride.`,
      does: [new Bond('old', 'generous', 8)],
      ends: `A car takes {old} [catholic?to Mass|to pray], the market, the doctor, and a young man from the club walks {old.him} to the door and waits until it closes. {old.He} tells everybody on the block about the car. {old.He} is very proud of it.`,
    },
  },
});

const darkCity77 = scene('dark_city_77', {
  mood: 'tense', size: 0.7,
  formula: EVENT,
  stamp: 'THE BLACKOUT', art: 'fire', weight: inYears(1977, 1977, 6), needs: ['people of his own'],
  title: `The lights go out again`,
  words: `Lightning hit the lines upstate on a hot night in July, and the city went dark again. It is not like the last time. Within an hour there are fires in Northmoor and crowds pulling the grates off stores on every avenue, and a man is wheeling a sofa down the middle of the street like it's the most natural thing in the world, and the police are nowhere. The men are at the club with the lights from car headlamps, asking what you want.`,
  answers: {
    guard: {
      say: `"Every man out with a bat. Nobody touches our block. Nobody."`, hint: `Your block survives the night. Others will not.`, does: [new Block(8, 4), new Name('honour', 2)],
      ends: `{lads} stood on the corners of the block with baseball bats until dawn, chewing gum, not talking. Two blocks away the avenue burned. Your block did not lose a window. The next week the shopkeepers paid early, every one, and some paid double, and the butcher cried.`,
    },
    take: {
      say: `"There are warehouses full of televisions on the river road. Tonight they are anybody's."`, hint: `Money in one night. A block that sees you looting with everyone else.`, does: [get(2000), new Block(-4, 2), new Heat(5)],
      ends: `By dawn four trucks had emptied two warehouses on the river road of televisions, stereos and a container of something nobody could identify. The block saw the trucks go by, and who was in the first one. They are not sure, any more, what you are for.`,
    },
    home: {
      say: `"Everybody home. Lock the doors."`, hint: `The night burns without you.`,
      ends: `You stayed home with the doors locked and the family around the kitchen table, listening to the sirens. In the morning, smoke was rising from Northmoor like a city at war. Your block was intact. Your block will remember you were not on it.`,
    },
  },
});

// ---------------------------------------------------------------- the reckoning

const crack = scene('crack', {
  mood: 'dark', size: 0.7,
  formula: EVENT,
  stamp: 'THE RECKONING', art: 'alley', weight: inYears(1984, 1994, 3), needs: ['people of his own'],
  cast: {
    v: new NotePart((c) => c.rng.int(0, 1)),
    crew: new NotePart((c) => c.rng.pick(['the Crown Street boys', 'a Dominican crew from Fort Ashe', 'the Ashgrove Posse', 'kids from the projects by the river'])),
    mate: mine(),
  },
  title: `The corner`,
  words: [
    `There are boys on the corner of {street} selling crack in little vials with coloured caps: {crew}, sixteen years old, with beepers and guns they hold sideways. In the old days the block was yours and nothing was sold on it without your word. These boys haven't heard of the old days. They think the old days is a radio station. The old women are afraid to go to Mass.`,
    `Somebody shot a nine-year-old girl on {street} last night, by accident, from a car, aiming at a boy on the corner who sells crack for {crew}. The girl will live. She had a pink ribbon in her hair and it was on the sidewalk for an hour. The block is looking at you the way it looked at your father, in the old days, when something had to be done.`,
  ],
  answers: {
    clear: {
      say: `"Clear the corner. Tonight. Whatever it takes. I'm not asking."`, hint: `The old rules. A war with kids who have nothing to lose and don't know your name.`,
      does: [new Name('menace', 4), new Block(8, 6), new Heat(8), new HoodHeat(6)],
      goes: [
        { odds: 0.6, ends: `It was done in one night, the way things were done in the old days, with two cars and no talking, and it was in the newspapers for a week. The corner is empty. The old women walk to Mass again and one of them brought you a cake. On the next block over, two months later, the boys came back.` },
        { ends: `It was done, mostly. One of the boys from {crew} shot back, and one of the men is in the hospital with a bullet in his hip, complaining about the Jell-O. The corner is empty. The war isn't over. It just moved down the block, where it has more room.` },
      ],
    },
    tax: {
      say: `"They sell, they pay. Like everybody else. Money is money."`, hint: `Money from the poison. The old women will never forgive it.`,
      does: [get(2500), new Block(-9, 2), new Name('honour', -6)],
      ends: `The boys pay on Fridays, a kid in a hooded jacket handing an envelope to a man who once ran numbers for your father, and neither of them looks up. The money is very good. The old women have stopped nodding to you on the street, and the priest has stopped asking for the roof[mate?, and your own {mate.wife} has stopped asking where it came from|].`,
    },
    cops: {
      say: `"Tell the precinct exactly where they keep it. Make a phone call. Use a handkerchief."`, hint: `The police do your work. It is not how it was done.`,
      does: [new Name('honour', -2), new Standing(-2), new Block(3, 0), new Heat(-2)],
      ends: `You had it passed to the precinct through a lawyer: the apartment, the stash, the times. The raid was on the news with a captain standing in front of a table of vials like a man with a fish he caught. The corner was empty for three weeks. Some of the old men at the club know where the precinct got it, and they don't look at you the same. One of them has stopped sitting in your chair.`,
    },
  },
});

const tabloid = scene('tabloid', {
  mood: 'light', size: 0.4,
  formula: EVENT,
  stamp: 'THE PAPERS', art: 'paper', weight: (s) => (s.you.standing >= 30 ? inYears(1982, 1999)(s) : 0), needs: ['in the life'],
  cast: { nick: new NotePart((c) => c.rng.pick(['the Velvet Glove', 'the Gentleman', 'the Tailor', 'Sunday Best', 'the Teflon Man of the Avenue'])) },
  title: `"{nick}"`,
  words: `The tabloid on the newsstand has your photograph on the front page, coming out of a restaurant in a good coat, with a headline: {tabloidname}. They've given you a name. People are using it: the doorman, the waiter, a man at the car wash who has never met you and says it like a prayer. Your lawyer thinks it's terrible and has said so, in writing, twice. [a grandchild?Your grandchildren think it's wonderful and want it on a T-shirt.|The boys at the club think it's wonderful and want it on a T-shirt.]`,
  answers: {
    wear: {
      say: `(Wave to the photographers. Wear the coat.)`, hint: `Fame. Juries read newspapers too, and some of them are fans.`,
      does: [(s) => { s.you.nick = String(s.x.nick); }, new Name('menace', 2), new Standing(2), new Heat(8)],
      ends: `You waved. The photograph ran the next day: you, smiling, a hand raised, like a man running for office, with a toothpick. Now they all call you {nick}, even the people who are trying to put you in prison. Especially them. A prosecutor said it on the courthouse steps and had to cough.`,
    },
    hide: {
      say: `(Go in by the kitchen door from now on.)`, hint: `The photographers will wait at the kitchen door.`,
      does: [new Heat(2)],
      ends: `You went in by the kitchen door. The photograph of you going in by the kitchen door, past the dumpsters, with a cook in an apron holding it open, ran on page three under the headline HIDING. You can't win with these people. They've got a headline for everything, and the headline is always bigger than the story.`,
    },
  },
});

const wifeOf = (s: Stage) => !!spouseOf(s.w, s.p('boss')!);
const tapes = scene('tapes', {
  mood: 'dark', size: 0.65,
  formula: new Caught('boss'),
  stamp: 'THE RECKONING', art: 'telephone', weight: inYears(1983, 1998), needs: ['in the life'],
  cast: { boss: new BossOrCapo(), mate: mine() },
  title: `The tapes`,
  words: `At the pre-trial hearing the government played its tapes: four hundred hours, from a microphone in the back room of a social club. Most of it is men talking about food. On reel thirty-one, {boss.name}, in his own voice, talking about you: what you're worth, what you're not, how long you'll last, and a joke about [mate?your {mate.wife}'s cooking|your cooking]. Everybody in the courtroom heard it, including a nun in the second row. Your lawyer has a transcript. Everybody at the club has read it, twice, and some of them out loud.`,
  answers: {
    swallow: {
      is: 'spare', say: `(Say nothing. Smile at him in the hallway.)`, hint: `Dignity. He'll never know what you think. Neither will anybody.`,
      does: [new Name('honour', 2), new Esteem('boss', 'humble', 6)],
      goes: [
        { when: ['mate', wifeOf], ends: `You smiled at him in the hallway of the courthouse and asked after his wife. He looked at you the way a man looks at a dog that didn't bite, wondering when it will, and then he asked after yours.` },
        { ends: `You smiled at him in the hallway of the courthouse and asked after his health. He looked at you the way a man looks at a dog that didn't bite, wondering when it will, and then he asked after yours.` },
      ],
    },
    confront: {
      is: 'punish', say: `"I heard reel thirty-one, {boss}. You want to say it again, to my face?"`, hint: `Said to his face. He will respect it, or he will fear it.`,
      goes: [
        { odds: 0.5, does: [new Esteem('boss', 'stood_up', 10)], ends: `He looked at you, and then he laughed, and put his arm around your shoulders and said that a man says all sorts of things over a plate of macaroni, and that you, of all people, ought to know how much he values you, you, of all people. Then he said it again, more slowly, so you would know he meant it this time.` },
        { does: [new Dread('boss', 'knows_past', 10), new Wound('boss', 'made_demands', 8)], ends: `He didn't laugh. He said, "Good," and nothing else, and walked away down the hall with his hands in his pockets. That was a month ago. You've started looking under your car before you start it.` },
      ],
    },
    remember: {
      is: 'leave', say: `(Write it down, somewhere, in your head, for later.)`, hint: `A grudge with a recording. Patience.`,
      does: [new Wound('you', 'insulted', 18, 'boss')],
      ends: `You wrote it down, in your head, every word of reel thirty-one, and you know it by heart now, like [catholic?the Hail Mary|your own address]. You said it once in the shower, to the tiles. There'll be a time. There's always a time. You can wait. You've got the patience of a man with a long lease.`,
    },
  },
});

const developer = scene('developer', {
  mood: 'plain', size: 0.45,
  formula: new Offer('who'),
  stamp: 'THE CITY', art: 'crane', weight: inYears(1985, 2012), needs: ['people of his own'],
  cast: {
    who: new Office(['lawyer', 'clerk', 'landlord', 'politician', 'shopkeeper'], { sex: 'm', age: [32, 68], also: (z, { w }) => z.outfitId === null && z.rank === 'none' && z.hood !== w.people[w.player.charId].hood }),
    cost: costs(30000),
  },
  title: `An offer for the old block`,
  words: `A developer, {who.full}, in a camel coat and a pair of shoes that have never met a puddle, wants the whole block: the tenements, the bakery, the old social club where your people have met since before you were born. There will be glass towers and a gym and a coffee shop that sells coffee for four dollars a cup, and nobody will know what a cannoli is. For the club alone the offer is {cost}. The old men at the club say it's the end of the world. The young ones have already priced the boats.`,
  answers: {
    sell: {
      is: 'take', say: `"Sell. Everything has its time. Even us."`, hint: `A great deal of clean money. The old block becomes somebody else's, with a gym.`,
      does: [new Gain('cost'), new Slight((s) => crew(s.w, s.you, (q) => ageOf(s.w, q) >= 60), 'sold_out', 6), new Written('{you} sold the old social club to {who.full}.', () => [], { weight: 2, public: true })],
      ends: `The club closed on a Sunday night with a dinner for everybody who'd ever been a member and was still alive, and veal for ninety. The old men cried into their napkins. A year later there was a gym where the back room was, and women in tight pants running on machines where the card table stood, looking at television screens, going nowhere. Somebody's grandfather says it's the most honest thing that ever happened in that room.`,
    },
    refuse: {
      is: 'refuse', say: `"The club is not for sale. Not at any price. Tell him that."`, hint: `The old place stays. The towers go up around it.`,
      does: [new Name('honour', 3), new Block(4, 0)],
      ends: `The towers went up on three sides of the club, glass and steel, forty storeys, and the club stayed in the middle of them, four storeys of brick with a striped awning and old men on folding chairs out front. The tourists take photographs of it. The old men wave. One of them has started charging a dollar.`,
    },
    squeeze: {
      is: 'take', say: `"Sell, but only after the developer understands about the concrete, and the carting, and the unions."`, hint: `Clean money and dirty money both, from the same towers.`,
      does: [new Gain('cost', 1 / 1.5), new Heat(6)],
      ends: `{who.full} learned about the concrete, and the carting, and the unions, and what it costs when steel arrives late, and in the end paid a great deal more than the price of the club, and thanked you, and sent a fruit basket. Your people poured the foundations. Your name is on nothing. Everything under it is yours.`,
    },
  },
});

// ---------------------------------------------------------------- the long shadow

const manBit = `has written a book, or had one written for him by a man from a magazine who wears a scarf. It's called THE LIFE, and it's on the front table at every bookshop in the city, and your name is in the index eleven times, and not one of them is flattering. A television producer has called your lawyer.`;
const memoir = scene('memoir', {
  mood: 'plain', size: 0.4,
  formula: EVENT,
  stamp: 'THE LONG SHADOW', art: 'paper', weight: inYears(1995, 2019),
  cast: {
    man: new PersonPart({ sex: 'm', age: [50, 120], optional: true, also: (q, { w }) => { const p = w.people[w.player.charId]; return p.outfitId !== null && q.outfitId === p.outfitId && q.rank !== 'none' && !isJailed(w, q); } }),
    v: new NotePart((c, x) => (x.man === undefined ? 1 : c.rng.int(0, 1))),
    cost: costs(5000),
  },
  title: `The book`,
  words: [
    `[man?{man.name}, who {memtable},|A man who {memtable}] ${manBit}`,
    `A television producer from California wants to make a series about families like yours. He's been to the old neighbourhood with a camera, and talked to old women who remember your father, and one who remembers your father's dog. He'd like to talk to you. He'd pay {cost} to "consult". He means it as a compliment. He's wearing sandals.`,
  ],
  answers: {
    consult: {
      say: `"Tell him I'll consult. For the right money. And I want a say in the casting."`, hint: `{cost}. Your life, made into something with music over it.`,
      does: [new Gain('cost'), new Heat(4)],
      ends: `The series ran for five seasons. The man who plays the character who isn't you, and is, is very handsome and talks with an accent from nowhere, and his hair never moves. You watch it on Sunday nights with the family, who think it's hilarious, and you have to admit some of it is. You laughed at the funeral scene. You told nobody.`,
    },
    sue: {
      say: `"Get the lawyers. All of them. And the one who does the cousin's taxes."`, hint: `Expensive. Slow. A great deal more publicity.`,
      does: [spend(2000), new Heat(2)],
      ends: `The lawsuit lasted three years and put the book back on the bestseller list twice, which the lawyers say is a funny way to win. In the end the publisher settled for an amount neither side will discuss and a correction on page two hundred and twelve that nobody has ever read, including the lawyers.`,
    },
    ignore: {
      say: `"Nobody who knows anything reads those books. Ignore it."`, hint: `True. Everybody else does.`,
      does: [new Wound('you', 'sold_out', 14, 'man')],
      ends: `You never read it. {memfirst} did, and your {memsecond}, and the man at the newsstand, and the waiter at the restaurant, who brings your coffee now with a look that says he knows things about you, and some of them are even true. He tips his head at the cake. He's never done that before.`,
    },
  },
});

const clubCloses = scene('club_closes', {
  mood: 'dark', size: 0.4,
  formula: EVENT,
  stamp: 'THE LONG SHADOW', art: 'bar', weight: inYears(1998, 2019, 1.5),
  title: `The last of the old ones`,
  words: `The last of the old men from the club died on Tuesday, at ninety, in his chair by the window of the club. He was the last man alive who remembered the old days first-hand, the boats, the ships, the night on the river, and who would tell you the price of eggs in 1931 if you let him. At the funeral [catholic?the priest|the man saying the words] was younger than [a grandchild?your grandchildren|you would believe], with a little beard, and [catholic?the church|the room] was a third full, and half of those were looking at their phones. Outside a tour bus went by, and a guide with a microphone was pointing at the club and saying something that made the tourists laugh.`,
  answers: {
    wake: {
      say: `"A proper wake. The old way. Everybody who's left, and the good wine."`, hint: `One more night like the old nights.`,
      does: [new Bond((s) => crew(s.w, s.you).slice(0, 6), 'attended_funeral', 4)],
      goes: [
        { when: wasThere, ends: `It went on until three in the morning, at the club, with the old songs, the ones nobody under sixty knows the words to, and two men who hadn't spoken since 1974 singing the second verse together. Somebody brought out a photograph from 1946, all of them on the steps in their wide suits and wider ties, and passed it round, and it came back to you with damp fingerprints on it. You're in the front row. You were {agein46}. You had a lot of hair.` },
        { ends: `It went on until three in the morning, at the club, with the old songs, the ones nobody under sixty knows the words to, and two men who hadn't spoken since 1974 singing the second verse together. Somebody brought out a photograph from 1946, all of them on the steps in their wide suits and wider ties, and passed it round, and it came back to you with damp fingerprints on it.` },
      ],
    },
    book: {
      say: `"Somebody ought to write it all down before it's gone. I'll do it."`, hint: `The family history, in your own words, for whoever comes after.`,
      does: [new Written('{you} began writing down the history of the family, in longhand, in a ledger from the club.', () => [], { weight: 2 })],
      ends: `You began that night, in longhand, in a ledger from the club with the old accounts still in the front of it, starting with [from down home?your grandfather on the train north|your grandfather on the boat and the lice]. It's not for publishing. It's for whoever in the family is going to need to know. You're on page two hundred now, and you've only got as far as the war, because you keep stopping to argue with yourself about the cheese.`,
    },
    quiet: {
      say: `(Go home. Sit by your own window.)`, hint: `You are the old one now.`,
      ends: `You sat by your own window until it was dark, with a glass of {drink} and the lamp off, watching the street, the way the old men did when you were [a man?a boy|a girl] and you thought they were only sitting.`,
    },
  },
});

const coldCase = scene('cold_case', {
  mood: 'tense', size: 0.75,
  formula: EVENT,
  stamp: 'THE LONG SHADOW', art: 'court', weight: inYears(1995, 2019), needs: ['an old killing'],
  cast: { yr: new NotePart((c) => year(c.w) - c.rng.int(25, 40)), mate: mine() },
  title: `An old file`,
  words: `Two detectives came to your door on a weekday morning, very polite, wiping their feet, one of them young enough to be your grandson. They're with a new squad that reopens old cases, and they have a new machine that reads things off old evidence that nobody could read before. They'd like to talk to you about a night in {yr}. They have a coat from that night, in a plastic bag, in a warehouse in Ashgrove. The young one says it with his whole face, like he's been practising.`,
  answers: {
    lawyer: {
      say: `"Talk to my lawyer. He's got a nice office. He's got a very nice office."`, hint: `Correct. Expensive. They will come back.`,
      does: [spend(1500), new Heat(4)],
      ends: `The lawyer made them go away, for now, with a letter that used the word harassment four times and the word elderly twice, and sent you a bill that used the word retainer eleven times. They'll be back. The coat is still in the warehouse.`,
    },
    tea: {
      say: `(Invite them in. Make coffee. Tell them about the old neighbourhood, for two hours, and nothing else.)`, hint: `Charm, at your age, is a weapon nobody expects.`,
      goes: [
        { odds: (s) => 0.5 + s.you.skills.presence / 60, does: [new Heat(-2)], ends: `You gave them coffee and cake and told them about the feast, the ships, the way the avenue smelled of bread at five in the morning, and they listened, the way people listen to old men, and wrote nothing down. At the door the young one shook your hand and said his grandfather was from the old neighbourhood too. They haven't been back. [mate?Your {mate.wife} says you were shameless. You were.|You were shameless.]` },
        { does: [new Heat(8)], ends: `You gave them coffee and talked about the old days for two hours, and the young one listened and nodded and ate your cake, and at the end he said, very gently, wiping his fingers, that it was interesting you remembered the night so well when nobody had told you which night it was.` },
      ],
    },
    coat: {
      say: `"Find out who in that warehouse likes money. Somebody always does."`, hint: `Evidence goes missing. It always has. It is harder now.`,
      does: [new Heat(5)],
      goes: [
        { odds: 0.5, ends: `Somebody in the warehouse liked money. The coat in its plastic bag got mislaid during a move, along with three hundred other boxes, and the newspapers called it a scandal of incompetence. You read about it over your eggs, and turned to the crossword.` },
        { does: [new Heat(10)], ends: `Nobody in the warehouse liked money that much. The man you sent to ask is now a witness, with a lawyer and a very bad haircut. The coat has been sent to a laboratory in another state, in a box with a ribbon on it.` },
      ],
    },
  },
});

const NEW = ['albanian', 'colombian', 'russian', 'dominican', 'puertorican'];
const oldEnough = (s: Stage) => year(s.w) - ageOf(s.w, s.you) <= 1944;
const newWords = (watch: string) => `A young man named {man.full}, from {man.outfit}, asked for a meeting, through a lawyer, which is new. He came alone, in a suit better than yours, with a watch ${watch}, and kissed your hand, which is old. His people are taking over the streets your people have stopped caring about. He would like your blessing, and your advice, and he would pay for both. He would also, he said, very respectfully, like to know where your people's streets end.`;
const newcomers = scene('newcomers', {
  mood: 'tense', size: 0.6,
  formula: new Offer('man'),
  stamp: 'THE CITY', art: 'table', weight: inYears(1990, 2019, 1.5), needs: ['people of his own', 'in the life'],
  // one of the new outfits really has a young man like this, or nobody comes
  cast: {
    man: new PersonPart({ sex: 'm', age: [20, 42], also: (z, { w }) => { const p = w.people[w.player.charId]; return z.outfitId !== null && z.outfitId !== p.outfitId && NEW.includes(z.heritage) && !NEW.slice(0, 4).includes(p.heritage) && !isJailed(w, z) && !!outfitOf(w, z); } }),
  },
  title: `Young men with old manners`,
  words: [
    [oldEnough, newWords(`you'd have killed for in 1960`)],
    [(s) => !oldEnough(s), newWords(`a man would have killed for in 1960`)],
  ],
  answers: {
    bless: {
      is: 'take', say: `"Take what we don't use. Pay a share. Keep the peace, and keep the noise down."`, hint: `The future pays rent to the past, for a while.`,
      does: [new Owes('man', 'favour', 10), get(1500), new Name('cunning', 2)],
      ends: `{man.full} pays a share on the first of the month, in an envelope, through the lawyer, and the envelope smells of cologne. His people are on the streets your people left, and the peace has held. Some of the old men say you sold the borough. Some of those same old men have started buying from his people, at a discount.`,
    },
    refuse: {
      is: 'refuse', say: `"Every street in this borough is ours, whether we use it or not. Ask my grandfather."`, hint: `The old claim. Somebody will test it.`,
      does: [new Slight('man', 'refused_favour', 8), new Name('menace', 2), new Standing(2)],
      ends: `{man.full} thanked you very respectfully and left, and three weeks later a card game your people have run since the war was robbed by men in masks who spoke a language nobody at the table knew, and who took the sandwiches. The test has started.`,
    },
    teach: {
      is: 'take', say: `"Sit. Eat something. Let me tell you how it was done."`, hint: `An old man's advice. He may even listen.`,
      does: [new Esteem('man', 'gave_lunch', 10), new Name('honour', 2), new Name('cunning', 1)],
      ends: `You talked for three hours: the boats, the docks, the wars, the men who got greedy and the men who got scared. {man.full} listened to all of it, never interrupting, ate everything you put in front of him, and at the end asked one question, which was the right one. He sends a bottle at Christmas, and a card in your own language, badly spelled. One day he'll run this city, and he'll do it better than your people did, because he listened, and because he can read.`,
    },
  },
});

export const LATE_CARDS: SceneCard[] = [hearingsHome, march, darkCity65, heroin, garbage, mugged, darkCity77, crack, tabloid, tapes, developer, memoir, clubCloses, coldCase, newcomers];
