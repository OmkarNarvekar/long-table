# Writing a letter as a card

Every letter is a card, in one of three classes, and `npm run check:letters` fails on one that isn't. A card that is *written down* is the usual one. A *told* card has its answers written down, but its title and words are put together as it is read ("Told cards"). A *live* card's answers are whatever its mechanic has going on at that minute ("Live cards"). Take the first that will do. Read this, then the examples. The examples are `src/sim/cards/street/shops.ts` (`merchant_loan`, `boys`), `src/sim/cards/table/partners.ts` and `src/sim/cards/family/house.ts` (`brother_debt`, `anniversary`). "A letter as a card" in `docs/HANDOFF.md` has the short version of the rules.

## Once it is in the game

- Its name (`st_<key>`, or its own), the keys of its answers and the names of its parts are in people's saves. Don't change them.
- `every` (months before it comes round again) and `weight` (against the others) are for the ones that are told when there is room. `waits` is the most days it can be held for a quiet morning, and `waits: null` is news, told at once.
- `mood` (`light`, `warm`, `plain`, `tense`, `dark`) and `size` (0.1 is a joke at the table, 0.3 an ordinary favour, 0.5 something people will remember, 0.9 somebody could die) are what the Director goes by when it chooses.
- The words are British, short and plain, with no em or en dashes (`docs/VOICE.md`), and true of everybody who can read them.

## The card

```ts
const scene = scenes({ stamp: 'THE STREET', art: 'street' });      // told when there is room: has `every` and `weight`
const letter = brought({ stamp: 'THE FAMILY', art: 'table' });      // raised by name when something happens: has neither
```

- `formula` (`cards/formula.ts`). What kind of story it is: `Plea`, `Against`, `Loan`, `Quarrel`, `Caught`, `Order`, `Offer`, `Kindness`, `Pair`, `Summons`, `Reckoning`, or `EVENT` for something that is nobody's favour and nobody's fault. Each answer then says which way it goes: `is: 'help'`. The formula adds what is remembered; if the card remembers something for the same person in its own `does`, the card wins. If the letter really is none of these, use `EVENT`; don't bend it. A kind of story that isn't there is a new class.
- `cast`: the parts, filled in order. A later one can look at the earlier ones (`also: (q, c, x) => ...`). People: `cards/people.ts` (`Mates`, `Over`, `Rival`, `Neighbour`, `Office`, `Cellmate`, `OurPlace`, `MinderOf`), `cards/family/kin.ts` (`Child`, `Spouse`, `Sibling`, `MateOf`...), `Close` (`directors/close.ts`) for anybody who matters because he is close to somebody. Others: `ReasonPart` (one of several words: a cause, a variant), `SumPart`/`costs`/`costsAbout`/`askedFor`, `NotePart` (worked out once and kept), `Later` (somebody the answer finds).
- **A name is a real person.** Everybody with a name has a part, and is alive and in the city. Whoever has no name is only passing through. A relative who is talked about ("her son", "his brother") gets a `Close` part and is called `{asker}'s {kin.kin} {kin}`, unless the sentence is true whoever he is and the player could have no use for him. Never make up a name with the dice.
- `optional: true` when the letter can do without. Then every line that uses it asks first: `[mate? {mate} cried.|Nobody cried.]`, or `['mate', 'a whole line']`, or `if: 'mate'` on the answer. In a letter that is raised by other code, a person it may leave out is optional too.
- `needs`: facts about the player (`directors/outfitfacts.ts`, `familyfacts.ts`, `cards/words.ts`), such as `'men who answer to him'`. A single answer uses `if:`.
- Gaps: `{who}` first name, `{who.name}` first and last, `{who.full}` with the nickname, `{who.he}` `{who.him}` `{who.his}` (capital for the start of a sentence), `{who.man}` `{who.boy}` `{who.father}` `{who.wife}` `{who.kin}`, `{shop}` `{shop.street}` `{shop.kind}`, `{cost}` `{cost/5}`, `{you.father}`. Words for everybody: `{street}` `{hood}` `{parish}` `{lads}` (your men, or the men from the club) `{gran}` `{year}` `{outfit}` (`cards/words.ts`).
- In brackets only a part, `part:value`, or a fact can be asked, with `!` for not. For anything else use a `NotePart` or a `ReasonPart` and ask `[why:priest? ...|...]`. Brackets can't be put inside brackets.
- `answers.x.goes` is the list of ways it can turn out, first match wins, the last must be certain (no `when`, no `odds`). `odds` is a number or `(s) => number`. What the answer does whichever way it goes is in the answer's own `does`.
- `does`: `cards/results.ts` (`Owes` `Bond` `Esteem` `Slight` `Wound` `Dread` `Shame` `Gain` `Pay` `Standing` `Rises` `Name` `Health` `Block` `HoodHeat` `Heat` `OutfitHeat` `Marker` `Works` `Secret` `Written`). Anything odd is `(s) => ...` with `s.p('who')`, `s.n('cost')`, `s.you`, `s.w`, `s.c`, `s.rng`. A memory's `act` needs a line in `text.ts`.
- `cost` closes an answer to somebody who can't pay and takes the money when it is chosen. If it should only be taken on success, leave `cost` off and use `if` and `Pay`.
- `{who}` and words are given a capital at the start of a sentence by themselves.
- A part that may be the same man as another (`Over('above')` and `Over('boss')`) is fine: `Over` allows it. The dead need their own part (`Departed` in `cards/table/kit.ts` and `cards/family/kin.ts`).
- `domain` and `choice` say who answers it, and how, when the player has handed that side of the business over.
- A letter that is brought gets whoever the caller names. Make every part that the caller always gives plain, and with the least it asks of him (`age: [0, 120]`, `anywhere: true`), or the letter is lost. What has to be worked out once and kept is a part (`Later`, `NotePart`).
- `auto` is what the autopilot answers. Without it, that is the last answer that is open, so put the careful one last. A letter that a player will see often has several titles: `title` can be a list.
- `asWritten(formula)` is for a letter whose mechanic already remembers what was done: it keeps the formula's ways of answering and adds no memories of its own.
- An answer's odd points are said on the answer: `shut: (s) => why` keeps it on the page and closed, with the reason, and `booked` is the line in the ledger for its `cost`. When how it ended can only be told once it is done, the way it goes has `tells: (s) => string` in place of `ends`.
- The card's odd points are said on the card: `settled: (s) => ({ said })` when it may be over before he answers, `dated: false` for one with no date in front, and `art` can be a function of the stage.
- For a letter with one odd step, extend `SceneCard` in your file and override that step (`answers(s)`, `title`, `text`, `decide`).

## Not saying it twice

A letter that can come more than once needs more than one way of being told, and so do its endings. `npm run check:repeats` (20 seconds) plays six lives of the second edition and fails when more than 3 letters in 100, or 8 endings in 100, come back in words he had read in the two years before, or when one kind keeps doing it. `npx tsx src/headless/repeats.ts <seed> <years> <path> show:<kind>` prints every letter of a kind, with what he had read before in ‹brackets›.

- **Words and endings.** Give `words` and `ends` a list, with a condition on any line that is only sometimes true. The card takes the one he has waited longest for (`anew`, `src/sim/again.ts`), and remembers a line by what it says, so lines can be added or moved.
- **Anything else that is said** uses `anew(c, key, list)`. If the names are already in the lines, every one looks new: choose by its place instead (`another` in `src/sim/v2/kit.ts`).
- **A turn of a thread** uses `vary(t, salt, list)` (`threads/kit.ts`), which goes round the list each time a turn of that kind comes to him.
- **How it is brought** can be a part of its own, when what comes afterwards depends on it: `peace_offered` (`cards/blood/quarrels.ts`) has a list of bearers, each with the words, when it can be so and who carries the answer back.
- **Rest it.** Something that has just been asked should not be asked again next month by somebody else. `rested` and `rest` (`src/sim/v2/kit.ts`) keep the day that a kind was last brought. A letter with six tellings and a year between them is better than one with thirty that comes monthly.
- **Say what has changed.** The best second letter is not the first one in other words. It says what has happened since.

## Told cards

`cards/told.ts`. `new Told(id, { ...a card, title, words })`, where `title` and `words` are functions of the stage. `faces` says what an answer reads when its label has to be worked out too. Use one when the words go by more than a bracket can ask: a list of who came, the state of a war. Everything else about it, the endings included, is written down as on any card.

## Live cards

`cards/live.ts`. Use one only when nobody could write the answers down beforehand: a list of whoever is in the running, whatever can be done in the yard today. An answer that is sometimes there (`if:`), sometimes shut, or costs a sum that has to be worked out is still an ordinary card's.

- Each mechanic has a class of its own that extends `Live<M>`, and says in one place what all of its letters are about (`matter`: the prison he is running, the raid that is coming; undefined when it is over), how they look (`stamp`, `art`), how long they wait, and what is said when it is over (`over`). `pen/inside.ts` is the example, with its letters in `pen/index.ts`.
- A letter then has `title`, `words`, `choices` and `chosen`, each given the stage and the matter. It never has to ask whether the matter is still there.
- What several of a mechanic's letters do the same way (the envelopes of an evening, "leave it to him") is a method of the class.
- People still go in `cast`, by the keys that the caller uses, so that a letter about somebody who has died isn't told.
- `Notice` is news: something to read, and one answer.

## The second edition

Its letters are in `src/sim/v2/letters/`, a file for each mechanic and a line in `index.ts`. `letters/kit.ts` is the one kit for all of them: the parts (`him`, `them`, `named`, `Found`, `FoundOutfit`, `Maybe`, `note`, `sum`), the results (`Talk`, `Noise`, `Money`, `Invited`, `Story`, `Nerve`) and the words (`{v2lead}`, `{oldfriend}`) that only it has. If two mechanics need the same thing, it goes in there. `letters/small.ts` is the example. Samples go in `src/headless/brought/v2<mechanic>.ts`, and the check is `npx tsx src/headless/cards.ts 4242 8 v2_a,v2_b v2`.

## Where things go

- A folder for each subject in `src/sim/cards/`, with its list in `index.ts`, and its own words, parts, facts and results in `kit.ts`. `directors/subjects.ts` hires the subjects.
- A card that is brought (`raise`) needs a sample for the check: `src/headless/brought/<subject>.ts`, `export const BROUGHT = { name: (c, p, n) => cast | undefined }`, giving what the real caller gives. `p` is the player it is being told to and `n` counts up.

## Checks

- `npx tsc -p .` and `npx tsx src/headless/cards.ts 4242 8 st_a,st_b` for your own (names, or the starts of names, with commas). It is about a minute. Every FAIL is a fault in the card. "Never found anybody to happen to" means the cast is too narrow, unless it needs something rare. Lines under "not read this time" are worth a look.
- `npm run check:repeats` if it can come more than once.
- `npm run check:letters` once at the end, in the background.
