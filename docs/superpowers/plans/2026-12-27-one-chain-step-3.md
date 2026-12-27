# One chain, step 3: Implementation Plan

> Built natively in the project thread, task by task. Steps are ticked as they land.

**Goal:** The thing itself, which is one roll of the dice today, becomes five kinds of night that are each played differently; and a crew gets good at a kind of work by doing the hard ones, which the few people who matter notice even when the street doesn't.

**Architecture:** `outing.ts` keeps the order of a night. Its `thing` stage hands over to a `Play` (`v2/plays/`): a small state machine with a board to look at, a list of things to press, and an end (it came off, it turned, or everybody goes home). Every play offers its choices through the same list, so autoplay and the checks need no special cases. `craft.ts` keeps what each man has learned. `regard.ts` keeps what a few named people think of the work, brings their commissions, and is the second road up.

**Tech stack:** TypeScript sim, React UI, headless checks run with `tsx`.

**Spec:** "One chain: jobs, nights, days and politics", https://claude.ai/artifact/Jb2T5GDwozvuVpXhQxddWb, sections "Nights" and "Respected for the work".

## Global constraints

- The base game plays exactly as before. An older v2 save opens, and a night left open in one can be finished.
- No hidden bonus, no cooldown and no cap. What stops the player can be seen on the page.
- Everybody met on a night is a real person, and remembers.
- Text follows `docs/VOICE.md`. Every new label and gauge has a hover helper. Everything can be done on a phone.

## Review focus

- A play with nobody but the player in it (no posts to fill, nobody to send).
- The player or one of the crew dies, is hurt or is arrested in the middle of a play.
- The man being leant on, the watchman, or somebody who rates the work dies before or after.
- A play that can't be lost or can't be ended.
- A commission from somebody who has since died; a crew that rises with no place at all.

## Tasks

- [x] 1. `plays/kit.ts`, and the `thing` stage hands over to it. Surprises can come in the middle.
- [x] 2. `plays/inside.ts`: a plan of the place, rooms nobody has seen, a watchman on his round, extras in the other rooms.
- [x] 3. `plays/road.ts`: pick the right truck out of the traffic by its marks; or bring a load home by one road or another.
- [x] 4. `plays/lean.ts`: what a man is afraid of, from what he is like. Too little and he laughs, too much and he breaks.
- [x] 5. `plays/hold.ts`: men, posts, and their nerve, hour by hour. `plays/talk.ts`: every lie helps now, and is asked about later.
- [x] 6. `craft.ts`: practice from hard work only, lessons with names, who knows them, showing the others, going out of date, and other people wanting your best man.
- [x] 7. `regard.ts`: who rates the work and why, word going up, commissions, a name you didn't choose, and rising without a corner.
- [x] 8. The page, the words, `check:plays`, the other checks, docs, `build:play`.
