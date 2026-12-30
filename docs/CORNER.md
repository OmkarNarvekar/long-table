# The Corner

The player's own page (`K`, screen key still `'rackets'`). The City is everybody's map; the Corner is what is his: his street, the people who come to him, his places, his money and his name. Sim in `src/sim/corner/`, state in `w.player.corner` (`cornerOf(w)` makes it), page in `src/ui/screens/Corner.tsx` with the drawn street in `src/ui/StreetScene.tsx`. When `w.player.auto` is on, nothing here runs.

| File | What it holds |
|---|---|
| `kit.ts` | Small helpers: `cornerOf`, `era` (prices by year), `odds`, `fresh`, `deed` (what he did, for his name), `once` and `tale` (the story) |
| `court.ts` | Who comes to the table. 2 to 5 of them once a month (in v2, one or two new ones come even when others are still waiting: `rules.table`), three fresh seats each month whether anybody new comes or not, everybody waits at least a month and is announced twice (`cn_waiting`, `cn_urgent`) |
| `cases.ts`, `asks.ts` | The writing for it: long cases, quarrels, and small needs crossed with catches. `tells` are templates (`{n}`, `{He}`, `{x}`) read by `tell` |
| `raids.ts` | Attacks on his places: who comes and why, what is known (a stranger, a name, a night), the answers, hitting them first, holding or losing it, taking it back, scouting and buying other people's staff |
| `money.ts` | The envelope, the tin, angles, partners |
| `places.ts` | What each racket's ladder opens (`worksOf`), the night behind the bar, regulars, the back room, the owner, spending a place, finding the thief |
| `name.ts`, `types2.ts` | The axes, the eleven types, nicknames, the fall, the heir, the ride, the dinner |
| `rules.ts` | The city's rules, if he ever writes them |
| `life.ts` | Dreams, signs of respect, how the street looks each year, moving the table |
| `doors.ts` | What is behind each door on the drawn street: whose it is, the racket, last month's money (his own only), who hands an envelope to which door. The picture shows it and writes nothing but shop signs: notes by the door, the back room in the window, an envelope in a shop's, a man at a door that somebody else has. Pointing at a door, or a tap, says the rest (`src/ui/DoorCard.tsx`) |
| `letters.ts` | Every `cn_*` letter. An option with key `corner` opens the page |
| `view.ts` | `cornerView` (all the page reads) and `cornerAct` (all it may do, by key: `court.…`, `raid.…`, `strike.…`, `give.…`, `angle.…`) |

Buildups for each racket and venue are in `sim/data/ladders.ts`. Staff have no cap beyond the posts and the people.

**Usual manner** (`sim/manner.ts`, `sim/gather/auto.ts`): warm, open-handed, careful, hard or all business. It plays an evening or the table for him. `NEVER` in `manner.ts` lists what it won't do for him.

**What kind of story it is** (`corner/formulas.ts`). A story at the table that is about somebody else (a son, a daughter's young man) names its formula: `Plea`, `Against`, `Slipping`, `Match`, `Behind`, `Arrival`. The formula finds a real relative of the one who is asking, says what makes sense, and settles who remembers it and what becomes of them. A name is a real person, who can be looked up from "Who's in this" and will remember a favour. Where nobody fits, a story marked `passing` is told about somebody without a name, and says where they are going, so that nobody looks for them. A new story with a relative in it needs a formula, or `npm run check:corner` fails.

**Not saying it twice** (`sim/again.ts`): `anew(c, key, list)` picks a line that hasn't been used lately. Use it for any letter a player will see more than twice. Whoever has been to the table, and what they came about, rests for about 550 days (`court.ts`). Check: `npm run check:repeats`.

To add somebody who comes to the table: an entry in `CASES` (or `NEEDS`, `CATCHES`, `QUARRELS`). An angle: `ANGLES` in `money.ts`. A regular: `REGS` in `places.ts`. A dream: `DREAMS` in `life.ts`. Check: `npm run check:corner`, which reads every one of them, presses the whole page for six years and tests the promises (nobody leaves unannounced, no letter without an answer).
