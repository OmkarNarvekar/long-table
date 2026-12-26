# The Yard, when the player is the one inside

Code: `src/sim/pen/` (rules and writing), `src/ui/screens/Pen.tsx` and `src/ui/PenScene.tsx` (page and pictures). Check: `npm run check:pen`. `src/sim/yard/` is something else: the player's own men inside, seen from outside. `src/sim/prison/` is the prison everybody is in (sections, cars, schemes, storylines), and the pen sits on top of it.

State is `w.player.pen` (`pen/types.ts`), made in the first month of a sentence and ignored once `stint` no longer matches. No pretrial, no `player.auto`.

## The hour (`hour.ts`)

Four crews (his and three others), six places, five rounds of ten minutes, three orders a round. Every rival crew plans one thing: take a place, or hurt a man. The plan is on show (all of it from the bench, otherwise only what touches him), and `preview` is the truth: nothing in a round is random once the plans are made. If you change `resolve`, that must stay so; the check compares them.

- Bigger number takes a place, equal numbers walk away, a boss counts two. A man is left alone when he has as many friends beside him as there are men coming.
- Three marks from the tower and he fires; whoever started the last one goes to the hole. Two cartons blind the tower for a round.
- Talk needs the player and the other boss in the same place: `calm` (a favour owed, collected by the `pen_owed` letter), `tell` (turn him on another crew), `pact` (he wants a place for it at the bell).
- Three places at the bell are "the keys".
- `sought` is a crew that has come out for the player himself: they stand together and go for him.
- `playOut` is the autoplay.

`comeIn` (`index.ts`) turns the end of an hour into health, juice, grudges, tension, the hole, and sometimes a death.

## Getting something done (`fix.ts`, writing in `people.ts`)

Seven keepers run the rooms, and each wants something. A goal needs three of them. Five days to see people (help, pay, scare), then a night where it passes through their hands, one snag, and three ways to finish. To add a goal: a `GOALS` entry, its effects in `finish`, and it is played by the check. To add a want: a `WANTS` entry whose `by` is a tag some role `can` do.

## The month (`penMonthly`)

Grudges fade, men come back, rooms and places pay, favours are collected, then either yard time (`pen_yard`) or something to do (`pen_fix`). A threat from `prison/danger.ts` that falls due comes as yard time through `sought.call` instead of the dice.

`biz` and `danger` say who plays each half. On auto it follows `mannerOf`. `wake` stops it when his life is in it.

Not built yet: somebody to mind the Corner, visiting day, scars that show, and who is at the gate.
