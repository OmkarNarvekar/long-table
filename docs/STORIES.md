# Set stories, and nights played by the hour

How to write a story beforehand for the second edition, so that it's told to the right player, with people who really live in his city, and is still true twenty years later. Words and voice: `docs/VOICE.md`. The rest of the second edition: `docs/V2.md`.

The model to copy is **The last tram**: the story in `src/sim/v2/scenes/data/small/tram.ts`, the night in `src/sim/v2/vigils/data/tram.ts`, the drawing in `src/ui/v2/vigils/sets/tram.tsx`. For long stories, read `src/sim/v2/scenes/data/barrels.ts` and `coldcase.ts`.

## 1. What a good one is

- **A real decision, with nobody stupid in it.** The person across the table wants something reasonable and has a reason that's already true. If an answer is plainly the right one, the scene isn't finished.
- **Skill buys a harder question.** A careful player isn't asked to clean up a mess that he'd never have made. He goes in by another door (`doors`), to something bigger: they want him, or they're afraid of him. Say what earned it: somebody mentions the thing that he did.
- **No is an answer**, and something comes of it. So is waiting, and so is sending somebody else.
- **Every way out costs a person something**, and usually not the person who chose. Money is the cheapest price there is. Use it least.
- **What makes it that kind of story:** a favour is paid back in a way that nobody expected. People come because the law let them down. The enemy is reasonable. The friend who arranges the meeting is the one to watch. The more powerful somebody is, the quieter they are. You did it for your children, and one of them is good at it.
- **It leaves something behind**: a person who works somewhere else now, a grave, an enemy, a door that will open in twenty years, a law, a memory with a line of its own. Six months on, the player should meet it in the ordinary game without being told.
- **It's funny**, drily, about once a paragraph, and nobody in it knows that they're being funny.
- **Nobody is made up in passing.** If a sentence has a sister in it, there's a sister, and she's found by a part.
- **Surprise by what was already there.** The turn has to be something that the player could have seen. Put it in the first chapter, in plain sight, in a sentence that seems to be about something else.
- **Never tell him what he felt, or what it meant.** Stop one line before the moral.

## 2. A story

One file in `src/sim/v2/scenes/data/`, one object, on a shelf in `scenes/shelves.ts`. It must not import another story.

```ts
export const SOUP = new Story('v2_soup', {
  name: 'The soup kitchen', about: 'One line for the Back Room.',      // the player never sees either
  years: [1931, 1938], rests: 60, weight: 1, first: 'offer',            // rests: years before it can come again. small: true for a scene or two
  needs: ['an outfit'],                                                  // facts about the player; the list is below
  cast: { widow: new PersonPart({ ... }), ... },                        // who it can't begin without (unless a part is optional)
  later: { cousin: new Later(), bill: sum(120), day: new NotePart(...) },  // who comes in afterwards, sums, notes
  doors: { after: (s) => (said('offer:yes')(s) ? 'thanks' : '') },      // settles which chapter it is, on the day. '' ends the story
  deeds: { rot: (s) => { ... } },                                       // happens by itself, on its day (`new Deed('rot', 30)`)
  chapters: {
    offer: {
      stamp: 'THE CHURCH HALL', art: 'church', mood: 'warm', size: 0.5,  // art: street car church table bar paper door vault telephone stage court bars fire piers envelope crane
      with: ['widow'], broken: 'nobody',                                 // who has to be alive and about, and what is told if they aren't
      meets: ['cousin'], brings: (c) => ({ cousin: arrival(c, {...}) }), // parts that are filled when this is told
      opens: [new Heat(2)],                                              // what has happened by the time that he reads it
      title: 'Forty for lunch',
      words: `...`,                                                      // or [[when, `...`], [when, `...`], `...`]: the first that is so, or else the last
      answers: {
        yes: { say: `...`, hint: `...`, if: 'children', shut: (s) => (busy(s) ? 'Not before Friday.' : undefined), cost: 'bill', booked: 'soup, for forty',
          does: [new Bond('widow', 'v2_soup_forty', 18), new Then('after', [40, 80])], ends: `...` },
        ask: { say: `...`, hint: `...`, goes: [                          // tried in order. The last has neither `when` nor `odds`
          { when: 'widow_knows:yes', does: [...], ends: `...` },
          { odds: by('presence', 0.3), does: [...], ends: `...` },
          { does: [...], ends: `...` } ] },
      },
    },
  },
  memories: { v2_soup_forty: '{who} fed {your} children in {yr}, and stood in the line with them.' },
  after: (s, ending) => (said('offer:yes')(s) ? 'In the winter of the soup kitchen {you} fed forty a day, and never said where the beans came from.' : undefined),
  arranges: (c) => { ... },                                              // for the Back Room and the check: makes it possible to begin it here
});
```

- **An answer without a `Then`, an `On` or a door is the end of the story.** `Then(chapter, [from, to])` is days. `On(chapter, 1957, 9, 14)` is the 14th of October 1957 (months are counted from 0), or some weeks from now if that has gone by.
- **`after`** is how it would be told years later, in one sentence in the past tense, by how it went. The memoir, the cameras and the last table use it, and it goes into the family's history (the Chronicle page) on the day that the story ends. {you} is his name. Leave out what he'd have kept to himself, or give nothing.
- **The story owns its chapters.** Months of ordinary life go by between two of them, and anybody can die, marry, go to prison or change sides. Ask what is so on the day (`if`, `[wife? ...]`, `with` and `broken`, a door), and never assume.
- **Between 5 and 12 chapters**, of which one player sees 4 to 7. Every chapter should be somewhere else, and at another time of day.
- **Titles** are a thing or a remark ("Six pears", "Somebody has washed up a cup"), never a summary.
- **Letters:** 60 to 130 words of story, answers of 3 to 12 words, hints of up to 25 words that say what it might cost or what it goes by, endings of 25 to 70 words with something that you can see in them. Two to five answers. If a story could be told twice in a century, give the first chapter two or three openings.

### Who's in it

Parts are asked for in order, and each can look at the ones before it: `also: (p, { w }, so) => ...`. The office takes somebody the player knows, if it can, and then his own streets.

- `PersonPart({ sex, life, age: [a, b], roles: ['baker'], also, better, optional, anywhere, once })`. `life: false` is an honest person. Roles are the keys of `ROLES` in `src/sim/data/places.ts`, and no others: homemaker shopkeeper baker dockworker patrolman sergeant detective captain reporter editor priest bishop lawyer wardheeler clerk seamstress teacher student child retired official judge prosecutor politician unionman warden guard agent bondsman landlord idle accountant, and in the life runner enforcer earner bookmaker fixer boss. A doctor, a tailor or a nurse is an `arrival`, or a clerk or a shopkeeper whom the words describe.
- `Close([RING.children, RING.nephews, RING.friends], { to: 'widow', age, sex, optional, never: [outranks, atOdds, kinTo('x')] })`: the nearest real one to the player, or to that part. The rings: mate parents children grandchildren siblings siblingsMates childrensMates matesParents matesSiblings matesNephews nephews uncles grandparents cousins men friends mates. {man.kin} says what they are to each other.
- `Later()`: nobody yet. The answer or `brings` finds them. `DeadPart(who, { optional, better })`: somebody who's dead. `PlacePart`, `OutfitPart`, `ThingPart`, `ReasonPart({ debt: (c, so) => 1, love: ... })` (one of several truths: the story's secret), `SumPart`, `sum(120)`, `NotePart((c, so) => 'yes')`.
- `Again('v2_ship', 'pilot', new PersonPart(...))`: whoever had that part in another story that he has lived through, or else somebody new. `knownFrom('v2_ship', 'pilot', 'here')` is a note, 'yes' if it's the same person: `[knew:yes? You last saw {him} in a lifeboat.|]`. `Contact()`: whoever comes from the Annex, if anybody does.
- `arrival(c, { role, heritage, ages: [30, 40], sex, hood })` makes a new person in the city and gives the id. Only for people who have really just come: from another city, off a boat, from an office downtown. Otherwise cast somebody.
- **Ask of every part:** could they, why would they (and is it already true in this city), who is the closest person it could be, does it make sense beside the others, and is it true from now on.

Facts for `needs`, `if` and brackets: `in the life`, `an outfit`, `a capo over him`, `a boss over him`, `an underboss`, `a consigliere`, `soldiers`, `capos under him`, `men who answer to him`, `people of his own`, `a child`, `one child`, `a son`, `a nephew`, `a father living`, `a father buried`, `a mother living`, `somebody at home`, `catholic`, `over twenty-five`, `a man`. A story that uses one imports `'../../../cards/family/card'`. `!` turns one round. The name of a part is true when there's somebody in it who's alive.

### The words

- `{widow}` is the first name. Also `.name .first .last .he .He .him .his .His .theirs .self .man .boy .son .father .brother .wife .spouse .kin .age .role .hood .outfit`. Also `{you.name}`, `{you.first}`, `{cost}`, `{cost/5}`, `{shop.street}`, `{them.boss}`, `{clergy}`, `{service}`, `{church}`, `{portrait}` and what `addWords` teaches.
- **Never type he or she for anybody who could be either**, the player included. {widow.He} starts a sentence.
- **A list of lines is an if and an else**, for titles, words, answers, hints and endings alike: the first line that has a condition and is so, and if none is, the one without a condition (or one of them, if there are several).
- `[wife? {wife} cried.|Nobody cried.]`: the first when it's so. `[how:asked,knew? ...]` is one of these. They can't be put inside one another. If there are more than two on a page, write two versions of the page.
- A year is never typed. Prices are sums from a part, or left out: money in 1931 isn't money in 1975. `era(w, 200)` is 200 dollars of 1920. `sum(120)` is that much for somebody in his place, and never more than he could find.
- Real brands, people, gangs, films and songs: none. The city is New Harrow. Its papers are the Evening Clarion, the Herald, the Courier and the Evening Ledger. What really happened may be there, as people of the time would have said it: the Repeal, the war, the stamps, the lights going out.

### What an answer does

From `cards/results.ts`: `Bond Esteem Owes Dread Slight Wound Shame (who, act, weight, of = 'you')` (somebody remembers it: 6 is a kindness, 15 is a thing to tell, 30 is for life. A new `act` needs its line in `memories`), `Gain Pay Standing Rises Name('honour'|'menace'|'generosity'|'cunning', n) Health Learns(who, skill, by) Heat HoodHeat OutfitHeat Block(respect, fear) Marker(who, 'small'|'large'|'life', what) Works(who, role) Secret Written(line, about, { weight, public })`, and `both('a', 'b')` for two people.
From `scenes/results.ts`: `Earns(sum, times, line) Talk(presence, word) Noise('jobs'|'rackets', n) Forgotten(share kept) Dies(who, how, by, { place }) Jailed(who, years, crime) Joins(who)`, and `marks(s, p, trait, why)`.
From `scenes/kit.ts`: `Then On Deed Marks(key, value) Says(word, about)`. `Says` calls something out, and a story never names who hears it. `new Says('noticed', () => ({ how: 'knew' }))` is how the Annex hears of him: `knew` when he was too good, `asked` when he was careful, `caught`.
Anything else is a function: `(s) => { ... }`, with `s.w`, `s.c`, `s.you`, `s.p('widow')`, `s.n('bill')`, `s.x.word`, `s.rng`.

**Wounds and shame move the whole city.** A wound of 25 can start a beating, 45 a murder, and a feud after that. Give one only where you'd want that. Two people of the story who quarrel do it with a `Slight`, or `scuffle` (`threads/rivalry.ts`).

What the engine will do for you: `die(c, p, cause, killer?)` and `wedding(c, a, b)` (life.ts), `jail` and `releaseFromPrison(c, p, 'parole'|'pardon'|'dropped'...)` (prison.ts), `murder beating slap befriend reconcile doFavour startAffair revealSecret warn` (acts.ts), `declareWar(c, a, b, cause)` (ops.ts), `enlist makeMan stepAside foundOutfit liveOutfits` (family.ts), `leaveLife askedOf capoOf bossOf crew civilians` (scenekit.ts), `claimVenue releaseVenue venuesOf moveSentiment` (street.ts), `addHeat addOutfitHeat openCase daSeat` (law.ts), `seatsOf` (seats.ts: judges, the DA, councillors, the mayor), `makeThing befell destroy` (things.ts: a paper or an object that stays in the game), `startFeud` (v2/mywars.ts), `pledge` (v2/town/promises.ts), `addPay` (v2/openly.ts), `closeKin feel hatred loyalty kinWord tieWord gainTrait remember` (world.ts), `era pay known noise mine orgOf free` (v2/kit.ts). Look at how something else calls it before you do.

## 3. A night by the hour

A vigil (nobody ever sees that word) is a night, an afternoon or ten months that's played step by step while the clock of the game stands still. The engine is `src/sim/v2/vigils/kit.ts`, and each one is an object in `vigils/data/`. A story puts it on with `new Opens(NIGHT)`, and reads how it went in a door: `s.x.tram`, `said('tram:soup')`, `[tram:soup? ...]`.

What there is: a strip (`clock`: hours, courses, stops, days), one to three `gauges`, `things` that he has in his hands, `beats`, a `hub` for when nothing is happening, and `ends`.

- **A beat** is words and answers, as in a chapter. `at: 3` or `at: [1, 4]` makes it come by itself at that step, `if` says when it can, `now` puts it before anything else that's due, `again` lets it come more than once. Everything else is reached with `To('beat')`. `says: { who, t }` is a line that somebody speaks, and `who` and `mood` are the face that's in front of him.
- **The hub** is where he comes back to. It must never read the same twice running: two or three texts for each state that it can be in, and answers that go away once they've been used (`once: true`).
- **An answer** is a card's, and also: `needs` a thing, `of` somebody (then {one} is that person), `once`, `hard` with `sure` for what hurts somebody, `spot` in the drawing, `noise`. If it has `odds`, the chance is shown in words, with `why` as the helper that says what it goes by. If the chance would tell him something that he hasn't found out, it's `blind`.
- **Results that only a vigil has:** `Passes(n) Moves('light', -10) To('beat') Ends('end') Gets Uses Notices(line, part) Logs(line) Tally(line) Keeps(key, value)`. In a function: `s.pass() s.add() s.gets() s.has() s.uses() s.note() s.mark() s.log() s.to() s.end() s.comes(id) s.leaves(id) s.seen('beat') s.seen('beat:answer') s.left s.at s.g('light')`.
- **`Tally`** is a line of "What came of it", on the last page. Two or three, about people.
- **`drawn`** is what the picture has to know. The player can read all of it, so it must never hold what he hasn't found out.
- **`sense`** plays it sensibly when it's left to somebody else. It must come to a decent end more often than not, and only use what the player could see.
- **`gives`** are the names that the story gets back. **`arranges`** makes it possible to open it alone.

What makes one good:
1. **One question holds it together**, and it can be said in a line: is it a gun or a letter? How many can you get out of that room before the fish?
2. **A gauge is a pressure and not a score.** He chooses between two of them, or between one of them and a person.
3. **He can work it out.** Three or four things to find, each true, each of which could be read in two ways alone. Together they say one thing. Never a guess at the end.
4. **The clock is a price.** Everything worth doing takes a step, and there are never enough. Aim at 8 to 16 decisions for a night, two of which he'll remember.
5. **It interrupts him**, with people. A third of the beats come by themselves, from whoever is really there.
6. **It shows that he's good.** Because of who his character is and what he did before, some answers are there that another player wouldn't have. Say so in the hint.
7. **Six to twelve ends**, and at most two of them are bad. An end isn't a grade: `word` is one or two words, very large, on the dark, and then a paragraph about what somebody did next.
8. **He can lose, and it's a story too.** Nobody dies because a die was thrown once. He saw it coming two answers earlier.

## 4. The drawing

`src/ui/v2/vigils/sets/<key>.tsx` exports a `Drawing`: a function of `{ v, d, met, people, spot }` that gives an SVG (or several, one behind the other), and has its own `<key>.css`.

- **It's where he's standing**, seen with his eyes, and it changes with what happens: the hour, the weather, the water in the boat, the candle, who has gone. Somebody should be able to tell from the picture alone how the night is going.
- `viewBox="0 0 900 700"`, class `vg-set`, `preserveAspectRatio="xMidYMax slice"` (or `xMidYMid`). The window can be 800 by 730 or a phone at 390 by 300, and it's cropped to fit, so what matters stays in the middle two thirds.
- Colours: only `var(--pic-...)`: black soot coal roof shadow line stone ash sand cloth white straw brick wood wood-2 gold lamp glow red hot green blue sky dusk. No hex, no gradient, no filter, no blur, no emoji. Flat shapes with an ink line, like a woodcut in an old newspaper. Light is a flat shape of `--pic-lamp` or `--pic-glow`.
- `met` is whoever is in front of him, very large. Put it between what's behind them and what's in front of them, once, or leave it out. `<Cut p={v.refs[id]} x y size />` is a small person inside the drawing. `<StSeats list={people} />` is the row of cards.
- `{...spot('door')}` on a `<g>` makes it something to press when there's an answer with `spot: 'door'`. It's never the only way to choose it.
- Move it a little: rain, a flame, water, somebody's hat. CSS animations of `transform`, `opacity` or `stroke-dashoffset`, slow, and few. They stop by themselves for people who have asked for that.
- Every class in the sheet begins with the vigil's own prefix. It must look right at both sizes, and by day and night if both can happen.
- Look at it: `KEEP=/tmp/x.json` in the check keeps some pages, and `node scripts/stand/shoot.mjs /tmp/x.json /tmp/shots` makes pictures of them at both sizes (`LIST=1` says which there are, `node scripts/stand/shoot.mjs /tmp/x.json /tmp/shots 3,7` only takes those).

Sounds for `noise`: page ask shut slam gavel heart crowd gasp fall horn bell phone siren shot glass match knock flash engine coin water. Tunes: hush rails sea heat room press court chase.

## 5. Checks

```
npx tsc -p .
YEARS=1935,1943 STORY=v2_soup READ=2 node scripts/quick.mjs src/headless/v2scenes.ts 4242 2 60       # a story: [seed] [cities] [lives in each]
VIGIL=tram YEARS=1935,1943 READ=2 node scripts/quick.mjs src/headless/v2vigils.ts 4242 2 60          # a night
STORY=v2_soup node scripts/quick.mjs src/headless/v2names.ts                                         # the names in it, without playing it (or VIGIL=tram, or neither for all)
node scripts/voice-lint.mjs --show --files <a.ts>,<b.ts>
```

`v2names.ts` (`npm run check:storynames`) takes a second and finds most of what goes wrong: a part, a mark, a chapter, a thing or a sound that doesn't exist. The other two print `NO` for whatever is wrong: a chapter or an answer that never turned up, a night that gets stuck, somebody who isn't there, a save that isn't plain, a slip in the text. `ONLY=0` and `ONLY=1` play one city each, so run them side by side. A city that isn't in /tmp yet takes one to four minutes to make, and is kept for a day.

What people have tripped over:
- Somebody in prison, abroad or in hiding isn't "about", so a chapter that has him in `with` waits, and then goes to `broken`. Whoever has gone into witness protection is dead, as far as the city knows.
- A chapter that jumps in time by years needs a `Then` or an `On` of years. A story that sleeps like that doesn't keep the others out.
- `at` in a night counts from 0. A page can't have more than 760 letters of `words`, or more than nine answers.
- An `arrival` lives in the city for good. If he goes home, he has to be sent (`p.away`), and somebody who knows his real people has to be somebody real.
- Two men in one scene, and "he" twice in a sentence: say which.
- A sentence that starts in one box and ends in another has to work for every answer that can come between them.
- A list of lines is an if and an else: the first that's true is said, and nothing after it. Brackets can't hold brackets, and a mark in one needs its value (`[bought:yes?...|]`). `run`, `me`, `you` and `wait` are the engine's own names.
- `Gain(sum, share)` and `Pay(sum, share)` divide by the share: 4 is a quarter, and 0.25 pays four times over. `Earns(sum, times, line)` multiplies.
- An answer counts as given before its own words are picked, so `!s.seen('beat:answer')` inside its `ends` is never true. A night's ending is said first, and then does what it does.
- The next chapter waits until the desk is clear, even with no days in its `Then`. A letter that says "the same day" can come weeks later: let the stamp say where, and not when.
- A date that has just gone by comes round again next year. Look at what `On` does on the day after.
- The casting office doesn't give a part to somebody who has the first name of somebody else in the story, or the player's, if there's anybody else. A name that a story makes up by itself has to be looked at there.
- Whoever read or heard something in one life hasn't in the next. A letter that says "you'll remember" has to ask whether he was there.
- Give every story an `after`: a true sentence about what he did, for each way that it can go. The old captain's memoir, the last table and the Committee are made of them.

Then read ten lives from end to end, as a player who has never heard of it. It's the only check that matters, and it always finds something.
