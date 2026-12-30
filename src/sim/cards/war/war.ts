// A war on the player's desk: the war itself, a car that slows beside him, a man from the other side eating with his back to the door,
// one who wants to come over, a priest with a message, and the men on the mattresses.
import { failedHit, murder } from '../../acts';
import { enlist } from '../../family';
import { offerWarJob } from '../../jobs';
import { recordLoss, sitDown, startOp } from '../../ops';
import { members } from '../../outfits';
import { remember, has, isAlive, isInside, P, skill } from '../../world';
import { isHiding, POSTURE_HINT, POSTURE_LABEL, setPosture } from '../../war';
import type { WarPosture } from '../../types';
import { Later, NotePart, PersonPart, ReasonPart } from '../../directors/parts';
import { dateOf } from '../../calendar';
import { EVENT, Plea } from '../formula';
import { Office } from '../people';
import { allOf, Round, together, type Pieces } from '../pieces';
import { Esteem, Name, Owes, Shame, Standing } from '../results';
import { speak, type Line } from '../say';
import type { Outcome } from '../card';
import type { Cast } from '../../director';
import type { Ctx } from '../../world';
import type { Stage } from '../stage';
import { BESIDE, enemy, Fixed, hurt, isBoss, letter, meOf, outfitOf, OurSoldier, post, tell, warHoods, WarCard, warOf } from './kit';
import { ALONE, placesOf, SLOWS } from './places';

const WAR = 'THE WAR';
const war = (s: Stage) => warOf(s.w, s.x);
const them = (s: Stage) => enemy(s.w, s.x);
/** There is no war left to fight, or nobody to fight it for. */
const over = (s: Stage) => { const q = war(s); return !q || !!q.ended || !outfitOf(s.w); };
const given = () => new NotePart(() => -1);
const lowly = (rank: string) => rank === 'soldier' || rank === 'associate';
const somebody = () => new PersonPart({ age: [0, 130], anywhere: true });

// ---------------------------------------------------------------- the war

const asBoss = (s: Stage) => isBoss(s.w);
const asMan = (s: Stage) => !isBoss(s.w);
/** What the men do about it, when it has been said how it will be fought. {wrsaid} is what the war itself says (war.ts). */
const FOUGHT: Partial<Record<WarPosture, readonly Line[]>> = {
  hit: [
    '{wrsaid}',
    'You gave out six names, and nobody asked for a seventh. By midnight there wasn\'t a car left in the garage.',
    'They\'d gone before you had finished saying it. One of the men came back for his hat.',
    'You said it, and somebody clapped, and was looked at. The first car went out at eleven.',
  ],
  streets: [
    '{wrsaid}',
    'There\'s a pair on every corner now, and a boy who brings them coffee. The shopkeepers say good morning to them. This week the shopkeepers say good morning to everybody.',
    'You drew a line down the map in red pencil. They\'re standing on it, stamping their feet.',
    'Your men have the corners, and the other side have the corners opposite. A good deal of looking has been done.',
  ],
  head: [
    '{wrsaid}',
    'Landladies all over the city are being asked about quiet gentlemen who pay by the week.',
    'You put a price on an address. By morning you\'d been offered nine of them, and one was a convent.',
    'It\'s slow work. It\'s done by men with newspapers, sitting in cars, who have been told not to fall asleep.',
  ],
  mattresses: [
    '{wrsaid}',
    'The men went up the back stairs of a shoe warehouse with their blankets and two frying pans. The wives were told that it was a fishing trip, and none of them asked about the fish.',
    'There are four rooms, eleven mattresses and one key. The first argument was about the window.',
    'They\'re all under one roof, over a bakery, with the blinds down. By the second morning everybody knew who snored.',
  ],
};
const stand = (k: WarPosture) => ({ if: asBoss, say: `"${POSTURE_LABEL[k]}."`, hint: POSTURE_HINT[k], does: [tell((s) => setPosture(s.c, war(s)!, outfitOf(s.w)!, k))], ends: FOUGHT[k] ?? '{wrsaid}' });

/** The same two have been at it before; there's another war on; somebody came into it for a friend, on the other side or on this one. */
const sort = new ReasonPart({
  came: ({ w }, x) => { const q = warOf(w, x); return !!q && BESIDE.test(q.cause) && q.b === outfitOf(w)?.id; },
  went: ({ w }, x) => { const q = warOf(w, x); return !!q && BESIDE.test(q.cause) && q.a === outfitOf(w)?.id; },
  again: ({ w }, x) => { const q = warOf(w, x); return !!q && !BESIDE.test(q.cause) && w.wars.some((y) => y !== q && y.ended !== undefined && [y.a, y.b].includes(q.a) && [y.a, y.b].includes(q.b)); },
  more: ({ w }, x) => { const q = warOf(w, x), o = outfitOf(w)?.id; return !!q && !BESIDE.test(q.cause) && w.wars.some((y) => y !== q && y.ended === undefined && (y.a === o || y.b === o)); },
}, true);
const ownQuarrel = '!sort:came,went';
/** They declared it, or this side did. */
const theyBegan = (s: Stage) => war(s)?.b === outfitOf(s.w)?.id, weBegan = (s: Stage) => war(s)?.a === outfitOf(s.w)?.id;
const OUTBREAK: Pieces = {
  news: [
    '{wrmine} and {wrthem} are at war over {wrcause}.',
    [ownQuarrel, 'As of last night it\'s war with {wrthem}. It\'s over {wrcause}, if anybody asks, and nobody\'s asking.'],
    [ownQuarrel, 'There was talk about {wrcause}, and then there was shouting about it, and now there\'s a war with {wrthem}.'],
    [ownQuarrel, 'It\'s {wrthem}, and it\'s war. Some say that it was always going to be. The reason given is {wrcause}.'],
    [[ownQuarrel, weBegan], '{wrthem} had until midnight to say something civil about {wrcause}. It\'s ten past.'],
    [[ownQuarrel, theyBegan], 'It came by telephone, at ten past four in the morning, and whoever it was hung up first. {wrthem} and {wrmine} are at war. It\'s over {wrcause}.'],
    ['sort:again', '{wrthem} again. You\'d have thought that the last one was enough for anybody. This time it\'s over {wrcause}.'],
    ['sort:again', 'The peace with {wrthem} needed a good deal of looking after, and nobody looked after it. It\'s war, over {wrcause}.'],
    ['sort:more', 'One war wasn\'t enough. Now there\'s one with {wrthem} as well, over {wrcause}.'],
    ['sort:more', 'There\'s a second war on, and it\'s with {wrthem}. The cause of this one is {wrcause}. People have begun to mix them up.'],
    ['sort:came', '{wrside} has friends, it turns out. {wrthem} came in this morning.'],
    ['sort:came', '{wrthem} had nothing against {wrmine} on Monday. They\'ve come in beside {wrside} now, and they\'ve remembered several things.'],
    ['sort:came', 'Now it\'s {wrthem} too. They\'ve come in beside {wrside}. There was only the money for one war, and there\'s hardly that.'],
    ['sort:came', 'A man came to the club with his hat on to say that {wrthem} are standing with {wrside}. He read it off a card, and then he asked if there was a back way out.'],
    ['sort:went', '{wrside} sent for {wrmine}, and {wrmine} went. That\'s war with {wrthem}.'],
    ['sort:went', '{wrmine} has come in beside {wrside}, against {wrthem}. The story is that it\'s a matter of principle. There\'s some property in it as well.'],
  ],
  sign: [
    'The florist on {wrstreet} knew before you did, and has sent away for more ribbon.',
    'The tailor on {wrstreet} has let out eleven coats under the left arm since Tuesday.',
    'The children were kept home from school, and are delighted.',
    'Everybody who owes money has remembered a sick aunt in the country.',
    'The man who comes about the insurance looked at you for a while and put his book away.',
    'Two undertakers met on the corner this morning, and raised their hats to each other.',
    'The barber on {wrstreet} has turned his chairs round to face the door. He says that it\'s for the light.',
    'It was in the {stpaper}, on page four, under the price of eggs.',
    'The women on the stoops stop talking when a car goes by, and start again when it\'s gone.',
    'By noon a restaurant on {wrstreet} had lost eleven bookings, every one of them by telephone.',
    'The doctor who doesn\'t write things down has been told to get some sleep while he can.',
  ],
  where: [
    [(s) => warHoods(s.w, s.x).length > 0, 'It will be fought in {wrwhere}.'],
    [(s) => warHoods(s.w, s.x).length > 0, 'Most of it will be in {wrwhere}.'],
    [(s) => warHoods(s.w, s.x).length > 0, 'The streets to stay off are in {wrwhere}.'],
    [(s) => warHoods(s.w, s.x).length > 0, 'Anybody with a grandmother in {wrwhere} is having her to stay.'],
  ],
  men: [
    [asBoss, 'It is your war. The men are waiting to hear how you mean to fight it.'],
    [asBoss, 'Somebody has spread a map of the city on your dining table and held down the corners with the good silver. They\'re all looking at you.'],
    [asBoss, 'There are nine men in your kitchen and four chairs. They\'ve eaten everything in it, and now they\'d like to know how you mean to fight this.'],
    [asBoss, 'The ones without children want to go tonight. The ones with children want to know how long. You\'ll have to tell them something.'],
    [asBoss, 'Your bookkeeper has worked out what it costs by the week, and wrote it down for you sooner than say it. How it\'s fought is up to you.'],
    [asBoss, 'You can make a noise, or take their corners, or get everybody under one roof and wait. They\'ll do whichever you say, and complain about it.'],
    [asBoss, 'Nobody talks about anything else, and they stop talking about that when you come into the room. They want to be told.'],
    [asBoss, 'A box has come up from the cellar and it\'s open on the pool table. Nobody has touched it. They\'re waiting for you to say how.'],
    [asMan, '{wrover} has told everyone to stop sitting with their backs to doors, and to stop going to the barber at the same hour, and to stop wearing the white hat.'],
    [asMan, '{wrover} read out the pairs. Nobody goes anywhere by himself from tonight, and nobody got the partner that he wanted.'],
    [asMan, '{wrover} went round the room asking each man who ought to be told. One of them gave his bookmaker.'],
    [asMan, '{wrover} has had everybody pay up what they owe at cards, in case.'],
    [asMan, 'A box came up from the cellar and was opened on the pool table, and everybody chose. The good ones went by rank.'],
    [asMan, 'Nobody\'s to sleep two nights running in the same bed. Two or three of the men are taking it very well.'],
    [asMan, 'Collections are at noon now, by two men, on the sunny side of the street.'],
    [asMan, 'The orders are no telephones, no taxis and no funerals. {wrover} had to say it twice, because of the funerals.'],
    [asMan, 'The ones who have been through a war went home and moved their beds away from the window. The young ones bought hats.'],
    [[asMan, 'sort:again'], '{wrover} says that it\'ll be over in a month. That\'s what was said the last time.'],
  ],
};
class Outbreak extends WarCard {
  text(c: Ctx, x: Cast) { return `${this.date(c)}${together(this.stage(c, x), 'war', OUTBREAK, ' ')}`; }
}

const theWar = new Outbreak('war', {
  formula: EVENT, stamp: 'WAR', art: 'car', domain: 'war',
  cast: { war: given(), post: new NotePart(({ w }) => post(w)), sort },
  title: ['War with {wrthem}', '{wrthem}, and no more talking', [ownQuarrel, 'It has started with {wrthem}'], ['sort:again', '{wrthem} again'], ['sort:more', 'Another war, with {wrthem}'], ['sort:came', '{wrthem} come in'], ['sort:came', 'Now {wrthem} as well'], ['sort:went', 'Beside {wrside}']],
  words: allOf(OUTBREAK),
  answers: {
    hit: stand('hit'), streets: stand('streets'), head: stand('head'), mattresses: stand('mattresses'),
    talk: {
      if: asBoss, say: `"Send the consigliere to talk."`, hint: 'A sit-down, sooner.', does: [(s: Stage) => { sitDown(s.c, war(s)!); }],
      ends: [
        'They sat down sooner than anyone expected.',
        '[a consigliere? Your consigliere|Somebody with a good overcoat] was gone for two hours, and came back smelling of other people\'s cigars. It\'s over.',
        'It was settled before the men had finished choosing their beds. Several of them are disappointed, and say so, now that it\'s safe.',
      ],
    },
    ok: { if: asMan, say: `"Keep your head down."`, ends: '' },
    volunteer: {
      if: asMan, say: `"Tell [a capo over him? your capo|the boss] you want work."`, hint: 'Standing, and war work on your board.',
      does: [new Standing(4), (s: Stage) => { s.x.job = offerWarJob(s.c, 'war') ? 1 : 0; }],
      goes: [
        {
          when: (s) => s.n('job') === 1,
          ends: [
            '{wrover} grunted, and said {wroverhe} would remember it, and slapped your face lightly, twice. There is work on your board.',
            '{wrover} looked at your shoes, and then at you, and gave you an address. It\'s on your board.',
            'You said it in front of the others, and two of them gave you a look. {wrover} wrote something on a matchbook and slid it over. It\'s on your board.',
            '“Good,” said {wrover}. “Can you drive?” There\'s work on your board.',
            '{wrover} asked whether you\'d told them at home. You said no. “Keep it that way,” said {wrover}. You\'ll find it on your board.',
          ],
        },
        {
          ends: [
            '{wrover} grunted, and said {wroverhe} would remember it, and slapped your face lightly, twice.',
            'There\'d be plenty for everybody, {wrover} said, and wrote your name down, under four others.',
            '{wrover} told you to go home and eat something, and that you\'d be sent for. You\'ve kept your shoes on.',
            '“Everybody wants work the first night,” said {wrover}. “Ask me in a month.” But {wroverhe}\'d remember who had, {wroverhe} said.',
          ],
        },
      ],
    },
    hide: {
      if: asMan, say: `"Sleep somewhere else for a while."`, hint: 'Safer. Harder to do anything.', does: [(s: Stage) => { s.you.hiding = s.w.day + 60; }],
      ends: [
        'You moved into a room over a bakery, with a cot, a hot plate, and a picture of the Pope. [a mother living? Your mother|The baker\'s wife] brings food on Sundays and tells you about [a mother living? your cousins|hers].',
        'You sleep at the back of a piano shop, between two uprights. Nobody would think of looking there. When a truck goes by, they all hum.',
        'Somebody has a boat that doesn\'t go anywhere, and you have the bunk on the left. It\'s dry. At night you lie there and listen to the rope.',
        'You took a room at a widow\'s, by the week. She\'s decided that it\'s a love affair. She leaves soup outside the door and hopes that it all works out.',
        'You\'re in the room where a church keeps its Christmas figures. There\'s a camel at the foot of the bed, and on the second night you hung your coat on it.',
      ],
    },
  },
  auto: 'hit',
  choice: (s) => (isBoss(s.w) ? 'hit' : 'ok'),
}, { moot: (s) => (over(s) ? '' : undefined) });

// ---------------------------------------------------------------- the car

/** What they come in: whatever is on the street that year. */
const inYears = (a: number, b: number) => ({ w }: Ctx) => { const { y } = dateOf(w.day); return y >= a && y <= b; };
const CARS = { Buick: inYears(1920, 1975), Packard: inYears(1920, 1955), Hudson: inYears(1920, 1953), 'black sedan': () => true, Chrysler: inYears(1930, 1985), Chevrolet: inYears(1956, 1998), Lincoln: inYears(1960, 2019), Cadillac: inYears(1970, 2019), 'grey Honda': inYears(1990, 2019) };
const here = (what: 'dive' | 'hint' | 'words' | 'good'): Line[] => Object.entries(SLOWS).map(([k, q]) => [`at:${k}`, q[what]]);

const ambush = letter('war_ambush', {
  formula: EVENT, stamp: WAR, art: 'car',
  cast: { war: given(), at: new Round('slows', placesOf(SLOWS)), car: new ReasonPart(CARS), man: new Later() },
  title: ['A car on {wrstreet}', 'Slower than anybody drives', 'Somebody you know, in a {car}', 'The back window\'s down'],
  words: here('words'),
  answers: {
    dive: {
      say: here('dive'), hint: here('hint'),
      goes: [
        { odds: 0.7, does: [hurt(3, 10)], ends: here('good') },
        {
          does: [hurt(20, 40)],
          ends: [
            ['at:barber', 'You went through the window, but not fast enough. The doctor took the bullet out on his kitchen table.'],
            'You got most of yourself out of the way. You\'ll be eating standing up for a month.',
            'You thought that you\'d been kicked. It was a minute before you saw that your shoe was full of it. The doctor doesn\'t ask, and he charges extra for not asking.',
            'It got you in the shoulder, going down. A woman you\'d never seen before tied her apron round it, and shouted at you the whole time.',
            'You were quick, and one of them was quicker. The doctor took it out on his kitchen table, and his wife held the lamp.',
          ],
        },
      ],
    },
    fire: {
      say: `"(Nerve) Draw and fire first."`, hint: 'If it works, the street will talk about it for a year.',
      // who is in the back seat, before the dice say whether the player hits him
      does: [(s: Stage) => { const e = them(s), shooters = e ? members(s.w, e).filter((m) => lowly(m.rank) && !isInside(s.w, m)) : []; if (shooters.length) s.x.man = s.rng.pick(shooters).id; }],
      goes: [
        {
          when: (s) => s.x.man !== undefined && s.rng.chance(0.3 + skill(s.you, 'nerve') / 50),
          does: [(s: Stage) => { const t = s.p('man')!, q = war(s); murder(s.c, s.you, t, { reason: 'the war', place: speak(s, 'on {wrstreet}') }); if (q) recordLoss(s.w, q.id, t); }, new Standing(8), new Name('menace', 5)],
          ends: [
            'You fired first, twice, through the open window. The car went up on the kerb. {man.full} did not get out of it.',
            'They\'d been told that you would run. The {car} went on for two blocks with the horn going, and stopped against a hydrant, and {man.full} was still leaning on it.',
            'You\'d fired before they had. The door came open as the {car} went round the corner, and {man.full} came out of it, and stayed where {man.he} was.',
          ],
        },
        {
          does: [hurt(25, 45)],
          ends: [
            'You both fired. The car drove away. You did not feel the bullet until you sat down on the kerb.',
            'It caught in the lining of your coat. By the time that you had it out, theirs had been out for a good while. You hit the {car}, at any rate.',
            'You fired and they fired, and they had more to do it with. Somebody counted nineteen shots. You were only hit by the one.',
          ],
        },
      ],
    },
    run: {
      say: [...Object.entries(SLOWS).flatMap(([k, q]): Line[] => (q.run ? [[`at:${k}`, q.run]] : [])), `"Run for the subway."`],
      goes: [
        {
          odds: 0.6, does: [new Standing(-2)],
          ends: [
            'You ran. They did not follow you down the stairs. Somebody on the street saw you run, and by supper it was a different street and a longer run.',
            'You took the first train that there was, to the end of the line. You\'d never been to the end of the line. There\'s a duck pond. You were seen, though, and not by the ducks.',
            'A {car} can\'t go down a subway. You stood on the platform with your hands on your knees, and a woman gave you a mint, and told everybody.',
            'You got clean away, but your hat didn\'t. It came to the house the next day in a box, with a hole in it that hadn\'t been there, and the story came with it.',
          ],
        },
        {
          does: [hurt(15, 35)],
          ends: [
            'You ran, and they shot at your back. You made it down the subway stairs, bleeding.',
            'You were three steps from the stairs. You did the last three on your knees, and the man at the bottom asked you for the fare.',
            'They couldn\'t follow you down. They stood at the top and fired down the stairs, for luck, and they had some.',
          ],
        },
      ],
    },
  },
  auto: 'dive',
}, { shut: { fire: (s) => (skill(s.you, 'nerve') >= 9 ? undefined : 'Nerve 9') } });

// ---------------------------------------------------------------- the man alone

const made = (s: Stage) => { const t = s.p('target'); return !!t && has(t, 'made'); };
const there = (what: 'words' | 'done' | 'missed' | 'left'): Line[] => Object.entries(ALONE).map(([k, q]) => [`at:${k}`, q[what]]);
const payPhones = (s: Stage) => dateOf(s.w.day).y < 1998;

const chance = letter('war_chance', {
  formula: EVENT, stamp: WAR, art: (s) => ALONE[String(s.x.at)]?.art ?? 'table',
  cast: { war: given(), target: somebody(), at: new Round('alone', placesOf(ALONE, 'target')), gun: new Later() },
  title: ['{target.full}, alone', '{target.full}, by {target.self}', '{target.last}, and nobody with {target.him}', 'A chance at {target.full}'],
  words: there('words'),
  gone: 'The chance passed.',
  answers: {
    now: {
      say: `"(Nerve) Do it now, yourself."`,
      hint: [[made, '{target.He} is a made {target.man}. In a war, the table allows it.'], ['at:restaurant,races,shoes,stalled,lift', 'Now, before the driver comes back.'], 'Now, while {target.he}\'s by {target.self}.'],
      goes: [
        {
          odds: (s) => 0.42 + skill(s.you, 'nerve') / 45 - skill(s.p('target')!, 'cunning') / 80,
          does: [
            (s: Stage) => { const t = s.p('target')!; murder(s.c, s.you, t, { reason: 'the war', place: speak(s, (ALONE[String(s.x.at)] ?? ALONE.restaurant).where) }); recordLoss(s.w, war(s)!.id, t); },
            new Standing(10), new Esteem((s) => [P(s.w, outfitOf(s.w)!.boss)], 'stood_by_me', 16),
          ],
          ends: there('done'),
        },
        {
          does: [(s: Stage) => { failedHit(s.c, s.you, s.p('target')!, speak(s, (ALONE[String(s.x.at)] ?? ALONE.restaurant).where)); if (s.rng.chance(0.4)) hurt(15, 35)(s); }],
          ends: there('missed'),
        },
      ],
    },
    call: {
      say: [[payPhones, `"Find a telephone, and call [a capo over him? your capo|the boss]."`], `"Call [a capo over him? your capo|the boss]."`], hint: '[a capo over him? Your capo|The boss] sends somebody. You get some of the credit.',
      does: [(s: Stage) => {
        const { w } = s, p = s.you, t = s.p('target')!, o = outfitOf(w)!, capo = P(w, p.capo);
        const shooter = members(w, o).filter((m) => lowly(m.rank) && !isInside(w, m) && m.id !== p.id).sort((a, b) => skill(b, 'nerve') - skill(a, 'nerve'))[0];
        if (shooter && !w.ops.some((op) => !op.done && op.target === t.id && op.outfit === o.id)) { const op = startOp(s.c, o, 'hit', shooter, { target: t.id, war: war(s)!.id }); if (op) op.progress = 70; }
        if (capo && isAlive(capo)) remember(w, capo.id, p.id, { kind: 'esteem', act: 'kicked_up', w: 6 });
        if (shooter) s.x.gun = shooter.id;
      }],
      goes: [
        {
          when: 'gun',
          ends: [
            'You made the call. {gun} was on the way before you hung up.',
            '{wrover} listened, and said one word, and the word was {gun}. You were told to go home and be seen there.',
            'It was engaged. You rang again, and it was engaged. The third time you got through, and they\'ve sent {gun}, and nobody said thank you.',
            'You said where it was and what {target.he} had on. They\'ve put {gun} on to {target.him}. You were asked twice whether you were sure, and once whether you\'d been drinking.',
          ],
        },
        {
          ends: [
            'You made the call. Nobody was free.',
            'You heard a hand go over the mouthpiece, and a good deal of talk behind it. There was nobody to send. By the time that you got back to look, {target.he}\'d gone.',
            'They\'d nobody to send. One was at the dentist, and two weren\'t speaking to each other.',
          ],
        },
      ],
    },
    leave: { say: [['at:restaurant', 'Finish your coffee and go home.'], 'Leave {target.him} to it.'], ends: there('left') },
  },
  auto: 'call',
}, { moot: (s) => (over(s) ? 'The chance passed.' : undefined) });

// ---------------------------------------------------------------- the man at the back door

const NOBODY = 'There was nobody there by the time you came to the door.';
/** What he brought: how many of their addresses, and whether he had been talking both ways. */
const found = (s: Stage) => s.n('found');
const sold = [(s: Stage) => { const ours = members(s.w, outfitOf(s.w)!).filter((y) => isHiding(s.w, y)), q = war(s)!; for (const y of ours.slice(0, 2)) (q.found ??= []).push(y.id); }];
const BURNED = 'Three weeks later, two of your own safe houses were shot up. Somebody had been talking in both directions.';
const taken: Outcome[] = [
  { when: (s) => found(s) === 1, odds: 0.15, does: sold, ends: `{man} works for you now. {man.He} gave you one address. ${BURNED}` },
  { when: (s) => found(s) > 1, odds: 0.15, does: sold, ends: `{man} works for you now. {man.He} gave you two addresses. ${BURNED}` },
  { when: (s) => found(s) === 0, odds: 0.15, does: sold, ends: `{man} works for you now. {man.His} addresses were old. ${BURNED}` },
  {
    when: (s) => found(s) === 1,
    ends: [
      '{man} works for you now. {man.He} gave you an address, and it was good.',
      '{man} works for you now. There was a light on at the address, and behind the door a hat that your people knew.',
      '{man} drew you a map on the back of a menu, with the stairs marked, and the dog. It was right about the stairs. {man.He} works for you now.',
    ],
  },
  {
    when: (s) => found(s) > 1,
    ends: [
      '{man} works for you now. {man.He} gave you two addresses, and they were good.',
      '{man} works for you now. {man.He} gave you two addresses, and wouldn\'t eat until somebody had been to look. Somebody went. {man.He} had three helpings.',
      '{man} works for you now. One of them was over a garage, and the other was at a convent school, as the gardener. It was all just as {man.he} said.',
    ],
  },
  {
    ends: [
      '{man} works for you now. {man.His} addresses were old, but {man.he} is one more gun.',
      '{man} works for you now. At the first address there was a family with a new baby, who were very nice about it. At the second there wasn\'t a house.',
      '{man} works for you now. {man.He} gave you an address, and they\'d left it that morning. The stove was warm, and there was one egg.',
    ],
  },
];

const HOW = ['door', 'breakfast', 'telephone', 'car', 'towel'] as const;
const defector = letter('war_defector', {
  formula: new Plea('man'), stamp: WAR, art: (s) => ({ breakfast: 'table', telephone: 'telephone', car: 'car' } as Record<string, string>)[String(s.x.how)] ?? 'alley', domain: 'war',
  cast: { war: given(), man: somebody(), how: new Round('over', { ...Object.fromEntries(HOW.map((k) => [k, () => true])), towel: (c: Ctx, x: Cast) => P(c.w, Number(x.man))?.sex === 'm' && c.w.people[c.w.player.charId].sex === 'm' }) },
  title: ['A {man.man} from the other side', '{man.full} would like to come over', 'One of theirs'],
  words: [
    ['how:door', `{man.full} of {wrthem} came to the back door at the kitchen end, by the garbage, with {man.his} hat in {man.his} hands and a bruise going yellow under one eye. {man.He} wants to come over. {man.He} says {man.he} knows where their capos are sleeping.`],
    ['how:breakfast', `{man.full} of {wrthem} sat down across from you at breakfast, and put both hands flat on the table so that you could count them. {man.He} hasn't been paid in six weeks. For a chair at your table {man.he}'d tell you which beds their capos are in. {man.He} asked if you were going to finish the toast.`],
    ['how:telephone', `The telephone rang at two in the morning, and {man.full} of {wrthem} said {man.his} own name, which nobody does. {man.He}'s four streets off, with everything that {man.he} owns in a paper bag. {man.He} wants to work for you, and {man.he}'ll bring you the addresses that their capos sleep at. {man.He}'s very cold, {man.he} says.`],
    ['how:car', `There was somebody on the floor in the back of your car, under the rug, and it was {man.full} of {wrthem}. {man.He}'d been there since four. {man.He} had every chance to do you harm, {man.he} says, and would like it remembered. {man.He} can tell you where their capos are hiding, if you'll have {man.him}.`],
    ['how:towel', `{man.full} of {wrthem} had the next chair to yours at the barber's on Thursday, and didn't say a word until the hot towel was over {man.his} face. Then {man.he} said through the towel that {man.he}'d like to come across, and that {man.he} knew where every one of their capos was sleeping. The barber has gone deaf.`],
  ],
  gone: NOBODY,
  answers: {
    take: {
      is: 'help', say: `"Take {man.him}, and {man.his} addresses."`, hint: 'You learn where their leaders hide. A man who sells once can sell twice.',
      does: [(s: Stage) => {
        const { w } = s, q = war(s)!, m = s.p('man')!;
        const hidden = members(w, them(s)!).filter((y) => isHiding(w, y) && !(q.found ?? []).includes(y.id));
        for (const y of hidden.slice(0, 2)) (q.found ??= []).push(y.id);
        w.metrics.found += Math.min(2, hidden.length);
        enlist(s.c, outfitOf(w)!, m, s.you);
        s.x.found = hidden.length;
      }, new Owes('man', 'came_over', 20)],
      goes: taken,
    },
    kill: {
      is: 'refuse', say: `"A man who sells once sells twice."`, hint: '{man.He} does not live to see the morning. The street will know what you do to turncoats.',
      does: [(s: Stage) => {
        const { w } = s, p = s.you, m = s.p('man')!;
        const shooter = members(w, outfitOf(w)!).filter((y) => lowly(y.rank) && !isInside(w, y) && y.id !== p.id)[0] ?? p;
        murder(s.c, shooter, m, { reason: 'a turncoat', place: 'in an alley' }); recordLoss(w, war(s)!.id, m);
      }, new Name('menace', 4)],
      // (one way, so that what it does is done before anybody is asked what he remembers: the dead remember nothing)
      goes: [{
        ends: [
          '{man} did not leave the alley. Somebody put a newspaper over {man.his} face, out of politeness. On both sides of the war, men who had been thinking about it stopped thinking about it.',
          '{man} was walked round by the alley, to be shown the way in. Two others had been thinking of coming over. They\'ve both been to see their mothers instead.',
          'They let {man} finish {man.his} coffee. Then they took {man.him} out by the alley, and the cup was washed, and put back with the others.',
        ],
      }],
    },
    back: {
      is: 'refuse', say: `"Send {man.him} back with a message."`, hint: '{man.His} own people will deal with {man.him}. They will know you sent {man.him} back.',
      does: [(s: Stage) => { const e = them(s)!, o = outfitOf(s.w)!; (e.grudges ??= {})[o.id] = Math.max(0, (e.grudges[o.id] ?? 0) - 8); }, new Name('honour', 3), new Shame('man', 'sent_back', 16)],
      ends: [
        'You sent {man.him} back. {wrthem} will know you could have kept {man.him}, and did not.',
        'You had {man.him} driven home and let out under a street lamp, in front of their own club. There were faces at the window. {man.He} stood there with {man.his} hat on, and nobody opened the door.',
        '{man} asked for one night. You gave {man.him} the fare. {wrthem} have sent word that it was correct of you. They didn\'t say how {man.he} was.',
      ],
    },
  },
  auto: 'take',
  choice: () => 'take',
}, { moot: (s) => (over(s) || !them(s) ? NOBODY : undefined) });

// ---------------------------------------------------------------- the message

/** Has each of them buried somebody? */
const bothLost = ({ w }: Ctx, x: Cast) => { const q = warOf(w, x); return !!q && q.losses.a > 0 && q.losses.b > 0; };
const feeler = letter('war_feeler', {
  formula: EVENT, stamp: WAR, art: (s) => ({ priest: 'church', undertaker: 'door', cook: 'table' } as Record<string, string>)[String(s.x.by)] ?? 'envelope', domain: 'war',
  cast: {
    war: given(), priest: new Office(['priest'], { sex: 'm', optional: true }), eb: new Fixed((w, x) => { const e = enemy(w, x); return e && P(w, e.boss) ? e.boss : undefined; }, true),
    by: new Round('message', { priest: () => true, undertaker: bothLost, lawyer: () => true, cook: () => true }),
  },
  title: [['by:priest', 'A message through a priest'], ['by:undertaker', 'The undertaker calls'], ['by:lawyer', 'A lawyer, about a will'], ['by:cook', 'A box of pastries'], 'A message from the other side'],
  words: [
    ['by:priest', `[priest? Father {priest.last}|A priest] of {wrparish} came to your house with his hat in his hands, and took off his overcoat, and was very hard to throw out. [eb? {eb.full}|The other side] would sit down, at a neutral table, if you would. {wrtoll} The priest says he will pray for both of you either way, and that it will be a long prayer, and that he is not paid by the hour.`],
    ['by:undertaker', `The undertaker called in his good hat, and sat on the edge of the chair. He's had customers from both sides this year, he said, and he'd like it understood that he isn't complaining. [eb? {eb.full}|The other side] would talk about it, at somebody else's table, if you would. {wrtoll} He had them written down.`],
    ['by:lawyer', `A lawyer came about a will. When the door was shut he said that there wasn't any will, that [eb? {eb.full}|the other side] was ready to meet you, wherever you liked, and that he had never said so. {wrtoll} He charges by the quarter of an hour, and he looked at his watch when he'd finished.`],
    ['by:cook', `The man who owns the one restaurant where both sides still eat came to the kitchen door with a box of pastries, and there was a message under the pastries. [eb? {eb.full}|The other side] will come to his back room if you will. The wine's on the house. {wrtoll} He hasn't had a table of eight since it started, he said, and he sat down on your step.`],
  ],
  answers: {
    hear: {
      say: `"Tell him we will hear them."`, hint: 'A sit-down now. Terms depend on who is winning.', does: [tell((s) => sitDown(s.c, war(s)!))],
      ends: [
        'They sat down. The terms: {wrsaid}.',
        'It took an hour and a quarter, over coffee that nobody trusted. The terms: {wrsaid}.',
        'Nobody would take the chair with its back to the door, so they moved the table. The terms: {wrsaid}.',
        'Each of you asked after the other\'s family first, and it was a while before anybody remembered what they\'d come for. The terms: {wrsaid}.',
      ],
    },
    wait: {
      say: `"Tell him we are not finished."`, hint: 'The war goes on.',
      ends: [
        ['by:priest', 'You told the priest to pray harder, and gave him a cigar for the walk.'],
        ['by:undertaker', 'The undertaker said that he quite understood, and that there was no hurry at his end. He left a card.'],
        ['by:lawyer', 'The lawyer put his hat on. He\'d tell them that you were considering it, he said, since that was what he\'d been going to tell them in any case.'],
        ['by:cook', 'You kept the pastries. He went off down the street like a man with two waiters to let go.'],
      ],
    },
    insult: {
      say: [['by:priest', `"Send the priest home with nothing."`], `"Show him the door."`], hint: 'They will take it as the answer it is.',
      goes: [
        {
          when: (s) => !!them(s), does: [(s: Stage) => { const e = them(s)!, o = outfitOf(s.w)!; (e.grudges ??= {})[o.id] = (e.grudges[o.id] ?? 0) + 20; }],
          ends: [
            ['by:priest', 'The priest went home with nothing, and a headache. On the other side they understood it perfectly, and ordered more flowers.'],
            ['by:undertaker', 'You showed the undertaker the door. He looked it up and down, out of habit. They\'ve had your answer, on the other side, and somebody broke a plate.'],
            ['by:lawyer', 'Two of your men walked the lawyer to his car, and stood there until he\'d found his keys. He\'s sent both sides a bill.'],
            ['by:cook', 'He went back with the box under his arm and the string still round it. The other side looked at the string, and nobody needed it read to them.'],
          ],
        },
        { ends: 'You told him to pray harder, and gave him a cigar for the walk.' },
      ],
    },
  },
  auto: 'hear',
  choice: (s) => { const q = war(s), o = outfitOf(s.w); if (!q || !o) return 'hear'; const mine = q.a === o.id ? q.losses.a : q.losses.b, theirs = q.a === o.id ? q.losses.b : q.losses.a; return mine >= theirs ? 'hear' : 'wait'; },
}, { moot: (s) => (over(s) ? '' : undefined) });

// ---------------------------------------------------------------- the mattresses

/** Is there a mother for him to go home to? */
const mumAt = (s: Stage) => isAlive(P(s.w, s.p('shot')?.mother));
const restless = letter('war_restless', {
  formula: EVENT, stamp: 'THE MATTRESSES', art: 'door', domain: 'war',
  cast: { war: given(), mate: new OurSoldier(), shot: new Later() },
  title: ['The mattresses', 'The men upstairs', 'Over the laundry', 'One room, and all of them in it'],
  words: [
    `Nine weeks over the laundry. The place smells of soap and old socks. The men play cards for matchsticks, fight over the good chair, eat out of cans, and talk about their wives, whom they have never loved so much. [mate? {mate.full} put {mate.his} fist through a wall last night.|Somebody put his fist through a wall last night.] They want to go home, or they want to go out and shoot somebody, and they do not much care which.`,
    `It was about an egg. [mate? {mate.full} had {mate.his} hands round somebody's neck over it|Two of them had their hands round each other's necks over it] at seven this morning, in the rooms where the men have been living since they left their own beds. It's the smell, they say, and it's the snoring, and it's the one window. Everybody has said sorry about the egg. They'd like to be let out, by the door or with a gun.`,
    `Somebody's drawn up a list for the washing up, and it's caused more bad blood than {wrthem}. The men have been over the funeral parlour so long that they've stopped hearing the organ. [mate? {mate.full} asked if {mate.he} could be put out on a corner, where it's quieter.|One of them asked if he could be put out on a corner, where it's quieter.] They'll stay if you say so. They'd like you to say something else.`,
    `Every newspaper up there has been read, down to the ones that the shelves were lined with. The men know that a sofa was nine dollars in the spring. They shave twice a day, for something to do. [mate? {mate.full} has started a letter to {mate.his} mother, and it's got to page thirty.|One of them has started a letter to his mother, and it's got to page thirty.] Let them go home, they say, or let them go out and earn it.`,
  ],
  answers: {
    home: {
      say: `"Let them go home for Sunday dinner."`, hint: 'They will love you for it. Somebody may be waiting outside one of those houses.',
      does: [(s: Stage) => {
        const { w, rng } = s, o = outfitOf(w)!, p = meOf(w), q = war(s)!;
        o.mattresses = undefined;
        for (const m of members(w, o)) if (m.rank === 'soldier' && m.id !== p.id && rng.chance(0.3)) remember(w, m.id, p.id, { kind: 'esteem', act: 'listened', w: 6 });
        const e = them(s);
        if (!e || !rng.chance(0.25)) return;
        const ours = members(w, o).filter((m) => m.rank === 'soldier' && !isInside(w, m) && m.id !== p.id), theirs = members(w, e).filter((m) => m.rank === 'soldier' && !isInside(w, m));
        if (!ours.length || !theirs.length) return;
        const v = rng.pick(ours); s.x.shot = v.id; murder(s.c, rng.pick(theirs), v, { reason: 'the war', place: speak(s, mumAt(s) ? 'outside {shot.his} mother\'s house' : 'outside {shot.his} own front door') }); recordLoss(w, q.id, v);
      }],
      goes: [
        {
          when: (s) => s.x.shot !== undefined,
          ends: [
            [mumAt, `They went home. {shot.full} was shot on {shot.his} mother's front steps with a plate of food in {shot.his} hands.`],
            [mumAt, `They went home. {shot.full} was late for it, and was running, and was shot eleven feet from {shot.his} mother's door. The place was laid. She hasn't let anybody move it.`],
            [(s) => !mumAt(s), `They went home. {shot.full} was shot on {shot.his} own front steps, with the key out. {shot.He} had just wiped {shot.his} feet.`],
            [(s) => !mumAt(s), `They went home. {shot.full} stopped at {shot.his} own gate to talk to a cat, and somebody in a parked car put down his window.`],
          ],
        },
        {
          ends: [
            'They went home, and came back on Monday fat, rested, and ready, and one of the men had a new tie from his sister.',
            'They went home. By eight on Monday every one of them was back, shaved, with a covered dish. There were nineteen covered dishes, and one fork.',
            'They went home, and nothing happened to any of them, if you don\'t count one engagement.',
          ],
        },
      ],
    },
    keep: {
      say: `"Nobody leaves."`, hint: 'Safe, expensive, and the men will remember who kept them there.',
      does: [(s: Stage) => { const o = outfitOf(s.w)!; for (const m of members(s.w, o)) if (m.rank === 'soldier' && m.id !== s.you.id && s.rng.chance(0.2)) remember(s.w, m.id, s.you.id, { kind: 'slight', act: 'kept_waiting', w: 5 }); o.cash -= 500; }],
      ends: [
        'Nobody left. The good chair went out the window on Thursday, followed by the other one, and by Friday somebody was frying eggs on the iron.',
        'Nobody left. They took it very quietly. On Friday you found that somebody had sewn up both sleeves of your overcoat.',
        'Nobody left. They\'ve made a set of chessmen out of bread, and somebody has eaten the white queen, and there\'s to be an inquiry.',
      ],
    },
    work: { say: `"Give them work. Tonight."`, hint: 'Go after their men. The mattresses end.', does: [tell((s) => setPosture(s.c, war(s)!, outfitOf(s.w)!, 'hit'))], ends: FOUGHT.hit },
  },
  auto: 'keep',
  choice: () => 'keep',
}, { moot: (s) => (over(s) ? '' : undefined) });

export const FIGHTING_CARDS = [theWar, ambush, chance, defector, feeler, restless];
