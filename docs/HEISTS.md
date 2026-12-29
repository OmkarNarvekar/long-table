# Scores: how a heist works

Eleven of the jobs are scores (`isScore(job)` in `src/sim/heist/build.ts`: the job's category is `heist` and `WAYS` has a way in for it): the payroll, the bank, the armoured truck, the jeweller, the fur loft, the airfield, the bonds, the mail train, the track, the house on the hill and the courier's case. For the player they are played out. For everybody else, and for the player on autopilot, they are rolled in `jobs.ts` as they always were.

## The five stages (`stageOf(job.score)`)

| Stage | What it is | Code |
|---|---|---|
| file | The days before: the plan of the place, what is known, who comes, what goes in the bag. Men are sent to look, ask and buy, and it takes days. | `prep.ts` |
| night | The place, with a clock running. The men get on with it by themselves; the player gives orders and answers when something stops the clock. | `night.ts`, `deeds.ts`, `kerb.ts` |
| road | Only if somebody follows: a few corners to lose them in. | `road.ts` |
| count | The money on the table, and who gets what. | `after.ts` |
| over | The letters that come of it in the weeks after. | `letters.ts` |

Everything hangs on `Job.score` (`types.ts` in the same folder) as plain JSON, with its own dice, so a save in the middle of a night is a save like any other. The screen reads one query, `{ q: 'score', job }`, and writes one command, `{ c: 'score', job, act }`; the acts are listed at the top of `index.ts`. **Looking must change nothing**: `scoreScreen` and every card's `text` are called again and again, so they may not roll dice that matter or write to the night.

## A place, and a way in

`plans.ts` draws the ten places on a grid a hundred wide: rooms, doors (with a lock 0 to 3), fixes (safes, racks, tills, the alarm box, telephones, corners to stand at) and furniture. Half the time a place is the other way round. `ways.ts` has the 34 ways in, one for each approach of each job, under `'<job>.<approach>'`: the plan, the mode, the time of night, who is there and what they do, which posts it wants, what is worth taking, and the troubles that belong to it.

There are three modes. *Quiet* is at night: noise wakes people, and a man on his rounds can be heard coming. *Guise* is in the open with a story: eyes, not ears. *Open* is guns: the police are sent for almost at once and everything is a race. A quiet or guise night turns open when it goes wrong (`loud`). Ways with `signal` happen on a street: the crew wait, and the player says when (`moment` gives the odds and the reasons).

To add a way: add the approach to the job in `sim/data/`, add its entry to `WAYS`, and run the check. To add a place: a plan in `plans.ts`, its texture and vignette if it needs one in `ui/plan.tsx` and `ui/art.tsx`.

## A trouble

A trouble is one thing that stops the clock: a title, a text, and two to four answers. They are in `trouble.ts` (any building), `trouble2.ts` and `trouble3.ts` (one place or one way in). `by(e, key, line, trade, skill, odds, (ok, man) => ...)` is an answer somebody rolls for and `just(key, line, () => ...)` is one that simply happens. `cast` says whether it makes sense now and who it is about. To make it turn up, name it in the way's `trouble` list. The odds printed beside an answer are the odds rolled. Give a text two or three wordings with `fresh(e, [...])`: no wording is used twice in a night.

The odds are set for the men there are. Most made men are fours and fives at everything and have no trade, so `chance()` measures skill from `MID = 5`; an untrained man is a little worse than the number written and a master a good deal better. A careful player with ordinary men should bring home something like two thirds of it if he has cased the place, and less if he has not.

## Checks

`npm run check:heists` (about a minute) takes on every way, plays it through by the same commands as the screen, saves and reloads in the middle, puts every trouble on the table and tries every answer, and lints all of the text. `npx tsx src/headless/heists.ts 4242 1 loft` does one job only. The robot that plays the nights is `robot.ts`, and it is also what "Leave it to them" uses.

# "One more" moments, and the usual way

An everyday job stays quick. `usualPlan(w, job)` in `jobs.ts` picks the way, the men and the split he would pick anyway, and the Work page puts it on a button.

When an everyday job of the player's comes due, the dice are thrown first. If it has come off, there is sometimes something more to be had (`more` on each crime's sheet in `src/sim/data/crimes/`, 63 of them): a second box, a door that should have been locked. Leaving is safe and the money is counted so far; staying is a real risk to what is already in hand. If it has not come off yet, one of the ordinary complications may turn up (`BEATS`), and never the same one twice in three years while there is another. To add a moment: one `M(job, title, text, ...options)` line; if it only fits one way of doing the job, name the way in `ONLY`. Check: `npm run check:jobs`.
