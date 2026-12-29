# The letters engine, step 1: the core, with the game unchanged

**Goal:** a lean Director that asks sub-directors, chooses, times and hands over, with every present letter running through it behind an adaptor.

**Spec:** the owner's approved design, https://claude.ai/artifact/ChCQKaHf7mDL5tyFnWVDoD. Built in one session by one pair of hands.

**Constraint:** the same city gives the same letters word for word. `src/headless/same.ts` records a check with fixed dice; 23 recordings were made before the first change.

| Where | What |
| --- | --- |
| `src/sim/director/` | The core. It names no letter, rank or mechanic, and imports nothing that does. `core.ts` (Director), `scene.ts` (Scene, SubDirector, StandIn, Pitch, Report, Word), `casting.ts` (Part, CastingOffice), `pace.ts`, `chooser.ts`, `facts.ts` |
| `src/sim/directors/` | What plugs in: `old.ts` (the adaptor: OldLetter and registerSpecs), `standins.ts`, `parts.ts`, `outfitfacts.ts`, `familyfacts.ts` |
| `src/sim/stories/index.ts` | Two sub-directors, for the orders and for the scenes |
| `src/sim/things.ts` | Papers and objects that last, for parts that need one |

**Tasks**

1. Core and shapes. Check: `npm run check:director` hires a made-up sub-director and tries what no present letter uses: parts that depend on each other, a late part, nobody in two scenes at once, a report that buys quiet, a word called out to the others.
2. Adaptor. `raise` hands to `director.bring`; the lists of names in the old `director.ts` and in `raise` go to the letters that own them.
3. `check:letters gate` fails if a file of the core imports a mechanic or says the name of a letter or a rank.
4. Compare all 23 recordings.

**Left for later steps:** the Letter card with its answers, results and endings (step 2, with the family letters as its first use), choosing by yardstick (step 3), pictures and stamps (as each letter moves).

**Review focus:** a held letter from an old save whose kind is gone; a letter raised with nobody to read it; a scene that never reports; an answer to a call-out that calls out again; a cast member who dies while the scene waits.
