# Moving a letter to a card

For whoever moves letters from the old way (a `Story` in `src/sim/stories/`, an `EventSpec` anywhere) to cards. Read this, then the examples, then the old code. The examples are `src/sim/cards/street/shops.ts` (`merchant_loan`, `boys`), `src/sim/cards/table/partners.ts` and `src/sim/cards/family/house.ts` (`brother_debt`, `anniversary`). "A letter as a card" in `docs/HANDOFF.md` has the short version of the rules.

## What must not change

- The words. Keep every sentence, joke and detail, moving only names, he or she, and sums into gaps. Mend a sentence only when it isn't true of everybody who can read it (a "he" for somebody who may be a woman, a capo he may not have, a relative with no name). Don't add prose. Where you must write, British spelling, short plain sentences, no em or en dashes (`docs/VOICE.md`).
- The choices, the odds, the costs and what each does to the city (money, heat, standing, memories, favours, deaths). Every effect in the old `resolve` has to be in the card.
- The letter's name (`st_<key>`, or the spec's own name), the keys of its answers, and the names of the parts that other code passes in or reads (`raise(c, 'name', { who: id })`). Letters that are waiting in somebody's save use them.
- `every`, `weight`, `wait` (now `waits`; a letter without a wait is a crisis: `waits: null`), `stamp`, `art`.

## The card

```ts
const scene = scenes({ stamp: 'THE STREET', art: 'street' });      // told when there is room: has `every` and `weight`
const letter = brought({ stamp: 'THE FAMILY', art: 'table' });      // raised by name when something happens: has neither
```

- `formula` (`cards/formula.ts`). What kind of story it is: `Plea`, `Against`, `Loan`, `Quarrel`, `Caught`, `Order`, `Offer`, `Kindness`, `Pair`, or `EVENT` for something that is nobody's favour and nobody's fault. Each answer then says which way it goes: `is: 'help'`. The formula adds what is remembered; where the old code remembers something for the same person, write that in `does`, and yours wins. If an old answer left no memory and the formula would add one, that is wanted: somebody who asks and is refused should know it. If the letter really is none of these, use `EVENT`; don't bend it. If three or more of yours are a kind that isn't there, write a new class in your own `kit.ts` and say so in your report.
- `cast`: the parts, filled in order. A later one can look at the earlier ones (`also: (q, c, x) => ...`). People: `cards/people.ts` (`Mates`, `Over`, `Rival`, `Neighbour`, `Office`, `Cellmate`, `OurPlace`, `MinderOf`), `cards/family/kin.ts` (`Child`, `Spouse`, `Sibling`, `MateOf`...), `Close` (`directors/close.ts`) for anybody who matters because he is close to somebody. Others: `ReasonPart` (one of several words: a cause, a variant), `SumPart`/`costs`/`costsAbout`/`askedFor`, `NotePart` (worked out once and kept), `Later` (somebody the answer finds).
- **A name is a real person.** Everybody with a name has a part, and is alive and in the city. Whoever has no name is only passing through. A relative who is talked about ("her son", "his brother") gets a `Close` part and is called `{asker}'s {kin.kin} {kin}`, unless the sentence is true whoever he is and the player could have no use for him. Never make up a name with the dice.
- `optional: true` when the letter can do without. Then every line that uses it asks first: `[mate? {mate} cried.|Nobody cried.]`, or `['mate', 'a whole line']`, or `if: 'mate'` on the answer. In a letter that is raised by other code, a person it may leave out is optional too.
- `needs`: facts about the player (`directors/outfitfacts.ts`, `familyfacts.ts`, `cards/words.ts`), such as `'men who answer to him'`. A single answer uses `if:`.
- Gaps: `{who}` first name, `{who.name}` first and last, `{who.full}` with the nickname, `{who.he}` `{who.him}` `{who.his}` (capital for the start of a sentence), `{who.man}` `{who.boy}` `{who.father}` `{who.wife}` `{who.kin}`, `{shop}` `{shop.street}` `{shop.kind}`, `{cost}` `{cost/5}`, `{you.father}`. Words for everybody: `{street}` `{hood}` `{parish}` `{lads}` (your men, or the men from the club) `{gran}` `{year}` `{outfit}` (`cards/words.ts`).
- In brackets only a part, `part:value`, or a fact can be asked, with `!` for not. For anything else use a `NotePart` or a `ReasonPart` and ask `[why:priest? ...|...]`. Brackets can't be put inside brackets.
- `answers.x.goes` is the list of ways it can turn out, first match wins, the last must be certain (no `when`, no `odds`). `odds` is a number or `(s) => number`. What the answer does whichever way it goes is in the answer's own `does`.
- `does`: `cards/results.ts` (`Owes` `Bond` `Esteem` `Slight` `Wound` `Dread` `Shame` `Gain` `Pay` `Standing` `Rises` `Name` `Health` `Block` `HoodHeat` `Heat` `OutfitHeat` `Marker` `Works` `Secret` `Written`). Anything odd is `(s) => ...` with `s.p('who')`, `s.n('cost')`, `s.you`, `s.w`, `s.c`, `s.rng`. A memory's `act` needs a line in `text.ts` (all of the old ones have one).
- `cost` closes an answer to somebody who can't pay and takes the money when it is chosen. If the old code only took it on success, leave `cost` off and use `if` and `Pay`.
- `{who}` and words are given a capital at the start of a sentence by themselves.
- A part that may be the same man as another (`Over('above')` and `Over('boss')`) is fine: `Over` allows it. The dead need their own part (`Departed` in `cards/table/kit.ts` and `cards/family/kin.ts`).
- `domain` and `choice` on the card take the place of a letter's lines in `LETTER_DOMAINS` and `LETTER_CHOOSERS` (or the second and third arguments of `registerSpecs`). `men`, `women` and `gate` are not needed any more: the gaps do that.
- A letter that is brought gets whoever the caller names. Make every part that the caller always gives plain, and with the least it asks of him (`age: [0, 120]`, `anywhere: true`), so that no letter is lost that used to come. What the old code worked out for itself inside `text` or `resolve` can be a part (`Later`, `NotePart`) or a function.
- `auto` only if the old one had it. `ALSO[key]` in `src/sim/again.ts` has more titles for some: put them in the card's `title` list.
- For a letter with a mechanic's own look or way of answering, extend `SceneCard` in your file and override the one step (`answers(s)`, `title`, `text`, `decide`). A letter that is only a window on a mechanic (it lists that mechanic's own live choices) may keep its text and answers as functions this way. Say which in your report.

## Where things go

- Only touch the files you were given. Write cards in your own folder, and list them in its `index.ts`. Your own words, parts, facts and results go in your folder's `kit.ts`, not in the shared files. If a shared file has a real fault, say so in your report and work round it.
- Leave the old code where it is: a card with the same name takes its place by itself. Whoever joins it up deletes the old.
- A card that is brought needs a sample for the check: `src/headless/brought/<subject>.ts`, `export const BROUGHT = { name: (c, p, n) => cast | undefined }`, giving what the real caller gives (look at the `raise` calls). `p` is the player it is being told to and `n` counts up.

## Checks

- `npx tsc -p .` and `npx tsx src/headless/cards.ts 4242 8 st_a,st_b` for your own (names, or the starts of names, with commas). It is about a minute. Pipe it through `cut -c1-400 | tail -60`. Every FAIL is a fault in the card. "Never found anybody to happen to" means the cast is too narrow, unless it needs something rare: say so. Lines under "not read this time" are worth a look.
- Don't run the other checks, build, or push. Commit to your own branch when it is clean.
- Read your cards once against the old code, answer by answer: nothing lost, nothing added.
