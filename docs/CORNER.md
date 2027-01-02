# The Corner

The player's own page (`K`, screen key still `'rackets'`). The City is everybody's map; the Corner is what is his: his street, the people who come to him, his places, his money and his name. Sim in `src/sim/corner/`, state in `w.player.corner` (`cornerOf(w)` makes it), page in `src/ui/screens/Corner.tsx` with the drawn street in `src/ui/StreetScene.tsx`. When `w.player.auto` is on, nothing here runs.

| File | What it holds |
|---|---|
| `kit.ts` | Small helpers: `cornerOf`, `era` (prices by year), `odds`, `fresh`, `deed` (what he did, for his name), `once` and `tale` (the story) |
| `court.ts` | Who comes to the table. 2 to 5 of them once a month (in v2, one or two new ones come even when others are still waiting: `rules.table`), three fresh seats each month whether anybody new comes or not, everybody waits at least a month and is announced twice (`cn_waiting`, `cn_urgent`) |
| `cases.ts`, `asks.ts` | The writing for it: long cases, quarrels, and small needs crossed with catches. `tells` are templates (`{n}`, `{He}`, `{x}`) read by `tell` |
| `raids.ts` | Attacks on his places: who comes and why, what is known (a stranger, a name, a night), the answers, hitting them first, holding or losing it, taking it back, scouting and buying other people's staff |
| `money.ts` | The envelope, the tin, angles, partners |
| `holdings.ts` | Clean money put away: the market and the banks' rate by year, the offers that people bring (`k.offers`), the holdings he has (`k.holds`), what each pays and what goes wrong, and selling. The kinds are in `sim/data/holdings.ts` |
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

**Clean money (`holdings.ts`, kinds in `data/holdings.ts`).** The clean side of angles: somebody brings him a way to put money where it earns by itself (a passbook, shares, a building, a piece of a shop, a song, a tip). It is his own money, it pays into his pocket, and nobody above him takes a share. An offer has a person, a place and a date after which somebody else has it, and a hidden soundness (`q`: sound, thin or rotten) that asking round can show him (acumen decides, and a rotten one can pass for sound). A holding pays each month by its kind (`yld`, or `rate`, a share of what the banks pay that year), moves with prices (`real`) or with the market (`beta`, `TIDES` and `SHOCKS`: the twenties, 1929, 1973, 1987, 2000, 2008), and has things that happen to it (`haps`: bills, dry months, windfalls). A rotten one goes at some month between four and twenty. Paper (`term`) is paid back whole on the day. Selling costs `out`. Money from the tin can pay for it, at a tenth more, and the old man might hear. Rules ask the kind what it is like (`way`, `vol`, `real`), never its name. An earner (the type that Payday, Nickels and the Register are nicknames of) gets offers more often, fewer rotten or thin ones, better odds of seeing through one, and a quarter more out of all of it (`EARNER` in `holdings.ts`). Check: `npm run check:corner` (part D).

To add somebody who comes to the table: an entry in `CASES` (or `NEEDS`, `CATCHES`, `QUARRELS`). An angle: `ANGLES` in `money.ts`. A regular: `REGS` in `places.ts`. A dream: `DREAMS` in `life.ts`. Check: `npm run check:corner`, which reads every one of them, presses the whole page for six years and tests the promises (nobody leaves unannounced, no letter without an answer).
